import { tr } from "../i18n/locale";
import { FieldPath, runTransaction, type DocumentReference } from "firebase/firestore";
import { barbarianRage, PERSISTENT_RAGE_KEY, RAGE_KEY, type RageChoice } from "../rules/barbarianRage";
import type { SurvivalSheet } from "../rules/championSurvival";
import { checkAdvancement } from "./advancement";

type RagePatch = { usesUsed?: Record<string, number>; concentration?: "" };

export function ragePatch(c: SurvivalSheet, choice: RageChoice): RagePatch {
  const pool = barbarianRage(c);
  if (choice === "recover" && pool?.recover) {
    return { usesUsed: { ...c.usesUsed, [RAGE_KEY]: 0, [PERSISTENT_RAGE_KEY]: 1 } };
  }
  if (choice !== "start" || !pool?.available) throw new Error(tr("Diese Kampfrausch-Aktion ist nicht verfügbar.", "This Rage action is unavailable."));
  const patch: RagePatch = {};
  if (!pool.unlimited) patch.usesUsed = { ...c.usesUsed, [RAGE_KEY]: pool.spent + 1 };
  if (c.concentration) patch.concentration = "";
  return patch;
}

export function claimRage(target: DocumentReference, expected: SurvivalSheet, choice: RageChoice): Promise<void> {
  const shown = barbarianRage(expected);
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SurvivalSheet | undefined;
    if (!current?.ownerId || current.id !== expected.id || (expected.id !== undefined && expected.id !== target.id)
      || current.currentHp !== expected.currentHp || current.maxHp !== expected.maxHp || current.tempHp !== expected.tempHp
      || current.exhaustion !== expected.exhaustion || current.deathSaves?.success !== expected.deathSaves?.success
      || current.deathSaves?.fail !== expected.deathSaves?.fail) {
      throw new Error(tr("Charakter oder TP geändert. Bitte erneut versuchen.", "The character or HP has changed. Please try again."));
    }
    checkAdvancement(current, expected, {});
    const pool = barbarianRage(current);
    if (!shown || !pool || pool.spent !== shown.spent || pool.used !== shown.used
      || (choice === "start" && (pool.heavy !== shown.heavy || current.concentration !== expected.concentration
        || (expected.concentration && current.spellCasts?.[expected.concentration] !== expected.spellCasts?.[expected.concentration])))) {
      throw new Error(tr("Kampfrausch, Rüstung oder Konzentration geändert. Bitte erneut versuchen.", "Rage, armor, or concentration has changed. Please try again."));
    }
    const patch = ragePatch(current, choice);
    if (patch.usesUsed) {
      tx.update(target, new FieldPath("usesUsed", RAGE_KEY), patch.usesUsed[RAGE_KEY],
        ...(choice === "recover" ? [new FieldPath("usesUsed", PERSISTENT_RAGE_KEY), 1] : []),
        ...(patch.concentration !== undefined ? ["concentration", patch.concentration] : []), "updatedAt", Date.now());
    } else if (patch.concentration !== undefined) {
      // Unlimited legacy Rage never creates a counter or a synthetic active flag.
      tx.update(target, "concentration", patch.concentration, "updatedAt", Date.now());
    }
  });
}
