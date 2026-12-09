// Rule data for the character sheet, from the System Reference Document 5.2
// by Wizards of the Coast LLC, licensed under CC-BY-4.0.
import type { Character } from "../lib/types";
import { mod } from "../lib/types";
import { profBonus } from "../data/srd";

/** Optional sheet fields; old documents simply lack them. */
export type SheetCharacter = Character & {
  spellCasts?: Record<string, number>;   // casts per spell since the last rest that resets it
  preparedSpells?: string[];             // Wizard: prepared subset of the spellbook (c.spells)
  usesUsed?: Record<string, number>;     // limited-use features, used count per feature
  concentration?: string;                // spell currently concentrated on ("" = none)
};

/** Local caster demo for /sheet/demo-caster (no Firestore): level-5 Elf Wizard (Evoker). */
export const DEMO_CASTER: SheetCharacter = {
  id: "demo-caster", ownerId: "demo", name: "Elara Mondlicht", className: "Wizard", subclass: "Evoker",
  species: "Elf", background: "Sage", level: 5,
  abilities: { str: 8, dex: 14, con: 14, int: 18, wis: 12, cha: 10 },
  maxHp: 32, currentHp: 27, tempHp: 0, ac: 12, speed: 30,
  skillProficiencies: ["Arcana", "History", "Investigation", "Perception"], savingThrows: ["int", "wis"],
  spells: ["Fire Bolt", "Mage Hand", "Light", "Ray of Frost", "Magic Missile", "Shield", "Detect Magic", "Sleep",
    "Mage Armor", "Misty Step", "Scorching Ray", "Fireball", "Counterspell", "Haste"],
  preparedSpells: ["Magic Missile", "Shield", "Detect Magic", "Mage Armor", "Misty Step", "Scorching Ray", "Fireball", "Counterspell", "Haste"],
  equipment: ["2 Daggers", "Arcane Focus (Quarterstaff)", "Robe", "Spellbook", "Scholar's Pack", "5 GP"],
  features: ["Fey Ancestry", "Trance", "Magic Initiate (Wizard)"],
  notes: "Gelehrte aus der Mondbibliothek. Sammelt verbotene Zauberformeln.",
  expertise: ["Arcana"], slotsUsed: { "1": 1 }, spellCasts: { "Magic Missile": 1 },
};

