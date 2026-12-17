import { tr } from "../i18n/locale";

// SRD 5.2.1: Character Creation / Adjust Ability Scores and Backgrounds.
// The 2014 species picks in "choice" are unrelated to this allocation.
import type { Ability, Abilities, Character } from "../lib/types";

export type Allocation = Pick<NonNullable<Character["abilityBonus"]>, "plus1" | "plus2" | "triple">;

export function allocationBonus(a: Ability, allocation?: Allocation) {
  if (allocation?.triple) return allocation.triple.includes(a) ? 1 : 0;
  return allocation?.plus2 === a ? 2 : allocation?.plus1 === a ? 1 : 0;
}

export function sameAllocation(a: Allocation, b?: Allocation) {
  if (a.triple || b?.triple) return !!a.triple && !!b?.triple && [...a.triple].sort().join() === [...b.triple].sort().join();
  return a.plus2 === (b?.plus2 ?? "") && a.plus1 === (b?.plus1 ?? "");
}

export function allocationIssue(allowed: readonly Ability[], base: Abilities, allocation: Allocation) {
  const { plus2, plus1, triple } = allocation;
  if (triple) {
    if (plus2 || plus1 || triple.length !== 3 || new Set(triple).size !== 3 || triple.some(a => !allowed.includes(a))) {
      return tr("Wähle drei verschiedene Hintergrundattribute für je +1.", "Choose three different background abilities to increase by 1 each.");
    }
  } else if (!plus2 || !plus1 || plus2 === plus1 || !allowed.includes(plus2) || !allowed.includes(plus1)) {
    return tr("Verteile +2 und +1 auf zwei verschiedene Hintergrundattribute.", "Assign +2 and +1 to two different background abilities.");
  }
  if (allowed.some(a => allocationBonus(a, allocation) && base[a] + allocationBonus(a, allocation) > 20)) {
    return tr("Ein Hintergrundbonus darf keinen Wert über 20 erhöhen.", "A background bonus cannot raise an ability score above 20.");
  }
}

/** Move only the creation points when editing a leveled sheet. Older clients
 * capped creation at 20, so use the amount that actually fit at the time. */
export function revisedScores(base: Abilities, allocation: Allocation, prior?: Character) {
  const scores = { ...base };
  let overflow = false;
  const earnedCeiling: Partial<Abilities> = {};
  for (const a of Object.keys(base) as Ability[]) {
    const raw = base[a];
    if (!raw) continue;
    const gain = prior ? prior.abilities[a] - Math.min(20, raw + allocationBonus(a, prior.abilityBonus)) : 0;
    const score = raw + allocationBonus(a, allocation) + gain;
    if (prior) {
      // Remember only previously observed epic scores reduced by a reallocation.
      // Moving a point away and then back must not lose a level-19 gain.
      const ceiling = Math.min(30, Math.max(20, prior.abilities[a], prior.abilityBonus?.earnedCeiling?.[a] ?? 0));
      if (score < 1 || score > ceiling) overflow = true;
      if (ceiling > 20 && score < ceiling) earnedCeiling[a] = ceiling;
    }
    scores[a] = score;
  }
  return { scores, overflow, ...(Object.keys(earnedCeiling).length && { earnedCeiling }) };
}
