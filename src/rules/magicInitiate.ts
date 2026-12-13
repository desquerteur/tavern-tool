import { SPELLS } from "../data/spells";
import type { Character } from "../lib/types";

export const HUMAN_INITIATE = "Versatile: Magic Initiate";
export const MAGIC_INITIATE = "Magic Initiate";
export const INITIATE_ABILITIES = ["int", "wis", "cha"] as const;
export type InitiateList = "Cleric" | "Druid" | "Wizard";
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

export function initiateSources(c: Pick<Character, "background" | "species" | "ruleset" | "humanOriginFeat" | "magicInitiate">) {
  const sources = [];
  const background = initiateList(c);
  if (background && validInitiate(background, c.magicInitiate)) {
    sources.push({ source: "feat" as const, key: MAGIC_INITIATE, list: background, picks: c.magicInitiate });
  }
  const h = c.humanOriginFeat;
  if (c.ruleset !== "5e-2014" && c.species === "Human" && h?.feat === MAGIC_INITIATE
    && ["Cleric", "Druid", "Wizard"].includes(h.list) && h.list !== background && validInitiate(h.list, h.picks)) {
    sources.push({ source: "human" as const, key: HUMAN_INITIATE, list: h.list, picks: h.picks });
  }
  return sources;
}

export function sameInitiate(a?: MagicInitiate, b?: MagicInitiate) {
  return a === b || (!!a && !!b && a.ability === b.ability && a.cantrip1 === b.cantrip1
    && a.cantrip2 === b.cantrip2 && a.spell === b.spell);
}

function oneSwap(old: MagicInitiate, next: MagicInitiate) {
  return next.ability === old.ability
    && [next.cantrip1 !== old.cantrip1, next.cantrip2 !== old.cantrip2, next.spell !== old.spell].filter(Boolean).length === 1;
}

// Versatile itself stays builder-locked. Advancement can only replace a spell on an existing grant.
type OriginSheet = Choice & Pick<Character, "species" | "humanOriginFeat">;
export function validHumanSwap(before: OriginSheet, after: OriginSheet) {
  if (after.level !== before.level + 1 || after.level > 20 || before.background !== after.background
    || before.ruleset !== after.ruleset) return false;
  const old = initiateSources(before).find(g => g.source === "human");
  const next = initiateSources(after).find(g => g.source === "human");
  return !!old && !!next && old.list === next.list && oneSwap(old.picks, next.picks);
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
  return after.level === before.level + 1 && after.level <= 20 && oneSwap(old, next);
}
