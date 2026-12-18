// Consumable item automation (campaign automation area "items"): drinking an SRD potion applies its
// effect to the drinker and uses up one item. Every item can also be consumed manually, which only
// adjusts the inventory; the player then enters any effect through the ordinary HP controls.
// Sources: SRD 5.1 (Potion of Healing, Potion of Heroism; "Drinking or administering a potion takes
// an action") and SRD 5.2.1 (Potions of Healing, Potion of Heroism; "Drinking a potion or administering
// it to another creature requires a Bonus Action"), both CC-BY-4.0.
import { tr } from "../i18n/locale";
import type { SurvivalSheet } from "./championSurvival";
import { hpPatch } from "./hitPointChange";
import { getRuleset } from "./index";
import { isActive, itemEffects, type InventoryItem } from "./items";
import type { Ruleset, RulesEngine } from "./types";

export type UseEffect =
  /** Regain the rolled hit points, capped at the (exhaustion-reduced) maximum. */
  | { kind: "heal"; dice: string }
  /** Gain temporary hit points; they do not stack, the higher value stays. */
  | { kind: "temp"; amount: number };

export interface ItemUseRule {
  effect: UseEffect;
  /** Action economy of drinking it, for the label only. */
  action: "action" | "bonus";
  /** The part of the item that stays manual (e.g. Bless from Heroism). */
  manual?: string;
}

/** Self-use only: administering to another creature is a manual consume plus the target's own HP entry. */
export type UseOutcome = { kind: "auto"; rolled?: number } | { kind: "consume" };

type UseSheet = SurvivalSheet & { items?: InventoryItem[] };
type UsePatch = Partial<Pick<UseSheet, "currentHp" | "tempHp" | "deathSaves">> & { items: InventoryItem[] };

type Potency = "common" | "greater" | "superior" | "supreme";
const HEALING: Record<Potency, string> = { common: "2d4+2", greater: "4d4+4", superior: "8d4+8", supreme: "10d4+20" };
// SRD rarities plus the German ones players commonly type; "rarity varies" is no information.
const RARITY: Record<string, Potency> = {
  common: "common", uncommon: "greater", rare: "superior", "very rare": "supreme",
  "gewöhnlich": "common", "ungewöhnlich": "greater", selten: "superior", "sehr selten": "supreme",
};
const NO_RARITY = /^(rarity varies|seltenheit variiert|varies|variiert)$/;
// English SRD names plus the German labels players commonly type.
const NAMED: [RegExp, Potency][] = [
  [/supreme|höchst|vorzüglich/i, "supreme"], [/superior|überlegen/i, "superior"], [/greater|größer|groß/i, "greater"],
];

/** Catalog ids per edition; a 5.1 id is never borrowed for 5.2.1 or vice versa. */
const POTION_IDS: Record<Ruleset, { single: string; family: string; heroism: string }> = {
  "5e-2014": { single: "potion-of-healing", family: "potion-of-healing-magic", heroism: "potion-of-heroism" },
  "5e-2024": { single: "potion-of-healing", family: "potions-of-healing", heroism: "potion-of-heroism" },
};

/**
 * The potency every signal on the item agrees on, or undefined when it is unclear. Variant, name
 * and rarity are each evidence; an unknown value or two that disagree make it unclear. The single
 * SRD "Potion of Healing" entry is the common potion; the family entry has no potency of its own.
 */
function potency(item: InventoryItem, single: boolean): Potency | undefined {
  const found = new Set<Potency>(single ? ["common"] : []);
  const variant = item.variant?.trim().toLowerCase();
  if (variant) {
    if (!(variant in HEALING)) return undefined;
    found.add(variant as Potency);
  }
  for (const [re, p] of NAMED) if (re.test(item.name ?? "")) found.add(p);
  const rarity = item.rarity?.trim().toLowerCase();
  if (rarity && !NO_RARITY.test(rarity)) {
    if (!(rarity in RARITY)) return undefined;
    found.add(RARITY[rarity]);
  }
  return found.size === 1 ? [...found][0] : undefined;
}

const healingKind = (edition: Ruleset, item: InventoryItem) => {
  const ids = POTION_IDS[edition];
  return !ids || !item.srd ? undefined : item.srd === ids.single ? "single" : item.srd === ids.family ? "family" : undefined;
};

/**
 * An SRD healing potion whose potency cannot be told for sure (the family entry without a variant,
 * or contradicting name, variant and rarity). It is offered for manual use only, never guessed.
 */
export function unknownPotency(edition: Ruleset, item: InventoryItem): boolean {
  const kind = healingKind(edition, item);
  return !!kind && !potency(item, kind === "single");
}

/** The automatic effect of an SRD consumable, or undefined (custom, unsupported or unclear: manual only). */
export function itemUseRule(edition: Ruleset, item: InventoryItem): ItemUseRule | undefined {
  const ids = POTION_IDS[edition];
  const action = edition === "5e-2014" ? "action" : "bonus";
  if (!item.srd || !ids) return undefined;
  const healing = healingKind(edition, item);
  if (healing) {
    const p = potency(item, healing === "single");
    return p && { effect: { kind: "heal", dice: HEALING[p] }, action };
  }
  if (item.srd === ids.heroism) {
    return {
      effect: { kind: "temp", amount: 10 }, action,
      manual: tr("Bless für 1 Stunde, ohne Konzentration – bitte selbst verwalten.", "Bless for 1 hour, no Concentration required – track it yourself."),
    };
  }
  return undefined;
}

