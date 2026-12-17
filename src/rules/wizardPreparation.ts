import { tr } from "../i18n/locale";
import type { Character } from "../lib/types";
import { validSavantSpells } from "./evocationSavant";
import { effectiveAbilities } from "./items";
import { projectClass } from "./multiclass";
import type { RulesEngine } from "./types";

// The Wizard's own level sets the spell grades even if other classes grant higher slots.
export function wizardPreparation(rules: RulesEngine, c: Character) {
  if (c.className === "Wizard" || !c.progression?.secondary.Wizard || (c.ruleset ?? "5e-2024") !== rules.id) {
    throw new Error(tr("Magierklasse oder Regelwerk geändert. Öffne den Bogen erneut.", "The Wizard class or ruleset changed. Reopen the character sheet."));
  }
  const wizard = projectClass(c, "Wizard");
  const { abilities } = effectiveAbilities(rules.id, c.abilities, Array.isArray(c.items) ? c.items : []);
  const limit = rules.spellCount("Wizard", wizard.level, abilities).count;
  const maxGrade = Math.max(0, ...rules.spellSlots("Wizard", wizard.level).map(slot => slot.spellLevel));
  const ordinary = wizard.spells;
  const savant = validSavantSpells(rules, wizard, wizard.savantSpells, ordinary)
    ? Object.values(wizard.savantSpells ?? {}) : [];
  const book = [...new Set([...ordinary, ...savant])].flatMap(name => {
    const s = rules.getSpell(name);
    return s && s.level > 0 && s.level <= maxGrade && s.classes.includes("Wizard")
      ? [{ name, grade: s.level, savant: savant.includes(name) }] : [];
  }).sort((a, b) => a.grade - b.grade || a.name.localeCompare(b.name));
  // Mirror the legacy sheet before filtering: never lose an imported preparation
  // simply because the SRD cannot establish its class or grade.
  const prepared = wizard.preparedSpells ?? ordinary.filter(name => (rules.getSpell(name)?.level ?? 1) > 0);
  const unsupported = prepared.filter(name => !book.some(s => s.name === name));
  return { level: wizard.level, limit, book, prepared, unsupported, ordinary, explicit: wizard.preparedSpells !== undefined };
}

export function checkedPreparation(rules: RulesEngine, current: Character, expected: Character, picks: string[]) {
  const snapshot = wizardPreparation(rules, current);
  if (current.campaignId !== expected.campaignId || current.level !== expected.level
    || current.className !== expected.className || current.ownerId !== expected.ownerId
    || JSON.stringify(snapshot) !== JSON.stringify(wizardPreparation(rules, expected))) {
    throw new Error(tr("Zauberbuch oder Vorbereitung geändert. Öffne die Auswahl erneut.", "Your spellbook or prepared spells changed. Reopen the selection."));
  }
  if (snapshot.unsupported.length || !picks.length || picks.length > snapshot.limit
    || new Set(picks).size !== picks.length || picks.some(name => !snapshot.book.some(s => s.name === name))) {
    throw new Error(tr("Prüfe dein Zauberbuch und die Anzahl der Zauber, die du vorbereiten darfst.", "Check your spellbook and the number of spells you can prepare."));
  }
  return picks;
}
