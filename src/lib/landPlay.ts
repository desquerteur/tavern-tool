import { tr } from "../i18n/locale";
import { tirelessRest, type RestTiming } from "../rules/sheetProgression";
import { doc, runTransaction, serverTimestamp, type DocumentReference, type Timestamp } from "firebase/firestore";
import { ARCANE_RECOVERY, LAND_RECOVERY, LAND_SLOT_RECOVERY, recoverRestSlots, landSpells, landTerrains, revisedLandTrack, type LandTerrain } from "../rules/druidLand";
import { getRules } from "../rules";
import { pointKey } from "../rules/metamagic";
import { SORCEROUS_RESTORATION, sorcerousRestoration } from "../rules/classResources";
import type { Campaign, Character } from "./types";
import type { CampaignSettings } from "./campaigns";
import { restRecovery } from "./restPolicy";
import type { Automation } from "./automation";

type LandSheet = Character & {
  exhaustion?: number;
  usesUsed?: Record<string, number>;
  spellCasts?: Record<string, number>;
  concentration?: string;
};

export function landChoiceSnapshot(c: Character, characterId = c.id) {
  const druid = c.className === "Druid" ? c : c.progression?.secondary.Druid;
  return {
    characterId, owner: c.ownerId, level: c.level, ruleset: c.ruleset, className: c.className, subclass: c.subclass,
    druidLevel: c.progression ? c.progression.levels.Druid : c.className === "Druid" ? c.level : undefined,
    druidSubclass: druid?.subclass,
    campaign: c.campaignId ?? null,
    grant: c.landRestCampaign ?? null,
    issuedAt: c.landRestAt ?? null,
    terrain: druid?.landTerrain,
  };
}

function sameTimestamp(a: Timestamp | null, b: Timestamp | null) {
  return a === null ? b === null : b !== null && a.isEqual(b);
}

/** Apply only the chosen terrain and grant consumption to the latest, unprojected sheet. */
export function landTerrainPatch(
  current: Character, expected: ReturnType<typeof landChoiceSnapshot>, terrain: LandTerrain, resting: boolean,
): Partial<Character> {
  const actual = landChoiceSnapshot(current);
  if ((expected.characterId !== undefined && actual.characterId !== expected.characterId)
    || actual.owner !== expected.owner || actual.level !== expected.level || actual.ruleset !== expected.ruleset
    || actual.className !== expected.className || actual.subclass !== expected.subclass
    || actual.druidLevel !== expected.druidLevel || actual.druidSubclass !== expected.druidSubclass
    || actual.campaign !== expected.campaign || actual.grant !== expected.grant
    || !sameTimestamp(actual.issuedAt, expected.issuedAt) || actual.terrain !== expected.terrain) {
    throw new Error(tr("Die Geländewahl ist nicht mehr aktuell. Öffne sie erneut.", "Your terrain choice is out of date. Reopen the selection."));
  }
  const secondary = current.className !== "Druid";
  const revised = revisedLandTrack(current);
  const legacyFill = !secondary && !resting && !actual.terrain && current.ruleset === "5e-2014";
  if ((!revised && !legacyFill)
    || !landTerrains(current.ruleset, "Druid", actual.druidLevel ?? 0, actual.druidSubclass).includes(terrain)) {
    throw new Error(tr("Dieses Gelände ist nicht verfügbar.", "This terrain is unavailable."));
  }
  const hasGrant = revised && !!actual.campaign && actual.grant === actual.campaign && (!secondary || !!actual.issuedAt);
  if (!resting && (secondary || actual.terrain) && !hasGrant) {
    throw new Error(tr("Für den Geländewechsel fehlt die Freigabe.", "You need approval to change terrain."));
  }
  const patch: Partial<Character> = hasGrant ? { landRestCampaign: null } : {};
  if (terrain === actual.terrain) return patch;
  if (!secondary) return { ...patch, landTerrain: terrain };
  const progression = current.progression!;
  return { ...patch, progression: { ...progression, secondary: { ...progression.secondary,
    Druid: { ...progression.secondary.Druid, landTerrain: terrain } } } };
}

/**
 * An open dialog must never consume a newer release, even from the same campaign.
 * `autoRecovery` is the recovery mode the rest dialog showed (see restRecovery).
 */
