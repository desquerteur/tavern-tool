// Pure engine for area damage spells in the initiative tracker (campaign automation area "damage").
// The DM picks the targets explicitly; nothing is inferred from a map (cones, cubes, lines and
// spheres are shown as text only; Thunderwave's push is shown, never moved). One damage roll counts for
// the whole group, every target makes its own saving throw, and the DM can override each outcome.
// It rolls and computes only: it never writes HP, never expends spell slots (players do that on
// their sheets) and never adds conditions. The caller applies all hits in one atomic batch.
//
// Spell numbers: System Reference Document 5.1 and 5.2.1 by Wizards of the Coast LLC, CC-BY-4.0.
// Each entry is cross-checked against src/data/srd51/spells.json and src/data/spells.json in
// tests/area-damage.test.ts.
import type { Ruleset } from "../rules/types";
import { conditionEffects } from "./conditionPlay";
import type { RollResult } from "./dice";
import type { Modifier, Rng } from "./spellDamage";

export type { Modifier, Rng } from "./spellDamage";

export type AreaSave = "Dexterity" | "Constitution";
export type AreaShape = "sphere20" | "line100x5" | "cone15" | "cube15" | "cone60";

export interface AreaSpell {
  name: string;
  level: number;
  save: AreaSave;
  dice: number;
  sides: number;
  type: string;          // SRD damage type, English
  perSlot: number;       // extra dice per slot level above `level`
  /** Shape for display only; targets are always the DM's explicit choice. */
  area: AreaShape;
  /** Feet a creature is pushed away on a failed save (Thunderwave). Shown only; nothing is moved. */
  failPush?: number;
}

const fireball: AreaSpell = { name: "Fireball", level: 3, save: "Dexterity", dice: 8, sides: 6, type: "fire", perSlot: 1, area: "sphere20" };
const lightningBolt: AreaSpell = { name: "Lightning Bolt", level: 3, save: "Dexterity", dice: 8, sides: 6, type: "lightning", perSlot: 1, area: "line100x5" };
const burningHands: AreaSpell = { name: "Burning Hands", level: 1, save: "Dexterity", dice: 3, sides: 6, type: "fire", perSlot: 1, area: "cone15" };
const thunderwave: AreaSpell = { name: "Thunderwave", level: 1, save: "Constitution", dice: 2, sides: 8, type: "thunder", perSlot: 1, area: "cube15", failPush: 10 };
const coneOfCold: AreaSpell = { name: "Cone of Cold", level: 5, save: "Constitution", dice: 8, sides: 8, type: "cold", perSlot: 1, area: "cone60" };

/** SRD 5.1 spell chapter (Fireball p. 241, Lightning Bolt p. 255, Burning Hands, Thunderwave, Cone of
 *  Cold) and SRD 5.2.1 spell chapter. The numbers agree in both editions; the entries stay
 *  per ruleset so an edition difference can't be copied across. Fireball stays first: it is the
 *  panel's default. */
const ALL = [fireball, lightningBolt, burningHands, thunderwave, coneOfCold];
export const AREA_SPELLS: Readonly<Record<Ruleset, readonly AreaSpell[]>> = {
  "5e-2014": ALL,
  "5e-2024": ALL.map(s => ({ ...s })),
};

export const areaSpell = (ruleset: Ruleset, name: string) => AREA_SPELLS[ruleset].find(s => s.name === name);

const whole = (n: unknown, min: number, max: number): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= min && n <= max;

/** Damage dice for the expended slot, or an Error("slot-level") for an invalid explicit choice. */
export function areaDice(spell: AreaSpell, slotLevel: number | undefined): number {
  if (!whole(slotLevel, spell.level, 9)) throw new Error("slot-level");
  return spell.dice + spell.perSlot * (slotLevel - spell.level);
}

/** The slot levels the spell can be cast with: its own level up to 9. */
export const slotLevels = (spell: AreaSpell) => Array.from({ length: 10 - spell.level }, (_, i) => spell.level + i);

export type SaveMode = "normal" | "advantage" | "disadvantage";
export type SaveOutcome = "fail" | "success";

export interface SaveSuggestion {
  /** The save fails automatically (no roll). Only for Dexterity saves. */
  autoFail: boolean;
  failCondition?: string;
  mode: SaveMode;
  modeCondition?: string;
  modifier: Modifier;
  resistCondition?: string;
}

const AUTO_FAIL_ORDER = ["Paralyzed", "Petrified", "Stunned", "Unconscious"];

/** What a target's tracked conditions suggest for the spell's save (SRD 5.1 / 5.2.1 conditions).
 *  Dexterity: Paralyzed, Petrified, Stunned and Unconscious fail it automatically (conditionPlay
 *  "failStrDex"), Restrained gives Disadvantage. Constitution: none of these apply. Any save:
 *  Petrified gives Resistance to all damage ("resistAll"). Only suggestions; the DM can override
 *  each. Off: nothing is suggested. */
