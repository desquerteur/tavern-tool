// Class and species advantage on sheet checks and initiative as a campaign roll benefit.
// SRD 5.2.1: Champion Remarkable Athlete (initiative, Athletics), Barbarian Feral Instinct (initiative),
// Goliath Large Form (Strength checks). Solo, demo and campaigns with roll benefits apply it automatically;
// with the "rolls" area off the player arms it locally for one eligible roll. Nothing is written anywhere.
import type { Ability } from "./types";

export type TraitSource = "Remarkable Athlete" | "Feral Instinct" | "Large Form";
export type TraitScope = "initiative-athletics" | "initiative" | "strength";

/** Which advantage features the character currently has; Large Form only while it is active. */
export interface TraitTraits { champion: boolean; feral: boolean; largeForm: boolean }

export type TraitRoll =
  | { kind: "initiative" }
  | { kind: "ability"; ability: Ability }
  | { kind: "skill"; skill: string; ability: Ability };

/** The features granting advantage on this roll, in a stable order. */
export function traitSources(t: TraitTraits, roll: TraitRoll): TraitSource[] {
  const out: TraitSource[] = [];
  if (t.champion && (roll.kind === "initiative" || (roll.kind === "skill" && roll.skill === "Athletics"))) out.push("Remarkable Athlete");
  if (t.feral && roll.kind === "initiative") out.push("Feral Instinct");
  if (t.largeForm && roll.kind !== "initiative" && roll.ability === "str") out.push("Large Form");
  return out;
}

/** What the one-shot checkbox covers, per feature; empty when the character has none. */
export function traitScopes(t: TraitTraits): { source: TraitSource; scope: TraitScope }[] {
  const out: { source: TraitSource; scope: TraitScope }[] = [];
  if (t.champion) out.push({ source: "Remarkable Athlete", scope: "initiative-athletics" });
  if (t.feral) out.push({ source: "Feral Instinct", scope: "initiative" });
  if (t.largeForm) out.push({ source: "Large Form", scope: "strength" });
  return out;
}

/** Solo and demo play keep the automatic advantage; a campaign follows its roll benefits. */
export const traitAuto = (o: { campaignId: string | null | undefined; demo: boolean; rollBenefits: boolean }) =>
  !o.campaignId || o.demo || o.rollBenefits;

/** A local arm is valid only for the character, campaign, policy and features it was made under. */
export const traitKey = (o: { channel: string; campaignId: string | null | undefined; demo: boolean; rollBenefits: boolean; traits: TraitTraits }) =>
  JSON.stringify([o.channel, o.demo ? null : o.campaignId ?? null, o.demo, o.rollBenefits,
    traitScopes(o.traits).map(s => s.source)]);

/** Advantage for one roll; a manual arm is consumed only by a roll it actually applies to. */
export function traitAdvantage(sources: readonly TraitSource[], auto: boolean, armed: boolean) {
  if (!sources.length) return { advantage: false, consume: false };
  if (auto) return { advantage: true, consume: false };
  return { advantage: armed, consume: armed };
}