export function commitLandTerrain(
  target: DocumentReference, expected: ReturnType<typeof landChoiceSnapshot>, terrain: LandTerrain,
  restPatch?: (current: LandSheet) => Partial<LandSheet>,
  recovery?: Pick<CampaignSettings["rest"], "longRestHp" | "longRestHitDice">,
  autoRecovery = true,
) {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as LandSheet | undefined;
    if (!current) throw new Error(tr("Der Charakterbogen ist nicht mehr verfügbar.", "This character sheet is no longer available."));
    if (target.parent.parent?.id !== current.ownerId) {
      throw new Error(tr("Die Geländewahl ist nicht mehr aktuell. Öffne sie erneut.", "Your terrain choice is out of date. Reopen the selection."));
    }
    const choice = landTerrainPatch({ ...current, id: target.id }, expected, terrain, !!restPatch);
    if (restPatch && current.campaignId) {
      const campaign = (await tx.get(doc(target.firestore, "campaigns", current.campaignId))).data();
      if (!campaign || (campaign.ownerId !== current.ownerId && campaign.settings?.rest?.playersMayRest === false)) {
        throw new Error(tr("In dieser Kampagne löst die Spielleitung Rasten aus.", "The DM starts rests in this campaign."));
      }
      // A retry can see different settings from the displayed confirmation.
      // Compare both recovery modes, including the defaults from settingsOf.
      const rest = campaign.settings?.rest;
      if (!recovery || (rest?.longRestHp ?? "all") !== recovery.longRestHp
        || (rest?.longRestHitDice ?? "half") !== recovery.longRestHitDice) {
        throw new Error(tr("Die Rastregeln haben sich geändert. Öffne die Rast erneut.", "The rest rules have changed. Reopen the rest dialog."));
      }
      restRecovery(current.campaignId, campaign.settings, autoRecovery);
    }
    // The landRestAt marker is accepted only together with a full Long Rest, so without
    // automated recovery the terrain is chosen through the DM's party-rest release instead.
    if (restPatch && !autoRecovery) {
      throw new Error(tr("Bei manueller Erholung wählst du das Gelände nach der langen Rast der Spielleitung.",
        "With manual recovery, choose your terrain after the DM's Long Rest."));
    }
    tx.update(target, {
      ...(restPatch && { ...restPatch(current), landRestAt: serverTimestamp() }),
      ...choice,
      updatedAt: Date.now(),
    });
  });
}

/** Check the live Druid track, but never write a projected character back to the sheet. */
export function naturalRecoveryPatch(current: LandSheet, name: string, level: number, concentration: boolean) {
  const druid = revisedLandTrack(current);
  const spell = getRules(current.ruleset).getSpell(name);
  if (!druid || !Number.isInteger(druid.level) || druid.level < 6 || druid.level > 20
    || !landSpells(druid.ruleset, druid.level, druid.landTerrain).includes(name)
    || !spell || spell.level < 1 || spell.level !== level || !!spell.concentration !== concentration) {
    throw new Error(tr("Dieser Zauber ist nicht für „Natürliche Erholung“ verfügbar.", "This spell is unavailable for Natural Recovery."));
  }
  if (current.usesUsed?.[LAND_RECOVERY]) throw new Error(tr("Natürliche Erholung wurde bereits verbraucht.", "Natural Recovery has already been used."));
  return {
    usesUsed: { ...current.usesUsed, [LAND_RECOVERY]: 1 },
    spellCasts: { ...current.spellCasts, [name]: (current.spellCasts?.[name] ?? 0) + 1 },
    ...(spell.concentration && { concentration: name }),
  };
}

/** Normal casts remain client-adjudicated; only this once-per-rest feature claims a shared use. */
export function claimNaturalRecovery(target: DocumentReference, name: string, level: number, concentration: boolean) {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as LandSheet | undefined;
    if (!current || target.parent.parent?.id !== current.ownerId) throw new Error(tr("Der Charakterbogen ist nicht mehr verfügbar.", "This character sheet is no longer available."));
    tx.update(target, { ...naturalRecoveryPatch(current, name, level, concentration), updatedAt: Date.now() });
    return current.concentration;
  });
}

