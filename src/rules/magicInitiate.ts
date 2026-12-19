import { tr } from "../i18n/locale";
import { SPELLS } from "../data/spells";
import { getRuleset } from "./index";
import { rules2024 } from "./2024";
import { classLevels } from "./multiclass";
import type { Character } from "../lib/types";

export const HUMAN_INITIATE = "Versatile: Magic Initiate";
export const MAGIC_INITIATE = "Magic Initiate";
export const INITIATE_ABILITIES = ["int", "wis", "cha"] as const;
export const INITIATE_LISTS = ["Cleric", "Druid", "Wizard"] as const;
export const INITIATE_FEAT = MAGIC_INITIATE + " (Feat)";
export const INITIATE_LESSON = "Lessons of the First Ones: Magic Initiate (Eldritch Invocation)";
export type InitiateList = typeof INITIATE_LISTS[number];
export type InitiateSource = "feat" | "human" | InitiateList;
// A positive level identifies the ASI on that class track; zero identifies Lessons.
export type LaterInitiates = Partial<Record<InitiateList, { className: string; level: number; picks: MagicInitiate }>>;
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
  return !!list && INITIATE_LISTS.includes(list) && !!choice && !!choice.ability && INITIATE_ABILITIES.includes(choice.ability)
    && !!choice.cantrip1 && !!choice.cantrip2 && choice.cantrip1 !== choice.cantrip2
    && initiateOptions(list, 0).includes(choice.cantrip1) && initiateOptions(list, 0).includes(choice.cantrip2)
    && !!choice.spell && initiateOptions(list, 1).includes(choice.spell);
}

