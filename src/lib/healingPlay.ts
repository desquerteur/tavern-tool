import { tr } from "../i18n/locale";
import { doc, type DocumentReference, type Transaction } from "firebase/firestore";
import { enabled, type Automation, type AutomationArea } from "./automation";

// The campaign switch for Second Wind, Wholeness of Body and self Lay on Hands healing.
const HEALING = "healing" as AutomationArea;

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
 * Recheck the live healing mode inside the transaction, before any write.
 * Solo and demo heal automatically; a campaign follows its "healing" area. A deleted campaign or a
 * removed player (permission-denied) can still spend manually on their own sheet, never automatically.
 * Any other read error blocks the write, as does a mode that differs from the one the player saw.
 */
export async function checkHealingPolicy(tx: Pick<Transaction, "get">, target: DocumentReference,
  campaignId: string | null | undefined, autoHeal: boolean): Promise<void> {
  checkAutoHeal(autoHeal);
  let live = true;
  if (campaignId) {
    let campaign: { settings?: { automation?: Partial<Automation> } } | undefined;
    try {
      campaign = (await tx.get(doc(target.firestore, "campaigns", campaignId))).data() as typeof campaign;
    } catch (error) {
      if ((error as { code?: unknown } | null)?.code !== "permission-denied") {
        throw new Error(tr("Die Kampagnenregeln konnten nicht geprüft werden. Es wurde nichts gespeichert.",
          "Couldn’t check the campaign rules. Nothing was saved."));
      }
    }
    live = !!campaign && enabled(campaign.settings?.automation, HEALING);
  }
  if (live !== autoHeal) throw new HealingPolicyError();
}
