import { rollDie, type RollResult } from "../lib/dice";

export function halflingTrait(c: { species: string; ruleset?: string }) {
  if (c.ruleset === "2014" || c.ruleset === "5e-2014") {
    return c.species === "Lightfoot Halfling" ? "Lucky" : undefined;
  }
  if (c.ruleset !== undefined && c.ruleset !== "2024" && c.ruleset !== "5e-2024") return;
  return c.species === "Halfling" ? "Luck" : undefined;
}

// Only for a newly rolled sheet d20 test. Both SRDs permit replacing just
// one die under advantage/disadvantage. Keep the discarded 1 for the log.
export function luckyRoll(original: RollResult, threshold?: number, draw = rollDie): RollResult {
  const { mode, rolls, modifier } = original;
  if (rolls.length !== (mode === "normal" ? 1 : 2) || rolls.some(d => d.sides !== 20)) return original;
  const replaced = rolls.findIndex(d => d.value === 1);
  if (replaced < 0) return original;
  const replacement = draw(20);
  const other = rolls[1 - replaced]?.value;
  const useOther = other !== undefined && (mode === "dis" ? other < replacement : other > replacement);
  const kept = useOther ? other : replacement;
  const result: RollResult = {
    expression: original.expression, mode, modifier, total: kept + modifier,
    nat1: kept === 1, nat20: kept === 20,
    rolls: [...rolls.map((d, i) => ({ ...d, kept: useOther && i !== replaced })),
      { sides: 20, value: replacement, kept: !useOther }],
  };
  if (threshold !== undefined && kept >= threshold) result.criticalHit = true;
  return result;
}
