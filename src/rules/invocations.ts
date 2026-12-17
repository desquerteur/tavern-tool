import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { spellName } from "../i18n/reference";

// SRD 5.1 pp. 46–50 and SRD 5.2.1 pp. 70–75, 87 (Wizards of the Coast, CC BY 4.0).
// Only class-local feature tags are persisted, including on secondary Warlock tracks.
import type { RulesEngine } from "./types";
import type { Character } from "../lib/types";
import { availableTraining, LESSON_KIND, LESSON_SKILLED, lessonInput, validSkilled } from "./skilled";
import { warriorCantrips } from "./warriorStyle";
import { projectClass } from "./multiclass";
import { subclassSpellBenefits } from "./subclassSpells";
import { INITIATE_LISTS, initiateList, validInitiate } from "./magicInitiate";
import { invocationCount } from "../data/feats";

export interface InvocationDraft { training?: string[]; picks: string[]; boon?: string; cantrips: string[]; rituals: string[] }
export interface InvocationInput {
  rules: RulesEngine;
  level: number;
  spells: readonly string[];
  previous?: readonly string[];
  background?: string;
  otherFeatures?: readonly string[];
  otherPrepared?: readonly string[];
  trainingOptions?: ReturnType<typeof availableTraining>;
  trainingLock?: string;
  noInitiateList?: boolean;
  allowBareTraining?: boolean;
}
export const BOONS = ["Pact of the Blade", "Pact of the Chain", "Pact of the Tome"];
const [blade, chain, tome] = BOONS;
const book = "Book of Ancient Secrets";
const lessons = "Lessons of the First Ones";
const blast = ["Agonizing Blast", "Eldritch Spear", "Repelling Blast"];
const tag = "Eldritch Invocation";
const kinds = [tag, "Pact Boon", "Tome Cantrip", "Tome Ritual", LESSON_KIND];
const read = (features: readonly string[], kind: string) => features.filter(f => f.endsWith(" (" + kind + ")"))
  .map(f => f.slice(0, -kind.length - 3));
export function invocationDraft(features: readonly string[]): InvocationDraft {
  const training = read(features, LESSON_KIND);
  return { ...(training.length && { training }), picks: read(features, tag), boon: read(features, kinds[1])[0],
    cantrips: read(features, kinds[2]), rituals: read(features, kinds[3]) };
}

export function withInvocations(features: readonly string[], draft: InvocationDraft): string[] {
  const keep = features.filter(f => !kinds.some(k => f.endsWith(" (" + k + ")")));
  const values = [draft.picks, draft.boon ? [draft.boon] : [], draft.cantrips, draft.rituals,
    draft.picks.includes(LESSON_SKILLED) ? draft.training ?? [] : []];
  return [...keep, ...values.flatMap((list, i) => list.map(v => v + " (" + kinds[i] + ")"))];
}
export function invocationGrants(features: readonly string[]): string[] {
  const draft = invocationDraft(features);
  return draft.boon === tome || draft.picks.includes(tome) ? draft.cantrips : [];
}
export const invocationName = (pick: string) => pick.split(": ")[0];
export function invocationCountFor(rules: RulesEngine, level: number) {
  if (rules.id === "5e-2024") return invocationCount(level);
  return [2, 2, 5, 7, 9, 12, 15, 18].filter(n => n <= level).length;
}

const tier = (level: number, ...names: string[]) => names.map(name => ({ name, level }));
const old = [
  ...tier(2, "Armor of Shadows", "Beast Speech", "Beguiling Influence", "Devil’s Sight", "Eldritch Sight",
    "Eyes of the Rune Keeper", "Fiendish Vigor", "Gaze of Two Minds", "Mask of Many Faces", "Misty Visions",
    "Thief of Five Fates", ...blast),
  ...tier(3, book, "Voice of the Chain Master"),
  ...tier(5, "Mire the Mind", "One with Shadows", "Sign of Ill Omen", "Thirsting Blade"),
  ...tier(7, "Bewitching Whispers", "Dreadful Word", "Sculptor of Flesh"),
  ...tier(9, "Ascendant Step", "Minions of Chaos", "Otherworldly Leap", "Whispers of the Grave"),
  ...tier(12, "Lifedrinker"),
  ...tier(15, "Master of Myriad Forms", "Visions of Distant Realms", "Witch Sight", "Chains of Carceri"),
];
const revised = [
  ...tier(1, "Armor of Shadows", "Eldritch Mind", ...BOONS),
  ...tier(2, "Devil’s Sight", "Fiendish Vigor", "Mask of Many Faces", "Misty Visions", "Otherworldly Leap", ...blast, lessons),
  ...tier(5, "Ascendant Step", "Gaze of Two Minds", "Gift of the Depths", "Master of Myriad Forms", "One with Shadows",
    "Eldritch Smite", "Thirsting Blade", "Investment of the Chain Master"),
  ...tier(7, "Whispers of the Grave"),
  ...tier(9, "Visions of Distant Realms", "Gift of the Protectors", "Lifedrinker"),
  ...tier(12, "Devouring Blade"), ...tier(15, "Witch Sight"),
];
const requires = new Map([
  [book, tome], ["Voice of the Chain Master", chain], ["Chains of Carceri", chain],
  ["Eldritch Smite", blade], ["Lifedrinker", blade], ["Thirsting Blade", blade], ["Devouring Blade", "Thirsting Blade"],
  ["Investment of the Chain Master", chain], ["Gift of the Protectors", tome],
]);

