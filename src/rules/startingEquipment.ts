// Starting equipment of the classes and backgrounds, exactly as the SRDs list it, mapped to the edition's
// item catalog (src/data/items). Sources, both by Wizards of the Coast LLC under CC-BY-4.0
// (https://creativecommons.org/licenses/by/4.0/legalcode):
// - SRD 5.2.1: each class "Starting Equipment" (Choose A or B; Fighter A, B or C) and each background
//   "Equipment" (Choose A or B: … or 50 GP).
// - SRD 5.1: each class "Equipment" with its (a)/(b)/(c) choices, and the Acolyte background's equipment.
//   "If you use the optional rule to spend coin on gear, you do not receive the starting equipment from
//   your background." SRD 5.1 has no starting-wealth table; the dice per class are the app's own data
//   (src/rules/2014/data.ts GOLD_2014).
// Equipment packs stay one pack item (its catalog text lists the contents). Entries without a catalog
// item stay free-text equipment lines (UNMAPPED below).
import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { itemText } from "../i18n/reference";
import { itemFromCatalog, type InventoryItem, type ItemCatalog, type SrdItem } from "./items";
import type { Ruleset } from "./types";

export type PickKind = "simple" | "simple-melee" | "martial" | "martial-melee" | "instrument" | "artisan-or-instrument"
  | "gaming" | "holy-symbol" | "arcane-focus" | "druidic-focus";

export type Slot =
  /** A catalog item (qty pieces; name overrides the catalog name, e.g. "Quarterstaff (Arcane Focus)"). */
  | { kind: "item"; srd: string; qty?: number; name?: string; note?: string }
  /** No catalog item: stays a free-text equipment line. */
  | { kind: "text"; text: string }
  /** The player picks one catalog item of a kind ("any simple weapon", "a musical instrument"). */
  | { kind: "pick"; pick: PickKind; label: string; exclude?: string[] };

export interface EquipOption { slots: Slot[]; note?: string }
/** One line of the SRD list: one option = fixed, several = (a)/(b)/(c). */
export interface EquipChoice { key: string; options: EquipOption[] }
export interface EquipPackage {
  key: string;
  label: string;
  /** Coins (GP) that come with the package. */
  gp: number;
  choices: EquipChoice[];
  /** Coins instead of equipment; the amount may follow the campaign's start-gold rule (class packages). */
  gold?: boolean;
  /** SRD 5.1: choosing this (gold) package also drops the background's equipment. */
  dropsBackground?: boolean;
}

export interface EquipSelection {
  pkg: string;
  /** Chosen option index per choice key (missing = 0). */
  options: Record<string, number>;
  /** Picked catalog id per pick slot (pickKey()). */
  picks: Record<string, string>;
}

const it = (srd: string, qty = 1, name?: string): Slot => ({ kind: "item", srd, qty, ...(name && { name }) });
const txt = (text: string): Slot => ({ kind: "text", text });
const pick = (p: PickKind, label: string, exclude?: string[]): Slot => ({ kind: "pick", pick: p, label, ...(exclude && { exclude }) });
const fixed = (key: string, ...slots: Slot[]): EquipChoice => ({ key, options: [{ slots }] });
const oneOf = (key: string, ...options: (Slot[] | EquipOption)[]): EquipChoice =>
  ({ key, options: options.map((o) => (Array.isArray(o) ? { slots: o } : o)) });
const pkgA = (gp: number, ...choices: EquipChoice[]): EquipPackage => ({ key: "A", label: "Option A", gp, choices });
const gold = (key: string, gp: number, label = `Option ${key}`): EquipPackage => ({ key, label, gp, choices: [], gold: true });

