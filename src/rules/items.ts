import { tr } from "../i18n/locale";
import { martialOrder } from "./classOrder";
// Structured inventory: SRD items (presets from the edition's catalog) and custom items, their
// equip/attunement state and the effects they have on the sheet while equipped.
// Catalog data: src/data/items/srd-5e-2014.json (SRD 5.1) and srd-5e-2024.json (SRD 5.2.1), CC-BY-4.0.
import { mod, type Abilities, type Ability, type ClassProgression } from "../lib/types";
import { profBonus } from "../data/srd";
import { MARTIAL_CLASSES, type Weapon } from "../pages/sheetData";
import { legacyAttackFor } from "./legacyAttacks";
import { parseLegacyArmor } from "./common";
import { magicRule } from "./magicItems";
import type { Ruleset, RulesEngine } from "./types";

export type ItemCategory = "weapon" | "armor" | "gear" | "tool" | "magic";
export const ITEM_CATEGORIES: { id: ItemCategory; label: string }[] = [
  { id: "weapon", get label() { return tr("Waffen", "Weapons"); } }, { id: "armor", get label() { return tr("Rüstungen & Schilde", "Armor & shields"); } }, { id: "gear", get label() { return tr("Ausrüstung", "Adventuring gear"); } },
  { id: "tool", get label() { return tr("Werkzeuge", "Tools"); } }, { id: "magic", get label() { return tr("Magische Gegenstände", "Magic items"); } },
];

export interface ItemWeapon {
  kind: "simple" | "martial";
  ranged: boolean;
  dmg: string;
  type: string;
  properties: string[];
  range?: string;
  versatile?: string;
  /** SRD 5.2 Weapon Mastery property. */
  mastery?: string;
  ammo?: string;
}

export interface ItemArmor {
  type: "light" | "medium" | "heavy" | "shield";
  /** Base AC (shield: the bonus, normally 2). */
  ac: number;
  /** Maximum Dexterity modifier (medium 2, heavy 0; undefined = no limit). */
  dexMax?: number;
  strength?: number;
  stealthDisadvantage?: boolean;
  don?: string;
  doff?: string;
}

/** One entry of an edition's SRD catalog. */
export interface SrdItem {
  id: string;
  name: string;
  category: ItemCategory;
  cost?: string;
  weight?: number;
  weapon?: ItemWeapon;
  armor?: ItemArmor;
  magic?: { type: string; rarity: string; attunement?: boolean | string };
  text?: string;
}

export interface ItemCatalog {
  edition: Ruleset;
  source: string;
  attribution: string;
  items: SrdItem[];
}

export const DAMAGE_TYPES = ["Acid", "Bludgeoning", "Cold", "Fire", "Force", "Lightning", "Necrotic", "Piercing",
  "Poison", "Psychic", "Radiant", "Slashing", "Thunder"] as const;

/** Mechanical effect of an item on the sheet (active while equipped, and attuned if required). */
export type ItemEffect =
  /** bonus: score + value (up to max); set: the score becomes value unless it is already higher. */
  | { kind: "ability"; ability: Ability; mode: "bonus" | "set"; value: number; max?: number }
  /** AC bonus; unarmored: only while wearing no armor and no shield (Bracers of Defense). */
  | { kind: "ac"; value: number; unarmored?: boolean }
  /** Saving throw bonus, all saves without ability. */
  | { kind: "save"; value: number; ability?: Ability }
  /** Ability check bonus (incl. skills and initiative). */
  | { kind: "check"; value: number }
  /** Weapon: attack roll bonus. */
  | { kind: "attack"; value: number }
  /** Weapon: flat damage bonus. */
  | { kind: "damage"; value: number }
  /** Weapon: extra damage dice of its own type on a hit; `when` makes it a separate, conditional roll. */
  | { kind: "extraDamage"; dice: string; type: string; when?: string }
  /** Weapon: extra damage only on a critical hit (not doubled). */
  | { kind: "critDamage"; dice: string; type: string };

