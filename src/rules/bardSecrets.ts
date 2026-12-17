// Magical Secrets, SRD 5.1 and SRD 5.2.1 (CC BY 4.0).
// Only ordinary Bard spells go here. College of Lore grants use their own allowance.
import { tr } from "../i18n/locale";
import type { Abilities, Character } from "../lib/types";
import type { RulesEngine } from "./types";
import { projectClass } from "./multiclass";

const revisedLists = ["Cleric", "Druid", "Wizard"];
const milestones = [10, 14, 18];
export function secretGain(rules: RulesEngine, level: number, abilities: Abilities) {
  if (level < 10) return 0;
  if (rules.id === "5e-2014") return milestones.includes(level) ? 2 : 0;
  const count = (n: number) => rules.spellCount("Bard", n, abilities).count;
  return count(level) - count(level - 1);
}

/** Match off-list spells to possible acquisition levels, highest grade first.
 * This works without adding fields to pre-existing characters. A revised Bard
 * can also have exchanged one prepared spell on every Bard level from 10. */
export function bardSecrets(rules: RulesEngine, cls: string, level: number, abilities: Abilities,
  spells: readonly string[], levelOf: (name: string) => number) {
  if (cls !== "Bard" || level < 10 || level > 20) return undefined;
  const old = rules.id === "5e-2014";
  const maxCantrips = rules.cantrips(cls, level);
  const maxKnown = rules.spellCount(cls, level, abilities).count;
  const ceilings: number[] = [];
  for (let n = level; n >= 10; n--) {
    const grade = Math.max(...rules.spellSlots(cls, n).map(row => row.spellLevel));
    const places = secretGain(rules, n, abilities) + Number(!old);
    for (let i = 0; i < places; i++) ceilings.push(grade);
  }
  const maximum = Math.max(...rules.spellSlots(cls, level).map(row => row.spellLevel));
  const pool = rules.spells.filter(s => s.classes.includes(cls) ? s.level <= maximum
    : s.level <= ceilings[0] && s.classes.some(name => old ? !!rules.getClass(name) : s.level > 0 && revisedLists.includes(name)));
  const legal = new Set(pool.map(s => s.name));
  const nonBard = (name: string) => {
    const s = rules.getSpell(name);
    return !!s && !s.classes.includes(cls);
  };
  const ordinary = spells.filter(n => !nonBard(n) && levelOf(n) === 0).length;
  const cantrips = old ? Math.min(ordinary, maxCantrips) : ordinary;
  const known = spells.length - cantrips;
  const extra = ordinary - cantrips;
  const foreign = spells.filter(nonBard).map(levelOf);
  const fits = (grades: number[], excess: number) => grades.length + excess <= ceilings.length
    && [...grades].sort((a, b) => b - a).every((g, i) => g <= ceilings[i]);
  const problem = new Set(spells).size !== spells.length || spells.some(n => rules.getSpell(n) && !legal.has(n))
    ? tr("Prüfe Zauberliste, Zaubergrade und doppelte Einträge.", "Check the spell list, spell levels, and duplicate entries.")
    : !fits(foreign, extra) ? tr("Zu viele magische Geheimnisse für die verfügbaren Bardenstufen.", "Too many Magical Secrets for your Bard level.")
    : cantrips > maxCantrips || known > maxKnown ? tr("Zu viele Bardenzauber ausgewählt.", "Too many Bard spells selected.") : undefined;
  const allows = (name: string, grade: number) => {
    if (problem || spells.includes(name) || grade > maximum || (rules.getSpell(name) && !legal.has(name))) return false;
    if (nonBard(name)) return known < maxKnown && fits([...foreign, grade], extra);
    if (grade === 0) return cantrips < maxCantrips || (old && known < maxKnown && fits(foreign, extra + 1));
    return known < maxKnown;
  };
  const hint = old
    ? tr("Auf Bardenstufe 10, 14 und 18 je zwei Zauber beliebiger Klassen. Zusätzliche Zaubertricks zählen als bekannte Zauber.",
      "At Bard levels 10, 14, and 18, choose two spells from any classes. Extra cantrips count as known spells.")
    : tr("Ab Bardenstufe 10 kannst du beim Vorbereiten neuer Zauber und beim Tauschen auch die Listen von Klerikern, Druiden und Magiern nutzen. Zaubertricks nur von der Bardenliste.",
      "From Bard level 10, you can also use the Cleric, Druid, and Wizard lists when preparing new spells or swapping spells. Cantrips must come from the Bard list.");
  return { pool, cantrips, known, hint, problem, allows, nonBard, used: foreign.length + extra };
}

/** Campaign imports are not embedded in the sheet. When no catalog is
 * available, defer only ambiguous grades: find a feasible distribution of
 * unknowns instead of rejecting an otherwise valid list with a custom cantrip.
 * Never grant foreign-list eligibility or persist an inferred grade. */
export function bardReviewGrade(rules: RulesEngine, c: Character) {
  const unknown = c.spells.filter(n => !rules.getSpell(n));
  const ordinary = c.spells.filter(n => {
    const s = rules.getSpell(n);
    return s?.level === 0 && s.classes.includes("Bard");
  }).length;
  const need = Math.max(0, c.spells.length - rules.spellCount("Bard", c.level, c.abilities).count - ordinary);
  const missing = Math.max(0, rules.cantrips("Bard", c.level) - ordinary);
  const possible = new Set(unknown.slice(0, Math.min(need, missing)));
  return (name: string) => rules.getSpell(name)?.level ?? (possible.has(name) ? 0 : 1);
}

/** A level-up cannot repurpose an old Bard-list choice as a fresh Secret.
 * Choices on the normal Bard list never require an explicit origin tag. */
export function checkBardAdvance(rules: RulesEngine, current: Character, patch: Partial<Character>) {
  if (patch.level === undefined || (patch.progression?.last ?? current.className) !== "Bard") return;
  const after = projectClass({ ...current, ...patch }, "Bard");
  if (after.level < 10) return;
  const before = projectClass(current, "Bard");
  const grade = bardReviewGrade(rules, after);
  const added = after.spells.filter(n => !before.spells.includes(n));
  const removed = before.spells.filter(n => !after.spells.includes(n));
  const old = rules.id === "5e-2014";
  const allowance = secretGain(rules, after.level, after.abilities);
  const picks = bardSecrets(rules, "Bard", after.level, after.abilities, after.spells, grade)!;
  const cantrips = added.filter(n => !picks.nonBard(n) && rules.getSpell(n)?.level === 0).length;
  const lostLeveled = removed.filter(n => grade(n) > 0).length;
  const lostCantrips = removed.filter(n => rules.getSpell(n)?.level === 0).length;
  const ordinary = Math.max(0, rules.cantrips("Bard", after.level)
    - before.spells.filter(n => grade(n) === 0 && !picks.nonBard(n)).length);
  if (picks.problem || after.loreSpells?.some(n => after.spells.includes(n))
    || lostLeveled > 1 || lostCantrips > Number(!old)
    || added.filter(picks.nonBard).length + Math.max(0, cantrips - ordinary - lostCantrips)
      > allowance + (old ? 0 : lostLeveled)) {
    throw new Error(picks.problem ?? tr("Ungültige magische Geheimnisse oder Zauberwechsel.", "Invalid Magical Secrets or spell exchange."));
  }
}
