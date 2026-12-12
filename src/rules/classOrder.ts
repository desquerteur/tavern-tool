import type { Character } from "../lib/types";
import type { RulesEngine } from "./types";

// SRD 5.2.1, Cleric and Druid, level 1. The bonus cantrip is an ordinary
// class cantrip, so it participates in later class-level exchanges.
const roles = [
  { cls: "Cleric", title: "Divine Order", combat: "Protector", caster: "Thaumaturge", armor: "Heavy", skill: "Religion" },
  { cls: "Druid", title: "Primal Order", combat: "Warden", caster: "Magician", armor: "Medium", skill: "Nature" },
];

export function orderOptions(id: string, className: string) {
  const role = roles.find(r => id === "5e-2024" && r.cls === className);
  return role ? [role.combat, role.caster] : [];
}

export function orderTitle(choice: string) {
  return roles.find(r => r.combat === choice || r.caster === choice)?.title;
}

export function orderFor(id: string, className: string, features: string[] = []) {
  const matches = orderOptions(id, className).filter(o => features.includes(orderTitle(o) + ": " + o));
  return matches.length === 1 ? matches[0] : undefined;
}

export function withOrder(features: string[], choice: string) {
  const title = orderTitle(choice);
  if (!title) return features;
  return [...features.filter(f => !f.startsWith(title + ": ")), title + ": " + choice];
}

export const orderExtra = (choice?: string) => roles.some(r => r.caster === choice) ? 1 : 0;

export function orderDescription(choice: string) {
  const role = roles.find(r => r.combat === choice || r.caster === choice);
  if (!role) return "";
  return role.combat === choice
    ? "Übung mit Martial Weapons und " + role.armor + " Armor."
    : "Ein zusätzlicher " + role.cls + "-Cantrip. Weisheitsmodifikator (mindestens +1) auf Intelligenzproben für Arcana und " + role.skill + ".";
}

export function orderBonus(orders: (string | undefined)[], skill: string, wisdomModifier: number) {
  return roles.filter(r => orders.includes(r.caster) && (skill === "Arcana" || skill === r.skill)).length
    * Math.max(1, wisdomModifier);
}

type OrderSheet = Pick<Character, "className" | "progression"> & { features?: string[] };

export function martialOrder(sheet: OrderSheet) {
  return roles.some(r => {
    const features = sheet.className === r.cls ? sheet.features : sheet.progression?.secondary[r.cls]?.features;
    return orderFor("5e-2024", r.cls, features) === r.combat;
  });
}

/** Check the class-local tags again on transaction retry and DM approval.
 * Old sheets may keep an empty role. A new class requires one choice. */
export function checkOrders(rules: RulesEngine, current: Character, after: Character, advancing?: string) {
  if (rules.id !== "5e-2024") return;
  const track = (sheet: Character, cls: string) => sheet.className === cls ? sheet : sheet.progression?.secondary[cls];
  for (const { cls, title } of roles) {
    const next = track(after, cls);
    if (!next) continue;
    const prev = track(current, cls);
    const original = orderFor(rules.id, cls, prev?.features);
    if (!Array.isArray(next.features) || next.features.some(f => typeof f !== "string")) {
      if (prev && !original && next.features === undefined) continue;
      throw new Error(title + ": Ungültige Merkmale.");
    }
    const selected = orderFor(rules.id, cls, next.features);
    const tags = next.features.filter(f => f.startsWith(title + ": "));
    if (tags.length !== Number(!!selected) || (!prev && !selected) || (original && selected !== original)
      || (advancing && advancing !== cls && selected !== original)) {
      throw new Error(title + ": Wähle eine gültige Rolle und behalte eine bereits gewählte Rolle bei.");
    }
    if (!selected || original) continue;
    if (!Array.isArray(next.spells) || next.spells.some(n => typeof n !== "string")) throw new Error(title + ": Ungültige Zauber.");
    const level = after.progression?.levels[cls] ?? after.level;
    const target = rules.cantrips(cls, level) + orderExtra(selected);
    const names = new Set(next.spells.filter(n => rules.getSpell(n)?.level === 0));
    // Imported spell grades are only available in the picker.
    if (names.size > target || (orderExtra(selected) && names.size < target && next.spells.every(n => rules.getSpell(n)))) {
      throw new Error(title + ": Prüfe die Anzahl der Cantrips.");
    }
  }
}
