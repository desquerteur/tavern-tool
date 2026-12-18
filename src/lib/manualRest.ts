import { tr } from "../i18n/locale";

/**
 * Manual rest recovery (campaign automation area "resources" off).
 *
 * The sheet still computes the automatic rest result exactly as before. This module splits that
 * result into effects the player applies one by one. Nothing here writes; choosing a rest never
 * changes the character by itself. Couplings mirror firestore.rules:
 * - initiateReset/restedUses: clearing Magic Initiate claims needs empty slots, casts and
 *   concentration in the same write, and no Natural Recovery / circle claim may remain.
 * - recoveryOk: a pending Hit Dice choice needs the same cleared magic state.
 */
export interface RestState {
  currentHp: number;
  tempHp?: number;
  deathSaves?: { success: number; fail: number };
  hitDiceUsed?: number;
  hitDiceSpent?: Record<number, number>;
  pendingHitDiceRecovery?: number;
  slotsUsed?: Record<string, number>;
  spellCasts?: Record<string, number>;
  concentration?: string;
  usesUsed?: Record<string, number>;
  exhaustion?: number;
  inspiration?: boolean;
}

export type ManualRestItemId = "hp" | "tempHp" | "deathSaves" | "hitDice" | "slots" | "casts"
  | "concentration" | "features" | "spellGrants" | "exhaustion" | "inspiration";

export interface CounterChange { key: string; from: number; to: number }

export interface ManualRestItem {
  id: ManualRestItemId;
  patch: Partial<RestState>;
  /** Effects that rules force into the same write. */
  requires: ManualRestItemId[];
  from?: number | string;
  to?: number | string;
  counters?: CounterChange[];
}

const ORDER: ManualRestItemId[] = ["hp", "tempHp", "deathSaves", "hitDice", "slots", "casts", "concentration", "features", "spellGrants", "exhaustion", "inspiration"];
const MAGIC: ManualRestItemId[] = ["slots", "casts", "concentration"];
const GRANTS = ["Magic Initiate", "Versatile: Magic Initiate", "Magic Initiate: Cleric", "Magic Initiate: Druid", "Magic Initiate: Wizard"];
const CIRCLE = ["lr:circle-slots", "lr:circle-spell"];

const sum = (map: Record<string, number> | undefined) => Object.values(map ?? {}).reduce((a, n) => a + (Number(n) || 0), 0);
const effective = (map: Record<string, number> | undefined) =>
  JSON.stringify(Object.entries(map ?? {}).filter(([, n]) => n).sort(([a], [b]) => a.localeCompare(b)));
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function counterDiff(current: Record<string, number> | undefined, auto: Record<string, number>) {
  const keys = [...new Set([...Object.keys(current ?? {}), ...Object.keys(auto)])];
  return keys.filter(key => current?.[key] !== auto[key])
    .map(key => ({ key, from: current?.[key] ?? 0, to: auto[key] ?? 0 }));
}

export function manualRestItems(current: RestState, auto: Partial<RestState>): ManualRestItem[] {
  const items: ManualRestItem[] = [];
  const magicRequirement = () => MAGIC.filter(id => items.some(i => i.id === id) || laterMagic.includes(id));
  // Magic items are added after Hit Dice; precompute which exist so requirements list only real items.
  const laterMagic: ManualRestItemId[] = [
    ...(auto.slotsUsed && effective(auto.slotsUsed) !== effective(current.slotsUsed) ? ["slots" as const] : []),
    ...(auto.spellCasts && effective(auto.spellCasts) !== effective(current.spellCasts) ? ["casts" as const] : []),
    ...(auto.concentration !== undefined && (current.concentration ?? "") !== auto.concentration ? ["concentration" as const] : []),
  ];
  const resetsSaves = !!auto.deathSaves && !same(auto.deathSaves, current.deathSaves ?? { success: 0, fail: 0 });
  if (auto.currentHp !== undefined && auto.currentHp !== current.currentHp) {
    // SRD: regaining any HP at 0 HP ends dying, so the saves reset with the healing.
    items.push({ id: "hp", patch: { currentHp: auto.currentHp }, from: current.currentHp, to: auto.currentHp,
      requires: current.currentHp === 0 && auto.currentHp > 0 && resetsSaves ? ["deathSaves"] : [] });
  }
  if (auto.tempHp !== undefined && auto.tempHp !== (current.tempHp ?? 0)) {
    items.push({ id: "tempHp", patch: { tempHp: auto.tempHp }, requires: [], from: current.tempHp ?? 0, to: auto.tempHp });
  }
  if (auto.deathSaves && !same(auto.deathSaves, current.deathSaves ?? { success: 0, fail: 0 })) {
    items.push({ id: "deathSaves", patch: { deathSaves: auto.deathSaves }, requires: [] });
  }
  const dice: Partial<RestState> = {};
  if (auto.hitDiceSpent !== undefined && !same(auto.hitDiceSpent, current.hitDiceSpent)) dice.hitDiceSpent = auto.hitDiceSpent;
  if (auto.hitDiceUsed !== undefined && auto.hitDiceUsed !== (current.hitDiceUsed ?? 0)) dice.hitDiceUsed = auto.hitDiceUsed;
  if (auto.pendingHitDiceRecovery !== undefined && auto.pendingHitDiceRecovery !== (current.pendingHitDiceRecovery ?? 0)) {
    dice.pendingHitDiceRecovery = auto.pendingHitDiceRecovery;
  }
  if (Object.keys(dice).length) {
    items.push({ id: "hitDice", patch: dice, requires: (dice.pendingHitDiceRecovery ?? 0) > 0 ? magicRequirement() : [],
      from: current.hitDiceUsed ?? 0, to: auto.hitDiceUsed ?? current.hitDiceUsed ?? 0 });
  }
  if (laterMagic.includes("slots")) {
    items.push({ id: "slots", patch: { slotsUsed: auto.slotsUsed }, requires: [], from: sum(current.slotsUsed), to: sum(auto.slotsUsed) });
  }
  if (laterMagic.includes("casts")) {
    items.push({ id: "casts", patch: { spellCasts: auto.spellCasts }, requires: [], from: sum(current.spellCasts), to: sum(auto.spellCasts) });
  }
  if (laterMagic.includes("concentration")) {
    items.push({ id: "concentration", patch: { concentration: auto.concentration }, requires: [], from: current.concentration ?? "", to: auto.concentration });
  }
  if (auto.usesUsed) {
    const diff = counterDiff(current.usesUsed, auto.usesUsed);
    const grantClaim = diff.some(c => GRANTS.includes(c.key));
    const reserved = (key: string) => GRANTS.includes(key) || (grantClaim && CIRCLE.includes(key));
    const ordinary = diff.filter(c => !reserved(c.key));
    const grants = diff.filter(c => reserved(c.key));
    // Normalising a 0-value entry is no recovery; it rides along only with real changes.
    if (ordinary.some(c => c.from !== c.to)) {
      items.push({ id: "features", patch: {}, requires: [], counters: ordinary.filter(c => c.from !== c.to) });
    }
    if (grants.some(c => c.from !== c.to)) {
      items.push({ id: "spellGrants", patch: {}, requires: magicRequirement(), counters: grants.filter(c => c.from !== c.to) });
    }
  }
  if (auto.exhaustion !== undefined && auto.exhaustion !== (current.exhaustion ?? 0)) {
    items.push({ id: "exhaustion", patch: { exhaustion: auto.exhaustion }, requires: [], from: current.exhaustion ?? 0, to: auto.exhaustion });
  }
  // Human Resourceful (resourcefulRest): only ever a grant, offered as its own choice.
  if (auto.inspiration === true && current.inspiration !== true) {
    items.push({ id: "inspiration", patch: { inspiration: true }, requires: [] });
  }
  return items.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
}

