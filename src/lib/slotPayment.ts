// Spell slot payments (campaign automation area "slots").
// On: a paid cast with exactly one usable slot is one click, as before. Off: every paid cast
// asks for an explicit confirmation of the exact slot, and Boon of Spell Recall takes the
// player's own d4 face. Every paid slot write runs in one transaction that rechecks the live
// campaign policy, so a dialog shown in a stale mode never commits.
import { tr } from "../i18n/locale";
import { doc, FieldPath, increment, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../pages/sheetData";
import { canRecall, recallCost } from "../rules/featEligibility";
import { getRules } from "../rules/index";
import type { SlotRow } from "../rules/types";
import { sameCastingSource } from "./advancement";
import { enabled, type Automation } from "./automation";

/** The shown slot mode no longer matches the campaign: discard the selection and choose again. */
export class SlotModeError extends Error {
  readonly stale = true;
  constructor() {
    super(tr("Die Regeln für Zauberplätze haben sich geändert. Wähle den Platz erneut.",
      "Spell slot rules have changed. Choose the slot again."));
  }
}

/** The sheet's campaign denies the read (player removed, campaign gone): no slot is paid. */
export class CampaignUnavailableError extends Error {
  readonly unavailable = true;
  constructor() {
    super(tr("Die Kampagne dieses Charakters ist nicht verfügbar. Es wurde kein Zauberplatz verbraucht.",
      "This character’s campaign is unavailable. No spell slot was spent."));
  }
}

export interface SlotCampaign { exists: boolean; settings?: { automation?: Partial<Automation> } }

/** Solo play is automatic; a campaign follows its "slots" area. A missing campaign counts as manual, like the sheet. */
export function slotsLive(campaignId: string | null | undefined, campaign: SlotCampaign | undefined): boolean {
  if (!campaignId) return true;
  return !!campaign?.exists && enabled(campaign.settings?.automation, "slots");
}

export function checkSlotMode(campaignId: string | null | undefined, campaign: SlotCampaign | undefined, shownAuto: boolean) {
  if (slotsLive(campaignId, campaign) !== shownAuto) throw new SlotModeError();
}

/** The player's own d4 for Boon of Spell Recall: a whole number from 1 to 4, else nothing. */
export function recallFace(input: string): number | undefined {
  const text = input.trim();
  return /^[1-4]$/.test(text) ? Number(text) : undefined;
}

export type SlotConsequence = { kind: "none" | "start" | "restart" } | { kind: "replace"; ended: string };
export function slotConsequence(spell: string, concentration: boolean, current: string | undefined): SlotConsequence {
  if (!concentration) return { kind: "none" };
  if (!current) return { kind: "start" };
  return current === spell ? { kind: "restart" } : { kind: "replace", ended: current };
}

/** What a manual selection was made against; any change discards it (abort and choose again). */
export interface SlotPick {
  scope: string;
  key: string;
  spellLevel: number;
  total: number;
  used: number;
  concentration: string;
  campaignId: string | null;
  shownAuto: boolean;
}

const usedOf = (c: SheetCharacter, key: string) => c.slotsUsed?.[key] ?? 0;

export function slotPickScope(scope: string, c: SheetCharacter, row: SlotRow, shownAuto: boolean): SlotPick {
  return { scope, key: row.key, spellLevel: row.spellLevel, total: row.total, used: usedOf(c, row.key),
    concentration: c.concentration ?? "", campaignId: c.campaignId ?? null, shownAuto };
}

export function pickStillValid(pick: SlotPick, scope: string, c: SheetCharacter, shownAuto: boolean) {
  return pick.scope === scope && pick.shownAuto === shownAuto && pick.used === usedOf(c, pick.key)
    && pick.concentration === (c.concentration ?? "") && pick.campaignId === (c.campaignId ?? null);
}

const changed = () => new Error(tr("Charakter geändert. Bitte erneut versuchen.", "Character changed. Please try again."));
const unavailable = () => new Error(tr("Dieser Zauberplatz ist nicht mehr verfügbar.", "This slot is no longer available."));

/** Reads the live policy inside a transaction; call before any write. */
export async function slotPolicyIn(tx: { get: (ref: DocumentReference) => Promise<{ exists(): boolean; data(): unknown }> },
  target: DocumentReference, campaignId: string | null | undefined, shownAuto: boolean) {
  let campaign: SlotCampaign | undefined;
  if (campaignId) {
    let snap: Awaited<ReturnType<typeof tx.get>>;
    try {
      snap = await tx.get(doc(target.firestore, "campaigns", campaignId));
    } catch (error) {
      // Fail closed. Only a real denial means unavailable; anything else (offline …) is just unchecked.
      if ((error as { code?: unknown } | null)?.code === "permission-denied") throw new CampaignUnavailableError();
      throw new Error(tr("Die Kampagnenregeln konnten nicht geprüft werden. Es wurde kein Zauberplatz verbraucht.",
        "Couldn’t check the campaign rules. No spell slot was spent."));
    }
    campaign = { exists: snap.exists(), settings: (snap.data() as { settings?: SlotCampaign["settings"] } | undefined)?.settings };
  }
  checkSlotMode(campaignId, campaign, shownAuto);
}

/** Validates a slot row against the live sheet and returns its used count. */
export function liveSlot(current: SheetCharacter, row: SlotRow, slots: readonly SlotRow[]) {
  const slotsUsed = current.slotsUsed;
  if (slotsUsed !== undefined && (!slotsUsed || typeof slotsUsed !== "object" || Array.isArray(slotsUsed))) throw unavailable();
  const slot = slots.find(s => s.key === row.key);
  const used = usedOf(current, row.key);
  if (!slot || slot.spellLevel !== row.spellLevel || slot.total !== row.total
    || !Number.isInteger(used) || used < 0 || used >= slot.total) throw unavailable();
  return used;
}

export interface SlotCast {
  spell: string;
  row: SlotRow;
  /** The mode the dialog (or one-click cast) was shown in. */
  shownAuto: boolean;
  concentration: boolean;
  /** Boon of Spell Recall d4 face: rolled by the app (auto) or entered by the player (manual). */
  recall?: number;
  /** The sheet's slot rows (class pools plus Wild Resurgence). */
  slotsOf: (sheet: SheetCharacter) => readonly SlotRow[];
  /** Extra source check, e.g. a lineage spell still granted. */
  allowed?: (sheet: SheetCharacter) => boolean;
}

/**
 * Pays one spell slot and counts the cast. Writes only spellCasts.<spell>, slotsUsed.<key>
 * (unless Spell Recall kept it), concentration and updatedAt, never a sibling map. A manual
 * confirmation additionally requires the slot count and concentration the dialog showed.
 * Resolves to the concentration that was active before the cast.
 */
export function claimSlotCast(target: DocumentReference, expected: SheetCharacter, cast: SlotCast): Promise<string> {
  const { spell, row, shownAuto, concentration, recall } = cast;
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SheetCharacter | undefined;
    if (!current || !current.ownerId || current.ownerId !== expected.ownerId
      || (current.campaignId ?? null) !== (expected.campaignId ?? null) || !sameCastingSource(expected, current)
      || (cast.allowed && !cast.allowed(current))) throw changed();
    await slotPolicyIn(tx, target, current.campaignId, shownAuto);
    const used = liveSlot(current, row, cast.slotsOf(current));
    if (!shownAuto && (used !== usedOf(expected, row.key)
      || (concentration && (current.concentration ?? "") !== (expected.concentration ?? "")))) throw changed();
    // No free bypass: only an eligible caster may send a face, and an eligible one must.
    if (canRecall(getRules(current.ruleset), current, row.spellLevel) !== (recall !== undefined)) {
      throw new Error(tr("Ungültiger Wurf für die Gabe der Zaubererinnerung.", "Invalid roll for Spell Recall."));
    }
    const pays = recall === undefined || recallCost(row.spellLevel, recall) > 0;
    tx.update(target, new FieldPath("spellCasts", spell), increment(1), "updatedAt", Date.now(),
      ...(pays ? [new FieldPath("slotsUsed", row.key), used + 1] : []),
      ...(concentration ? ["concentration", spell] : []));
    return current.concentration ?? "";
  });
}
