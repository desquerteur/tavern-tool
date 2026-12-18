import { tr } from "../i18n/locale";
import { enabled } from "./automation";
import { doc, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../rules/championSurvival";
import { getRuleset } from "../rules/index";
import type { InventoryItem } from "../rules/items";
import { itemUsePatch, type UseOutcome } from "../rules/itemUse";
import type { RulesEngine } from "../rules/types";

type UseSheet = SurvivalSheet & { items?: InventoryItem[] };

// Firestore may return map keys in another order than the client wrote them.
const stable = (value: unknown): string => JSON.stringify(value, (_, v) =>
  v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : 1)) : v);

/**
 * Use one item on the live character document. The roll is made once by the caller, outside
 * Firestore retries. The whole inventory must be unchanged (no concurrent edit is overwritten);
 * an automatic effect additionally requires unchanged HP state. Writes only ordinary owner fields
 * (items, currentHp, tempHp, deathSaves, updatedAt), the same ones the sheet already patches.
 */
export function claimItemUse(target: DocumentReference, expected: UseSheet, R: RulesEngine, itemId: string, outcome: UseOutcome) {
  itemUsePatch(expected, R, itemId, outcome); // fail fast with the shown state
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as UseSheet | undefined;
    if (!current?.ownerId || current.campaignId !== expected.campaignId || current.ownerId !== expected.ownerId || getRuleset(current) !== getRuleset(expected)
      || (expected.id !== undefined && expected.id !== target.id) || stable(current.items ?? []) !== stable(expected.items ?? [])) {
      throw new Error(tr("Charakter oder Inventar geändert. Bitte erneut versuchen.", "The character or inventory has changed. Please try again."));
    }
    if (outcome.kind === "auto" && (current.currentHp !== expected.currentHp || current.tempHp !== expected.tempHp
      || current.maxHp !== expected.maxHp || current.exhaustion !== expected.exhaustion
      || current.deathSaves?.success !== expected.deathSaves?.success || current.deathSaves?.fail !== expected.deathSaves?.fail)) {
      throw new Error(tr("TP geändert. Bitte erneut versuchen.", "HP have changed. Please try again."));
    }
    if (outcome.kind === "auto" && current.campaignId) {
      const campaign = await tx.get(doc(target.firestore, "campaigns", current.campaignId));
      if (!campaign.exists() || !enabled(campaign.data().settings?.automation, "items")) {
        throw new Error(tr("Automatik nicht verfügbar. Verwende den Gegenstand manuell.", "Automation unavailable. Use the item manually."));
      }
    }
    const result = itemUsePatch(current, R, itemId, outcome);
    tx.update(target, { ...result.patch, updatedAt: Date.now() });
    return result;
  });
}
