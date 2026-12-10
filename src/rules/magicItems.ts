// Mechanical effects of SRD magic items on the sheet, per edition. Only items printed in the
// edition's SRD (SRD 5.1 / SRD 5.2.1, CC-BY-4.0) appear here; tests/items.test.ts checks every key
// against the edition's catalog. Everything not modelled stays readable as the item's SRD text.
import type { ItemEffect } from "./items";
import type { Ruleset } from "./types";

export interface MagicVariant {
  key: string;
  label: string;
  /** +N on attack/damage (weapons) or AC (armor, shields). */
  bonus?: number;
  rarity?: string;
  effects?: ItemEffect[];
}

export interface MagicRule {
  /** Fixed +N of the item. */
  bonus?: number;
  effects?: ItemEffect[];
  /** The player picks one (e.g. +1/+2/+3, giant type). */
  variants?: MagicVariant[];
  /** Catalog ids the base weapon/armor is chosen from (one entry = fixed base). */
  baseIds?: string[];
  /** Not a weapon/armor family (no base choice even if the type line names one). */
  noBase?: boolean;
  /** The item removes the base armor's Stealth Disadvantage / Strength requirement (Mithral). */
  noStealthDisadvantage?: boolean;
  noStrength?: boolean;
  /** The weapon deals this damage type instead of its base type (Sun Blade: Radiant). */
  damageType?: string;
  /** Weapon properties the item adds to its base weapon (Sun Blade: Finesse). */
  addProperties?: string[];
}

const plus = (rarities: [string, string, string]): MagicVariant[] =>
  [1, 2, 3].map((n) => ({ key: `+${n}`, label: `+${n}`, bonus: n, rarity: rarities[n - 1] }));

const protection: ItemEffect[] = [{ kind: "ac", value: 1 }, { kind: "save", value: 1 }];
const set = (ability: "str" | "dex" | "con" | "int" | "wis" | "cha", value: number): ItemEffect => ({ kind: "ability", ability, mode: "set", value });
const ioun = (key: string, label: string, effects: ItemEffect[]): MagicVariant => ({ key, label, effects });
const raise = (ability: "str" | "dex" | "con" | "int" | "wis" | "cha"): ItemEffect[] => [{ kind: "ability", ability, mode: "bonus", value: 2, max: 20 }];
const PLATE = ["plate", "plate-armor"];
/** Extra damage of the weapon's own type: type "". */
const WEAPON_TYPE = "";

