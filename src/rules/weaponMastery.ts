// Weapon Mastery (SRD 5.2.1 only): which kinds of weapons a character can use the mastery property of.
// Source: System Reference Document 5.2.1 by Wizards of the Coast LLC, CC-BY-4.0
// (https://creativecommons.org/licenses/by/4.0/legalcode) – class features of Barbarian, Fighter, Paladin,
// Ranger and Rogue (PDF pp. 29, 48, 54, 58, 62) and "Mastery Properties" (pp. 90–91). SRD 5.1 has no Weapon Mastery.
// The stored field is `weaponMasteries`: catalog ids of the 2024 item catalog (e.g. "longsword").
// firestore.rules mirrors MASTERY_WEAPONS and the counts (tests/weapon-mastery.test.ts keeps them in sync).
import { mod, type Abilities } from "../lib/types";
import type { Ruleset } from "./types";

export type MasteryProperty = "Cleave" | "Graze" | "Nick" | "Push" | "Sap" | "Slow" | "Topple" | "Vex";

interface MasteryWeapon { id: string; name: string; mastery: MasteryProperty; martial: boolean; melee: boolean; finesseOrLight: boolean }

const W = (id: string, name: string, mastery: MasteryProperty, martial: boolean, melee: boolean, finesseOrLight = false): MasteryWeapon =>
  ({ id, name, mastery, martial, melee, finesseOrLight });

/** The SRD 5.2.1 Weapons table with each weapon's mastery property (ids of src/data/items/srd-5e-2024.json). */
export const MASTERY_WEAPONS: MasteryWeapon[] = [
  W("club", "Club", "Slow", false, true, true), W("dagger", "Dagger", "Nick", false, true, true),
  W("greatclub", "Greatclub", "Push", false, true), W("handaxe", "Handaxe", "Vex", false, true, true),
  W("javelin", "Javelin", "Slow", false, true), W("light-hammer", "Light Hammer", "Nick", false, true, true),
  W("mace", "Mace", "Sap", false, true), W("quarterstaff", "Quarterstaff", "Topple", false, true),
  W("sickle", "Sickle", "Nick", false, true, true), W("spear", "Spear", "Sap", false, true),
  W("dart", "Dart", "Vex", false, false, true), W("light-crossbow", "Light Crossbow", "Slow", false, false),
  W("shortbow", "Shortbow", "Vex", false, false), W("sling", "Sling", "Slow", false, false),
  W("battleaxe", "Battleaxe", "Topple", true, true), W("flail", "Flail", "Sap", true, true),
  W("glaive", "Glaive", "Graze", true, true), W("greataxe", "Greataxe", "Cleave", true, true),
  W("greatsword", "Greatsword", "Graze", true, true), W("halberd", "Halberd", "Cleave", true, true),
  W("lance", "Lance", "Topple", true, true), W("longsword", "Longsword", "Sap", true, true),
  W("maul", "Maul", "Topple", true, true), W("morningstar", "Morningstar", "Sap", true, true),
  W("pike", "Pike", "Push", true, true), W("rapier", "Rapier", "Vex", true, true, true),
  W("scimitar", "Scimitar", "Nick", true, true, true), W("shortsword", "Shortsword", "Vex", true, true, true),
  W("trident", "Trident", "Topple", true, true), W("warhammer", "Warhammer", "Push", true, true),
  W("war-pick", "War Pick", "Sap", true, true), W("whip", "Whip", "Slow", true, true, true),
  W("blowgun", "Blowgun", "Vex", true, false), W("hand-crossbow", "Hand Crossbow", "Vex", true, false, true),
  W("heavy-crossbow", "Heavy Crossbow", "Push", true, false), W("longbow", "Longbow", "Slow", true, false),
  W("musket", "Musket", "Slow", true, false), W("pistol", "Pistol", "Vex", true, false),
];
const BY_ID = new Map(MASTERY_WEAPONS.map((w) => [w.id, w]));
export const masteryWeapon = (id: string) => BY_ID.get(id);

export const MASTERY_CLASSES = ["Barbarian", "Fighter", "Paladin", "Ranger", "Rogue"] as const;

/** Number of weapon kinds per class and level (Weapon Mastery column / feature text); 0 = no feature. */
export function masteryCount(ruleset: Ruleset | undefined, className: string, level: number): number {
  if (ruleset === "5e-2014") return 0;
  const l = Math.max(1, Math.min(20, Math.floor(level) || 1));
  if (className === "Fighter") return l >= 16 ? 6 : l >= 10 ? 5 : l >= 4 ? 4 : 3;
  if (className === "Barbarian") return l >= 10 ? 4 : l >= 4 ? 3 : 2;
  return ["Paladin", "Ranger", "Rogue"].includes(className) ? 2 : 0;
}

/** Weapons a class may choose: Barbarian Simple/Martial Melee; Rogue weapons it is proficient with; others all. */
export function masteryOptions(className: string): MasteryWeapon[] {
  if (className === "Barbarian") return MASTERY_WEAPONS.filter((w) => w.melee);
  if (className === "Rogue") return MASTERY_WEAPONS.filter((w) => !w.martial || w.finesseOrLight);
  return (MASTERY_CLASSES as readonly string[]).includes(className) ? MASTERY_WEAPONS : [];
}

