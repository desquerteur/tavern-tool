import { tr } from "../i18n/locale";

// SRD 5.1 Eldritch Master and SRD 5.2.1 Magical Cunning / Eldritch Master (CC BY 4.0).
import type { Character } from "../lib/types";
import { pactSlots } from "./common";
import { getRuleset } from "./index";
import { classLevels } from "./multiclass";

type PactSheet = Pick<Character, "className" | "level" | "progression" | "ruleset" | "slotsUsed"> & {
  usesUsed?: Record<string, number>;
};

export interface PactRecovery {
  key: string;
  amount: number;
  used: boolean;
  spent: number;
  level: number;
}

// Missing counters start at zero. Never turn a malformed stored value into a free use.
function counter(map: Record<string, number> | undefined, key: string, max: number) {
  if (map === undefined) return 0;
  if (!map || typeof map !== "object") return;
  const proto = Object.getPrototypeOf(map);
  if (proto !== null && proto !== Object.prototype) return;
  if (!Object.hasOwn(map, key)) return 0;
  const n = map[key];
  if (Number.isInteger(n) && n >= 0 && n <= max) return n;
}

export function pactRecovery(c: PactSheet): PactRecovery | undefined {
  let level: number | undefined;
  try {
    level = classLevels(c).find(row => row.className === "Warlock")?.level;
  } catch {
    return; // Imported custom classes or inconsistent progressions have no reliable Pact pool.
  }
  const legacy = getRuleset(c) === "5e-2014";
  if (!level || level < (legacy ? 20 : 2)) return;
  // Revised Eldritch Master improves Magical Cunning; it does not grant another use.
  const key = legacy ? "Eldritch Master" : "Magical Cunning";
  const total = pactSlots(level)[0].total;
  const spent = counter(c.slotsUsed, "pact", total);
  const uses = counter(c.usesUsed, key, 1);
  if (spent === undefined || uses === undefined) return;
  const amount = uses ? 0 : Math.min(spent, level === 20 ? total : Math.ceil(total / 2));
  return { key, amount, used: uses === 1, spent, level };
}

export function pactRecoveryPatch(c: PactSheet, expected: PactRecovery) {
  const actual = pactRecovery(c);
  if (!actual || !actual.amount || expected?.used !== false || expected.level !== actual.level
    || expected.key !== actual.key || expected.amount !== actual.amount || expected.spent !== actual.spent) {
    throw new Error(tr("Die Zauberplätze der Paktmagie oder die verfügbare Nutzung haben sich geändert. Bitte erneut prüfen.", "The Pact Magic slots or available use changed. Please check again."));
  }
  return {
    slotsUsed: { ...c.slotsUsed, pact: actual.spent - actual.amount },
    usesUsed: { ...c.usesUsed, [actual.key]: 1 },
  };
}
