import { tr } from "../i18n/locale";
import type { Character } from "../lib/types";
import { landTerrains, LEGACY_LAND_CANTRIPS } from "./druidLand";
import { effectiveAbilities } from "./items";
import { projectClass } from "./multiclass";
import { subclassSpellBenefits, subclassSpellChoices } from "./subclassSpells";
import type { RulesEngine } from "./types";

export type DivineClass = "Cleric" | "Druid" | "Paladin" | "Ranger";

// Secondary prepared casters store cantrips and ordinary preparations together.
// Never derive their available spell grades from the multiclass slot pool.
export function divinePreparation(rules: RulesEngine, c: Character, name: DivineClass) {
  const halfCaster = name === "Paladin" || name === "Ranger";
  if ((!halfCaster && name !== "Cleric" && name !== "Druid") || c.className === name || !c.progression?.secondary?.[name]
    || (c.ruleset ?? "5e-2024") !== rules.id) {
    throw new Error(tr("Klasse oder Regelwerk geändert. Öffne den Bogen erneut.", "The class or ruleset changed. Reopen the character sheet."));
  }
  const { level, subclass, spells: ordinary, landTerrain, landBonusCantrip, preparedSpells } = projectClass(c, name);
  const { abilities } = effectiveAbilities(rules.id, c.abilities, Array.isArray(c.items) ? c.items : []);
  const { count: limit, kind } = rules.spellCount(name, level, abilities);
  if (kind !== "prepared" || !Number.isInteger(limit) || limit < 1) {
    throw new Error(tr("Diese Klasse kann auf dieser Stufe keine Zauber vorbereiten.", "This class cannot prepare spells at this level."));
  }
  const singleSwap = halfCaster && rules.id === "5e-2024";
  const maxGrade = Math.max(0, ...rules.spellSlots(name, level).map(s => s.spellLevel));
  const grants = subclassSpellBenefits(rules, name, level, subclass, landTerrain, landBonusCantrip);
  const unsupported: string[] = [];
  if (preparedSpells !== undefined) unsupported.push(tr("Separate Vorbereitung", "Separate list of prepared spells"));
  if (subclass !== undefined && (subclass !== rules.subclassOf(name) || level < rules.subclassLevel(name))) {
    unsupported.push(tr("Unbekannte Unterklasse", "Unknown subclass"));
  }
  if (landTerrain !== undefined && !landTerrains(rules.id, name, level, subclass).includes(landTerrain)) {
    unsupported.push(tr("Ungültiges Gelände", "Invalid terrain"));
  }
  if (landBonusCantrip !== undefined && (!grants.bonusCantrips || !LEGACY_LAND_CANTRIPS.includes(landBonusCantrip))) {
    unsupported.push(tr("Ungültiger zusätzlicher Zaubertrick", "Invalid bonus cantrip"));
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
    if (typeof spell !== "string" || !spell) unsupported.push(tr("Ungültiger Zaubereintrag", "Invalid spell entry"));
    else if (seen.has(spell)) unsupported.push(spell);
    else if (grants.fixed.has(spell) || cantrips.has(spell)) retained.push(spell);
    else if (book.some(s => s.name === spell)) prepared.push(spell);
    else unsupported.push(spell);
    seen.add(spell);
  }
  // Older sheets counted class grants as ordinary picks. Only reopen those exact places.
  const base = singleSwap ? subclassSpellBenefits(rules, name, level).fixed : new Set<string>();
  const fillOnly = singleSwap && prepared.length < limit
    && prepared.length + retained.filter(s => base.has(s)).length === limit;
  if (singleSwap && !fillOnly && prepared.length !== limit) unsupported.push(tr("Abweichende Anzahl vorbereiteter Zauber", "Incorrect number of prepared spells"));
  return { level, limit, singleSwap, fillOnly, book, prepared, unsupported, retained, ordinary, subclass, landTerrain, landBonusCantrip };
}

export function checkedDivinePreparation(rules: RulesEngine, current: Character, expected: Character, name: DivineClass, picks: string[]) {
  const snapshot = divinePreparation(rules, current, name);
  if (current.campaignId !== expected.campaignId || current.level !== expected.level
    || current.className !== expected.className || current.ownerId !== expected.ownerId
    || JSON.stringify(snapshot) !== JSON.stringify(divinePreparation(rules, expected, name))) {
    throw new Error(tr("Klasse oder Vorbereitung geändert. Öffne die Auswahl erneut.", "The class or prepared spells changed. Reopen the selection."));
  }
  if (snapshot.unsupported.length || !Array.isArray(picks) || !picks.length || picks.length !== snapshot.limit
    || new Set(picks).size !== picks.length || [...picks].some(pick => !snapshot.book.some(s => s.name === pick))) {
    throw new Error(tr("Die Auswahl passt nicht zur Zauberliste oder zum Vorbereitungslimit.", "Check your spell list and the number of spells you can prepare."));
  }
  if (snapshot.fillOnly && snapshot.prepared.some(pick => !picks.includes(pick))) {
    throw new Error(tr("Ergänze nur die freien Plätze, ohne andere Zauber zu ersetzen.", "Fill only the empty slots without replacing other spells."));
  }
  if (snapshot.singleSwap && !snapshot.fillOnly && picks.filter(pick => !snapshot.prepared.includes(pick)).length !== 1) {
    throw new Error(tr("Tausche genau einen vorbereiteten Zauber aus.", "Replace exactly one prepared spell."));
  }
  return [...snapshot.retained, ...picks];
}
