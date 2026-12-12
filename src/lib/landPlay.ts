import { doc, runTransaction, serverTimestamp, type DocumentReference, type Timestamp } from "firebase/firestore";
import { LAND_RECOVERY, LAND_SLOT_RECOVERY, recoverLandSlots, landSpells, revisedLand, type LandTerrain } from "../rules/druidLand";
import type { Character } from "./types";

type LandSheet = Character & {
  usesUsed?: Record<string, number>;
  spellCasts?: Record<string, number>;
  concentration?: string;
};

export function landChoiceSnapshot(c: Character) {
  return {
    campaign: c.campaignId ?? null,
    grant: c.landRestCampaign ?? null,
    issuedAt: c.landRestAt ?? null,
    terrain: c.landTerrain,
  };
}

function sameTimestamp(a: Timestamp | null, b: Timestamp | null) {
  return a === null ? b === null : b !== null && a.isEqual(b);
}

/** An open dialog must never consume a newer release, even from the same campaign. */
export function commitLandTerrain(
  target: DocumentReference, expected: ReturnType<typeof landChoiceSnapshot>, terrain: LandTerrain,
  restPatch?: (current: LandSheet) => Partial<LandSheet>,
) {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as LandSheet | undefined;
    if (!current) throw new Error("Der Charakterbogen ist nicht mehr verfügbar.");
    const actual = landChoiceSnapshot(current);
    if (actual.campaign !== expected.campaign || actual.grant !== expected.grant
      || !sameTimestamp(actual.issuedAt, expected.issuedAt) || actual.terrain !== expected.terrain) {
      throw new Error("Die Geländewahl ist nicht mehr aktuell. Öffne sie erneut.");
    }
    const hasGrant = revisedLand(current) && !!actual.campaign && actual.grant === actual.campaign;
    if (!restPatch && current.landTerrain && !hasGrant) {
      throw new Error("Für den Geländewechsel fehlt die Freigabe.");
    }
    tx.update(target, {
      ...(restPatch && { ...restPatch(current), landRestAt: serverTimestamp() }),
      ...(terrain !== actual.terrain && { landTerrain: terrain }),
      ...(hasGrant && { landRestCampaign: null }),
      updatedAt: Date.now(),
    });
  });
}

/** Normal casts remain client-adjudicated; only this once-per-rest feature claims a shared use. */
export function claimNaturalRecovery(target: DocumentReference, name: string, level: number, concentration: boolean) {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as LandSheet | undefined;
    if (!current || !revisedLand(current) || (current.progression?.levels.Druid ?? current.level) < 6 || level <= 0
      || !landSpells(current.ruleset, current.progression?.levels.Druid ?? current.level, current.landTerrain).includes(name)) {
      throw new Error("Dieser Zauber ist nicht für Natural Recovery verfügbar.");
    }
    if (current.usesUsed?.[LAND_RECOVERY]) throw new Error("Natural Recovery wurde bereits verbraucht.");
    tx.update(target, {
      usesUsed: { ...current.usesUsed, [LAND_RECOVERY]: 1 },
      spellCasts: { ...current.spellCasts, [name]: (current.spellCasts?.[name] ?? 0) + 1 },
      ...(concentration && { concentration: name }),
      updatedAt: Date.now(),
    });
    return current.concentration;
  });
}

/** Complete an individual short rest and claim its slot recovery in the same write. */
export function finishLandRecoveryRest(
  target: DocumentReference, actorUid: string, expectedCampaign: string | null, choice: Record<string, number>,
  resetShortUses: (current: LandSheet) => Record<string, number>,
) {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as LandSheet | undefined;
    if (!current || (current.campaignId ?? null) !== expectedCampaign) {
      throw new Error("Die kurze Rast ist nicht mehr aktuell.");
    }
    if (expectedCampaign) {
      const campaign = (await tx.get(doc(target.firestore, "campaigns", expectedCampaign))).data();
      if (!campaign || (campaign.ownerId !== actorUid && campaign.settings?.rest?.playersMayRest === false)) {
        throw new Error("In dieser Kampagne löst der Spielleiter Rasten aus.");
      }
    }
    tx.update(target, {
      slotsUsed: { ...recoverLandSlots(current, choice), ...(current.progression?.levels.Warlock && { pact: 0 }) },
      usesUsed: { ...current.usesUsed, ...resetShortUses(current), [LAND_SLOT_RECOVERY]: 1 },
      updatedAt: Date.now(),
    });
  });
}
