import { tr } from "../i18n/locale";
import { FieldPath, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../rules/championSurvival";
import { hpPatch } from "../rules/hitPointChange";
import { getRules } from "../rules/index";
import { METABOLISM_KEY, monkInitiative, type MonkChoice } from "../rules/monkInitiative";
import { checkAdvancement } from "./advancement";

type MonkPatch = Pick<Required<SurvivalSheet>, "usesUsed"> & Partial<Pick<SurvivalSheet, "currentHp" | "deathSaves">>;

export function monkPatch(c: SurvivalSheet, choice: MonkChoice): MonkPatch {
  const pool = monkInitiative(c);
  if (pool && choice?.kind === "perfect" && pool.perfect > 0) {
    return { usesUsed: { ...c.usesUsed, [pool.key]: pool.spent - pool.perfect } };
  }
  if (!pool?.metabolism || choice?.kind !== "metabolism") throw new Error(tr("Diese Erholung ist nicht verfügbar.", "This recovery option is unavailable."));
  if (!Number.isInteger(choice.rolled) || choice.rolled < 1 || choice.rolled > pool.die) {
    throw new Error(tr("Ungültiger Wurf mit dem Kampfkunstwürfel.", "Invalid Martial Arts roll."));
  }
  const usesUsed = { ...c.usesUsed, [pool.key]: 0, [METABOLISM_KEY]: 1 };
  if (c.currentHp === c.maxHp) return { usesUsed };
  return { usesUsed, ...hpPatch(c, getRules(c.ruleset), { kind: "heal", amount: pool.level + choice.rolled }) };
}

// The caller supplies one roll. Firestore retries recheck both options without rolling again.
export function claimMonk(target: DocumentReference, expected: SurvivalSheet, choice: MonkChoice): Promise<void> {
  const shown = monkInitiative(expected);
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SurvivalSheet | undefined;
    if (!current?.ownerId || current.id !== expected.id || (expected.id !== undefined && expected.id !== target.id)
      || current.currentHp !== expected.currentHp || current.maxHp !== expected.maxHp || current.tempHp !== expected.tempHp
      || current.exhaustion !== expected.exhaustion || current.deathSaves?.success !== expected.deathSaves?.success
      || current.deathSaves?.fail !== expected.deathSaves?.fail) {
      throw new Error(tr("Charakter oder TP geändert. Bitte erneut versuchen.", "The character or HP has changed. Please try again."));
    }
    checkAdvancement(current, expected, {});
    const pool = monkInitiative(current);
    if (!shown || !pool || pool.spent !== shown.spent || pool.used !== shown.used) {
      throw new Error(tr("Mönchsressourcen geändert. Bitte erneut versuchen.", "Monk resources have changed. Please try again."));
    }
    const patch = monkPatch(current, choice);
    tx.update(target, new FieldPath("usesUsed", pool.key), patch.usesUsed[pool.key],
      ...(choice.kind === "metabolism" ? [new FieldPath("usesUsed", METABOLISM_KEY), 1] : []),
      ...(patch.currentHp !== undefined ? ["currentHp", patch.currentHp] : []),
      ...(patch.deathSaves ? ["deathSaves", patch.deathSaves] : []), "updatedAt", Date.now());
  });
}
