import { tr } from "../i18n/locale";

// SRD 5.1 pp. 24–25; SRD 5.2.1 pp. 47, 49, 87–88.
// The Champion grant is distinct from Fighter 1 and from a style taken as an ASI.
import type { Character } from "../lib/types";
import { styleChoices } from "./featEligibility";

export interface FighterPicks { first?: string; champion?: string }
const firstTag = " (Fighting Style)";
const championTag = " (Champion Fighting Style)";
const isPick = (tag: string) => tag.endsWith(firstTag) || tag.endsWith(championTag);
const read = (tags: string[], suffix: string) => tags.find(t => t.endsWith(suffix))?.slice(0, -suffix.length);

export function fighterPicks(tags: string[] = []): FighterPicks {
  return { first: read(tags, firstTag), champion: read(tags, championTag) };
}

export function withFighterPicks(tags: string[], picks: FighterPicks & { retained?: string[] }) {
  // A rebuild can regenerate the entire feature list. Keep the original raw
  // grants when provenance is ambiguous rather than collapsing two to one.
  if (picks.retained) return [...tags.filter(f => !isPick(f)), ...picks.retained];
  return [...tags.filter(f => !isPick(f)), ...(picks.first ? [picks.first + firstTag] : []),
    ...(picks.champion ? [picks.champion + championTag] : [])];
}

export const hasChampionStyle = (id: string, level: number, subclass?: string) =>
  subclass === "Champion" && level >= (id === "5e-2014" ? 10 : 7);

type Source = { level: number; subclass?: string; features?: string[] };
export function fighterChoices(id: string, before: Source | undefined, level: number, subclass: string | undefined,
  allFeatures: string[], edits: FighterPicks, advancing: boolean) {
  const prior = before?.features ?? [];
  const previous = fighterPicks(prior);
  const oldChampion = !!before && hasChampionStyle(id, before.level, before.subclass);
  const champion = hasChampionStyle(id, level, subclass);
  // Before the builder supported Fighter 1, an unqualified high-level tag
  // could be the Champion grant. Never silently exchange or reassign it.
  const ambiguous = oldChampion && !!previous.first && !previous.champion;
  const keepFirst = ambiguous && !champion ? undefined : previous.first;
  const swap = advancing && id === "5e-2024" && !!keepFirst && !ambiguous;
  const first = keepFirst && !swap ? keepFirst : edits.first || keepFirst;
  const second = champion ? previous.champion ?? edits.champion : undefined;
  const blocked = [...allFeatures];
  // Remove only this track's old first pick. Other classes and ASIs still reserve theirs.
  const index = blocked.indexOf(keepFirst + firstTag);
  if (swap && index >= 0) blocked.splice(index, 1);
  if (ambiguous && !champion) {
    for (const tag of prior.filter(isPick)) {
      const dropped = blocked.indexOf(tag);
      if (dropped >= 0) blocked.splice(dropped, 1);
    }
  }
  const firstOptions = styleChoices(id, "Fighter", blocked).filter(s => s.name !== keepFirst);
  const secondOptions = styleChoices(id, "Fighter", blocked).filter(s => s.name !== first);
  const requireFirst = (!before || before.level === 0 || (ambiguous && !champion)) && firstOptions.length > 0;
  const requireSecond = champion && !oldChampion && secondOptions.length > 0;
  const multipleOld = prior.filter(t => t.endsWith(firstTag)).length > 1;
  const invalidFirst = first && first !== keepFirst && !firstOptions.some(o => o.name === first);
  const invalidSecond = second && second !== previous.champion && !secondOptions.some(o => o.name === second);
  const problem = (ambiguous && multipleOld && !!second) || invalidFirst || invalidSecond || (first && first === second) ? tr("Wähle unterschiedliche, verfügbare Kampfstile.", "Choose different fighting styles from the available options.")
    : requireFirst && !first ? tr("Wähle einen Kampfstil.", "Choose a Fighting Style.")
    : requireSecond && !second ? tr("Wähle den zusätzlichen Kampfstil des Champions.", "Choose the Champion’s additional Fighting Style.") : undefined;
  const changed = first !== previous.first || second !== previous.champion;
  const retained = !changed && multipleOld && champion ? prior.filter(isPick) : undefined;
  return { previous, retained, first, champion: second, changed, swap, keepFirst, requireFirst, requireSecond,
    firstOptions, secondOptions, problem, ambiguous, multipleOld, showChampion: champion };
}

function fighterTrack(c: Character): Source | undefined {
  const level = c.progression?.levels.Fighter ?? (c.className === "Fighter" ? c.level : 0);
  const track = c.className === "Fighter" ? c : c.progression?.secondary.Fighter;
  return track && level ? { level, subclass: track.subclass, features: track.features } : undefined;
}

/** Re-evaluate the edited track, accounting for grants on all the other tracks.
 * DM review may see older proposals that never recorded styles at all. */
export function checkFighterStyles(id: string, current: Character, after: Character, action: "advance" | "subclass" | "review") {
  const before = fighterTrack(current);
  const next = fighterTrack(after);
  if (!next) return;
  const old = before?.features ?? [];
  const tags = next.features ?? [];
  const invalid = () => new Error(tr("Prüfe die Kampfstile des Kämpfers.", "Check the Fighter’s fighting styles."));
  if (!Array.isArray(tags) || tags.some(t => typeof t !== "string")) throw invalid();
  const oldStyles = old.filter(isPick);
  const newStyles = tags.filter(isPick);
  const same = oldStyles.length === newStyles.length && oldStyles.every((t, i) => newStyles[i] === t);
  const target = after.progression?.last ?? after.className;
  if (action === "advance" && target !== "Fighter") {
    if (!same) throw invalid();
    return;
  }
  if (action === "review" && !oldStyles.length && !newStyles.length) return;
  const own = tags.filter(t => !isPick(t));
  const other = [...(after.className === "Fighter" ? [] : after.features ?? []),
    ...Object.entries(after.progression?.secondary ?? {}).flatMap(([name, path]) => name === "Fighter" ? [] : path.features)];
  const picks = fighterPicks(tags);
  const result = fighterChoices(id, before, next.level, next.subclass,
    [...other, ...own, ...oldStyles], picks, action === "advance" && !!before && next.level === before.level + 1);
  if (result.retained && !same) throw invalid();
  if (result.problem || result.first !== picks.first || result.champion !== picks.champion) throw invalid();
  if (!same && newStyles.length !== Number(!!picks.first) + Number(!!picks.champion)) throw invalid();
  for (const style of [picks.first, picks.champion]) {
    if (style && !styleChoices(id, "Fighter", [...other, ...own]).some(o => o.name === style)) throw invalid();
  }
}
