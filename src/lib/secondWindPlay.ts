import { tr } from "../i18n/locale";
import { FieldPath, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../pages/sheetData";
import { getRulesIfLoaded } from "../rules/index";
import { secondWind, WIND_KEY, type WindChoice } from "../rules/secondWind";
import { sameCastingSource } from "./advancement";

type WindSheet = SheetCharacter & { exhaustion?: number; deathSaves?: { success: number; fail: number } };
type WindPatch = Partial<Pick<WindSheet, "usesUsed" | "currentHp" | "deathSaves">>;

export function windPatch(c: WindSheet, choice: WindChoice): WindPatch {
  const pool = secondWind(c);
  if (!pool || pool.used >= pool.max) throw new Error(tr("Durchschnaufen ist nicht verfügbar.", "Second Wind is unavailable."));
  if (!choice || !Number.isInteger(choice.rolled) || choice.rolled < 1 || choice.rolled > 10) {
    throw new Error(tr("Ungültiger W10-Wurf.", "Invalid d10 roll."));
  }
  const usesUsed = { ...c.usesUsed, [WIND_KEY]: pool.used + 1 };
  if (choice.kind === "mind") {
    const { needed, rolled } = choice;
    if (!pool.mind || (needed !== undefined && (!Number.isSafeInteger(needed) || needed < 1))) {
      throw new Error(tr("Taktisches Verständnis ist für diese Probe nicht verfügbar.", "Tactical Mind is unavailable for this check."));
    }
    // A known failure keeps the use. With no gap supplied, the player handles corrections.
    return needed !== undefined && rolled < needed ? {} : { usesUsed };
  }
  const exhaustion = c.exhaustion === undefined ? 0 : c.exhaustion;
  if (choice.kind !== "heal" || !Number.isSafeInteger(c.currentHp) || c.currentHp < 0
    || !Number.isSafeInteger(c.maxHp) || c.maxHp < 1 || !Number.isInteger(exhaustion)) {
    throw new Error(tr("Ungültige Heilung für Durchschnaufen.", "Invalid healing amount for Second Wind."));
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
      throw new Error(tr("Charakter geändert. Bitte erneut versuchen.", "The character has changed. Please try again."));
    }
    const shown = secondWind(expected);
    const pool = secondWind(current);
    if (!shown || !pool || pool.used !== shown.used || pool.max !== shown.max
      || (choice?.kind === "heal" && (current.currentHp !== expected.currentHp || current.maxHp !== expected.maxHp
        || current.exhaustion !== expected.exhaustion || current.deathSaves?.success !== expected.deathSaves?.success
        || current.deathSaves?.fail !== expected.deathSaves?.fail))) {
      throw new Error(tr("Durchschnaufen oder TP geändert. Bitte erneut versuchen.", "Second Wind or HP has changed. Please try again."));
    }
    const patch = windPatch(current, choice);
    if (!patch.usesUsed) return;
    tx.update(target, new FieldPath("usesUsed", WIND_KEY), patch.usesUsed[WIND_KEY],
      ...(patch.currentHp !== undefined ? ["currentHp", patch.currentHp] : []),
      ...(patch.deathSaves ? ["deathSaves", patch.deathSaves] : []), "updatedAt", Date.now());
  });
}
