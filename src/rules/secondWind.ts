import type { SheetCharacter } from "../pages/sheetData";
import { limitedUses } from "./classResources";
import { getRuleset } from "./index";
import { projectClass } from "./multiclass";

export const WIND_KEY = "Second Wind";
/** "manual" spends a use while the campaign resolves healing by hand: no die face, no HP change. */
export type WindChoice = { kind: "heal"; rolled: number } | { kind: "manual" }
  | { kind: "mind"; rolled: number; needed?: number };

export function secondWind(c: SheetCharacter) {
  if (c.className !== "Fighter" && !c.progression?.secondary?.Fighter) return;
  if (c.usesUsed !== undefined && (!c.usesUsed || typeof c.usesUsed !== "object" || Array.isArray(c.usesUsed))) return;
  let fighter;
  try {
    fighter = projectClass(c, "Fighter");
  } catch {
    return; // A malformed progression must not grant features based on total level.
  }
  const pool = limitedUses({ ...fighter, species: "" }).find(use => use.key === WIND_KEY);
  const spent = c.usesUsed?.[WIND_KEY];
  const used = spent === undefined ? 0 : spent;
  if (!pool || !Number.isInteger(used) || used < 0 || used > pool.max) return;

  const old = getRuleset(c) === "5e-2014";
  const { level } = fighter;
  return { level, old, used, max: pool.max, mind: !old && level >= 2, shift: !old && level >= 5 };
}
