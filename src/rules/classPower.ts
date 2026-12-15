import type { Character } from "../lib/types";

// SRD 5.2.1: Blessed Strikes (7/14) and Elemental Fury (7/15).
// Potent Spellcasting is class-specific, so the title is part of the stored tag.
const powers = [
  { cls: "Cleric", title: "Blessed Strikes", strike: "Divine Strike", improved: 14 },
  { cls: "Druid", title: "Elemental Fury", strike: "Primal Strike", improved: 15 },
];
const potent = "Potent Spellcasting";
const powerOf = (className: string) => powers.find(p => p.cls === className);
const isPowerTag = (tag: string) => powers.some(p => tag.startsWith(p.title + ":"));

export function powerTitle(className: string) {
  return powerOf(className)?.title;
}

export function powerOptions(id: string, className: string, level: number) {
  const power = powerOf(className);
  return power && id === "5e-2024" && Number.isInteger(level) && level >= 7 && level <= 20 ? [power.strike, potent] : [];
}

export function powerFor(id: string, className: string, level: number, features: string[] = []) {
  const tags = features.filter(isPowerTag);
  if (tags.length !== 1) return undefined;
  return powerOptions(id, className, level).find(choice => tags[0] === powerTitle(className) + ": " + choice);
}

export function withPower(features: string[], className: string, choice: string) {
  const power = powerOf(className);
  if (!power || (choice && choice !== power.strike && choice !== potent)) return features;
  const kept = features.filter(tag => !tag.startsWith(power.title + ":"));
  return choice ? [...kept, power.title + ": " + choice] : kept;
}

export function powerDescription(className: string, level: number, choice: string) {
  const power = powerOf(className);
  if (!power || !powerOptions("5e-2024", className, level).includes(choice)) return "";
  const improved = level >= power.improved;
  if (choice === potent) {
    const base = "Addiere deinen Weisheitsmodifikator zum Schaden deiner " + className + "-Cantrips.";
    if (!improved) return base;
    return base + (className === "Cleric"
      ? " Verletzt du so eine Kreatur, kannst du dir oder einer anderen Kreatur innerhalb von 60 ft temporäre Trefferpunkte in Höhe deines doppelten Weisheitsmodifikators geben."
      : " Druid-Cantrips mit mindestens 10 ft Reichweite erhalten 300 ft zusätzliche Reichweite.");
  }
  const dice = improved ? "2d8" : "1d8";
  const hit = className === "Cleric" ? "mit einer Waffe" : "mit einer Waffe oder einem Tierangriff in Wild Shape";
  const types = className === "Cleric" ? "Necrotic oder Radiant" : "Cold, Fire, Lightning oder Thunder";
  return "Einmal in jedem deiner Züge: Triffst du eine Kreatur " + hit + ", kannst du zusätzlich " + dice
    + " Schaden verursachen. Wähle beim Treffer: " + types + ".";
}

/** Validate each feature list separately on retry and approval. A rebuild may drop
 * an ineligible power, and older eligible sheets may leave a missing choice open. */
export function checkPowers(id: string, current: Character, after: Character, advancing?: string) {
  for (const cls of after.progression?.order ?? [after.className]) {
    const level = after.progression?.levels[cls] ?? after.level;
    const before = current.progression?.levels[cls] ?? (current.className === cls ? current.level : 0);
    const previous = current.className === cls ? current.features : current.progression?.secondary[cls]?.features;
    const features = (after.className === cls ? after.features : after.progression?.secondary[cls]?.features) ?? [];
    if (!Array.isArray(features) || features.some(f => typeof f !== "string")) throw new Error("Ungültige Klassenmerkmale.");
    const original = powerFor(id, cls, before, previous);
    const selected = powerFor(id, cls, level, features);
    const eligible = powerOptions(id, cls, level).length > 0;
    if ((features.some(isPowerTag) && !selected)
      || (eligible && before < 7 && !selected)
      || (eligible && original && selected !== original)
      || (advancing && advancing !== cls && selected !== original)) {
      throw new Error((powerTitle(cls) ?? cls) + ": Wähle genau eine gültige Option und behalte eine bereits getroffene Wahl bei.");
    }
  }
}
