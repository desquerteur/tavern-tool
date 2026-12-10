// Rules shared by both versions (identical in SRD 5.1 and SRD 5.2).
import { mod, type Abilities } from "../lib/types";
import type { SlotRow } from "./types";

/** SRD armor table: base AC and the maximum Dexterity bonus (undefined = no limit). */
export const ARMOR: Record<string, { base: number; dexMax?: number }> = {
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

/**
 * Best Armor Class from the carried equipment (SRD armor names and "Shield", each with an optional
 * magic suffix such as "+1"). `unarmored` gives the class/subclass formula without armor, if any.
 */
/** Parses a free-text equipment line ("Chain Mail", "Shield +1") into armor or shield stats. */
export function parseLegacyArmor(item: string): { shield: boolean; base: number; dexMax?: number; bonus: number; name: string } | undefined {
  const m = /^(.*?)(?:\s*\+(\d))?$/.exec(item.trim().toLowerCase())!;
  const name = m[1].replace(/ armor$/, "").replace(/^wooden /, "");
  const bonus = Number(m[2] ?? 0);
  if (name === "shield") return { shield: true, base: 2, bonus, name: item.trim() };
  const armor = ARMOR[name];
  return armor ? { shield: false, base: armor.base, dexMax: armor.dexMax, bonus, name: item.trim() } : undefined;
}

export function armorFromEquipment(
  equipment: string[], abilities: Abilities, unarmored: (dex: number, shield: number) => number | undefined,
): number {
  const dex = mod(abilities.dex);
  let armored: number | undefined;
  let shield = 0;
  for (const item of equipment) {
    const armor = parseLegacyArmor(item);
    if (!armor) continue;
    if (armor.shield) shield = Math.max(shield, armor.base + armor.bonus);
    else armored = Math.max(armored ?? 0, armor.base + Math.min(dex, armor.dexMax ?? 99) + armor.bonus);
  }
  if (armored !== undefined) return armored + shield;
  return unarmored(dex, shield) ?? 10 + dex + shield;
}

/** Full casters: index = level - 1, entry = slots for spell levels 1, 2, 3 ... (same table in both SRDs). */
export const FULL_SLOTS = [
  [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1],
];
export const FULL_CASTERS = ["Bard", "Cleric", "Druid", "Sorcerer", "Wizard"];
export const HALF_CASTERS = ["Paladin", "Ranger"];

export const clampLevel = (level: number) => Math.min(20, Math.max(1, Math.round(level) || 1));

export const slotRows = (slots: number[]): SlotRow[] =>
  slots.map((total, i) => ({ key: String(i + 1), label: `Level ${i + 1}`, spellLevel: i + 1, total }));

/** Warlock Pact Magic (same in both SRDs). */
export function pactSlots(level: number): SlotRow[] {
  const lvl = clampLevel(level);
  const total = lvl === 1 ? 1 : lvl < 11 ? 2 : lvl < 17 ? 3 : 4;
  const spellLevel = Math.min(5, Math.ceil(lvl / 2));
  return [{ key: "pact", label: `Pact Slots (Level ${spellLevel})`, spellLevel, total }];
}

/** Cantrips known [lvl 1-3, 4-9, 10+] (same in both SRDs). */
export const CANTRIPS: Record<string, [number, number, number]> = {
  Bard: [2, 3, 4], Cleric: [3, 4, 5], Druid: [2, 3, 4], Sorcerer: [4, 5, 6], Warlock: [2, 3, 4], Wizard: [3, 4, 5],
};
export const cantripsAt = (className: string, level: number) =>
  CANTRIPS[className]?.[level >= 10 ? 2 : level >= 4 ? 1 : 0] ?? 0;

export const bardicDie = (level: number) => (level >= 15 ? 12 : level >= 10 ? 10 : level >= 5 ? 8 : 6);

/** Multiclassing prerequisites (13 in the listed abilities; Fighter: Str or Dex) – same in both SRDs. */
export const MULTICLASS_REQ: Record<string, { all?: (keyof Abilities)[]; any?: (keyof Abilities)[] }> = {
  Barbarian: { all: ["str"] }, Bard: { all: ["cha"] }, Cleric: { all: ["wis"] }, Druid: { all: ["wis"] },
  Fighter: { any: ["str", "dex"] }, Monk: { all: ["dex", "wis"] }, Paladin: { all: ["str", "cha"] },
  Ranger: { all: ["dex", "wis"] }, Rogue: { all: ["dex"] }, Sorcerer: { all: ["cha"] }, Warlock: { all: ["cha"] },
  Wizard: { all: ["int"] },
};
export function meetsMulticlass(className: string, abilities: Abilities): boolean {
  const r = MULTICLASS_REQ[className];
  if (!r) return true;
  return (r.all ?? []).every((a) => abilities[a] >= 13) && (!r.any || r.any.some((a) => abilities[a] >= 13));
}