// ---------------------------------------------------------------- SRD 5.2.1 (2024)
const CLASS_2024: Record<string, EquipPackage[]> = {
  Barbarian: [pkgA(15, fixed("a", it("greataxe"), it("handaxe", 4), it("explorers-pack"))), gold("B", 75)],
  Bard: [pkgA(19, fixed("a", it("leather-armor"), it("dagger", 2), pick("instrument", "Musical Instrument"), it("entertainers-pack"))), gold("B", 90)],
  Cleric: [pkgA(7, fixed("a", it("chain-shirt"), it("shield"), it("mace"), it("holy-symbol"), it("priests-pack"))), gold("B", 110)],
  Druid: [pkgA(9, fixed("a", it("leather-armor"), it("shield"), it("sickle"), it("quarterstaff", 1, "Quarterstaff (Druidic Focus)"),
    it("explorers-pack"), it("herbalism-kit"))), gold("B", 50)],
  Fighter: [
    pkgA(4, fixed("a", it("chain-mail"), it("greatsword"), it("flail"), it("javelin", 8), it("dungeoneers-pack"))),
    { key: "B", label: "Option B", gp: 11, choices: [fixed("b", it("studded-leather-armor"), it("scimitar"), it("shortsword"), it("longbow"),
      it("arrows", 1, "Arrows (20)"), it("quiver"), it("dungeoneers-pack"))] },
    gold("C", 155),
  ],
  Monk: [pkgA(11, fixed("a", it("spear"), it("dagger", 5), pick("artisan-or-instrument", "Artisan's Tools oder Musical Instrument"), it("explorers-pack"))), gold("B", 50)],
  Paladin: [pkgA(9, fixed("a", it("chain-mail"), it("shield"), it("longsword"), it("javelin", 6), it("holy-symbol"), it("priests-pack"))), gold("B", 150)],
  Ranger: [pkgA(7, fixed("a", it("studded-leather-armor"), it("scimitar"), it("shortsword"), it("longbow"), it("arrows", 1, "Arrows (20)"),
    it("quiver"), it("druidic-focus", 1, "Druidic Focus (Sprig of Mistletoe)"), it("explorers-pack"))), gold("B", 150)],
  Rogue: [pkgA(8, fixed("a", it("leather-armor"), it("dagger", 2), it("shortsword"), it("shortbow"), it("arrows", 1, "Arrows (20)"),
    it("quiver"), it("thieves-tools"), it("burglars-pack"))), gold("B", 100)],
  Sorcerer: [pkgA(28, fixed("a", it("spear"), it("dagger", 2), it("arcane-focus", 1, "Arcane Focus (Crystal)"), it("dungeoneers-pack"))), gold("B", 50)],
  Warlock: [pkgA(15, fixed("a", it("leather-armor"), it("sickle"), it("dagger", 2), it("arcane-focus", 1, "Arcane Focus (Orb)"),
    it("book", 1, "Book (Occult Lore)"), it("scholars-pack"))), gold("B", 100)],
  Wizard: [pkgA(5, fixed("a", it("dagger", 2), it("quarterstaff", 1, "Quarterstaff (Arcane Focus)"), it("robe"), txt("Spellbook"),
    it("scholars-pack"))), gold("B", 55)],
};

const BACKGROUND_2024: Record<string, EquipPackage[]> = {
  Acolyte: [pkgA(8, fixed("a", it("calligraphers-supplies"), it("book", 1, "Book (Prayers)"), it("holy-symbol"), it("parchment", 10), it("robe"))), gold("B", 50)],
  Criminal: [pkgA(16, fixed("a", it("dagger", 2), it("thieves-tools"), it("crowbar"), it("pouch", 2), it("clothes-travelers"))), gold("B", 50)],
  Sage: [pkgA(8, fixed("a", it("quarterstaff"), it("calligraphers-supplies"), it("book", 1, "Book (History)"), it("parchment", 8), it("robe"))), gold("B", 50)],
  Soldier: [pkgA(14, fixed("a", it("spear"), it("shortbow"), it("arrows", 1, "Arrows (20)"), pick("gaming", "Gaming Set"), it("healers-kit"),
    it("quiver"), it("clothes-travelers"))), gold("B", 50)],
};

// ---------------------------------------------------------------- SRD 5.1 (2014)
const bolts = [it("crossbow-light"), it("crossbow-bolts-20")];
const packs = (...ids: string[]) => ids.map((id) => [it(id)]);
const items14 = (gp: number, ...choices: EquipChoice[]): EquipPackage => ({ key: "kit", label: "Startausrüstung", gp, choices });
const wealth14: EquipPackage = { key: "gold", label: "Startgold", gp: 0, choices: [], gold: true, dropsBackground: true };