export function canReplaceInvocation(input: InvocationInput, pick: string) {
  const { picks } = invocationDraft(input.previous ?? []);
  if (pick === LESSON_SKILLED && input.trainingLock) return false;
  return picks.includes(pick) && (input.rules.id === "5e-2014" || !picks.some(p => requires.get(p) === pick));
}

/** A Wizard's unprepared book entries don't exclude a 2024 Tome ritual. */
export function otherPreparedForTome(rules: RulesEngine, root: Character): string[] {
  if (rules.id === "5e-2014") return [];
  const found = new Set<string>();
  const add = (names: Iterable<string>) => { for (const n of names) found.add(n); };
  if (root.humanOriginFeat?.feat === "Magic Initiate") {
    const { cantrip1, cantrip2, spell } = root.humanOriginFeat.picks;
    add([cantrip1, cantrip2, spell]);
  }
  for (const list of INITIATE_LISTS) {
    const grant = root.laterInitiates?.[list];
    if (!validInitiate(list, grant?.picks) || !grant) continue;
    const { cantrip1, cantrip2, spell } = grant.picks;
    add([cantrip1, cantrip2, spell]);
  }
  if (validInitiate(initiateList(root), root.magicInitiate)) {
    const { cantrip1, cantrip2, spell } = root.magicInitiate;
    add([cantrip1, cantrip2, spell]);
  }
  for (const name of root.progression?.order ?? [root.className]) {
    if (name === "Warlock") continue;
    const c = root.progression ? projectClass(root, name) : root;
    const spells = c.spells ?? [];
    add(spells.filter(s => rules.getSpell(s)?.level === 0));
    add(name === "Wizard" && c.preparedSpells ? c.preparedSpells : spells);
    add(c.loreSpells ?? []);
    add(warriorCantrips(rules.id, c));
    add(subclassSpellBenefits(rules, name, c.level, c.subclass, c.landTerrain, c.landBonusCantrip).prepared);
  }
  return [...found];
}

export function tomeChoices(input: InvocationInput, draft: InvocationDraft) {
  const legacy = input.rules.id === "5e-2014";
  const active = legacy ? draft.boon === tome : draft.picks.includes(tome);
  const known = new Set([...input.spells, ...(!legacy ? input.otherPrepared ?? [] : [])]);
  const names = (level: number) => input.rules.spells.filter(s => s.level === level && (!level || s.ritual)
    && (!known.has(s.name) || (legacy && level === 1))).map(s => s.name).sort();
  return { cantrips: names(0), rituals: names(1), cantripCount: active ? 3 : 0,
    ritualCount: active && (!legacy || draft.picks.includes(book)) ? 2 : 0 };
}

// Use spell text, not heuristic roll metadata (e.g. True Strike uses a weapon attack,
// Vicious Mockery requires a save, and Guidance and Resistance don't deal damage).
const attacks = ["Chill Touch", "Eldritch Blast", "Fire Bolt", "Poison Spray", "Produce Flame", "Ray of Frost",
  "Shocking Grasp", "Sorcerous Burst", "Starry Wisp", "True Strike"];
const damage = [...attacks, "Acid Splash", "Sacred Flame", "Vicious Mockery"];
const origins = ["Alert", "Magic Initiate", "Savage Attacker", "Skilled"];

