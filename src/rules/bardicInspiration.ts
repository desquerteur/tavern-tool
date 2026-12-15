import type { SheetCharacter } from "../pages/sheetData";
import { LORE_COLLEGE } from "./bardLore";
import { limitedUses } from "./classResources";
import { getRuleset } from "./index";
import { effectiveAbilities } from "./items";
import { projectClass } from "./multiclass";

export const BARDIC_KEY = "Bardic Inspiration";
export type BardicChoice =
  | { kind: "give" }
  | { kind: "initiative" }
  | { kind: "slot"; key: string }
  | { kind: "cutting" }
  | { kind: "peerless"; rolled: number; needed?: number };

export function bardicInspiration(c: SheetCharacter) {
  if (c.className !== "Bard" && !c.progression?.secondary?.Bard) return;
  if (c.usesUsed !== undefined && (!c.usesUsed || typeof c.usesUsed !== "object" || Array.isArray(c.usesUsed))) return;
  let bard;
  try {
    bard = projectClass(c, "Bard");
  } catch {
    return; // Never use total level for a malformed multiclass progression.
  }
  const edition = getRuleset(c);
  const { abilities } = effectiveAbilities(edition, c.abilities, Array.isArray(c.items) ? c.items : []);
  if (!Number.isInteger(abilities.cha) || abilities.cha < 1 || abilities.cha > 30) return;
  const pool = limitedUses({ ...bard, abilities, species: "" }).find(use => use.key === BARDIC_KEY);
  if (!pool) return;
  const spent = c.usesUsed?.[BARDIC_KEY];
  const used = spent === undefined ? 0 : spent;
  const { max } = pool;
  if (!Number.isInteger(used) || used < 0 || used > max) return;

  const old = edition === "5e-2014";
  const { level } = bard;
  const die = level >= 15 ? 12 : level >= 10 ? 10 : level >= 5 ? 8 : 6;
  // SRD 5.1 restores to one on initiative; SRD 5.2.1 restores to two, never above capacity.
  const floor = old ? (level >= 20 ? 1 : 0) : (level >= 18 ? 2 : 0);
  const superior = Math.min(used, Math.max(0, floor - (max - used)));
  const lore = bard.subclass === LORE_COLLEGE;
  return { old, level, die, max, used, font: !old && level >= 5, superior,
    cutting: lore && level >= 3, peerless: lore && level >= 14 };
}

type BardicPool = NonNullable<ReturnType<typeof bardicInspiration>>;

export function validPeerless(pool: BardicPool, choice: Extract<BardicChoice, { kind: "peerless" }>) {
  const { rolled, needed } = choice;
  return pool.peerless && pool.used < pool.max && Number.isInteger(rolled) && rolled >= 1 && rolled <= pool.die
    && (needed === undefined || (!pool.old && Number.isSafeInteger(needed) && needed > 0));
}

// Only a known failure in the revised rules leaves the use unspent.
export function keepsPeerless(pool: BardicPool, choice: BardicChoice): boolean {
  return choice.kind === "peerless" && validPeerless(pool, choice)
    && choice.needed !== undefined && choice.rolled < choice.needed;
}