export function saveSuggestion(conditions: readonly string[], ruleset: Ruleset, enabled: boolean,
  save: AreaSave = "Dexterity"): SaveSuggestion {
  const out: SaveSuggestion = { autoFail: false, mode: "normal", modifier: "none" };
  if (!enabled) return out;
  const effects = conditionEffects([...conditions], ruleset);
  const dex = save === "Dexterity";
  if (dex && effects.includes("failStrDex")) {
    out.autoFail = true;
    const c = AUTO_FAIL_ORDER.find(x => conditions.includes(x));
    if (c) out.failCondition = c;
  }
  if (dex && conditions.includes("Restrained")) {
    out.mode = "disadvantage";
    out.modeCondition = "Restrained";
  }
  if (effects.includes("resistAll")) {
    out.modifier = "resistant";
    out.resistCondition = "Petrified";
  }
  return out;
}

export interface AreaTargetInput {
  id: string;
  /** Save bonus for the spell's ability; without it the DM decides the save. */
  bonus?: number;
  mode?: SaveMode;
  /** The save fails automatically (explicit DM choice, usually from saveSuggestion). */
  autoFail?: boolean;
}

export interface SaveRoll {
  id: string;
  mode: SaveMode;
  autoFail: boolean;
  /** All d20s in roll order; empty when nothing was rolled. */
  rolls: number[];
  value?: number;
  bonus?: number;
  total?: number;
  /** Outcome from the dice (or automatic failure); undefined when the DM decides. */
  rolled?: SaveOutcome;
}

export interface AreaCastInput {
  spell: AreaSpell;
  slotLevel?: number;
  dc?: number;
  targets: readonly AreaTargetInput[];
}

export interface AreaCast {
  spell: AreaSpell;
  slotLevel: number;
  dc: number;
  damage: { dice: number; sides: number; values: number[]; total: number };
  saves: SaveRoll[];
}

const MODES: readonly SaveMode[] = ["normal", "advantage", "disadvantage"];

/** Rolls the damage once for the group, then one saving throw (the spell's ability) per target, in target order.
 *  Invalid explicit input throws a short code (slot-level, save-dc, no-targets, duplicate-target,
 *  save-bonus, save-mode) instead of guessing. */
export function castAreaSpell(input: AreaCastInput, rng: Rng): AreaCast {
  const { spell, targets } = input;
  const count = areaDice(spell, input.slotLevel);
  if (!whole(input.dc, 1, 40)) throw new Error("save-dc");
  if (!targets.length) throw new Error("no-targets");
  if (new Set(targets.map(t => t.id)).size !== targets.length) throw new Error("duplicate-target");
  for (const t of targets) {
    if (t.bonus !== undefined && !whole(t.bonus, -10, 30)) throw new Error("save-bonus");
    if (t.mode !== undefined && !MODES.includes(t.mode)) throw new Error("save-mode");
  }
  const dc = input.dc;
  const values = Array.from({ length: count }, () => rng(spell.sides));
  const saves = targets.map((t): SaveRoll => {
    const mode = t.mode ?? "normal";
    if (t.autoFail) return { id: t.id, mode, autoFail: true, rolls: [], rolled: "fail" };
    if (t.bonus === undefined) return { id: t.id, mode, autoFail: false, rolls: [] };
    const rolls = mode === "normal" ? [rng(20)] : [rng(20), rng(20)];
    const value = mode === "advantage" ? Math.max(...rolls) : mode === "disadvantage" ? Math.min(...rolls) : rolls[0];
    const total = value + t.bonus;
    // A saving throw has no automatic success or failure on a natural 20 or 1 (SRD 5.1 / 5.2.1).
    return { id: t.id, mode, autoFail: false, rolls, value, bonus: t.bonus, total, rolled: total >= dc ? "success" : "fail" };
  });
  return { spell, slotLevel: input.slotLevel!, dc,
    damage: { dice: count, sides: spell.sides, values, total: values.reduce((a, b) => a + b, 0) }, saves };
}

export interface AreaAmount {
  base: number;
  /** Damage after the save: halved on a success. */
  afterSave: number;
  /** The halving dropped a half point. */
  savedRoundedDown: boolean;
  amount: number;
  /** Resistance dropped a half point. */
  roundedDown: boolean;
}

/** Damage for one target. A success halves, then Resistance halves again; each rounds down,
 *  Vulnerability doubles, Immunity is 0 (SRD 5.1 p. 97 / 5.2.1 "Damage and Healing"). */
export function areaAmount(total: number, outcome: SaveOutcome, modifier: Modifier): AreaAmount {
  if (outcome !== "fail" && outcome !== "success") throw new Error("outcome");
  const afterSave = outcome === "success" ? Math.floor(total / 2) : total;
  const savedRoundedDown = outcome === "success" && total % 2 === 1;
  let amount = afterSave;
  let roundedDown = false;
  if (modifier === "immune") amount = 0;
  else if (modifier === "resistant") { amount = Math.floor(afterSave / 2); roundedDown = afterSave % 2 === 1; }
  else if (modifier === "vulnerable") amount = afterSave * 2;
  return { base: total, afterSave, savedRoundedDown, amount, roundedDown };
}

