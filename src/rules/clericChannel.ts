import { profBonus } from "../data/srd";
import { mod } from "../lib/types";
import type { SheetCharacter } from "../pages/sheetData";
import { limitedUses } from "./classResources";
import { getRuleset } from "./index";
import { effectiveAbilities } from "./items";
import { projectClass } from "./multiclass";

export type ChannelAction = "heal" | "radiant" | "necrotic" | "turn" | "sear" | "preserve";

// SRD 5.2.1: only proficiency uses total level. Life Domain belongs to the Cleric track.
export function clericChannel(c: SheetCharacter) {
  if (getRuleset(c) !== "5e-2024" || (c.className !== "Cleric" && !c.progression?.secondary?.Cleric)) return;
  if (c.usesUsed !== undefined && (!c.usesUsed || typeof c.usesUsed !== "object" || Array.isArray(c.usesUsed))) return;
  let cleric;
  try {
    cleric = projectClass(c, "Cleric");
  } catch {
    return; // Do not infer class level from a malformed progression.
  }
  const pool = limitedUses({ ...cleric, species: "" }).find(use => use.key === "Channel Divinity");
  if (!pool) return;
  // Match multiclassResources even if the starter has no Channel Divinity of its own.
  const key = c.className === "Cleric" ? pool.key : pool.key + ":Cleric";
  const spent = c.usesUsed?.[key];
  const used = spent === undefined ? 0 : spent;
  if (!Number.isInteger(used) || used < 0 || used > pool.max) return;

  const items = Array.isArray(c.items) ? c.items : [];
  const score = effectiveAbilities("5e-2024", c.abilities, items).abilities.wis;
  if (!Number.isInteger(score)) return;
  const wisdom = mod(score);
  const { level } = cleric;
  const life = level >= 3 && cleric.subclass === "Life Domain";
  return {
    key, max: pool.max, used, level, wisdom, dc: 8 + profBonus(c.level) + wisdom,
    sparkDice: [2, 7, 13, 18].filter(from => level >= from).length,
    searDice: level >= 5 ? Math.max(1, wisdom) : 0,
    preserve: life ? 5 * level : 0, supreme: life && level >= 17,
  };
}
