import { tr } from "../i18n/locale";
import type { Character } from "../lib/types";
import { projectClass } from "./multiclass";
import { subclassSpellBenefits } from "./subclassSpells";
import type { RulesEngine } from "./types";

// Full preparations and Long Rest exchanges do not grant an extra level-up swap.
export function canExchangeLeveledOnAdvance(rules: RulesEngine, name: string) {
  return ["Bard", "Sorcerer", "Warlock"].includes(name) || (rules.id === "5e-2014" && name === "Ranger");
}

// SRD 5.2.1: Spellcasting (or Pact Magic). Wizard changes on a rest instead.
// Fighting Styles, Tome, Lore and other extra grants live outside the normal list.
export function canExchangeCantrip(rules: RulesEngine, name: string, previousLevel: number) {
  return rules.id === "5e-2024" && previousLevel >= 1 && previousLevel < 20
    && ["Bard", "Cleric", "Druid", "Sorcerer", "Warlock"].includes(name);
}

/** Check the class-local SRD spell delta again against the transaction snapshot.
 * Imported spell levels aren't stored on the character; the wizard checks those. */
export function checkCantripAdvance(rules: RulesEngine, current: Character, patch: Partial<Character>) {
  if (patch.level === undefined) return;
  const name = patch.progression?.last ?? current.className;
  if (name !== current.className && !current.progression?.secondary[name]) return;
  const before = projectClass(current, name);
  const after = projectClass({ ...current, ...patch }, name);
  const known = before.spells ?? [];
  const final = after.spells ?? [];
  const lost = known.filter(n => rules.getSpell(n)?.level === 0 && !final.includes(n));
  if (!lost.length) return;
  const benefits = subclassSpellBenefits(rules, name, after.level, after.subclass, after.landTerrain, after.landBonusCantrip);
  const removed = lost.filter(n => !benefits.fixed.has(n));
  if (!removed.length) return;
  const added = final.filter(n => rules.getSpell(n)?.level === 0 && !known.includes(n));
  if (after.level !== before.level + 1 || !canExchangeCantrip(rules, name, before.level)
    || removed.length !== 1 || !added.some(n => rules.getSpell(n)?.classes.includes(name) && !benefits.prepared.has(n))) {
    throw new Error(tr("Ungültiger Zaubertricktausch für diese Klassenstufe.", "Invalid cantrip swap for this class level."));
  }
}
