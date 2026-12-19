// Monster attack automation from the open SRD stat blocks shipped in src/data/officialSrd
// (SRD 5.1 and SRD 5.2.1 by Wizards of the Coast LLC, CC-BY-4.0; German translations of the same).
// Pure helpers: parse attacks and combat stats from a stat block, roll an attack with an injectable die.
import { enabled, type Automation } from "./automation";
import { impliedConditions, type Ruleset } from "./conditionPlay";
import type { RollMode, RollResult, DieRoll } from "./dice";
import type { Modifier } from "./spellDamage";
import type { Combatant } from "./types";

/** One entry of officialSrd/(de/)monsters-*.json. */
export interface SrdMonster {
  id: string;
  name: string;
  classification: string;
  armor: string;
  hp: string;
  speed?: string;
  cr: string;
  initiative: string | null;
  page: number;
  statBlock: string;
}

export type MonsterSection = "traits" | "actions" | "bonus" | "reactions" | "legendary" | "lair";

/**
 * undefined: always rolled on a hit · advantage: rolled only when the attack had Advantage ·
 * alternative: replaces the main damage under a condition (e.g. two hands) · conditional: depends on
 * something the app does not know (a save, a target type) – both are shown, the DM rolls them.
 */
export type DamageWhen = "advantage" | "alternative" | "conditional";

export interface MonsterDamage {
  average: number;
  /** Normalized dice ("2d6+5"); empty for fixed damage such as "1 Piercing damage". */
  dice: string;
  /** Damage type word as printed in the dataset's language ("Slashing", "slashing", "Hieb"). */
  type: string;
  when?: DamageWhen;
}

export interface MonsterAttack {
  name: string;
  section: MonsterSection;
  range: "melee" | "ranged" | "melee-or-ranged";
  bonus: number;
  damage: MonsterDamage[];
  /** The whole stat block line, for display and for the manual path. */
  text: string;
}

const SECTIONS: Record<string, MonsterSection> = {
  "Traits": "traits", "Merkmale": "traits",
  "Actions": "actions", "Aktionen": "actions",
  "Bonus Actions": "bonus", "Bonusaktionen": "bonus",
  "Reactions": "reactions", "Reaktionen": "reactions",
  "Legendary Actions": "legendary", "Legendäre Aktionen": "legendary",
  "Lair Actions": "lair", "Hortaktionen": "lair",
};

const signed = (text: string) => Number(text.replace("−", "-").replace(/^\+/, ""));
const normalizeDice = (text: string) => text.replace(/\s+/g, "").replace(/W/g, "d").replace(/[−–]/g, "-");

const ATTACK_EN = /^(.+?)\. (Melee or Ranged|Melee|Ranged) (?:Weapon |Spell )?Attack(?: Roll)?: ([+−-]\d+)/;
const ATTACK_DE = /^(.+?): (Nah- oder Fernkampf|Nahkampf|Fernkampf)-?(?:[Ww]affen|[Zz]auber)?angriff(?:swurf)?: ([+−-]\d+)/;
// "12 (2d6 + 5) Bludgeoning damage", "1 piercing damage", "5 (1W6+2) Hiebschaden", "1 Stichschaden".
const DAMAGE_EN = /(\d+)(?: \((\d+d\d+(?: ?[+−–-] ?\d+)?)\))? ([A-Za-z]+) damage/g;
const DAMAGE_DE = /(\d+)(?: \((\d+W\d+(?: ?[+−–-] ?\d+)?)\))? (\p{Lu}\p{Ll}*?)schaden/gu;
const ADVANTAGE = /attack roll had Advantage|Angriffswurf im Vorteil/i;
const IF = /\b(if|when|unless|wenn|falls|sofern)\b/i;

/** Wrapped PDF lines continue with a lower-case word; join them back to their entry. */
function entries(statBlock: string): string[] {
  const out: string[] = [];
  for (const line of statBlock.split("\n")) {
    if (out.length && /^\p{Ll}/u.test(line) && !(line in SECTIONS)) out[out.length - 1] += " " + line;
    else out.push(line);
  }
  return out;
}

