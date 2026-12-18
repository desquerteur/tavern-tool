import { enabled, type Automation } from "./automation";
import { tr } from "../i18n/locale";
import type { Combatant } from "./types";

// Condition automation for the initiative tracker, summarised from the condition rules of
// SRD 5.1 and SRD 5.2.1 by Wizards of the Coast LLC (CC BY 4.0). Effects are reminders and
// HP-triggered condition changes; targeting, sources and durations stay with the table.

export type Ruleset = "5e-2014" | "5e-2024";

export const CONDITIONS = [
  "Blinded", "Charmed", "Deafened", "Exhaustion", "Frightened", "Grappled", "Incapacitated", "Invisible",
  "Paralyzed", "Petrified", "Poisoned", "Prone", "Restrained", "Stunned", "Unconscious",
];

/** Solo trackers (no campaign) default on; a campaign follows its "conditions" switch, legacy = maximum. */
export function conditionsAuto(campaignId: string | undefined, policy: Automation | undefined): boolean {
  return !campaignId || enabled(policy, "conditions");
}

const has = (list: string[], c: string) => list.includes(c);
const add = (list: string[], items: string[]) => [...list, ...items.filter((c) => !has(list, c))];

export interface HpResult {
  combatant: Combatant;
  added: string[];
  removed: string[];
}

/**
 * Sets HP and applies the 0-HP rules for player characters: dropping to 0 makes them Unconscious
 * and Prone; regaining HP from 0 ends Unconscious, while they stay Prone. Monsters are left to the DM
 * (most simply die at 0 HP). Both rulesets agree here.
 */
export function afterHpChange(c: Combatant, nextHp: number, _ruleset?: Ruleset, auto = true): HpResult {
  const next: Combatant = { ...c, hp: nextHp };
  const prev = c.hp;
  if (!auto || !c.isPlayer) return { combatant: next, added: [], removed: [] };
  // Only the drop itself triggers, so a DM ruling that removed the chip at 0 HP is not undone.
  if (nextHp <= 0 && (prev === undefined || prev > 0)) {
    const added = ["Unconscious", "Prone"].filter((x) => !has(c.conditions, x));
    return { combatant: { ...next, conditions: add(c.conditions, added) }, added, removed: [] };
  }
  if (prev === 0 && nextHp > 0 && has(c.conditions, "Unconscious")) {
    return { combatant: { ...next, conditions: c.conditions.filter((x) => x !== "Unconscious") }, added: [], removed: ["Unconscious"] };
  }
  return { combatant: next, added: [], removed: [] };
}

const INCAPACITATING = ["Paralyzed", "Petrified", "Stunned", "Unconscious"];

/** Conditions that the listed ones include by rule but that are not set themselves. */
export function impliedConditions(conditions: string[], ruleset: Ruleset): string[] {
  const implied: string[] = [];
  if (conditions.some((c) => INCAPACITATING.includes(c))) implied.push("Incapacitated");
  if (ruleset === "5e-2024" && has(conditions, "Unconscious")) implied.push("Prone");
  return implied.filter((c) => !has(conditions, c));
}

export type ConditionEffect = "incapacitated" | "speed0" | "failStrDex" | "attackedAdv" | "proneDefense"
  | "autoCrit" | "attacksDis" | "resistAll";

const EFFECTS: Record<ConditionEffect, (r: Ruleset) => string[]> = {
  incapacitated: () => ["Incapacitated", ...INCAPACITATING],
  speed0: (r) => ["Grappled", "Restrained", "Paralyzed", "Petrified", "Unconscious", ...(r === "5e-2014" ? ["Stunned"] : [])],
  failStrDex: () => INCAPACITATING,
  attackedAdv: () => ["Blinded", "Restrained", ...INCAPACITATING],
  proneDefense: (r) => ["Prone", ...(r === "5e-2024" ? ["Unconscious"] : [])],
  autoCrit: () => ["Paralyzed", "Unconscious"],
  attacksDis: (r) => ["Blinded", "Frightened", "Poisoned", "Prone", "Restrained", ...(r === "5e-2024" ? ["Grappled"] : [])],
  resistAll: () => ["Petrified"],
};

/** The rule effects in play for a combatant's conditions, in a stable order. */
export function conditionEffects(conditions: string[], ruleset: Ruleset): ConditionEffect[] {
  return (Object.keys(EFFECTS) as ConditionEffect[]).filter((k) => EFFECTS[k](ruleset).some((c) => has(conditions, c)));
}

export function effectText(effect: ConditionEffect, ruleset: Ruleset): string {
  switch (effect) {
    case "incapacitated": return ruleset === "5e-2024"
      ? tr("Keine Aktionen, Bonusaktionen oder Reaktionen; Konzentration endet", "No actions, Bonus Actions or Reactions; Concentration ends")
      : tr("Keine Aktionen oder Reaktionen", "No actions or reactions");
    case "speed0": return tr("Bewegungsrate 0", "Speed 0");
    case "failStrDex": return tr("STÄ- und GES-Rettungswürfe scheitern automatisch", "Automatically fails STR and DEX saving throws");
    case "attackedAdv": return tr("Angriffe gegen sie haben Vorteil", "Attacks against it have Advantage");
    case "proneDefense": return tr("Nahangriffe (1,5 m) gegen sie mit Vorteil, sonst Nachteil", "Attacks within 5 ft have Advantage, others Disadvantage");
    case "autoCrit": return tr("Treffer aus 1,5 m sind kritisch", "Hits from within 5 ft are critical");
    case "attacksDis": return tr("Eigene Angriffe mit Nachteil (je nach Zustand)", "Own attacks have Disadvantage (per condition)");
    case "resistAll": return tr("Resistenz gegen jeden Schaden", "Resistance to all damage");
  }
}
