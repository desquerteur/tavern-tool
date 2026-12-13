import type { Character } from "../lib/types";
import { getRuleset, type SlotRow } from "./index";
import { classLevels } from "./multiclass";

type SlotSheet = Pick<Character, "ruleset" | "className" | "level" | "progression" | "slotsUsed">;

// Wild Resurgence changes live capacity until a Long Rest clears slotsUsed, not the class table.
export function withResurgenceSlot(c: SlotSheet, slots: SlotRow[]): SlotRow[] {
  if (c.slotsUsed?.wildResurgence !== 1 || getRuleset(c) !== "5e-2024") return slots;
  try {
    if (!classLevels(c).some(t => t.className === "Druid" && t.level >= 5)) return slots;
  } catch {
    return slots; // Unknown imported classes remain readable but cannot grant a bonus.
  }
  return slots.map(row => row.key === "1" ? { ...row, total: row.total + 1 } : row);
}