function parseDamage(hit: string, german: boolean): MonsterDamage[] {
  // Only the first sentence of the Hit text; later sentences are riders (saves, ongoing effects).
  const first = hit.split(/\.\s+(?=\p{Lu})/u)[0];
  const matches = [...first.matchAll(german ? DAMAGE_DE : DAMAGE_EN)];
  return matches.map((m, i) => {
    const part: MonsterDamage = { average: Number(m[1]), dice: m[2] ? normalizeDice(m[2]) : "", type: m[3] };
    if (i === 0) return part;
    const before = matches[i - 1];
    const connector = first.slice(before.index! + before[0].length, m.index).replace(/[,;]/g, "").trim().toLowerCase();
    const after = first.slice(m.index! + m[0].length, matches[i + 1]?.index ?? first.length);
    if (connector === "or" || connector === "oder") part.when = "alternative";
    else if (connector !== "plus" && connector !== "and" && connector !== "und") part.when = "conditional";
    else if (ADVANTAGE.test(after)) part.when = "advantage";
    else if (IF.test(after)) part.when = "conditional";
    return part;
  });
}

/** Every attack with an attack roll in the stat block (actions, bonus actions, reactions, legendary actions). */
export function monsterAttacks(monster: Pick<SrdMonster, "statBlock">): MonsterAttack[] {
  const result: MonsterAttack[] = [];
  let section: MonsterSection = "traits";
  for (const line of entries(monster.statBlock)) {
    if (line in SECTIONS) { section = SECTIONS[line]; continue; }
    const en = ATTACK_EN.exec(line);
    const match = en ?? ATTACK_DE.exec(line);
    if (!match) continue;
    const german = !en;
    const kind = match[2];
    const hitAt = line.search(german ? /Treffer: / : /Hit: /);
    result.push({
      name: match[1].trim(),
      section,
      range: /or|oder/.test(kind) ? "melee-or-ranged" : /Melee|Nahkampf/.test(kind) ? "melee" : "ranged",
      bonus: signed(match[3]),
      damage: hitAt < 0 ? [] : parseDamage(line.slice(hitAt), german),
      text: line,
    });
  }
  return result;
}

export interface MonsterCombatStats {
  ac?: number;
  hp?: number;
  hpDice?: string;
  initiativeBonus: number;
}

export function monsterCombatStats(monster: SrdMonster): MonsterCombatStats {
  const ac = parseInt(monster.armor, 10);
  const hp = parseInt(monster.hp, 10);
  const dice = /\(([^)]+)\)/.exec(monster.hp)?.[1];
  // SRD 5.2.1 prints Initiative; SRD 5.1 uses the Dexterity modifier.
  const printed = monster.initiative && /^[+−-]\d+/.exec(monster.initiative)?.[0];
  const dex = /(?:DEX|GES) \d+ \(([+−-]\d+)/.exec(monster.statBlock)?.[1];
  return {
    ...(Number.isFinite(ac) && { ac }),
    ...(Number.isFinite(hp) && { hp }),
    ...(dice && { hpDice: normalizeDice(dice) }),
    initiativeBonus: printed ? signed(printed) : dex ? signed(dex) : 0,
  };
}

export type Die = (sides: number) => number;
const randomDie: Die = (sides) => Math.floor(Math.random() * sides) + 1;
const withModifier = (base: string, modifier: number) => base + (modifier > 0 ? `+${modifier}` : modifier < 0 ? `${modifier}` : "");

/** Rolls "XdY(+Z)" (or a fixed number) with the given die; critical doubles the dice, not the modifier. */
function rollDamage(part: MonsterDamage, critical: boolean, die: Die): RollResult {
  const m = /^(\d+)d(\d+)([+-]\d+)?$/.exec(part.dice);
  if (!m) {
    return { expression: String(part.average), mode: "normal", total: part.average, rolls: [], modifier: part.average, nat20: false, nat1: false };
  }
  const count = Number(m[1]) * (critical ? 2 : 1);
  const sides = Number(m[2]);
  const modifier = Number(m[3] ?? 0);
  const rolls: DieRoll[] = Array.from({ length: count }, () => ({ sides, value: die(sides), kept: true }));
  const total = Math.max(0, rolls.reduce((sum, d) => sum + d.value, modifier));
  return { expression: withModifier(`${count}d${sides}`, modifier), mode: "normal", total, rolls, modifier, nat20: false, nat1: false };
}

function rollD20(bonus: number, mode: RollMode, die: Die): RollResult {
  const rolls: DieRoll[] = [{ sides: 20, value: die(20), kept: true }];
  if (mode !== "normal") {
    rolls.push({ sides: 20, value: die(20), kept: true });
    const drop = (mode === "adv") === (rolls[0].value < rolls[1].value) ? 0 : 1;
    rolls[drop].kept = false;
  }
  const kept = rolls.find((d) => d.kept)!.value;
  return { expression: withModifier("1d20", bonus), mode, total: kept + bonus, rolls, modifier: bonus, nat20: kept === 20, nat1: kept === 1 };
}

