import { entryText } from "../i18n/importText";
import { historyText } from "../i18n/history";
import { characterText } from "../i18n/characterText";
import { useConfirm } from "../components/useConfirm";
import { pactRecovery, pactRecoveryPatch } from "../rules/pactRecovery";
import { claimPactRecovery } from "../lib/pactRecoveryPlay";
import { PrivateSpellEditor } from "./PrivateSpellEditor";
import { claimPrivateCantrip, privateSpell, savePrivateSpell, type PrivateSpell } from "../lib/privateSpells";
import { SpellPreparation, type PreparationClass } from "./SpellPreparation";
import { checkedDivinePreparation } from "../rules/divinePreparation";
import { checkedPreparation } from "../rules/wizardPreparation";
import { WizardRest } from "./WizardRest";
import { ManualRestChecklist } from "./ManualRest";
import { manualRestItems, manualRestPatch, type ManualRestItem, type ManualRestItemId } from "../lib/manualRest";
import { restRecovery } from "../lib/restPolicy";
import { resourcefulRest } from "../rules/resourceful";
import { wizardRestChoices, wizardRestPatch } from "../rules/wizardRest";
import { powerDescription, powerFor, powerTitle } from "../rules/classPower";
import { potentEffect, strikeEffect } from "../rules/powerEffects";
import { orderBonus, orderDescription, orderExtra, orderFor, orderTitle } from "../rules/classOrder";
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
import { claimSurvival, survivalPatch, type LuckSource } from "../lib/survivalPlay";
import { fighterAction, type FighterAction } from "../rules/fighterActions";
import { claimFighterAction, fighterActionPatch } from "../lib/fighterActionPlay";
import { secondWind, WIND_KEY, type WindChoice } from "../rules/secondWind";
import { claimWind, windPatch } from "../lib/secondWindPlay";
import { BARDIC_KEY, bardicInspiration, keepsPeerless, type BardicChoice } from "../rules/bardicInspiration";
import { bardicPatch, claimBardic } from "../lib/bardicInspirationPlay";
import { BREATH_KEY, breathWeapon, dragonChoice, dragonFeature } from "../rules/dragonborn";
import { breathPatch, claimBreath } from "../lib/breathWeaponPlay";
import { breathResult, breathSave, dragonName, type BreathShape } from "../i18n/dragonborn";
import BreathDialog from "./BreathDialog";
import { GIANT_KEY, giantAncestry } from "../rules/giantAncestry";
import { stonecunning, stoneHistory, STONE_KEY } from "../rules/stonecunning";
import { claimStone, stonePatch } from "../lib/stonecunningPlay";
import { largeForm, LARGE_FORM, LARGE_ACTIVE, draconicFlight, FLIGHT, FLIGHT_ACTIVE } from "../rules/largeForm";
import { largeFormPatch, claimLargeForm, flightPatch, claimFlight } from "../lib/largeFormPlay";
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
import { handsSelfEffect, healingButtonLabel, healingManualNote, metabolismChoice, metabolismManualDetail, windManualDetail, wholenessManualDetail } from "./healingControls";
import {
  isStalePolicy, offerManualNote, rushManualDetail, staleReplacementDetail, tempHpActionLabel, tempHpManualNote,
  tirelessFormula, tirelessManualDetail,
} from "./temporaryHpControls";
import { clericChannel, type ChannelAction } from "../rules/clericChannel";
import { channelPatch, claimChannel } from "../lib/clericChannelPlay";
import { channelResult, sparkFormula } from "../rules/channelResult";
import { wildResurgence } from "../rules/wildResurgence";
import { claimResurgence, resurgencePatch } from "../lib/wildResurgencePlay";
import { wildCompanion } from "../rules/wildCompanion";
import { claimWildCompanion } from "../lib/wildCompanionPlay";
import { CampaignUnavailableError, claimSlotCast, pickStillValid, recallFace, slotConsequence, slotPickScope, SlotModeError, type SlotPick } from "../lib/slotPayment";
import { detachOrphan, OrphanError } from "../lib/orphanDetach";
import { SlotPaymentPanel } from "./SlotPayment";
import { grantedCasts } from "../rules/grantedCasts";
import { elfChoice, elfGrants, elfSpells, isElfMarker } from "../rules/elf";
import ItemUse from "../components/ItemUse";
import { itemAutomation, itemUsePatch, itemUseRule, unknownPotency } from "../rules/itemUse";
import { claimItemUse } from "../lib/itemUsePlay";
import { activeArea } from "../lib/automation";
import { halflingTrait, luckyRoll } from "../rules/halfling";
import { gnomeChoice, gnomeGrants, gnomeSaveAdvantage, gnomeSpells, isGnomeMarker } from "../rules/gnome";
import { TIEFLING_LEGACIES, tieflingChoice, tieflingSpells, tieflingGrants, isTieflingMarker } from "../rules/tiefling";
import { claimLineageCast } from "../lib/lineagePlay";
import { claimGrantedCast } from "../lib/grantedCastPlay";
import { claimContactPatron } from "../lib/contactPatronPlay";
import { CONTACT_PATRON, PATRON_SPELL, subclassSpellBenefits, subclassSpellChoices } from "../rules/subclassSpells";
import { selectedSpores, sporesFeatures, SPORES_BOOK, SPORES_BOOK_URL } from "../rules/druidSpores";
import { legacyUnarmedAttack, legacyWeaponAttack, parseLegacyWeapon } from "../rules/legacyAttacks";
import Inventory, { effectCondition, inventoryName } from "../components/Inventory";
import { attackAbilityMod, chosenMasteries, isMasteryProperty, MASTERY_TEXT, masteryCount, masteryNumbers, masterySwapLimit, masteryWeapon, validMasterySwap } from "../rules/weaponMastery";
import { masteryConflict, masteryRestPatch, masteryTracks, type MasteryDraft } from "../rules/masteryRest";
import { WeaponMasteryChoice } from "../components/WeaponMasteryChoice";
import { characterArmorClass, effectiveAbilities, itemAttacks, revisedAttackFor, rollBonuses, sum, withExtra, type InventoryItem, type ItemAttack } from "../rules/items";
import { useItemCatalog } from "../lib/itemCatalog";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type TouchEvent } from "react";
import { canDrawSavage, drawSavage, hasSavageAttacker, savageOptions, type SavageDraw, type SavagePart } from "../rules/savageAttacker";
import { dropStaleSavage, newSavageTurn, pickSavage, savageArmed, savageChoice, savageDefault, savageOf, setSavageArmed, setSavagePending,
  subscribeSavage, takeSavagePending, type SavagePending } from "../lib/savageAttackerPlay";
import { traitAdvantage, traitAuto, traitKey, traitScopes, traitSources, type TraitRoll } from "../lib/traitAdvantagePlay";
import { defyAuto, defyKey, defySource } from "../lib/defyDeathPlay";
import { Link, useNavigate, useParams } from "react-router-dom";
import { doc, FieldPath, increment, onSnapshot, runTransaction, serverTimestamp, updateDoc } from "firebase/firestore";
import { claimNaturalRecovery, commitLandTerrain, finishLandRecoveryRest, recoveryRestPatch, landChoiceSnapshot, landTerrainPatch } from "../lib/landPlay";
import { auth, login } from "../lib/firebase";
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
import { rollLabelText } from "../lib/rollText";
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
  ARMOR_NAMES, DEMO_CASTER, parseWeapon,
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
import { tr, formatLocale, getLocale } from "../i18n/locale";
import { channelCopy, copy as notice, d20Detail, damageDetail, defer, joinCopy, readCopy, restDuration, ruleCopy, surround, type Copy } from "../i18n/sheetNotices";
import { itemText, spellText } from "../i18n/reference";
import { castText, type CastLog } from "../i18n/castText";
import { summaryText } from "../i18n/summaries";
import { creatureSize, term } from "../i18n/terms";
import "./Sheet.css";
import "./SavageAttacker.css";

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
const sheetTabs = (): [TabKey, string][] => [
  ["actions", tr("Aktionen", "Actions")], ["spells", tr("Zauber", "Spells")], ["inventory", tr("Inventar", "Inventory")], ["purse", tr("Geldbeutel", "Coin purse")], ["features", tr("Merkmale & Eigenschaften", "Features & Traits")],
  ["background", tr("Hintergrund", "Background")], ["notes", tr("Notizen", "Notes")], ["extras", tr("Extras", "Extras")],
];

const giantDetail = (choice: { readonly detail: string }) => choice.detail;
/** savage: the same roll as Savage Attacker parts (weapon dice flagged); only set for 2024 weapon attacks. */
interface CriticalDamage { label: string; expression: string; hands?: boolean; parts?: DamagePart[]; savage?: SavagePart[] }
/** One typed component of a damage roll (weapon dice, extra fire damage …). */
interface DamagePart { expr: string; type: string }
interface Toast {
  key: number; label: Copy; rollTitle?: boolean; total?: number; detail: Copy; nat20?: boolean; nat1?: boolean;
  criticalHit?: boolean; criticalDamage?: CriticalDamage[]; kind?: "heal" | "cast";
}
type SpellSource = "lineage" | "class" | InitiateSource | "arcanum";
const isInitiate = (source: SpellSource): source is InitiateSource => source !== "lineage" && source !== "class" && source !== "arcanum";

/** Normalised spell info for SRD and homebrew spells. */
interface SpellInfo {
  name: string; level: number; school: string; castingTime: string; range: string; components: string; material?: string;
  duration: string; concentration: boolean; ritual: boolean; description: string; higherLevels?: string;
  damage?: string; save?: string; attack?: "melee" | "ranged"; homebrew?: boolean; privateCard?: PrivateSpell;
}

function basicActions(legacy: boolean): [string, string][] {
  return [
    [tr("Angriff", "Attack"), tr("Mit einer Waffe oder unbewaffnet angreifen.", "Make a weapon attack or an Unarmed Strike.")],
    [tr("Spurt", "Dash"), tr("Zusätzliche Bewegung in Höhe deiner Bewegungsrate.", "Gain extra movement equal to your speed.")],
    [tr("Rückzug", "Disengage"), tr("Deine Bewegung provoziert keine Gelegenheitsangriffe.", "Your movement doesn’t provoke opportunity attacks.")],
    [tr("Ausweichen", "Dodge"), tr("Nachteil für Angriffe gegen dich, Vorteil auf Geschicklichkeitsrettungswürfe.", "Attacks against you have disadvantage; your Dexterity saves have advantage.")],
    [tr("Helfen", "Help"), tr("Einem Verbündeten Vorteil verschaffen.", "Give an ally advantage.")],
    [tr("Verstecken", "Hide"), tr("Geschicklichkeitswurf (Heimlichkeit), um dich zu verstecken.", "Make a Dexterity (Stealth) check to hide.")],
    ...(legacy ? [] : [
      [tr("Beeinflussen", "Influence"), tr("Eine Kreatur mit Charisma oder Weisheit überzeugen.", "Persuade a creature using Charisma or Wisdom.")],
      [tr("Magie", "Magic"), tr("Einen Zauber wirken oder einen magischen Gegenstand nutzen.", "Cast a spell or use a magic item.")],
    ] as [string, string][]),
    [tr("Vorbereiten", "Ready"), tr("Eine Aktion für einen Auslöser vorbereiten.", "Prepare an action for a trigger.")],
    [tr("Suchen", "Search"), tr("Weisheitswurf, um etwas zu finden.", "Make a Wisdom check to find something.")],
    legacy ? [tr("Zauber wirken", "Cast a Spell"), tr("Einen Zauber wirken.", "Cast a spell.")]
      : [tr("Studieren", "Study"), tr("Intelligenzwurf, um dich an etwas zu erinnern oder es zu verstehen.", "Make an Intelligence check to recall or understand something.")],
    legacy ? [tr("Gegenstand benutzen", "Use an Object"), tr("Einen Gegenstand benutzen.", "Use an object.")]
      : [tr("Benutzen", "Utilize"), tr("Einen nichtmagischen Gegenstand benutzen.", "Use a nonmagical object.")],
  ];
}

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

// Keep the sheet behind the choice inert, including when tabbing past the last button.
function openSavageDialog(dialog: HTMLDialogElement | null) {
  if (!dialog || dialog.open) return;
  dialog.showModal();
  (dialog.querySelector<HTMLInputElement>("input:checked") ?? dialog.querySelector<HTMLInputElement>("input"))?.focus();
}

export default function Sheet() {
  const { uid, id } = useParams();
  const viewer = useUser();
  // Do not mix the previous snapshot with a new route while its listener starts.
  return <CharacterSheet key={JSON.stringify([uid, id, viewer?.uid])} />;
}