/** After a Long Rest: Barbarian and Fighter change one choice, Paladin, Ranger and Rogue may change all. */
export const masterySwapLimit = (className: string, count: number) => (["Barbarian", "Fighter"].includes(className) ? 1 : count);

type Who = { ruleset?: Ruleset; className: string; level: number; weaponMasteries?: string[] };

/** Stored choices that are valid for this class and level (extra ones are ignored). */
export function chosenMasteries(c: Who): string[] {
  const max = masteryCount(c.ruleset, c.className, c.level);
  const allowed = new Set(masteryOptions(c.className).map((w) => w.id));
  return [...new Set(c.weaponMasteries ?? [])].filter((id) => allowed.has(id)).slice(0, max);
}

export function validMasteries(c: Who, list: string[] | undefined = c.weaponMasteries): boolean {
  if (list === undefined) return true;
  const allowed = new Set(masteryOptions(c.className).map((w) => w.id));
  return Array.isArray(list) && new Set(list).size === list.length && list.length <= masteryCount(c.ruleset, c.className, c.level)
    && list.every((id) => allowed.has(id));
}

/** A Long Rest change: same number of kinds, at most the class's swap limit replaced. */
export function validMasterySwap(className: string, before: string[], after: string[]): boolean {
  const replaced = after.filter((id) => !before.includes(id)).length;
  return after.length === before.length && replaced <= masterySwapLimit(className, before.length);
}

/** SRD 5.2.1 mastery property texts (English rule text, CC-BY-4.0) and a short German reminder (own wording). */
export const MASTERY_TEXT: Record<MasteryProperty, { srd: string; hint: string }> = {
  Cleave: {
    srd: "If you hit a creature with a melee attack roll using this weapon, you can make a melee attack roll with the weapon against a second creature within 5 feet of the first that is also within your reach. On a hit, the second creature takes the weapon's damage, but don't add your ability modifier to that damage unless that modifier is negative. You can make this extra attack only once per turn.",
    hint: "Treffer: einmal pro Zug ein zweites Ziel in 5 ft angreifen (Schaden ohne Attributsmodifikator).",
  },
  Graze: {
    srd: "If your attack roll with this weapon misses a creature, you can deal damage to that creature equal to the ability modifier you used to make the attack roll. This damage is the same type dealt by the weapon, and the damage can be increased only by increasing the ability modifier.",
    hint: "Verfehlt: Schaden in Höhe des Attributsmodifikators.",
  },
  Nick: {
    srd: "When you make the extra attack of the Light property, you can make it as part of the Attack action instead of as a Bonus Action. You can make this extra attack only once per turn.",
    hint: "Der Zusatzangriff der Light-Eigenschaft gehört zur Attack Action statt zur Bonus Action (einmal pro Zug).",
  },
  Push: {
    srd: "If you hit a creature with this weapon, you can push the creature up to 10 feet straight away from yourself if it is Large or smaller.",
    hint: "Treffer: Ziel (Large oder kleiner) bis 10 ft wegstoßen.",
  },
  Sap: {
    srd: "If you hit a creature with this weapon, that creature has Disadvantage on its next attack roll before the start of your next turn.",
    hint: "Treffer: Ziel hat Disadvantage auf seinen nächsten Angriff vor deinem nächsten Zug.",
  },
  Slow: {
    srd: "If you hit a creature with this weapon and deal damage to it, you can reduce its Speed by 10 feet until the start of your next turn. If the creature is hit more than once by weapons that have this property, the Speed reduction doesn't exceed 10 feet.",
    hint: "Treffer mit Schaden: Speed des Ziels −10 ft bis zu deinem nächsten Zug (nicht stapelbar).",
  },
  Topple: {
    srd: "If you hit a creature with this weapon, you can force the creature to make a Constitution saving throw (DC 8 plus the ability modifier used to make the attack roll and your Proficiency Bonus). On a failed save, the creature has the Prone condition.",
    hint: "Treffer: Ziel macht einen Constitution Save, bei Misserfolg Prone.",
  },
  Vex: {
    srd: "If you hit a creature with this weapon and deal damage to the creature, you have Advantage on your next attack roll against that creature before the end of your next turn.",
    hint: "Treffer mit Schaden: Advantage auf deinen nächsten Angriff gegen dieses Ziel bis Ende deines nächsten Zugs.",
  },
};

export const isMasteryProperty = (s: string | undefined): s is MasteryProperty => !!s && s in MASTERY_TEXT;

/** Ability modifier a 2024 weapon attack uses (ranged: DEX; finesse: the better of STR/DEX; else STR). */
export function attackAbilityMod(abilities: Abilities, weapon: { ranged?: boolean; finesse?: boolean }): number {
  const str = mod(abilities.str), dex = mod(abilities.dex);
  return weapon.ranged ? dex : weapon.finesse ? Math.max(str, dex) : str;
}

/** Deterministic numbers of an active mastery property: Graze damage, Topple save DC, Cleave damage bonus. */
export function masteryNumbers(property: MasteryProperty, abilityMod: number, proficiency: number, otherDamageBonus: number) {
  return {
    graze: property === "Graze" ? Math.max(0, abilityMod) : undefined,
    toppleDc: property === "Topple" ? 8 + abilityMod + proficiency : undefined,
    /** Flat bonus on the Cleave damage: no ability modifier unless negative, other bonuses (magic) stay. */
    cleaveBonus: property === "Cleave" ? otherDamageBonus + Math.min(0, abilityMod) : undefined,
  };
}