/** The DM's explicit distance between attacker and target; undefined means unknown and is never assumed. */
export type TargetDistance = "within5" | "beyond5";
/** "auto" follows the target's conditions; normal/adv/dis is the DM's manual choice and wins. */
export type AttackModeChoice = RollMode | "auto";

export interface TargetAttackPlan {
  mode: RollMode;
  /** true when mode comes from the conditions ("auto"), false for a manual choice. */
  automatic: boolean;
  /** Conditions (set or implied) granting Advantage / imposing Disadvantage on this attack. */
  advantage: string[];
  disadvantage: string[];
  /** A hit is a Critical Hit: Paralyzed or Unconscious target and the DM said "within 5 ft". */
  critOnHit: boolean;
  /** The target has a condition whose effect depends on a distance the DM has not given. */
  needsDistance: boolean;
}

/** Blindsight or Truesight in the Senses line (SRD 5.1 / 5.2.1, English or German). */
export function monsterSeesInvisible(monster: Pick<SrdMonster, "statBlock">): boolean {
  const senses = /\b(?:Senses|Sinne)\b([^\n]*)/.exec(monster.statBlock)?.[1].split(/passive/i)[0] ?? "";
  return /blindsight|truesight|blindsicht|wahrer blick/i.test(senses);
}

/**
 * Advantage, Disadvantage and automatic crits from the target's conditions, per SRD 5.1 / 5.2.1:
 * attacks against Blinded, Paralyzed, Petrified, Restrained, Stunned or Unconscious creatures have
 * Advantage; against Prone ones Advantage within 5 ft, else Disadvantage; against Invisible ones
 * Disadvantage unless the attacker perceives it; a hit within 5 ft on Paralyzed or Unconscious is a
 * Critical Hit. Advantage and Disadvantage cancel. Attacker conditions and other sources stay with the DM.
 */
export function targetAttackPlan({ choice = "auto", conditions = [], ruleset, distance, conditionsEnabled = true, seesInvisible = false }: {
  choice?: AttackModeChoice; conditions?: string[]; ruleset: Ruleset; distance?: TargetDistance;
  conditionsEnabled?: boolean; seesInvisible?: boolean;
}): TargetAttackPlan {
  const manual = choice === "auto" ? undefined : choice;
  if (!conditionsEnabled) {
    return { mode: manual ?? "normal", automatic: !manual, advantage: [], disadvantage: [], critOnHit: false, needsDistance: false };
  }
  const all = [...conditions, ...impliedConditions(conditions, ruleset)];
  const has = (c: string) => all.includes(c);
  const advantage = ["Blinded", "Paralyzed", "Petrified", "Restrained", "Stunned", "Unconscious"].filter(has);
  const disadvantage: string[] = [];
  if (has("Prone") && distance === "within5") advantage.push("Prone");
  if (has("Prone") && distance === "beyond5") disadvantage.push("Prone");
  if (has("Invisible") && !seesInvisible) disadvantage.push("Invisible");
  const critCondition = has("Paralyzed") || has("Unconscious");
  const auto: RollMode = advantage.length && !disadvantage.length ? "adv" : disadvantage.length && !advantage.length ? "dis" : "normal";
  return {
    mode: manual ?? auto, automatic: !manual, advantage, disadvantage,
    critOnHit: critCondition && distance === "within5",
    needsDistance: !distance && (critCondition || has("Prone")),
  };
}

export interface MonsterAttackRoll {
  attack: RollResult;
  critical: boolean;
  /** critOnHit was asked but no AC is known: the DM doubles the damage dice if it hits. */
  criticalIfHit?: true;
  /** undefined while no target AC is known; the DM compares the total then. */
  hit?: boolean;
  /** Rolled damage parts (empty on a known miss). Alternative and conditional parts are never rolled. */
  damage: { part: MonsterDamage; result: RollResult }[];
  total: number;
}

