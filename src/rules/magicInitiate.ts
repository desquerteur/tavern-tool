import { SPELLS } from "../data/spells";
import type { Character } from "../lib/types";

export const MAGIC_INITIATE = "Magic Initiate";
export const INITIATE_ABILITIES = ["int", "wis", "cha"] as const;
export type InitiateList = "Cleric" | "Wizard";
export interface MagicInitiate {
  ability: typeof INITIATE_ABILITIES[number];
  cantrip1: string;
  cantrip2: string;
  spell: string;
}
type Origin = Pick<Character, "background" | "ruleset">;
type Choice = Origin & Pick<Character, "magicInitiate" | "level">;

// SRD 5.2.1, pp. 83, 87. The list comes from the fixed background, not the class or a player-entered field.
export function initiateList({ background, ruleset }: Origin): InitiateList | undefined {
  if (ruleset !== undefined && ruleset !== "5e-2024") return;
  if (background === "Acolyte") return "Cleric";
  if (background === "Sage") return "Wizard";
}

export function initiateOptions(list: InitiateList, level: 0 | 1) {
  return SPELLS[list][level];
}

export function validInitiate(list: InitiateList | undefined, choice: Partial<MagicInitiate> | undefined): choice is MagicInitiate {
  return !!list && !!choice && !!choice.ability && INITIATE_ABILITIES.includes(choice.ability)
    && !!choice.cantrip1 && !!choice.cantrip2 && choice.cantrip1 !== choice.cantrip2
    && initiateOptions(list, 0).includes(choice.cantrip1) && initiateOptions(list, 0).includes(choice.cantrip2)
    && !!choice.spell && initiateOptions(list, 1).includes(choice.spell);
}

export function sameInitiate(a?: MagicInitiate, b?: MagicInitiate) {
  return a === b || (!!a && !!b && a.ability === b.ability && a.cantrip1 === b.cantrip1
    && a.cantrip2 === b.cantrip2 && a.spell === b.spell);
}

export function validInitiateTransition(before: Choice, after: Choice) {
  const list = initiateList(after);
  const old = before.magicInitiate;
  const next = after.magicInitiate;
  if (!next) return !list || old === undefined;
  if (!list) return false;
  if (sameInitiate(old, next) && initiateList(before) === list) return true;
  if (!validInitiate(list, next)) return false;
  if (!old || initiateList(before) !== list) return true;
  return after.level === before.level + 1 && after.level <= 20 && next.ability === old.ability
    && [next.cantrip1 !== old.cantrip1, next.cantrip2 !== old.cantrip2, next.spell !== old.spell].filter(Boolean).length === 1;
}
