import type { HpMethod } from "../lib/levelup";
import { mod, type Character } from "../lib/types";
import type { RulesEngine } from "./types";

interface HpDraft {
  className: string;
  level: number;
  con: number;
  species: string;
  subclass?: string;
  method: HpMethod;
  rolls?: readonly (number | undefined)[];
}

export function rebuildHp(rules: RulesEngine, draft: HpDraft, existing?: Character) {
  const { className, level, con, species, subclass, method, rolls = [] } = draft;
  const cls = rules.getClass(className);
  if (!cls) return { maxHp: 0, keepRolledHp: false };

  if (existing && existing.className === className && existing.level === level) {
    // The stored maximum may include locked rolls and DM adjustments. Compare both
    // builds at the same CON to isolate species and subclass bonuses, then apply
    // the retroactive modifier change once per level, just as on level-up.
    const before = rules.maxHitPoints(className, level, con, existing.species, existing.subclass);
    const after = rules.maxHitPoints(className, level, con, species, subclass);
    const conChange = (mod(con) - mod(existing.abilities.con)) * level;
    return { maxHp: Math.max(1, existing.maxHp + after - before + conChange), keepRolledHp: true };
  }

  const average = rules.maxHitPoints(className, level, con, species, subclass);
  const conMod = mod(con);
  const perLevel = Math.max(1, cls.hitDie / 2 + 1 + conMod);
  const adjustment = (die: number) => Math.max(1, die + conMod) - perLevel;
  const extra = method === "max" ? (level - 1) * adjustment(cls.hitDie)
    : method === "roll" ? rolls.reduce<number>((sum, die) => die === undefined ? sum : sum + adjustment(die), 0)
    : 0;
  return { maxHp: average + extra, keepRolledHp: false };
}
