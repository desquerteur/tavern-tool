import { checkInitiateEdit } from "./magicInitiatePlay";
import { runTransaction } from "firebase/firestore";
import { hasLoreSpells, LORE_LEVEL, loreSpellOptions, sameLoreSpells, validDiscoveryReplacement, validLoreSpells } from "../rules/bardLore";
import type { RulesEngine } from "../rules/types";
import { characterRef } from "./characters";
import { db } from "./firebase";
import type { Character } from "./types";

/** Persist a first choice or level-up against the sheet the player actually reviewed. */
export async function commitLoreSpells(uid: string, id: string, expected: Character, patch: Partial<Character>, rules: RulesEngine) {
  const ref = characterRef(uid, id);
  await runTransaction(db, async tx => {
    const current = (await tx.get(ref)).data() as Character | undefined;
    if (!current || current.level !== expected.level || current.className !== expected.className
      || current.subclass !== expected.subclass || current.ruleset !== expected.ruleset
      || !sameLoreSpells(current.loreSpells ?? [], expected.loreSpells ?? [])
      || !sameLoreSpells(current.spells ?? [], expected.spells ?? [])) {
      throw new Error("Der Charakterbogen wurde geändert. Bitte öffne die Auswahl erneut.");
    }
    const next = patch.level ?? current.level;
    const picks = patch.loreSpells;
    if (!hasLoreSpells(current.className, next, patch.subclass ?? current.subclass)
      || !validLoreSpells(picks, loreSpellOptions(rules, current.loreSpells ? next : LORE_LEVEL, patch.spells ?? current.spells))
      || (current.loreSpells && (rules.id !== "5e-2024" || next !== current.level + 1
        || !validDiscoveryReplacement(current.loreSpells, picks)))) {
      throw new Error("Diese Lore-Zauberauswahl ist nicht gültig.");
    }
    checkInitiateEdit(current, expected, patch);
    tx.update(ref, { ...patch, updatedAt: Date.now() });
  });
}
