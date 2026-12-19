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
import { impliedConditions } from "./conditionPlay";
import type { RollResult } from "./dice";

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
export type AttackMode = "normal" | "advantage" | "disadvantage";
/** Distance between caster and target as the DM states it. "unknown" never counts as either. */
export type Distance = "unknown" | "within5" | "beyond5";

// Condition rules of SRD 5.1 and SRD 5.2.1 (identical for these lists unless noted).
/** Target conditions that give attack rolls against it Advantage, regardless of distance. */
const TARGET_ADVANTAGE = ["Blinded", "Paralyzed", "Petrified", "Restrained", "Stunned", "Unconscious"];
/** Target conditions that make a hit a Critical Hit if the attacker is within 5 feet. */
const CRIT_WITHIN_5 = ["Paralyzed", "Unconscious"];
/** Caster conditions that give its own attack rolls Disadvantage without further circumstances.
 *  Frightened (source in sight) and SRD 5.2.1 Grappled (other targets) stay with the DM. */
const CASTER_DISADVANTAGE = ["Blinded", "Poisoned", "Prone", "Restrained"];
/** Target conditions that make Strength and Dexterity saving throws fail automatically. */
const AUTO_FAIL_STR_DEX = ["Paralyzed", "Petrified", "Stunned", "Unconscious"];

export type SituationReason =
  | { kind: "advantage"; condition: string }            // target condition
  | { kind: "disadvantage"; condition: string; caster: boolean }
  | { kind: "proneDistance" }                           // Prone target, distance not stated
  | { kind: "proneNear" }                               // Prone target within 5 ft: Advantage
  | { kind: "critWithin5"; condition: string }          // hits are critical (distance stated)
  | { kind: "critDistance"; condition: string }         // would crit within 5 ft, distance not stated
  | { kind: "resistance"; condition: string }
  | { kind: "autoFail"; condition: string };

export interface AttackSituation {
  /** Suggested attack mode; Advantage and Disadvantage cancel each other (SRD). */
  mode: AttackMode;
  /** A hit is a Critical Hit: only with an explicit "within5" against Paralyzed/Unconscious. */
  critOnHit: boolean;
  /** Suggested damage adjustment (Petrified: resistance to all damage). */
  modifier: Modifier;
  /** Strength/Dexterity save of the target fails automatically. */
  autoFailSave: boolean;
  /** The distance changes the result (Prone, Paralyzed, Unconscious), so the panel asks for it. */
  distanceMatters: boolean;
  reasons: SituationReason[];
}

export interface SituationInput {
  ruleset: Ruleset;
  form: DamageSpell["form"];
  save?: SaveAbility;
  /** Conditions on the target and the caster as set in the tracker. */
  target: readonly string[];
  caster?: readonly string[];
  distance: Distance;
  /** Campaign condition automation; off means nothing is suggested. */
  enabled: boolean;
}

/** What the target's and caster's conditions suggest for one cast. Only suggestions: the panel
 *  preselects them and the DM can override every one. Distance is never assumed. */
export function attackSituation(input: SituationInput): AttackSituation {
  const none: AttackSituation = { mode: "normal", critOnHit: false, modifier: "none", autoFailSave: false,
    distanceMatters: false, reasons: [] };
  if (!input.enabled) return none;
  const target = [...input.target, ...impliedConditions([...input.target], input.ruleset)];
  const caster = input.caster ?? [];
  const reasons: SituationReason[] = [];
  const out = { ...none, reasons };
  if (target.includes("Petrified")) {
    out.modifier = "resistant";
    reasons.push({ kind: "resistance", condition: "Petrified" });
  }
  if (input.form === "save") {
    const fail = input.save === "Dexterity" ? AUTO_FAIL_STR_DEX.find(c => target.includes(c)) : undefined;
    if (fail) { out.autoFailSave = true; reasons.push({ kind: "autoFail", condition: fail }); }
    return out;
  }
  let adv = false;
  let dis = false;
  for (const c of TARGET_ADVANTAGE) if (target.includes(c)) { adv = true; reasons.push({ kind: "advantage", condition: c }); }
  for (const c of CASTER_DISADVANTAGE) if (caster.includes(c)) { dis = true; reasons.push({ kind: "disadvantage", condition: c, caster: true }); }
  if (target.includes("Prone")) {
    out.distanceMatters = true;
    if (input.distance === "within5") { adv = true; reasons.push({ kind: "proneNear" }); }
    else if (input.distance === "beyond5") { dis = true; reasons.push({ kind: "disadvantage", condition: "Prone", caster: false }); }
    else reasons.push({ kind: "proneDistance" });
  }
  const crit = CRIT_WITHIN_5.find(c => target.includes(c));
  if (crit) {
    out.distanceMatters = true;
    if (input.distance === "within5") { out.critOnHit = true; reasons.push({ kind: "critWithin5", condition: crit }); }
    else if (input.distance === "unknown") reasons.push({ kind: "critDistance", condition: crit });
  }
  out.mode = adv === dis ? "normal" : adv ? "advantage" : "disadvantage";
  return out;
}