export interface TargetChoice { outcome?: SaveOutcome; modifier?: Modifier }

export interface AreaRow {
  id: string;
  rolled?: SaveOutcome;
  outcome?: SaveOutcome;
  /** The DM chose another outcome than the dice. */
  overridden: boolean;
  modifier: Modifier;
  /** Undefined until an outcome is known. */
  line?: AreaAmount;
  amount?: number;
}

/** Per-target totals for a cast and the DM's per-target choices (keyed by combatant id). */
export function resolveArea(cast: AreaCast, choices: Readonly<Record<string, TargetChoice>>): AreaRow[] {
  return cast.saves.map((s) => {
    const choice = Object.hasOwn(choices, s.id) ? choices[s.id] : {};
    const outcome = choice.outcome ?? s.rolled;
    const modifier = choice.modifier ?? "none";
    const overridden = choice.outcome !== undefined && choice.outcome !== s.rolled;
    if (!outcome) return { id: s.id, ...(s.rolled && { rolled: s.rolled }), overridden, modifier };
    const line = areaAmount(cast.damage.total, outcome, modifier);
    return { id: s.id, ...(s.rolled && { rolled: s.rolled }), outcome, overridden, modifier, line, amount: line.amount };
  });
}

export interface Hit { id: string; amount: number }

/** The batch for one atomic apply: targets with tracked HP and damage above 0, each once.
 *  A tracked target without a decided amount throws "undecided" so nothing is half-applied. */
export function areaHits(rows: readonly { id: string; hp?: number; amount?: number }[]): Hit[] {
  if (new Set(rows.map(r => r.id)).size !== rows.length) throw new Error("duplicate-target");
  const hits: Hit[] = [];
  for (const r of rows) {
    if (r.hp === undefined || !Number.isFinite(r.hp)) continue;
    if (r.amount === undefined) throw new Error("undecided");
    if (!whole(r.amount, 0, 1_000_000)) throw new Error("amount");
    if (r.amount > 0) hits.push({ id: r.id, amount: r.amount });
  }
  return hits;
}

export type ApplyPlan =
  | { ok: true; hits: Hit[] }
  | { ok: false; reason: "roster-changed" | "undecided"; ids: string[] };

/** The atomic batch against the roster at cast time. `trackedAtCast` are the target ids that had
 *  tracked HP when the spell was rolled. If one of them has left the tracker or lost its HP since,
 *  the whole batch is blocked (no silent partial apply). Targets without HP at cast time stay
 *  manual even if they gain HP later. A tracked target without a decided amount blocks as well. */
export function planApply(rows: readonly { id: string; amount?: number }[], trackedAtCast: readonly string[],
  current: readonly { id: string; hp?: number }[]): ApplyPlan {
  const now = new Map(current.map(c => [c.id, c.hp]));
  const tracked = rows.filter(r => trackedAtCast.includes(r.id));
  const gone = tracked.filter(r => { const hp = now.get(r.id); return hp === undefined || !Number.isFinite(hp); });
  if (gone.length) return { ok: false, reason: "roster-changed", ids: gone.map(r => r.id) };
  const open = tracked.filter(r => r.amount === undefined);
  if (open.length) return { ok: false, reason: "undecided", ids: open.map(r => r.id) };
  return { ok: true, hits: areaHits(tracked.map(r => ({ id: r.id, hp: now.get(r.id), amount: r.amount }))) };
}

const signed = (n: number) => (n ? (n > 0 ? `+${n}` : `${n}`) : "");

/** The group's damage dice for the roll bus. */
export const areaDamageRollResult = (cast: AreaCast): RollResult => ({
  expression: `${cast.damage.dice}d${cast.damage.sides}`, mode: "normal", total: cast.damage.total, modifier: 0,
  nat20: false, nat1: false, rolls: cast.damage.values.map(value => ({ sides: cast.damage.sides, value, kept: true })),
});

/** One roll-bus result per rolled save, with both dice and the kept flag on Advantage/Disadvantage. */
export function saveRollResults(cast: AreaCast): { id: string; result: RollResult }[] {
  return cast.saves.filter(s => s.value !== undefined).map((s) => {
    const kept = s.rolls.length === 1 ? 0 : s.rolls.indexOf(s.value!);
    return { id: s.id, result: {
      expression: `1d20${signed(s.bonus!)}`, mode: s.mode === "advantage" ? "adv" : s.mode === "disadvantage" ? "dis" : "normal",
      total: s.total!, modifier: s.bonus!, nat20: s.value === 20, nat1: s.value === 1,
      rolls: s.rolls.map((value, i) => ({ sides: 20, value, kept: i === kept })),
    } };
  });
}