const CLASS_2014: Record<string, EquipPackage[]> = {
  Barbarian: [items14(0,
    oneOf("1", [it("greataxe")], [pick("martial-melee", "Martial Melee Weapon")]),
    oneOf("2", [it("handaxe", 2)], [pick("simple", "Simple Weapon")]),
    fixed("3", it("explorers-pack"), it("javelin", 4))), wealth14],
  Bard: [items14(0,
    oneOf("1", [it("rapier")], [it("longsword")], [pick("simple", "Simple Weapon")]),
    oneOf("2", ...packs("diplomats-pack", "entertainers-pack")),
    oneOf("3", [it("lute")], [pick("instrument", "Musical Instrument", ["lute"])]),
    fixed("4", it("leather"), it("dagger"))), wealth14],
  Cleric: [items14(0,
    oneOf("1", [it("mace")], { slots: [it("warhammer")], note: "falls geübt" }),
    oneOf("2", [it("scale-mail")], [it("leather")], { slots: [it("chain-mail")], note: "falls geübt" }),
    oneOf("3", bolts, [pick("simple", "Simple Weapon")]),
    oneOf("4", ...packs("priests-pack", "explorers-pack")),
    fixed("5", it("shield"), pick("holy-symbol", "Holy Symbol"))), wealth14],
  Druid: [items14(0,
    oneOf("1", [it("shield", 1, "Shield (wooden)")], [pick("simple", "Simple Weapon")]),
    oneOf("2", [it("scimitar")], [pick("simple-melee", "Simple Melee Weapon")]),
    fixed("3", it("leather"), it("explorers-pack"), pick("druidic-focus", "Druidic Focus"))), wealth14],
  Fighter: [items14(0,
    oneOf("1", [it("chain-mail")], [it("leather"), it("longbow"), it("arrows-20")]),
    oneOf("2", [pick("martial", "Martial Weapon"), it("shield")], [pick("martial", "Martial Weapon"), pick("martial", "Martial Weapon")]),
    oneOf("3", bolts, [it("handaxe", 2)]),
    oneOf("4", ...packs("dungeoneers-pack", "explorers-pack"))), wealth14],
  Monk: [items14(0,
    oneOf("1", [it("shortsword")], [pick("simple", "Simple Weapon")]),
    oneOf("2", ...packs("dungeoneers-pack", "explorers-pack")),
    fixed("3", it("dart", 10))), wealth14],
  Paladin: [items14(0,
    oneOf("1", [pick("martial", "Martial Weapon"), it("shield")], [pick("martial", "Martial Weapon"), pick("martial", "Martial Weapon")]),
    oneOf("2", [it("javelin", 5)], [pick("simple-melee", "Simple Melee Weapon")]),
    oneOf("3", ...packs("priests-pack", "explorers-pack")),
    fixed("4", it("chain-mail"), pick("holy-symbol", "Holy Symbol"))), wealth14],
  Ranger: [items14(0,
    oneOf("1", [it("scale-mail")], [it("leather")]),
    oneOf("2", [it("shortsword", 2)], [pick("simple-melee", "Simple Melee Weapon"), pick("simple-melee", "Simple Melee Weapon")]),
    oneOf("3", ...packs("dungeoneers-pack", "explorers-pack")),
    fixed("4", it("longbow"), it("quiver"), it("arrows-20"))), wealth14],
  Rogue: [items14(0,
    oneOf("1", [it("rapier")], [it("shortsword")]),
    oneOf("2", [it("shortbow"), it("quiver"), it("arrows-20")], [it("shortsword")]),
    oneOf("3", ...packs("burglars-pack", "dungeoneers-pack", "explorers-pack")),
    fixed("4", it("leather"), it("dagger", 2), it("thieves-tools"))), wealth14],
  Sorcerer: [items14(0,
    oneOf("1", bolts, [pick("simple", "Simple Weapon")]),
    oneOf("2", [it("component-pouch")], [pick("arcane-focus", "Arcane Focus")]),
    oneOf("3", ...packs("dungeoneers-pack", "explorers-pack")),
    fixed("4", it("dagger", 2))), wealth14],
  Warlock: [items14(0,
    oneOf("1", bolts, [pick("simple", "Simple Weapon")]),
    oneOf("2", [it("component-pouch")], [pick("arcane-focus", "Arcane Focus")]),
    oneOf("3", ...packs("scholars-pack", "dungeoneers-pack")),
    fixed("4", it("leather"), pick("simple", "Simple Weapon"), it("dagger", 2))), wealth14],
  Wizard: [items14(0,
    oneOf("1", [it("quarterstaff")], [it("dagger")]),
    oneOf("2", [it("component-pouch")], [pick("arcane-focus", "Arcane Focus")]),
    oneOf("3", ...packs("scholars-pack", "explorers-pack")),
    fixed("4", it("spellbook"))), wealth14],
};