export function rollMonsterAttack(attack: MonsterAttack,
  { mode = "normal", targetAc, critOnHit = false, rng = randomDie }:
  { mode?: RollMode; targetAc?: number; /** from targetAttackPlan: any hit is a Critical Hit */ critOnHit?: boolean; rng?: Die } = {}): MonsterAttackRoll {
  const d20 = rollD20(attack.bonus, mode, rng);
  // Both SRD 5.1 and 5.2.1: a natural 20 hits and is a Critical Hit, a natural 1 misses.
  const hit = d20.nat20 ? true : d20.nat1 ? false : targetAc === undefined ? undefined : d20.total >= targetAc;
  const critical = d20.nat20 || (critOnHit && hit === true);
  if (critical) d20.criticalHit = true;
  const damage = hit === false ? [] : attack.damage
    .filter((part) => !part.when || (part.when === "advantage" && mode === "adv"))
    .map((part) => ({ part, result: rollDamage(part, critical, rng) }));
  return {
    attack: d20, critical, ...(critOnHit && hit === undefined && { criticalIfHit: true as const }),
    hit, damage, total: damage.reduce((sum, d) => sum + d.result.total, 0),
  };
}

/** The DM's hit decision for applying a roll; it overrides the suggestion from the current AC. */
export type HitDecision = "hit" | "miss";

/**
 * Why a roll cannot be applied now: no-target (none chosen or removed from the tracker) · no-hp ·
 * decide (no known hit, the DM must decide) · miss · not-rolled (a hit was decided on a rolled miss, so
 * no damage exists – never rolled behind the DM's back) · critical-unrolled (a "critical if it hits" roll
 * without AC: the doubled dice were never rolled) · no-damage (nothing left after adjustments).
 */
export type ApplyBlock = "no-target" | "no-hp" | "decide" | "miss" | "not-rolled" | "critical-unrolled" | "no-damage";

export interface MonsterApplyPart { type: string; rolled: number; amount: number }

export interface MonsterApplyPlan {
  /** From the natural 20/1 or the target's current AC; undefined when neither tells. */
  suggested?: HitDecision;
  decision?: HitDecision;
  /** Damage to subtract from the target's HP; undefined while blocked for a reason other than miss/no-damage. */
  amount?: number;
  blocked?: ApplyBlock;
  /** Rolled damage grouped by type, after the target's adjustments. */
  parts: MonsterApplyPart[];
  /** Alternative or conditional parts of the attack that stay with the DM and are never applied. */
  manualRiders: number;
}

/**
 * What applying a rolled attack to the target would do. The hit is re-evaluated against the target's
 * current AC (a Shield cast after the roll counts); natural 20/1 hold. Resistance halves (rounded down),
 * Vulnerability doubles and Immunity removes damage per damage type (SRD 5.1 / 5.2.1).
 */
export function monsterApplyPlan(attack: MonsterAttack, roll: MonsterAttackRoll,
  { target, decision, modifiers = {} }: { target?: { ac?: number; hp?: number }; decision?: { value: HitDecision; ac: number | undefined }; modifiers?: Record<string, Modifier> }): MonsterApplyPlan {
  const manualRiders = attack.damage.filter((d) => d.when === "alternative" || d.when === "conditional").length;
  const d20 = roll.attack;
  const suggested: HitDecision | undefined = d20.nat20 ? "hit" : d20.nat1 ? "miss"
    : target?.ac === undefined ? undefined : d20.total >= target.ac ? "hit" : "miss";
  const chosen = decision ? (decision.ac === target?.ac ? decision.value : undefined) : suggested;
  const base = { suggested, decision: chosen, parts: [] as MonsterApplyPart[], manualRiders };
  if (!target) return { ...base, blocked: "no-target" };
  if (target.hp === undefined) return { ...base, blocked: "no-hp" };
  if (!chosen) return { ...base, blocked: "decide" };
  if (chosen === "miss") return { ...base, amount: 0, blocked: "miss" };
  if (roll.criticalIfHit) return { ...base, blocked: "critical-unrolled" };
  if (!roll.damage.length) {
    return attack.damage.some((d) => !d.when) ? { ...base, blocked: "not-rolled" } : { ...base, amount: 0, blocked: "no-damage" };
  }
  const rolled = new Map<string, number>();
  for (const { part, result } of roll.damage) rolled.set(part.type, (rolled.get(part.type) ?? 0) + result.total);
  const parts = [...rolled].map(([type, sum]) => {
    const m = modifiers[type] ?? "none";
    const amount = m === "immune" ? 0 : m === "resistant" ? Math.floor(sum / 2) : m === "vulnerable" ? sum * 2 : sum;
    return { type, rolled: sum, amount };
  });
  const amount = parts.reduce((sum, p) => sum + p.amount, 0);
  return { ...base, parts, amount, ...(amount === 0 && { blocked: "no-damage" as const }) };
}