const SHARED: Record<string, MagicRule> = {
  "armor-1-2-or-3": { variants: plus(["rare", "very rare", "legendary"]) },
  "weapon-1-2-or-3": { variants: plus(["uncommon", "rare", "very rare"]) },
  "shield-1-2-or-3": { variants: plus(["uncommon", "rare", "very rare"]), baseIds: ["shield"] },
  "adamantine-armor": {},
  "mithral-armor": { noStealthDisadvantage: true, noStrength: true },
  "elven-chain": { bonus: 1, baseIds: ["chain-shirt"] },
  "dragon-scale-mail": { bonus: 1, baseIds: ["scale-mail"] },
  "dwarven-plate": { bonus: 2, baseIds: PLATE },
  "demon-armor": { bonus: 1, baseIds: PLATE },
  "glamoured-studded-leather": { bonus: 1, baseIds: ["studded-leather", "studded-leather-armor"] },
  "ring-of-protection": { effects: protection },
  "cloak-of-protection": { effects: protection },
  "bracers-of-defense": { effects: [{ kind: "ac", value: 2, unarmored: true }] },
  "gauntlets-of-ogre-power": { effects: [set("str", 19)] },
  "headband-of-intellect": { effects: [set("int", 19)] },
  "amulet-of-health": { effects: [set("con", 19)] },
  "belt-of-giant-strength": { variants: [
    { key: "hill", label: "Hill Giant", effects: [set("str", 21)] },
    { key: "stone", label: "Stone Giant", effects: [set("str", 23)] },
    { key: "frost", label: "Frost Giant", effects: [set("str", 23)] },
    { key: "fire", label: "Fire Giant", effects: [set("str", 25)] },
    { key: "cloud", label: "Cloud Giant", effects: [set("str", 27)] },
    { key: "storm", label: "Storm Giant", effects: [set("str", 29)] },
  ] },
  "ioun-stone": { variants: [
    ioun("agility", "Agility", raise("dex")), ioun("fortitude", "Fortitude", raise("con")),
    ioun("insight", "Insight", raise("wis")), ioun("intellect", "Intellect", raise("int")),
    ioun("leadership", "Leadership", raise("cha")), ioun("strength", "Strength", raise("str")),
    ioun("protection", "Protection", [{ kind: "ac", value: 1 }]),
  ] },
  "stone-of-good-luck-luckstone": { effects: [{ kind: "check", value: 1 }, { kind: "save", value: 1 }] },
  "luck-blade": { bonus: 1, effects: [{ kind: "save", value: 1 }] },
  "flame-tongue": { effects: [{ kind: "extraDamage", dice: "2d6", type: "Fire", when: "entflammt" }] },
  "frost-brand": { effects: [{ kind: "extraDamage", dice: "1d6", type: "Cold" }] },
  "holy-avenger": { bonus: 3, effects: [{ kind: "extraDamage", dice: "2d10", type: "Radiant", when: "gegen Fiends und Undead" }] },
  "dragon-slayer": { bonus: 1, effects: [{ kind: "extraDamage", dice: "3d6", type: WEAPON_TYPE, when: "gegen Dragons" }] },
  "giant-slayer": { bonus: 1, effects: [{ kind: "extraDamage", dice: "2d6", type: WEAPON_TYPE, when: "gegen Giants" }] },
  "sun-blade": { bonus: 2, baseIds: ["longsword"], damageType: "Radiant", addProperties: ["Finesse"],
    effects: [{ kind: "extraDamage", dice: "1d8", type: "Radiant", when: "gegen Undead" }] },
  "mace-of-disruption": { effects: [{ kind: "extraDamage", dice: "2d6", type: "Radiant", when: "gegen Fiends und Undead" }] },
  // SRD 5.1: a natural 20 adds 2d6 Bludgeoning (4d6 against Constructs).
  "mace-of-smiting": { bonus: 1, effects: [{ kind: "critDamage", dice: "2d6", type: "Bludgeoning" }] },
  "defender": { bonus: 3 },
  "vorpal-sword": { bonus: 3 },
  "nine-lives-stealer": { bonus: 2 },
  "scimitar-of-speed": { bonus: 2 },
  "berserker-axe": { bonus: 1 },
  // SRD 5.1: extra 1d8 (2d8 against Giants) on a ranged hit, of the weapon's type.
  "dwarven-thrower": { bonus: 3, effects: [{ kind: "extraDamage", dice: "1d8", type: WEAPON_TYPE, when: "geworfen" }] },
  // SRD 5.1: only on a natural 20.
  "vicious-weapon": { effects: [{ kind: "critDamage", dice: "2d6", type: WEAPON_TYPE }] },
  "sword-of-life-stealing": { effects: [{ kind: "critDamage", dice: "3d6", type: "Necrotic" }] },
  "staff-of-power": { bonus: 2, baseIds: ["quarterstaff"], effects: [{ kind: "ac", value: 2 }, { kind: "save", value: 2 }] },
  "staff-of-the-magi": { bonus: 2, baseIds: ["quarterstaff"] },
  "staff-of-striking": { bonus: 3, baseIds: ["quarterstaff"] },
};

/** Edition differences on top of SHARED (undefined removes an entry). */
const EDITION: Record<Ruleset, Record<string, MagicRule | undefined>> = {
  "5e-2014": {},
  // SRD 5.2.1 wording differs from SRD 5.1 for these items.
  "5e-2024": {
    // "Armor (Chain Mail or Chain Shirt)", "Armor (Half Plate Armor or Plate Armor)", "Armor (Any Light, Medium, or Heavy)".
    "elven-chain": { bonus: 1, baseIds: ["chain-shirt", "chain-mail"] },
    "dwarven-plate": { bonus: 2, baseIds: ["half-plate", "half-plate-armor", ...PLATE] },
    "demon-armor": { bonus: 1 },
    // Every hit: extra 2d6 of the weapon's type.
    "vicious-weapon": { effects: [{ kind: "extraDamage", dice: "2d6", type: WEAPON_TYPE }] },
    // Natural 20: extra 15 Necrotic (not Constructs or Undead).
    "sword-of-life-stealing": { effects: [{ kind: "critDamage", dice: "15", type: "Necrotic" }] },
    // Natural 20: extra 7 Bludgeoning (14 against Constructs).
    "mace-of-smiting": { bonus: 1, effects: [{ kind: "critDamage", dice: "7", type: "Bludgeoning" }] },
    // Ranged hit: extra 1d8 Force (2d8 against Giants).
    "dwarven-thrower": { bonus: 3, effects: [{ kind: "extraDamage", dice: "1d8", type: "Force", when: "Fernkampf (geworfen)" }] },
  },
};

export function magicRule(edition: Ruleset | undefined, id: string): MagicRule | undefined {
  const own = edition ? EDITION[edition] : undefined;
  if (own && Object.hasOwn(own, id)) return own[id];
  return Object.hasOwn(SHARED, id) ? SHARED[id] : undefined;
}

/** All modelled item ids of an edition (tests). */
export const magicRuleIds = (edition: Ruleset) =>
  [...new Set([...Object.keys(SHARED), ...Object.keys(EDITION[edition])])].filter((id) => magicRule(edition, id));
