import type { RulesEngine } from "./types";

export const LORE_COLLEGE = "College of Lore";
export const LORE_LEVEL = 6;
const DISCOVERY_LISTS = ["Cleric", "Druid", "Wizard"];

export function hasLoreSpells(className: string, level: number, subclass?: string) {
  return className === "Bard" && subclass === LORE_COLLEGE && level >= LORE_LEVEL && level <= 20;
}

export const loreFeature = (rules: RulesEngine) =>
  rules.id === "5e-2014" ? "Additional Magical Secrets" : "Magical Discoveries";

export function loreSpellOptions(rules: RulesEngine, bardLevel: number, ordinary: readonly string[] = []) {
  const maxLevel = Math.max(0, ...rules.spellSlots("Bard", bardLevel).map(row => row.spellLevel));
  const excluded = new Set(ordinary);
  return rules.spells.filter(spell =>
    (spell.level === 0 || spell.level <= maxLevel) && !excluded.has(spell.name)
    && spell.classes.some(name => rules.id === "5e-2014" ? !!rules.getClass(name) : DISCOVERY_LISTS.includes(name)),
  );
}

export function validLoreSpells(names: unknown, pool: readonly { name: string }[]): names is [string, string] {
  return Array.isArray(names) && names.length === 2 && names[0] !== names[1]
    && names.every(name => pool.some(spell => spell.name === name));
}

export function sameLoreSpells(a: readonly string[], b: readonly string[]) {
  if (a.length !== b.length) return false;
  const ordered = [...b].sort();
  return [...a].sort().every((name, i) => name === ordered[i]);
}

export function validDiscoveryReplacement(before: readonly string[], after: readonly string[]) {
  return before.length === 2 && after.length === 2 && before.some(name => after.includes(name));
}