// Recognize the vocabulary independently of what the character currently qualifies for.
// A legacy abbreviation stays inert; losing a real cantrip must still invalidate its target.
export function canonicalInvocation(rules: RulesEngine, pick: string) {
  const name = invocationName(pick);
  if (rules.id === "5e-2014") return old.some(o => o.name === pick);
  if (!blast.includes(name) && name !== lessons) return revised.some(o => o.name === pick);
  const target = pick.slice(name.length + 2);
  if (name === lessons) return origins.includes(target);
  return damage.includes(target) && (name !== "Repelling Blast" || attacks.includes(target))
    && (name !== "Eldritch Spear" || parseInt(rules.getSpell(target)?.range ?? "", 10) >= 10);
}
function targetsFor(name: string, input: InvocationInput, draft: InvocationDraft) {
  if (name === lessons) {
    const origin = input.rules.getBackground(input.background ?? "")?.feat;
    const feats = read(input.otherFeatures ?? [], "Feat");
    return origins.filter(f =>
      f === "Magic Initiate" ? !input.noInitiateList : f === "Skilled" || (origin !== f && !feats.includes(f)));
  }
  if (!blast.includes(name)) return undefined;
  const spells = input.spells.filter(s => input.rules.getSpell(s)?.classes.includes("Warlock"));
  if (draft.picks.includes(tome)) spells.push(...draft.cantrips);
  return [...new Set(spells)].filter(s => damage.includes(s)
    && (name !== "Repelling Blast" || attacks.includes(s))
    && (name !== "Eldritch Spear" || parseInt(input.rules.getSpell(s)?.range ?? "", 10) >= 10)).sort();
}
export function invocationOptions(input: InvocationInput, draft: InvocationDraft) {
  const legacy = input.rules.id === "5e-2014";
  return (legacy ? old : revised).map(({ name, level }) => {
    const prerequisite = requires.get(name);
    const targets = legacy ? undefined : targetsFor(name, input, draft);
    const reason = input.level < level ? tr("Ab Hexenmeisterstufe ", "Requires Warlock level ") + level
      : prerequisite && !(legacy ? draft.boon === prerequisite : draft.picks.includes(prerequisite)) ? tr("Erfordert ", "Requires ") + term(prerequisite, input.rules.id)
      : legacy && blast.includes(name) && !input.spells.includes("Eldritch Blast")
        && !(draft.boon === tome && draft.cantrips.includes("Eldritch Blast")) ? tr("Erfordert ", "Requires ") + spellName("Eldritch Blast", input.rules.id)
      : targets?.length === 0 ? tr("Noch kein passendes Ziel", "No suitable target yet") : undefined;
    return { name, level, targets, reason };
  }).sort((a, b) => a.name.localeCompare(b.name, "en"));
}

/** Sheet benefits only for the selected Warlock track. A separate Magic Initiate
 * or another class's copy of the same spell never inherits the invocation. */
export function invocationEffects(rules: RulesEngine, warlock: Pick<Character, "level" | "features" | "className">) {
  const legacy = rules.id === "5e-2014";
  const features = warlock.className === "Warlock" ? warlock.features ?? [] : [];
  const draft = invocationDraft(features);
  const known = (name: string) => draft.picks.includes(name) && canonicalInvocation(rules, name);
  const has = (name: string, spell: string) => legacy
    ? spell === "Eldritch Blast" && known(name) : known(name + ": " + spell);
  const cantrips = invocationGrants(features);
  const rituals = (legacy ? draft.boon === tome && known(book) : known(tome)) ? draft.rituals : [];
  const familiar = legacy ? draft.boon === chain : known(chain);
  return {
    cantrips, rituals, familiar, alert: !legacy && known(lessons + ": Alert"),
    skills: legacy && known("Beguiling Influence") ? ["Deception", "Persuasion"] : [],
    range(name: string, base: string) {
      const ft = parseInt(base, 10);
      if (!has("Eldritch Spear", name) || !(ft >= 10)) return base;
      return (legacy ? 300 : ft + 30 * warlock.level) + " feet";
    },
    bonus(name: string, cha: number) { return has("Agonizing Blast", name) ? (legacy ? cha : Math.max(0, cha)) : 0; },
    repelling(name: string) { return has("Repelling Blast", name); },
  };
}

/** Validate the resulting class from the reviewed patch, not a stale chooser.
 * A non-Warlock level must not force a migration of older free text. */
