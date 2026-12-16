import type { RestTiming } from "../rules/sheetProgression";
import { doc, runTransaction, serverTimestamp, type DocumentReference } from "firebase/firestore";
import { projectClass } from "../rules/multiclass";
import { addHunterChoices, hunterGroups, hunterPick, revisedHunter, sameHunterChoices, type HunterChoices } from "../rules/rangerHunter";
import type { Character } from "./types";

type HunterMode = "short" | "long" | "repair";

export function hunterSnapshot(c: Character, characterId = c.id) {
  const ranger = c.className === "Ranger" || c.progression?.levels.Ranger ? projectClass(c, "Ranger") : undefined;
  return {
    characterId, owner: c.ownerId, campaign: c.campaignId ?? null, level: c.level, ruleset: c.ruleset, className: c.className,
    subclass: c.subclass, rangerLevel: ranger?.level, rangerSubclass: ranger?.subclass,
    choices: ranger?.hunterChoices, restAt: c.hunterRestAt,
  };
}

export function commitHunterChoice<T extends Character>(
  target: DocumentReference, expected: ReturnType<typeof hunterSnapshot>, draft: HunterChoices,
  mode: HunterMode, restPatch: (current: T, timing?: RestTiming) => Partial<T>,
) {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as T | undefined;
    if (!current) throw new Error("Der Charakterbogen ist nicht mehr verfügbar.");
    const actual = hunterSnapshot(current);
    if ((expected.characterId && target.id !== expected.characterId) || actual.owner !== expected.owner
      || actual.campaign !== expected.campaign || actual.level !== expected.level || actual.ruleset !== expected.ruleset
      || actual.className !== expected.className || actual.subclass !== expected.subclass
      || actual.rangerLevel !== expected.rangerLevel || actual.rangerSubclass !== expected.rangerSubclass
      || !sameHunterChoices(actual.choices, expected.choices)
      || (actual.restAt ? !expected.restAt || !actual.restAt.isEqual(expected.restAt) : expected.restAt !== undefined)) {
      throw new Error("Die Hunter-Auswahl ist nicht mehr aktuell. Öffne sie erneut.");
    }
    const choicePatch = hunterChoicePatch(current, draft, mode);
    let timing: RestTiming | undefined;
    if (mode === "short" && actual.campaign && current.species === "Goliath") {
      const party = (await tx.get(doc(target.firestore, "campaigns", actual.campaign))).data();
      if (!party) throw new Error("Die kurze Rast ist nicht mehr aktuell.");
      timing = party.settings?.rest;
    }
    tx.update(target, {
      ...(mode !== "repair" && restPatch(current, timing)),
      ...(mode !== "repair" && { hunterRestAt: serverTimestamp() }),
      ...choicePatch,
      updatedAt: Date.now(),
    });
  });
}

export function hunterChoiceResult(c: Character, draft: HunterChoices, mode: HunterMode) {
  const secondary = c.className !== "Ranger";
  if (secondary && mode === "repair") throw new Error("Hunter-Auswahl nur bei einer Rast verfügbar.");
  c = projectClass(c, "Ranger");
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
  if (secondary && !sameHunterChoices(choices, c.hunterChoices)
    && (Object.keys(choices).length !== groups.length || groups.some(group => !hunterPick(group, choices)))) {
    throw new Error("Bitte alle freigeschalteten Hunter-Optionen wählen.");
  }
  return choices;
}

/** Rebuild from the transaction's latest sheet, never from the projected Ranger. */
export function hunterChoicePatch(c: Character, draft: HunterChoices, mode: HunterMode): Partial<Character> {
  const hunterChoices = hunterChoiceResult(c, draft, mode);
  if (c.className === "Ranger") return sameHunterChoices(hunterChoices, c.hunterChoices) ? {} : { hunterChoices };
  const progression = c.progression!;
  const ranger = progression.secondary.Ranger;
  if (sameHunterChoices(hunterChoices, ranger.hunterChoices)) return {};
  return { progression: { ...progression, secondary: { ...progression.secondary, Ranger: { ...ranger, hunterChoices } } } };
}