export type ApplyOutcome = "applied" | "failed" | "skipped";

/**
 * Applies each roll at most once: a second run while any write is pending, or for a roll already
 * applied, is skipped; a failed (false or throwing) write leaves the same roll open for a retry.
 */
export function applyGate() {
  const applied = new Set<string>();
  let pending: string | null = null;
  return {
    pending: () => pending,
    done: (id: string) => applied.has(id),
    async run(id: string, write: () => Promise<boolean>): Promise<ApplyOutcome> {
      if (pending || applied.has(id)) return "skipped";
      pending = id;
      try {
        const ok = (await write()) === true;
        if (ok) applied.add(id);
        return ok ? "applied" : "failed";
      } catch {
        return "failed";
      } finally {
        pending = null;
      }
    },
  };
}

/**
 * An action that recharges on a d6 ("Recharge 5–6", "Aufladung 6"). The app only rolls the check the DM
 * asks for; whether the action is spent or available is never stored or assumed – the DM tracks it.
 */
export interface MonsterRecharge {
  /** Entry name without the marker ("Acid Breath", "Säure versprühen"). */
  name: string;
  section: MonsterSection;
  /** Lowest d6 face that recharges the action (4, 5 or 6 in the SRD). */
  min: number;
  /** The marker in the dataset's language, normalized to an en dash ("Recharge 5–6", "Aufladung 6"). */
  label: string;
  /** The whole stat block entry, for display. */
  text: string;
}

// Only an entry that starts with "<Name> (Recharge X–6)." / "<Name> (Aufladung X–6):" with X 2–5, or "6" alone.
// Rest-based recharges and anything mid-sentence are not d6 recharges and are left out.
const RECHARGE = /^([^().:\n]{1,80}?) \((Recharge|Aufladung) (?:([2-5])[–-]6|(6))\)[.:]/;

/** Every Recharge X–6 entry of the stat block, in order. */
export function monsterRecharges(monster: Pick<SrdMonster, "statBlock">): MonsterRecharge[] {
  const result: MonsterRecharge[] = [];
  let section: MonsterSection = "traits";
  for (const line of entries(monster.statBlock)) {
    if (line in SECTIONS) { section = SECTIONS[line]; continue; }
    const m = RECHARGE.exec(line);
    if (!m) continue;
    const min = Number(m[3] ?? m[4]);
    result.push({ name: m[1].trim(), section, min, label: `${m[2]} ${min === 6 ? "6" : `${min}–6`}`, text: line });
  }
  return result;
}

/** One d6 for a recharge check the DM asked for; success when it shows the recharge's lowest face or more. */
export function rollRecharge(recharge: Pick<MonsterRecharge, "min">, rng: Die = randomDie): { result: RollResult; success: boolean } {
  const value = rng(6);
  return {
    result: { expression: "1d6", mode: "normal", total: value, rolls: [{ sides: 6, value, kept: true }], modifier: 0, nat20: false, nat1: false },
    success: value >= recharge.min,
  };
}

/** A new initiative entry in exactly the existing Combatant shape, plus the initiative roll to emit. */
export function toCombatant(monster: SrdMonster, id: string, rng: Die = randomDie): { combatant: Combatant; roll: RollResult } {
  const stats = monsterCombatStats(monster);
  const roll = rollD20(stats.initiativeBonus, "normal", rng);
  return {
    combatant: {
      id, name: monster.name, initiative: roll.total,
      ...(stats.hp !== undefined && { hp: stats.hp, maxHp: stats.hp }),
      ...(stats.ac !== undefined && { ac: stats.ac }),
      isPlayer: false, conditions: [],
    },
    roll,
  };
}

/**
 * solo: no campaign, automation on · loading: the campaign's settings are not loaded yet (or belong to a
 * campaign we just switched away from) – never borrow them · on/off: the campaign's "monsters" area.
 */
export type MonsterAutomation = "solo" | "loading" | "on" | "off";

export function monsterAutomation(campaignId: string | null | undefined, loadedId: string | undefined,
  policy: Automation | undefined): MonsterAutomation {
  if (!campaignId) return "solo";
  if (campaignId !== loadedId) return "loading";
  return enabled(policy, "monsters") ? "on" : "off";
}
