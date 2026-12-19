import { tr } from "../i18n/locale";
import { doc, type DocumentReference, type Transaction } from "firebase/firestore";
import { enabled, type Automation, type AutomationArea } from "./automation";

/**
 * Read the live automation mode of one area inside a transaction, before any write.
 * Solo and demo sheets (no campaign) are automatic. A deleted campaign or a removed player
 * (permission-denied) is manual only: they can still spend on their own sheet, never automatically.
 * Any other read error blocks the write.
 */
export async function liveArea(tx: Pick<Transaction, "get">, target: DocumentReference,
  campaignId: string | null | undefined, area: AutomationArea): Promise<boolean> {
  if (!campaignId) return true;
  let campaign: { settings?: { automation?: Partial<Automation> } } | undefined;
  try {
    campaign = (await tx.get(doc(target.firestore, "campaigns", campaignId))).data() as typeof campaign;
  } catch (error) {
    if ((error as { code?: unknown } | null)?.code !== "permission-denied") {
      throw new Error(tr("Die Kampagnenregeln konnten nicht geprüft werden. Es wurde nichts gespeichert.",
        "Couldn’t check the campaign rules. Nothing was saved."));
    }
  }
  return !!campaign && enabled(campaign.settings?.automation, area);
}
