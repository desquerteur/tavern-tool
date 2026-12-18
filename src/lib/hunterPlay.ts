import { tr } from "../i18n/locale";
import type { RestTiming } from "../rules/sheetProgression";
import { doc, runTransaction, serverTimestamp, type DocumentReference } from "firebase/firestore";
import { projectClass } from "../rules/multiclass";
import { addHunterChoices, hunterGroups, hunterPick, revisedHunter, sameHunterChoices, type HunterChoices } from "../rules/rangerHunter";
import type { Character } from "./types";
import { restRecovery } from "./restPolicy";

type HunterMode = "short" | "long" | "repair";

export function hunterSnapshot(c: Character, characterId = c.id) {
  const ranger = c.className === "Ranger" || c.progression?.levels.Ranger ? projectClass(c, "Ranger") : undefined;
  return {
    characterId, owner: c.ownerId, campaign: c.campaignId ?? null, level: c.level, ruleset: c.ruleset, className: c.className,
    subclass: c.subclass, rangerLevel: ranger?.level, rangerSubclass: ranger?.subclass,
    choices: ranger?.hunterChoices, restAt: c.hunterRestAt,
  };
}

/** `autoRecovery` is the recovery mode the rest dialog showed (see restRecovery). */
export function commitHunterChoice<T extends Character>(
  target: DocumentReference, expected: ReturnType<typeof hunterSnapshot>, draft: HunterChoices,
  mode: HunterMode, restPatch: (current: T, timing?: RestTiming) => Partial<T>, autoRecovery = true,
) {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as T | undefined;
    if (!current) throw new Error(tr("Der Charakterbogen ist nicht mehr verfügbar.", "This character sheet is no longer available."));
    const actual = hunterSnapshot(current);
    if ((expected.characterId && target.id !== expected.characterId) || actual.owner !== expected.owner
      || actual.campaign !== expected.campaign || actual.level !== expected.level || actual.ruleset !== expected.ruleset
      || actual.className !== expected.className || actual.subclass !== expected.subclass
      || actual.rangerLevel !== expected.rangerLevel || actual.rangerSubclass !== expected.rangerSubclass
      || !sameHunterChoices(actual.choices, expected.choices)
      || (actual.restAt ? !expected.restAt || !actual.restAt.isEqual(expected.restAt) : expected.restAt !== undefined)) {
      throw new Error(tr("Die Jäger-Auswahl ist nicht mehr aktuell. Öffne sie erneut.", "Your Hunter choices are out of date. Reopen the selection."));
    }
    const choicePatch = hunterChoicePatch(current, draft, mode);
    let timing: RestTiming | undefined;
    let auto = autoRecovery;
    // Every rest rechecks the live campaign policy; a repair is no rest.
    if (mode !== "repair" && actual.campaign) {
      const party = (await tx.get(doc(target.firestore, "campaigns", actual.campaign))).data();
      if (!party) {
        throw new Error(mode === "short" ? tr("Die kurze Rast ist nicht mehr aktuell.", "This Short Rest is out of date.")
          : tr("Die lange Rast ist nicht mehr aktuell.", "This Long Rest is out of date."));
      }
      if (mode === "short" && current.species === "Goliath") timing = party.settings?.rest;
      auto = restRecovery(actual.campaign, party.settings, autoRecovery);
    }
    tx.update(target, {
      // Without automated recovery only the chosen swap and its rest marker are written.
      ...(mode !== "repair" && auto && restPatch(current, timing)),
      ...(mode !== "repair" && { hunterRestAt: serverTimestamp() }),
      ...choicePatch,
      updatedAt: Date.now(),
    });
  });
}

export function hunterChoiceResult(c: Character, draft: HunterChoices, mode: HunterMode) {
  const secondary = c.className !== "Ranger";
  if (secondary && mode === "repair") throw new Error(tr("Die Jäger-Auswahl ist nur bei einer Rast verfügbar.", "Hunter choices are only available during a rest."));
  c = projectClass(c, "Ranger");
  const groups = hunterGroups(c);
  if (!groups.length || (mode !== "repair" && !revisedHunter(c))) throw new Error(tr("Die Jäger-Auswahl ist nicht verfügbar.", "Hunter choices are unavailable."));
  const choices = { ...addHunterChoices(c, c.hunterChoices, draft) };
  if (mode !== "repair") {
    for (const group of groups) {
      const pick = hunterPick(group, draft);
      if (pick) Object.assign(choices, { [group.key]: pick });
    }
  } else if (groups.some(group => !hunterPick(group, choices))) {
    throw new Error(tr("Bitte triff die fehlenden Entscheidungen für den Jäger.", "Please complete the missing Hunter choices."));
  }
  if (secondary && !sameHunterChoices(choices, c.hunterChoices)
    && (Object.keys(choices).length !== groups.length || groups.some(group => !hunterPick(group, choices)))) {
    throw new Error(tr("Bitte wähle alle freigeschalteten Jäger-Optionen.", "Please select all unlocked Hunter options."));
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
