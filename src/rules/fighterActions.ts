import type { SheetCharacter } from "../pages/sheetData";
import { limitedUses } from "./classResources";
import { getRuleset } from "./index";
import { projectClass } from "./multiclass";

export type FighterAction = "Action Surge" | "Indomitable";

export function fighterAction(c: SheetCharacter, key: FighterAction) {
  if (key !== "Action Surge" && key !== "Indomitable") return;
  if (c.className !== "Fighter" && !c.progression?.secondary?.Fighter) return;
  if (c.usesUsed !== undefined) {
    if (!c.usesUsed || typeof c.usesUsed !== "object") return;
    const proto = Object.getPrototypeOf(c.usesUsed);
    if (proto !== Object.prototype && proto !== null) return;
  }
  let fighter;
  try {
    fighter = projectClass(c, "Fighter");
  } catch {
    return; // Never use total level as a fallback for a broken class track.
  }
  const pool = limitedUses({ ...fighter, species: "" }).find(use => use.key === key);
  const spent = c.usesUsed?.[key];
  const used = spent === undefined ? 0 : spent;
  if (!pool || !Number.isInteger(used) || used < 0 || used > pool.max) return;

  const old = getRuleset(c) === "5e-2014";
  const { level } = fighter;
  return { level, old, max: pool.max, used, bonus: !old && key === "Indomitable" ? level : 0 };
}
