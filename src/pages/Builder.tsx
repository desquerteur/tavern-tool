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
import { BuilderConflict, characterRef, labelKeys, logChange, newCharacterId, saveCharacter, updateCharacterFields } from "../lib/characters";
import { GIANTS, giantChoice, giantFeature, isGiantMarker } from "../rules/giantAncestry";
import { PENDING_EDIT_KEYS } from "../lib/pendingEdits";
import { attachCharacter, refFromCharacter } from "../lib/campaigns";
import { watchPackEntries, type ContentEntry } from "../lib/contentPacks";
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
import { characterArmorClass } from "../rules/items";
import { backgroundPackages, chosenSlots, classPackages, resolveEquipment, type EquipSelection } from "../rules/startingEquipment";
import { chosenMasteries, masteryCount, masteryWeapon } from "../rules/weaponMastery";
import { openPicks, StartingEquipmentChoice } from "../components/StartingEquipmentChoice";
import { WeaponMasteryChoice } from "../components/WeaponMasteryChoice";
import "./Character.css";

type StepId = "rules" | "class" | "species" | "abilities" | "background" | "equipment" | "spells" | "finish";
const STEP_LABELS: Record<StepId, string> = {
  rules: "Regelwerk", class: "Klasse", species: "Spezies", abilities: "Attribute", background: "Hintergrund",
  equipment: "Ausrüstung", spells: "Zauber", finish: "Fertig",
};
const DEFAULT_SCORES: Abilities = { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 };
const ALL_EIGHT: Abilities = { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 };
/** SRD 5.2 point-buy costs (27 points, scores 8–15). */
const POINT_COST: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
const POINT_BUDGET = 27;