export interface CastInput extends CastChoice {
  spell: DamageSpell;
  /** Spell attack bonus (attack spells). */
  attackBonus?: number;
  /** Target AC; without it the DM decides hit or miss. */
  targetAc?: number;
  /** Attack spells: roll one d20 or two and keep the higher/lower. Default "normal". */
  mode?: AttackMode;
  /** Attack spells: a hit is a Critical Hit (explicit DM choice, e.g. Paralyzed within 5 ft). */
  critOnHit?: boolean;
  /** Spell save DC (save spells). */
  saveDc?: number;
  /** Target's save bonus; without it the DM decides the save. */
  saveBonus?: number;
  /** Save spells: the save fails automatically (e.g. Dexterity save of a Paralyzed target). */
  autoFailSave?: boolean;
}

export interface D20 { value: number; bonus: number; total: number }
export interface CastResult {
  spell: DamageSpell;
  slotLevel?: number;
  casterLevel?: number;
  /** `value` is the kept d20; `rolls` all d20s in roll order. `critical` = natural 20 or `autoCrit`. */
  attack?: D20 & { ac?: number; critical: boolean; autoCrit: boolean; mode: AttackMode; rolls: number[] };
  save?: D20 & { dc: number };
  /** The save failed automatically; no d20 was rolled. */
  autoFailSave?: boolean;
  /** Outcome computed from the dice; undefined when the DM has to decide (no AC / no save bonus). */
  rolledOutcome?: "hit" | "miss" | "success" | "fail";
  damage: { sides: number; values: number[]; total: number };
}

/** Rolls attack or save and damage once. Critical hits (natural 20 on the kept die, or an explicit
 *  crit on hit) roll the damage dice twice; the doubled dice only count when the attack hits. */
