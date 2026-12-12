import type { Character } from "../lib/types";
import { landTerrains, LEGACY_LAND_CANTRIPS } from "./druidLand";
import { effectiveAbilities } from "./items";
import { projectClass } from "./multiclass";
import { subclassSpellBenefits, subclassSpellChoices } from "./subclassSpells";
import type { RulesEngine } from "./types";

type DivineClass = "Cleric" | "Druid";

// Secondary prepared casters store cantrips and ordinary preparations together.
// Never derive their available spell grades from the multiclass slot pool.
export function divinePreparation(rules: RulesEngine, c: Character, name: DivineClass) {
  if ((name !== "Cleric" && name !== "Druid") || c.className === name || !c.progression?.secondary?.[name]
    || (c.ruleset ?? "5e-2024") !== rules.id) {
    throw new Error("Klasse oder Regelwerk geändert. Öffne den Bogen erneut.");
  }
  const { level, subclass, spells: ordinary, landTerrain, landBonusCantrip, preparedSpells } = projectClass(c, name);
  const { abilities } = effectiveAbilities(rules.id, c.abilities, Array.isArray(c.items) ? c.items : []);
  const limit = rules.spellCount(name, level, abilities).count;
  const maxGrade = Math.max(0, ...rules.spellSlots(name, level).map(s => s.spellLevel));
  const grants = subclassSpellBenefits(rules, name, level, subclass, landTerrain, landBonusCantrip);
  const unsupported: string[] = [];
  if (preparedSpells !== undefined) unsupported.push("Separate Vorbereitung");
  if (subclass !== undefined && (subclass !== rules.subclassOf(name) || level < rules.subclassLevel(name))) {
    unsupported.push("Unbekannte Unterklasse");
  }
  if (landTerrain !== undefined && !landTerrains(rules.id, name, level, subclass).includes(landTerrain)) {
    unsupported.push("Ungültiges Gelände");
  }
  if (landBonusCantrip !== undefined && (!grants.bonusCantrips || !LEGACY_LAND_CANTRIPS.includes(landBonusCantrip))) {
    unsupported.push("Ungültiger Bonus-Cantrip");
  }

  // A revised terrain can overlap an existing pick, but never expands the class list.
  const choices = subclassSpellChoices(rules, name, grants, ordinary).filter(s => s.classes.includes(name));
  const cantrips = new Set(choices.filter(s => s.level === 0).map(s => s.name));
  const book = choices.filter(s => s.level > 0 && s.level <= maxGrade)
    .map(s => ({ name: s.name, grade: s.level }))
    .sort((a, b) => a.grade - b.grade || a.name.localeCompare(b.name));
  const prepared: string[] = [];
  const retained: string[] = [];
  const seen = new Set<string>();
  for (const spell of ordinary) {
    if (typeof spell !== "string" || !spell) unsupported.push("Ungültiger Zaubereintrag");
    else if (seen.has(spell)) unsupported.push(spell);
    else if (grants.fixed.has(spell) || cantrips.has(spell)) retained.push(spell);
    else if (book.some(s => s.name === spell)) prepared.push(spell);
    else unsupported.push(spell);
    seen.add(spell);
  }
  return { level, limit, book, prepared, unsupported, retained, ordinary, subclass, landTerrain, landBonusCantrip };
}

export function checkedDivinePreparation(rules: RulesEngine, current: Character, expected: Character, name: DivineClass, picks: string[]) {
  const snapshot = divinePreparation(rules, current, name);
  if (current.campaignId !== expected.campaignId || current.level !== expected.level
    || current.className !== expected.className || current.ownerId !== expected.ownerId
    || JSON.stringify(snapshot) !== JSON.stringify(divinePreparation(rules, expected, name))) {
    throw new Error("Klasse oder Vorbereitung geändert. Öffne die Auswahl erneut.");
  }
  if (snapshot.unsupported.length || !Array.isArray(picks) || !picks.length || picks.length !== snapshot.limit
    || new Set(picks).size !== picks.length || [...picks].some(pick => !snapshot.book.some(s => s.name === pick))) {
    throw new Error("Die Auswahl passt nicht zur Zauberliste oder zum Vorbereitungslimit.");
  }
  return [...snapshot.retained, ...picks];
}