const BACKGROUND_2014: Record<string, EquipPackage[]> = {
  Acolyte: [{ key: "kit", label: "Ausrüstung des Hintergrunds", gp: 15, choices: [
    fixed("1", pick("holy-symbol", "Holy Symbol")),
    oneOf("2", [it("book", 1, "Book (Prayers)")], [txt("Prayer wheel")]),
    fixed("3", txt("5 sticks of incense"), txt("Vestments"), it("clothes-common"), it("pouch")),
  ] }],
};

/** SRD entries without a catalog item; they become free-text equipment lines. */
export const UNMAPPED: Record<Ruleset, string[]> = {
  "5e-2024": ["Spellbook (Wizard)"],
  "5e-2014": ["Prayer wheel (Acolyte)", "5 sticks of incense (Acolyte)", "Vestments (Acolyte)"],
};

export const classPackages = (edition: Ruleset, className: string): EquipPackage[] =>
  (edition === "5e-2014" ? CLASS_2014 : CLASS_2024)[className] ?? [];
export const backgroundPackages = (edition: Ruleset, background: string): EquipPackage[] =>
  (edition === "5e-2014" ? BACKGROUND_2014 : BACKGROUND_2024)[background] ?? [];
export const STARTING_EQUIPMENT_CLASSES = Object.keys(CLASS_2024);

export const pickKey = (choice: string, option: number, slot: number) => `${choice}.${option}.${slot}`;
export const defaultSelection = (packages: EquipPackage[]): EquipSelection => ({ pkg: packages[0]?.key ?? "", options: {}, picks: {} });

const INSTRUMENTS = ["bagpipes", "drum", "dulcimer", "flute", "horn", "lute", "lyre", "pan-flute", "shawm", "viol"];
const ARTISAN = ["alchemists-supplies", "brewers-supplies", "calligraphers-supplies", "carpenters-tools", "cartographers-tools",
  "cobblers-tools", "cooks-utensils", "glassblowers-tools", "jewelers-tools", "leatherworkers-tools", "masons-tools",
  "painters-supplies", "potters-tools", "smiths-tools", "tinkers-tools", "weavers-tools", "woodcarvers-tools"];
const PICK_IDS: Record<Ruleset, Partial<Record<PickKind, string[]>>> = {
  "5e-2024": { instrument: INSTRUMENTS, "artisan-or-instrument": [...ARTISAN, ...INSTRUMENTS], gaming: ["dice", "dragonchess", "playing-cards", "three-dragon-ante"] },
  "5e-2014": {
    instrument: INSTRUMENTS, "artisan-or-instrument": [...ARTISAN, ...INSTRUMENTS], gaming: ["dice-set", "playing-card-set"],
    "holy-symbol": ["holy-symbol-amulet", "holy-symbol-emblem", "holy-symbol-reliquary"],
    "arcane-focus": ["arcane-focus-crystal", "arcane-focus-orb", "arcane-focus-rod", "arcane-focus-staff", "arcane-focus-wand"],
    "druidic-focus": ["druidic-focus-sprig-of-mistletoe", "druidic-focus-totem", "druidic-focus-wooden-staff", "druidic-focus-yew-wand"],
  },
};

