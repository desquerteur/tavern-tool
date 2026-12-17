import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";

// SRD 5.2.1, p. 87. The general feat marker remains countable by campaign
// policy; a separate per-class level tag owns the grant's three choices.
import { BACKGROUNDS, SKILLS } from "../data/srd";
import type { Character } from "../lib/types";
import { backgroundTool, classTools, HUMAN_TOOLS } from "./humanOrigin";
import type { RulesEngine } from "./types";

export const LESSON_SKILLED = "Lessons of the First Ones: Skilled";
export const LESSON_KIND = "Lessons Skilled";
const invocation = LESSON_SKILLED + " (Eldritch Invocation)";
const suffix = " (" + LESSON_KIND + ")";
const marker = "Skilled (Feat)";
const count = (tags: string[]) => tags.filter(t => t === marker).length;
const detail = (t: string) => /^Skilled \d+:/.test(t);
const eligible = (r: RulesEngine, cls: string, level: number) =>
  r.asiLevels(cls).includes(level) || r.epicBoonLevel(cls) === level;
export const skilledTag = (level: number, picks: string[]) => "Skilled " + level + ": " + picks.join(", ");
export const isSkill = (s: string) => Object.hasOwn(SKILLS, s);

function valid(picks: string[]) {
  return picks.length === 3 && new Set(picks).size === 3 && picks.every(s => isSkill(s) || HUMAN_TOOLS.includes(s));
}

export function skilledGrants(r: RulesEngine, cls: string, level: number, features: string[] = []) {
  const grants: { level: number; picks: string[]; tag: string }[] = [];
  if (r.id !== "5e-2024") return grants;
  const tags = features.filter(detail);
  if (tags.length > count(features)) return grants;
  for (const tag of tags) {
    const [, n, names] = /^Skilled (\d+): (.+)$/.exec(tag) ?? [];
    const at = Number(n);
    const picks = names?.split(", ") ?? [];
    if (!eligible(r, cls, at) || at > level || !valid(picks) || skilledTag(at, picks) !== tag
      || grants.some(g => g.level === at || g.picks.some(s => picks.includes(s)))) continue;
    grants.push({ level: at, picks, tag });
  }
  return grants;
}

// A rebuild can regenerate the entire feature list, or keep some old tags.
// Only a matching, still-attained class level can restore a structured grant.
export function retainedSkilled(r: RulesEngine, old: Character | undefined, cls: string, level: number, features: string[]) {
  if (r.id !== "5e-2024" || !old || old.className !== cls) return features;
  const grants = skilledGrants(r, cls, old.level, old.features);
  if (!grants.length) return features;
  const kept = grants.filter(g => g.level <= level);
  const oldBare = count(old.features) - grants.length;
  const bare = level >= old.level ? oldBare : 0;
  if (count(features) === kept.length + bare && features.filter(detail).length === kept.length
    && kept.every(g => features.includes(g.tag))) return features;
  return [...features.filter(t => t !== marker && !detail(t)), ...Array<string>(bare).fill(marker),
    ...kept.flatMap(g => [marker, g.tag])];
}

function tracks(c: Character) {
  return [{ name: c.className, level: c.progression?.levels[c.className] ?? c.level, tags: c.features ?? [] },
    ...Object.entries(c.progression?.secondary ?? {}).map(([name, row]) =>
      ({ name, level: c.progression!.levels[name], tags: row.features }))];
}

function baseTraining(r: RulesEngine, c: Character) {
  const paths = Object.values(c.progression?.secondary ?? {});
  const human = r.id === "5e-2024" && c.species === "Human" && c.humanOriginFeat?.feat === "Skilled"
    ? c.humanOriginFeat : undefined;
  const skills = [...(c.skillProficiencies ?? []), ...(human?.skills ?? []), ...paths.flatMap(p => p.skill ? [p.skill] : [])];
  const tools = [...(human?.tools ?? []), ...paths.flatMap(p => p.instrument ? [p.instrument] : [])];
  if (r.id === "5e-2024") {
    tools.push(...classTools(c.className));
    if (c.progression?.secondary.Rogue) tools.push("Thieves’ Tools");
    const fixed = backgroundTool(c.background);
    if (fixed) tools.push(fixed);
  }
  return { skills, tools };
}

// Do not infer picks from old bare invocation markers or from inventory.
function lessonPicks(r: RulesEngine, row: ReturnType<typeof tracks>[number]) {
  if (r.id !== "5e-2024" || row.name !== "Warlock" || row.level < 2
    || row.tags.filter(t => t === invocation).length !== 1) return [];
  const picks = row.tags.filter(t => t.endsWith(suffix)).map(t => t.slice(0, -suffix.length));
  return valid(picks) ? picks : [];
}

export function skilledTraining(r: RulesEngine, c: Character, includeLessons = true) {
  const { skills, tools } = baseTraining(r, c);
  for (const row of tracks(c)) {
    const { name, level, tags } = row;
    if (includeLessons) {
      for (const pick of lessonPicks(r, row)) (isSkill(pick) ? skills : tools).push(pick);
    }
    for (const g of skilledGrants(r, name, level, tags)) {
      for (const pick of g.picks) (isSkill(pick) ? skills : tools).push(pick);
    }
  }
  return { skills: [...new Set(skills)], tools: [...new Set(tools)] };
}

