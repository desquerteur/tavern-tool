import { FieldPath, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../pages/sheetData";
import { getRulesIfLoaded } from "../rules/index";
import { secondWind, WIND_KEY, type WindChoice } from "../rules/secondWind";
import { sameCastingSource } from "./advancement";

type WindSheet = SheetCharacter & { exhaustion?: number; deathSaves?: { success: number; fail: number } };
type WindPatch = Partial<Pick<WindSheet, "usesUsed" | "currentHp" | "deathSaves">>;

export function windPatch(c: WindSheet, choice: WindChoice): WindPatch {
  const pool = secondWind(c);
  if (!pool || pool.used >= pool.max) throw new Error("Second Wind ist nicht verfügbar.");
  if (!choice || !Number.isInteger(choice.rolled) || choice.rolled < 1 || choice.rolled > 10) {
    throw new Error("Ungültiger W10-Wurf.");
  }
  const usesUsed = { ...c.usesUsed, [WIND_KEY]: pool.used + 1 };
  if (choice.kind === "mind") {
    const { needed, rolled } = choice;
    if (!pool.mind || (needed !== undefined && (!Number.isSafeInteger(needed) || needed < 1))) {
      throw new Error("Tactical Mind ist für diese Probe nicht verfügbar.");
    }
    // A known failure keeps the use. With no gap supplied, the player handles corrections.
    return needed !== undefined && rolled < needed ? {} : { usesUsed };
  }
  const exhaustion = c.exhaustion === undefined ? 0 : c.exhaustion;
  if (choice.kind !== "heal" || !Number.isSafeInteger(c.currentHp) || c.currentHp < 0
    || !Number.isSafeInteger(c.maxHp) || c.maxHp < 1 || !Number.isInteger(exhaustion)) {
    throw new Error("Ungültige Heilung für Second Wind.");
  }
  // The classic engine loads lazily; its exhaustion cap still applies before loading.
  const cap = getRulesIfLoaded(c.ruleset)?.exhaustionMaxHp(c.maxHp, exhaustion)
    ?? (exhaustion >= 4 ? Math.max(1, Math.floor(c.maxHp / 2)) : c.maxHp);
  if (c.currentHp >= cap) return { usesUsed };
  return {
    usesUsed, currentHp: Math.min(cap, c.currentHp + choice.rolled + pool.level),
    ...(c.currentHp === 0 ? { deathSaves: { success: 0, fail: 0 } } : {}),
  };
}

export function claimWind(target: DocumentReference, expected: WindSheet, choice: WindChoice): Promise<void> {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as WindSheet | undefined;
    if (!current?.ownerId || current.ownerId !== expected.ownerId || !sameCastingSource(expected, current)) {
      throw new Error("Charakter geändert. Bitte erneut versuchen.");
    }
    const shown = secondWind(expected);
    const pool = secondWind(current);
    if (!shown || !pool || pool.used !== shown.used || pool.max !== shown.max
      || (choice?.kind === "heal" && (current.currentHp !== expected.currentHp || current.maxHp !== expected.maxHp
        || current.exhaustion !== expected.exhaustion || current.deathSaves?.success !== expected.deathSaves?.success
        || current.deathSaves?.fail !== expected.deathSaves?.fail))) {
      throw new Error("Second Wind oder HP geändert. Bitte erneut versuchen.");
    }
    const patch = windPatch(current, choice);
    if (!patch.usesUsed) return;
    tx.update(target, new FieldPath("usesUsed", WIND_KEY), patch.usesUsed[WIND_KEY],
      ...(patch.currentHp !== undefined ? ["currentHp", patch.currentHp] : []),
      ...(patch.deathSaves ? ["deathSaves", patch.deathSaves] : []), "updatedAt", Date.now());
  });
}