/** Catalog entries a pick slot offers. */
export function pickOptions(edition: Ruleset, catalog: ItemCatalog, slot: Extract<Slot, { kind: "pick" }>): SrdItem[] {
  const ids = PICK_IDS[edition][slot.pick];
  const list = ids ? ids.map((id) => catalog.items.find((i) => i.id === id)).filter((i): i is SrdItem => !!i)
    : catalog.items.filter((i) => {
      const w = i.category === "weapon" ? i.weapon : undefined;
      if (!w) return false;
      if (slot.pick === "simple") return w.kind === "simple";
      if (slot.pick === "simple-melee") return w.kind === "simple" && !w.ranged;
      if (slot.pick === "martial") return w.kind === "martial";
      return w.kind === "martial" && !w.ranged;
    });
  return list.filter((i) => !slot.exclude?.includes(i.id));
}

export interface ResolvedEquipment {
  items: InventoryItem[];
  /** Free-text lines (no catalog item). */
  text: string[];
  gp: number;
  /** Labels of picks still open. */
  missing: string[];
}

/** The chosen options of one package as slots, with their pick keys. */
export function chosenSlots(pkg: EquipPackage, sel: EquipSelection): { slot: Slot; key: string }[] {
  return pkg.choices.flatMap((choice) => {
    const index = Math.min(sel.options[choice.key] ?? 0, choice.options.length - 1);
    return choice.options[index].slots.map((slot, i) => ({ slot, key: pickKey(choice.key, index, i) }));
  });
}

/**
 * Inventory items, free-text lines and coins of the chosen packages. Equal items are merged; the best body
 * armor, one shield and all weapons are equipped, so Armor Class and attacks work at once.
 */
export function resolveEquipment(edition: Ruleset, catalog: ItemCatalog, chosen: { pkg: EquipPackage; sel: EquipSelection; gp?: number }[]): ResolvedEquipment {
  const byId = new Map(catalog.items.map((i) => [i.id, i]));
  const out: ResolvedEquipment = { items: [], text: [], gp: 0, missing: [] };
  const add = (entry: SrdItem, qty: number, name?: string) => {
    const label = name ?? entry.name;
    const same = out.items.find((i) => i.srd === entry.id && i.name === label);
    if (same) { same.qty += qty; return; }
    const item = itemFromCatalog(edition, entry, { qty });
    out.items.push(name ? { ...item, name } : item);
  };
  for (const { pkg, sel, gp } of chosen) {
    out.gp += gp ?? pkg.gp;
    for (const { slot, key } of chosenSlots(pkg, sel)) {
      if (slot.kind === "text") { out.text.push(slot.text); continue; }
      const id = slot.kind === "item" ? slot.srd : sel.picks[key];
      const entry = id ? byId.get(id) : undefined;
      if (slot.kind === "pick" && (!entry || !pickOptions(edition, catalog, slot).some((o) => o.id === id))) { out.missing.push(slot.label); continue; }
      if (!entry) { out.text.push(slot.kind === "item" ? slot.name ?? slot.srd : slot.label); continue; }
      add(entry, slot.kind === "item" ? slot.qty ?? 1 : 1, slot.kind === "item" ? slot.name : undefined);
    }
  }
  equipDefaults(out.items);
  return out;
}

/** Best body armor, one shield and every weapon equipped. */
export function equipDefaults(items: InventoryItem[]) {
  const body = items.filter((i) => i.armor && i.armor.type !== "shield").sort((a, b) => b.armor!.ac - a.armor!.ac)[0];
  const shield = items.find((i) => i.armor?.type === "shield");
  for (const item of items) {
    if (item.weapon || item === body || item === shield) item.equipped = true;
    else delete item.equipped;
  }
}

/** Short display label for a slot from an SRD package, not an inventory name. */
export function slotLabel(slot: Slot, catalog?: ItemCatalog, edition: Ruleset = catalog?.edition ?? "5e-2024"): string {
  if (slot.kind === "text") return term(slot.text, edition);
  if (slot.kind === "pick") return term(slot.label, edition) + tr(" nach Wahl", " of your choice");
  const entry = catalog?.items.find(i => i.id === slot.srd);
  const name = slot.name ? term(slot.name, edition) : entry ? itemText(entry, edition).name : "…";
  return (slot.qty ?? 1) > 1 ? `${slot.qty} × ${name}` : name;
}