export function castDamageSpell(input: CastInput, rng: Rng): CastResult {
  const { spell } = input;
  const count = damageDice(spell, input);
  const base = { spell, ...(spell.level ? { slotLevel: input.slotLevel } : { casterLevel: input.casterLevel }) };
  let critical = false;
  let result: Omit<CastResult, "damage">;
  if (spell.form === "attack") {
    if (!whole(input.attackBonus, -10, 30)) throw new Error("attack-bonus");
    const mode = input.mode ?? "normal";
    if (mode !== "normal" && mode !== "advantage" && mode !== "disadvantage") throw new Error("attack-mode");
    const rolls = mode === "normal" ? [rng(20)] : [rng(20), rng(20)];
    const value = mode === "advantage" ? Math.max(...rolls) : mode === "disadvantage" ? Math.min(...rolls) : rolls[0];
    const total = value + input.attackBonus;
    const ac = whole(input.targetAc, 0, 50) ? input.targetAc : undefined;
    const autoCrit = input.critOnHit === true;
    critical = value === 20 || autoCrit;
    const rolledOutcome = value === 20 ? "hit" : value === 1 ? "miss"
      : ac === undefined ? undefined : total >= ac ? "hit" : "miss";
    result = { ...base, attack: { value, bonus: input.attackBonus, total, ...(ac !== undefined && { ac }), critical,
      autoCrit, mode, rolls }, ...(rolledOutcome && { rolledOutcome }) };
  } else {
    if (!whole(input.saveDc, 1, 40)) throw new Error("save-dc");
    if (input.autoFailSave) {
      result = { ...base, autoFailSave: true, rolledOutcome: "fail" };
    } else if (whole(input.saveBonus, -10, 30)) {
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

const signed = (n: number) => (n ? (n > 0 ? `+${n}` : `${n}`) : "");

/** The attack d20 for the roll bus and dice overlay: both dice with their kept flag on Advantage or
 *  Disadvantage, like dice.roll(). Critical Hit is marked for a natural 20, or for an explicit crit
 *  once the hit is known from the AC. Undefined for save spells. */
export function attackRollResult(result: CastResult): RollResult | undefined {
  const a = result.attack;
  if (!a) return undefined;
  const keptIndex = a.rolls.length === 1 ? 0 : a.rolls.indexOf(a.value);
  const crit = a.value === 20 || (a.autoCrit && result.rolledOutcome === "hit");
  return {
    expression: `1d20${signed(a.bonus)}`, mode: a.mode === "advantage" ? "adv" : a.mode === "disadvantage" ? "dis" : "normal",
    total: a.total, modifier: a.bonus, nat20: a.value === 20, nat1: a.value === 1,
    rolls: a.rolls.map((value, i) => ({ sides: 20, value, kept: i === keptIndex })),
    ...(crit && { criticalHit: true }),
  };
}

/** The target's saving throw d20 for the roll bus. Undefined when no save was rolled. */
export function saveRollResult(result: CastResult): RollResult | undefined {
  const s = result.save;
  if (!s) return undefined;
  return { expression: `1d20${signed(s.bonus)}`, mode: "normal", total: s.total, modifier: s.bonus,
    nat20: s.value === 20, nat1: s.value === 1, rolls: [{ sides: 20, value: s.value, kept: true }] };
}

/** Every damage die, doubled ones included, for the roll bus. */
export const damageRollResult = (result: CastResult): RollResult => ({
  expression: diceText(result), mode: "normal", total: result.damage.total, modifier: 0, nat20: false, nat1: false,
  rolls: result.damage.values.map(value => ({ sides: result.damage.sides, value, kept: true })),
});

/** The DM's outcome for one cast, with the target AC shown when it was picked (attack spells). */
export interface SpellChoice { value: Outcome; ac: number | undefined }

/** Attack spells only: the transaction refuses the hit unless the target's effective AC still
 *  equals expectedAc (undefined = no AC), like a monster hit in groupDamageResult. */
export interface ApplyGuard { expectedAc: number | undefined }

/** no-target: removed from the encounter · no-hp: no tracked HP · review: the AC changed since the
 *  roll or since the DM's choice, so the DM confirms the outcome again · outcome: none chosen yet. */
export type SpellApplyBlock = "no-target" | "no-hp" | "review" | "outcome";

export interface SpellApplyPlan {
  /** AC the attack was rolled against, and the target's latest effective AC (attack spells). */
  rolledAc?: number;
  currentAc?: number;
  /** The latest AC differs from the AC at the roll (known ↔ unknown counts too). */
  acChanged: boolean;
  /** The outcome is no longer confirmed for the latest AC; nothing applies until the DM picks again. */
  review: boolean;
  /** The existing roll compared with the latest AC; natural 20/1 hold. Undefined = the DM decides. */
  suggested?: Outcome;
  /** The outcome that applies now, if any. */
  outcome?: Outcome;
  amount?: number;
  blocked?: SpellApplyBlock;
  guard?: ApplyGuard;
}

const validOutcome = (spell: DamageSpell, o: unknown): o is Outcome => spell.form === "attack"
  ? o === "hit" || o === "miss" : o === "success" || o === "fail";

/**
 * What one shown cast would apply to its target now, without rerolling. Attack spells compare the
 * existing total with the target's latest effective AC (Shield, SRD 5.1 / 5.2.1, counts against the
 * triggering attack): whenever that AC differs from the AC the outcome was settled for – the roll's
 * own AC, or the AC shown when the DM picked an outcome – the outcome is cleared until the DM picks
 * again, even after an earlier manual override. Save spells never look at AC and keep the DM's choice.
 */
export function spellApplyPlan(result: CastResult, { target, choice, modifier = "none" }: {
  target?: { ac?: number; hp?: number }; choice?: SpellChoice; modifier?: Modifier;
}): SpellApplyPlan {
  const picked = choice && validOutcome(result.spell, choice.value) ? choice : undefined;
  let plan: SpellApplyPlan;
  if (result.attack) {
    const a = result.attack;
    const rolledAc = a.ac;
    const currentAc = target && whole(target.ac, 0, 50) ? target.ac : undefined;
    const ac = target ? currentAc : rolledAc;
    const suggested: Outcome | undefined = a.value === 20 ? "hit" : a.value === 1 ? "miss"
      : ac === undefined ? undefined : a.total >= ac ? "hit" : "miss";
    const settledFor = picked ? picked.ac : rolledAc;
    const review = !!target && settledFor !== currentAc;
    const outcome = review ? undefined : picked ? picked.value : result.rolledOutcome;
    plan = { ...(rolledAc !== undefined && { rolledAc }), ...(currentAc !== undefined && { currentAc }),
      acChanged: !!target && rolledAc !== currentAc, review, ...(suggested && { suggested }), ...(outcome && { outcome }),
      guard: { expectedAc: currentAc } };
  } else {
    const outcome = picked ? picked.value : result.rolledOutcome;
    plan = { acChanged: false, review: false, ...(result.rolledOutcome && { suggested: result.rolledOutcome }), ...(outcome && { outcome }) };
  }
  if (plan.outcome) plan.amount = finalDamage(result, plan.outcome, modifier);
  plan.blocked = !target ? "no-target" : target.hp === undefined ? "no-hp"
    : plan.review ? "review" : plan.outcome === undefined ? "outcome" : undefined;
  if (!plan.blocked) delete plan.blocked;
  return plan;
}

/** The caller's apply callback: void (synchronous patch) or a transactional Promise<boolean>.
 *  Attack spells pass a guard; the caller must refuse the write when the AC no longer matches. */
export type ApplyDamage = (targetId: string, amount: number, guard?: ApplyGuard) => void | Promise<boolean>;

/** Runs an apply callback and settles it to success. void and true succeed; false, a rejected
 *  promise or a thrown error fail, so the panel keeps the cast open for a retry. */
export async function settleApply(run: () => void | Promise<boolean>): Promise<boolean> {
  try {
    const out = await run();
    return out === undefined || out === true;
  } catch {
    return false;
  }
}