// ---- Weapons -------------------------------------------------------------
export interface Weapon { dmg: string; type: string; simple?: boolean; finesse?: boolean; ranged?: boolean; thrown?: boolean; light?: boolean; range?: string; versatile?: string; reach?: number }
export const WEAPONS: Record<string, Weapon> = {
  "club": { dmg: "1d4", type: "Bludgeoning", simple: true, light: true },
  "dagger": { dmg: "1d4", type: "Piercing", simple: true, finesse: true, light: true, thrown: true, range: "20/60" },
  "greatclub": { dmg: "1d8", type: "Bludgeoning", simple: true },
  "handaxe": { dmg: "1d6", type: "Slashing", simple: true, light: true, thrown: true, range: "20/60" },
  "javelin": { dmg: "1d6", type: "Piercing", simple: true, thrown: true, range: "30/120" },
  "light hammer": { dmg: "1d4", type: "Bludgeoning", simple: true, light: true, thrown: true, range: "20/60" },
  "mace": { dmg: "1d6", type: "Bludgeoning", simple: true },
  "quarterstaff": { dmg: "1d6", type: "Bludgeoning", simple: true, versatile: "1d8" },
  "sickle": { dmg: "1d4", type: "Slashing", simple: true, light: true },
  "spear": { dmg: "1d6", type: "Piercing", simple: true, thrown: true, range: "20/60", versatile: "1d8" },
  "dart": { dmg: "1d4", type: "Piercing", simple: true, finesse: true, thrown: true, range: "20/60" },
  "light crossbow": { dmg: "1d8", type: "Piercing", simple: true, ranged: true, range: "80/320" },
  "shortbow": { dmg: "1d6", type: "Piercing", simple: true, ranged: true, range: "80/320" },
  "sling": { dmg: "1d4", type: "Bludgeoning", simple: true, ranged: true, range: "30/120" },
  "battleaxe": { dmg: "1d8", type: "Slashing", versatile: "1d10" },
  "flail": { dmg: "1d8", type: "Bludgeoning" },
  "glaive": { dmg: "1d10", type: "Slashing" },
  "greataxe": { dmg: "1d12", type: "Slashing" },
  "greatsword": { dmg: "2d6", type: "Slashing" },
  "halberd": { dmg: "1d10", type: "Slashing" },
  "lance": { dmg: "1d10", type: "Piercing" },
  "longsword": { dmg: "1d8", type: "Slashing", versatile: "1d10" },
  "maul": { dmg: "2d6", type: "Bludgeoning" },
  "morningstar": { dmg: "1d8", type: "Piercing" },
  "pike": { dmg: "1d10", type: "Piercing" },
  "rapier": { dmg: "1d8", type: "Piercing", finesse: true },
  "scimitar": { dmg: "1d6", type: "Slashing", finesse: true, light: true },
  "shortsword": { dmg: "1d6", type: "Piercing", finesse: true, light: true },
  "trident": { dmg: "1d8", type: "Piercing", thrown: true, range: "20/60", versatile: "1d10" },
  "warhammer": { dmg: "1d8", type: "Bludgeoning", versatile: "1d10" },
  "war pick": { dmg: "1d8", type: "Piercing", versatile: "1d10" },
  "whip": { dmg: "1d4", type: "Slashing", finesse: true },
  "blowgun": { dmg: "1", type: "Piercing", ranged: true, range: "25/100" },
  "hand crossbow": { dmg: "1d6", type: "Piercing", ranged: true, light: true, range: "30/120" },
  "heavy crossbow": { dmg: "1d10", type: "Piercing", ranged: true, range: "100/400" },
  "longbow": { dmg: "1d8", type: "Piercing", ranged: true, range: "150/600" },
  "musket": { dmg: "1d12", type: "Piercing", ranged: true, range: "40/120" },
  "pistol": { dmg: "1d10", type: "Piercing", ranged: true, range: "30/90" },
};
export const MARTIAL_CLASSES = ["Barbarian", "Fighter", "Paladin", "Ranger"];
export const ARMOR_NAMES = /\b(padded|leather|hide|chain|scale|breastplate|half plate|ring mail|splint|plate|shield)\b/i;

/** Finds an SRD weapon in an equipment line such as "8 Javelins", "Longsword +1" or "Druidic Focus (Quarterstaff)". */
export function parseWeapon(item: string) {
  const plus = /\+(\d)\s*$/.exec(item);
  const magic = plus ? Number(plus[1]) : 0;
  const base = item.replace(/\+\d\s*$/, "").trim().toLowerCase();
  const inner = /\(([^)]+)\)/.exec(base)?.[1];
  for (const raw of [inner, base].filter(Boolean) as string[]) {
    const name = raw.replace(/^\d+\s*/, "").trim();
    for (const key of [name, name.replace(/axes$/, "axe"), name.replace(/es$/, ""), name.replace(/s$/, "")]) {
      if (Object.hasOwn(WEAPONS, key)) return { key, weapon: WEAPONS[key], magic };
    }
  }
  return undefined;
}

// ---- Actions -------------------------------------------------------------
export const BASIC_ACTIONS: [string, string][] = [
  ["Attack", "Ein Angriff mit einer Waffe oder ein Unarmed Strike."],
  ["Dash", "Zusätzliche Bewegung in Höhe deines Speed."],
  ["Disengage", "Deine Bewegung provoziert keine Opportunity Attacks."],
  ["Dodge", "Angriffe gegen dich mit Disadvantage, Dex Saves mit Advantage."],
  ["Help", "Einem Verbündeten Advantage verschaffen."],
  ["Hide", "Dexterity (Stealth) Check, um dich zu verstecken."],
  ["Influence", "Eine Kreatur mit Charisma oder Wisdom überzeugen."],
  ["Magic", "Einen Zauber wirken oder einen magischen Gegenstand nutzen."],
  ["Ready", "Eine Aktion für einen Auslöser vorbereiten."],
  ["Search", "Wisdom Check, um etwas zu finden."],
  ["Study", "Intelligence Check, um etwas zu erinnern oder zu verstehen."],
  ["Utilize", "Einen nicht-magischen Gegenstand benutzen."],
];