export function checkInvocationAdvance(rules: RulesEngine, current: Character, patch: Partial<Character>) {
  if (patch.level === undefined || (patch.progression?.last ?? current.className) !== "Warlock") return;
  const after = { ...current, ...patch };
  const path = after.progression ? projectClass(after, "Warlock") : after;
  const previous = current.className === "Warlock" ? current.features : current.progression?.secondary.Warlock?.features;
  const otherFeatures = [...(after.features ?? []), ...Object.values(after.progression?.secondary ?? {}).flatMap(t => t.features)];
  if (after.humanOriginFeat) otherFeatures.push(after.humanOriginFeat.feat + " (Feat)");
  const { trainingOptions } = lessonInput(rules, after);
  const { trainingLock } = lessonInput(rules, current);
  const issue = invocationProblem({ rules, level: path.level, spells: path.spells ?? [], previous, trainingOptions, trainingLock,
    background: after.background, otherFeatures, otherPrepared: otherPreparedForTome(rules, after) },
    invocationDraft(path.features ?? []));
  if (issue) throw new Error(issue);
}

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every(s => b.includes(s));
export function lessonProblem(input: InvocationInput, draft: InvocationDraft): string | undefined {
  const prior = invocationDraft(input.previous ?? []);
  const picks = draft.training ?? [];
  if (input.rules.id !== "5e-2024" || !draft.picks.includes(LESSON_SKILLED)) {
    if (picks.length) return tr("Diese Übungen erfordern „Lektionen der Ältesten“.", "These proficiencies require Lessons of the First Ones.");
    if (prior.picks.includes(LESSON_SKILLED)) return input.trainingLock;
    return;
  }
  if (input.level < 2) return tr("„Lektionen der Ältesten“ erfordert Hexenmeisterstufe 2.", "Lessons of the First Ones requires Warlock level 2.");
  if (prior.picks.includes(LESSON_SKILLED) && prior.training?.length) {
    if (prior.training.length !== picks.length || prior.training.some((p, i) => p !== picks[i])) {
      return tr("Behalte die bisherigen Übungen aus „Lektionen der Ältesten“.", "Keep your existing proficiencies from Lessons of the First Ones.");
    }
    // A later track may independently grant a previously chosen tool (Rogue).
    // An unchanged set is not a new selection and must not strand that character.
    return;
  } else if (!picks.length && (input.allowBareTraining || prior.picks.includes(LESSON_SKILLED))) return;
  if (!validSkilled(picks, input.trainingOptions ?? availableTraining(input.background ?? "", []))) {
    return tr("Wähle für „Lektionen der Ältesten“ drei verschiedene Fertigkeiten oder Werkzeuge, die du noch nicht beherrschst.", "For Lessons of the First Ones, choose three different skills or tools you are not already proficient in.");
  }
}

export function invocationProblem(input: InvocationInput, draft: InvocationDraft): string | undefined {
  const prior = invocationDraft(input.previous ?? []);
  const legacy = input.rules.id === "5e-2014";
  const boon = legacy && input.level >= 3;
  if (boon ? !draft.boon || !BOONS.includes(draft.boon) : !!draft.boon) return tr("Prüfe deine Wahl für „Segen des Pakts“.", "Check your Pact Boon selection.");
  if (prior.boon && prior.boon !== draft.boon) return tr("Dein Segen des Pakts bleibt beim Aufstieg erhalten.", "Keep your Pact Boon when you level up.");
  const count = invocationCountFor(input.rules, input.level);
  if (draft.picks.length !== count) return tr(`Benötigte Anzahl schauerlicher Anrufungen: ${count}`, `Required number of Eldritch Invocations: ${count}`);
  if (new Set(draft.picks).size !== count) return tr("Wähle jede Option mit demselben Ziel nur einmal.", "Choose each option only once per target.");
  const trainingIssue = lessonProblem(input, draft);
  if (trainingIssue) return trainingIssue;
  const removed = prior.picks.filter(p => !draft.picks.includes(p));
  if (removed.length > 1 || removed.some(p => !canReplaceInvocation(input, p))) {
    return tr("Ersetze höchstens eine Anrufung, die keine Voraussetzung für eine andere ist.", "Replace at most one invocation that is not required by another.");
  }
  const options = invocationOptions(input, draft);
  for (const pick of draft.picks) {
    const option = options.find(o => o.name === invocationName(pick));
    // Keep an old unrecognized free-text record verbatim. It cannot grant a prerequisite.
    if (prior.picks.includes(pick) && !canonicalInvocation(input.rules, pick)) continue;
    if (!option) return tr("Unbekannte Anrufung: ", "Unknown invocation: ") + pick;
    if (option.reason) return term(option.name, input.rules.id) + ": " + option.reason;
    if (option.targets ? !option.targets.some(t => pick === option.name + ": " + t) : pick !== option.name) {
      return tr("Prüfe das Ziel für ", "Check the target for ") + term(option.name, input.rules.id) + ".";
    }
  }
  const choices = tomeChoices(input, draft);
  const valid = (names: string[], pool: string[], n: number) =>
    names.length === n && new Set(names).size === n && names.every(s => pool.includes(s));
  if (!valid(draft.cantrips, choices.cantrips, choices.cantripCount)) return tr("Prüfe die Zaubertricks im Buch der Schatten.", "Check the cantrips in your Book of Shadows.");
  if (!valid(draft.rituals, choices.rituals, choices.ritualCount)) return tr("Prüfe die Rituale im Buch der Schatten.", "Check the rituals in your Book of Shadows.");
  if (legacy && prior.cantrips.length && !sameSet(prior.cantrips, draft.cantrips)) return tr("Behalte die Zaubertricks des Pakts.", "Keep your pact cantrips.");
  if (legacy && prior.rituals.length && draft.picks.includes(book) && !sameSet(prior.rituals, draft.rituals)) {
    return tr("Die Rituale bleiben beim Aufstieg erhalten.", "Keep your rituals when you level up.");
  }
  return undefined;
}
