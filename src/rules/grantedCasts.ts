import type { SheetCharacter } from "../pages/sheetData";
import { limitedUses } from "./classResources";
import { getRuleset } from "./index";
import { classLevels, type ClassLevel } from "./multiclass";

// SRD 5.2.1: Paladin's Smite, Faithful Steed and Favored Enemy.
// Use the persisted resource keys; limitedUses owns unlock levels and charge counts.
const grantSpells = new Map([
  ["Paladins Smite", "Divine Smite"],
  ["Faithful Steed", "Find Steed"],
  ["Favored Enemy", "Hunter's Mark"],
]);

export function grantedCasts(c: SheetCharacter) {
  if (getRuleset(c) !== "5e-2024") return [];
  if (c.usesUsed !== undefined && (!c.usesUsed || typeof c.usesUsed !== "object" || Array.isArray(c.usesUsed))) return [];
  let tracks: ClassLevel[];
  try {
    tracks = classLevels(c);
  } catch {
    return []; // Never substitute total level for an invalid class track.
  }
  return tracks.flatMap(track => {
    const { className } = track;
    if (className !== "Paladin" && className !== "Ranger") return [];
    return limitedUses({ ...c, ...track, species: "" }).flatMap(({ key, name, max }) => {
      const spell = grantSpells.get(key);
      if (!spell) return [];
      const value = c.usesUsed?.[key];
      const used = value === undefined ? 0 : value;
      if (!Number.isInteger(used) || used < 0 || used > max) return [];
      return [{ className, spell, key, name, max, used, remaining: max - used }];
    });
  });
}
