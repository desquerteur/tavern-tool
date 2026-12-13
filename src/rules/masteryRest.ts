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
  if (snapshot(current) !== snapshot(expected)) throw new Error("Weapon Mastery geändert. Bitte öffne die Rast erneut.");
  const tracks = masteryTracks(current);
  if (!tracks.length || Object.keys(draft).length !== tracks.length || masteryConflict(tracks, draft)) {
    throw new Error("Prüfe die Auswahl der Waffenarten für jede Klasse.");
  }
  const patch: Partial<Character> = {};
  for (const { className, level, original } of tracks) {
    const next = draft[className];
    if (!next || !validMasteries({ ruleset: current.ruleset, className, level }, next)
        || !validMasterySwap(className, original, next)) throw new Error("Ungültige Auswahl für " + className);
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
