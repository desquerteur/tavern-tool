import { formatLocale, tr } from "../i18n/locale";
import { creatureSize, term } from "../i18n/terms";
import { itemText, spellName, spellText } from "../i18n/reference";
import { WarriorStyle } from "../components/WarriorStyle";
import { warriorStyle, withWarriorStyle, type WarriorDraft } from "../rules/warriorStyle";
import { FighterStyles } from "../components/FighterStyles";
import { fighterChoices, withFighterPicks, type FighterPicks } from "../rules/fighterStyles";
import { allocationIssue, revisedScores, sameAllocation } from "../rules/backgroundAllocation";
import { CustomBackground } from "../components/CustomBackground";
import { backgroundError, customAllowed, emptyDetails } from "../rules/customBackground";
import { CUSTOM_BACKGROUND } from "../rules/2014/data";
import { HunterChoice } from "../components/HunterChoice";
import { addHunterChoices, hunterGroups, hunterPick, sameHunterChoices, type HunterChoices } from "../rules/rangerHunter";
import { availableTraining, isSkill, LESSON_SKILLED, retainedSkilled, skilledGrants } from "../rules/skilled";
import { HumanOriginChoice } from "../components/HumanOriginChoice";
import { backgroundTool as fixedBackgroundTool, classTools, completeOrigin, humanOriginProblem, type OriginDraft } from "../rules/humanOrigin";
import { LaterInitiateChoice, type InitiateDraft } from "../components/LaterInitiateChoice";
import { MagicInitiateChoice } from "../components/MagicInitiateChoice";
import { INITIATE_LISTS, INITIATE_FEAT, retainedInitiates, checkLaterInitiates, initiateList, validInitiate, type MagicInitiate } from "../rules/magicInitiate";
import { LandCantripChoice, TerrainChoice } from "../components/LandChoice";
import { landCantripChoices, landTerrains, revisedLand, type LandCantrip, type LandTerrain } from "../rules/druidLand";
import { SavantSpellChoice } from "../components/SavantSpellChoice";
import { applySavantPicks, hasEvocationSavant, savantPicks, validSavantSpells, type SavantSpells } from "../rules/evocationSavant";
import { MetamagicChoice } from "../components/MetamagicChoice";
import { metaCount, metaKnown, metaProblem, withMeta } from "../rules/metamagic";
import { ClassOrder } from "../components/ClassOrder";
import { orderDescription, orderExtra, orderFor, orderOptions, orderTitle, withOrder } from "../rules/classOrder";
import { ClassPower } from "../components/ClassPower";
import { powerDescription, powerFor, powerOptions, powerTitle, withPower } from "../rules/classPower";
import { checkCantripAdvance } from "../rules/cantripExchange";
import { MysticArcanum } from "../components/MysticArcanum";
import { arcanumGrades, arcanumKnown, arcanumProblem, withArcanum } from "../rules/mysticArcanum";
import { InvocationChoice } from "../components/InvocationChoice";
import { invocationCountFor, invocationDraft, invocationProblem, lessonProblem, withInvocations, type InvocationDraft } from "../rules/invocations";
import { bardSecrets } from "../rules/bardSecrets";
import { LoreSpellChoice } from "../components/LoreSpellChoice";
import { hasLoreSpells, LORE_LEVEL, loreFeature, loreSpellOptions, validLoreSpells } from "../rules/bardLore";
import { PATRON_SPELL, subclassSpellBenefits, subclassSpellChoices } from "../rules/subclassSpells";
import { selectedSpores, sporesImports, SPORES_BOOK, SPORES_BOOK_URL, SPORES_CIRCLE, SPORES_LABEL } from "../rules/druidSpores";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db, login } from "../lib/firebase";
import { useUser } from "../lib/useUser";
import { BuilderConflict, characterRef, historyKeys, logChange, newCharacterId, saveCharacter, updateCharacterFields } from "../lib/characters";
import { GIANTS, giantChoice, giantFeature, isGiantMarker } from "../rules/giantAncestry";
import { DRAGONS, dragonChoice, dragonFeature, isDragonMarker } from "../rules/dragonborn";
import { TieflingBuilder } from "../components/TieflingBuilder";
import { tieflingChoice, tieflingFeature, isTieflingMarker, type TieflingChoice } from "../rules/tiefling";
import { GnomeBuilder } from "../components/GnomeBuilder";
import { gnomeChoice, gnomeFeature, isGnomeMarker, type GnomeChoice } from "../rules/gnome";
import { ElfBuilder } from "../components/ElfBuilder";
import { ELF_LINEAGES, elfChoice, elfFeature, isElfMarker, type ElfChoice } from "../rules/elf";
import { dragonName, breathShape } from "../i18n/dragonborn";
import { PENDING_EDIT_KEYS } from "../lib/pendingEdits";
import { attachCharacter, CampaignError, refFromCharacter } from "../lib/campaigns";
import { entryText, watchPackEntries, type ContentEntry } from "../lib/contentPacks";
import { rollDie } from "../lib/dice";
import {
  ABILITY_KEYS, lockRoll, parseScopeId, scopeId, scopeOf, watchRolls, type RollRecord, type RollScope,
} from "../lib/rolls";
import { emitRoll } from "../lib/rollEvents";
import {
  LEVEL_UP_KEYS, LOCKED_KEYS, fmtMod, mod, type Abilities, type Ability, type Character,
} from "../lib/types";
import { ABILITIES, ABILITY_NAMES, SKILLS, STANDARD_ARRAY, profBonus } from "../data/srd";
import { SCHOLAR_SKILLS } from "../data/progression";
import { BACKGROUND_META, SPECIES_META, classMeta } from "../data/classMeta";

import { DEFAULT_RULESET, RULESETS, fitsRuleset, normalizeRuleset, loadRules, useRules, type Ruleset } from "../rules";
import { add as addCoins, normalize as normalizeCoins, splitEquipment } from "../lib/coins";
import { useItemCatalog } from "../lib/itemCatalog";
import { rebuildHp } from "../rules/rebuildHp";
import { characterArmorClass } from "../rules/items";
import { backgroundPackages, chosenSlots, classPackages, resolveEquipment, type EquipSelection } from "../rules/startingEquipment";
import { chosenMasteries, masteryCount, masteryWeapon } from "../rules/weaponMastery";
import { openPicks, StartingEquipmentChoice } from "../components/StartingEquipmentChoice";
import { WeaponMasteryChoice } from "../components/WeaponMasteryChoice";
import "./Character.css";

type StepId = "rules" | "class" | "species" | "abilities" | "background" | "equipment" | "spells" | "finish";

const DEFAULT_SCORES: Abilities = { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 };
const ALL_EIGHT: Abilities = { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 };
/** SRD 5.2 point-buy costs (27 points, scores 8–15). */
const POINT_COST: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
const POINT_BUDGET = 27;

// Class tables (cantrips, prepared/known spells, starting gold) come from the rules engine (src/rules).
const SCHOOLS = ["Abjuration", "Conjuration", "Divination", "Enchantment", "Evocation", "Illusion", "Necromancy", "Transmutation"];
const TIMES = [["action", "Action"], ["bonus", "Bonus Action"], ["reaction", "Reaction"], ["long", "Longer"]] as const;

type Method = "array" | "pointbuy" | "roll";
type Slots = Record<Ability, number | null>; // ability -> index into the value pool
interface RollSet { dice: number[]; drop: number }
interface CampaignSettings {
  startLevel?: number;
  startGold?: { mode: "fixed" | "class" | "roll" | "rolled"; gp?: number };
  abilityMethods?: ("standard" | "pointbuy" | "roll")[];
  hpMethod?: "average" | "roll" | "max";
  freeEdit?: boolean;
  allowHomebrew?: boolean;
  allowedClasses?: string[];
  allowedSpecies?: string[];
  allowedBackgrounds?: string[];
  ruleset?: string;
}
interface SpellCard {
  name: string; level: number; school: string; castingTime: string; ritual: boolean; concentration: boolean;
  range: string; duration: string; components: string; description: string; higherLevels?: string; homebrew?: ContentEntry;
}

const ARRAY_SLOTS: Slots = { str: 0, dex: 1, con: 2, int: 3, wis: 4, cha: 5 };
const EMPTY_SLOTS: Slots = { str: null, dex: null, con: null, int: null, wis: null, cha: null };
const clampLevel = (n: number) => Math.max(1, Math.min(20, Math.round(n) || 1));
const total = (r: RollSet) => r.dice.reduce((s, d, i) => (i === r.drop ? s : s + d), 0);
const METHOD_KEY: Record<Method, "standard" | "pointbuy" | "roll"> = { array: "standard", pointbuy: "pointbuy", roll: "roll" };
const shortLine = (text: string) => {
  const first = text.split(/(?<=[.!?])\s/)[0] ?? "";
  return first.length > 130 ? `${first.slice(0, 127)}…` : first;
};
const timeKind = (t: string) => {
  const s = t.toLowerCase();
  return s.includes("bonus") ? "bonus" : s.includes("reaction") ? "reaction" : s.includes("action") ? "action" : "long";
};

/** Selectable card with class-colored stripe; tapping the head expands details. */
function ChoiceCard(props: {
  color: string; icon: string; title: string; meta: string; blurb: string;
  selected: boolean; open: boolean; onToggle: () => void; onChoose: () => void; chooseLabel: string; children?: ReactNode;
}) {
  const { color, icon, title, meta, blurb, selected, open, onToggle, onChoose, chooseLabel, children } = props;
  return (
    <div className={`bld-choice ${selected ? "selected" : ""} ${open ? "open" : ""}`} style={{ ["--cls" as string]: color }}>
      <button className="bld-choice-head" onClick={onToggle} aria-expanded={open}>
        <span className="bld-icon">{icon}</span>
        <span className="bld-choice-title">
          <strong>{title}</strong>
          <small>{meta}</small>
        </span>
        {selected ? <span className="bld-check" aria-label={tr("gewählt", "selected")}>✓</span> : <span className="bld-caret">{open ? "▴" : "▾"}</span>}
      </button>
      {blurb && <p className="bld-blurb">{blurb}</p>}
      {open && (
        <div className="bld-choice-details">
          {children}
          <button className="primary bld-choose" disabled={selected} onClick={onChoose}>{selected ? tr("Gewählt", "Selected") : chooseLabel}</button>
        </div>
      )}
    </div>
  );
}

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return <dl className="bld-facts">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

function speciesInfo(entry: ContentEntry): [string, string][] {
  const size: Record<string, string> = {
    Tiny: tr("Winzig", "Tiny"), Small: tr("Klein", "Small"), Medium: tr("Mittelgroß", "Medium"),
    Large: tr("Groß", "Large"), Huge: tr("Riesig", "Huge"), Gargantuan: tr("Gigantisch", "Gargantuan"),
  };
  return Object.entries(entry.info).slice(0, 5).map(([key, value]) => {
    if (key === "Größe") return [tr("Größe", "Size"), value.split(", ").map(v => Object.hasOwn(size, v) ? size[v] : v).join(", ")];
    if (key === "Speed") return [tr("Bewegungsrate", "Speed"), value];
    if (key === "Unterart von") return [tr("Unterart von", "Subtype of"), value];
    return [key, value];
  });
}

