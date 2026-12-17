import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import type { Character } from "../lib/types";
import { classLevels } from "./multiclass";
import { chosenMasteries, validMasteries, validMasterySwap } from "./weaponMastery";

export type MasteryDraft = Record<string, string[]>;

export function masteryTracks(c: Character) {
  return classLevels(c).map(({ className, level }) => {
    const row = className === c.className ? c : c.progression!.secondary[className];
    const original = chosenMasteries({ className, level, ruleset: c.ruleset, weaponMasteries: row.weaponMasteries });
    return { className, level, original };
  }).filter(t => t.original.length);
}

export function masteryConflict(tracks: ReturnType<typeof masteryTracks>, draft: MasteryDraft) {
  return tracks.some(({ className, original }) => draft[className]?.find(id => !original.includes(id)
    && tracks.some(t => t.className !== className && draft[t.className]?.includes(id))));
}

// Compare only class structure and selections. Always merge against the transaction's
// latest rows so concurrent preparation and other unrelated class changes survive.
export function masteryRestPatch(current: Character, expected: Character, draft: MasteryDraft): Partial<Character> {
  const snapshot = (c: Character) => JSON.stringify([c.campaignId, c.ruleset, classLevels(c),
    c.weaponMasteries, c.progression?.order.map(name => c.progression?.secondary[name]?.weaponMasteries)]);
  if (snapshot(current) !== snapshot(expected)) throw new Error(tr("Die Waffenbeherrschung hat sich geändert. Bitte öffne die Rast erneut.", "Weapon Mastery changed. Reopen the rest dialog."));
  const tracks = masteryTracks(current);
  if (!tracks.length || Object.keys(draft).length !== tracks.length || masteryConflict(tracks, draft)) {
    throw new Error(tr("Prüfe die Auswahl der Waffenarten für jede Klasse.", "Check the weapon types selected for each class."));
  }
  const patch: Partial<Character> = {};
  for (const { className, level, original } of tracks) {
    const next = draft[className];
    if (!next || !validMasteries({ ruleset: current.ruleset, className, level }, next)
        || !validMasterySwap(className, original, next)) throw new Error(tr("Ungültige Auswahl für ", "Invalid selection for ") + term(className, current.ruleset));
    if (original.every(id => next.includes(id))) continue;
    if (className === current.className) patch.weaponMasteries = next;
    else {
      const p = current.progression!;
      patch.progression ??= { ...p, secondary: { ...p.secondary } };
      patch.progression.secondary[className] = { ...p.secondary[className], weaponMasteries: next };
    }
  }
  return patch;
}