export const EFFECT_KINDS: { id: ItemEffect["kind"]; label: string }[] = [
  { id: "ability", get label() { return tr("Attributswert", "Ability score"); } }, { id: "ac", get label() { return tr("Rüstungsklasse", "Armor Class"); } }, { id: "save", get label() { return tr("Rettungswürfe", "Saving throws"); } },
  { id: "check", get label() { return tr("Attributswürfe", "Ability checks"); } }, { id: "attack", get label() { return tr("Angriffsbonus (Waffe)", "Attack bonus (weapon)"); } },
  { id: "damage", get label() { return tr("Schadensbonus (Waffe)", "Damage bonus (weapon)"); } }, { id: "extraDamage", get label() { return tr("Zusatzschaden (Waffe)", "Extra damage (weapon)"); } },
  { id: "critDamage", get label() { return tr("Kritischer Zusatzschaden (Waffe)", "Extra critical damage (weapon)"); } },
];

/** An item in a character's inventory (character doc field `items`). */
export interface InventoryItem {
  /** Random id, unique in the list. */
  id: string;
  name: string;
  qty: number;
  category: ItemCategory;
  /** Catalog id (character's edition); missing = custom item. */
  srd?: string;
  /** Magic weapon/armor families: catalog id of the chosen base weapon or armor. */
  base?: string;
  /** Chosen variant of a magic item family ("+2", "Fire Giant" …). */
  variant?: string;
  equipped?: boolean;
  attuned?: boolean;
  /** Requires attunement. */
  attunement?: boolean;
  weapon?: ItemWeapon;
  armor?: ItemArmor;
  /** +N on attack and damage (weapon) or AC (armor/shield). */
  magicBonus?: number;
  /** Custom weapon: proficiency (default: derived from class like SRD weapons). */
  proficient?: boolean;
  cost?: string;
  weight?: number;
  rarity?: string;
  /** Own effects (custom items, or added to an SRD item by the player). */
  effects?: ItemEffect[];
  notes?: string;
}

export const MAX_ITEMS = 100;
export const MAX_ATTUNED = 3;
export const MAX_EFFECTS = 8;

export const newItemId = () => Math.random().toString(36).slice(2, 10);

/** Weapons, armor and items with effects can be equipped; plain gear and tools only carried. */
export const canEquip = (item: InventoryItem) =>
  !!item.weapon || !!item.armor || item.category === "magic" || !!item.effects?.length;

/** Magic and effects count only while equipped and – if required – attuned. */
export const isActive = (item: InventoryItem) => !!item.equipped && (!item.attunement || !!item.attuned);

/** All effects of an item: its SRD magic rule (edition, variant) plus the player's own. */
export function itemEffects(edition: Ruleset, item: InventoryItem): ItemEffect[] {
  const rule = item.srd ? magicRule(edition, item.srd) : undefined;
  const variant = rule?.variants?.find((v) => v.key === item.variant);
  return [...(rule?.effects ?? []), ...(variant?.effects ?? []), ...(item.effects ?? [])];
}

const activeEffects = (edition: Ruleset, items: InventoryItem[]) =>
  items.filter(isActive).flatMap((item) => itemEffects(edition, item).map((effect) => ({ item, effect })));

export interface Source { label: string; value: number }

/** Ability scores with item effects (bonuses first, then "set to" values that are higher). */
export function effectiveAbilities(edition: Ruleset, base: Abilities, items: InventoryItem[]) {
  const scores = { ...base };
  const sources: Partial<Record<Ability, string[]>> = {};
  const fx = activeEffects(edition, items);
  for (const { item, effect } of fx) {
    if (effect.kind !== "ability" || effect.mode !== "bonus") continue;
    const before = scores[effect.ability];
    scores[effect.ability] = Math.max(before, Math.min(effect.max ?? 30, before + effect.value));
    if (scores[effect.ability] !== before) (sources[effect.ability] ??= []).push(`${item.name} +${scores[effect.ability] - before}`);
  }
  for (const { item, effect } of fx) {
    if (effect.kind !== "ability" || effect.mode !== "set" || scores[effect.ability] >= effect.value) continue;
    scores[effect.ability] = effect.value;
    (sources[effect.ability] ??= []).push(`${item.name}: ${effect.value}`);
  }
  return { abilities: scores, sources };
}