export default function Builder() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  // New character for a campaign, or an existing one being adjusted to join it (/builder/:id?campaign=…).
  const campaignParam = params.get("campaign");
  const draftParam = id ? null : params.get("draft");
  const user = useUser();
  const navigate = useNavigate();
  // Dev-only preview (signed out) for screenshots: /builder?preview&step=spells&cls=Wizard&level=3
  const preview = import.meta.env.DEV && params.has("preview");
  const [stepId, setStepId] = useState<StepId>(() =>
    preview ? (params.get("step") as StepId) || "class" : !id && !campaignParam ? "rules" : "class");
  // Rules version: chosen first for a solo character; a campaign dictates it; an existing character keeps its own.
  const [ruleset, setRuleset] = useState<Ruleset>(() => normalizeRuleset(params.get("ruleset") ?? DEFAULT_RULESET));
  const { rules: R, ready: rulesReady } = useRules(ruleset);
  const rule = (value?: string) => term(value ?? "", R.id);
  const spellLabel = (value: string) => R.getSpell(value) ? spellName(value, R.id) : value;
  const stepLabels: Record<StepId, string> = {
    rules: tr("Regelwerk", "Ruleset"), class: tr("Klasse", "Class"),
    species: R.id === "5e-2014" ? tr("Volk", "Race") : tr("Spezies", "Species"),
    abilities: tr("Attribute", "Abilities"), background: tr("Hintergrund", "Background"),
    equipment: tr("Ausrüstung", "Equipment"), spells: tr("Zauber", "Spells"), finish: tr("Fertig", "Finish"),
  };
  const die = tr("W", "d");
  const goldUnit = tr("GM", "GP");
  const feet = tr("Fuß", "ft");
  const [existing, setExisting] = useState<Character>();
  const [conflictId, setConflictId] = useState<string>();
  const [loading, setLoading] = useState(Boolean(id));
  const [loadedCampaign, setLoadedCampaign] = useState<string>();
  const [campaignError, setCampaignError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<"missing" | "load" | "roll" | "validation" | "save" | "campaign" | "class" | "initiate">();
  const [openCard, setOpenCard] = useState("");
  const [browse, setBrowse] = useState(false);

  const [name, setName] = useState("");
  const [level, setLevel] = useState(() => (params.get("level") && !id ? clampLevel(Number(params.get("level"))) : 1));
  const [className, setClassName] = useState(() => (preview ? params.get("cls") ?? "" : ""));
  const [warriorDraft, setWarriorDraft] = useState<WarriorDraft>({});
  const [fighterDraft, setFighterDraft] = useState<FighterPicks>({});
  const [orderDraft, setOrderDraft] = useState<string>();
  const [powerDraft, setPowerDraft] = useState<string>();
  const [humanDraft, setHumanDraft] = useState<OriginDraft>();
  const [tieflingEdit, setTieflingEdit] = useState<Partial<TieflingChoice>>();
  const [gnomeEdit, setGnomeEdit] = useState<Partial<GnomeChoice>>();
  const [elfEdit, setElfEdit] = useState<Partial<ElfChoice>>();
  const [ancestryDraft, setAncestryDraft] = useState<string>();
  const [speciesName, setSpeciesName] = useState("");
  const [initiateDraft, setInitiateDraft] = useState<Partial<MagicInitiate>>({});
  const [backgroundName, setBackgroundName] = useState("");
  const [triple, setTriple] = useState<Ability[]>();
  const [plus2, setPlus2] = useState<Ability | "">("");
  const [plus1, setPlus1] = useState<Ability | "">("");
  const [classSkills, setClassSkills] = useState<string[]>([]);
  // Free skill picks of the species (2024 Human: 1, 2014 Half-Elf: 2) and free +1 picks (2014 Half-Elf).
  const [speciesSkills, setSpeciesSkills] = useState<string[]>([]);
  const [asiPicks, setAsiPicks] = useState<Ability[]>([]);
  const [custom, setCustom] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customSkills, setCustomSkills] = useState<string[]>([]);
  const [details, setDetails] = useState(emptyDetails);
  const [spells, setSpells] = useState<string[]>([]);
  const [metaEdit, setMetaEdit] = useState<string[]>();
  const [arcanumEdit, setArcanumEdit] = useState<string[]>();
  const [lessonMagic, setLessonMagic] = useState<InitiateDraft>({});
  const [invocationEdit, setInvocationEdit] = useState<InvocationDraft>();
  const [subclass, setSubclass] = useState("");
  const [sporesPackId, setSporesPackId] = useState<string>();
  const [hunterDraft, setHunterDraft] = useState<HunterChoices>();
  const [landTerrain, setLandTerrain] = useState<LandTerrain>();
  const [landCantrip, setLandCantrip] = useState<LandCantrip>();
  const [savantDraft, setSavantDraft] = useState<SavantSpells>({});
  const [loreDraft, setLoreDraft] = useState<string[]>();
  const [expertise, setExpertise] = useState<string[]>([]);
  const [classEquip, setClassEquip] = useState<EquipSelection>({ pkg: "", options: {}, picks: {} });
  const [bgEquip, setBgEquip] = useState<EquipSelection>({ pkg: "", options: {}, picks: {} });
  const [masteryDraft, setMasteryDraft] = useState<string[]>();

  // Ability score methods
  const [method, setMethod] = useState<Method>("array");
  const [arraySlots, setArraySlots] = useState<Slots>(ARRAY_SLOTS);
  const [rollSlots, setRollSlots] = useState<Slots>(EMPTY_SLOTS);
  // Locked rolls (Firestore, see lib/rolls.ts) plus the dice shown while a set tumbles.
  const [rollRecs, setRollRecs] = useState<Record<string, RollRecord>>({});
  const [localRolls, setLocalRolls] = useState<Record<string, RollRecord>>({}); // signed-out dev preview only
  const [tumble, setTumble] = useState<Record<number, number[]>>({});
  const [rolling, setRolling] = useState<number[]>([]);
  const [appearance, setAppearance] = useState("");
  const [backstory, setBackstory] = useState("");
  const [campaignOwner, setCampaignOwner] = useState<string>();
  const [campaignMembers, setCampaignMembers] = useState<string[]>([]);
  const [pointBuy, setPointBuy] = useState<Abilities>(ALL_EIGHT);
  const [manualEntry, setManualEntry] = useState(false);
  const [manual, setManual] = useState<Abilities>(DEFAULT_SCORES);
  const [picked, setPicked] = useState<number | null>(null);

  // Campaign rules + homebrew
  const [settings, setSettings] = useState<CampaignSettings>({});
  const [packEntries, setPackEntries] = useState<{ uid: string; entries: ContentEntry[] }>();

  // Spell picker
  const [spellTab, setSpellTab] = useState<"cantrip" | "spell">("cantrip");
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState<number | "all">("all");
  const [schoolFilter, setSchoolFilter] = useState("");
  const [timeFilter, setTimeFilter] = useState("");
  const [expanded, setExpanded] = useState("");

  const stepRefs = useRef<Partial<Record<StepId, HTMLButtonElement | null>>>({});
  const campaignId = existing?.campaignId ?? campaignParam ?? null;

  // A new character gets its id up front (?draft=) so its solo rolls survive reloads and a second tab.
  const [draftId, setDraftId] = useState<string | null>(draftParam);
  useEffect(() => {
    if (id || !user || draftId) return;
    const fresh = newCharacterId(user.uid);
    setDraftId(fresh);
    const next = new URLSearchParams(params);
    next.set("draft", fresh);
    setParams(next, { replace: true });
  }, [id, user, draftId, params, setParams]);

  // Where this character's rolls live: stored scope when editing, else campaign (per player) or the draft.
  const scope: RollScope | null = !user ? null
    : id ? (existing ? parseScopeId(user.uid, existing.rollScope) : null)
    : draftId ? scopeOf(user.uid, campaignId, draftId) : null;
  const scopeKey = scope ? scopeId(scope) : "";
  const hpKey = (n: number) => (id ? `${id}_hp${n}` : `hp${n}`);
  useEffect(() => {
    if (!scope) { setRollRecs({}); return; }
    const keys = [...ABILITY_KEYS, "gold", ...Array.from({ length: 19 }, (_, i) => hpKey(i + 2))];
    return watchRolls(scope, keys, setRollRecs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeKey]);
  const recs = scope ? rollRecs : localRolls;
  const live = (k: string) => (recs[k] && !recs[k].reset ? recs[k] : undefined);

  useEffect(() => {
    if (!id || !user) return;
    setConflictId(undefined);
    getDoc(characterRef(user.uid, id)).then(async (snap) => {
      if (!snap.exists()) {
        setError("missing");
      } else {
        const c = snap.data() as Character;
        if (c.progression !== undefined) {
          setConflictId(id);
          setLoading(false);
          return;
        }
        const rs = normalizeRuleset(c.ruleset);
        const r = await loadRules(rs);
        const sp = r.getSpecies(c.species);
        const bg = r.getBackground(c.background);
        const custom = rs === "5e-2014" && !bg && Boolean(c.background) && Boolean(c.backgroundSkills?.length);
        const bgSkills = bg?.skills ?? (custom ? c.backgroundSkills ?? [] : []);
        const keen = elfChoice(c)?.skill;
        const own = c.skillProficiencies.filter((s) => s !== keen && !bgSkills.includes(s) && !(sp?.skills ?? []).includes(s));
        const cls = r.getClass(c.className);
        // Species skill picks are stored after the class skills.
        const extraCount = sp?.skillChoice && cls ? Math.max(0, Math.min(sp.skillChoice, own.length - cls.skillCount)) : 0;
        const extras = extraCount ? own.slice(own.length - extraCount) : [];
        setRuleset(rs);
        setAsiPicks((c.abilityBonus?.choice ?? []) as Ability[]);
        setExisting(c);
        setName(c.name);
        setLevel(c.level);
        setClassName(c.className);
        setOrderDraft(undefined); setPowerDraft(undefined); setFighterDraft({}); setWarriorDraft({});
        setSpeciesName(c.species);
        setAncestryDraft(undefined); setElfEdit(undefined); setGnomeEdit(undefined); setTieflingEdit(undefined);
        setHumanDraft(c.humanOriginFeat);
        setCustom(custom);
        setBackgroundName(custom ? "" : c.background);
        setCustomName(custom ? c.background : "");
        setCustomSkills(custom ? bgSkills : []);
        setDetails(custom && c.customBackground ? c.customBackground : emptyDetails);
        // Abilities: the stored method stays locked; legacy characters keep their final scores as manual values.
        const m = c.abilityMethod;
        if (m && c.abilityBase) {
          setTriple(c.abilityBonus?.triple);
          setPlus2(c.abilityBonus?.plus2 ?? "");
          setPlus1(c.abilityBonus?.plus1 ?? "");
          if (m === "pointbuy") { setMethod("pointbuy"); setPointBuy(c.abilityBase); }
          else if (m === "array") { setMethod("array"); setArraySlots((c.abilitySlots as Slots) ?? ARRAY_SLOTS); }
          else if (m === "roll") { setMethod("roll"); setRollSlots((c.abilitySlots as Slots) ?? EMPTY_SLOTS); }
          else { setMethod("roll"); setManualEntry(true); setManual(c.abilityBase); }
        } else {
          setMethod("roll");
          setManualEntry(true);
          setManual(c.abilities); // already includes bonuses
        }
        setAppearance(c.appearance ?? "");
        setBackstory(c.backstory ?? "");
        setClassSkills(own.filter((s) => !extras.includes(s)));
        setSpeciesSkills(extras);
        setSpells(c.spells);
        setLessonMagic({}); setInvocationEdit(undefined); setArcanumEdit(undefined); setMetaEdit(undefined);
        setSubclass(c.subclass ?? "");
        setSporesPackId(c.sporesPackId);
        setLandTerrain(c.landTerrain);
        setLandCantrip(c.landBonusCantrip);
        setExpertise(c.expertise ?? []);
      }
      setLoading(false);
    }).catch(() => { setError("load"); setLoading(false); });
  }, [id, user]);

  // Campaign settings (campaigns/{id}.settings, plus legacy top-level flags). Missing = everything allowed.
  useEffect(() => {
    if (!campaignId || !user) return;
    let active = true;
    setCampaignError(false);
    getDoc(doc(db, "campaigns", campaignId)).then((snap) => {
      if (!active) return;
      const data = snap.data();
      if (!data) throw new Error(tr("Kampagne nicht gefunden.", "Campaign not found."));
      const s: CampaignSettings = { ...(data.settings ?? {}) };
      setCampaignOwner(data.ownerId);
      setCampaignMembers(data.members ?? []);
      if (s.allowHomebrew === undefined && typeof data.allowHomebrew === "boolean") s.allowHomebrew = data.allowHomebrew;
      setSettings(s); if (!id) setRuleset(normalizeRuleset(s.ruleset));
      if (!id && s.startLevel) setLevel(clampLevel(s.startLevel));
      const allowed = s.abilityMethods?.length ? s.abilityMethods : null;
      if (!id && allowed && !allowed.includes("standard")) {
        setMethod(allowed.includes("pointbuy") ? "pointbuy" : "roll");
      }
      setLoadedCampaign(campaignId);
    }).catch(() => { if (active) setCampaignError(true); });
    return () => { active = false; };
  }, [campaignId, user, id]);

  // Solo characters can use the private subclass; campaigns must explicitly allow imports.
  const allowSpores = !campaignId || (loadedCampaign === campaignId && settings.allowHomebrew === true);
  useEffect(() => {
    if (!user || !allowSpores) return;
    return watchPackEntries(user.uid, p => !!(p.counts?.subclass
      || (settings.allowHomebrew && (p.counts?.spell || p.counts?.race || p.counts?.background))),
    entries => setPackEntries({ uid: user.uid, entries }));
  }, [user, campaignId, allowSpores, settings.allowHomebrew]);
  const homebrew = allowSpores && packEntries && packEntries.uid === user?.uid ? packEntries.entries : [];

  const cls = R.getClass(className);
  const isCaster = Boolean(cls?.caster);
  const steps: StepId[] = [...(!id && !campaignId ? ["rules" as const] : []), "class", "species", "abilities", "background", "equipment", ...(isCaster ? ["spells" as const] : []), "finish"];
  const stepIndex = Math.max(0, steps.indexOf(stepId));
  const step = steps[stepIndex];

  useEffect(() => {
    stepRefs.current[step]?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [step]);

  function goStep(index: number) {
    setStepId(steps[Math.max(0, Math.min(steps.length - 1, index))]);
    setOpenCard("");
    setBrowse(false);
    setPicked(null);
    window.scrollTo({ top: 0 });
  }

  const homebrewSpecies = settings.allowHomebrew ? homebrew.filter((e) => fitsRuleset(e.source, ruleset) && e.type === "race") : [];
  const homebrewBackgrounds = settings.allowHomebrew ? homebrew.filter((e) => fitsRuleset(e.source, ruleset) && e.type === "background"
    && (!settings.allowedBackgrounds?.length || settings.allowedBackgrounds.includes(e.name))) : [];
  const srdSpecies = R.species.find((s) => s.name === speciesName);
  const hbSpecies = homebrewSpecies.find((e) => e.name === speciesName);
  const isTiefling = R.id === "5e-2024" && srdSpecies?.name === "Tiefling";
  // A 2014 Tiefling has fixed traits, not a saved 2024 choice.
  const oldTiefling = existing?.species === "Tiefling" && normalizeRuleset(existing.ruleset) === "5e-2024" ? existing : undefined;
  const savedTiefling = oldTiefling && tieflingChoice(oldTiefling);
  const optionalTiefling = !!oldTiefling && !oldTiefling.features.some(isTieflingMarker);
  const tieflingDraft = tieflingEdit ?? savedTiefling ?? {};
  const tiefling = isTiefling && tieflingDraft.lineage && tieflingDraft.ability && tieflingDraft.size
    ? { lineage: tieflingDraft.lineage, ability: tieflingDraft.ability, size: tieflingDraft.size } : undefined;
  const tieflingMarker = tiefling && tieflingFeature(tiefling);
  const tieflingChanged = tieflingMarker !== (savedTiefling && tieflingFeature(savedTiefling));
  const isGnome = R.id === "5e-2024" && srdSpecies?.name === "Gnome";
  const savedGnome = existing && gnomeChoice(existing);
  const optionalGnome = isGnome && existing?.species === "Gnome" && normalizeRuleset(existing.ruleset) === R.id
    && !existing.features.some(isGnomeMarker);
  const gnomeDraft = gnomeEdit ?? savedGnome ?? {};
  const gnome = isGnome && gnomeDraft.lineage && gnomeDraft.ability
    ? { lineage: gnomeDraft.lineage, ability: gnomeDraft.ability } : undefined;
  const gnomeMarker = gnome && gnomeFeature(gnome);
  const gnomeChanged = gnomeMarker !== (savedGnome && gnomeFeature(savedGnome));
  const legacyElf = R.id === "5e-2014" && srdSpecies?.name === "High Elf";
  const isElf = legacyElf || (R.id === "5e-2024" && srdSpecies?.name === "Elf");
  const savedElf = existing && elfChoice(existing);
  const optionalElf = isElf && existing?.species === speciesName && !existing.features.some(isElfMarker);
  const draft = elfEdit ?? savedElf ?? {};
  const lineage = legacyElf ? "High Elf" : draft.lineage;
  const keen = isElf ? legacyElf ? "Perception" : draft.skill : undefined;
  const casting = legacyElf ? "int" : draft.ability;
  // Preserve a High Elf's Long Rest replacement across unrelated rebuilds.
  const elfCantrip = legacyElf ? draft.cantrip : lineage && (savedElf?.lineage === lineage
    ? savedElf.cantrip : ELF_LINEAGES[lineage][0]);
  const elf: ElfChoice | undefined = isElf && lineage && keen && casting && elfCantrip
    ? { lineage, skill: keen, ability: casting, cantrip: elfCantrip } : undefined;
  const deferred = optionalElf && !(legacyElf ? draft.cantrip : draft.lineage || draft.skill || draft.ability);
  const elfMarker = elf && elfFeature(elf, legacyElf);
  const elfChanged = elfMarker !== (savedElf && elfFeature(savedElf, R.id === "5e-2014"));
  const species = isElf && lineage === "Wood Elf" && srdSpecies ? { ...srdSpecies, speed: 35 } : srdSpecies ?? (hbSpecies
    ? { name: hbSpecies.name, speed: Number(/\d+/.exec(hbSpecies.info.Speed ?? "")?.[0] ?? 30), traits: [] as string[] }
    : undefined);
  const srdBackground = R.backgrounds.find((b) => b.name === backgroundName);
  const originList = srdBackground && initiateList({ background: backgroundName, ruleset: R.id });
  const savedInitiate = existing?.background === backgroundName && validInitiate(originList, existing.magicInitiate)
    ? existing.magicInitiate : undefined;
  const initiatePicks = savedInitiate ?? initiateDraft;
  const initiateDone = !originList || validInitiate(originList, initiatePicks)
    || (existing?.background === backgroundName && Object.keys(initiateDraft).length === 0);
  const hbBackground = homebrewBackgrounds.find((e) => e.name === backgroundName);
  const offerCustom = customAllowed(R.id, settings.allowedBackgrounds);
  const usingCustom = offerCustom && custom;
  const allowGM = !campaignId || settings.allowHomebrew === true;
  const granted = [...classSkills, ...(srdSpecies?.skills ?? []), ...speciesSkills, ...(!legacyElf && keen ? [keen] : [])];
  const customProblem = !usingCustom ? ""
    : homebrewBackgrounds.some(b => b.name.toLowerCase() === customName.trim().toLowerCase()) ? tr("Dieser Hintergrund existiert bereits.", "This background already exists.")
    : backgroundError(customName, customSkills, details, speciesName, granted, allowGM)
      || (cls && (classSkills.length !== cls.skillCount || classSkills.some(s => !cls.skills.includes(s))
        || speciesSkills.length !== (srdSpecies?.skillChoice ?? 0) || new Set(granted).size !== granted.length)
        ? tr("Prüfe die Anzahl und Auswahl deiner Klassen- und Volksfertigkeiten.", "Check your class and race skill choices and how many you selected.") : "");
  const background = usingCustom ? { ...CUSTOM_BACKGROUND, name: customName.trim(), skills: customSkills }
    : srdBackground ?? (hbBackground
    ? { name: hbBackground.name, abilities: [...ABILITIES], skills: [] as string[], feat: "" }
    : undefined);

  const visibleClasses = R.classes.filter((c) => !settings.allowedClasses?.length || settings.allowedClasses.includes(c.name));
  const visibleSpecies = R.species.filter((s) => !settings.allowedSpecies?.length || settings.allowedSpecies.includes(s.name));
  const visibleBackgrounds = R.backgrounds.filter((b) => !settings.allowedBackgrounds?.length || settings.allowedBackgrounds.includes(b.name));
  // Rolled ability sets: a tumbling animation, else the locked roll, else the copy stored on the character.
  const storedRolls = existing?.abilityRolls;
  const rolls: RollSet[] = ABILITY_KEYS.map((k, i) => {
    if (tumble[i]) return { dice: tumble[i], drop: -1 };
    const r = live(k);
    if (r) return { dice: r.dice, drop: r.drop ?? -1 };
    const s = storedRolls?.[i];
    return s ? { dice: s.dice, drop: s.drop } : { dice: [], drop: -1 };
  });
  const isRolled = (i: number) => !tumble[i] && rolls[i].dice.length > 0;
  const anyRolled = ABILITY_KEYS.some((_, i) => isRolled(i));

  // Editing keeps the stored method; once anything was rolled for a new character, only "roll" is left.
  const storedMethod = existing?.abilityMethod;
  const legacyEdit = Boolean(id && existing && !storedMethod);
  const allowedMethods: Method[] = id
    ? [storedMethod === "array" ? "array" : storedMethod === "pointbuy" ? "pointbuy" : "roll"]
    : anyRolled ? ["roll"]
    : (["array", "pointbuy", "roll"] as Method[])
      .filter((m) => !settings.abilityMethods?.length || settings.abilityMethods.includes(METHOD_KEY[m]));
  useEffect(() => {
    if (!id && anyRolled && method !== "roll") { setMethod("roll"); setManualEntry(false); }
  }, [id, anyRolled, method]);
  // Typing in table-rolled values: only for a new solo character before any digital roll.
  const manualAllowed = !campaignId && ((!id && !anyRolled) || (id && (storedMethod === "manual" || legacyEdit)));

  // --- ability scores ---
  const pool = method === "array" ? STANDARD_ARRAY : rolls.map((r, i) => (isRolled(i) ? total(r) : 0));
  const slots = method === "array" ? arraySlots : rollSlots;
  const setSlots = method === "array" ? setArraySlots : setRollSlots;
  const usesPool = method === "array" || (method === "roll" && !manualEntry);
  const base: Abilities = method === "pointbuy" ? pointBuy
    : !usesPool ? manual
    : Object.fromEntries(ABILITIES.map((a) => [a, slots[a] === null ? 0 : pool[slots[a]!]])) as Abilities;
  const scoresComplete = ABILITIES.every((a) => base[a] > 0);
  const pointsSpent = ABILITIES.reduce((s, a) => s + POINT_COST[pointBuy[a]], 0);

  const chosenSubclass = level >= R.subclassLevel(className) ? subclass || undefined : undefined;
  const sameOrigin = existing && existing.className === className && existing.species === speciesName && existing.level === level;
  const sameProgression = sameOrigin && (existing.subclass ?? undefined) === chosenSubclass;
  // Creation metadata predates level-up gains. Reuse the final sheet scores when the
  // relevant choices are unchanged, without reapplying origin bonuses or the creation cap.
  const storedBase = existing?.abilityBase ?? existing?.abilities;
  const storedChoices = existing?.abilityBonus?.choice ?? [];
  const allocation = { plus2, plus1, ...(triple && { triple }) };
  const finalOnly = !!existing && (!existing.abilityMethod || !existing.abilityBase);
  const sameBonus = sameAllocation(allocation, existing?.abilityBonus);
  const sameBase = !!storedBase && ABILITIES.every(a => storedBase[a] === base[a]);
  const keepScores = existing && existing.species === speciesName
    && sameBase
    && (R.abilityBonusSource === "species"
      ? asiPicks.length === storedChoices.length && asiPicks.every(a => storedChoices.includes(a))
      : sameProgression && (finalOnly || sameBonus));
  const revised = R.abilityBonusSource === "background";
  const prior = revised && sameProgression && sameBase && !finalOnly ? existing : undefined;
  const adjusted = revisedScores(base, allocation, prior);
  // A legacy allocation can remain unspecified. Never add points on top of
  // a final-only manual score, or require backfilling merely to rename a sheet.
  const retainAllocation = keepScores && existing.background === backgroundName;
  const bonusIssue = !revised || !background || finalOnly || retainAllocation ? undefined
    : allocationIssue(background.abilities, base, allocation)
      ?? (adjusted.overflow ? tr("Diese Verteilung würde einen Stufenbonus verdrängen. Wähle andere Attribute.", "This allocation would replace a level-up bonus. Choose different abilities.") : undefined);
  const abilities = keepScores ? { ...existing.abilities } : revised && !finalOnly ? adjusted.scores : { ...base };
  if (!keepScores && !revised) {
    for (const a of ABILITIES) abilities[a] += srdSpecies?.asi?.[a] ?? 0;
    for (const a of asiPicks) abilities[a] += srdSpecies?.asiChoice?.amount ?? 0;
  }
  const sporesOptions = sporesImports(homebrew, className, allowSpores);
  const spores = selectedSpores(homebrew, className, chosenSubclass, sporesPackId, allowSpores);
  const retainSpores = !!existing?.sporesPackId && existing.sporesPackId === sporesPackId
    && chosenSubclass === SPORES_CIRCLE && existing.className === className;

  // --- hit points per campaign hpMethod (default: average) ---
  const hpMethod = settings.hpMethod ?? "average";
  // Locked HP rolls for levels 2..level (stored die value capped to this class's die).
  const hpRolls = cls ? Array.from({ length: level - 1 }, (_, i) => live(hpKey(i + 2))?.total)
    .map((v) => (v === undefined ? undefined : Math.min(v, cls.hitDie))) : [];
  const { maxHp, keepRolledHp } = rebuildHp(R, {
    className, level, con: abilities.con || 10, species: speciesName, subclass: chosenSubclass, method: hpMethod, rolls: hpRolls,
  }, existing);
  const hpRollsMissing = Boolean(hpMethod === "roll" && cls && level > 1 && !keepRolledHp && hpRolls.some((v) => v === undefined));
  const [hpBusy, setHpBusy] = useState(false);

  /** Rolls the missing HP dice once each and locks them. */
  async function rollHp() {
    if (!cls || hpBusy) return;
    setHpBusy(true);
    try {
      for (let n = 2; n <= level; n++) {
        if (live(hpKey(n))) continue;
        await rollLocked(hpKey(n), { label: `Hit Points Level ${n} (d${cls.hitDie})`, sides: cls.hitDie, count: 1 });
      }
    } catch { setError("roll"); }
    setHpBusy(false);
  }

  /** One locked roll (Firestore); in the signed-out dev preview a local stand-in. */
  async function rollLocked(key: string, opts: { label: string; sides: number; count: number; dropLowest?: boolean }) {
    if (scope) {
      const r = await lockRoll(scope, key, { ...opts, characterId: id ?? draftId, characterName: name.trim() || undefined });
      setRollRecs((m) => ({ ...m, [key]: r }));
      return r;
    }
    const dice = Array.from({ length: opts.count }, () => rollDie(opts.sides));
    const drop = opts.dropLowest ? dice.indexOf(Math.min(...dice)) : undefined;
    const r = { uid: "", key, label: opts.label, sides: opts.sides, dice, drop,
      total: dice.reduce((s, d, i) => (i === drop ? s : s + d), 0) } as RollRecord;
    setLocalRolls((m) => ({ ...m, [key]: r }));
    // Preview without a login: still show the dice (no log without a campaign).
    emitRoll({
      result: { expression: `${opts.count}d${opts.sides}`, mode: "normal", total: r.total, modifier: 0, nat20: false, nat1: false,
        rolls: dice.map((value, i) => ({ sides: opts.sides, value, kept: i !== drop })) },
      label: opts.label, kind: key === "gold" ? "gold" : key.startsWith("ab") ? "builder" : "hp", campaignId: null, locked: true,
    });
    return r;
  }

  // --- starting gold per campaign startGold.mode (default: class amount) ---
  const goldMode = settings.startGold?.mode === "rolled" ? "roll" : settings.startGold?.mode ?? "class";
  const goldSpec = R.startingGold(className);
  const goldRoll = (live("gold")?.total ?? 0) * goldSpec.mult;
  const [goldBusy, setGoldBusy] = useState(false);
  const rollGold = async () => {
    setGoldBusy(true);
    try { await rollLocked("gold", { label: `Startgold (${goldSpec.count}d${goldSpec.sides} × ${goldSpec.mult} GP)`, sides: goldSpec.sides, count: goldSpec.count }); } catch { setError("roll"); }
    setGoldBusy(false);
  };
  // SRD 5.1 starting wealth: the average, or one locked roll of the class dice.
  const goldRolls = goldMode === "roll" || (R.id === "5e-2014" && goldMode === "class");
  const startGold = goldMode === "fixed" ? settings.startGold?.gp ?? 0
    : goldMode === "roll" || (goldRolls && goldRoll) ? goldRoll : R.startingGold(className).fixed;

  // --- starting equipment (new characters only; an existing character keeps its inventory) ---
  const catalog = useItemCatalog(R.id, !!cls && (!id || step === "equipment"));
  const classPkgs = !id && cls ? classPackages(R.id, cls.name) : [];
  const classPkg = classPkgs.find((p) => p.key === classEquip.pkg) ?? classPkgs[0];
  const kitName = usingCustom ? "Acolyte" : srdBackground?.name;
  const bgPkgs = !id && kitName && !classPkg?.dropsBackground ? backgroundPackages(R.id, kitName) : [];
  const bgPkg = bgPkgs.find((p) => p.key === bgEquip.pkg) ?? bgPkgs[0];
  const equipOpen = [...openPicks(classPkg, classEquip), ...openPicks(bgPkg, bgEquip)];
  const resolved = !id && catalog && classPkg ? resolveEquipment(R.id, catalog, [
    { pkg: classPkg, sel: classEquip, gp: classPkg.gold ? startGold : undefined },
    ...(bgPkg ? [{ pkg: bgPkg, sel: bgEquip }] : []),
  ]) : undefined;
  const equipment = existing ? existing.equipment : resolved?.text ?? [];
  const inventory = existing ? (Array.isArray(existing.items) ? existing.items : []) : resolved?.items ?? [];
  const equipmentName = (item: (typeof inventory)[number]) => {
    const entry = item.srd && catalog?.items.find(i => i.id === item.srd);
    if (entry && entry.name === item.name) return itemText(entry, R.id).name;
    // Starting packages can override the catalog name; never reinterpret an edited or custom item.
    return existing ? item.name : rule(item.name);
  };
  const sameModifiers = sameProgression && ABILITIES.every(a => mod(existing.abilities[a]) === mod(abilities[a]));
  const ac = sameModifiers ? existing.ac : characterArmorClass(R, { className, level, subclass: chosenSubclass, abilities }, splitEquipment(equipment).items, inventory).total;

  // --- Weapon Mastery (SRD 5.2): new characters choose; an edit keeps valid choices and may fill missing ones ---
  const masteryMax = masteryCount(R.id, className, level);
  const masteryKept = existing && existing.className === className ? chosenMasteries({ ...existing, ruleset: R.id, className, level }) : [];
  const masteryPicks = masteryMax ? (masteryDraft ?? masteryKept).slice(0, masteryMax) : [];
  const masteryDone = !masteryMax || masteryPicks.length === masteryMax || (!!existing && masteryDraft === undefined);
  const carriedWeapons = inventory.flatMap((i) => (i.weapon && (i.base ?? i.srd) ? [i.base ?? i.srd!] : []));

  const proficient = [...new Set([...(background?.skills ?? []), ...granted])];
  // Multiclass sheets never enter this editor. Keep the primary class's feat grants separate from base skills.
  const sameClass = existing && existing.className === className;
  const skilledPicks = sameClass ? skilledGrants(R, className, Math.min(existing.level, level), existing.features)
    .flatMap(grant => grant.picks) : [];
  const skilledSkills = skilledPicks.filter(isSkill);
  const skilledTools = skilledPicks.filter(p => !isSkill(p));
  const otherSkills = [...new Set([...proficient, ...skilledSkills])];
  const expertiseMax = R.expertiseCount(className, level);
  const goliath = revised && srdSpecies?.name === "Goliath";
  const oldGoliath = revised && existing?.species === "Goliath" ? existing : undefined;
  const savedGiant = giantChoice(oldGoliath?.features);
  const giant = goliath ? GIANTS.find(g => g.id === (ancestryDraft ?? savedGiant?.id)) : undefined;
  // Older sheets can defer the choice; a rebuild cannot erase a saved ancestry.
  const optionalGiant = oldGoliath && !oldGoliath.features.some(isGiantMarker);
  const giantMissing = goliath && !optionalGiant && !giant;
  const dragonborn = srdSpecies?.name === "Dragonborn";
  const oldDragonborn = existing?.species === "Dragonborn" ? existing : undefined;
  const savedDragon = dragonChoice(oldDragonborn?.features);
  const dragon = dragonborn ? DRAGONS.find(d => d.id === (ancestryDraft ?? savedDragon?.id)) : undefined;
  const optionalDragon = oldDragonborn && !oldDragonborn.features.some(isDragonMarker);
  const dragonMissing = dragonborn && !optionalDragon && !dragon;
  const takenSkills = [...classSkills, ...(background?.skills ?? []), ...skilledSkills];
  const elfIssue = keen && takenSkills.includes(keen)
    ? tr(`Scharfe Sinne: ${rule(keen)} ist bereits vergeben. Ändere die Fertigkeitsauswahl.`, `Keen Senses: ${keen} is already taken. Change your skill choices.`)
    : isElf && !elf && !deferred
      ? legacyElf ? tr("Wähle einen Magier-Zaubertrick.", "Choose a Wizard cantrip.")
        : tr("Wähle die elfische Abstammung, eine Fertigkeit und ein Zauberattribut.", "Choose your Elven Lineage, skill and spellcasting ability.")
      : undefined;
  const gnomeIssue = isGnome && !gnome && (!optionalGnome || gnomeDraft.lineage || gnomeDraft.ability)
    ? tr("Wähle die gnomische Abstammung und ein Zauberattribut.", "Choose your Gnomish Lineage and spellcasting ability.")
    : undefined;
  const tieflingIssue = isTiefling && !tiefling && (!optionalTiefling || tieflingDraft.lineage || tieflingDraft.ability || tieflingDraft.size)
    ? tr("Wähle dein unholdisches Erbe, ein Zauberattribut und eine Größenkategorie.", "Choose your Fiendish Legacy, spellcasting ability and size.")
    : undefined;
  const ancestryMissing = giantMissing || dragonMissing || !!elfIssue || !!gnomeIssue || !!tieflingIssue;
  const human = revised && speciesName === "Human";
  const optionalHuman = existing?.species === "Human" && !existing.humanOriginFeat;
  const humanOriginFeat = human ? completeOrigin(humanDraft) : undefined;
  const trained = humanOriginFeat?.feat === "Skilled" ? [...new Set([...otherSkills, ...humanOriginFeat.skills])] : otherSkills;
  const expertiseOptions = className === "Wizard" ? trained.filter((s) => SCHOLAR_SKILLS.includes(s)) : trained;
  const chosenExpertise = expertise.filter((s) => expertiseOptions.includes(s)).slice(0, expertiseMax);

  // --- spells: only the class list up to the highest castable level (+ homebrew if allowed) ---
  const highest = Math.max(0, ...R.spellSlots(className, level).map((r) => r.spellLevel));
  const terrains = landTerrains(R.id, className, level, chosenSubclass);
  const terrainCandidate = landTerrain ?? existing?.landTerrain;
  const terrain = terrainCandidate && terrains.includes(terrainCandidate) ? terrainCandidate : undefined;
  const beforeGains = subclassSpellBenefits(R, className, level, chosenSubclass);
  const bonusChoices = landCantripChoices(spells, R.cantrips(className, level));
  const bonus = beforeGains.bonusCantrips ? (landCantrip ?? existing?.landBonusCantrip) : undefined;
  const gains = subclassSpellBenefits(R, className, level, chosenSubclass, terrain, bonus, spores?.spores);
  const chosenSpells = spells.filter((n) => !gains.fixed.has(n));
  const warlock = className === "Warlock";
  const sorcerer = className === "Sorcerer";
  const oldCaster = (warlock || sorcerer) && existing?.className === className ? existing : undefined;
  const oldWarlock = warlock ? oldCaster : undefined;
  const oldSorcerer = sorcerer ? oldCaster : undefined;
  // Keep level-up and custom choices when regenerating class, species and origin features.
  const oldFeatures = oldCaster && new Set(R.featuresFor(className, oldCaster.level, oldCaster.subclass).map(f => f.name));
  const oldFeat = existing && R.getBackground(existing.background)?.feat;
  const originIndex = oldFeat ? existing?.features.indexOf(`${oldFeat} (Feat)`) : -1;
  // A Sorcerer downlevel rebuilds from the lower class table. Untiered extras
  // can include feats from lost levels; restore only the validated Metamagic picks.
  const extras = oldSorcerer && level < oldSorcerer.level ? [] : oldCaster?.features.filter((f, i) => !oldFeatures?.has(f) && i !== originIndex
    && !(level < oldCaster.level && (f.endsWith(" (Feat)") || f.endsWith(" (Fighting Style)")))
    && !f.endsWith(` (${oldCaster.species})`)
    && (oldCaster.subclass === chosenSubclass || !f.endsWith(" (Unterklasse)"))) ?? [];
  const keepFeatures = sameOrigin && (!(warlock || sorcerer) || sameProgression)
    && (existing.background === backgroundName || (R.id === "5e-2014" && sameProgression));
  const otherFeats = sameProgression || keepFeatures ? existing.features.filter((_, i) => i !== originIndex) : extras;
  const gaming = bgPkg && chosenSlots(bgPkg, bgEquip).find(({ slot }) => slot.kind === "pick" && slot.pick === "gaming");
  const gamingTool = gaming && catalog?.items.find(i => i.id === bgEquip.picks[gaming.key])?.name;
  const backgroundTool = fixedBackgroundTool(backgroundName) ?? gamingTool;
  const fixedTools = classTools(className);
  const otherTools = [...fixedTools, ...skilledTools, ...(gamingTool ? [gamingTool] : [])];
  const duplicate = skilledPicks.find(p => proficient.includes(p) || fixedTools.includes(p) || p === backgroundTool);
  const conflictStep = !duplicate ? undefined
    : background?.skills.includes(duplicate) || duplicate === backgroundTool ? "background"
    : classSkills.includes(duplicate) || fixedTools.includes(duplicate) ? "class" : "species";
  const skilledIssue = conflictStep ? `${stepLabels[conflictStep]}: ${tr(`${rule(duplicate)} ist bereits durch Begabt abgedeckt.`, `${duplicate} is already covered by Skilled.`)}` : undefined;
  const later = retainedInitiates(existing, className, level);
  const humanList = humanOriginFeat?.feat === "Magic Initiate" ? humanOriginFeat.list : undefined;
  const conflictList = INITIATE_LISTS.find(l => later[l] && (l === originList || l === humanList));
  const humanIssue = conflictList ? tr(`Eingeweihter der Magie: ${rule(conflictList)} ist bereits durch ein Talent vergeben.`, `Magic Initiate: ${conflictList} is already granted by a feat.`)
    : !human || (optionalHuman && !humanDraft) ? undefined
    : humanDraft?.feat === "Magic Initiate" && !humanOriginFeat ? tr("Vervollständige Eingeweihter der Magie für Vielseitig.", "Complete Magic Initiate for Versatile.")
    : humanOriginProblem(humanOriginFeat, backgroundName, otherFeats, otherSkills, otherTools);
  const humanSpells = humanOriginFeat?.feat === "Magic Initiate" ? humanOriginFeat.picks : undefined;
  const hasMeta = sorcerer && metaCount(R.id, level) > 0;
  const savedMeta = metaKnown(oldSorcerer?.features);
  const metamagic = hasMeta ? metaEdit ?? savedMeta : [];
  const unchangedMeta = oldSorcerer?.level === level && !metaEdit;
  const metaIssue = hasMeta ? metaProblem(R.id, level, metamagic) : undefined;
  const metaError = unchangedMeta ? undefined : metaIssue;
  const hasArcanum = warlock && level >= 11;
  const oldArcanum = arcanumKnown(oldWarlock?.features);
  const arcana = hasArcanum ? arcanumEdit ?? oldArcanum.filter(n => arcanumGrades(level).includes(R.getSpell(n)?.level ?? 0)) : [];
  const keepArcanum = oldWarlock?.level === level && !arcanumEdit;
  const arcanumIssue = hasArcanum ? arcanumProblem(R, level, arcana) : undefined;
  const arcanumError = keepArcanum ? undefined : arcanumIssue;
  const hasInvocations = warlock && invocationCountFor(R, level) > 0;
  const savedInvocations = invocationDraft(hasInvocations ? extras : []);
  // Dropping below the 2014 Pact Boon level must also remove the now-hidden book choices.
  const invocations = invocationEdit ?? (R.id === "5e-2014" && level < 3
    ? { ...invocationDraft([]), picks: savedInvocations.picks } : savedInvocations);
  const lessonName = "Lessons of the First Ones: Magic Initiate";
  const takesLesson = revised && hasInvocations && invocations.picks.includes(lessonName);
  const originalList = INITIATE_LISTS.find(l => oldWarlock?.laterInitiates?.[l]?.level === 0);
  const chooseLesson = takesLesson && !originalList && !savedInvocations.picks.includes(lessonName);
  const lessonLists = INITIATE_LISTS.filter(l => !later[l] && l !== originList && l !== humanList);
  let lessonIssue: string | undefined;
  if (takesLesson && originalList) {
    later[originalList] = oldWarlock!.laterInitiates![originalList]!;
    if (!lessonLists.includes(originalList)) lessonIssue = tr(`Eingeweihter der Magie: ${rule(originalList)} ist schon vergeben. Ändere die Herkunft oder die Anrufung.`, `Magic Initiate: ${originalList} is already taken. Change the origin or invocation.`);
  } else if (chooseLesson) {
    const { list, picks } = lessonMagic;
    if (list && lessonLists.includes(list) && validInitiate(list, picks)) {
      later[list] = { className, level: 0, picks };
    } else lessonIssue = tr("Vervollständige Eingeweihter der Magie für Lektionen der Ältesten.", "Complete Magic Initiate for Lessons of the First Ones.");
  }
  const laterSpells = Object.values(later).flatMap(({ picks }) => [picks.cantrip1, picks.cantrip2, picks.spell]);
  const invocationInput = {
    noInitiateList: !lessonLists.length && !takesLesson,
    trainingOptions: availableTraining(backgroundName, [...trained, ...otherTools,
      ...(humanOriginFeat?.feat === "Skilled" ? humanOriginFeat.tools : [])]),
    allowBareTraining: savedInvocations.picks.includes(LESSON_SKILLED) && !savedInvocations.training?.length,
    rules: R, level, spells: chosenSpells, background: background?.name, otherFeatures: humanOriginFeat ? [...extras, humanOriginFeat.feat + " (Feat)"] : extras,
    otherPrepared: [...laterSpells, ...(humanSpells ? [humanSpells.cantrip1, humanSpells.cantrip2, humanSpells.spell] : []),
      ...(validInitiate(originList, initiatePicks) ? [initiatePicks.cantrip1, initiatePicks.cantrip2, initiatePicks.spell] : [])],
  };
  // An unrelated edit must not force a migration of older, incomplete or free-text choices.
  // A pre-grant Warlock may have counted Contact Other Plane. Keep the stored list
  // on unrelated edits so the DM review sees no spell or invocation migration.
  const priorPicks = oldWarlock?.spells.filter(n => !gains.fixed.has(n));
  const unchangedWarlock = humanDraft === oldWarlock?.humanOriginFeat && oldWarlock?.level === level && !invocationEdit
    && (R.id === "5e-2014" || (oldWarlock.background === background?.name && !Object.keys(initiateDraft).length))
    && priorPicks?.length === chosenSpells.length && chosenSpells.every(n => priorPicks.includes(n));
  const keepPatronList = unchangedWarlock && sameProgression && gains.fixed.has(PATRON_SPELL)
    && oldWarlock.spells.includes(PATRON_SPELL) && normalizeRuleset(oldWarlock.ruleset) === R.id;
  const invocationIssue = hasInvocations ? invocationProblem(invocationInput, invocations) : undefined;
  const invocationError = lessonIssue ?? (unchangedWarlock ? lessonProblem(invocationInput, invocations) : invocationIssue);
  const invocationSummary = [
    rule(invocations.boon), ...invocations.picks.map(pick => pick.split(": ").map(value => R.getSpell(value) ? spellLabel(value) : rule(value)).join(": ")),
    ...Object.values(later).filter(g => !g.level).flatMap(g => [g.picks.cantrip1, g.picks.cantrip2, g.picks.spell].map(spellLabel)),
    ...(invocations.training ?? []).map(rule), ...invocations.cantrips.map(spellLabel), ...invocations.rituals.map(spellLabel),
  ].filter(Boolean).join(", ");
  const savantWho = { ruleset: R.id, className, subclass: chosenSubclass, level };
  const existingEvoker = existing && hasEvocationSavant(existing);
  const oldSavant = hasEvocationSavant(savantWho) ? existing?.savantSpells : undefined;
  // Only the guided level-up can select a new tier on an existing Evoker.
  const savantChoices = existingEvoker ? [] : savantPicks(R, savantWho, existing ?? undefined);
  const pickedSavant = applySavantPicks(oldSavant ?? {}, savantChoices, savantDraft);
  const savant = Object.keys(pickedSavant).length ? pickedSavant : undefined;
  const savantNames = Object.values(pickedSavant);
  const savantDone = savantChoices.every(p => p.level !== undefined || !!pickedSavant[p.key])
    && validSavantSpells(R, savantWho, savant, chosenSpells);
  const hasLore = hasLoreSpells(className, level, chosenSubclass);
  const oldLore = existing?.loreSpells;
  const lorePicks = hasLore ? oldLore ?? loreDraft ?? [] : [];
  const lorePool = hasLore ? loreSpellOptions(R, oldLore ? level : LORE_LEVEL, chosenSpells) : [];
  const loreDone = !hasLore || validLoreSpells(lorePicks, lorePool);
  const orders = orderOptions(R.id, className);
  const oldFighter = sameClass && className === "Fighter" ? existing : undefined;
  const fighter = className === "Fighter" ? fighterChoices(R.id, oldFighter, level, chosenSubclass,
    oldFighter && level >= oldFighter.level ? oldFighter.features : [], fighterDraft, false) : undefined;
  const warrior = warriorStyle(R.id, className, level, sameClass ? existing : undefined,
    sameClass && level >= existing.level ? existing.features : [], warriorDraft, false);
  const savedOrder = sameClass ? orderFor(R.id, className, existing.features) : undefined;
  const order = savedOrder ?? (orderDraft && orders.includes(orderDraft) ? orderDraft : undefined);
  // Older sheets can defer this choice without blocking unrelated edits.
  const orderMissing = orders.length > 0 && !sameClass && !order;
  const powers = powerOptions(R.id, className, level);
  const deferPower = sameClass && powerOptions(R.id, className, existing.level).length > 0;
  const savedPower = deferPower && powers.length ? powerFor(R.id, className, existing.level, existing.features) : undefined;
  const power = savedPower ?? (powerDraft && powers.includes(powerDraft) ? powerDraft : undefined);
  const powerMissing = powers.length > 0 && !deferPower && !power;
  const maxCantrips = R.cantrips(className, level) + orderExtra(order);
  const hunterWho = { ruleset: R.id, className, level, subclass: chosenSubclass };
  const hunterOptions = hunterGroups(hunterWho);
  const hunterChoices = addHunterChoices(hunterWho, existing?.hunterChoices, hunterDraft);
  const hunterComplete = hunterOptions.every(group => hunterPick(group, hunterChoices));
  const landDone = (!terrains.length || !!terrain) && (!gains.bonusCantrips || !!bonus);
  const dmReview = !!existing?.campaignId && !!user && campaignOwner !== user.uid
    && campaignMembers.includes(user.uid) && settings.freeEdit !== true;
  const terrainEditLocked = !!existing?.landTerrain && (R.id !== "5e-2014" || !dmReview);
  const { count: maxPrepared, kind: spellCountKind } = R.spellCount(className, level, abilities);
  const homebrewSpells = isCaster && settings.allowHomebrew ? homebrew.filter((e) => fitsRuleset(e.source, ruleset) && e.type === "spell" && !R.getSpell(e.name) && !gains.prepared.has(e.name) && (e.level ?? 1) <= highest).map((e): SpellCard => ({
      name: e.name, level: e.level ?? 1, school: e.school ?? "Homebrew", castingTime: e.info.Zeitaufwand ?? "",
      ritual: false, concentration: (e.info.Dauer ?? "").includes("Concentration"), range: e.info.Reichweite ?? "",
      duration: e.info.Dauer ?? "", components: e.info.Komponenten ?? "", description: e.entriesText, homebrew: e,
    })) : [];
  const levelOf = (n: string) => R.getSpell(n)?.level ?? homebrewSpells.find(s => s.name === n)?.level ?? 1;
  const secrets = bardSecrets(R, className, level, abilities, chosenSpells, levelOf);
  // A legacy list must still allow unrelated edits, but changing it requires a legal selection.
  const unchangedList = sameProgression && existing.spells.length === chosenSpells.length
    && existing.spells.every((n, i) => n === chosenSpells[i]);
  const spellPool: SpellCard[] = !isCaster ? [] : [
    ...(secrets?.pool ?? subclassSpellChoices(R, className, gains, chosenSpells)).filter((s) => !lorePicks.includes(s.name) && !savantNames.includes(s.name) && s.level <= highest && (s.level > 0 || maxCantrips > 0)),
    ...homebrewSpells,
  ];
  const unavailable = className === "Bard" ? chosenSpells.filter(n => !spellPool.some(s => s.name === n)) : [];
  const chosenCantrips = secrets?.cantrips ?? chosenSpells.filter((n) => levelOf(n) === 0).length;
  // Keep the draft when changing roles so the player decides which cantrip to drop.
  const orderCantripError = orders.length > 0 && chosenCantrips > maxCantrips && !(unchangedList && order === savedOrder)
    ? tr(`Höchstens ${maxCantrips} Zaubertricks erlaubt. Wähle die überzähligen unter Zauber ab.`, `You can have at most ${maxCantrips} cantrips. Remove the extras under Spells.`)
    : !savedOrder && orderExtra(order) && chosenCantrips < maxCantrips
      ? tr(`Wähle für ${rule(order)} insgesamt ${maxCantrips} Zaubertricks unter Zauber.`, `For ${order}, choose a total of ${maxCantrips} cantrips under Spells.`) : undefined;
  const chosenLeveled = secrets?.known ?? chosenSpells.length - chosenCantrips;
  // The level selector keeps the draft, including any previously selected Secrets.
  const lostSecrets = className === "Bard" && level < 10 && (unavailable.some(n => R.getSpell(n))
    || chosenCantrips > maxCantrips || chosenLeveled > maxPrepared);
  const secretError = unchangedList ? undefined : lostSecrets
    ? tr("Prüfe Zauberliste und Anzahl: Magische Geheimnisse gibt es erst ab Bardenstufe 10.", "Check your spell list and count: Magical Secrets requires Bard level 10.") : secrets?.problem;
  const spellFull = (s: SpellCard) => secrets ? !secrets.allows(s.name, s.level)
    : s.level === 0 ? chosenCantrips >= maxCantrips : chosenLeveled >= maxPrepared;
  const spellsDone = !isCaster || (!orderCantripError && !secretError && loreDone && savantDone && !invocationError && !arcanumError && !metaError && chosenCantrips >= maxCantrips && chosenLeveled >= maxPrepared);
  // Keep the canonical card for filters, selection and saves. Only load translated bodies on the spell step.
  const query = search.trim().toLocaleLowerCase(formatLocale());
  const shownSpells = step !== "spells" ? [] : spellPool.filter((s) =>
    (maxCantrips > 0 && spellTab === "cantrip" ? s.level === 0 : s.level > 0)
    && (levelFilter === "all" || s.level === levelFilter)
    && (!schoolFilter || s.school === schoolFilter)
    && (!timeFilter || s.castingTime.split(/ or (?=\d+ (?:minute|hour))/i).some(time => timeKind(time) === timeFilter)))
    .map(s => {
      if (s.homebrew) return { s, display: { ...s, description: entryText(s.homebrew) } };
      const detail = R.getSpell(s.name);
      return { s, display: detail ? spellText(detail, R.id) : s };
    })
    .filter(({ s, display }) => !query || `${display.name} ${display.description} ${s.name} ${s.description}`.toLocaleLowerCase(formatLocale()).includes(query))
    .sort((a, b) => a.s.level - b.s.level || a.display.name.localeCompare(b.display.name, formatLocale()));

  function toggleSpell(s: SpellCard) {
    setSpells((list) => {
      if (list.includes(s.name)) return list.filter((n) => n !== s.name);
      if (gains.prepared.has(s.name) || lorePicks.includes(s.name) || savantNames.includes(s.name)) return list;
      const full = spellFull(s);
      return full ? list : [...list, s.name];
    });
  }

  function chooseClass(next: string) {
    setBrowse(false);
    setOpenCard("");
    if (next === className) return;
    setClassName(next);
    setOrderDraft(undefined); setPowerDraft(undefined); setFighterDraft({}); setWarriorDraft({});
    setClassSkills([]);
    setSpells([]);
    setInvocationEdit(undefined); setArcanumEdit(undefined); setMetaEdit(undefined);
    setSavantDraft({});
    setSubclass("");
    setSporesPackId(undefined);
    setHunterDraft(undefined);
    setLandTerrain(undefined);
    setLandCantrip(undefined);
    setExpertise([]);
    setClassEquip({ pkg: "", options: {}, picks: {} });
    setMasteryDraft(undefined);
  }

  function chooseSpecies(next: string) {
    setBrowse(false);
    setOpenCard("");
    if (next === speciesName) return;
    setSpeciesSkills([]);
    setAsiPicks([]);
    setHumanDraft(undefined);
    setAncestryDraft(undefined); setElfEdit(undefined); setGnomeEdit(undefined); setTieflingEdit(undefined);
    setSpeciesName(next);
  }

  function chooseBackground(next: string, isCustom = false) {
    setBrowse(false);
    setOpenCard("");
    if (next === backgroundName && custom === isCustom) return;
    setCustom(isCustom);
    setInitiateDraft({});
    setBgEquip({ pkg: "", options: {}, picks: {} });
    const skills = R.backgrounds.find((b) => b.name === next)?.skills ?? [];
    setBackgroundName(next);
    setTriple(undefined);
    setPlus2("");
    setPlus1("");
    setClassSkills((list) => list.filter((s) => !skills.includes(s)));
    setSpeciesSkills((list) => list.filter((s) => !skills.includes(s)));
  }

  function switchMethod(next: Method) {
    setMethod(next);
    setPicked(null);
    if (next === "array") setArraySlots(ARRAY_SLOTS);
    if (next === "pointbuy") setPointBuy(ALL_EIGHT);
  }

  /** Put pool value `index` on `ability`; the ability that held it gets this ability's old value (swap). */
  function place(index: number, ability: Ability) {
    if (method === "roll" && !isRolled(index)) return;
    setSlots((s) => {
      const holder = ABILITIES.find((x) => s[x] === index);
      const next = { ...s, [ability]: index };
      if (holder && holder !== ability) next[holder] = s[ability];
      return next;
    });
    setPicked(null);
  }

  function tapAbility(a: Ability) {
    if (picked !== null) place(picked, a);
    else if (slots[a] !== null) setPicked(slots[a]);
  }

  /** 4d6 drop lowest, each set exactly once: a short tumble, then the locked result from Firestore. */
  async function rollSets(indices: number[]) {
    const todo = indices.filter((i) => !rolling.includes(i) && !isRolled(i));
    if (!todo.length) return;
    setRolling((r) => [...r, ...todo]);
    const shake = () => setTumble((t) => ({ ...t, ...Object.fromEntries(todo.map((i) => [i, Array.from({ length: 4 }, () => rollDie(6))])) }));
    shake();
    const timer = window.setInterval(shake, 70);
    const minTime = new Promise((res) => window.setTimeout(res, 650));
    try {
      await Promise.all([minTime, ...todo.map((i) =>
        rollLocked(ABILITY_KEYS[i], { label: `Attributswurf ${i + 1} (4d6, niedrigster fällt weg)`, sides: 6, count: 4, dropLowest: true }))]);
    } catch {
      setError("roll");
    } finally {
      window.clearInterval(timer);
      setTumble((t) => Object.fromEntries(Object.entries(t).filter(([k]) => !todo.includes(Number(k)))));
      setRolling((r) => r.filter((i) => !todo.includes(i)));
    }
  }

  const toggle = (list: string[], value: string) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

  function validationMessage() {
    if (chosenSubclass && sporesPackId && !spores && !retainSpores) return tr("Der gewählte TCE-Import ist nicht verfügbar.", "The selected TCE import is unavailable.");
    if (elfIssue) return elfIssue;
    if (tieflingIssue) return tieflingIssue;
    if (gnomeIssue) return gnomeIssue;
    if (giantMissing) return tr("Wähle eine riesische Abstammung.", "Choose a Giant Ancestry.");
    if (dragonMissing) return tr("Wähle eine drakonische Abstammung.", "Choose a Draconic Ancestry.");
    if (warrior?.problem) return warrior.problem;
    if (fighter?.problem) return fighter.problem;
    if (orderMissing) return tr(`Wähle die Rolle für ${rule(orderTitle(orders[0]))}.`, `Choose a role for ${orderTitle(orders[0])}.`);
    if (powerMissing) return tr(`Wähle eine Option für ${rule(powerTitle(className))}.`, `Choose an option for ${powerTitle(className)}.`);
    if (orderCantripError) return orderCantripError;
    if (!hunterComplete) return tr("Vervollständige deine Entscheidungen für den Jäger.", "Complete your Hunter choices.");
    if (customProblem) return customProblem;
    if (bonusIssue) return bonusIssue;
    if (skilledIssue) return skilledIssue;
    if (humanIssue) return humanIssue;
    if (!initiateDone) return tr("Vervollständige deine Zauberauswahl für Eingeweihter der Magie.", "Complete your spell choices for Magic Initiate.");
    if (!landDone) return tr("Vervollständige deine Entscheidungen für den Zirkel des Landes.", "Complete your Circle of the Land choices.");
    if (!savantDone) return tr("Prüfe deine Zauberauswahl für Gelehrter der Hervorrufungsmagie.", "Check your Evocation Savant spell choices.");
    if (metaError) return metaError;
    if (arcanumError) return arcanumError;
    if (invocationError) return invocationError;
    if (secretError) return secretError;
    if (!loreDone) return tr(`Prüfe deine Zauberauswahl für ${rule(loreFeature(R))}.`, `Check your spell choices for ${loreFeature(R)}.`);
    if (asiPicks.length !== (srdSpecies?.asiChoice?.count ?? 0) || speciesSkills.length !== (srdSpecies?.skillChoice ?? 0)) return tr("Wähle alle zusätzlichen Volksattribute und Fertigkeiten.", "Choose all additional racial ability increases and skills.");
    if (existing && campaignId && normalizeRuleset(existing.ruleset) !== normalizeRuleset(settings.ruleset)) return tr("Regelwerke stimmen nicht überein. Erstelle einen neuen Charakter für diese Kampagne.", "Rulesets do not match. Create a new character for this campaign.");
  }

  async function save() {
    if (!user || !rulesReady || !cls || !species || !background) return;
    if (validationMessage()) { setError("validation"); return; }
    setSaving(true);
    setError(undefined);
    const originFeat = background.feat ? [`${background.feat} (Feat)`] : [];
    const features = [
      ...R.featuresFor(cls.name, level, chosenSubclass).map((f) => f.name),
      ...species.traits.map((t) => `${t} (${species.name})`),
      ...originFeat,
    ];
    // 2014 background details live separately. Even a rename or a switch to Acolyte
    // must retain level-up choices (styles, feats, Metamagic, invocations).
    const baseFeatures = keepFeatures
      ? existing.features
      // Only replace the origin grant. A second matching tag can be a separate level-up choice.
      : sameProgression ? [...originFeat, ...existing.features.filter((_, i) => i !== originIndex)]
      : [...features, ...extras];
    const casterFeatures = warlock && !unchangedWarlock ? withInvocations(baseFeatures, invocations)
      : sorcerer && !unchangedMeta ? withMeta(baseFeatures, metamagic)
      : order && !orderFor(R.id, className, baseFeatures) ? withOrder(baseFeatures, order)
      : fighter && (fighter.changed || !sameProgression) ? withFighterPicks(baseFeatures, fighter)
      : warrior && (warrior.changed || !(keepFeatures || sameProgression)) ? withWarriorStyle(baseFeatures, warrior) : baseFeatures;
    const classFeatures = power && !powerFor(R.id, className, level, casterFeatures)
      ? withPower(casterFeatures, className, power) : casterFeatures;
    const rolledMethod = method === "roll" && !manualEntry;
    const character: Character = {
      ownerId: user.uid,
      name: name.trim(),
      className: cls.name,
      subclass: chosenSubclass,
      sporesPackId: spores?.packId ?? (retainSpores ? sporesPackId : undefined),
      hunterChoices,
      landTerrain: terrain,
      landBonusCantrip: bonus,
      savantSpells: savant,
      loreSpells: hasLore && validLoreSpells(lorePicks, lorePool) ? lorePicks : undefined,
      ...(existing?.landRestCampaign && !revisedLand({ ruleset: R.id, className, subclass: chosenSubclass, level }) ? { landRestCampaign: null } : {}),
      species: species.name,
      background: background.name, ruleset,
      backgroundSkills: usingCustom ? customSkills : undefined,
      customBackground: usingCustom ? details : undefined,
      humanOriginFeat,
      laterInitiates: Object.keys(later).length || existing?.laterInitiates ? later : undefined,
      magicInitiate: validInitiate(originList, initiatePicks) ? initiatePicks : undefined,
      level,
      abilities,
      maxHp,
      currentHp: existing ? Math.max(0, Math.min(maxHp, existing.currentHp + maxHp - existing.maxHp)) : maxHp,
      tempHp: existing?.tempHp ?? 0,
      ac,
      speed: species.speed,
      skillProficiencies: proficient,
      savingThrows: cls.saves,
      spells: keepPatronList ? oldWarlock.spells : isCaster ? chosenSpells : [],
      // Coins go into the purse, not the item list. An edit keeps the existing purse (plus legacy coin items).
      equipment: splitEquipment(equipment).items,
      // Starting equipment as structured items (new characters only; an edit never touches the inventory).
      ...(!existing && resolved?.items.length ? { items: resolved.items } : {}),
      weaponMasteries: masteryPicks.length ? masteryPicks : undefined,
      coins: existing
        ? addCoins(normalizeCoins(existing.coins), splitEquipment(existing.equipment).coins)
        : addCoins(splitEquipment(equipment).coins, { gp: resolved?.gp ?? 0 }),
      features: retainedSkilled(R, existing, cls.name, level,
        warlock && !keepArcanum ? withArcanum(classFeatures, arcana) : classFeatures),
      notes: existing?.notes ?? "",
      campaignId: id ? undefined : campaignId ?? undefined,
      expertise: chosenExpertise,
      abilityMethod: method === "roll" && manualEntry ? "manual" : method,
      abilityBase: base,
      abilityBonus: { ...allocation, choice: asiPicks,
        ...(revised && adjusted.earnedCeiling && { earnedCeiling: adjusted.earnedCeiling }) },
      abilitySlots: usesPool ? slots : undefined,
      abilityRolls: rolledMethod ? rolls.map((r) => ({ dice: r.dice, drop: r.drop })) : undefined,
      rollScope: scope ? scopeId(scope) : undefined,
      appearance: appearance.trim() || undefined,
      backstory: backstory.trim() || undefined,
    };
    // A rebuild can drop the marker, while an in-place edit may already contain it.
    if (giant && giantChoice(character.features)?.id !== giant.id) {
      character.features = [...character.features.filter(f => !isGiantMarker(f)), giantFeature(giant.id)];
    } else if (oldGoliath && !goliath) {
      character.features = character.features.filter(f => !isGiantMarker(f));
    }
    if (dragon && dragonChoice(character.features)?.id !== dragon.id) {
      character.features = [...character.features.filter(f => !isDragonMarker(f)), dragonFeature(dragon.id)];
    } else if (oldDragonborn && !dragonborn) {
      character.features = character.features.filter(f => !isDragonMarker(f));
    }
    if (tieflingMarker && (character.features.filter(isTieflingMarker).length !== 1 || !character.features.includes(tieflingMarker))) {
      character.features = [...character.features.filter(f => !isTieflingMarker(f)), tieflingMarker];
    } else if (oldTiefling && !isTiefling) {
      character.features = character.features.filter(f => !isTieflingMarker(f));
    }
    if (gnomeMarker && (character.features.filter(isGnomeMarker).length !== 1 || !character.features.includes(gnomeMarker))) {
      character.features = [...character.features.filter(f => !isGnomeMarker(f)), gnomeMarker];
    } else if (!isGnome && existing?.species === "Gnome") {
      character.features = character.features.filter(f => !isGnomeMarker(f));
    }
    if (elfMarker && (character.features.filter(isElfMarker).length !== 1 || !character.features.includes(elfMarker))) {
      character.features = [...character.features.filter(f => !isElfMarker(f)), elfMarker];
    } else if (savedElf && !isElf) {
      character.features = character.features.filter(f => !isElfMarker(f));
    }
    const byName = user.displayName ?? undefined;
    try {
      // Rebuilt feature lists may omit earned feats, or include lost levels.
      const earned = Object.values(later).filter(g => g.level > 0).length;
      if (earned || existing?.laterInitiates) {
        const bare = sameClass && level >= existing.level ? Math.max(0,
          existing.features.filter(f => f === INITIATE_FEAT).length - earned) : 0;
        const count = earned + bare;
        if (character.features.filter(f => f === INITIATE_FEAT).length !== count) {
          character.features = [...character.features.filter(f => f !== INITIATE_FEAT), ...Array<string>(count).fill(INITIATE_FEAT)];
        }
      }
      try {
        checkLaterInitiates(existing, character, "review");
      } catch {
        setError("initiate");
        setSaving(false);
        return;
      }
      if (!id) {
        const savedId = await saveCharacter(user.uid, character, draftId ?? undefined);
        await logChange(user.uid, savedId, user.uid, byName, ["name", ...(terrain ? ["landTerrain"] : []), ...(bonus ? ["landBonusCantrip"] : []), ...(character.loreSpells ? ["loreSpells"] : []), ...(savant ? ["savantSpells"] : [])],
          { summary: ["Charakter erstellt", order, power && `${powerTitle(className)}: ${power}`, warrior?.summary, fighter?.first, fighter?.champion, terrain, bonus, character.loreSpells?.join(", "), savant && ("Evocation Savant: " + savantNames.join(", "))].filter(Boolean).join(" · ") });
        if (campaignParam) {
          // Show the new character in the campaign's party (needs membership; ignore if refused).
          await attachCharacter(campaignParam, refFromCharacter(user.uid, { ...character, id: savedId })).catch(() => {});
        }
        navigate(`/sheet/${savedId}`);
        return;
      }
      if (!existing) return;
      // Edit: write only what changed, so play state (HP, slots, conditions, prepared spells …) stays intact.
      const same = (a: unknown, b: unknown) => {
        const norm = (v: unknown) => (Array.isArray(v) && v.every((x) => typeof x !== "object") ? [...v].sort() : v);
        return JSON.stringify(norm(a) ?? null) === JSON.stringify(norm(b) ?? null);
      };
      const skip = new Set(["ownerId", "notes", "tempHp", "currentHp", "campaignId", "updatedAt"]);
      if (character.landRestCampaign === undefined) skip.add("landRestCampaign");
      // The purse is play state: only fold legacy coin items in, never overwrite a newer purse from the sheet.
      if (splitEquipment(existing.equipment).items.length === (existing.equipment ?? []).length) skip.add("coins");
      const meta = new Set(["abilityMethod", "abilityBase", "abilityBonus", "abilitySlots", "abilityRolls", "rollScope"]);
      const abilitiesChanged = !same(character.abilities, existing.abilities);
      const changes: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(character)) {
        if (skip.has(k)) continue;
        const old = (existing as unknown as Record<string, unknown>)[k];
        // Legacy characters: don't add ability metadata unless the scores themselves change.
        if (meta.has(k) && ((revised && finalOnly) || keepScores || (old === undefined && !abilitiesChanged))) continue;
        if (k === "hunterChoices" && sameHunterChoices(hunterChoices, existing.hunterChoices)) continue;
        // Skill order identifies class vs Half-Elf choices on reload, even when the set stays the same.
        if (k === "skillProficiencies" && usingCustom ? JSON.stringify(v) !== JSON.stringify(old) : !same(v, old)) changes[k] = v;
      }
      if ("maxHp" in changes) changes.currentHp = character.currentHp;
      if (existing.className !== cls.name) changes.slotsUsed = {};
      const keys = Object.keys(changes);
      if (!keys.length) { navigate(`/sheet/${id}`); return; }

      // In a campaign (not as its DM, no free editing) mechanical changes wait for the DM, except a
      // plain level-up by exactly one level (firestore.rules).
      const locked = Boolean(existing.campaignId && campaignOwner && campaignOwner !== user.uid
        && campaignMembers.includes(user.uid) && settings.freeEdit !== true);
      const touchesLocked = tieflingChanged || gnomeChanged || elfChanged || giant?.id !== savedGiant?.id || dragon?.id !== savedDragon?.id
        || keys.some((k) => (LOCKED_KEYS as readonly string[]).includes(k));
      const touchesLevelUp = keys.some((k) => (LEVEL_UP_KEYS as readonly string[]).includes(k));
      const landRevision = ("landTerrain" in changes && !!existing.landTerrain) || ("landBonusCantrip" in changes && !!existing.landBonusCantrip);
      // A rebuild that exceeds the normal replacement allowance needs DM approval even at +1.
      const invocationRevision = oldWarlock && level === existing.level + 1
        && invocationProblem({ ...invocationInput, previous: oldWarlock.features }, invocations);
      const arcanumRevision = oldWarlock && level === existing.level + 1
        && arcanumProblem(R, level, arcana, oldArcanum);
      const metaRevision = oldSorcerer && level === existing.level + 1
        && metaProblem(R.id, level, metamagic, savedMeta);
      let cantripRevision = false;
      if (locked && existing.className === character.className && level === existing.level + 1) {
        try { checkCantripAdvance(R, existing, character); }
        catch { cantripRevision = true; }
      }
      const plainLevelUp = !cantripRevision && !touchesLocked && !landRevision && !invocationRevision && !arcanumRevision && !metaRevision && level === existing.level + 1;
      const mech = locked && (touchesLocked || landRevision || (touchesLevelUp && !plainLevelUp))
        ? keys.filter((k) => PENDING_EDIT_KEYS.includes(k)
          && (k !== "speed" || (!srdSpecies && existing.species !== character.species))) : [];
      const direct = Object.fromEntries(Object.entries(changes).filter(([k]) => !mech.includes(k)));
      if (mech.length) {
        // For SRD species, approval derives speed from the new lineage. Never grant a pending Wood Elf bonus early.
        if (srdSpecies && elf?.lineage !== savedElf?.lineage) delete direct.speed;
        direct.pendingEdit = {
          changes: Object.fromEntries(mech.map((k) => [k,
            changes[k] === undefined ? null : changes[k]])), at: Date.now(), by: user.uid, byName: byName ?? "",
        };
      }
      await updateCharacterFields(user.uid, id, direct, existing);
      await logChange(user.uid, id, user.uid, byName, keys, {
        pending: mech.length > 0,
        summary: mech.length ? `Wartet auf Freigabe durch den DM: ${historyKeys(mech)}` : `Bearbeitet: ${historyKeys(keys)}`,
      });
      if (campaignParam && !existing.campaignId) {
        await attachCharacter(campaignParam, refFromCharacter(user.uid, { ...existing, ...character, id })).catch(() => {});
      }
      navigate(`/sheet/${id}${mech.length ? "?pending=1" : ""}`);
    } catch (e) {
      if (e instanceof BuilderConflict) setConflictId(id ?? draftId ?? undefined);
      setError(e instanceof CampaignError && (e.code === "campaign" || e.code === "class") ? e.code : "save");
      setSaving(false);
    }
  }

  if (user && conflictId && conflictId === (id ?? draftId)) {
    return <div className="bld-page">
      <div className="card bld-signin">
        <h1>{tr("Im Charakterbogen fortfahren", "Continue on the character sheet")}</h1>
        <p>{tr("Der Charakter ist bereits gespeichert. Der Editor für einzelne Klassen kann eine neue Klassenverteilung nicht übernehmen.", "This character is already saved. The single-class editor cannot apply a new class distribution.")}</p>
        <p>{tr("Öffne den aktuellen Bogen und wähle dort beim Stufenaufstieg die gewünschte Klasse.", "Open the current sheet and choose a class when you level up.")}</p>
        <Link className="btn" to={`/sheet/${conflictId}`}>{tr("Zum Charakterbogen", "Open character sheet")}</Link>
      </div>
    </div>;
  }
  if (campaignError) return <p className="card" role="alert">{tr("Kampagnenregeln konnten nicht geladen werden.", "Could not load campaign rules.")}</p>;
  if (!rulesReady || user === undefined || (user && (loading || (campaignId && loadedCampaign !== campaignId)))) return <div className="bld-page muted">{tr("Lädt…", "Loading…")}</div>;
  if (user === null && !preview) {
    return (
      <div className="bld-page">
        <div className="card bld-signin">
          <span className="bld-signin-icon">🧙</span>
          <h1>{tr("Charakter erstellen", "Create character")}</h1>
          <p className="muted">{tr("Melde dich an, um deinen Helden Schritt für Schritt zu bauen und zu speichern.", "Sign in to build and save your character step by step.")}</p>
          <button className="primary" onClick={login}>{tr("Mit Google anmelden", "Sign in with Google")}</button>
          <button className="ghost" onClick={() => navigate("/sheet/demo")}>{tr("Demo-Charakter ansehen", "View demo character")}</button>
        </div>
      </div>
    );
  }

  const missing = [
    !cls && stepLabels.class, !species && stepLabels.species, giantMissing && rule("Giant Ancestry"), dragonMissing && rule("Draconic Ancestry"),
    elfIssue, gnomeIssue, tieflingIssue, !scoresComplete && stepLabels.abilities, (!background || customProblem) && stepLabels.background,
    hpRollsMissing && tr("Trefferpunkte würfeln", "Roll hit points"), classPkg?.gold && goldMode === "roll" && !goldRoll && tr("Startgold würfeln", "Roll starting gold"),
    !id && !!cls && !resolved && tr("Ausrüstung lädt", "Loading equipment"), equipOpen.length > 0 && tr("Ausrüstung wählen", "Choose equipment"), !masteryDone && rule("Weapon Mastery"),
    terrains.length > 0 && !terrain && tr("Gelände des Zirkels", "Circle terrain"),
    gains.bonusCantrips > 0 && !bonus && tr("Zusätzlicher Zaubertrick", "Bonus cantrip"),
    fighter?.problem, warrior?.problem,
    orderMissing && rule(orderTitle(orders[0])),
    powerMissing && rule(powerTitle(className)),
    orderCantripError,
    !loreDone && rule(loreFeature(R)),
    secretError && `${rule("Magical Secrets")} (${stepLabels.spells})`,
    metaError && `${rule("Metamagic")} (${stepLabels.spells})`,
    arcanumError && `${rule("Mystic Arcanum")} (${stepLabels.spells})`,
    invocationError && `${rule("Eldritch Invocations")} (${stepLabels.spells})`,
    bonusIssue,
    skilledIssue,
    humanIssue,
    !initiateDone && rule("Magic Initiate"),
    !savantDone && rule("Evocation Savant"),
    !name.trim() && tr("Name", "Name"),
  ].filter(Boolean) as string[];
  const done: Record<StepId, boolean> = {
    rules: rulesReady, class: Boolean(cls) && !fighter?.problem && !warrior?.problem && !orderMissing && !powerMissing && landDone && hunterComplete, species: Boolean(species) && !ancestryMissing, abilities: scoresComplete, background: Boolean(background) && !bonusIssue && initiateDone && !humanIssue && !customProblem,
    equipment: Boolean(cls) && equipOpen.length === 0 && masteryDone, spells: spellsDone, finish: Boolean(name.trim()),
  };
  if (conflictStep) done[conflictStep] = false;
  const last = stepIndex === steps.length - 1;

  const classOptions = cls && (
    <div className="card bld-options">
      <h3>{tr("Fertigkeiten", "Skills")} <span className="bld-count">{classSkills.length}/{cls.skillCount}</span></h3>
      <div className="bld-chips">
        {cls.skills.map((s) => {
          const grantedElsewhere = !classSkills.includes(s) && (background?.skills.includes(s)
            || s === keen || speciesSkills.includes(s) || srdSpecies?.skills?.includes(s) || skilledSkills.includes(s));
          const on = grantedElsewhere || classSkills.includes(s);
          return (
            <button key={s} className={`bld-chip ${on ? "on" : ""}`}
              disabled={grantedElsewhere || (!on && classSkills.length >= cls.skillCount)}
              onClick={() => setClassSkills((l) => toggle(l, s))}>{rule(s)}</button>
          );
        })}
      </div>
      {level >= R.subclassLevel(className) ? (<>
        <h3>{tr("Unterklasse", "Subclass")}</h3>
        <div className="bld-chips">
          <button className={`bld-chip ${subclass === R.subclassOf(cls.name) ? "on" : ""}`}
            onClick={() => { setSubclass((s) => s === R.subclassOf(cls.name) ? "" : R.subclassOf(cls.name)!); setSporesPackId(undefined); }}>{rule(R.subclassOf(cls.name))}</button>
          {sporesOptions.map((e, i) => <button key={e.packId} aria-pressed={sporesPackId === e.packId}
            className={`bld-chip ${sporesPackId === e.packId ? "on" : ""}`}
            onClick={() => {
              const selected = sporesPackId === e.packId;
              setSubclass(selected ? "" : SPORES_CIRCLE);
              setSporesPackId(selected ? undefined : e.packId);
            }}>{tr("Zirkel der Sporen", SPORES_CIRCLE)} · {tr(SPORES_LABEL, "TCE · private import")}{sporesOptions.length > 1 ? ` (${i + 1})` : ""}</button>)}
        </div>
        {className === "Druid" && allowSpores && <p className="muted">
          {sporesOptions.length ? <>{tr("Originalquelle:", "Original source:")} <a href={SPORES_BOOK_URL} target="_blank" rel="noreferrer">{SPORES_BOOK}</a> {tr("(Wizards of the Coast). In den 2024-Regeln als Legacy-Unterklasse ab Stufe 3.", "(Wizards of the Coast). Available as a legacy subclass from level 3 under the 2024 rules.")}</>
            : <>{tr("Zirkel der Sporen ist über einen kompatiblen", "Circle of Spores is available through a compatible")} <Link to="/content">{tr("privaten Import", "private import")}</Link>{tr(" verfügbar. Importiere nur Inhalte, die du hier verwenden darfst.", ". Import only content you have permission to use here.")}</>}
        </p>}
        {retainSpores && !spores && <p className="muted">{tr("Zirkel der Sporen", SPORES_CIRCLE)}: {tr("Der gespeicherte TCE-Import ist nicht verfügbar. Automatische Vorteile sind deaktiviert.", "The saved TCE import is unavailable. Automatic benefits are disabled.")}</p>}
      </>) : <p className="muted">{tr("Unterklasse ab Stufe", "Subclass at level")} {R.subclassLevel(className)}: {rule(R.subclassOf(cls.name))}</p>}
      {hunterOptions.map(group => <HunterChoice key={group.key} groups={[group]} value={hunterChoices}
        edition={R.id} onChange={setHunterDraft} disabled={!!hunterPick(group, existing?.hunterChoices)} />)}
      {terrains.length > 0 && <TerrainChoice options={terrains} value={terrain} onChange={setLandTerrain} edition={R.id}
        level={level} disabled={terrainEditLocked} />}
      {gains.bonusCantrips > 0 && <LandCantripChoice options={bonusChoices} value={bonus} onChange={setLandCantrip}
        disabled={!!existing?.landBonusCantrip} />}
      {expertiseMax > 0 && (<>
        <h3>{tr("Expertise", "Expertise")} <span className="bld-count">{chosenExpertise.length}/{expertiseMax}</span></h3>
        {expertiseOptions.length === 0 && <p className="muted">{tr("Wähle zuerst Fertigkeiten und Hintergrund.", "Choose your skills and background first.")}</p>}
        <div className="bld-chips">
          {expertiseOptions.map((s) => {
            const on = chosenExpertise.includes(s);
            return (
              <button key={s} className={`bld-chip ${on ? "on" : ""}`} disabled={!on && chosenExpertise.length >= expertiseMax}
                onClick={() => setExpertise(toggle(chosenExpertise, s))}>{rule(s)}</button>
            );
          })}
        </div>
      </>)}
      {isCaster && <p className="muted">{tr("Zauber wählst du im Schritt „Zauber“.", "Choose your spells in the Spells step.")}</p>}
    </div>
  );

  /** Summary of the current pick with a "Change" button, shown instead of the full list. */
  const pickedCard = (color: string, icon: string, title: string, meta: string) => (
    <div className="bld-picked" style={{ ["--cls" as string]: color }}>
      <span className="bld-icon">{icon}</span>
      <span className="bld-choice-title"><small>{tr("Gewählt", "Selected")}</small><strong>{title}</strong><small>{meta}</small></span>
      <button onClick={() => setBrowse(true)}>{tr("Ändern", "Change")}</button>
    </div>
  );

  return (
    <div className="bld-page">
      <header className="bld-head">
        <div>
          <h1>{id ? tr("Charakter bearbeiten", "Edit character") : tr("Charakter erstellen", "Create character")}</h1>
          {campaignId && <div className="bld-campaign">🏰 {tr("Kampagnenregeln aktiv", "Campaign rules active")} · {R.label} · {tr("Stufe", "Level")} {level}</div>}
        </div>
        <label className="bld-level">{tr("Stufe", "Level")}
          <select value={level} onChange={(e) => { setLevel(Number(e.target.value)); setInvocationEdit(undefined); setArcanumEdit(undefined); setMetaEdit(undefined); }}>
            {Array.from({ length: 20 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
          </select>
        </label>
      </header>

      <nav className="bld-steps" aria-label={tr("Schritte", "Steps")}>
        {steps.map((sid, i) => (
          <button key={sid} ref={(el) => { stepRefs.current[sid] = el; }}
            className={`bld-step ${sid === step ? "current" : ""} ${done[sid] ? "done" : ""}`}
            aria-current={sid === step ? "step" : undefined} onClick={() => goStep(i)}>
            <span className="bld-step-num">{done[sid] && sid !== step ? "✓" : i + 1}</span>
            <span className="bld-step-label">{stepLabels[sid]}</span>
          </button>
        ))}
      </nav>
      {error && <p className="chr-error" role="alert">{error === "missing" ? tr("Charakter nicht gefunden.", "Character not found.")
        : error === "load" ? tr("Der Charakter konnte nicht geladen werden.", "Could not load this character.")
        : error === "roll" ? tr("Der Wurf konnte nicht gespeichert werden. Prüfe deine Verbindung und versuche es erneut.", "Could not save the roll. Check your connection and try again.")
        : error === "campaign" ? tr("Die Kampagne ist nicht mehr verfügbar.", "This campaign is no longer available.")
        : error === "class" ? tr("Diese Klasse ist in der Kampagne nicht erlaubt.", "This class is not allowed in the campaign.")
        : error === "initiate" ? tr("Prüfe Zauberliste, Klassenstufe und Auswahl für Eingeweihter der Magie.", "Check your spell list, class level and Magic Initiate choices.")
        : error === "save" ? tr("Speichern fehlgeschlagen. Prüfe deine Eingaben und versuche es erneut.", "Save failed. Check your entries and try again.")
        : validationMessage()}</p>}
      {skilledIssue && !last && <p className="bld-hint" role="alert">{skilledIssue}</p>}

      {step === "rules" && <div className="card stack"><h2>{tr("Regelwerk wählen", "Choose a ruleset")}</h2>{RULESETS.map((r) => <button key={r.id} style={{ display: "block", whiteSpace: "normal", height: "auto", textAlign: "left", padding: 16, lineHeight: 1.5 }} className={ruleset === r.id ? "primary" : ""} onClick={() => { setRuleset(r.id); setClassName(""); setOrderDraft(undefined); setPowerDraft(undefined); setFighterDraft({}); setWarriorDraft({}); setSpeciesName(""); setAncestryDraft(undefined); setElfEdit(undefined); setGnomeEdit(undefined); setTieflingEdit(undefined); setHumanDraft(undefined); setBackgroundName(""); setTriple(undefined); setPlus2(""); setPlus1(""); setCustom(false); setCustomName(""); setCustomSkills([]); setDetails(emptyDetails); setSpells([]); setInvocationEdit(undefined); setArcanumEdit(undefined); setMetaEdit(undefined); setSavantDraft({}); setSubclass(""); setSporesPackId(undefined); setHunterDraft(undefined); setLandTerrain(undefined); setLandCantrip(undefined); setAsiPicks([]); setSpeciesSkills([]); }}>{r.label}<br /><small>{r.blurb}</small></button>)}</div>}
      {step === "class" && (<>
        <div className="bld-intro"><h2>{tr("Klasse wählen", "Choose a class")}</h2><p className="muted">{tr("Die Klasse bestimmt Kampfstil, Trefferpunkte und Fähigkeiten.", "Your class determines your fighting style, hit points and abilities.")}</p></div>
        {cls && !browse ? (<>
          {pickedCard(classMeta(cls.name).color, classMeta(cls.name).icon, rule(cls.name), `${tr("Trefferwürfel", "Hit Die")} ${die}${cls.hitDie} · ${rule(cls.primary)}`)}
          {fighter && <FighterStyles model={fighter} onChange={setFighterDraft} />}
          {warrior && <WarriorStyle model={warrior} onChange={setWarriorDraft} />}
          {savedOrder ? (
            <p className="card"><strong>{rule(orderTitle(savedOrder))}: {rule(savedOrder)}</strong> · {orderDescription(savedOrder)}</p>
          ) : orders.length > 0 && (<>
            {sameClass && <p className="muted">{tr("Auf diesem älteren Bogen fehlt die Rolle. Du kannst sie jetzt ergänzen oder die Wahl überspringen.", "This older sheet has no role. Choose one now or skip this step.")}</p>}
            <ClassOrder id={R.id} className={className} value={order} onChange={setOrderDraft} />
            {sameClass && order && <button onClick={() => setOrderDraft(undefined)}>{tr("Später wählen", "Choose later")}</button>}
          </>)}
          {savedPower ? (
            <p className="card"><strong>{rule(powerTitle(className))}: {rule(savedPower)}</strong> · {powerDescription(className, level, savedPower)}</p>
          ) : powers.length > 0 && (<>
            {deferPower && <p className="muted">{tr(`Auf diesem älteren Bogen fehlt die Wahl für ${rule(powerTitle(className))}. Du kannst sie jetzt ergänzen oder überspringen.`, `This older sheet has no selection for ${powerTitle(className)}. Choose now or skip this step.`)}</p>}
            <ClassPower id={R.id} className={className} level={level} value={power} onChange={setPowerDraft} />
            {deferPower && power && <button onClick={() => setPowerDraft(undefined)}>{tr("Später wählen", "Choose later")}</button>}
          </>)}
          {classOptions}
        </>) : (
          <div className="bld-grid">
            {visibleClasses.map((c) => {
              const meta = classMeta(c.name);
              return (
                <ChoiceCard key={c.name} color={meta.color} icon={meta.icon} title={rule(c.name)}
                  meta={`${die}${c.hitDie} · ${rule(c.primary)}`} blurb={meta.blurb}
                  selected={c.name === className} open={openCard === c.name}
                  onToggle={() => setOpenCard(openCard === c.name ? "" : c.name)}
                  onChoose={() => chooseClass(c.name)} chooseLabel={tr("Klasse wählen", "Choose class")}>
                  <Facts rows={[
                    [tr("Trefferwürfel", "Hit Die"), `${die}${c.hitDie}`],
                    [tr("Hauptattribut", "Primary ability"), rule(c.primary)],
                    [tr("Rettungswürfe", "Saving throws"), c.saves.map((a) => rule(ABILITY_NAMES[a])).join(", ")],
                    [tr("Fertigkeiten", "Skills"), `${c.skillCount} ${tr("aus", "of")} ${c.skills.length}`],
                    [tr("Merkmale", "Features"), c.features.map(rule).join(", ")],
                    ...(c.caster ? [[tr("Zauberwirken", "Spellcasting"), rule(ABILITY_NAMES[c.caster])] as [string, string]] : []),
                  ]} />
                </ChoiceCard>
              );
            })}
          </div>
        )}
      </>)}

      {step === "species" && (<>
        <div className="bld-intro"><h2>{R.id === "5e-2014" ? tr("Volk wählen", "Choose a race") : tr("Spezies wählen", "Choose a species")}</h2><p className="muted">{tr("Deine Herkunft bestimmt deine Bewegungsrate und besonderen Merkmale.", "Your ancestry determines your speed and special traits.")}</p></div>
        {species && !browse ? pickedCard("var(--gold)", SPECIES_META[species.name]?.icon ?? "🧬", srdSpecies ? rule(species.name) : species.name,
          `${rule("Speed")} ${species.speed} ${feet}${species.traits.length ? ` · ${species.traits.map(rule).join(", ")}` : ""}`) : (
          <div className="bld-grid">
            {visibleSpecies.map((s) => (
              <ChoiceCard key={s.name} color="var(--gold)" icon={SPECIES_META[s.name]?.icon ?? "🧑"} title={rule(s.name)}
                meta={`${rule("Speed")} ${s.speed} ${feet}`} blurb={SPECIES_META[s.name]?.blurb ?? ""}
                selected={s.name === speciesName} open={openCard === s.name}
                onToggle={() => setOpenCard(openCard === s.name ? "" : s.name)}
                onChoose={() => chooseSpecies(s.name)} chooseLabel={R.id === "5e-2014" ? tr("Volk wählen", "Choose race") : tr("Spezies wählen", "Choose species")}>
                <Facts rows={[[tr("Bewegungsrate", "Speed"), `${s.speed} ${feet}`], [tr("Merkmale", "Traits"), s.traits.map(rule).join(", ")]]} />
              </ChoiceCard>
            ))}
            {homebrewSpecies.map((e) => (
              <ChoiceCard key={`hb-${e.name}`} color="var(--surface-2)" icon="🧬" title={e.name}
                meta={`Homebrew · ${e.source}`} blurb={shortLine(entryText(e))}
                selected={e.name === speciesName} open={openCard === `hb-${e.name}`}
                onToggle={() => setOpenCard(openCard === `hb-${e.name}` ? "" : `hb-${e.name}`)}
                onChoose={() => chooseSpecies(e.name)} chooseLabel={R.id === "5e-2014" ? tr("Volk wählen", "Choose race") : tr("Spezies wählen", "Choose species")}>
                <Facts rows={speciesInfo(e)} />
              </ChoiceCard>
            ))}
          </div>
        )}
        {isTiefling && !browse && <>
          <TieflingBuilder optional={optionalTiefling} value={tieflingDraft} onChange={setTieflingEdit} />
          {tieflingIssue && <p className="bld-hint" role="alert">{tieflingIssue}</p>}
        </>}
        {isGnome && !browse && <>
          <GnomeBuilder optional={optionalGnome} value={gnomeDraft} onChange={setGnomeEdit} />
          {gnomeIssue && <p className="bld-hint" role="alert">{gnomeIssue}</p>}
        </>}
        {isElf && !browse && <>
          <ElfBuilder legacy={legacyElf} optional={!!optionalElf} value={{ ...draft, cantrip: elfCantrip }}
            taken={takenSkills} onChange={setElfEdit} />
          {elfIssue && <p className="bld-hint" role="alert">{elfIssue}</p>}
        </>}
        {dragonborn && !browse && (
          <div className="card bld-options">
            <h3>{rule("Draconic Ancestry")}</h3>
            <select aria-label={tr("Drakonische Abstammung", "Draconic Ancestry")} required={!optionalDragon} value={dragon?.id ?? ""}
              onChange={e => setAncestryDraft(e.target.value)}>
              <option value="">{optionalDragon ? tr("Später wählen", "Choose later") : tr("Drakonische Abstammung wählen …", "Choose draconic ancestry …")}</option>
              {DRAGONS.map(d => <option key={d.id} value={d.id}>{dragonName(d.id)} · {rule(d.type)}</option>)}
            </select>
            {dragon && <>
              <p>{rule("Damage Resistance")}: {rule(dragon.type)}</p>
              <p>{rule("Breath Weapon")}: {rule(dragon.type)} · {revised
                ? tr(`Bei jedem Einsatz: ${breathShape("cone")} oder ${breathShape("line")}`, `Each use: ${breathShape("cone")} or ${breathShape("line")}`)
                : breathShape(dragon.shape)} · {rule(revised ? "DEX" : dragon.save)}{tr("-Rettungswurf", " save")}</p>
              <p className="muted">{revised
                ? tr(`Ersetzt einen Angriff · ${profBonus(level)} Anwendungen pro langer Rast.`, `Replaces one attack · ${profBonus(level)} uses per long rest.`)
                : tr("Aktion · einmal pro kurzer oder langer Rast.", "Action · once per short or long rest.")}</p>
            </>}
          </div>
        )}
        {goliath && !browse && (
          <div className="card bld-options">
            <h3>{tr("Riesische Abstammung", "Giant Ancestry")}</h3>
            <select aria-label={tr("Riesische Abstammung", "Giant Ancestry")} required={!optionalGiant} value={giant?.id ?? ""}
              onChange={e => setAncestryDraft(e.target.value)}>
              <option value="">{optionalGiant ? tr("Später wählen", "Choose later") : tr("Riesische Abstammung wählen …", "Choose giant ancestry …")}</option>
              {GIANTS.map(g => <option key={g.id} value={g.id}>{rule(g.name)}</option>)}
            </select>
            {giant && <p>{giant.detail}</p>}
            <p className="muted">{profBonus(level)} {tr("Anwendungen pro langer Rast (Übungsbonus).", "uses per long rest (proficiency bonus).")}</p>
          </div>
        )}
        {(srdSpecies?.skillChoice ?? 0) > 0 && (
          <div className="card bld-options">
            <h3>{tr("Zusätzliche Fertigkeiten", "Additional skills")} ({speciesSkills.length}/{srdSpecies?.skillChoice})</h3>
            {Array.from({ length: srdSpecies?.skillChoice ?? 0 }, (_, i) => (
              <select key={i} aria-label={`${stepLabels.species} – ${tr("Fertigkeit", "skill")} ${i + 1}`} value={speciesSkills[i] ?? ""}
                disabled={i > speciesSkills.length}
                onChange={e => setSpeciesSkills(list => {
                  const picks = [...list];
                  picks[i] = e.target.value;
                  return picks.filter(Boolean);
                })}>
                <option value="">{tr("– wählen –", "– choose –")}</option>
                {Object.keys(SKILLS).filter(s => s === speciesSkills[i] || (!classSkills.includes(s)
                  && !background?.skills.includes(s) && !speciesSkills.includes(s) && !skilledSkills.includes(s)))
                  .map(s => <option key={s} value={s}>{rule(s)}</option>)}
              </select>
            ))}
          </div>
        )}
      </>)}

      {step === "abilities" && (<>
        {srdSpecies?.asiChoice && <div className="card"><h3>{tr("Volk: zusätzliche +1", "Race: additional +1")} ({asiPicks.length}/{srdSpecies.asiChoice.count})</h3>{ABILITIES.filter((a) => !srdSpecies.asiChoice?.exclude?.includes(a)).map((a) => <button key={a} className={asiPicks.includes(a) ? "primary" : ""} onClick={() => setAsiPicks((v) => v.includes(a) ? v.filter((x) => x !== a) : v.length < (srdSpecies.asiChoice?.count ?? 0) ? [...v, a] : v)}>{rule(ABILITY_NAMES[a])}</button>)}</div>}
        <div className="bld-intro"><h2>{tr("Attribute", "Abilities")}</h2><p className="muted">{tr("Wähle eine Methode und verteile die Werte auf die sechs Attribute.", "Choose a method and assign the scores to your six abilities.")}</p></div>
        {allowedMethods.length > 1 && (
          <div className="bld-methods" role="tablist" style={{ gridTemplateColumns: `repeat(${allowedMethods.length}, 1fr)` }}>
            {allowedMethods.map((m) => (
              <button key={m} role="tab" aria-selected={method === m} className={method === m ? "active" : ""} onClick={() => switchMethod(m)}>
                {m === "array" ? tr("Standardwerte", "Standard array") : m === "pointbuy" ? tr("Punktekauf", "Point buy") : tr("Würfeln", "Roll")}
              </button>
            ))}
          </div>
        )}

        {method === "array" && <p className="bld-hint">{tr("Tippe einen Wert und dann ein Attribut an oder ziehe den Wert am PC auf das Attribut. Belegte Werte werden getauscht.", "Tap a score and then an ability, or drag and drop on desktop. Assigned scores swap places.")}</p>}
        {method === "pointbuy" && (
          <div className={`bld-points ${pointsSpent > POINT_BUDGET ? "over" : ""}`}>
            <span>{tr("Punkte übrig", "Points left")}</span><strong>{POINT_BUDGET - pointsSpent}</strong><small>{tr("von", "of")} {POINT_BUDGET} · {tr("Werte 8–15", "scores 8–15")}</small>
          </div>
        )}
        {method === "roll" && (
          <div className="card bld-roll">
            <div className="bld-roll-head">
              <div>
                <h3>{tr("4W6, niedrigster Würfel fällt weg", "Roll 4d6 and drop the lowest die")}</h3>
                <p className="muted">{tr("Jeder Wurf zählt genau einmal – das Ergebnis wird sofort gespeichert und bleibt fest.", "Each roll counts once. The result is saved immediately and cannot be changed.")}</p>
              </div>
              {!manualEntry && !id && ABILITY_KEYS.some((_, i) => !isRolled(i)) && (
                <button className="primary" disabled={rolling.length > 0}
                  onClick={() => rollSets(ABILITY_KEYS.map((_, i) => i).filter((i) => !isRolled(i)))}>
                  🎲 {anyRolled ? tr("Restliche würfeln", "Roll remaining") : tr("Alle würfeln", "Roll all")}
                </button>
              )}
            </div>
            {id && !manualEntry && <p className="bld-hint">{tr("Gespeicherte Würfe – du kannst die Summen nur anders verteilen.", "Saved rolls – you can only reassign the totals.")}</p>}
            {!manualEntry && (<>
              <p className="bld-hint">{tr("Tippe eine Summe und dann ein Attribut an oder ziehe die Summe am PC auf das Attribut.", "Tap a total and then an ability, or drag and drop on desktop.")}</p>
              <div className="bld-roll-sets">
                {rolls.map((r, i) => {
                  const assignedTo = ABILITIES.find((a) => rollSlots[a] === i);
                  const isRolling = rolling.includes(i);
                  const rec = live(ABILITY_KEYS[i]);
                  return (
                    <div key={i} className={`bld-set ${isRolling ? "rolling" : ""} ${picked === i ? "picked" : ""} ${assignedTo ? "assigned" : ""}`}>
                      <div className="bld-dice">
                        {r.dice.length ? r.dice.map((d, j) => (
                          <span key={j} className={`bld-die ${j === r.drop ? "dropped" : ""}`}>{d}</span>
                        )) : Array.from({ length: 4 }, (_, j) => <span key={j} className="bld-die empty">?</span>)}
                      </div>
                      <button className="bld-set-total" disabled={!r.dice.length || isRolling}
                        draggable={r.dice.length > 0 && !isRolling}
                        onDragStart={(e) => e.dataTransfer.setData("text/plain", String(i))}
                        onClick={() => setPicked(picked === i ? null : i)}>
                        {r.dice.length && !isRolling ? total(r) : "–"}
                        {assignedTo && <small>{rule(assignedTo.toUpperCase())}</small>}
                      </button>
                      {!isRolled(i) && !id ? (
                        <button className="ghost bld-set-roll" disabled={isRolling} onClick={() => rollSets([i])} aria-label={tr("Würfeln", "Roll")}>🎲</button>
                      ) : <span className="bld-set-lock" title={rec?.at ? `${tr("Gewürfelt", "Rolled")} ${rec.at.toDate().toLocaleString(formatLocale())}` : tr("Gewürfelt", "Rolled")}>🔒</span>}
                    </div>
                  );
                })}
              </div>
            </>)}
            {manualAllowed && !id && (
              <label className="bld-manual-toggle">
                <input type="checkbox" checked={manualEntry} onChange={(e) => { setManualEntry(e.target.checked); setPicked(null); }} />
                {tr("Am Tisch gewürfelt – Werte selbst eintragen", "Rolled at the table – enter scores manually")}
              </label>
            )}
            {legacyEdit && (
              <p className="muted">{campaignId
                ? tr("Werte aus einer früheren Version – in der Kampagne nur durch die Spielleitung änderbar.", "Scores from an earlier version – only the DM can change them in this campaign.")
                : tr("Werte aus einer früheren Version – hier direkt anpassbar.", "Scores from an earlier version – edit them directly here.")}</p>
            )}
          </div>
        )}

        {method === "array" && (
          <div className="bld-pool">
            {STANDARD_ARRAY.map((v, i) => {
              const holder = ABILITIES.find((a) => arraySlots[a] === i);
              return (
                <button key={i} draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", String(i))}
                  className={`bld-pool-chip ${picked === i ? "picked" : ""} ${holder ? "assigned" : ""}`}
                  onClick={() => setPicked(picked === i ? null : i)}>
                  {v}{holder && <small>{rule(holder.toUpperCase())}</small>}
                </button>
              );
            })}
          </div>
        )}

        <div className="bld-abilities">
          {ABILITIES.map((a) => {
            const value = base[a];
            const bonus = abilities[a] - base[a];
            const target = usesPool && picked !== null;
            const inner = (<>
              <span className="bld-ab-code">{rule(a.toUpperCase())}</span>
              <span className="bld-ab-name">{rule(ABILITY_NAMES[a])}</span>
              <span className="bld-ab-score">{value || "–"}</span>
              <span className="bld-ab-mod">{value ? fmtMod(mod(abilities[a])) : " "}</span>
              {bonus > 0 && <span className="bld-ab-bonus">+{bonus} {tr("gesamt", "total")}</span>}
            </>);
            if (method === "pointbuy") {
              const v = pointBuy[a];
              const nextCost = v < 15 ? POINT_COST[v + 1] - POINT_COST[v] : Infinity;
              return (
                <div key={a} className="bld-ab panel-light">
                  {inner}
                  <div className="bld-ab-steppers">
                    <button aria-label={tr(`${rule(ABILITY_NAMES[a])} senken`, `Decrease ${ABILITY_NAMES[a]}`)} disabled={v <= 8} onClick={() => setPointBuy({ ...pointBuy, [a]: v - 1 })}>−</button>
                    <button aria-label={tr(`${rule(ABILITY_NAMES[a])} erhöhen`, `Increase ${ABILITY_NAMES[a]}`)} disabled={v >= 15 || pointsSpent + nextCost > POINT_BUDGET}
                      onClick={() => setPointBuy({ ...pointBuy, [a]: v + 1 })}>+</button>
                  </div>
                  <small className="bld-ab-cost">{tr("Kosten", "Cost")} {POINT_COST[v]}</small>
                </div>
              );
            }
            if (!usesPool) {
              return (
                <label key={a} className="bld-ab panel-light">
                  <span className="bld-ab-code">{rule(a.toUpperCase())}</span>
                  <span className="bld-ab-name">{rule(ABILITY_NAMES[a])}</span>
                  <input type="number" inputMode="numeric" min={3} max={20} value={manual[a] || ""} disabled={Boolean(id && campaignId)}
                    onChange={(e) => setManual({ ...manual, [a]: Math.min(20, Math.max(0, Number(e.target.value))) })} />
                  <span className="bld-ab-mod">{manual[a] ? fmtMod(mod(abilities[a])) : " "}</span>
                </label>
              );
            }
            return (
              <button key={a} className={`bld-ab panel-light ${target ? "target" : ""} ${slots[a] !== null && picked === slots[a] ? "picked" : ""}`}
                draggable={slots[a] !== null}
                onDragStart={(e) => slots[a] !== null && e.dataTransfer.setData("text/plain", String(slots[a]))}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); const i = Number(e.dataTransfer.getData("text/plain")); if (!Number.isNaN(i)) place(i, a); }}
                onClick={() => tapAbility(a)}>
                {inner}
              </button>
            );
          })}
        </div>
      </>)}

      {step === "background" && (<>
        <div className="bld-intro"><h2>{tr("Hintergrund wählen", "Choose a background")}</h2><p className="muted">{R.id === "5e-2014" ? tr("Dein Hintergrund verleiht dir zwei Fertigkeiten und ein Merkmal.", "Your background grants two skills and a feature.") : tr("Dein Hintergrund verleiht dir Fertigkeiten, ein Talent und Attributsboni.", "Your background grants skills, a feat and ability score increases.")}</p></div>
        {background && !browse ? pickedCard("var(--gold)", BACKGROUND_META[background.name]?.icon ?? "📜", srdBackground && !usingCustom ? rule(background.name) : background.name || rule(CUSTOM_BACKGROUND.name),
          [background.skills.map(rule).join(", "), background.feat && `${tr("Talent", "Feat")}: ${rule(background.feat)}`].filter(Boolean).join(" · ") || (usingCustom ? "SRD 5.1" : "Homebrew")) : (
          <div className="bld-grid">
            {visibleBackgrounds.map((b) => (
              <ChoiceCard key={b.name} color="var(--gold)" icon={BACKGROUND_META[b.name]?.icon ?? "📜"} title={rule(b.name)}
                meta={b.skills.map(rule).join(", ")} blurb={BACKGROUND_META[b.name]?.blurb ?? ""}
                selected={b.name === backgroundName} open={openCard === b.name}
                onToggle={() => setOpenCard(openCard === b.name ? "" : b.name)}
                onChoose={() => chooseBackground(b.name)} chooseLabel={tr("Hintergrund wählen", "Choose background")}>
                <Facts rows={[
                  [tr("Fertigkeiten", "Skills"), b.skills.map(rule).join(", ")],
                  ...(b.feat ? [[tr("Talent", "Feat"), rule(b.feat)] as [string, string]] : []),
                  ...(b.abilities.length ? [[tr("Attribute", "Abilities"), b.abilities.map((a) => rule(ABILITY_NAMES[a])).join(", ")] as [string, string]] : []),
                ]} />
              </ChoiceCard>
            ))}
            {offerCustom && <ChoiceCard color="var(--gold)" icon="📜" title={rule(CUSTOM_BACKGROUND.name)}
              meta={tr("2 Fertigkeiten · 2 Kenntnisse · 1 Merkmal", "2 skills · 2 proficiencies · 1 feature")} blurb={tr("Gestalte deine Herkunft nach SRD 5.1.", "Customize your background using SRD 5.1.")}
              selected={usingCustom} open={openCard === "custom"}
              onToggle={() => setOpenCard(openCard === "custom" ? "" : "custom")}
              onChoose={() => chooseBackground("", true)} chooseLabel={tr("Hintergrund wählen", "Choose background")}>
              <p>{tr("Wähle später das Akolythenpaket oder Startgold anstelle beider Ausrüstungspakete.", "Later, choose the Acolyte package or take starting gold instead of both equipment packages.")}</p>
            </ChoiceCard>}
            {homebrewBackgrounds.map((e) => (
              <ChoiceCard key={`hb-${e.name}`} color="var(--surface-2)" icon="📜" title={e.name}
                meta={`Homebrew · ${e.source}`} blurb={shortLine(entryText(e))}
                selected={e.name === backgroundName} open={openCard === `hb-${e.name}`}
                onToggle={() => setOpenCard(openCard === `hb-${e.name}` ? "" : `hb-${e.name}`)}
                onChoose={() => chooseBackground(e.name)} chooseLabel={tr("Hintergrund wählen", "Choose background")}>
                <Facts rows={Object.entries(e.info).slice(0, 5)} />
              </ChoiceCard>
            ))}
          </div>
        )}
        {usingCustom && !browse && <CustomBackground name={customName} skills={customSkills} details={details}
          species={speciesName} granted={granted} allowGM={allowGM} problem={customProblem}
          setName={setCustomName} setSkills={setCustomSkills} setDetails={setDetails} />}
        {human && background && !browse && <HumanOriginChoice value={humanDraft} onChange={setHumanDraft}
          background={backgroundName} features={otherFeats} skills={otherSkills} tools={otherTools} problem={humanIssue} optional={optionalHuman} />}
        {conflictList && !human && <p className="bld-hint" role="alert">{humanIssue}</p>}
        {originList && !browse && <MagicInitiateChoice list={originList} value={initiatePicks} onChange={setInitiateDraft} disabled={!!savedInitiate} />}
        {background && R.abilityBonusSource === "background" && !browse && (
          <div className="card bld-options">
            <h3>{tr("Attributsboni", "Ability score increases")}</h3>
            {finalOnly ? <p className="muted">{tr("Dieser Bogen enthält nur Endwerte. Hintergrundboni sind bereits enthalten. Ändere die Werte bei Bedarf unter Attribute.", "This sheet stores only final scores, including background bonuses. Change them under Abilities if needed.")}</p> : <>
            {id && <p className="muted">{tr("Bei unveränderten Basiswerten bleiben Stufenboni erhalten.", "Level-up bonuses are preserved if you leave base scores unchanged.")}</p>}
            <div className="bld-chips" role="group" aria-label={tr("Verteilung der Attributsboni", "Assign ability score increases")}>
              <button className={`bld-chip ${!triple ? "on" : ""}`} aria-pressed={!triple}
                onClick={() => setTriple(undefined)}>+2 / +1</button>
              <button className={`bld-chip ${triple ? "on" : ""}`} aria-pressed={!!triple}
                onClick={() => {
                  if (triple) return;
                  setPlus2(""); setPlus1("");
                  setTriple(background.abilities.length === 3 ? [...background.abilities] : []);
                }}>+1 / +1 / +1</button>
            </div>
            {triple ? <div className="bld-bonus-row">
              <span className="bld-bonus-label">+1</span>
              {background.abilities.length === 3
                ? <strong>{background.abilities.map(a => rule(ABILITY_NAMES[a])).join(" · ")}</strong>
                : <div className="bld-chips">{background.abilities.map(a => {
                  const picked = triple.includes(a);
                  return <button key={a} className={`bld-chip ${picked ? "on" : ""}`} aria-pressed={picked}
                    disabled={!picked && triple.length >= 3}
                    onClick={() => setTriple(picked ? triple.filter(t => t !== a) : [...triple, a])}>{rule(ABILITY_NAMES[a])}</button>;
                })}</div>}
            </div> : ([["+2", plus2, setPlus2, plus1], ["+1", plus1, setPlus1, plus2]] as const).map(([label, value, set, other]) => (
              <div key={label} className="bld-bonus-row">
                <span className="bld-bonus-label">{label}</span>
                <div className="bld-chips">
                  {background.abilities.map((a) => (
                    <button key={a} className={`bld-chip ${value === a ? "on" : ""}`} aria-pressed={value === a} disabled={a === other}
                      onClick={() => set(value === a ? "" : a)}>{rule(ABILITY_NAMES[a])}</button>
                  ))}
                </div>
              </div>
            ))}
            {bonusIssue && <p role="status" className="muted">{bonusIssue}</p>}
            </>}
          </div>
        )}
      </>)}

      {step === "equipment" && (<>
        {humanIssue && <p className="bld-hint" role="alert">{tr("Hintergrund:", "Background:")} {humanIssue}</p>}
        <div className="bld-intro">
          <h2>{tr("Ausrüstung", "Equipment")}</h2>
          <p className="muted">{existing ? tr("Ein bestehender Charakter behält sein Inventar.", "An existing character keeps their inventory.") : R.id === "5e-2014"
            ? tr("Startausrüstung der Klasse laut SRD 5.1 mit ihren (a)/(b)-Wahlen plus die Ausrüstung des Hintergrunds – oder Startgold.", "Choose your class equipment (options a/b) and background equipment, or take starting gold instead (SRD 5.1).")
            : tr("Klasse und Hintergrund bieten laut SRD 5.2.1 je ein Paket oder Gold.", "Your class and background each offer a package or gold (SRD 5.2.1).")} {tr("Gegenstände landen angelegt im Inventar.", "Items start equipped in your inventory.")}</p>
        </div>
        {cls && existing ? (
          <div className="card bld-options">
            <h3>🎒 {tr("Aktuelles Inventar bleibt", "Keep current inventory")}</h3>
            <p className="muted">{[...inventory.map((i) => (i.qty > 1 ? `${i.qty} × ${equipmentName(i)}` : equipmentName(i))), ...splitEquipment(existing.equipment).items].join(", ") || tr("Keine Gegenstände.", "No items.")}</p>
            <p className="bld-hint">{tr("Weitere SRD-Gegenstände fügst du auf dem Bogen unter Inventar hinzu.", "Add other SRD items in the Inventory section of your sheet.")}</p>
          </div>
        ) : cls ? (<>
          <StartingEquipmentChoice edition={R.id} catalog={catalog} testId="class-equipment"
            title={rule(cls.name)} icon={<span aria-hidden>{classMeta(cls.name).icon}</span>}
            packages={classPkgs} value={classEquip} onChange={setClassEquip}
            goldLabel={() => goldMode === "roll" && !goldRoll ? `${goldSpec.count}${die}${goldSpec.sides} × ${goldSpec.mult} ${goldUnit}` : `${startGold} ${goldUnit}`}
            goldExtra={goldMode === "fixed" ? <span className="muted">{tr("Von der Spielleitung festgelegt.", "Set by the DM.")}</span> : goldRolls && (goldRoll ? (
              <span className="bld-dice bld-mt">
                {live("gold")?.dice.map((d, i) => <span key={i} className="bld-die">{d}</span>)} <span className="muted">🔒 × {goldSpec.mult}</span>
              </span>
            ) : (
              <button className="bld-mt" disabled={goldBusy} onClick={(e) => { e.stopPropagation(); void rollGold(); }}>
                🎲 {tr(`${goldSpec.count}W${goldSpec.sides} × ${goldSpec.mult} würfeln (einmalig)`, `Roll ${goldSpec.count}d${goldSpec.sides} × ${goldSpec.mult} (once)`)}{goldMode === "class" ? ` – ${tr("sonst Durchschnitt", "otherwise average")} ${R.startingGold(className).fixed} ${goldUnit}` : ""}
              </button>
            ))} />
          {bgPkgs.length > 0 && kitName && (
            <StartingEquipmentChoice edition={R.id} catalog={catalog} testId="background-equipment"
              title={`${stepLabels.background}: ${rule(kitName)}`} icon={<span aria-hidden>{BACKGROUND_META[kitName]?.icon ?? "📜"}</span>}
              packages={bgPkgs} value={bgEquip} onChange={setBgEquip} />
          )}
          {classPkg?.dropsBackground && kitName && backgroundPackages(R.id, kitName).length > 0 && (
            <p className="bld-hint">{tr("Mit Startgold entfällt laut SRD 5.1 auch die Ausrüstung des Hintergrunds.", "Under SRD 5.1, taking starting gold also replaces background equipment.")}</p>
          )}
          {!background && <p className="bld-hint">{tr("Wähle einen Hintergrund, um auch seine Ausrüstung zu erhalten.", "Choose a background to receive its equipment.")}</p>}
          {resolved && (
            <div className="card bld-options se-result" data-testid="equipment-result">
              <h3>{tr("Ergebnis", "Result")}</h3>
              <p className="muted">{[...resolved.items.map((i) => `${i.qty > 1 ? `${i.qty} × ` : ""}${equipmentName(i)}${i.equipped ? " ✓" : ""}`),
                ...resolved.text.map((t) => `${rule(t)} (${tr("Freitext", "free text")})`), `${resolved.gp} ${goldUnit}`].join(", ")}</p>
              <p className="bld-hint">✓ = {tr("angelegt · Rüstungsklasse:", "equipped · Armor Class:")} {ac}</p>
            </div>
          )}
        </>) : (
          <div className="card empty">{tr("Wähle zuerst eine Klasse.", "Choose a class first.")}<br /><button className="primary bld-mt" onClick={() => goStep(0)}>{tr("Zur Klasse", "Go to class")}</button></div>
        )}
        {cls && masteryMax > 0 && (
          <WeaponMasteryChoice className={cls.name} count={masteryMax} value={masteryPicks} onChange={setMasteryDraft}
            highlight={carriedWeapons} />
        )}
      </>)}

      {step === "spells" && cls && (<>
        <div className="bld-intro">
          <h2>{tr("Zauber wählen", "Choose spells")}</h2>
          <p className="muted">{tr(`Zauberliste für ${rule(cls.name)} bis Grad ${highest}. Die Anzahl richtet sich nach der Klassentabelle für Stufe ${level}.`, `Choose from the ${cls.name} list through spell level ${highest}. The number of spells comes from the class table for level ${level}.`)}</p>
          {gains.prepared.size > 0 && <p className="muted">{spores ? tr("Zusätzlicher Zaubertrick und immer vorbereitete Zauber (zählen nicht zum Limit)", "Bonus cantrip and always-prepared spells (do not count against the limit)") : tr("Immer vorbereitet (zählt nicht zum Limit)", "Always prepared (does not count against the limit)")}: {[...gains.prepared].map(spellLabel).join(", ")}.</p>}
          {chosenSpells.some(n => gains.temporary.has(n)) && <p className="muted">{tr("Hast du einen Zirkelzauber doppelt gewählt, kannst du den normalen Platz freigeben. Solange das Land aktiv ist, bleibt der Zauber vorbereitet.", "If you chose a Circle Spell twice, you can free up its regular slot. It stays prepared while that land is active.")}</p>}
          {gains.expanded.size > 0 && <p className="muted">{tr("Die zusätzlichen Zauber des Unholds sind wählbar und zählen zum Limit.", "You can choose the Fiend’s additional spells. They count against your limit.")}</p>}

        </div>
        {!!savantChoices.length && <SavantSpellChoice rules={R} picks={savantChoices} book={chosenSpells} value={pickedSavant} onChange={setSavantDraft} />}
        {oldSavant && <p className="muted">{tr("Gelehrter der Hervorrufungsmagie · im Zauberbuch:", "Evocation Savant · in spellbook:")} {Object.values(oldSavant).map(spellLabel).join(", ")}.</p>}
        {oldSavant && !savantDone && <p role="alert">{tr("Diese Stufe erlaubt nicht alle gespeicherten Zauber aus Gelehrter der Hervorrufungsmagie.", "Not all saved Savant spells are available at this level.")}</p>}
        {hasLore && <LoreSpellChoice rules={R} options={lorePool} value={lorePicks}
          onChange={setLoreDraft} disabled={!!oldLore} />}
        {oldLore && !loreDone && <p role="alert">{tr("Diese Stufe erlaubt nicht alle gespeicherten Zauber des Wissens.", "Not all saved Lore spells are available at this level.")}</p>}
        {secrets && <p className="muted" data-testid="bard-secrets"><strong>{tr("Magische Geheimnisse:", "Magical Secrets:")}</strong> {secrets.hint}</p>}
        {orderCantripError && <p role="alert">{orderCantripError}</p>}
        {(secretError || secrets?.problem) && <p role="alert">{secretError ?? secrets?.problem}</p>}
        {unavailable.map(n => <button key={n} className="ghost" onClick={() => setSpells(list => list.filter(x => x !== n))}>
          {tr(`${spellLabel(n)} entfernen (nicht in der aktuellen Auswahl)`, `Remove ${n} (not in the current selection)`)}
        </button>)}
        <div className="bld-spell-tabs">
          {maxCantrips > 0 && (
            <button className={`bld-spell-tab ${spellTab === "cantrip" ? "active" : ""} ${chosenCantrips >= maxCantrips ? "full" : ""}`}
              onClick={() => { setSpellTab("cantrip"); setLevelFilter("all"); }}>
              <span>{tr("Zaubertricks", "Cantrips")}</span><strong>{chosenCantrips} / {maxCantrips} {tr("gewählt", "selected")}</strong>
            </button>
          )}
          <button className={`bld-spell-tab ${spellTab === "spell" || maxCantrips === 0 ? "active" : ""} ${chosenLeveled >= maxPrepared ? "full" : ""}`}
            style={maxCantrips === 0 ? { gridColumn: "1 / -1" } : undefined}
            onClick={() => { setSpellTab("spell"); setLevelFilter("all"); }}>
            <span>{spellCountKind === "known" ? tr("Bekannte Zauber", "Known spells") : tr("Vorbereitete Zauber", "Prepared spells")}</span><strong>{chosenLeveled} / {maxPrepared} {tr("gewählt", "selected")}</strong>
          </button>
        </div>
        <div className="bld-filters">
          <input type="search" placeholder={tr("Zauber suchen…", "Search spells…")} value={search} onChange={(e) => setSearch(e.target.value)} />
          <select value={schoolFilter} onChange={(e) => setSchoolFilter(e.target.value)} aria-label={tr("Schule", "School")}>
            <option value="">{tr("Alle Schulen", "All schools")}</option>
            {SCHOOLS.map((s) => <option key={s} value={s}>{rule(s)}</option>)}
          </select>
          <select value={timeFilter} onChange={(e) => setTimeFilter(e.target.value)} aria-label={tr("Zeitaufwand", "Casting time")}>
            <option value="">{tr("Beliebiger Zeitaufwand", "Any casting time")}</option>
            {TIMES.map(([k, label]) => <option key={k} value={k}>{k === "long" ? tr("Länger", label) : rule(label)}</option>)}
          </select>
        </div>
        {(spellTab === "spell" || maxCantrips === 0) && highest > 1 && (
          <div className="bld-level-chips">
            {(["all", ...Array.from({ length: highest }, (_, i) => i + 1)] as const).map((l) => (
              <button key={l} className={`bld-chip ${levelFilter === l ? "on" : ""}`} onClick={() => setLevelFilter(l)}>
                {l === "all" ? tr("Alle Grade", "All levels") : rule(`Level ${l}`)}
              </button>
            ))}
          </div>
        )}
        <div className="bld-spells">
          {shownSpells.map(({ s, display }) => {
            const on = spells.includes(s.name);
            const full = spellFull(s);
            return (
              <div key={s.name} className={`bld-spell ${on ? "on" : ""}`}>
                <button className="bld-spell-main" disabled={!on && full} onClick={() => toggleSpell(s)} aria-pressed={on}>
                  <span className="bld-spell-lvl">{s.level === 0 ? tr("Z", "C") : s.level}<small>{s.level === 0 ? tr("Zaubertrick", "Cantrip") : tr("Grad", "Level")}</small></span>
                  <span className="bld-spell-text">
                    <strong>{display.name}</strong>
                    <span className="bld-spell-meta">{display.school} · {display.castingTime}{display.range && ` · ${display.range}`}</span>
                    <span className="bld-spell-desc">{shortLine(display.description)}</span>
                    {(s.concentration || s.ritual || s.homebrew) && (
                      <span className="bld-spell-tags">
                        {s.concentration && <span className="bld-tag">{tr("Konzentration", "Concentration")}</span>}
                        {s.ritual && <span className="bld-tag">{tr("Ritual", "Ritual")}</span>}
                        {s.homebrew && <span className="bld-tag">{tr("Homebrew", "Homebrew")}</span>}
                      </span>
                    )}
                  </span>
                  <span className="bld-spell-box">✓</span>
                </button>
                <button className="bld-spell-more" onClick={() => setExpanded(expanded === s.name ? "" : s.name)}>
                  {expanded === s.name ? tr("Weniger", "Less") : tr("Details", "Details")}
                </button>
                {expanded === s.name && (
                  <div className="bld-spell-full">
                    {[display.duration && `${tr("Wirkungsdauer", "Duration")}: ${display.duration}`, display.components && `${tr("Komponenten", "Components")}: ${display.components}`].filter(Boolean).join(" · ")}
                    {"\n\n"}{display.description}{display.higherLevels ? `\n\n${tr("Auf höheren Graden.", "Using a Higher-Level Spell Slot.")} ${display.higherLevels}` : ""}
                  </div>
                )}
              </div>
            );
          })}
          {shownSpells.length === 0 && <div className="card empty">{tr("Keine Zauber passen zu den Filtern.", "No spells match these filters.")}</div>}
        </div>
        {hasMeta && (unchangedMeta && metaIssue ? (
          <div className="card bld-options">
            <h3>{tr("Metamagie", "Metamagic")}</h3>
            <p className="bld-hint">{tr("Bisherige Auswahl:", "Current selection:")} {savedMeta.map(rule).join(", ") || tr("keine", "none")}. {tr("Du kannst sie unverändert behalten oder neu wählen.", "Keep it as is or choose again.")}</p>
            <button onClick={() => setMetaEdit(savedMeta)}>{tr("Metamagie bearbeiten", "Edit Metamagic")}</button>
          </div>
        ) : <MetamagicChoice edition={R.id} level={level} value={metamagic} onChange={setMetaEdit} />)}
        {hasMeta && oldSorcerer && metaEdit && (
          <button onClick={() => setMetaEdit(undefined)}>{tr("Gespeicherte Metamagie wiederherstellen", "Restore saved Metamagic")}</button>
        )}
        {hasArcanum && (keepArcanum && arcanumIssue ? (
          <div className="card stack">
            <h3>{tr("Mystisches Arkanum", "Mystic Arcanum")}</h3>
            <p className="bld-hint">{tr("Bisherige Auswahl:", "Current selection:")} {oldArcanum.map(spellLabel).join(", ") || tr("keine", "none")}. {tr("Du kannst sie unverändert behalten oder ergänzen.", "Keep it as is or add to it.")}</p>
            <button onClick={() => setArcanumEdit(arcana)}>{tr("Mystisches Arkanum bearbeiten", "Edit Mystic Arcanum")}</button>
          </div>
        ) : <MysticArcanum rules={R} level={level} value={arcana} onChange={setArcanumEdit} />)}
        {hasArcanum && oldWarlock && arcanumEdit &&
          <button onClick={() => setArcanumEdit(undefined)}>{tr("Gespeicherte Arkana wiederherstellen", "Restore saved Arcana")}</button>}
        {hasInvocations && (unchangedWarlock && invocationIssue && !invocationError ? (
          <div className="card bld-options">
            <h3>{tr("Schauerliche Anrufungen", "Eldritch Invocations")}</h3>
            <p className="bld-hint">{tr("Bisherige Auswahl:", "Current selection:")} {invocationSummary || tr("keine", "none")}. {tr("Du kannst sie unverändert behalten oder neu wählen.", "Keep it as is or choose again.")}</p>
            <button onClick={() => setInvocationEdit(invocations)}>{tr("Anrufungen bearbeiten", "Edit invocations")}</button>
          </div>
        ) : <InvocationChoice input={invocationInput} value={invocations} onChange={setInvocationEdit} />)}
        {chooseLesson && <LaterInitiateChoice kind="lesson" options={lessonLists} value={lessonMagic} onChange={setLessonMagic} />}
        {lessonIssue && <p className="bld-hint" role="alert">{lessonIssue}</p>}
        {hasInvocations && oldWarlock && invocationEdit && (
          <button onClick={() => setInvocationEdit(undefined)}>{tr("Gespeicherte Anrufungen wiederherstellen", "Restore saved invocations")}</button>
        )}
      </>)}

      {step === "finish" && (
        <div className="bld-final">
          <div className="card bld-summary" style={{ ["--cls" as string]: classMeta(className).color }}>
            <div className="bld-summary-top">
              <span className="bld-portrait">{classMeta(className).icon}</span>
              <div className="bld-summary-name">
                <label htmlFor="bld-name">{tr("Name", "Name")}</label>
                <input id="bld-name" value={name} maxLength={60} placeholder={tr("Wie heißt dein Held?", "What is your character’s name?")} onChange={(e) => setName(e.target.value)} />
                <div className="bld-summary-line">
                  {tr("Stufe", "Level")} {level}{speciesName && ` · ${srdSpecies ? rule(speciesName) : speciesName}`}{className && ` · ${rule(className)}`}{chosenSubclass && ` (${chosenSubclass === SPORES_CIRCLE ? tr("Zirkel der Sporen", SPORES_CIRCLE) : rule(chosenSubclass)})`}
                </div>
                {giant && <div className="muted">{tr("Riesische Abstammung:", "Giant Ancestry:")} {rule(giant.name)}</div>}
                {tiefling && <div className="muted">{rule(tiefling.lineage)} · {rule(ABILITY_NAMES[tiefling.ability])} · {creatureSize(tiefling.size)}</div>}
                {gnome && <div className="muted">{rule(gnome.lineage)} · {rule(ABILITY_NAMES[gnome.ability])}</div>}
                {elf && <div className="muted">{rule(elf.lineage)} · {rule(elf.skill)} · {spellName(elf.cantrip, R.id)} ({rule(ABILITY_NAMES[elf.ability])})</div>}
                {dragon && <div className="muted">{rule("Draconic Ancestry")}: {dragonName(dragon.id)} · {rule(dragon.type)}</div>}
                {background && <div className="muted">{tr("Hintergrund:", "Background:")} {srdBackground && !usingCustom ? rule(background.name) : background.name}</div>}
              </div>
            </div>
            <div className="bld-stats">
              <div><span>{tr("Trefferpunkte", "Hit Points")}</span><strong>{cls && !hpRollsMissing ? maxHp : "–"}</strong></div>
              <div><span>{tr("Rüstungsklasse", "Armor Class")}</span><strong>{ac}</strong></div>
              <div><span>{tr("Übungsbonus", "Proficiency")}</span><strong>{fmtMod(profBonus(level))}</strong></div>
              <div><span>{tr("Bewegungsrate", "Speed")}</span><strong>{species?.speed ?? "–"}</strong></div>
            </div>
            {hpMethod === "roll" && cls && level > 1 && !keepRolledHp && (
              <div className="bld-hp-roll">
                <span className="muted">{tr(`Trefferpunkte werden gewürfelt (W${cls.hitDie} pro Stufe ab Stufe 2).`, `Roll for hit points (d${cls.hitDie} per level starting at level 2).`)}</span>
                {hpRolls.some((r) => r !== undefined) && (
                  <span className="bld-dice">{hpRolls.map((r, i) => <span key={i} className="bld-die">{r ?? "?"}</span>)}</span>
                )}
                {hpRollsMissing
                  ? <button disabled={hpBusy} onClick={rollHp}>🎲 {tr("Trefferpunkte würfeln (einmalig)", "Roll hit points (once)")}</button>
                  : <span className="muted">🔒 {tr("Gewürfelt", "Rolled")}</span>}
              </div>
            )}
            {hpMethod === "max" && <p className="muted">{tr("Kampagnenregel: maximale Trefferpunkte pro Stufe.", "Campaign rule: maximum hit points per level.")}</p>}
            <div className="bld-mini-abilities">
              {ABILITIES.map((a) => (
                <div key={a} className="panel-light"><span>{rule(a.toUpperCase())}</span><strong>{abilities[a] ? fmtMod(mod(abilities[a])) : "–"}</strong><small>{abilities[a] || "–"}</small></div>
              ))}
            </div>
            {warrior?.summary && <p className="muted">{tr("Kampfstil:", "Fighting Style:")} {warrior.summary.split(/( · |: | → )/).map(value => R.getSpell(value) ? spellLabel(value) : rule(value)).join("")}</p>}
            {fighter?.first && <p className="muted">{tr("Kampfstil:", "Fighting Style:")} {[fighter.first, fighter.champion].filter(Boolean).map(rule).join(" · ")}</p>}
            {order && <p className="muted">{rule(orderTitle(order))}: {rule(order)}</p>}
            {power && <p className="muted">{rule(powerTitle(className))}: {rule(power)}</p>}
            {hasMeta && <p className="muted" data-testid="builder-metamagic">{tr("Metamagie:", "Metamagic:")} {metamagic.map(rule).join(", ") || tr("keine", "none")}</p>}
            {hasArcanum && <p className="muted">{tr("Mystisches Arkanum:", "Mystic Arcanum:")} {arcana.map(spellLabel).join(", ") || tr("keine", "none")}</p>}
            {hasInvocations && <p className="muted" data-testid="builder-invocations">{tr("Schauerliche Anrufungen:", "Eldritch Invocations:")} {invocationSummary || tr("keine", "none")}</p>}
            {hasLore && <p className="muted">{rule(loreFeature(R))}: {lorePicks.filter(Boolean).map(spellLabel).join(", ") || tr("noch keine gewählt", "none selected yet")}</p>}
            {!!savantNames.length && <p className="muted">{tr("Gelehrter der Hervorrufungsmagie · im Zauberbuch:", "Evocation Savant · in spellbook:")} {savantNames.map(spellLabel).join(", ")}</p>}
            {masteryMax > 0 && <p className="muted">{tr("Waffenbeherrschung:", "Weapon Mastery:")} {masteryPicks.map((w) => rule(masteryWeapon(w)?.name ?? w)).join(", ") || tr("noch keine gewählt", "none selected yet")}</p>}
            {isCaster && <p className="muted">{tr("Zauber:", "Spells:")} {chosenSpells.length ? chosenSpells.map(spellLabel).join(", ") : tr("noch keine gewählt", "none selected yet")}{gains.prepared.size > 0 && <> · {spores ? tr("Sporen-Zauber", "Spore spells") : tr("Immer vorbereitet", "Always prepared")}: {[...gains.prepared].map(spellLabel).join(", ")}</>}</p>}
            {missing.length > 0
              ? <p className="chr-error">{tr("Es fehlt noch:", "Still missing:")} {missing.join(", ")}</p>
              : <p className="bld-ready">{tr("Alles bereit – speichere deinen Charakter.", "All set – save your character.")}</p>}
          </div>
          <div className="card bld-options bld-story">
            <label htmlFor="bld-appearance">{tr("Aussehen", "Appearance")} <span className="muted">{tr("(optional)", "(optional)")}</span></label>
            <textarea id="bld-appearance" rows={3} maxLength={2000} value={appearance}
              placeholder={tr("Größe, Haare, Augen, Kleidung, Auffälliges …", "Height, hair, eyes, clothes, distinguishing features…")} onChange={(e) => setAppearance(e.target.value)} />
            <label htmlFor="bld-backstory">{tr("Hintergrundgeschichte", "Backstory")} <span className="muted">{tr("(optional)", "(optional)")}</span></label>
            <textarea id="bld-backstory" rows={5} maxLength={8000} value={backstory}
              placeholder={tr("Woher kommt dein Held, was treibt ihn an?", "Where is your character from and what drives them?")} onChange={(e) => setBackstory(e.target.value)} />
            {id && existing?.campaignId && settings.freeEdit !== true && campaignOwner !== user?.uid && (
              <p className="muted">{tr("In dieser Kampagne muss die Spielleitung Änderungen an Klasse, Herkunft, Hintergrund, Attributen und Zaubern genehmigen, außer beim Stufenaufstieg. Name, Aussehen und Geschichte änderst du frei.",
                "In this campaign, changes to class, ancestry, background, abilities and spells need DM approval unless you are leveling up. You can freely edit your name, appearance and backstory.")}</p>
            )}
          </div>
        </div>
      )}

      <div className="bld-bar">
        <button disabled={stepIndex === 0} onClick={() => goStep(stepIndex - 1)}>← {tr("Zurück", "Back")}</button>
        <span className="bld-bar-pos">{stepIndex + 1} / {steps.length}</span>
        {last ? (
          <button className="primary" disabled={missing.length > 0 || saving} onClick={save}>{saving ? tr("Speichert…", "Saving…") : tr("Speichern", "Save")}</button>
        ) : (
          <button className="primary" disabled={step === conflictStep || (step === "species" && ancestryMissing) || (step === "background" && (!!bonusIssue || !!humanIssue || !initiateDone || !!customProblem)) || (step === "class" && (!!fighter?.problem || !!warrior?.problem || orderMissing || powerMissing || !landDone || !hunterComplete)) || (step === "spells" && (!!orderCantripError || !!secretError || !loreDone || !savantDone || !!invocationError || !!arcanumError || !!metaError))} onClick={() => goStep(stepIndex + 1)}>{tr("Weiter", "Next")} →</button>
        )}
      </div>
    </div>
  );
}
