import { runTransaction, serverTimestamp, type DocumentReference } from "firebase/firestore";
import { addHunterChoices, hunterGroups, hunterPick, revisedHunter, sameHunterChoices, type HunterChoices } from "../rules/rangerHunter";
import type { Character } from "./types";

export function hunterSnapshot(c: Character, characterId = c.id) {
  return {
    characterId, owner: c.ownerId, campaign: c.campaignId ?? null, level: c.level, ruleset: c.ruleset, className: c.className,
    subclass: c.subclass, choices: c.hunterChoices, restAt: c.hunterRestAt,
  };
}

export function commitHunterChoice<T extends Character>(
  target: DocumentReference, expected: ReturnType<typeof hunterSnapshot>, draft: HunterChoices,
  mode: "short" | "long" | "repair", restPatch: (current: T) => Partial<T>,
) {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as T | undefined;
    if (!current) throw new Error("Der Charakterbogen ist nicht mehr verfügbar.");
    const actual = hunterSnapshot(current);
    if ((expected.characterId && target.id !== expected.characterId) || actual.owner !== expected.owner
      || actual.campaign !== expected.campaign || actual.level !== expected.level || actual.ruleset !== expected.ruleset
      || actual.className !== expected.className || actual.subclass !== expected.subclass
      || !sameHunterChoices(actual.choices, expected.choices)
      || (actual.restAt ? !expected.restAt || !actual.restAt.isEqual(expected.restAt) : expected.restAt !== undefined)) {
      throw new Error("Die Hunter-Auswahl ist nicht mehr aktuell. Öffne sie erneut.");
    }
    const choices = hunterChoiceResult(current, draft, mode);
    tx.update(target, {
      ...(mode !== "repair" && restPatch(current)),
      ...(mode !== "repair" && { hunterRestAt: serverTimestamp() }),
      ...(!sameHunterChoices(choices, current.hunterChoices) && { hunterChoices: choices }),
      updatedAt: Date.now(),
    });
  });
}

export function hunterChoiceResult(c: Character, draft: HunterChoices, mode: "short" | "long" | "repair") {
  if (c.progression) c = { ...c, level: c.progression.levels.Ranger ?? 0 };
  const groups = hunterGroups(c);
  if (!groups.length || (mode !== "repair" && !revisedHunter(c))) throw new Error("Hunter-Auswahl nicht verfügbar.");
  const choices = { ...addHunterChoices(c, c.hunterChoices, draft) };
  if (mode !== "repair") {
    for (const group of groups) {
      const pick = hunterPick(group, draft);
      if (pick) Object.assign(choices, { [group.key]: pick });
    }
  } else if (groups.some(group => !hunterPick(group, choices))) {
    throw new Error("Bitte die fehlenden Hunter-Entscheidungen wählen.");
  }
  return choices;
}
