import { mod, type Character } from "../lib/types";
import { profBonus } from "../data/srd";
import { parseWeapon, MARTIAL_CLASSES, type Weapon } from "../pages/sheetData";

type Attacker = Pick<Character, "className" | "species" | "level" | "abilities" | "progression">;

// SRD 5.1 (CC-BY-4.0), Equipment and Classes. Base weapon entries with no
// edition differences are shared; 2024 firearms are not part of this catalog.
const CHANGES: Record<string, Partial<Weapon>> = {
  dart: { ranged: true, thrown: false },
  lance: { dmg: "1d12", reach: 10 },
  glaive: { reach: 10 }, halberd: { reach: 10 }, pike: { reach: 10 }, whip: { reach: 10 },
  trident: { dmg: "1d6", versatile: "1d8" },
  "war pick": { versatile: undefined },
};
const NET: Weapon = { dmg: "", type: "", ranged: true, range: "5/15" };
const LONGSWORD_GROUP = ["hand crossbow", "longsword", "rapier", "shortsword"];
const SIMPLE = ["Cleric", "Monk", "Warlock", "Bard", "Rogue"];
const CLASS_WEAPONS: Record<string, readonly string[]> = {
  Bard: LONGSWORD_GROUP, Rogue: LONGSWORD_GROUP,
  Druid: ["club", "dagger", "dart", "javelin", "mace", "quarterstaff", "scimitar", "sickle", "sling", "spear"],
  Monk: ["shortsword"],
  Sorcerer: ["dagger", "dart", "sling", "quarterstaff", "light crossbow"],
  Wizard: ["dagger", "dart", "sling", "quarterstaff", "light crossbow"],
};
const RACE_WEAPONS: Record<string, readonly string[]> = {
  "Hill Dwarf": ["battleaxe", "handaxe", "light hammer", "warhammer"],
  "High Elf": ["longsword", "shortsword", "shortbow", "longbow"],
};

export function parseLegacyWeapon(item: string) {
  if (/^(?:\d+\s+)?nets?$/i.test(item.trim())) return { key: "net", weapon: NET, magic: 0 };
  const entry = parseWeapon(item);
  if (!entry || entry.key === "musket" || entry.key === "pistol") return undefined;
  return { ...entry, weapon: { ...entry.weapon, ...CHANGES[entry.key] } };
}

function damageExpression(dice: string, bonus: number) {
  return dice === "1" ? String(Math.max(0, 1 + bonus))
    : dice + (bonus ? (bonus > 0 ? "+" : "") + bonus : "");
}

function martialArtsDie(level: number) {
  return level >= 17 ? "1d10" : level >= 11 ? "1d8" : level >= 5 ? "1d6" : "1d4";
}

function betterDie(base: string, martialArts: string) {
  return Number(base.split("d")[1]) >= Number(martialArts.split("d")[1]) ? base : martialArts;
}

export function legacyWeaponAttack(c: Attacker, item: string, martialArtsEnabled = false) {
  const entry = parseLegacyWeapon(item);
  if (!entry) return undefined;
  const { key, weapon, magic } = entry;
  return legacyAttackFor(c, key, weapon, { hit: magic, dmg: magic }, martialArtsEnabled,
    key.replace(/\b\w/g, (letter) => letter.toUpperCase()) + (magic ? ` +${magic}` : ""));
}

/**
 * SRD 5.1 attack with a known weapon: `key` is the lowercase SRD weapon name (for class/race
 * proficiency lists), `bonus` the extra to-hit and damage (magic weapon, item effects).
 * `proficientOverride` replaces the class/race lookup (custom weapons).
 */
export function legacyAttackFor(c: Attacker, key: string, weapon: Weapon, bonus: { hit: number; dmg: number },
  martialArtsEnabled: boolean, label: string, proficientOverride?: boolean) {
  const proficient = proficientOverride ?? ((c.progression?.order ?? [c.className]).some(name => MARTIAL_CLASSES.includes(name))
    || (weapon.simple && (c.progression?.levels.Warlock || c.progression?.levels.Monk))
    || (key === "shortsword" && !!c.progression?.levels.Monk)
    || (weapon.simple && SIMPLE.includes(c.className))
    || !!CLASS_WEAPONS[c.className]?.includes(key)
    || !!RACE_WEAPONS[c.species]?.includes(key));
  const martialArts = martialArtsEnabled && (c.className === "Monk" || !!c.progression?.levels.Monk)
    && (key === "shortsword" || (weapon.simple && !weapon.ranged && key !== "greatclub"));
  const str = mod(c.abilities.str), dex = mod(c.abilities.dex);
  const useDex = weapon.finesse || martialArts ? dex > str : !!weapon.ranged;
  const abil = useDex ? dex : str;
  const die = (base: string) => martialArts ? betterDie(base, martialArtsDie(c.progression?.levels.Monk ?? c.level)) : base;
  return {
    weapon,
    label,
    hit: abil + bonus.hit + (proficient ? profBonus(c.level) : 0),
    ability: useDex ? "DEX" : "STR",
    dmg: weapon.dmg ? damageExpression(die(weapon.dmg), abil + bonus.dmg) : undefined,
    vers: weapon.versatile ? damageExpression(die(weapon.versatile), abil + bonus.dmg) : undefined,
  };
}

export function legacyUnarmedAttack(c: Attacker, martialArtsEnabled = false) {
  const martialArts = martialArtsEnabled && (c.className === "Monk" || !!c.progression?.levels.Monk);
  const str = mod(c.abilities.str), dex = mod(c.abilities.dex);
  const useDex = martialArts && dex > str;
  const bonus = useDex ? dex : str;
  return { ability: useDex ? "DEX" : "STR", hit: bonus + profBonus(c.level),
    dmg: damageExpression(martialArts ? martialArtsDie(c.progression?.levels.Monk ?? c.level) : "1", bonus) };
}
