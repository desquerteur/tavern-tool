import { tr } from "../i18n/locale";
import type { DocumentReference, Transaction } from "firebase/firestore";
import { liveArea } from "./areaPolicy";

// The campaign switch for Second Wind, Wholeness of Body, self Lay on Hands and Uncanny Metabolism.
const HEALING = "healing";

/** The shown healing mode no longer matches the campaign: nothing was saved; choose again. */
export class HealingPolicyError extends Error {
  readonly stale = true;
  constructor() {
    super(tr("Die Heilungsautomatik der Kampagne hat sich geändert. Es wurde nichts gespeichert. Bitte erneut wählen.",
      "Campaign healing automation has changed. Nothing was saved. Please choose again."));
  }
}

/** Reject anything but a boolean; the healing switch must never be guessed. */
export function checkAutoHeal(autoHeal: unknown): asserts autoHeal is boolean {
  if (typeof autoHeal !== "boolean") throw new Error(tr("Ungültige Heilungsautomatik.", "Invalid healing automation."));
}

/**
 * Recheck the live healing mode inside the transaction, before any write (see liveArea).
 * A mode that differs from the one the player saw blocks the write.
 */
export async function checkHealingPolicy(tx: Pick<Transaction, "get">, target: DocumentReference,
  campaignId: string | null | undefined, autoHeal: boolean): Promise<void> {
  checkAutoHeal(autoHeal);
  if (await liveArea(tx, target, campaignId, HEALING) !== autoHeal) throw new HealingPolicyError();
}
