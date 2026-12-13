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
      throw new Error("Der Charakterbogen hat sich geändert. Bitte erneut prüfen.");
    }
    if (actorUid !== current.ownerId) {
      const campaign = expectedCampaign
        ? (await tx.get(doc(target.firestore, "campaigns", expectedCampaign))).data() as Campaign | undefined
        : undefined;
      if (!campaign || campaign.ownerId !== actorUid || !Array.isArray(campaign.members)
        || !campaign.members.includes(actorUid) || !campaign.members.includes(current.ownerId)) {
        throw new Error("Du darfst diese Pact Slots nicht wiederherstellen.");
      }
    }
    tx.update(target, { ...pactRecoveryPatch(current, expected), updatedAt: Date.now() });
  });
}