/** Bounds of a "NdS+K" expression as used by the healing table. */
export function healingRange(dice: string) {
  const m = /^(\d+)d(\d+)(?:\+(\d+))?$/.exec(dice);
  if (!m) throw new Error("Invalid healing dice");
  const [count, sides, bonus] = [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)];
  return { min: count + bonus, max: count * sides + bonus };
}

/**
 * Patch for using one item from the inventory. `auto` applies the SRD effect (a healing roll is
 * required and must lie within the dice range); `consume` only removes one from the stack.
 * Pure: the caller decides whether the campaign allows automation.
 */
export function itemUsePatch(c: UseSheet, R: RulesEngine, itemId: string, outcome: UseOutcome) {
  if (R.id !== getRuleset(c)) throw new Error(tr("Regelversion geändert.", "The ruleset changed."));
  const list = Array.isArray(c.items) ? c.items : [];
  const item = list.find(x => x.id === itemId);
  if (!item || !Number.isSafeInteger(item.qty) || item.qty < 1) {
    throw new Error(tr("Gegenstand nicht mehr im Inventar.", "The item is no longer in the inventory."));
  }
  // Removing it must not silently change AC computed elsewhere; the player unequips first.
  if ((item.equipped && item.armor) || (isActive(item) && itemEffects(R.id, item).some(e => e.kind === "ac"))) {
    throw new Error(tr("Lege den Gegenstand zuerst ab – er beeinflusst deine RK.", "Unequip the item first – it affects your AC."));
  }
  const items = item.qty > 1 ? list.map(x => x.id === itemId ? { ...x, qty: x.qty - 1 } : x) : list.filter(x => x.id !== itemId);
  if (outcome.kind === "consume") return { patch: { items } as UsePatch, gained: 0, rule: undefined };
  const rule = itemUseRule(R.id, item);
  if (outcome.kind !== "auto" || !rule) throw new Error(tr("Für diesen Gegenstand gibt es keine Automatik.", "This item has no automatic effect."));
  if (rule.effect.kind === "heal") {
    const { min, max } = healingRange(rule.effect.dice);
    const rolled = outcome.rolled;
    if (typeof rolled !== "number" || !Number.isSafeInteger(rolled) || rolled < min || rolled > max) {
      throw new Error(tr(`Der Wurf muss zwischen ${min} und ${max} liegen.`, `The roll must be between ${min} and ${max}.`));
    }
    // Shared HP rules: dead characters, invalid HP, exhaustion cap and death-save reset.
    const hp = hpPatch(c, R, { kind: "heal", amount: rolled });
    return { patch: { ...hp, items } as UsePatch, gained: (hp.currentHp ?? c.currentHp) - c.currentHp, rule };
  }
  const saves = c.deathSaves;
  if (saves?.fail === 3 || c.exhaustion === 6) throw new Error(tr("Der Charakter ist tot.", "The character is dead."));
  const before = Number.isSafeInteger(c.tempHp) && c.tempHp > 0 ? c.tempHp : 0;
  const patch: UsePatch = { items };
  if (rule.effect.amount > before) patch.tempHp = rule.effect.amount;
  return { patch, gained: Math.max(0, rule.effect.amount - before), rule };
}

/**
 * Whether the automatic path is offered. Solo characters (no campaign) get maximum automation;
 * a campaign whose settings are still loading or belong to another campaign is "loading", never
 * borrowed. `policyOn` is enabled(settings.automation, "items") of the loaded campaign.
 * `failedId` is the campaign whose settings could not be read (deleted, no access): "unavailable"
 * says so instead of promising a load that will not come. Manual use stays possible in every state.
 */
export function itemAutomation(campaignId: string | null | undefined, loadedId: string | undefined, policyOn: boolean,
  failedId?: string): ItemAutomation {
  if (!campaignId) return "on";
  if (campaignId === loadedId) return policyOn ? "on" : "off";
  return campaignId === failedId ? "unavailable" : "loading";
}
export type ItemAutomation = "on" | "off" | "loading" | "unavailable";

/** Locale-lazy text, re-read when the language changes (the sheet's Copy). */
type Text = () => string;

/**
 * The result of one use as a sheet notice. It lives outside the item's own controls, because using
 * the last one removes the item and those controls with it. `total` is the healing roll, if any.
 */
export function itemUseNotice(item: InventoryItem, rule: ItemUseRule | undefined, outcome: UseOutcome, gained: number):
  { label: Text; detail: Text; kind?: "heal"; total?: number } {
  const name = item.name;
  const last = item.qty <= 1;
  const rolled = outcome.kind === "auto" ? outcome.rolled : undefined;
  const effect = outcome.kind === "auto" ? rule?.effect : undefined;
  const main = (): string => !effect
    ? tr("Ein Stück verbraucht. Wirkung bitte selbst eintragen.", "One used. Enter any effect yourself.")
    : effect.kind === "temp"
      ? gained > 0 ? tr(`${gained} temporäre TP erhalten`, `Gained ${gained} temporary HP`)
        : tr("Deine temporären TP sind bereits höher – sie bleiben.", "Your temporary HP are already higher and stay.")
      : tr(`+${gained} TP${rolled !== undefined ? ` (Wurf ${rolled})` : ""}`, `+${gained} HP${rolled !== undefined ? ` (roll ${rolled})` : ""}`);
  const detail = () => [main(), last && effect ? tr("Letztes Stück verbraucht", "Last one used") : ""].filter(Boolean).join(" · ");
  return {
    label: () => name, detail,
    ...(effect?.kind === "heal" && { kind: "heal" as const, total: rolled }),
  };
}
