// Champion Survivor, Defy Death (SRD 5.2.1 p. 49): Advantage on death saving throws as a campaign roll benefit.
// Solo, demo and campaigns with roll benefits apply it automatically; with the "rolls" area off the player arms it
// locally for the next death save. The 18–20 revival is part of the feature itself and applies either way.
import { tr } from "../i18n/locale";

/** Why a death save carries Defy Death's Advantage: the live policy, or the player's one-shot arm. */
export type DefySource = "auto" | "manual";

/** Solo and demo play keep the automatic advantage; a campaign follows its roll benefits. */
export const defyAuto = (o: { campaignId: string | null | undefined; demo: boolean; rollBenefits: boolean }) =>
  !o.campaignId || o.demo || o.rollBenefits;

/** A local arm is valid only for the character, campaign, policy and eligible save it was made under. */
export const defyKey = (o: { channel: string; campaignId: string | null | undefined; demo: boolean; rollBenefits: boolean;
  eligible: boolean }) => JSON.stringify([o.channel, o.demo ? null : o.campaignId ?? null, o.demo, o.rollBenefits, o.eligible]);

/** The source to roll with; undefined rolls an ordinary die. */
export function defySource(o: { defy: boolean; auto: boolean; armed: boolean }): DefySource | undefined {
  if (!o.defy) return undefined;
  return o.auto ? "auto" : o.armed ? "manual" : undefined;
}

/** Inside the transaction: whether the save has Advantage under the live policy. A roll made under a policy that
 * no longer holds is refused (nothing written, nothing rerolled); a manual arm stays valid either way. */
export function defyAdvantage(defy: boolean, source: DefySource | undefined, policyAuto: boolean) {
  if (!defy) return false;
  if ((source === "auto" && !policyAuto) || (source === undefined && policyAuto)) {
    throw new Error(tr("Kampagnenregeln geändert. Bitte erneut versuchen.", "The campaign rules have changed. Please try again."));
  }
  return source !== undefined;
}
