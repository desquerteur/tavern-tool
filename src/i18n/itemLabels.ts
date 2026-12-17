import { getLocale } from "./locale";

const types: Record<string, string> = {
  "wondrous item": "Wundersamer Gegenstand", rod: "Zepter", wand: "Zauberstab",
  staff: "Stab", scroll: "Schriftrolle", potion: "Trank", ring: "Ring",
  armor: "Rüstung", weapon: "Waffe", shield: "Schild", plate: "Plattenrüstung",
  "plate armor": "Plattenrüstung", "scale mail": "Schuppenpanzer", "chain shirt": "Kettenhemd",
  "studded leather": "Beschlagenes Leder", "studded leather armor": "Beschlagenes Leder",
  "medium or heavy, but not hide": "mittelschwer oder schwer, außer Fellrüstung",
  "any medium or heavy, except hide armor": "mittelschwer oder schwer, außer Fellrüstung",
  "light, medium, or heavy": "leicht, mittelschwer oder schwer",
  "any light, medium, or heavy": "leicht, mittelschwer oder schwer",
  "half plate armor or plate armor": "Halbplatten- oder Plattenrüstung",
  "chain mail or chain shirt": "Kettenpanzer oder Kettenhemd",
  "any ammunition": "beliebige Munition", arrow: "Pfeil", "any axe": "beliebige Axt",
  "any axe or sword": "beliebige Axt oder beliebiges Schwert", "any sword": "beliebiges Schwert",
  "any sword that deals slashing damage": "Schwert mit Hiebschaden", any: "beliebig",
  "any melee weapon": "beliebige Nahkampfwaffe", "any simple or martial": "einfache Waffe oder Kriegswaffe",
  dagger: "Dolch", warhammer: "Kriegshammer", maul: "Zweihandhammer", javelin: "Wurfspeer",
  mace: "Streitkolben", longbow: "Langbogen", scimitar: "Krummsäbel", longsword: "Langschwert",
  trident: "Dreizack", battleaxe: "Streitaxt", greataxe: "Zweihandaxt", halberd: "Hellebarde",
  greatsword: "Zweihandschwert", rapier: "Rapier", shortsword: "Kurzschwert", shortbow: "Kurzbogen",
  glaive: "Glefe", sickle: "Sichel", quarterstaff: "Kampfstab", greatclub: "Zweihandknüppel",
};
const label = (v: string) => Object.hasOwn(types, v) ? types[v] : v;

export function magicType(value: string) {
  if (getLocale() === "en") return value;
  const [, type, detail] = /^([^()]+?)(?: \((.*)\))?$/.exec(value.toLowerCase()) ?? [];
  if (!Object.hasOwn(types, type)) return value;
  const variant = !detail ? "" : Object.hasOwn(types, detail) ? label(detail)
    : detail.split(/,? or /).map(part => part.split(", ").map(label).join(", ")).join(" oder ");
  return label(type) + (variant ? " (" + variant + ")" : "");
}

const equipment: Record<string, string> = {
  Bludgeoning: "Wucht", Piercing: "Stich", Slashing: "Hieb", Heavy: "Schwer", Light: "Leicht",
  Finesse: "Finesse", Thrown: "Wurfwaffe", "Two-Handed": "Zweihändig", Versatile: "Vielseitig",
  Ammunition: "Geschosse", Loading: "Laden", Reach: "Weitreichend", Special: "Speziell",
  Slow: "Verlangsamen", Nick: "Einkerben", Push: "Stoßen", Vex: "Plagen", Sap: "Auslaugen",
  Topple: "Umstoßen", Graze: "Streifen", Cleave: "Spalten",
  common: "gewöhnlich", uncommon: "ungewöhnlich", rare: "selten", "very rare": "sehr selten",
  legendary: "legendär", artifact: "Artefakt", varies: "unterschiedlich", "rarity varies": "Seltenheit variiert",
  "rarity by figurine": "abhängig von der Figur", "very rare or legendary": "sehr selten oder legendär",
  "uncommon (+1), rare (+2), or very rare (+3)": "ungewöhnlich (+1), selten (+2) oder sehr selten (+3)",
  "rare (+1), very rare (+2), or legendary (+3)": "selten (+1), sehr selten (+2) oder legendär (+3)",
  "rare (silver or brass), very rare (bronze), or legendary (iron)": "selten (Silber oder Messing), sehr selten (Bronze) oder legendär (Eisen)",
  "by a creature of good alignment": "durch eine Kreatur guter Gesinnung",
  "by a creature of evil alignment": "durch eine Kreatur böser Gesinnung",
  "outdoors at night": "nachts im Freien",
  "by a dwarf or a creature attuned to a belt of dwarvenkind": "durch einen Zwerg oder eine auf einen Zwergengürtel eingestimmte Kreatur",
};
const requirements: Record<string, string> = {
  dwarf: "Zwerg", paladin: "Paladin", druid: "Druide", cleric: "Kleriker", bard: "Barde",
  wizard: "Magier", warlock: "Hexenmeister", sorcerer: "Zauberer", spellcaster: "Zauberwirker",
};
export function equipmentLabel(value: string) {
  if (getLocale() === "en") return value;
  const key = value.toLowerCase();
  if (Object.hasOwn(equipment, value)) return equipment[value];
  if (Object.hasOwn(equipment, key)) return equipment[key];
  if (!key.startsWith("by a ")) return value;
  const roles = key.slice(5).split(/,? or |, /);
  if (!roles.every(role => Object.hasOwn(requirements, role))) return value;
  return "(" + new Intl.ListFormat("de", { type: "disjunction" }).format(roles.map(role => requirements[role])) + ")";
}
