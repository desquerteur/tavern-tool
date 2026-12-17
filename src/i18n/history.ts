import type { InventoryItem } from "../rules/items";
import type { Ruleset } from "../rules/types";
import { tr } from "./locale";
import { spellName } from "./reference";
import { term } from "./terms";

// Versioned records inside the existing summary string. Never infer a rule term
// from free text: a player can name an item or imported subclass "Fireball".
const prefix = "tt:h1:";
const labels = {
  level: ["Stufe", "Level"], new: ["Neu", "New"], training: ["Übung", "Proficiencies"],
  skill: ["Fertigkeit", "Skill"], instrument: ["Musikinstrument", "Musical instrument"],
  prepared: ["Vorbereitet", "Prepared"], die: ["W", "d"], locked: [", gesperrt", ", locked"],
  max: [" (Maximum)", " (maximum)"], average: [" (Durchschnitt)", " (average)"],
  hp: ["Max. TP", "Max HP"], terrain: ["Gelände", "Terrain"], subclass: ["Unterklasse", "Subclass"],
  feat: ["Talent", "Feat"], abilities: ["Attribute", "Ability scores"],
  trainingAdded: ["Neue Übungen", "New proficiencies"], removed: ["Entfernt", "Removed"],
  invocations: ["Anrufungen", "Invocations"], tome: ["Buch-Zaubertricks", "Tome cantrips"],
  rituals: ["Buch-Rituale", "Tome rituals"], spores: ["Sporen-Zauber ohne Auswahlkosten", "Free spore spells"],
  always: ["Immer vorbereitet", "Always prepared"], book: ["im Zauberbuch", "in spellbook"],
  spells: ["Neue Zauber", "New spells"], cantripSwap: ["Zaubertrick getauscht", "Cantrip swapped"],
  spellSwap: ["Zauber getauscht", "Spell swapped"],
} as const;

export type HistoryPart = string | { label: keyof typeof labels } | { rule: string } | { spell: string };
export const label = (key: keyof typeof labels): HistoryPart => ({ label: key });
export const rulePart = (rule: string): HistoryPart => ({ rule });

export function levelHistory(level: number | null, rows: HistoryPart[][]) {
  return prefix + JSON.stringify({ level, rows });
}

export function levelRow(row: HistoryPart[], edition: Ruleset) {
  return row.map(part => {
    if (typeof part === "string") return part;
    if ("rule" in part) return term(part.rule, edition);
    if ("spell" in part) return spellName(part.spell, edition);
    const [de, en] = labels[part.label];
    return tr(de, en);
  }).join("");
}

type ItemAction = "equip" | "unequip" | "attune" | "unattune" | "remove" | "convert" | "add" | "wear" | "custom" | "edit";
type ItemName = Pick<InventoryItem, "name" | "srd" | "variant" | "base" | "magicBonus">;

export function itemHistory(action: ItemAction, items: ItemName[]) {
  // Sheet caps inventory summaries at 200 UTF-16 units. Drop whole entries
  // before shortening a single long name, never cut serialized JSON or emoji.
  const refs = items.map(({ name, srd, variant, base, magicBonus }) =>
    srd ? { name, srd, variant, base, magicBonus } : { name });
  const encode = () => prefix + JSON.stringify({ action, items: refs, more: items.length - refs.length });
  while (refs.length > 1 && encode().length > 200) refs.pop();
  if (refs.length && encode().length > 200) {
    const name = refs[0].name;
    refs[0] = { name };
    if (encode().length <= 200) return encode();
    refs[0] = { name: "…" };
    const budget = 200 - encode().length;
    let used = 0;
    for (const char of name) {
      used += JSON.stringify(char).length - 2;
      if (used > budget) break;
      refs[0].name = refs[0].name.slice(0, -1) + char + "…";
    }
  }
  return encode();
}

function itemAction(action: ItemAction, name: string) {
  switch (action) {
    case "equip": return tr(`${name} angelegt`, `Equipped ${name}`);
    case "unequip": return tr(`${name} abgelegt`, `Unequipped ${name}`);
    case "attune": return tr(`${name} eingestimmt`, `Attuned to ${name}`);
    case "unattune": return tr(`${name} nicht mehr eingestimmt`, `Ended attunement to ${name}`);
    case "remove": return tr(`${name} entfernt`, `Removed ${name}`);
    case "convert": return tr("Ausrüstung übernommen: ", "Equipment converted: ") + name;
    case "add": return tr(`${name} hinzugefügt`, `Added ${name}`);
    case "wear": return tr(`${name} hinzugefügt und angelegt`, `Added and equipped ${name}`);
    case "custom": return tr(`Eigener Gegenstand: ${name}`, `Custom item: ${name}`);
    case "edit": return tr(`${name} bearbeitet`, `Edited ${name}`);
  }
}

function validPart(part: HistoryPart) {
  return typeof part === "string" || (part && typeof part === "object" && (
    "rule" in part ? typeof part.rule === "string" :
    "spell" in part ? typeof part.spell === "string" :
    typeof part.label === "string" && Object.hasOwn(labels, part.label)));
}

function validItem(item: ItemName) {
  return item && typeof item.name === "string" &&
    [item.srd, item.base, item.variant].every(v => v === undefined || typeof v === "string") &&
    (item.magicBonus === undefined || Number.isFinite(item.magicBonus));
}

/** Unknown/legacy records stay with the sheet's existing formatter. */
export function historyText(summary: string, edition: Ruleset, itemName: (item: ItemName) => string) {
  if (!summary.startsWith(prefix)) return;
  let data;
  try { data = JSON.parse(summary.slice(prefix.length)); } catch { return; }
  if (!data || typeof data !== "object") return;
  const { level, rows, action, items, more } = data;
  if ((level === null || Number.isInteger(level)) && Array.isArray(rows)
    && rows.every(row => Array.isArray(row) && row.every(validPart))) {
    const heading = level === null ? tr("Unterklasse gewählt", "Subclass chosen")
      : tr(`Stufenaufstieg auf ${level}`, `Leveled up to ${level}`);
    return heading + (rows.length ? ": " + rows.map(row => levelRow(row, edition)).join("; ") : "");
  }
  if (Array.isArray(items) && items.length && items.every(validItem) && Number.isInteger(more) && more >= 0) {
    const names = items.map(item => item.srd ? itemName(item) : item.name);
    if (more) names.push(`+${more}`);
    return itemAction(action, names.join(", "));
  }
}