function CharacterSheet() {
  const TABS = sheetTabs();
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
  const [recallResult, setRecallResult] = useState<{ id: string; cast: CastLog }>();
  const [castLog, setCastLog] = useState<CastLog[]>([]);
  const [sheet, setSheet] = useState<"" | "hp" | "short" | "manage">("");
  const [restorePoints, setRestorePoints] = useState(0);
  const [arcaneSlots, setArcaneSlots] = useState<Record<string, number>>({});
  const [restSlots, setRestSlots] = useState<Record<string, number>>({});
  const [shortRestBusy, setShortRestBusy] = useState(false);
  const [shortRestError, setShortRestError] = useState("");
  // Manual recovery (campaign "resources" area off): the player's explicit choice of rest effects.
  const [manualChosen, setManualChosen] = useState<ManualRestItemId[]>([]);
  const [manualLong, setManualLong] = useState(false);
  const [manualBusy, setManualBusy] = useState(false);
  const [manualError, setManualError] = useState("");
  const [manualFor, setManualFor] = useState("");
  // Compare the mode at opening with the live policy, even for an explicitly selected full rest.
  const fullRestShown = useRef(true);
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
  const [changeLog, setChangeLog] = useState<HistoryEntry[]>([]);
  // SRD item catalog: loaded with the Inventar tab or the item picker.
  const [catalogWanted, setCatalogWanted] = useState(false);
  const itemCatalog = useItemCatalog(normalizeRuleset(c?.ruleset), catalogWanted || tab === "inventory"
    || (getLocale() === "de" && changeLog.some(h => h.changes?.includes("items")))
    || (getLocale() === "de" && Array.isArray(c?.items) && c.items.some(item => item.equipped && item.srd)));
  const [xpAdd, setXpAdd] = useState("");
  const [initiateDraft, setInitiateDraft] = useState<Partial<MagicInitiate>>();
  const [initiateBusy, setInitiateBusy] = useState(false);
  const [initiateError, setInitiateError] = useState("");
  const [privateDraft, setPrivateDraft] = useState<{ expected: Sheet; name: string }>();
  const [detailSource, setDetailSource] = useState<SpellSource>("class");
  const detailFeat = isInitiate(detailSource) || detailSource === "lineage";
  const [castSource, setCastSource] = useState<SpellSource>("class");
  const castFeat = isInitiate(castSource) || castSource === "lineage";
  const [detail, setDetail] = useState<string>();       // spell detail popup
  const [castFor, setCastFor] = useState<string>();     // spell waiting for a slot choice
  const [luckFor, setLuckFor] = useState<string>();
  const [braveFor, setBraveFor] = useState<string>();
  /** Local one-shot trait advantage, armed under the key it was made with (campaign roll benefits off). */
  const [traitFor, setTraitFor] = useState<string>();
  /** Local one-shot Defy Death Advantage for the next death save, under the key it was armed with. */
  const [defyFor, setDefyFor] = useState<string>();
  const [saveFor, setSaveFor] = useState<{ id: string; sheet: Sheet }>();
  const [mindFor, setMindFor] = useState<{ id: string; sheet: Sheet }>();
  const [mindGap, setMindGap] = useState("");
  const [peerlessGap, setPeerlessGap] = useState("");
  const [pendingTempOffer, setTempOffer] = useState<{ id: string; sheet: Sheet; face: number; total: number }>();
  const [formFor, setFormFor] = useState<{ id: string; sheet: Sheet; room: boolean }>();
  const [breathFor, setBreathFor] = useState<{ id: string; sheet: Sheet }>();
  const [giantFor, setGiantFor] = useState<{ id: string; sheet: Sheet; critical: boolean }>();
  // stale: why the previous choice was dropped (campaign temporary HP mode changed); does not block a new one.
  const [rushFor, setRushFor] = useState<{ id: string; sheet: Sheet; stale?: string }>();
  const [rageFor, setRageFor] = useState<{ id: string; sheet: Sheet; choice: RageChoice; initiative?: number }>();
  // stale: why the previous choice was dropped (campaign healing mode changed); does not block a new one.
  const [monkFor, setMonkFor] = useState<{ id: string; sheet: Sheet; initiative?: number; stale?: string }>();
  const [bardFor, setBardFor] = useState<{ id: string; sheet: Sheet; slots: SlotRow[] }>();
  // round remounts the dialog after a stale healing mode; stale carries the reason.
  const [handsFor, setHandsFor] = useState<{ id: string; sheet: Sheet; round?: number; stale?: string }>();
  const [channelFor, setChannelFor] = useState<string>();
  const [resurgenceFor, setResurgenceFor] = useState<string>();
  const [companionFor, setCompanionFor] = useState<string>();
  const recoveryBusy = useRef(false);
  const [pactBusy, setPactBusy] = useState(false);
  const [claimingRecovery, setClaimingRecovery] = useState(false);
  const [castError, setCastError] = useState("");
  // Manual slot payment (campaign "slots" area off): the selected slot, the player's own
  // Spell Recall d4, the mode the open dialog showed, and whether that mode went stale.
  const [slotPick, setSlotPick] = useState<SlotPick>();
  const [recallInput, setRecallInput] = useState("");
  const [payFor, setPayFor] = useState<{ scope: string; shownAuto: boolean; loaded: boolean }>();
  const [slotStale, setSlotStale] = useState(false);
  const [detachBusy, setDetachBusy] = useState(false);
  const [detachError, setDetachError] = useState("");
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
  /** Campaign whose document is missing or unreadable (deleted, no access): its settings will not arrive. */
  const [settingsFailed, setSettingsFailed] = useState<string>();
  const [campLevel, setCampLevel] = useState<number>();
  const [dmRolls, setDmRolls] = useState<RollRecord[]>([]);
  const ask = useConfirm([ownerUid, user?.uid, id, c, settings, campOwner, sheet, lvlDraft, dmRolls]);
  const [homebrew, setHomebrew] = useState<ContentEntry[]>([]);
  const toastTimer = useRef<number>(undefined);
  const touch = useRef<{ x: number; y: number }>(undefined);
  const tabBar = useRef<HTMLElement>(null);
  // Savage Attacker turn state lives in a session store per character, never in Firestore.
  const savageActor = ownerUid + "/" + id;
  const savageNow = useSyncExternalStore(subscribeSavage, () => savageOf(savageActor));
  // A draw belongs to the campaign and viewer it was made under; a move or account switch drops it unlogged.
  const savageScope = JSON.stringify([isDemo ? null : c?.campaignId ?? null, user?.uid ?? null]);
  const savageLoaded = !!c;
  useEffect(() => {
    if (savageLoaded) dropStaleSavage(savageActor, savageScope);
  }, [savageActor, savageScope, savageLoaded, savageNow.pending]);

  useEffect(() => {
    setLuckFor(undefined);
    setBraveFor(undefined);
    setTraitFor(undefined);
    setDefyFor(undefined);
    setWizard(undefined);
    setFormFor(undefined);
    setBreathFor(undefined);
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
        else setError(tr("Charakter nicht gefunden.", "Character not found."));
      },
      (e) => setError(isDm ? tr("Kein Zugriff – der Charakter ist keiner gemeinsamen Kampagne zugeordnet.", "Access denied – this character isn’t in a shared campaign.") : e.message),
    );
  }, [isDemo, ownerUid, id, isDm]);

  // Campaign: rules (settings) and, for the DM view, the player's name.
  const campaignId = c?.campaignId;
  useEffect(() => {
    if (!campaignId || isDemo) { setSettings(undefined); setSettingsCampaign(undefined); return; }
    return watchCampaign(campaignId, (camp) => {
      setSettings(camp ? settingsOf(camp) : undefined);
      setSettingsCampaign(camp ? campaignId : undefined);
      setSettingsFailed(camp ? undefined : campaignId);
      setCampOwner(camp?.ownerId);
      setCampMembers(camp?.members ?? []);
      setCampLevel(typeof camp?.level === "number" ? camp.level : undefined);
      if (paramUid) setPlayerName(camp?.memberNames?.[paramUid]);
    }, () => { setSettings(undefined); setSettingsCampaign(undefined); setSettingsFailed(campaignId); });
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
          <p>{tr("Melde dich an, um diesen Charakterbogen zu sehen.", "Sign in to view this character sheet.")}</p>
          <button className="primary" onClick={login}>{tr("Mit Google anmelden", "Sign in with Google")}</button>
          <Link to="/sheet/demo">{tr("Demo-Charakter ansehen", "View demo character")}</Link>
        </div>
      </div>
    );
  }
  if (error) return <div className="sh-page"><p className="sh-error">{error}</p><Link to="/characters">{tr("Zurück", "Back")}</Link></div>;
  if (!c || !id || !rulesReady) return <div className="sh-page muted">{tr("Lädt…", "Loading…")}</div>;

  // ---- Derived values (old documents may lack optional or even list fields) ----
  let classes: ReturnType<typeof sheetClasses>;
  try { classes = sheetClasses(c, R); }
  catch { return <div className="sh-page"><p role="alert">{tr("Die Klassenstufen oder Trefferwürfel sind ungültig. Bitte prüfe den Bogen mit dem DM.", "Invalid class levels or Hit Dice. Please review the sheet with the DM.")}</p><Link to="/characters">{tr("Zurück", "Back")}</Link></div>; }
  const { primary, secondary, paths, tracks, slots, dice, diceLabel } = classes;
  const rule = (name: string) => term(name, R.id);
  const noticeRule = ruleCopy(R.id);
  const { spellLabel, resourceName, castSummary, castNotice } = castText(R);
  const resourceAction = (label: string) => tr(label + " einsetzen", "Use " + label);
  const masteryName = (id: string) => {
    const weapon = masteryWeapon(id);
    return weapon ? itemText(weapon, R.id).name : id;
  };
  const classTitle = tracks.map(t => characterText(R, "className", t.className) + " " + t.level).join(" / ");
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
  const flight = draconicFlight(c);
  const flying = flight?.active && c.currentHp > 0 && exhaustion < 6 && deathSaves.fail < 3;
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
  const stoneCheck = stoneHistory(c, abil.int, checkItem);
  const stonePool = stonecunning(c);
  const expertiseMax = paths.reduce((sum, t) => sum + R.expertiseCount(t.className, t.level), 0);
  const expertiseOptions = skillProfs.filter((s) =>
    !expertise.includes(s) && (c.className !== "Wizard" || SCHOLAR_SKILLS.includes(s)));
  const equipmentAc = acInfo.total;
  // Localize only catalog-generated names. Renamed or custom equipment stays as entered.
  const itemName = (item: InventoryItem) => inventoryName(item, R.id, itemCatalog);
  const gearName = (name: string): string => {
    const item = items.find(i => i.equipped && i.name === name);
    if (item) return itemName(item);
    if (name === "Magie") return tr("Magie", "Magic");
    if (name === "Ohne Rüstung") return tr("Ohne Rüstung", "Unarmored");
    if (name.endsWith(" (magisch)")) return gearName(name.slice(0, -10)) + tr(" (magisch)", " (magical)");
    return name.replace(/^(.+?)( \+\d+)?$/, (_, label, bonus) => rule(label) + (bonus ?? ""));
  };
  const sourceName = (line: string) => line.replace(/^(.+)([:+] \d+| \+\d+)$/, (_, name, suffix) => gearName(name) + suffix);
  const armorWarning = (line: string) => line
    .replace(/^(.+): Strength (\d+) nötig – Speed −10 ft$/, (_, name, strength) =>
      gearName(name) + tr(": Stärke " + strength + " nötig – Bewegungsrate −10 ft", ": Strength " + strength + " required – Speed −10 ft"))
    .replace(/^(.+): Disadvantage auf Stealth$/, (_, name) =>
      gearName(name) + tr(": Nachteil auf Heimlichkeit", ": Disadvantage on Stealth"));
  const acBreakdown = acInfo.parts.map((p, i) => `${i ? (p.value < 0 ? "− " : "+ ") : ""}${gearName(p.label)}${i || p.label !== "Ohne Rüstung" ? ` ${Math.abs(p.value)}` : ` ${p.value}`}`).join(" ");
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
  const elf = elfChoice(c);
  const gnome = gnomeChoice(c);
  const tiefling = tieflingChoice(c);
  const legacyTiefling = !!tiefling && legacyRules;
  const ancestry = elf ?? gnome ?? tiefling;
  const lineageId = tiefling ? "tiefling" : gnome ? "gnome" : "elf";
  const lineageSpells = tiefling ? tieflingSpells : gnome ? gnomeSpells : elfSpells;
  const lineageAtk = ancestry ? mod(abil[ancestry.ability]) + prof : 0;
  const lineage = ancestry && {
    source: "lineage" as const, key: tiefling ? (legacyRules ? "Infernal Legacy" : "Fiendish Legacy") : gnome ? "Gnomish Lineage" : legacyRules ? "High Elf" : "Elven Lineage",
    spells: lineageSpells(c), atk: lineageAtk, dc: 8 + lineageAtk,
  };
  const grantFor = (source: SpellSource) => source === "lineage" ? lineage : origins.find(g => g.source === source);
  const detailGrant = grantFor(detailSource);
  const uses = c.progression ? multiclassResources(ce, tracks).uses : limitedUses(ce);
  const usesUsed = c.usesUsed ?? {};
  const spellCasts = c.spellCasts ?? {};
  const conc = c.concentration || "";

  // Rest rules: campaign settings or SRD defaults.
  const rest = (settings?.rest ?? {}) as Partial<CampaignSettings["rest"]> & { variant?: string; playersMayRest?: boolean };
  const shortDuration = restDuration(rest.variant, false, rest.shortHours ?? 1);
  const longDuration = restDuration(rest.variant, true, rest.longHours ?? 8);
  const shortLabel = shortDuration();
  const longLabel = longDuration();
  const canEditHunter = canEdit && (!isDm || (settingsCampaign === c.campaignId && campOwner === user?.uid));
  const mayRest = canEdit && (!c.campaignId || isDm || (!!settings && (campOwner === user?.uid || (rest.playersMayRest ?? true))))
    && (!hunterCanSwap || (canEditHunter && (!c.campaignId || settingsCampaign === c.campaignId)));
  const longRestHp = rest.longRestHp ?? "all";
  const longRestHitDice = settings ? rest.longRestHitDice ?? (R.id === "5e-2014" ? "half" : "all") : R.id === "5e-2014" ? "half" : "all";
  // Campaign "resources" area: off (or not loaded yet) means rests only apply what the player ticks.
  // Every rest transaction rechecks the live policy against this shown mode (restRecovery).
  const resourcesAuto = activeArea("resources", isDemo ? undefined : c.campaignId, settingsCampaign, settings?.automation);
  const resourcesLoaded = isDemo || !c.campaignId || settingsCampaign === c.campaignId;
  // A policy or character switch discards manual picks and closes the manual long rest
  // (adjusting state during render, no effect); the short rest sheet re-renders in the new mode.
  const manualScope = JSON.stringify([ownerUid ?? null, id, c.campaignId ?? null, resourcesAuto]);
  if (manualFor !== manualScope) {
    setManualFor(manualScope);
    setManualChosen([]);
    setManualLong(false);
    setManualError("");
  }
  // Campaign "slots" area: off (or not loaded yet) means every paid cast needs an explicit
  // confirmation of the exact slot. A dialog keeps the mode it opened with; a policy flip, or a
  // sheet change under a selection, discards the selection so the player chooses again.
  const slotsAuto = activeArea("slots", isDemo ? undefined : c.campaignId, settingsCampaign, settings?.automation);
  // The campaign is missing or unreadable (removed player, deleted campaign): no paid slot until detached.
  const campaignGone = !isDemo && !!c.campaignId && settingsFailed === c.campaignId;
  // Until the policy is known, no slot is selectable or paid, and its arrival is not a "rules changed".
  const slotsLoaded = isDemo || !c.campaignId || settingsCampaign === c.campaignId || campaignGone;
  const slotsBlocked = !slotsLoaded || campaignGone;
  // Campaign "healing" area: off means Second Wind, Wholeness of Body and self Lay on Hands only spend
  // the use or points; the player records HP in the Hit Points dialog. A missing campaign counts as off.
  // Every claim passes the mode of the render it was clicked in, so what the control showed is what
  // gets written; while the policy loads, no self healing is claimed at all.
  const healingAuto = activeArea("healing", isDemo ? undefined : c.campaignId, settingsCampaign, settings?.automation);
  const healingLoaded = slotsLoaded;
  const healingMode = healingAuto ? "auto" : "manual";
  // Campaign "temporaryHp" area: off means Adrenaline Rush and Tireless only spend the use (no dice,
  // roll event or temporary HP); the player records temporary HP in the Hit Points dialog. Solo and
  // demo are automatic, a missing campaign is manual, and nothing is claimed while the policy loads.
  // Each claim passes the mode of the render it was clicked in; the transaction rechecks it live.
  const tempHpAuto = activeArea("temporaryHp", isDemo ? undefined : c.campaignId, settingsCampaign, settings?.automation);
  const tempHpLoaded = slotsLoaded;
  const tempHpMode = tempHpAuto ? "auto" : "manual";
  // Owner only: never offered in the DM view or for a sheet whose ownerId is someone else.
  const mayDetach = campaignGone && ownSheet && !isDm && c.ownerId === user?.uid;
  const payDialog = castFor ? "cast:" + castSource + ":" + castFor : companionFor === id ? "companion" : "";
  const payScope = JSON.stringify([ownerUid ?? null, id, payDialog]);
  if (!payDialog) {
    if (payFor || slotPick || slotStale || recallInput) {
      setPayFor(undefined);
      setSlotPick(undefined);
      setRecallInput("");
      setSlotStale(false);
    }
  } else if (payFor?.scope !== payScope) {
    setPayFor({ scope: payScope, shownAuto: slotsAuto, loaded: slotsLoaded });
    setSlotPick(undefined);
    setRecallInput("");
  } else if (payFor.shownAuto !== slotsAuto || payFor.loaded !== slotsLoaded) {
    setPayFor({ scope: payScope, shownAuto: slotsAuto, loaded: slotsLoaded });
    setSlotPick(undefined);
    setRecallInput("");
    // Only a flip of a mode that was already known is a change; the first load is not.
    if (payFor.loaded && payFor.shownAuto !== slotsAuto) setSlotStale(true);
  } else if (slotPick && !claimingRecovery && !pickStillValid(slotPick, payScope, c, slotsAuto)) {
    setSlotPick(undefined);
    setRecallInput("");
    setCastError(tr("Charakter geändert. Wähle den Platz erneut.", "Character changed. Choose the slot again."));
  }
  const payAuto = payFor?.scope === payScope ? payFor.shownAuto : slotsAuto;
  const pickSlot = (row: SlotRow) => {
    if (payAuto || claimingRecovery || slotsBlocked) return;
    setSlotPick(slotPickScope(payScope, c, row, false));
    setRecallInput("");
    setSlotStale(false);
    setCastError("");
  };
  const cancelSlot = () => { if (!claimingRecovery) { setSlotPick(undefined); setRecallInput(""); } };
  const pickedRow = slotPick ? slots.find(r => r.key === slotPick.key) : undefined;
  const paidStale = (name?: string, source?: SpellSource) => {
    setSlotStale(true);
    setSlotPick(undefined);
    setRecallInput("");
    // A one-click cast had no dialog: reopen the choice in the current mode.
    if (name && source && !castFor) { setCastError(""); setCastSource(source); setCastFor(name); }
  };
  /** A paid cast found the campaign denied: show it as unavailable. Nothing is retried. */
  const paidUnavailable = (campaign: string | null | undefined) => {
    setSlotPick(undefined);
    setRecallInput("");
    if (campaign) setSettingsFailed(campaign);
  };
  // Explicit, owner-only: the server must report the campaign as denied or missing (orphanDetach).
  const detachCampaign = async () => {
    if (!mayDetach || detachBusy || !user || !id) return;
    const expected = c;
    const uid = user.uid;
    if (!await ask(tr("Von Kampagne lösen", "Detach from campaign"), tr(
      `„${expected.name}“ von der nicht verfügbaren Kampagne lösen? Offene Änderungsanträge, ein offener Stufenaufstieg und die Freigabe der Land-Rast werden gelöscht. Zauberplätze, Zauber und alles andere bleiben. In der Kampagne selbst ändert sich nichts.`,
      `Detach “${expected.name}” from the unavailable campaign? Pending change requests, a pending level up and the Land rest release are cleared. Spell slots, spells and everything else stay. Nothing changes in the campaign itself.`), true)) return;
    setDetachBusy(true);
    setDetachError("");
    try {
      await detachOrphan(characterRef(uid, id), uid, expected, () => auth.currentUser?.uid);
      showToast({ label: notice("Von Kampagne gelöst", "Detached from campaign"),
        detail: notice("Der Charakter spielt jetzt ohne Kampagne. Wirke den Zauber bei Bedarf erneut.", "The character now plays without a campaign. Cast the spell again if needed.") });
    } catch (e) {
      setDetachError(e instanceof OrphanError ? e.message : new OrphanError("failed").message);
    } finally {
      setDetachBusy(false);
    }
  };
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
  const announce = (r: RollResult, label: string, kind: RollKind, localOnly = false) => emitRoll({
    edition: R.id, result: r, label, kind, characterId: isDemo ? undefined : id, characterName: c.name,
    campaignId: isDemo || localOnly ? null : c.campaignId ?? null,
  });
  const channelId = ownerUid + "/" + id;
  const concentrationAuto = activeArea("concentration", isDemo ? undefined : c.campaignId, settingsCampaign, settings?.automation);
  const rollBenefits = activeArea("rolls", isDemo ? undefined : c.campaignId, settingsCampaign, settings?.automation);
  const luck = halflingTrait(c);
  // Solo play remains opt-in. The player can always decline the optional campaign reroll.
  const luckKey = JSON.stringify([channelId, c.campaignId ?? null, rollBenefits]);
  const manualLuck = !!c.campaignId && !isDemo && !rollBenefits;
  const defaultLuck = !!c.campaignId && !isDemo && rollBenefits;
  const autoLuck = !!luck && (luckFor === luckKey ? !defaultLuck : defaultLuck);
  const brave = !!luck && braveFor === channelId;
  // Savage Attacker (SRD 5.2.1 Origin Feat): campaign roll benefits offer it on the next eligible weapon damage
  // with the better set preselected; solo and manual campaigns opt in for one hit. Either set may be used.
  const savage = R.id === "5e-2024" && hasSavageAttacker(c);
  const savagePolicy = JSON.stringify([isDemo ? null : c.campaignId ?? null, rollBenefits]);
  const savageAuto = savageDefault({ campaignId: c.campaignId, demo: isDemo, rollBenefits });
  const savageOn = savage && savageArmed(savageNow, savagePolicy, savageAuto);
  const savagePending = savageNow.pending?.scope === savageScope ? savageNow.pending as SavagePending<SavageDraw> : undefined;
  // Class and species advantage (Remarkable Athlete, Feral Instinct, Large Form) is a campaign roll benefit:
  // solo, demo and enabled campaigns apply it; with roll benefits off the player arms one eligible roll.
  const traits = { champion: champion.initiativeAdvantage, feral: (barbarianRage(c)?.level ?? 0) >= 7, largeForm: !!form?.active };
  const traitScope = traitScopes(traits);
  const traitOn = traitAuto({ campaignId: c.campaignId, demo: isDemo, rollBenefits });
  const traitNow = traitKey({ channel: channelId, campaignId: c.campaignId, demo: isDemo, rollBenefits, traits });
  // Any change of character, campaign, policy or eligibility drops the arm, so it never returns on its own.
  if (traitFor !== undefined && traitFor !== traitNow) setTraitFor(undefined);
  const traitArmed = !traitOn && traitFor === traitNow;
  const traitRoll = (roll: TraitRoll) => {
    const r = traitAdvantage(traitSources(traits, roll), traitOn, traitArmed);
    if (r.consume) setTraitFor(undefined);
    return r.advantage;
  };
  // Defy Death's Advantage on death saves follows the same policy; its 18–20 revival always applies.
  const defyEligible = survival.defy && c.currentHp === 0 && exhaustion < 6 && deathSaves.success < 3 && deathSaves.fail < 3;
  const defyOn = defyAuto({ campaignId: c.campaignId, demo: isDemo, rollBenefits });
  const defyNow = defyKey({ channel: channelId, campaignId: c.campaignId, demo: isDemo, rollBenefits, eligible: defyEligible });
  if (defyFor !== undefined && defyFor !== defyNow) setDefyFor(undefined);
  const defyArmed = !defyOn && defyEligible && defyFor === defyNow;
  // Never guess the policy: wait for the campaign's rules; a deleted campaign counts as roll benefits off.
  const defyLoading = survival.defy && !isDemo && !!c.campaignId && settingsCampaign !== c.campaignId && !campaignGone;
  const d20 = (label: string, bonus: number, kind: RollKind, options?: {
    advantage?: boolean; attackSource?: AttackSource; criticalDamage?: CriticalDamage[];
  }) => {
    const effect = R.exhaustionD20((kind === "attack" || kind === "spell") ? "attack" : kind === "save" ? "save" : kind === "initiative" ? "initiative" : kind === "deathsave" ? "deathsave" : "skill", exhaustion);
    const againstFear = brave && kind === "save";
    if (againstFear) setBraveFor(undefined);
    const mode = d20Mode(!!options?.advantage || againstFear, effect.disadvantage);
    const attackSource = options?.attackSource;
    const threshold = attackSource ? champion.criticalThreshold(attackSource) : undefined;
    const original = rollD20(bonus + effect.bonus, mode, threshold);
    if (manualLuck && autoLuck) setLuckFor(undefined);
    const r = autoLuck ? luckyRoll(original, threshold) : original;
    announce(r, label, kind);
    rollToast({ label, rollTitle: true, total: r.total, nat20: r.nat20, nat1: r.nat1, criticalHit: r.criticalHit,
      criticalDamage: r.criticalHit ? options?.criticalDamage : undefined,
      detail: joinCopy(d20Detail(r.rolls.find(d => d.kept)?.value, bonus, mode, effect.notes,
        survival.movement && r.criticalHit ? halfSpeed : undefined),
        againstFear ? noticeRule("Brave") : "",
        luck && r !== original ? joinCopy(noticeRule(luck), "1 → " + r.rolls[r.rolls.length - 1].value) : "") });
    return r.total;
  };
  /** Damage or healing roll; returns the total. */
  const rollExpr = (label: string, expr: string, kind?: "heal", rollKind: RollKind = kind ? "hp" : "damage", min = kind ? 0 : 1) => {
    const r = rollDice(expr);
    const total = Math.max(min, r.total);
    announce({ ...r, total }, label, rollKind);
    const dice = r.rolls.filter((d) => d.kept).map((d) => d.value).join(" + ");
    rollToast({ label, rollTitle: true, total, kind, detail: `${expr}: ${dice ? `(${dice})` : ""}${r.modifier ? ` ${fmtMod(r.modifier)}` : ""}` });
    return total;
  };

  /** Damage roll of several typed parts (weapon + extra damage): one roll event, the toast lists each type. */
  const rollParts = (label: string, parts: DamagePart[], min = 1) => {
    const rolled = parts.map((p) => ({ ...p, r: rollDice(p.expr) }));
    const total = Math.max(min, rolled.reduce((n, p) => n + p.r.total, 0));
    const result: RollResult = { expression: parts.map((p) => p.expr).join("+"), mode: "normal", total,
      rolls: rolled.flatMap((p) => p.r.rolls), modifier: rolled.reduce((n, p) => n + p.r.modifier, 0), nat20: false, nat1: false };
    announce(result, label, "damage");
    rollToast({ label, rollTitle: true, total,
      detail: damageDetail(rolled.map(p => ({ total: p.r.total, type: p.type })), result.expression, R.id) });
    return total;
  };

  /** Weapon damage after a hit: draws both Savage Attacker sets when armed, else the unchanged ordinary roll. */
  const weaponDamage = (label: string, parts: SavagePart[], min: number, ordinary: () => void) => {
    if (savageNow.pending) return;
    const draw = savageOn ? drawSavage(parts) : undefined;
    if (!draw) { ordinary(); return; }
    // The use is consumed now; no roll event until the player picks a set.
    setSavagePending(channelId, { draw, label, min, scope: savageScope });
  };
  /** The single roll event of a Savage Attacker draw, at the final choice. */
  const commitSavage = (chosen: 0 | 1) => {
    const p = takeSavagePending(channelId, savageScope) as SavagePending<SavageDraw> | undefined;
    if (!p) return;
    const { result, typed } = savageOptions(p.draw, p.min)[chosen];
    announce(result, p.label, "damage");
    rollToast({ label: p.label, rollTitle: true, total: result.total,
      detail: joinCopy(damageDetail(typed, result.expression, R.id), noticeRule("Savage Attacker"),
        surround(() => String(chosen + 1), "Wurf {} von 2", "Roll {} of 2")) });
  };

  const healBy = (n: number, extra: Partial<Sheet> = {}) =>
    patch({ currentHp: Math.min(effectiveMaxHp, c.currentHp + n), ...(c.currentHp === 0 && n > 0 ? { deathSaves: { success: 0, fail: 0 } } : {}), ...extra });

  const applySurvival = async (choice: "heroic" | "rally" | "death") => {
    if (!canEdit || recoveryBusy.current) return;
    if (choice === "death" && defyLoading) {
      showToast({ label: notice("Kampagnenregeln werden geladen", "Loading campaign rules"), detail: notice("Bitte versuche es gleich erneut.", "Please try again in a moment.") });
      return;
    }
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    try {
      // Luck and Defy Death's Advantage are decided here, before any write: a retried transaction reuses this exact roll.
      const defy = choice === "death" ? defySource({ defy: survival.defy, auto: defyOn, armed: defyArmed }) : undefined;
      const original = choice === "death" ? rollDeathSave(c, R, defy !== undefined) : undefined;
      const luckSource: LuckSource | undefined = original && luck && autoLuck ? (defaultLuck ? "auto" : "manual") : undefined;
      const action = original ? (luckSource ? luckyRoll(original) : original) : choice as "heroic" | "rally";
      const result = isDemo ? { patch: survivalPatch(c, R, action, luckSource, defy), logCampaign: null }
        : ownerUid ? await claimSurvival(characterRef(ownerUid, id), c, R, action, luckSource, defy) : undefined;
      if (!result) throw new Error(tr("Charakter noch nicht geladen.", "Character not loaded yet."));
      if (isDemo) patch(result.patch);
      if (luckSource && manualLuck) setLuckFor(undefined);
      if (defy === "manual") setDefyFor(undefined);
      if (action === "heroic") {
        showToast({ label: noticeRule("Heroic Warrior"), detail: notice("Heldische Inspiration erhalten", "Gained Heroic Inspiration") });
      } else if (action === "rally") {
        showToast({ label: noticeRule("Survivor"), detail: notice("Zugbeginn · +" + survival.healing + " TP", "Start of turn · +" + survival.healing + " HP"), kind: "heal" });
      } else {
        const label = rollLabel.deathSave();
        const face = action.rolls.find(d => d.kept)?.value;
        const saved = result.patch.deathSaves;
        const outcome = result.patch.currentHp === 1 ? (action.nat20 ? notice("1 TP zurück", "Regained 1 HP") : notice("Dem Tod trotzen · 1 TP zurück", "Defy Death · Regained 1 HP"))
          : saved?.success === 3 ? notice("Stabilisiert", "Stabilized") : saved?.fail === 3 ? notice("Gestorben", "Dead")
          : action.nat1 ? notice("Zwei Fehlschläge", "Two failures") : action.total >= 10 ? notice("Erfolg", "Success") : notice("Fehlschlag", "Failure");
        emitRoll({ edition: R.id, result: action, label, kind: "deathsave", characterId: isDemo ? undefined : id,
          characterName: c.name, campaignId: result.logCampaign });
        rollToast({ label, rollTitle: true, total: action.total, nat1: action.nat1, nat20: action.nat20,
          detail: joinCopy("d20 (" + face + ") " + fmtMod(action.modifier), outcome,
            luck && action !== original ? joinCopy(noticeRule(luck), "1 → " + action.rolls[action.rolls.length - 1].value) : "") });
      }
    } catch (e) {
      showToast({ label: notice("Aktion nicht ausgeführt", "Action failed"), detail: (e as Error).message });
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
      showToast({ label: notice("Stufenaufstieg gesperrt", "Level up locked"), detail: showXp ? notice(`Noch ${(XP_TABLE[Math.min(19, c.level)] - xp).toLocaleString("de-AT")} XP bis Stufe ${c.level + 1}.`, `${(XP_TABLE[Math.min(19, c.level)] - xp).toLocaleString("en-US")} XP to level ${c.level + 1}`) : notice("Der DM gibt den nächsten Stufenaufstieg frei (Gruppe aufsteigen).", "The DM unlocks the next level (Level up party).") });
      return;
    }
    if (c.campaignId && settingsCampaign !== c.campaignId && !isDemo) {
      showToast({ label: notice("Kampagnenregeln werden geladen", "Loading campaign rules"), detail: notice("Bitte versuche es gleich erneut.", "Please try again in a moment.") });
      return;
    }
    setWizard({ mode: "level", expected: c, id, method: settings?.hpMethod ?? "average" });
  };
  /** Rolls the level-up HP die once (locked roll) and shows it. */
  const rollHpDie = async (level: number, targetClass = c.className) => {
    const hitDie = R.getClass(targetClass)?.hitDie;
    if (!hitDie) throw new Error(staleAdvancement);
    const r = await levelUpDie(level, hitDie, targetClass);
    rollToast({ rollTitle: true, label: rollLabel.levelUpHp(level, hitDie), total: r,
      detail: joinCopy("d" + hitDie + " (" + r + ")", isDemo || isDm ? "" : notice("🔒 gespeichert", "🔒 saved")) });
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
    if (lvlDraft && !await ask(tr("Auswahl verwerfen", "Discard choices"), tr("Aufstieg abbrechen? Ohne „Aufstieg abschließen“ wird nichts gespeichert.", "Cancel level up? Nothing is saved until you select “Finish level up”."), true)) return;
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
    if (!await ask(tr("Zurücksetzen", "Reset rolls"), tr(`${list.length === 1 ? "Diesen Wurf" : `${list.length} Würfe`} zurücksetzen? Der Spieler darf dann genau einmal neu würfeln; das alte Ergebnis bleibt im Verlauf.`, `Reset ${list.length === 1 ? "this roll" : `${list.length} rolls`}? The player can reroll once. The previous result stays in the history.`), true)) return;
    resetRolls(campaignId, paramUid, list).catch((e: Error) => setError(e.message));
  };
  const withdrawPending = () => patch({ pendingEdit: null });
  const formatChange = (entry: HistoryEntry) => {
    const { summary, changes } = entry;
    if (!summary) return labelKeys(changes ?? []);
    const formatted = historyText(summary, R.id, item => inventoryName(item, R.id, itemCatalog));
    if (formatted) return formatted;
    if (summary === "Abgelehnt") return tr(summary, "Rejected");
    if (summary === "Hunter-Auswahl ergänzt") return tr("Jägerauswahl ergänzt", "Completed Hunter choices");
    if (summary === "Hunter: Lange Rast") return tr("Jäger: Lange Rast", "Hunter: Long rest");
    if (summary === "Hunter: Kurze Rast") return tr("Jäger: Kurze Rast", "Hunter: Short rest");
    if (summary.startsWith("Wartet auf Freigabe durch den DM: ")) return tr("Wartet auf Freigabe durch den DM: ", "Awaiting DM approval: ") + labelKeys(changes ?? []);
    if (summary.startsWith("Bearbeitet: ")) return tr("Bearbeitet: ", "Edited: ") + labelKeys(changes ?? []);
    if (summary.startsWith("Bonus-Cantrip: ")) return tr("Bonus-Zaubertrick: ", "Bonus cantrip: ") + spellLabel(summary.slice(15));
    if (summary.startsWith("Circle of the Land: ")) return rule("Circle of the Land") + ": "
      + rule(summary.slice(20).split(" · ")[0]) + (summary.endsWith(" · Lange Rast") ? tr(" · Lange Rast", " · Long rest") : "");
    if (summary.startsWith("Weapon Mastery")) return summary.split(" · ").map(part => part.split(": ")
      .map(value => value === "Lange Rast" ? tr(value, "Long rest") : value.split(", ").map(rule).join(", ")).join(": ")).join(" · ");
    for (const title of ["Magic Initiate", "Mystic Arcanum", loreFeature(R)]) {
      if (summary.startsWith(title + ": ")) return rule(title) + ": " + summary.slice(title.length + 2).split(", ").map(spellLabel).join(", ");
    }
    return summary.replace(/^Level Up auf (\d+)$/, (_, level) => tr("Aufstieg auf Stufe ", "Leveled up to ") + level)
      .replace(/^Charakter erstellt(?= · |$)/, tr("Charakter erstellt", "Character created"))
      .replace(/^Freigegeben \(Antrag von /, tr("Freigegeben (Antrag von ", "Approved (requested by "));
  };
  const fmtVal = (v: unknown, field: string): string => {
    if (v === null || v === undefined || v === "") return "–";
    if (Array.isArray(v)) return v.map(value => fmtVal(value, field)).join(", ") || "–";
    if (typeof v === "object") return Object.entries(v as Record<string, unknown>).map(([k, x]) => `${Object.hasOwn(ABBR, k) ? rule(ABBR[k as Ability]) : k} ${fmtVal(x, field)}`).join(", ");
    if (typeof v === "string") {
      if (field === "className" || field === "species" || field === "subclass") return characterText(R, field, v, c.className);
      if (["skillProficiencies", "expertise", "backgroundSkills", "landTerrain", "hunterChoices"].includes(field)) return rule(v);
      if (field === "savingThrows" && Object.hasOwn(ABBR, v)) return rule(ABBR[v as Ability]);
      if (field === "weaponMasteries") return masteryName(v);
      if (["spells", "loreSpells", "savantSpells", "landBonusCantrip"].includes(field)) return spellLabel(v);
      if (field === "background" && R.backgrounds.some(b => b.name === v)) return rule(v);
    }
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
    recoveryProblem = tr("Die gewählten Zaubereipunkte sind nicht mehr verfügbar.", "The selected Sorcery Points are no longer available.");
  } else if (Object.entries(restSlots).some(([key, count]) => arcaneSlots[key] && count + arcaneSlots[key] > (c.slotsUsed?.[key] ?? 0))) {
    recoveryProblem = tr("Beide Fähigkeiten nutzen dieselben Zauberplätze. Wähle pro Grad insgesamt höchstens so viele Plätze, wie du verbraucht hast.", "Both features use the same spell slots. For each level, choose no more than the total number of slots you’ve expended.");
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
    setManualChosen([]);
    setManualError("");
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
  /** The automatic Short Rest result; in manual mode only its ticked parts are written. */
  const shortRestPatch = (current: Sheet, timing?: RestTiming): Partial<Sheet> => {
    const next = rechargeShort(current, timing);
    return {
      ...tirelessRest(current),
      ...(hasPact(current) && { slotsUsed: { ...current.slotsUsed, pact: 0 }, ...(!current.progression && { spellCasts: {} }) }),
      ...(Object.keys(next).length && { usesUsed: { ...current.usesUsed, ...next } }),
    };
  };
  const finishShortRest = async () => {
    if (!mayRest || shortRestBusy || hunterBusy) return;
    if (hunterCanSwap && !recovering) { await finishHunterChoice("short"); return; }
    if (hunterChanged || recoveryProblem) return;
    if (recovering) {
      setShortRestBusy(true);
      setShortRestError("");
      try {
        // Manual mode claims only the chosen feature (no short-rest uses, Pact Magic or Tireless).
        if (isDemo || !ownerUid) {
          patch(recoveryRestPatch(c, restSlots, sheet => rechargeShort(sheet, rest), arcaneSlots, restorePoints, resourcesAuto));
        } else if (user) {
          await finishLandRecoveryRest(characterRef(ownerUid, id), user.uid, c.campaignId ?? null, restSlots, rechargeShort, arcaneSlots, restorePoints, resourcesAuto);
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
      const restored = recoveryChoices.filter(r => r.cost).map(r => noticeRule(r.title));
      if (restorePoints) restored.push(notice(`+${restorePoints} Zaubereipunkte`, `+${restorePoints} Sorcery Points`));
      if (!resourcesAuto) {
        // The rest stays open for the remaining manual choices.
        resetRecovery();
        showToast({ label: notice("Erholung beansprucht", "Recovery claimed"), detail: joinCopy(...restored) });
        return;
      }
      setSheet("");
      showToast({ label: notice("Kurze Rast beendet", "Short rest complete"), detail: joinCopy(shortDuration, ...restored) });
      return;
    }
    if (!resourcesAuto) return;
    setShortRestBusy(true);
    setShortRestError("");
    try {
      await saveRest(shortRestPatch, true);
    } catch (e) {
      setShortRestError((e as Error).message);
      return;
    } finally {
      setShortRestBusy(false);
    }
    setSheet("");
    showToast({ label: notice("Kurze Rast beendet", "Short rest complete"), detail: joinCopy(shortDuration, notice("Fähigkeiten gemäß Rastregel erneuert", "Features refreshed according to rest rules")) });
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
        throw new Error(tr("Charakter oder Punkte geändert. Bitte prüfe den aktuellen Stand.", "Character or points changed. Please check the latest values."));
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
  const restText = tr(
    `Dauer: ${longLabel}. Du erhältst ${longRestHp === "all" ? "alle Trefferpunkte" : "bis zur Hälfte deiner maximalen Trefferpunkte"}, ${longRestHitDice === "all" ? "alle Trefferwürfel" : "die Hälfte deiner Trefferwürfel"} und alle Zauberplätze zurück. Temporäre Trefferpunkte und Konzentration enden.`,
    `Duration: ${longLabel}. Recover ${longRestHp === "all" ? "all hit points" : "up to half your maximum hit points"}, ${longRestHitDice === "all" ? "all Hit Dice" : "half your Hit Dice"} and all spell slots. Temporary hit points and concentration end.`,
  ) + (resourcefulRest(c).inspiration ? tr(" Einfallsreich (Resourceful): Du erhältst Heldische Inspiration (Heroic Inspiration).",
    " Resourceful: you gain Heroic Inspiration.") : "");
  // Weapon Mastery and Wizard swaps need at least cleared slots, casts and concentration in the same
  // write (firestore.rules masteryWrite, wizardRestWrite); this route saves them with the full rest.
  const fullRestText = resourcesAuto ? restText : tr(
    "Manuelle Erholung ist aktiv. Diese Wahl wird trotzdem nur zusammen mit der vollständigen langen Rast gespeichert, weil die Regeln dafür mindestens leere Zauberplätze und das Ende der Konzentration verlangen. ",
    "Manual recovery is on. This choice is still saved only together with the complete long rest, because the rules require at least empty spell slots and ended concentration for it. ") + restText;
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
      // SRD 5.2.1 Human Resourceful; the key is omitted when already held (special rest writes too).
      ...resourcefulRest(current),
    };
  };
  // Read the latest counters before a whole-map reset so an unrelated concurrent edit survives.
  const saveRest = async (makePatch: (current: Sheet, timing?: RestTiming) => Partial<Sheet>, shownAuto: boolean) => {
    if (isDemo || !ownerUid) { patch(makePatch(c, rest)); return; }
    const target = characterRef(ownerUid, id);
    await runTransaction(target.firestore, async tx => {
      const current = (await tx.get(target)).data() as Sheet | undefined;
      if (!current || current.campaignId !== c.campaignId || current.level !== c.level
          || current.className !== c.className || current.ruleset !== c.ruleset) {
        throw new Error(tr("Charakter geändert. Bitte öffne die Rast erneut.", "Character changed. Please reopen the rest dialog."));
      }
      let timing: RestTiming | undefined;
      if (current.campaignId) {
        const party = (await tx.get(doc(target.firestore, "campaigns", current.campaignId))).data();
        timing = party?.settings?.rest;
        if (!party || (party.ownerId !== user?.uid && party.settings?.rest?.playersMayRest === false)) {
          throw new Error(tr("In dieser Kampagne löst der Spielleiter Rasten aus.", "The DM starts rests in this campaign."));
        }
        restRecovery(current.campaignId, party.settings, shownAuto);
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
  const saveLongRest = () => saveRest(longRestPatch, true);
  const restToast = () => showToast({ label: notice("Lange Rast beendet", "Long rest complete"),
    detail: joinCopy(longDuration, notice("Trefferpunkte, Zauberplätze und Fähigkeiten wiederhergestellt", "Hit points, spell slots and features restored")) });
  const openLand = (mode: typeof landDialog) => {
    if (mode === "rest") fullRestShown.current = resourcesAuto;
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
    // In manual mode the dialog states the full rest; its confirmation is the explicit choice.
    if (mode === "rest") fullRestShown.current = resourcesAuto;
    setMasteryDialog(mode);
  };
  const openWizardRest = () => {
    fullRestShown.current = resourcesAuto;
    setWizardRest(c);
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
        await saveRest(current => ({ ...longRestPatch(current), ...masteryRestPatch(current, expected, masteryDraft) }), fullRestShown.current);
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
      setMasteryError((e as Error).message || tr("Speichern fehlgeschlagen.", "Save failed."));
    } finally { setMasteryBusy(false); }
  };
  // The manual checklist offers terrain separately so it does not displace mastery or Hunter.
  // Plain label for render; the openers touch refs and run only on click.
  const altLabel = hunterCanSwap
    ? resourcesAuto ? tr("Jägeroptionen", "Hunter options") : tr("Jägeroptionen (nur die gewählte Fähigkeit)", "Hunter options (only the chosen feature)")
    : canChooseLand && resourcesAuto ? rule("Circle of the Land")
    : activeMasteries.length > 0 && !isDm ? rule("Weapon Mastery") : undefined;
  const restAlternative = !altLabel ? undefined
    : hunterCanSwap ? { label: altLabel, open: () => { prepareHunterChoice(); setHunterDialog("long"); } }
    : canChooseLand && resourcesAuto ? { label: altLabel, open: () => openLand("rest") }
    : { label: altLabel, open: () => openMastery("rest") };
  const openManualLong = () => {
    setManualChosen([]);
    setManualError("");
    setManualLong(true);
  };
  const longRest = async () => {
    if (!mayRest) return;
    setMenuOpen(false);
    if (!resourcesAuto) { openManualLong(); return; }
    if (wizardRestChoices(c)) { openWizardRest(); return; }
    if (restAlternative) { restAlternative.open(); return; }
    if (!await ask(tr("Lange Rast", "Long rest"), restText)) return;
    void saveLongRest().then(restToast).catch((err: Error) => setError(err.message));
  };
  const openRestAlternative = () => restAlternative?.open();
  const restCounterName = (key: string) => {
    const use = uses.find(u => u.key === key);
    return use ? resourceName(use.name) : rule(key);
  };
  const manualShortItems = sheet === "short" && !resourcesAuto ? manualRestItems(c, shortRestPatch(c, rest)) : [];
  const manualLongItems = manualLong && !resourcesAuto ? manualRestItems(c, longRestPatch(c)) : [];
  /** Write only the ticked effects, recomputed from the latest sheet and checked against what was shown. */
  const applyManualRest = async (kind: "short" | "long", seen: ManualRestItem[]) => {
    if (!mayRest || manualBusy || resourcesAuto || !manualChosen.length) return;
    setManualBusy(true);
    setManualError("");
    try {
      await saveRest((current, timing) => manualRestPatch(current,
        kind === "long" ? longRestPatch(current) : shortRestPatch(current, timing), manualChosen, seen) as Partial<Sheet>, false);
    } catch (e) {
      setManualError((e as Error).message || tr("Speichern fehlgeschlagen.", "Save failed."));
      return;
    } finally { setManualBusy(false); }
    setManualChosen([]);
    if (kind === "long") setManualLong(false);
    showToast({ label: notice("Erholung übernommen", "Recovery applied"),
      detail: notice("Nur die ausgewählten Effekte wurden gespeichert", "Only the selected effects were saved") });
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
        patch({ ...(resourcesAuto && restPatch(c, rest)), ...hunterChoicePatch(c, hunterDraft, mode) });
      } else {
        // Manual mode writes only the swap and its rest marker (commitHunterChoice autoRecovery).
        await commitHunterChoice(characterRef(ownerUid, id), expected, hunterDraft, mode, restPatch, resourcesAuto);
        if (user) void logChange(ownerUid, id, user.uid, user.displayName ?? undefined, ["hunterChoices"], {
          summary: mode === "repair" ? "Hunter-Auswahl ergänzt" : mode === "long" ? "Hunter: Lange Rast" : "Hunter: Kurze Rast",
        }).catch(() => {});
      }
      setHunterDialog(undefined);
      if (mode !== "repair" && !resourcesAuto) {
        showToast({ label: notice("Jägeroptionen gespeichert", "Hunter options saved"),
          detail: notice("Keine Erholung angewendet", "No recovery applied") });
        // Recovery stays the player's own choice: back to the manual long rest checklist.
        if (mode === "long") openManualLong();
      } else {
        if (mode === "short") {
          setSheet("");
          showToast({ label: notice("Kurze Rast beendet", "Short rest complete"), detail: shortDuration });
        }
        if (mode === "long") restToast();
      }
    } catch (e) {
      setHunterError((e as Error).message || tr("Speichern fehlgeschlagen.", "Save failed."));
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
            mode === "rest" ? longRestPatch : undefined, { longRestHp, longRestHitDice },
            fullRestShown.current ? "automatic" : "manual-full-rest");
          if (user) void logChange(ownerUid, id, user.uid, user.displayName ?? undefined,
            [mode === "rest" ? "landRestAt" : "landTerrain"], { summary });
        }
      }
      setLandDialog(undefined);
      if (mode === "rest") restToast();
    } catch (e) {
      setLandError((e as Error).message || tr("Speichern fehlgeschlagen.", "Save failed."));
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
      if (COIN_KEYS.some((k) => next[k] < 0)) throw new Error(tr("Nicht genug Münzen.", "Not enough coins."));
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
      if (COIN_KEYS.some((k) => back[k] < 0)) throw new Error(tr("Nicht genug Münzen.", "Not enough coins."));
      setC((prev) => (prev ? { ...prev, coins: back, coinLog: rest } : prev));
      return;
    }
    await changeCharacterCoins(ownerUid, id, {}, undefined, me, true);
  };

  const rite = hasPact(c) ? pactRecovery(c) : undefined;
  const performRite = async () => {
    if (!canEdit || pactBusy || !rite || !rite.amount || rite.used) return;
    const gain = rite.amount === 1 ? notice("1 Paktplatz", "1 Pact Slot") : notice(`${rite.amount} Paktplätze`, `${rite.amount} Pact Slots`);
    if (!await ask(tr("Ritual abschließen", "Complete ritual"), tr(`${rule(rite.key)}: Hast du das einminütige Ritual beendet?
${gain()} zurückgewinnen und die Nutzung bis zur nächsten langen Rast verbrauchen?`, `${rule(rite.key)}: Have you finished the one-minute ritual?\nRecover ${gain()} and expend this use until your next long rest?`))) return;
    setPactBusy(true);
    try {
      if (isDemo) patch(pactRecoveryPatch(c, rite));
      else if (ownerUid && user && id) {
        await claimPactRecovery(characterRef(ownerUid, id), user.uid, c.campaignId ?? null, rite);
      } else throw new Error(tr("Öffne den Charakterbogen erneut.", "Reopen the character sheet."));
      showToast({ label: noticeRule(rite.key), detail: surround(gain, "{} zurückgewonnen", "Recovered {}") });
    } catch (e) {
      showToast({ label: notice("Paktplätze nicht wiederhergestellt", "Pact Slots not restored"), detail: (e as Error).message });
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
    if (u.key === LARGE_FORM || u.key === FLIGHT) {
      patchUses({ [u.key]: used ? 0 : 1, [u.key === FLIGHT ? FLIGHT_ACTIVE : LARGE_ACTIVE]: 0 });
      return;
    }
    patchUses({ [u.key]: Math.max(0, Math.min(u.max, used + (index < used ? -1 : 1))) });
  };
  const spendUse = (u: LimitedUse) => {
    const used = spentCount(u, usesUsed[u.key]);
    if (used >= u.max) return;
    patchUses({ [u.key]: used + 1 });
    showToast({ label: surround(defer(resourceName, u.name), "{} genutzt", "Used {}"),
      detail: notice(`${u.max - used - 1} von ${u.max} übrig`, `${u.max - used - 1} of ${u.max} remaining`) });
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
      showToast({ label: drop ? notice("Porträt entfernt", "Portrait removed") : notice("Porträt gespeichert", "Portrait saved"), detail: "" });
    } catch (e) {
      showToast({ label: notice("Porträt nicht gespeichert", "Portrait not saved"), detail: (e as Error).message });
    } finally {
      setPortraitBusy(false);
    }
  }

  async function remove() {
    setMenuOpen(false);
    if (!ownerUid || !await ask(tr("Charakter löschen", "Delete character"), tr(`„${c!.name}“ wirklich löschen?`, `Delete “${c!.name}”?`), true)) return;
    await removeCharacter(ownerUid, id!);
    navigate("/characters");
  }

  // ---- Spells ----
  const permittedSpells = allowHomebrew && ownSheet ? homebrew.filter((e): e is ContentEntry & { level: number } =>
    e.level !== undefined && Number.isInteger(e.level) && e.level >= 0 && e.level <= 9) : [];
  const hbFor = (name: string) => permittedSpells.find((e) => e.name === name);
  const mayEditCards = canEdit && ownSheet && c.ownerId === ownerUid && c.campaignId == null;
  const manualSpellNote = tr("Grad und Konzentration fehlen. Zauberplätze und Wirkung am Tisch klären.",
    "Level and concentration unknown. Resolve slots and effects at the table.");
  const info = (name: string): SpellInfo | undefined => {
    const s = R.getSpell(name);
    if (s) return s;
    const e = hbFor(name);
    if (!e) {
      const card = mayEditCards && spells.includes(name) && privateSpell(c, name);
      if (!card) return undefined;
      return {
        ...card, privateCard: card, school: tr("Eigener Zauber", "Personal spell"), ritual: false,
        castingTime: "", range: "", components: "", duration: "",
        description: tr("Schaden und weitere Effekte am Tisch klären.", "Resolve damage and other effects at the table."),
      };
    }
    return {
      name: e.name, level: e.level, school: e.school ?? "", castingTime: e.info["Zeitaufwand"] ?? "", range: e.info["Reichweite"] ?? "",
      components: e.info["Komponenten"] ?? "", duration: e.info["Dauer"] ?? "", concentration: /concentration/i.test(e.info["Dauer"] ?? ""),
      ritual: false, description: entryText(e), homebrew: true,
    };
  };
  // A missing grade is neither a cantrip nor a leveled spell.
  const levelOf = (name: string) => info(name)?.level ?? -1;
  const resolved = (name: string) => levelOf(name) >= 0;
  const leveled = (name: string) => levelOf(name) > 0;
  const maxSpellLevel = R.spellSlots(sourceClass.className, sourceClass.level).reduce((m, r) => Math.max(m, r.spellLevel), 0);
  const isWizard = sourceClass.className === "Wizard";
  const prepTrack = sourceClass.className === "Wizard" || sourceClass.className === "Cleric" || sourceClass.className === "Druid"
    || (sourceClass.className === "Paladin" && (R.id === "5e-2024" || sourceClass.level >= 2))
    || (sourceClass.className === "Ranger" && R.id === "5e-2024")
    ? sourceClass.className : undefined;
  const savantSpells = hasEvocationSavant(sourceClass) ? Object.values(sourceClass.savantSpells ?? {}) : [];
  const spellbook = [...new Set([...spells, ...savantSpells])];
  // The legacy default still applies to ordinary entries, never to Savant additions.
  const prepared = (sourceClass.preparedSpells ?? spells.filter(leveled)).filter(s => !isWizard || spellbook.includes(s));
  const styleCantrips = warriorCantrips(R.id, sourceClass);
  const blessed = sourceClass.className === "Paladin";
  const castable = [...new Set([...spellbook.filter((s) => resolved(s) && (levelOf(s) === 0 || !isWizard || prepared.includes(s))), ...gains.prepared, ...loreSpells,
    ...styleCantrips, ...invocations.cantrips, ...invocations.rituals, ...(invocations.familiar ? ["Find Familiar"] : [])])];
  const pactOnly = (name: string) => legacyRules && invocations.rituals.includes(name) && !spells.includes(name);
  const chainCast = (name: string) => !legacyRules && invocations.familiar && name === "Find Familiar";
  const potent = (s: SpellInfo, feat: boolean) => !feat && !s.privateCard && castingPower && castable.includes(s.name)
    ? potentEffect(sourceClass, castingPower, s, mod(abil.wis), c.level) : undefined;
  const spellRange = (s: SpellInfo, feat: boolean) => feat ? s.range
    : potent(s, feat)?.range ?? invocations.range(s.name, s.range);
  // Resolve reference chunks only while rendering. Casting still uses canonical spell data.
  const spellCopies = new Map<string, SpellInfo>();
  const displaySpell = (spell: SpellInfo): SpellInfo => {
    const source = !spell.homebrew && R.getSpell(spell.name);
    const copy = source ? spellText(source, R.id) : spell;
    spellCopies.set(spell.name, copy);
    return copy;
  };
  const displayRange = (spell: SpellInfo, feat: boolean) => {
    const range = spellRange(spell, feat);
    return range === spell.range ? spellCopies.get(spell.name)?.range ?? range : range;
  };
  const damageType = (type: string) => rule(type.charAt(0).toUpperCase() + type.slice(1));
  const beams = 1 + Number(c.level >= 5) + Number(c.level >= 11) + Number(c.level >= 17);
  const powerNote = (name: string, feat: boolean) => {
    const spell = info(name);
    const effect = spell && potent(spell, feat);
    if (!effect || !spell) return "";
    if (!spell.damage) return spell.range !== effect.range ? rule("Potent Spellcasting") : "";
    const vitality = effect.tempHp ? tr(` · Nach Schaden: ${effect.tempHp} temporäre TP für dich oder eine Kreatur in 60 ft`, ` · After dealing damage: ${effect.tempHp} temporary HP for you or a creature within 60 ft`) : "";
    return tr(`Verstärkte Zaubertricks · WEI ${fmtMod(effect.bonus)}${vitality}`, `Potent Spellcasting · WIS ${fmtMod(effect.bonus)}${vitality}`);
  };
  const spellNote = (name: string, feat: boolean) => [
    powerNote(name, feat),
    name === "Eldritch Blast" && beams > 1 ? beams + tr(" Strahlen · einzeln würfeln", " beams · roll separately") : "",
    !feat && invocations.repelling(name) ? rule("Repelling Blast") : "",
  ].filter(Boolean).join(" · ");
  const cantripMax = R.cantrips(sourceClass.className, sourceClass.level)
    + orderExtra(orderFor(R.id, sourceClass.className, sourceClass.features));
  const { count: prepMax, kind: spellCountKind } = R.spellCount(sourceClass.className, sourceClass.level, abil);
  const spellCountLabel = spellCountKind === "known" ? tr("Bekannt", "Known") : tr("Vorbereitet", "Prepared");
  const bookMax = 6 + 2 * (sourceClass.level - 1);
  const secrets = bardSecrets(R, sourceClass.className, sourceClass.level, abil, spells.filter(resolved), levelOf);
  const cantripCount = secrets?.cantrips ?? spells.filter((s) => levelOf(s) === 0).length;
  const leveledCount = isWizard ? prepared.filter(leveled).length : secrets?.known ?? spells.filter(leveled).length;
  const bookCount = spells.filter(leveled).length;
  const isCaster = !!spellClass?.caster || spells.length > 0 || !!originList || origins.length > 0 || !!lineage;
  // Spell picker: during a pending level-up it works on the draft (new level, draft spell list).
  const pLevel = lvlDraft?.level ?? classLevel;
  const pGains = subclassSpellBenefits(R, c.className, pLevel, lvlDraft?.subclass ?? c.subclass, c.landTerrain, c.landBonusCantrip, spores?.spores);
  const pSpells = (lvlDraft?.spells ?? spells).filter((s) => !pGains.fixed.has(s));
  const pPrepared = lvlDraft ? (lvlDraft.preparedSpells ?? pSpells.filter(leveled)) : prepared;
  const pMaxSpellLevel = lvlDraft ? R.spellSlots(c.className, pLevel).reduce((m, r) => Math.max(m, r.spellLevel), 0) : maxSpellLevel;
  const pCantripMax = R.cantrips(c.className, pLevel) + orderExtra(orderFor(R.id, c.className, features));
  const pPrepMax = R.spellCount(c.className, pLevel, abil).count;
  const pBookMax = 6 + 2 * (pLevel - 1);
  const pSecrets = lvlDraft ? bardSecrets(R, c.className, pLevel, abil, pSpells.filter(resolved), levelOf) : starterCasting ? secrets : undefined;
  const pCantripCount = pSecrets?.cantrips ?? pSpells.filter((s) => levelOf(s) === 0).length;
  const pBookCount = pSpells.filter(leveled).length;
  const pLeveledCount = isWizard ? pPrepared.filter(leveled).length : pSecrets?.known ?? pBookCount;
  // Adding/removing spells outside a level-up is locked for players in a DM-controlled campaign.
  const spellsLocked = editLocked && !lvlDraft;
  const spellPickFull = (name: string, level: number) => pSecrets ? !pSecrets.allows(name, level)
    : level === 0 ? pCantripCount >= pCantripMax
    : isWizard ? pBookCount >= pBookMax : pLeveledCount >= pPrepMax;

  const free = (r: SlotRow) => r.total - (c.slotsUsed?.[r.key] ?? 0);
  // The 2014 Infernal Legacy grants one casting, not access through class slots.
  const lineageOnly = (source: SpellSource) => source === "lineage" && legacyTiefling;
  const slotOptions = (name: string, source: SpellSource) => {
    if (lineageOnly(source) || !resolved(name)) return [];
    const l = Math.max(1, levelOf(name));
    return slots.filter((r) => r.spellLevel >= l && free(r) > 0);
  };
  const channel = clericChannel(c);
  const surge = fighterAction(c, "Action Surge");
  const reroll = saveFor?.id === channelId ? fighterAction(saveFor.sheet, "Indomitable") : undefined;
  const saveEffect = R.exhaustionD20("save", exhaustion);
  const saveBonus = (a: Ability) => mod(abil[a]) + (saves.includes(a) ? prof : 0) + sum(itemBonus.save(a));
  const performFighterAction = async (ability?: Ability, againstMagic = false) => {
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
      else throw new Error(tr("Charakter noch nicht geladen.", "Character not loaded yet."));
    } catch (e) {
      const message = (e as Error).message || tr("Nutzung nicht verfügbar.", "Use unavailable.");
      if (ability) setCastError(message);
      else showToast({ label: notice("Tatendrang nicht eingesetzt", "Action Surge not used"), detail: message });
      return;
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
    if (ability) {
      setSaveFor(undefined);
      // The shared d20 helper applies exhaustion once and logs the new save.
      d20("Indomitable · " + rollLabel.save(ability), saveBonus(ability) + pool.bonus, "save", { advantage: (rollBenefits || againstMagic) && gnomeSaveAdvantage(c, ability, againstMagic) });
    } else {
      showToast({ label: noticeRule(key), detail: pool.old ? notice("Eine zusätzliche Aktion in diesem Zug", "One extra action this turn") : notice("Eine zusätzliche Aktion · keine Magie-Aktion", "One extra action · no Magic action") });
    }
  };
  const wind = secondWind(c);
  const shift = wind?.shift ? notice("Taktikwechsel · bis zu " + halfSpeed + " ft. ohne Gelegenheitsangriffe",
    "Tactical Shift · up to " + halfSpeed + " ft. without provoking opportunity attacks") : undefined;
  const mind = mindFor?.id === channelId ? secondWind(mindFor.sheet) : undefined;
  const mindNeeded = mindGap === "" ? undefined : Number(mindGap);
  const invalidMind = mindNeeded !== undefined && (!Number.isSafeInteger(mindNeeded) || mindNeeded < 1);
  const applyWind = async (heal: boolean) => {
    const pool = heal ? wind : mind;
    const source = heal ? c : mindFor?.sheet;
    if (!pool || !source || !canEdit || recoveryBusy.current || pool.used >= pool.max
      || (!heal && (!pool.mind || invalidMind)) || (heal && !healingLoaded)) return;
    // Tactical Mind is not healing and always rolls; manual Second Wind only spends the use.
    const autoHeal = !heal || healingAuto;
    const result = autoHeal ? rollDice(heal ? "1d10+" + pool.level : "1d10") : undefined;
    const rolled = result ? result.rolls[0].value : 0;
    const choice: WindChoice = !heal ? { kind: "mind", rolled, needed: mindNeeded } : result ? { kind: "heal", rolled } : { kind: "manual" };
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    setCastError("");
    try {
      if (isDemo) patch(windPatch(c, choice, autoHeal));
      else if (ownerUid) await claimWind(characterRef(ownerUid, id), source, choice, autoHeal);
      else throw new Error(tr("Charakter noch nicht geladen.", "Character not loaded yet."));
    } catch (e) {
      const message = (e as Error).message || tr("Durchschnaufen nicht verfügbar.", "Second Wind unavailable.");
      if (heal) showToast({ label: notice("Durchschnaufen nicht eingesetzt", "Second Wind not used"), detail: message });
      else setCastError(message);
      return;
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
    setMindFor(undefined);
    if (!result) {
      // No dice, no roll event, no total: the toast only reports the spent use.
      showToast({ label: noticeRule(WIND_KEY), detail: joinCopy(windManualDetail(pool.level), shift ?? "") });
      return;
    }
    const label = heal ? WIND_KEY : "Tactical Mind";
    const detail = heal ? joinCopy(result.expression, notice("Wurf: " + rolled, "Roll: " + rolled), shift ?? "")
      : mindNeeded === undefined ? notice("Bei Misserfolg Nutzung am Zähler zurückgeben", "If the check fails, manually refund the use")
      : rolled < mindNeeded ? notice("Weiterhin misslungen · Nutzung behalten", "Still failed · Use retained") : notice("Erfolg · Nutzung verbraucht", "Success · Use expended");
    announce(result, label, heal ? "hp" : "other");
    rollToast({ label, rollTitle: true, detail, total: result.total, kind: heal ? "heal" : undefined });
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
      else throw new Error(tr("Charakter noch nicht geladen.", "Character not loaded yet."));
      setFormFor(undefined);
    } catch (e) {
      const detail = (e as Error).message || tr("Große Gestalt nicht verfügbar.", "Large Form unavailable.");
      if (start) setCastError(detail);
      else showToast({ label: noticeRule(LARGE_FORM), detail });
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
  };
  const stoneAction = tr("Steingespür einsetzen", "Use Stonecunning");
  const activateStonecunning = async () => {
    if (!canEdit || recoveryBusy.current || !stonePool?.available) return;
    if (!await ask(stoneAction, tr(
      "Als Bonusaktion erhältst du 10 Minuten lang Erschütterungssinn (60 ft). Dafür musst du natürlichen oder bearbeiteten Stein berühren. Du ortest Kreaturen und bewegte Objekte auf derselben Oberfläche oder in derselben Flüssigkeit. Das ist keine Sicht und erfasst nichts in der Luft.",
      "As a Bonus Action, gain Tremorsense (60 ft) for 10 minutes. To use it, stay in contact with natural or worked stone. Locate creatures and moving objects touching the same surface or liquid. This isn’t sight and can’t detect airborne targets.",
    )) || recoveryBusy.current) return;
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    try {
      if (isDemo) patch(stonePatch(c));
      else if (ownerUid) await claimStone(characterRef(ownerUid, id), c);
      else throw new Error(tr("Charakter noch nicht geladen.", "Character not loaded yet."));
      showToast({ label: noticeRule(STONE_KEY), detail: notice(
        "Erschütterungssinn · 60 ft · 10 Spielminuten · Nur mit Steinkontakt",
        "Tremorsense · 60 ft · 10 in-game minutes · Requires contact with stone",
      ) });
    } catch (e) {
      showToast({ label: noticeRule(STONE_KEY), detail: (e as Error).message });
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
  };
  const changeFlight = async () => {
    if (!canEdit || recoveryBusy.current || !flight || (!flight.active && !flight.available)) return;
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    try {
      if (isDemo) patch(flightPatch(c, !flight.active));
      else if (ownerUid) await claimFlight(characterRef(ownerUid, id), c, !flight.active);
      else throw new Error(tr("Charakter noch nicht geladen.", "Character not loaded yet."));
    } catch (e) {
      showToast({ label: noticeRule(FLIGHT), detail: (e as Error).message });
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
  };
  const ancestor = c.species === "Dragonborn" ? dragonChoice(c.features) : undefined;
  const breath = breathWeapon(c);
  const openingBreath = breathFor?.id === channelId ? breathWeapon(breathFor.sheet) : undefined;
  const applyBreath = async (shape: BreathShape) => {
    if (!canEdit || !breathFor || !openingBreath?.available || recoveryBusy.current || castError) return;
    if (openingBreath.shape && openingBreath.shape !== shape) return;
    const { choice, save, dc, expression } = openingBreath;
    const roll = rollDice(expression);
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    try {
      if (isDemo) patch(breathPatch(breathFor.sheet));
      else if (ownerUid) await claimBreath(characterRef(ownerUid, id), breathFor.sheet);
      else throw new Error(tr("Charakter noch nicht geladen.", "Character not loaded yet."));
      setBreathFor(undefined);
    } catch (e) {
      setCastError((e as Error).message || tr("Odemwaffe nicht verfügbar.", "Breath Weapon unavailable."));
      return;
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
    const label = BREATH_KEY + " · " + choice.type;
    announce(roll, label, "damage");
    rollToast({ label, rollTitle: true, total: roll.total, detail: breathResult(expression, shape, save, dc, roll.total) });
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
      else throw new Error(tr("Charakter noch nicht geladen.", "Character not loaded yet."));
      setGiantFor(undefined);
    } catch (e) {
      setCastError((e as Error).message || tr("Riesische Abstammung nicht verfügbar.", "Giant Ancestry unavailable."));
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
      const title = noticeRule(boon.choice.name);
      rollToast({ label: giantFor.critical ? joinCopy(title, notice("Kritischer Treffer", "Critical hit")) : title, total,
        detail: joinCopy(roll.expression, stone ? notice("Schadensreduktion", "Damage reduction") : noticeRule(effect)) });
    } else showToast({ label: noticeRule(boon.choice.name), detail: defer(giantDetail, boon.choice) });
  };
  const rush = adrenalineRush(c);
  const rushSource = rushFor?.id === channelId ? rushFor.sheet : undefined;
  const openingRush = rushSource && adrenalineRush(rushSource);
  const dash = rushSource ? R.exhaustionSpeed(rushSource.speed, rushSource.exhaustion ?? 0) : 0;
  // Auto: the dialog's keep/replace. Manual: the row (no dialog) or the dialog after a live switch;
  // it only spends the use, the Dash stays and temporary HP are left to the player.
  const applyRush = async (choice: "keep" | "replace" | "manual", row?: Sheet) => {
    const source = row ?? rushSource;
    const pool = source && adrenalineRush(source);
    const inDialog = !row;
    if (!canEdit || !source || !pool?.available || recoveryBusy.current || (inDialog && castError) || !tempHpLoaded) return;
    const speed = R.exhaustionSpeed(source.speed, source.exhaustion ?? 0);
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    if (!inDialog) setCastError("");
    try {
      // Demo is always automatic; its manual branch only exists for completeness.
      if (isDemo) patch(choice === "manual" ? { usesUsed: { ...source.usesUsed, [ADRENALINE_KEY]: pool.used + 1 } } : adrenalinePatch(source, choice));
      else if (ownerUid) await claimAdrenaline(characterRef(ownerUid, id), source, choice);
      else throw new Error(tr("Charakter noch nicht geladen.", "Character not loaded yet."));
      setRushFor(undefined);
      if (choice === "manual") showToast({ label: noticeRule(ADRENALINE_KEY), detail: rushManualDetail({ dash: speed, amount: pool.max }) });
      else {
        const hp = choice === "keep" ? source.tempHp : pool.max;
        showToast({ label: noticeRule(ADRENALINE_KEY), detail: notice(`Spurt · +${speed} ft · ${hp} temp. TP`, `Dash · +${speed} ft · ${hp} temp. HP`) });
      }
    } catch (e) {
      const message = (e as Error).message || tr("Adrenalinrausch nicht verfügbar.", "Adrenaline Rush unavailable.");
      // Stale mode: nothing was saved. Reopen on the current sheet in the current mode, with the reason.
      if (isStalePolicy(e)) setRushFor({ id: channelId, sheet: c, stale: message });
      else if (inDialog) setCastError(message);
      else showToast({ label: notice("Adrenalinrausch nicht eingesetzt", "Adrenaline Rush not used"), detail: message });
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
  };
  const endurance = tireless(c);
  const rollTireless = async () => {
    if (!canEdit || !endurance?.available || recoveryBusy.current || tempOffer || !tempHpLoaded) return;
    // Manual temporary HP: no dice and no face – the claim only spends the use.
    const roll = tempHpAuto ? rollDice(tirelessFormula(endurance.wis)) : undefined;
    const face = roll ? roll.rolls[0].value : null;
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    setCastError("");
    try {
      if (isDemo) patch(face === null ? { usesUsed: { ...c.usesUsed, [TIRELESS_KEY]: endurance.used + 1 } } : tirelessPatch(c, face));
      else if (ownerUid) await claimTireless(characterRef(ownerUid, id), c, face);
      else throw new Error(tr("Charakter noch nicht geladen.", "Character not loaded yet."));
    } catch (e) {
      showToast({ label: notice("Unermüdlichkeit nicht eingesetzt", "Tireless not used"), detail: (e as Error).message });
      return;
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
    if (!roll || face === null) {
      showToast({ label: noticeRule("Tireless"), detail: tirelessManualDetail(endurance.wis) });
      return;
    }
    const total = Math.max(1, roll.total);
    announce({ ...roll, total }, "Tireless", "hp");
    // Rolling consumes the use. Declining a replacement never refunds it.
    if (c.tempHp > 0) setTempOffer({ id: channelId, sheet: c, face, total });
    else rollToast({ label: noticeRule("Tireless"), total, detail: joinCopy(roll.expression, notice("Temporäre TP erhalten", "Gained temporary HP")) });
  };
  const replaceTireless = async () => {
    // Replacing is a temporary HP write: only while the campaign mode is (still) automatic.
    if (!canEdit || !tempOffer || recoveryBusy.current || castError || !tempHpAuto || !tempHpLoaded) return;
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    try {
      if (isDemo) patch({ tempHp: tempOffer.total });
      else if (ownerUid) await claimTirelessReplacement(characterRef(ownerUid, id), tempOffer.sheet, tempOffer.face);
      else throw new Error(tr("Charakter noch nicht geladen.", "Character not loaded yet."));
      setTempOffer(undefined);
      showToast({ label: noticeRule("Tireless"), total: tempOffer.total, detail: notice("Temporäre TP ersetzt", "Temporary HP replaced") });
    } catch (e) {
      // Stale mode: the replacement is dropped and the spent use is never refunded.
      if (isStalePolicy(e)) {
        setTempOffer(undefined);
        showToast({ label: noticeRule("Tireless"), detail: joinCopy(staleReplacementDetail(), (e as Error).message) });
      } else setCastError((e as Error).message || tr("Temporäre TP konnten nicht ersetzt werden.", "Couldn’t replace temporary HP."));
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
  };
  const body = wholeness(c);
  const bodyHeal = !body ? "" : body.old ? 3 * body.level + tr(" TP", " HP") : "1d" + body.die + fmtMod(body.wis);
  const healBody = async () => {
    if (!canEdit || !body?.available || recoveryBusy.current || !healingLoaded) return;
    const autoHeal = healingAuto;
    // Manual healing passes no die face: only the use is spent.
    const roll = body.old || !autoHeal ? undefined : rollDice(bodyHeal);
    const face = roll?.rolls[0].value;
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    try {
      const changes = wholenessPatch(c, face, autoHeal);
      if (isDemo) patch(changes);
      else if (ownerUid) await claimWholeness(characterRef(ownerUid, id), c, face, autoHeal);
      else throw new Error(tr("Charakter noch nicht geladen.", "Character not loaded yet."));
      if (!autoHeal) {
        showToast({ label: noticeRule(WHOLENESS_KEY), detail: wholenessManualDetail({ old: body.old, formula: bodyHeal,
          level: body.level, remaining: body.max - body.used - 1, max: body.max }) });
        return;
      }
      const total = roll ? Math.max(1, roll.total) : 3 * body.level;
      const gained = (changes.currentHp ?? c.currentHp) - c.currentHp;
      const toast = { label: noticeRule(WHOLENESS_KEY), kind: "heal" as const, total,
        detail: joinCopy(roll?.expression ?? "", notice("+" + gained + " TP", "+" + gained + " HP"),
          notice((body.max - body.used - 1) + "/" + body.max + " übrig", (body.max - body.used - 1) + "/" + body.max + " remaining")) };
      if (roll) {
        announce({ ...roll, total }, WHOLENESS_KEY, "hp");
        rollToast(toast);
      } else showToast(toast);
    } catch (e) {
      showToast({ label: surround(noticeRule(WHOLENESS_KEY), "{} nicht eingesetzt", "{} not used"), detail: (e as Error).message || notice("Heilung nicht verfügbar.", "Healing unavailable.") });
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
      else throw new Error(tr("Charakter noch nicht geladen.", "Character not loaded yet."));
      setRageFor(undefined);
      showToast(choice === "recover"
        ? { label: noticeRule("Persistent Rage"), detail: notice("Alle Kampfrausch-Nutzungen zurückgewonnen", "All Rage uses restored") }
        : { label: notice("Kampfrausch begonnen", "Rage started"), detail: joinCopy(source.concentration ? notice("Konzentration beendet", "Concentration ended") : "", notice("Dauer am Tisch verfolgen", "Track duration at the table")) });
    } catch (e) {
      setCastError((e as Error).message || tr("Kampfrausch nicht verfügbar.", "Rage unavailable."));
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
  };
  const rageButton = (recover: boolean) => canEdit && <button className="sh-mini"
    aria-label={recover ? tr("Anhaltenden Kampfrausch einsetzen", "Use Persistent Rage") : tr("Kampfrausch einsetzen", "Use Rage")}
    disabled={claimingRecovery || !(recover ? rage?.recover : rage?.available)}
    onClick={() => openRage(recover ? "recover" : "start")}>{recover ? tr("Initiative", "Initiative") : tr("Einsetzen", "Use")}</button>;
  const monk = monkInitiative(c);
  const openingMonk = monkFor?.id === channelId ? monkInitiative(monkFor.sheet) : undefined;
  const openMonk = (total?: number) => {
    if (!canEdit || !monk || recoveryBusy.current) return;
    setCastError("");
    setMonkFor({ id: channelId, sheet: c, initiative: total });
  };
  const rollInitiative = () => {
    const total = d20(rollLabel.initiative(), initiative, "initiative", { advantage: traitRoll({ kind: "initiative" }) });
    if (monk?.metabolism || monk?.perfect || rage?.recover) afterRollShown(() => {
      if (monk?.metabolism || monk?.perfect) openMonk(total);
      if (rage?.recover) openRage("recover", total);
    });
  };
  const applyMonk = async (kind: MonkChoice["kind"]) => {
    const pool = openingMonk;
    if (!canEdit || !pool || !monkFor || recoveryBusy.current || castError
      || !(kind === "perfect" ? pool.perfect : pool.metabolism) || (kind === "metabolism" && !healingLoaded)) return;
    const source = monkFor.sheet;
    // Uncanny Metabolism follows the campaign healing switch: manual restores Focus and marks the use
    // without a die (rolled: null). Perfect Focus / Perfect Self never heal and ignore the switch.
    const autoHeal = healingAuto;
    const result = kind === "metabolism" && autoHeal ? rollDice("1d" + pool.die + "+" + pool.level) : undefined;
    const choice: MonkChoice = kind === "perfect" ? { kind: "perfect" } : metabolismChoice(autoHeal, () => result!.rolls[0].value);
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    try {
      const changes = monkPatch(source, choice);
      if (isDemo) patch(changes);
      else if (ownerUid) await claimMonk(characterRef(ownerUid, id), source, choice);
      else throw new Error(tr("Charakter noch nicht geladen.", "Character not loaded yet."));
      // Keep the initiative snapshot, including only our own committed Monk changes.
      setRageFor(prev => prev?.id === channelId && prev.sheet === source
        ? { ...prev, sheet: { ...source, ...changes } } : prev);
      setMonkFor(undefined);
      if (kind === "metabolism" && !result) {
        showToast({ label: noticeRule(METABOLISM_KEY), detail: metabolismManualDetail(pool.spent, pool.die, pool.level) });
      } else if (result) {
        const healed = (changes.currentHp ?? source.currentHp) - source.currentHp;
        const label = METABOLISM_KEY;
        announce(result, label, "hp");
        rollToast({ label, rollTitle: true, kind: "heal", total: result.total,
          detail: joinCopy(result.expression, notice("+" + healed + " TP", "+" + healed + " HP"), defer(monkGain, pool.spent, false)) });
      } else {
        showToast({ label: pool.old ? noticeRule("Perfect Self") : noticeRule("Perfect Focus"), detail: defer(monkGain, pool.perfect, pool.old) });
      }
    } catch (e) {
      // HealingPolicyError: the campaign healing mode changed under the dialog and nothing was saved.
      // Reopen on the current sheet in the current mode with the reason; the initiative stays shown.
      if ((e as { stale?: unknown }).stale === true) {
        setMonkFor({ id: channelId, sheet: c, initiative: monkFor.initiative, stale: (e as Error).message });
      } else setCastError((e as Error).message || tr("Erholung nicht verfügbar.", "Recovery unavailable."));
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
      else throw new Error(tr("Charakter noch nicht geladen.", "Character not loaded yet."));
    } catch (e) {
      setCastError((e as Error).message || tr("Bardische Inspiration nicht verfügbar.", "Bardic Inspiration unavailable."));
      return;
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
    setBardFor(undefined);
    if (die) {
      const cutting = choice.kind === "cutting";
      const label = cutting ? "Cutting Words · abziehen" : "Peerless Skill · addieren";
      const detail = cutting ? notice("Vom Wurf des Ziels abziehen", "Subtract from the target’s roll") : inspiration.old ? notice("Zum Attributswurf addieren", "Add to the ability check")
        : keepsPeerless(inspiration, choice) ? notice("Weiterhin misslungen · Nutzung behalten", "Still failed · Use retained")
        : needed === undefined ? notice("Bei Misserfolg Nutzung am Zähler zurückgeben", "If the check fails, manually refund the use") : notice("Erfolg · Nutzung verbraucht", "Success · Use expended");
      announce(die, label, "other");
      rollToast({ label, rollTitle: true, detail, total: cutting ? -die.total : die.total });
      return;
    }
    const gain = choice.kind === "initiative" ? inspiration.superior : 1;
    showToast(choice.kind === "give"
      ? { label: noticeRule(BARDIC_KEY), detail: joinCopy(notice("d" + inspiration.die + " verliehen", "d" + inspiration.die + " granted"),
        inspiration.old ? notice("10 Minuten", "10 minutes") : notice("1 Stunde", "1 hour")) }
      : { label: choice.kind === "initiative" ? noticeRule("Superior Inspiration") : noticeRule("Font of Inspiration"),
        detail: surround("+" + gain + " · " + (inspiration.max - inspiration.used + gain) + "/" + inspiration.max, "{} verfügbar", "{} available") });
  };
  const hands = handsFor?.id === channelId ? layOnHands(handsFor.sheet) : undefined;
  const applyHands = async (choice: HandsChoice) => {
    if (!hands || !handsFor || !canEdit || recoveryBusy.current) return;
    const cost = handsCost(hands, choice);
    if (!cost || (choice.self && choice.heal > 0 && !healingLoaded)) return;
    // Only self healing follows the campaign switch; other targets and cures are unchanged.
    const autoHeal = healingAuto;
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    setCastError("");
    try {
      if (isDemo) patch(handsPatch(c, choice, autoHeal));
      else if (ownerUid) await claimHands(characterRef(ownerUid, id), handsFor.sheet, choice, autoHeal);
      else throw new Error(tr("Charakter noch nicht geladen.", "Character not loaded yet."));
    } catch (e) {
      // HealingPolicyError: the campaign healing mode changed under the dialog and nothing was saved.
      // Drop the choice and reopen on the current sheet in the current mode, with the reason shown.
      if ((e as { stale?: unknown }).stale === true) {
        setHandsFor({ id: channelId, sheet: c, round: (handsFor.round ?? 0) + 1, stale: (e as Error).message });
      } else setCastError((e as Error).message || tr("Handauflegen nicht verfügbar.", "Lay on Hands unavailable."));
      return;
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
    setHandsFor(undefined);
    const effects: Copy[] = [];
    if (choice.heal) effects.push(choice.self ? handsSelfEffect(choice.heal, autoHeal)
      : notice(choice.heal + " TP am Ziel eintragen", choice.heal + " HP to record on the target"));
    if (choice.diseases) effects.push(notice("Krankheiten: " + choice.diseases, "Diseases: " + choice.diseases));
    if (choice.poisons) effects.push(notice("Gifte: " + choice.poisons, "Poisons: " + choice.poisons));
    const remaining = hands.max - hands.used - cost;
    effects.push(...choice.conditions.map(noticeRule), notice(remaining + " Punkte übrig", remaining + " points remaining"));
    showToast({ label: noticeRule("Lay on Hands"), detail: joinCopy(...effects) });
  };
  const invokeChannel = async (action: ChannelAction) => {
    if (!channel || !canEdit || recoveryBusy.current || channelFor !== channelId) return;
    recoveryBusy.current = true;
    setClaimingRecovery(true);
    setCastError("");
    try {
      if (isDemo) patch(channelPatch(c, action));
      else if (ownerUid) await claimChannel(characterRef(ownerUid, id), c, action);
      else throw new Error(tr("Charakter noch nicht geladen.", "Character not loaded yet."));
    } catch (e) {
      setCastError((e as Error).message || tr("Göttliche Macht fokussieren nicht verfügbar.", "Channel Divinity unavailable."));
      return;
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
    setChannelFor(undefined);
    const { roll, ...result } = channelResult(channel, action);
    const toast = { ...result, ...channelCopy(result.label, result.detail, R.id) };
    if (roll) {
      announce(roll, result.label, toast.kind === "heal" ? "hp" : "damage");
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
      showToast({ label: noticeRule("Wild Resurgence"), detail: choice === "gain"
        ? notice("1 Tiergestalt verbraucht · +1 Zauberplatz des 1. Grades bis zur langen Rast", "1 Wild Shape expended · +1 level 1 slot until your long rest")
        : surround(choice === "pact" ? notice("Paktplatz", "Pact Slot") : notice("Zauberplatz Grad " + choice, "Level " + choice + " slot"),
          "{} verbraucht · +1 Tiergestalt", "{} expended · +1 Wild Shape") });
    } catch (e) {
      setCastError((e as Error).message || tr("Tausch fehlgeschlagen.", "Exchange failed."));
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
  };
  // A distinct action, never a prepared spell, Chain cast or ritual.
  const companion = wildCompanion(c);
  const summonCompanion = async (row?: SlotRow, pay?: { shownAuto: boolean; recall?: number }) => {
    if (!companion || !canEdit || recoveryBusy.current || companionFor !== id
      || (row ? free(row) <= 0 : companion.remaining <= 0)) return;
    const spell = "Find Familiar";
    const shownAuto = pay?.shownAuto ?? payAuto;
    if (row && slotsBlocked) return;
    if (row && shownAuto !== slotsAuto) { paidStale(); return; }
    // Automatic: the app rolls Spell Recall once per action. Manual: the player's own d4 face.
    const eligible = !!row && canRecall(R, c, row.spellLevel);
    const rolled = eligible && shownAuto ? rollDice("1d4") : undefined;
    const face = !eligible ? undefined : shownAuto ? rolled?.total : pay?.recall;
    if (eligible && face === undefined) return;
    const recall = face === undefined ? undefined : { total: face };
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
        await claimWildCompanion(characterRef(ownerUid, id), c, row, recall?.total, shownAuto);
      }
    } catch (e) {
      if (e instanceof SlotModeError) { paidStale(); return; }
      if (e instanceof CampaignUnavailableError) { paidUnavailable(c.campaignId); return; }
      setSlotPick(undefined);
      setCastError((e as Error).message || tr("Wilder Gefährte konnte nicht gespeichert werden.", "Couldn’t save Wild Companion."));
      return;
    } finally {
      recoveryBusy.current = false;
      setClaimingRecovery(false);
    }
    const entry: CastLog = { key: Date.now(), spell, companion: true, pact: row?.key === "pact",
      level: row?.spellLevel, via: "Wild Shape", recall: recall?.total, saved, entered: !!recall && !rolled };
    setRecallResult(recall ? { id, cast: entry } : undefined);
    // Only an app roll goes to the dice log; a player's own d4 is shown, never broadcast as rolled.
    if (rolled) announce(rolled, RECALL + " · " + spell, "spell");
    (rolled ? rollToast : showToast)(castNotice(entry));
    setCastLog(log => [entry, ...log].slice(0, 50));
    setCompanionFor(undefined);
  };
  const mayRecoverCast = (name: string) => hasCircleCast && gains.temporary.has(name)
    && levelOf(name) > 0 && !usesUsed[LAND_RECOVERY];
  const classGrants = grantedCasts(c);
  const lineageGrants = (tiefling ? tieflingGrants(c) : gnome ? gnomeGrants(c) : elfGrants(c)).map(g => ({ ...g, className: null }));
  const grantForSpell = (name: string, source: SpellSource) => source === "lineage"
    ? lineageGrants.find(g => g.spell === name) : source === "class" && gains.fixed.has(name)
    ? classGrants.find(g => g.className === sourceClass.className && g.spell === name) : undefined;
  const patronGrant = (name: string, source: SpellSource) => source === "class" && name === PATRON_SPELL
    && sourceClass.className === "Warlock" && gains.fixed.has(name);
  const mayContactPatron = (name: string, source: SpellSource) => patronGrant(name, source)
    && (usesUsed[CONTACT_PATRON] ?? 0) === 0;
  const mayInitiateCast = (name: string, source: SpellSource) => {
    const grant = origins.find(g => g.source === source);
    return grant?.picks.spell === name && !usesUsed[grant.key];
  };
  const mayCastArcanum = (name: string) => canEdit && !claimingRecovery && arcanumSpells.includes(name)
    && (usesUsed[arcanumKey(levelOf(name))] ?? 0) === 0;
  /** Spends the selected resource, counts the cast and handles Concentration. */
  const castWith = async (name: string, row?: SlotRow, source: SpellSource = "class", spend?: "recovery" | "initiate" | "patron" | "grant",
    pay?: { shownAuto: boolean; recall?: number }) => {
    const feat = isInitiate(source) || source === "lineage";
    const mystic = source === "arcanum";
    if (!canEdit || recoveryBusy.current) return;
    const s = info(name);
    if (!s || (row && (s.level === 0 || row.spellLevel < s.level))) return;
    if (s.privateCard && (source !== "class" || spend || (!row && s.level > 0))) return;
    const grant = spend === "grant" ? grantForSpell(name, source) : undefined;
    if (spend === "grant" && (row || !grant?.remaining)) return;
    if (mystic && (row || spend || !mayCastArcanum(name))) return;
    if ((!mystic && !(feat ? grantFor(source)?.spells ?? [] : castable).includes(name))
      || (spend === "patron" && (row || !mayContactPatron(name, source)))
      || (spend === "recovery" && (feat || !mayRecoverCast(name)))
      || (spend === "initiate" && (!feat || !mayInitiateCast(name, source)))) return;
    if (row && (lineageOnly(source) || (!feat && pactOnly(name)) || free(row) <= 0)) return;
    if (source === "lineage" && !row && !grant && levelOf(name) > 0 && !info(name)?.ritual) return;
    // The mode the payment was shown in must still be the campaign's ("slots" area).
    const shownAuto = pay?.shownAuto ?? (castFor ? payAuto : slotsAuto);
    if (row && slotsBlocked) return;
    if (row && shownAuto !== slotsAuto) { paidStale(name, source); return; }
    // Roll once per action, outside the retryable transaction. Match the
    // expended slot, not the spell's base grade (also when upcasting).
    // Manual slot spending takes the player's own d4 face instead of an app roll.
    const eligible = !!row && canRecall(R, c, row.spellLevel);
    const rolled = eligible && shownAuto ? rollDice("1d4") : undefined;
    const face = !eligible ? undefined : shownAuto ? rolled?.total : pay?.recall;
    if (eligible && face === undefined) return;
    const recall = face === undefined ? undefined : { total: face };
    const saved = !!(row && recall && !recallCost(row.spellLevel, recall.total));
    const freeCast = grant ? grant.name : mystic ? arcanumKey(levelOf(name)) : spend === "patron" ? CONTACT_PATRON : spend === "recovery" ? "Natural Recovery" : spend === "initiate" ? grantFor(source)?.key : undefined;
    const lvl = s.level;
    const p: Partial<Sheet> = {};
    if (row && !saved) p.slotsUsed = { ...(c.slotsUsed ?? {}), [row.key]: (c.slotsUsed?.[row.key] ?? 0) + 1 };
    if (s?.concentration) p.concentration = name;
    let previousConcentration = conc;
    if (isDemo || !ownerUid) {
      p.spellCasts = { ...spellCasts, [name]: (spellCasts[name] ?? 0) + 1 };
      if (grant) p.usesUsed = { ...usesUsed, [grant.key]: grant.used + 1 };
      else if (freeCast) p.usesUsed = { ...usesUsed, [spend === "recovery" ? LAND_RECOVERY : freeCast]: 1 };
      patch(p);
    } else if (row) {
      // Every paid slot runs in one transaction: it rechecks the live "slots" policy and writes
      // only this slot, so it never overwrites a concurrent payment of another pool.
      recoveryBusy.current = true;
      setClaimingRecovery(true);
      setCastError("");
      try {
        previousConcentration = await claimSlotCast(characterRef(ownerUid, id), c, {
          spell: name, row, shownAuto, concentration: !!s?.concentration, recall: recall?.total,
          slotsOf: sheet => sheetClasses(sheet as Sheet, R).slots,
          allowed: s.privateCard ? sheet => {
            const live = privateSpell(sheet, name);
            return live?.level === s.level && live.concentration === s.concentration;
          } : source === "lineage" ? sheet => lineageSpells(sheet as Sheet).includes(name) : undefined,
        });
      } catch (e) {
        if (e instanceof SlotModeError) { paidStale(name, source); return; }
        if (e instanceof CampaignUnavailableError) {
          paidUnavailable(c.campaignId);
          if (castFor) return;
        }
        setSlotPick(undefined);
        const message = (e as Error).message || tr("Zauber konnte nicht gespeichert werden.", "Couldn’t save the spell.");
        if (castFor) setCastError(message);
        else showToast({ label: recall ? noticeRule(RECALL) : defer(spellLabel, name), detail: message });
        return;
      } finally {
        recoveryBusy.current = false;
        setClaimingRecovery(false);
      }
    } else if (freeCast || s.privateCard) {
      recoveryBusy.current = true;
      setClaimingRecovery(true);
      setCastError("");
      try {
        const ref = characterRef(ownerUid, id);
        previousConcentration = (s.privateCard ? await claimPrivateCantrip(ref, c, name)
          : grant?.className === null ? await claimLineageCast(ref, c, name, !!s?.concentration)
          : grant ? await claimGrantedCast(ref, c, grant.className, name)
          : mystic ? await claimArcanum(ref, c, R, name) : spend === "patron"
          ? await claimContactPatron(ref, c) : spend === "recovery"
          ? await claimNaturalRecovery(ref, name, lvl, !!s?.concentration)
          : await claimMagicInitiate(ref, name, !!s?.concentration, isInitiate(source) ? source : "feat")) ?? "";
      } catch (e) {
        const message = (e as Error).message || tr("Zauber konnte nicht gespeichert werden.", "Couldn’t save the spell.");
        if (s.privateCard) showToast({ label: defer(spellLabel, name), detail: message });
        else if (mystic && freeCast) showToast({ label: noticeRule(freeCast), detail: message });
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
    const viaChain = !feat && !row && chainCast(name);
    const entry: CastLog = { key: Date.now(), spell: name, level: lvl === 0 ? 0 : row?.spellLevel,
      via: viaChain ? "Pact of the Chain" : freeCast, recall: recall?.total, saved, entered: !!recall && !rolled };
    setRecallResult(recall ? { id, cast: entry } : undefined);
    // Only an app roll goes to the dice log; a player's own d4 is shown, never broadcast as rolled.
    if (rolled) announce(rolled, RECALL + " · " + name, "spell");
    const range = s?.range ? spellRange(s, feat) : undefined;
    (rolled ? rollToast : showToast)(castNotice(entry, {
      initiate: isInitiate(source) && !freeCast,
      patron: spend === "patron",
      ended: s?.concentration && previousConcentration !== name ? previousConcentration : undefined,
      adjustedRange: range !== s?.range ? range : undefined,
      custom: s?.homebrew ? { castingTime: s.castingTime, range: s.range } : undefined,
    }));
    setCastLog((log) => [entry, ...log].slice(0, 50));
    setCastFor(undefined);
  };
  const cast = (name: string, source: SpellSource = "class") => {
    if (!canEdit) return;
    const s = info(name);
    const feat = isInitiate(source) || source === "lineage";
    if (!s || (s.privateCard && source !== "class")) return;
    if (s.level === 0 || (!feat && chainCast(name))) { void castWith(name, undefined, source); return; }
    const opts = slotOptions(name, source);
    const freeCast = isInitiate(source) ? mayInitiateCast(name, source) : (source === "class" && mayRecoverCast(name)) || mayContactPatron(name, source) || !!grantForSpell(name, source)?.remaining;
    // One click spends the only usable slot only while slot spending is automatic.
    if (opts.length === 1 && !s?.ritual && !freeCast && slotsAuto) { void castWith(name, opts[0], source, undefined, { shownAuto: true }); return; }
    if (opts.length || s?.ritual || freeCast) { setCastError(""); setCastSource(source); setCastFor(name); }
  };
  const canCast = (name: string, source: SpellSource = "class") => canEdit && resolved(name)
    && (source !== "class" || castable.includes(name)) && (levelOf(name) === 0 || slotOptions(name, source).length > 0
    || !!info(name)?.ritual || (isInitiate(source) ? mayInitiateCast(name, source) : (source === "class" && mayRecoverCast(name)) || mayContactPatron(name, source) || !!grantForSpell(name, source)?.remaining));

  const damageExpr = (s: SpellInfo, feat: boolean, source?: SpellSource) => {
    if (source && lineageOnly(source) && s.name === "Hellish Rebuke") return "3d10";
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
        showToast({ label: noticeRule("Eldritch Invocations"), detail: notice("Diese Änderung widerspricht deinem Pakt. Passe zuerst die Auswahl im Aufstieg oder Editor an.", "This change conflicts with your pact. Adjust your choices in the level-up flow or editor first.") });
        return;
      }
    }
    if (lvlDraft) { setLvlDraft({ ...lvlDraft, ...next }); return; }
    if (spellsLocked) return;
    patch(next);
  };
  const togglePrepared = (name: string) => {
    if (!pPrepared.includes(name) && pLeveledCount >= pPrepMax) return;
    const next = { preparedSpells: pPrepared.includes(name) ? pPrepared.filter((x) => x !== name) : [...pPrepared, name] };
    if (lvlDraft) setLvlDraft({ ...lvlDraft, ...next }); else patch(next);
  };

  // ---- Sections ----
  const abilityBoxes = (
    <section className="sh-abilities" aria-label={tr("Attribute", "Abilities")}>
      {ABILITIES.map((a) => (
        <button key={a} className="sh-ability"
          title={[abilSources[a] ? tr(`Basis ${c.abilities[a]} · ${abilSources[a]!.map(sourceName).join(" · ")}`, `Base ${c.abilities[a]} · ${abilSources[a]!.map(sourceName).join(" · ")}`) : "",
            champion.checkBonus(a, prof) ? tr(`Attributswurf ${fmtMod(abilityMod(a))} · Bemerkenswerter Athlet`, `Ability check ${fmtMod(abilityMod(a))} · Remarkable Athlete`) : "",
            checkItem ? tr(`Gegenstände ${fmtMod(checkItem)} auf Attributswürfe`, `Items ${fmtMod(checkItem)} to ability checks`) : ""].filter(Boolean).join("\n") || undefined}
          onClick={() => d20(rollLabel.check(a), abilityMod(a), "ability", { advantage: traitRoll({ kind: "ability", ability: a }) })}>
          <span className="sh-ability-name">{desk ? rule(ABILITY_NAMES[a]) : rule(ABBR[a])}</span>
          <strong className="sh-ability-mod">{fmtMod(mod(abil[a]))}</strong>
          <span className={`sh-ability-score ${abilSources[a] ? "item" : ""}`}>{abil[a]}</span>
        </button>
      ))}
    </section>
  );

  const cunning = (retry: boolean) => {
    const revised = gnomeSaveAdvantage(c, "int");
    if (revised && rollBenefits) return <p className="muted">{rule("Gnomish Cunning")} · {tr("Vorteil auf Rettungswürfe für INT, WEI und CHA.", "Advantage on INT, WIS and CHA saves.")}</p>;
    if (!gnomeSaveAdvantage(c, "int", true)) return null;
    return (
      <>
        <p className="muted">{rule(revised ? "Gnomish Cunning" : "Gnome Cunning")} · {revised
          ? tr("Mit Vorteil würfeln:", "Roll with Advantage:")
          : tr("Gegen Magie mit Vorteil würfeln:", "Roll against magic with Advantage:")}</p>
        <div className="sh-slotpick sh-reroll">
          {(["int", "wis", "cha"] as const).map(a => <button key={a}
            disabled={retry && (claimingRecovery || !!castError || !reroll || reroll.used >= reroll.max)}
            aria-label={rule(ABBR[a]) + (revised ? tr(" mit Vorteil", " with Advantage") : tr(" gegen Magie", " against magic"))}
            onClick={() => retry ? void performFighterAction(a, true) : d20(rollLabel.save(a), saveBonus(a), "save", { advantage: true })}>
            {rule(ABBR[a])} <strong>{fmtMod(saveBonus(a) + (retry ? reroll?.bonus ?? 0 : 0) + saveEffect.bonus)}</strong>
          </button>)}
        </div>
      </>
    );
  };
  const savesSenses = (
    <section className="card sh-block">
      <h3 className="sh-block-title">{tr("Rettungswürfe", "Saving Throws")}</h3>
      <div className="sh-saves">
        {ABILITIES.map((a) => {
          const on = saves.includes(a);
          const fromItems = itemBonus.save(a);
          const bonus = saveBonus(a);
          return (
            <button key={a} className="sh-row" onClick={() => d20(rollLabel.save(a), bonus, "save", { advantage: rollBenefits && gnomeSaveAdvantage(c, a) })}
              title={fromItems.length ? fromItems.map((s) => `${gearName(s.label)} ${fmtMod(s.value)}`).join(" · ") : undefined}>
              <span className={`sh-dot ${on ? "on" : ""}`} aria-label={on ? tr("geübt", "proficient") : tr("nicht geübt", "not proficient")} />
              <span className="sh-row-name">{rule(ABBR[a])}</span>
              <strong className="sh-row-val">{fmtMod(bonus)}</strong>
            </button>
          );
        })}
      </div>
      {luck && <div className="sh-focus-check">
        <label><input type="checkbox" checked={autoLuck} onChange={e => setLuckFor(e.target.checked !== defaultLuck ? luckKey : undefined)} /> {rule(luck)} · {manualLuck
          ? tr("Nur beim nächsten Wurf eine natürliche 1 neu würfeln", "Reroll a natural 1 on the next roll only")
          : tr("Natürliche 1 einmal neu würfeln", "Reroll a natural 1 once")}</label>
        <small>{tr("Für Angriffe, Attributs-, Fertigkeits-, Rettungs- und Todesrettungswürfe sowie Initiative auf diesem Bogen. Automatische Würfe ausgenommen.", "Applies to sheet attacks, ability checks, skills, saves, death saves and initiative. Excludes automatic rolls.")}</small>
        <label><input type="checkbox" checked={brave} onChange={e => setBraveFor(e.target.checked ? channelId : undefined)} /> {rule("Brave")} · {tr("Nächster Rettungswurf gegen Furcht mit Vorteil", "Advantage on the next save against fear")}</label>
      </div>}
      {!traitOn && traitScope.length > 0 && <div className="sh-focus-check sh-trait-check">
        <label><input type="checkbox" data-testid="manual-trait-advantage" checked={traitArmed}
          onChange={e => setTraitFor(e.target.checked ? traitNow : undefined)} /> {tr("Vorteil beim nächsten passenden Wurf", "Advantage on the next eligible roll")}</label>
        <small>{traitScope.map(({ source, scope }) => rule(source) + ": " + (scope === "initiative-athletics"
          ? tr("Initiative oder ", "Initiative or ") + rule("Athletics")
          : scope === "initiative" ? tr("Initiative", "Initiative")
          : tr("Stärkeproben und Stärke-Fertigkeiten", "Strength checks and Strength skills"))).join(" · ")}</small>
        <small>{tr("Wurfvorteile der Kampagne sind aus. Gilt für einen passenden Wurf auf diesem Bogen und schaltet sich danach ab.",
          "Campaign roll benefits are off. Applies to one eligible roll on this sheet, then turns off.")}</small>
      </div>}
      {cunning(false)}
      <h3 className="sh-block-title">{tr("Sinne", "Senses")}</h3>
      <div className="sh-senses">
        <span>{tr("Passive Wahrnehmung", "Passive Perception")}</span><strong>{10 + skillMod("Perception")}</strong>
        <span>{tr("Passives Motiv erkennen", "Passive Insight")}</span><strong>{10 + skillMod("Insight")}</strong>
        <span>{tr("Passive Nachforschungen", "Passive Investigation")}</span><strong>{10 + skillMod("Investigation")}</strong>
      </div>
    </section>
  );

  const skillsBlock = (
    <section className={`card sh-collapse ${skillsOpen ? "open" : ""}`}>
      <button className="sh-collapse-head" aria-expanded={skillsOpen} onClick={() => setSkillsOpen((o) => !o)}>
        <span>{tr("Fertigkeiten", "Skills")}</span><span className="sh-caret" aria-hidden>▾</span>
      </button>
      <div className="sh-collapse-body">
        {Object.keys(SKILLS).map((s) => {
          const exp = expertise.includes(s);
          const on = exp || skillProfs.includes(s);
          return (
            <button key={s} className="sh-row" onClick={() => d20(rollLabel.skill(s), skillMod(s), "skill", { advantage: traitRoll({ kind: "skill", skill: s, ability: SKILLS[s] }) })}>
              <span className={`sh-dot ${exp ? "exp" : on ? "on" : ""}`} aria-label={exp ? tr("Expertise", "Expertise") : on ? tr("geübt", "proficient") : tr("nicht geübt", "not proficient")} />
              <span className="sh-row-abbr">{rule(ABBR[SKILLS[s]])}</span>
              <span className="sh-row-name">{rule(s)}</span>
              <strong className="sh-row-val">{fmtMod(skillMod(s))}</strong>
            </button>
          );
        })}
        {stoneCheck !== undefined && <>
          <button className="sh-row" aria-label={rule(STONE_KEY)} aria-describedby="stone-history"
            onClick={() => d20("Stonecunning · History", stoneCheck, "skill")}>
            <span className="sh-dot exp" aria-hidden="true" />
            <span className="sh-row-abbr">{rule("INT")}</span>
            <span className="sh-row-name">{rule(STONE_KEY)}</span>
            <strong className="sh-row-val">{fmtMod(stoneCheck)}</strong>
          </button>
          <small className="muted" id="stone-history">{tr("Geschichte · Herkunft von Steinarbeiten · Doppelter Übungsbonus", "History · Origin of stonework · Double Proficiency Bonus")}</small>
        </>}
        {expertiseMax > 0 && (
          <div className="sh-expertise">
            <small className="muted">{tr("◆ Expertise", "◆ Expertise")} {expertise.length}/{expertiseMax}</small>
            {editLocked && expertise.length < expertiseMax && (
              <small className="muted">{tr("🔒 Expertise legt in dieser Kampagne der DM fest.", "🔒 The DM sets Expertise in this campaign.")}</small>
            )}
            {canEdit && !c.progression && !editLocked && expertise.length < expertiseMax && expertiseOptions.length > 0 && (
              <select value="" aria-label={tr("Expertise wählen", "Choose Expertise")} onChange={(e) => patch({ expertise: [...expertise, e.target.value] })}>
                <option value="">{tr("+ Expertise wählen", "+ Choose Expertise")}</option>
                {expertiseOptions.map((s) => <option key={s} value={s}>{rule(s)}</option>)}
              </select>
            )}
            {canEdit && !editLocked && expertise.map((s) => (
              <button key={s} className="sh-mini" aria-label={tr(`Expertise ${rule(s)} entfernen`, `Remove Expertise in ${rule(s)}`)}
                onClick={() => patch({ expertise: expertise.filter((x) => x !== s) })}>{rule(s)} ×</button>
            ))}
          </div>
        )}
      </div>
    </section>
  );

  const HpTag = canEdit ? "button" : "div";
  const combatStats = (
    <section className="sh-stats" aria-label={tr("Kampfwerte", "Combat stats")}>
      <HpTag className="sh-hp" {...(canEdit ? { onClick: () => setSheet("hp") } : {})}
        aria-label={tr(`Trefferpunkte ${c.currentHp} von ${effectiveMaxHp}${canEdit ? ", tippen für Schaden oder Heilung" : ""}`, `Hit Points ${c.currentHp} of ${effectiveMaxHp}${canEdit ? ", tap for damage or healing" : ""}`)}>
        <span className="sh-label">{tr("Trefferpunkte", "Hit Points")}</span>
        <span className="sh-hp-nums">
          <strong>{c.currentHp}</strong><span className="sh-hp-sep">/</span><span>{effectiveMaxHp}</span>
          {tempHp > 0 && <span className="sh-temp">+{tempHp} {tr("temp", "temp")}</span>}
        </span>
        <span className="sh-hp-bar"><span style={{ width: `${hpPct}%`, background: hpPct > 50 ? "var(--ok)" : hpPct > 20 ? "var(--gold)" : "var(--accent)" }} /></span>
        {canEdit && <span className="sh-hp-hint">{tr("Heilen / Schaden", "Heal / Damage")}</span>}
        <span className="sh-hd">{tr("Trefferwürfel", "Hit Dice")} {diceLabel ?? `${c.level - hitDiceUsed}/${c.level} · d${hitDie}`}</span>
      </HpTag>
      {c.currentHp === 0 && (
        <div className="sh-death">
          <span className="sh-label">{tr("Todesrettungswürfe", "Death Saves")}</span>
          <div className="sh-death-row"><span>{tr("Erfolge", "Successes")}</span>{[0, 1, 2].map((i) => <span key={i} className={`sh-box ok ${i < deathSaves.success ? "on" : ""}`} />)}</div>
          <div className="sh-death-row"><span>{tr("Fehlschläge", "Failures")}</span>{[0, 1, 2].map((i) => <span key={i} className={`sh-box bad ${i < deathSaves.fail ? "on" : ""}`} />)}</div>
          {exhaustion >= 6 || deathSaves.fail >= 3 ? <strong>{tr("Gestorben", "Dead")}</strong>
            : deathSaves.success >= 3 ? <strong>{tr("Stabilisiert", "Stabilized")}</strong>
            : <>
              {survival.defy && <small data-testid="defy-death-note">{defyOn || defyArmed
                ? tr("Dem Tod trotzen · Vorteil · Bei 18–20 auf dem Würfel: 1 TP zurück", "Defy Death · Advantage · Regain 1 HP on a roll of 18–20")
                : tr("Dem Tod trotzen · Bei 18–20 auf dem Würfel: 1 TP zurück", "Defy Death · Regain 1 HP on a roll of 18–20")}</small>}
              {survival.defy && !defyOn && canEdit && <div className="sh-focus-check sh-defy-check">
                <label className="sh-hp-critical"><input type="checkbox" data-testid="manual-defy-advantage" checked={defyArmed}
                  onChange={e => setDefyFor(e.target.checked ? defyNow : undefined)} /> {tr("Vorteil beim nächsten Todesrettungswurf", "Advantage on the next death save")}</label>
                <small>{tr("Wurfvorteile der Kampagne sind aus. Gilt nur für den nächsten Todesrettungswurf und schaltet sich danach ab.",
                  "Campaign roll benefits are off. Applies to the next death save only, then turns off.")}</small>
              </div>}
              {R.exhaustionD20("deathsave", exhaustion).notes.map(note => <small key={note}>{note}</small>)}
              {canEdit && <button className="primary" disabled={claimingRecovery}
                onClick={() => void applySurvival("death")}>{tr("Todesrettungswurf würfeln", "Roll death save")}</button>}
            </>}
        </div>
      )}
      <div className="sh-stat sh-ac" title={tr(`Ausrüstung: ${acBreakdown}`, `Equipment: ${acBreakdown}`)}>
        <span className="sh-shield"><strong>{c.ac}</strong></span>
        <span className="sh-label">{tr("Rüstungs\u00adklasse", "Armor Class")}</span>
        {canEdit && equipmentAc !== c.ac && (
          <button className="sh-mini" title={tr("Rüstungsklasse aus der Ausrüstung übernehmen", "Use armor class from equipment")} onClick={() => patch({ ac: equipmentAc })}>
            {tr("Ausr.:", "Gear:")} {equipmentAc}
          </button>
        )}
      </div>
      <button className="sh-stat" onClick={rollInitiative}>
        <strong className="sh-stat-val">{fmtMod(initiative)}</strong>
        <span className="sh-label">{tr("Initiative", "Initiative")}</span>
      </button>
      <div className="sh-stat">
        <strong className="sh-stat-val">{speed}<small>{tr("ft", "ft")}</small></strong>
        <span className="sh-label">{tr("Bewegungs\u00adrate", "Speed")}</span>
        {flying && <span className="sh-label" data-flight-speed>{tr(`Flug ${speed} ft`, `Fly ${speed} ft`)}</span>}
      </div>
      <div className="sh-stat">
        <strong className="sh-stat-val">{fmtMod(prof)}</strong>
        <span className="sh-label">{tr("Übungs\u00adbonus", "Proficiency")}</span>
      </div>
    </section>
  );

  const boxes = (total: number, used: number, onToggle: (i: number) => void, label: string) => (
    <div className="sh-boxes">
      {Array.from({ length: total }, (_, i) => (
        <button key={i} className={`sh-box ${i < used ? "on" : ""}`} aria-pressed={i < used} disabled={!canEdit}
          aria-label={`${label} ${i + 1}${i < used ? tr(" verbraucht", " expended") : tr(" frei", " available")}`} onClick={() => onToggle(i)} />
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

  const criticalOption = (label: string, type: string, damage: string | undefined, hands?: boolean, weapon = false): CriticalDamage[] => {
    const expression = damage && criticalDamageExpression(damage);
    return expression ? [{ label: rollLabel.damage(label, type) + " · Kritisch", expression, hands,
      ...(weapon && !legacyRules ? { savage: [{ expr: expression, type, weapon: true }] } : {}) }] : [];
  };
  // Eligible weapon damage buttons say beforehand that Savage Attacker will draw twice.
  const savageMark = savageOn ? " savage" : "";
  const savageTitle = savageOn ? tr("Wilder Angreifer: Waffenwürfel werden zweimal gewürfelt", "Savage Attacker: weapon dice are rolled twice") : undefined;

  // Attack rows of equipped inventory weapons (magic bonus, extra and critical damage from item effects).
  const typeLabel = (a: ItemAttack) => [a.weapon.type, ...a.extra.map((e) => e.type)].filter((x, i, l) => x && l.indexOf(x) === i).join(" + ");
  const itemParts = (a: ItemAttack, dmg: string): DamagePart[] => [{ expr: dmg, type: a.weapon.type }, ...a.extra.map((e) => ({ expr: e.dice, type: e.type }))];
  const itemCrit = (a: ItemAttack, dmg: string | undefined, hands?: boolean): CriticalDamage[] => {
    if (!dmg) return [];
    const parts: DamagePart[] = [...itemParts(a, dmg).map((p) => ({ ...p, expr: criticalDamageExpression(p.expr) ?? p.expr })),
      ...a.crit.map((e) => ({ expr: e.dice, type: e.type }))];
    return [{ label: rollLabel.damage(hands ? `${a.label} (zweihändig)` : a.label, typeLabel(a)) + " · Kritisch",
      expression: parts.map((p) => p.expr).join("+"), hands, parts,
      ...(legacyRules ? {} : { savage: parts.map((p, i) => ({ ...p, weapon: i === 0 })) }) }];
  };
  // Weapon Mastery on an attack: only for a chosen weapon kind; Graze, Cleave and Topple get their numbers.
  const masteryRow = (a: ItemAttack) => {
    const prop = a.weaponId && activeMasteries.includes(a.weaponId) && isMasteryProperty(a.mastery) ? a.mastery : undefined;
    if (!prop) return null;
    const n = masteryNumbers(prop, attackAbilityMod(ce.abilities, a.weapon), prof, sum(a.dmgSources));
    const cleave = n.cleaveBonus !== undefined && a.weapon.dmg ? a.weapon.dmg + (n.cleaveBonus ? fmtMod(n.cleaveBonus) : "") : undefined;
    return (
      <div className="sh-attack-extra sh-mastery" data-testid={`mastery-${a.weaponId}`}>
        <span className="sh-mastery-tag" title={MASTERY_TEXT[prop].srd}>{tr("Beherrschung:", "Mastery:")} {rule(prop)}</span>
        {n.graze !== undefined && (n.graze > 0
          ? <button onClick={() => rollParts(rollLabel.damage(`${a.label} · Graze`, a.weapon.type), [{ expr: String(n.graze), type: a.weapon.type }], 0)}>
            {tr("Streifen (verfehlt):", "Graze (miss):")} {n.graze} {rule(a.weapon.type)}</button>
          : <span className="muted">{tr("Streifen: kein Schaden (Modifikator", "Graze: no damage (modifier")} {fmtMod(n.graze)})</span>)}
        {cleave && <button onClick={() => rollParts(rollLabel.damage(`${a.label} · Cleave`, a.weapon.type), [{ expr: cleave, type: a.weapon.type }], 0)}>
          {tr("Spalten (2. Ziel):", "Cleave (second target):")} {cleave}</button>}
        {n.toppleDc !== undefined && <span>{tr("Umstoßen: Konstitutionsrettungswurf SG", "Topple: Constitution save DC")} {n.toppleDc}{tr(", sonst liegend", ", or fall prone")}</span>}
        <span className="muted sh-mastery-hint">{MASTERY_TEXT[prop].hint}</span>
      </div>
    );
  };
  const itemAttackRow = (a: ItemAttack) => {
    const min = legacyRules ? 0 : 1;
    const weaponItem = items.find(i => i.id === a.itemId);
    const condition = (when: string) => {
      if (!weaponItem?.srd || weaponItem.effects?.some(e => e.kind === "extraDamage" && e.when === when)) return when;
      return effectCondition(when);
    };
    const sources = [...a.hitSources.map((s) => tr(`Angriff: ${gearName(s.label)} ${fmtMod(s.value)}`, `Attack: ${gearName(s.label)} ${fmtMod(s.value)}`)), ...a.dmgSources.map((s) => tr(`Schaden: ${gearName(s.label)} ${fmtMod(s.value)}`, `Damage: ${gearName(s.label)} ${fmtMod(s.value)}`))].join(" · ");
    return (
      <div key={a.key} className="sh-attack">
        <div className="sh-attack-name" title={sources || undefined}>
          <strong>{weaponItem ? itemName(weaponItem) : a.label}</strong>
          <small>{a.weapon.ranged ? tr(`Fernkampf ${a.weapon.range ?? ""}`, `Ranged ${a.weapon.range ?? ""}`) : a.weapon.thrown ? tr(`Nahkampf · Wurf ${a.weapon.range ?? ""}`, `Melee · Thrown ${a.weapon.range ?? ""}`) : tr(`Nahkampf · ${a.weapon.reach ?? 5} ft`, `Melee · ${a.weapon.reach ?? 5} ft`)}
            {a.ability ? ` · ${rule(a.ability)}` : ""}{a.weapon.finesse ? tr(" · Finesse", " · Finesse") : ""}{a.vers && !legacyRules ? tr(` · Vielseitig ${withExtra(a.vers, a.extra)}`, ` · Versatile ${withExtra(a.vers, a.extra)}`) : ""}
            {a.crit.length ? tr(` · Kritisch +${a.crit.map((e) => `${e.dice} ${rule(e.type)}`).join(", ")}`, ` · Critical +${a.crit.map((e) => `${e.dice} ${rule(e.type)}`).join(", ")}`) : ""}</small>
        </div>
        <button className="sh-roll" onClick={() => d20(rollLabel.attack(a.label), a.hit, "attack", { attackSource: "weapon",
          criticalDamage: [...itemCrit(a, a.dmg), ...itemCrit(a, a.vers, true)] })}>{fmtMod(a.hit)}</button>
        <div className="sh-attack-damage">
          {a.dmg && <button className={"sh-roll dmg" + (legacyRules || !canDrawSavage(a.dmg) ? "" : savageMark)} title={legacyRules || !canDrawSavage(a.dmg) ? undefined : savageTitle} onClick={() => {
            const label = rollLabel.damage(a.label, typeLabel(a)), parts = itemParts(a, a.dmg!);
            if (legacyRules) rollParts(label, parts, min);
            else weaponDamage(label, parts.map((p, i) => ({ ...p, weapon: i === 0 })), min, () => rollParts(label, parts, min));
          }}>
            {withExtra(a.dmg, a.extra)}<small>{typeLabel(a).split(" + ").map(rule).join(" + ")}</small>
          </button>}
          {legacyRules && a.vers && <button className="sh-roll dmg" onClick={() => rollParts(rollLabel.damage(`${a.label} (zweihändig)`, typeLabel(a)), itemParts(a, a.vers!), 0)}>
            {withExtra(a.vers, a.extra)}<small>{tr("Zweihändig", "Two-handed")}</small>
          </button>}
          {!a.dmg && <span>—</span>}
        </div>
        {masteryRow(a)}
        {a.conditional.length > 0 && (
          <div className="sh-attack-extra">
            {a.conditional.map((e, i) => (
              <button key={i} onClick={() => rollParts(rollLabel.damage(`${a.label} · ${e.when}`, e.type), [{ expr: e.dice, type: e.type }], 0)}>
                +{e.dice} {rule(e.type)} · {condition(e.when ?? "")}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  const actionsPanel = (
    <div className="sh-panel">
      <h4 className="sh-sub">{tr("Angriffe", "Attacks")}</h4>
      {legacyRules && tracks.some(t => t.className === "Monk") && <label className="muted">
        <input type="checkbox" checked={martialArts} onChange={(e) => setMartialArts(e.target.checked)} />
        {tr(" Kampfkunst (keine Rüstung, kein Schild, nur Mönchswaffen oder unbewaffnet)", " Martial Arts (no armor or shield, monk weapons or unarmed only)")}
      </label>}
      {savage && <div className="sh-focus-check sh-savage-turn" data-testid="savage-attacker">
        <label><input type="checkbox" checked={savageOn} disabled={savageNow.used || !!savagePending}
          onChange={e => setSavageArmed(channelId, savagePolicy, e.target.checked)} /> {savageAuto
          ? tr("Wilder Angreifer: beim nächsten Waffenschaden nutzen", "Savage Attacker: use on next weapon damage")
          : tr("Wilder Angreifer: nur beim nächsten Waffenschaden", "Savage Attacker: next weapon damage only")}</label>
        <small>{savageAuto
          ? tr("Kampagnenwürfe aktiv: Der nächste Waffenschaden nach einem Treffer würfelt die Waffenwürfel zweimal, der bessere Wurf ist vorgewählt, du kannst jeden wählen. Abwählen würfelt normal.",
            "Campaign roll benefits on: the next weapon damage after a hit rolls the weapon dice twice with the better roll preselected; you may use either. Untick for an ordinary roll.")
          : tr("Einmal pro Zug: Die Waffenwürfel des nächsten Waffenschadens werden zweimal gewürfelt, du wählst einen Wurf. Bonus und Zusatzschaden zählen einmal.",
            "Once per turn: the weapon dice of the next weapon damage are rolled twice and you choose one roll. Bonuses and extra damage count once.")}</small>
        {savageNow.used && <span className="sh-savage-used"><span>{tr("In diesem Zug verwendet", "Used this turn")}</span>
          {" "}<button className="sh-mini" disabled={!!savagePending} onClick={() => newSavageTurn(channelId)}>{tr("Neuer Zug", "New turn")}</button></span>}
      </div>}
      <div className="sh-attacks">
        <div className="sh-attack-head"><span>{tr("Angriff", "Attack")}</span><span>{tr("Treffer", "To hit")}</span><span>{tr("Schaden", "Damage")}</span></div>
        {attacks.map((a) => (
          <div key={a.key} className="sh-attack">
            <div className="sh-attack-name">
              <strong>{gearName(a.label)}</strong>
              <small>{a.weapon.ranged ? tr(`Fernkampf ${a.weapon.range}`, `Ranged ${a.weapon.range}`) : a.weapon.thrown ? tr(`Nahkampf · Wurf ${a.weapon.range}`, `Melee · Thrown ${a.weapon.range}`) : tr(`Nahkampf · ${a.weapon.reach ?? 5} ft`, `Melee · ${a.weapon.reach ?? 5} ft`)}
                {a.ability ? ` · ${rule(a.ability)}` : ""}{a.weapon.finesse ? tr(" · Finesse", " · Finesse") : ""}{a.vers && !legacyRules ? tr(` · Vielseitig ${a.vers}`, ` · Versatile ${a.vers}`) : ""}</small>
            </div>
            <button className="sh-roll" onClick={() => d20(rollLabel.attack(a.label), a.hit, "attack", { attackSource: "weapon", criticalDamage: [
              ...criticalOption(a.label, a.weapon.type, a.dmg, false, true),
              ...criticalOption(`${a.label} (zweihändig)`, a.weapon.type, a.vers, true, true),
            ] })}>{fmtMod(a.hit)}</button>
            <div className="sh-attack-damage">
              {a.dmg && <button className={"sh-roll dmg" + (legacyRules || !canDrawSavage(a.dmg) ? "" : savageMark)} title={legacyRules || !canDrawSavage(a.dmg) ? undefined : savageTitle} onClick={() => {
                const label = rollLabel.damage(a.label, a.weapon.type), ordinary = () => rollExpr(label, a.dmg!, undefined, "damage", legacyRules ? 0 : 1);
                if (legacyRules) ordinary(); else weaponDamage(label, [{ expr: a.dmg!, type: a.weapon.type, weapon: true }], 1, ordinary);
              }}>
                {a.dmg}<small>{rule(a.weapon.type)}</small>
              </button>}
              {legacyRules && a.vers && <button className="sh-roll dmg" onClick={() => rollExpr(rollLabel.damage(`${a.label} (zweihändig)`, a.weapon.type), a.vers!, undefined, "damage", 0)}>
                {a.vers}<small>{tr("Zweihändig", "Two-handed")}</small>
              </button>}
              {!a.dmg && <span>—</span>}
            </div>
          </div>
        ))}
        {equippedAttacks.map(itemAttackRow)}
        <div className="sh-attack">
          <div className="sh-attack-name"><strong>{tr("Waffenloser Angriff", "Unarmed Strike")}</strong><small>{tr("Nahkampf · 5 ft", "Melee · 5 ft")}{unarmed.ability ? ` · ${rule(unarmed.ability)}` : ""}</small></div>
          <button className="sh-roll" onClick={() => d20(rollLabel.attack("Unarmed Strike"), unarmed.hit, "attack", { attackSource: "unarmed",
            criticalDamage: criticalOption("Unarmed Strike", "Bludgeoning", unarmed.dmg) })}>{fmtMod(unarmed.hit)}</button>
          <button className="sh-roll dmg" onClick={() => rollExpr(rollLabel.damage("Unarmed Strike", "Bludgeoning"), unarmed.dmg, undefined, "damage", legacyRules ? 0 : 1)}>
            {unarmed.dmg}<small>{tr("Wuchtschaden", "Bludgeoning")}</small>
          </button>
        </div>
        {[...(spellClass?.caster ? castable.map(name => ({ name, source: "class" as const })) : []),
          ...(lineage ? [...origins, lineage] : origins).flatMap(g => g.spells.map(name => ({ name, source: g.source })))].filter(({ name }) => (info(name)?.attack || info(name)?.save) && levelOf(name) === 0).map(({ name: s, source }) => {
          const feat = isInitiate(source) || source === "lineage";
          const si = info(s)!;
          const copy = displaySpell(si);
          const atk = grantFor(source)?.atk ?? spellAtk;
          const dc = grantFor(source)?.dc ?? spellDc;
          const dmg = damageExpr(si, feat, source);
          return (
            <div key={`${source}-${s}`} className="sh-attack">
              <div className="sh-attack-name"><strong>{copy.name}</strong><small>{tr("Zaubertrick ·", "Cantrip ·")} {displayRange(si, feat)}{feat && " · " + resourceName(grantFor(source)?.key ?? "")}{spellNote(s, feat) && " · " + spellNote(s, feat)}</small></div>
              {si.attack
                ? <button className="sh-roll" onClick={() => d20(rollLabel.spellAttack(isInitiate(source) ? `${s} (Magic Initiate)` : s), atk, "spell", { attackSource: "spell" })}>{fmtMod(atk)}</button>
                : <span className="sh-dc">{tr("SG", "DC")} {dc}<small>{si.save && rule(si.save.slice(0, 3).toUpperCase())}</small></span>}
              {dmg ? <button className="sh-roll dmg" onClick={() => rollExpr(rollLabel.spellDamage(s), dmg, undefined, "spell", 0)}>{dmg}<small>{si.damage?.split(" ").slice(1).map(damageType).join(" ")}</small></button> : <span />}
            </div>
          );
        })}
      </div>
      {powers.map(({ path, strike }) => strike && (
        <section key={path.className} aria-label={rule(strike.name)}>
          <h4 className="sh-sub">{rule(strike.name)} · {rule(path.className)}</h4>
          <small className="muted">{tr("Einmal im eigenen Zug nach einem Treffer mit einer Waffe", "Once on your turn after hitting with a weapon")}{strike.primal && tr(" oder einem Angriff in Tiergestalt", " or with an attack in Wild Shape")}{tr(". Wähle eine Schadensart.", ". Choose a damage type.")}</small>
          {strike.types.map(type => (
            <div className="sh-manage-row" key={type}>
              <strong>{rule(type)}</strong>
              <button className="sh-mini" aria-label={rule(type) + " " + strike.dice}
                onClick={() => rollExpr(rollLabel.damage(strike.name, type), strike.dice)}>{strike.dice}</button>
              <button className="sh-mini" aria-label={rule(type) + tr(" kritisch ", " critical ") + strike.critical}
                onClick={() => rollExpr(rollLabel.damage(strike.name + " · Kritisch", type), strike.critical)}>{tr("Kritisch ·", "Critical ·")} {strike.critical}</button>
            </div>
          ))}
        </section>
      ))}
      {(survival.heroic || survival.survivor) && <section aria-label={tr("Champion", "Champion")}>
        <h4 className="sh-sub">{tr("Champion · Zu Beginn deines Zuges", "Champion · At the start of your turn")}</h4>
        {survival.heroic && <div className="sh-use sh-turn">
          <div className="sh-use-name">
            <strong>{tr("Heldenhafter Krieger", "Heroic Warrior")}</strong>
            <small>{tr("Im Kampf, wenn du keine Heldische Inspiration hast.", "In combat, if you don’t have Heroic Inspiration.")}</small>
          </div>
          {canEdit && <button className="sh-mini" aria-label={tr("Heldenhafter Krieger", "Heroic Warrior")}
            disabled={claimingRecovery || !!c.inspiration || exhaustion >= 6 || deathSaves.fail >= 3}
            onClick={() => void applySurvival("heroic")}>{c.inspiration ? tr("Aktiv", "Active") : tr("Erhalten", "Gain")}</button>}
        </div>}
        {survival.survivor && <div className="sh-use sh-turn">
          <div className="sh-use-name">
            <strong>{tr("Überlebender", "Survivor")}{survival.defy ? tr(" · Heldenhafte Erholung", " · Heroic Rally") : ""}</strong>
            <small>{tr("Einmal pro Zug bei 1–", "Once per turn at 1–")}{Math.floor(effectiveMaxHp / 2)} {tr("TP · Heilung: 5 + KON", "HP · Healing: 5 + CON")}</small>
          </div>
          {canEdit && <button className="sh-mini" aria-label={tr("Überlebender", "Survivor")}
            disabled={claimingRecovery || !survival.healing}
            onClick={() => void applySurvival("rally")}>{survival.healing ? "+" + survival.healing + tr(" TP", " HP") : tr("Heilen", "Heal")}</button>}
        </div>}
      </section>}
      {uses.length > 0 && (
        <>
          <h4 className="sh-sub">{tr("Begrenzte Nutzungen", "Limited uses")}</h4>
          {uses.map((u) => {
            const used = spentCount(u, usesUsed[u.key]);
            const grant = classGrants.find(g => g.key === u.key) ?? lineageGrants.find(g => g.key === u.key);
            const isSurge = u.key === "Action Surge";
            const isSave = u.key === "Indomitable";
            const isForm = u.key === LARGE_FORM;
            const isStone = u.key === STONE_KEY;
            const isFlight = u.key === FLIGHT;
            const isBreath = u.key === BREATH_KEY;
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
                  <strong>{resourceName(u.name)}</strong>
                  <small>{grant?.className === null ? spellLabel(grant.spell) : u.note} · {resetLabel(u.reset)}</small>
                  {u.key === "Rage" && rage?.heavy && <small>{rage.legacy
                    ? tr("Schwere Rüstung: keine Kampfrausch-Vorteile", "Heavy armor: no Rage benefits") : tr("Schwere Rüstung verhindert Kampfrausch", "Heavy armor prevents Rage")}</small>}
                  {isForm && form?.active && <small>{tr("Aktiv · Groß · +10 ft · Vorteil auf Stärkeproben. Nach 10 Spielminuten beenden.", "Active · Large · +10 ft · Advantage on Strength checks. End after 10 in-game minutes.")}</small>}
                  {isStone && <small>{tr("Erschütterungssinn bei Steinkontakt", "Tremorsense while touching stone")}</small>}
                  {isFlight && flying && <small>{tr(
                    `Aktiv · Flug: ${speed} ft. Nach 10 Spielminuten oder bei Kampfunfähigkeit beenden. Keine Aktion nötig.`,
                    `Active · Fly Speed: ${speed} ft. End after 10 in-game minutes or when Incapacitated. No action required.`,
                  )}</small>}
                  {isBreath && <small>{breath
                    ? dragonName(breath.choice.id) + " · " + breath.expression + " " + rule(breath.choice.type) + " · " + breathSave(breath.save, breath.dc)
                    : ancestor ? tr("Nutzungen manuell verwalten", "Track uses manually")
                    : tr("Keine eindeutige Abstammung · Nutzungen manuell verwalten", "No clear ancestry · Track uses manually")}</small>}
                  {isGiant && <small>{giant ? rule(giant.choice.name) : tr("Keine eindeutige Auswahl · Nutzungen manuell verwalten", "No clear choice · Track uses manually")}</small>}
                  {isRush && <small>{u.max} {tr("temporäre TP · nicht kumulativ", "temporary HP · don’t stack")}</small>}
                  {isRush && tempHpLoaded && !tempHpAuto && <small data-testid="temporary-hp-manual-note">{readCopy(tempHpManualNote("rush", String(u.max)))}</small>}
                  {isTireless && endurance && <small>{tr("Magie-Aktion · 1d8", "Magic action · 1d8")}{fmtMod(endurance.wis)} {tr("· mindestens 1 temp. TP", "· minimum 1 temporary HP")}</small>}
                  {isTireless && endurance && tempHpLoaded && !tempHpAuto && <small data-testid="temporary-hp-manual-note">{readCopy(tempHpManualNote("tireless", tirelessFormula(endurance.wis)))}</small>}
                  {isBody && body && <small>{bodyHeal}{!body.old && tr(" TP · mindestens 1 TP", " HP · minimum 1 HP")}
                    {c.currentHp === 0 ? tr(" · Bei 0 TP nicht verfügbar", " · Unavailable at 0 HP") : c.currentHp >= effectiveMaxHp ? tr(" · TP voll", " · Full HP") : ""}</small>}
                  {isBody && body && healingLoaded && !healingAuto && <small data-testid="healing-manual-note">{readCopy(healingManualNote(bodyHeal))}</small>}
                  {u.key === WIND_KEY && shift && <small>{shift()}</small>}
                  {u.key === WIND_KEY && wind && healingLoaded && !healingAuto && <small data-testid="healing-manual-note">{readCopy(healingManualNote("1d10+" + wind.level))}</small>}
                  {recovery && <small>{tr("1 Minute ·", "1 minute ·")} {recovery.used ? tr("Verbraucht", "Expended") : recovery.amount
                    ? tr(`Paktplätze: ${recovery.spent} verbraucht · +${recovery.amount} zurück`, `Pact Slots: ${recovery.spent} expended · +${recovery.amount} restored`) : tr("Keine Paktplätze verbraucht", "No Pact Slots expended")}</small>}
                </div>
                {grant ? <small>{grant.remaining}/{grant.max} {tr("übrig", "remaining")}</small> : u.key === CONTACT_PATRON ? <small>{used ? tr("Verbraucht", "Expended") : tr("Verfügbar", "Available")}</small> : u.max <= 8 ? boxes(u.max, used, (i) => toggleUse(u, i), resourceName(u.name)) : (
                  <span className="sh-count">
                    {canEdit ? <input key={`${u.max}:${used}`} type="number" min={0} max={u.max} step={1} defaultValue={u.max - used}
                      aria-label={tr(`${resourceName(u.name)} übrig`, `${resourceName(u.name)} remaining`)}
                      onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }}
                      onBlur={e => {
                        const remaining = e.currentTarget.valueAsNumber;
                        if (!Number.isInteger(remaining) || remaining < 0 || remaining > u.max) {
                          e.currentTarget.value = String(u.max - used);
                        } else if (remaining !== u.max - used) patchUses({ [u.key]: u.max - remaining });
                      }} /> : u.max - used}/{u.max}
                  </span>
                )}
                {canEdit && recovery && <button className="sh-mini" aria-label={tr(`${rule(recovery.key)} einsetzen`, `Use ${rule(recovery.key)}`)}
                  disabled={pactBusy || recovery.used || !recovery.amount} onClick={() => void performRite()}>{tr("Einsetzen", "Use")}</button>}
                {canEdit && (grant || u.key === CONTACT_PATRON) && <button className="sh-mini" disabled={used >= u.max || claimingRecovery}
                  onClick={() => {
                    const fromLineage = grant?.className === null;
                    if (!fromLineage) setCastingClass(grant?.className ?? "Warlock");
                    setCastError("");
                    setCastSource(fromLineage ? "lineage" : "class");
                    setCastFor(grant?.spell ?? PATRON_SPELL);
                  }}>{tr("Zum Zauber", "Go to spell")}</button>}
                {canEdit && isStone && <button className="sh-mini" aria-label={stoneAction}
                  disabled={claimingRecovery || !stonePool?.available} onClick={() => void activateStonecunning()}>{tr("Einsetzen", "Use")}</button>}
                {canEdit && isFlight && <button className="sh-mini"
                  aria-label={flight?.active ? tr("Drakonischen Flug beenden", "End Draconic Flight") : rule(FLIGHT)}
                  disabled={claimingRecovery || (!flight?.active && !flight?.available)}
                  onClick={() => void changeFlight()}>{flight?.active ? tr("Beenden", "End") : tr("Fliegen", "Fly")}</button>}
                {canEdit && isForm && <button className="sh-mini" aria-label={form?.active ? tr("Große Gestalt beenden", "End Large Form") : tr("Große Gestalt einsetzen", "Use Large Form")}
                  disabled={claimingRecovery || (!form?.active && !form?.available)}
                  onClick={() => {
                    if (form?.active) void changeForm(false);
                    else { setCastError(""); setFormFor({ id: channelId, sheet: c, room: false }); }
                  }}>{form?.active ? tr("Beenden", "End") : tr("Einsetzen", "Use")}</button>}
                {canEdit && isBreath && breath && <button className="sh-mini" aria-label={tr("Odemwaffe einsetzen", "Use Breath Weapon")}
                  disabled={claimingRecovery || !breath.available}
                  onClick={() => { setCastError(""); setBreathFor({ id: channelId, sheet: c }); }}>{tr("Einsetzen", "Use")}</button>}
                {canEdit && isGiant && giant && <button className="sh-mini" aria-label={tr("Riesische Abstammung einsetzen", "Use Giant Ancestry")}
                  disabled={claimingRecovery || !giant.available}
                  onClick={() => { setCastError(""); setGiantFor({ id: channelId, sheet: c, critical: false }); }}>{tr("Einsetzen", "Use")}</button>}
                {canEdit && isRush && <button className="sh-mini" aria-label={tempHpActionLabel("rush", tempHpAuto)}
                  data-temporary-hp={tempHpMode} disabled={claimingRecovery || !rush?.available || !tempHpLoaded}
                  onClick={() => {
                    setCastError("");
                    // Manual: spend at once, no keep/replace choice to make.
                    if (tempHpAuto) setRushFor({ id: channelId, sheet: c });
                    else void applyRush("manual", c);
                  }}>{tr("Spurt", "Dash")}</button>}
                {canEdit && isEndurance && <button className="sh-mini" aria-label={tr("Durchhaltevermögen: Schaden eingeben", "Relentless Endurance: enter damage")}
                  disabled={used >= u.max || c.currentHp <= 0 || exhaustion >= 6 || deathSaves.fail >= 3}
                  onClick={() => setSheet("hp")}>{tr("Schaden", "Damage")}</button>}
                {isRage && rageButton(u.key === "Persistent Rage")}
                {canEdit && isTireless && <button className="sh-mini" aria-label={tempHpActionLabel("tireless", tempHpAuto)}
                  data-temporary-hp={tempHpMode} disabled={claimingRecovery || !endurance?.available || !!tempOffer || !tempHpLoaded}
                  onClick={() => void rollTireless()}>{tr("Einsetzen", "Use")}</button>}
                {canEdit && isBody && <button className="sh-mini" aria-label={healingAuto ? tr("Mit Unversehrtheit des Körpers heilen", "Heal with Wholeness of Body") : tr("Unversehrtheit des Körpers einsetzen", "Use Wholeness of Body")}
                  data-healing={healingMode} disabled={claimingRecovery || !body?.available || !healingLoaded}
                  onClick={() => void healBody()}>{healingButtonLabel("body", healingAuto, body?.level ?? 0)}</button>}
                {canEdit && u.key === METABOLISM_KEY && <button className="sh-mini" aria-label={tr("Mönch-Initiative", "Monk initiative")}
                  disabled={claimingRecovery || !monk} onClick={() => openMonk()}>{tr("Initiative", "Initiative")}</button>}
                {canEdit && u.key === BARDIC_KEY && <button className="sh-mini" aria-label={rule(BARDIC_KEY)}
                  disabled={claimingRecovery || !bardicInspiration(c)}
                  onClick={() => { setCastError(""); setPeerlessGap(""); setBardFor({ id: channelId, sheet: c, slots }); }}>{tr("Öffnen", "Open")}</button>}
                {canEdit && isHands && <button className="sh-mini" aria-label={tr("Handauflegen einsetzen", "Use Lay on Hands")}
                  data-healing={healingMode} disabled={used >= u.max || claimingRecovery || !layOnHands(c)}
                  onClick={() => { setCastError(""); setHandsFor({ id: channelId, sheet: c }); }}>{tr("Einsetzen", "Use")}</button>}
                {canEdit && isChannel && <button className="sh-mini" aria-label={tr("Göttliche Macht fokussieren (Kleriker) einsetzen", "Use Channel Divinity (Cleric)")}
                  disabled={used >= u.max || claimingRecovery}
                  onClick={() => { setCastError(""); setChannelFor(channelId); }}>{tr("Einsetzen", "Use")}</button>}
                {canEdit && isSurge && <button className="sh-mini" aria-label={tr("Tatendrang einsetzen", "Use Action Surge")}
                  disabled={!surge || used >= u.max || claimingRecovery} onClick={() => void performFighterAction()}>{tr("Einsetzen", "Use")}</button>}
                {canEdit && isSave && <button className="sh-mini" aria-label={tr("Unbeugsamkeit öffnen", "Open Indomitable")}
                  disabled={!fighterAction(c, "Indomitable") || used >= u.max || claimingRecovery}
                  onClick={() => { setCastError(""); setSaveFor({ id: channelId, sheet: c }); }}>{tr("Öffnen", "Open")}</button>}
                {canEdit && u.key === WIND_KEY && <button className="sh-mini" aria-label={healingAuto ? tr("Mit Durchschnaufen heilen", "Heal with Second Wind") : tr("Durchschnaufen einsetzen", "Use Second Wind")}
                  data-healing={healingMode} disabled={!wind || used >= u.max || claimingRecovery || !healingLoaded} onClick={() => void applyWind(true)}>
                  {healingButtonLabel("wind", healingAuto, wind?.level ?? fighter?.level ?? 0)}
                </button>}
                {canEdit && !isForm && !isFlight && !isStone && !(isBreath && breath) && !isGiant && !isRush && !isEndurance && !isRage && !isTireless && !isBody && !isSurge && !isSave && u.key !== METABOLISM_KEY && u.key !== WIND_KEY && u.key !== BARDIC_KEY && !isHands && !isChannel && !grant && !isRite && u.key !== CONTACT_PATRON &&
                  <button className="sh-mini" disabled={used >= u.max} onClick={() => spendUse(u)}>{tr("Nutzen", "Use")}</button>}
              </div>
            );
          })}
        </>
      )}
      {rage?.unlimited && <div className="sh-use">
        <div className="sh-use-name"><strong>{tr("Kampfrausch", "Rage")}</strong><small>{tr("Bonusaktion · unbegrenzt", "Bonus action · Unlimited")}</small></div>
        {rageButton(false)}
      </div>}
      {monk?.old && <div className="sh-use sh-mind">
        <div className="sh-use-name"><strong>{tr("Perfektes Selbst", "Perfect Self")}</strong><small>{tr("Bei Initiative · 4 Ki-Punkte bei leerem Vorrat", "On initiative · 4 Ki Points if empty")}</small></div>
        {canEdit && <button className="sh-mini" aria-label={tr("Mönch-Initiative", "Monk initiative")} disabled={claimingRecovery}
          onClick={() => openMonk()}>{tr("Initiative", "Initiative")}</button>}
      </div>}
      {wind?.mind && <div className="sh-use sh-mind">
        <div className="sh-use-name">
          <strong>{tr("Taktisches Verständnis", "Tactical Mind")}</strong>
          <small>{tr("+1d10 bei misslungenem Attributswurf · statt Heilung", "+1d10 on a failed ability check · Instead of healing")}</small>
        </div>
        {canEdit && <button className="sh-mini" aria-label={tr("Taktisches Verständnis", "Tactical Mind")} disabled={claimingRecovery || wind.used >= wind.max}
          onClick={() => { setCastError(""); setMindGap(""); setMindFor({ id: channelId, sheet: c }); }}>{tr("Öffnen", "Open")}</button>}
      </div>}
      {companion && <div className="sh-use">
        <div className="sh-use-name">
          <strong>{tr("Vertrauten finden", "Find Familiar")}</strong>
          <small>{tr("Wilder Gefährte · Tiergestalt oder Zauberplatz", "Wild Companion · Wild Shape or spell slot")}</small>
        </div>
        {canEdit && <button className="sh-mini" disabled={claimingRecovery || (!companion.remaining && !slots.some(r => free(r) > 0))}
          onClick={() => { setCastError(""); setCompanionFor(id); }}>{tr("Wilder Gefährte", "Wild Companion")}</button>}
      </div>}
      {resurgence && <div className="sh-use">
        <div className="sh-use-name">
          <strong>{tr("Tiergestalt ↔ Zauberplatz", "Wild Shape ↔ Spell slot")}</strong>
          <small>{resurgence.granted ? tr("Zusätzlichen Zauberplatz des 1. Grades erhalten", "Extra level 1 slot granted") : tr("Zusätzlicher Zauberplatz des 1. Grades verfügbar", "Extra level 1 slot available")} {tr("· Lange Rast", "· Long rest")}</small>
        </div>
        {canEdit && <button className="sh-mini" disabled={claimingRecovery}
          onClick={() => { setCastError(""); setResurgenceFor(id); }}>{tr("Wilde Wiederkehr", "Wild Resurgence")}</button>}
      </div>}
      <MetamagicPlay key={id} sheet={c} edition={R.id} spend={canEdit ? spendMetamagic : undefined} />
      {(masteryMax > 0 || activeMasteries.length > 0) && (
        <div className="sh-mastery-panel" data-testid="mastery-panel">
          <h4 className="sh-sub">{tr("Waffenbeherrschung", "Weapon Mastery")}</h4>
          {paths.filter(t => masteryCount(R.id, t.className, t.level) > 0).map(t => {
            const picks = chosenMasteries(t);
            return <div key={t.className}>
              <strong>{rule(t.className)} · {picks.length}/{masteryCount(R.id, t.className, t.level)}</strong>
              {picks.length ? <ul className="sh-basic">{picks.map(mid => {
                const w = masteryWeapon(mid)!;
                return <li key={mid}><strong>{itemText(w, R.id).name} · {rule(w.mastery)}</strong> <span className="muted">{MASTERY_TEXT[w.mastery].hint}</span></li>;
              })}</ul> : <p className="muted">{tr("Noch keine Waffenarten gewählt.", "No weapon types chosen yet.")}</p>}
            </div>;
          })}
          {canEdit && !isDm && (
            <div className="sh-mastery-actions">
              {masteries.length < masteryMax && <button onClick={() => openMastery("fill")}>{tr("Fehlende wählen", "Choose missing types")}</button>}
              {activeMasteries.length > 0 && <button disabled={!mayRest} title={mayRest ? undefined : tr("Rasten löst der Spielleiter aus", "The DM starts rests")}
                onClick={() => openMastery("rest")}>{tr("☀ Lange Rast · Waffen tauschen", "☀ Long rest · Swap weapons")}</button>}
            </div>
          )}
        </div>
      )}
      <h4 className="sh-sub">{tr("Aktionen im Kampf", "Actions in combat")}</h4>
      <ul className="sh-basic">
        {basicActions(legacyRules).map(([n, d]) => <li key={n}><strong>{n}</strong> <span className="muted">{d}</span></li>)}
      </ul>
    </div>
  );

  const spellGroups = new Map<number, string[]>();
  const manualSpells = new Set(spellbook.filter(name => !resolved(name)));
  const unpreparedCards = spellbook.filter(name => info(name)?.privateCard && !castable.includes(name));
  for (const s of castable) {
    const l = levelOf(s);
    if (l < 0) { manualSpells.add(s); continue; }
    spellGroups.set(l, [...(spellGroups.get(l) ?? []), s].sort((a, b) => spellLabel(a).localeCompare(spellLabel(b), formatLocale())));
  }
  const pact = slots.find((r) => r.key === "pact");

  const spellRow = (s: string, source: SpellSource = "class") => {
    const feat = isInitiate(source) || source === "lineage";
    const mystic = source === "arcanum";
    const grant = grantForSpell(s, source);
    const warrior = source === "class" && styleCantrips.includes(s);
    const atk = grantFor(source)?.atk ?? spellAtk;
    const dc = grantFor(source)?.dc ?? spellDc;
    const si = info(s);
    const copy = si && displaySpell(si);
    const dmg = si ? damageExpr(si, feat, source) : undefined;
    const n = spellCasts[s] ?? 0;
    const canEditCard = source === "class" && mayEditCards && spells.includes(s) && (!si || si.privateCard);
    const summary = !si ? manualSpellNote : si.privateCard
      ? [si.school, si.level === 0 ? tr("Zaubertrick", "Cantrip") : tr(`Grad ${si.level}`, `Level ${si.level}`),
        si.concentration && tr("Konzentration", "Concentration")].filter(Boolean).join(" · ")
      : `${!feat && chainCast(s) ? tr("Magie-Aktion", "Magic action") : copy?.castingTime} · ${displayRange(si, feat)}`;
    return (
      <div key={s} className={`sh-spell ${conc === s ? "conc" : ""}`} data-spell-source={source === "lineage" ? lineageId : mystic ? "mystic-arcanum" : source === "human" ? "human-initiate" : source === "feat" ? "magic-initiate" : feat ? "initiate-" + source : warrior ? "warrior-style" : undefined}>
        <button className="sh-cast" aria-label={mystic ? tr(`Mystisches Arkanum: ${spellLabel(s)} wirken`, `Mystic Arcanum: cast ${spellLabel(s)}`) : undefined}
          disabled={mystic ? !mayCastArcanum(s) : !canCast(s, source)}
          onClick={() => mystic ? void castWith(s, undefined, "arcanum") : cast(s, source)}>
          {tr("Wirken", "Cast")}
        </button>
        <button className="sh-spell-main" onClick={() => { setDetailSource(source); setDetail(s); }}>
          <span className="sh-spell-name">{copy?.name ?? s}
            {si?.concentration && <span className="sh-badge" title={tr("Konzentration", "Concentration")}>{tr("K", "C")}</span>}
            {si?.ritual && <span className="sh-badge r" title={tr("Ritual", "Ritual")}>{tr("R", "R")}</span>}
            {si?.homebrew && <span className="sh-badge hb" title={tr("Homebrew", "Homebrew")}>{tr("HB", "HB")}</span>}
            {!feat && gains.prepared.has(s) && <span className="sh-badge" title={spores && si?.level === 0 ? tr("Bonus-Zaubertrick · zählt nicht zum Limit", "Bonus cantrip · Doesn’t count toward the limit") : tr("Immer vorbereitet · zählt nicht zum Limit", "Always prepared · Doesn’t count toward the limit")}>{tr("UK", "SC")}</span>}
            {warrior && <span className="sh-badge" title={tr(`${blessed ? "Gesegneter Krieger" : "Druidischer Krieger"} · zählt nicht zum Limit`, `${blessed ? "Blessed Warrior" : "Druidic Warrior"} · Doesn’t count toward the limit`)}>{blessed ? tr("GK", "BW") : tr("DK", "DW")}</span>}
            {!feat && (invocations.cantrips.includes(s) || invocations.rituals.includes(s)) && <span className="sh-badge" title={tr("Buch der Schatten · zählt nicht zum Limit", "Book of Shadows · Doesn’t count toward the limit")}>{tr("Buch", "Tome")}</span>}
            {!feat && invocations.familiar && s === "Find Familiar" && <span className="sh-badge">{tr("Kette", "Chain")}</span>}
            {!feat && savantSpells.includes(s) && <span className="sh-badge" title={tr("Gelehrter der Hervorrufungsmagie · normal vorbereitet", "Evocation Savant · Prepared normally")}>{tr("Gelehrter", "Savant")}</span>}
            {!feat && loreSpells.includes(s) && <span className="sh-badge" title={tr(`${rule(loreFeature(R))} · ${R.id === "5e-2024" ? "Immer vorbereitet" : "Zusätzlich bekannt"} · zählt nicht zum Limit`, `${rule(loreFeature(R))} · ${R.id === "5e-2024" ? "Always prepared" : "Extra known spell"} · Doesn’t count toward the limit`)}>{tr("Wissen", "Lore")}</span>}
          </span>
          {grant && <small>{rule(grant.name)} · {grant.remaining ? grant.remaining + tr("× ohne Platz", "× without a slot") : tr("verbraucht", "expended")}</small>}
          {patronGrant(s, source) && <small>{tr("Schutzherrn kontaktieren ·", "Contact Patron ·")} {mayContactPatron(s, source) ? tr("1× ohne Platz", "1× without a slot") : tr("verbraucht", "expended")}</small>}
          {mystic && <small>{tr("Grad", "Level")} {levelOf(s)} · {usesUsed[arcanumKey(levelOf(s))] ? tr("verbraucht", "expended") : tr("verfügbar", "available")}</small>}
          <small>{isInitiate(source) && (si?.level === 0 ? tr("Talent-Zaubertrick · ", "Feat cantrip · ") : tr("Immer vorbereitet · ", "Always prepared · "))}{summary}{spellNote(s, feat) && " · " + spellNote(s, feat)}{n ? tr(` · ${n}× gewirkt`, ` · Cast ${n}×`) : ""}</small>
        </button>
        {canEditCard ? <button className="sh-mini" data-testid="private-spell-edit"
          aria-label={tr(`Zauberkarte bearbeiten: ${s}`, `Edit spell card: ${s}`)}
          onClick={() => setPrivateDraft({ expected: c, name: s })}>{si ? tr("Bearbeiten", "Edit") : tr("Einrichten", "Set up")}</button>
          : si?.attack ? <button className="sh-roll sm" onClick={() => d20(rollLabel.spellAttack(isInitiate(source) ? `${s} (Magic Initiate)` : s), atk, "spell", { attackSource: "spell" })}>{fmtMod(atk)}</button>
          : si?.save ? <span className="sh-dc sm">{tr("SG", "DC")} {dc}<small>{rule(si.save.slice(0, 3).toUpperCase())}</small></span> : <span />}
        {dmg ? <button className="sh-roll sm dmg" onClick={() => rollExpr(rollLabel.spellDamage(s), dmg, undefined, "spell", 0)}>{dmg}</button> : <span />}
      </div>
    );
  };

  const spellsPanel = (
    <div className="sh-panel">
      {casters.length > 1 && <label className="sh-casting-source">{tr("Zauberklasse", "Spellcasting class")}
        <select value={sourceClass.className} onChange={e => setCastingClass(e.target.value)}>
          {casters.map(t => <option key={t.className} value={t.className}>{rule(t.className)} · {t.level}</option>)}
        </select>
      </label>}
      {spellClass?.caster && (
        <div className="sh-spellstats">
          <button className="sh-stat" onClick={() => d20(rollLabel.spellAttack(), spellAtk, "spell", { attackSource: "spell" })}>
            <strong className="sh-stat-val">{fmtMod(spellAtk)}</strong><span className="sh-label">{tr("Zauberangriff", "Spell Attack")}</span>
          </button>
          <div className="sh-stat"><strong className="sh-stat-val">{spellDc}</strong><span className="sh-label">{tr("Rettungswurf-SG", "Save DC")}</span></div>
          <div className="sh-stat"><strong className="sh-stat-val">{rule(ABBR[spellClass.caster])}</strong><span className="sh-label">{tr("Attribut", "Ability")}</span></div>
        </div>
      )}
      {recallResult?.id === id && <p className="sh-empty-line" role="status" data-testid="spell-recall-result">
        <strong>{rule(RECALL)}:</strong> {spellLabel(recallResult.cast.spell)} · {castSummary(recallResult.cast)}
      </p>}
      {sourceClass.className === "Druid" && sourceClass.landTerrain && (
        <p className="sh-empty-line"><strong>{tr("Zirkel des Landes ·", "Circle of the Land ·")} {rule(sourceClass.landTerrain)}</strong>
          {hasCircleCast && <> {tr("· Natürliche Erholung:", "· Natural Recovery:")} {usesUsed[LAND_RECOVERY] ? tr("verbraucht", "expended") : tr("1× ohne Platz", "1× without a slot")}</>}
        </p>
      )}
      {savantSpells.length > 0 && <p className="sh-empty-line"><strong>{tr("Gelehrter der Hervorrufungsmagie · im Zauberbuch:", "Evocation Savant · In spellbook:")}</strong> {savantSpells.map(spellLabel).join(", ")}</p>}
      {loreSpells.length > 0 && <p className="sh-empty-line"><strong>{rule(loreFeature(R))}:</strong> {loreSpells.map(spellLabel).join(", ")}</p>}
      {canEdit && needsLore && (loreDraft
        ? <div className="stack">
          <LoreSpellChoice rules={R} options={lorePool} value={loreDraft} onChange={setLoreDraft} disabled={loreBusy} />
          {loreError && <p className="sh-error" role="alert">{loreError}</p>}
          <div className="sh-manage-row">
            <button className="sh-mini" disabled={loreBusy} onClick={() => setLoreDraft(undefined)}>{tr("Abbrechen", "Cancel")}</button>
            <button className="primary" disabled={loreBusy || !validLoreSpells(loreDraft, lorePool)} onClick={() => void fillLore()}>{tr("Auswahl speichern", "Save choices")}</button>
          </div>
        </div>
        : <button className="sh-mini" onClick={() => { loreExpected.current = c; setLoreError(""); setLoreDraft([]); }}>{tr(`${rule(loreFeature(R))} wählen`, `Choose ${rule(loreFeature(R))}`)}</button>)}
      {originList && needsInitiate && (initiateDraft
        ? <div className="stack">
          <MagicInitiateChoice list={originList} value={initiateDraft} onChange={setInitiateDraft} disabled={initiateBusy} />
          {initiateError && <p className="sh-error" role="alert">{initiateError}</p>}
          <div className="sh-manage-row">
            <button className="sh-mini" disabled={initiateBusy} onClick={() => setInitiateDraft(undefined)}>{tr("Abbrechen", "Cancel")}</button>
            <button className="primary" disabled={initiateBusy || !validInitiate(originList, initiateDraft)} onClick={() => void fillInitiate()}>{tr("Eingeweihten der Magie speichern", "Save Magic Initiate")}</button>
          </div>
        </div>
        : <button className="sh-mini" onClick={() => { initiateExpected.current = c; setInitiateError(""); setInitiateDraft({}); }}>{tr("Eingeweihten der Magie wählen", "Choose Magic Initiate")}</button>)}
      {!starterCasting && secrets && <p className="muted" data-testid="bard-secrets"><strong>{tr("Magische Geheimnisse:", "Magical Secrets:")}</strong> {secrets.hint}</p>}
      {!spellClass?.caster && spells.length === 0 && !originList && !origins.length && !lineage && <p className="muted">{rule(c.className)} {tr("wirkt keine Zauber.", "doesn’t cast spells.")}</p>}
      {conc && (
        <div className="sh-concbar">
          <span><span className="sh-badge">{tr("K", "C")}</span> {tr("Konzentration:", "Concentration:")} <strong>{spellLabel(conc)}</strong></span>
          {canEdit && <button className="sh-mini" onClick={() => patch({ concentration: "" })}>{tr("Beenden", "End")}</button>}
        </div>
      )}
      {canEdit && spellClass?.caster && (
        <div className="sh-manage-row">
          <span className="muted">
            {cantripMax > 0 && <>{tr("Zaubertricks", "Cantrips")} {cantripCount}/{cantripMax} · </>}
            {isWizard ? <>{tr("Vorbereitet", "Prepared")} {leveledCount}/{prepMax} {tr("· Zauberbuch", "· Spellbook")} {bookCount}/{bookMax}</> : <>{spellCountLabel} {leveledCount}/{prepMax}</>}
          </span>
          {starterCasting ? <button className="sh-mini" onClick={() => { setSearch(""); setSheet("manage"); }}>{tr("Zauber verwalten", "Manage spells")}</button>
            : prepTrack && ownerUid && !isDemo ? <button className="sh-mini" onClick={() => setPrepDraft({ expected: c, track: prepTrack })}>{tr("Zauber vorbereiten", "Prepare spells")}</button>
            : <small className="muted">{tr("Auswahl beim Aufstieg dieser Klasse.", "Choose spells when leveling up this class.")}</small>}
        </div>
      )}
      {lineage && ancestry && (
        <section className={"sh-" + lineageId} aria-label={rule(lineage.key)}>
          <h4 className="sh-sub">{rule(lineage.key)}{!legacyRules && " · " + rule(ancestry.lineage)}</h4>
          <p className="muted">{rule(ABILITY_NAMES[ancestry.ability])} {tr("· Zauberangriff", "· Spell Attack")} {fmtMod(lineage.atk)} {tr("· Rettungswurf-SG", "· Save DC")} {lineage.dc}</p>
          {gnome?.lineage === "Forest Gnome" && <p className="muted">{spellLabel("Speak with Animals")} · {tr("Immer vorbereitet. Ohne Zauberplatz pro langer Rast:", "Always prepared. Free casts per Long Rest:")} {prof}</p>}
          {gnome?.lineage === "Rock Gnome" && <p className="muted">{tr("Uhrwerk: Wirke Taschenspielerei 10 Minuten lang für ein Gerät mit einem Effekt. Verwalte bis zu drei Geräte selbst (je 8 Stunden).", "Clockwork: Cast Prestidigitation for 10 minutes to make a device with one effect. Track up to three devices manually (8 hours each).")}</p>}
          {tiefling && <p className="muted">{creatureSize(tiefling.size)} · {tr("Resistenz", "Resistance")}: {rule(TIEFLING_LEGACIES[tiefling.lineage].resistance)}</p>}
          {legacyTiefling && c.level >= 3 && <p className="muted">{tr("Über das Erbe: jeden Zauber ab Grad 1 einmal pro langer Rast auf Grad 2, ohne Zauberplatz.", "Through this trait, cast each leveled spell once per Long Rest at level 2 without a slot.")}</p>}
          {((elf && lineage.spells.length > 1) || (tiefling && !legacyRules && c.level >= 3)) && <p className="muted">{tr("Zauber ab Grad 1 sind immer vorbereitet und je einmal pro langer Rast ohne Zauberplatz verfügbar.", "Leveled spells are always prepared. Cast each once per Long Rest without a slot.")}</p>}
          {lineage.spells.map(s => spellRow(s, "lineage"))}
        </section>
      )}
      {origins.map(g => (
        <section key={g.source} aria-label={resourceName(g.key)}>
          <h4 className="sh-sub">{g.source === g.list ? (c.laterInitiates?.[g.list]?.level === 0 ? tr("Lektionen", "Lessons") : tr("Talent", "Feat")) + tr(" · Eingeweihter der Magie", " · Magic Initiate") : resourceName(g.key)} ({rule(g.list)})</h4>
          <p className="muted">{rule(ABILITY_NAMES[g.picks.ability])} {tr("· Zauberangriff", "· Spell Attack")} {fmtMod(g.atk)} {tr("· Rettungswurf-SG", "· Save DC")} {g.dc}
            {" · "}{mayInitiateCast(g.picks.spell, g.source) ? tr("1× ohne Platz verfügbar", "1 free cast available") : tr("Freies Wirken verbraucht", "Free cast expended")}</p>
          {g.spells.map(s => spellRow(s, g.source))}
        </section>
      ))}
      {arcanum && <section aria-label={tr("Mystisches Arkanum", "Mystic Arcanum")}>
        <h4 className="sh-sub">{tr("Mystisches Arkanum", "Mystic Arcanum")}</h4>
        {arcanumSpells.length > 0 && <>
          <p className="muted">{tr("Jeder Zauber einmal pro langer Rast · ohne Zauberplatz", "Each spell once per long rest · No slot required")}</p>
          {arcanumSpells.map(s => spellRow(s, "arcanum"))}
        </>}
        {mayFillArcanum && arcanumDraft && <div className="stack">
          <MysticArcanum rules={R} level={arcanum.level} value={arcanumDraft.picks} previous={arcanum.picks} fixed
            onChange={picks => setArcanumDraft({ ...arcanumDraft, picks })} />
          {arcanumError && <p className="sh-error" role="alert">{arcanumError}</p>}
          <div className="sh-manage-row">
            <button className="sh-mini" disabled={arcanumBusy} onClick={() => setArcanumDraft(undefined)}>{tr("Abbrechen", "Cancel")}</button>
            <button className="primary" disabled={arcanumBusy || !!arcanumProblem(R, arcanum.level, arcanumDraft.picks, arcanum.picks, true)}
              onClick={() => void fillArcanum()}>{tr("Auswahl speichern", "Save choices")}</button>
          </div>
        </div>}
        {mayFillArcanum && !arcanumDraft && <button className="sh-mini" onClick={() => { setArcanumError(""); setArcanumDraft({ expected: c, picks: arcanum.picks }); }}>
          {tr("Mystisches Arkanum ergänzen", "Complete Mystic Arcanum")}
        </button>}
        {incompleteArcanum && !mayFillArcanum && <p className="muted">{tr("Auswahl unvollständig.", "Incomplete selection.")} {starterCasting ? tr("Bitte den DM, die fehlenden Zauber zu ergänzen.", "Ask the DM to add the missing spells.")
          : c.level < 20 ? tr("Ergänze die Zauber beim nächsten Hexenmeister-Aufstieg.", "Add the spells next time you gain a Warlock level.") : tr("Notiere die Zauber unter „Notizen“ und zähle ihre Nutzungen unter „Aktionen“.", "List the spells in Notes and track their uses in Actions.")}</p>}
      </section>}
      {pact && (
        <div className="sh-level-head">
          <h4 className="sh-sub">{tr("Paktplätze · Grad", "Pact Slots · Level")} {pact.spellLevel}</h4>
          {boxes(pact.total, c.slotsUsed?.pact ?? 0, (i) => toggleSlot("pact", i), tr("Paktplatz", "Pact Slot"))}
        </div>
      )}
      {[...new Set([...spellGroups.keys(), ...slots.filter(r => r.key !== "pact").map(r => r.spellLevel)])].sort((a, b) => a - b).map((l) => {
        const row = slots.find((r) => r.key !== "pact" && r.spellLevel === l);
        const list = spellGroups.get(l) ?? [];
        return (
          <div key={l} className="sh-level">
            <div className="sh-level-head">
              <h4 className="sh-sub">{l === 0 ? tr("Zaubertricks", "Cantrips") : tr(`Grad ${l}`, `Level ${l}`)}</h4>
              {row && boxes(row.total, c.slotsUsed?.[row.key] ?? 0, (i) => toggleSlot(row.key, i), tr(`Zauberplatz Grad ${l}`, `Level ${l} slot`))}
            </div>
            {list.length === 0 && <p className="sh-empty-line">{tr("Keine Zauber dieses Grades vorbereitet.", "No spells prepared at this level.")}</p>}
            {list.map(s => spellRow(s))}
          </div>
        );
      })}
      {unpreparedCards.length > 0 && <div className="sh-level">
        <h4 className="sh-sub">{tr("Zauberbuch · nicht vorbereitet", "Spellbook · Not prepared")}</h4>
        {unpreparedCards.map(s => spellRow(s))}
      </div>}
      {manualSpells.size > 0 && <div className="sh-level">
        <h4 className="sh-sub">{tr("Manuell wirken", "Resolve manually")}</h4>
        {[...manualSpells].map(s => spellRow(s))}
      </div>}
      {slots.length > 0 && <small className="muted">{tr("Angekreuzt = verbraucht. Wirken markiert den Zauberplatz automatisch.", "Checked means expended. Casting automatically checks the slot.")}</small>}
    </div>
  );

  const itemPolicy = itemAutomation(isDemo ? undefined : c.campaignId, settingsCampaign,
    activeArea("items", isDemo ? undefined : c.campaignId, settingsCampaign, settings?.automation), settingsFailed);
  const inventoryPanel = (
    <div className="sh-panel">
      <button className="sh-purse-link" onClick={() => setTab("purse")}>
        <span>{tr("🪙 Geldbeutel", "🪙 Coin purse")}</span><b>{fmtGp(totalGp(purse))} {tr("GM", "GP")}</b><span aria-hidden>›</span>
      </button>
      <Inventory edition={R.id} items={items} legacy={equipmentItems} catalog={itemCatalog} canEdit={canEdit}
        useControls={item => (itemUseRule(R.id, item) || unknownPotency(R.id, item)) && <ItemUse key={item.id} item={item} edition={R.id}
          automation={itemPolicy} canEdit={canEdit} announce={(result, label) => announce(result, label, "hp")}
          onResult={(result, rolled) => (rolled ? rollToast : showToast)(result)}
          onUse={async outcome => {
            if (isDemo) {
              const result = itemUsePatch(c, R, item.id, outcome);
              patch(result.patch);
              return result;
            }
            if (!ownerUid) throw new Error(tr("Charakter nicht geladen.", "Character not loaded."));
            return claimItemUse(characterRef(ownerUid, id), c, R, item.id, outcome);
          }} />}
        needCatalog={() => setCatalogWanted(true)}
        legacyName={line => ((isDemo && demoChar.equipment.includes(line)) ||
          (!legacyRules && c.className === "Wizard" && line === "Spellbook") ||
          (legacyRules && c.background === "Acolyte" && ["Prayer wheel", "5 sticks of incense", "Vestments"].includes(line)))
          ? rule(line) : line}
        legacyIcon={(line) => ((legacyRules ? parseLegacyWeapon(line) : parseWeapon(line)) ? "⚔" : ARMOR_NAMES.test(line) ? "🛡" : "•")}
        acLine={<p className="inv-ac" title={acBreakdown}>
          <span>{tr("Rüstungsklasse aus Ausrüstung", "Armor class from equipment")}</span><strong>{acInfo.total}</strong>
          <span className="muted">{acBreakdown}</span>
          {acInfo.warnings.map((w) => <span key={w} className="warn">⚠ {armorWarning(w)}</span>)}
        </p>}
        onItems={setItems} onLegacy={(list) => setEquipment(list)} onBoth={(inv, list, summary) => setEquipment(list, inv, summary)} />
    </div>
  );

  const pursePanel = (
    <div className="sh-panel">
      <CoinPurse title={tr("Geldbeutel", "Coin purse")} coins={purse} log={c.coinLog ?? []} onChange={changeCoins} onUndo={undoCoins}
        canAdd={canEdit} canSpend={canEdit} showWeight={!!settings?.encumbrance} />
    </div>
  );

  const featureTerms = (value: string) => value.split(", ").map(part => part.split(": ").map(name =>
    name.endsWith(" (Feat)") ? characterText(R, "feat", name.slice(0, -7)) + tr(" (Talent)", " (Feat)") : resourceName(name)).join(": ")).join(", ");
  const featureLabel = (label: string) => {
    if (R.id === "5e-2024" && label.endsWith(" (Lessons Skilled)")) {
      return <><strong>{tr("Lektionen · Begabt", "Lessons · Skilled")}</strong> · {featureTerms(label.slice(0, -" (Lessons Skilled)".length))}</>;
    }
    const grant = R.id === "5e-2024" && /^Skilled (\d+): (.+)$/.exec(label);
    if (grant) return <><strong>{tr("Begabt · Stufe", "Skilled · Level")} {grant[1]}</strong> · {featureTerms(grant[2])}</>;
    const power = powers.find(p => p.choice && label === powerTitle(p.path.className) + ": " + p.choice);
    if (power?.choice) return <><strong>{featureTerms(label)}</strong> · {powerDescription(power.path.className, power.path.level, power.choice)}</>;
    const role = orders.find(o => o && label === orderTitle(o) + ": " + o);
    return role ? <><strong>{featureTerms(label)}</strong> · {orderDescription(role)}</> : featureTerms(label);
  };
  const speciesOnly = otherFeatures.filter(f => (!tiefling || !isTieflingMarker(f)) && (!gnome || !isGnomeMarker(f)) && (!elf || !isElfMarker(f)) && (!ancestor || f !== dragonFeature(ancestor.id)) && !species?.traits.some(t => f === t || f === t + " (" + species.name + ")"));
  const featuresPanel = (
    <div className="sh-panel">
      <h4 className="sh-sub">{characterText(R, "className", c.className)}{c.subclass ? ` · ${characterText(R, "subclass", c.subclass, c.className)}` : ""}</h4>
      {spores ? <p className="muted">{tr("Privater Import aus", "Private import from")} <a href={SPORES_BOOK_URL} target="_blank" rel="noreferrer">{SPORES_BOOK}</a> {tr("(Wizards of the Coast). Effekte der Sporenmerkmale werden am Tisch verwaltet.", "(Wizards of the Coast). Track spore feature effects at the table.")}</p>
        : c.sporesPackId && <p className="muted">{tr("TCE-Import in diesem Bogen nicht verfügbar. Automatische Sporen-Vorteile sind deaktiviert.", "TCE import unavailable on this sheet. Automatic spore benefits are disabled.")}</p>}
      {classFeatures.length === 0 && <p className="muted">{tr("Keine Klassenmerkmale bekannt.", "No known class features.")}</p>}
      {classFeatures.map((f) => {
        const imported = !!spores && !baseFeatures.includes(f);
        const group = primary.className === "Ranger" && f.subclass ? hunterOptions.find(option => option.label === f.name) : undefined;
        const pick = group && hunterPick(group, c.hunterChoices);
        return (
          <details key={`${f.level}-${f.name}`} className="sh-feature">
            <summary>
              <span className="sh-lv">{tr("St.", "Lv")} {f.level}</span> <span>{imported ? f.name : rule(f.name)}</span>
              {f.subclass && <span className="sh-tag">{tr("Unterklasse", "Subclass")}</span>}
            </summary>
            <p className="muted">{group ? pick ? <><strong>{rule(pick)}:</strong> {hunterOptionSummary(pick, c.ruleset)}</>
              : tr("Für dieses Merkmal fehlt noch eine Auswahl.", "This feature still needs a choice.") : imported ? f.summary : summaryText(f.summary, R.id)}</p>
            {pick === "Colossus Slayer" && canEditHunter && <div className="sh-manage-row">
              <button className="sh-mini" onClick={() => rollExpr("Colossus Slayer", "1d8")}>{tr("Schaden · 1d8", "Damage · 1d8")}</button>
              <button className="sh-mini" onClick={() => rollExpr("Colossus Slayer (Critical Hit)", "2d8")}>{tr("Kritisch · 2d8", "Critical · 2d8")}</button>
              <small className="muted">{tr("Nur bei erfülltem Auslöser würfeln.", "Roll only when the trigger applies.")}</small>
            </div>}
          </details>
        );
      })}
      {secondary.map(t => {
        const path = c.progression!.secondary[t.className];
        const skills = [...entryTraining(R.id, t.className).proficiencies, path.skill, path.instrument].filter(Boolean);
        const extras = t.features.filter(f => !R.isClassFeatureName(t.className, f));
        return <section key={t.className}>
          <h4 className="sh-sub">{rule(t.className)} {t.level}{t.subclass && " · " + characterText(R, "subclass", t.subclass, t.className)}</h4>
          {skills.length > 0 && <p className="muted">{skills.map(s => rule(s!)).join(" · ")}</p>}
          {t.weaponMasteries?.length ? <p>{tr("Waffenbeherrschung:", "Weapon Mastery:")} {t.weaponMasteries.map(k => masteryName(k)).join(", ")}</p> : null}
          {t.className === "Ranger" && hunterOptions.map(group => {
            const pick = hunterPick(group, t.hunterChoices);
            return <p key={group.key}><strong>{rule(group.label)}:</strong> {pick ? rule(pick) : tr("Noch nicht gewählt", "Not chosen yet")}</p>;
          })}
          {t.landTerrain && <p>{tr("Zirkel des Landes:", "Circle of the Land:")} {rule(t.landTerrain)}</p>}
          {R.featuresFor(t.className, t.level, t.subclass).map(f =>
            <details key={f.level + f.name} className="sh-feature">
              <summary><span className="sh-lv">{tr("St.", "Lv")} {f.level}</span> {rule(f.name)}</summary><p className="muted">{summaryText(f.summary, R.id)}</p>
            </details>)}
          {!!extras.length && <ul className="sh-list">{extras.map((f, i) => <li key={i + f}>{featureLabel(f)}</li>)}</ul>}
        </section>;
      })}
      {species && (
        <>
          <h4 className="sh-sub">{rule(species.name)} {legacyRules ? tr("– Volksmerkmale", "– Racial Traits") : tr("– Speziesmerkmale", "– Species Traits")}</h4>
          <ul className="sh-list">{species.traits.map((t) => <li key={t}>{rule(t)}
            {t === "Dwarven Toughness" && tr(`: +1 TP pro Stufe (+${c.level} TP)`, `: +1 HP per level (+${c.level} HP)`)}
            {t === "Darkvision" && (species.name === "Dwarf" || species.name === "Hill Dwarf") && (legacyRules ? tr(": 60 ft", ": 60 ft") : tr(": 120 ft", ": 120 ft"))}
            {t === STONE_KEY && (legacyRules
              ? tr(": Unter Fertigkeiten für die Herkunft von Steinarbeiten würfeln.", ": Roll under Skills for the origin of stonework.")
              : tr(": Unter Aktionen Erschütterungssinn einsetzen.", ": Use Tremorsense under Actions."))}
            {t === "Darkvision" && (species.name === "Rock Gnome" || species.name === "Gnome" || species.name === "Tiefling") && tr(": 60 Fuß", ": 60 ft")}
            {tiefling && t === "Fiendish Legacy" && ": " + rule(tiefling.lineage) + " · " + rule(ABILITY_NAMES[tiefling.ability])}
            {tiefling && t === "Hellish Resistance" && ": " + rule("Fire")}
            {gnome && t === "Gnomish Lineage" && ": " + rule(gnome.lineage) + " · " + rule(ABILITY_NAMES[gnome.ability])}
            {elf && t === "Keen Senses" && ": " + rule(elf.skill)}
            {elf && t === "Darkvision" && (elf.lineage === "Drow" ? ": 120 ft" : ": 60 ft")}
            {elf && t === "Elven Lineage" && ": " + rule(elf.lineage) + " · " + rule(ABILITY_NAMES[elf.ability]) + " · " + spellLabel(elf.cantrip)}
            {elf && t === "Cantrip" && ": " + spellLabel(elf.cantrip) + " · " + rule(ABILITY_NAMES[elf.ability])}
            {ancestor && t === "Draconic Ancestry" && ": " + dragonName(ancestor.id)}
            {ancestor && t === "Damage Resistance" && ": " + rule(ancestor.type)}
          </li>)}</ul>
        </>
      )}
      {human && <section aria-label={tr("Vielseitig", "Versatile")}>
        <h4 className="sh-sub">{tr("Vielseitig ·", "Versatile ·")} {rule(human.feat)}</h4>
        {human.feat === "Skilled" && <p>{[...human.skills, ...human.tools].map(rule).join(" · ")}</p>}
        {human.feat === "Magic Initiate" && <p>{rule(human.list)} · {spellLabel(human.picks.cantrip1)}, {spellLabel(human.picks.cantrip2)}, {spellLabel(human.picks.spell)}</p>}
        {human.feat === "Alert" && <p>{tr("Initiative +", "Initiative +")}{prof} {tr("eingerechnet. Den Initiative-Tausch vereinbart ihr am Tisch.", "included. Agree on any initiative swap at the table.")}</p>}
        {human.feat === "Savage Attacker" && <p>{tr("Einmal pro Zug Waffenwürfel zweimal würfeln und einen Wurf wählen: unter Aktionen › Angriffe.", "Once per turn, roll the weapon dice twice and choose one roll: under Actions › Attacks.")}</p>}
      </section>}
      {speciesOnly.length > 0 && (
        <>
          <h4 className="sh-sub">{tr("Talente & weitere Merkmale", "Feats & other features")}</h4>
          <ul className="sh-list">{speciesOnly.map((f, i) => <li key={i + f}>{featureLabel(f)}</li>)}</ul>
        </>
      )}
    </div>
  );

  const backgroundPanel = (
    <div className="sh-panel">
      <dl className="sh-dl sh-background">
        <dt>{tr("Hintergrund", "Background")}</dt><dd>{(background ? rule(c.background) : c.background) || "–"}</dd>
        {background?.feat && <><dt>{tr("Herkunftstalent", "Origin Feat")}</dt><dd>{rule(background.feat)}</dd></>}
        {background && <><dt>{tr("Übung in Fertigkeiten", "Skill Proficiencies")}</dt><dd>{background.skills.map(rule).join(", ")}</dd></>}
        {R.id === "5e-2014" && !background && Array.isArray(c.backgroundSkills) && <>
          <dt>{tr("Fertigkeiten", "Skills")}</dt><dd>{c.backgroundSkills.map(rule).join(", ")}</dd>
          {c.customBackground && validCustomSheet(c, true) && <CustomBackgroundSummary details={c.customBackground} />}
        </>}
        {!!background?.abilities.length && <><dt>{tr("Attributswerte", "Ability Scores")}</dt><dd>{background.abilities.map((a) => rule(ABBR[a])).join(", ")}</dd></>}
        <dt>{legacyRules ? tr("Volk", "Race") : tr("Spezies", "Species")}</dt><dd>{species ? rule(c.species) : c.species}{species ? tr(` · Bewegungsrate ${species.speed} ft`, ` · Speed ${species.speed} ft`) : ""}</dd>
        <dt>{tr("Klasse", "Class")}</dt><dd>{classTitle}{!c.progression && cls ? tr(` · Trefferwürfel d${cls.hitDie}`, ` · Hit Die d${cls.hitDie}`) : ""}</dd>
        <dt>{tr("Rettungswürfe", "Saving Throws")}</dt><dd>{saves.map((a) => rule(ABILITY_NAMES[a])).join(", ") || "–"}</dd>
      </dl>
      {c.appearance && <><h4 className="sh-sub">{tr("Aussehen", "Appearance")}</h4><p className="sh-prose">{c.appearance}</p></>}
      {c.backstory && <><h4 className="sh-sub">{tr("Hintergrundgeschichte", "Backstory")}</h4><p className="sh-prose">{c.backstory}</p></>}
      {!c.appearance && !c.backstory && !isDm && !isDemo && !c.progression && (
        <p className="muted">{tr("Aussehen und Geschichte trägst du unter", "Add your appearance and backstory under")} <Link to={`/builder/${id}`}>{tr("Bearbeiten", "Edit")}</Link>{tr(" ein.", ".")}</p>
      )}
    </div>
  );

  // The demo's initial notes are example copy; user-edited notes are never translated.
  const sheetNotes = isDemo && c.notes === demoChar.notes && c.notes
    ? tr(c.notes, id === "demo-caster" ? "Scholar from the Moon Library. Collects forbidden spell formulas."
      : "Former border guard. Searching for his missing brother in the Northern Marches.")
    : c.notes;
  const notesPanel = (
    <div className="sh-panel">
      {canEdit ? (
        <>
          <textarea rows={8} value={notes ?? sheetNotes ?? ""} aria-label={tr("Notizen", "Notes")}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={() => { if (notes !== undefined && notes !== c.notes) patch({ notes }); }} />
          <small className="muted">{isDemo ? tr("Demo: Änderungen werden nicht gespeichert.", "Demo: changes aren’t saved.") : tr("Wird beim Verlassen des Feldes gespeichert.", "Saved when you leave this field.")}</small>
        </>
      ) : <p className="sh-notes-ro">{sheetNotes || <span className="muted">{tr("Keine Notizen.", "No notes.")}</span>}</p>}
    </div>
  );

  const extrasPanel = (
    <div className="sh-panel">
      <h4 className="sh-sub">{tr("Zustand", "Status")}</h4>
      <div className="sh-extra-row">
        <span>{tr("Heldische Inspiration", "Heroic Inspiration")}</span>
        <button className={`sh-toggle ${c.inspiration ? "on" : ""}`} disabled={!canEdit} aria-pressed={!!c.inspiration}
          onClick={() => patch({ inspiration: !c.inspiration })}>{c.inspiration ? tr("★ Aktiv", "★ Active") : tr("☆ Keine", "☆ None")}</button>
      </div>
      <div className="sh-extra-row">
        <span>{tr("Erschöpfung", "Exhaustion")} <small className="muted">({summaryText(R.exhaustionText, R.id)})</small></span>
        <div className="row">
          <button className="sh-mini" disabled={!canEdit || exhaustion === 0} onClick={() => patch({ exhaustion: exhaustion - 1 })} aria-label={tr("Erschöpfung senken", "Decrease Exhaustion")}>−</button>
          <strong className="sh-count">{exhaustion}/6</strong>
          <button className="sh-mini" disabled={!canEdit || exhaustion === 6} onClick={() => {
            if (exhaustion === 5 && flight) patchUses({ [FLIGHT_ACTIVE]: 0 }, { exhaustion: 6 });
            else patch({ exhaustion: exhaustion + 1 });
          }} aria-label={tr("Erschöpfung erhöhen", "Increase Exhaustion")}>+</button>
        </div>
      </div>
      <div className="sh-extra-row">
        <span>{tr("Trefferwürfel", "Hit Dice")}</span>
        <strong>{diceLabel ?? `${c.level - hitDiceUsed}/${c.level} · d${hitDie}`}</strong>
      </div>
      <h4 className="sh-sub">{tr("Verlauf – Zauber (", "Spell history (")}{castLog.length} {tr("diese Sitzung)", "this session)")}</h4>
      {castLog.length === 0 && <p className="sh-empty-line">{tr("Noch keine Zauber gewirkt.", "No spells cast yet.")}</p>}
      {castLog.map((l) => (
        <div key={l.key} className="sh-log"><span className="muted">{new Date(l.key).toLocaleTimeString(formatLocale(), { hour: "2-digit", minute: "2-digit" })}</span><strong>{spellLabel(l.spell)}</strong><span>{castSummary(l)}</span></div>
      ))}
      <h4 className="sh-sub">{tr("Würfe", "Rolls")}</h4>
      {history.length === 0 && <p className="sh-empty-line">{tr("Noch keine Würfe.", "No rolls yet.")}</p>}
      {history.map((h) => (
        <div key={h.key} className="sh-log"><span className="muted">{h.total ?? "✦"}</span><strong>{h.rollTitle ? rollLabelText(readCopy(h.label), R.id) : readCopy(h.label)}</strong><span className="muted">{readCopy(h.detail)}{h.criticalHit ? tr(" · Kritischer Treffer!", " · Critical hit!") : ""}</span></div>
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
  const detailSourceInfo = detail ? info(detail) : undefined;
  const detailInfo = detailSourceInfo && displaySpell(detailSourceInfo);
  const legacyRebuke = lineageOnly(detailSource) && detail === "Hellish Rebuke";
  const castGrant = castFor ? grantForSpell(castFor, castSource) : undefined;
  const castInfo = castFor ? info(castFor) : undefined;
  // Drop a stale payment dialog when a spell loses its data or becomes a cantrip.
  if (castFor && (!castInfo || castInfo.level === 0)) setCastFor(undefined);
  const xpNext = XP_TABLE[Math.min(19, c.level)];
  const xpPrev = XP_TABLE[c.level - 1] ?? 0;
  const xpPct = c.level >= 20 ? 100 : Math.max(0, Math.min(100, ((xp - xpPrev) / (xpNext - xpPrev)) * 100));

  // Picker list: class spells per level up to the highest castable level, plus allowed homebrew.
  const pickLevels = Array.from({ length: pMaxSpellLevel + 1 }, (_, l) => l).filter((l) => l > 0 || pCantripMax > 0);
  const q = search.trim().toLocaleLowerCase(getLocale());
  const pickable = (pSecrets?.pool ?? subclassSpellChoices(R, c.className, pGains, pSpells)).filter(s => !loreSpells.includes(s.name));
  const hbSpells = permittedSpells.filter((e) => !loreSpells.includes(e.name) && !pGains.prepared.has(e.name) && !pickable.some((s) => s.name === e.name) && e.level <= pMaxSpellLevel
    && `${JSON.stringify(e.info)} ${e.entriesText}`.includes(c.className));

  const personalSpells = pSpells.filter(n => info(n)?.privateCard);
  const unavailableSpells = pSpells.filter(n => !info(n) || (!personalSpells.includes(n) && pSecrets
    && !pickable.some(s => s.name === n) && !hbSpells.some(e => e.name === n)));

  return (
    <div className="sh-page">
      {isDemo && (
        <div className="sh-banner">
          <span>{tr("Demo-Charakter – anmelden, um eigene zu speichern", "Demo character – sign in to save your own")}</span>
          {user === null && <button className="primary" onClick={login}>{tr("Anmelden", "Sign in")}</button>}
        </div>
      )}
      {isDm && <div className="sh-banner dm"><span>{tr("Ansicht als Spielleiter – Charakter von", "DM view – Character of")} {playerName ?? c.name}</span></div>}

      <header className="sh-head">
        {ownSheet ? (
          <label className={`sh-portrait sh-portrait-edit${portraitBusy ? " busy" : ""}`} style={{ background: color }}
            title={c.portraitRev ? tr("Porträt ändern", "Change portrait") : tr("Porträt hochladen", "Upload portrait")}>
            <PortraitImage uid={ownerUid} charId={id} rev={c.portraitRev ?? 0}>{c.name.trim().charAt(0).toUpperCase() || "?"}</PortraitImage>
            <span className="sh-portrait-cam" aria-hidden>📷</span>
            <input type="file" accept="image/*" className="sh-portrait-input" disabled={portraitBusy}
              aria-label={c.portraitRev ? tr("Porträt ändern", "Change portrait") : tr("Porträt hochladen", "Upload portrait")}
              onChange={(e) => { void changePortrait(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        ) : (
          <div className="sh-portrait" style={{ background: color }} aria-hidden>
            <PortraitImage uid={ownerUid} charId={id} rev={isDemo ? 0 : c.portraitRev ?? 0}>{c.name.trim().charAt(0).toUpperCase() || "?"}</PortraitImage>
          </div>
        )}
        <div className="sh-ident">
          <h1 className="sh-name">{c.name}</h1>
          <div className="sh-line">{species ? rule(c.species) : c.species} {classTitle}</div>
          {c.subclass && <div className="sh-subline">{characterText(R, "subclass", c.subclass, c.className)}</div>}
          <Link className="sh-line" to={`/rules?edition=${R.id}`}>{R.label}</Link>
          <div className="sh-coins"><CoinChip coins={purse} onClick={() => setTab("purse")} /></div>
          {(conc || c.inspiration || exhaustion > 0) && (
            <div className="sh-flags">
              {conc && (
                <button className="sh-flag conc" disabled={!canEdit} onClick={() => patch({ concentration: "" })} title={tr("Konzentration beenden", "End concentration")}>
                  <span className="sh-badge">{tr("K", "C")}</span> {spellLabel(conc)}{canEdit && " ×"}
                </button>
              )}
              {c.inspiration && <span className="sh-flag insp">{tr("★ Inspiration", "★ Inspiration")}</span>}
              {exhaustion > 0 && <span className="sh-flag exh">{tr("Erschöpfung", "Exhaustion")} {exhaustion}</span>}
            </div>
          )}
        </div>
        {canEdit && (
          <div className="sh-actions">
            <button className="sh-rest" disabled={!mayRest} onClick={openShortRest} title={mayRest ? tr(`Kurze Rast (${shortLabel})`, `Short rest (${shortLabel})`) : tr("Rasten löst der Spielleiter aus", "The DM starts rests")}>{tr("☾ Kurze Rast", "☾ Short rest")}</button>
            <button className="sh-rest" disabled={!mayRest} onClick={longRest} title={mayRest ? tr(`Lange Rast (${longLabel})`, `Long rest (${longLabel})`) : tr("Rasten löst der Spielleiter aus", "The DM starts rests")}>{tr("☀ Lange Rast", "☀ Long rest")}</button>
            {c.level < 20 && cls
              ? <button className={`primary sh-lvl${levelBlocked ? " blocked" : ""}`} onClick={levelUp} aria-disabled={levelBlocked}
                  title={levelBlocked ? tr("Der DM gibt den Stufenaufstieg frei", "The DM unlocks the next level") : tr("Stufenaufstieg", "Level up")}>{tr("Aufsteigen", "Level up")}</button>
              : <span />}
            <div className="sh-menu-wrap">
              <button className="sh-more" aria-label={tr("Weitere Aktionen", "More actions")} aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>⋯</button>
              {menuOpen && (
                <>
                  <div className="sh-menu-backdrop" onClick={() => setMenuOpen(false)} />
                  <div className="sh-menu" role="menu">
                    {!isDemo && !isDm && !c.progression && <Link role="menuitem" className="btn" to={`/builder/${id}`}>{tr("Bearbeiten", "Edit")}</Link>}
                    {!isDemo && !isDm && !c.campaignId && (
                      <Link role="menuitem" className="btn" to={`/join?character=${encodeURIComponent(id)}`}>{tr("Zu Kampagne hinzufügen", "Add to campaign")}</Link>
                    )}
                    <button role="menuitem" onClick={() => { setMenuOpen(false); setTab("extras"); }}>{tr("Zustand & Verlauf", "Status & history")}</button>
                    {ownSheet && !!c.portraitRev && (
                      <button role="menuitem" disabled={portraitBusy} onClick={() => changePortrait(undefined, true)}>{tr("Porträt entfernen", "Remove portrait")}</button>
                    )}
                    {!isDemo && !isDm && <button role="menuitem" className="danger" onClick={remove}>{tr("Löschen", "Delete")}</button>}
                  </div>
                </>
              )}
            </div>
            {!isDemo && !isDm && !c.progression && (
              <Link className="btn sh-edit" to={`/builder/${id}`} aria-label={tr("Charakter bearbeiten", "Edit character")}>{tr("✎ Bearbeiten", "✎ Edit")}</Link>
            )}
            {c.progression && <small className="sh-rest-hint">{tr("Klassen änderst du beim Aufstieg. Der Einzelklassen-Editor ist für diesen Bogen gesperrt.", "Change classes when leveling up. The single-class editor is locked for this sheet.")}</small>}
            {!mayRest && <small className="sh-rest-hint">{tr("Rasten löst der Spielleiter aus", "The DM starts rests")}</small>}
          </div>
        )}
      </header>

      {showXp && (
        <div className="sh-xp">
          <span className="sh-label">{tr("XP", "XP")}</span>
          <span className="sh-xp-bar"><span style={{ width: `${xpPct}%` }} /></span>
          <span className="sh-xp-num">{xp.toLocaleString(formatLocale())}{c.level < 20 && ` / ${xpNext.toLocaleString(formatLocale())}`}</span>
          {canEdit && (
            <form className="sh-xp-add" onSubmit={(e) => { e.preventDefault(); const n = Math.floor(Number(xpAdd) || 0); if (n) patch({ xp: Math.max(0, xp + n) }); setXpAdd(""); }}>
              <input type="number" inputMode="numeric" value={xpAdd} placeholder={tr("+XP", "+XP")} aria-label={tr("XP hinzufügen", "Add XP")} onChange={(e) => setXpAdd(e.target.value)} />
            </form>
          )}
        </div>
      )}

      {dice && !!c.pendingHitDiceRecovery && <DiceRecovery key={id + JSON.stringify(dice.spent) + dice.recoverable}
        dice={dice} save={resolveDice} />}
      {canEdit && !isDm && c.pendingLevelUp && c.level < 20 && (
        <div className="sh-levelup-banner">
          <span><strong>{tr("Stufenaufstieg freigegeben!", "Level up unlocked!")}</strong> {tr("Der DM hat die Gruppe auf die nächste Stufe gebracht.", "The DM has advanced the party to the next level.")}</span>
          <button className="primary" onClick={levelUp}>{tr("Stufenaufstieg starten", "Start leveling up")}</button>
        </div>
      )}

      {canEditHunter && hunterMissing.length > 0 && (
        <div className="sh-banner">
          <span>{tr("Jäger: Auf diesem Bogen fehlen noch Unterklassen-Entscheidungen.", "Hunter: this sheet is missing subclass choices.")}</span>
          <button className="primary" onClick={() => { prepareHunterChoice(); setHunterDialog("repair"); }}>{tr("Jägeroptionen wählen", "Choose Hunter options")}</button>
        </div>
      )}
      {canEdit && terrains.length > 0 && ((c.className === "Druid" && !c.landTerrain) || hasRestChoice) && (
        <div className="sh-banner">
          <span>{hasRestChoice ? tr("Lange Rast beendet: Du kannst deinen Landtyp behalten oder wechseln.", "Long rest complete: keep or change your terrain.") : tr("Zirkel des Landes: Wähle dein Gelände für die Zirkelzauber.", "Circle of the Land: choose terrain for your Circle Spells.")}</span>
          <button className="primary" onClick={() => openLand("choice")}>{hasRestChoice ? tr("Landtyp nach Rast wählen", "Choose terrain after rest") : tr("Gelände wählen", "Choose terrain")}</button>
        </div>
      )}
      {canEdit && pGains.bonusCantrips > 0 && !c.landBonusCantrip && (
        <div className="sh-banner">
          <span>{tr("Zirkel des Landes: Dir steht ein zusätzlicher Druiden-Zaubertrick zu.", "Circle of the Land: you get an extra Druid cantrip.")}</span>
          <button className="primary" onClick={() => openLand("cantrip")}>{tr("Bonus-Zaubertrick wählen", "Choose bonus cantrip")}</button>
        </div>
      )}
      {canEdit && !c.subclass && classLevel >= subclassLevelFor(c.className, c.ruleset) && subclassOptions(c.className, imported, true, R.id).length > 0 && !pending && (
        <div className="sh-banner">
          <span>{tr("Ab Stufe", "At level")} {subclassLevelFor(c.className, c.ruleset)} {tr("hast du eine Unterklasse.", "you gain a subclass.")}</span>
          <button className="primary" onClick={() => setWizard({ mode: "subclass", expected: c, id, method: "average" })}>{tr("Unterklasse wählen", "Choose subclass")}</button>
        </div>
      )}

      {mayDetach && (
        <div className="sh-banner" role="status" data-testid="campaign-unavailable">
          <span>{tr("Kampagne nicht verfügbar. Prüfe deine Verbindung und lade den Bogen neu. Du kannst erst wieder Zauberplätze für Zauber ausgeben, wenn die Kampagne erreichbar ist oder du den Charakter von ihr löst.", "Campaign unavailable. Check your connection and reload the sheet. Casting with spell slots is paused until the campaign is available again or you detach the character.")}</span>
          <button data-testid="campaign-detach" disabled={detachBusy} onClick={() => void detachCampaign()}>{tr("Von Kampagne lösen", "Detach from campaign")}</button>
          {detachError && <p className="sh-error" role="alert" data-testid="campaign-detach-error">{detachError}</p>}
        </div>
      )}

      {pending && !isDm && (
        <div className="sh-banner pending">
          <span>{tr("⏳ Wartet auf Freigabe durch den DM:", "⏳ Awaiting DM approval:")} {labelKeys(Object.keys(pending.changes ?? {}))}</span>
          {canEdit && !isDemo && <button onClick={withdrawPending}>{tr("Antrag zurückziehen", "Withdraw request")}</button>}
        </div>
      )}

      {isDm && (
        <section className="card sh-dm">
          <h3>{tr("DM", "DM")}</h3>
          {pending ? (
            <div className="sh-dm-block">
              <h4 className="sh-sub">{tr("Änderungsantrag von", "Change request from")} {pending.byName || playerName || tr("Spieler", "Player")} · {new Date(pending.at).toLocaleString(formatLocale(), { dateStyle: "short", timeStyle: "short" })}</h4>
              <dl className="sh-dl sh-diff">
                {Object.entries(pending.changes ?? {}).map(([k, v]) => (
                  <div key={k}>
                    <dt>{labelKeys([k])}</dt>
                    <dd><span className="sh-old">{fmtVal((c as unknown as Record<string, unknown>)[k], k)}</span> → <strong>{fmtVal(v, k)}</strong></dd>
                  </div>
                ))}
              </dl>
              <div className="row">
                <button className="primary" onClick={approvePending}>{tr("Freigeben", "Approve")}</button>
                <button className="danger" onClick={rejectPending}>{tr("Ablehnen", "Reject")}</button>
              </div>
            </div>
          ) : <p className="muted">{tr("Kein offener Änderungsantrag.", "No pending change request.")}</p>}

          <div className="sh-dm-block">
            <div className="sh-dm-head">
              <h4 className="sh-sub">{tr("Würfe in dieser Kampagne", "Rolls in this campaign")}</h4>
              {dmRolls.some((r) => !r.reset) && (
                <button className="sh-mini" onClick={() => resetPlayerRolls(dmRolls.filter((r) => !r.reset && /^ab\d$/.test(r.key)))}>{tr("Attributswürfe zurücksetzen", "Reset ability rolls")}</button>
              )}
            </div>
            {dmRolls.length === 0 && <p className="muted">{tr("Noch keine gespeicherten Würfe.", "No saved rolls yet.")}</p>}
            {dmRolls.map((r) => (
              <div key={r.key} className="sh-roll-row">
                <span className="sh-roll-label">{rollLabelText(r.label || r.key, R.id)}</span>
                <span className="sh-roll-dice">
                  {r.dice.map((d, i) => <span key={i} className={`sh-roll-die ${i === r.drop ? "dropped" : ""}`}>{d}</span>)}
                </span>
                <strong>{r.reset ? "↺" : r.total}</strong>
                <small className="muted">
                  {fmtTime(r.at)}{r.resets ? tr(` · ${r.resets}× zurückgesetzt${r.resetAt ? ` (zuletzt ${fmtTime(r.resetAt)})` : ""}`, ` · Reset ${r.resets}×${r.resetAt ? ` (last ${fmtTime(r.resetAt)})` : ""}`) : ""}
                  {r.reset ? tr(" · darf neu würfeln", " · Can reroll") : ""}
                  {r.history?.length ? tr(` · früher: ${r.history.map((h) => h.total).join(", ")}`, ` · Previously: ${r.history.map((h) => h.total).join(", ")}`) : ""}
                </small>
                {!r.reset && <button className="sh-mini" onClick={() => resetPlayerRolls([r])} aria-label={tr(`${rollLabelText(r.label, R.id)} zurücksetzen`, `Reset ${rollLabelText(r.label, R.id)}`)}>↺</button>}
              </div>
            ))}
          </div>
        </section>
      )}

      {(isDm || ownSheet) && changeLog.length > 0 && (
        <details className="card sh-history">
          <summary>{tr("Änderungsverlauf (", "Change history (")}{changeLog.length})</summary>
          {changeLog.map((h) => (
            <div key={h.id} className="sh-log">
              <span className="muted">{h.at ? h.at.toDate().toLocaleString(formatLocale(), { dateStyle: "short", timeStyle: "short" }) : "…"}</span>
              <strong>{h.byName || (h.by === ownerUid ? tr("Spieler", "Player") : tr("DM", "DM"))}</strong>
              <span>{formatChange(h)}{h.pending ? " ⏳" : ""}</span>
            </div>
          ))}
        </details>
      )}

      <div className="sh-grid">
        <div className="sh-area-abil">{abilityBoxes}</div>
        <div className="sh-area-left">{savesSenses}{skillsBlock}</div>
        <div className="sh-area-mid">
          {combatStats}
          {desk && <section className="card sh-actions-card"><h3>{tr("Aktionen", "Actions")}</h3>{actionsPanel}</section>}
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
        <HitPointDialog key={channelId} current={c} rules={R} concentrationAuto={concentrationAuto} rollBenefits={traitOn ? "auto" : "manual"} close={() => setSheet("")}
          commit={async (expected, action, options) => {
            if (!isDemo && !ownerUid) throw new Error(tr("Charakter noch nicht geladen.", "Character not loaded yet."));
            const result = isDemo ? resolveHpChange(c, R, action, options)
              : await claimHpChange(characterRef(ownerUid!, id), expected, R, action, options);
            if (isDemo) patch(result.patch);
            const { check, roll, relentless } = result;
            if (result.concentrationResult) {
              showToast({
                label: result.concentrationResult === "success" ? notice("Konzentration gehalten", "Concentration maintained")
                  : notice("Konzentration verloren", "Concentration lost"),
                detail: result.endurance ? joinCopy(noticeRule(RELENTLESS_ENDURANCE_KEY), notice("1 TP · Verbraucht bis zur langen Rast", "1 HP · Expended until your long rest"))
                  : notice("Manuell entschieden", "Resolved manually"),
              });
            } else if (result.endurance && !roll) {
              showToast({ label: noticeRule(RELENTLESS_ENDURANCE_KEY), detail: notice("1 TP statt 0 · Verbraucht bis zur langen Rast", "1 HP instead of 0 · Expended until your long rest") });
            }
            if (roll) {
              let label: string;
              if (relentless) {
                label = "Relentless Rage · SG " + relentless.dc + " · " + result.patch.currentHp + " HP";
              } else if (check?.kind === "save") {
                const outcome = roll.total >= check.dc ? "gehalten" : "verloren";
                label = ("Konzentration " + outcome + " · SG " + check.dc + " · " + check.spell).slice(0, 120);
              } else return;
              announce(roll, label, "save", "localOnly" in result && result.localOnly === true);
              rollToast({ label, rollTitle: true, total: roll.total, detail: joinCopy(notice("KON", "CON"), roll.expression, roll.rolls.map(d => d.value).join(", ")) });
            }
          }} />
      )}

      {sheet === "short" && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => !shortRestBusy && !hunterBusy && !manualBusy && setSheet("")}>
          <div className="sh-sheet tall" role="dialog" aria-label={tr("Kurze Rast", "Short rest")} onClick={(e) => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>{tr("Kurze Rast ·", "Short rest ·")} {shortLabel}</h3><button className="sh-x" aria-label={tr("Schließen", "Close")} disabled={shortRestBusy || hunterBusy} onClick={() => setSheet("")}>×</button></div>
            <div className="sh-sheet-hp"><strong>{c.currentHp}</strong> / {effectiveMaxHp} {tr("TP", "HP")}</div>
            {fatigueAfterShort !== undefined && resourcesAuto && <p className="sh-center-text">{tr("Unermüdlichkeit · Erschöpfung:", "Tireless · Exhaustion:")} {exhaustion} → {fatigueAfterShort}</p>}
            <p className="muted sh-center-text">{tr("Verbleibende Trefferwürfel:", "Hit Dice left:")} <strong>{diceLabel ?? `${c.level - hitDiceUsed}/${c.level} · d${hitDie}`}</strong> {tr("(KON", "(CON")} {fmtMod(mod(abil.con))})</p>
            {dice && !!c.pendingHitDiceRecovery ? <p>{tr("Wähle zuerst im Charakterbogen aus, welche Trefferwürfel zurückkehren.", "First choose which Hit Dice to recover on your character sheet.")}</p>
              : Object.entries(dice?.pools ?? { [hitDie]: c.level }).map(([size, total]) =>
                <button key={size} onClick={() => spendHitDie(Number(size))}
                  disabled={shortRestBusy || hunterBusy || !mayRest || (dice?.spent[Number(size)] ?? hitDiceUsed) >= total || c.currentHp >= effectiveMaxHp}>
                  {tr("Trefferwürfel würfeln (1d", "Roll Hit Die (1d")}{size}{fmtMod(mod(abil.con))})</button>)}
            {recoveryChoices.map(({ title, counter, budget, options, selected, update, cost, daily }) => budget > 0 && (
              <fieldset key={counter} className="sh-recovery" disabled={shortRestBusy || hunterBusy || hunterChanged || !mayRest}>
                <legend>{rule(title)} {tr("· Zauberplätze", "· Spell slots")}</legend>
                {usesUsed[counter]
                  ? <small className="muted">{daily ? tr("Heute verbraucht. Am nächsten Spieltag unter Aktionen zurücksetzen.", "Expended today. Reset under Actions on the next game day.") : tr("Verbraucht bis zur nächsten langen Rast.", "Expended until your next long rest.")}</small>
                  : !options.length ? <small className="muted">{tr("Keine passenden Zauberplätze verbraucht.", "No eligible expended spell slots.")}</small>
                  : <>
                    <small className="muted" aria-live="polite">{tr("Gewählte Zauberplatzgrade:", "Selected slot levels:")} {cost}/{budget} · {daily ? tr("1× pro Tag", "Once per day") : tr("1× pro langer Rast", "Once per long rest")}</small>
                    {options.map(({ key, spellLevel, used }) => (
                      <label key={key}>{tr("Grad", "Level")} {spellLevel} ({used} {tr("verbraucht)", "expended)")}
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
              <legend>{tr("Zaubereiauffrischung", "Sorcerous Restoration")}</legend>
              {restoration.used ? <small className="muted">{tr("Verbraucht bis zur nächsten langen Rast.", "Expended until your next long rest.")}</small>
                : !restoration.max ? <small className="muted">{tr("Keine Zaubereipunkte verbraucht.", "No Sorcery Points expended.")}</small>
                : <>
                  <small className="muted">{restoration.spent} {tr("verbraucht · 1× pro langer Rast", "expended · Once per long rest")}</small>
                  <label>{tr("Zaubereipunkte zurückgewinnen", "Recover Sorcery Points")}
                    <select value={restorePoints} onChange={e => setRestorePoints(Number(e.target.value))}>
                      {Array.from({ length: restoration.max + 1 }, (_, n) =>
                        <option key={n} value={n}>{n === 0 ? tr("0 – Aufheben", "0 – Save for later") : n}</option>)}
                    </select>
                  </label>
                </>}
            </fieldset>}
            {recoveryProblem && <div>
              <p role="alert">{recoveryProblem}</p>
              <button disabled={shortRestBusy} onClick={resetRecovery}>{restorePoints ? tr("Erholung zurücksetzen", "Reset recovery") : tr("Zauberplatzauswahl zurücksetzen", "Reset slot selection")}</button>
            </div>}
            {hunterCanSwap && hasRecoveryOptions && <p className="muted">
              {tr("Für einen Wechsel der Jägeroptionen müssen alle Erholungswerte auf 0 stehen.", "Set all recovery values to 0 to change Hunter options.")}
            </p>}
            {hunterCanSwap && <fieldset className="sh-hunter-options" disabled={hunterBusy || shortRestBusy || recovering || !mayRest}>
              <legend>{tr("Jäger · Optionen behalten oder wechseln", "Hunter · Keep or change options")}</legend>
              <HunterChoice groups={hunterOptions} value={hunterDraft} edition={R.id} onChange={setHunterDraft} />
            </fieldset>}
            {hunterChanged && hasRecoveryOptions && <button disabled={hunterBusy}
              onClick={() => setHunterDraft(ranger?.hunterChoices ?? {})}>{tr("Jägerauswahl zurücksetzen", "Reset Hunter choices")}</button>}
            {hunterIncomplete && <p role="alert">{tr("Bitte wähle alle verfügbaren Jägeroptionen.", "Choose all available Hunter options.")}</p>}
            {(hunterCanSwap && hunterError) && <p role="alert">{hunterError}</p>}
            {shortRestError && <p role="alert">{shortRestError}</p>}
            {!mayRest && <p role="alert">{tr("Rasten löst der Spielleiter aus.", "The DM starts rests.")}</p>}
            {resourcesAuto ? <>
              <button className="primary" disabled={!mayRest || shortRestBusy || hunterBusy || hunterIncomplete || (hunterChanged && recovering) || !!recoveryProblem}
                onClick={finishShortRest}>{tr("Rast beenden", "Finish rest")}</button>
              <small className="muted">{hasPact(c) ? tr("Paktplätze und ", "Pact Slots and ") : ""}{tr("Fähigkeiten werden gemäß ihrer Rastregel erneuert.", "features refresh according to their rest rules.")}</small>
            </> : <>
              {recovering && <button disabled={!mayRest || shortRestBusy || hunterBusy || hunterChanged || !!recoveryProblem}
                onClick={finishShortRest}>{tr("Nur die gewählte Erholung beanspruchen", "Claim only the chosen recovery")}</button>}
              {hunterChanged && !recovering && <button disabled={!mayRest || shortRestBusy || hunterBusy || hunterIncomplete}
                onClick={() => void finishHunterChoice("short")}>{tr("Nur Jägeroptionen speichern", "Save only Hunter options")}</button>}
              <ManualRestChecklist items={manualShortItems} chosen={manualChosen} onChange={setManualChosen}
                disabled={!mayRest || manualBusy || shortRestBusy || hunterBusy} loaded={resourcesLoaded} counterName={restCounterName} />
              {manualError && <p role="alert">{manualError}</p>}
              <button className="primary" data-testid="manual-rest-apply" disabled={!mayRest || manualBusy || shortRestBusy || hunterBusy || !manualChosen.length}
                onClick={() => void applyManualRest("short", manualShortItems)}>{tr("Ausgewählte übernehmen", "Apply selected")}</button>
            </>}
          </div>
        </div>
      )}

      {manualLong && canEdit && !resourcesAuto && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!manualBusy) setManualLong(false); }}>
          <div className="sh-sheet tall" role="dialog" aria-modal="true" aria-label={tr("Manuelle lange Rast", "Manual long rest")} data-testid="manual-long-rest"
            onClick={e => e.stopPropagation()} onKeyDown={e => { if (e.key === "Escape" && !manualBusy) setManualLong(false); }}>
            <div className="sh-sheet-head"><h3>{tr("Lange Rast ·", "Long rest ·")} {longLabel}</h3>
              <button className="sh-x" aria-label={tr("Schließen", "Close")} autoFocus disabled={manualBusy} onClick={() => setManualLong(false)}>×</button></div>
            <ManualRestChecklist items={manualLongItems} chosen={manualChosen} onChange={setManualChosen}
              disabled={!mayRest || manualBusy} loaded={resourcesLoaded} counterName={restCounterName} />
            {wizardRestChoices(c) && <div>
              <small className="muted">{tr("Magier: Ein Zaubertrick-Tausch wird nur zusammen mit der vollständigen langen Rast gespeichert.", "Wizard: a cantrip swap is saved only together with the complete long rest.")}</small>
              <button disabled={!mayRest || manualBusy} onClick={() => { setManualLong(false); openWizardRest(); }}>{tr("Zaubertrick tauschen …", "Swap a cantrip …")}</button>
            </div>}
            {altLabel && <div>
              <small className="muted">{!hunterCanSwap
                ? tr("Wird nur zusammen mit der vollständigen langen Rast gespeichert.", "Saved only together with the complete long rest.")
                : tr("Speichert nur die gewählte Fähigkeit, keine Erholung.", "Saves only the chosen feature, no recovery.")}</small>
              <button disabled={!mayRest || manualBusy} onClick={() => { setManualLong(false); openRestAlternative(); }}>{altLabel} …</button>
            </div>}
            {canChooseLand && <div>
              <small className="muted">{tr("Zirkel des Landes: Ein Geländewechsel wird nur mit der vollständigen langen Rast gespeichert.",
                "Circle of the Land: changing terrain requires the complete long rest.")}</small>
              <button disabled={!mayRest || manualBusy} onClick={() => { setManualLong(false); openLand("rest"); }}>
                {tr("Gelände wechseln …", "Change terrain …")}
              </button>
            </div>}
            {manualError && <p role="alert">{manualError}</p>}
            {!mayRest && <p role="alert">{tr("Rasten löst der Spielleiter aus.", "The DM starts rests.")}</p>}
            <button className="primary" data-testid="manual-rest-apply" disabled={!mayRest || manualBusy || !manualChosen.length}
              onClick={() => void applyManualRest("long", manualLongItems)}>{tr("Ausgewählte übernehmen", "Apply selected")}</button>
          </div>
        </div>
      )}

      {sheet === "manage" && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => closeManage()}>
          <div className="sh-sheet tall" role="dialog" aria-label={tr("Zauber verwalten", "Manage spells")} onClick={(e) => e.stopPropagation()}>
            <div className="sh-sheet-head">
              <h3>{lvlDraft ? tr(`Aufstieg auf Stufe ${pLevel}: Zauber`, `Level up to ${pLevel}: Spells`) : tr("Zauber verwalten", "Manage spells")}</h3>
              <button className="sh-x" aria-label={tr("Schließen", "Close")} onClick={() => closeManage()}>×</button>
            </div>
            {lvlDraft && (
              <div className="sh-lvl-draft">
                <span>{tr("Wähle die neuen Zauber für Stufe", "Choose new spells for level")} {pLevel}{tr(". Erst mit „Aufstieg abschließen“ wird alles gespeichert.", ". Nothing is saved until you select “Finish level up”.")}</span>
                <button className="primary" disabled={!!pSecrets?.problem} onClick={finishLevelUp}>{tr("Aufstieg abschließen", "Finish level up")}</button>
              </div>
            )}
            {spellsLocked && (
              <p className="sh-lock-hint">{tr("🔒 In dieser Kampagne änderst du Zauber beim Aufstieg", "🔒 In this campaign, you can change spells when leveling up")}{!c.progression && tr(" oder per Antrag an den DM (Bearbeiten)", " or by submitting a request to the DM (Edit)")}.
                {isWizard ? tr(" Vorbereiten geht jederzeit.", " You can prepare spells at any time.") : ""}</p>
            )}
            <div className="sh-limits">
              {pCantripMax > 0 && <span className={pCantripCount > pCantripMax ? "over" : ""}>{tr("Zaubertricks", "Cantrips")} {pCantripCount}/{pCantripMax}</span>}
              {isWizard && <span className={pBookCount > pBookMax ? "over" : ""}>{tr("Zauberbuch", "Spellbook")} {pBookCount}/{pBookMax}</span>}
              <span className={pLeveledCount > pPrepMax ? "over" : ""}>{spellCountLabel} {pLeveledCount}/{pPrepMax}</span>
              <span>{tr("bis Grad", "up to level")} {pMaxSpellLevel}</span>
            </div>
            {pSecrets && <p className="muted" data-testid="bard-secrets"><strong>{tr("Magische Geheimnisse:", "Magical Secrets:")}</strong> {pSecrets.hint}</p>}
            {pSecrets?.problem && <p className="sh-error" role="alert">{pSecrets.problem}</p>}
            {pGains.prepared.size > 0 && <p className="muted">{tr("Immer vorbereitet (zählt nicht zum Limit):", "Always prepared (doesn’t count toward the limit):")} {[...pGains.prepared].map(spellLabel).join(", ")}.</p>}
            {pSpells.some(n => pGains.temporary.has(n)) && <p className="muted">{tr("Bei doppelt gewählten Zirkelzaubern kannst du den normalen Platz freigeben. Solange das Land aktiv ist, bleiben sie vorbereitet.", "If you also chose a Circle Spell normally, you can free up that choice. It stays prepared while its terrain is active.")}</p>}
            {savantSpells.length > 0 && <p className="muted">{tr("Gelehrter der Hervorrufungsmagie: Zusätzliche Zauberbucheinträge; Vorbereitung zählt zum normalen Limit.", "Evocation Savant: extra spellbook entries. Preparing them counts toward the normal limit.")}</p>}
            <input value={search} placeholder={tr("Zauber suchen", "Search spells")} aria-label={tr("Zauber suchen", "Search spells")} onChange={(e) => setSearch(e.target.value)} />
            <div className="sh-picker">
              {pickLevels.map((l) => {
                const list = pickable.filter((s) => s.level === l && (!q || s.name.toLowerCase().includes(q) || spellLabel(s.name).toLowerCase().includes(q))).sort((a, b) => spellLabel(a.name).localeCompare(spellLabel(b.name), formatLocale()));
                if (!list.length) return null;
                return (
                  <div key={l}>
                    <h4 className="sh-sub">{l === 0 ? tr("Zaubertricks", "Cantrips") : tr(`Grad ${l}`, `Level ${l}`)}</h4>
                    {list.map((s) => {
                      const copy = spellText(s, R.id);
                      const isSavant = savantSpells.includes(s.name);
                      const has = isSavant || pSpells.includes(s.name);
                      const full = spellPickFull(s.name, l);
                      return (
                        <div key={s.name} className="sh-pick">
                          <label className="sh-pick-main">
                            <input type="checkbox" checked={has} disabled={isSavant || spellsLocked || (!has && full)} onChange={() => togglePick(s.name, l)} />
                            <span>{copy.name}{s.concentration && <span className="sh-badge">{tr("K", "C")}</span>}{s.ritual && <span className="sh-badge r">{tr("R", "R")}</span>}
                              <small>{copy.school} · {copy.castingTime}{isSavant && tr(" · Gelehrter der Hervorrufungsmagie", " · Evocation Savant")}{pGains.temporary.has(s.name) && tr(" · auch durch aktives Land vorbereitet", " · Also prepared by your current terrain")}</small></span>
                          </label>
                          {isWizard && l > 0 && has && (
                            <button className={`sh-toggle sm ${pPrepared.includes(s.name) ? "on" : ""}`}
                              disabled={!pPrepared.includes(s.name) && pLeveledCount >= pPrepMax} onClick={() => togglePrepared(s.name)}>
                              {pPrepared.includes(s.name) ? tr("Vorbereitet", "Prepared") : tr("Vorbereiten", "Prepare")}
                            </button>
                          )}
                          <button className="sh-x" aria-label={tr(`${copy.name} Details`, `${copy.name} details`)} onClick={() => { setDetailSource("class"); setDetail(s.name); }}>ⓘ</button>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
              {hbSpells.length > 0 && (
                <div>
                  <h4 className="sh-sub">{tr("Homebrew (von der Kampagne erlaubt)", "Homebrew (allowed in this campaign)")}</h4>
                  {hbSpells.filter((e) => !q || e.name.toLowerCase().includes(q)).map((e) => (
                    <div key={e.name} className="sh-pick">
                      <label className="sh-pick-main">
                        <input type="checkbox" checked={pSpells.includes(e.name)} disabled={spellsLocked || (!pSpells.includes(e.name) && spellPickFull(e.name, e.level))} onChange={() => togglePick(e.name, e.level)} />
                        <span>{e.name}<span className="sh-badge hb">{tr("HB", "HB")}</span><small>{tr("Grad", "Level")} {e.level ?? "?"} · {e.source}</small></span>
                      </label>
                    </div>
                  ))}
                </div>
              )}
              {personalSpells.length > 0 && <div>
                <h4 className="sh-sub">{tr("Eigene Zauber", "Personal spells")}</h4>
                {personalSpells.filter(s => !q || s.toLocaleLowerCase(getLocale()).includes(q)).map(s => (
                  <div key={s} className="sh-pick">
                    <span className="sh-pick-main">{s}</span>
                    {isWizard && leveled(s) && <button className={`sh-toggle sm ${pPrepared.includes(s) ? "on" : ""}`}
                      disabled={!pPrepared.includes(s) && pLeveledCount >= pPrepMax} onClick={() => togglePrepared(s)}>
                      {pPrepared.includes(s) ? tr("Vorbereitet", "Prepared") : tr("Vorbereiten", "Prepare")}
                    </button>}
                    <button className="sh-mini" disabled={spellsLocked} onClick={() => togglePick(s, levelOf(s))}>{tr("Entfernen", "Remove")}</button>
                  </div>
                ))}
              </div>}
              {unavailableSpells.length > 0 && (
                <div>
                  <h4 className="sh-sub">{mayEditCards ? tr("Ohne Zauberdaten", "Missing spell data") : tr("Nicht mehr erlaubt", "No longer allowed")}</h4>
                  {unavailableSpells.map((s) => (
                    <div key={s} className="sh-pick">
                      <span className="sh-pick-main">{spellLabel(s)}</span>
                      <button className="sh-mini" disabled={spellsLocked} onClick={() => togglePick(s, levelOf(s))}>{tr("Entfernen", "Remove")}</button>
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
            if (!current) throw new Error(tr("Charakter nicht gefunden.", "Character not found."));
            const { track, expected } = prepDraft;
            const update = track === "Wizard"
              ? { "progression.secondary.Wizard.preparedSpells": checkedPreparation(R, current, expected, picks) }
              : { [`progression.secondary.${track}.spells`]: checkedDivinePreparation(R, current, expected, track, picks) };
            tx.update(target, { ...update, updatedAt: Date.now() });
          });
          showToast({ label: noticeRule(prepDraft.track), detail: notice("Vorbereitung gespeichert", "Preparation saved") });
        }} />}

      {wizardRest && <WizardRest expected={wizardRest} description={fullRestText} mayRest={mayRest}
        alternative={restAlternative} onClose={() => setWizardRest(undefined)}
        onSave={async (from, to) => {
          await saveRest(current => ({
            ...longRestPatch(current),
            ...(from && wizardRestPatch(current, wizardRest, from, to)),
          }), fullRestShown.current);
          restToast();
        }} />}

      {hunterDialog && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!hunterBusy) setHunterDialog(undefined); }}>
          <div className="sh-sheet" role="dialog" aria-modal="true" aria-labelledby="hunter-dialog-title" onClick={e => e.stopPropagation()}
            onKeyDown={e => { if (e.key === "Escape" && !hunterBusy) setHunterDialog(undefined); }}>
            <div className="sh-sheet-head"><h3 id="hunter-dialog-title">{hunterDialog === "long" ? tr("Lange Rast · Jäger", "Long rest · Hunter") : tr("Jägeroptionen", "Hunter options")}</h3>
              <button className="sh-x" aria-label={tr("Schließen", "Close")} autoFocus disabled={hunterBusy} onClick={() => setHunterDialog(undefined)}>×</button></div>
            {hunterDialog === "long" && <p className="muted">{resourcesAuto ? restText : tr("Manuelle Erholung: Gespeichert wird nur deine Jäger-Auswahl, keine Erholung. Danach wählst du die Erholung selbst aus.", "Manual recovery: only your Hunter choice is saved, no recovery. Afterwards you choose the recovery yourself.")} {tr("Du kannst deine Jägeroptionen behalten oder wechseln.", "Keep or change your Hunter options.")}</p>}
            <fieldset className="sh-hunter-options" disabled={hunterBusy || (hunterDialog === "long" && !mayRest)}>
              <legend>{hunterDialog === "long" ? tr("Jäger · Optionen behalten oder wechseln", "Hunter · Keep or change options") : tr("Fehlende Optionen wählen", "Choose missing options")}</legend>
              <HunterChoice groups={hunterDialog === "long" ? hunterOptions : hunterMissing} value={hunterDraft} edition={R.id} onChange={setHunterDraft} />
            </fieldset>
            {hunterDialog === "long" && canChooseLand && resourcesAuto && <button disabled={hunterBusy || !mayRest}
              onClick={() => { setHunterDialog(undefined); openLand("rest"); }}>{tr("Stattdessen: Zirkel des Landes", "Instead: Circle of the Land")}</button>}
            {hunterIncomplete && <p role="alert">{tr("Bitte wähle alle verfügbaren Jägeroptionen.", "Choose all available Hunter options.")}</p>}
            {hunterError && <p role="alert">{hunterError}</p>}
            <button className="primary" disabled={hunterBusy || (hunterDialog === "long" ? !mayRest || hunterIncomplete
              : hunterMissing.some(group => !hunterPick(group, hunterDraft)))} onClick={() => void finishHunterChoice(hunterDialog)}>
              {hunterDialog !== "long" ? tr("Auswahl speichern", "Save choices")
                : resourcesAuto ? tr("Lange Rast abschließen", "Finish long rest") : tr("Nur Jägeroptionen speichern", "Save only Hunter options")}
            </button>
          </div>
        </div>
      )}

      {masteryDialog && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!masteryBusy) setMasteryDialog(undefined); }}>
          <div className="sh-sheet tall" role="dialog" aria-modal="true" aria-labelledby="mastery-dialog-title" onClick={e => e.stopPropagation()}
            onKeyDown={e => { if (e.key === "Escape" && !masteryBusy) setMasteryDialog(undefined); }}>
            <div className="sh-sheet-head"><h3 id="mastery-dialog-title">{masteryDialog === "rest" ? tr("Lange Rast · Waffenbeherrschung", "Long rest · Weapon Mastery") : rule("Weapon Mastery")}</h3>
              <button className="sh-x" aria-label={tr("Schließen", "Close")} autoFocus disabled={masteryBusy} onClick={() => setMasteryDialog(undefined)}>×</button></div>
            {masteryDialog === "rest" ? <>
              <p className="muted">{fullRestText} {tr("Du kannst deine Auswahl für jede Klasse einzeln ändern oder alles behalten.", "Change each class separately or keep all your choices.")}</p>
              {restTracks.map(({ className, original }, index) => (
                <details key={className} className="wm-track" data-testid={`mastery-track-${className}`} open={index === 0}>
                  <summary>{rule(className)} · {masteryDraft[className].length}/{original.length}</summary>
                  <WeaponMasteryChoice className={className} count={original.length} value={masteryDraft[className]}
                    onChange={next => setMasteryDraft(prev => ({ ...prev, [className]: next }))}
                    highlight={carriedWeapons} disabled={masteryBusy} original={original}
                    swapLimit={masterySwapLimit(className, original.length)} />
                </details>
              ))}
            </> : <WeaponMasteryChoice className={c.className} count={masteryMax} value={fillDraft}
              onChange={next => setMasteryDraft({ [c.className]: next })} fixed={masteries}
              highlight={carriedWeapons} disabled={masteryBusy} />}
            {repeatedMastery && <p className="sh-error" role="alert">{tr("Diese Wahl hast du bereits in einer anderen Klasse. Wähle eine andere Waffenart.", "Another class already has this choice. Choose a different weapon type.")}</p>}
            {masteryError && <p className="sh-error" role="alert">{masteryError}</p>}
            <button className="primary" disabled={masteryBusy || repeatedMastery || incompleteMastery || (masteryDialog === "rest" && !mayRest)} onClick={() => void commitMastery()}>
              {masteryDialog === "rest" ? tr("Lange Rast abschließen", "Finish long rest") : tr("Auswahl speichern", "Save choices")}
            </button>
          </div>
        </div>
      )}

      {landDialog && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!landBusy) setLandDialog(undefined); }}>
          <div className="sh-sheet" role="dialog" aria-modal="true" aria-labelledby="land-dialog-title" onClick={e => e.stopPropagation()}
            onKeyDown={e => { if (e.key === "Escape" && !landBusy) setLandDialog(undefined); }}>
            <div className="sh-sheet-head"><h3 id="land-dialog-title">{landDialog === "rest" ? tr("Lange Rast", "Long rest") : rule("Circle of the Land")}</h3>
              <button className="sh-x" aria-label={tr("Schließen", "Close")} autoFocus disabled={landBusy} onClick={() => setLandDialog(undefined)}>×</button></div>
            {landDialog === "rest" && <p className="muted">{fullRestText}</p>}
            {landDialog === "cantrip"
              ? <LandCantripChoice options={landCantripChoices(c.spells ?? [], cantripMax)} value={cantripPick} onChange={setCantripPick} />
              : <>
                {terrainSource.className !== c.className && <p className="muted">{tr("Druide", "Druid")} {terrainSource.level} {tr("· Zirkel des Landes", "· Circle of the Land")}</p>}
                <TerrainChoice options={terrains} value={terrainPick} onChange={setTerrainPick} edition={R.id}
                  level={terrainSource.level} disabled={landBusy} />
              </>}
            {landError && <p className="sh-error" role="alert">{landError}</p>}
            <button className="primary" disabled={landBusy || (landDialog === "rest" && (!mayRest || !canChooseLand))
              || (landDialog === "cantrip" ? !cantripPick : !terrainPick)} onClick={() => void commitLand()}>
              {landDialog === "rest" ? tr("Lange Rast abschließen", "Finish long rest") : tr("Auswahl speichern", "Save choices")}
            </button>
          </div>
        </div>
      )}

      {reroll && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!recoveryBusy.current) setSaveFor(undefined); }}>
          <div className="sh-sheet tall sh-inspiration" role="dialog" aria-label={tr("Unbeugsamkeit", "Indomitable")} onClick={e => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>{tr("Unbeugsamkeit", "Indomitable")}</h3>
              <button className="sh-x" aria-label={tr("Schließen", "Close")} disabled={claimingRecovery} onClick={() => setSaveFor(undefined)}>×</button>
            </div>
            <p>{tr("Kämpfer", "Fighter")} {reroll.level} · <strong>{reroll.max - reroll.used}/{reroll.max} {tr("übrig", "remaining")}</strong></p>
            <p>{tr("Wähle den misslungenen Rettungswurf. Das neue Ergebnis zählt, auch wenn es niedriger ist.", "Choose the failed saving throw. You must use the new result, even if it’s lower.")}</p>
            {!!reroll.bonus && <p>{tr("Kämpferbonus +", "Fighter bonus +")}{reroll.bonus} {tr("bereits eingerechnet.", "already included.")}</p>}
            {saveEffect.notes.length > 0 && <p className="muted">{saveEffect.notes.join(" · ")}</p>}
            <div className="sh-slotpick sh-reroll">
              {ABILITIES.map(a => <button key={a} aria-label={tr("Unbeugsamkeit ", "Indomitable ") + rule(ABBR[a])}
                disabled={claimingRecovery || !!castError || reroll.used >= reroll.max}
                onClick={() => void performFighterAction(a)}>
                {rule(ABBR[a])} <strong>{fmtMod(saveBonus(a) + reroll.bonus + saveEffect.bonus)}</strong>
              </button>)}
            </div>
            {cunning(true)}
            {castError && <p className="sh-error" role="alert">{castError} {tr("Öffne Unbeugsamkeit erneut.", "Reopen Indomitable.")}</p>}
          </div>
        </div>
      )}

      {mind?.mind && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!recoveryBusy.current) setMindFor(undefined); }}>
          <div className="sh-sheet tall sh-inspiration" role="dialog" aria-label={tr("Taktisches Verständnis", "Tactical Mind")} onClick={e => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>{tr("Taktisches Verständnis", "Tactical Mind")}</h3>
              <button className="sh-x" aria-label={tr("Schließen", "Close")} disabled={claimingRecovery} onClick={() => setMindFor(undefined)}>×</button>
            </div>
            <p>{tr("Kämpfer", "Fighter")} {mind.level} {tr("· Durchschnaufen:", "· Second Wind:")} <strong>{mind.max - mind.used}/{mind.max} {tr("übrig", "remaining")}</strong></p>
            <p>{tr("Addiere 1d10 zum misslungenen Attributswurf. Taktisches Verständnis gewährt weder TP noch Bewegung.", "Add 1d10 to the failed ability check. Tactical Mind grants neither HP nor movement.")}</p>
            <label className="sh-hands-number">{tr("Fehlende Punkte", "Points needed")}
              <input type="number" inputMode="numeric" min={1} step={1} placeholder="?" value={mindGap}
                disabled={claimingRecovery} onChange={e => setMindGap(e.currentTarget.value)} />
            </label>
            <p className={invalidMind ? "sh-error" : "muted"}>{invalidMind ? tr("Gib eine ganze Zahl ab 1 ein.", "Enter a whole number of 1 or more.")
              : mindNeeded === undefined ? tr("Unbekannt? Leer lassen und bei Misserfolg die Nutzung selbst am Zähler zurückgeben.", "Unsure? Leave blank and manually refund the use if you fail.")
              : tr("Bleibt der Wurf erfolglos, behältst du die Nutzung automatisch.", "If the check still fails, you automatically keep the use.")}</p>
            {castError && <p className="sh-error" role="alert">{castError} {tr("Öffne Taktisches Verständnis erneut.", "Reopen Tactical Mind.")}</p>}
            <button disabled={claimingRecovery || !!castError || invalidMind || mind.used >= mind.max}
              onClick={() => void applyWind(false)}>{tr("Taktisches Verständnis würfeln", "Roll Tactical Mind")}</button>
          </div>
        </div>
      )}
      {openingForm && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!recoveryBusy.current) setFormFor(undefined); }}>
          <div className="sh-sheet tall sh-inspiration" role="dialog" aria-label={rule(LARGE_FORM)} onClick={e => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>{tr("Große Gestalt", "Large Form")}</h3></div>
            <p>{tr("Als Bonusaktion wirst du groß. Du erhältst", "As a bonus action, you become Large. You gain")} <strong>{tr("+10 ft Bewegungsrate", "+10 ft Speed")}</strong> {tr("und Vorteil auf Stärkeproben.", "and advantage on Strength checks.")}</p>
            <p>{tr("Nach 10 Spielminuten oder früher ohne Aktion beenden. Erst nach langer Rast wieder verfügbar.", "End after 10 in-game minutes or earlier without an action. Available again after a long rest.")}</p>
            <label className="sh-hp-critical">
              <input type="checkbox" checked={openingForm.room} disabled={claimingRecovery || !!castError}
                onChange={e => setFormFor({ ...openingForm, room: e.target.checked })} />
              {tr("Genug Platz für die Größenkategorie Groß", "Enough room to become Large")}
            </label>
            {castError && <p className="sh-error" role="alert">{castError}</p>}
            <div className="sh-sheet-btns">
              <button disabled={claimingRecovery} onClick={() => setFormFor(undefined)}>{tr("Abbrechen", "Cancel")}</button>
              <button className="primary" disabled={!openingForm.room || claimingRecovery || !!castError}
                onClick={() => void changeForm(true)}>{tr("Verwandeln", "Transform")}</button>
            </div>
          </div>
        </div>
      )}
      {openingBreath && canEdit && <BreathDialog pool={openingBreath} busy={claimingRecovery} error={castError}
        close={() => { if (!recoveryBusy.current) setBreathFor(undefined); }} onRoll={shape => void applyBreath(shape)} />}
      {boon && giantFor && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!recoveryBusy.current) setGiantFor(undefined); }}>
          <div className="sh-sheet tall sh-inspiration" role="dialog" aria-label={rule(GIANT_KEY)} onClick={e => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>{rule(boon.choice.name)}</h3></div>
            <p>{boon.choice.detail}</p>
            {giantHit && <label className="sh-hp-critical">
              <input type="checkbox" checked={giantFor.critical} disabled={claimingRecovery || !!castError}
                onChange={e => setGiantFor({ ...giantFor, critical: e.target.checked })} />
              {tr("Kritischer Treffer", "Critical hit")}
            </label>}
            {giantDice && <p>{tr("Wurf:", "Roll:")} <strong>{giantDice}</strong></p>}
            <p>{boon.choice.id === "Stone" ? tr("Reduktion vor der Schadenseingabe abziehen.", "Subtract the reduction before entering damage.") : tr("Effekt am Tisch anwenden.", "Apply the effect at the table.")}</p>
            <p>{tr("Übrig:", "Remaining:")} {boon.max - boon.used} {tr("von", "of")} {boon.max} {tr("· Zurück nach langer Rast", "· Restored after a long rest")}</p>
            {castError && <p className="sh-error" role="alert">{castError}</p>}
            <div className="sh-sheet-btns">
              <button disabled={claimingRecovery} onClick={() => setGiantFor(undefined)}>{tr("Abbrechen", "Cancel")}</button>
              <button className="primary" disabled={claimingRecovery || !!castError} onClick={() => void applyGiant()}>{tr("Einsetzen", "Use")}</button>
            </div>
          </div>
        </div>
      )}

      {rushSource && openingRush && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!recoveryBusy.current) setRushFor(undefined); }}>
          {/* Renders in the live mode: a switch to manual mid-dialog leaves only the spend; the Dash stays. */}
          <div className="sh-sheet tall sh-inspiration" role="dialog" aria-label={rule(ADRENALINE_KEY)} data-temporary-hp={tempHpMode}
            onClick={e => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>{rule(ADRENALINE_KEY)}</h3></div>
            <p>{tr("Spurt als Bonusaktion ·", "Dash as a bonus action ·")} <strong>+{dash} {tr("ft", "ft")}</strong> {tr("in diesem Zug. Bewegung am Tisch ausführen.", "this turn. Move at the table.")}</p>
            <div className="sh-sheet-hp"><strong>{openingRush.max}</strong> {tr("temporäre TP", "temporary HP")}</div>
            {!!rushSource.tempHp && tempHpAuto && <p>{tr("Du hast bereits", "You already have")} {rushSource.tempHp} {tr("temporäre TP. Die Werte werden nicht addiert. Auch wenn du die bisherigen TP behältst, verbrauchst du eine Nutzung.", "temporary HP. The amounts don’t stack. Even if you keep your current temporary HP, you expend a use.")}</p>}
            {tempHpLoaded && !tempHpAuto && <p className="muted" data-testid="temporary-hp-dialog-note">{readCopy(tempHpManualNote("rush", String(openingRush.max)))}</p>}
            <p>{tr("Übrig:", "Remaining:")} {openingRush.max - openingRush.used} {tr("von", "of")} {openingRush.max} {tr("· Zurück nach kurzer oder langer Rast", "· Restored after a short or long rest")}</p>
            {rushFor?.stale && !castError && <p className="sh-error" role="status">{rushFor.stale}</p>}
            {castError && <p className="sh-error" role="alert">{castError}</p>}
            <div className="sh-sheet-btns">
              {tempHpAuto ? <>
                {!!rushSource.tempHp && <button disabled={claimingRecovery || !!castError || !tempHpLoaded}
                  onClick={() => void applyRush("keep")}>{tr("Behalten", "Keep")}</button>}
                <button className="primary" disabled={claimingRecovery || !!castError || !tempHpLoaded}
                  onClick={() => void applyRush("replace")}>{rushSource.tempHp ? tr("Ersetzen", "Replace") : tr("Einsetzen", "Use")}</button>
              </> : <button className="primary" disabled={claimingRecovery || !!castError || !tempHpLoaded}
                onClick={() => void applyRush("manual")}>{tempHpActionLabel("rush", false)}</button>}
              <button disabled={claimingRecovery} onClick={() => setRushFor(undefined)}>{tr("Abbrechen", "Cancel")}</button>
            </div>
          </div>
        </div>
      )}

      {tempOffer && canEdit && (
        <div className="sh-sheet-backdrop">
          <div className="sh-sheet tall sh-inspiration" role="dialog" aria-label={tr("Unermüdlichkeit", "Tireless")} data-temporary-hp={tempHpMode}>
            <div className="sh-sheet-head"><h3>{tr("Unermüdlichkeit", "Tireless")}</h3></div>
            <div className="sh-sheet-hp"><strong data-testid="tireless-amount">{tempOffer.total}</strong> {tr("neue temporäre TP", "new temporary HP")}</div>
            <p>{tr("Du hattest", "You had")} {tempOffer.sheet.tempHp} {tr("temporäre TP. Die Werte werden nicht addiert. Die Nutzung ist bereits verbraucht.", "temporary HP. The amounts don’t stack. The use has already been expended.")}</p>
            {/* The switch turned off mid-offer: the roll stands, but replacing would write temporary HP. */}
            {tempHpLoaded && !tempHpAuto && <p className="muted" data-testid="temporary-hp-dialog-note">{readCopy(offerManualNote(tempOffer.total))}</p>}
            {castError && <p className="sh-error" role="alert">{castError}</p>}
            <div className="sh-sheet-btns">
              <button disabled={claimingRecovery} onClick={() => setTempOffer(undefined)}>{tr("Behalten", "Keep")}</button>
              <button className="primary" disabled={claimingRecovery || !!castError || !tempHpAuto || !tempHpLoaded}
                onClick={() => void replaceTireless()}>{tr("Ersetzen", "Replace")}</button>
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
          autoHeal={healingAuto} loaded={healingLoaded} stale={monkFor.stale}
          error={castError} close={() => { setCastError(""); setMonkFor(undefined); }} choose={kind => void applyMonk(kind)} />
      )}

      {inspiration && bardFor && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!recoveryBusy.current) setBardFor(undefined); }}>
          <div className="sh-sheet tall sh-inspiration" role="dialog" aria-label={rule(BARDIC_KEY)} onClick={e => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>{tr("Bardische Inspiration", "Bardic Inspiration")}</h3>
              <button className="sh-x" aria-label={tr("Schließen", "Close")} disabled={claimingRecovery} onClick={() => setBardFor(undefined)}>×</button>
            </div>
            <p>{tr("Barde", "Bard")} {inspiration.level} · <strong>{tr("d", "d")}{inspiration.die} · {inspiration.max - inspiration.used}/{inspiration.max} {tr("übrig", "remaining")}</strong>
              {inspiration.level >= 5 ? tr(" · Kurze oder lange Rast", " · Short or long rest") : tr(" · Lange Rast", " · Long rest")}</p>
            {castError && <p className="sh-error" role="alert">{castError} {tr("Öffne Bardische Inspiration erneut.", "Reopen Bardic Inspiration.")}</p>}
            <fieldset className="sh-channel" aria-label={tr("Inspiration verwenden", "Use Inspiration")} disabled={claimingRecovery || !!castError}>
              <h4>{tr("Bonusaktion · 60 ft.", "Bonus action · 60 ft.")}</h4>
              <p>{inspiration.old
                ? tr("Ein anderes Wesen, das dich hört. 10 Minuten: Bei einem Attributswurf, Angriff oder Rettungswurf vor Bekanntgabe des Ergebnisses addieren.", "Another creature that can hear you. For 10 minutes, add the die to an ability check, attack roll or saving throw before the outcome is announced.")
                : tr("Ein anderes Wesen, das dich sieht oder hört. 1 Stunde: Nach einem misslungenen W20-Test addieren.", "Another creature that can see or hear you. For 1 hour, add the die after a failed D20 Test.")}</p>
              <p className="muted">{tr("Nur ein Inspirationswürfel pro Wesen. Das Ziel notiert und würfelt ihn selbst.", "Only one Inspiration die per creature. The target tracks and rolls it.")}</p>
              <div className="sh-slotpick">
                <button className="sh-patron" aria-label={tr("Inspiration verleihen", "Grant Inspiration")} disabled={inspiration.used >= inspiration.max}
                  onClick={() => void applyInspiration({ kind: "give" })}><strong>{tr("Inspiration verleihen · d", "Grant Inspiration · d")}{inspiration.die}</strong></button>
              </div>
              {inspiration.cutting && <>
                <h4>{tr("Schneidende Worte · Reaktion", "Cutting Words · Reaction")}</h4>
                <p>{tr("Sichtbares Wesen in 60 ft. ·", "A creature you can see within 60 ft. ·")} {inspiration.old
                  ? tr("Vor Bekanntgabe des Ergebnisses vom Angriff oder Attributswurf abziehen, bei Schaden vor dem Austeilen. Wirkt nicht, wenn das Ziel dich nicht hört oder gegen Bezaubert immun ist.", "Subtract from an attack roll or ability check before the outcome is announced, or from damage before it’s dealt. Has no effect if the target can’t hear you or is immune to being Charmed.")
                  : tr("Vom Schadenswurf oder von einem erfolgreichen Angriff oder Attributswurf abziehen.", "Subtract from a damage roll or a successful attack roll or ability check.")}</p>
                <div className="sh-slotpick">
                  <button className="sh-patron" aria-label={tr("Schneidende Worte", "Cutting Words")} disabled={inspiration.used >= inspiration.max}
                    onClick={() => void applyInspiration({ kind: "cutting" })}><strong>{tr("Schneidende Worte · −1d", "Cutting Words · −1d")}{inspiration.die}</strong></button>
                </div>
              </>}
              {inspiration.peerless && <>
                <h4>{tr("Grenzenlose Begabung", "Peerless Skill")}</h4>
                {inspiration.old ? <p>{tr("Beim eigenen Attributswurf vor Bekanntgabe des Ergebnisses addieren.", "Add to your ability check before the outcome is announced.")}</p> : <>
                  <p>{tr("Nach einem misslungenen eigenen Angriff oder Attributswurf. Eine natürliche 1 beim Angriff bleibt ein Fehlschlag – dafür keine Nutzung abziehen.", "After you fail an attack roll or ability check. A natural 1 on an attack still misses – don’t expend a use for it.")}</p>
                  <label className="sh-hands-number">{tr("Fehlende Punkte", "Points needed")}
                    <input type="number" inputMode="numeric" min={1} step={1} placeholder="?"
                      value={peerlessGap} onChange={e => setPeerlessGap(e.currentTarget.value)} />
                  </label>
                  <p className={invalidGap ? "sh-error" : "muted"}>{invalidGap ? tr("Gib eine ganze Zahl ab 1 ein.", "Enter a whole number of 1 or more.")
                    : needed === undefined ? tr("Unbekannt? Leer lassen und bei Misserfolg die Nutzung selbst am Zähler zurückgeben.", "Unsure? Leave blank and manually refund the use if you fail.")
                    : tr("Bleibt der Wurf erfolglos, behältst du die Nutzung automatisch.", "If the check still fails, you automatically keep the use.")}</p>
                </>}
                <div className="sh-slotpick">
                  <button className="sh-patron" aria-label={tr("Grenzenlose Begabung", "Peerless Skill")} disabled={inspiration.used >= inspiration.max || invalidGap}
                    onClick={() => void applyInspiration({ kind: "peerless" })}><strong>{tr("Grenzenlose Begabung · +1d", "Peerless Skill · +1d")}{inspiration.die}</strong></button>
                </div>
              </>}
              {inspiration.level >= (inspiration.old ? 20 : 18) && <>
                <h4>{tr("Überlegene Inspiration", "Superior Inspiration")}</h4>
                <p>{tr("Nur beim Initiativewurf:", "Only when rolling initiative:")} {inspiration.old ? tr("Bei leerem Vorrat eine Nutzung zurück.", "Regain one use if you have none left.") : tr("Auf bis zu zwei Nutzungen auffüllen.", "Replenish up to two uses.")}</p>
                <div className="sh-slotpick">
                  <button className="sh-patron" aria-label={tr("Überlegene Inspiration", "Superior Inspiration")} disabled={!inspiration.superior}
                    onClick={() => void applyInspiration({ kind: "initiative" })}>
                    <strong>{inspiration.superior ? tr("Initiative · +", "Initiative · +") + inspiration.superior : tr("Keine Erholung nötig", "No recovery needed")}</strong>
                  </button>
                </div>
              </>}
              {inspiration.font && <>
                <h4>{tr("Quelle der Inspiration", "Font of Inspiration")}</h4>
                <p>{tr("Einen Zauberplatz gegen eine verbrauchte Nutzung tauschen. Keine Aktion nötig.", "Exchange a spell slot for one expended use. No action required.")}</p>
                <div className="sh-slotpick">
                  {bardFor.slots.map(row => {
                    const left = row.total - (bardFor.sheet.slotsUsed?.[row.key] ?? 0);
                    const pactSlot = row.key === "pact";
                    const grade = tr("Grad ", "Level ") + row.spellLevel;
                    return <button key={row.key} aria-label={resourceAction(pactSlot ? tr("Paktplatz", "Pact Slot") : grade)}
                      disabled={!inspiration.used || left <= 0}
                      onClick={() => void applyInspiration({ kind: "slot", key: row.key })}>
                      <strong>{pactSlot ? tr("Pakt · ", "Pact · ") : ""}{grade}</strong><small>{left}/{row.total} {tr("frei", "available")}</small>
                    </button>;
                  })}
                </div>
              </>}
            </fieldset>
          </div>
        </div>
      )}
      {hands && canEdit && <HandsDialog key={handsFor?.round ?? 0} pool={hands} error={castError} busy={claimingRecovery}
        autoHeal={healingAuto} loaded={healingLoaded} notice={handsFor?.stale ?? ""}
        close={() => { setHandsFor(undefined); setCastError(""); }} confirm={choice => void applyHands(choice)} />}
      {channel && channelFor === channelId && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!recoveryBusy.current) setChannelFor(undefined); }}>
          <div className="sh-sheet tall" role="dialog" aria-label={tr("Göttliche Macht fokussieren (Kleriker)", "Channel Divinity (Cleric)")} onClick={e => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>{tr("Göttliche Macht fokussieren", "Channel Divinity")}</h3>
              <button className="sh-x" aria-label={tr("Schließen", "Close")} disabled={claimingRecovery} onClick={() => setChannelFor(undefined)}>×</button>
            </div>
            <p>{tr("Kleriker", "Cleric")} {channel.level} · <strong>{channel.max - channel.used}/{channel.max} {tr("übrig", "remaining")}</strong> {tr("· Magie-Aktion · 30 ft. · Heiliges Symbol", "· Magic action · 30 ft. · Holy symbol")}</p>
            {castError && <p className="sh-error" role="alert">{castError}</p>}
            <fieldset className="sh-channel" aria-label={tr("Effekt auswählen", "Choose effect")} disabled={claimingRecovery || channel.used >= channel.max}>
              <h4>{tr("Göttlicher Funke ·", "Divine Spark ·")} {sparkFormula(channel)}</h4>
              <p>{tr("Ein anderes sichtbares Wesen. Bei Schaden: KON SG", "Another creature you can see. For damage: CON save DC")} {channel.dc}{tr(", bei Erfolg halber Schaden.", ", half damage on a success.")}</p>
              <div className="sh-slotpick">
                <button aria-label={tr("Göttlicher Funke: Heilung", "Divine Spark: healing")} onClick={() => void invokeChannel("heal")}>
                  <strong>{tr("Heilung", "Healing")}</strong><small>{channel.supreme ? tr("Höchste Heilung · ", "Supreme Healing · ") + (8 * channel.sparkDice + channel.wisdom) + tr(" TP", " HP") : tr("TP zurück", "HP restored")}</small>
                </button>
                <button aria-label={tr("Göttlicher Funke: Gleißend", "Divine Spark: Radiant")} onClick={() => void invokeChannel("radiant")}><strong>{tr("Gleißend", "Radiant")}</strong><small>{tr("Schaden", "Damage")}</small></button>
                <button aria-label={tr("Göttlicher Funke: Nekrotisch", "Divine Spark: Necrotic")} onClick={() => void invokeChannel("necrotic")}><strong>{tr("Nekrotisch", "Necrotic")}</strong><small>{tr("Schaden", "Damage")}</small></button>
              </div>
              <h4>{tr("Untote vertreiben · WEI SG", "Turn Undead · WIS save DC")} {channel.dc}</h4>
              <p>{tr("Gewählte Untote fliehen bei Misserfolg: Sie sind 1 Minute lang verängstigt und kampfunfähig. Endet bei Schaden am Ziel oder wenn du kampfunfähig bist oder stirbst.", "Chosen undead flee on a failure: Frightened and Incapacitated for 1 minute. Ends if the target takes damage, you become Incapacitated or you die.")}</p>
              <div className="sh-slotpick">
                <button aria-label={tr("Untote vertreiben", "Turn Undead")} onClick={() => void invokeChannel("turn")}><strong>{tr("Untote vertreiben", "Turn Undead")}</strong><small>{tr("Ohne Schaden", "No damage")}</small></button>
                {channel.searDice > 0 && <button aria-label={tr("Untote vertreiben + Untote versengen", "Turn Undead + Sear Undead")} onClick={() => void invokeChannel("sear")}>
                  <strong>{tr("Mit Untote versengen", "With Sear Undead")}</strong><small>{channel.searDice}{tr("d8 gleißender Schaden · beendet die Wirkung nicht", "d8 Radiant · Doesn’t end the effect")}</small>
                </button>}
                {channel.preserve > 0 && <button className="sh-patron" aria-label={tr("Leben erhalten", "Preserve Life")} onClick={() => void invokeChannel("preserve")}>
                  <strong>{tr("Leben erhalten ·", "Preserve Life ·")} {channel.preserve} {tr("TP", "HP")}</strong>
                  <small>{tr("Auf angeschlagene Ziele verteilen, auch auf dich. Höchstens bis zur Hälfte der maximalen TP.", "Distribute among Bloodied targets, including yourself. Restore up to half of each target’s maximum HP.")}</small>
                </button>}
              </div>
            </fieldset>
            <p className="muted">{tr("Jede Option kostet eine Nutzung. Rettungswürfe, TP und Zustände tragt ihr selbst ein.", "Each option costs one use. Record saving throws, HP and conditions manually.")}</p>
          </div>
        </div>
      )}
      {resurgence && resurgenceFor === id && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!recoveryBusy.current) setResurgenceFor(undefined); }}>
          <div className="sh-sheet tall" role="dialog" aria-label={tr("Wilde Wiederkehr", "Wild Resurgence")} onClick={e => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>{tr("Wilde Wiederkehr", "Wild Resurgence")}</h3>
              <button className="sh-x" aria-label={tr("Schließen", "Close")} disabled={claimingRecovery} onClick={() => setResurgenceFor(undefined)}>×</button>
            </div>
            <p>{tr("Tiergestalt:", "Wild Shape:")} <strong>{resurgence.remaining}/{resurgence.max} {tr("übrig", "remaining")}</strong> {tr("· Keine Aktion nötig", "· No action required")}</p>
            {castError && <p className="sh-error" role="alert">{castError}</p>}
            <div className="sh-slotpick">
              <button className="sh-patron" aria-label={tr("Zauberplatz des 1. Grades erhalten", "Gain level 1 slot")} disabled={claimingRecovery || resurgence.granted || !resurgence.remaining}
                onClick={() => void exchangeShape("gain")}>
                <strong>{tr("1 Tiergestalt → +1 Zauberplatz des 1. Grades", "1 Wild Shape → +1 level 1 slot")}</strong>
                <small>{resurgence.granted ? tr("Bereits genutzt · Lange Rast nötig", "Already used · Long rest required") : tr("Einmal pro Langer Rast", "Once per long rest")}</small>
              </button>
            </div>
            <p className="muted">{tr("Nur wenn alle Tiergestalten verbraucht sind: Tausche einen Zauberplatz gegen eine Nutzung. Einmal pro eigenem Zug – du prüfst den Zeitpunkt.", "Only when out of Wild Shape uses: trade a spell slot for one use. Once on each of your turns – track timing yourself.")}</p>
            <div className="sh-slotpick">
              {slots.map(r => {
                const label = (r.key === "pact" ? tr("Pakt · ", "Pact · ") : "") + tr("Grad ", "Level ") + r.spellLevel;
                return <button key={r.key} aria-label={resourceAction(label)}
                  disabled={claimingRecovery || resurgence.remaining > 0 || free(r) <= 0}
                  onClick={() => void exchangeShape(r.key)}>
                  <strong>{label}</strong><small>{free(r)}/{r.total} {tr("frei", "available")}</small>
                </button>;
              })}
            </div>
          </div>
        </div>
      )}

      {companion && companionFor === id && canEdit && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!recoveryBusy.current) setCompanionFor(undefined); }}>
          <div className="sh-sheet tall" role="dialog" aria-label={tr("Wilder Gefährte", "Wild Companion")} data-slot-mode={payAuto ? "auto" : "manual"} onClick={e => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>{tr("Wilder Gefährte", "Wild Companion")}</h3>
              <button className="sh-x" aria-label={tr("Schließen", "Close")} disabled={claimingRecovery} onClick={() => setCompanionFor(undefined)}>×</button>
            </div>
            <p><strong>{tr("Vertrauten finden", "Find Familiar")}</strong> {tr("· Magie-Aktion · ohne Material", "· Magic action · No material components")}</p>
            <p className="muted">{tr("Dein Vertrauter ist ein Feenwesen und verschwindet, sobald du deine nächste lange Rast beendest.", "Your familiar is a Fey and disappears when you finish your next long rest.")}</p>
            {!payAuto && !slotsBlocked && <p className="muted">{tr("Manueller Zauberplatzverbrauch: Wähle einen Platz und bestätige ihn.", "Manual spell slot spending: choose a slot, then confirm it.")}</p>}
            {slotStale && !campaignGone && <p className="sh-error" role="alert" data-testid="slot-pay-stale">{new SlotModeError().message}</p>}
            {campaignGone && <p className="sh-error" role="alert" data-testid="slot-pay-unavailable">{new CampaignUnavailableError().message}</p>}
            {!slotsLoaded && <p className="muted" role="status" data-testid="slot-pay-loading">{tr("Kampagnenregeln werden geladen …", "Loading campaign rules …")}</p>}
            {castError && <p className="sh-error" role="alert">{castError}</p>}
            <div className="sh-slotpick">
              <button className="sh-patron" aria-label={tr("Tiergestalt einsetzen", "Use Wild Shape")} disabled={claimingRecovery || !companion.remaining}
                onClick={() => void summonCompanion()}>
                <strong>{tr("Tiergestalt", "Wild Shape")}</strong><small>{companion.remaining}/{companion.max} {tr("übrig · ohne Platz", "remaining · No slot required")}</small>
              </button>
              {slots.map(r => <button key={r.key} disabled={claimingRecovery || slotsBlocked || free(r) <= 0} aria-pressed={payAuto ? undefined : slotPick?.key === r.key}
                onClick={() => payAuto ? void summonCompanion(r, { shownAuto: true }) : pickSlot(r)}>
                <strong>{r.key === "pact" ? tr("Pakt · ", "Pact · ") : ""}{tr("Grad", "Level")} {r.spellLevel}</strong><small>{free(r)}/{r.total} {tr("frei", "available")}</small>
              </button>)}
            </div>
            {!payAuto && pickedRow && <SlotPaymentPanel spell={spellLabel("Find Familiar")} level={pickedRow.spellLevel} pact={pickedRow.key === "pact"}
              free={free(pickedRow)} total={pickedRow.total} consequence={{ kind: "none" }}
              recallLabel={canRecall(R, c, pickedRow.spellLevel) ? rule(RECALL) : undefined} recallInput={recallInput} onRecallInput={setRecallInput}
              busy={claimingRecovery} onCancel={cancelSlot}
              onConfirm={() => void summonCompanion(pickedRow, { shownAuto: false, recall: recallFace(recallInput) })} />}
          </div>
        </div>
      )}

      {castFor && castInfo && castInfo.level > 0 && (
        <div className="sh-sheet-backdrop" onClick={() => { if (!recoveryBusy.current) setCastFor(undefined); }}>
          <div className="sh-sheet tall" role="dialog" aria-label={tr(`${spellLabel(castFor)} wirken`, `Cast ${spellLabel(castFor)}`)} data-slot-mode={payAuto ? "auto" : "manual"} onClick={(e) => e.stopPropagation()}>
            <div className="sh-sheet-head"><h3>{tr(`${spellLabel(castFor)} wirken`, `Cast ${spellLabel(castFor)}`)}{castFeat && " · " + resourceName(grantFor(castSource)?.key ?? "")}</h3><button className="sh-x" aria-label={tr("Schließen", "Close")} onClick={() => { if (!recoveryBusy.current) setCastFor(undefined); }}>×</button></div>
            <p className="muted">{!castFeat && pactOnly(castFor) ? tr("Buch der uralten Geheimnisse · nur als Ritual", "Book of Ancient Secrets · Ritual only") : castFeat || castGrant?.remaining ? tr("Wähle eine Art zu wirken", "Choose a casting method") : tr("Wähle den Zauberplatzgrad", "Choose a slot level")}{!lineageOnly(castSource) && castInfo?.higherLevels ? tr(" – höherer Grad verstärkt den Zauber:", " – a higher level enhances the spell:") : ":"}</p>
            {!payAuto && !slotsBlocked && <p className="muted">{tr("Manueller Zauberplatzverbrauch: Wähle einen Platz und bestätige ihn.", "Manual spell slot spending: choose a slot, then confirm it.")}</p>}
            {slotStale && !campaignGone && <p className="sh-error" role="alert" data-testid="slot-pay-stale">{new SlotModeError().message}</p>}
            {campaignGone && <p className="sh-error" role="alert" data-testid="slot-pay-unavailable">{new CampaignUnavailableError().message}</p>}
            {!slotsLoaded && <p className="muted" role="status" data-testid="slot-pay-loading">{tr("Kampagnenregeln werden geladen …", "Loading campaign rules …")}</p>}
            {castError && <p className="sh-error" role="alert">{castError}</p>}
            {!lineageOnly(castSource) && castInfo?.higherLevels && <p className="sh-higher">{castInfo.higherLevels}</p>}
            <div className="sh-slotpick">
              {slots.filter((r) => !lineageOnly(castSource) && (castFeat || !pactOnly(castFor)) && r.spellLevel >= castInfo.level).map((r) => (
                <button key={r.key} disabled={claimingRecovery || slotsBlocked || free(r) <= 0} aria-pressed={payAuto ? undefined : slotPick?.key === r.key}
                  onClick={() => payAuto ? void castWith(castFor, r, castSource, undefined, { shownAuto: true }) : pickSlot(r)}>
                  <strong>{r.key === "pact" ? tr("Pakt · ", "Pact · ") : ""}{tr("Grad", "Level")} {r.spellLevel}</strong><small>{free(r)}/{r.total} {tr("frei", "available")}</small>
                </button>
              ))}
              {castGrant && castGrant.remaining > 0 && <button className="sh-patron" data-elf-free={elf && castSource === "lineage" ? castFor : undefined} data-tiefling-free={tiefling && castSource === "lineage" ? castFor : undefined} data-gnome-free={gnome && castSource === "lineage" ? castFor : undefined} aria-label={resourceAction(rule(castGrant.name))} disabled={claimingRecovery}
                onClick={() => castWith(castFor, undefined, castSource, "grant")}>
                <strong>{rule(castGrant.name)}</strong><small>{tr("Ohne Platz ·", "No slot ·")} {castGrant.remaining}/{castGrant.max} {tr("übrig · Lange Rast", "remaining · Long rest")}</small>
              </button>}
              {mayContactPatron(castFor, castSource) && <button className="sh-patron" aria-label={tr("Schutzherrn kontaktieren einsetzen", "Use Contact Patron")} disabled={claimingRecovery}
                onClick={() => castWith(castFor, undefined, castSource, "patron")}>
                <strong>{tr("Schutzherrn kontaktieren", "Contact Patron")}</strong><small>{tr("Nur dein Schutzherr · ohne Platz · Rettungswurf automatisch bestanden", "Your patron only · No slot · Automatically succeed on the saving throw")}</small>
              </button>}
              {!castFeat && mayRecoverCast(castFor) && <button disabled={claimingRecovery} onClick={() => castWith(castFor, undefined, "class", "recovery")}><strong>{tr("Natürliche Erholung", "Natural Recovery")}</strong><small>{tr("ohne Platz · 1× pro langer Rast", "No slot · Once per long rest")}</small></button>}
              {castFeat && mayInitiateCast(castFor, castSource) && <button disabled={claimingRecovery}
                onClick={() => castWith(castFor, undefined, castSource, "initiate")}><strong>{tr("Eingeweihter der Magie", "Magic Initiate")}</strong><small>{tr("ohne Platz · 1× pro langer Rast", "No slot · Once per long rest")}</small></button>}
              {castInfo?.ritual && <button disabled={claimingRecovery} onClick={() => castWith(castFor, undefined, castSource)}><strong>{tr("Ritual", "Ritual")}</strong><small>{tr("ohne Platz, +10 min", "No slot, +10 min")}</small></button>}
            </div>
            {!payAuto && pickedRow && (() => {
              const consequence = slotConsequence(castFor, !!castInfo?.concentration, conc);
              return <SlotPaymentPanel spell={spellLabel(castFor)} level={pickedRow.spellLevel} pact={pickedRow.key === "pact"}
                free={free(pickedRow)} total={pickedRow.total}
                consequence={consequence.kind === "replace" ? { ...consequence, ended: spellLabel(consequence.ended) } : consequence}
                recallLabel={canRecall(R, c, pickedRow.spellLevel) ? rule(RECALL) : undefined} recallInput={recallInput} onRecallInput={setRecallInput}
                busy={claimingRecovery} onCancel={cancelSlot}
                onConfirm={() => void castWith(castFor, pickedRow, castSource, undefined, { shownAuto: false, recall: recallFace(recallInput) })} />;
            })()}
          </div>
        </div>
      )}

      {privateDraft && mayEditCards && ownerUid && spells.includes(privateDraft.name)
        && !R.getSpell(privateDraft.name) && !hbFor(privateDraft.name) && (
        <PrivateSpellEditor name={privateDraft.name} initial={privateSpell(privateDraft.expected, privateDraft.name)}
          onClose={() => setPrivateDraft(undefined)}
          onSave={entry => savePrivateSpell(characterRef(ownerUid, id), privateDraft.expected, entry)} />
      )}

      {detail && (
        <div className="sh-sheet-backdrop" onClick={() => setDetail(undefined)}>
          <div className="sh-sheet tall" role="dialog" aria-label={spellLabel(detail)} onClick={(e) => e.stopPropagation()}>
            <div className="sh-sheet-head">
              <h3>{spellLabel(detail)}{detailFeat && " · " + resourceName(detailGrant?.key ?? "")}{detailSource === "arcanum" && tr(" · Mystisches Arkanum", " · Mystic Arcanum")}</h3>
              <button className="sh-x" aria-label={tr("Schließen", "Close")} onClick={() => setDetail(undefined)}>×</button>
            </div>
            {detailInfo ? (
              <div className="sh-detail">
                <div className="sh-detail-sub">
                  {legacyRebuke ? <strong>{rule("Infernal Legacy 3")}</strong> : detailInfo.level === 0 ? tr(`Zaubertrick · ${detailInfo.school}`, `${detailInfo.school} Cantrip`) : tr(`Grad ${detailInfo.level} · ${detailInfo.school}`, `Level ${detailInfo.level} · ${detailInfo.school}`)}
                  {detailInfo.concentration && <span className="sh-badge">{tr("K", "C")}</span>}{detailInfo.ritual && <span className="sh-badge r">{tr("R", "R")}</span>}
                  {detailInfo.homebrew && <span className="sh-badge hb">{tr("HB", "HB")}</span>}
                </div>
                {!detailInfo.privateCard && <dl className="sh-dl">
                  <dt>{tr("Zeitaufwand", "Casting Time")}</dt><dd>{detailInfo.castingTime || "–"}</dd>
                  <dt>{tr("Reichweite", "Range")}</dt><dd>{displayRange(detailSourceInfo!, detailFeat) || "–"}</dd>
                  <dt>{tr("Komponenten", "Components")}</dt><dd>{detailInfo.components || "–"}{detailInfo.material ? ` (${detailInfo.material})` : ""}</dd>
                  <dt>{tr("Dauer", "Duration")}</dt><dd>{detailInfo.duration || "–"}</dd>
                  {detailInfo.save && <><dt>{tr("Rettungswurf", "Save")}</dt><dd>{rule(detailInfo.save)} {tr("· SG", "· DC")} {detailGrant?.dc ?? spellDc}</dd></>}
                  {detailInfo.attack && <><dt>{tr("Angriff", "Attack")}</dt><dd>{detailInfo.attack === "melee" ? tr("Nahkampf", "Melee") : tr("Fernkampf", "Ranged")} {tr("Zauberangriff", "Spell Attack")} {fmtMod(detailGrant?.atk ?? spellAtk)}</dd></>}
                  {detailInfo.damage && <><dt>{tr("Schaden", "Damage")}</dt><dd>{damageExpr(detailSourceInfo!, detailFeat, detailSource) ? [damageExpr(detailSourceInfo!, detailFeat, detailSource), ...detailInfo.damage.split(" ").slice(1).map(damageType)].join(" ") : detailInfo.damage}{spellNote(detail, detailFeat) && " · " + spellNote(detail, detailFeat)}</dd></>}
                </dl>}
                <p className="sh-desc">{legacyRebuke && <strong>{tr("Grundzauber (Grad 1; über dein Erbe 3W10 statt 2W10): ", "Base spell (level 1; your legacy deals 3d10 instead of 2d10): ")}</strong>}{detailInfo.description}</p>
                {!lineageOnly(detailSource) && detailInfo.higherLevels && <p className="sh-desc"><strong>{detailInfo.level === 0 ? tr("Verbesserung des Zaubertricks.", "Cantrip Upgrade.") : tr("Mit einem Zauberplatz höheren Grades.", "Using a Higher-Level Spell Slot.")}</strong> {detailInfo.higherLevels}</p>}
                {detailSource === "arcanum" ? (
                  <button className="primary" disabled={!mayCastArcanum(detail)} onClick={() => { setDetail(undefined); void castWith(detail, undefined, "arcanum"); }}>{tr("Ohne Zauberplatz wirken", "Cast without a slot")}</button>
                ) : (detailFeat ? detailGrant?.spells ?? [] : castable).includes(detail) && canCast(detail, detailSource) && (
                  <button className="primary" onClick={() => { const n = detail; setDetail(undefined); cast(n, detailSource); }}>{tr("Wirken", "Cast")}</button>
                )}
                <small className="muted">{detailInfo.privateCard ? tr("Eigene Angaben für diesen Solo-Charakter.", "Personal settings for this solo character.") : detailInfo.homebrew ? tr("Homebrew aus deinem Inhaltspaket.", "Homebrew from your content pack.") : `${R.srd}, CC-BY-4.0.`}</small>
              </div>
            ) : <p className="muted">{manualSpellNote}</p>}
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
          homebrewSpells={permittedSpells.filter((e) => `${JSON.stringify(e.info)} ${e.entriesText}`.includes(c.className))
            .map((e) => ({ name: e.name, level: e.level }))}
          ruleset={wizard.expected.ruleset}
          multiclassPolicy={{ multiclass: !c.campaignId || settings?.multiclass === true, allowedClasses: settings?.allowedClasses }}
          rollHp={rollHpDie}
          onCommit={(patch, summary, rolled) => commitLevelUp(patch, summary, wizard.expected, rolled)}
          onClose={() => setWizard(undefined)}
        />
      )}

      {savagePending && (() => {
        const { draw, label, min } = savagePending;
        const options = savageOptions(draw, min);
        const chosen = savageChoice(savagePending, draw.better, savageAuto);
        const finish = (dialog: HTMLDialogElement) => {
          dialog.close();
          commitSavage(chosen ?? 0);
        };
        const names = [tr("Erster Wurf", "First roll"), tr("Zweiter Wurf", "Second roll")];
        return (
          <dialog className="sh-savage" role="dialog" aria-modal="true" aria-labelledby="savage-title" data-testid="savage-choice"
            ref={openSavageDialog}
            onKeyDown={e => { if (e.key === "Escape") e.stopPropagation(); }}
            onCancel={e => { e.preventDefault(); finish(e.currentTarget); }}
            onClose={e => { if (e.currentTarget.isConnected) commitSavage(chosen ?? 0); }}>
              <div className="sh-savage-head">
                <strong id="savage-title">{rule("Savage Attacker")}</strong>
                <button className="sh-x" aria-label={tr("Schließen", "Close")} title={tr("Schließen: Auswahl oder erster Wurf zählt", "Close: keep selection or first roll")}
                  onClick={e => finish(e.currentTarget.closest("dialog")!)}>×</button>
              </div>
              <p className="muted">{rollLabelText(label, R.id)} · {savageAuto
                ? tr("Der bessere Wurf ist vorgewählt. Schließen übernimmt die Auswahl, sonst den ersten Wurf.", "The better roll is preselected. Closing keeps your selection or the first roll if none is selected.")
                : tr("Wähle einen Wurf. Schließen übernimmt die Auswahl, sonst den ersten Wurf.", "Choose a roll. Closing keeps your selection or the first roll if none is selected.")}</p>
              <div className="sh-savage-sets" role="radiogroup" aria-label={tr("Wilder Angreifer", "Savage Attacker")}>
                {options.map((o, i) => (
                  <label key={i} className={`sh-savage-set${chosen === i ? " on" : ""}`}>
                    <input type="radio" name="savage-set" checked={chosen === i} autoFocus={(chosen ?? 0) === i}
                      aria-label={`${names[i]} · ${o.total}`} onChange={() => pickSavage(channelId, i as 0 | 1)} />
                    <span className="sh-savage-name">{names[i]}</span>
                    <span className="sh-savage-dice">({draw.sets[i].map(d => d.value).join(" + ")}) · {o.typed.map(t => t.total + " " + rule(t.type)).join(" + ")}</span>
                    <strong className="sh-savage-total">{o.total}</strong>
                  </label>
                ))}
              </div>
              <button className="sh-savage-use" disabled={chosen === undefined} onClick={e => { if (chosen !== undefined) finish(e.currentTarget.closest("dialog")!); }}>
                {tr("Wurf verwenden", "Use roll")}</button>
          </dialog>
        );
      })()}

      {toast && (
        <div key={toast.key} className={`sh-toast ${toast.nat20 ? "nat20" : toast.nat1 ? "nat1" : ""} ${toast.criticalHit ? "critical" : ""} ${toast.kind ?? ""}`} role="status">
          <div className="sh-toast-main">
            <span className="sh-toast-label">{toast.rollTitle ? rollLabelText(readCopy(toast.label), R.id) : readCopy(toast.label)}</span>
            <span className="sh-toast-detail">{readCopy(toast.detail)}{toast.nat20 ? tr(" · Natürliche 20!", " · Natural 20!") : toast.nat1 ? tr(" · Natürliche 1", " · Natural 1") : ""}{toast.criticalHit ? tr(" · Kritischer Treffer!", " · Critical hit!") : ""}</span>
            {toast.criticalDamage?.map(({ label, expression, hands, parts, savage: savageParts }) => (
              <button key={label} className={"sh-crit-damage" + (savageParts && canDrawSavage(savageParts[0].expr) ? savageMark : "")} title={savageParts && canDrawSavage(savageParts[0].expr) ? savageTitle : undefined} onClick={() => {
                if (savagePending) return;
                setToast(undefined);
                const ordinary = () => { if (parts) rollParts(label, parts, 0); else rollExpr(label, expression, undefined, "damage", 0); };
                if (savageParts) weaponDamage(label, savageParts, 0, ordinary); else ordinary();
              }}>{tr("Kritischen Schaden würfeln", "Roll critical damage")}{hands ? ` (${tr("zweihändig", "two-handed")})` : ""} · {expression}</button>
            ))}
          </div>
          {toast.total !== undefined ? <strong className="sh-toast-total">{toast.total}</strong> : <span className="sh-toast-ico" aria-hidden>✦</span>}
          <button className="sh-x" aria-label={tr("Schließen", "Close")} onClick={() => setToast(undefined)}>×</button>
        </div>
      )}
    </div>
  );
}
