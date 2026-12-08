// Derived character values (Armor Class, Hit Points) shared by Builder and Sheet.
import { SUBCLASS_LEVEL } from "../data/progression";
import { getClass } from "../data/srd";
import { mod, type Abilities, type Character } from "./types";

/** SRD armor table: base AC and the maximum Dexterity bonus (undefined = no limit). */
const ARMOR: Record<string, { base: number; dexMax?: number }> = {
  "padded": { base: 11 },
  "leather": { base: 11 },
  "studded leather": { base: 12 },
  "hide": { base: 12, dexMax: 2 },
  "chain shirt": { base: 13, dexMax: 2 },
  "scale mail": { base: 14, dexMax: 2 },
  "breastplate": { base: 14, dexMax: 2 },
  "half plate": { base: 15, dexMax: 2 },
  "ring mail": { base: 14, dexMax: 0 },
  "chain mail": { base: 16, dexMax: 0 },
  "splint": { base: 17, dexMax: 0 },
  "plate": { base: 18, dexMax: 0 },
};

const isDraconic = (className: string, subclass: string | undefined, level: number) =>
  className === "Sorcerer" && subclass === "Draconic Sorcery" && level >= SUBCLASS_LEVEL;

/**
 * Best Armor Class from the carried equipment. Recognises SRD armor names and "Shield",
 * each with an optional magic suffix such as "+1".
 */
export function armorClass(
  equipment: string[], abilities: Abilities, className: string, level: number, subclass?: string,
): number {
  const dex = mod(abilities.dex);
  let armored: number | undefined;
  let shield = 0;
  for (const item of equipment) {
    const m = /^(.*?)(?:\s*\+(\d))?$/.exec(item.trim().toLowerCase())!;
    const name = m[1].replace(/ armor$/, "");
    const bonus = Number(m[2] ?? 0);
    if (name === "shield") shield = Math.max(shield, 2 + bonus);
    const armor = ARMOR[name];
    if (armor) armored = Math.max(armored ?? 0, armor.base + Math.min(dex, armor.dexMax ?? 99) + bonus);
  }
  if (armored !== undefined) return armored + shield;
  if (className === "Barbarian") return 10 + dex + mod(abilities.con) + shield;
  if (className === "Monk" && !shield) return 10 + dex + mod(abilities.wis);
  if (isDraconic(className, subclass, level)) return 10 + dex + mod(abilities.cha) + shield;
  return 10 + dex + shield;
}

/** Maximum Hit Points using the fixed (average) value per level after the first. */
export function maxHitPoints(
  className: string, level: number, con: number, species: string, subclass?: string,
): number {
  const cls = getClass(className);
  if (!cls) return 0;
  const conMod = mod(con);
  return Math.max(1, cls.hitDie + conMod)
    + (level - 1) * Math.max(1, cls.hitDie / 2 + 1 + conMod)
    + (species === "Dwarf" ? level : 0)
    + (isDraconic(className, subclass, level) ? level : 0);
}

/**
 * Patch for a level or subclass change on the sheet. Applies only the Hit Point difference,
 * so Hit Points that were entered by hand are kept.
 */
export function advance(c: Character, level: number, subclass = c.subclass): Partial<Character> {
  const gain = maxHitPoints(c.className, level, c.abilities.con, c.species, subclass)
    - maxHitPoints(c.className, c.level, c.abilities.con, c.species, c.subclass);
  const maxHp = Math.max(1, c.maxHp + gain);
  const patch: Partial<Character> = {
    level,
    maxHp,
    currentHp: Math.max(0, Math.min(maxHp, c.currentHp + gain)),
    ac: armorClass(c.equipment, c.abilities, c.className, level, subclass),
  };
  if (subclass) patch.subclass = subclass;
  return patch;
}