export function skilledOptions(r: RulesEngine, c: Character) {
  const { skills, tools } = skilledTraining(r, c);
  return availableTraining(c.background, [...skills, ...tools]);
}

export function availableTraining(background: string, taken: readonly string[]) {
  const bg = BACKGROUNDS.find(b => b.name === background);
  return { skills: Object.keys(SKILLS).filter(s => !taken.includes(s) && !bg?.skills.includes(s)),
    tools: HUMAN_TOOLS.filter(t => !taken.includes(t) && t !== backgroundTool(background)) };
}

// Exclude only the grant being edited, not another class's or Versatile's copy.
export function lessonInput(r: RulesEngine, c: Character, extra: string[] = []) {
  const { skills, tools } = skilledTraining(r, c, false);
  const trainingOptions = availableTraining(c.background, [...skills, ...tools, ...extra]);
  const expertise = [c, ...Object.values(c.progression?.secondary ?? {})].flatMap(t => t.expertise ?? []);
  const lost = tracks(c).flatMap(t => lessonPicks(r, t))
    .filter(p => expertise.includes(p) && !skills.includes(p) && !extra.includes(p));
  const trainingLock = lost.length ? tr("Expertise benötigt diese Übung: ", "Expertise requires this proficiency: ") + lost.map(name => term(name, r.id)).join(", ") : undefined;
  return { trainingOptions, trainingLock };
}

export function validSkilled(picks: string[], options: ReturnType<typeof skilledOptions>) {
  return valid(picks) && picks.every(p => options.skills.includes(p) || options.tools.includes(p));
}

export function checkSkilled(r: RulesEngine, current: Character, after: Character, action: "advance" | "subclass" | "review") {
  if (r.id !== "5e-2024") return;
  const fail = () => new Error(tr("Prüfe die drei Übungen für „Begabt“ und die zugehörige Klassenstufe.", "Check the three proficiencies for Skilled and the corresponding class level."));
  const old = tracks(current);
  const target = after.progression?.last ?? after.className;
  for (const { name, level, tags } of tracks(after)) {
    if (!Array.isArray(tags) || tags.some(t => typeof t !== "string")) throw fail();
    const before = old.find(t => t.name === name);
    const prior = before?.tags ?? [];
    const owned = (t: string) => t === invocation || t.endsWith(suffix);
    const lesson = tags.filter(owned);
    const saved = prior.filter(owned);
    const same = saved.length === lesson.length && saved.every((t, i) => t === lesson[i]);
    if (lesson.length || saved.length) {
      if (name !== "Warlock" || action === "subclass" || (action === "advance" && target !== name)) {
        if (!same) throw fail();
      } else {
        const picks = lessonPicks(r, { name, level, tags });
        const bare = same && saved.length === 1 && saved[0] === invocation;
        if (lesson.length && !bare && (!same || action === "review")
          && !validSkilled(picks, lessonInput(r, after).trainingOptions)) throw fail();
        if (action === "advance" && lesson.length && saved.length > 1 && !same) throw fail();
        const trained = skilledTraining(r, after).skills;
        const priorTraining = before ? lessonPicks(r, before) : [];
        const expertise = [after, ...Object.values(after.progression?.secondary ?? {})].flatMap(t => t.expertise ?? []);
        if (priorTraining.some(s => expertise.includes(s) && !trained.includes(s))) {
          throw new Error(tr("Der Tausch würde eine für Expertise benötigte Übung entfernen.", "This swap would remove a proficiency required for Expertise."));
        }
      }
    }
    const details = tags.filter(detail);
    const previous = prior.filter(detail);
    const delta = count(tags) - count(prior);
    if (action === "review") {
      const retained = retainedSkilled(r, current, name, level, prior);
      const expected = retained.filter(detail);
      if (details.length !== expected.length || details.some((tag, i) => tag !== expected[i])
        || count(tags) < details.length || count(tags) > count(retained)) throw fail();
      // A stale request may change only Expertise, or omit it during a rebuild.
      // Neither can award double proficiency after losing the qualifying skill.
      const trained = skilledTraining(r, after).skills;
      const wasTrained = skilledTraining(r, current).skills;
      if (after.expertise?.some(s => !trained.includes(s)
        && (!current.expertise?.includes(s) || wasTrained.includes(s)))) throw fail();
      if (details.length) {
        const { skills, tools } = baseTraining(r, after);
        const bg = BACKGROUNDS.find(b => b.name === after.background);
        const taken = new Set([...skills, ...tools, ...(bg?.skills ?? [])]);
        if (skilledGrants(r, name, level, tags).some(g => g.picks.some(p => taken.has(p)))) throw fail();
      }
      continue;
    }
    if (previous.some((tag, i) => tag !== details[i])) throw fail();
    if (delta === 0 && details.length === previous.length) continue;
    if (action !== "advance" || name !== target || !before || before.level + 1 !== level || delta !== 1
      || details.length !== previous.length + 1) throw fail();
    const added = skilledGrants(r, name, level, tags).find(g => g.level === level);
    if (!added || added.tag !== details.at(-1) || !validSkilled(added.picks, skilledOptions(r, current))) throw fail();
  }
}