// ---- Spells --------------------------------------------------------------
const CANTRIPS: Record<string, [number, number, number]> = { // cantrips known at levels 1 / 4 / 10
  Bard: [2, 3, 4], Cleric: [3, 4, 5], Druid: [2, 3, 4], Sorcerer: [4, 5, 6], Warlock: [2, 3, 4], Wizard: [3, 4, 5],
};
const FULL_PREP = [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22];
const PREPARED: Record<string, number[]> = { // prepared spells per level 1..20
  Bard: FULL_PREP, Cleric: FULL_PREP, Druid: FULL_PREP,
  Sorcerer: [2, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
  Warlock: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
  Wizard: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 23, 24, 25],
  Paladin: [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15],
  Ranger: [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15],
};
const lv = (level: number) => Math.min(20, Math.max(1, level));
export function cantripLimit(className: string, level: number) {
  const t = CANTRIPS[className];
  return t ? t[level >= 10 ? 2 : level >= 4 ? 1 : 0] : 0;
}
export const preparedLimit = (className: string, level: number) => PREPARED[className]?.[lv(level) - 1] ?? 0;

// ---- Limited uses ----------------------------------------------------------
export type Reset = "short" | "short-one" | "long";
export interface LimitedUse { key: string; name: string; max: number; reset: Reset; note: string }

const by = (level: number, steps: [number, number][]) => steps.reduce((n, [from, v]) => (level >= from ? v : n), 0);

/** Limited-use features of a character at its level ("short-one": a Short Rest regains one use). */
export function limitedUses(c: Character): LimitedUse[] {
  const L = c.level;
  const cha = Math.max(1, mod(c.abilities.cha));
  const pb = profBonus(L);
  const out: LimitedUse[] = [];
  const add = (name: string, max: number, reset: Reset, note: string) => { if (max > 0) out.push({ key: name, name, max, reset, note }); };
  switch (c.className) {
    case "Barbarian": add("Rage", by(L, [[1, 2], [3, 3], [6, 4], [12, 5], [17, 6]]), "short-one", "Bonus Action"); break;
    case "Bard": add("Bardic Inspiration", cha, L >= 5 ? "short" : "long", "Bonus Action, d6–d12"); break;
    case "Cleric": add("Channel Divinity", by(L, [[2, 2], [6, 3], [18, 4]]), "short-one", "Magic Action"); break;
    case "Druid": add("Wild Shape", by(L, [[2, 2], [6, 3], [17, 4]]), "short-one", "Bonus Action"); break;
    case "Fighter":
      add("Second Wind", by(L, [[1, 2], [4, 3], [10, 4]]), "short-one", "Bonus Action, 1d10 + Level HP");
      add("Action Surge", by(L, [[2, 1], [17, 2]]), "short", "Eine zusätzliche Aktion");
      add("Indomitable", by(L, [[9, 1], [13, 2], [17, 3]]), "long", "Fehlgeschlagenen Save wiederholen");
      break;
    case "Monk": add("Focus Points", L >= 2 ? L : 0, "short", "Flurry of Blows, Patient Defense, Step of the Wind"); break;
    case "Paladin": add("Channel Divinity", by(L, [[3, 2], [11, 3]]), "short-one", "Magic Action"); break;
    case "Ranger": add("Favored Enemy", by(L, [[1, 2], [5, 3], [9, 4], [13, 5], [17, 6]]), "long", "Hunter's Mark ohne Slot"); break;
    case "Sorcerer":
      add("Innate Sorcery", 2, "long", "Bonus Action, 1 Minute");
      add("Sorcery Points", L >= 2 ? L : 0, "long", "Metamagic, Slots erschaffen");
      break;
    case "Warlock": add("Magical Cunning", L >= 2 ? 1 : 0, "long", "Pact Slots teilweise zurück"); break;
    case "Wizard": add("Arcane Recovery", 1, "long", "Slots nach Short Rest zurück"); break;
  }
  if (c.species === "Dragonborn") add("Breath Weapon", pb, "long", "Ersetzt einen Angriff");
  if (c.species === "Orc") { add("Adrenaline Rush", pb, "short", "Dash als Bonus Action"); add("Relentless Endurance", 1, "long", "Auf 1 HP statt 0"); }
  if (c.species === "Goliath") add("Giant Ancestry", pb, "long", "Kraft deines Riesenerbes");
  return out;
}