/** Saving throw and ability check bonuses from items. */
export function rollBonuses(edition: Ruleset, items: InventoryItem[]) {
  const fx = activeEffects(edition, items);
  // Without an ability (Death Saving Throw), only generic bonuses apply.
  const save = (a?: Ability): Source[] => fx.flatMap(({ item, effect }) =>
    effect.kind === "save" && (!effect.ability || effect.ability === a) ? [{ label: item.name, value: effect.value }] : []);
  const check: Source[] = fx.flatMap(({ item, effect }) => effect.kind === "check" ? [{ label: item.name, value: effect.value }] : []);
  return { save, check };
}

export const sum = (list: Source[]) => list.reduce((n, s) => n + s.value, 0);

export interface AcInput {
  edition: Ruleset;
  abilities: Abilities;
  /** Free-text equipment lines (legacy items, builder starting equipment). */
  equipment: string[];
  items: InventoryItem[];
  /** The edition's AC without armor for this class (with the given shield bonus already added). */
  unarmored: (abilities: Abilities, shield: number) => number;
}

/** Armor Class from worn armor/shield (structured and legacy) plus item effects, with its breakdown. */
export function armorClass(input: AcInput): { total: number; parts: Source[]; armor?: string; shield?: string; warnings: string[] } {
  const dex = mod(input.abilities.dex);
  const warnings: string[] = [];
  let best: { value: number; parts: Source[]; name: string } | undefined;
  let shield: { value: number; name: string } | undefined;
  const offerArmor = (name: string, base: number, dexMax: number | undefined, bonus: number) => {
    const d = Math.min(dex, dexMax ?? 99);
    const value = base + d + bonus;
    if (!best || value > best.value) {
      best = { value, name, parts: [{ label: name, value: base }, ...(d ? [{ label: "DEX", value: d }] : []),
        ...(bonus ? [{ label: `${name} (magisch)`, value: bonus }] : [])] };
    }
  };
  const offerShield = (name: string, value: number) => { if (!shield || value > shield.value) shield = { value, name }; };
  for (const line of input.equipment) {
    const a = parseLegacyArmor(line);
    if (a?.shield) offerShield(a.name, a.base + a.bonus);
    else if (a) offerArmor(a.name, a.base, a.dexMax, a.bonus);
  }
  for (const item of input.items) {
    if (!item.equipped || !item.armor) continue;
    const bonus = !item.attunement || item.attuned ? item.magicBonus ?? 0 : 0;
    if (item.armor.type === "shield") offerShield(item.name, item.armor.ac + bonus);
    else {
      offerArmor(item.name, item.armor.ac, item.armor.type === "heavy" ? 0 : item.armor.dexMax, bonus);
      if (item.armor.strength && input.abilities.str < item.armor.strength) {
        warnings.push(`${item.name}: Strength ${item.armor.strength} nötig – Speed −10 ft`);
      }
      if (item.armor.stealthDisadvantage) warnings.push(`${item.name}: Disadvantage auf Stealth`);
    }
  }
  const s = shield as { value: number; name: string } | undefined;
  const b = best as { value: number; parts: Source[]; name: string } | undefined;
  let parts: Source[];
  if (b) parts = [...b.parts];
  else {
    const unarmored = input.unarmored(input.abilities, s?.value ?? 0) - (s?.value ?? 0);
    parts = [{ label: "Ohne Rüstung", value: unarmored }];
  }
  if (s) parts.push({ label: s.name, value: s.value });
  for (const { item, effect } of activeEffects(input.edition, input.items)) {
    if (effect.kind !== "ac" || (effect.unarmored && (b || s))) continue;
    parts.push({ label: item.name, value: effect.value });
  }
  return { total: sum(parts), parts, armor: b?.name, shield: s?.name, warnings };
}