type RestCampaign = Pick<Campaign, "ownerId" | "members"> & {
  settings?: { rest?: RestTiming & { playersMayRest?: boolean }; automation?: Partial<Automation> };
};

export function mayRecoverAtRest(current: Character, actorUid: string, campaign?: RestCampaign) {
  if (!current.campaignId) return actorUid === current.ownerId;
  return !!campaign && Array.isArray(campaign.members) && campaign.members.includes(current.ownerId) && campaign.members.includes(actorUid)
    && (campaign.ownerId === actorUid || (current.ownerId === actorUid && campaign.settings?.rest?.playersMayRest !== false));
}

/**
 * Validate the entire recovery before applying any part of an individual Short Rest.
 * Without `autoRecovery` only the chosen slots, points and their claims are written:
 * no short-rest uses, Pact Magic or Tireless.
 */
export function recoveryRestPatch(
  current: LandSheet, choice: Record<string, number>, resetShortUses: (current: LandSheet) => Record<string, number>,
  arcaneChoice: Record<string, number> = {}, points = 0, autoRecovery = true,
) {
  const land = Object.keys(choice).length > 0;
  const arcane = Object.keys(arcaneChoice).length > 0;
  if (!land && !arcane && points === 0) throw new Error(tr("Wähle Zauberplätze oder Zaubereipunkte aus.", "Choose spell slots or Sorcery Points."));
  const restoration = points === 0 ? undefined : sorcerousRestoration(current);
  if (!Number.isInteger(points) || points < 0 || points > (restoration?.max ?? 0)) {
    throw new Error(tr("Die gewählten Zaubereipunkte sind nicht mehr verfügbar.", "The selected Sorcery Points are no longer available."));
  }
  const claims = {
    ...(land && { [LAND_SLOT_RECOVERY]: 1 }),
    ...(arcane && { [ARCANE_RECOVERY]: 1 }),
    ...(restoration && { [pointKey]: restoration.spent - points, [SORCEROUS_RESTORATION]: 1 }),
  };
  if (!autoRecovery) {
    const chosen = land || arcane ? { ...recoverRestSlots(current, choice, arcaneChoice) } : undefined;
    if (chosen) {
      const pact = current.slotsUsed?.pact;
      if (pact === undefined) delete chosen.pact;
      else chosen.pact = pact;
    }
    return { ...(chosen && { slotsUsed: chosen }), usesUsed: { ...current.usesUsed, ...claims } };
  }
  const slotsUsed = land || arcane ? recoverRestSlots(current, choice, arcaneChoice)
    : { ...current.slotsUsed, ...(current.progression?.levels.Warlock && { pact: 0 }) };
  return {
    ...tirelessRest(current),
    slotsUsed,
    usesUsed: {
      ...current.usesUsed, ...resetShortUses(current), ...claims,
    },
  };
}

/** Complete an individual short rest and claim its recovery in the same write. */
export function finishLandRecoveryRest(
  target: DocumentReference, actorUid: string, expectedCampaign: string | null, choice: Record<string, number>,
  resetShortUses: (current: LandSheet, timing?: RestTiming) => Record<string, number>, arcaneChoice: Record<string, number> = {}, points = 0,
  autoRecovery = true,
) {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as LandSheet | undefined;
    if (!current || target.parent.parent?.id !== current.ownerId || (current.campaignId ?? null) !== expectedCampaign) {
      throw new Error(tr("Die kurze Rast ist nicht mehr aktuell.", "This Short Rest is out of date."));
    }
    const campaign = expectedCampaign
      ? (await tx.get(doc(target.firestore, "campaigns", expectedCampaign))).data() as RestCampaign | undefined
      : undefined;
    if (!mayRecoverAtRest(current, actorUid, campaign)) {
      throw new Error(tr("Du darfst diese Rast nicht auslösen.", "You can’t start this rest."));
    }
    const auto = restRecovery(expectedCampaign, campaign?.settings, autoRecovery);
    tx.update(target, {
      ...recoveryRestPatch(current, choice, sheet => resetShortUses(sheet, campaign?.settings?.rest), arcaneChoice, points, auto),
      updatedAt: Date.now(),
    });
  });
}
