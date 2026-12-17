import { tr } from "../i18n/locale";
import { FEATS } from "../data/feats";
import { BACKGROUNDS, SKILLS } from "../data/srd";
import { ownsChoice } from "./featEligibility";
import { initiateList, validInitiate, type InitiateList, type MagicInitiate } from "./magicInitiate";

// SRD 5.2.1, pp. 83, 86–87. Versatile is independent of the background and Skillful.
export type HumanOrigin =
  | { feat: "Alert" }
  | { feat: "Savage Attacker" }
  | { feat: "Skilled"; skills: string[]; tools: string[] }
  | { feat: "Magic Initiate"; list: InitiateList; picks: MagicInitiate };

// SRD 5.2.1, pp. 93–94. Keep the inventory catalog lazy; a test checks these names against it.
export const HUMAN_TOOLS: readonly string[] = [
  "Alchemist’s Supplies", "Brewer’s Supplies", "Calligrapher’s Supplies", "Carpenter’s Tools",
  "Cartographer’s Tools", "Cobbler’s Tools", "Cook’s Utensils", "Glassblower’s Tools",
  "Jeweler’s Tools", "Leatherworker’s Tools", "Mason’s Tools", "Painter’s Supplies",
  "Potter’s Tools", "Smith’s Tools", "Tinker’s Tools", "Weaver’s Tools", "Woodcarver’s Tools",
  "Disguise Kit", "Forgery Kit", "Dice", "Dragonchess", "Playing Cards", "Three-Dragon Ante",
  "Herbalism Kit", "Bagpipes", "Drum", "Dulcimer", "Flute", "Horn", "Lute", "Lyre", "Pan Flute",
  "Shawm", "Viol", "Navigator’s Tools", "Poisoner’s Kit", "Thieves’ Tools",
];

export function backgroundTool(name: string) {
  return name === "Criminal" ? "Thieves’ Tools"
    : name === "Acolyte" || name === "Sage" ? "Calligrapher’s Supplies" : undefined;
}

export function classTools(name: string) {
  return name === "Rogue" ? ["Thieves’ Tools"] : name === "Druid" ? ["Herbalism Kit"] : [];
}

export function humanOriginOptions(background: string, otherFeatures: readonly string[]): string[] {
  const granted = BACKGROUNDS.find(b => b.name === background)?.feat;
  return FEATS.filter(f => f.category === "origin" && (f.repeatable
    || (granted !== f.name && !ownsChoice(otherFeatures, f.name)))).map(f => f.name);
}

export function humanInitiateLists(background: string): InitiateList[] {
  const reserved = initiateList({ background });
  const lists: InitiateList[] = ["Cleric", "Druid", "Wizard"];
  return lists.filter(list => list !== reserved);
}

// Pass only proficiencies from other sources, including any chosen Gaming Set.
export function humanOriginProblem(value: HumanOrigin | undefined, background: string, otherFeatures: readonly string[],
  otherSkills: readonly string[], otherTools: readonly string[]): string | undefined {
  if (!value) return tr("Wähle ein Herkunftstalent für „Vielseitig“.", "Choose an Origin Feat for Versatile.");
  if (!humanOriginOptions(background, otherFeatures).includes(value.feat)) {
    return tr("Dieses Herkunftstalent ist nicht verfügbar oder bereits vergeben.", "This Origin Feat is unavailable or already taken.");
  }
  if (value.feat === "Magic Initiate") {
    if (!humanInitiateLists(background).includes(value.list)) return tr("Wähle eine verfügbare Zauberliste, die dein Hintergrund nicht bereits gewährt.", "Choose an available spell list that your background does not already grant.");
    if (!validInitiate(value.list, value.picks)) return tr("Wähle ein Zauberattribut, zwei verschiedene Zaubertricks und einen Zauber des 1. Grades aus derselben Liste.", "Choose a spellcasting ability, two different cantrips and one level 1 spell from the same list.");
  }
  if (value.feat === "Skilled") {
    const { skills, tools } = value;
    if (!Array.isArray(skills) || !Array.isArray(tools) || skills.length + tools.length !== 3
      || new Set([...skills, ...tools]).size !== 3) return tr("Wähle für „Begabt“ genau drei verschiedene Fertigkeiten oder Werkzeuge.", "For Skilled, choose exactly three different skills or tools.");
    const fixedSkills = BACKGROUNDS.find(b => b.name === background)?.skills ?? [];
    if (skills.some(s => typeof s !== "string" || !Object.hasOwn(SKILLS, s) || otherSkills.includes(s) || fixedSkills.includes(s))) {
      return tr("Wähle für „Begabt“ nur verfügbare Fertigkeiten, die du noch nicht beherrschst.", "For Skilled, choose only available skills you are not already proficient in.");
    }
    const fixedTool = backgroundTool(background);
    if (tools.some(t => !HUMAN_TOOLS.includes(t) || t === fixedTool || otherTools.includes(t))) {
      return tr("Wähle für „Begabt“ nur verfügbare Werkzeuge, die du noch nicht beherrschst.", "For Skilled, choose only available tools you are not already proficient in.");
    }
  }
}

export type OriginDraft = Exclude<HumanOrigin, { feat: "Magic Initiate" }>
  | { feat: "Magic Initiate"; list?: InitiateList; picks: Partial<MagicInitiate> };

export function completeOrigin(draft?: OriginDraft): HumanOrigin | undefined {
  if (draft?.feat !== "Magic Initiate") return draft;
  if (draft.list && validInitiate(draft.list, draft.picks)) return { feat: draft.feat, list: draft.list, picks: draft.picks };
}
