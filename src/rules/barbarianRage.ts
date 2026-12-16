import type { SurvivalSheet } from "./championSurvival";
import { limitedUses } from "./classResources";
import { parseLegacyArmor } from "./common";
import { getRuleset } from "./index";
import { projectClass } from "./multiclass";

export const RAGE_KEY = "Rage";
export const PERSISTENT_RAGE_KEY = "Persistent Rage";
export type RageChoice = "start" | "recover";

function valid(n: number, max = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(n) && n >= 0 && n <= max;
}

/** SRD 5.1 and 5.2.1: entry and optional initiative recovery, not a duration tracker. */
export function barbarianRage(c: SurvivalSheet) {
  if (c.className !== "Barbarian" && !c.progression?.secondary?.Barbarian) return;
  let track;
  try {
    track = projectClass(c, "Barbarian");
  } catch {
    return; // A malformed progression cannot grant features from total level.
  }
  const { level } = track;
  const legacy = getRuleset(c) === "5e-2014";
  const unlimited = legacy && level === 20;
  const max = unlimited ? Infinity : limitedUses(track).find(row => row.key === RAGE_KEY)?.max;
  const { currentHp, maxHp, tempHp = 0, exhaustion = 0, deathSaves = { success: 0, fail: 0 },
    usesUsed = {}, items = [], equipment = [], concentration = "" } = c;
  const cap = legacy && exhaustion >= 4 ? Math.max(1, Math.floor(maxHp / 2)) : maxHp;
  if (!max || !valid(maxHp) || maxHp === 0 || !valid(currentHp, cap) || currentHp === 0
    || !valid(tempHp) || !valid(exhaustion, 5) || !deathSaves || !valid(deathSaves.success, 3) || !valid(deathSaves.fail, 2)
    || !usesUsed || typeof usesUsed !== "object" || Array.isArray(usesUsed) || typeof concentration !== "string"
    || !Array.isArray(items) || !Array.isArray(equipment) || equipment.some(line => typeof line !== "string" || /[\r\n]/.test(line))) return;

  const { [RAGE_KEY]: spent = 0, [PERSISTENT_RAGE_KEY]: count = 0 } = usesUsed;
  if (!valid(spent, max) || !valid(count, 1)) return;
  const used = !legacy && count === 1;
  const heavy = items.some(item => item?.equipped && item.armor?.type === "heavy")
    || equipment.some(line => parseLegacyArmor(line)?.dexMax === 0);
  // Heavy armor suppresses legacy benefits, but only the revised rules prohibit entry.
  const available = (legacy || !heavy) && spent < max;
  const recover = !legacy && level >= 15 && !used && spent > 0;
  const damage = level >= 16 ? 4 : level >= 9 ? 3 : 2;
  return { level, legacy, unlimited, damage, available, recover, spent, heavy, max, used };
}
