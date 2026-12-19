import { tr } from "../i18n/locale";
import type { DocumentReference, Transaction } from "firebase/firestore";
import { liveArea } from "./areaPolicy";
import type { AutomationArea } from "./automation";

// The campaign switch "Temporary HP grants": Orc Adrenaline Rush and Ranger Tireless.
const TEMPORARY_HP: AutomationArea = "temporaryHp";

/** The shown temp HP mode no longer matches the campaign: nothing was saved; choose again. */
export class TemporaryHpPolicyError extends Error {
  readonly stale = true;
  constructor() {
    super(tr("Die Automatik für temporäre TP der Kampagne hat sich geändert. Es wurde nichts gespeichert. Bitte erneut wählen.",
      "Campaign temporary HP automation has changed. Nothing was saved. Please choose again."));
  }
}

/**
 * Recheck the live temp HP mode inside the transaction, before any write (see liveArea).
 * `auto` is the mode the player chose in: an automatic grant or a manual spend of the use only.
 */
export async function checkTemporaryHpPolicy(tx: Pick<Transaction, "get">, target: DocumentReference,
  campaignId: string | null | undefined, auto: boolean): Promise<void> {
  if (await liveArea(tx, target, campaignId, TEMPORARY_HP) !== auto) throw new TemporaryHpPolicyError();
}
