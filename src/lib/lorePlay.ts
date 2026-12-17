import { tr } from "../i18n/locale";
import { hasLoreSpells, LORE_LEVEL, loreSpellOptions, validDiscoveryReplacement, validLoreSpells } from "../rules/bardLore";
import type { RulesEngine } from "../rules/types";
import type { Character } from "./types";

/** Called inside the advancement transaction, after checking the original sheet. */
export function checkLoreEdit(current: Character, patch: Partial<Character>, rules: RulesEngine) {
  const picks = patch.loreSpells;
  if (!picks) return;
  const next = patch.level ?? current.level;
  if (!hasLoreSpells(current.className, next, patch.subclass ?? current.subclass)
    || !validLoreSpells(picks, loreSpellOptions(rules, current.loreSpells ? next : LORE_LEVEL, patch.spells ?? current.spells))
    || (current.loreSpells && (rules.id !== "5e-2024" || next !== current.level + 1
      || !validDiscoveryReplacement(current.loreSpells, picks)))) {
    throw new Error(tr("Diese Zauberauswahl für die Schule des Wissens ist ungültig.", "Invalid College of Lore spell selection."));
  }
}
