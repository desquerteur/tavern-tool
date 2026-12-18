// Pure engine for single-target damage spells in the initiative tracker (campaign automation
// area "damage"). It rolls and computes only; it never writes HP, never expends spell slots and
// never adds conditions. The caller shows the full breakdown and applies the amount on an
// explicit DM click, so manual play (the HP −/+ buttons) stays untouched.
//
// Spell numbers: System Reference Document 5.1 and 5.2.1 by Wizards of the Coast LLC, CC-BY-4.0.
// Each entry is cross-checked against src/data/srd51/spells.json and src/data/spells.json in
// tests/spell-damage.test.ts.
import type { Ruleset } from "../rules/types";
import { enabled, type Automation } from "./automation";

export type SaveAbility = "Dexterity" | "Constitution";
export interface DamageSpell {
  name: string;
  level: number;              // 0 = cantrip
  form: "attack" | "save";
  range: "melee" | "ranged";
  save?: SaveAbility;
  /** What a successful save does: "none" = no damage, "half" = half damage (rounded down). */
  onSave?: "none" | "half";
  dice: number;               // base number of dice
  sides: number;
  type: string;               // SRD damage type, English
  /** Extra dice per slot level above `level` (leveled spells only). */
  perSlot?: number;
}

const cantrip = (name: string, form: DamageSpell["form"], range: DamageSpell["range"], sides: number, type: string,
  save?: SaveAbility): DamageSpell => ({ name, level: 0, form, range, dice: 1, sides, type,
  ...(save && { save, onSave: "none" as const }) });

/** Curated first slice: single target, damage resolved from known numbers, riders stay manual. */
export const DAMAGE_SPELLS: Readonly<Record<Ruleset, readonly DamageSpell[]>> = {
  // SRD 5.1 pp. 222 (Chill Touch), 242 (Fire Bolt), 248 (Guiding Bolt), 253 (Inflict Wounds),
  // 271 (Ray of Frost), 275 (Sacred Flame), 277 (Shocking Grasp).
  "5e-2014": [
    cantrip("Fire Bolt", "attack", "ranged", 10, "fire"),
    cantrip("Ray of Frost", "attack", "ranged", 8, "cold"),
    cantrip("Chill Touch", "attack", "ranged", 8, "necrotic"),
    cantrip("Shocking Grasp", "attack", "melee", 8, "lightning"),
    cantrip("Sacred Flame", "save", "ranged", 8, "radiant", "Dexterity"),
    { name: "Guiding Bolt", level: 1, form: "attack", range: "ranged", dice: 4, sides: 6, type: "radiant", perSlot: 1 },
    { name: "Inflict Wounds", level: 1, form: "attack", range: "melee", dice: 3, sides: 10, type: "necrotic", perSlot: 1 },
  ],
  // SRD 5.2.1 spell chapter: Chill Touch, Fire Bolt, Guiding Bolt, Inflict Wounds, Ray of Frost,
  // Sacred Flame, Shocking Grasp.
  "5e-2024": [
    cantrip("Fire Bolt", "attack", "ranged", 10, "fire"),
    cantrip("Ray of Frost", "attack", "ranged", 8, "cold"),
    cantrip("Chill Touch", "attack", "melee", 10, "necrotic"),
    cantrip("Shocking Grasp", "attack", "melee", 8, "lightning"),
    cantrip("Sacred Flame", "save", "ranged", 8, "radiant", "Dexterity"),
    { name: "Guiding Bolt", level: 1, form: "attack", range: "ranged", dice: 4, sides: 6, type: "radiant", perSlot: 1 },
    { name: "Inflict Wounds", level: 1, form: "save", range: "melee", save: "Constitution", onSave: "half",
      dice: 2, sides: 10, type: "necrotic", perSlot: 1 },
  ],
};

export const damageSpell = (ruleset: Ruleset, name: string) => DAMAGE_SPELLS[ruleset].find(s => s.name === name);

/** "on" = offer the panel; "off" = the DM disabled damage automation; "loading" = a campaign is
 *  selected but its settings are not loaded yet (or belong to another campaign while switching).
 *  No campaign at all (solo tracker) counts as "on", like activeArea(). */
export type DamageAutomation = "on" | "off" | "loading";
export function damageAutomation(campaignId: string | null | undefined, loadedId: string | undefined,
  policy: Partial<Automation> | undefined): DamageAutomation {
  if (!campaignId) return "on";
  if (campaignId !== loadedId) return "loading";
  return enabled(policy, "damage") ? "on" : "off";
}

const whole = (n: unknown, min: number, max: number): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= min && n <= max;

/** SRD cantrip scaling: one extra die at character levels 5, 11 and 17. */
export const cantripDice = (characterLevel: number) =>
  1 + (characterLevel >= 5 ? 1 : 0) + (characterLevel >= 11 ? 1 : 0) + (characterLevel >= 17 ? 1 : 0);

export interface CastChoice {
  /** Slot level actually expended on the sheet (leveled spells). Ignored for cantrips. */
  slotLevel?: number;
  /** Caster's character level (cantrips). Ignored for leveled spells. */
  casterLevel?: number;
}

