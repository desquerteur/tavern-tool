import { useConfirm } from "../components/useConfirm";
import { SkilledChoice } from "../components/SkilledChoice";
import { isSkill, lessonInput, skilledOptions, skilledTag, skilledTraining, validSkilled } from "../rules/skilled";
import { WarriorStyle } from "../components/WarriorStyle";
import { warriorStyle, withWarriorStyle, type WarriorDraft } from "../rules/warriorStyle";
import { FighterStyles } from "../components/FighterStyles";
import { fighterChoices, withFighterPicks, type FighterPicks } from "../rules/fighterStyles";
import { ClassOrder } from "../components/ClassOrder";
import { orderExtra, orderFor, orderOptions, orderTitle, withOrder } from "../rules/classOrder";
import { ClassPower } from "../components/ClassPower";
import { powerFor, powerOptions, powerTitle, withPower } from "../rules/classPower";
import { eligibleFeat, ownsChoice, styleChoices } from "../rules/featEligibility";
import { bardSecrets, secretGain } from "../rules/bardSecrets";
import { ClassAdvanceChoice, ClassAdvanceTraining } from "../components/ClassAdvanceChoice";
import { classAdvance, type ClassAdvance, type EntryPicks } from "../lib/classAdvance";
import type { AdvancementPolicy } from "../rules/multiclass";
import { MetamagicChoice } from "../components/MetamagicChoice";
import { metaCount, metaKnown, metaProblem, withMeta } from "../rules/metamagic";
import { canExchangeCantrip, canExchangeLeveledOnAdvance } from "../rules/cantripExchange";
import { MysticArcanum } from "../components/MysticArcanum";
import { arcanumKnown, arcanumProblem, withArcanum } from "../rules/mysticArcanum";
import { InvocationChoice } from "../components/InvocationChoice";
import {
  invocationCountFor, invocationDraft, invocationProblem, otherPreparedForTome, withInvocations, type InvocationDraft,
} from "../rules/invocations";
import { LaterInitiateChoice, type InitiateDraft } from "../components/LaterInitiateChoice";
import { MagicInitiateReplacement } from "../components/MagicInitiateChoice";
import { INITIATE_LISTS, initiateList, validInitiate, type InitiateSource, initiateSources, MAGIC_INITIATE, sameInitiate, type MagicInitiate } from "../rules/magicInitiate";
import { SavantSpellChoice } from "../components/SavantSpellChoice";
import { applySavantPicks, savantPicks, validSavantTransition, type SavantSpells } from "../rules/evocationSavant";
import { LoreSpellChoice } from "../components/LoreSpellChoice";
import { hasLoreSpells, LORE_LEVEL, loreFeature, loreSpellOptions, sameLoreSpells, validDiscoveryReplacement, validLoreSpells } from "../rules/bardLore";
import { HunterChoice } from "../components/HunterChoice";
import { addHunterChoices, hunterGroups, hunterPick, sameHunterChoices, type HunterChoices } from "../rules/rangerHunter";
import { LandCantripChoice, TerrainChoice } from "../components/LandChoice";
import { landCantripChoices, landTerrains, type LandCantrip, type LandTerrain } from "../rules/druidLand";
// "Stufenaufstieg" – guided level-up wizard opened from the sheet's Level Up button (and "Unterklasse wählen").
// Shows only the steps that matter at the new level: Hit Points, subclass, Ability Score Improvement / feat,
// new features with their choices, spells, invocations, summary. Everything is written in ONE update (firestore.rules
// allows level-up keys only together with level + 1, or a first subclass on its own).
import { subclassSpellBenefits, subclassSpellChoices } from "../rules/subclassSpells";
import { SPORES_BOOK, SPORES_BOOK_URL } from "../rules/druidSpores";
import { useMemo, useState } from "react";
import { fmtMod, mod, type Abilities, type Ability, type Character } from "../lib/types";
import { ABILITIES, ABILITY_NAMES, SKILLS, profBonus } from "../data/srd";

import { SCHOLAR_SKILLS, type Feature } from "../data/progression";
import { CATEGORY_LABELS, FEATS, type Feat } from "../data/feats";

import { useRules, fitsRuleset } from "../rules";
import {
  choiceTag, hasEpicBoons, hitDieOf, hpDieValue, hpGain, importedFeatureNames,
  subclassLevelFor, subclassOptions, type HpMethod,
} from "../lib/levelup";
import { classMeta } from "../data/classMeta";
import { splitEquipment } from "../lib/coins";
import { characterArmorClass } from "../rules/items";
import { chosenMasteries, masteryCount, masteryWeapon } from "../rules/weaponMastery";
import { WeaponMasteryChoice } from "../components/WeaponMasteryChoice";
import type { ContentEntry } from "../lib/contentPacks";
import "./Character.css";
import "./LevelUp.css";

type StepKey = "hp" | "subclass" | "asi" | "features" | "spells" | "invocations" | "summary";
const STEP_LABELS: Record<StepKey, string> = {
  hp: "Trefferpunkte", subclass: "Unterklasse", asi: "Attribute / Feat", features: "Merkmale", spells: "Zauber", invocations: "Invocations", summary: "Was ist neu",
};
const ABBR: Record<Ability, string> = { str: "STR", dex: "DEX", con: "CON", int: "INT", wis: "WIS", cha: "CHA" };

export interface LevelUpProps {
  c: Character;
  mode: "level" | "subclass";
  hpMethod?: HpMethod;
  featsAllowed: boolean;
  allowImported: boolean;
  /** Subclass and feat entries from the owner's imported content packs. */
  imported: ContentEntry[];
  /** Homebrew spells allowed in the campaign. */
  homebrewSpells: { name: string; level: number }[];
  ruleset?: string;
  lockHp: boolean;
  multiclassPolicy?: AdvancementPolicy;
  rollHp: (level: number, targetClass?: string) => Promise<number>;
  onCommit: (patch: Partial<Character>, summary: string, rolled?: number, targetClass?: string) => Promise<void>;
  onClose: () => void;
}

interface AsiState { kind: "asi" | "feat"; split: "2" | "11"; a?: Ability; b?: Ability; feat?: string; featAbility?: Ability }

export default function LevelUp(p: LevelUpProps) {
  const { c, multiclassPolicy: policy } = p;
  const [target, setTarget] = useState<string>();
  const { rules, ready } = useRules(p.ruleset ?? c.ruleset);
  if (!ready) return <div className="card">Regelwerk lädt…</div>;
  const chooser = (error?: string) => <ClassAdvanceChoice c={c} rules={rules} policy={policy}
    error={error} onSelect={setTarget} onClose={p.onClose} />;
  if (c.progression !== undefined && (!policy?.multiclass || p.mode !== "level")) {
    return <ClassAdvanceChoice c={c} rules={rules} error="Diese Klassenverteilung kann hier nicht geändert werden."
      onSelect={setTarget} onClose={p.onClose} />;
  }
  if (p.mode !== "level" || !policy?.multiclass) {
    // Don't silently advance the starter if a selected class loses campaign approval.
    if (target || (p.mode === "level" && policy?.allowedClasses?.length && !policy.allowedClasses.includes(c.className))) {
      return chooser("Klassenwahl nicht mehr erlaubt. Bitte schließe den Aufstieg.");
    }
    return <LevelWizard key={JSON.stringify([c.id, c.level, rules.id, c.className, p.mode])} {...p} />;
  }
  if (!target) return chooser();
  let advance: ClassAdvance;
  try { advance = classAdvance(rules, c, target, policy); }
  catch (e) { return chooser((e as Error).message); }
  return <LevelWizard key={JSON.stringify([c.id, c.level, rules.id, target])} {...p} c={advance.current}
    {...(advance.mixed && { allowImported: false, imported: [], homebrewSpells: p.homebrewSpells.filter(h => advance.current.spells.includes(h.name)) })}
    advance={advance} onReselect={() => setTarget(undefined)} />;
}

