import type { SheetCharacter } from "../pages/sheetData";
import { classLevels } from "./multiclass";
import { wildCompanion } from "./wildCompanion";

// The marker records added capacity, not whether that extra slot has been spent.
export function wildResurgence(c: SheetCharacter) {
  const shape = wildCompanion(c);
  if (!shape || !classLevels(c).some(t => t.className === "Druid" && t.level >= 5)) return;
  const slots = c.slotsUsed;
  if (slots !== undefined && (!slots || typeof slots !== "object" || Array.isArray(slots))) return;
  const marker = slots?.wildResurgence;
  if (marker !== undefined && marker !== 0 && marker !== 1) return;
  return { ...shape, granted: marker === 1 };
}
