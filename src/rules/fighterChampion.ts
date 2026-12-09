import { roll, type RollMode, type RollResult } from "../lib/dice";
import type { Ability, Character } from "../lib/types";
import type { Ruleset } from "./types";

export type AttackSource = "weapon" | "unarmed" | "spell";

/** Fighter Champion (SRD 5.1 p. 25 / SRD 5.2.1 p. 49). */
export function championRolls(edition: Ruleset, character: Pick<Character, "className" | "subclass" | "level">) {
  const level = character.className === "Fighter" && character.subclass === "Champion" ? character.level : 0;
  const legacy = edition === "5e-2014";
  return {
    criticalThreshold(source: AttackSource): number {
      // In SRD 5.1 (p. 95), an unarmed strike is a melee weapon attack, not a weapon.
      // SRD 5.2.1 names Unarmed Strikes explicitly. Neither edition expands spell criticals.
      if (source === "spell") return 20;
      return level >= 15 ? 18 : level >= 3 ? 19 : 20;
    },
    checkBonus(ability: Ability, proficiencyBonus: number, usesProficiency = false): number {
      return legacy && level >= 7 && !usesProficiency && (ability === "str" || ability === "dex" || ability === "con")
        ? Math.ceil(proficiencyBonus / 2) : 0;
    },
    initiativeAdvantage: !legacy && level >= 3,
    athleticsAdvantage: !legacy && level >= 3,
  };
}

/** Sources do not stack; any advantage and any disadvantage cancel each other. */
export function d20Mode(advantage: boolean, disadvantage: boolean): RollMode {
  return advantage === disadvantage ? "normal" : advantage ? "adv" : "dis";
}

/** Roll once and classify the kept face; a threshold is supplied only for attack rolls. */
export function rollD20(bonus: number, mode: RollMode, criticalThreshold?: number): RollResult {
  const dice = mode === "adv" ? "2d20kh1" : mode === "dis" ? "2d20kl1" : "1d20";
  const result = roll(`${dice}${bonus >= 0 ? "+" : ""}${bonus}`, mode);
  if (criticalThreshold !== undefined && result.rolls.some(d => d.kept && d.sides === 20 && d.value >= criticalThreshold)) {
    result.criticalHit = true;
  }
  return result;
}

/** Sheet weapon expressions use plain additive dice terms (no keep/drop). Fixed damage has no dice to double. */
export function criticalDamageExpression(expression: string): string | undefined {
  if (!/^[+-]?(?:\d*d\d+|\d+)(?:[+-](?:\d*d\d+|\d+))*$/i.test(expression) || !/d/i.test(expression)) return undefined;
  return expression.replace(/(\d*)d(\d+)/gi, (_, count: string, sides: string) => `${2 * Number(count || 1)}d${sides}`);
}