function LevelWizard(p: LevelUpProps & { advance?: ClassAdvance; onReselect?: () => void }) {
  const { advance } = p;
  const root = advance?.root ?? p.c;
  const [entry, setEntry] = useState<EntryPicks>({});
  const [preparedDraft, setPreparedDraft] = useState<string[]>();
  const { c, mode } = p;
  const { rules: R, ready } = useRules(p.ruleset ?? c.ruleset);
  const cls = R.getClass(c.className);
  const hitDie = advance?.step.hitDie ?? hitDieOf(c.className);
  const next = mode === "level" ? c.level + 1 : c.level;
  const total = advance?.step.level ?? next;
  const method: HpMethod = p.hpMethod ?? "average";
  const features = c.features ?? [];
  const [orderEdit, setOrderEdit] = useState<string>();
  const currentOrder = orderFor(R.id, c.className, features);
  const allowOrder = mode === "level" && !currentOrder && orderOptions(R.id, c.className).length > 0;
  const order = allowOrder ? orderEdit : currentOrder;
  const [powerEdit, setPowerEdit] = useState<string>();
  const currentPower = powerFor(R.id, c.className, c.level, features);
  const allowPower = mode === "level" && !currentPower && powerOptions(R.id, c.className, next).length > 0;
  const deferPower = powerOptions(R.id, c.className, c.level).length > 0;
  const powerMissing = allowPower && !deferPower && !powerEdit;

  const subOptions = useMemo(() => subclassOptions(c.className, p.imported, p.allowImported, R.id), [c.className, p.imported, p.allowImported, R]);
  const subLevel = subclassLevelFor(c.className, R.id);
  const needsSub = !c.subclass && next >= subLevel && subOptions.length > 0;

  // ---- choices ----
  const [rolled, setRolled] = useState<number>();
  const [rolling, setRolling] = useState(false);
  const ask = useConfirm([root, c, rolled, rolling, mode]);
  const [subclassId, setSubclassId] = useState<string>();
  const [hunterDraft, setHunterDraft] = useState<HunterChoices>();
  const [terrain, setTerrain] = useState<LandTerrain | undefined>(c.landTerrain);
  const [bonus, setBonus] = useState<LandCantrip | undefined>(c.landBonusCantrip);
  const [openSub, setOpenSub] = useState<string>();
  const [asi, setAsi] = useState<AsiState>({ kind: "asi", split: "2" });
  const [warriorDraft, setWarriorDraft] = useState<WarriorDraft>({});
  const [fighterDraft, setFighterDraft] = useState<FighterPicks>({});
  const [style, setStyle] = useState<string>();
  const [skilledDraft, setSkilledDraft] = useState<string[]>([]);
  const [expertiseDraft, setExpertisePicks] = useState<string[]>([]);
  const [metaEdit, setMetaEdit] = useState<string[]>();
  const [arcanumEdit, setArcanumEdit] = useState<string[]>();
  const [invocationEdit, setInvocationEdit] = useState<InvocationDraft>();
  const [newSpells, setNewSpells] = useState<string[]>([]);
  const [savantDraft, setSavantDraft] = useState<SavantSpells>({});
  const [initiateDrafts, setInitiateDrafts] = useState<Partial<Record<InitiateSource, MagicInitiate>>>({});
  const [asiMagic, setAsiMagic] = useState<InitiateDraft>({});
  const [lessonMagic, setLessonMagic] = useState<InitiateDraft>({});
  const [loreDraft, setLoreDraft] = useState<string[]>();
  const [swapOut, setSwapOut] = useState<string>();
  const [cantripOut, setCantripOut] = useState<string>();
  const [cantripIn, setCantripIn] = useState<string>();
  const [swapIn, setSwapIn] = useState<string>();
  const [search, setSearch] = useState("");
  const [lvlFilter, setLvlFilter] = useState<number | "all">("all");
  const [masteryDraft, setMasteryDraft] = useState<string[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const priorOption = subOptions.find(o => o.name === c.subclass && o.packId === c.sporesPackId);
  const selectedOption = subclassId ? subOptions.find(o => o.id === subclassId) : undefined;
  const subclass = selectedOption?.name;
  const subInfo = selectedOption ?? priorOption;
  const chosenSub = subclass ?? c.subclass;
  const gains = useMemo(() => subclassSpellBenefits(R, c.className, next, chosenSub, terrain, bonus, subInfo?.spores), [R, c.className, next, chosenSub, terrain, bonus, subInfo?.spores]);
  const prior = subclassSpellBenefits(R, c.className, c.level, c.subclass, c.landTerrain, c.landBonusCantrip, priorOption?.spores);
  const terrains = landTerrains(R.id, c.className, next, chosenSub);
  const hunterWho = { ruleset: R.id, className: c.className, level: next, subclass: chosenSub };
  const hunterMissing = hunterGroups(hunterWho).filter(group => !hunterPick(group, c.hunterChoices));
  const hunterChoices = addHunterChoices(hunterWho, c.hunterChoices, hunterDraft);
  const hunterDone = hunterMissing.every(group => hunterPick(group, hunterChoices));
  const deferredTerrain = terrains.length > 0 && !c.landTerrain && R.id === "5e-2024" && root.className !== c.className && next > 3;
  const needsTerrain = terrains.length > 0 && !c.landTerrain && !deferredTerrain;
  const needsBonus = gains.bonusCantrips > 0 && !c.landBonusCantrip;
  const bonusChoices = landCantripChoices(c.spells ?? [], R.cantrips(c.className, c.level));
  const addedPrepared = [...gains.prepared].filter((s) => !prior.prepared.has(s));
  const spells = (c.spells ?? []).filter((s) => !gains.fixed.has(s));

  // ---- new features at this level ----
  const newClassFeatures: Feature[] = useMemo(() => {
    if (mode === "subclass") {
      return subInfo ? (subInfo.srd ? R.featuresFor(c.className, c.level, subInfo.name).filter((f) => f.subclass) : subInfo.features.filter((f) => f.level <= c.level)) : [];
    }
    const list = R.featuresFor(c.className, next, subInfo?.srd ? subInfo.name : undefined).filter((f) => f.level === next);
    if (subInfo && !subInfo.srd) list.push(...subInfo.features.filter((f) => f.level === next));
    // A subclass chosen right now also brings its earlier features (e.g. 2014 rules, or a late choice).
    if (subclass && subInfo) {
      const earlier = (subInfo.srd ? R.featuresFor(c.className, next, subInfo.name).filter((f) => f.subclass) : subInfo.features)
        .filter((f) => f.level < next);
      list.unshift(...earlier);
    }
    return list;
  }, [R, mode, subInfo, subclass, c.className, c.level, next]);

  // Weapon Mastery (SRD 5.2): new kinds when the class table count grows; missing choices of older sheets too.
  const masteryNow = chosenMasteries(c);
  const masteryNext = mode === "level" ? masteryCount(R.id, c.className, next) : 0;
  const masteryNeed = Math.max(0, masteryNext - masteryNow.length);
  const masteryPicks = masteryDraft ?? masteryNow;
  const otherMasteries = advance?.mixed ? [
    ...(root.className === c.className ? [] : root.weaponMasteries ?? []),
    ...Object.entries(root.progression?.secondary ?? {}).flatMap(([name, path]) =>
      name === c.className ? [] : path.weaponMasteries ?? []),
  ] : [];
  const repeatedMastery = masteryPicks.filter(id => !masteryNow.includes(id)).some(id => otherMasteries.includes(id));
  const masteryAdded = masteryPicks.filter((m) => !masteryNow.includes(m));
  const carriedWeapons = (Array.isArray(c.items) ? c.items : []).flatMap((i) => (i.weapon && (i.base ?? i.srd) ? [i.base ?? i.srd!] : []));

  const styleFeature = R.id === "5e-2014" && c.className !== "Fighter" && mode === "level" && newClassFeatures.some((f) => f.name === "Fighting Style" || f.name === "Additional Fighting Style");
  const humanFeatures = root.humanOriginFeat ? [root.humanOriginFeat.feat + " (Feat)"] : [];
  const allFeatures = [...(advance?.features ?? features), ...humanFeatures];
  const styleOptions = styleChoices(R.id, c.className, allFeatures);

  const expertiseNeed = mode === "level" ? Math.max(0, R.expertiseCount(c.className, next) - (c.expertise?.length ?? 0)) : 0;
  const hasMeta = mode === "level" && c.className === "Sorcerer" && metaCount(R.id, next) > 0;
  const previousMeta = metaKnown(features);
  const metamagic = metaEdit ?? previousMeta;
  const metaError = hasMeta && metaProblem(R.id, next, metamagic, previousMeta);
  const invocationStep = mode === "level" && c.className === "Warlock" && invocationCountFor(R, next) > 0;
  const hasArcanum = invocationStep && next >= 11;
  const oldArcanum = arcanumKnown(features);
  const arcana = arcanumEdit ?? oldArcanum;
  const arcanumError = hasArcanum && arcanumProblem(R, next, arcana, oldArcanum);
  const previousInvocations = invocationDraft(features);
  const invocations = invocationEdit ?? previousInvocations;

  // ---- ASI / feat ----
  const asiStep = mode === "level" && (R.asiLevels(c.className).includes(next) || R.epicBoonLevel(c.className) === next);
  const nextTracks = advance?.step.next ?? [{ className: c.className, level: next }];
  const featOk = (f: Feat) => eligibleFeat(R, nextTracks, allFeatures, c.abilities, f);
  const lessonName = "Lessons of the First Ones: Magic Initiate";
  const keepsLesson = !invocationStep || invocations.picks.includes(lessonName);
  const oldList = INITIATE_LISTS.find(l => root.laterInitiates?.[l]?.level === 0);
  const later = { ...root.laterInitiates };
  if (oldList && !keepsLesson) delete later[oldList];
  const humanList = root.humanOriginFeat?.feat === MAGIC_INITIATE ? root.humanOriginFeat.list : undefined;
  const lists = INITIATE_LISTS.filter(l => l !== initiateList(root) && l !== humanList && !root.laterInitiates?.[l]);
  const featOptions = R.id === "5e-2014" ? R.feats.map((f): Feat => ({ name: f.name, summary: f.summary, category: "general", ...(f.name === "Grappler" && { ability13: ["str"] }) })).filter(featOk) : FEATS.filter(f => (f.name !== MAGIC_INITIATE || lists.length > 0) && featOk(f));
  const importedFeats = p.allowImported ? p.imported.filter((e) => fitsRuleset(e.source, R.id) && e.type === "feat" && !ownsChoice(allFeatures, e.name) && (R.id === "5e-2014" || !FEATS.some(f => f.name === e.name)) && !R.feats.some(f => f.name === e.name)) : [];
  const pickedFeat = featOptions.find((f) => f.name === asi.feat);
  const takingMagic = asiStep && asi.kind === "feat" && pickedFeat?.name === MAGIC_INITIATE;
  const lessonLists = lists.filter(l => !takingMagic || l !== asiMagic.list);
  const takingLesson = invocationStep && keepsLesson && !oldList && !previousInvocations.picks.includes(lessonName);
  const takingSkilled = R.id === "5e-2024" && asiStep && asi.kind === "feat" && pickedFeat?.name === "Skilled";
  const training = takingSkilled ? skilledOptions(R, root) : undefined;
  const skilledDone = !training || validSkilled(skilledDraft, training);
  const skilled = advance?.skills ?? skilledTraining(R, root).skills;
  const expertiseOptions = [...skilled, ...(entry.skill ? [entry.skill] : []),
    ...(takingSkilled ? skilledDraft.filter(isSkill) : [])].filter((s) =>
    !(advance?.expertise ?? c.expertise ?? []).includes(s) && (c.className !== "Wizard" || SCHOLAR_SKILLS.includes(s)));
  // Returning to the ASI or class entry step may remove a draft proficiency.
  const expertisePicks = expertiseDraft.filter(s => expertiseOptions.includes(s));

  const newAbilities: Abilities = useMemo(() => {
    const ab = { ...c.abilities };
    if (!asiStep) return ab;
    if (asi.kind === "asi") {
      if (asi.split === "2" && asi.a) ab[asi.a] = Math.min(20, ab[asi.a] + 2);
      if (asi.split === "11") {
        if (asi.a) ab[asi.a] = Math.min(20, ab[asi.a] + 1);
        if (asi.b && asi.b !== asi.a) ab[asi.b] = Math.min(20, ab[asi.b] + 1);
      }
    } else if (pickedFeat?.asi && asi.featAbility) {
      ab[asi.featAbility] = Math.min(pickedFeat.asi.max, ab[asi.featAbility] + 1);
    }
    return ab;
  }, [c.abilities, asiStep, asi, pickedFeat]);

  // ---- spells ----
  const isCaster = !!cls?.caster;
  const slotsNow = advance?.previousSlots ?? R.spellSlots(c.className, c.level);
  const slotsNext = R.spellSlots(c.className, next);
  const combinedSlots = advance?.step.slots ?? slotsNext;
  const maxSpell = slotsNext.reduce((m, r) => Math.max(m, r.spellLevel), 0);
  const homebrewLevel = (n: string) => p.homebrewSpells.find((h) => h.name === n)?.level;
  const levelOf = (n: string) => R.getSpell(n)?.level ?? homebrewLevel(n) ?? 1;
  const isWizard = c.className === "Wizard";
  const hasLore = hasLoreSpells(c.className, next, chosenSub);
  const oldLore = c.loreSpells ?? [];
  const needsLore = hasLore && !c.loreSpells;
  const mayReplaceLore = hasLore && !!c.loreSpells && R.id === "5e-2024" && mode === "level";
  const lorePicks = hasLore ? loreDraft ?? oldLore : [];
  const canSwap = mode === "level" && isCaster && canExchangeLeveledOnAdvance(R, c.className)
    && spells.some((n) => levelOf(n) > 0);
  const swapped = canSwap && swapOut && swapIn ? { out: swapOut, in: swapIn } : undefined;
  const swappedCantrip = cantripOut && cantripIn ? { out: cantripOut, in: cantripIn } : undefined;
  const finalSpells = [...new Set([...spells.filter((s) => s !== swapped?.out && s !== swappedCantrip?.out),
    ...newSpells, ...(swapped ? [swapped.in] : []), ...(swappedCantrip ? [swappedCantrip.in] : [])])];
  const lorePool = hasLore ? loreSpellOptions(R, needsLore ? LORE_LEVEL : next, finalSpells) : [];
  const loreDone = !hasLore || (validLoreSpells(lorePicks, lorePool)
    && (needsLore || (mayReplaceLore ? validDiscoveryReplacement(oldLore, lorePicks) : sameLoreSpells(oldLore, lorePicks))));
  const loreChanged = hasLore && !sameLoreSpells(oldLore, lorePicks);
  const savantWho = { ruleset: R.id, className: c.className, subclass: chosenSub, level: next };
  const savantChoices = savantPicks(R, savantWho, c);
  const savantBook = applySavantPicks(c.savantSpells ?? {}, savantChoices, savantDraft);
  const savant = Object.keys(savantBook).length ? savantBook : undefined;
  const savantDone = validSavantTransition(R, c, { ...savantWho, savantSpells: savant, spells: finalSpells });
  const newSavant = savantChoices.flatMap(({ key }) => savantBook[key] ? [savantBook[key]] : []);
  const known = new Set([...spells, ...lorePicks, ...Object.values(savantBook)]);
  // Legacy Tome cantrips are fixed, but never consume ordinary cantrip picks.
  if (invocationStep && R.id === "5e-2014") {
    for (const name of previousInvocations.cantrips) known.add(name);
  }
  const secrets = mode === "level" ? bardSecrets(R, c.className, next, newAbilities, spells, levelOf) : undefined;
  const finalSecrets = secrets && bardSecrets(R, c.className, next, newAbilities, finalSpells, levelOf);
  const grant = secrets ? secretGain(R, next, newAbilities) : 0;
  const cantripsNow = secrets?.cantrips ?? spells.filter((s) => levelOf(s) === 0).length;
  const leveledNow = secrets?.known ?? spells.filter((s) => levelOf(s) > 0).length;
  const cantripNeed = mode === "level" ? Math.max(0, R.cantrips(c.className, next) + orderExtra(order) - cantripsNow) : 0;
  const leveledNeed = mode !== "level" || !isCaster ? 0 : isWizard ? (advance?.step.spellbookAdditions ?? 2) : Math.max(0, R.spellCount(c.className, next, newAbilities).count - leveledNow);
  const pool = useMemo(() => {
    if (!isCaster) return [];
    const srd = (secrets?.pool ?? subclassSpellChoices(R, c.className, gains)).filter((s) => s.level <= maxSpell).map((s) => ({
      name: s.name, level: s.level, meta: `${s.school} · ${s.castingTime}`, desc: s.description, conc: s.concentration, ritual: s.ritual, hb: false,
    }));
    const hb = p.homebrewSpells.filter((h) => h.level <= maxSpell && !gains.prepared.has(h.name) && !srd.some((s) => s.name === h.name))
      .map((h) => ({ name: h.name, level: h.level, meta: "Homebrew", desc: "", conc: false, ritual: false, hb: true }));
    return [...srd, ...hb];
  }, [isCaster, c.className, maxSpell, p.homebrewSpells, R, gains, secrets]);
  const availableCantrips = pool.filter((s) => s.level === 0 && !known.has(s.name));
  const availableLeveled = pool.filter((s) => s.level > 0 && !known.has(s.name));
  const pickedCantrips = newSpells.filter((n) => levelOf(n) === 0);
  const pickedLeveled = newSpells.filter((n) => levelOf(n) > 0);
  const cantripTarget = Math.min(cantripNeed, availableCantrips.length);
  const leveledTarget = Math.min(leveledNeed, availableLeveled.length);
  const addedCantrips = finalSecrets ? finalSecrets.cantrips - cantripsNow : pickedCantrips.length;
  const addedKnown = finalSecrets ? finalSecrets.known - leveledNow : pickedLeveled.length;
  const usedSecrets = secrets ? newSpells.filter(secrets.nonBard).length
    + Math.max(0, pickedCantrips.filter(n => !secrets.nonBard(n)).length - cantripNeed) : 0;
  const canSwapCantrip = mode === "level" && canExchangeCantrip(R, c.className, c.level) && cantripsNow > 0;
  const replacements = availableCantrips.filter(s => !newSpells.includes(s.name) && R.getSpell(s.name)?.classes.includes(c.className));
  // A new Wizard knows six spells but cannot prepare the whole book by default.
  const prepareWizard = isWizard && advance?.mixed;
  const preparationLimit = prepareWizard ? R.spellCount(c.className, next, newAbilities).count : 0;
  const book = [...finalSpells.filter(s => levelOf(s) > 0), ...Object.values(savantBook)];
  const prepared = (preparedDraft ?? c.preparedSpells ?? spells.filter(s => levelOf(s) > 0))
    .filter(s => book.includes(s)).slice(0, preparationLimit);
  // Spell Change belongs to each grant, not the class gaining the level.
  const grants = mode === "level" ? initiateSources({ ...root, laterInitiates: later }) : [];
  const initiatePatch: Pick<Partial<Character>, "magicInitiate" | "humanOriginFeat" | "laterInitiates"> = {};
  const initiateChanges: string[] = [];
  for (const { source, picks, list } of grants) {
    const draft = initiateDrafts[source];
    if (!draft || sameInitiate(picks, draft)) continue;
    if (source === "human") initiatePatch.humanOriginFeat = { feat: MAGIC_INITIATE, list, picks: draft };
    else if (source === "feat") initiatePatch.magicInitiate = draft;
    else later[list] = { ...later[list]!, picks: draft };
    const field = picks.cantrip1 !== draft.cantrip1 ? "cantrip1" : picks.cantrip2 !== draft.cantrip2 ? "cantrip2" : "spell";
    initiateChanges.push(`${source === "human" ? "Versatile · " : ""}Magic Initiate (${list}): ${picks[field]} → ${draft[field]}`);
  }
  function addInitiate({ list, picks }: InitiateDraft, lesson: boolean) {
    if (!list || !(lesson ? lessonLists : lists).includes(list) || !validInitiate(list, picks)) return false;
    later[list] = { className: c.className, level: lesson ? 0 : next, picks };
    initiateChanges.push(`${lesson ? "Lessons" : "Feat"} · Magic Initiate (${list}, ${picks.ability.toUpperCase()}): ${picks.cantrip1}, ${picks.cantrip2}, ${picks.spell}`);
    return true;
  }
  const asiMagicDone = !takingMagic || addInitiate(asiMagic, false);
  const lessonMagicDone = !takingLesson || addInitiate(lessonMagic, true);
  if (JSON.stringify(root.laterInitiates ?? {}) !== JSON.stringify(later)) initiatePatch.laterInitiates = later;
  const spellsStep = mode === "level" && isCaster && (cantripTarget > 0 || leveledTarget > 0 || canSwapCantrip || canSwap || needsLore || mayReplaceLore || savantChoices.length > 0);

  // Recheck the draft against the final spell list, including any changes made after going back.
  const selectedFeat = asiStep && asi.kind === "feat" && asi.feat ? [asi.feat + " (Feat)"] : [];
  const fighter = c.className === "Fighter" ? fighterChoices(R.id, c, next, chosenSub,
    [...allFeatures, ...selectedFeat], fighterDraft, mode === "level") : undefined;
  const warrior = mode === "level" ? warriorStyle(R.id, c.className, next, c,
    [...allFeatures, ...selectedFeat], warriorDraft, true) : undefined;
  const invocationInput = invocationStep ? {
    rules: R, level: next, spells: finalSpells, previous: features, background: root.background,
    noInitiateList: !lessonLists.length && !oldList && !previousInvocations.picks.includes(lessonName),
    ...lessonInput(R, root, takingSkilled ? skilledDraft : []),
    otherFeatures: [...allFeatures, ...selectedFeat],
    otherPrepared: [...gains.prepared, ...otherPreparedForTome(R, { ...root, ...initiatePatch })],
  } : undefined;
  const invocationError = invocationInput && invocationProblem(invocationInput, invocations);

  // ---- steps ----
  const steps: StepKey[] = [
    ...(mode === "level" ? ["hp" as const] : []),
    ...(needsSub || mode === "subclass" ? ["subclass" as const] : []),
    ...(asiStep ? ["asi" as const] : []),
    "features",
    ...(spellsStep ? ["spells" as const] : []),
    ...(invocationStep ? ["invocations" as const] : []),
    "summary",
  ];
  const [stepIdx, setStepIdx] = useState(0);
  const step = steps[Math.min(stepIdx, steps.length - 1)];

  const stepDone = (s: StepKey): boolean => {
    switch (s) {
      case "hp": return method !== "roll" || rolled !== undefined;
      case "subclass": return !!subclass;
      case "asi":
        if (asi.kind === "asi") return asi.split === "2" ? !!asi.a : !!asi.a && !!asi.b && asi.a !== asi.b;
        return p.featsAllowed && asiMagicDone && skilledDone && !!asi.feat && (pickedFeat ? !pickedFeat.asi || !!asi.featAbility : importedFeats.some(f => f.name === asi.feat));
      case "features":
        return (mode !== "subclass" || (loreDone && savantDone))
          && (!allowOrder || c.level > 0 || !!order)
          && !powerMissing
          && (!advance || advance.trainingDone(entry))
          && !fighter?.problem && !warrior?.problem
          && hunterDone && (!needsTerrain || !!terrain) && (!needsBonus || !!bonus) && (!styleFeature || !!style || styleOptions.length === 0)
          && expertisePicks.length >= Math.min(expertiseNeed, expertiseOptions.length)
          && !metaError
          && !repeatedMastery && masteryAdded.length >= masteryNeed;
      case "invocations": return lessonMagicDone && !invocationError && !arcanumError;
      case "spells":
        return (!prepareWizard || prepared.length === Math.min(preparationLimit, book.length))
          && loreDone && savantDone && addedCantrips >= cantripTarget && addedKnown >= leveledTarget && (!swapOut || !!swapIn)
          && (!cantripOut || (canSwapCantrip && spells.includes(cantripOut) && replacements.some(s => s.name === cantripIn))) && !finalSecrets?.problem && usedSecrets <= grant;
      default: return true;
    }
  };
  const firstOpen = steps.findIndex((s) => !stepDone(s));

  // ---- result ----
  const dieValue = mode === "level" ? hpDieValue(hitDie, method, rolled) : 0;
  const gain = advance?.mixed ? advance.step.hpGain(c.species, newAbilities.con, chosenSub, dieValue)
    : hpGain({ c, newLevel: next, dieValue, newAbilities, subclass: chosenSub, ruleset: R.id });
  const newMaxHp = Math.max(1, c.maxHp + gain);
  const tracks = advance?.step.next.map(t => ({ ...t, subclass: t.className === c.className ? chosenSub
    : t.className === root.className ? root.subclass : root.progression?.secondary[t.className]?.subclass }));
  const newAc = characterArmorClass(R, { className: root.className, level: tracks?.[0].level ?? next,
    subclass: tracks ? tracks[0].subclass : chosenSub, abilities: newAbilities, tracks },
    splitEquipment(c.equipment ?? []).items, Array.isArray(c.items) ? c.items : []).total;

  const addedFeatures: string[] = [
    ...(subInfo && !subInfo.srd && !subInfo.spores ? importedFeatureNames(subInfo.features, subclass ? 1 : next, next) : []),
    ...(style ? [choiceTag(style, "Fighting Style")] : []),
    ...(orderEdit && allowOrder ? withOrder([], orderEdit) : []),
    ...selectedFeat,
    ...(takingSkilled && skilledDone ? [skilledTag(next, skilledDraft)] : []),
  ].filter((f) => !features.includes(f) || f.endsWith(" (Feat)"));

  const summaryParts = (): string[] => {
    const out: string[] = [];
    if (mode === "level") out.push(`Stufe ${root.level} → ${total}`);
    if (advance?.mixed) out.push(`${c.className}: ${c.level || "Neu"} → ${next}`);
    if (advance?.step.training?.proficiencies.length) out.push("Übung: " + advance.step.training.proficiencies.join(", "));
    if (orderEdit && allowOrder) out.push(orderTitle(orderEdit) + ": " + orderEdit);
    if (allowPower && powerEdit) out.push(powerTitle(c.className) + ": " + powerEdit);
    if (entry.skill) out.push("Fertigkeit: " + entry.skill);
    if (entry.instrument) out.push("Musikinstrument: " + entry.instrument);
    if (prepareWizard) out.push("Vorbereitet: " + prepared.join(", "));
    if (gain) out.push(`Max HP +${gain}${method === "roll" && rolled !== undefined ? ` (d${hitDie}: ${rolled}${p.lockHp ? ", gesperrt" : ""})` : method === "max" ? " (Maximum)" : mode === "level" ? " (Durchschnitt)" : ""}`);
    for (const group of hunterMissing) {
      const pick = hunterPick(group, hunterChoices);
      if (pick) out.push(group.label + ": " + pick);
    }
    if (needsTerrain && terrain) out.push("Gelände: " + terrain);
    if (needsBonus && bonus) out.push("Bonus-Cantrip: " + bonus);
    if (subclass) out.push(`Unterklasse: ${subclass}`);
    if (asiStep) {
      const diffs = ABILITIES.filter((a) => newAbilities[a] !== c.abilities[a]).map((a) => `${ABBR[a]} +${newAbilities[a] - c.abilities[a]}`);
      out.push(asi.kind === "feat" ? `Feat: ${asi.feat}${diffs.length ? ` (${diffs.join(", ")})` : ""}` : `Attribute: ${diffs.join(", ")}`);
    }
    if (fighter?.changed && fighter.first && fighter.first !== fighter.previous.first)
      out.push("Fighting Style: " + (fighter.previous.first ? fighter.previous.first + " → " : "") + fighter.first);
    if (fighter?.changed && fighter.champion && !fighter.previous.champion) out.push("Champion: " + fighter.champion);
    if (takingSkilled) out.push("Neue Übungen: " + skilledDraft.join(", "));
    if (warrior?.changed) out.push("Fighting Style: " + warrior.summary);
    if (style) out.push(`Fighting Style: ${style}`);
    if (masteryAdded.length) out.push(`Weapon Mastery: ${masteryAdded.map((m) => masteryWeapon(m)?.name ?? m).join(", ")}`);
    if (expertisePicks.length) out.push(`Expertise: ${expertisePicks.join(", ")}`);
    const changes = (label: string, before: string[], after: string[]) => {
      const removed = before.filter(name => !after.includes(name));
      const added = after.filter(name => !before.includes(name));
      if (removed.length) out.push(label + " entfernt: " + removed.join(", "));
      if (added.length) out.push(label + ": " + added.join(", "));
    };
    if (hasMeta) changes("Metamagic", previousMeta, metamagic);
    if (invocationStep) {
      if (invocations.boon !== previousInvocations.boon) out.push("Pact Boon: " + invocations.boon);
      if (hasArcanum) changes("Mystic Arcanum", oldArcanum, arcana);
      changes("Invocations", previousInvocations.picks, invocations.picks);
      changes("Lessons · Skilled", previousInvocations.training ?? [], invocations.training ?? []);
      changes("Tome-Cantrips", previousInvocations.cantrips, invocations.cantrips);
      changes("Tome-Rituale", previousInvocations.rituals, invocations.rituals);
    }
    if (addedPrepared.length) out.push(`${subInfo?.spores ? "Sporen-Zauber ohne Auswahlkosten" : "Immer vorbereitet"}: ${addedPrepared.join(", ")}`);
    out.push(...initiateChanges);
    if (loreChanged) out.push(`${loreFeature(R)}: ${lorePicks.join(", ")}`);
    if (newSavant.length) out.push("Evocation Savant · im Spellbook: " + newSavant.join(", "));
    if (newSpells.length) out.push(`Neue Zauber: ${newSpells.join(", ")}`);
    if (swappedCantrip) out.push("Cantrip getauscht: " + swappedCantrip.out + " → " + swappedCantrip.in);
    if (swapped) out.push(`Zauber getauscht: ${swapped.out} → ${swapped.in}`);
    return out;
  };

  const commit = async () => {
    if (!ready || !savantDone || firstOpen !== -1 || total > 20) return;
    setBusy(true); setError("");
    const patch: Partial<Character> = {
      maxHp: newMaxHp,
      currentHp: Math.max(0, Math.min(newMaxHp, c.currentHp + gain)),
      ac: newAc,
    };
    if (mode === "level") patch.level = next;
    if (subclass) patch.subclass = subclass;
    if (selectedOption?.packId) patch.sporesPackId = selectedOption.packId;
    if (!sameHunterChoices(c.hunterChoices, hunterChoices)) patch.hunterChoices = hunterChoices;
    if (needsTerrain && terrain) patch.landTerrain = terrain;
    if (needsBonus && bonus) patch.landBonusCantrip = bonus;
    if (newSavant.length) patch.savantSpells = savantBook;
    Object.assign(patch, initiatePatch);
    if (loreChanged && validLoreSpells(lorePicks, lorePool)) patch.loreSpells = lorePicks;
    if (ABILITIES.some((a) => newAbilities[a] !== c.abilities[a])) patch.abilities = newAbilities;
    if (invocationStep && invocationEdit) patch.features = withInvocations([...features, ...addedFeatures], invocations);
    else if (hasMeta && metaEdit) patch.features = withMeta([...features, ...addedFeatures], metamagic);
    else if (addedFeatures.length) patch.features = [...features, ...addedFeatures];
    if (allowPower && powerEdit) patch.features = withPower(patch.features ?? features, c.className, powerEdit);
    if (warrior?.changed) patch.features = withWarriorStyle(patch.features ?? features, warrior);
    if (fighter?.changed) patch.features = withFighterPicks(patch.features ?? features, fighter);
    if (hasArcanum && arcanumEdit) patch.features = withArcanum(patch.features ?? features, arcana);
    if (mode === "level" && (newSpells.length || swapped || swappedCantrip || spells.length !== (c.spells ?? []).length)) {
      patch.spells = finalSpells;
      if (!isWizard && c.preparedSpells) {
        patch.preparedSpells = [...c.preparedSpells.filter((s) => s !== swapped?.out && !gains.fixed.has(s)), ...pickedLeveled, ...(swapped ? [swapped.in] : [])];
      }
    }
    if (prepareWizard) patch.preparedSpells = prepared;
    if (expertisePicks.length) patch.expertise = [...(c.expertise ?? []), ...expertisePicks];
    if (masteryAdded.length) patch.weaponMasteries = masteryPicks;
    if (mode === "level" && c.pendingLevelUp) patch.pendingLevelUp = false;
    try {
      const result = advance ? advance.finish(patch, entry) : patch;
      await p.onCommit(result, (mode === "level" ? `Stufenaufstieg auf ${total}: ` : "Unterklasse gewählt: ") + summaryParts().join("; "), rolled, advance?.current.className);
      p.onClose();
    } catch (e) {
      setError((e as Error).message || "Speichern fehlgeschlagen.");
    } finally {
      setBusy(false);
    }
  };

  const touched = !!warrior?.changed || !!fighter?.changed || !!orderEdit || !!powerEdit || !!arcanumEdit || !!metaEdit || !!invocationEdit || !!cantripOut || !!swapOut || initiateChanges.length > 0 || !!entry.skill || !!entry.instrument || !!preparedDraft || !!hunterDraft || Object.keys(savantDraft).length > 0 || loreDraft !== undefined || terrain !== c.landTerrain || bonus !== c.landBonusCantrip || rolled !== undefined || !!subclass || !!asi.a || !!asi.feat || !!style || newSpells.length > 0 || expertisePicks.length > 0 || masteryAdded.length > 0;
  const close = async () => {
    if (touched && !await ask("Auswahl verwerfen", `Stufenaufstieg abbrechen? Es wird nichts gespeichert${p.lockHp && rolled !== undefined ? " – der HP-Wurf bleibt gesperrt" : ""}.`, true)) return;
    p.onClose();
  };

  const rollNow = async () => {
    setError("");
    setRolling(true);
    try {
      const value = await p.rollHp(total, advance?.current.className);
      if (!Number.isInteger(value) || value < 1 || value > hitDie) throw new Error("HP-Wurf passt nicht zur gewählten Klasse.");
      setRolled(value);
    } catch (e) { setError((e as Error).message); } finally { setRolling(false); }
  };

  const toggle = (list: string[], set: (v: string[]) => void, v: string, max: number) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : list.length < max ? [...list, v] : list);

  const meta = classMeta(c.className);
  const color = meta.color;
  const conMod = mod(newAbilities.con);

  if (!ready) return <div className="card">Regelwerk lädt…</div>;

  // ---- render steps ----
  const renderHp = () => (
    <div className="stack">
      <div className="bld-intro">
        <h2>Trefferpunkte</h2>
        <p className="muted">
          {method === "roll" ? `Würfle einmal d${hitDie}.${p.lockHp ? " Das Ergebnis wird gesperrt und gilt." : ""}`
            : method === "max" ? `Diese Kampagne nutzt den Maximalwert (${hitDie}).`
            : `Durchschnittswert: ${hitDie / 2 + 1} (d${hitDie}).`} Dazu kommt dein CON-Modifikator ({fmtMod(conMod)}), mindestens 1.
        </p>
      </div>
      {method === "roll" && (
        <div className="bld-hp-roll">
          <div className="bld-dice">
            <span className={`bld-die${rolled === undefined ? " empty" : ""}`}>{rolled ?? "?"}</span>
          </div>
          {rolled === undefined
            ? <button className="primary" disabled={rolling} onClick={rollNow}>{rolling ? "Würfelt…" : `d${hitDie} würfeln (einmalig)`}</button>
            : <span className="muted">{p.lockHp ? "🔒 Gesperrt – ein neuer Wurf ist nicht möglich." : "Gewürfelt"}</span>}
        </div>
      )}
      <div className="lu-big">
        <span>Max HP</span>
        <strong>{c.maxHp} → {method === "roll" && rolled === undefined ? "?" : newMaxHp}</strong>
        {(method !== "roll" || rolled !== undefined) && <small>+{gain} ({dieValue} {fmtMod(conMod)}{c.species === "Dwarf" ? " +1 Dwarf" : ""}{gain - Math.max(1, dieValue + conMod) - (c.species === "Dwarf" ? 1 : 0) ? " + weitere Boni" : ""})</small>}
      </div>
    </div>
  );

  const renderSubclass = () => (
    <div className="stack">
      <div className="bld-intro">
        <h2>Unterklasse wählen</h2>
        <p className="muted">
          Ab Stufe {subLevel} spezialisiert sich dein {c.className}. Die freien SRD-Regeln enthalten eine Unterklasse pro Klasse
          {advance?.mixed ? "." : p.allowImported ? "; importierte Unterklassen aus deinen Inhaltspaketen stehen ebenfalls zur Wahl." : "; weitere kommen über den privaten Import (wenn die Kampagne importierte Inhalte erlaubt)."}
        </p>
      </div>
      <div className="bld-grid">
        {subOptions.map((o) => {
          const sel = subclassId === o.id;
          const open = openSub === o.id || sel;
          return (
            <div key={o.id} className={`bld-choice${sel ? " selected" : ""}`} style={{ ["--cls" as string]: color }}>
              <button className="bld-choice-head" onClick={() => setOpenSub(open && !sel ? undefined : o.id)} aria-expanded={open}>
                <span className="bld-icon" aria-hidden>{meta.icon}</span>
                <span className="bld-choice-title"><strong>{o.name}</strong><small>{o.label ?? (o.srd ? R.srd : `Import · ${o.source}`)}</small></span>
                {sel ? <span className="bld-check" aria-hidden>✓</span> : <span className="bld-caret" aria-hidden>{open ? "▴" : "▾"}</span>}
              </button>
              {open && (
                <div className="bld-choice-details">
                  {o.spores && <p className="muted">Legacy-Quelle: <a href={SPORES_BOOK_URL} target="_blank" rel="noreferrer">{SPORES_BOOK}</a> (Wizards of the Coast).</p>}
                  <ul className="lu-feats">
                    {o.features.map((f) => (
                      <li key={`${f.level}-${f.name}`}><span className="lu-lvl">{f.level}</span><span><strong>{f.name}</strong>{f.summary && !o.spores && <small>{f.summary}</small>}</span></li>
                    ))}
                    {!o.features.length && <li className="muted">Keine Merkmale im Import gefunden.</li>}
                  </ul>
                  {!sel && <button className="primary bld-choose" onClick={() => { setSubclassId(o.id); setInvocationEdit(undefined); setSavantDraft({}); setNewSpells([]); setSwapOut(undefined); setSwapIn(undefined); setCantripOut(undefined); setCantripIn(undefined); }}>{o.name} wählen</button>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const abilityPick = (slot: "a" | "b") => (
    <div className="lu-ab-grid">
      {ABILITIES.map((a) => {
        const inc = asi.split === "2" ? 2 : 1;
        const full = c.abilities[a] + inc > 20;
        const on = asi[slot] === a;
        const other = slot === "b" ? asi.a === a : asi.split === "11" && asi.b === a;
        return (
          <button key={a} className={`lu-ab${on ? " on" : ""}`} disabled={full || other}
            onClick={() => setAsi({ ...asi, [slot]: on ? undefined : a })}>
            <span className="bld-ab-code">{ABBR[a]}</span>
            <strong>{c.abilities[a]}{on ? ` → ${c.abilities[a] + inc}` : ""}</strong>
            <small>{full ? "max. 20" : ABILITY_NAMES[a]}</small>
          </button>
        );
      })}
    </div>
  );

  const renderAsi = () => (
    <div className="stack">
      <div className="bld-intro">
        <h2>{total >= 19 && hasEpicBoons(p.ruleset) ? "Epic Boon oder Attribute" : "Attributswerterhöhung oder Feat"}</h2>
        <p className="muted">Erhöhe ein Attribut um 2 oder zwei Attribute um je 1 (höchstens 20){p.featsAllowed ? " – oder wähle stattdessen ein Feat." : "."}</p>
      </div>
      {p.featsAllowed && (
        <div className="bld-methods lu-two">
          <button className={asi.kind === "asi" ? "active" : ""} onClick={() => setAsi({ ...asi, kind: "asi" })}>Attribute</button>
          <button className={asi.kind === "feat" ? "active" : ""} onClick={() => setAsi({ ...asi, kind: "feat" })}>Feat</button>
        </div>
      )}
      {!p.featsAllowed && asi.kind === "feat" ? (
        <div className="stack">
          <p role="alert">Feats sind nicht mehr erlaubt. Bitte wähle eine Attributserhöhung.</p>
          <button onClick={() => setAsi({ kind: "asi", split: "2" })}>Attribute wählen</button>
        </div>
      ) : asi.kind === "asi" ? (
        <>
          <div className="bld-methods lu-two">
            <button className={asi.split === "2" ? "active" : ""} onClick={() => setAsi({ kind: "asi", split: "2" })}>+2 auf eins</button>
            <button className={asi.split === "11" ? "active" : ""} onClick={() => setAsi({ kind: "asi", split: "11" })}>+1 / +1</button>
          </div>
          <div className="bld-label">{asi.split === "2" ? "Attribut +2" : "Erstes Attribut +1"}</div>
          {abilityPick("a")}
          {asi.split === "11" && <><div className="bld-label">Zweites Attribut +1</div>{abilityPick("b")}</>}
        </>
      ) : (
        <div className="stack">
          <div className="lu-list">
            {featOptions.map((f) => (
              <button key={f.name} className={`lu-row${asi.feat === f.name ? " on" : ""}`} onClick={() => setAsi({ ...asi, feat: f.name, featAbility: undefined })}>
                <span className="lu-row-main"><strong>{f.name}</strong><small>{CATEGORY_LABELS[f.category]}{f.asi ? " · +1 Attribut" : ""}</small><span>{f.summary}</span></span>
                <span className="bld-spell-box" aria-hidden>✓</span>
              </button>
            ))}
            {importedFeats.map((f) => (
              <button key={`imp-${f.name}`} className={`lu-row${asi.feat === f.name ? " on" : ""}`} onClick={() => setAsi({ ...asi, feat: f.name, featAbility: undefined })}>
                <span className="lu-row-main"><strong>{f.name}</strong><small>Import · {f.source}</small><span>{f.entriesText.slice(0, 140)}{f.entriesText.length > 140 ? "…" : ""}</span></span>
                <span className="bld-spell-box" aria-hidden>✓</span>
              </button>
            ))}
          </div>
          {pickedFeat?.asi && (
            <>
              <div className="bld-label">{pickedFeat.name}: Attribut +1 (max. {pickedFeat.asi.max})</div>
              <div className="lu-ab-grid">
                {pickedFeat.asi.abilities.map((a) => (
                  <button key={a} className={`lu-ab${asi.featAbility === a ? " on" : ""}`} disabled={c.abilities[a] >= pickedFeat.asi!.max}
                    onClick={() => setAsi({ ...asi, featAbility: a })}>
                    <span className="bld-ab-code">{ABBR[a]}</span><strong>{c.abilities[a]}{asi.featAbility === a ? ` → ${c.abilities[a] + 1}` : ""}</strong><small>{ABILITY_NAMES[a]}</small>
                  </button>
                ))}
              </div>
            </>
          )}
          {takingMagic && <LaterInitiateChoice kind="asi" options={lists} value={asiMagic} onChange={setAsiMagic} />}
          {training && <SkilledChoice options={training} picks={skilledDraft} onChange={setSkilledDraft} />}
        </div>
      )}
    </div>
  );

  const renderFeatures = () => (
    <div className="stack">
      <div className="bld-intro">
        <h2>{mode === "level" ? `Neu auf Stufe ${next}` : `Merkmale: ${chosenSub ?? "Unterklasse"}`}</h2>
        <p className="muted">{newClassFeatures.length ? "Diese Merkmale kommen dazu." : "Auf dieser Stufe kommen keine neuen Klassenmerkmale dazu."}</p>
      </div>
      {advance?.mixed && newClassFeatures.some(f => f.name === "Extra Attack") &&
        <p className="bld-hint">Extra Attack aus mehreren Klassen gewährt keine zusätzlichen Angriffe.</p>}
      {newClassFeatures.length > 0 && (
        <ul className="lu-feats card">
          {newClassFeatures.map((f) => (
            <li key={`${f.level}-${f.name}`}>
              <span className="lu-lvl">{f.level}</span>
              <span><strong>{f.name}</strong>{f.subclass && <em className="bld-tag">Unterklasse</em>}{f.summary && <small>{f.summary}</small>}</span>
            </li>
          ))}
        </ul>
      )}
      {fighter && <FighterStyles model={fighter} onChange={setFighterDraft} />}
      {warrior && (!warrior.previous.style || warrior.active) && <WarriorStyle model={warrior} onChange={setWarriorDraft} />}
      {styleFeature && styleOptions.length > 0 && (
        <div className="bld-options">
          <h3>Fighting Style <span className="bld-count">{style ? 1 : 0}/1</span></h3>
          <div className="lu-list">
            {styleOptions.map((s) => (
              <button key={s.name} className={`lu-row${style === s.name ? " on" : ""}`} onClick={() => setStyle(s.name)}>
                <span className="lu-row-main"><strong>{s.name}</strong><span>{s.summary}</span></span>
                <span className="bld-spell-box" aria-hidden>✓</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {expertiseNeed > 0 && (
        <div className="bld-options">
          <h3>Expertise <span className="bld-count">{expertisePicks.length}/{Math.min(expertiseNeed, expertiseOptions.length)}</span></h3>
          <p className="bld-hint">Doppelter Proficiency Bonus für {expertiseNeed === 1 ? "einen Skill" : `${expertiseNeed} Skills`}, in denen du geübt bist.</p>
          <div className="bld-chips">
            {expertiseOptions.map((s) => (
              <button key={s} className={`bld-chip${expertisePicks.includes(s) ? " on" : ""}`} onClick={() => toggle(expertisePicks, setExpertisePicks, s, expertiseNeed)}>
                {s} <small className="muted">({ABBR[SKILLS[s]]})</small>
              </button>
            ))}
            {!expertiseOptions.length && <span className="muted">Keine passenden Skills – trage Expertise später auf dem Bogen ein.</span>}
          </div>
        </div>
      )}
      {hasMeta && <MetamagicChoice edition={R.id} level={next} value={metamagic}
        previous={previousMeta} onChange={setMetaEdit} />}
      {masteryNeed > 0 && otherMasteries.length > 0 && <p className="bld-hint">
        Bereits gemeistert: {otherMasteries.map(id => masteryWeapon(id)?.name ?? id).join(", ")}.
        {repeatedMastery && <strong role="alert"> Wähle stattdessen eine neue Waffenart.</strong>}
      </p>}
      {masteryNeed > 0 && (
        <WeaponMasteryChoice className={c.className} count={masteryNext} value={masteryPicks} fixed={masteryNow}
          onChange={setMasteryDraft} highlight={carriedWeapons} />
      )}
    </div>
  );

  const shown = pool
    .filter((s) => s.name !== swapIn && s.name !== cantripIn && (!known.has(s.name) || newSpells.includes(s.name)))
    .filter((s) => (lvlFilter === "all" ? true : s.level === lvlFilter))
    .filter((s) => !search || s.name.toLowerCase().includes(search.toLowerCase()));
  const renderSpells = () => (
    <div className="stack">
      <div className="bld-intro">
        <h2>Zauber</h2>
        <p className="muted">
          {prepareWizard ? `Wähle ${leveledNeed} Zauber für dein Spellbook und bereite daraus deine Zauber vor.`
            : secrets ? "Wähle die neuen Zauber für diese Bardenstufe."
            : isWizard ? "Trage zwei neue Zauber in dein Spellbook ein. Vorbereiten kannst du sie danach auf dem Bogen." : "Wähle die neuen Zauber für diese Stufe aus deiner Klassenliste."}
          {" "}Höchster Zaubergrad: {maxSpell}.
        </p>
        {addedPrepared.length > 0 && <p className="muted">{subInfo?.spores ? "Sporen-Zauber (zählen nicht zum Limit)" : "Immer vorbereitet (zählt nicht zum Limit)"}: {addedPrepared.join(", ")}.</p>}
      </div>
      {secrets && <p className="muted" data-testid="bard-secrets">
        <strong>Magical Secrets:</strong> {secrets.hint}
        {grant > 0 && <> Noch frei für andere Listen{R.id === "5e-2014" ? " oder zusätzliche Cantrips" : ""}: {Math.min(grant - usedSecrets, Math.max(0, leveledTarget - addedKnown))}.</>}
        {finalSecrets?.problem && <span role="alert"> {finalSecrets.problem}</span>}
      </p>}
      <div className="bld-spell-tabs">
        <div className={`bld-spell-tab${addedCantrips >= cantripTarget ? " full" : ""}`}><span>Neue Cantrips</span><strong>{addedCantrips}/{cantripTarget}</strong></div>
        <div className={`bld-spell-tab${addedKnown >= leveledTarget ? " full" : ""}`}><span>{isWizard ? "Spellbook" : "Neue Zauber"}</span><strong>{addedKnown}/{leveledTarget}</strong></div>
      </div>
      {prepareWizard && <div className="bld-options">
        <h3>Vorbereiten <span className="bld-count">{prepared.length}/{preparationLimit}</span></h3>
        <div className="bld-chips">
          {book.map(name => <button key={name} className={`bld-chip${prepared.includes(name) ? " on" : ""}`}
            aria-pressed={prepared.includes(name)} disabled={!prepared.includes(name) && prepared.length >= preparationLimit}
            onClick={() => toggle(prepared, setPreparedDraft, name, preparationLimit)}>{name}</button>)}
          {!book.length && <span className="muted">Wähle zuerst Zauber ab Grad 1.</span>}
        </div>
      </div>}
      {canSwap && (
        <div className="card lu-swap">
          <div className="bld-label">Optional: einen Zauber tauschen</div>
          <select value={swapOut ?? ""} onChange={(e) => { setSwapOut(e.target.value || undefined); setSwapIn(undefined); }} aria-label="Zauber ersetzen">
            <option value="">– kein Tausch –</option>
            {spells.filter((s) => levelOf(s) > 0).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {swapOut && (
            <select value={swapIn ?? ""} onChange={(e) => setSwapIn(e.target.value || undefined)} aria-label="Neuer Zauber">
              <option value="">Neuen Zauber wählen…</option>
              {availableLeveled.filter((s) => !newSpells.includes(s.name) && (!secrets || R.id !== "5e-2014" || !secrets.nonBard(s.name))).map((s) => <option key={s.name} value={s.name}>{s.name} (Grad {s.level})</option>)}
            </select>
          )}
        </div>
      )}
      {canSwapCantrip && (
        <div className="card stack">
          <div className="bld-label">Optional: einen Cantrip tauschen ({c.className})</div>
          <select value={cantripOut ?? ""} onChange={e => { setCantripOut(e.target.value || undefined); setCantripIn(undefined); }} aria-label="Cantrip ersetzen">
            <option value="">– kein Tausch –</option>
            {spells.filter(n => levelOf(n) === 0).map(n => <option key={n}>{n}</option>)}
          </select>
          {cantripOut && (
            <select value={cantripIn ?? ""} onChange={e => setCantripIn(e.target.value || undefined)} aria-label="Neuer Cantrip">
              <option value="">Neuen Cantrip wählen…</option>
              {replacements
                .map(s => <option key={s.name}>{s.name}</option>)}
            </select>
          )}
        </div>
      )}
      <div className="bld-filters">
        <input type="search" placeholder="Zauber suchen…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Zauber suchen" />
      </div>
      <div className="bld-level-chips">
        {(["all", ...Array.from({ length: maxSpell + 1 }, (_, i) => i)] as (number | "all")[]).map((l) => (
          <button key={String(l)} className={`bld-chip${lvlFilter === l ? " on" : ""}`} onClick={() => setLvlFilter(l)}>{l === "all" ? "Alle" : l === 0 ? "Cantrips" : `Grad ${l}`}</button>
        ))}
      </div>
      <div className="bld-spells">
        {shown.map((s) => {
          const on = newSpells.includes(s.name);
          const needsSecret = !!secrets && (secrets.nonBard(s.name) || (s.level === 0 && addedCantrips >= cantripTarget));
          const full = finalSecrets ? !finalSecrets.allows(s.name, s.level) || (needsSecret && usedSecrets >= grant)
            : s.level === 0 ? addedCantrips >= cantripTarget : addedKnown >= leveledTarget;
          return (
            <div key={s.name} className={`bld-spell${on ? " on" : ""}`}>
              <button className="bld-spell-main" disabled={!on && full} onClick={() => setNewSpells(on ? newSpells.filter((x) => x !== s.name) : [...newSpells, s.name])}>
                <span className="bld-spell-lvl">{s.level === 0 ? "C" : s.level}<small>{s.level === 0 ? "Cantrip" : "Grad"}</small></span>
                <span className="bld-spell-text">
                  <strong>{s.name}</strong>
                  <span className="bld-spell-meta">{s.meta}</span>
                  {s.desc && <span className="bld-spell-desc">{s.desc.slice(0, 110)}{s.desc.length > 110 ? "…" : ""}</span>}
                  <span className="bld-spell-tags">{s.conc && <em className="bld-tag">Konzentration</em>}{s.ritual && <em className="bld-tag">Ritual</em>}{s.hb && <em className="bld-tag">HB</em>}</span>
                </span>
                <span className="bld-spell-box" aria-hidden>✓</span>
              </button>
            </div>
          );
        })}
        {!shown.length && <p className="muted">Keine Zauber gefunden.</p>}
      </div>
    </div>
  );

  const slotText = (rows: ReturnType<typeof R.spellSlots>) => rows.map((r) => (r.key === "pact" ? `${r.total}× Grad ${r.spellLevel} (Pact)` : `${r.total}×${r.spellLevel}`)).join(" · ") || "–";
  const renderSummary = () => (
    <div className="stack">
      <div className="bld-intro"><h2>Was ist neu</h2><p className="muted">Prüfe alles und bestätige mit „Aufsteigen“. Erst dann wird gespeichert.</p></div>
      <div className="lu-diff card">
        {mode === "level" && <div><span>{advance?.mixed ? "Gesamtstufe" : "Stufe"}</span><strong>{root.level} → {total}</strong></div>}
        <div><span>Max HP</span><strong>{c.maxHp} → {newMaxHp}</strong></div>
        {mode === "level" && profBonus(total) !== profBonus(root.level) && <div><span>Proficiency</span><strong>+{profBonus(root.level)} → +{profBonus(total)}</strong></div>}
        {newAc !== c.ac && <div><span>Armor Class</span><strong>{c.ac} → {newAc}</strong></div>}
        {isCaster && slotText(slotsNow) !== slotText(combinedSlots) && <div><span>Spell Slots</span><strong>{slotText(combinedSlots)}</strong></div>}
        {ABILITIES.filter((a) => newAbilities[a] !== c.abilities[a]).map((a) => (
          <div key={a}><span>{ABILITY_NAMES[a]}</span><strong>{c.abilities[a]} → {newAbilities[a]}</strong></div>
        ))}
      </div>
      <ul className="lu-summary">
        {summaryParts().filter((s) => !s.startsWith("Stufe ") && !s.startsWith("Max HP")).map((s) => <li key={s}>{s}</li>)}
        {newClassFeatures.map((f) => <li key={`f-${f.level}-${f.name}`}>Neues Merkmal: {f.name}</li>)}
      </ul>
    </div>
  );

  const isLast = step === "summary";
  const canNext = stepDone(step);

  return (
    <>
    <div className="lu-backdrop" onClick={close} aria-hidden />
    <div className="lu-overlay" role="dialog" aria-modal="true" aria-label="Stufenaufstieg" style={{ ["--cls" as string]: color }}>
      <header className="lu-head">
        <span className="lu-portrait" aria-hidden>{meta.icon}</span>
        <div className="lu-title">
          <small>{advance?.mixed ? `Gesamtstufe ${root.level} → ${total}` : mode === "level" ? "Stufenaufstieg" : "Unterklasse wählen"}</small>
          <strong>{c.name}</strong>
          <span>{c.className}{chosenSub ? ` · ${chosenSub}` : ""} · {advance?.step.entry ? "Neu · Stufe 1" : `Stufe ${c.level}${mode === "level" ? ` → ${next}` : ""}`}</span>
        </div>
        <button className="ghost lu-close" onClick={close} aria-label="Schließen">✕</button>
      </header>
      <nav className="bld-steps lu-steps" aria-label="Schritte">
        {steps.map((s, i) => (
          <button key={s} className={`bld-step${s === step ? " current" : i < stepIdx || (stepDone(s) && i < firstOpen) ? " done" : ""}`}
            disabled={firstOpen !== -1 && i > firstOpen} onClick={() => setStepIdx(i)}>
            <span className="bld-step-num">{i < stepIdx && stepDone(s) ? "✓" : i + 1}</span>{STEP_LABELS[s]}
          </button>
        ))}
      </nav>
      <div className="lu-body">
        {error && <p className="sh-error" role="alert">{error}</p>}
        {step !== "asi" && asiStep && asi.kind === "feat" && !p.featsAllowed && (
          <div className="card stack">
            <p role="alert">Feats sind nicht mehr erlaubt. Bitte wähle eine Attributserhöhung.</p>
            <button onClick={() => { setAsi({ kind: "asi", split: "2" }); setStepIdx(steps.indexOf("asi")); }}>Attribute wählen</button>
          </div>
        )}
        {step === "hp" && renderHp()}
        {step === "subclass" && renderSubclass()}
        {step === "asi" && renderAsi()}
        {step === "features" && <>
          {advance?.step.entry && <ClassAdvanceTraining advance={advance} picks={entry} onChange={value => {
            if (value.skill !== entry.skill) setExpertisePicks(expertisePicks.filter(s => s !== entry.skill));
            setEntry(value);
          }} />}
          <HunterChoice groups={hunterMissing} value={hunterChoices} edition={R.id} onChange={setHunterDraft} />
          {deferredTerrain && <p className="muted">Wähle den fehlenden Landtyp bei der nächsten langen Rast.</p>}
          {needsTerrain && <TerrainChoice options={terrains} value={terrain} onChange={(v) => { setTerrain(v); setNewSpells([]); setSwapOut(undefined); setSwapIn(undefined); setCantripOut(undefined); setCantripIn(undefined); }}
            edition={R.id} level={next} />}
          {needsBonus && <LandCantripChoice options={bonusChoices} value={bonus} onChange={(v) => { setBonus(v); setNewSpells([]); }} />}
          {allowOrder && <>
            {c.level > 0 && <p className="muted">Auf diesem älteren Bogen fehlt die Rolle. Du kannst sie jetzt ergänzen oder die Wahl überspringen.</p>}
            <ClassOrder id={R.id} className={c.className} value={orderEdit} onChange={choice => {
              setOrderEdit(choice);
              setNewSpells(list => list.filter(n => levelOf(n) !== 0));
            }} />
            {c.level > 0 && orderEdit && <button onClick={() => {
              setOrderEdit(undefined);
              setNewSpells(list => list.filter(n => levelOf(n) !== 0));
            }}>Später wählen</button>}
          </>}
          {allowPower && <>
            {deferPower && <p className="muted">Auf diesem älteren Bogen fehlt die Wahl für {powerTitle(c.className)}. Du kannst sie jetzt ergänzen oder überspringen.</p>}
            <ClassPower id={R.id} className={c.className} level={next} value={powerEdit} onChange={setPowerEdit} />
            {deferPower && powerEdit && <button onClick={() => setPowerEdit(undefined)}>Später wählen</button>}
          </>}
          {renderFeatures()}
        </>}
        {((step === "features" && mode === "subclass" && needsLore) || (step === "spells" && (needsLore || mayReplaceLore))) &&
          <LoreSpellChoice rules={R} options={lorePool} value={lorePicks} onChange={setLoreDraft}
            original={mayReplaceLore ? oldLore : undefined} />}
        {savantChoices.length > 0 && step === (mode === "subclass" ? "features" : "spells") &&
          <SavantSpellChoice rules={R} picks={savantChoices} value={savantBook} book={finalSpells} onChange={setSavantDraft} />}
        {step === "features" && grants.map(({ source, list, picks }) =>
          <MagicInitiateReplacement key={source} versatile={source === "human"} list={list} before={picks}
            value={initiateDrafts[source] ?? picks} onChange={draft => setInitiateDrafts(old => ({ ...old, [source]: draft }))} />)}
        {step === "spells" && renderSpells()}
        {step === "invocations" && hasArcanum &&
          <MysticArcanum rules={R} level={next} value={arcana} previous={oldArcanum} onChange={setArcanumEdit} />}
        {step === "invocations" && invocationInput &&
          <InvocationChoice input={invocationInput} value={invocations} onChange={setInvocationEdit} />}
        {step === "invocations" && takingLesson &&
          <LaterInitiateChoice kind="lesson" options={lessonLists} value={lessonMagic} onChange={setLessonMagic} />}
        {step === "summary" && renderSummary()}
      </div>
      <div className="lu-bar">
        {stepIdx === 0 && p.onReselect && (!p.lockHp || rolled === undefined)
          ? <button disabled={rolling} onClick={async () => {
              if (!touched || await ask("Klasse wechseln", "Klasse wechseln und bisherige Auswahl verwerfen?", true)) p.onReselect?.();
            }}>Klassenwahl</button>
          : <button onClick={() => (stepIdx === 0 ? close() : setStepIdx(stepIdx - 1))}>{stepIdx === 0 ? "Abbrechen" : "Zurück"}</button>}
        <span className="bld-bar-pos">{stepIdx + 1}/{steps.length}</span>
        {isLast
          ? <button className="primary" disabled={busy || firstOpen !== -1} onClick={commit}>{busy ? "Speichert…" : mode === "level" ? "Aufsteigen" : "Übernehmen"}</button>
          : <button className="primary" disabled={!canNext} onClick={() => setStepIdx(stepIdx + 1)}>Weiter</button>}
      </div>
    </div>
    </>
  );
}
