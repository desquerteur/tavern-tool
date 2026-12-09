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
  const legacy = c.ruleset === "5e-2014";
  return GROUPS.filter(group => group.level <= c.level && (legacy || group.level <= 7))
    .map(group => legacy ? group : { ...group, options: group.options.slice(0, 2) });
}

export function revisedHunter(c: HunterIdentity): boolean {
  return c.ruleset !== "5e-2014" && hunterGroups(c).length > 0;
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

const SUMMARY: Record<HunterOption, string> = {
  "Colossus Slayer": "Bei einem Waffentreffer gegen ein Ziel unter seinen maximalen Hit Points: +1d8 Schaden, höchstens einmal pro Zug.",
  "Horde Breaker": "Einmal in deinem Zug bei einem Waffenangriff: zusätzlicher Angriff mit derselben Waffe auf eine andere Kreatur innerhalb von 5 ft. um das erste Ziel und in Waffenreichweite.",
  "Giant Killer": "Trifft oder verfehlt dich eine mindestens Large große Kreatur innerhalb von 5 ft., kannst du sie sofort als Reaction angreifen, sofern du sie siehst.",
  "Escape the Horde": "Opportunity Attacks gegen dich haben Disadvantage.",
  "Multiattack Defense": "Trifft dich eine Kreatur mit einem Angriff, erhältst du +4 AC gegen ihre weiteren Angriffe für den Rest dieses Zugs.",
  "Steel Will": "Advantage bei Saving Throws gegen Frightened.",
  "Volley": "Als Action je ein Fernkampfangriff gegen beliebige Kreaturen innerhalb von 10 ft. um einen sichtbaren Punkt in Waffenreichweite. Ein eigener Angriffswurf und Munition pro Ziel.",
  "Whirlwind Attack": "Als Action je ein Nahkampfangriff gegen beliebige Kreaturen innerhalb von 5 ft. um dich. Ein eigener Angriffswurf pro Ziel.",
  "Evasion": "Bei Effekten mit einem Dexterity Save für halben Schaden erleidest du bei Erfolg keinen und bei Misserfolg nur halben Schaden.",
  "Stand Against the Tide": "Verfehlt dich eine feindliche Kreatur im Nahkampf, kannst du sie als Reaction denselben Angriff gegen eine andere Kreatur deiner Wahl wiederholen lassen, außer gegen sich selbst.",
  "Uncanny Dodge": "Trifft dich ein sichtbarer Angreifer, kannst du als Reaction den erlittenen Angriffsschaden halbieren.",
};

export function hunterOptionSummary(option: HunterOption, edition: Character["ruleset"]) {
  if (edition !== "5e-2014") {
    if (option === "Horde Breaker") return SUMMARY[option] + " Du darfst das zweite Ziel in diesem Zug noch nicht angegriffen haben.";
    if (option === "Multiattack Defense") return "Trifft dich eine Kreatur mit einem Angriffswurf, hat sie für den Rest dieses Zugs Disadvantage auf weitere Angriffswürfe gegen dich.";
  }
  return SUMMARY[option];
}
