import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { doc, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../rules/championSurvival";
import { FLIGHT_ACTIVE, isFlightEligible } from "../rules/largeForm";
import { hpPatch, type HpAction } from "../rules/hitPointChange";
import { concentrationCheck, type RollBenefits } from "../rules/concentration";
import { enabled, type Automation } from "./automation";
import { rollD20 } from "../rules/fighterChampion";
import { PERSISTENT_RAGE_KEY, RAGE_KEY } from "../rules/barbarianRage";
import { RELENTLESS_RAGE_KEY, relentlessRage } from "../rules/relentlessRage";
import { RELENTLESS_ENDURANCE_KEY, canEndure } from "../rules/relentlessEndurance";
import type { RulesEngine } from "../rules/types";
import { checkAdvancement } from "./advancement";

export type SaveOptions = NonNullable<Parameters<typeof concentrationCheck>[3]> & { relentless?: boolean; endurance?: boolean };

/** The shown roll benefits mode no longer matches the campaign: drop the Eldritch Mind choice and choose again. */
export class RollBenefitsError extends Error {
  readonly stale = true;
  constructor() {
    super(tr("Die Wurfvorteile der Kampagne haben sich geändert. Bitte erneut wählen.",
      "Campaign roll benefits have changed. Please choose again."));
  }
}

const eldritchUnavailable = (R: RulesEngine) => new Error(tr(`${term("Eldritch Mind", R.id)} ist für diesen Wurf nicht verfügbar.`,
  "Eldritch Mind is unavailable for this save."));

/** Solo play is automatic; a campaign follows its "rolls" area, and a missing campaign counts as manual, like the sheet. */
async function liveBenefits(tx: { get: (ref: DocumentReference) => Promise<{ data(): unknown }> },
  target: DocumentReference, campaignId: string | null | undefined): Promise<RollBenefits | "detached"> {
  if (!campaignId) return "auto";
  let campaign: { settings?: { automation?: Partial<Automation> } } | undefined;
  try {
    campaign = (await tx.get(doc(target.firestore, "campaigns", campaignId))).data() as typeof campaign;
  } catch (error) {
    // A removed player may still update their own sheet, but cannot use or log campaign benefits.
    if ((error as { code?: unknown } | null)?.code === "permission-denied") return "detached";
    throw new Error(tr("Die Kampagnenregeln konnten nicht geprüft werden. Es wurde nichts gespeichert.",
      "Couldn’t check the campaign rules. Nothing was saved."));
  }
  if (!campaign) return "detached";
  return enabled(campaign.settings?.automation, "rolls") ? "auto" : "manual";
}

/** Prepare once, outside Firestore retries. Ordinary saves compare totals, not natural faces. */
export function resolveHpChange(expected: SurvivalSheet, R: RulesEngine, action: HpAction, options?: SaveOptions) {
  if (options?.benefits !== undefined && options.benefits !== "auto" && options.benefits !== "manual") {
    throw new Error(tr("Ungültige Wurfvorteile.", "Invalid roll benefits."));
  }
  if (options?.eldritchMind !== undefined && typeof options.eldritchMind !== "boolean") throw eldritchUnavailable(R);
  const hp = hpPatch(expected, R, action);
  const endurance = options?.endurance === true;
  if (endurance && options.relentless) throw new Error(tr(`Wähle entweder „${term("Relentless Endurance", R.id)}“ oder „Unerbittlicher Kampfrausch“.`, "Choose either Relentless Endurance or Relentless Rage."));
  if (endurance && !canEndure(expected, R, action)) throw new Error(tr(`${term("Relentless Endurance", R.id)} ist nicht verfügbar.`, "Relentless Endurance is unavailable."));
  if (endurance) hp.currentHp = 1;
  const check = concentrationCheck(expected, R, action, options, endurance);
  // The opt-in exists only for a manual-mode Eldritch Mind save; anything else is a stale or forged choice.
  if (options?.eldritchMind && (options.benefits !== "manual" || check?.kind !== "save" || !check.eldritchMind)) {
    throw eldritchUnavailable(R);
  }
  const benefits: RollBenefits = options?.benefits ?? "auto";
  const relentless = options?.relentless ? relentlessRage(expected, R, action, options) : null;
  if (options?.relentless && !relentless) throw new Error(tr("Unerbittlicher Kampfrausch ist nicht verfügbar.", "Relentless Rage is unavailable."));
  const save = check?.kind === "save" ? check : relentless;
  const roll = save ? rollD20(save.bonus, save.mode) : undefined;
  if (relentless && roll && roll.total >= relentless.dc) hp.currentHp = relentless.hp;
  let usesUsed: SurvivalSheet["usesUsed"] = endurance ? { ...expected.usesUsed, [RELENTLESS_ENDURANCE_KEY]: 1 }
    : relentless ? { ...expected.usesUsed, [RELENTLESS_RAGE_KEY]: relentless.attempts + 1 } : undefined;
  if (hp.currentHp === 0 && isFlightEligible(expected) && expected.usesUsed?.[FLIGHT_ACTIVE] === 1) {
    usesUsed = { ...expected.usesUsed, ...usesUsed, [FLIGHT_ACTIVE]: 0 };
  }
  const ends = check?.kind === "end" || (check?.kind === "save" && roll && roll.total < check.dc);
  const patch = { ...hp, ...(ends ? { concentration: "" } : {}), ...(usesUsed ? { usesUsed } : {}) };
  return { patch, check, relentless, endurance, roll, benefits };
}

export async function claimHpChange(target: DocumentReference, expected: SurvivalSheet, R: RulesEngine, action: HpAction, options?: SaveOptions) {
  const result = resolveHpChange(expected, R, action, options);
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SurvivalSheet | undefined;
    if (!current?.ownerId || current.id !== expected.id || (expected.id !== undefined && expected.id !== target.id)
      || current.currentHp !== expected.currentHp || current.tempHp !== expected.tempHp
      || current.maxHp !== expected.maxHp || current.exhaustion !== expected.exhaustion
      || current.deathSaves?.success !== expected.deathSaves?.success
      || current.deathSaves?.fail !== expected.deathSaves?.fail) {
      throw new Error(tr("Charakter oder TP geändert. Bitte erneut versuchen.", "The character or HP has changed. Please try again."));
    }
    const damage = action.kind === "damage";
    const spell = expected.concentration;
    if (damage && (current.concentration !== spell || (spell && current.spellCasts?.[spell] !== expected.spellCasts?.[spell]))) {
      throw new Error(tr("Konzentration geändert.", "Concentration has changed."));
    }
    // Compare the save inputs as well as identity, edition and class progression.
    checkAdvancement(current, expected, damage && (spell || result.relentless) ? {
      abilities: expected.abilities, items: expected.items, savingThrows: expected.savingThrows, features: expected.features,
      ...(result.relentless ? { equipment: expected.equipment } : {}),
    } : {});
    // Only an Eldritch Mind save depends on roll benefits; every other HP write never waits on the campaign.
    // checkAdvancement above pins campaignId, so the live sheet's campaign is the one the dialog showed.
    let localOnly = false;
    if (damage && result.check?.kind === "save" && result.check.eldritchMind) {
      const policy = await liveBenefits(tx, target, current.campaignId);
      localOnly = policy === "detached";
      if ((localOnly ? "manual" : policy) !== result.benefits) throw new RollBenefitsError();
    }
    const { usesUsed, ...hp } = result.patch;
    if (result.endurance) {
      if (current.species !== expected.species || current.usesUsed?.[RELENTLESS_ENDURANCE_KEY] !== expected.usesUsed?.[RELENTLESS_ENDURANCE_KEY]
        || !canEndure(current, R, action)) {
        throw new Error(tr(`${term("Relentless Endurance", R.id)} geändert. Bitte erneut versuchen.`, "Relentless Endurance has changed. Please try again."));
      }
    } else if (result.relentless) {
      const keys = [RAGE_KEY, PERSISTENT_RAGE_KEY, RELENTLESS_RAGE_KEY];
      if (keys.some(key => current.usesUsed?.[key] !== expected.usesUsed?.[key])
        || !relentlessRage(current, R, action, options)) {
        throw new Error(tr("Kampfrausch geändert. Bitte erneut versuchen.", "Rage has changed. Please try again."));
      }
    }
    // Merge the whole map only in the demo; never overwrite another feature's concurrent use.
    const key = result.endurance ? RELENTLESS_ENDURANCE_KEY : RELENTLESS_RAGE_KEY;
    const counter: Record<string, number> = {};
    if (usesUsed && (result.endurance || result.relentless)) counter["usesUsed." + key] = usesUsed[key];
    // Wings may have been raised after the dialog opened. Resolve against the live snapshot.
    if (hp.currentHp === 0 && isFlightEligible(current) && current.usesUsed?.[FLIGHT_ACTIVE] === 1) {
      counter["usesUsed." + FLIGHT_ACTIVE] = 0;
    }
    tx.update(target, { ...hp, ...counter, updatedAt: Date.now() });
    return { ...result, localOnly };
  });
}
