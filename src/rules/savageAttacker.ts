// Savage Attacker, SRD 5.2.1 p. 87 (Wizards of the Coast LLC, CC BY 4.0):
// "Once per turn when you hit a target with a weapon, you can roll the weapon's
// damage dice twice and use either roll against the target."
// Pure helpers only: grant detection and the two-set draw. Turn tracking (once per
// turn, explicit new turn, pending draw) lives in the sheet's local state.
import { BACKGROUNDS } from "../data/srd";
import { roll, rollDie, type DieRoll, type RollResult } from "../lib/dice";
import type { Character } from "../lib/types";

const FEAT = "Savage Attacker";
const LESSONS = `Lessons of the First Ones: ${FEAT} (Eldritch Invocation)`;
const FEAT_STEP = `${FEAT} (Feat)`;

export type SavageSheet = Pick<Character, "className" | "level" | "species" | "background"
  | "features" | "humanOriginFeat" | "progression"> & { ruleset?: string };
export type SavageSource = "background" | "human" | "lessons" | "feat";

const list = (v: unknown): readonly string[] => Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : [];

/** Feature lists and levels per class track; a malformed progression contributes no track. */
function tracks(c: SavageSheet): { className: string; level: number; features: readonly string[] }[] {
  const p = c.progression;
  const primary = { className: c.className, features: list(c.features) };
  if (p === undefined) return [{ ...primary, level: c.level }];
  if (!p || typeof p !== "object" || !Array.isArray(p.order) || p.order.length < 2 || p.order[0] !== c.className
    || !p.levels || !p.secondary) return [];
  const rows = p.order.map((className, i) => ({
    className, level: p.levels[className],
    features: i === 0 ? primary.features : list(p.secondary[className]?.features),
  }));
  const total = rows.reduce((n, r) => n + (Number.isInteger(r.level) && r.level > 0 ? r.level : NaN), 0);
  return total === c.level && new Set(p.order).size === p.order.length ? rows : [];
}

/** Every current grant of the 2024 feat; stale grants (wrong edition, species, class track) don't count. */
export function savageSources(c: SavageSheet): SavageSource[] {
  if (c.ruleset !== undefined && c.ruleset !== "5e-2024" && c.ruleset !== "2024") return [];
  const rows = tracks(c);
  const out: SavageSource[] = [];
  if (BACKGROUNDS.find(b => b.name === c.background)?.feat === FEAT) out.push("background");
  if (c.species === "Human" && c.humanOriginFeat?.feat === FEAT) out.push("human");
  // SRD 5.2.1 Eldritch Invocations: Lessons of the First Ones requires Warlock level 2+; it stays with the Warlock track.
  if (rows.some(r => r.className === "Warlock" && r.level >= 2 && r.features.includes(LESSONS))) out.push("lessons");
  if (rows.some(r => r.features.includes(FEAT_STEP))) out.push("feat");
  return out;
}

export const hasSavageAttacker = (c: SavageSheet) => savageSources(c).length > 0;

/** One typed damage component; `weapon` marks the weapon's own dice (else the first part is the weapon). */
export interface SavagePart { expr: string; type: string; weapon?: boolean }

export interface SavageDraw {
  parts: SavagePart[];
  /** Index of the weapon part in `parts`. */
  weapon: number;
  /** The weapon's damage dice, rolled twice. */
  sets: [DieRoll[], DieRoll[]];
  /** Flat modifier of the weapon part, counted once whichever set is used. */
  weaponModifier: number;
  /** One roll per non-weapon part (extra damage, critical riders), in part order, rolled once. */
  others: RollResult[];
  /** Set with the higher weapon-dice sum; a tie is set 0. */
  better: 0 | 1;
}

export interface SavageOutcome {
  /** One roll event: every die, the non-chosen weapon set kept: false. */
  result: RollResult;
  /** Per part in part order, for damageDetail. */
  typed: { total: number; type: string }[];
  total: number;
}

const normalize = (expr: string) => expr.toLowerCase().trim().replace(/\s*([+-])\s*/g, "$1").replace(/w(?=\d)/g, "d");

/** Plain additive weapon expressions only ("1d8+3", "2d6+1d4-1"); negative dice terms are unsupported. */
function weaponTerms(expr: string): { dice: { count: number; sides: number }[]; modifier: number } | undefined {
  const e = normalize(expr);
  if (!/^[+-]?(?:\d*d\d+|\d+)(?:[+-](?:\d*d\d+|\d+))*$/.test(e)) return undefined;
  const dice: { count: number; sides: number }[] = [];
  let modifier = 0;
  for (const [, sign, count, sides, flat] of e.matchAll(/([+-]?)(?:(\d*)d(\d+)|(\d+))/g)) {
    if (flat !== undefined) { modifier += (sign === "-" ? -1 : 1) * Number(flat); continue; }
    const n = Number(count || 1), s = Number(sides);
    if (sign === "-" || n < 1 || n > 100 || s < 2 || s > 1000) return undefined;
    dice.push({ count: n, sides: s });
  }
  return dice.length ? { dice, modifier } : undefined;
}

export const canDrawSavage = (expr: string) => weaponTerms(expr) !== undefined;

/** Draw both weapon sets and roll everything else once; undefined when the parts don't qualify. */
export function drawSavage(parts: SavagePart[], draw: (sides: number) => number = rollDie,
  rollOther: (expr: string) => RollResult = roll): SavageDraw | undefined {
  const flagged = parts.flatMap((p, i) => p.weapon ? [i] : []);
  if (flagged.length > 1 || !parts.length) return undefined;
  const weapon = flagged[0] ?? 0;
  const terms = weaponTerms(parts[weapon].expr);
  if (!terms) return undefined;
  const set = () => terms.dice.flatMap(({ count, sides }) =>
    Array.from({ length: count }, () => ({ sides, value: draw(sides), kept: true })));
  const sets: [DieRoll[], DieRoll[]] = [set(), set()];
  const others = parts.filter((_, i) => i !== weapon).map(p => rollOther(p.expr));
  const sum = (s: DieRoll[]) => s.reduce((n, d) => n + d.value, 0);
  return { parts, weapon, sets, weaponModifier: terms.modifier, others, better: sum(sets[1]) > sum(sets[0]) ? 1 : 0 };
}

export const setTotal = (d: SavageDraw, i: 0 | 1) => d.sets[i].reduce((n, r) => n + r.value, 0);

/** The final roll for the chosen set; clamped like an ordinary damage roll. */
export function savageResult(d: SavageDraw, chosen: 0 | 1, min = 1): SavageOutcome {
  let other = 0;
  const typed = d.parts.map((p, i) => ({
    type: p.type, total: i === d.weapon ? setTotal(d, chosen) + d.weaponModifier : d.others[other++].total,
  }));
  // Same order as the draw: weapon set 1, weapon set 2, then the other parts' dice in part order.
  const rolls: DieRoll[] = [...d.sets.flatMap((s, i) => s.map(r => ({ ...r, kept: i === chosen }))),
    ...d.others.flatMap(o => o.rolls.map(r => ({ ...r })))];
  const total = Math.max(min, typed.reduce((n, t) => n + t.total, 0));
  const result: RollResult = {
    expression: d.parts.map(p => p.expr).join("+"), mode: "normal", total, rolls,
    modifier: d.weaponModifier + d.others.reduce((n, r) => n + r.modifier, 0), nat20: false, nat1: false,
  };
  return { result, typed, total };
}

export const savageOptions = (d: SavageDraw, min = 1): [SavageOutcome, SavageOutcome] =>
  [savageResult(d, 0, min), savageResult(d, 1, min)];
