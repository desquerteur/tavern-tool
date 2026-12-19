import { tr } from "../i18n/locale";
import { normalizeRuleset } from "./index";
import type { Character } from "../lib/types";

// Rules paraphrased from the SRD 5.1 (pp. 37–38) and SRD 5.2.1 (p. 61), CC BY 4.0.
export const HUNTER_KEYS = ["prey", "defense", "multiattack", "superiorDefense"] as const;
type HunterKey = typeof HUNTER_KEYS[number];
const OPTIONS = {
  prey: ["Colossus Slayer", "Horde Breaker", "Giant Killer"],
  defense: ["Escape the Horde", "Multiattack Defense", "Steel Will"],
  multiattack: ["Volley", "Whirlwind Attack"],
  superiorDefense: ["Evasion", "Stand Against the Tide", "Uncanny Dodge"],
} as const satisfies Record<HunterKey, readonly string[]>;

export type HunterChoices = { [K in HunterKey]?: typeof OPTIONS[K][number] };
type HunterOption = NonNullable<HunterChoices[HunterKey]>;
type HunterIdentity = Pick<Character, "ruleset" | "className" | "subclass" | "level">;
export type HunterGroup = { key: HunterKey; level: number; label: string; options: readonly HunterOption[] };

const GROUPS: readonly HunterGroup[] = [
  { key: "prey", level: 3, label: "Hunter's Prey", options: OPTIONS.prey },
  { key: "defense", level: 7, label: "Defensive Tactics", options: OPTIONS.defense },
  { key: "multiattack", level: 11, label: "Multiattack", options: OPTIONS.multiattack },
  { key: "superiorDefense", level: 15, label: "Superior Hunter's Defense", options: OPTIONS.superiorDefense },
];

export function hunterGroups(c: HunterIdentity): readonly HunterGroup[] {
  if (c.className !== "Ranger" || c.subclass !== "Hunter" || !Number.isInteger(c.level) || c.level > 20) return [];
  const legacy = normalizeRuleset(c.ruleset) === "5e-2014";
  return GROUPS.filter(group => group.level <= c.level && (legacy || group.level <= 7))
    .map(group => legacy ? group : { ...group, options: group.options.slice(0, 2) });
}

export function revisedHunter(c: HunterIdentity): boolean {
  return normalizeRuleset(c.ruleset) !== "5e-2014" && hunterGroups(c).length > 0;
}

export function hunterPick(group: HunterGroup, choices?: HunterChoices) {
  const value = choices?.[group.key];
  return value && group.options.includes(value) ? value : undefined;
}

export function sameHunterChoices(a?: HunterChoices, b?: HunterChoices) {
  return HUNTER_KEYS.every(key => a?.[key] === b?.[key]);
}

/** Keep persisted picks (including dormant ones); only add currently unlocked draft picks. */
export function addHunterChoices(who: HunterIdentity, saved?: HunterChoices, draft?: HunterChoices): HunterChoices | undefined {
  const picks = { ...saved };
  for (const group of hunterGroups(who)) {
    const pick = hunterPick(group, draft);
    if (!picks[group.key] && pick) Object.assign(picks, { [group.key]: pick });
  }
  return Object.keys(picks).length ? picks : undefined;
}

const SUMMARY: Record<HunterOption, () => string> = {
  "Colossus Slayer": () => tr(
    "Bei einem Waffentreffer gegen ein Ziel unter seinem Trefferpunktemaximum: +1W8 Schaden, höchstens einmal pro Zug.",
    "Once per turn, deal an extra 1d8 damage when you hit a target below its hit point maximum with a weapon."),
  "Horde Breaker": () => tr(
    "Einmal in deinem Zug bei einem Waffenangriff: zusätzlicher Angriff mit derselben Waffe auf eine andere Kreatur innerhalb von 5 Fuß um das erste Ziel und in Waffenreichweite.",
    "Once on your turn when you attack with a weapon, make an extra attack with that weapon against a different creature within 5 ft of the first target and within weapon range."),
  "Giant Killer": () => tr(
    "Trifft oder verfehlt dich eine Kreatur der Größenkategorie Groß oder größer innerhalb von 5 Fuß, kannst du sie sofort als Reaktion angreifen, sofern du sie siehst.",
    "When a Large or larger creature within 5 ft hits or misses you, you can immediately use your reaction to attack it if you can see it."),
  "Escape the Horde": () => tr("Gelegenheitsangriffe gegen dich erfolgen mit Nachteil.", "Opportunity attacks against you have disadvantage."),
  "Multiattack Defense": () => tr(
    "Trifft dich eine Kreatur mit einem Angriff, erhältst du +4 RK gegen ihre weiteren Angriffe für den Rest dieses Zugs.",
    "When a creature hits you with an attack, gain +4 AC against its other attacks for the rest of that turn."),
  "Steel Will": () => tr("Vorteil bei Rettungswürfen gegen den Zustand Verängstigt.", "You have advantage on saving throws against being frightened."),
  "Volley": () => tr(
    "Als Aktion je ein Fernkampfangriff gegen beliebige Kreaturen innerhalb von 10 Fuß um einen sichtbaren Punkt in Waffenreichweite. Ein eigener Angriffswurf und Munition pro Ziel.",
    "As an action, make a ranged attack against any number of creatures within 10 ft of a point you can see within weapon range. Each target requires a separate attack roll and ammunition."),
  "Whirlwind Attack": () => tr(
    "Als Aktion je ein Nahkampfangriff gegen beliebige Kreaturen innerhalb von 5 Fuß um dich. Ein eigener Angriffswurf pro Ziel.",
    "As an action, make a melee attack against any number of creatures within 5 ft of you. Roll separately for each target."),
  "Evasion": () => tr(
    "Erlaubt ein Effekt einen Geschicklichkeitsrettungswurf für halben Schaden, erleidest du bei Erfolg keinen und bei Misserfolg nur halben Schaden.",
    "When an effect allows a Dexterity saving throw for half damage, take no damage on a success and only half on a failure."),
  "Stand Against the Tide": () => tr(
    "Verfehlt dich eine feindliche Kreatur im Nahkampf, kannst du sie als Reaktion denselben Angriff gegen eine andere Kreatur deiner Wahl wiederholen lassen, außer gegen sich selbst.",
    "When a hostile creature misses you in melee, use your reaction to make it repeat the attack against another creature of your choice other than itself."),
  "Uncanny Dodge": () => tr(
    "Trifft dich ein sichtbarer Angreifer, kannst du als Reaktion den erlittenen Angriffsschaden halbieren.",
    "When an attacker you can see hits you, use your reaction to halve the attack’s damage."),
};

export function hunterOptionSummary(option: HunterOption, edition: Character["ruleset"]) {
  if (normalizeRuleset(edition) !== "5e-2014") {
    if (option === "Horde Breaker") return SUMMARY[option]() + tr(
      " Du darfst das zweite Ziel in diesem Zug noch nicht angegriffen haben.",
      " You can’t have attacked the second target already this turn.");
    if (option === "Multiattack Defense") return tr(
      "Trifft dich eine Kreatur mit einem Angriffswurf, hat sie für den Rest dieses Zugs Nachteil auf weitere Angriffswürfe gegen dich.",
      "When a creature hits you with an attack roll, it has disadvantage on further attack rolls against you for the rest of that turn.");
  }
  return SUMMARY[option]();
}