function originSources(c: Pick<Character, "background" | "species" | "ruleset" | "humanOriginFeat" | "magicInitiate">) {
  const sources = [];
  const background = initiateList(c);
  if (background && validInitiate(background, c.magicInitiate)) {
    sources.push({ source: "feat" as const, key: MAGIC_INITIATE, list: background, picks: c.magicInitiate });
  }
  const h = c.humanOriginFeat;
  if (getRuleset(c) === "5e-2024" && c.species === "Human" && h?.feat === MAGIC_INITIATE
    && INITIATE_LISTS.includes(h.list) && h.list !== background && validInitiate(h.list, h.picks)) {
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
  const old = originSources(before).find(g => g.source === "human");
  const next = originSources(after).find(g => g.source === "human");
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

const invalid = () => new Error(tr("Prüfe die Zauberliste, die Klassenstufe und die Auswahl für „Eingeweihter der Magie“.", "Check the spell list, class level and choices for Magic Initiate."));
const revised = (c: Character) => c.ruleset === undefined || c.ruleset === "5e-2024";
function markers(c: Character | undefined, name: string, marker: string) {
  const tags = name === c?.className ? c.features : c?.progression?.secondary[name]?.features;
  return tags?.filter(t => t === marker).length ?? 0;
}

type Grant = { list: InitiateList; className: string; level: number; picks: MagicInitiate };

// Never infer spells from an old bare tag. Resolve every structured grant against its
// owner, not the character's total level or a pooled list of multiclass features.
function laterGrants(c: Character): Grant[] {
  const map = c.laterInitiates;
  if (map === undefined) return [];
  if (!map || typeof map !== "object" || Array.isArray(map)) throw invalid();
  const keys = Object.keys(map);
  if (!keys.length) return [];
  if (!revised(c) || keys.some(k => !INITIATE_LISTS.some(list => list === k))) throw invalid();
  const tracks = classLevels(c);
  const human = c.species === "Human" && c.humanOriginFeat?.feat === MAGIC_INITIATE ? c.humanOriginFeat.list : undefined;
  const grants: Grant[] = [];
  for (const list of INITIATE_LISTS) {
    if (!Object.hasOwn(map, list)) continue;
    const g = map[list];
    if (!g || Object.keys(g).length !== 3 || !validInitiate(list, g.picks) || Object.keys(g.picks).length !== 4
      || list === initiateList(c) || list === human) throw invalid();
    const { className, level, picks } = g;
    const track = tracks.find(t => t.className === className);
    const sameClass = grants.filter(t => t.className === className);
    if (!track || level > track.level || sameClass.some(t => t.level === level)) throw invalid();
    if (level === 0) {
      if (className !== "Warlock" || track.level < 2 || markers(c, className, INITIATE_LESSON) !== 1) throw invalid();
    } else if ((!rules2024.asiLevels(className).includes(level) && rules2024.epicBoonLevel(className) !== level)
      || markers(c, className, INITIATE_FEAT) <= sameClass.filter(t => t.level > 0).length) throw invalid();
    grants.push({ list, className, level, picks });
  }
  return grants;
}

// Invalid imported data must not prevent rendering the builder or the sheet.
// Writes use the throwing validator directly, never this read-only fallback.
function readableGrants(c: Character) {
  try { return laterGrants(c); }
  catch { return []; }
}

export function initiateSources(c: Character | (Parameters<typeof originSources>[0] & { laterInitiates?: never })) {
  const sources: { source: InitiateSource; list: InitiateList; key: string; picks: MagicInitiate }[] = originSources(c);
  if (c.laterInitiates) for (const { list, picks } of readableGrants(c)) {
    sources.push({ source: list, key: MAGIC_INITIATE + ": " + list, list, picks });
  }
  return sources;
}

/** A single-class builder may regenerate the feature array, but cannot re-pick an earned ASI. */
export function retainedInitiates(old: Character | undefined, className: string, level: number): LaterInitiates {
  const kept: LaterInitiates = {};
  if (old) for (const g of readableGrants(old)) {
    if (g.className === className && g.level > 0 && g.level <= level) {
      kept[g.list] = { className, level: g.level, picks: g.picks };
    }
  }
  return kept;
}

export function checkLaterInitiates(before: Character | undefined, after: Character, action: "advance" | "review") {
  const old = before ? laterGrants(before) : [];
  const next = laterGrants(after);
  if (!revised(after)) {
    if (action === "advance" && old.length) throw invalid();
    return;
  }
  const advancing = action === "advance";
  const target = after.progression?.last ?? after.className;
  const gained = advancing && before && after.level === before.level + 1 && after.level <= 20;
  const priorLevel = (name: string) => before?.progression?.levels[name] ?? (name === before?.className ? before.level : 0);
  const currentLevel = (name: string) => after.progression?.levels[name] ?? (name === after.className ? after.level : 0);
  const earned = (name: string) => gained && target === name && currentLevel(name) === priorLevel(name) + 1;

  const lessons = markers(after, "Warlock", INITIATE_LESSON);
  const previous = markers(before, "Warlock", INITIATE_LESSON);
  if (lessons !== previous) {
    if (advancing && !earned("Warlock")) throw invalid();
    if (lessons && !next.some(g => g.level === 0)) throw invalid();
  }
  for (const g of old) {
    if (g.level === 0 ? !lessons : !advancing && currentLevel(g.className) < g.level) continue;
    const retained = next.find(t => t.list === g.list && t.className === g.className && t.level === g.level);
    if (!retained || (!sameInitiate(g.picks, retained.picks) && !(gained && oneSwap(g.picks, retained.picks)))) throw invalid();
  }
  const added = next.filter(g => !old.some(t => t.className === g.className && t.level === g.level));
  for (const g of added) {
    if (g.level === 0) {
      // Allow completing an inert old invocation on a Warlock step or in the builder.
      if (advancing && !earned("Warlock")) throw invalid();
    } else if (!earned(g.className) || currentLevel(g.className) !== g.level || old.some(t => t.list === g.list)) throw invalid();
  }
  for (const name of after.progression?.order ?? [after.className]) {
    const delta = markers(after, name, INITIATE_FEAT) - markers(before, name, INITIATE_FEAT);
    const count = added.filter(g => g.className === name && g.level > 0).length;
    if (advancing ? delta !== count : delta > 0) throw invalid();
  }
}
