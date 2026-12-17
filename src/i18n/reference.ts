import type { SpellDetail } from "../data/spellDetails";
import type { Ruleset } from "../rules/types";
import type { SrdItem } from "../rules/items";
import names from "../../scripts/de-spells-names.json";
import { getLocale } from "./locale";
import { magicType } from "./itemLabels";

type Kind = "items" | "spells";
type SpellCopy = Pick<SpellDetail, "name" | "school" | "castingTime" | "range" | "components" | "duration" | "description" | "higherLevels">;
type ItemCopy = { name: string; description: string };
type Data = { spells: Record<string, SpellCopy>; items: Record<string, ItemCopy> };
const loaders = {
  spells: {
    "5e-2014": () => import("../data/officialSrd/de/spells-5e-2014.json"),
    "5e-2024": () => import("../data/officialSrd/de/spells-5e-2024.json"),
  },
  items: {
    "5e-2014": () => import("../data/officialSrd/de/items-5e-2014.json"),
    "5e-2024": () => import("../data/officialSrd/de/items-5e-2024.json"),
  },
};
const ready = new Map<string, unknown>();
const pending = new Map<string, Promise<void>>();
const failed = new Map<string, unknown>();

/** One shared request per edition and category. No German rule bodies in the app shell. */
export function loadReference(kind: Kind, edition: Ruleset) {
  const key = kind + edition;
  let request = pending.get(key);
  if (!request) {
    request = loaders[kind][edition]().then(module => { ready.set(key, module.default); },
      error => { failed.set(key, error); throw error; });
    pending.set(key, request);
  }
  return request;
}

// Render-only resource reader. The route boundary handles loading and chunk failures;
// a language switch does not remount the route or discard form state.
function lookup<K extends Kind>(kind: K, edition: Ruleset, id: string) {
  const key = kind + edition;
  if (failed.has(key)) throw failed.get(key);
  if (!ready.has(key)) throw loadReference(kind, edition);
  const rows = ready.get(key) as Data[K];
  return Object.hasOwn(rows, id) ? rows[id] as Data[K][string] : undefined;
}

export function spellName(value: string, edition: Ruleset): string {
  if (getLocale() === "en") return value;
  const labels: Record<string, string> = Object.hasOwn(names[edition], value) ? names[edition] : names.shared;
  return Object.hasOwn(labels, value) ? labels[value] : value;
}

/** Display copies only. Never pass one to spell selection, inventory writes or rule logic. */
export function spellText(spell: SpellDetail, edition: Ruleset): SpellDetail {
  if (getLocale() === "en") return spell;
  const copy = lookup("spells", edition, spell.name);
  // German PDF text includes the material in components. Never inherit English upcasting.
  return copy ? { ...spell, ...copy, material: undefined, higherLevels: copy.higherLevels } : spell;
}

export function itemText<T extends { id: string; name: string }>(item: T, edition: Ruleset): T {
  if (getLocale() === "en") return item;
  const copy = lookup("items", edition, item.id);
  if (!copy) return item;
  const magic = (item as Partial<SrdItem>).magic;
  return { ...item, name: copy.name, text: copy.description,
    ...(magic && { magic: { ...magic, type: magicType(magic.type) } }) };
}
