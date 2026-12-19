// An orphaned sheet still names a campaign its owner can no longer read (removed, or the campaign
// was deleted). Only the owner detaches it, only after explicit consent, and only when the server
// itself reports the campaign as denied or missing. Never writes campaign data.
import { tr } from "../i18n/locale";
import { deleteField, doc, getDocFromServer, runTransaction, type DocumentReference } from "firebase/firestore";
import { STALE_LINK_FIELDS } from "./staleLink";

export { STALE_LINK_FIELDS };
/** Same fields as detachStale in campaigns.ts. */
export const staleLinkCleanup = () => Object.fromEntries(STALE_LINK_FIELDS.map(key => [key, deleteField()]));

export type OrphanErrorCode = "changed" | "available" | "unreachable" | "session" | "failed";
const MESSAGES: Record<OrphanErrorCode, () => string> = {
  changed: () => tr("Charakter oder Kampagne geändert. Nichts wurde gespeichert.", "Character or campaign changed. Nothing was saved."),
  available: () => tr("Die Kampagne ist wieder erreichbar. Der Charakter bleibt verknüpft.", "The campaign is reachable again. The character stays linked."),
  unreachable: () => tr("Die Kampagne konnte nicht geprüft werden. Prüfe die Verbindung und versuche es erneut.", "Couldn’t check the campaign. Check your connection and try again."),
  session: () => tr("Das angemeldete Konto hat gewechselt. Nichts wurde gespeichert.", "The signed-in account changed. Nothing was saved."),
  failed: () => tr("Der Charakter konnte nicht gelöst werden. Nichts wurde gespeichert.", "Couldn’t detach the character. Nothing was saved."),
};

export class OrphanError extends Error {
  readonly code: OrphanErrorCode;
  constructor(code: OrphanErrorCode) { super(MESSAGES[code]()); this.code = code; }
}

export interface OrphanSheet {
  ownerId?: string; campaignId?: string | null; landRestCampaign?: unknown; pendingLevelUp?: unknown; pendingEdit?: unknown;
}

const linkOf = (sheet: OrphanSheet) => JSON.stringify(STALE_LINK_FIELDS.map(key => sheet[key] ?? null));
const denied = (error: unknown) => (error as { code?: unknown } | null)?.code === "permission-denied";

/**
 * Detaches the owner's own sheet from an unreadable campaign. `expected` is the sheet the owner
 * confirmed; any change to its link, approvals or Land release, or to the session, aborts.
 */
export async function detachOrphan(target: DocumentReference, uid: string, expected: OrphanSheet,
  sessionUid: () => string | null | undefined): Promise<void> {
  const campaignId = expected.campaignId;
  if (!uid || !campaignId || expected.ownerId !== uid || target.parent?.parent?.id !== uid || sessionUid() !== uid) {
    throw new OrphanError("changed");
  }
  let gone: boolean;
  try {
    gone = !(await getDocFromServer(doc(target.firestore, "campaigns", campaignId))).exists();
  } catch (error) {
    // Offline, quota or any other failure is not proof that the campaign is gone.
    if (!denied(error)) throw new OrphanError("unreachable");
    gone = true;
  }
  if (!gone) throw new OrphanError("available");
  if (sessionUid() !== uid) throw new OrphanError("session");
  try {
    await runTransaction(target.firestore, async tx => {
      const snap = await tx.get(target);
      const current = snap.exists() ? snap.data() as OrphanSheet : undefined;
      if (!current || current.ownerId !== uid || linkOf(current) !== linkOf(expected)) throw new OrphanError("changed");
      tx.update(target, staleLinkCleanup());
    });
  } catch (error) {
    throw error instanceof OrphanError ? error : new OrphanError("failed");
  }
}
