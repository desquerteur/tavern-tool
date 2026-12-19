import { tr } from "../i18n/locale";
import { doc, runTransaction, type DocumentReference } from "firebase/firestore";
import { championSurvival, deathSavePatch, type SurvivalSheet } from "../rules/championSurvival";
import { getRuleset, type RulesEngine } from "../rules/index";
import { checkAdvancement } from "./advancement";
import { enabled } from "./automation";
import type { RollResult } from "./dice";

export type SurvivalAction = "heroic" | "rally" | RollResult;
/** Why a death save may carry a Halfling Luck reroll: the campaign's roll benefits, or the player's own opt-in. */
export type LuckSource = "auto" | "manual";
type Patch = Partial<Pick<SurvivalSheet, "inspiration" | "currentHp" | "deathSaves">>;

const luckUsed = (roll: RollResult) => roll.rolls.length > (roll.mode === "normal" ? 1 : 2);

export function survivalPatch(c: SurvivalSheet, R: RulesEngine, action: SurvivalAction, luck?: LuckSource): Patch {
  if (R.id !== getRuleset(c)) throw new Error(tr("Regelversion geändert.", "The ruleset has changed."));
  if (typeof action !== "string") return deathSavePatch(c, R, action, luck === "auto" || luck === "manual");
  const benefits = championSurvival(c, R);
  if (action === "heroic" && benefits.heroic && !c.inspiration
    && (c.exhaustion ?? 0) < 6 && (c.deathSaves?.fail ?? 0) < 3) return { inspiration: true };
  if (action === "rally" && benefits.healing > 0) return { currentHp: c.currentHp + benefits.healing };
  throw new Error(tr("Dieser Zugbeginn-Effekt ist nicht verfügbar.", "This start-of-turn effect is unavailable."));
}

// Roll (and apply Luck) before entering the transaction; retrying a contested write must never reroll.
export function claimSurvival(target: DocumentReference, expected: SurvivalSheet, R: RulesEngine, action: SurvivalAction,
  luck?: LuckSource) {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SurvivalSheet | undefined;
    if (!current?.ownerId || current.id !== expected.id || current.currentHp !== expected.currentHp
      || current.exhaustion !== expected.exhaustion || current.maxHp !== expected.maxHp
      || (action === "heroic" && current.inspiration !== expected.inspiration)
      || (typeof action !== "string" && (current.deathSaves?.success !== expected.deathSaves?.success
        || current.deathSaves?.fail !== expected.deathSaves?.fail))) {
      throw new Error(tr("Charakter geändert. Bitte erneut versuchen.", "The character has changed. Please try again."));
    }
    checkAdvancement(current, expected, { abilities: expected.abilities, items: expected.items });
    const patch = survivalPatch(current, R, action, luck);
    const autoLuck = typeof action !== "string" && luck === "auto" && luckUsed(action);
    let logCampaign: string | null = null;
    if (autoLuck && !current.campaignId) throw new Error(tr("Ungültiger Todesrettungswurf.", "Invalid death saving throw."));
    if (typeof action !== "string" && current.campaignId) {
      // Only a DM may write hidden rolls. Do not send private saves to the shared feed.
      const campaign = (await tx.get(doc(target.firestore, "campaigns", current.campaignId))).data();
      // An automatic reroll needs the live "rolls" area; a stale switch must not apply it. Manual opt-in stays valid.
      if (autoLuck && (!campaign || !enabled(campaign.settings?.automation, "rolls"))) {
        throw new Error(tr("Kampagnenregeln geändert. Bitte erneut versuchen.", "The campaign rules have changed. Please try again."));
      }
      if (campaign && (campaign.settings?.deathSavesPrivate ?? false) === false) logCampaign = current.campaignId;
    }
    tx.update(target, { ...patch, updatedAt: Date.now() });
    return { patch, logCampaign };
  });
}
