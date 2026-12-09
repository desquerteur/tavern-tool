// Evocation Savant: Wizards of the Coast LLC, SRD 5.2.1, p. 82 (CC BY 4.0).
import type { RulesEngine } from "./types";

/** "first"/"second" come from gaining the subclass; numeric keys are Wizard levels. */
export type SavantSpells = Record<string, string>;
type Identity = { ruleset?: string; className: string; subclass?: string; level: number };
export type SavantPick = { key: string; maxGrade: number; level?: number };

export function hasEvocationSavant({ ruleset = "5e-2024", className, subclass, level }: Identity) {
  return ruleset === "5e-2024" && className === "Wizard" && subclass === "Evoker"
    && Number.isInteger(level) && level >= 3 && level <= 20;
}

const initial: readonly SavantPick[] = [
  { key: "first", maxGrade: 2 },
  { key: "second", maxGrade: 2 },
];

const highest = (rules: RulesEngine, level: number) =>
  Math.max(0, ...rules.spellSlots("Wizard", level).map(s => s.spellLevel));

function tierPick(rules: RulesEngine, level: number): SavantPick[] {
  const maxGrade = highest(rules, level);
  return level > 3 && maxGrade > highest(rules, level - 1) ? [{ key: String(level), maxGrade, level }] : [];
}

/** Fresh characters can model starting at a higher level. Existing sheets only get
 * the subclass pair on acquisition and the optional bonus on each actual tier increase. */
export function savantPicks(rules: RulesEngine, after: Identity, before?: Identity): readonly SavantPick[] {
  if (rules.id !== "5e-2024" || !hasEvocationSavant(after)) return [];
  if (!before) return [...initial, ...Array.from({ length: after.level - 3 }, (_, i) => i + 4).flatMap(level => tierPick(rules, level))];
  if (!hasEvocationSavant(before)) return initial;
  return after.level === before.level + 1 ? tierPick(rules, after.level) : [];
}

export function savantSpellOptions(rules: RulesEngine, maxGrade: number, excluded: readonly string[]) {
  return rules.spells.filter(s => s.level >= 1 && s.level <= maxGrade && s.classes.includes("Wizard")
    && s.school === "Evocation" && !excluded.includes(s.name));
}

/** Normalize the form's blank selections, never banking optional picks for a later level. */
export function applySavantPicks(stored: SavantSpells, picks: readonly SavantPick[], draft: SavantSpells): SavantSpells {
  return { ...stored, ...Object.fromEntries(picks.filter(({ key }) => draft[key]).map(({ key }) => [key, draft[key]])) };
}

export function validSavantSpells(rules: RulesEngine, who: Identity, value: unknown, book: readonly string[]) {
  if (value === undefined) return true;
  if (!hasEvocationSavant(who) || !Array.isArray(book) || !value || Object.getPrototypeOf(value) !== Object.prototype) return false;
  const entries = Object.entries(value);
  const names = entries.map(([, spell]) => spell);
  const allowed = Object.fromEntries(savantPicks(rules, who).map(p => [p.key, p.maxGrade]));
  return entries.length > 0 && Object.hasOwn(value, "first") === Object.hasOwn(value, "second")
    && new Set(names).size === names.length
    && entries.every(([key, name]) => Object.hasOwn(allowed, key)
      && savantSpellOptions(rules, allowed[key], book).some(spell => spell.name === name));
}

export function validSavantTransition(rules: RulesEngine, before: Identity & { savantSpells?: SavantSpells },
  after: Identity & { savantSpells?: SavantSpells; spells: readonly string[] }) {
  if (!validSavantSpells(rules, after, after.savantSpells, after.spells)) return false;
  if (!hasEvocationSavant(after)) return after.savantSpells === undefined;
  const old = before.savantSpells ?? {};
  const next = after.savantSpells ?? {};
  const picks = savantPicks(rules, after, before);
  return Object.entries(old).every(([key, name]) => next[key] === name)
    && Object.keys(next).every(key => Object.hasOwn(old, key) || picks.some(p => p.key === key))
    && picks.every(p => p.level !== undefined || !!next[p.key]);
}