/** The chosen effects plus everything the rules force into the same write. */
export function withRequirements(items: readonly ManualRestItem[], chosen: Iterable<ManualRestItemId>) {
  const result = new Set<ManualRestItemId>();
  const add = (id: ManualRestItemId) => {
    const item = items.find(i => i.id === id);
    if (!item || result.has(id)) return;
    result.add(id);
    item.requires.forEach(add);
  };
  for (const id of chosen) add(id);
  return result;
}

const fingerprint = (item: ManualRestItem | undefined) => JSON.stringify(item ?? null);

/**
 * Build the write for the chosen effects from the latest character state. With `seen`, every
 * chosen effect must still be exactly what the player confirmed; otherwise nothing is applied.
 */
export function manualRestPatch(current: RestState, auto: Partial<RestState>, chosen: Iterable<ManualRestItemId>,
  seen?: readonly ManualRestItem[]): Partial<RestState> {
  const items = manualRestItems(current, auto);
  const ids = withRequirements(items, chosen);
  if (seen) {
    for (const id of withRequirements(seen, chosen)) {
      if (fingerprint(items.find(i => i.id === id)) !== fingerprint(seen.find(i => i.id === id))) {
        throw new Error(tr("Der Charakter hat sich geändert. Bitte prüfe die Erholung erneut.",
          "The character changed. Please review the recovery again."));
      }
    }
  }
  const patch: Partial<RestState> = {};
  for (const item of items) if (ids.has(item.id)) Object.assign(patch, item.patch);
  const dice = items.find(i => i.id === "hitDice");
  const bundle = ids.has("spellGrants") || (!!dice && ids.has("hitDice") && (dice.patch.pendingHitDiceRecovery ?? 0) > 0);
  // Rules compare the cleared state exactly, so write the empty values even when they look unchanged.
  if (bundle) {
    if (auto.slotsUsed && !same(auto.slotsUsed, current.slotsUsed ?? {})) patch.slotsUsed = auto.slotsUsed;
    if (auto.spellCasts && !same(auto.spellCasts, current.spellCasts ?? {})) patch.spellCasts = auto.spellCasts;
    if (auto.concentration !== undefined && auto.concentration !== current.concentration) patch.concentration = auto.concentration;
  }
  if ((ids.has("features") || ids.has("spellGrants")) && auto.usesUsed) {
    const diff = counterDiff(current.usesUsed, auto.usesUsed);
    const grantClaim = diff.some(c => GRANTS.includes(c.key));
    const reserved = (key: string) => GRANTS.includes(key) || (grantClaim && CIRCLE.includes(key));
    const uses = { ...current.usesUsed };
    for (const { key } of diff) {
      if (reserved(key) ? !ids.has("spellGrants") : !ids.has("features")) continue;
      if (key in auto.usesUsed) uses[key] = auto.usesUsed[key];
      else delete uses[key];
    }
    patch.usesUsed = uses;
  }
  return patch;
}
