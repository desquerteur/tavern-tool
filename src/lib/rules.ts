// Derived character values (Armor Class, Hit Points) shared by Builder and Sheet. The formulas differ between
// the rules versions, so they come from the character's rules engine (src/rules); `ruleset` defaults to 2024.
import { getRules, type Ruleset } from "../rules";
import type { Abilities, Character } from "./types";

/**
 * Best Armor Class from the carried equipment. Recognises SRD armor names and "Shield",
 * each with an optional magic suffix such as "+1".
 */
export function armorClass(
  equipment: string[], abilities: Abilities, className: string, level: number, subclass?: string, ruleset?: Ruleset,
): number {
  return getRules(ruleset).armorClass(equipment, abilities, className, level, subclass);
}

/** Maximum Hit Points using the fixed (average) value per level after the first. */
export function maxHitPoints(
  className: string, level: number, con: number, species: string, subclass?: string, ruleset?: Ruleset,
): number {
  return getRules(ruleset).maxHitPoints(className, level, con, species, subclass);
}

/**
 * Patch for a level or subclass change on the sheet. Applies only the Hit Point difference,
 * so Hit Points that were entered by hand are kept.
 */
export function advance(c: Character, level: number, subclass = c.subclass): Partial<Character> {
  const r = c.ruleset;
  const gain = maxHitPoints(c.className, level, c.abilities.con, c.species, subclass, r)
    - maxHitPoints(c.className, c.level, c.abilities.con, c.species, c.subclass, r);
  const maxHp = Math.max(1, c.maxHp + gain);
  const patch: Partial<Character> = {
    level,
    maxHp,
    currentHp: Math.max(0, Math.min(maxHp, c.currentHp + gain)),
    ac: armorClass(c.equipment, c.abilities, c.className, level, subclass, r),
  };
  if (subclass) patch.subclass = subclass;
  return patch;
}