/** A character's Armor Class from free-text lines and structured items (sheet, builder and level-up use this). */
export function characterArmorClass(R: Pick<RulesEngine, "id" | "armorClass">,
  c: { className: string; level: number; subclass?: string; abilities: Abilities;
    tracks?: readonly { className: string; level: number; subclass?: string }[] }, equipment: string[], items: InventoryItem[]) {
  // 2014: only the first source grants Unarmored Defense. AC formulas never stack.
  const paths = c.tracks ?? [c];
  const defense = paths.find(t => ["Barbarian", "Monk"].includes(t.className));
  const options = paths.filter(t => R.id !== "5e-2014" || t === defense || !["Barbarian", "Monk"].includes(t.className));
  return armorClass({
    edition: R.id, abilities: effectiveAbilities(R.id, c.abilities, items).abilities, equipment, items,
    unarmored: (a, shield) => Math.max(...options.map(t =>
      R.armorClass(shield ? ["Shield"] : [], a, t.className, t.level, t.subclass))) - (shield ? 2 : 0) + shield,
  });
}

/** Sheet weapon shape of an item weapon. */
export function toWeapon(w: ItemWeapon): Weapon {
  const has = (p: string) => w.properties.some((x) => x.toLowerCase() === p);
  return {
    dmg: w.dmg, type: w.type, simple: w.kind === "simple", finesse: has("finesse"), ranged: w.ranged,
    thrown: has("thrown"), light: has("light"), range: w.range, versatile: w.versatile, reach: has("reach") ? 10 : undefined,
  };
}

const damageExpression = (dice: string, bonus: number, min: number) => dice === "1" ? String(Math.max(min, 1 + bonus))
  : dice + (bonus ? (bonus > 0 ? "+" : "") + bonus : "");

type Attacker = { features?: string[]; progression?: ClassProgression; className: string; species: string; level: number; abilities: Abilities };

/** SRD 5.2 weapon attack (same rules as the sheet's free-text weapons). */
export function revisedAttackFor(c: Attacker, weapon: Weapon, bonus: { hit: number; dmg: number }, label: string, proficientOverride?: boolean) {
  const str = mod(c.abilities.str), dex = mod(c.abilities.dex);
  const abil = weapon.ranged ? dex : weapon.finesse ? Math.max(str, dex) : str;
  const proficient = proficientOverride ?? (weapon.simple || martialOrder(c) || (c.progression?.order ?? [c.className]).some(name => MARTIAL_CLASSES.includes(name))
    || (["Rogue", "Bard", "Monk"].includes(c.className) && (!!weapon.finesse || !!weapon.light)));
  return {
    weapon, label, ability: undefined as string | undefined,
    hit: abil + bonus.hit + (proficient ? profBonus(c.level) : 0),
    dmg: weapon.dmg ? damageExpression(weapon.dmg, abil + bonus.dmg, 1) : undefined,
    vers: weapon.versatile ? damageExpression(weapon.versatile, abil + bonus.dmg, 1) : undefined,
  };
}

export interface ExtraDamage { dice: string; type: string; label: string; when?: string }

export interface ItemAttack {
  key: string;
  itemId: string;
  label: string;
  weapon: Weapon;
  hit: number;
  ability?: string;
  dmg?: string;
  vers?: string;
  mastery?: string;
  /** Catalog id of the weapon kind (base weapon of a magic weapon); missing = custom weapon. */
  weaponId?: string;
  /** Extra damage rolled together with the weapon damage (doubled on a critical hit). */
  extra: ExtraDamage[];
  /** Conditional extra damage (own roll button). */
  conditional: ExtraDamage[];
  /** Extra damage only on a critical hit. */
  crit: ExtraDamage[];
  /** Where the to-hit bonus comes from beyond ability and proficiency. */
  hitSources: Source[];
  dmgSources: Source[];
}

