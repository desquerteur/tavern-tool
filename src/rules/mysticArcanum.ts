// Mystic Arcanum: SRD 5.1 pp. 48, 111 and SRD 5.2.1 pp. 73, 75–76 (CC BY 4.0).
// The picks belong to Warlock features, never the Pact Magic spell allowance.
import type { Character } from "../lib/types";
import type { RulesEngine } from "./types";

const tag = " (Mystic Arcanum)";
export const arcanumGrades = (level: number) => [6, 7, 8, 9].filter(grade => level >= grade * 2 - 1);
export const arcanumKnown = (features: string[] = []) =>
  features.filter(f => f.endsWith(tag)).map(f => f.slice(0, -tag.length));
export const withArcanum = (features: string[], picks: string[]) =>
  [...features.filter(f => !f.endsWith(tag)), ...picks.map(name => name + tag)];

/** Match by grade, not array position: old sheets can be missing any subset. */
export function arcanumRows(rules: RulesEngine, level: number, picks: string[], previous: string[] = []) {
  return arcanumGrades(level).map(grade => {
    const options = rules.classSpells("Warlock", grade);
    const matches = (name: string) => options.some(s => s.name === name);
    return { grade, options, selected: picks.find(matches), original: previous.find(matches) };
  });
}

/** An incomplete old track can still use unambiguous, eligible grades. */
export function castableArcana(rules: RulesEngine, level: number, picks: string[]) {
  return arcanumRows(rules, level, picks).flatMap(({ grade, selected }) =>
    selected && picks.filter(n => rules.getSpell(n)?.level === grade).length === 1 ? [selected] : []);
}

export function arcanumProblem(rules: RulesEngine, level: number, picks: string[], previous: string[] = [], fixed = false) {
  const rows = arcanumRows(rules, level, picks, previous);
  if (picks.length !== rows.filter(row => row.selected).length) {
    return "Wähle für Mystic Arcanum nur einen Warlock-Zauber pro freigeschaltetem Grad.";
  }
  const missing = rows.find(row => !row.selected);
  if (missing) return "Wähle für Mystic Arcanum einen Warlock-Zauber des Grades " + missing.grade + ".";
  const changed = rows.filter(row => row.original && row.original !== row.selected);
  if (changed.length && (fixed || rules.id === "5e-2014")) return "Behalte die bisherigen Zauber von Mystic Arcanum.";
  if (changed.length > 1) return "Ersetze höchstens einen bisherigen Zauber von Mystic Arcanum durch einen desselben Grades.";
}

type ArcanumSheet = Pick<Character, "className" | "level" | "features" | "progression">;

export function warlockTrack(c: ArcanumSheet) {
  const primary = c.className === "Warlock";
  return {
    level: c.progression?.levels.Warlock ?? (primary ? c.level : 0),
    picks: arcanumKnown(primary ? c.features : c.progression?.secondary.Warlock?.features),
  };
}

export function checkArcanumAdvance(rules: RulesEngine, current: ArcanumSheet, patch: Partial<Character>) {
  const before = warlockTrack(current);
  const after = warlockTrack({ ...current, ...patch });
  const advancing = patch.level !== undefined && (patch.progression?.last ?? current.className) === "Warlock";
  if (!advancing) {
    if (before.picks.length === after.picks.length && before.picks.every((name, i) => after.picks[i] === name)) return;
    if (patch.level !== undefined || current.className !== "Warlock") {
      throw new Error("Mystic Arcanum darf nur für die Warlock-Klasse geändert werden.");
    }
  }
  const issue = arcanumProblem(rules, after.level, after.picks, before.picks, !advancing);
  if (issue) throw new Error(issue);
}
