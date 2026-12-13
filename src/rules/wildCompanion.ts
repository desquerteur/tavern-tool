import type { SheetCharacter } from "../pages/sheetData";
import { limitedUses } from "./classResources";
import { getRuleset } from "./index";
import { classLevels, type ClassLevel } from "./multiclass";

// SRD 5.2.1: Wild Companion shares Wild Shape, but an exhausted Druid can still spend a slot.
export function wildCompanion(c: SheetCharacter) {
  if (getRuleset(c) !== "5e-2024") return;
  if (c.usesUsed !== undefined && (!c.usesUsed || typeof c.usesUsed !== "object" || Array.isArray(c.usesUsed))) return;
  let druid: ClassLevel | undefined;
  try {
    druid = classLevels(c).find(track => track.className === "Druid");
  } catch {
    return; // A malformed progression never grants a feature at total character level.
  }
  if (!druid || druid.level < 2) return;
  const shape = limitedUses({ ...c, ...druid, species: "" }).find(use => use.key === "Wild Shape");
  if (!shape) return;
  const value = c.usesUsed?.[shape.key];
  const used = value === undefined ? 0 : value;
  if (!Number.isInteger(used) || used < 0 || used > shape.max) return;
  return { max: shape.max, used, remaining: shape.max - used };
}
