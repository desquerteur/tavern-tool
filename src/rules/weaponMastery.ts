// Weapon Mastery (SRD 5.2.1 only): which kinds of weapons a character can use the mastery property of.
// Source: System Reference Document 5.2.1 by Wizards of the Coast LLC, CC-BY-4.0
// (https://creativecommons.org/licenses/by/4.0/legalcode) – class features of Barbarian, Fighter, Paladin,
// Ranger and Rogue (PDF pp. 29, 48, 54, 58, 62) and "Mastery Properties" (pp. 90–91). SRD 5.1 has no Weapon Mastery.
// The stored field is `weaponMasteries`: catalog ids of the 2024 item catalog (e.g. "longsword").
// firestore.rules mirrors MASTERY_WEAPONS and the counts (tests/weapon-mastery.test.ts keeps them in sync).
import { tr } from "../i18n/locale";
import { mod, type Abilities } from "../lib/types";
import type { Ruleset } from "./types";
import { normalizeRuleset } from "./index";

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
  if (normalizeRuleset(ruleset) === "5e-2014") return 0;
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

/** SRD 5.2.1 mastery properties in both languages (CC-BY-4.0; German PDF line breaks normalized).
 * Short reminders use the sheet’s distances in feet, not the German reference’s metric units. */
function masteryText(de: string, en: string, hintDe: string, hintEn: string) {
  return {
    get srd() { return tr(de, en); },
    get hint() { return tr(hintDe, hintEn); },
  };
}

export const MASTERY_TEXT: Record<MasteryProperty, { srd: string; hint: string }> = {
  Cleave: masteryText(
    "Wenn du eine Kreatur mit einem Nahkampfangriffswurf triffst, den du mit dieser Waffe ausführst, kannst du mit der Waffe einen weiteren Nahkampfangriff auf eine zweite Kreatur im Abstand von bis zu 1,5 Metern von der ersten ausführen, sofern die zweite sich ebenfalls in Reichweite befindet. Bei einem Treffer erleidet die Kreatur den Waffenschaden. Du fügst dem Schaden jedoch nicht deinen Attributsmodifikator hinzu, sofern dieser Modifikator nicht negativ ist. Du kannst diesen zusätzlichen Angriff nur einmal pro Zug ausführen.",
    "If you hit a creature with a melee attack roll using this weapon, you can make a melee attack roll with the weapon against a second creature within 5 feet of the first that is also within your reach. On a hit, the second creature takes the weapon's damage, but don't add your ability modifier to that damage unless that modifier is negative. You can make this extra attack only once per turn.",
    "Nahkampftreffer: einmal pro Zug ein zweites Ziel im Umkreis von 5 Fuß um das erste angreifen. Nur negative Attributsmodifikatoren zum Schaden addieren.",
    "Melee hit: once per turn, attack a second target within 5 ft of the first. Only add a negative ability modifier to damage."),
  Graze: masteryText(
    "Wenn dein Angriffswurf mit dieser Waffe eine Kreatur verfehlt, kannst du der Kreatur Schaden in Höhe des Attributsmodifikators zufügen, den du für den Angriffswurf verwendet hast. Die Schadensart entspricht der Waffe. Der Schaden kann nur durch Erhöhen des Attributsmodifikators erhöht werden.",
    "If your attack roll with this weapon misses a creature, you can deal damage to that creature equal to the ability modifier you used to make the attack roll. This damage is the same type dealt by the weapon, and the damage can be increased only by increasing the ability modifier.",
    "Verfehlt: Schaden in Höhe des Attributsmodifikators.",
    "Miss: deal damage equal to your attack’s ability modifier."),
  Nick: masteryText(
    "Wenn du den zusätzlichen Angriff der Eigenschaft Leicht ausführst, kannst du dies als Teil der Angriffsaktion statt als Bonusaktion tun. Du kannst diesen zusätzlichen Angriff nur einmal pro Zug ausführen.",
    "When you make the extra attack of the Light property, you can make it as part of the Attack action instead of as a Bonus Action. You can make this extra attack only once per turn.",
    "Einmal pro Zug: Zusatzangriff der Eigenschaft Leicht als Teil der Angriffsaktion statt als Bonusaktion.",
    "Once per turn, make the Light property’s extra attack as part of the Attack action instead of a bonus action."),
  Push: masteryText(
    "Wenn du eine Kreatur mit dieser Waffe triffst, kannst du sie bis zu drei Meter weit in gerader Linie von dir wegstoßen, sofern sie von höchstens großer Größe ist.",
    "If you hit a creature with this weapon, you can push the creature up to 10 feet straight away from yourself if it is Large or smaller.",
    "Treffer: Ziel der Größe Groß oder kleiner bis zu 10 Fuß gerade wegstoßen.",
    "Hit: push a Large or smaller target up to 10 ft straight away from you."),
  Sap: masteryText(
    "Wenn du eine Kreatur mit dieser Waffe triffst, ist diese Kreatur bei ihrem nächsten Angriffswurf vor Beginn deines nächsten Zugs im Nachteil.",
    "If you hit a creature with this weapon, that creature has Disadvantage on its next attack roll before the start of your next turn.",
    "Treffer: Ziel hat Nachteil auf seinen nächsten Angriffswurf vor deinem nächsten Zug.",
    "Hit: the target has disadvantage on its next attack roll before your next turn."),
  Slow: masteryText(
    "Wenn du eine Kreatur mit dieser Waffe triffst und ihr Schaden zufügst, kannst du ihre Bewegungsrate bis zum Beginn deines nächsten Zugs um drei Meter verringern. Wird die Kreatur mehrfach von Waffen mit dieser Eigenschaft getroffen, so wird ihre Bewegungsrate dennoch nur um drei Meter verringert.",
    "If you hit a creature with this weapon and deal damage to it, you can reduce its Speed by 10 feet until the start of your next turn. If the creature is hit more than once by weapons that have this property, the Speed reduction doesn't exceed 10 feet.",
    "Treffer mit Schaden: Bewegungsrate des Ziels −10 Fuß bis zu deinem nächsten Zug (nicht stapelbar).",
    "Damaging hit: reduce the target’s speed by 10 ft until your next turn. Doesn’t stack."),
  Topple: masteryText(
    "Wenn du eine Kreatur mit dieser Waffe triffst, kannst du sie zu einem Konstitutionsrettungswurf (SG 8 plus Attributsmodifikator für den Angriffswurf plus dein Übungsbonus) zwingen. Misslingt der Wurf, so wird die Kreatur umgestoßen und hat den Zustand Liegend.",
    "If you hit a creature with this weapon, you can force the creature to make a Constitution saving throw (DC 8 plus the ability modifier used to make the attack roll and your Proficiency Bonus). On a failed save, the creature has the Prone condition.",
    "Treffer: Misslingt dem Ziel ein Konstitutionsrettungswurf, hat es den Zustand Liegend.",
    "Hit: the target falls prone on a failed Constitution saving throw."),
  Vex: masteryText(
    "Wenn du eine Kreatur mit dieser Waffe triffst und ihr Schaden zufügst, bist du beim nächsten Angriffswurf gegen diese Kreatur vor Ende deines nächsten Zugs im Vorteil.",
    "If you hit a creature with this weapon and deal damage to the creature, you have Advantage on your next attack roll against that creature before the end of your next turn.",
    "Treffer mit Schaden: Vorteil auf deinen nächsten Angriffswurf gegen dieses Ziel bis Ende deines nächsten Zugs.",
    "Damaging hit: advantage on your next attack roll against this target before the end of your next turn."),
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
