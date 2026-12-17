import { useConfirm } from "../components/useConfirm";
import { pactRecovery, pactRecoveryPatch } from "../rules/pactRecovery";
import { claimPactRecovery } from "../lib/pactRecoveryPlay";
import { SpellPreparation, type PreparationClass } from "./SpellPreparation";
import { checkedDivinePreparation } from "../rules/divinePreparation";
import { checkedPreparation } from "../rules/wizardPreparation";
import { WizardRest } from "./WizardRest";
import { wizardRestChoices, wizardRestPatch } from "../rules/wizardRest";
import { powerDescription, powerFor, powerTitle } from "../rules/classPower";
import { potentEffect, strikeEffect } from "../rules/powerEffects";
import { orderBonus, orderDescription, orderExtra, orderFor, orderTitle } from "../rules/classOrder";
import { sameCastingSource } from "../lib/advancement";
import { arcanumKey, claimArcanum } from "../lib/mysticArcanumPlay";
import { arcanumGrades, arcanumProblem, castableArcana, warlockTrack, withArcanum } from "../rules/mysticArcanum";
import { MysticArcanum } from "../components/MysticArcanum";
import { canRecall, recallCost, RECALL } from "../rules/featEligibility";
import { MetamagicPlay } from "../components/MetamagicPlay";
import { metaSpend, pointKey } from "../rules/metamagic";
import { skilledTraining } from "../rules/skilled";
import { warriorCantrips } from "../rules/warriorStyle";
import { invocationEffects, invocationDraft, invocationProblem } from "../rules/invocations";
import { CustomBackgroundSummary } from "../components/CustomBackground";
import { validCustomSheet } from "../rules/customBackground";
import { MagicInitiateChoice } from "../components/MagicInitiateChoice";
import { initiateList, initiateSources, validInitiate, type MagicInitiate, type InitiateSource } from "../rules/magicInitiate";
import { claimMagicInitiate } from "../lib/magicInitiatePlay";
import { bardSecrets } from "../rules/bardSecrets";
import { LoreSpellChoice } from "../components/LoreSpellChoice";
import { hasEvocationSavant } from "../rules/evocationSavant";
import { hasLoreSpells, LORE_LEVEL, loreFeature, loreSpellOptions, validLoreSpells } from "../rules/bardLore";
import { checkAdvancement, lockedHpValue, staleAdvancement, XP_TABLE, levelReleased } from "../lib/advancement";
import { commitAdvancement, hpLock } from "../lib/advancementPlay";
import { HunterChoice } from "../components/HunterChoice";
import { commitHunterChoice, hunterChoicePatch, hunterSnapshot } from "../lib/hunterPlay";
import { hunterGroups, hunterOptionSummary, hunterPick, revisedHunter, sameHunterChoices, type HunterChoices } from "../rules/rangerHunter";
import { LandCantripChoice, TerrainChoice } from "../components/LandChoice";
import { LAND_RECOVERY, LAND_SLOT_RECOVERY, landRecoveryBudget, landRecoveryOptions, ARCANE_RECOVERY, arcaneRecoveryBudget, arcaneRecoveryOptions, recoverRestSlots, landCantripChoices, landTerrains, revisedLand, revisedLandTrack, type LandCantrip, type LandTerrain } from "../rules/druidLand";
import { championSurvival, rollDeathSave } from "../rules/championSurvival";
import { claimSurvival, survivalPatch } from "../lib/survivalPlay";
import { fighterAction, type FighterAction } from "../rules/fighterActions";
import { claimFighterAction, fighterActionPatch } from "../lib/fighterActionPlay";
import { secondWind, WIND_KEY, type WindChoice } from "../rules/secondWind";
import { claimWind, windPatch } from "../lib/secondWindPlay";
import { BARDIC_KEY, bardicInspiration, keepsPeerless, type BardicChoice } from "../rules/bardicInspiration";
import { bardicPatch, claimBardic } from "../lib/bardicInspirationPlay";
import { GIANT_KEY, giantAncestry } from "../rules/giantAncestry";
import { largeForm, LARGE_FORM, LARGE_ACTIVE } from "../rules/largeForm";
import { largeFormPatch, claimLargeForm } from "../lib/largeFormPlay";
import { giantPatch, claimGiant } from "../lib/giantAncestryPlay";
import { ADRENALINE_KEY, adrenalineRush } from "../rules/adrenalineRush";
import { adrenalinePatch, claimAdrenaline } from "../lib/adrenalineRushPlay";
import { TIRELESS_KEY, tireless } from "../rules/tireless";
import { claimTireless, claimTirelessReplacement, tirelessPatch } from "../lib/tirelessPlay";
import { WHOLENESS_KEY, wholeness } from "../rules/wholeness";
import { claimWholeness, wholenessPatch } from "../lib/wholenessPlay";
import { RageDialog } from "./RageDialog";
import { barbarianRage, type RageChoice } from "../rules/barbarianRage";
import { claimRage, ragePatch } from "../lib/barbarianRagePlay";
import { MonkInitiativeDialog } from "./MonkInitiativeDialog";
import { METABOLISM_KEY, monkGain, monkInitiative, type MonkChoice } from "../rules/monkInitiative";
import { claimMonk, monkPatch } from "../lib/monkInitiativePlay";
import { RELENTLESS_ENDURANCE_KEY } from "../rules/relentlessEndurance";
import { HitPointDialog } from "./HitPointDialog";
import { claimHpChange, resolveHpChange } from "../lib/hitPointPlay";
import { HandsDialog } from "./HandsDialog";
import { layOnHands, handsCost, type HandsChoice } from "../rules/layOnHands";
import { claimHands, handsPatch } from "../lib/layOnHandsPlay";
import { clericChannel, type ChannelAction } from "../rules/clericChannel";
import { channelPatch, claimChannel } from "../lib/clericChannelPlay";
import { channelResult, sparkFormula } from "../rules/channelResult";
import { wildResurgence } from "../rules/wildResurgence";
import { claimResurgence, resurgencePatch } from "../lib/wildResurgencePlay";
import { wildCompanion } from "../rules/wildCompanion";
import { claimWildCompanion } from "../lib/wildCompanionPlay";
import { grantedCasts } from "../rules/grantedCasts";
import { claimGrantedCast } from "../lib/grantedCastPlay";
import { claimContactPatron } from "../lib/contactPatronPlay";
import { CONTACT_PATRON, PATRON_SPELL, subclassSpellBenefits, subclassSpellChoices } from "../rules/subclassSpells";
import { selectedSpores, sporesFeatures, SPORES_BOOK, SPORES_BOOK_URL } from "../rules/druidSpores";
import { legacyUnarmedAttack, legacyWeaponAttack, parseLegacyWeapon } from "../rules/legacyAttacks";
import Inventory from "../components/Inventory";
import { attackAbilityMod, chosenMasteries, isMasteryProperty, MASTERY_TEXT, masteryCount, masteryNumbers, masterySwapLimit, masteryWeapon, validMasterySwap } from "../rules/weaponMastery";
import { masteryConflict, masteryRestPatch, masteryTracks, type MasteryDraft } from "../rules/masteryRest";
import { WeaponMasteryChoice } from "../components/WeaponMasteryChoice";
import { characterArmorClass, effectiveAbilities, itemAttacks, revisedAttackFor, rollBonuses, sum, withExtra, type InventoryItem, type ItemAttack } from "../rules/items";
import { useItemCatalog } from "../lib/itemCatalog";
import { useEffect, useRef, useState, type ReactNode, type TouchEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { doc, FieldPath, increment, onSnapshot, runTransaction, serverTimestamp, updateDoc } from "firebase/firestore";
import { claimNaturalRecovery, commitLandTerrain, finishLandRecoveryRest, recoveryRestPatch, landChoiceSnapshot, landTerrainPatch } from "../lib/landPlay";
import { login } from "../lib/firebase";
import { useUser } from "../lib/useUser";
import {
  applyPendingEdit, characterRef, labelKeys, logChange, patchCharacter, rejectPendingEdit, removeCharacter, watchHistory,
} from "../lib/characters";
import { fmtTime, lockRoll, resetRolls, watchPlayerRolls, type RollRecord } from "../lib/rolls";
import type { HistoryEntry } from "../lib/types";
import { classColor, refreshOwnRef, settingsOf, watchCampaign, type CampaignSettings } from "../lib/campaigns";
import { listPacks, loadEntries, watchPackEntries, type ContentEntry } from "../lib/contentPacks";
import { roll as rollDice, rollDie, type RollResult } from "../lib/dice";
import { championRolls, criticalDamageExpression, d20Mode, rollD20, type AttackSource } from "../rules/fighterChampion";
import { afterRollShown, emitRoll, type RollKind } from "../lib/rollEvents";
import { rollLabel } from "../lib/labels";
import { setRollContext } from "../lib/rollLog";
import { fmtMod, mod, type Ability, type Character } from "../lib/types";
import { ABILITIES, ABILITY_NAMES, SKILLS, profBonus } from "../data/srd";

import {
  SCHOLAR_SKILLS, type SlotRow,
} from "../data/progression";
import { DEMO_CHARACTER } from "../data/demo";
import { normalizeRuleset, useRules } from "../rules";
import LevelUp from "./LevelUp";
import { subclassLevelFor, subclassOptions } from "../lib/levelup";
import {
  ARMOR_NAMES, BASIC_ACTIONS, DEMO_CASTER, parseWeapon,
  type SheetCharacter,
} from "./sheetData";
import { sheetClasses, hasPact, mixedDiceRest, rechargeLong, rechargeShort, tirelessRest, type RestTiming } from "../rules/sheetProgression";
import { multiclassResources } from "../rules/multiclassRecovery";
import { DiceRecovery } from "../components/DiceRecovery";
import { entryTraining } from "../rules/multiclass";
import { sorcerousRestoration, limitedUses, resetLabel, spentCount, type LimitedUse } from "../rules/classResources";
import { CoinChip, CoinPurse } from "../components/CoinPurse";
import { PortraitImage } from "../components/PortraitImage";
import { removePortrait, savePortrait } from "../lib/images";
import {
  COIN_KEYS, add as addCoins, applyDelta, changeCharacterCoins, fmtGp, normalize as normalizeCoins, splitEquipment, totalGp,
  type CoinLogEntry, type Coins,
} from "../lib/coins";
import "./Sheet.css";

/** All optional play-state fields live directly on the character doc (DM may write them for group rests). */
type Sheet = SheetCharacter & {
  hitDiceUsed?: number;
  deathSaves?: { success: number; fail: number };
  exhaustion?: number;
  inspiration?: boolean;
  xp?: number;
  coins?: Coins;
  coinLog?: CoinLogEntry[];
};

const ABBR: Record<Ability, string> = { str: "STR", dex: "DEX", con: "CON", int: "INT", wis: "WIS", cha: "CHA" };
type TabKey = "actions" | "spells" | "inventory" | "purse" | "features" | "background" | "notes" | "extras";
const TABS: [TabKey, string][] = [
  ["actions", "Aktionen"], ["spells", "Zauber"], ["inventory", "Inventar"], ["purse", "Geldbeutel"], ["features", "Merkmale & Eigenschaften"],
  ["background", "Hintergrund"], ["notes", "Notizen"], ["extras", "Extras"],
];

interface CriticalDamage { label: string; expression: string; hands?: string; parts?: DamagePart[] }
/** One typed component of a damage roll (weapon dice, extra fire damage …). */
interface DamagePart { expr: string; type: string }
interface Toast {
  key: number; label: string; total?: number; detail: string; nat20?: boolean; nat1?: boolean;
  criticalHit?: boolean; criticalDamage?: CriticalDamage[]; kind?: "heal" | "cast";
}
interface CastLog { key: number; spell: string; level: string; time: string }
type SpellSource = "class" | InitiateSource | "arcanum";
const isInitiate = (source: SpellSource): source is InitiateSource => source !== "class" && source !== "arcanum";

/** Normalised spell info for SRD and homebrew spells. */
interface SpellInfo {
  name: string; level: number; school: string; castingTime: string; range: string; components: string; material?: string;
  duration: string; concentration: boolean; ritual: boolean; description: string; higherLevels?: string;
  damage?: string; save?: string; attack?: "melee" | "ranged"; homebrew?: boolean;
}

// Rest variants (campaign settings); older settings carry shortHours/longHours instead.
const VARIANTS: Record<string, [string, string]> = {
  standard: ["1 Stunde", "8 Stunden"], gritty: ["8 Stunden", "7 Tage"], heroic: ["5 Minuten", "1 Stunde"],
};
const fmtHours = (h: number) => (h < 1 ? `${Math.round(h * 60)} Minuten` : h >= 24 ? `${Math.round(h / 24)} Tage` : h === 1 ? "1 Stunde" : `${h} Stunden`);

function useDesktop() {
  const query = "(min-width: 1100px)";
  const [desk, setDesk] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setDesk(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return desk;
}

export default function Sheet() {
  const { uid: paramUid, id } = useParams();
  const user = useUser();
  const navigate = useNavigate();
  const desk = useDesktop();
  const isDemo = !paramUid && (id === "demo" || id === "demo-caster");
  const demoChar: Sheet = id === "demo-caster" ? DEMO_CASTER : DEMO_CHARACTER;
  const ownerUid = paramUid ?? user?.uid;
  const isDm = !!paramUid && !!user && paramUid !== user.uid;
  // The campaign DM may edit everything on a player's sheet (firestore.rules), so the DM view is editable too.
  const canEdit = true;

  const [c, setC] = useState<Sheet | undefined>(isDemo ? demoChar : undefined);
  const { rules: R, ready: rulesReady } = useRules(c?.ruleset);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<Toast>();
  const [history, setHistory] = useState<Toast[]>([]);
  const [recallResult, setRecallResult] = useState<{ id: string; text: string }>();
  const [castLog, setCastLog] = useState<CastLog[]>([]);
  const [sheet, setSheet] = useState<"" | "hp" | "short" | "manage">("");
  const [restorePoints, setRestorePoints] = useState(0);
  const [arcaneSlots, setArcaneSlots] = useState<Record<string, number>>({});
  const [restSlots, setRestSlots] = useState<Record<string, number>>({});
  const [shortRestBusy, setShortRestBusy] = useState(false);
  const [shortRestError, setShortRestError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [portraitBusy, setPortraitBusy] = useState(false);
  const [prepDraft, setPrepDraft] = useState<{ expected: Sheet; track: PreparationClass }>();
  const [wizardRest, setWizardRest] = useState<Sheet>();
  const [hunterDialog, setHunterDialog] = useState<"long" | "repair">();
  // Weapon Mastery: "rest" = Long Rest with optional change, "fill" = choose missing kinds (no rest).
  const [masteryDialog, setMasteryDialog] = useState<"rest" | "fill">();
  const [masteryDraft, setMasteryDraft] = useState<MasteryDraft>({});
  const [masteryExpected, setMasteryExpected] = useState<Sheet>();
  const [masteryBusy, setMasteryBusy] = useState(false);
  const [masteryError, setMasteryError] = useState("");
  const hunterExpected = useRef<ReturnType<typeof hunterSnapshot>>(undefined);
  const [hunterDraft, setHunterDraft] = useState<HunterChoices>({});
  const [hunterBusy, setHunterBusy] = useState(false);
  const [hunterError, setHunterError] = useState("");
  const [landDialog, setLandDialog] = useState<"rest" | "choice" | "cantrip">();
  const landSnapshot = useRef<ReturnType<typeof landChoiceSnapshot>>(undefined);
  const [terrainPick, setTerrainPick] = useState<LandTerrain>();
  const [cantripPick, setCantripPick] = useState<LandCantrip>();
  const [landBusy, setLandBusy] = useState(false);
  const [landError, setLandError] = useState("");
  const [loreDraft, setLoreDraft] = useState<string[]>();
  const [loreBusy, setLoreBusy] = useState(false);
  const [loreError, setLoreError] = useState("");
  const [arcanumDraft, setArcanumDraft] = useState<{ expected: Sheet; picks: string[] }>();
  const [arcanumBusy, setArcanumBusy] = useState(false);
  const [arcanumError, setArcanumError] = useState("");
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [martialArts, setMartialArts] = useState(false);
  // ?tab=purse etc. opens a tab directly (deep links, screenshots).
  const [tab, setTab] = useState<TabKey>(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    return TABS.some(([k]) => k === t) ? (t as TabKey) : "actions";
  });
  const [notes, setNotes] = useState<string>();
  // SRD item catalog: loaded with the Inventar tab or the item picker.
  const [catalogWanted, setCatalogWanted] = useState(false);
  const itemCatalog = useItemCatalog(normalizeRuleset(c?.ruleset), catalogWanted || tab === "inventory");
  const [xpAdd, setXpAdd] = useState("");
  const [initiateDraft, setInitiateDraft] = useState<Partial<MagicInitiate>>();
  const [initiateBusy, setInitiateBusy] = useState(false);
  const [initiateError, setInitiateError] = useState("");
  const [detailSource, setDetailSource] = useState<SpellSource>("class");
  const detailFeat = isInitiate(detailSource);
  const [castSource, setCastSource] = useState<SpellSource>("class");
  const castFeat = isInitiate(castSource);
  const [detail, setDetail] = useState<string>();       // spell detail popup
  const [castFor, setCastFor] = useState<string>();     // spell waiting for a slot choice
  const [saveFor, setSaveFor] = useState<{ id: string; sheet: Sheet }>();
  const [mindFor, setMindFor] = useState<{ id: string; sheet: Sheet }>();
  const [mindGap, setMindGap] = useState("");
  const [peerlessGap, setPeerlessGap] = useState("");
  const [pendingTempOffer, setTempOffer] = useState<{ id: string; sheet: Sheet; face: number; total: number }>();
  const [formFor, setFormFor] = useState<{ id: string; sheet: Sheet; room: boolean }>();
  const [giantFor, setGiantFor] = useState<{ id: string; sheet: Sheet; critical: boolean }>();
  const [rushFor, setRushFor] = useState<{ id: string; sheet: Sheet }>();
  const [rageFor, setRageFor] = useState<{ id: string; sheet: Sheet; choice: RageChoice; initiative?: number }>();
  const [monkFor, setMonkFor] = useState<{ id: string; sheet: Sheet; initiative?: number }>();
  const [bardFor, setBardFor] = useState<{ id: string; sheet: Sheet; slots: SlotRow[] }>();
  const [handsFor, setHandsFor] = useState<{ id: string; sheet: Sheet }>();
  const [channelFor, setChannelFor] = useState<string>();
  const [resurgenceFor, setResurgenceFor] = useState<string>();
  const [companionFor, setCompanionFor] = useState<string>();
  const recoveryBusy = useRef(false);
  const [pactBusy, setPactBusy] = useState(false);
  const [claimingRecovery, setClaimingRecovery] = useState(false);
  const [castError, setCastError] = useState("");
  const [search, setSearch] = useState("");
  const [playerName, setPlayerName] = useState<string>();
  const [settings, setSettings] = useState<CampaignSettings>();
  const [campOwner, setCampOwner] = useState<string>();
  const [campMembers, setCampMembers] = useState<string[]>([]);
  const [lvlDraft, setLvlDraft] = useState<Partial<Sheet> | null>(null); // level-up waiting for its spell picks
  // Keep the reviewed sheet stable while live snapshots (including other tabs) continue to arrive.
  const [castingClass, setCastingClass] = useState("");
  const [wizard, setWizard] = useState<{ mode: "level" | "subclass"; expected: Sheet; id: string; method: CampaignSettings["hpMethod"] }>();
  const loreExpected = useRef<Sheet>(undefined);
  const initiateExpected = useRef<Sheet>(undefined);
  const cantripExpected = useRef<Sheet>(undefined);
  const [privateImports, setPrivateImports] = useState<{ uid: string; entries: ContentEntry[] }>();
  const [settingsCampaign, setSettingsCampaign] = useState<string>();
  const [campLevel, setCampLevel] = useState<number>();
  const [dmRolls, setDmRolls] = useState<RollRecord[]>([]);
  const ask = useConfirm([ownerUid, user?.uid, id, c, settings, campOwner, sheet, lvlDraft, dmRolls]);
  const [changeLog, setChangeLog] = useState<HistoryEntry[]>([]);
  const [homebrew, setHomebrew] = useState<ContentEntry[]>([]);
  const toastTimer = useRef<number>(undefined);
  const touch = useRef<{ x: number; y: number }>(undefined);
  const tabBar = useRef<HTMLElement>(null);

  useEffect(() => {
    setWizard(undefined);
    setFormFor(undefined);
    setGiantFor(undefined);
    setRushFor(undefined);
    setRageFor(undefined);
    setMonkFor(undefined);
    setTempOffer(undefined);
    setLoreDraft(undefined);
    setArcanumDraft(undefined);
    setInitiateDraft(undefined);
    setPrepDraft(undefined);
    setWizardRest(undefined);
    setMasteryDialog(undefined);
    setMasteryExpected(undefined);
    setMasteryDraft({});
    setHunterDialog(undefined);
    hunterExpected.current = undefined;
    setHunterDraft({});
    setSheet("");
    setLandDialog(undefined);
    if (isDemo) { setC(id === "demo-caster" ? DEMO_CASTER : DEMO_CHARACTER); return; }
    if (!ownerUid || !id) return;
    return onSnapshot(
      characterRef(ownerUid, id),
      (snap) => {
        if (snap.exists()) setC(snap.data() as Sheet);
        else setError("Charakter nicht gefunden.");
      },
      (e) => setError(isDm ? "Kein Zugriff – der Charakter ist keiner gemeinsamen Kampagne zugeordnet." : e.message),
    );
  }, [isDemo, ownerUid, id, isDm]);

  // Campaign: rules (settings) and, for the DM view, the player's name.
  const campaignId = c?.campaignId;
  useEffect(() => {
    if (!campaignId || isDemo) { setSettings(undefined); setSettingsCampaign(undefined); return; }
    return watchCampaign(campaignId, (camp) => {
      setSettings(camp ? settingsOf(camp) : undefined);
      setSettingsCampaign(camp ? campaignId : undefined);
      setCampOwner(camp?.ownerId);
      setCampMembers(camp?.members ?? []);
      setCampLevel(typeof camp?.level === "number" ? camp.level : undefined);
      if (paramUid) setPlayerName(camp?.memberNames?.[paramUid]);
    }, () => { setSettings(undefined); setSettingsCampaign(undefined); });
  }, [campaignId, paramUid, isDemo]);

  // Roll context for the dice tray on this and later pages: this character's campaign (or none).
  const charName = c?.name;
  useEffect(() => {
    if (isDemo || !id || charName === undefined) return;
    setRollContext(campaignId ? { campaignId, characterId: id, characterName: charName, isDm } : null);
  }, [isDemo, id, charName, campaignId, isDm]);

  // DM view: the player's locked campaign rolls; owner and DM: the change history.
  useEffect(() => {
    if (!isDm || !campaignId || !paramUid) { setDmRolls([]); return; }
    return watchPlayerRolls(campaignId, paramUid, setDmRolls);
  }, [isDm, campaignId, paramUid]);
  useEffect(() => {
    if (isDemo || !ownerUid || !id) return;
    return watchHistory(ownerUid, id, setChangeLog, () => setChangeLog([]));
  }, [isDemo, ownerUid, id, campaignId]);

  // Homebrew spells from the owner's own content packs, only if the campaign allows it.
  const allowHomebrew = !!campaignId && settingsCampaign === campaignId && !!settings?.allowHomebrew;
  const ownSheet = !isDemo && !!user && ownerUid === user.uid;
  useEffect(() => {
    if (!allowHomebrew || !ownSheet || !user) { setHomebrew([]); return; }
    let live = true;
    listPacks(user.uid)
      .then((packs) => Promise.all(packs.filter((p) => p.counts.spell).map((p) => loadEntries(user.uid, p.id))))
      .then((lists) => { if (live) setHomebrew(lists.flat().filter((e) => e.type === "spell")); })
      .catch(() => {});
    return () => { live = false; };
  }, [allowHomebrew, ownSheet, user]);

  // Imported subclasses and feats (level-up wizard): own packs, outside a campaign or if the campaign allows imports.
  const inCampaign = !!campaignId;
  useEffect(() => {
    if (!ownSheet || !user || (inCampaign && !allowHomebrew)) return;
    return watchPackEntries(user.uid, p => !!(p.counts?.subclass || p.counts?.feat),
      entries => setPrivateImports({ uid: user.uid, entries: entries.filter(e => e.type === "subclass" || e.type === "feat") }));
  }, [allowHomebrew, ownSheet, user, inCampaign]);
  const mayUseImports = ownSheet && (!inCampaign || allowHomebrew);
  const imported = mayUseImports && privateImports && privateImports.uid === user?.uid ? privateImports.entries : [];

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);
  useEffect(() => {
    tabBar.current?.querySelector<HTMLElement>("[aria-selected='true']")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [tab]);

  if (!isDemo && user === null) {
    return (
      <div className="sh-page">
        <div className="card sh-center">
          <p>Melde dich an, um diesen Charakterbogen zu sehen.</p>
          <button className="primary" onClick={login}>Mit Google anmelden</button>
          <Link to="/sheet/demo">Demo-Charakter ansehen</Link>
        </div>
      </div>
    );
  }
  if (error) return <div className="sh-page"><p className="sh-error">{error}</p><Link to="/characters">Zurück</Link></div>;
  if (!c || !id || !rulesReady) return <div className="sh-page muted">Lädt…</div>;

  // ---- Derived values (old documents may lack optional or even list fields) ----
  let classes: ReturnType<typeof sheetClasses>;
  try { classes = sheetClasses(c, R); }
  catch { return <div className="sh-page"><p role="alert">Die Klassenstufen oder Hit Dice sind ungültig. Bitte prüfe den Bogen mit dem DM.</p><Link to="/characters">Zurück</Link></div>; }
  const { primary, secondary, paths, tracks, slots, dice, diceLabel } = classes;
  const classLevel = primary.level;
  const casters = paths.filter(t => R.getClass(t.className)?.caster || t.spells?.length);
  const sourceClass = casters.find(t => t.className === castingClass) ?? casters[0] ?? primary;
  const starterCasting = sourceClass.className === c.className;
  const arcanum = sourceClass.className === "Warlock" && arcanumGrades(sourceClass.level).length ? warlockTrack(c) : undefined;
  const arcanumSpells = arcanum ? castableArcana(R, arcanum.level, arcanum.picks) : [];
  const incompleteArcanum = arcanum && !!arcanumProblem(R, arcanum.level, arcanum.picks);
  const spellClass = R.getClass(sourceClass.className);
  const fighter = paths.find(t => t.className === "Fighter");
  const equipment = c.equipment ?? [];
  // Purse: coins field plus any legacy coin items still in the equipment list (shown in the purse, not as items).
  const { coins: equipCoins, items: equipmentItems } = splitEquipment(equipment);
  const legacyCoins = equipmentItems.length !== equipment.length;
  const purse = addCoins(normalizeCoins(c.coins), equipCoins);
  // Structured inventory: effects of equipped (and attuned) items apply to the derived values below;
  // the stored ability scores stay the base values.
  const items: InventoryItem[] = Array.isArray(c.items) ? c.items : [];
  const { abilities: abil, sources: abilSources } = effectiveAbilities(R.id, c.abilities, items);
  const ce = { ...c, abilities: abil };
  const itemBonus = rollBonuses(R.id, items);
  const checkItem = sum(itemBonus.check);
  const acFor = (list: string[], inv: InventoryItem[]) => characterArmorClass(R, { ...primary, tracks: paths }, list, inv);
  const acInfo = acFor(equipmentItems, items);
  const masteryMax = masteryCount(R.id, c.className, classLevel);
  const masteries = chosenMasteries(primary);
  const secondaryMasteries = secondary.flatMap(t => chosenMasteries(t));
  const activeMasteries = [...masteries, ...secondaryMasteries];
  const restTracks = masteryDialog === "rest" && masteryExpected ? masteryTracks(masteryExpected) : [];
  const fillDraft = masteryDraft[c.className] ?? [];
  const repeatedMastery = masteryDialog === "rest" ? masteryConflict(restTracks, masteryDraft)
    : fillDraft.some(id => !masteries.includes(id) && secondaryMasteries.includes(id));
  const incompleteMastery = masteryDialog === "rest"
    ? restTracks.some(t => !validMasterySwap(t.className, t.original, masteryDraft[t.className]))
    : fillDraft.length <= masteries.length || !masteries.every(id => fillDraft.includes(id));
  const carriedWeapons = items.flatMap((i) => (i.weapon && (i.base ?? i.srd) ? [i.base ?? i.srd!] : []));
  const ranger = paths.find(t => t.className === "Ranger");
  const hunterOptions = ranger ? hunterGroups(ranger) : [];
  const hunterMissing = hunterGroups(primary).filter(group => !hunterPick(group, c.hunterChoices));
  const hunterCanSwap = !!ranger && revisedHunter(ranger);
  const hunterChanged = hunterCanSwap && !sameHunterChoices(hunterDraft, ranger.hunterChoices);
  const hunterIncomplete = hunterChanged && c.className !== "Ranger" && hunterOptions.some(g => !hunterPick(g, hunterDraft));
  const landTrack = revisedLandTrack(c);
  const terrainSource = landTrack ?? primary;
  const terrains = landTerrains(R.id, terrainSource.className, terrainSource.level, terrainSource.subclass);
  const hasCircleCast = revisedLand(sourceClass) && sourceClass.level >= 6;
  const canChooseLand = !!landTrack && !isDm;
  const hasRestChoice = canChooseLand && !!c.campaignId && c.landRestCampaign === c.campaignId
    && (c.className === "Druid" || !!c.landRestAt);
  const spores = selectedSpores(imported, c.className, c.subclass, c.sporesPackId, mayUseImports);
  const gains = subclassSpellBenefits(R, sourceClass.className, sourceClass.level, sourceClass.subclass,
    sourceClass.landTerrain, sourceClass.landBonusCantrip, starterCasting ? spores?.spores : undefined);
  const spells = (sourceClass.spells ?? []).filter((s) => !gains.fixed.has(s));
  const hasLore = hasLoreSpells(sourceClass.className, sourceClass.level, sourceClass.subclass);
  const loreSpells: readonly string[] = hasLore ? sourceClass.loreSpells ?? [] : [];
  const needsLore = starterCasting && hasLore && !c.loreSpells;
  const lorePool = needsLore && loreDraft ? loreSpellOptions(R, LORE_LEVEL, spells) : [];
  const originList = initiateList(c);
  const human = R.id === "5e-2024" && c.species === "Human" ? c.humanOriginFeat : undefined;
  const needsInitiate = !!originList && !c.magicInitiate && (isDemo || !!user);
  const features = c.features ?? [];
  const warlock = paths.find(t => t.className === "Warlock");
  const passiveInvocations = invocationEffects(R, warlock ?? primary);
  const invocations = invocationEffects(R, sourceClass);
  const skillProfs = [...new Set([...skilledTraining(R, c).skills, ...passiveInvocations.skills])];
  const saves = c.savingThrows ?? [];
  const tempHp = c.tempHp ?? 0;
  const exhaustion = Math.max(0, Math.min(6, c.exhaustion ?? 0));
  const deathSaves = c.deathSaves ?? { success: 0, fail: 0 };

  const prof = profBonus(c.level);
  const cls = R.getClass(c.className);
  const hitDie = cls?.hitDie ?? 8;
  const hitDiceUsed = dice ? Object.values(dice.spent).reduce((a, b) => a + b, 0) : Math.min(c.level, c.hitDiceUsed ?? 0);
  const legacyRules = R.id === "5e-2014";
  const alert = human?.feat === "Alert" || passiveInvocations.alert || (!legacyRules && paths.some(t => t.features?.includes("Alert (Feat)")));
  const survival = championSurvival(c, R);
  const form = largeForm(c);
  const speed = R.exhaustionSpeed(c.speed + (form?.active ? 10 : 0), exhaustion);
  const halfSpeed = Math.floor(speed / 2);
  const champion = championRolls(R.id, fighter ?? primary);
  const abilityMod = (a: Ability) => mod(abil[a]) + champion.checkBonus(a, prof) + checkItem;
  const initiative = mod(abil.dex) + (alert ? prof : champion.checkBonus("dex", prof)) + checkItem;
  const expertise = [...new Set(paths.flatMap(t => t.expertise ?? []))];
  const jack = paths.some(t => t.className === "Bard" && t.level >= 2) ? Math.floor(prof / 2) : 0;
  const powers = paths.map(path => {
    const choice = powerFor(R.id, path.className, path.level, path.features);
    return { path, choice, strike: strikeEffect(path, choice) };
  });
  const castingPower = powers.find(p => p.path === sourceClass)?.choice;
  const orders = paths.map(t => orderFor(R.id, t.className, t.features));
  const skillMod = (s: string) => mod(abil[SKILLS[s]]) + checkItem
    + orderBonus(orders, s, mod(abil.wis))
    + (expertise.includes(s) ? 2 * prof : skillProfs.includes(s) ? prof : jack + champion.checkBonus(SKILLS[s], prof, jack > 0));
  const expertiseMax = paths.reduce((sum, t) => sum + R.expertiseCount(t.className, t.level), 0);
  const expertiseOptions = skillProfs.filter((s) =>
    !expertise.includes(s) && (c.className !== "Wizard" || SCHOLAR_SKILLS.includes(s)));
  const equipmentAc = acInfo.total;
  const acBreakdown = acInfo.parts.map((p, i) => `${i ? (p.value < 0 ? "− " : "+ ") : ""}${p.label}${i || p.label !== "Ohne Rüstung" ? ` ${Math.abs(p.value)}` : ` ${p.value}`}`).join(" ");
  const baseFeatures = R.featuresFor(c.className, classLevel, c.subclass);
  const classFeatures = spores ? [...baseFeatures, ...sporesFeatures(spores.spores, R).filter(f => f.level <= classLevel)]
    .sort((a, b) => a.level - b.level) : baseFeatures;
  const otherFeatures = features.filter((f) => !R.isClassFeatureName(c.className, f));
  const color = classColor(c.className);
  const effectiveMaxHp = R.exhaustionMaxHp(c.maxHp, exhaustion);
  const hpPct = effectiveMaxHp > 0 ? Math.max(0, Math.min(100, (c.currentHp / effectiveMaxHp) * 100)) : 0;
  const background = R.backgrounds.find((b) => b.name === c.background);
  const species = R.species.find((s) => s.name === c.species);
  const casterMod = spellClass?.caster ? mod(abil[spellClass.caster]) : 0;
  const spellAtk = casterMod + prof;
  const spellDc = 8 + casterMod + prof;
  const origins = initiateSources(c).map(g => {
    const { ability, cantrip1, cantrip2, spell } = g.picks;
    const atk = mod(abil[ability]) + prof;
    return { ...g, spells: [cantrip1, cantrip2, spell], atk, dc: 8 + atk };
  });
  const grantFor = (source: SpellSource) => origins.find(g => g.source === source);
  const detailGrant = grantFor(detailSource);
  const uses = c.progression ? multiclassResources(ce, tracks).uses : limitedUses(ce);
  const usesUsed = c.usesUsed ?? {};
  const spellCasts = c.spellCasts ?? {};
  const conc = c.concentration || "";

  // Rest rules: campaign settings or SRD defaults.
  const rest = (settings?.rest ?? {}) as Partial<CampaignSettings["rest"]> & { variant?: string; playersMayRest?: boolean };
  const [shortLabel, longLabel] = rest.variant && VARIANTS[rest.variant] ? VARIANTS[rest.variant]
    : [fmtHours(rest.shortHours ?? 1), fmtHours(rest.longHours ?? 8)];
  const canEditHunter = canEdit && (!isDm || (settingsCampaign === c.campaignId && campOwner === user?.uid));
  const mayRest = canEdit && (!c.campaignId || isDm || (!!settings && (campOwner === user?.uid || (rest.playersMayRest ?? true))))
    && (!hunterCanSwap || (canEditHunter && (!c.campaignId || settingsCampaign === c.campaignId)));
  const longRestHp = rest.longRestHp ?? "all";
  const longRestHitDice = settings ? rest.longRestHitDice ?? (R.id === "5e-2014" ? "half" : "all") : R.id === "5e-2014" ? "half" : "all";
  const showXp = settings?.progression === "xp";
  const xp = c.xp ?? 0;
  // Player in a campaign without "freies Bearbeiten": class, spells, expertise … change only with a level-up
  // or through the DM (firestore.rules editLocked()).
  const freeEdit = (settings as { freeEdit?: boolean } | undefined)?.freeEdit === true;
  const editLocked = !isDm && !isDemo && !!c.campaignId && !!campOwner && !!user && campOwner !== user.uid
    && campMembers.includes(user.uid) && !freeEdit;
  const pending = c.pendingEdit ?? null;

  // ---- Writes ----
  const patch = (p: Partial<Sheet>) => {
    if (!canEdit) return;
    if (isDemo || !ownerUid) { setC((prev) => (prev ? { ...prev, ...p } : prev)); return; }
    patchCharacter(ownerUid, id, p as Partial<Character>).catch((e: Error) => setError(e.message));
  };

  const showToast = (t: Omit<Toast, "key">) => {
    const full = { ...t, key: Date.now() + Math.random() };
    setToast(full);
    setHistory((h) => [full, ...h].slice(0, 20));
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(undefined), 6000);
  };
  /** Roll results: shown once the dice overlay's dice have landed. */
  const rollToast = (t: Omit<Toast, "key">) => afterRollShown(() => showToast(t));

  /** d20 test with a bonus; Exhaustion lowers every d20 test by 2 per level (SRD 5.2). */
  const announce = (r: RollResult, label: string, kind: RollKind) => emitRoll({
    result: r, label, kind, characterId: isDemo ? undefined : id, characterName: c.name,
    campaignId: isDemo ? null : c.campaignId ?? null,
  });
  const d20 = (label: string, bonus: number, kind: RollKind, options?: {
    advantage?: boolean; attackSource?: AttackSource; criticalDamage?: CriticalDamage[];
  }) => {
    const effect = R.exhaustionD20((kind === "attack" || kind === "spell") ? "attack" : kind === "save" ? "save" : kind === "initiative" ? "initiative" : kind === "deathsave" ? "deathsave" : "skill", exhaustion);
    const mode = d20Mode(!!options?.advantage, effect.disadvantage);
    const attackSource = options?.attackSource;
    const r = rollD20(bonus + effect.bonus, mode, attackSource ? champion.criticalThreshold(attackSource) : undefined);
    const modeNote = mode === "adv" ? " · Vorteil" : "";
    const movement = survival.movement && r.criticalHit
      ? " · Remarkable Athlete: bis zu " + halfSpeed + " ft. ohne Gelegenheitsangriffe" : "";
    announce(r, label, kind);
    rollToast({ label, total: r.total, nat20: r.nat20, nat1: r.nat1, criticalHit: r.criticalHit,
      criticalDamage: r.criticalHit ? options?.criticalDamage : undefined,
      detail: `d20 (${r.rolls.find((d) => d.kept)?.value}) ${fmtMod(bonus)}${modeNote}${effect.notes.length ? ` · ${effect.notes.join("; ")}` : ""}${movement}` });
    return r.total;
  };
  /** Damage or healing roll; returns the total. */
  const rollExpr = (label: string, expr: string, kind?: "heal", rollKind: RollKind = kind ? "hp" : "damage", min = kind ? 0 : 1) => {
    const r = rollDice(expr);
    const total = Math.max(min, r.total);
    announce({ ...r, total }, label, rollKind);
    const dice = r.rolls.filter((d) => d.kept).map((d) => d.value).join(" + ");
    rollToast({ label, total, kind, detail: `${expr}: ${dice ? `(${dice})` : ""}${r.modifier ? ` ${fmtMod(r.modifier)}` : ""}` });
    return total;
  };

  /** Damage roll of several typed parts (weapon + extra damage): one roll event, the toast lists each type. */
  const rollParts = (label: string, parts: DamagePart[], min = 1) => {
    const rolled = parts.map((p) => ({ ...p, r: rollDice(p.expr) }));
    const total = Math.max(min, rolled.reduce((n, p) => n + p.r.total, 0));
    const result: RollResult = { expression: parts.map((p) => p.expr).join("+"), mode: "normal", total,
      rolls: rolled.flatMap((p) => p.r.rolls), modifier: rolled.reduce((n, p) => n + p.r.modifier, 0), nat20: false, nat1: false };
    announce(result, label, "damage");
    rollToast({ label, total, detail: `${rolled.map((p) => `${p.r.total} ${p.type}`).join(" + ")} · ${result.expression}` });
    return total;
  };

  const healBy = (n: number, extra: Partial<Sheet> = {}) =>
    patch({ currentHp: Math.min(effectiveMaxHp, c.currentHp + n), ...(c.currentHp === 0 && n > 0 ? { deathSaves: { success: 0, fail: 0 } } : {}), ...extra });

  const applySurvival = async (choice: "heroic" | "rally" | "death") => {
    if (!canEdit || recoveryBusy.current) return;
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    try {
      const action = choice === "death" ? rollDeathSave(c, R) : choice;
      const result = isDemo ? { patch: survivalPatch(c, R, action), logCampaign: null }
        : ownerUid ? await claimSurvival(characterRef(ownerUid, id), c, R, action) : undefined;
      if (!result) throw new Error("Charakter noch nicht geladen.");
      if (isDemo) patch(result.patch);
      if (action === "heroic") {
        showToast({ label: "Heroic Warrior", detail: "Heroic Inspiration erhalten" });
      } else if (action === "rally") {
        showToast({ label: "Survivor", detail: "Zugbeginn · +" + survival.healing + " HP", kind: "heal" });
      } else {
        const label = rollLabel.deathSave();
        const face = action.rolls.find(d => d.kept)?.value;
        const saved = result.patch.deathSaves;
        const outcome = result.patch.currentHp === 1 ? (action.nat20 ? "1 HP zurück" : "Defy Death · 1 HP zurück")
          : saved?.success === 3 ? "Stabilisiert" : saved?.fail === 3 ? "Gestorben"
          : action.nat1 ? "Zwei Fehlschläge" : action.total >= 10 ? "Erfolg" : "Fehlschlag";
        emitRoll({ result: action, label, kind: "deathsave", characterId: isDemo ? undefined : id,
          characterName: c.name, campaignId: result.logCampaign });
        rollToast({ label, total: action.total, nat1: action.nat1, nat20: action.nat20,
          detail: "d20 (" + face + ") " + fmtMod(action.modifier) + " · " + outcome });
      }
    } catch (e) {
      showToast({ label: "Aktion nicht ausgeführt", detail: (e as Error).message });
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
  };

  /** HP die for a level-up: rolled once and locked (Firestore), reused if it already exists. */
  const levelUpDie = async (level: number, hitDie: number, targetClass: string) => {
    if (!wizard || wizard.id !== id || wizard.mode !== "level" || wizard.method !== "roll") throw new Error(staleAdvancement);
    checkAdvancement(c, wizard.expected, { level });
    if (isDemo || isDm) {
      const v = rollDie(hitDie);
      announce({ expression: `1d${hitDie}`, mode: "normal", total: v, modifier: 0, nat20: false, nat1: false,
        rolls: [{ sides: hitDie, value: v, kept: true }] }, rollLabel.levelUpHp(level, hitDie), "levelup");
      return v;
    }
    if (!user || user.uid !== ownerUid || c.ownerId !== ownerUid) throw new Error(staleAdvancement);
    const lock = hpLock(c, id, hitDie, targetClass);
    const record = await lockRoll(lock.scope, lock.key, {
      label: rollLabel.levelUpHp(level, hitDie) + " · " + targetClass, advancementClass: targetClass, sides: hitDie, count: 1, characterId: id, characterName: c.name,
    });
    return lockedHpValue(record, lock);
  };

  // Level-up: the guided wizard (LevelUp.tsx). In a DM-controlled campaign a player levels up only up to the
  // campaign level, when the DM released it ("Gruppe aufsteigen") or – with XP progression – once the XP suffice.
  const levelBlocked = editLocked && !levelReleased(c, settings?.progression, campLevel);
  const levelUp = () => {
    if (levelBlocked) {
      showToast({ label: "Stufenaufstieg gesperrt", detail: showXp ? `Noch ${(XP_TABLE[Math.min(19, c.level)] - xp).toLocaleString("de-AT")} XP bis Stufe ${c.level + 1}.` : "Der DM gibt den nächsten Stufenaufstieg frei (Gruppe aufsteigen)." });
      return;
    }
    if (c.campaignId && settingsCampaign !== c.campaignId && !isDemo) {
      showToast({ label: "Kampagnenregeln werden geladen", detail: "Bitte versuche es gleich erneut." });
      return;
    }
    setWizard({ mode: "level", expected: c, id, method: settings?.hpMethod ?? "average" });
  };
  /** Rolls the level-up HP die once (locked roll) and shows it. */
  const rollHpDie = async (level: number, targetClass = c.className) => {
    const hitDie = R.getClass(targetClass)?.hitDie;
    if (!hitDie) throw new Error(staleAdvancement);
    const r = await levelUpDie(level, hitDie, targetClass);
    rollToast({ label: rollLabel.levelUpHp(level, hitDie), total: r, detail: `d${hitDie} (${r})${isDemo || isDm ? "" : " · 🔒 gespeichert"}` });
    return r;
  };
  /** One write for the whole level-up (rules: level-up keys only with level + 1, or a first subclass). */
  const commitLevelUp = async (p: Partial<Character>, summary: string, expected: Sheet = c, rolled?: number) => {
    if (isDemo) { setC((prev) => (prev ? { ...prev, ...p } : prev)); return; }
    if (!ownerUid || !user || expected.ownerId !== ownerUid || (p.level !== undefined && levelBlocked)) {
      throw new Error(staleAdvancement);
    }
    await commitAdvancement(characterRef(ownerUid, id), expected, p, R, user.uid, wizard?.method, rolled);
    logChange(ownerUid, id, user.uid, user.displayName ?? undefined, Object.keys(p), { summary }).catch(() => {});
    if (c.campaignId && (p.level || p.subclass)) refreshOwnRef(c.campaignId, id, { level: p.level ?? c.level }).catch(() => {});
  };
  // Only the primary features list can be completed outside a level-up.
  const mayFillArcanum = canEdit && starterCasting && incompleteArcanum
    && (!c.campaignId || (settingsCampaign === c.campaignId && (freeEdit || campOwner === user?.uid)));
  const fillArcanum = async () => {
    if (!arcanum || !mayFillArcanum || !arcanumDraft || arcanumBusy) return;
    const { expected, picks } = arcanumDraft;
    if (arcanumProblem(R, arcanum.level, picks, arcanum.picks, true)) return;
    setArcanumBusy(true);
    setArcanumError("");
    try {
      await commitLevelUp({ features: withArcanum(expected.features ?? [], picks) }, "Mystic Arcanum: " + picks.join(", "), expected);
      setArcanumDraft(undefined);
    } catch (e) {
      setArcanumError((e as Error).message);
    } finally {
      setArcanumBusy(false);
    }
  };
  const fillInitiate = async () => {
    if (!needsInitiate || !validInitiate(originList, initiateDraft) || initiateBusy) return;
    setInitiateBusy(true);
    setInitiateError("");
    try {
      await commitLevelUp({ magicInitiate: initiateDraft }, `Magic Initiate: ${initiateDraft.cantrip1}, ${initiateDraft.cantrip2}, ${initiateDraft.spell}`, initiateExpected.current);
      setInitiateDraft(undefined);
    } catch (e) {
      setInitiateError((e as Error).message);
    } finally {
      setInitiateBusy(false);
    }
  };
  const fillLore = async () => {
    if (!needsLore || !validLoreSpells(loreDraft, lorePool) || loreBusy) return;
    setLoreBusy(true);
    setLoreError("");
    try {
      await commitLevelUp({ loreSpells: loreDraft }, `${loreFeature(R)}: ${loreDraft.join(", ")}`, loreExpected.current);
      setLoreDraft(undefined);
    } catch (e) {
      setLoreError((e as Error).message);
    } finally {
      setLoreBusy(false);
    }
  };
  const finishLevelUp = () => {
    if (!lvlDraft || pSecrets?.problem) return;
    patch(lvlDraft);
    if (ownerUid && id && !isDemo && user) {
      logChange(ownerUid, id, user.uid, user.displayName ?? undefined, Object.keys(lvlDraft), { summary: `Level Up auf ${lvlDraft.level}` });
    }
    setLvlDraft(null);
    setSheet("");
  };
  /** Closing the spell sheet during a level-up asks before dropping it. */
  const closeManage = async () => {
    if (lvlDraft && !await ask("Auswahl verwerfen", "Level Up abbrechen? Ohne „Level Up abschließen“ wird nichts gespeichert.", true)) return;
    setLvlDraft(null);
    setSheet("");
  };

  // ---- DM tools on a player's sheet ----
  const dmName = user?.displayName ?? undefined;
  const approvePending = () => {
    if (!pending || !ownerUid || !id || !user) return;
    applyPendingEdit(ownerUid, id, pending, user.uid, dmName).catch((e: Error) => setError(e.message));
  };
  const rejectPending = () => {
    if (!pending || !ownerUid || !id || !user) return;
    rejectPendingEdit(ownerUid, id, pending, user.uid, dmName).catch((e: Error) => setError(e.message));
  };
  const resetPlayerRolls = async (list: RollRecord[]) => {
    if (!campaignId || !paramUid || !list.length) return;
    if (!await ask("Zurücksetzen", `${list.length === 1 ? "Diesen Wurf" : `${list.length} Würfe`} zurücksetzen? Der Spieler darf dann genau einmal neu würfeln; das alte Ergebnis bleibt im Verlauf.`, true)) return;
    resetRolls(campaignId, paramUid, list).catch((e: Error) => setError(e.message));
  };
  const withdrawPending = () => patch({ pendingEdit: null });
  const fmtVal = (v: unknown): string => {
    if (v === null || v === undefined || v === "") return "–";
    if (Array.isArray(v)) return v.map(fmtVal).join(", ") || "–";
    if (typeof v === "object") return Object.entries(v as Record<string, unknown>).map(([k, x]) => `${k} ${fmtVal(x)}`).join(", ");
    return String(v);
  };

  // ---- Rests ----
  const recoveryChoices = sheet !== "short" ? [] : [
    { title: "Natural Recovery", counter: LAND_SLOT_RECOVERY, budget: landRecoveryBudget(c),
      options: landRecoveryOptions(c), selected: restSlots, update: setRestSlots, daily: false },
    { title: ARCANE_RECOVERY, counter: ARCANE_RECOVERY, budget: arcaneRecoveryBudget(c),
      options: arcaneRecoveryOptions(c), selected: arcaneSlots, update: setArcaneSlots, daily: R.id === "5e-2014" },
  ].map(choice => ({ ...choice, cost: Object.entries(choice.selected)
    .reduce((sum, [key, count]) => sum + Number(key) * count, 0) }));
  const fatigueAfterShort = sheet === "short" ? tirelessRest(c).exhaustion : undefined;
  const restoration = sheet === "short" ? sorcerousRestoration(c) : undefined;
  const hasRecoveryOptions = !!restoration?.max || recoveryChoices.some(choice => choice.options.length > 0);
  const recoveringSlots = recoveryChoices.some(choice => choice.cost > 0);
  const recovering = recoveringSlots || restorePoints > 0;
  let recoveryProblem = "";
  if (restorePoints > (restoration?.max ?? 0)) {
    recoveryProblem = "Die gewählten Sorcery Points sind nicht mehr verfügbar.";
  } else if (Object.entries(restSlots).some(([key, count]) => arcaneSlots[key] && count + arcaneSlots[key] > (c.slotsUsed?.[key] ?? 0))) {
    recoveryProblem = "Beide Fähigkeiten nutzen dieselben Spell Slots. Wähle zusammen höchstens so viele Slots pro Grad, wie du verbraucht hast.";
  } else if (recoveringSlots) {
    try { recoverRestSlots(c, restSlots, arcaneSlots); }
    catch (error) { recoveryProblem = (error as Error).message; }
  }
  const resetRecovery = () => {
    setRestSlots({});
    setArcaneSlots({});
    setRestorePoints(0);
  };
  const prepareHunterChoice = () => {
    hunterExpected.current = hunterSnapshot(c, id);
    setHunterDraft(ranger?.hunterChoices ?? {});
    setHunterError("");
  };
  const openShortRest = () => {
    if (hunterCanSwap) prepareHunterChoice();
    resetRecovery();
    setShortRestError("");
    setSheet("short");
  };
  // Update individual counters so other abilities and short rests cannot erase a
  // Natural Recovery claim made in another tab.
  const patchUses = (next: Record<string, number>, extra: Partial<Sheet> = {}) => {
    if (isDemo || !ownerUid) {
      if (canEdit) setC(prev => prev ? { ...prev, ...extra, usesUsed: { ...prev.usesUsed, ...next } } : prev);
      return;
    }
    patch({ ...extra, ...Object.fromEntries(Object.entries(next).map(([key, value]) => [`usesUsed.${key}`, value])) });
  };
  const finishShortRest = async () => {
    if (!mayRest || shortRestBusy || hunterBusy) return;
    if (hunterCanSwap && !recovering) { await finishHunterChoice("short"); return; }
    if (hunterChanged || recoveryProblem) return;
    if (recovering) {
      setShortRestBusy(true);
      setShortRestError("");
      try {
        if (isDemo || !ownerUid) {
          patch(recoveryRestPatch(c, restSlots, sheet => rechargeShort(sheet, rest), arcaneSlots, restorePoints));
        } else if (user) {
          await finishLandRecoveryRest(characterRef(ownerUid, id), user.uid, c.campaignId ?? null, restSlots, rechargeShort, arcaneSlots, restorePoints);
        } else {
          return;
        }
      } catch (e) {
        setShortRestError((e as Error).message);
        resetRecovery();
        return;
      } finally {
        setShortRestBusy(false);
      }
      setSheet("");
      const restored = recoveryChoices.filter(r => r.cost).map(r => r.title);
      if (restorePoints) restored.push(`+${restorePoints} Sorcery Points`);
      showToast({ label: "Kurze Rast beendet", detail: [shortLabel, ...restored].join(" · ") });
      return;
    }
    setShortRestBusy(true);
    setShortRestError("");
    try {
      await saveRest((current, timing) => {
        const next = rechargeShort(current, timing);
        return {
          ...tirelessRest(current),
          ...(hasPact(current) && { slotsUsed: { ...current.slotsUsed, pact: 0 }, ...(!current.progression && { spellCasts: {} }) }),
          ...(Object.keys(next).length && { usesUsed: { ...current.usesUsed, ...next } }),
        };
      });
    } catch (e) {
      setShortRestError((e as Error).message);
      return;
    } finally {
      setShortRestBusy(false);
    }
    setSheet("");
    showToast({ label: "Kurze Rast beendet", detail: `${shortLabel} · Fähigkeiten gemäß Rastregel erneuert` });
  };
  const spendHitDie = (hitDie: number) => {
    if (hitDiceUsed >= c.level || c.pendingHitDiceRecovery || !mayRest) return;
    const spent = dice?.spend(hitDie);
    const n = rollExpr(rollLabel.hitDie(hitDie), `1d${hitDie}${fmtMod(mod(abil.con)).replace("+0", "")}`, "heal");
    healBy(Math.max(0, n), { hitDiceUsed: hitDiceUsed + 1, ...(spent && { hitDiceSpent: spent }) });
  };
  const spendMetamagic = async (name: string, grade: number) => {
    if (!canEdit) return;
    if (isDemo) {
      patchUses({ [pointKey]: metaSpend(R.id, c, name, grade) });
      return;
    }
    if (!ownerUid) throw new Error(staleAdvancement);
    const target = characterRef(ownerUid, id);
    await runTransaction(target.firestore, async tx => {
      const current = (await tx.get(target)).data() as Sheet | undefined;
      if (!current || current.campaignId !== c.campaignId || current.ruleset !== c.ruleset
        || current.level !== c.level || current.className !== c.className
        || (current.usesUsed?.[pointKey] ?? 0) !== (usesUsed[pointKey] ?? 0)) {
        throw new Error("Charakter oder Punkte geändert. Bitte prüfe den aktuellen Stand.");
      }
      tx.update(target, { ["usesUsed." + pointKey]: metaSpend(R.id, current, name, grade), updatedAt: Date.now() });
    });
  };
  const resolveDice = async (hitDiceSpent: Readonly<Record<number, number>>) => {
    const changes = { hitDiceSpent, pendingHitDiceRecovery: 0,
      hitDiceUsed: Object.values(hitDiceSpent).reduce((sum, n) => sum + n, 0) };
    if (isDemo || !ownerUid) { patch(changes); return; }
    const target = characterRef(ownerUid, id);
    await runTransaction(target.firestore, async tx => {
      const current = (await tx.get(target)).data() as Sheet | undefined;
      if (!current || current.campaignId !== c.campaignId || current.level !== c.level
        || current.pendingHitDiceRecovery !== c.pendingHitDiceRecovery
        || JSON.stringify(current.hitDiceSpent) !== JSON.stringify(c.hitDiceSpent)) throw new Error(staleAdvancement);
      tx.update(target, { ...changes, updatedAt: Date.now() });
    });
  };
  const restText = `Lange Rast (${longLabel}): ${longRestHp === "all" ? "alle Hit Points" : "halbe Hit Points"}, ${longRestHitDice === "all" ? "alle" : "die Hälfte der"} Hit Dice und alle Spell Slots zurück?`;
  const longRestPatch = (current: Sheet = c): Partial<Sheet> => {
    const regain = longRestHitDice === "all" ? current.level : Math.max(1, Math.floor(current.level / 2));
    const fatigue = Math.max(0, Math.min(6, current.exhaustion ?? 0));
    const maxHp = R.exhaustionMaxHp(current.maxHp, fatigue);
    const hp = longRestHp === "all" ? maxHp : Math.min(maxHp, current.currentHp + Math.floor(maxHp / 2));
    return {
      currentHp: hp, tempHp: 0, slotsUsed: {}, usesUsed: rechargeLong(current), spellCasts: {}, concentration: "",
      ...(current.progression ? mixedDiceRest(current, R, longRestHitDice)
        : { hitDiceUsed: Math.max(0, Math.min(current.level, current.hitDiceUsed ?? 0) - regain) }), deathSaves: { success: 0, fail: 0 },
      exhaustion: Math.max(0, fatigue - 1),
    };
  };
  // Read the latest counters before a whole-map reset so an unrelated concurrent edit survives.
  const saveRest = async (makePatch: (current: Sheet, timing?: RestTiming) => Partial<Sheet>) => {
    if (isDemo || !ownerUid) { patch(makePatch(c, rest)); return; }
    const target = characterRef(ownerUid, id);
    await runTransaction(target.firestore, async tx => {
      const current = (await tx.get(target)).data() as Sheet | undefined;
      if (!current || current.campaignId !== c.campaignId || current.level !== c.level
          || current.className !== c.className || current.ruleset !== c.ruleset) {
        throw new Error("Charakter geändert. Bitte öffne die Rast erneut.");
      }
      let timing: RestTiming | undefined;
      if (current.campaignId) {
        const party = (await tx.get(doc(target.firestore, "campaigns", current.campaignId))).data();
        timing = party?.settings?.rest;
        if (!party || (party.ownerId !== user?.uid && party.settings?.rest?.playersMayRest === false)) {
          throw new Error("In dieser Kampagne löst der Spielleiter Rasten aus.");
        }
      }
      const changes = makePatch(current, timing);
      // The flexible secondary mastery rows share a separate atomic rules check.
      if (changes.progression && ["Paladin", "Ranger", "Rogue"].some(name =>
          changes.progression?.secondary[name]?.weaponMasteries?.join() !== current.progression?.secondary[name]?.weaponMasteries?.join())) {
        tx.set(doc(target, "history", "mastery"), { checkedAt: serverTimestamp() });
      }
      if (Object.keys(changes).length) tx.update(target, { ...changes, updatedAt: Date.now() });
    });
  };
  const saveLongRest = () => saveRest(longRestPatch);
  const restToast = () => showToast({ label: "Lange Rast beendet", detail: `${longLabel} · Hit Points, Slots und Fähigkeiten erneuert` });
  const openLand = (mode: typeof landDialog) => {
    cantripExpected.current = c;
    landSnapshot.current = landChoiceSnapshot(c, isDemo ? c.id : id);
    setLandError("");
    setTerrainPick(terrainSource.landTerrain);
    setCantripPick(c.landBonusCantrip);
    setLandDialog(mode);
  };
  const openMastery = (mode: "rest" | "fill") => {
    setMenuOpen(false);
    setMasteryExpected(c);
    setMasteryDraft(mode === "rest" ? Object.fromEntries(masteryTracks(c).map(t => [t.className, t.original]))
      : { [c.className]: masteries });
    setMasteryError("");
    setMasteryDialog(mode);
  };
  // One write: the Long Rest with the changed choices (firestore.rules masteryWrite), or only the missing picks.
  const commitMastery = async () => {
    const expected = masteryExpected;
    if (!masteryDialog || !expected || masteryBusy || repeatedMastery || incompleteMastery || isDm) return;
    const mode = masteryDialog;
    if (mode === "rest" && !mayRest) return;
    setMasteryBusy(true);
    setMasteryError("");
    try {
      const changed = mode === "rest" ? restTracks.filter(t => t.original.some(id => !masteryDraft[t.className].includes(id)))
        .map(t => t.className) : [c.className];
      if (mode === "rest") {
        await saveRest(current => ({ ...longRestPatch(current), ...masteryRestPatch(current, expected, masteryDraft) }));
      } else if (isDemo || !ownerUid) patch({ weaponMasteries: fillDraft });
      else await patchCharacter(ownerUid, id, { weaponMasteries: fillDraft });
      if (ownerUid && !isDemo && user && changed.length) {
        const summary = changed.map(name => name + ": " + masteryDraft[name].map(m => masteryWeapon(m)?.name ?? m).join(", "));
        void logChange(ownerUid, id, user.uid, user.displayName ?? undefined, ["weaponMasteries"], {
          summary: `Weapon Mastery${mode === "rest" ? " · Lange Rast" : ""}: ${summary.join(" · ")}`,
        }).catch(() => {});
      }
      setMasteryDialog(undefined);
      if (mode === "rest") restToast();
    } catch (e) {
      setMasteryError((e as Error).message || "Speichern fehlgeschlagen.");
    } finally { setMasteryBusy(false); }
  };
  const restAlternative = hunterCanSwap
    ? { label: "Hunter-Optionen", open: () => { prepareHunterChoice(); setHunterDialog("long"); } }
    : canChooseLand ? { label: "Circle of the Land", open: () => openLand("rest") }
    : activeMasteries.length > 0 && !isDm ? { label: "Weapon Mastery", open: () => openMastery("rest") } : undefined;
  const longRest = async () => {
    if (!mayRest) return;
    setMenuOpen(false);
    if (wizardRestChoices(c)) { setWizardRest(c); return; }
    if (restAlternative) { restAlternative.open(); return; }
    const recovery = longRestHp === "all" ? "alle Trefferpunkte" : "bis zur Hälfte deiner maximalen Trefferpunkte";
    const dice = longRestHitDice === "all" ? "alle Trefferwürfel" : "die Hälfte deiner Trefferwürfel";
    if (!await ask("Lange Rast", `Dauer: ${longLabel}. Du erhältst ${recovery}, ${dice} und alle Zauberplätze zurück. Temporäre Trefferpunkte und Konzentration enden.`)) return;
    void saveLongRest().then(restToast).catch((err: Error) => setError(err.message));
  };
  const finishHunterChoice = async (mode: "short" | "long" | "repair") => {
    const expected = hunterExpected.current;
    if (!canEditHunter || hunterBusy || !expected || (mode !== "repair" && (!mayRest || hunterIncomplete))) return;
    setHunterBusy(true);
    setHunterError("");
    const restPatch = (current: Sheet, timing?: RestTiming): Partial<Sheet> => {
      if (mode === "long") return longRestPatch(current);
      if (mode !== "short") return {};
      const next = rechargeShort(current, timing);
      return {
        ...tirelessRest(current),
        ...(Object.keys(next).length && { usesUsed: { ...current.usesUsed, ...next } }),
        ...(hasPact(current) && { slotsUsed: { ...current.slotsUsed, pact: 0 } }),
      };
    };
    try {
      if (isDemo || !ownerUid) {
        patch({ ...restPatch(c, rest), ...hunterChoicePatch(c, hunterDraft, mode) });
      } else {
        await commitHunterChoice(characterRef(ownerUid, id), expected, hunterDraft, mode, restPatch);
        if (user) void logChange(ownerUid, id, user.uid, user.displayName ?? undefined, ["hunterChoices"], {
          summary: mode === "repair" ? "Hunter-Auswahl ergänzt" : mode === "long" ? "Hunter: Lange Rast" : "Hunter: Kurze Rast",
        }).catch(() => {});
      }
      setHunterDialog(undefined);
      if (mode === "short") {
        setSheet("");
        showToast({ label: "Kurze Rast beendet", detail: shortLabel });
      }
      if (mode === "long") restToast();
    } catch (e) {
      setHunterError((e as Error).message || "Speichern fehlgeschlagen.");
    } finally { setHunterBusy(false); }
  };
  const commitLand = async () => {
    if (!canEdit || !landDialog || landBusy) return;
    const mode = landDialog;
    if (mode === "cantrip" ? !cantripPick || c.landBonusCantrip || !pGains.bonusCantrips
      : !terrainPick || !terrains.includes(terrainPick) || (mode === "rest" && (!mayRest || !canChooseLand))) return;
    const expected = landSnapshot.current;
    const released = !!expected?.campaign && expected.grant === expected.campaign;
    const summary = mode === "cantrip" ? `Bonus-Cantrip: ${cantripPick}` : `Circle of the Land: ${terrainPick}${mode === "rest" || released ? " · Lange Rast" : ""}`;
    setLandBusy(true);
    setLandError("");
    try {
      if (mode === "cantrip" && cantripPick) await commitLevelUp({ landBonusCantrip: cantripPick }, summary, cantripExpected.current);
      else if (terrainPick && expected) {
        if (isDemo || !ownerUid) {
          patch({ ...landTerrainPatch(c, expected, terrainPick, mode === "rest"), ...(mode === "rest" && longRestPatch()) });
        } else {
          await commitLandTerrain(characterRef(ownerUid, id), expected, terrainPick,
            mode === "rest" ? longRestPatch : undefined, { longRestHp, longRestHitDice });
          if (user) void logChange(ownerUid, id, user.uid, user.displayName ?? undefined,
            [mode === "rest" ? "landRestAt" : "landTerrain"], { summary });
        }
      }
      setLandDialog(undefined);
      if (mode === "rest") restToast();
    } catch (e) {
      setLandError((e as Error).message || "Speichern fehlgeschlagen.");
    } finally { setLandBusy(false); }
  };

  // Coin entries never live in the item list: legacy "15 GP" items are folded into the purse on this write.
  const setEquipment = (list: string[], inv: InventoryItem[] = items, summary?: string) => {
    const { coins: typed, items: next } = splitEquipment(list);
    const fold = legacyCoins || COIN_KEYS.some((k) => typed[k]);
    patch({
      equipment: next, ac: acFor(next, inv).total, ...(inv !== items && { items: inv }),
      ...(fold ? { coins: addCoins(purse, typed) } : {}),
    } as Partial<Sheet>);
    if (summary && inv !== items) logItems(summary);
  };
  // Structured items: equip/attune changes recalculate the stored Armor Class.
  const setItems = (inv: InventoryItem[], summary?: string) => {
    patch({ items: inv, ac: acFor(equipmentItems, inv).total } as Partial<Sheet>);
    if (summary) logItems(summary);
  };
  const logItems = (summary: string) => {
    if (!isDemo && ownerUid && user) void logChange(ownerUid, id, user.uid, user.displayName ?? undefined, ["items"], { summary: summary.slice(0, 200) });
  };

  // Purse: transaction on the live doc (a DM gift may land at the same time); demo stays local.
  const me = user ? { uid: user.uid, name: user.displayName ?? undefined } : undefined;
  const changeCoins = async (delta: Partial<Coins>, note?: string) => {
    if (isDemo || !ownerUid) {
      const next = addCoins(purse, delta);
      if (COIN_KEYS.some((k) => next[k] < 0)) throw new Error("Nicht genug Münzen.");
      const r = applyDelta(purse, c.coinLog ?? [], delta, note);
      if ("error" in r) throw new Error(r.error);
      setC((prev) => (prev ? { ...prev, coins: r.coins, coinLog: r.coinLog, equipment: equipmentItems } : prev));
      return;
    }
    await changeCharacterCoins(ownerUid, id, delta, note, me);
  };
  const undoCoins = async () => {
    if (isDemo || !ownerUid) {
      const [last, ...rest] = c.coinLog ?? [];
      if (!last) return;
      const back = addCoins(purse, last.delta, -1);
      if (COIN_KEYS.some((k) => back[k] < 0)) throw new Error("Nicht genug Münzen.");
      setC((prev) => (prev ? { ...prev, coins: back, coinLog: rest } : prev));
      return;
    }
    await changeCharacterCoins(ownerUid, id, {}, undefined, me, true);
  };

  const rite = hasPact(c) ? pactRecovery(c) : undefined;
  const performRite = async () => {
    if (!canEdit || pactBusy || !rite || !rite.amount || rite.used) return;
    const gain = rite.amount === 1 ? "1 Pact Slot" : `${rite.amount} Pact Slots`;
    if (!await ask("Ritual abschließen", `${rite.key}: Hast du das einminütige Ritual beendet?
${gain} zurückgewinnen und die Nutzung bis zur nächsten langen Rast verbrauchen?`)) return;
    setPactBusy(true);
    try {
      if (isDemo) patch(pactRecoveryPatch(c, rite));
      else if (ownerUid && user && id) {
        await claimPactRecovery(characterRef(ownerUid, id), user.uid, c.campaignId ?? null, rite);
      } else throw new Error("Öffne den Charakterbogen erneut.");
      showToast({ label: rite.key, detail: `${gain} zurückgewonnen` });
    } catch (e) {
      showToast({ label: "Pact Slots nicht erneuert", detail: (e as Error).message });
    } finally {
      setPactBusy(false);
    }
  };

  // Ticking a box marks a slot or use as spent; unticking gives it back.
  const toggleSlot = (key: string, index: number) => {
    if (pactBusy && key === "pact") return;
    const used = c.slotsUsed?.[key] ?? 0;
    const next = used + (index < used ? -1 : 1);
    // A correction in a stale tab must not undo recovery in another slot pool.
    if (isDemo || !ownerUid) patch({ slotsUsed: { ...c.slotsUsed, [key]: next } });
    else patch({ [`slotsUsed.${key}`]: next });
  };
  const toggleUse = (u: LimitedUse, index: number) => {
    if (pactBusy && u.key === rite?.key) return;
    const used = spentCount(u, usesUsed[u.key]);
    if (u.key === LARGE_FORM) {
      patchUses({ [LARGE_FORM]: used ? 0 : 1, [LARGE_ACTIVE]: 0 });
      return;
    }
    patchUses({ [u.key]: Math.max(0, Math.min(u.max, used + (index < used ? -1 : 1))) });
  };
  const spendUse = (u: LimitedUse) => {
    const used = spentCount(u, usesUsed[u.key]);
    if (used >= u.max) return;
    patchUses({ [u.key]: used + 1 });
    showToast({ label: `${u.name} genutzt`, detail: `${u.max - used - 1} von ${u.max} übrig` });
  };

  // Portrait: only the owner uploads (firestore.rules); the party list follows through the own ref.
  async function changePortrait(file: File | undefined, drop = false) {
    setMenuOpen(false);
    if (!user || !id || !ownSheet || (!file && !drop)) return;
    setPortraitBusy(true);
    try {
      const rev = drop ? 0 : await savePortrait(user.uid, id, file!);
      if (drop) await removePortrait(user.uid, id);
      if (c?.campaignId) await refreshOwnRef(c.campaignId, id, { portraitRev: rev }).catch(() => {});
      showToast({ label: drop ? "Porträt entfernt" : "Porträt gespeichert", detail: "" });
    } catch (e) {
      showToast({ label: "Porträt nicht gespeichert", detail: (e as Error).message });
    } finally {
      setPortraitBusy(false);
    }
  }

  async function remove() {
    setMenuOpen(false);
    if (!ownerUid || !await ask("Charakter löschen", `„${c!.name}“ wirklich löschen?`, true)) return;
    await removeCharacter(ownerUid, id!);
    navigate("/characters");
  }

  // ---- Spells ----
  const hbFor = (name: string) => homebrew.find((e) => e.name === name);
  const info = (name: string): SpellInfo | undefined => {
    const s = R.getSpell(name);
    if (s) return s;
    const e = hbFor(name);
    if (!e) return undefined;
    return {
      name: e.name, level: e.level ?? 1, school: e.school ?? "", castingTime: e.info["Zeitaufwand"] ?? "", range: e.info["Reichweite"] ?? "",
      components: e.info["Komponenten"] ?? "", duration: e.info["Dauer"] ?? "", concentration: /concentration/i.test(e.info["Dauer"] ?? ""),
      ritual: false, description: e.entriesText, homebrew: true,
    };
  };
  const levelOf = (name: string) => info(name)?.level ?? 1;
  const maxSpellLevel = R.spellSlots(sourceClass.className, sourceClass.level).reduce((m, r) => Math.max(m, r.spellLevel), 0);
  const isWizard = sourceClass.className === "Wizard";
  const prepTrack = sourceClass.className === "Wizard" || sourceClass.className === "Cleric" || sourceClass.className === "Druid"
    || (sourceClass.className === "Paladin" && (R.id === "5e-2024" || sourceClass.level >= 2))
    || (sourceClass.className === "Ranger" && R.id === "5e-2024")
    ? sourceClass.className : undefined;
  const savantSpells = hasEvocationSavant(sourceClass) ? Object.values(sourceClass.savantSpells ?? {}) : [];
  const spellbook = [...new Set([...spells, ...savantSpells])];
  // The legacy default still applies to ordinary entries, never to Savant additions.
  const prepared = (sourceClass.preparedSpells ?? spells.filter((s) => levelOf(s) > 0)).filter(s => !isWizard || spellbook.includes(s));
  const styleCantrips = warriorCantrips(R.id, sourceClass);
  const blessed = sourceClass.className === "Paladin";
  const castable = [...new Set([...spellbook.filter((s) => levelOf(s) === 0 || !isWizard || prepared.includes(s)), ...gains.prepared, ...loreSpells,
    ...styleCantrips, ...invocations.cantrips, ...invocations.rituals, ...(invocations.familiar ? ["Find Familiar"] : [])])];
  const pactOnly = (name: string) => legacyRules && invocations.rituals.includes(name) && !spells.includes(name);
  const chainCast = (name: string) => !legacyRules && invocations.familiar && name === "Find Familiar";
  const potent = (s: SpellInfo, feat: boolean) => !feat && castingPower && castable.includes(s.name)
    ? potentEffect(sourceClass, castingPower, s, mod(abil.wis), c.level) : undefined;
  const spellRange = (s: SpellInfo, feat: boolean) => feat ? s.range
    : potent(s, feat)?.range ?? invocations.range(s.name, s.range);
  const beams = 1 + Number(c.level >= 5) + Number(c.level >= 11) + Number(c.level >= 17);
  const powerNote = (name: string, feat: boolean) => {
    const spell = info(name);
    const effect = spell && potent(spell, feat);
    if (!effect || !spell) return "";
    if (!spell.damage) return spell.range !== effect.range ? "Potent Spellcasting" : "";
    const vitality = effect.tempHp ? ` · Nach Schaden: ${effect.tempHp} temporäre TP für dich oder eine Kreatur in 60 ft` : "";
    return `Potent Spellcasting · WEI ${fmtMod(effect.bonus)}${vitality}`;
  };
  const spellNote = (name: string, feat: boolean) => [
    powerNote(name, feat),
    name === "Eldritch Blast" && beams > 1 ? beams + " Strahlen · einzeln würfeln" : "",
    !feat && invocations.repelling(name) ? "Repelling Blast" : "",
  ].filter(Boolean).join(" · ");
  const cantripMax = R.cantrips(sourceClass.className, sourceClass.level)
    + orderExtra(orderFor(R.id, sourceClass.className, sourceClass.features));
  const { count: prepMax, kind: spellCountKind } = R.spellCount(sourceClass.className, sourceClass.level, abil);
  const spellCountLabel = spellCountKind === "known" ? "Bekannt" : "Vorbereitet";
  const bookMax = 6 + 2 * (sourceClass.level - 1);
  const secrets = bardSecrets(R, sourceClass.className, sourceClass.level, abil, spells, levelOf);
  const cantripCount = secrets?.cantrips ?? spells.filter((s) => levelOf(s) === 0).length;
  const leveledCount = isWizard ? prepared.length : secrets?.known ?? spells.filter((s) => levelOf(s) > 0).length;
  const bookCount = spells.filter((s) => levelOf(s) > 0).length;
  const isCaster = !!spellClass?.caster || spells.length > 0 || !!originList || origins.length > 0;
  // Spell picker: during a pending level-up it works on the draft (new level, draft spell list).
  const pLevel = lvlDraft?.level ?? classLevel;
  const pGains = subclassSpellBenefits(R, c.className, pLevel, lvlDraft?.subclass ?? c.subclass, c.landTerrain, c.landBonusCantrip, spores?.spores);
  const pSpells = (lvlDraft?.spells ?? spells).filter((s) => !pGains.fixed.has(s));
  const pPrepared = lvlDraft ? (lvlDraft.preparedSpells ?? pSpells.filter((s) => levelOf(s) > 0)) : prepared;
  const pMaxSpellLevel = lvlDraft ? R.spellSlots(c.className, pLevel).reduce((m, r) => Math.max(m, r.spellLevel), 0) : maxSpellLevel;
  const pCantripMax = R.cantrips(c.className, pLevel) + orderExtra(orderFor(R.id, c.className, features));
  const pPrepMax = R.spellCount(c.className, pLevel, abil).count;
  const pBookMax = 6 + 2 * (pLevel - 1);
  const pSecrets = lvlDraft ? bardSecrets(R, c.className, pLevel, abil, pSpells, levelOf) : starterCasting ? secrets : undefined;
  const pCantripCount = pSecrets?.cantrips ?? pSpells.filter((s) => levelOf(s) === 0).length;
  const pBookCount = pSpells.filter((s) => levelOf(s) > 0).length;
  const pLeveledCount = isWizard ? pPrepared.length : pSecrets?.known ?? pBookCount;
  // Adding/removing spells outside a level-up is locked for players in a DM-controlled campaign.
  const spellsLocked = editLocked && !lvlDraft;
  const spellPickFull = (name: string, level: number) => pSecrets ? !pSecrets.allows(name, level)
    : level === 0 ? pCantripCount >= pCantripMax
    : isWizard ? pBookCount >= pBookMax : pLeveledCount >= pPrepMax;

  const free = (r: SlotRow) => r.total - (c.slotsUsed?.[r.key] ?? 0);
  const slotOptions = (name: string) => {
    const l = Math.max(1, levelOf(name));
    return slots.filter((r) => r.spellLevel >= l && free(r) > 0);
  };
  const channel = clericChannel(c);
  const channelId = ownerUid + "/" + id;
  const surge = fighterAction(c, "Action Surge");
  const reroll = saveFor?.id === channelId ? fighterAction(saveFor.sheet, "Indomitable") : undefined;
  const saveEffect = R.exhaustionD20("save", exhaustion);
  const saveBonus = (a: Ability) => mod(abil[a]) + (saves.includes(a) ? prof : 0) + sum(itemBonus.save(a));
  const performFighterAction = async (ability?: Ability) => {
    const key: FighterAction = ability ? "Indomitable" : "Action Surge";
    const source = ability ? saveFor?.sheet : c;
    const pool = ability ? reroll : surge;
    if (!source || !pool || pool.used >= pool.max || recoveryBusy.current || !canEdit) return;
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    setCastError("");
    try {
      if (isDemo) patch(fighterActionPatch(c, key));
      else if (ownerUid) await claimFighterAction(characterRef(ownerUid, id), source, key);
      else throw new Error("Charakter noch nicht geladen.");
    } catch (e) {
      const message = (e as Error).message || "Nutzung nicht verfügbar.";
      if (ability) setCastError(message);
      else showToast({ label: "Action Surge nicht eingesetzt", detail: message });
      return;
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
    if (ability) {
      setSaveFor(undefined);
      // The shared d20 helper applies exhaustion once and logs the new save.
      d20("Indomitable · " + rollLabel.save(ability), saveBonus(ability) + pool.bonus, "save");
    } else {
      showToast({ label: key, detail: pool.old ? "Eine zusätzliche Aktion in diesem Zug" : "Eine zusätzliche Aktion · keine Magic-Aktion" });
    }
  };
  const wind = secondWind(c);
  const shift = wind?.shift ? "Tactical Shift · bis zu " + halfSpeed
    + " ft. ohne Gelegenheitsangriffe" : "";
  const mind = mindFor?.id === channelId ? secondWind(mindFor.sheet) : undefined;
  const mindNeeded = mindGap === "" ? undefined : Number(mindGap);
  const invalidMind = mindNeeded !== undefined && (!Number.isSafeInteger(mindNeeded) || mindNeeded < 1);
  const applyWind = async (heal: boolean) => {
    const pool = heal ? wind : mind;
    const source = heal ? c : mindFor?.sheet;
    if (!pool || !source || !canEdit || recoveryBusy.current || pool.used >= pool.max
      || (!heal && (!pool.mind || invalidMind))) return;
    const result = rollDice(heal ? "1d10+" + pool.level : "1d10");
    const rolled = result.rolls[0].value;
    const choice: WindChoice = heal ? { kind: "heal", rolled } : { kind: "mind", rolled, needed: mindNeeded };
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    setCastError("");
    try {
      if (isDemo) patch(windPatch(c, choice));
      else if (ownerUid) await claimWind(characterRef(ownerUid, id), source, choice);
      else throw new Error("Charakter noch nicht geladen.");
    } catch (e) {
      const message = (e as Error).message || "Second Wind nicht verfügbar.";
      if (heal) showToast({ label: "Second Wind nicht eingesetzt", detail: message });
      else setCastError(message);
      return;
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
    setMindFor(undefined);
    const label = heal ? WIND_KEY : "Tactical Mind";
    const detail = heal ? [result.expression + " · Wurf: " + rolled, shift].filter(Boolean).join(" · ")
      : mindNeeded === undefined ? "Bei Misserfolg Nutzung am Zähler zurückgeben"
      : rolled < mindNeeded ? "Weiterhin misslungen · Nutzung behalten" : "Erfolg · Nutzung verbraucht";
    announce(result, label, heal ? "hp" : "other");
    rollToast({ label, detail, total: result.total, kind: heal ? "heal" : undefined });
  };
  const tempOffer = pendingTempOffer?.id === channelId ? pendingTempOffer : undefined;
  const openingForm = formFor?.id === channelId ? formFor : undefined;
  const changeForm = async (start: boolean) => {
    if (!canEdit || recoveryBusy.current || (start && (!openingForm?.room || castError))) return;
    const source = start && openingForm ? openingForm.sheet : c;
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    try {
      if (isDemo) patch(largeFormPatch(source, start));
      else if (ownerUid) await claimLargeForm(characterRef(ownerUid, id), source, start);
      else throw new Error("Charakter noch nicht geladen.");
      setFormFor(undefined);
    } catch (e) {
      const detail = (e as Error).message || "Large Form nicht verfügbar.";
      if (start) setCastError(detail);
      else showToast({ label: LARGE_FORM, detail });
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
  };
  const giant = giantAncestry(c);
  const boon = giantFor?.id === channelId ? giantAncestry(giantFor.sheet) : undefined;
  const giantHit = boon?.choice.id === "Fire" || boon?.choice.id === "Frost";
  const giantDice = giantHit && giantFor?.critical && boon.expression
    ? criticalDamageExpression(boon.expression) : boon?.expression;
  const applyGiant = async () => {
    if (!canEdit || !giantFor || !boon?.available || recoveryBusy.current || castError) return;
    const roll = giantDice ? rollDice(giantDice) : undefined;
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    try {
      if (isDemo) patch(giantPatch(giantFor.sheet));
      else if (ownerUid) await claimGiant(characterRef(ownerUid, id), giantFor.sheet);
      else throw new Error("Charakter noch nicht geladen.");
      setGiantFor(undefined);
    } catch (e) {
      setCastError((e as Error).message || "Giant Ancestry nicht verfügbar.");
      return;
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
    const label = boon.choice.name + (giantFor.critical ? " · Kritischer Treffer" : "");
    if (roll) {
      const stone = boon.choice.id === "Stone";
      const total = Math.max(0, roll.total);
      const effect = stone ? "Schadensreduktion" : boon.choice.id === "Fire" ? "Fire" : boon.choice.id === "Frost" ? "Cold" : "Thunder";
      announce({ ...roll, total }, label + " · " + effect, stone ? "other" : "damage");
      rollToast({ label, total, detail: roll.expression + " · " + effect });
    } else showToast({ label, detail: boon.choice.detail });
  };
  const rush = adrenalineRush(c);
  const rushSource = rushFor?.id === channelId ? rushFor.sheet : undefined;
  const openingRush = rushSource && adrenalineRush(rushSource);
  const dash = rushSource ? R.exhaustionSpeed(rushSource.speed, rushSource.exhaustion ?? 0) : 0;
  const applyRush = async (choice: "keep" | "replace") => {
    if (!canEdit || !rushSource || !openingRush?.available || recoveryBusy.current || castError) return;
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    try {
      if (isDemo) patch(adrenalinePatch(rushSource, choice));
      else if (ownerUid) await claimAdrenaline(characterRef(ownerUid, id), rushSource, choice);
      else throw new Error("Charakter noch nicht geladen.");
      setRushFor(undefined);
      const hp = choice === "keep" ? rushSource.tempHp : openingRush.max;
      showToast({ label: ADRENALINE_KEY, detail: "Dash · +" + dash + " ft · " + hp + " temp. HP" });
    } catch (e) {
      setCastError((e as Error).message || "Adrenaline Rush nicht verfügbar.");
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
  };
  const endurance = tireless(c);
  const rollTireless = async () => {
    if (!canEdit || !endurance?.available || recoveryBusy.current || tempOffer) return;
    const roll = rollDice("1d8" + fmtMod(endurance.wis));
    const face = roll.rolls[0].value;
    const total = Math.max(1, roll.total);
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    setCastError("");
    try {
      if (isDemo) patch(tirelessPatch(c, face));
      else if (ownerUid) await claimTireless(characterRef(ownerUid, id), c, face);
      else throw new Error("Charakter noch nicht geladen.");
    } catch (e) {
      showToast({ label: "Tireless nicht eingesetzt", detail: (e as Error).message });
      return;
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
    announce({ ...roll, total }, "Tireless", "hp");
    // Rolling consumes the use. Declining a replacement never refunds it.
    if (c.tempHp > 0) setTempOffer({ id: channelId, sheet: c, face, total });
    else rollToast({ label: "Tireless", total, detail: roll.expression + " · Temporäre HP erhalten" });
  };
  const replaceTireless = async () => {
    if (!canEdit || !tempOffer || recoveryBusy.current || castError) return;
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    try {
      if (isDemo) patch({ tempHp: tempOffer.total });
      else if (ownerUid) await claimTirelessReplacement(characterRef(ownerUid, id), tempOffer.sheet, tempOffer.face);
      else throw new Error("Charakter noch nicht geladen.");
      setTempOffer(undefined);
      showToast({ label: "Tireless", total: tempOffer.total, detail: "Temporäre HP ersetzt" });
    } catch (e) {
      setCastError((e as Error).message || "Temporäre HP konnten nicht ersetzt werden.");
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
  };
  const body = wholeness(c);
  const bodyHeal = !body ? "" : body.old ? 3 * body.level + " HP" : "1d" + body.die + fmtMod(body.wis);
  const healBody = async () => {
    if (!canEdit || !body?.available || recoveryBusy.current) return;
    const roll = body.old ? undefined : rollDice(bodyHeal);
    const face = roll?.rolls[0].value;
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    try {
      const changes = wholenessPatch(c, face);
      if (isDemo) patch(changes);
      else if (ownerUid) await claimWholeness(characterRef(ownerUid, id), c, face);
      else throw new Error("Charakter noch nicht geladen.");
      const total = roll ? Math.max(1, roll.total) : 3 * body.level;
      const toast = { label: WHOLENESS_KEY, kind: "heal" as const, total,
        detail: (roll ? roll.expression + " · " : "") + "+" + (changes.currentHp - c.currentHp) + " HP · "
          + (body.max - body.used - 1) + "/" + body.max + " übrig" };
      if (roll) {
        announce({ ...roll, total }, WHOLENESS_KEY, "hp");
        rollToast(toast);
      } else showToast(toast);
    } catch (e) {
      showToast({ label: WHOLENESS_KEY + " nicht eingesetzt", detail: (e as Error).message || "Heilung nicht verfügbar." });
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
  };
  const rage = barbarianRage(c);
  const openingRage = rageFor?.id === channelId ? barbarianRage(rageFor.sheet) : undefined;
  const openRage = (choice: RageChoice, total?: number) => {
    if (!canEdit || recoveryBusy.current || !(choice === "start" ? rage?.available : rage?.recover)) return;
    setCastError("");
    setRageFor({ id: channelId, sheet: c, choice, initiative: total });
  };
  const applyRage = async () => {
    if (!canEdit || !openingRage || !rageFor || recoveryBusy.current || castError) return;
    const { sheet: source, choice } = rageFor;
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    try {
      if (isDemo) patch(ragePatch(source, choice));
      else if (ownerUid) await claimRage(characterRef(ownerUid, id), source, choice);
      else throw new Error("Charakter noch nicht geladen.");
      setRageFor(undefined);
      showToast(choice === "recover"
        ? { label: "Persistent Rage", detail: "Alle Rage-Nutzungen zurückgewonnen" }
        : { label: "Rage begonnen", detail: (source.concentration ? "Konzentration beendet · " : "") + "Dauer am Tisch verfolgen" });
    } catch (e) {
      setCastError((e as Error).message || "Rage nicht verfügbar.");
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
  };
  const rageButton = (recover: boolean) => canEdit && <button className="sh-mini"
    aria-label={recover ? "Persistent Rage einsetzen" : "Rage einsetzen"}
    disabled={claimingRecovery || !(recover ? rage?.recover : rage?.available)}
    onClick={() => openRage(recover ? "recover" : "start")}>{recover ? "Initiative" : "Einsetzen"}</button>;
  const monk = monkInitiative(c);
  const openingMonk = monkFor?.id === channelId ? monkInitiative(monkFor.sheet) : undefined;
  const openMonk = (total?: number) => {
    if (!canEdit || !monk || recoveryBusy.current) return;
    setCastError("");
    setMonkFor({ id: channelId, sheet: c, initiative: total });
  };
  const rollInitiative = () => {
    const total = d20(rollLabel.initiative(), initiative, "initiative", { advantage: champion.initiativeAdvantage || (rage?.level ?? 0) >= 7 });
    if (monk?.metabolism || monk?.perfect || rage?.recover) afterRollShown(() => {
      if (monk?.metabolism || monk?.perfect) openMonk(total);
      if (rage?.recover) openRage("recover", total);
    });
  };
  const applyMonk = async (kind: MonkChoice["kind"]) => {
    const pool = openingMonk;
    if (!canEdit || !pool || !monkFor || recoveryBusy.current || castError
      || !(kind === "perfect" ? pool.perfect : pool.metabolism)) return;
    const source = monkFor.sheet;
    const result = kind === "metabolism" ? rollDice("1d" + pool.die + "+" + pool.level) : undefined;
    const choice: MonkChoice = result ? { kind: "metabolism", rolled: result.rolls[0].value } : { kind: "perfect" };
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    try {
      const changes = monkPatch(source, choice);
      if (isDemo) patch(changes);
      else if (ownerUid) await claimMonk(characterRef(ownerUid, id), source, choice);
      else throw new Error("Charakter noch nicht geladen.");
      // Keep the initiative snapshot, including only our own committed Monk changes.
      setRageFor(prev => prev?.id === channelId && prev.sheet === source
        ? { ...prev, sheet: { ...source, ...changes } } : prev);
      setMonkFor(undefined);
      if (result) {
        const healed = (changes.currentHp ?? source.currentHp) - source.currentHp;
        const label = METABOLISM_KEY;
        announce(result, label, "hp");
        rollToast({ label, kind: "heal", total: result.total,
          detail: result.expression + " · +" + healed + " HP · " + monkGain(pool.spent, false) });
      } else {
        showToast({ label: pool.old ? "Perfect Self" : "Perfect Focus", detail: monkGain(pool.perfect, pool.old) });
      }
    } catch (e) {
      setCastError((e as Error).message || "Erholung nicht verfügbar.");
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
  };
  const inspiration = bardFor?.id === channelId ? bardicInspiration(bardFor.sheet) : undefined;
  const needed = peerlessGap === "" ? undefined : Number(peerlessGap);
  const invalidGap = needed !== undefined && (!Number.isSafeInteger(needed) || needed < 1);
  const applyInspiration = async (action: Exclude<BardicChoice, { kind: "peerless" }> | { kind: "peerless" }) => {
    if (!inspiration || !bardFor || !canEdit || recoveryBusy.current) return;
    if (action.kind === "peerless" && invalidGap) return;
    // Keep retries deterministic and reveal the die only after the live claim succeeds.
    const die = action.kind === "peerless" || action.kind === "cutting" ? rollDice("1d" + inspiration.die) : undefined;
    const choice: BardicChoice = action.kind === "peerless" ? { kind: "peerless", rolled: die!.total, needed } : action;
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    setCastError("");
    try {
      if (isDemo) patch(bardicPatch(c, choice));
      else if (ownerUid) await claimBardic(characterRef(ownerUid, id), bardFor.sheet, choice);
      else throw new Error("Charakter noch nicht geladen.");
    } catch (e) {
      setCastError((e as Error).message || "Bardic Inspiration nicht verfügbar.");
      return;
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
    setBardFor(undefined);
    if (die) {
      const cutting = choice.kind === "cutting";
      const label = cutting ? "Cutting Words · abziehen" : "Peerless Skill · addieren";
      const detail = cutting ? "Vom Wurf des Ziels abziehen" : inspiration.old ? "Zum Attributswurf addieren"
        : keepsPeerless(inspiration, choice) ? "Weiterhin misslungen · Nutzung behalten"
        : needed === undefined ? "Bei Misserfolg Nutzung am Zähler zurückgeben" : "Erfolg · Nutzung verbraucht";
      announce(die, label, "other");
      rollToast({ label, detail, total: cutting ? -die.total : die.total });
      return;
    }
    const gain = choice.kind === "initiative" ? inspiration.superior : 1;
    showToast(choice.kind === "give"
      ? { label: BARDIC_KEY, detail: "d" + inspiration.die + " verliehen · " + (inspiration.old ? "10 Minuten" : "1 Stunde") }
      : { label: choice.kind === "initiative" ? "Superior Inspiration" : "Font of Inspiration",
        detail: "+" + gain + " · " + (inspiration.max - inspiration.used + gain) + "/" + inspiration.max + " verfügbar" });
  };
  const hands = handsFor?.id === channelId ? layOnHands(handsFor.sheet) : undefined;
  const applyHands = async (choice: HandsChoice) => {
    if (!hands || !handsFor || !canEdit || recoveryBusy.current) return;
    const cost = handsCost(hands, choice);
    if (!cost) return;
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    setCastError("");
    try {
      if (isDemo) patch(handsPatch(c, choice));
      else if (ownerUid) await claimHands(characterRef(ownerUid, id), handsFor.sheet, choice);
      else throw new Error("Charakter noch nicht geladen.");
    } catch (e) {
      setCastError((e as Error).message || "Lay on Hands nicht verfügbar.");
      return;
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
    setHandsFor(undefined);
    const effects = [
      choice.heal && (choice.self ? "+" + choice.heal + " TP" : choice.heal + " TP am Ziel eintragen"),
      choice.diseases && "Krankheiten: " + choice.diseases,
      choice.poisons && "Gifte: " + choice.poisons,
      ...choice.conditions,
      (hands.max - hands.used - cost) + " Punkte übrig",
    ].filter(Boolean);
    showToast({ label: "Lay on Hands", detail: effects.join(" · ") });
  };
  const invokeChannel = async (action: ChannelAction) => {
    if (!channel || !canEdit || recoveryBusy.current || channelFor !== channelId) return;
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    setCastError("");
    try {
      if (isDemo) patch(channelPatch(c, action));
      else if (ownerUid) await claimChannel(characterRef(ownerUid, id), c, action);
      else throw new Error("Charakter noch nicht geladen.");
    } catch (e) {
      setCastError((e as Error).message || "Channel Divinity nicht verfügbar.");
      return;
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
    setChannelFor(undefined);
    const { roll, ...toast } = channelResult(channel, action);
    if (roll) {
      announce(roll, toast.label, toast.kind === "heal" ? "hp" : "damage");
      rollToast(toast);
    } else showToast(toast);
  };
  const resurgence = wildResurgence(c);
  const exchangeShape = async (choice: string) => {
    if (!resurgence || !canEdit || recoveryBusy.current || resurgenceFor !== id) return;
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    setCastError("");
    try {
      if (isDemo || !ownerUid) patch(resurgencePatch(c, choice));
      else await claimResurgence(characterRef(ownerUid, id), c, choice);
      setResurgenceFor(undefined);
      showToast({ label: "Wild Resurgence", detail: choice === "gain"
        ? "1 Wild Shape verbraucht · +1 Slot Grad 1 bis zur Langen Rast"
        : (choice === "pact" ? "Pact Slot" : "Slot Grad " + choice) + " verbraucht · +1 Wild Shape" });
    } catch (e) {
      setCastError((e as Error).message || "Tausch fehlgeschlagen.");
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
  };
  // A distinct action, never a prepared spell, Chain cast or ritual.
  const companion = wildCompanion(c);
  const summonCompanion = async (row?: SlotRow) => {
    if (!companion || !canEdit || recoveryBusy.current || companionFor !== id
      || (row ? free(row) <= 0 : companion.remaining <= 0)) return;
    const spell = "Find Familiar";
    const recall = row && canRecall(R, c, row.spellLevel) ? rollDice("1d4") : undefined;
    const saved = !!(row && recall && !recallCost(row.spellLevel, recall.total));
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    setCastError("");
    try {
      if (isDemo || !ownerUid) {
        const changes: Partial<Sheet> = { spellCasts: { ...spellCasts, [spell]: (spellCasts[spell] ?? 0) + 1 } };
        if (!row) changes.usesUsed = { ...usesUsed, "Wild Shape": companion.used + 1 };
        else if (!saved) changes.slotsUsed = { ...c.slotsUsed, [row.key]: (c.slotsUsed?.[row.key] ?? 0) + 1 };
        patch(changes);
      } else {
        await claimWildCompanion(characterRef(ownerUid, id), c, row, recall?.total);
      }
    } catch (e) {
      setCastError((e as Error).message || "Wild Companion konnte nicht gespeichert werden.");
      return;
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
    const cost = row ? (row.key === "pact" ? "Pact · " : "") + "Grad " + row.spellLevel : "Wild Shape";
    const level = "Wild Companion · " + cost + (recall ? " · 1d4: " + recall.total + (saved ? " · Slot behalten" : " · Slot verbraucht") : "");
    setRecallResult(recall ? { id, text: spell + " · " + level } : undefined);
    if (recall) announce(recall, RECALL + " · " + spell, "spell");
    (recall ? rollToast : showToast)({ label: spell + " · Fey", kind: "cast", detail: level });
    setCastLog(log => [{ key: Date.now(), spell, level,
      time: new Date().toLocaleTimeString("de-AT", { hour: "2-digit", minute: "2-digit" }) }, ...log].slice(0, 50));
    setCompanionFor(undefined);
  };
  const mayRecoverCast = (name: string) => hasCircleCast && gains.temporary.has(name)
    && levelOf(name) > 0 && !usesUsed[LAND_RECOVERY];
  const classGrants = grantedCasts(c);
  const grantForSpell = (name: string, source: SpellSource) => source === "class" && gains.fixed.has(name)
    ? classGrants.find(g => g.className === sourceClass.className && g.spell === name) : undefined;
  const patronGrant = (name: string, source: SpellSource) => source === "class" && name === PATRON_SPELL
    && sourceClass.className === "Warlock" && gains.fixed.has(name);
  const mayContactPatron = (name: string, source: SpellSource) => patronGrant(name, source)
    && (usesUsed[CONTACT_PATRON] ?? 0) === 0;
  const mayInitiateCast = (name: string, source: SpellSource) => {
    const grant = grantFor(source);
    return grant?.picks.spell === name && !usesUsed[grant.key];
  };
  const mayCastArcanum = (name: string) => canEdit && !claimingRecovery && arcanumSpells.includes(name)
    && (usesUsed[arcanumKey(levelOf(name))] ?? 0) === 0;
  /** Spends the selected resource, counts the cast and handles Concentration. */
  const castWith = async (name: string, row?: SlotRow, source: SpellSource = "class", spend?: "recovery" | "initiate" | "patron" | "grant") => {
    const feat = isInitiate(source);
    const mystic = source === "arcanum";
    if (!canEdit || recoveryBusy.current) return;
    const grant = spend === "grant" ? grantForSpell(name, source) : undefined;
    if (spend === "grant" && (row || !grant?.remaining)) return;
    if (mystic && (row || spend || !mayCastArcanum(name))) return;
    if ((!mystic && !(feat ? grantFor(source)?.spells ?? [] : castable).includes(name))
      || (spend === "patron" && (row || !mayContactPatron(name, source)))
      || (spend === "recovery" && (feat || !mayRecoverCast(name)))
      || (spend === "initiate" && (!feat || !mayInitiateCast(name, source)))) return;
    if (row && ((!feat && pactOnly(name)) || free(row) <= 0)) return;
    // Roll once per action, outside the retryable transaction. Match the
    // expended slot, not the spell's base grade (also when upcasting).
    const recall = row && canRecall(R, c, row.spellLevel) ? rollDice("1d4") : undefined;
    const saved = !!(row && recall && !recallCost(row.spellLevel, recall.total));
    const freeCast = grant ? grant.name : mystic ? arcanumKey(levelOf(name)) : spend === "patron" ? CONTACT_PATRON : spend === "recovery" ? "Natural Recovery" : spend === "initiate" ? grantFor(source)?.key : undefined;
    const s = info(name);
    const lvl = s?.level ?? 1;
    const p: Partial<Sheet> = {};
    if (row && !saved) p.slotsUsed = { ...(c.slotsUsed ?? {}), [row.key]: (c.slotsUsed?.[row.key] ?? 0) + 1 };
    if (s?.concentration) p.concentration = name;
    let previousConcentration = conc;
    if (isDemo || !ownerUid) {
      p.spellCasts = { ...spellCasts, [name]: (spellCasts[name] ?? 0) + 1 };
      if (grant) p.usesUsed = { ...usesUsed, [grant.key]: grant.used + 1 };
      else if (freeCast) p.usesUsed = { ...usesUsed, [spend === "recovery" ? LAND_RECOVERY : freeCast]: 1 };
      patch(p);
    } else if (row && (recall || hasPact(c) || companion)) {
      // A regular spell must not overwrite a concurrent Wild Companion or Pact slot payment.
      recoveryBusy.current = true;
      setClaimingRecovery(true);
      setCastError("");
      try {
        const ref = characterRef(ownerUid, id);
        previousConcentration = await runTransaction(ref.firestore, async tx => {
          const current = (await tx.get(ref)).data() as Sheet | undefined;
          if (!current || !sameCastingSource(c, current) || (recall && !canRecall(R, current, row.spellLevel))) throw new Error("Charakter geändert. Bitte erneut versuchen.");
          const slot = sheetClasses(current, R).slots.find(slot => slot.key === row.key && slot.spellLevel === row.spellLevel);
          const used = current.slotsUsed?.[row.key] ?? 0;
          if (!slot || used >= slot.total || used < 0 || !Number.isInteger(used)) throw new Error("Dieser Slot ist nicht mehr verfügbar.");
          tx.update(ref, new FieldPath("spellCasts", name), increment(1), "updatedAt", Date.now(),
            ...(!saved ? [new FieldPath("slotsUsed", row.key), used + 1] : []),
            ...(s?.concentration ? ["concentration", name] : []));
          return current.concentration ?? "";
        });
      } catch (e) {
        const message = (e as Error).message || "Zauber konnte nicht gespeichert werden.";
        if (castFor) setCastError(message);
        else showToast({ label: recall ? RECALL : name, detail: message });
        return;
      } finally {
        recoveryBusy.current = false;
        setClaimingRecovery(false);
      }
    } else if (freeCast) {
      recoveryBusy.current = true;
      setClaimingRecovery(true);
      setCastError("");
      try {
        const ref = characterRef(ownerUid, id);
        previousConcentration = (grant ? await claimGrantedCast(ref, c, grant.className, name)
          : mystic ? await claimArcanum(ref, c, R, name) : spend === "patron"
          ? await claimContactPatron(ref, c) : spend === "recovery"
          ? await claimNaturalRecovery(ref, name, lvl, !!s?.concentration)
          : await claimMagicInitiate(ref, name, !!s?.concentration, isInitiate(source) ? source : "feat")) ?? "";
      } catch (e) {
        const message = (e as Error).message || `${freeCast} konnte nicht gespeichert werden.`;
        if (mystic) showToast({ label: freeCast, detail: message });
        else setCastError(message);
        return;
      } finally {
        recoveryBusy.current = false;
        setClaimingRecovery(false);
      }
    } else {
      // Keep general casting client-adjudicated, but don't overwrite a concurrent cast count.
      void updateDoc(characterRef(ownerUid, id), new FieldPath("spellCasts", name), increment(1),
        "updatedAt", Date.now(), ...Object.entries(p).flat()).catch((e: Error) => setError(e.message));
    }
    const recallText = recall && row
      ? name + " · Grad " + row.spellLevel + " · 1d4: " + recall.total + (saved ? " · Slot behalten" : " · Slot verbraucht")
      : undefined;
    setRecallResult(recallText ? { id, text: recallText } : undefined);
    if (recall) announce(recall, RECALL + " · " + name, "spell");
    const note = s?.concentration && previousConcentration && previousConcentration !== name
      ? ` · Konzentration auf ${previousConcentration} endet` : "";
    const viaChain = !feat && !row && chainCast(name);
    const label = viaChain ? "Find Familiar · Pact of the Chain (Magic Action)" : lvl === 0 ? `${name} gewirkt (Cantrip)` : row ? `${name} gewirkt (Grad ${row.spellLevel})` : freeCast ? `${name} gewirkt (${freeCast})` : `${name} als Ritual gewirkt`;
    (recall ? rollToast : showToast)({ label: feat && !freeCast ? `${label} · Magic Initiate` : label, kind: "cast", detail: spend === "patron" ? "Patron kontaktiert · Rettungswurf automatisch bestanden" : recallText ? recallText + note : `${viaChain ? "Magic Action" : s?.castingTime ?? ""}${s?.range ? ` · ${spellRange(s, feat)}` : ""}${note}` });
    setCastLog((log) => [{ key: Date.now(), spell: name, level: recallText ? recallText.slice(name.length + 3) : lvl === 0 ? "Cantrip" : row ? `Grad ${row.spellLevel}` : viaChain ? "Pact of the Chain" : freeCast ?? "Ritual",
      time: new Date().toLocaleTimeString("de-AT", { hour: "2-digit", minute: "2-digit" }) }, ...log].slice(0, 50));
    setCastFor(undefined);
  };
  const cast = (name: string, source: SpellSource = "class") => {
    if (!canEdit) return;
    const s = info(name);
    const feat = isInitiate(source);
    if ((s?.level ?? 1) === 0 || (!feat && chainCast(name))) { void castWith(name, undefined, source); return; }
    const opts = slotOptions(name);
    const freeCast = feat ? mayInitiateCast(name, source) : mayRecoverCast(name) || mayContactPatron(name, source) || !!grantForSpell(name, source)?.remaining;
    if (opts.length === 1 && !s?.ritual && !freeCast) { void castWith(name, opts[0], source); return; }
    if (opts.length || s?.ritual || freeCast) { setCastError(""); setCastSource(source); setCastFor(name); }
  };
  const canCast = (name: string, source: SpellSource = "class") => canEdit && (levelOf(name) === 0 || slotOptions(name).length > 0
    || !!info(name)?.ritual || (isInitiate(source) ? mayInitiateCast(name, source) : mayRecoverCast(name) || mayContactPatron(name, source) || !!grantForSpell(name, source)?.remaining));

  const damageExpr = (s: SpellInfo, feat: boolean) => {
    const m = /^(\d+)d(\d+)/.exec(s.damage ?? "");
    if (!m) return undefined;
    const n = Number(m[1]) * (s.level === 0 && s.name !== "Eldritch Blast" ? beams : 1);
    const bonus = potent(s, feat)?.bonus ?? (!feat && s.level === 0 ? invocations.bonus(s.name, mod(abil.cha)) : 0);
    return n + "d" + m[2] + (bonus ? fmtMod(bonus) : "");
  };

  // Spell picker (class list up to the highest castable level, plus homebrew if allowed).
  const togglePick = (name: string, lvl: number) => {
    const has = pSpells.includes(name);
    if (savantSpells.includes(name) || pGains.fixed.has(name) || (!has && (pGains.prepared.has(name) || loreSpells.includes(name)))) return;
    if (!has && spellPickFull(name, lvl)) return;
    const next: Partial<Sheet> = has
      ? { spells: pSpells.filter((x) => x !== name), ...(isWizard ? { preparedSpells: pPrepared.filter((x) => x !== name) } : {}) }
      : { spells: [...pSpells, name] };
    if (c.className === "Warlock" && next.spells) {
      const current = invocationDraft(features);
      const issue = (list: string[]) => invocationProblem({ rules: R, level: classLevel, spells: list, previous: features }, current);
      if (!issue(pSpells) && issue(next.spells)) {
        showToast({ label: "Eldritch Invocations", detail: "Diese Änderung widerspricht deinem Pakt. Passe zuerst die Auswahl im Aufstieg oder Editor an." });
        return;
      }
    }
    if (lvlDraft) { setLvlDraft({ ...lvlDraft, ...next }); return; }
    if (spellsLocked) return;
    patch(next);
  };
  const togglePrepared = (name: string) => {
    if (!pPrepared.includes(name) && pPrepared.length >= pPrepMax) return;
    const next = { preparedSpells: pPrepared.includes(name) ? pPrepared.filter((x) => x !== name) : [...pPrepared, name] };
    if (lvlDraft) setLvlDraft({ ...lvlDraft, ...next }); else patch(next);
  };

  // ---- Sections ----
  const abilityBoxes = (
    <section className="sh-abilities" aria-label="Attribute">
      {ABILITIES.map((a) => (
        <button key={a} className="sh-ability"
          title={[abilSources[a] ? `Basis ${c.abilities[a]} · ${abilSources[a]!.join(" · ")}` : "",
            champion.checkBonus(a, prof) ? `Attributswurf ${fmtMod(abilityMod(a))} · Remarkable Athlete` : "",
            checkItem ? `Gegenstände ${fmtMod(checkItem)} auf Attributswürfe` : ""].filter(Boolean).join("\n") || undefined}
          onClick={() => d20(rollLabel.check(a), abilityMod(a), "ability", { advantage: a === "str" && form?.active })}>
          <span className="sh-ability-name">{desk ? ABILITY_NAMES[a] : ABBR[a]}</span>
          <strong className="sh-ability-mod">{fmtMod(mod(abil[a]))}</strong>
          <span className={`sh-ability-score ${abilSources[a] ? "item" : ""}`}>{abil[a]}</span>
        </button>
      ))}
    </section>
  );

  const savesSenses = (
    <section className="card sh-block">
      <h3 className="sh-block-title">Saving Throws</h3>
      <div className="sh-saves">
        {ABILITIES.map((a) => {
          const on = saves.includes(a);
          const fromItems = itemBonus.save(a);
          const bonus = saveBonus(a);
          return (
            <button key={a} className="sh-row" onClick={() => d20(rollLabel.save(a), bonus, "save")}
              title={fromItems.length ? fromItems.map((s) => `${s.label} ${fmtMod(s.value)}`).join(" · ") : undefined}>
              <span className={`sh-dot ${on ? "on" : ""}`} aria-label={on ? "geübt" : "nicht geübt"} />
              <span className="sh-row-name">{ABBR[a]}</span>
              <strong className="sh-row-val">{fmtMod(bonus)}</strong>
            </button>
          );
        })}
      </div>
      <h3 className="sh-block-title">Senses</h3>
      <div className="sh-senses">
        <span>Passive Perception</span><strong>{10 + skillMod("Perception")}</strong>
        <span>Passive Insight</span><strong>{10 + skillMod("Insight")}</strong>
        <span>Passive Investigation</span><strong>{10 + skillMod("Investigation")}</strong>
      </div>
    </section>
  );

  const skillsBlock = (
    <section className={`card sh-collapse ${skillsOpen ? "open" : ""}`}>
      <button className="sh-collapse-head" aria-expanded={skillsOpen} onClick={() => setSkillsOpen((o) => !o)}>
        <span>Skills</span><span className="sh-caret" aria-hidden>▾</span>
      </button>
      <div className="sh-collapse-body">
        {Object.keys(SKILLS).map((s) => {
          const exp = expertise.includes(s);
          const on = exp || skillProfs.includes(s);
          return (
            <button key={s} className="sh-row" onClick={() => d20(rollLabel.skill(s), skillMod(s), "skill", { advantage: (SKILLS[s] === "str" && form?.active) || (s === "Athletics" && champion.athleticsAdvantage) })}>
              <span className={`sh-dot ${exp ? "exp" : on ? "on" : ""}`} aria-label={exp ? "Expertise" : on ? "geübt" : "nicht geübt"} />
              <span className="sh-row-abbr">{ABBR[SKILLS[s]]}</span>
              <span className="sh-row-name">{s}</span>
              <strong className="sh-row-val">{fmtMod(skillMod(s))}</strong>
            </button>
          );
        })}
        {expertiseMax > 0 && (
          <div className="sh-expertise">
            <small className="muted">◆ Expertise {expertise.length}/{expertiseMax}</small>
            {editLocked && expertise.length < expertiseMax && (
              <small className="muted">🔒 Expertise legt in dieser Kampagne der DM fest.</small>
            )}
            {canEdit && !c.progression && !editLocked && expertise.length < expertiseMax && expertiseOptions.length > 0 && (
              <select value="" aria-label="Expertise wählen" onChange={(e) => patch({ expertise: [...expertise, e.target.value] })}>
                <option value="">+ Expertise wählen</option>
                {expertiseOptions.map((s) => <option key={s}>{s}</option>)}
              </select>
            )}
            {canEdit && !editLocked && expertise.map((s) => (
              <button key={s} className="sh-mini" aria-label={`Expertise ${s} entfernen`}
                onClick={() => patch({ expertise: expertise.filter((x) => x !== s) })}>{s} ×</button>
            ))}
          </div>
        )}
      </div>
    </section>
  );

  const HpTag = canEdit ? "button" : "div";
  const combatStats = (
    <section className="sh-stats" aria-label="Kampfwerte">
      <HpTag className="sh-hp" {...(canEdit ? { onClick: () => setSheet("hp") } : {})}
        aria-label={`Hit Points ${c.currentHp} von ${effectiveMaxHp}${canEdit ? ", tippen für Schaden oder Heilung" : ""}`}>
        <span className="sh-label">Hit Points</span>
        <span className="sh-hp-nums">
          <strong>{c.currentHp}</strong><span className="sh-hp-sep">/</span><span>{effectiveMaxHp}</span>
          {tempHp > 0 && <span className="sh-temp">+{tempHp} temp</span>}
        </span>
        <span className="sh-hp-bar"><span style={{ width: `${hpPct}%`, background: hpPct > 50 ? "var(--ok)" : hpPct > 20 ? "var(--gold)" : "var(--accent)" }} /></span>
        {canEdit && <span className="sh-hp-hint">Heilen / Schaden</span>}
        <span className="sh-hd">Hit Dice {diceLabel ?? `${c.level - hitDiceUsed}/${c.level} · d${hitDie}`}</span>
      </HpTag>
      {c.currentHp === 0 && (
        <div className="sh-death">
          <span className="sh-label">Death Saves</span>
          <div className="sh-death-row"><span>Erfolge</span>{[0, 1, 2].map((i) => <span key={i} className={`sh-box ok ${i < deathSaves.success ? "on" : ""}`} />)}</div>
          <div className="sh-death-row"><span>Fehlschläge</span>{[0, 1, 2].map((i) => <span key={i} className={`sh-box bad ${i < deathSaves.fail ? "on" : ""}`} />)}</div>
          {exhaustion >= 6 || deathSaves.fail >= 3 ? <strong>Gestorben</strong>
            : deathSaves.success >= 3 ? <strong>Stabilisiert</strong>
            : <>
              {survival.defy && <small>Defy Death · Vorteil · 18–20 auf dem Würfel: 1 HP zurück</small>}
              {R.exhaustionD20("deathsave", exhaustion).notes.map(note => <small key={note}>{note}</small>)}
              {canEdit && <button className="primary" disabled={claimingRecovery}
                onClick={() => void applySurvival("death")}>Death Save würfeln</button>}
            </>}
        </div>
      )}
      <div className="sh-stat sh-ac" title={`Ausrüstung: ${acBreakdown}`}>
        <span className="sh-shield"><strong>{c.ac}</strong></span>
        <span className="sh-label">Armor Class</span>
        {canEdit && equipmentAc !== c.ac && (
          <button className="sh-mini" title="Armor Class aus der Ausrüstung übernehmen" onClick={() => patch({ ac: equipmentAc })}>
            Ausr.: {equipmentAc}
          </button>
        )}
      </div>
      <button className="sh-stat" onClick={rollInitiative}>
        <strong className="sh-stat-val">{fmtMod(initiative)}</strong>
        <span className="sh-label">Initiative</span>
      </button>
      <div className="sh-stat">
        <strong className="sh-stat-val">{speed}<small>ft</small></strong>
        <span className="sh-label">Speed</span>
      </div>
      <div className="sh-stat">
        <strong className="sh-stat-val">{fmtMod(prof)}</strong>
        <span className="sh-label">Proficiency</span>
      </div>
    </section>
  );

  const boxes = (total: number, used: number, onToggle: (i: number) => void, label: string) => (
    <div className="sh-boxes">
      {Array.from({ length: total }, (_, i) => (
        <button key={i} className={`sh-box ${i < used ? "on" : ""}`} aria-pressed={i < used} disabled={!canEdit}
          aria-label={`${label} ${i + 1}${i < used ? " verbraucht" : " frei"}`} onClick={() => onToggle(i)} />
      ))}
    </div>
  );

  const attacks = equipment.flatMap<Omit<NonNullable<ReturnType<typeof legacyWeaponAttack>>, "ability"> & { key: string; ability?: string }>((item, i) => {
    if (legacyRules) {
      const a = legacyWeaponAttack(ce, item, martialArts);
      return a ? [{ ...a, key: `${item}-${i}` }] : [];
    }
    const w = parseWeapon(item);
    if (!w) return [];
    const { weapon, magic } = w;
    const label = w.key.replace(/\b\w/g, (ch) => ch.toUpperCase()) + (magic ? ` +${magic}` : "");
    return [{ key: `${item}-${i}`, ...revisedAttackFor(ce, weapon, { hit: magic, dmg: magic }, label) }];
  });
  const unarmed = legacyRules ? legacyUnarmedAttack(ce, martialArts) : { ability: undefined, hit: mod(abil.str) + prof, dmg: String(Math.max(1, 1 + mod(abil.str))) };
  const equippedAttacks = itemAttacks(R.id, ce, items, martialArts);

  const criticalOption = (label: string, type: string, damage: string | undefined, hands?: string): CriticalDamage[] => {
    const expression = damage && criticalDamageExpression(damage);
    return expression ? [{ label: rollLabel.damage(label, type) + " · Kritisch", expression, hands }] : [];
  };

  // Attack rows of equipped inventory weapons (magic bonus, extra and critical damage from item effects).
  const typeLabel = (a: ItemAttack) => [a.weapon.type, ...a.extra.map((e) => e.type)].filter((x, i, l) => x && l.indexOf(x) === i).join(" + ");
  const itemParts = (a: ItemAttack, dmg: string): DamagePart[] => [{ expr: dmg, type: a.weapon.type }, ...a.extra.map((e) => ({ expr: e.dice, type: e.type }))];
  const itemCrit = (a: ItemAttack, dmg: string | undefined, hands?: string): CriticalDamage[] => {
    if (!dmg) return [];
    const parts: DamagePart[] = [...itemParts(a, dmg).map((p) => ({ ...p, expr: criticalDamageExpression(p.expr) ?? p.expr })),
      ...a.crit.map((e) => ({ expr: e.dice, type: e.type }))];
    return [{ label: rollLabel.damage(hands ? `${a.label} (zweihändig)` : a.label, typeLabel(a)) + " · Kritisch",
      expression: parts.map((p) => p.expr).join("+"), hands, parts }];
  };
  // Weapon Mastery on an attack: only for a chosen weapon kind; Graze, Cleave and Topple get their numbers.
  const masteryRow = (a: ItemAttack) => {
    const prop = a.weaponId && activeMasteries.includes(a.weaponId) && isMasteryProperty(a.mastery) ? a.mastery : undefined;
    if (!prop) return null;
    const n = masteryNumbers(prop, attackAbilityMod(ce.abilities, a.weapon), prof, sum(a.dmgSources));
    const cleave = n.cleaveBonus !== undefined && a.weapon.dmg ? a.weapon.dmg + (n.cleaveBonus ? fmtMod(n.cleaveBonus) : "") : undefined;
    return (
      <div className="sh-attack-extra sh-mastery" data-testid={`mastery-${a.weaponId}`}>
        <span className="sh-mastery-tag" title={MASTERY_TEXT[prop].srd}>Mastery: {prop}</span>
        {n.graze !== undefined && (n.graze > 0
          ? <button onClick={() => rollParts(rollLabel.damage(`${a.label} · Graze`, a.weapon.type), [{ expr: String(n.graze), type: a.weapon.type }], 0)}>
            Graze (verfehlt): {n.graze} {a.weapon.type}</button>
          : <span className="muted">Graze: kein Schaden (Modifikator {fmtMod(n.graze)})</span>)}
        {cleave && <button onClick={() => rollParts(rollLabel.damage(`${a.label} · Cleave`, a.weapon.type), [{ expr: cleave, type: a.weapon.type }], 0)}>
          Cleave (2. Ziel): {cleave}</button>}
        {n.toppleDc !== undefined && <span>Topple: Constitution Save DC {n.toppleDc}, sonst Prone</span>}
        <span className="muted sh-mastery-hint">{MASTERY_TEXT[prop].hint}</span>
      </div>
    );
  };
  const itemAttackRow = (a: ItemAttack) => {
    const min = legacyRules ? 0 : 1;
    const sources = [...a.hitSources.map((s) => `Angriff: ${s.label} ${fmtMod(s.value)}`), ...a.dmgSources.map((s) => `Schaden: ${s.label} ${fmtMod(s.value)}`)].join(" · ");
    return (
      <div key={a.key} className="sh-attack">
        <div className="sh-attack-name" title={sources || undefined}>
          <strong>{a.label}</strong>
          <small>{a.weapon.ranged ? `Fernkampf ${a.weapon.range ?? ""}` : a.weapon.thrown ? `Nahkampf · Wurf ${a.weapon.range ?? ""}` : `Nahkampf · ${a.weapon.reach ?? 5} ft`}
            {a.ability ? ` · ${a.ability}` : ""}{a.weapon.finesse ? " · Finesse" : ""}{a.vers && !legacyRules ? ` · Versatile ${withExtra(a.vers, a.extra)}` : ""}
            {a.crit.length ? ` · Kritisch +${a.crit.map((e) => `${e.dice} ${e.type}`).join(", ")}` : ""}</small>
        </div>
        <button className="sh-roll" onClick={() => d20(rollLabel.attack(a.label), a.hit, "attack", { attackSource: "weapon",
          criticalDamage: [...itemCrit(a, a.dmg), ...itemCrit(a, a.vers, "zweihändig")] })}>{fmtMod(a.hit)}</button>
        <div className="sh-attack-damage">
          {a.dmg && <button className="sh-roll dmg" onClick={() => rollParts(rollLabel.damage(a.label, typeLabel(a)), itemParts(a, a.dmg!), min)}>
            {withExtra(a.dmg, a.extra)}<small>{typeLabel(a)}</small>
          </button>}
          {legacyRules && a.vers && <button className="sh-roll dmg" onClick={() => rollParts(rollLabel.damage(`${a.label} (zweihändig)`, typeLabel(a)), itemParts(a, a.vers!), 0)}>
            {withExtra(a.vers, a.extra)}<small>Zweihändig</small>
          </button>}
          {!a.dmg && <span>—</span>}
        </div>
        {masteryRow(a)}
        {a.conditional.length > 0 && (
          <div className="sh-attack-extra">
            {a.conditional.map((e, i) => (
              <button key={i} onClick={() => rollParts(rollLabel.damage(`${a.label} · ${e.when}`, e.type), [{ expr: e.dice, type: e.type }], 0)}>
                +{e.dice} {e.type} · {e.when}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  const actionsPanel = (
    <div className="sh-panel">
      <h4 className="sh-sub">Angriffe</h4>
      {legacyRules && tracks.some(t => t.className === "Monk") && <label className="muted">
        <input type="checkbox" checked={martialArts} onChange={(e) => setMartialArts(e.target.checked)} />
        {" Martial Arts (keine Rüstung, kein Schild, nur Mönchswaffen oder unbewaffnet)"}
      </label>}
      <div className="sh-attacks">
        <div className="sh-attack-head"><span>Angriff</span><span>Treffer</span><span>Schaden</span></div>
        {attacks.map((a) => (
          <div key={a.key} className="sh-attack">
            <div className="sh-attack-name">
              <strong>{a.label}</strong>
              <small>{a.weapon.ranged ? `Fernkampf ${a.weapon.range}` : a.weapon.thrown ? `Nahkampf · Wurf ${a.weapon.range}` : `Nahkampf · ${a.weapon.reach ?? 5} ft`}
                {a.ability ? ` · ${a.ability}` : ""}{a.weapon.finesse ? " · Finesse" : ""}{a.vers && !legacyRules ? ` · Versatile ${a.vers}` : ""}</small>
            </div>
            <button className="sh-roll" onClick={() => d20(rollLabel.attack(a.label), a.hit, "attack", { attackSource: "weapon", criticalDamage: [
              ...criticalOption(a.label, a.weapon.type, a.dmg),
              ...criticalOption(`${a.label} (zweihändig)`, a.weapon.type, a.vers, "zweihändig"),
            ] })}>{fmtMod(a.hit)}</button>
            <div className="sh-attack-damage">
              {a.dmg && <button className="sh-roll dmg" onClick={() => rollExpr(rollLabel.damage(a.label, a.weapon.type), a.dmg!, undefined, "damage", legacyRules ? 0 : 1)}>
                {a.dmg}<small>{a.weapon.type}</small>
              </button>}
              {legacyRules && a.vers && <button className="sh-roll dmg" onClick={() => rollExpr(rollLabel.damage(`${a.label} (zweihändig)`, a.weapon.type), a.vers!, undefined, "damage", 0)}>
                {a.vers}<small>Zweihändig</small>
              </button>}
              {!a.dmg && <span>—</span>}
            </div>
          </div>
        ))}
        {equippedAttacks.map(itemAttackRow)}
        <div className="sh-attack">
          <div className="sh-attack-name"><strong>Unarmed Strike</strong><small>Nahkampf · 5 ft{unarmed.ability ? ` · ${unarmed.ability}` : ""}</small></div>
          <button className="sh-roll" onClick={() => d20(rollLabel.attack("Unarmed Strike"), unarmed.hit, "attack", { attackSource: "unarmed",
            criticalDamage: criticalOption("Unarmed Strike", "Bludgeoning", unarmed.dmg) })}>{fmtMod(unarmed.hit)}</button>
          <button className="sh-roll dmg" onClick={() => rollExpr(rollLabel.damage("Unarmed Strike", "Bludgeoning"), unarmed.dmg, undefined, "damage", legacyRules ? 0 : 1)}>
            {unarmed.dmg}<small>Bludgeoning</small>
          </button>
        </div>
        {[...(spellClass?.caster ? castable.map(name => ({ name, source: "class" as const })) : []),
          ...origins.flatMap(g => g.spells.map(name => ({ name, source: g.source })))].filter(({ name }) => (info(name)?.attack || info(name)?.save) && levelOf(name) === 0).map(({ name: s, source }) => {
          const feat = isInitiate(source);
          const si = info(s)!;
          const atk = grantFor(source)?.atk ?? spellAtk;
          const dc = grantFor(source)?.dc ?? spellDc;
          const dmg = damageExpr(si, feat);
          return (
            <div key={`${source}-${s}`} className="sh-attack">
              <div className="sh-attack-name"><strong>{s}</strong><small>Cantrip · {spellRange(si, feat)}{feat && " · " + grantFor(source)?.key}{spellNote(s, feat) && " · " + spellNote(s, feat)}</small></div>
              {si.attack
                ? <button className="sh-roll" onClick={() => d20(rollLabel.spellAttack(feat ? `${s} (Magic Initiate)` : s), atk, "spell", { attackSource: "spell" })}>{fmtMod(atk)}</button>
                : <span className="sh-dc">DC {dc}<small>{si.save?.slice(0, 3).toUpperCase()}</small></span>}
              {dmg ? <button className="sh-roll dmg" onClick={() => rollExpr(rollLabel.spellDamage(s), dmg, undefined, "spell", 0)}>{dmg}<small>{si.damage?.split(" ").slice(1).join(" ")}</small></button> : <span />}
            </div>
          );
        })}
      </div>
      {powers.map(({ path, strike }) => strike && (
        <section key={path.className} aria-label={strike.name}>
          <h4 className="sh-sub">{strike.name} · {path.className}</h4>
          <small className="muted">Einmal im eigenen Zug nach einem Treffer mit einer Waffe{strike.primal && " oder einem Angriff in Tiergestalt"}. Wähle eine Schadensart.</small>
          {strike.types.map(type => (
            <div className="sh-manage-row" key={type}>
              <strong>{type}</strong>
              <button className="sh-mini" aria-label={type + " " + strike.dice}
                onClick={() => rollExpr(rollLabel.damage(strike.name, type), strike.dice)}>{strike.dice}</button>
              <button className="sh-mini" aria-label={type + " kritisch " + strike.critical}
                onClick={() => rollExpr(rollLabel.damage(strike.name + " · Kritisch", type), strike.critical)}>Kritisch · {strike.critical}</button>
            </div>
          ))}
        </section>
      ))}
      {(survival.heroic || survival.survivor) && <section aria-label="Champion">
        <h4 className="sh-sub">Champion · Zu Beginn deines Zuges</h4>
        {survival.heroic && <div className="sh-use sh-turn">
          <div className="sh-use-name">
            <strong>Heroic Warrior</strong>
            <small>Im Kampf, wenn du keine Heroic Inspiration hast.</small>
          </div>
          {canEdit && <button className="sh-mini" aria-label="Heroic Warrior"
            disabled={claimingRecovery || !!c.inspiration || exhaustion >= 6 || deathSaves.fail >= 3}
            onClick={() => void applySurvival("heroic")}>{c.inspiration ? "Aktiv" : "Erhalten"}</button>}
        </div>}
        {survival.survivor && <div className="sh-use sh-turn">
          <div className="sh-use-name">
            <strong>Survivor{survival.defy ? " · Heroic Rally" : ""}</strong>
            <small>Einmal pro Zug bei 1–{Math.floor(effectiveMaxHp / 2)} HP · Heilung: 5 + CON</small>
          </div>
          {canEdit && <button className="sh-mini" aria-label="Survivor"
            disabled={claimingRecovery || !survival.healing}
            onClick={() => void applySurvival("rally")}>{survival.healing ? "+" + survival.healing + " HP" : "Heilen"}</button>}
        </div>}
      </section>}
      {uses.length > 0 && (
        <>
          <h4 className="sh-sub">Begrenzte Nutzungen</h4>
          {uses.map((u) => {
            const used = spentCount(u, usesUsed[u.key]);
            const grant = classGrants.find(g => g.key === u.key);
            const isSurge = u.key === "Action Surge";
            const isSave = u.key === "Indomitable";
            const isForm = u.key === LARGE_FORM;
            const isGiant = u.key === GIANT_KEY;
            const isRush = u.key === ADRENALINE_KEY;
            const isEndurance = u.key === RELENTLESS_ENDURANCE_KEY;
            const isRage = u.key === "Rage" || u.key === "Persistent Rage";
            const isTireless = u.key === TIRELESS_KEY;
            const isBody = u.key === WHOLENESS_KEY;
            const isHands = u.key === "Lay on Hands";
            const isChannel = channel?.key === u.key;
            const isRite = u.key === "Magical Cunning" || u.key === "Eldritch Master";
            const recovery = rite?.key === u.key ? rite : undefined;
            return (
              <div key={u.key} className="sh-use">
                <div className="sh-use-name">
                  <strong>{u.name}</strong>
                  <small>{u.note} · {resetLabel(u.reset)}</small>
                  {u.key === "Rage" && rage?.heavy && <small>{rage.legacy
                    ? "Schwere Rüstung: keine Rage-Vorteile" : "Schwere Rüstung verhindert Rage"}</small>}
                  {isForm && form?.active && <small>Aktiv · Large · +10 ft · Vorteil auf Stärkeproben. Nach 10 Spielminuten beenden.</small>}
                  {isGiant && <small>{giant?.choice.name ?? "Keine eindeutige Auswahl · Nutzungen manuell verwalten"}</small>}
                  {isRush && <small>{u.max} temporäre HP · nicht kumulativ</small>}
                  {isTireless && endurance && <small>Magic-Aktion · 1d8{fmtMod(endurance.wis)} · mindestens 1 temp. HP</small>}
                  {isBody && body && <small>{bodyHeal}{!body.old && " HP · mindestens 1 HP"}
                    {c.currentHp === 0 ? " · Bei 0 HP nicht verfügbar" : c.currentHp >= effectiveMaxHp ? " · HP voll" : ""}</small>}
                  {u.key === WIND_KEY && shift && <small>{shift}</small>}
                  {recovery && <small>1 Minute · {recovery.used ? "Verbraucht" : recovery.amount
                    ? `Pact Slots: ${recovery.spent} verbraucht · +${recovery.amount} zurück` : "Keine Pact Slots verbraucht"}</small>}
                </div>
                {grant ? <small>{grant.remaining}/{grant.max} übrig</small> : u.key === CONTACT_PATRON ? <small>{used ? "Verbraucht" : "Verfügbar"}</small> : u.max <= 8 ? boxes(u.max, used, (i) => toggleUse(u, i), u.name) : (
                  <span className="sh-count">
                    {canEdit ? <input key={`${u.max}:${used}`} type="number" min={0} max={u.max} step={1} defaultValue={u.max - used}
                      aria-label={`${u.name} übrig`}
                      onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }}
                      onBlur={e => {
                        const remaining = e.currentTarget.valueAsNumber;
                        if (!Number.isInteger(remaining) || remaining < 0 || remaining > u.max) {
                          e.currentTarget.value = String(u.max - used);
                        } else if (remaining !== u.max - used) patchUses({ [u.key]: u.max - remaining });
                      }} /> : u.max - used}/{u.max}
                  </span>
                )}
                {canEdit && recovery && <button className="sh-mini" aria-label={`${recovery.key} einsetzen`}
                  disabled={pactBusy || recovery.used || !recovery.amount} onClick={() => void performRite()}>Einsetzen</button>}
                {canEdit && (grant || u.key === CONTACT_PATRON) && <button className="sh-mini" disabled={used >= u.max || claimingRecovery}
                  onClick={() => {
                    setCastingClass(grant?.className ?? "Warlock");
                    setCastError("");
                    setCastSource("class");
                    setCastFor(grant?.spell ?? PATRON_SPELL);
                  }}>Zum Zauber</button>}
                {canEdit && isForm && <button className="sh-mini" aria-label={form?.active ? "Large Form beenden" : "Large Form einsetzen"}
                  disabled={claimingRecovery || (!form?.active && !form?.available)}
                  onClick={() => {
                    if (form?.active) void changeForm(false);
                    else { setCastError(""); setFormFor({ id: channelId, sheet: c, room: false }); }
                  }}>{form?.active ? "Beenden" : "Einsetzen"}</button>}
                {canEdit && isGiant && giant && <button className="sh-mini" aria-label="Giant Ancestry einsetzen"
                  disabled={claimingRecovery || !giant.available}
                  onClick={() => { setCastError(""); setGiantFor({ id: channelId, sheet: c, critical: false }); }}>Einsetzen</button>}
                {canEdit && isRush && <button className="sh-mini" aria-label="Adrenaline Rush einsetzen"
                  disabled={claimingRecovery || !rush?.available}
                  onClick={() => { setCastError(""); setRushFor({ id: channelId, sheet: c }); }}>Dash</button>}
                {canEdit && isEndurance && <button className="sh-mini" aria-label="Relentless Endurance: Schaden eingeben"
                  disabled={used >= u.max || c.currentHp <= 0 || exhaustion >= 6 || deathSaves.fail >= 3}
                  onClick={() => setSheet("hp")}>Schaden</button>}
                {isRage && rageButton(u.key === "Persistent Rage")}
                {canEdit && isTireless && <button className="sh-mini" aria-label="Tireless einsetzen"
                  disabled={claimingRecovery || !endurance?.available || !!tempOffer} onClick={() => void rollTireless()}>Einsetzen</button>}
                {canEdit && isBody && <button className="sh-mini" aria-label="Wholeness of Body heilen"
                  disabled={claimingRecovery || !body?.available} onClick={() => void healBody()}>Heilen</button>}
                {canEdit && u.key === METABOLISM_KEY && <button className="sh-mini" aria-label="Monk-Initiative"
                  disabled={claimingRecovery || !monk} onClick={() => openMonk()}>Initiative</button>}
                {canEdit && u.key === BARDIC_KEY && <button className="sh-mini" aria-label={BARDIC_KEY}
                  disabled={claimingRecovery || !bardicInspiration(c)}
                  onClick={() => { setCastError(""); setPeerlessGap(""); setBardFor({ id: channelId, sheet: c, slots }); }}>Öffnen</button>}
                {canEdit && isHands && <button className="sh-mini" aria-label="Lay on Hands einsetzen"
                  disabled={used >= u.max || claimingRecovery || !layOnHands(c)}
                  onClick={() => { setCastError(""); setHandsFor({ id: channelId, sheet: c }); }}>Einsetzen</button>}
                {canEdit && isChannel && <button className="sh-mini" aria-label="Channel Divinity (Cleric) einsetzen"
                  disabled={used >= u.max || claimingRecovery}
                  onClick={() => { setCastError(""); setChannelFor(channelId); }}>Einsetzen</button>}
                {canEdit && isSurge && <button className="sh-mini" aria-label="Action Surge einsetzen"
                  disabled={!surge || used >= u.max || claimingRecovery} onClick={() => void performFighterAction()}>Einsetzen</button>}
                {canEdit && isSave && <button className="sh-mini" aria-label="Indomitable öffnen"
                  disabled={!fighterAction(c, "Indomitable") || used >= u.max || claimingRecovery}
                  onClick={() => { setCastError(""); setSaveFor({ id: channelId, sheet: c }); }}>Öffnen</button>}
                {canEdit && u.key === WIND_KEY && <button className="sh-mini" aria-label="Second Wind heilen"
                  disabled={!wind || used >= u.max || claimingRecovery} onClick={() => void applyWind(true)}>
                  1d10+{wind?.level ?? fighter?.level}
                </button>}
                {canEdit && !isForm && !isGiant && !isRush && !isEndurance && !isRage && !isTireless && !isBody && !isSurge && !isSave && u.key !== METABOLISM_KEY && u.key !== WIND_KEY && u.key !== BARDIC_KEY && !isHands && !isChannel && !grant && !isRite && u.key !== CONTACT_PATRON &&
                  <button className="sh-mini" disabled={used >= u.max} onClick={() => spendUse(u)}>Nutzen</button>}
              </div>
            );
          })}
        </>
      )}
      {rage?.unlimited && <div className="sh-use">
        <div className="sh-use-name"><strong>Rage</strong><small>Bonusaktion · unbegrenzt</small></div>
        {rageButton(false)}
      </div>}
      {monk?.old && <div className="sh-use sh-mind">
        <div className="sh-use-name"><strong>Perfect Self</strong><small>Bei Initiative · 4 Ki Points bei leerem Vorrat</small></div>
        {canEdit && <button className="sh-mini" aria-label="Monk-Initiative" disabled={claimingRecovery}
          onClick={() => openMonk()}>Initiative</button>}
      </div>}
      {wind?.mind && <div className="sh-use sh-mind">
        <div className="sh-use-name">
          <strong>Tactical Mind</strong>
          <small>+1d10 bei misslungenem Attributswurf · statt Heilung</small>
        </div>
        {canEdit && <button className="sh-mini" aria-label="Tactical Mind" disabled={claimingRecovery || wind.used >= wind.max}
          onClick={() => { setCastError(""); setMindGap(""); setMindFor({ id: channelId, sheet: c }); }}>Öffnen</button>}
      </div>}
      {companion && <div className="sh-use">
        <div className="sh-use-name">
          <strong>Find Familiar</strong>
          <small>Wild Companion · Wild Shape oder Zauberslot</small>
        </div>
        {canEdit && <button className="sh-mini" disabled={claimingRecovery || (!companion.remaining && !slots.some(r => free(r) > 0))}
          onClick={() => { setCastError(""); setCompanionFor(id); }}>Wild Companion</button>}
      </div>}
      {resurgence && <div className="sh-use">
        <div className="sh-use-name">
          <strong>Wild Shape ↔ Zauberslot</strong>
          <small>{resurgence.granted ? "Zusätzlicher Slot Grad 1 gewährt" : "Zusätzlicher Slot Grad 1 verfügbar"} · Lange Rast</small>
        </div>
        {canEdit && <button className="sh-mini" disabled={claimingRecovery}
          onClick={() => { setCastError(""); setResurgenceFor(id); }}>Wild Resurgence</button>}
      </div>}
      <MetamagicPlay key={id} sheet={c} edition={R.id} spend={canEdit ? spendMetamagic : undefined} />
      {(masteryMax > 0 || activeMasteries.length > 0) && (
        <div className="sh-mastery-panel" data-testid="mastery-panel">
          <h4 className="sh-sub">Weapon Mastery</h4>
          {paths.filter(t => masteryCount(R.id, t.className, t.level) > 0).map(t => {
            const picks = chosenMasteries(t);
            return <div key={t.className}>
              <strong>{t.className} · {picks.length}/{masteryCount(R.id, t.className, t.level)}</strong>
              {picks.length ? <ul className="sh-basic">{picks.map(mid => {
                const w = masteryWeapon(mid)!;
                return <li key={mid}><strong>{w.name} · {w.mastery}</strong> <span className="muted">{MASTERY_TEXT[w.mastery].hint}</span></li>;
              })}</ul> : <p className="muted">Noch keine Waffenarten gewählt.</p>}
            </div>;
          })}
          {canEdit && !isDm && (
            <div className="sh-mastery-actions">
              {masteries.length < masteryMax && <button onClick={() => openMastery("fill")}>Fehlende wählen</button>}
              {activeMasteries.length > 0 && <button disabled={!mayRest} title={mayRest ? undefined : "Rasten löst der Spielleiter aus"}
                onClick={() => openMastery("rest")}>☀ Lange Rast · Waffen tauschen</button>}
            </div>
          )}
        </div>
      )}
      <h4 className="sh-sub">Aktionen im Kampf</h4>
      <ul className="sh-basic">
        {(legacyRules ? [...BASIC_ACTIONS.filter(([n]) => !["Influence", "Magic", "Study", "Utilize"].includes(n)),
          ["Cast a Spell", "Einen Zauber wirken."], ["Use an Object", "Einen Gegenstand benutzen."]] : BASIC_ACTIONS).map(([n, d]) => <li key={n}><strong>{n}</strong> <span className="muted">{d}</span></li>)}
      </ul>
    </div>
  );

  const spellGroups = new Map<number, string[]>();
  for (const s of castable) {
    const l = levelOf(s);
    spellGroups.set(l, [...(spellGroups.get(l) ?? []), s].sort());
  }
  const pact = slots.find((r) => r.key === "pact");

  const spellRow = (s: string, source: SpellSource = "class") => {
    const feat = isInitiate(source);
    const mystic = source === "arcanum";
    const grant = grantForSpell(s, source);
    const warrior = source === "class" && styleCantrips.includes(s);
    const atk = grantFor(source)?.atk ?? spellAtk;
    const dc = grantFor(source)?.dc ?? spellDc;
    const si = info(s);
    const dmg = si ? damageExpr(si, feat) : undefined;
    const n = spellCasts[s] ?? 0;
    return (
      <div key={s} className={`sh-spell ${conc === s ? "conc" : ""}`} data-spell-source={mystic ? "mystic-arcanum" : source === "human" ? "human-initiate" : source === "feat" ? "magic-initiate" : feat ? "initiate-" + source : warrior ? "warrior-style" : undefined}>
        <button className="sh-cast" aria-label={mystic ? `Mystic Arcanum: ${s} wirken` : undefined}
          disabled={mystic ? !mayCastArcanum(s) : !canCast(s, source)}
          onClick={() => mystic ? void castWith(s, undefined, "arcanum") : cast(s, source)}>
          {mystic || levelOf(s) === 0 ? "Wirken" : "Cast"}
        </button>
        <button className="sh-spell-main" onClick={() => { setDetailSource(source); setDetail(s); }}>
          <span className="sh-spell-name">{s}
            {si?.concentration && <span className="sh-badge" title="Concentration">C</span>}
            {si?.ritual && <span className="sh-badge r" title="Ritual">R</span>}
            {si?.homebrew && <span className="sh-badge hb" title="Homebrew">HB</span>}
            {!feat && gains.prepared.has(s) && <span className="sh-badge" title={spores && si?.level === 0 ? "Bonus-Cantrip · zählt nicht zum Limit" : "Immer vorbereitet · zählt nicht zum Limit"}>UP</span>}
            {warrior && <span className="sh-badge" title={`${blessed ? "Blessed Warrior" : "Druidic Warrior"} · zählt nicht zum Limit`}>{blessed ? "BW" : "DW"}</span>}
            {!feat && (invocations.cantrips.includes(s) || invocations.rituals.includes(s)) && <span className="sh-badge" title="Book of Shadows · zählt nicht zum Limit">Tome</span>}
            {!feat && invocations.familiar && s === "Find Familiar" && <span className="sh-badge">Chain</span>}
            {!feat && savantSpells.includes(s) && <span className="sh-badge" title="Evocation Savant · normal vorbereitet">Savant</span>}
            {!feat && loreSpells.includes(s) && <span className="sh-badge" title={`${loreFeature(R)} · ${R.id === "5e-2024" ? "Immer vorbereitet" : "Zusätzlich bekannt"} · zählt nicht zum Limit`}>Lore</span>}
          </span>
          {grant && <small>{grant.name} · {grant.remaining ? grant.remaining + "× ohne Slot" : "verbraucht"}</small>}
          {patronGrant(s, source) && <small>Contact Patron · {mayContactPatron(s, source) ? "1× ohne Slot" : "verbraucht"}</small>}
          {mystic && <small>Grad {levelOf(s)} · {usesUsed[arcanumKey(levelOf(s))] ? "verbraucht" : "verfügbar"}</small>}
          <small>{feat && (si?.level === 0 ? "Feat-Cantrip · " : "Immer vorbereitet · ")}{si ? `${!feat && chainCast(s) ? "Magic Action" : si.castingTime} · ${spellRange(si, feat)}` : "Kein SRD-Zauber"}{spellNote(s, feat) && " · " + spellNote(s, feat)}{n ? ` · ${n}× gewirkt` : ""}</small>
        </button>
        {si?.attack ? <button className="sh-roll sm" onClick={() => d20(rollLabel.spellAttack(feat ? `${s} (Magic Initiate)` : s), atk, "spell", { attackSource: "spell" })}>{fmtMod(atk)}</button>
          : si?.save ? <span className="sh-dc sm">DC {dc}<small>{si.save.slice(0, 3).toUpperCase()}</small></span> : <span />}
        {dmg ? <button className="sh-roll sm dmg" onClick={() => rollExpr(rollLabel.spellDamage(s), dmg, undefined, "spell", 0)}>{dmg}</button> : <span />}
      </div>
    );
  };

  const spellsPanel = (
    <div className="sh-panel">
      {casters.length > 1 && <label className="sh-casting-source">Zauberklasse
        <select value={sourceClass.className} onChange={e => setCastingClass(e.target.value)}>
          {casters.map(t => <option key={t.className} value={t.className}>{t.className} · {t.level}</option>)}
        </select>
      </label>}
      {spellClass?.caster && (
        <div className="sh-spellstats">
          <button className="sh-stat" onClick={() => d20(rollLabel.spellAttack(), spellAtk, "spell", { attackSource: "spell" })}>
            <strong className="sh-stat-val">{fmtMod(spellAtk)}</strong><span className="sh-label">Spell Attack</span>
          </button>
          <div className="sh-stat"><strong className="sh-stat-val">{spellDc}</strong><span className="sh-label">Save DC</span></div>
          <div className="sh-stat"><strong className="sh-stat-val">{ABBR[spellClass.caster]}</strong><span className="sh-label">Attribut</span></div>
        </div>
      )}
      {recallResult?.id === id && <p className="sh-empty-line" role="status" data-testid="spell-recall-result">
        <strong>{RECALL}:</strong> {recallResult.text}
      </p>}
      {sourceClass.className === "Druid" && sourceClass.landTerrain && (
        <p className="sh-empty-line"><strong>Circle of the Land · {sourceClass.landTerrain}</strong>
          {hasCircleCast && <> · Natural Recovery: {usesUsed[LAND_RECOVERY] ? "verbraucht" : "1× ohne Slot"}</>}
        </p>
      )}
      {savantSpells.length > 0 && <p className="sh-empty-line"><strong>Evocation Savant · im Spellbook:</strong> {savantSpells.join(", ")}</p>}
      {loreSpells.length > 0 && <p className="sh-empty-line"><strong>{loreFeature(R)}:</strong> {loreSpells.join(", ")}</p>}
      {canEdit && needsLore && (loreDraft
        ? <div className="stack">
          <LoreSpellChoice rules={R} options={lorePool} value={loreDraft} onChange={setLoreDraft} disabled={loreBusy} />
          {loreError && <p className="sh-error" role="alert">{loreError}</p>}
          <div className="sh-manage-row">
            <button className="sh-mini" disabled={loreBusy} onClick={() => setLoreDraft(undefined)}>Abbrechen</button>
            <button className="primary" disabled={loreBusy || !validLoreSpells(loreDraft, lorePool)} onClick={() => void fillLore()}>Auswahl speichern</button>
          </div>
        </div>
        : <button className="sh-mini" onClick={() => { loreExpected.current = c; setLoreError(""); setLoreDraft([]); }}>{loreFeature(R)} wählen</button>)}
      {originList && needsInitiate && (initiateDraft
        ? <div className="stack">
          <MagicInitiateChoice list={originList} value={initiateDraft} onChange={setInitiateDraft} disabled={initiateBusy} />
          {initiateError && <p className="sh-error" role="alert">{initiateError}</p>}
          <div className="sh-manage-row">
            <button className="sh-mini" disabled={initiateBusy} onClick={() => setInitiateDraft(undefined)}>Abbrechen</button>
            <button className="primary" disabled={initiateBusy || !validInitiate(originList, initiateDraft)} onClick={() => void fillInitiate()}>Magic Initiate speichern</button>
          </div>
        </div>
        : <button className="sh-mini" onClick={() => { initiateExpected.current = c; setInitiateError(""); setInitiateDraft({}); }}>Magic Initiate wählen</button>)}
      {!starterCasting && secrets && <p className="muted" data-testid="bard-secrets"><strong>Magical Secrets:</strong> {secrets.hint}</p>}
      {!spellClass?.caster && spells.length === 0 && !originList && !origins.length && <p className="muted">{c.className} wirkt keine Zauber.</p>}
      {conc && (
        <div className="sh-concbar">
          <span><span className="sh-badge">C</span> Konzentration: <strong>{conc}</strong></span>
          {canEdit && <button className="sh-mini" onClick={() => patch({ concentration: "" })}>Beenden</button>}
        </div>
      )}
      {canEdit && spellClass?.caster && (
        <div className="sh-manage-row">
          <span className="muted">
            {cantripMax > 0 && <>Cantrips {cantripCount}/{cantripMax} · </>}
            {isWizard ? <>Vorbereitet {leveledCount}/{prepMax} · Spellbook {bookCount}/{bookMax}</> : <>{spellCountLabel} {leveledCount}/{prepMax}</>}
          </span>
          {starterCasting ? <button className="sh-mini" onClick={() => { setSearch(""); setSheet("manage"); }}>Zauber verwalten</button>
            : prepTrack && ownerUid && !isDemo ? <button className="sh-mini" onClick={() => setPrepDraft({ expected: c, track: prepTrack })}>Zauber vorbereiten</button>
            : <small className="muted">Auswahl beim Aufstieg dieser Klasse.</small>}
        </div>
      )}
      {origins.map(g => (
        <section key={g.source} aria-label={g.key}>
          <h4 className="sh-sub">{g.source === g.list ? (c.laterInitiates?.[g.list]?.level === 0 ? "Lessons" : "Feat") + " · Magic Initiate" : g.key} ({g.list})</h4>
          <p className="muted">{ABILITY_NAMES[g.picks.ability]} · Spell Attack {fmtMod(g.atk)} · Save DC {g.dc}
            {" · "}{mayInitiateCast(g.picks.spell, g.source) ? "1× ohne Slot verfügbar" : "Slot-freie Nutzung verbraucht"}</p>
          {g.spells.map(s => spellRow(s, g.source))}
        </section>
      ))}
      {arcanum && <section aria-label="Mystic Arcanum">
        <h4 className="sh-sub">Mystic Arcanum</h4>
        {arcanumSpells.length > 0 && <>
          <p className="muted">Jeder Zauber einmal pro langer Rast · ohne Slot</p>
          {arcanumSpells.map(s => spellRow(s, "arcanum"))}
        </>}
        {mayFillArcanum && arcanumDraft && <div className="stack">
          <MysticArcanum rules={R} level={arcanum.level} value={arcanumDraft.picks} previous={arcanum.picks} fixed
            onChange={picks => setArcanumDraft({ ...arcanumDraft, picks })} />
          {arcanumError && <p className="sh-error" role="alert">{arcanumError}</p>}
          <div className="sh-manage-row">
            <button className="sh-mini" disabled={arcanumBusy} onClick={() => setArcanumDraft(undefined)}>Abbrechen</button>
            <button className="primary" disabled={arcanumBusy || !!arcanumProblem(R, arcanum.level, arcanumDraft.picks, arcanum.picks, true)}
              onClick={() => void fillArcanum()}>Auswahl speichern</button>
          </div>
        </div>}
        {mayFillArcanum && !arcanumDraft && <button className="sh-mini" onClick={() => { setArcanumError(""); setArcanumDraft({ expected: c, picks: arcanum.picks }); }}>
          Mystic Arcanum ergänzen
        </button>}
        {incompleteArcanum && !mayFillArcanum && <p className="muted">Auswahl unvollständig. {starterCasting ? "Bitte den DM, die fehlenden Zauber zu ergänzen."
          : c.level < 20 ? "Ergänze die Zauber beim nächsten Warlock-Aufstieg." : "Notiere die Zauber unter „Notizen“ und zähle ihre Nutzungen unter „Aktionen“."}</p>}
      </section>}
      {pact && (
        <div className="sh-level-head">
          <h4 className="sh-sub">Pact Slots · Grad {pact.spellLevel}</h4>
          {boxes(pact.total, c.slotsUsed?.pact ?? 0, (i) => toggleSlot("pact", i), "Pact Slot")}
        </div>
      )}
      {[...new Set([...spellGroups.keys(), ...slots.filter(r => r.key !== "pact").map(r => r.spellLevel)])].sort((a, b) => a - b).map((l) => {
        const row = slots.find((r) => r.key !== "pact" && r.spellLevel === l);
        const list = spellGroups.get(l) ?? [];
        return (
          <div key={l} className="sh-level">
            <div className="sh-level-head">
              <h4 className="sh-sub">{l === 0 ? "Cantrips" : `Grad ${l}`}</h4>
              {row && boxes(row.total, c.slotsUsed?.[row.key] ?? 0, (i) => toggleSlot(row.key, i), `Slot Grad ${l}`)}
            </div>
            {list.length === 0 && <p className="sh-empty-line">Keine Zauber dieses Grades vorbereitet.</p>}
            {list.map(s => spellRow(s))}
          </div>
        );
      })}
      {slots.length > 0 && <small className="muted">Angekreuzt = verbraucht. Wirken kreuzt den Slot automatisch an.</small>}
    </div>
  );

  const inventoryPanel = (
    <div className="sh-panel">
      <button className="sh-purse-link" onClick={() => setTab("purse")}>
        <span>🪙 Geldbeutel</span><b>{fmtGp(totalGp(purse))} GM</b><span aria-hidden>›</span>
      </button>
      <Inventory edition={R.id} items={items} legacy={equipmentItems} catalog={itemCatalog} canEdit={canEdit}
        needCatalog={() => setCatalogWanted(true)}
        legacyIcon={(line) => ((legacyRules ? parseLegacyWeapon(line) : parseWeapon(line)) ? "⚔" : ARMOR_NAMES.test(line) ? "🛡" : "•")}
        acLine={<p className="inv-ac" title={acBreakdown}>
          <span>Armor Class aus Ausrüstung</span><strong>{acInfo.total}</strong>
          <span className="muted">{acBreakdown}</span>
          {acInfo.warnings.map((w) => <span key={w} className="warn">⚠ {w}</span>)}
        </p>}
        onItems={setItems} onLegacy={(list) => setEquipment(list)} onBoth={(inv, list, summary) => setEquipment(list, inv, summary)} />
    </div>
  );

  const pursePanel = (
    <div className="sh-panel">
      <CoinPurse title="Geldbeutel" coins={purse} log={c.coinLog ?? []} onChange={changeCoins} onUndo={undoCoins}
        canAdd={canEdit} canSpend={canEdit} showWeight={!!settings?.encumbrance} />
    </div>
  );

  const featureLabel = (label: string) => {
    if (R.id === "5e-2024" && label.endsWith(" (Lessons Skilled)")) {
      return <><strong>Lessons · Skilled</strong> · {label.slice(0, -" (Lessons Skilled)".length)}</>;
    }
    const grant = R.id === "5e-2024" && /^Skilled (\d+): (.+)$/.exec(label);
    if (grant) return <><strong>Skilled · Stufe {grant[1]}</strong> · {grant[2]}</>;
    const power = powers.find(p => p.choice && label === powerTitle(p.path.className) + ": " + p.choice);
    if (power?.choice) return <><strong>{label}</strong> · {powerDescription(power.path.className, power.path.level, power.choice)}</>;
    const role = orders.find(o => o && label === orderTitle(o) + ": " + o);
    return role ? <><strong>{label}</strong> · {orderDescription(role)}</> : label;
  };
  const speciesOnly = otherFeatures.filter(f => !species?.traits.some(t => f === t || f === t + " (" + species.name + ")"));
  const featuresPanel = (
    <div className="sh-panel">
      <h4 className="sh-sub">{c.className}{c.subclass ? ` · ${c.subclass}` : ""}</h4>
      {spores ? <p className="muted">Privater Import aus <a href={SPORES_BOOK_URL} target="_blank" rel="noreferrer">{SPORES_BOOK}</a> (Wizards of the Coast). Effekte der Sporenmerkmale werden am Tisch verwaltet.</p>
        : c.sporesPackId && <p className="muted">TCE-Import in diesem Bogen nicht verfügbar. Automatische Sporen-Vorteile sind deaktiviert.</p>}
      {classFeatures.length === 0 && <p className="muted">Keine Klassenmerkmale bekannt.</p>}
      {classFeatures.map((f) => {
        const group = primary.className === "Ranger" && f.subclass ? hunterOptions.find(option => option.label === f.name) : undefined;
        const pick = group && hunterPick(group, c.hunterChoices);
        return (
          <details key={`${f.level}-${f.name}`} className="sh-feature">
            <summary>
              <span className="sh-lv">Lv {f.level}</span> <span>{f.name}</span>
              {f.subclass && <span className="sh-tag">Subclass</span>}
            </summary>
            <p className="muted">{group ? pick ? <><strong>{pick}:</strong> {hunterOptionSummary(pick, c.ruleset)}</>
              : "Für dieses Merkmal fehlt noch eine Auswahl." : f.summary}</p>
            {pick === "Colossus Slayer" && canEditHunter && <div className="sh-manage-row">
              <button className="sh-mini" onClick={() => rollExpr("Colossus Slayer", "1d8")}>Schaden · 1d8</button>
              <button className="sh-mini" onClick={() => rollExpr("Colossus Slayer (Critical Hit)", "2d8")}>Kritisch · 2d8</button>
              <small className="muted">Nur bei erfülltem Auslöser würfeln.</small>
            </div>}
          </details>
        );
      })}
      {secondary.map(t => {
        const path = c.progression!.secondary[t.className];
        const skills = [...entryTraining(R.id, t.className).proficiencies, path.skill, path.instrument].filter(Boolean);
        const extras = t.features.filter(f => !R.isClassFeatureName(t.className, f));
        return <section key={t.className}>
          <h4 className="sh-sub">{t.className} {t.level}{t.subclass && " · " + t.subclass}</h4>
          {skills.length > 0 && <p className="muted">{skills.join(" · ")}</p>}
          {t.weaponMasteries?.length ? <p>Weapon Mastery: {t.weaponMasteries.map(k => masteryWeapon(k)?.name ?? k).join(", ")}</p> : null}
          {t.className === "Ranger" && hunterOptions.map(group => {
            const pick = hunterPick(group, t.hunterChoices);
            return <p key={group.key}><strong>{group.label}:</strong> {pick ?? "Noch nicht gewählt"}</p>;
          })}
          {t.landTerrain && <p>Circle of the Land: {t.landTerrain}</p>}
          {R.featuresFor(t.className, t.level, t.subclass).map(f =>
            <details key={f.level + f.name} className="sh-feature">
              <summary><span className="sh-lv">Lv {f.level}</span> {f.name}</summary><p className="muted">{f.summary}</p>
            </details>)}
          {!!extras.length && <ul className="sh-list">{extras.map((f, i) => <li key={i + f}>{featureLabel(f)}</li>)}</ul>}
        </section>;
      })}
      {species && (
        <>
          <h4 className="sh-sub">{species.name} – Species Traits</h4>
          <ul className="sh-list">{species.traits.map((t) => <li key={t}>{t}</li>)}</ul>
        </>
      )}
      {human && <section aria-label="Versatile">
        <h4 className="sh-sub">Versatile · {human.feat}</h4>
        {human.feat === "Skilled" && <p>{[...human.skills, ...human.tools].join(" · ")}</p>}
        {human.feat === "Magic Initiate" && <p>{human.list} · {human.picks.cantrip1}, {human.picks.cantrip2}, {human.picks.spell}</p>}
        {human.feat === "Alert" && <p>Initiative +{prof} eingerechnet. Den Initiative-Tausch vereinbart ihr am Tisch.</p>}
        {human.feat === "Savage Attacker" && <p>Den zweiten Schadenswurf und die Auswahl führst du manuell aus.</p>}
      </section>}
      {speciesOnly.length > 0 && (
        <>
          <h4 className="sh-sub">Feats & weitere Merkmale</h4>
          <ul className="sh-list">{speciesOnly.map((f, i) => <li key={i + f}>{featureLabel(f)}</li>)}</ul>
        </>
      )}
    </div>
  );

  const backgroundPanel = (
    <div className="sh-panel">
      <dl className="sh-dl sh-background">
        <dt>Background</dt><dd>{c.background || "–"}</dd>
        {background?.feat && <><dt>Origin Feat</dt><dd>{background.feat}</dd></>}
        {background && <><dt>Skill Proficiencies</dt><dd>{background.skills.join(", ")}</dd></>}
        {R.id === "5e-2014" && !background && Array.isArray(c.backgroundSkills) && <>
          <dt>Skills</dt><dd>{c.backgroundSkills.join(", ")}</dd>
          {c.customBackground && validCustomSheet(c, true) && <CustomBackgroundSummary details={c.customBackground} />}
        </>}
        {!!background?.abilities.length && <><dt>Ability Scores</dt><dd>{background.abilities.map((a) => ABBR[a]).join(", ")}</dd></>}
        <dt>Species</dt><dd>{c.species}{species ? ` · Speed ${species.speed} ft` : ""}</dd>
        <dt>Class</dt><dd>{classes.title}{!c.progression && cls ? ` · Hit Die d${cls.hitDie}` : ""}</dd>
        <dt>Saving Throws</dt><dd>{saves.map((a) => ABILITY_NAMES[a]).join(", ") || "–"}</dd>
      </dl>
      {c.appearance && <><h4 className="sh-sub">Aussehen</h4><p className="sh-prose">{c.appearance}</p></>}
      {c.backstory && <><h4 className="sh-sub">Hintergrundgeschichte</h4><p className="sh-prose">{c.backstory}</p></>}
      {!c.appearance && !c.backstory && !isDm && !isDemo && !c.progression && (
        <p className="muted">Aussehen und Geschichte trägst du unter <Link to={`/builder/${id}`}>Bearbeiten</Link> ein.</p>
      )}
    </div>
  );

  const notesPanel = (
    <div className="sh-panel">
      {canEdit ? (
        <>
          <textarea rows={8} value={notes ?? c.notes ?? ""} aria-label="Notizen"
            onChange={(e) => setNotes(e.target.value)}
            onBlur={() => { if (notes !== undefined && notes !== c.notes) patch({ notes }); }} />
          <small className="muted">{isDemo ? "Demo: Änderungen werden nicht gespeichert." : "Wird beim Verlassen des Feldes gespeichert."}</small>
        </>
      ) : <p className="sh-notes-ro">{c.notes || <span className="muted">Keine Notizen.</span>}</p>}
    </div>
  );

  const extrasPanel = (
    <div className="sh-panel">
      <h4 className="sh-sub">Zustand</h4>
      <div className="sh-extra-row">
        <span>Heroic Inspiration</span>
        <button className={`sh-toggle ${c.inspiration ? "on" : ""}`} disabled={!canEdit} aria-pressed={!!c.inspiration}
          onClick={() => patch({ inspiration: !c.inspiration })}>{c.inspiration ? "★ Aktiv" : "☆ Keine"}</button>
      </div>
      <div className="sh-extra-row">
        <span>Exhaustion <small className="muted">({R.exhaustionText})</small></span>
        <div className="row">
          <button className="sh-mini" disabled={!canEdit || exhaustion === 0} onClick={() => patch({ exhaustion: exhaustion - 1 })} aria-label="Exhaustion senken">−</button>
          <strong className="sh-count">{exhaustion}/6</strong>
          <button className="sh-mini" disabled={!canEdit || exhaustion === 6} onClick={() => patch({ exhaustion: exhaustion + 1 })} aria-label="Exhaustion erhöhen">+</button>
        </div>
      </div>
      <div className="sh-extra-row">
        <span>Hit Dice</span>
        <strong>{diceLabel ?? `${c.level - hitDiceUsed}/${c.level} · d${hitDie}`}</strong>
      </div>
      <h4 className="sh-sub">Verlauf – Zauber ({castLog.length} diese Sitzung)</h4>
      {castLog.length === 0 && <p className="sh-empty-line">Noch keine Zauber gewirkt.</p>}
      {castLog.map((l) => (
        <div key={l.key} className="sh-log"><span className="muted">{l.time}</span><strong>{l.spell}</strong><span>{l.level}</span></div>
      ))}
      <h4 className="sh-sub">Würfe</h4>
      {history.length === 0 && <p className="sh-empty-line">Noch keine Würfe.</p>}
      {history.map((h) => (
        <div key={h.key} className="sh-log"><span className="muted">{h.total ?? "✦"}</span><strong>{h.label}</strong><span className="muted">{h.detail}{h.criticalHit ? " · Kritischer Treffer!" : ""}</span></div>
      ))}
    </div>
  );

  const panels: Record<TabKey, ReactNode> = {
    actions: actionsPanel, spells: spellsPanel, inventory: inventoryPanel, purse: pursePanel, features: featuresPanel,
    background: backgroundPanel, notes: notesPanel, extras: extrasPanel,
  };
  // Desktop shows the actions in the middle column; non-casters have no spell tab.
  const tabList = TABS.filter(([k]) => !(desk && k === "actions") && !(k === "spells" && !isCaster));
  const activeTab: TabKey = tabList.some(([k]) => k === tab) ? tab : tabList[0][0];
  const swipe = (dir: 1 | -1) => {
    const i = tabList.findIndex(([k]) => k === activeTab);
    const next = tabList[i + dir];
    if (next) setTab(next[0]);
  };
  const onTouchStart = (e: TouchEvent) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const onTouchEnd = (e: TouchEvent) => {
    const t = touch.current;
    if (!t) return;
    const dx = e.changedTouches[0].clientX - t.x, dy = e.changedTouches[0].clientY - t.y;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) swipe(dx < 0 ? 1 : -1);
    touch.current = undefined;
  };

  // ---- Popups ----
  const detailInfo = detail ? info(detail) : undefined;
  const castGrant = castFor ? grantForSpell(castFor, castSource) : undefined;
  const castInfo = castFor ? info(castFor) : undefined;
  const xpNext = XP_TABLE[Math.min(19, c.level)];
  const xpPrev = XP_TABLE[c.level - 1] ?? 0;
  const xpPct = c.level >= 20 ? 100 : Math.max(0, Math.min(100, ((xp - xpPrev) / (xpNext - xpPrev)) * 100));

  // Picker list: class spells per level up to the highest castable level, plus allowed homebrew.
  const pickLevels = Array.from({ length: pMaxSpellLevel + 1 }, (_, l) => l).filter((l) => l > 0 || pCantripMax > 0);
  const q = search.trim().toLowerCase();
  const pickable = (pSecrets?.pool ?? subclassSpellChoices(R, c.className, pGains, pSpells)).filter(s => !loreSpells.includes(s.name));
  const hbSpells = homebrew.filter((e) => !loreSpells.includes(e.name) && !pGains.prepared.has(e.name) && !pickable.some((s) => s.name === e.name) && (e.level ?? 1) <= pMaxSpellLevel
    && `${JSON.stringify(e.info)} ${e.entriesText}`.includes(c.className));

  const unavailableSpells = pSpells.filter(n => !info(n) || (pSecrets
    && !pickable.some(s => s.name === n) && !hbSpells.some(e => e.name === n)));

  return (
    <div className="sh-page">
      {isDemo && (
        <div className="sh-banner">
          <span>Demo-Charakter – anmelden, um eigene zu speichern</span>
          {user === null && <button className="primary" onClick={login}>Anmelden</button>}
        </div>
      )}
      {isDm && <div className="sh-banner dm"><span>Ansicht als Spielleiter – Charakter von {playerName ?? c.name}</span></div>}

      <header className="sh-head">
        {ownSheet ? (
          <label className={`sh-portrait sh-portrait-edit${portraitBusy ? " busy" : ""}`} style={{ background: color }}
            title={c.portraitRev ? "Porträt ändern" : "Porträt hochladen"}>
            <PortraitImage uid={ownerUid} charId={id} rev={c.portraitRev ?? 0}>{c.name.trim().charAt(0).toUpperCase() || "?"}</PortraitImage>
            <span className="sh-portrait-cam" aria-hidden>📷</span>
            <input type="file" accept="image/*" className="sh-portrait-input" disabled={portraitBusy}
              aria-label={c.portraitRev ? "Porträt ändern" : "Porträt hochladen"}
              onChange={(e) => { void changePortrait(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        ) : (
          <div className="sh-portrait" style={{ background: color }} aria-hidden>
            <PortraitImage uid={ownerUid} charId={id} rev={isDemo ? 0 : c.portraitRev ?? 0}>{c.name.trim().charAt(0).toUpperCase() || "?"}</PortraitImage>
          </div>
        )}
        <div className="sh-ident">
          <h1 className="sh-name">{c.name}</h1>
          <div className="sh-line">{c.species} {classes.title}</div>
          {c.subclass && <div className="sh-subline">{c.subclass}</div>}
          <Link className="sh-line" to={`/rules?edition=${R.id}`}>{R.label}</Link>
          <div className="sh-coins"><CoinChip coins={purse} onClick={() => setTab("purse")} /></div>
          {(conc || c.inspiration || exhaustion > 0) && (
            <div className="sh-flags">
              {conc && (
                <button className="sh-flag conc" disabled={!canEdit} onClick={() => patch({ concentration: "" })} title="Konzentration beenden">
                  <span className="sh-badge">C</span> {conc}{canEdit && " ×"}
                </button>
              )}
              {c.inspiration && <span className="sh-flag insp">★ Inspiration</span>}
              {exhaustion > 0 && <span className="sh-flag exh">Exhaustion {exhaustion}</span>}
            </div>
          )}
        </div>
        {canEdit && (
          <div className="sh-actions">
            <button className="sh-rest" disabled={!mayRest} onClick={openShortRest} title={mayRest ? `Kurze Rast (${shortLabel})` : "Rasten löst der Spielleiter aus"}>☾ Kurze Rast</button>
            <button className="sh-rest" disabled={!mayRest} onClick={longRest} title={mayRest ? `Lange Rast (${longLabel})` : "Rasten löst der Spielleiter aus"}>☀ Lange Rast</button>
            {c.level < 20 && cls
              ? <button className={`primary sh-lvl${levelBlocked ? " blocked" : ""}`} onClick={levelUp} aria-disabled={levelBlocked}
                  title={levelBlocked ? "Der DM gibt den Stufenaufstieg frei" : "Stufenaufstieg"}>Level Up</button>
              : <span />}
            <div className="sh-menu-wrap">
              <button className="sh-more" aria-label="Weitere Aktionen" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>⋯</button>
              {menuOpen && (
                <>
                  <div className="sh-menu-backdrop" onClick={() => setMenuOpen(false)} />
                  <div className="sh-menu" role="menu">
                    {!isDemo && !isDm && !c.progression && <Link role="menuitem" className="btn" to={`/builder/${id}`}>Bearbeiten</Link>}
                    {!isDemo && !isDm && !c.campaignId && (
                      <Link role="menuitem" className="btn" to={`/join?character=${encodeURIComponent(id)}`}>Zu Kampagne hinzufügen</Link>
                    )}
                    <button role="menuitem" onClick={() => { setMenuOpen(false); setTab("extras"); }}>Zustand & Verlauf</button>
                    {ownSheet && !!c.portraitRev && (
                      <button role="menuitem" disabled={portraitBusy} onClick={() => changePortrait(undefined, true)}>Porträt entfernen</button>
                    )}
                    {!isDemo && !isDm && <button role="menuitem" className="danger" onClick={remove}>Löschen</button>}
                  </div>
                </>
              )}
            </div>
            {!isDemo && !isDm && !c.progression && (
              <Link className="btn sh-edit" to={`/builder/${id}`} aria-label="Charakter bearbeiten">✎ Bearbeiten</Link>
            )}
            {c.progression && <small className="sh-rest-hint">Klassen änderst du beim Aufstieg. Der Einzelklassen-Editor ist für diesen Bogen gesperrt.</small>}
            {!mayRest && <small className="sh-rest-hint">Rasten löst der Spielleiter aus</small>}
          </div>
        )}
      </header>

      {showXp && (
        <div className="sh-xp">
          <span className="sh-label">XP</span>
          <span className="sh-xp-bar"><span style={{ width: `${xpPct}%` }} /></span>
          <span className="sh-xp-num">{xp.toLocaleString("de-AT")}{c.level < 20 && ` / ${xpNext.toLocaleString("de-AT")}`}</span>
          {canEdit && (
            <form className="sh-xp-add" onSubmit={(e) => { e.preventDefault(); const n = Math.floor(Number(xpAdd) || 0); if (n) patch({ xp: Math.max(0, xp + n) }); setXpAdd(""); }}>
              <input type="number" inputMode="numeric" value={xpAdd} placeholder="+XP" aria-label="XP hinzufügen" onChange={(e) => setXpAdd(e.target.value)} />
            </form>
          )}
        </div>
      )}

      {dice && !!c.pendingHitDiceRecovery && <DiceRecovery key={id + JSON.stringify(dice.spent) + dice.recoverable}
        dice={dice} save={resolveDice} />}
      {canEdit && !isDm && c.pendingLevelUp && c.level < 20 && (
        <div className="sh-levelup-banner">
          <span><strong>Stufenaufstieg freigegeben!</strong> Der DM hat die Gruppe auf die nächste Stufe gebracht.</span>
          <button className="primary" onClick={levelUp}>Stufenaufstieg starten</button>
        </div>
      )}

      {canEditHunter && hunterMissing.length > 0 && (
        <div className="sh-banner">
          <span>Hunter: Auf diesem Bogen fehlen noch Unterklassen-Entscheidungen.</span>
          <button className="primary" onClick={() => { prepareHunterChoice(); setHunterDialog("repair"); }}>Hunter-Optionen wählen</button>
        </div>
      )}
      {canEdit && terrains.length > 0 && ((c.className === "Druid" && !c.landTerrain) || hasRestChoice) && (
        <div className="sh-banner">
          <span>{hasRestChoice ? "Lange Rast beendet: Du kannst deinen Landtyp behalten oder wechseln." : "Circle of the Land: Wähle dein Gelände für die Circle Spells."}</span>
          <button className="primary" onClick={() => openLand("choice")}>{hasRestChoice ? "Landtyp nach Rast wählen" : "Gelände wählen"}</button>
        </div>
      )}
      {canEdit && pGains.bonusCantrips > 0 && !c.landBonusCantrip && (
        <div className="sh-banner">
          <span>Circle of the Land: Dir steht ein zusätzlicher Druid-Cantrip zu.</span>
          <button className="primary" onClick={() => openLand("cantrip")}>Bonus-Cantrip wählen</button>
        </div>
      )}
      {canEdit && !c.subclass && classLevel >= subclassLevelFor(c.className, c.ruleset) && subclassOptions(c.className, imported, true, R.id).length > 0 && !pending && (
        <div className="sh-banner">
          <span>Ab Stufe {subclassLevelFor(c.className, c.ruleset)} hast du eine Unterklasse.</span>
          <button className="primary" onClick={() => setWizard({ mode: "subclass", expected: c, id, method: "average" })}>Unterklasse wählen</button>
        </div>
      )}

      {pending && !isDm && (
        <div className="sh-banner pending">
          <span>⏳ Wartet auf Freigabe durch den DM: {labelKeys(Object.keys(pending.changes ?? {}))}</span>
          {canEdit && !isDemo && <button onClick={withdrawPending}>Antrag zurückziehen</button>}
        </div>
      )}

      {isDm && (
        <section className="card sh-dm">
          <h3>DM</h3>
          {pending ? (
            <div className="sh-dm-block">
              <h4 className="sh-sub">Änderungsantrag von {pending.byName || playerName || "Spieler"} · {new Date(pending.at).toLocaleString("de-AT", { dateStyle: "short", timeStyle: "short" })}</h4>
              <dl className="sh-dl sh-diff">
                {Object.entries(pending.changes ?? {}).map(([k, v]) => (
                  <div key={k}>
                    <dt>{labelKeys([k])}</dt>
                    <dd><span className="sh-old">{fmtVal((c as unknown as Record<string, unknown>)[k])}</span> → <strong>{fmtVal(v)}</strong></dd>
                  </div>
                ))}
              </dl>
              <div className="row">
                <button className="primary" onClick={approvePending}>Freigeben</button>
                <button className="danger" onClick={rejectPending}>Ablehnen</button>
              </div>
            </div>
          ) : <p className="muted">Kein offener Änderungsantrag.</p>}

          <div className="sh-dm-block">
            <div className="sh-dm-head">
              <h4 className="sh-sub">Würfe in dieser Kampagne</h4>
              {dmRolls.some((r) => !r.reset) && (
                <button className="sh-mini" onClick={() => resetPlayerRolls(dmRolls.filter((r) => !r.reset && /^ab\d$/.test(r.key)))}>Attributswürfe zurücksetzen</button>
              )}
            </div>
            {dmRolls.length === 0 && <p className="muted">Noch keine gespeicherten Würfe.</p>}
            {dmRolls.map((r) => (
              <div key={r.key} className="sh-roll-row">
                <span className="sh-roll-label">{r.label || r.key}</span>
                <span className="sh-roll-dice">
                  {r.dice.map((d, i) => <span key={i} className={`sh-roll-die ${i === r.drop ? "dropped" : ""}`}>{d}</span>)}
                </span>
                <strong>{r.reset ? "↺" : r.total}</strong>
                <small className="muted">
                  {fmtTime(r.at)}{r.resets ? ` · ${r.resets}× zurückgesetzt${r.resetAt ? ` (zuletzt ${fmtTime(r.resetAt)})` : ""}` : ""}
                  {r.reset ? " · darf neu würfeln" : ""}
                  {r.history?.length ? ` · früher: ${r.history.map((h) => h.total).join(", ")}` : ""}
                </small>
                {!r.reset && <button className="sh-mini" onClick={() => resetPlayerRolls([r])} aria-label={`${r.label} zurücksetzen`}>↺</button>}
              </div>
            ))}
          </div>
        </section>
      )}

      {(isDm || ownSheet) && changeLog.length > 0 && (
        <details className="card sh-history">
          <summary>Änderungsverlauf ({changeLog.length})</summary>
          {changeLog.map((h) => (
            <div key={h.id} className="sh-log">
              <span className="muted">{h.at ? h.at.toDate().toLocaleString("de-AT", { dateStyle: "short", timeStyle: "short" }) : "…"}</span>
              <strong>{h.byName || (h.by === ownerUid ? "Spieler" : "DM")}</strong>
              <span>{h.summary || labelKeys(h.changes ?? [])}{h.pending ? " ⏳" : ""}</span>
            </div>
          ))}
        </details>
      )}

      <div className="sh-grid">
        <div className="sh-area-abil">{abilityBoxes}</div>
        <div className="sh-area-left">{savesSenses}{skillsBlock}</div>
        <div className="sh-area-mid">
          {combatStats}
          {desk && <section className="card sh-actions-card"><h3>Aktionen</h3>{actionsPanel}</section>}
        </div>
        <div className="sh-area-right">
          <section className="card sh-tabs-card">
            <nav className="tabs sh-tabs" role="tablist" ref={tabBar}>
              {tabList.map(([k, label]) => (
                <button key={k} role="tab" aria-selected={activeTab === k} className={activeTab === k ? "active" : ""} onClick={() => setTab(k)}>{label}</button>
              ))}
            </nav>
            <div className="sh-tabpanel" role="tabpanel" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
              {panels[activeTab]}
            </div>
          </section>
        </div>
      </div>

      {sheet === "hp" && canEdit && (
        <HitPointDialog key={channelId} current={c} rules={R} close={() => setSheet("")}
          commit={async (expected, action, options) => {
            if (!isDemo && !ownerUid) throw new Error("Charakter noch nicht geladen.");
            const result = isDemo ? resolveHpChange(c, R, action, options)
              : await claimHpChange(characterRef(ownerUid!, id), expected, R, action, options);
            if (isDemo) patch(result.patch);
            const { check, roll, relentless } = result;
            if (result.endurance && !roll) {
              showToast({ label: RELENTLESS_ENDURANCE_KEY, detail: "1 HP statt 0 · Verbraucht bis zur langen Rast" });
            }
            if (roll) {
              let label: string;
              if (relentless) {
                label = "Relentless Rage · SG " + relentless.dc + " · " + result.patch.currentHp + " HP";
              } else if (check?.kind === "save") {
                const outcome = roll.total >= check.dc ? "gehalten" : "verloren";
                label = ("Konzentration " + outcome + " · SG " + check.dc + " · " + check.spell).slice(0, 120);
              } else return;
              announce(roll, label, "save");
              rollToast({ label, total: roll.total, detail: "CON · " + roll.expression + " · " + roll.rolls.map(d => d.value).join(", ") });
            }
          }} />
      )}

      {sheet === "short" && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => !shortRestBusy && !hunterBusy && setSheet("")}>
          <div className="sh-sheet tall" role="dialog" aria-label="Kurze Rast" onClick={(e) => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>Kurze Rast · {shortLabel}</h3><button className="sh-x" aria-label="Schließen" disabled={shortRestBusy || hunterBusy} onClick={() => setSheet("")}>×</button></div>
            <div className="sh-sheet-hp"><strong>{c.currentHp}</strong> / {effectiveMaxHp} HP</div>
            {fatigueAfterShort !== undefined && <p className="sh-center-text">Tireless · Exhaustion: {exhaustion} → {fatigueAfterShort}</p>}
            <p className="muted sh-center-text">Hit Dice übrig: <strong>{diceLabel ?? `${c.level - hitDiceUsed}/${c.level} · d${hitDie}`}</strong> (CON {fmtMod(mod(abil.con))})</p>
            {dice && !!c.pendingHitDiceRecovery ? <p>Wähle zuerst im Charakterbogen aus, welche Hit Dice zurückkehren.</p>
              : Object.entries(dice?.pools ?? { [hitDie]: c.level }).map(([size, total]) =>
                <button key={size} onClick={() => spendHitDie(Number(size))}
                  disabled={shortRestBusy || hunterBusy || !mayRest || (dice?.spent[Number(size)] ?? hitDiceUsed) >= total || c.currentHp >= effectiveMaxHp}>
                  Hit Die würfeln (1d{size}{fmtMod(mod(abil.con))})</button>)}
            {recoveryChoices.map(({ title, counter, budget, options, selected, update, cost, daily }) => budget > 0 && (
              <fieldset key={counter} className="sh-recovery" disabled={shortRestBusy || hunterBusy || hunterChanged || !mayRest}>
                <legend>{title} · Spell Slots</legend>
                {usesUsed[counter]
                  ? <small className="muted">{daily ? "Heute verbraucht. Am nächsten Spieltag unter Aktionen zurücksetzen." : "Verbraucht bis zur nächsten langen Rast."}</small>
                  : !options.length ? <small className="muted">Keine geeigneten verbrauchten Spell Slots.</small>
                  : <>
                    <small className="muted" aria-live="polite">Gewählte Slot-Grade: {cost}/{budget} · {daily ? "1× pro Tag" : "1× pro langer Rast"}</small>
                    {options.map(({ key, spellLevel, used }) => (
                      <label key={key}>Grad {spellLevel} ({used} verbraucht)
                        <select value={selected[key] ?? 0} onChange={(e) => {
                          const count = Number(e.target.value);
                          update((prev) => {
                            const next = { ...prev };
                            if (count) next[key] = count; else delete next[key];
                            return next;
                          });
                        }}>
                          {Array.from({ length: Math.min(used, Math.floor(budget / spellLevel)) + 1 },
                            (_, n) => <option key={n} value={n}>{n}</option>)}
                        </select>
                      </label>
                    ))}
                  </>}
              </fieldset>
            ))}
            {restoration && <fieldset className="sh-recovery" disabled={shortRestBusy || hunterBusy || hunterChanged || !mayRest}>
              <legend>Sorcerous Restoration</legend>
              {restoration.used ? <small className="muted">Verbraucht bis zur nächsten langen Rast.</small>
                : !restoration.max ? <small className="muted">Keine Sorcery Points verbraucht.</small>
                : <>
                  <small className="muted">{restoration.spent} verbraucht · 1× pro langer Rast</small>
                  <label>Sorcery Points zurückgewinnen
                    <select value={restorePoints} onChange={e => setRestorePoints(Number(e.target.value))}>
                      {Array.from({ length: restoration.max + 1 }, (_, n) =>
                        <option key={n} value={n}>{n === 0 ? "0 – Aufheben" : n}</option>)}
                    </select>
                  </label>
                </>}
            </fieldset>}
            {recoveryProblem && <div>
              <p role="alert">{recoveryProblem}</p>
              <button disabled={shortRestBusy} onClick={resetRecovery}>{restorePoints ? "Erholung zurücksetzen" : "Slot-Auswahl zurücksetzen"}</button>
            </div>}
            {hunterCanSwap && hasRecoveryOptions && <p className="muted">
              Für einen Wechsel der Hunter-Optionen müssen alle Erholungswerte auf 0 stehen.
            </p>}
            {hunterCanSwap && <fieldset className="sh-hunter-options" disabled={hunterBusy || shortRestBusy || recovering || !mayRest}>
              <legend>Hunter · Optionen behalten oder wechseln</legend>
              <HunterChoice groups={hunterOptions} value={hunterDraft} edition={R.id} onChange={setHunterDraft} />
            </fieldset>}
            {hunterChanged && hasRecoveryOptions && <button disabled={hunterBusy}
              onClick={() => setHunterDraft(ranger?.hunterChoices ?? {})}>Hunter-Auswahl zurücksetzen</button>}
            {hunterIncomplete && <p role="alert">Bitte wähle alle verfügbaren Hunter-Optionen.</p>}
            {(hunterCanSwap && hunterError) && <p role="alert">{hunterError}</p>}
            {shortRestError && <p role="alert">{shortRestError}</p>}
            {!mayRest && <p role="alert">Rasten löst der Spielleiter aus.</p>}
            <button className="primary" disabled={!mayRest || shortRestBusy || hunterBusy || hunterIncomplete || (hunterChanged && recovering) || !!recoveryProblem}
              onClick={finishShortRest}>Rast beenden</button>
            <small className="muted">{hasPact(c) ? "Pact Slots und " : ""}Fähigkeiten werden gemäß ihrer Rastregel erneuert.</small>
          </div>
        </div>
      )}

      {sheet === "manage" && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => closeManage()}>
          <div className="sh-sheet tall" role="dialog" aria-label="Zauber verwalten" onClick={(e) => e.stopPropagation()}>
            <div className="sh-sheet-head">
              <h3>{lvlDraft ? `Level Up auf ${pLevel}: Zauber` : "Zauber verwalten"}</h3>
              <button className="sh-x" aria-label="Schließen" onClick={() => closeManage()}>×</button>
            </div>
            {lvlDraft && (
              <div className="sh-lvl-draft">
                <span>Wähle die neuen Zauber für Level {pLevel}. Erst mit „Level Up abschließen“ wird alles gespeichert.</span>
                <button className="primary" disabled={!!pSecrets?.problem} onClick={finishLevelUp}>Level Up abschließen</button>
              </div>
            )}
            {spellsLocked && (
              <p className="sh-lock-hint">🔒 In dieser Kampagne änderst du Zauber beim Level Up{!c.progression && " oder per Antrag an den DM (Bearbeiten)"}.
                {isWizard ? " Vorbereiten geht jederzeit." : ""}</p>
            )}
            <div className="sh-limits">
              {pCantripMax > 0 && <span className={pCantripCount > pCantripMax ? "over" : ""}>Cantrips {pCantripCount}/{pCantripMax}</span>}
              {isWizard && <span className={pBookCount > pBookMax ? "over" : ""}>Spellbook {pBookCount}/{pBookMax}</span>}
              <span className={pLeveledCount > pPrepMax ? "over" : ""}>{spellCountLabel} {pLeveledCount}/{pPrepMax}</span>
              <span>bis Grad {pMaxSpellLevel}</span>
            </div>
            {pSecrets && <p className="muted" data-testid="bard-secrets"><strong>Magical Secrets:</strong> {pSecrets.hint}</p>}
            {pSecrets?.problem && <p className="sh-error" role="alert">{pSecrets.problem}</p>}
            {pGains.prepared.size > 0 && <p className="muted">Immer vorbereitet (zählt nicht zum Limit): {[...pGains.prepared].join(", ")}.</p>}
            {pSpells.some(n => pGains.temporary.has(n)) && <p className="muted">Bei doppelt gewählten Circle Spells kannst du den normalen Platz freigeben. Solange das Land aktiv ist, bleiben sie vorbereitet.</p>}
            {savantSpells.length > 0 && <p className="muted">Evocation Savant: zusätzliche Spellbook-Einträge; Vorbereitung zählt zum normalen Limit.</p>}
            <input value={search} placeholder="Zauber suchen" aria-label="Zauber suchen" onChange={(e) => setSearch(e.target.value)} />
            <div className="sh-picker">
              {pickLevels.map((l) => {
                const list = pickable.filter((s) => s.level === l && (!q || s.name.toLowerCase().includes(q))).sort((a, b) => a.name.localeCompare(b.name));
                if (!list.length) return null;
                return (
                  <div key={l}>
                    <h4 className="sh-sub">{l === 0 ? "Cantrips" : `Grad ${l}`}</h4>
                    {list.map((s) => {
                      const isSavant = savantSpells.includes(s.name);
                      const has = isSavant || pSpells.includes(s.name);
                      const full = spellPickFull(s.name, l);
                      return (
                        <div key={s.name} className="sh-pick">
                          <label className="sh-pick-main">
                            <input type="checkbox" checked={has} disabled={isSavant || spellsLocked || (!has && full)} onChange={() => togglePick(s.name, l)} />
                            <span>{s.name}{s.concentration && <span className="sh-badge">C</span>}{s.ritual && <span className="sh-badge r">R</span>}
                              <small>{s.school} · {s.castingTime}{isSavant && " · Evocation Savant"}{pGains.temporary.has(s.name) && " · auch durch aktives Land vorbereitet"}</small></span>
                          </label>
                          {isWizard && l > 0 && has && (
                            <button className={`sh-toggle sm ${pPrepared.includes(s.name) ? "on" : ""}`}
                              disabled={!pPrepared.includes(s.name) && pLeveledCount >= pPrepMax} onClick={() => togglePrepared(s.name)}>
                              {pPrepared.includes(s.name) ? "Vorbereitet" : "Vorbereiten"}
                            </button>
                          )}
                          <button className="sh-x" aria-label={`${s.name} Details`} onClick={() => { setDetailSource("class"); setDetail(s.name); }}>ⓘ</button>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
              {hbSpells.length > 0 && (
                <div>
                  <h4 className="sh-sub">Homebrew (von der Kampagne erlaubt)</h4>
                  {hbSpells.filter((e) => !q || e.name.toLowerCase().includes(q)).map((e) => (
                    <div key={e.name} className="sh-pick">
                      <label className="sh-pick-main">
                        <input type="checkbox" checked={pSpells.includes(e.name)} disabled={spellsLocked || (!pSpells.includes(e.name) && spellPickFull(e.name, e.level ?? 1))} onChange={() => togglePick(e.name, e.level ?? 1)} />
                        <span>{e.name}<span className="sh-badge hb">HB</span><small>Grad {e.level ?? "?"} · {e.source}</small></span>
                      </label>
                    </div>
                  ))}
                </div>
              )}
              {unavailableSpells.length > 0 && (
                <div>
                  <h4 className="sh-sub">Nicht mehr erlaubt</h4>
                  {unavailableSpells.map((s) => (
                    <div key={s} className="sh-pick">
                      <span className="sh-pick-main">{s}</span>
                      <button className="sh-mini" disabled={spellsLocked} onClick={() => togglePick(s, 1)}>Entfernen</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {prepDraft && ownerUid && <SpellPreparation track={prepDraft.track} expected={prepDraft.expected} rules={R} onClose={() => setPrepDraft(undefined)}
        onSave={async picks => {
          const target = characterRef(ownerUid, id);
          await runTransaction(target.firestore, async tx => {
            const current = (await tx.get(target)).data() as Sheet | undefined;
            if (!current) throw new Error("Charakter nicht gefunden.");
            const { track, expected } = prepDraft;
            const update = track === "Wizard"
              ? { "progression.secondary.Wizard.preparedSpells": checkedPreparation(R, current, expected, picks) }
              : { [`progression.secondary.${track}.spells`]: checkedDivinePreparation(R, current, expected, track, picks) };
            tx.update(target, { ...update, updatedAt: Date.now() });
          });
          showToast({ label: prepDraft.track, detail: "Vorbereitung gespeichert" });
        }} />}

      {wizardRest && <WizardRest expected={wizardRest} description={restText} mayRest={mayRest}
        alternative={restAlternative} onClose={() => setWizardRest(undefined)}
        onSave={async (from, to) => {
          await saveRest(current => ({
            ...longRestPatch(current),
            ...(from && wizardRestPatch(current, wizardRest, from, to)),
          }));
          restToast();
        }} />}

      {hunterDialog && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!hunterBusy) setHunterDialog(undefined); }}>
          <div className="sh-sheet" role="dialog" aria-modal="true" aria-labelledby="hunter-dialog-title" onClick={e => e.stopPropagation()}
            onKeyDown={e => { if (e.key === "Escape" && !hunterBusy) setHunterDialog(undefined); }}>
            <div className="sh-sheet-head"><h3 id="hunter-dialog-title">{hunterDialog === "long" ? "Lange Rast · Hunter" : "Hunter-Optionen"}</h3>
              <button className="sh-x" aria-label="Schließen" autoFocus disabled={hunterBusy} onClick={() => setHunterDialog(undefined)}>×</button></div>
            {hunterDialog === "long" && <p className="muted">{restText} Du kannst deine Hunter-Optionen behalten oder wechseln.</p>}
            <fieldset className="sh-hunter-options" disabled={hunterBusy || (hunterDialog === "long" && !mayRest)}>
              <legend>{hunterDialog === "long" ? "Hunter · Optionen behalten oder wechseln" : "Fehlende Optionen wählen"}</legend>
              <HunterChoice groups={hunterDialog === "long" ? hunterOptions : hunterMissing} value={hunterDraft} edition={R.id} onChange={setHunterDraft} />
            </fieldset>
            {hunterDialog === "long" && canChooseLand && <button disabled={hunterBusy || !mayRest}
              onClick={() => { setHunterDialog(undefined); openLand("rest"); }}>Stattdessen: Circle of the Land</button>}
            {hunterIncomplete && <p role="alert">Bitte wähle alle verfügbaren Hunter-Optionen.</p>}
            {hunterError && <p role="alert">{hunterError}</p>}
            <button className="primary" disabled={hunterBusy || (hunterDialog === "long" ? !mayRest || hunterIncomplete
              : hunterMissing.some(group => !hunterPick(group, hunterDraft)))} onClick={() => void finishHunterChoice(hunterDialog)}>
              {hunterDialog === "long" ? "Lange Rast abschließen" : "Auswahl speichern"}
            </button>
          </div>
        </div>
      )}

      {masteryDialog && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!masteryBusy) setMasteryDialog(undefined); }}>
          <div className="sh-sheet tall" role="dialog" aria-modal="true" aria-labelledby="mastery-dialog-title" onClick={e => e.stopPropagation()}
            onKeyDown={e => { if (e.key === "Escape" && !masteryBusy) setMasteryDialog(undefined); }}>
            <div className="sh-sheet-head"><h3 id="mastery-dialog-title">{masteryDialog === "rest" ? "Lange Rast · Weapon Mastery" : "Weapon Mastery"}</h3>
              <button className="sh-x" aria-label="Schließen" autoFocus disabled={masteryBusy} onClick={() => setMasteryDialog(undefined)}>×</button></div>
            {masteryDialog === "rest" ? <>
              <p className="muted">{restText} Du kannst deine Auswahl für jede Klasse einzeln ändern oder alles behalten.</p>
              {restTracks.map(({ className, original }, index) => (
                <details key={className} className="wm-track" data-testid={`mastery-track-${className}`} open={index === 0}>
                  <summary>{className} · {masteryDraft[className].length}/{original.length}</summary>
                  <WeaponMasteryChoice className={className} count={original.length} value={masteryDraft[className]}
                    onChange={next => setMasteryDraft(prev => ({ ...prev, [className]: next }))}
                    highlight={carriedWeapons} disabled={masteryBusy} original={original}
                    swapLimit={masterySwapLimit(className, original.length)} />
                </details>
              ))}
            </> : <WeaponMasteryChoice className={c.className} count={masteryMax} value={fillDraft}
              onChange={next => setMasteryDraft({ [c.className]: next })} fixed={masteries}
              highlight={carriedWeapons} disabled={masteryBusy} />}
            {repeatedMastery && <p className="sh-error" role="alert">Diese Wahl hast du bereits in einer anderen Klasse. Wähle eine andere Waffenart.</p>}
            {masteryError && <p className="sh-error" role="alert">{masteryError}</p>}
            <button className="primary" disabled={masteryBusy || repeatedMastery || incompleteMastery || (masteryDialog === "rest" && !mayRest)} onClick={() => void commitMastery()}>
              {masteryDialog === "rest" ? "Lange Rast abschließen" : "Auswahl speichern"}
            </button>
          </div>
        </div>
      )}

      {landDialog && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!landBusy) setLandDialog(undefined); }}>
          <div className="sh-sheet" role="dialog" aria-modal="true" aria-labelledby="land-dialog-title" onClick={e => e.stopPropagation()}
            onKeyDown={e => { if (e.key === "Escape" && !landBusy) setLandDialog(undefined); }}>
            <div className="sh-sheet-head"><h3 id="land-dialog-title">{landDialog === "rest" ? "Lange Rast" : "Circle of the Land"}</h3>
              <button className="sh-x" aria-label="Schließen" autoFocus disabled={landBusy} onClick={() => setLandDialog(undefined)}>×</button></div>
            {landDialog === "rest" && <p className="muted">{restText}</p>}
            {landDialog === "cantrip"
              ? <LandCantripChoice options={landCantripChoices(c.spells ?? [], cantripMax)} value={cantripPick} onChange={setCantripPick} />
              : <>
                {terrainSource.className !== c.className && <p className="muted">Druid {terrainSource.level} · Circle of the Land</p>}
                <TerrainChoice options={terrains} value={terrainPick} onChange={setTerrainPick} edition={R.id}
                  level={terrainSource.level} disabled={landBusy} />
              </>}
            {landError && <p className="sh-error" role="alert">{landError}</p>}
            <button className="primary" disabled={landBusy || (landDialog === "rest" && (!mayRest || !canChooseLand))
              || (landDialog === "cantrip" ? !cantripPick : !terrainPick)} onClick={() => void commitLand()}>
              {landDialog === "rest" ? "Lange Rast abschließen" : "Auswahl speichern"}
            </button>
          </div>
        </div>
      )}

      {reroll && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!recoveryBusy.current) setSaveFor(undefined); }}>
          <div className="sh-sheet tall sh-inspiration" role="dialog" aria-label="Indomitable" onClick={e => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>Indomitable</h3>
              <button className="sh-x" aria-label="Schließen" disabled={claimingRecovery} onClick={() => setSaveFor(undefined)}>×</button>
            </div>
            <p>Fighter {reroll.level} · <strong>{reroll.max - reroll.used}/{reroll.max} übrig</strong></p>
            <p>Wähle den misslungenen Rettungswurf. Das neue Ergebnis zählt, auch wenn es niedriger ist.</p>
            {!!reroll.bonus && <p>Fighter-Bonus +{reroll.bonus} bereits eingerechnet.</p>}
            {saveEffect.notes.length > 0 && <p className="muted">{saveEffect.notes.join(" · ")}</p>}
            <div className="sh-slotpick sh-reroll">
              {ABILITIES.map(a => <button key={a} aria-label={"Indomitable " + ABBR[a]}
                disabled={claimingRecovery || !!castError || reroll.used >= reroll.max}
                onClick={() => void performFighterAction(a)}>
                {ABBR[a]} <strong>{fmtMod(saveBonus(a) + reroll.bonus + saveEffect.bonus)}</strong>
              </button>)}
            </div>
            {castError && <p className="sh-error" role="alert">{castError} Öffne Indomitable erneut.</p>}
          </div>
        </div>
      )}

      {mind?.mind && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!recoveryBusy.current) setMindFor(undefined); }}>
          <div className="sh-sheet tall sh-inspiration" role="dialog" aria-label="Tactical Mind" onClick={e => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>Tactical Mind</h3>
              <button className="sh-x" aria-label="Schließen" disabled={claimingRecovery} onClick={() => setMindFor(undefined)}>×</button>
            </div>
            <p>Fighter {mind.level} · Second Wind: <strong>{mind.max - mind.used}/{mind.max} übrig</strong></p>
            <p>Addiere 1d10 zum misslungenen Attributswurf. Du erhältst keine TP und bewegst dich nicht mit Tactical Mind.</p>
            <label className="sh-hands-number">Fehlende Punkte
              <input type="number" inputMode="numeric" min={1} step={1} placeholder="?" value={mindGap}
                disabled={claimingRecovery} onChange={e => setMindGap(e.currentTarget.value)} />
            </label>
            <p className={invalidMind ? "sh-error" : "muted"}>{invalidMind ? "Gib eine ganze Zahl ab 1 ein."
              : mindNeeded === undefined ? "Unbekannt? Leer lassen und bei Misserfolg die Nutzung selbst am Zähler zurückgeben."
              : "Bleibt der Wurf erfolglos, behältst du die Nutzung automatisch."}</p>
            {castError && <p className="sh-error" role="alert">{castError} Öffne Tactical Mind erneut.</p>}
            <button disabled={claimingRecovery || !!castError || invalidMind || mind.used >= mind.max}
              onClick={() => void applyWind(false)}>Tactical Mind würfeln</button>
          </div>
        </div>
      )}
      {openingForm && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!recoveryBusy.current) setFormFor(undefined); }}>
          <div className="sh-sheet tall sh-inspiration" role="dialog" aria-label={LARGE_FORM} onClick={e => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>Large Form</h3></div>
            <p>Als Bonusaktion wirst du Large. Du erhältst <strong>+10 ft Speed</strong> und Vorteil auf Stärkeproben.</p>
            <p>Nach 10 Spielminuten oder früher ohne Aktion beenden. Erst nach langer Rast wieder verfügbar.</p>
            <label className="sh-hp-critical">
              <input type="checkbox" checked={openingForm.room} disabled={claimingRecovery || !!castError}
                onChange={e => setFormFor({ ...openingForm, room: e.target.checked })} />
              Genug Platz für Large
            </label>
            {castError && <p className="sh-error" role="alert">{castError}</p>}
            <div className="sh-sheet-btns">
              <button disabled={claimingRecovery} onClick={() => setFormFor(undefined)}>Abbrechen</button>
              <button className="primary" disabled={!openingForm.room || claimingRecovery || !!castError}
                onClick={() => void changeForm(true)}>Verwandeln</button>
            </div>
          </div>
        </div>
      )}
      {boon && giantFor && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!recoveryBusy.current) setGiantFor(undefined); }}>
          <div className="sh-sheet tall sh-inspiration" role="dialog" aria-label={GIANT_KEY} onClick={e => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>{boon.choice.name}</h3></div>
            <p>{boon.choice.detail}</p>
            {giantHit && <label className="sh-hp-critical">
              <input type="checkbox" checked={giantFor.critical} disabled={claimingRecovery || !!castError}
                onChange={e => setGiantFor({ ...giantFor, critical: e.target.checked })} />
              Kritischer Treffer
            </label>}
            {giantDice && <p>Wurf: <strong>{giantDice}</strong></p>}
            <p>{boon.choice.id === "Stone" ? "Reduktion vor der Schadenseingabe abziehen." : "Effekt am Tisch anwenden."}</p>
            <p>Übrig: {boon.max - boon.used} von {boon.max} · Zurück nach langer Rast</p>
            {castError && <p className="sh-error" role="alert">{castError}</p>}
            <div className="sh-sheet-btns">
              <button disabled={claimingRecovery} onClick={() => setGiantFor(undefined)}>Abbrechen</button>
              <button className="primary" disabled={claimingRecovery || !!castError} onClick={() => void applyGiant()}>Einsetzen</button>
            </div>
          </div>
        </div>
      )}

      {rushSource && openingRush && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!recoveryBusy.current) setRushFor(undefined); }}>
          <div className="sh-sheet tall sh-inspiration" role="dialog" aria-label={ADRENALINE_KEY} onClick={e => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>{ADRENALINE_KEY}</h3></div>
            <p>Dash als Bonusaktion · <strong>+{dash} ft</strong> in diesem Zug. Bewegung am Tisch ausführen.</p>
            <div className="sh-sheet-hp"><strong>{openingRush.max}</strong> temporäre HP</div>
            {!!rushSource.tempHp && <p>Du hast bereits {rushSource.tempHp} temporäre HP. Die Werte werden nicht addiert.
              Auch wenn du die bisherigen HP behältst, verbrauchst du eine Nutzung.</p>}
            <p>Übrig: {openingRush.max - openingRush.used} von {openingRush.max} · Zurück nach kurzer oder langer Rast</p>
            {castError && <p className="sh-error" role="alert">{castError}</p>}
            <div className="sh-sheet-btns">
              {!!rushSource.tempHp && <button disabled={claimingRecovery || !!castError}
                onClick={() => void applyRush("keep")}>Behalten</button>}
              <button className="primary" disabled={claimingRecovery || !!castError}
                onClick={() => void applyRush("replace")}>{rushSource.tempHp ? "Ersetzen" : "Einsetzen"}</button>
              <button disabled={claimingRecovery} onClick={() => setRushFor(undefined)}>Abbrechen</button>
            </div>
          </div>
        </div>
      )}

      {tempOffer && canEdit && (
        <div className="sh-sheet-backdrop">
          <div className="sh-sheet tall sh-inspiration" role="dialog" aria-label="Tireless">
            <div className="sh-sheet-head"><h3>Tireless</h3></div>
            <div className="sh-sheet-hp"><strong data-testid="tireless-amount">{tempOffer.total}</strong> neue temporäre HP</div>
            <p>Du hattest {tempOffer.sheet.tempHp} temporäre HP. Die Werte werden nicht addiert. Die Nutzung ist bereits verbraucht.</p>
            {castError && <p className="sh-error" role="alert">{castError}</p>}
            <div className="sh-sheet-btns">
              <button disabled={claimingRecovery} onClick={() => setTempOffer(undefined)}>Behalten</button>
              <button className="primary" disabled={claimingRecovery || !!castError} onClick={() => void replaceTireless()}>Ersetzen</button>
            </div>
          </div>
        </div>
      )}

      {openingRage && rageFor && !openingMonk && canEdit && (
        <RageDialog pool={openingRage} choice={rageFor.choice} initiative={rageFor.initiative}
          concentration={rageFor.sheet.concentration} busy={claimingRecovery} error={castError}
          close={() => setRageFor(undefined)} confirm={() => void applyRage()} />
      )}

      {openingMonk && monkFor && canEdit && (
        <MonkInitiativeDialog pool={openingMonk} initiative={monkFor.initiative} busy={claimingRecovery}
          error={castError} close={() => { setCastError(""); setMonkFor(undefined); }} choose={kind => void applyMonk(kind)} />
      )}

      {inspiration && bardFor && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!recoveryBusy.current) setBardFor(undefined); }}>
          <div className="sh-sheet tall sh-inspiration" role="dialog" aria-label={BARDIC_KEY} onClick={e => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>Bardic Inspiration</h3>
              <button className="sh-x" aria-label="Schließen" disabled={claimingRecovery} onClick={() => setBardFor(undefined)}>×</button>
            </div>
            <p>Bard {inspiration.level} · <strong>d{inspiration.die} · {inspiration.max - inspiration.used}/{inspiration.max} übrig</strong>
              {inspiration.level >= 5 ? " · Kurze oder lange Rast" : " · Lange Rast"}</p>
            {castError && <p className="sh-error" role="alert">{castError} Öffne Bardic Inspiration erneut.</p>}
            <fieldset className="sh-channel" aria-label="Inspiration verwenden" disabled={claimingRecovery || !!castError}>
              <h4>Bonusaktion · 60 ft.</h4>
              <p>{inspiration.old
                ? "Ein anderes Wesen, das dich hört. 10 Minuten: Bei einem Attributswurf, Angriff oder Rettungswurf vor Bekanntgabe des Ergebnisses addieren."
                : "Ein anderes Wesen, das dich sieht oder hört. 1 Stunde: Nach einem misslungenen D20 Test addieren."}</p>
              <p className="muted">Nur ein Inspirationswürfel pro Wesen. Das Ziel notiert und würfelt ihn selbst.</p>
              <div className="sh-slotpick">
                <button className="sh-patron" aria-label="Inspiration verleihen" disabled={inspiration.used >= inspiration.max}
                  onClick={() => void applyInspiration({ kind: "give" })}><strong>Inspiration verleihen · d{inspiration.die}</strong></button>
              </div>
              {inspiration.cutting && <>
                <h4>Cutting Words · Reaktion</h4>
                <p>Sichtbares Wesen in 60 ft. · {inspiration.old
                  ? "Vor Bekanntgabe des Ergebnisses vom Angriff oder Attributswurf abziehen, bei Schaden vor dem Austeilen. Wirkt nicht, wenn das Ziel dich nicht hört oder gegen Charmed immun ist."
                  : "Vom Schadenswurf oder von einem erfolgreichen Angriff oder Attributswurf abziehen."}</p>
                <div className="sh-slotpick">
                  <button className="sh-patron" aria-label="Cutting Words" disabled={inspiration.used >= inspiration.max}
                    onClick={() => void applyInspiration({ kind: "cutting" })}><strong>Cutting Words · −1d{inspiration.die}</strong></button>
                </div>
              </>}
              {inspiration.peerless && <>
                <h4>Peerless Skill</h4>
                {inspiration.old ? <p>Beim eigenen Attributswurf vor Bekanntgabe des Ergebnisses addieren.</p> : <>
                  <p>Nach einem misslungenen eigenen Angriff oder Attributswurf. Eine natürliche 1 beim Angriff bleibt ein Fehlschlag – dafür keine Nutzung abziehen.</p>
                  <label className="sh-hands-number">Fehlende Punkte
                    <input type="number" inputMode="numeric" min={1} step={1} placeholder="?"
                      value={peerlessGap} onChange={e => setPeerlessGap(e.currentTarget.value)} />
                  </label>
                  <p className={invalidGap ? "sh-error" : "muted"}>{invalidGap ? "Gib eine ganze Zahl ab 1 ein."
                    : needed === undefined ? "Unbekannt? Leer lassen und bei Misserfolg die Nutzung selbst am Zähler zurückgeben."
                    : "Bleibt der Wurf erfolglos, behältst du die Nutzung automatisch."}</p>
                </>}
                <div className="sh-slotpick">
                  <button className="sh-patron" aria-label="Peerless Skill" disabled={inspiration.used >= inspiration.max || invalidGap}
                    onClick={() => void applyInspiration({ kind: "peerless" })}><strong>Peerless Skill · +1d{inspiration.die}</strong></button>
                </div>
              </>}
              {inspiration.level >= (inspiration.old ? 20 : 18) && <>
                <h4>Superior Inspiration</h4>
                <p>Nur beim Initiativewurf: {inspiration.old ? "Bei leerem Vorrat eine Nutzung zurück." : "Auf bis zu zwei Nutzungen auffüllen."}</p>
                <div className="sh-slotpick">
                  <button className="sh-patron" aria-label="Superior Inspiration" disabled={!inspiration.superior}
                    onClick={() => void applyInspiration({ kind: "initiative" })}>
                    <strong>{inspiration.superior ? "Initiative · +" + inspiration.superior : "Keine Erholung nötig"}</strong>
                  </button>
                </div>
              </>}
              {inspiration.font && <>
                <h4>Font of Inspiration</h4>
                <p>Einen Zauberplatz gegen eine verbrauchte Nutzung tauschen. Keine Aktion nötig.</p>
                <div className="sh-slotpick">
                  {bardFor.slots.map(row => {
                    const left = row.total - (bardFor.sheet.slotsUsed?.[row.key] ?? 0);
                    const pactSlot = row.key === "pact";
                    const grade = "Grad " + row.spellLevel;
                    return <button key={row.key} aria-label={(pactSlot ? "Paktplatz" : grade) + " einsetzen"}
                      disabled={!inspiration.used || left <= 0}
                      onClick={() => void applyInspiration({ kind: "slot", key: row.key })}>
                      <strong>{pactSlot ? "Pakt · " : ""}{grade}</strong><small>{left}/{row.total} frei</small>
                    </button>;
                  })}
                </div>
              </>}
            </fieldset>
          </div>
        </div>
      )}
      {hands && canEdit && <HandsDialog pool={hands} error={castError} busy={claimingRecovery}
        close={() => { setHandsFor(undefined); setCastError(""); }} confirm={choice => void applyHands(choice)} />}
      {channel && channelFor === channelId && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!recoveryBusy.current) setChannelFor(undefined); }}>
          <div className="sh-sheet tall" role="dialog" aria-label="Channel Divinity (Cleric)" onClick={e => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>Channel Divinity</h3>
              <button className="sh-x" aria-label="Schließen" disabled={claimingRecovery} onClick={() => setChannelFor(undefined)}>×</button>
            </div>
            <p>Cleric {channel.level} · <strong>{channel.max - channel.used}/{channel.max} übrig</strong> · Magie-Aktion · 30 ft. · Heiliges Symbol</p>
            {castError && <p className="sh-error" role="alert">{castError}</p>}
            <fieldset className="sh-channel" aria-label="Effekt auswählen" disabled={claimingRecovery || channel.used >= channel.max}>
              <h4>Divine Spark · {sparkFormula(channel)}</h4>
              <p>Ein anderes sichtbares Wesen. Bei Schaden: KON SG {channel.dc}, bei Erfolg halber Schaden.</p>
              <div className="sh-slotpick">
                <button aria-label="Divine Spark: Heilung" onClick={() => void invokeChannel("heal")}>
                  <strong>Heilung</strong><small>{channel.supreme ? "Supreme Healing · " + (8 * channel.sparkDice + channel.wisdom) + " TP" : "TP zurück"}</small>
                </button>
                <button aria-label="Divine Spark: Radiant" onClick={() => void invokeChannel("radiant")}><strong>Radiant</strong><small>Schaden</small></button>
                <button aria-label="Divine Spark: Necrotic" onClick={() => void invokeChannel("necrotic")}><strong>Necrotic</strong><small>Schaden</small></button>
              </div>
              <h4>Turn Undead · WEI SG {channel.dc}</h4>
              <p>Gewählte Untote fliehen bei Misserfolg: Frightened und Incapacitated für 1 Minute. Endet bei Schaden am Ziel oder wenn du Incapacitated bist oder stirbst.</p>
              <div className="sh-slotpick">
                <button aria-label="Turn Undead" onClick={() => void invokeChannel("turn")}><strong>Turn Undead</strong><small>Ohne Schaden</small></button>
                {channel.searDice > 0 && <button aria-label="Turn Undead + Sear Undead" onClick={() => void invokeChannel("sear")}>
                  <strong>Mit Sear Undead</strong><small>{channel.searDice}d8 Radiant · beendet die Wirkung nicht</small>
                </button>}
                {channel.preserve > 0 && <button className="sh-patron" aria-label="Preserve Life" onClick={() => void invokeChannel("preserve")}>
                  <strong>Preserve Life · {channel.preserve} TP</strong>
                  <small>Auf Bloodied-Ziele verteilen, auch auf dich. Höchstens bis zur Hälfte der maximalen TP.</small>
                </button>}
              </div>
            </fieldset>
            <p className="muted">Jede Option kostet eine Nutzung. Rettungswürfe, TP und Zustände tragt ihr selbst ein.</p>
          </div>
        </div>
      )}
      {resurgence && resurgenceFor === id && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!recoveryBusy.current) setResurgenceFor(undefined); }}>
          <div className="sh-sheet tall" role="dialog" aria-label="Wild Resurgence" onClick={e => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>Wild Resurgence</h3>
              <button className="sh-x" aria-label="Schließen" disabled={claimingRecovery} onClick={() => setResurgenceFor(undefined)}>×</button>
            </div>
            <p>Wild Shape: <strong>{resurgence.remaining}/{resurgence.max} übrig</strong> · Keine Aktion nötig</p>
            {castError && <p className="sh-error" role="alert">{castError}</p>}
            <div className="sh-slotpick">
              <button className="sh-patron" aria-label="Grad-1-Slot erhalten" disabled={claimingRecovery || resurgence.granted || !resurgence.remaining}
                onClick={() => void exchangeShape("gain")}>
                <strong>1 Wild Shape → +1 Slot Grad 1</strong>
                <small>{resurgence.granted ? "Bereits genutzt · Lange Rast nötig" : "Einmal pro Langer Rast"}</small>
              </button>
            </div>
            <p className="muted">Nur wenn Wild Shape aufgebraucht ist: Tausche einen Slot gegen eine Nutzung. Einmal pro eigenem Zug – du prüfst den Zeitpunkt.</p>
            <div className="sh-slotpick">
              {slots.map(r => {
                const label = (r.key === "pact" ? "Pact · " : "") + "Grad " + r.spellLevel;
                return <button key={r.key} aria-label={label + " einsetzen"}
                  disabled={claimingRecovery || resurgence.remaining > 0 || free(r) <= 0}
                  onClick={() => void exchangeShape(r.key)}>
                  <strong>{label}</strong><small>{free(r)}/{r.total} frei</small>
                </button>;
              })}
            </div>
          </div>
        </div>
      )}

      {companion && companionFor === id && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!recoveryBusy.current) setCompanionFor(undefined); }}>
          <div className="sh-sheet tall" role="dialog" aria-label="Wild Companion" onClick={e => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>Wild Companion</h3>
              <button className="sh-x" aria-label="Schließen" disabled={claimingRecovery} onClick={() => setCompanionFor(undefined)}>×</button>
            </div>
            <p><strong>Find Familiar</strong> · Magic Action · ohne Material</p>
            <p className="muted">Dein Vertrauter ist ein Fey und verschwindet, sobald du deine nächste Lange Rast beendest.</p>
            {castError && <p className="sh-error" role="alert">{castError}</p>}
            <div className="sh-slotpick">
              <button className="sh-patron" aria-label="Wild Shape einsetzen" disabled={claimingRecovery || !companion.remaining}
                onClick={() => void summonCompanion()}>
                <strong>Wild Shape</strong><small>{companion.remaining}/{companion.max} übrig · ohne Slot</small>
              </button>
              {slots.map(r => <button key={r.key} disabled={claimingRecovery || free(r) <= 0} onClick={() => void summonCompanion(r)}>
                <strong>{r.key === "pact" ? "Pact · " : ""}Grad {r.spellLevel}</strong><small>{free(r)}/{r.total} frei</small>
              </button>)}
            </div>
          </div>
        </div>
      )}

      {castFor && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!recoveryBusy.current) setCastFor(undefined); }}>
          <div className="sh-sheet tall" role="dialog" aria-label={`${castFor} wirken`} onClick={(e) => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>{castFor} wirken{castFeat && " · " + grantFor(castSource)?.key}</h3><button className="sh-x" aria-label="Schließen" onClick={() => { if (!recoveryBusy.current) setCastFor(undefined); }}>×</button></div>
            <p className="muted">{!castFeat && pactOnly(castFor) ? "Book of Ancient Secrets · nur als Ritual" : castFeat || castGrant?.remaining ? "Wähle eine Art zu wirken" : "Wähle den Slot-Grad"}{castInfo?.higherLevels ? " – höherer Grad verstärkt den Zauber:" : ":"}</p>
            {castError && <p className="sh-error" role="alert">{castError}</p>}
            {castInfo?.higherLevels && <p className="sh-higher">{castInfo.higherLevels}</p>}
            <div className="sh-slotpick">
              {slots.filter((r) => (castFeat || !pactOnly(castFor)) && r.spellLevel >= Math.max(1, castInfo?.level ?? 1)).map((r) => (
                <button key={r.key} disabled={claimingRecovery || free(r) <= 0} onClick={() => castWith(castFor, r, castSource)}>
                  <strong>{r.key === "pact" ? "Pact · " : ""}Grad {r.spellLevel}</strong><small>{free(r)}/{r.total} frei</small>
                </button>
              ))}
              {castGrant && castGrant.remaining > 0 && <button className="sh-patron" aria-label={castGrant.name + " einsetzen"} disabled={claimingRecovery}
                onClick={() => castWith(castFor, undefined, castSource, "grant")}>
                <strong>{castGrant.name}</strong><small>Ohne Slot · {castGrant.remaining}/{castGrant.max} übrig · Lange Rast</small>
              </button>}
              {mayContactPatron(castFor, castSource) && <button className="sh-patron" aria-label="Contact Patron einsetzen" disabled={claimingRecovery}
                onClick={() => castWith(castFor, undefined, castSource, "patron")}>
                <strong>Contact Patron</strong><small>Nur dein Patron · ohne Slot · Rettungswurf automatisch bestanden</small>
              </button>}
              {!castFeat && mayRecoverCast(castFor) && <button disabled={claimingRecovery} onClick={() => castWith(castFor, undefined, "class", "recovery")}><strong>Natural Recovery</strong><small>ohne Slot · 1× pro langer Rast</small></button>}
              {castFeat && mayInitiateCast(castFor, castSource) && <button disabled={claimingRecovery}
                onClick={() => castWith(castFor, undefined, castSource, "initiate")}><strong>Magic Initiate</strong><small>ohne Slot · 1× pro langer Rast</small></button>}
              {castInfo?.ritual && <button disabled={claimingRecovery} onClick={() => castWith(castFor, undefined, castSource)}><strong>Ritual</strong><small>ohne Slot, +10 min</small></button>}
            </div>
          </div>
        </div>
      )}

      {detail && (
        <div className="sh-sheet-backdrop" onClick={() => setDetail(undefined)}>
          <div className="sh-sheet tall" role="dialog" aria-label={detail} onClick={(e) => e.stopPropagation()}>
            <div className="sh-sheet-head">
              <h3>{detail}{detailFeat && " · " + detailGrant?.key}{detailSource === "arcanum" && " · Mystic Arcanum"}</h3>
              <button className="sh-x" aria-label="Schließen" onClick={() => setDetail(undefined)}>×</button>
            </div>
            {detailInfo ? (
              <div className="sh-detail">
                <div className="sh-detail-sub">
                  {detailInfo.level === 0 ? `${detailInfo.school} Cantrip` : `Grad ${detailInfo.level} · ${detailInfo.school}`}
                  {detailInfo.concentration && <span className="sh-badge">C</span>}{detailInfo.ritual && <span className="sh-badge r">R</span>}
                  {detailInfo.homebrew && <span className="sh-badge hb">HB</span>}
                </div>
                <dl className="sh-dl">
                  <dt>Casting Time</dt><dd>{detailInfo.castingTime || "–"}</dd>
                  <dt>Range</dt><dd>{spellRange(detailInfo, detailFeat) || "–"}</dd>
                  <dt>Components</dt><dd>{detailInfo.components || "–"}{detailInfo.material ? ` (${detailInfo.material})` : ""}</dd>
                  <dt>Duration</dt><dd>{detailInfo.duration || "–"}</dd>
                  {detailInfo.save && <><dt>Save</dt><dd>{detailInfo.save} · DC {detailGrant?.dc ?? spellDc}</dd></>}
                  {detailInfo.attack && <><dt>Attack</dt><dd>{detailInfo.attack === "melee" ? "Melee" : "Ranged"} Spell Attack {fmtMod(detailGrant?.atk ?? spellAtk)}</dd></>}
                  {detailInfo.damage && <><dt>Damage</dt><dd>{damageExpr(detailInfo, detailFeat) ? [damageExpr(detailInfo, detailFeat), ...detailInfo.damage.split(" ").slice(1)].join(" ") : detailInfo.damage}{spellNote(detail, detailFeat) && " · " + spellNote(detail, detailFeat)}</dd></>}
                </dl>
                <p className="sh-desc">{detailInfo.description}</p>
                {detailInfo.higherLevels && <p className="sh-desc"><strong>{detailInfo.level === 0 ? "Cantrip Upgrade." : "Using a Higher-Level Spell Slot."}</strong> {detailInfo.higherLevels}</p>}
                {detailSource === "arcanum" ? (
                  <button className="primary" disabled={!mayCastArcanum(detail)} onClick={() => { setDetail(undefined); void castWith(detail, undefined, "arcanum"); }}>Ohne Slot wirken</button>
                ) : (detailFeat ? detailGrant?.spells ?? [] : castable).includes(detail) && canCast(detail, detailSource) && (
                  <button className="primary" onClick={() => { const n = detail; setDetail(undefined); cast(n, detailSource); }}>{detailInfo.level === 0 ? "Wirken" : "Cast"}</button>
                )}
                <small className="muted">{detailInfo.homebrew ? "Homebrew aus deinem Content Pack." : `${R.srd}, CC-BY-4.0.`}</small>
              </div>
            ) : <p className="muted">Für diesen Zauber liegen keine SRD-Daten vor.</p>}
          </div>
        </div>
      )}

      {wizard && wizard.id === id && (
        <LevelUp
          c={wizard.expected}
          mode={wizard.mode}
          hpMethod={wizard.method}
          lockHp={!isDemo && !isDm}
          featsAllowed={settings ? settings.feats !== false : true}
          allowImported={mayUseImports}
          imported={imported}
          homebrewSpells={homebrew.filter((e) => `${JSON.stringify(e.info)} ${e.entriesText}`.includes(c.className))
            .map((e) => ({ name: e.name, level: e.level ?? 1 }))}
          ruleset={wizard.expected.ruleset}
          multiclassPolicy={{ multiclass: !c.campaignId || settings?.multiclass === true, allowedClasses: settings?.allowedClasses }}
          rollHp={rollHpDie}
          onCommit={(patch, summary, rolled) => commitLevelUp(patch, summary, wizard.expected, rolled)}
          onClose={() => setWizard(undefined)}
        />
      )}

      {toast && (
        <div key={toast.key} className={`sh-toast ${toast.nat20 ? "nat20" : toast.nat1 ? "nat1" : ""} ${toast.criticalHit ? "critical" : ""} ${toast.kind ?? ""}`} role="status">
          <div className="sh-toast-main">
            <span className="sh-toast-label">{toast.label}</span>
            <span className="sh-toast-detail">{toast.detail}{toast.nat20 ? " · Natural 20!" : toast.nat1 ? " · Natural 1" : ""}{toast.criticalHit ? " · Kritischer Treffer!" : ""}</span>
            {toast.criticalDamage?.map(({ label, expression, hands, parts }) => (
              <button key={label} className="sh-crit-damage" onClick={() => {
                setToast(undefined);
                if (parts) rollParts(label, parts, 0); else rollExpr(label, expression, undefined, "damage", 0);
              }}>Kritischen Schaden würfeln{hands ? ` (${hands})` : ""} · {expression}</button>
            ))}
          </div>
          {toast.total !== undefined ? <strong className="sh-toast-total">{toast.total}</strong> : <span className="sh-toast-ico" aria-hidden>✦</span>}
          <button className="sh-x" aria-label="Schließen" onClick={() => setToast(undefined)}>×</button>
        </div>
      )}
    </div>
  );
}