/** Attack rows of the equipped weapons in the structured inventory. */
export function itemAttacks(edition: Ruleset, c: Attacker, items: InventoryItem[], martialArts = false): ItemAttack[] {
  return items.filter((item) => item.equipped && item.weapon).map((item) => {
    const magicOn = !item.attunement || !!item.attuned;
    const effects = magicOn ? itemEffects(edition, item) : [];
    const hitSources: Source[] = [], dmgSources: Source[] = [];
    if (magicOn && item.magicBonus) {
      hitSources.push({ label: "Magie", value: item.magicBonus });
      dmgSources.push({ label: "Magie", value: item.magicBonus });
    }
    const extra: ExtraDamage[] = [], conditional: ExtraDamage[] = [], crit: ExtraDamage[] = [];
    for (const e of effects) {
      if (e.kind === "attack") hitSources.push({ label: item.name, value: e.value });
      else if (e.kind === "damage") dmgSources.push({ label: item.name, value: e.value });
      else if (e.kind === "extraDamage") (e.when ? conditional : extra).push({ dice: e.dice, type: e.type || item.weapon!.type, label: item.name, when: e.when });
      else if (e.kind === "critDamage") crit.push({ dice: e.dice, type: e.type || item.weapon!.type, label: item.name });
    }
    const weapon = toWeapon(item.weapon!);
    const bonus = { hit: sum(hitSources), dmg: sum(dmgSources) };
    const key = (item.base ?? item.srd ?? "").replace(/-/g, " ");
    const proficient = item.srd ? undefined : item.proficient;
    const attack = edition === "5e-2014"
      ? legacyAttackFor(c, key, weapon, bonus, martialArts, item.name, proficient)
      : revisedAttackFor(c, weapon, bonus, item.name, proficient);
    return { ...attack, key: `item-${item.id}`, itemId: item.id, mastery: edition === "5e-2024" ? item.weapon!.mastery : undefined,
      weaponId: item.base ?? item.srd, extra, conditional, crit, hitSources, dmgSources };
  });
}

/** Adds extra damage dice to a weapon damage expression ("1d8+3" + 2d6 → "1d8+3+2d6"). */
export const withExtra = (expr: string, extra: ExtraDamage[]) => [expr, ...extra.map((e) => e.dice)].filter(Boolean).join("+");

/** Valid damage dice for custom effects: "1d6", "2d8+1", "3". */
export const validDice = (s: string) => /^(\d{1,2}d\d{1,3}|\d{1,3})([+-](\d{1,2}d\d{1,3}|\d{1,3}))*$/i.test(s.trim());

/** Builds an inventory item from a catalog entry (and the base weapon/armor for magic families). */
export function itemFromCatalog(edition: Ruleset, entry: SrdItem, opts: { base?: SrdItem; variant?: string; qty?: number; equipped?: boolean } = {}): InventoryItem {
  const rule = magicRule(edition, entry.id);
  const variant = rule?.variants?.find((v) => v.key === opts.variant);
  const base = opts.base;
  const baseWeapon = entry.weapon ?? base?.weapon;
  const weapon = baseWeapon && {
    ...baseWeapon, ...(rule?.damageType && { type: rule.damageType }),
    properties: [...new Set([...baseWeapon.properties, ...(rule?.addProperties ?? [])])],
  };
  const armor = entry.armor ?? base?.armor;
  const magicBonus = variant?.bonus ?? rule?.bonus;
  const name = [entry.name.replace(/, \+1, \+2, or \+3$/i, "").replace(/ \+1, \+2, or \+3$/i, ""),
    variant && !/^\+/.test(variant.key) ? `(${variant.label})` : "",
    magicBonus ? `+${magicBonus}` : "",
    base ? `(${base.name})` : ""].filter(Boolean).join(" ");
  const item: InventoryItem = {
    id: newItemId(), name, qty: Math.max(1, opts.qty ?? 1), category: entry.category, srd: entry.id,
    ...(base && { base: base.id }), ...(opts.variant && { variant: opts.variant }),
    ...(weapon && { weapon }),
    ...(armor && { armor: { ...armor, ...(rule?.noStealthDisadvantage && { stealthDisadvantage: undefined }), ...(rule?.noStrength && { strength: undefined }) } }),
    ...(magicBonus && { magicBonus }),
    ...(entry.magic?.attunement && { attunement: true }),
    ...(entry.cost && { cost: entry.cost }), ...((entry.weight ?? base?.weight) !== undefined && { weight: entry.weight ?? base?.weight }),
    ...(entry.magic && { rarity: variant?.rarity ?? entry.magic.rarity }),
    ...(opts.equipped && { equipped: true }),
  };
  return JSON.parse(JSON.stringify(item));
}