/** Number of damage dice before a critical hit, or an Error for an invalid explicit choice. */
export function damageDice(spell: DamageSpell, choice: CastChoice): number {
  if (spell.level === 0) {
    if (!whole(choice.casterLevel, 1, 20)) throw new Error("caster-level");
    return spell.dice * cantripDice(choice.casterLevel);
  }
  if (!whole(choice.slotLevel, spell.level, 9)) throw new Error("slot-level");
  return spell.dice + (spell.perSlot ?? 0) * (choice.slotLevel - spell.level);
}

export type Rng = (sides: number) => number;
export type Modifier = "none" | "resistant" | "vulnerable" | "immune";

export interface CastInput extends CastChoice {
  spell: DamageSpell;
  /** Spell attack bonus (attack spells). */
  attackBonus?: number;
  /** Target AC; without it the DM decides hit or miss. */
  targetAc?: number;
  /** Spell save DC (save spells). */
  saveDc?: number;
  /** Target's save bonus; without it the DM decides the save. */
  saveBonus?: number;
}

export interface D20 { value: number; bonus: number; total: number }
export interface CastResult {
  spell: DamageSpell;
  slotLevel?: number;
  casterLevel?: number;
  attack?: D20 & { ac?: number; critical: boolean };
  save?: D20 & { dc: number };
  /** Outcome computed from the dice; undefined when the DM has to decide (no AC / no save bonus). */
  rolledOutcome?: "hit" | "miss" | "success" | "fail";
  damage: { sides: number; values: number[]; total: number };
}

/** Rolls attack or save and damage once. Critical hits (natural 20) roll the damage dice twice. */
export function castDamageSpell(input: CastInput, rng: Rng): CastResult {
  const { spell } = input;
  const count = damageDice(spell, input);
  const base = { spell, ...(spell.level ? { slotLevel: input.slotLevel } : { casterLevel: input.casterLevel }) };
  let critical = false;
  let result: Omit<CastResult, "damage">;
  if (spell.form === "attack") {
    if (!whole(input.attackBonus, -10, 30)) throw new Error("attack-bonus");
    const value = rng(20);
    const total = value + input.attackBonus;
    const ac = whole(input.targetAc, 0, 50) ? input.targetAc : undefined;
    critical = value === 20;
    const rolledOutcome = value === 20 ? "hit" : value === 1 ? "miss"
      : ac === undefined ? undefined : total >= ac ? "hit" : "miss";
    result = { ...base, attack: { value, bonus: input.attackBonus, total, ...(ac !== undefined && { ac }), critical },
      ...(rolledOutcome && { rolledOutcome }) };
  } else {
    if (!whole(input.saveDc, 1, 40)) throw new Error("save-dc");
    if (whole(input.saveBonus, -10, 30)) {
      const value = rng(20);
      const total = value + input.saveBonus;
      // A saving throw has no automatic success or failure on a natural 20 or 1 (SRD 5.1 / 5.2.1).
      result = { ...base, save: { value, bonus: input.saveBonus, total, dc: input.saveDc },
        rolledOutcome: total >= input.saveDc ? "success" : "fail" };
    } else {
      result = base;
    }
  }
  const values = Array.from({ length: critical ? count * 2 : count }, () => rng(spell.sides));
  return { ...result, damage: { sides: spell.sides, values, total: values.reduce((a, b) => a + b, 0) } };
}

export type Outcome = "hit" | "miss" | "success" | "fail";

/** Final damage for the chosen outcome (the rolled one or a DM override) and an explicit modifier.
 *  Half damage and resistance each round down (SRD 5.1 p. 97 / 5.2.1 "Damage and Healing"). */
export function finalDamage(result: CastResult, outcome: Outcome, modifier: Modifier = "none"): number {
  const { spell } = result;
  const valid = spell.form === "attack" ? outcome === "hit" || outcome === "miss"
    : outcome === "success" || outcome === "fail";
  if (!valid) throw new Error("outcome");
  let amount = result.damage.total;
  if (outcome === "miss") amount = 0;
  if (outcome === "success") amount = spell.onSave === "half" ? Math.floor(amount / 2) : 0;
  if (modifier === "immune") return 0;
  if (modifier === "resistant") return Math.floor(amount / 2);
  if (modifier === "vulnerable") return amount * 2;
  return amount;
}

/** A critical hit counts only when the attack is resolved as a hit. */
export const isCritical = (result: CastResult, outcome: Outcome) => !!result.attack?.critical && outcome === "hit";

/** HP after damage, clamped at 0. Undefined when the target has no tracked HP (stay manual). */
export function damagedHp(hp: number | undefined, amount: number): number | undefined {
  if (hp === undefined || !Number.isFinite(hp)) return undefined;
  if (!whole(amount, 0, 1_000_000)) throw new Error("amount");
  return Math.max(0, hp - amount);
}

/** Damage dice expression for display and the roll log, e.g. "2d10" or "8d6" on a crit. */
export const diceText = (result: CastResult) => `${result.damage.values.length}d${result.damage.sides}`;
