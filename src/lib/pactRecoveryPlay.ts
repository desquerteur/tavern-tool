import { tr } from "../i18n/locale";
import { doc, runTransaction, type DocumentReference } from "firebase/firestore";
import { pactRecoveryPatch, type PactRecovery } from "../rules/pactRecovery";
import type { Campaign, Character } from "./types";

/** A one-minute class feature, not a rest: table rest permissions and other resources do not apply. */
export function claimPactRecovery(
  target: DocumentReference, actorUid: string, expectedCampaign: string | null, expected: PactRecovery,
) {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as Character | undefined;
    if (!current?.ownerId || target.parent.parent?.id !== current.ownerId
      || (current.campaignId ?? null) !== expectedCampaign) {
      throw new Error(tr("Der Charakterbogen hat sich geändert. Bitte erneut prüfen.", "The character sheet has changed. Please review it again."));
    }
    if (actorUid !== current.ownerId) {
      const campaign = expectedCampaign
        ? (await tx.get(doc(target.firestore, "campaigns", expectedCampaign))).data() as Campaign | undefined
        : undefined;
      if (!campaign || campaign.ownerId !== actorUid || !Array.isArray(campaign.members)
        || !campaign.members.includes(actorUid) || !campaign.members.includes(current.ownerId)) {
        throw new Error(tr("Du darfst diese Paktmagie-Zauberplätze nicht wiederherstellen.", "You can’t recover these Pact Magic slots."));
      }
    }
    tx.update(target, { ...pactRecoveryPatch(current, expected), updatedAt: Date.now() });
  });
}