/** Catalog base options of a magic weapon/armor family ("Weapon (any sword)", "Armor (medium or heavy)"). */
export function baseOptions(edition: Ruleset, entry: SrdItem, catalog: SrdItem[]): SrdItem[] {
  const rule = magicRule(edition, entry.id);
  if (rule?.noBase) return [];
  if (rule?.baseIds) return catalog.filter((i) => rule.baseIds!.includes(i.id));
  const type = entry.magic?.type.toLowerCase() ?? "";
  const inner = /\(([^)]*)\)/.exec(type)?.[1] ?? "";
  if (type.startsWith("weapon")) {
    const weapons = catalog.filter((i) => i.category === "weapon" && i.weapon);
    return weapons.filter((w) => weaponMatches(w, inner));
  }
  if (type.startsWith("armor")) {
    const armor = catalog.filter((i) => i.category === "armor" && i.armor && i.armor.type !== "shield");
    return armor.filter((a) => armorMatches(a, inner));
  }
  return [];
}

function weaponMatches(w: SrdItem, inner: string): boolean {
  const name = w.name.toLowerCase();
  const wpn = w.weapon!;
  if (!inner || inner === "any" || inner === "any weapon") return true;
  const parts = inner.split(/,| or /).map((s) => s.trim().replace(/^any /, "")).filter(Boolean);
  return parts.some((p) => {
    if (/that deals slashing/.test(p)) return wpn.type === "Slashing";
    if (p.startsWith("melee weapon") || p === "melee") return !wpn.ranged;
    if (p.startsWith("ranged weapon") || p === "ranged") return wpn.ranged;
    if (p.startsWith("ammunition")) return false;
    if (p.startsWith("simple")) return wpn.kind === "simple";
    if (p.startsWith("martial")) return wpn.kind === "martial";
    if (p.startsWith("sword")) return /sword|scimitar|rapier/.test(name);
    if (p.startsWith("axe")) return /axe/.test(name);
    if (p.startsWith("bow")) return /bow/.test(name) && !/crossbow/.test(name);
    if (p.startsWith("crossbow")) return /crossbow/.test(name);
    if (p.startsWith("hammer")) return /hammer/.test(name);
    const word = p.replace(/s$/, "");
    return name.includes(word);
  });
}

function armorMatches(a: SrdItem, inner: string): boolean {
  const name = a.name.toLowerCase();
  const type = a.armor!.type;
  if (!inner || inner === "any") return true;
  const notHide = /but not hide/.test(inner);
  const s = inner.replace(/,? ?but not hide/, "").replace(/ armor$/, "");
  if (notHide && /hide/.test(name)) return false;
  if (s === "any") return true;
  return s.split(/,| or /).map((x) => x.trim().replace(/^any /, "")).filter(Boolean).some((p) =>
    p === type || (p === "light" && type === "light") || name.includes(p.replace(/ armor$/, "")));
}
