// Spell names per class and level (0-9) from the System Reference Document 5.2 by Wizards of the Coast LLC,
// licensed under CC-BY-4.0. Derived from spells.json (see scripts/gen-spells.mjs).
// Index = spell level, 0 = cantrips.
import { ALL_SPELLS } from "./spellDetails";

const CASTERS = ["Bard", "Cleric", "Druid", "Paladin", "Ranger", "Sorcerer", "Warlock", "Wizard"];

export const SPELLS: Record<string, string[][]> = Object.fromEntries(
  CASTERS.map(c => [c, Array.from({ length: 10 }, (_, lvl) =>
    ALL_SPELLS.filter(s => s.level === lvl && s.classes.includes(c)).map(s => s.name))]),
);
