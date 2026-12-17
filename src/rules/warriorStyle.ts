import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";

// SRD 5.2.1: Paladin and Ranger, level 2. Like Fighter styles and Metamagic,
// these choices travel with the class's features, never the prepared spell list.
import { STYLE_ALTERNATIVES } from "../data/feats";
import { SPELLS } from "../data/spells";
import type { Character } from "../lib/types";
import { ownsChoice, styleChoices } from "./featEligibility";

type Track = Pick<Character, "className" | "level" | "features">;
export interface WarriorDraft { style?: string; picks?: string[] }
const suffix = " (Fighting Style)";
const isStyle = (tag: string) => tag.endsWith(suffix);
const isCantrip = (tag: string) => tag.endsWith(" (Blessed Warrior)") || tag.endsWith(" (Druidic Warrior)");
const isGrant = (tag: string) => isStyle(tag) || isCantrip(tag);
const listFor = (cls: string) => cls === "Paladin" ? "Cleric" : "Druid";
const eligible = (id: string, cls: string, level: number) =>
  id === "5e-2024" && (cls === "Paladin" || cls === "Ranger") && level >= 2;

function read(tags: string[], cls: string) {
  const style = tags.find(isStyle)?.slice(0, -suffix.length);
  const marker = " (" + STYLE_ALTERNATIVES[cls].name + ")";
  const picks = tags.filter(t => t.endsWith(marker)).map(t => t.slice(0, -marker.length));
  return { style, picks };
}

function valid(pool: readonly string[], picks: string[]) {
  return picks.length === 2 && picks[0] !== picks[1] && picks.every(p => pool.includes(p));
}

export function warriorCantrips(id: string, track: Track): string[] {
  const { className, level, features = [] } = track;
  if (!eligible(id, className, level) || !Array.isArray(features) || features.some(t => typeof t !== "string")) return [];
  const { style, picks } = read(features, className);
  return style === STYLE_ALTERNATIVES[className].name && features.filter(isGrant).length === 3
    && valid(SPELLS[listFor(className)][0], picks) ? picks : [];
}

export function warriorStyle(id: string, cls: string, level: number, before: Track | undefined,
  allFeatures: string[], draft: WarriorDraft, advancing: boolean) {
  if (!eligible(id, cls, level)) return;
  const prior = before?.className === cls && before.level >= 2 ? before : undefined;
  const tags = prior?.features ?? [];
  const previous = read(tags, cls);
  const options = styleChoices(id, cls, allFeatures);
  const style = previous.style ?? draft.style;
  const active = style === STYLE_ALTERNATIVES[cls].name;
  const list = listFor(cls);
  const pool = SPELLS[list][0];
  const saved = prior ? warriorCantrips(id, prior) : [];
  const swap = !!prior && !!saved.length && advancing && level === prior.level + 1;
  const picks = active ? draft.picks ?? saved : [];
  const removed = saved.filter(p => !picks.includes(p));
  const added = picks.filter(p => !saved.includes(p));
  const changed = style !== previous.style || !!added.length || !!removed.length;
  // Existing sheets with an unrecorded style or an empty grant can defer backfill.
  const optional = !!prior && !saved.length && (!previous.style || active);
  const problem = !prior && !style ? tr("Wähle einen Kampfstil.", "Choose a Fighting Style.")
    : style && !previous.style && !options.some(o => o.name === style) ? tr("Dieser Kampfstil ist schon vergeben.", "This Fighting Style is already taken.")
    : active && (!optional || changed) && !valid(pool, picks) ? tr("Wähle zwei verschiedene Zaubertricks aus der Zauberliste: ", "Choose two different cantrips from the spell list: ") + term(list) + "."
    : saved.length && changed && (!swap || removed.length !== 1) ? tr("Du kannst nur einen Zaubertrick dieser Klasse ersetzen.", "You can replace only one cantrip from this class.")
    : undefined;
  const summary = !style ? "" : removed.length === 1 && added.length === 1
    ? style + ": " + removed[0] + " → " + added[0] : [style, ...picks].join(" · ");
  return { cls, previous, options, style, list, pool, active, saved, picks, swap, optional, changed, problem, summary,
    tags: changed ? [...(style ? [style + suffix] : []), ...picks.map(p => p + " (" + style + ")")] : tags.filter(isGrant) };
}

export function withWarriorStyle(tags: string[], model: NonNullable<ReturnType<typeof warriorStyle>>) {
  return [...tags.filter(t => !isGrant(t)), ...model.tags];
}

function track(c: Character, className: string) {
  const level = c.progression?.levels[className] ?? (c.className === className ? c.level : 0);
  const row = className === c.className ? c : c.progression?.secondary[className];
  return row && level ? { className, level, features: row.features ?? [] } : undefined;
}

function countGrants(c: Character, name: string) {
  return [c, ...Object.values(c.progression?.secondary ?? {})]
    .reduce((n, row) => n + (row.features ?? []).filter(tag => ownsChoice([tag], name)).length, 0);
}

// Check against the transaction snapshot, including other classes' styles and ASI feats.
export function checkWarriorStyle(id: string, current: Character, after: Character, action: "advance" | "subclass" | "review") {
  if (id !== "5e-2024") return;
  for (const cls of ["Paladin", "Ranger"]) {
    const next = track(after, cls);
    if (!next) continue;
    const before = track(current, cls);
    const invalid = () => new Error(tr("Prüfe den Kampfstil und die Zaubertricks: ", "Check the Fighting Style and cantrips: ") + term(cls) + ".");
    if (!Array.isArray(next.features) || next.features.some(t => typeof t !== "string")) throw invalid();
    const old = before?.features.filter(isGrant) ?? [];
    const tags = next.features.filter(isGrant);
    // A new ASI, Champion choice or secondary class can conflict even when this
    // track is untouched. Leave existing duplicates alone on unrelated edits.
    for (const tag of tags.filter(isStyle)) {
      const name = tag.slice(0, -suffix.length);
      const n = countGrants(after, name);
      if (n > 1 && n > countGrants(current, name)) throw invalid();
    }
    const same = old.length === tags.length && old.every((t, i) => t === tags[i]);
    if (action === "subclass" || (action === "advance" && (after.progression?.last ?? after.className) !== cls)) {
      if (!same) throw invalid();
      continue;
    }
    if (next.level < 2) {
      if (tags.length && !same) throw invalid();
      continue;
    }
    if (same && (before && before.level >= 2 || action === "review" && !tags.length)) continue;
    const other = [...(cls === after.className ? [] : after.features ?? []),
      ...Object.entries(after.progression?.secondary ?? {}).flatMap(([name, path]) => name === cls ? [] : path.features),
      ...next.features.filter(t => !isGrant(t))];
    const model = warriorStyle(id, cls, next.level, before, other, read(next.features, cls), action === "advance");
    if (!model || model.problem || tags.length !== model.tags.length || tags.some((tag, i) => tag !== model.tags[i])) throw invalid();
  }
}