// Class tables (cantrips, prepared/known spells, starting gold) come from the rules engine (src/rules).
const SCHOOLS = ["Abjuration", "Conjuration", "Divination", "Enchantment", "Evocation", "Illusion", "Necromancy", "Transmutation"];
const TIMES = [["action", "Action"], ["bonus", "Bonus Action"], ["reaction", "Reaction"], ["long", "Länger"]] as const;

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
  range: string; duration: string; components: string; description: string; higherLevels?: string; homebrew?: boolean;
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
        {selected ? <span className="bld-check" aria-label="gewählt">✓</span> : <span className="bld-caret">{open ? "▴" : "▾"}</span>}
      </button>
      {blurb && <p className="bld-blurb">{blurb}</p>}
      {open && (
        <div className="bld-choice-details">
          {children}
          <button className="primary bld-choose" disabled={selected} onClick={onChoose}>{selected ? "Gewählt" : chooseLabel}</button>
        </div>
      )}
    </div>
  );
}

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return <dl className="bld-facts">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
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
  const [existing, setExisting] = useState<Character>();
  const [conflictId, setConflictId] = useState<string>();
  const [loading, setLoading] = useState(Boolean(id));
  const [loadedCampaign, setLoadedCampaign] = useState<string>();
  const [campaignError, setCampaignError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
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
  const [giantDraft, setGiantDraft] = useState<string>();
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
        setError("Charakter nicht gefunden.");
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
        const own = c.skillProficiencies.filter((s) => !bgSkills.includes(s) && !(sp?.skills ?? []).includes(s));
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
        setGiantDraft(undefined);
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
    }).catch((e: Error) => { setError(e.message); setLoading(false); });
  }, [id, user]);

  // Campaign settings (campaigns/{id}.settings, plus legacy top-level flags). Missing = everything allowed.
  useEffect(() => {
    if (!campaignId || !user) return;
    let active = true;
    setCampaignError("");
    getDoc(doc(db, "campaigns", campaignId)).then((snap) => {
      if (!active) return;
      const data = snap.data();
      if (!data) throw new Error("Kampagne nicht gefunden.");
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
    }).catch(() => { if (active) setCampaignError("Kampagnenregeln konnten nicht geladen werden."); });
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
  const species = srdSpecies ?? (hbSpecies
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
  const granted = [...classSkills, ...(srdSpecies?.skills ?? []), ...speciesSkills];
  const customProblem = !usingCustom ? ""
    : homebrewBackgrounds.some(b => b.name.toLowerCase() === customName.trim().toLowerCase()) ? "Dieser Hintergrund existiert bereits."
    : backgroundError(customName, customSkills, details, speciesName, granted, allowGM)
      || (cls && (classSkills.length !== cls.skillCount || classSkills.some(s => !cls.skills.includes(s))
        || speciesSkills.length !== (srdSpecies?.skillChoice ?? 0) || new Set(granted).size !== granted.length)
        ? "Prüfe die Anzahl und Auswahl deiner Klassen- und Spezies-Skills." : "");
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
      ?? (adjusted.overflow ? "Diese Verteilung würde einen Stufenbonus verdrängen. Wähle andere Attribute." : undefined);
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
  const conMod = mod(abilities.con || 10);
  const avgHp = R.maxHitPoints(className, level, abilities.con || 10, speciesName, chosenSubclass);
  const avgPerLevel = cls ? Math.max(1, cls.hitDie / 2 + 1 + conMod) : 0;
  // An edit that leaves class, level, subclass and CON alone keeps the stored max HP (sheet level-ups, DM changes).
  const keepRolledHp = Boolean(existing && existing.className === className && existing.level === level);
  const keepHp = Boolean(keepRolledHp && existing && (existing.subclass ?? undefined) === chosenSubclass
    && (existing.abilities?.con === abilities.con || (sameProgression && mod(existing.abilities.con) === conMod)));
  // Locked HP rolls for levels 2..level (stored die value capped to this class's die).
  const hpRolls = cls ? Array.from({ length: level - 1 }, (_, i) => live(hpKey(i + 2))?.total)
    .map((v) => (v === undefined ? undefined : Math.min(v, cls.hitDie))) : [];
  const hpRollsMissing = Boolean(hpMethod === "roll" && cls && level > 1 && !keepRolledHp && hpRolls.some((v) => v === undefined));
  const maxHp = !cls ? 0
    : keepHp ? existing!.maxHp
    : hpMethod === "max" ? avgHp + (level - 1) * (Math.max(1, cls.hitDie + conMod) - avgPerLevel)
    : hpMethod === "roll" ? (keepRolledHp ? existing!.maxHp
      : avgHp + hpRolls.reduce<number>((s, r) => s + (r === undefined ? 0 : Math.max(1, r + conMod) - avgPerLevel), 0))
    : avgHp;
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
    } catch (e) { setError((e as Error).message); }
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
    try { await rollLocked("gold", { label: `Startgold (${goldSpec.count}d${goldSpec.sides} × ${goldSpec.mult} GP)`, sides: goldSpec.sides, count: goldSpec.count }); } catch (e) { setError((e as Error).message); }
    setGoldBusy(false);
  };
  // SRD 5.1 starting wealth: the average, or one locked roll of the class dice.
  const goldRolls = goldMode === "roll" || (R.id === "5e-2014" && goldMode === "class");
  const startGold = goldMode === "fixed" ? settings.startGold?.gp ?? 0
    : goldMode === "roll" || (goldRolls && goldRoll) ? goldRoll : R.startingGold(className).fixed;

  // --- starting equipment (new characters only; an existing character keeps its inventory) ---
  const catalog = useItemCatalog(R.id, !id && !!cls);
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
  const sameModifiers = sameProgression && ABILITIES.every(a => mod(existing.abilities[a]) === mod(abilities[a]));
  const ac = sameModifiers ? existing.ac : characterArmorClass(R, { className, level, subclass: chosenSubclass, abilities }, splitEquipment(equipment).items, inventory).total;

  // --- Weapon Mastery (SRD 5.2): new characters choose; an edit keeps valid choices and may fill missing ones ---
  const masteryMax = masteryCount(R.id, className, level);
  const masteryKept = existing && existing.className === className ? chosenMasteries({ ...existing, ruleset: R.id, className, level }) : [];
  const masteryPicks = masteryMax ? (masteryDraft ?? masteryKept).slice(0, masteryMax) : [];
  const masteryDone = !masteryMax || masteryPicks.length === masteryMax || (!!existing && masteryDraft === undefined);
  const carriedWeapons = inventory.flatMap((i) => (i.weapon && (i.base ?? i.srd) ? [i.base ?? i.srd!] : []));

  const proficient = [...new Set([
    ...(background?.skills ?? []), ...classSkills, ...(srdSpecies?.skills ?? []), ...(speciesSkills.length ? speciesSkills : []),
  ])];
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
  const giant = goliath ? GIANTS.find(g => g.id === (giantDraft ?? savedGiant?.id)) : undefined;
  // Older sheets can defer the choice; a rebuild cannot erase a saved ancestry.
  const optionalGiant = oldGoliath && !oldGoliath.features.some(isGiantMarker);
  const giantMissing = goliath && !optionalGiant && !giant;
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
  const skilledIssue = conflictStep ? `${STEP_LABELS[conflictStep]}: ${duplicate} ist bereits durch Skilled abgedeckt.` : undefined;
  const later = retainedInitiates(existing, className, level);
  const humanList = humanOriginFeat?.feat === "Magic Initiate" ? humanOriginFeat.list : undefined;
  const conflictList = INITIATE_LISTS.find(l => later[l] && (l === originList || l === humanList));
  const humanIssue = conflictList ? `Magic Initiate: ${conflictList} ist bereits durch ein Feat vergeben.`
    : !human || (optionalHuman && !humanDraft) ? undefined
    : humanDraft?.feat === "Magic Initiate" && !humanOriginFeat ? "Vervollständige Magic Initiate für Versatile."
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
    if (!lessonLists.includes(originalList)) lessonIssue = `Magic Initiate: ${originalList} ist schon vergeben. Ändere die Herkunft oder die Invocation.`;
  } else if (chooseLesson) {
    const { list, picks } = lessonMagic;
    if (list && lessonLists.includes(list) && validInitiate(list, picks)) {
      later[list] = { className, level: 0, picks };
    } else lessonIssue = "Vervollständige Magic Initiate für Lessons of the First Ones.";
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
  const invocationSummary = [invocations.boon, ...invocations.picks, ...Object.values(later).filter(g => !g.level).map(g => [g.picks.cantrip1, g.picks.cantrip2, g.picks.spell].join(", ")), ...(invocations.training ?? []), ...invocations.cantrips, ...invocations.rituals].filter(Boolean).join(", ");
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
      duration: e.info.Dauer ?? "", components: e.info.Komponenten ?? "", description: e.entriesText, homebrew: true,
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
    ? `Höchstens ${maxCantrips} Cantrips erlaubt. Wähle die überzähligen Cantrips unter Zauber ab.`
    : !savedOrder && orderExtra(order) && chosenCantrips < maxCantrips
      ? `Wähle für ${order} insgesamt ${maxCantrips} Cantrips unter Zauber.` : undefined;
  const chosenLeveled = secrets?.known ?? chosenSpells.length - chosenCantrips;
  // The level selector keeps the draft, including any previously selected Secrets.
  const lostSecrets = className === "Bard" && level < 10 && (unavailable.some(n => R.getSpell(n))
    || chosenCantrips > maxCantrips || chosenLeveled > maxPrepared);
  const secretError = unchangedList ? undefined : lostSecrets
    ? "Prüfe Zauberliste und Anzahl: Magical Secrets gibt es erst ab Bardenstufe 10." : secrets?.problem;
  const spellFull = (s: SpellCard) => secrets ? !secrets.allows(s.name, s.level)
    : s.level === 0 ? chosenCantrips >= maxCantrips : chosenLeveled >= maxPrepared;
  const spellsDone = !isCaster || (!orderCantripError && !secretError && loreDone && savantDone && !invocationError && !arcanumError && !metaError && chosenCantrips >= maxCantrips && chosenLeveled >= maxPrepared);
  const shownSpells = spellPool.filter((s) =>
    (maxCantrips > 0 && spellTab === "cantrip" ? s.level === 0 : s.level > 0)
    && (levelFilter === "all" || s.level === levelFilter)
    && (!schoolFilter || s.school === schoolFilter)
    && (!timeFilter || timeKind(s.castingTime) === timeFilter)
    && (!search.trim() || `${s.name} ${s.description}`.toLowerCase().includes(search.trim().toLowerCase())))
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));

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
    setGiantDraft(undefined);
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
    } catch (e) {
      setError((e as Error).message);
    } finally {
      window.clearInterval(timer);
      setTumble((t) => Object.fromEntries(Object.entries(t).filter(([k]) => !todo.includes(Number(k)))));
      setRolling((r) => r.filter((i) => !todo.includes(i)));
    }
  }

  const toggle = (list: string[], value: string) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

  async function save() {
    if (!user || !rulesReady || !cls || !species || !background) return;
    if (chosenSubclass && sporesPackId && !spores && !retainSpores) { setError("Der gewählte TCE-Import ist nicht verfügbar."); return; }
    if (giantMissing) { setError("Bitte eine Giant Ancestry wählen."); return; }
    if (warrior?.problem) { setError(warrior.problem); return; }
    if (fighter?.problem) { setError(fighter.problem); return; }
    if (orderMissing) { setError(`Bitte die Rolle für ${orderTitle(orders[0])} wählen.`); return; }
    if (powerMissing) { setError(`Bitte eine Option für ${powerTitle(className)} wählen.`); return; }
    if (orderCantripError) { setError(orderCantripError); return; }
    if (!hunterComplete) { setError("Bitte die Entscheidungen für Hunter vervollständigen."); return; }
    if (customProblem) { setError(customProblem); return; }
    if (bonusIssue) { setError(bonusIssue); return; }
    if (skilledIssue) { setError(skilledIssue); return; }
    if (humanIssue) { setError(humanIssue); return; }
    if (!initiateDone) { setError("Bitte die Zauberauswahl für Magic Initiate vervollständigen."); return; }
    if (!landDone) { setError("Bitte die Entscheidungen für Circle of the Land vervollständigen."); return; }
    if (!savantDone) { setError("Bitte die Zauberauswahl für Evocation Savant prüfen."); return; }
    if (metaError) { setError(metaError); return; }
    if (arcanumError) { setError(arcanumError); return; }
    if (invocationError) { setError(invocationError); return; }
    if (secretError) { setError(secretError); return; }
    if (!loreDone) { setError(`Bitte die Zauberauswahl für ${loreFeature(R)} prüfen.`); return; }
    if (asiPicks.length !== (srdSpecies?.asiChoice?.count ?? 0) || speciesSkills.length !== (srdSpecies?.skillChoice ?? 0)) { setError("Bitte die zusätzlichen Volksattribute und Skills vollständig wählen."); return; }
    if (existing && campaignId && normalizeRuleset(existing.ruleset) !== normalizeRuleset(settings.ruleset)) { setError("Regelwerke stimmen nicht überein. Erstelle einen neuen Charakter für diese Kampagne."); return; }
    setSaving(true);
    setError("");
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
      checkLaterInitiates(existing, character, "review");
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

      // In a campaign (not as its DM, no "freies Bearbeiten") mechanical changes wait for the DM, except a
      // plain level-up by exactly one level (firestore.rules).
      const locked = Boolean(existing.campaignId && campaignOwner && campaignOwner !== user.uid
        && campaignMembers.includes(user.uid) && settings.freeEdit !== true);
      const touchesLocked = giant?.id !== savedGiant?.id || keys.some((k) => (LOCKED_KEYS as readonly string[]).includes(k));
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
        ? keys.filter((k) => PENDING_EDIT_KEYS.includes(k)) : [];
      const direct = Object.fromEntries(Object.entries(changes).filter(([k]) => !mech.includes(k)));
      if (mech.length) {
        direct.pendingEdit = {
          changes: Object.fromEntries(mech.map((k) => [k,
            changes[k] === undefined ? null : changes[k]])), at: Date.now(), by: user.uid, byName: byName ?? "",
        };
      }
      await updateCharacterFields(user.uid, id, direct, existing);
      await logChange(user.uid, id, user.uid, byName, keys, {
        pending: mech.length > 0,
        summary: mech.length ? `Wartet auf Freigabe durch den DM: ${labelKeys(mech)}` : `Bearbeitet: ${labelKeys(keys)}`,
      });
      if (campaignParam && !existing.campaignId) {
        await attachCharacter(campaignParam, refFromCharacter(user.uid, { ...existing, ...character, id })).catch(() => {});
      }
      navigate(`/sheet/${id}${mech.length ? "?pending=1" : ""}`);
    } catch (e) {
      if (e instanceof BuilderConflict) setConflictId(id ?? draftId ?? undefined);
      setError(`Speichern fehlgeschlagen: ${(e as Error).message}`);
      setSaving(false);
    }
  }

  if (user && conflictId && conflictId === (id ?? draftId)) {
    return <div className="bld-page">
      <div className="card bld-signin">
        <h1>Im Charakterbogen fortfahren</h1>
        <p>Der Charakter ist bereits gespeichert. Der Editor für einzelne Klassen kann eine neue Klassenverteilung nicht übernehmen.</p>
        <p>Öffne den aktuellen Bogen und wähle dort beim Stufenaufstieg die gewünschte Klasse.</p>
        <Link className="btn" to={`/sheet/${conflictId}`}>Zum Charakterbogen</Link>
      </div>
    </div>;
  }
  if (campaignError) return <p className="card" role="alert">{campaignError}</p>;
  if (!rulesReady || user === undefined || (user && (loading || (campaignId && loadedCampaign !== campaignId)))) return <div className="bld-page muted">Lädt…</div>;
  if (user === null && !preview) {
    return (
      <div className="bld-page">
        <div className="card bld-signin">
          <span className="bld-signin-icon">🧙</span>
          <h1>Charakter erstellen</h1>
          <p className="muted">Melde dich an, um deinen Helden Schritt für Schritt zu bauen und zu speichern.</p>
          <button className="primary" onClick={login}>Mit Google anmelden</button>
          <button className="ghost" onClick={() => navigate("/sheet/demo")}>Demo-Charakter ansehen</button>
        </div>
      </div>
    );
  }

  const missing = [
    !cls && "Klasse", !species && "Spezies", giantMissing && "Giant Ancestry", !scoresComplete && "Attribute", (!background || customProblem) && "Hintergrund",
    hpRollsMissing && "Hit Points würfeln", classPkg?.gold && goldMode === "roll" && !goldRoll && "Startgold würfeln",
    !id && !!cls && !resolved && "Ausrüstung lädt", equipOpen.length > 0 && "Ausrüstung wählen", !masteryDone && "Weapon Mastery",
    terrains.length > 0 && !terrain && "Circle-Gelände",
    gains.bonusCantrips > 0 && !bonus && "Bonus-Cantrip",
    fighter?.problem, warrior?.problem,
    orderMissing && orderTitle(orders[0]),
    powerMissing && powerTitle(className),
    orderCantripError,
    !loreDone && loreFeature(R),
    secretError && "Magical Secrets (Zauber)",
    metaError && "Metamagic (Zauber)",
    arcanumError && "Mystic Arcanum (Zauber)",
    invocationError && "Eldritch Invocations (Zauber)",
    bonusIssue,
    skilledIssue,
    humanIssue,
    !initiateDone && "Magic Initiate",
    !savantDone && "Evocation Savant",
    !name.trim() && "Name",
  ].filter(Boolean) as string[];
  const done: Record<StepId, boolean> = {
    rules: rulesReady, class: Boolean(cls) && !fighter?.problem && !warrior?.problem && !orderMissing && !powerMissing && landDone && hunterComplete, species: Boolean(species) && !giantMissing, abilities: scoresComplete, background: Boolean(background) && !bonusIssue && initiateDone && !humanIssue && !customProblem,
    equipment: Boolean(cls) && equipOpen.length === 0 && masteryDone, spells: spellsDone, finish: Boolean(name.trim()),
  };
  if (conflictStep) done[conflictStep] = false;
  const last = stepIndex === steps.length - 1;

  const classOptions = cls && (
    <div className="card bld-options">
      <h3>Skills <span className="bld-count">{classSkills.length}/{cls.skillCount}</span></h3>
      <div className="bld-chips">
        {cls.skills.map((s) => {
          const grantedElsewhere = !classSkills.includes(s) && (background?.skills.includes(s)
            || speciesSkills.includes(s) || srdSpecies?.skills?.includes(s) || skilledSkills.includes(s));
          const on = grantedElsewhere || classSkills.includes(s);
          return (
            <button key={s} className={`bld-chip ${on ? "on" : ""}`}
              disabled={grantedElsewhere || (!on && classSkills.length >= cls.skillCount)}
              onClick={() => setClassSkills((l) => toggle(l, s))}>{s}</button>
          );
        })}
      </div>
      {level >= R.subclassLevel(className) ? (<>
        <h3>Subclass</h3>
        <div className="bld-chips">
          <button className={`bld-chip ${subclass === R.subclassOf(cls.name) ? "on" : ""}`}
            onClick={() => { setSubclass((s) => s === R.subclassOf(cls.name) ? "" : R.subclassOf(cls.name)!); setSporesPackId(undefined); }}>{R.subclassOf(cls.name)}</button>
          {sporesOptions.map((e, i) => <button key={e.packId} aria-pressed={sporesPackId === e.packId}
            className={`bld-chip ${sporesPackId === e.packId ? "on" : ""}`}
            onClick={() => {
              const selected = sporesPackId === e.packId;
              setSubclass(selected ? "" : SPORES_CIRCLE);
              setSporesPackId(selected ? undefined : e.packId);
            }}>{SPORES_CIRCLE} · {SPORES_LABEL}{sporesOptions.length > 1 ? ` (${i + 1})` : ""}</button>)}
        </div>
        {className === "Druid" && allowSpores && <p className="muted">
          {sporesOptions.length ? <>Originalquelle: <a href={SPORES_BOOK_URL} target="_blank" rel="noreferrer">{SPORES_BOOK}</a> (Wizards of the Coast). In den 2024-Regeln als Legacy-Unterklasse ab Stufe 3.</>
            : <>Zirkel der Sporen ist über einen kompatiblen <Link to="/content">privaten Import</Link> verfügbar. Importiere nur Inhalte, die du hier verwenden darfst.</>}
        </p>}
        {retainSpores && !spores && <p className="muted">{SPORES_CIRCLE}: Der gespeicherte TCE-Import ist nicht verfügbar. Automatische Vorteile sind deaktiviert.</p>}
      </>) : <p className="muted">Subclass ab Level {R.subclassLevel(className)}: {R.subclassOf(cls.name)}</p>}
      {hunterOptions.map(group => <HunterChoice key={group.key} groups={[group]} value={hunterChoices}
        edition={R.id} onChange={setHunterDraft} disabled={!!hunterPick(group, existing?.hunterChoices)} />)}
      {terrains.length > 0 && <TerrainChoice options={terrains} value={terrain} onChange={setLandTerrain} edition={R.id}
        level={level} disabled={terrainEditLocked} />}
      {gains.bonusCantrips > 0 && <LandCantripChoice options={bonusChoices} value={bonus} onChange={setLandCantrip}
        disabled={!!existing?.landBonusCantrip} />}
      {expertiseMax > 0 && (<>
        <h3>Expertise <span className="bld-count">{chosenExpertise.length}/{expertiseMax}</span></h3>
        {expertiseOptions.length === 0 && <p className="muted">Wähle zuerst Skills (und den Hintergrund).</p>}
        <div className="bld-chips">
          {expertiseOptions.map((s) => {
            const on = chosenExpertise.includes(s);
            return (
              <button key={s} className={`bld-chip ${on ? "on" : ""}`} disabled={!on && chosenExpertise.length >= expertiseMax}
                onClick={() => setExpertise(toggle(chosenExpertise, s))}>{s}</button>
            );
          })}
        </div>
      </>)}
      {isCaster && <p className="muted">Zauber wählst du im Schritt „Zauber“.</p>}
    </div>
  );

  /** Summary of the current pick with a "Ändern" button, shown instead of the full list. */
  const pickedCard = (color: string, icon: string, title: string, meta: string) => (
    <div className="bld-picked" style={{ ["--cls" as string]: color }}>
      <span className="bld-icon">{icon}</span>
      <span className="bld-choice-title"><small>Gewählt</small><strong>{title}</strong><small>{meta}</small></span>
      <button onClick={() => setBrowse(true)}>Ändern</button>
    </div>
  );

  return (
    <div className="bld-page">
      <header className="bld-head">
        <div>
          <h1>{id ? "Charakter bearbeiten" : "Charakter erstellen"}</h1>
          {campaignId && <div className="bld-campaign">🏰 Kampagnenregeln aktiv · {R.label} · Level {level}</div>}
        </div>
        <label className="bld-level">Level
          <select value={level} onChange={(e) => { setLevel(Number(e.target.value)); setInvocationEdit(undefined); setArcanumEdit(undefined); setMetaEdit(undefined); }}>
            {Array.from({ length: 20 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
          </select>
        </label>
      </header>

      <nav className="bld-steps" aria-label="Schritte">
        {steps.map((sid, i) => (
          <button key={sid} ref={(el) => { stepRefs.current[sid] = el; }}
            className={`bld-step ${sid === step ? "current" : ""} ${done[sid] ? "done" : ""}`}
            aria-current={sid === step ? "step" : undefined} onClick={() => goStep(i)}>
            <span className="bld-step-num">{done[sid] && sid !== step ? "✓" : i + 1}</span>
            <span className="bld-step-label">{STEP_LABELS[sid]}</span>
          </button>
        ))}
      </nav>
      {error && <p className="chr-error">{error}</p>}
      {skilledIssue && !last && <p className="bld-hint" role="alert">{skilledIssue}</p>}

      {step === "rules" && <div className="card stack"><h2>Regelwerk wählen</h2>{RULESETS.map((r) => <button key={r.id} style={{ display: "block", whiteSpace: "normal", height: "auto", textAlign: "left", padding: 16, lineHeight: 1.5 }} className={ruleset === r.id ? "primary" : ""} onClick={() => { setRuleset(r.id); setClassName(""); setOrderDraft(undefined); setPowerDraft(undefined); setFighterDraft({}); setWarriorDraft({}); setSpeciesName(""); setGiantDraft(undefined); setHumanDraft(undefined); setBackgroundName(""); setTriple(undefined); setPlus2(""); setPlus1(""); setCustom(false); setCustomName(""); setCustomSkills([]); setDetails(emptyDetails); setSpells([]); setInvocationEdit(undefined); setArcanumEdit(undefined); setMetaEdit(undefined); setSavantDraft({}); setSubclass(""); setSporesPackId(undefined); setHunterDraft(undefined); setLandTerrain(undefined); setLandCantrip(undefined); setAsiPicks([]); setSpeciesSkills([]); }}>{r.label}<br /><small>{r.blurb}</small></button>)}</div>}
      {step === "class" && (<>
        <div className="bld-intro"><h2>Klasse wählen</h2><p className="muted">Die Klasse bestimmt Kampfstil, Hit Points und Fähigkeiten.</p></div>
        {cls && !browse ? (<>
          {pickedCard(classMeta(cls.name).color, classMeta(cls.name).icon, cls.name, `Hit Die d${cls.hitDie} · ${cls.primary}`)}
          {fighter && <FighterStyles model={fighter} onChange={setFighterDraft} />}
          {warrior && <WarriorStyle model={warrior} onChange={setWarriorDraft} />}
          {savedOrder ? (
            <p className="card"><strong>{orderTitle(savedOrder)}: {savedOrder}</strong> · {orderDescription(savedOrder)}</p>
          ) : orders.length > 0 && (<>
            {sameClass && <p className="muted">Auf diesem älteren Bogen fehlt die Rolle. Du kannst sie jetzt ergänzen oder die Wahl überspringen.</p>}
            <ClassOrder id={R.id} className={className} value={order} onChange={setOrderDraft} />
            {sameClass && order && <button onClick={() => setOrderDraft(undefined)}>Später wählen</button>}
          </>)}
          {savedPower ? (
            <p className="card"><strong>{powerTitle(className)}: {savedPower}</strong> · {powerDescription(className, level, savedPower)}</p>
          ) : powers.length > 0 && (<>
            {deferPower && <p className="muted">Auf diesem älteren Bogen fehlt die Wahl für {powerTitle(className)}. Du kannst sie jetzt ergänzen oder überspringen.</p>}
            <ClassPower id={R.id} className={className} level={level} value={power} onChange={setPowerDraft} />
            {deferPower && power && <button onClick={() => setPowerDraft(undefined)}>Später wählen</button>}
          </>)}
          {classOptions}
        </>) : (
          <div className="bld-grid">
            {visibleClasses.map((c) => {
              const meta = classMeta(c.name);
              return (
                <ChoiceCard key={c.name} color={meta.color} icon={meta.icon} title={c.name}
                  meta={`d${c.hitDie} · ${c.primary}`} blurb={meta.blurb}
                  selected={c.name === className} open={openCard === c.name}
                  onToggle={() => setOpenCard(openCard === c.name ? "" : c.name)}
                  onChoose={() => chooseClass(c.name)} chooseLabel="Klasse wählen">
                  <Facts rows={[
                    ["Hit Die", `d${c.hitDie}`],
                    ["Primär", c.primary],
                    ["Saving Throws", c.saves.map((a) => ABILITY_NAMES[a]).join(", ")],
                    ["Skills", `${c.skillCount} aus ${c.skills.length}`],
                    ["Features", c.features.join(", ")],
                    ...(c.caster ? [["Spellcasting", ABILITY_NAMES[c.caster]] as [string, string]] : []),
                  ]} />
                </ChoiceCard>
              );
            })}
          </div>
        )}
      </>)}

      {step === "species" && (<>
        <div className="bld-intro"><h2>Spezies wählen</h2><p className="muted">Deine Herkunft gibt dir Speed und besondere Traits.</p></div>
        {species && !browse ? pickedCard("var(--gold)", SPECIES_META[species.name]?.icon ?? "🧬", species.name,
          `Speed ${species.speed} ft${species.traits.length ? ` · ${species.traits.join(", ")}` : ""}`) : (
          <div className="bld-grid">
            {visibleSpecies.map((s) => (
              <ChoiceCard key={s.name} color="var(--gold)" icon={SPECIES_META[s.name]?.icon ?? "🧑"} title={s.name}
                meta={`Speed ${s.speed} ft`} blurb={SPECIES_META[s.name]?.blurb ?? ""}
                selected={s.name === speciesName} open={openCard === s.name}
                onToggle={() => setOpenCard(openCard === s.name ? "" : s.name)}
                onChoose={() => chooseSpecies(s.name)} chooseLabel="Spezies wählen">
                <Facts rows={[["Speed", `${s.speed} ft`], ["Traits", s.traits.join(", ")]]} />
              </ChoiceCard>
            ))}
            {homebrewSpecies.map((e) => (
              <ChoiceCard key={`hb-${e.name}`} color="var(--surface-2)" icon="🧬" title={e.name}
                meta={`Homebrew · ${e.source}`} blurb={shortLine(e.entriesText)}
                selected={e.name === speciesName} open={openCard === `hb-${e.name}`}
                onToggle={() => setOpenCard(openCard === `hb-${e.name}` ? "" : `hb-${e.name}`)}
                onChoose={() => chooseSpecies(e.name)} chooseLabel="Spezies wählen">
                <Facts rows={Object.entries(e.info).slice(0, 5)} />
              </ChoiceCard>
            ))}
          </div>
        )}
        {goliath && !browse && (
          <div className="card bld-options">
            <h3>Giant Ancestry</h3>
            <select aria-label="Giant Ancestry" required={!optionalGiant} value={giant?.id ?? ""}
              onChange={e => setGiantDraft(e.target.value)}>
              <option value="">{optionalGiant ? "Später wählen" : "Riesenerbe wählen …"}</option>
              {GIANTS.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
            {giant && <p>{giant.detail}</p>}
            <p className="muted">{profBonus(level)} Anwendungen pro Long Rest (Proficiency Bonus).</p>
          </div>
        )}
        {(srdSpecies?.skillChoice ?? 0) > 0 && (
          <div className="card bld-options">
            <h3>Zusätzliche Skills ({speciesSkills.length}/{srdSpecies?.skillChoice})</h3>
            {Array.from({ length: srdSpecies?.skillChoice ?? 0 }, (_, i) => (
              <select key={i} aria-label={`Spezies-Skill ${i + 1}`} value={speciesSkills[i] ?? ""}
                disabled={i > speciesSkills.length}
                onChange={e => setSpeciesSkills(list => {
                  const picks = [...list];
                  picks[i] = e.target.value;
                  return picks.filter(Boolean);
                })}>
                <option value="">– wählen –</option>
                {Object.keys(SKILLS).filter(s => s === speciesSkills[i] || (!classSkills.includes(s)
                  && !background?.skills.includes(s) && !speciesSkills.includes(s) && !skilledSkills.includes(s)))
                  .map(s => <option key={s}>{s}</option>)}
              </select>
            ))}
          </div>
        )}
      </>)}

      {step === "abilities" && (<>
        {srdSpecies?.asiChoice && <div className="card"><h3>Volk: zusätzliche +1 ({asiPicks.length}/{srdSpecies.asiChoice.count})</h3>{ABILITIES.filter((a) => !srdSpecies.asiChoice?.exclude?.includes(a)).map((a) => <button key={a} className={asiPicks.includes(a) ? "primary" : ""} onClick={() => setAsiPicks((v) => v.includes(a) ? v.filter((x) => x !== a) : v.length < (srdSpecies.asiChoice?.count ?? 0) ? [...v, a] : v)}>{ABILITY_NAMES[a]}</button>)}</div>}
        <div className="bld-intro"><h2>Attribute</h2><p className="muted">Wähle eine Methode und verteile die Werte auf die sechs Attribute.</p></div>
        {allowedMethods.length > 1 && (
          <div className="bld-methods" role="tablist" style={{ gridTemplateColumns: `repeat(${allowedMethods.length}, 1fr)` }}>
            {allowedMethods.map((m) => (
              <button key={m} role="tab" aria-selected={method === m} className={method === m ? "active" : ""} onClick={() => switchMethod(m)}>
                {m === "array" ? "Standard Array" : m === "pointbuy" ? "Point Buy" : "Würfeln"}
              </button>
            ))}
          </div>
        )}

        {method === "array" && <p className="bld-hint">Tippe einen Wert und dann ein Attribut – oder ziehe ihn am PC per Drag &amp; Drop. Belegte Werte werden getauscht.</p>}
        {method === "pointbuy" && (
          <div className={`bld-points ${pointsSpent > POINT_BUDGET ? "over" : ""}`}>
            <span>Punkte übrig</span><strong>{POINT_BUDGET - pointsSpent}</strong><small>von {POINT_BUDGET} · Werte 8–15</small>
          </div>
        )}
        {method === "roll" && (
          <div className="card bld-roll">
            <div className="bld-roll-head">
              <div>
                <h3>4d6, niedrigster Würfel fällt weg</h3>
                <p className="muted">Jeder Wurf zählt genau einmal – das Ergebnis wird sofort gespeichert und bleibt fest.</p>
              </div>
              {!manualEntry && !id && ABILITY_KEYS.some((_, i) => !isRolled(i)) && (
                <button className="primary" disabled={rolling.length > 0}
                  onClick={() => rollSets(ABILITY_KEYS.map((_, i) => i).filter((i) => !isRolled(i)))}>
                  🎲 {anyRolled ? "Restliche würfeln" : "Alle würfeln"}
                </button>
              )}
            </div>
            {id && !manualEntry && <p className="bld-hint">Gespeicherte Würfe – du kannst die Summen nur anders verteilen.</p>}
            {!manualEntry && (<>
              <p className="bld-hint">Tippe eine Summe und dann ein Attribut – am PC auch per Drag &amp; Drop.</p>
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
                        {assignedTo && <small>{assignedTo.toUpperCase()}</small>}
                      </button>
                      {!isRolled(i) && !id ? (
                        <button className="ghost bld-set-roll" disabled={isRolling} onClick={() => rollSets([i])} aria-label="Würfeln">🎲</button>
                      ) : <span className="bld-set-lock" title={rec?.at ? `Gewürfelt ${rec.at.toDate().toLocaleString("de-AT")}` : "Gewürfelt"}>🔒</span>}
                    </div>
                  );
                })}
              </div>
            </>)}
            {manualAllowed && !id && (
              <label className="bld-manual-toggle">
                <input type="checkbox" checked={manualEntry} onChange={(e) => { setManualEntry(e.target.checked); setPicked(null); }} />
                Am Tisch gewürfelt – Werte selbst eintragen
              </label>
            )}
            {legacyEdit && (
              <p className="muted">{campaignId
                ? "Werte aus einer früheren Version – in der Kampagne nur durch den DM änderbar."
                : "Werte aus einer früheren Version – hier direkt anpassbar."}</p>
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
                  {v}{holder && <small>{holder.toUpperCase()}</small>}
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
              <span className="bld-ab-code">{a.toUpperCase()}</span>
              <span className="bld-ab-name">{ABILITY_NAMES[a]}</span>
              <span className="bld-ab-score">{value || "–"}</span>
              <span className="bld-ab-mod">{value ? fmtMod(mod(abilities[a])) : " "}</span>
              {bonus > 0 && <span className="bld-ab-bonus">+{bonus} gesamt</span>}
            </>);
            if (method === "pointbuy") {
              const v = pointBuy[a];
              const nextCost = v < 15 ? POINT_COST[v + 1] - POINT_COST[v] : Infinity;
              return (
                <div key={a} className="bld-ab panel-light">
                  {inner}
                  <div className="bld-ab-steppers">
                    <button aria-label={`${ABILITY_NAMES[a]} senken`} disabled={v <= 8} onClick={() => setPointBuy({ ...pointBuy, [a]: v - 1 })}>−</button>
                    <button aria-label={`${ABILITY_NAMES[a]} erhöhen`} disabled={v >= 15 || pointsSpent + nextCost > POINT_BUDGET}
                      onClick={() => setPointBuy({ ...pointBuy, [a]: v + 1 })}>+</button>
                  </div>
                  <small className="bld-ab-cost">Kosten {POINT_COST[v]}</small>
                </div>
              );
            }
            if (!usesPool) {
              return (
                <label key={a} className="bld-ab panel-light">
                  <span className="bld-ab-code">{a.toUpperCase()}</span>
                  <span className="bld-ab-name">{ABILITY_NAMES[a]}</span>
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
        <div className="bld-intro"><h2>Hintergrund wählen</h2><p className="muted">{R.id === "5e-2014" ? "Dein Hintergrund gibt dir zwei Skills und ein Merkmal." : "Bringt Skills, einen Feat und Attributsboni."}</p></div>
        {background && !browse ? pickedCard("var(--gold)", BACKGROUND_META[background.name]?.icon ?? "📜", background.name || CUSTOM_BACKGROUND.name,
          [background.skills.join(", "), background.feat && `Feat: ${background.feat}`].filter(Boolean).join(" · ") || (usingCustom ? "SRD 5.1" : "Homebrew")) : (
          <div className="bld-grid">
            {visibleBackgrounds.map((b) => (
              <ChoiceCard key={b.name} color="var(--gold)" icon={BACKGROUND_META[b.name]?.icon ?? "📜"} title={b.name}
                meta={b.skills.join(", ")} blurb={BACKGROUND_META[b.name]?.blurb ?? ""}
                selected={b.name === backgroundName} open={openCard === b.name}
                onToggle={() => setOpenCard(openCard === b.name ? "" : b.name)}
                onChoose={() => chooseBackground(b.name)} chooseLabel="Hintergrund wählen">
                <Facts rows={[
                  ["Skills", b.skills.join(", ")],
                  ["Feat", b.feat],
                  ["Attribute", b.abilities.map((a) => ABILITY_NAMES[a]).join(", ")],
                ]} />
              </ChoiceCard>
            ))}
            {offerCustom && <ChoiceCard color="var(--gold)" icon="📜" title={CUSTOM_BACKGROUND.name}
              meta="2 Skills · 2 Kenntnisse · 1 Merkmal" blurb="Gestalte deine Herkunft nach SRD 5.1."
              selected={usingCustom} open={openCard === "custom"}
              onToggle={() => setOpenCard(openCard === "custom" ? "" : "custom")}
              onChoose={() => chooseBackground("", true)} chooseLabel="Hintergrund wählen">
              <p>Wähle später das Acolyte-Paket oder Startgold anstelle beider Ausrüstungspakete.</p>
            </ChoiceCard>}
            {homebrewBackgrounds.map((e) => (
              <ChoiceCard key={`hb-${e.name}`} color="var(--surface-2)" icon="📜" title={e.name}
                meta={`Homebrew · ${e.source}`} blurb={shortLine(e.entriesText)}
                selected={e.name === backgroundName} open={openCard === `hb-${e.name}`}
                onToggle={() => setOpenCard(openCard === `hb-${e.name}` ? "" : `hb-${e.name}`)}
                onChoose={() => chooseBackground(e.name)} chooseLabel="Hintergrund wählen">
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
            <h3>Attributsboni</h3>
            {finalOnly ? <p className="muted">Dieser Bogen enthält nur Endwerte. Hintergrundboni sind bereits enthalten. Ändere die Werte bei Bedarf unter Attribute.</p> : <>
            {id && <p className="muted">Bei unveränderten Basiswerten bleiben Stufenboni erhalten.</p>}
            <div className="bld-chips" role="group" aria-label="Verteilung der Attributsboni">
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
                ? <strong>{background.abilities.map(a => ABILITY_NAMES[a]).join(" · ")}</strong>
                : <div className="bld-chips">{background.abilities.map(a => {
                  const picked = triple.includes(a);
                  return <button key={a} className={`bld-chip ${picked ? "on" : ""}`} aria-pressed={picked}
                    disabled={!picked && triple.length >= 3}
                    onClick={() => setTriple(picked ? triple.filter(t => t !== a) : [...triple, a])}>{ABILITY_NAMES[a]}</button>;
                })}</div>}
            </div> : ([["+2", plus2, setPlus2, plus1], ["+1", plus1, setPlus1, plus2]] as const).map(([label, value, set, other]) => (
              <div key={label} className="bld-bonus-row">
                <span className="bld-bonus-label">{label}</span>
                <div className="bld-chips">
                  {background.abilities.map((a) => (
                    <button key={a} className={`bld-chip ${value === a ? "on" : ""}`} aria-pressed={value === a} disabled={a === other}
                      onClick={() => set(value === a ? "" : a)}>{ABILITY_NAMES[a]}</button>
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
        {humanIssue && <p className="bld-hint" role="alert">Hintergrund: {humanIssue}</p>}
        <div className="bld-intro">
          <h2>Ausrüstung</h2>
          <p className="muted">{existing ? "Ein bestehender Charakter behält sein Inventar." : R.id === "5e-2014"
            ? "Startausrüstung der Klasse laut SRD 5.1 mit ihren (a)/(b)-Wahlen plus die Ausrüstung des Hintergrunds – oder Startgold."
            : "Klasse und Hintergrund bieten laut SRD 5.2.1 je ein Paket oder Gold."} Gegenstände landen angelegt im Inventar.</p>
        </div>
        {cls && existing ? (
          <div className="card bld-options">
            <h3>🎒 Aktuelles Inventar bleibt</h3>
            <p className="muted">{[...inventory.map((i) => (i.qty > 1 ? `${i.qty} × ${i.name}` : i.name)), ...splitEquipment(existing.equipment).items].join(", ") || "Keine Gegenstände."}</p>
            <p className="bld-hint">Weitere SRD-Gegenstände fügst du auf dem Bogen unter Inventar hinzu.</p>
          </div>
        ) : cls ? (<>
          <StartingEquipmentChoice edition={R.id} catalog={catalog} testId="class-equipment"
            title={`${cls.name}`} icon={<span aria-hidden>{classMeta(cls.name).icon}</span>}
            packages={classPkgs} value={classEquip} onChange={setClassEquip}
            goldLabel={() => goldMode === "roll" && !goldRoll ? `${goldSpec.count}d${goldSpec.sides} × ${goldSpec.mult} GP` : `${startGold} GP`}
            goldExtra={goldMode === "fixed" ? <span className="muted">Von der Spielleitung festgelegt.</span> : goldRolls && (goldRoll ? (
              <span className="bld-dice bld-mt">
                {live("gold")?.dice.map((d, i) => <span key={i} className="bld-die">{d}</span>)} <span className="muted">🔒 × {goldSpec.mult}</span>
              </span>
            ) : (
              <button className="bld-mt" disabled={goldBusy} onClick={(e) => { e.stopPropagation(); void rollGold(); }}>
                🎲 {goldSpec.count}d{goldSpec.sides} × {goldSpec.mult} würfeln (einmalig){goldMode === "class" ? ` – sonst Durchschnitt ${R.startingGold(className).fixed} GP` : ""}
              </button>
            ))} />
          {bgPkgs.length > 0 && kitName && (
            <StartingEquipmentChoice edition={R.id} catalog={catalog} testId="background-equipment"
              title={`Hintergrund: ${kitName}`} icon={<span aria-hidden>{BACKGROUND_META[kitName]?.icon ?? "📜"}</span>}
              packages={bgPkgs} value={bgEquip} onChange={setBgEquip} />
          )}
          {classPkg?.dropsBackground && kitName && backgroundPackages(R.id, kitName).length > 0 && (
            <p className="bld-hint">Mit Startgold entfällt laut SRD 5.1 auch die Ausrüstung des Hintergrunds.</p>
          )}
          {!background && <p className="bld-hint">Wähle einen Hintergrund, um auch seine Ausrüstung zu erhalten.</p>}
          {resolved && (
            <div className="card bld-options se-result" data-testid="equipment-result">
              <h3>Ergebnis</h3>
              <p className="muted">{[...resolved.items.map((i) => `${i.qty > 1 ? `${i.qty} × ` : ""}${i.name}${i.equipped ? " ✓" : ""}`),
                ...resolved.text.map((t) => `${t} (Freitext)`), `${resolved.gp} GP`].join(", ")}</p>
              <p className="bld-hint">✓ = angelegt · Armor Class: {ac}</p>
            </div>
          )}
        </>) : (
          <div className="card empty">Wähle zuerst eine Klasse.<br /><button className="primary bld-mt" onClick={() => goStep(0)}>Zur Klasse</button></div>
        )}
        {cls && masteryMax > 0 && (
          <WeaponMasteryChoice className={cls.name} count={masteryMax} value={masteryPicks} onChange={setMasteryDraft}
            highlight={carriedWeapons} />
        )}
      </>)}

      {step === "spells" && cls && (<>
        <div className="bld-intro">
          <h2>Zauber wählen</h2>
          <p className="muted">Aus der {cls.name}-Liste bis Spell Level {highest}. Anzahl laut Klassentabelle für Level {level}.</p>
          {gains.prepared.size > 0 && <p className="muted">{spores ? "Bonus-Cantrip und immer vorbereitete Zauber (zählen nicht zum Limit)" : "Immer vorbereitet (zählt nicht zum Limit)"}: {[...gains.prepared].join(", ")}.</p>}
          {chosenSpells.some(n => gains.temporary.has(n)) && <p className="muted">Bei doppelt gewählten Circle Spells kannst du den normalen Platz freigeben. Solange das Land aktiv ist, bleiben sie vorbereitet.</p>}
          {gains.expanded.size > 0 && <p className="muted">Die zusätzlichen Zauber von The Fiend sind wählbar und zählen zum Limit.</p>}

        </div>
        {!!savantChoices.length && <SavantSpellChoice rules={R} picks={savantChoices} book={chosenSpells} value={pickedSavant} onChange={setSavantDraft} />}
        {oldSavant && <p className="muted">Evocation Savant · im Spellbook: {Object.values(oldSavant).join(", ")}.</p>}
        {oldSavant && !savantDone && <p role="alert">Diese Stufe erlaubt nicht alle gespeicherten Savant-Zauber.</p>}
        {hasLore && <LoreSpellChoice rules={R} options={lorePool} value={lorePicks}
          onChange={setLoreDraft} disabled={!!oldLore} />}
        {oldLore && !loreDone && <p role="alert">Diese Stufe erlaubt nicht alle gespeicherten Lore-Zauber.</p>}
        {secrets && <p className="muted" data-testid="bard-secrets"><strong>Magical Secrets:</strong> {secrets.hint}</p>}
        {orderCantripError && <p role="alert">{orderCantripError}</p>}
        {(secretError || secrets?.problem) && <p role="alert">{secretError ?? secrets?.problem}</p>}
        {unavailable.map(n => <button key={n} className="ghost" onClick={() => setSpells(list => list.filter(x => x !== n))}>
          {n} entfernen (nicht in der aktuellen Auswahl)
        </button>)}
        <div className="bld-spell-tabs">
          {maxCantrips > 0 && (
            <button className={`bld-spell-tab ${spellTab === "cantrip" ? "active" : ""} ${chosenCantrips >= maxCantrips ? "full" : ""}`}
              onClick={() => { setSpellTab("cantrip"); setLevelFilter("all"); }}>
              <span>Cantrips</span><strong>{chosenCantrips} / {maxCantrips} gewählt</strong>
            </button>
          )}
          <button className={`bld-spell-tab ${spellTab === "spell" || maxCantrips === 0 ? "active" : ""} ${chosenLeveled >= maxPrepared ? "full" : ""}`}
            style={maxCantrips === 0 ? { gridColumn: "1 / -1" } : undefined}
            onClick={() => { setSpellTab("spell"); setLevelFilter("all"); }}>
            <span>{spellCountKind === "known" ? "Bekannte Zauber" : "Vorbereitete Zauber"}</span><strong>{chosenLeveled} / {maxPrepared} gewählt</strong>
          </button>
        </div>
        <div className="bld-filters">
          <input type="search" placeholder="Zauber suchen…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select value={schoolFilter} onChange={(e) => setSchoolFilter(e.target.value)} aria-label="School">
            <option value="">Alle Schools</option>
            {SCHOOLS.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select value={timeFilter} onChange={(e) => setTimeFilter(e.target.value)} aria-label="Casting Time">
            <option value="">Jede Casting Time</option>
            {TIMES.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </div>
        {(spellTab === "spell" || maxCantrips === 0) && highest > 1 && (
          <div className="bld-level-chips">
            {(["all", ...Array.from({ length: highest }, (_, i) => i + 1)] as const).map((l) => (
              <button key={l} className={`bld-chip ${levelFilter === l ? "on" : ""}`} onClick={() => setLevelFilter(l)}>
                {l === "all" ? "Alle Level" : `Level ${l}`}
              </button>
            ))}
          </div>
        )}
        <div className="bld-spells">
          {shownSpells.map((s) => {
            const on = spells.includes(s.name);
            const full = spellFull(s);
            return (
              <div key={s.name} className={`bld-spell ${on ? "on" : ""}`}>
                <button className="bld-spell-main" disabled={!on && full} onClick={() => toggleSpell(s)} aria-pressed={on}>
                  <span className="bld-spell-lvl">{s.level === 0 ? "C" : s.level}<small>{s.level === 0 ? "Cantrip" : "Level"}</small></span>
                  <span className="bld-spell-text">
                    <strong>{s.name}</strong>
                    <span className="bld-spell-meta">{s.school} · {s.castingTime}{s.range && ` · ${s.range}`}</span>
                    <span className="bld-spell-desc">{shortLine(s.description)}</span>
                    {(s.concentration || s.ritual || s.homebrew) && (
                      <span className="bld-spell-tags">
                        {s.concentration && <span className="bld-tag">Concentration</span>}
                        {s.ritual && <span className="bld-tag">Ritual</span>}
                        {s.homebrew && <span className="bld-tag">Homebrew</span>}
                      </span>
                    )}
                  </span>
                  <span className="bld-spell-box">✓</span>
                </button>
                <button className="bld-spell-more" onClick={() => setExpanded(expanded === s.name ? "" : s.name)}>
                  {expanded === s.name ? "Weniger" : "Details"}
                </button>
                {expanded === s.name && (
                  <div className="bld-spell-full">
                    {[s.duration && `Duration: ${s.duration}`, s.components && `Components: ${s.components}`].filter(Boolean).join(" · ")}
                    {"\n\n"}{s.description}{s.higherLevels ? `\n\nUsing a Higher-Level Spell Slot. ${s.higherLevels}` : ""}
                  </div>
                )}
              </div>
            );
          })}
          {shownSpells.length === 0 && <div className="card empty">Keine Zauber passen zu den Filtern.</div>}
        </div>
        {hasMeta && (unchangedMeta && metaIssue ? (
          <div className="card bld-options">
            <h3>Metamagic</h3>
            <p className="bld-hint">Bisherige Auswahl: {savedMeta.join(", ") || "keine"}. Du kannst sie unverändert behalten oder neu wählen.</p>
            <button onClick={() => setMetaEdit(savedMeta)}>Metamagic bearbeiten</button>
          </div>
        ) : <MetamagicChoice edition={R.id} level={level} value={metamagic} onChange={setMetaEdit} />)}
        {hasMeta && oldSorcerer && metaEdit && (
          <button onClick={() => setMetaEdit(undefined)}>Gespeicherte Metamagic wiederherstellen</button>
        )}
        {hasArcanum && (keepArcanum && arcanumIssue ? (
          <div className="card stack">
            <h3>Mystic Arcanum</h3>
            <p className="bld-hint">Bisherige Auswahl: {oldArcanum.join(", ") || "keine"}. Du kannst sie unverändert behalten oder ergänzen.</p>
            <button onClick={() => setArcanumEdit(arcana)}>Mystic Arcanum bearbeiten</button>
          </div>
        ) : <MysticArcanum rules={R} level={level} value={arcana} onChange={setArcanumEdit} />)}
        {hasArcanum && oldWarlock && arcanumEdit &&
          <button onClick={() => setArcanumEdit(undefined)}>Gespeicherte Arcana wiederherstellen</button>}
        {hasInvocations && (unchangedWarlock && invocationIssue && !invocationError ? (
          <div className="card bld-options">
            <h3>Eldritch Invocations</h3>
            <p className="bld-hint">Bisherige Auswahl: {invocationSummary || "keine"}. Du kannst sie unverändert behalten oder neu wählen.</p>
            <button onClick={() => setInvocationEdit(invocations)}>Invocations bearbeiten</button>
          </div>
        ) : <InvocationChoice input={invocationInput} value={invocations} onChange={setInvocationEdit} />)}
        {chooseLesson && <LaterInitiateChoice kind="lesson" options={lessonLists} value={lessonMagic} onChange={setLessonMagic} />}
        {lessonIssue && <p className="bld-hint" role="alert">{lessonIssue}</p>}
        {hasInvocations && oldWarlock && invocationEdit && (
          <button onClick={() => setInvocationEdit(undefined)}>Gespeicherte Invocations wiederherstellen</button>
        )}
      </>)}

      {step === "finish" && (
        <div className="bld-final">
          <div className="card bld-summary" style={{ ["--cls" as string]: classMeta(className).color }}>
            <div className="bld-summary-top">
              <span className="bld-portrait">{classMeta(className).icon}</span>
              <div className="bld-summary-name">
                <label htmlFor="bld-name">Name</label>
                <input id="bld-name" value={name} maxLength={60} placeholder="Wie heißt dein Held?" onChange={(e) => setName(e.target.value)} />
                <div className="bld-summary-line">
                  Level {level}{speciesName && ` · ${speciesName}`}{className && ` · ${className}`}{chosenSubclass && ` (${chosenSubclass})`}
                </div>
                {giant && <div className="muted">Giant Ancestry: {giant.name}</div>}
                {background && <div className="muted">Hintergrund: {background.name}</div>}
              </div>
            </div>
            <div className="bld-stats">
              <div><span>Hit Points</span><strong>{cls && !hpRollsMissing ? maxHp : "–"}</strong></div>
              <div><span>Armor Class</span><strong>{ac}</strong></div>
              <div><span>Proficiency</span><strong>{fmtMod(profBonus(level))}</strong></div>
              <div><span>Speed</span><strong>{species?.speed ?? "–"}</strong></div>
            </div>
            {hpMethod === "roll" && cls && level > 1 && !keepRolledHp && (
              <div className="bld-hp-roll">
                <span className="muted">Hit Points werden gewürfelt (d{cls.hitDie} pro Level ab Level 2).</span>
                {hpRolls.some((r) => r !== undefined) && (
                  <span className="bld-dice">{hpRolls.map((r, i) => <span key={i} className="bld-die">{r ?? "?"}</span>)}</span>
                )}
                {hpRollsMissing
                  ? <button disabled={hpBusy} onClick={rollHp}>🎲 Hit Points würfeln (einmalig)</button>
                  : <span className="muted">🔒 Gewürfelt</span>}
              </div>
            )}
            {hpMethod === "max" && <p className="muted">Kampagnenregel: maximale Hit Points pro Level.</p>}
            <div className="bld-mini-abilities">
              {ABILITIES.map((a) => (
                <div key={a} className="panel-light"><span>{a.toUpperCase()}</span><strong>{abilities[a] ? fmtMod(mod(abilities[a])) : "–"}</strong><small>{abilities[a] || "–"}</small></div>
              ))}
            </div>
            {warrior?.summary && <p className="muted">Fighting Style: {warrior.summary}</p>}
            {fighter?.first && <p className="muted">Fighting Style: {[fighter.first, fighter.champion].filter(Boolean).join(" · ")}</p>}
            {order && <p className="muted">{orderTitle(order)}: {order}</p>}
            {power && <p className="muted">{powerTitle(className)}: {power}</p>}
            {hasMeta && <p className="muted" data-testid="builder-metamagic">Metamagic: {metamagic.join(", ") || "keine"}</p>}
            {hasArcanum && <p className="muted">Mystic Arcanum: {arcana.join(", ") || "keine"}</p>}
            {hasInvocations && <p className="muted" data-testid="builder-invocations">Eldritch Invocations: {invocationSummary || "keine"}</p>}
            {hasLore && <p className="muted">{loreFeature(R)}: {lorePicks.filter(Boolean).join(", ") || "noch keine gewählt"}</p>}
            {!!savantNames.length && <p className="muted">Evocation Savant · im Spellbook: {savantNames.join(", ")}</p>}
            {masteryMax > 0 && <p className="muted">Weapon Mastery: {masteryPicks.map((w) => masteryWeapon(w)?.name ?? w).join(", ") || "noch keine gewählt"}</p>}
            {isCaster && <p className="muted">Zauber: {chosenSpells.length ? chosenSpells.join(", ") : "noch keine gewählt"}{gains.prepared.size > 0 && <> · {spores ? "Sporen-Zauber" : "Immer vorbereitet"}: {[...gains.prepared].join(", ")}</>}</p>}
            {missing.length > 0
              ? <p className="chr-error">Es fehlt noch: {missing.join(", ")}</p>
              : <p className="bld-ready">Alles bereit – speichere deinen Charakter.</p>}
          </div>
          <div className="card bld-options bld-story">
            <label htmlFor="bld-appearance">Aussehen <span className="muted">(optional)</span></label>
            <textarea id="bld-appearance" rows={3} maxLength={2000} value={appearance}
              placeholder="Größe, Haare, Augen, Kleidung, Auffälliges …" onChange={(e) => setAppearance(e.target.value)} />
            <label htmlFor="bld-backstory">Hintergrundgeschichte <span className="muted">(optional)</span></label>
            <textarea id="bld-backstory" rows={5} maxLength={8000} value={backstory}
              placeholder="Woher kommt dein Held, was treibt ihn an?" onChange={(e) => setBackstory(e.target.value)} />
            {id && existing?.campaignId && settings.freeEdit !== true && campaignOwner !== user?.uid && (
              <p className="muted">In dieser Kampagne brauchen Änderungen an Klasse, Spezies, Hintergrund, Attributen und Zaubern
                (außer beim Level Up) die Freigabe des DM. Name, Aussehen und Geschichte änderst du frei.</p>
            )}
          </div>
        </div>
      )}

      <div className="bld-bar">
        <button disabled={stepIndex === 0} onClick={() => goStep(stepIndex - 1)}>← Zurück</button>
        <span className="bld-bar-pos">{stepIndex + 1} / {steps.length}</span>
        {last ? (
          <button className="primary" disabled={missing.length > 0 || saving} onClick={save}>{saving ? "Speichert…" : "Speichern"}</button>
        ) : (
          <button className="primary" disabled={step === conflictStep || (step === "species" && giantMissing) || (step === "background" && (!!bonusIssue || !!humanIssue || !initiateDone || !!customProblem)) || (step === "class" && (!!fighter?.problem || !!warrior?.problem || orderMissing || powerMissing || !landDone || !hunterComplete)) || (step === "spells" && (!!orderCantripError || !!secretError || !loreDone || !savantDone || !!invocationError || !!arcanumError || !!metaError))} onClick={() => goStep(stepIndex + 1)}>Weiter →</button>
        )}
      </div>
    </div>
  );
}
