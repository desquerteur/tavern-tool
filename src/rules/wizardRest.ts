import { tr } from "../i18n/locale";
import type { Character } from "../lib/types";
import { getRuleset } from "./index";
import { initiateOptions } from "./magicInitiate";
import { classLevels } from "./multiclass";

// SRD 5.2.1, Wizard: Spellcasting. Use the same Wizard list as the rules
// catalog, but only exchange spells learned through the class itself.
export function wizardRestChoices(c: Character) {
  if (getRuleset(c) === "5e-2014" || (c.className !== "Wizard" && !c.progression?.levels.Wizard)) return;
  const level = classLevels(c).find(row => row.className === "Wizard")?.level;
  const spells = c.className === "Wizard" ? c.spells : c.progression?.secondary.Wizard?.spells;
  if (!level || !spells || new Set(spells).size !== spells.length) return;
  const list = initiateOptions("Wizard", 0);
  const known = spells.filter(name => list.includes(name));
  const available = list.filter(name => !spells.includes(name));
  if (known.length && available.length) return { level, spells, known, available };
}

export function wizardRestPatch(current: Character, expected: Character, from: string, to: string): Partial<Character> {
  const before = wizardRestChoices(expected);
  const now = wizardRestChoices(current);
  if (!before || !now || current.className !== expected.className || current.level !== expected.level
    || current.campaignId !== expected.campaignId || current.ruleset !== expected.ruleset
    || before.level !== now.level || before.spells.length !== now.spells.length
    || before.spells.some((name, i) => now.spells[i] !== name)) {
    throw new Error(tr("Magierzauber oder Charakter geändert. Bitte öffne die Rast erneut.", "The Wizard spells or character changed. Reopen the rest dialog."));
  }
  if (!now.known.includes(from) || !now.available.includes(to)) throw new Error(tr("Ungültiger Magierzaubertrick.", "Invalid Wizard cantrip."));
  const spells = now.spells.map(name => name === from ? to : name);
  if (current.className === "Wizard") return { spells };
  const progression = current.progression!;
  const secondary = progression.secondary;
  return { progression: { ...progression, secondary: { ...secondary, Wizard: { ...secondary.Wizard, spells } } } };
}
