import {
  addDoc, arrayRemove, arrayUnion, collection, deleteField, doc, getDoc, getDocs, onSnapshot, query, setDoc, updateDoc, where,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import { db } from "./firebase";
import type { Campaign, Character, SavedMap } from "./types";
import { getClass } from "../data/srd";

/**
 * A character attached to a campaign. level/className/species are a snapshot taken when attaching,
 * so the party list renders without reading every sheet. Old refs only carry uid/characterId/name.
 */
export interface CharacterRef {
  uid: string;
  characterId: string;
  name: string;
  level?: number;
  className?: string;
  species?: string;
}

export type AbilityMethod = "standard" | "pointbuy" | "roll";
export type HpMethod = "average" | "roll" | "max";

/** Campaign rules set by the DM in the setup wizard (campaign doc field `settings`, DM-only writes). */
export interface CampaignSettings {
  startLevel: number;
  startGold: { mode: "fixed" | "class" | "rolled"; gp: number };
  startEquipment: "packages" | "gold";
  abilityMethods: AbilityMethod[];
  allowRerolls: boolean;
  hpMethod: HpMethod;
  allowHomebrew: boolean;
  allowedClasses?: string[];   // undefined = all SRD classes
  allowedSpecies?: string[];   // undefined = all SRD species
  multiclass: boolean;
  feats: boolean;
  encumbrance: boolean;
  allowedBackgrounds?: string[]; // undefined = all SRD + imported backgrounds
  rest: {
    variant: RestVariant;
    shortHours: number;        // derived from variant (5 min = 1/12)
    longHours: number;         // derived from variant (gritty: 7 days = 168)
    longRestHp: "all" | "half";
    longRestHitDice: "half" | "all";
    playersMayRest: boolean;   // false = only the DM triggers rests
  };
  progression: "xp" | "milestone";
  deathSavesPrivate: boolean;
  maps: { generateWorld: "now" | "later"; defaultVisible: boolean };
  /** Banner look; undefined = seeded from the campaign id. */
  banner?: { palette: number; motif: number };
}

export const DEFAULT_SETTINGS: CampaignSettings = {
  startLevel: 1,
  startGold: { mode: "class", gp: 0 },
  startEquipment: "packages",
  abilityMethods: ["standard", "pointbuy", "roll"],
  allowRerolls: false,
  hpMethod: "average",
  allowHomebrew: false,
  multiclass: false,
  feats: true,
  encumbrance: false,
  rest: { variant: "standard", shortHours: 1, longHours: 8, longRestHp: "all", longRestHitDice: "half", playersMayRest: true },
  progression: "milestone",
  deathSavesPrivate: false,
  maps: { generateWorld: "later", defaultVisible: false },
};

export type RestVariant = "standard" | "gritty" | "heroic";
/** SRD rest variants: Standard 1 h / 8 h, Gritty Realism 8 h / 7 days, Epic Heroism 5 min / 1 h. */
export const REST_VARIANTS: Record<RestVariant, { label: string; shortHours: number; longHours: number; text: string }> = {
  standard: { label: "Standard", shortHours: 1, longHours: 8, text: "Short Rest 1 Stunde · Long Rest 8 Stunden" },
  gritty: { label: "Gritty Realism", shortHours: 8, longHours: 168, text: "Short Rest 8 Stunden · Long Rest 7 Tage" },
  heroic: { label: "Epic Heroism", shortHours: 1 / 12, longHours: 1, text: "Short Rest 5 Minuten · Long Rest 1 Stunde" },
};

export const settingsOf = (c: Pick<CampaignDoc, "settings" | "allowHomebrew" | "level">): CampaignSettings => {
  const s = c.settings ?? {};
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    startGold: { ...DEFAULT_SETTINGS.startGold, ...(s.startGold ?? {}) },
    rest: { ...DEFAULT_SETTINGS.rest, ...(s.rest ?? {}) },
    maps: { ...DEFAULT_SETTINGS.maps, ...(s.maps ?? {}) },
    startLevel: s.startLevel ?? c.level ?? 1,
    allowHomebrew: s.allowHomebrew ?? c.allowHomebrew ?? false,
  };
};

export type CampaignDoc = Omit<Campaign, "characterRefs"> & {
  settings?: Partial<CampaignSettings>;
  id: string;
  notes?: string;
  /** Campaign level 1-20, set by the DM. */
  level?: number;
  /** Map from campaigns/{id}/maps the DM shows to everyone. */
  activeMapId?: string;
  /** DM toggle: homebrew / imported content allowed for characters here (default false). */
  allowHomebrew?: boolean;
  characterRefs?: CharacterRef[];
};

export type ItemHolder = "party" | string; // "party" or a member uid

export interface PartyItem {
  id: string;
  name: string;
  qty: number;
  weight?: number;
  notes: string;
  holder?: ItemHolder;
}

export type Coins = { cp: number; sp: number; ep: number; gp: number; pp: number };
export interface PartyInventory { items: PartyItem[]; coins: Coins }
export const EMPTY_INVENTORY: PartyInventory = { items: [], coins: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 } };

/** kind "azgaar": self-hosted world map (gzip chunks in maps/{id}/chunks, see azgaarStore). */
export type CampaignMap = Omit<SavedMap, "kind"> & {
  id: string;
  kind: SavedMap["kind"] | "azgaar";
  previewDataUrl?: string;
  visibleToPlayers?: boolean;
  createdBy?: string;
};

const displayName = (u: User) => u.displayName ?? "Unbekannt";
const ref = (id: string) => doc(db, "campaigns", id);

export const watchMyCampaigns = (uid: string, cb: (list: CampaignDoc[]) => void, onError: (e: Error) => void) =>
  onSnapshot(
    query(collection(db, "campaigns"), where("members", "array-contains", uid)),
    (s) => cb(s.docs.map((d) => ({ ...(d.data() as CampaignDoc), id: d.id })).sort((a, b) => b.createdAt - a.createdAt)),
    onError,
  );

export const watchCampaign = (id: string, cb: (c: CampaignDoc | null) => void, onError: (e: Error) => void) =>
  onSnapshot(ref(id), (d) => cb(d.exists() ? { ...(d.data() as CampaignDoc), id: d.id } : null), onError);

// Firestore rejects undefined fields.
const clean = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

export async function createCampaign(user: User, name: string, description: string, settings: CampaignSettings = DEFAULT_SETTINGS) {
  const data: Omit<CampaignDoc, "id"> = {
    name,
    description,
    ownerId: user.uid,
    members: [user.uid],
    memberNames: { [user.uid]: displayName(user) },
    characterRefs: [],
    createdAt: Date.now(),
    level: clampLevel(settings.startLevel),
    settings: clean(settings),
    allowHomebrew: settings.allowHomebrew, // mirror for readers of the top-level flag
  };
  return (await addDoc(collection(db, "campaigns"), data)).id;
}

/** DM: edit name/description/settings later ("Kampagnen-Einstellungen"). The campaign level is not reset. */
export const saveCampaignSetup = (id: string, name: string, description: string, settings: CampaignSettings) =>
  updateDoc(ref(id), { name, description, settings: clean(settings), allowHomebrew: settings.allowHomebrew });

export const clampLevel = (n: number) => Math.max(1, Math.min(20, Math.round(n) || 1));

// Only members and memberNames may change here (Firestore join rule).
export const joinCampaign = (id: string, user: User) =>
  updateDoc(ref(id), { members: arrayUnion(user.uid), [`memberNames.${user.uid}`]: displayName(user) });

export function removeMember(c: CampaignDoc, uid: string) {
  return updateDoc(ref(c.id), {
    members: arrayRemove(uid),
    [`memberNames.${uid}`]: deleteField(),
    characterRefs: (c.characterRefs ?? []).filter((r) => r.uid !== uid),
  });
}

/** DM-only in the UI. */
export const setCampaignLevel = (id: string, level: number) => updateDoc(ref(id), { level: clampLevel(level) });
export const setActiveMap = (id: string, mapId: string | null) =>
  updateDoc(ref(id), { activeMapId: mapId ?? deleteField() });

export const refFromCharacter = (uid: string, c: Character & { id: string }): CharacterRef => ({
  uid, characterId: c.id, name: c.name, level: c.level, className: c.className, species: c.species,
});

/**
 * Attach one of the caller's own characters. Also tags the character doc with campaignId,
 * which lets every campaign member (incl. the DM) read that sheet (see firestore.rules).
 */
export async function attachCharacter(id: string, r: CharacterRef) {
  await updateDoc(ref(id), { characterRefs: arrayUnion(r) });
  await updateDoc(doc(db, "users", r.uid, "characters", r.characterId), { campaignId: id });
}

/** ownUid: the signed-in user; only their own character doc gets its campaignId cleared. */
export async function detachCharacter(id: string, r: CharacterRef, ownUid: string) {
  await updateDoc(ref(id), { characterRefs: arrayRemove(r) });
  if (r.uid === ownUid) {
    await updateDoc(doc(db, "users", r.uid, "characters", r.characterId), { campaignId: deleteField() }).catch(() => {});
  }
}

export const saveNotes = (id: string, notes: string) => updateDoc(ref(id), { notes });

export async function myCharacters(uid: string) {
  const s = await getDocs(collection(db, "users", uid, "characters"));
  return s.docs.map((d) => ({ ...(d.data() as Character), id: d.id }));
}

// Party inventory: campaigns/{id}/state/inventory (members read, DM edits in the UI).
const invRef = (id: string) => doc(db, "campaigns", id, "state", "inventory");

export const watchInventory = (id: string, cb: (inv: PartyInventory) => void, onError: (e: Error) => void) =>
  onSnapshot(invRef(id), (d) => {
    const data = d.data() as Partial<PartyInventory> | undefined;
    cb({ items: data?.items ?? [], coins: { ...EMPTY_INVENTORY.coins, ...(data?.coins ?? {}) } });
  }, onError);

// Firestore rejects undefined fields, so strip them before writing.
export const saveInventory = (id: string, inv: PartyInventory) => setDoc(invRef(id), JSON.parse(JSON.stringify(inv)));

// DM-only data (campaigns/{id}/dm/*): hidden items and secret notes.
const dmRef = (id: string, name: string) => doc(db, "campaigns", id, "dm", name);

export const watchHiddenInventory = (id: string, cb: (inv: PartyInventory) => void, onError: (e: Error) => void) =>
  onSnapshot(dmRef(id, "inventory"), (d) => {
    const data = d.data() as Partial<PartyInventory> | undefined;
    cb({ items: data?.items ?? [], coins: { ...EMPTY_INVENTORY.coins, ...(data?.coins ?? {}) } });
  }, onError);
export const saveHiddenInventory = (id: string, inv: PartyInventory) =>
  setDoc(dmRef(id, "inventory"), JSON.parse(JSON.stringify(inv)));

export const watchDmNotes = (id: string, cb: (notes: string) => void, onError: (e: Error) => void) =>
  onSnapshot(dmRef(id, "notes"), (d) => cb(String(d.data()?.text ?? "")), onError);
export const saveDmNotes = (id: string, text: string) => setDoc(dmRef(id, "notes"), { text, updatedAt: Date.now() });

/** A player leaves: first detach their own characters (member update), then remove themselves (leave rule). */
export async function leaveCampaign(c: CampaignDoc, uid: string) {
  const mine = (c.characterRefs ?? []).filter((r) => r.uid === uid);
  if (mine.length) await updateDoc(ref(c.id), { characterRefs: (c.characterRefs ?? []).filter((r) => r.uid !== uid) });
  for (const r of mine) {
    await updateDoc(doc(db, "users", uid, "characters", r.characterId), { campaignId: deleteField() }).catch(() => {});
  }
  await updateDoc(ref(c.id), { members: arrayRemove(uid), [`memberNames.${uid}`]: deleteField() });
}

/** HP gained per level: average (half die + 1), a roll, or the maximum, plus the Constitution modifier (min 1). */
export function hpPerLevel(className: string, con: number, method: HpMethod = "average") {
  const die = getClass(className)?.hitDie ?? 8;
  const base = method === "max" ? die : method === "roll" ? 1 + Math.floor(Math.random() * die) : die / 2 + 1;
  return Math.max(1, base + Math.floor((con - 10) / 2));
}

/**
 * "Gruppe aufsteigen" (DM): raises every attached character by one level (max HP and current HP by the
 * fixed average) and the campaign level. Returns the names that could not be updated (e.g. old refs
 * whose character doc carries no campaignId yet).
 */
export async function levelUpParty(c: CampaignDoc) {
  const failed: string[] = [];
  const refs = [...(c.characterRefs ?? [])];
  for (let i = 0; i < refs.length; i++) {
    const r = refs[i];
    const cRef = doc(db, "users", r.uid, "characters", r.characterId);
    try {
      const snap = await getDoc(cRef);
      const ch = snap.data() as Character | undefined;
      if (!ch || ch.campaignId !== c.id) throw new Error("not linked");
      if (ch.level >= 20) continue;
      const gain = hpPerLevel(ch.className, ch.abilities?.con ?? 10, settingsOf(c).hpMethod);
      const level = ch.level + 1;
      await updateDoc(cRef, {
        level, maxHp: ch.maxHp + gain, currentHp: ch.currentHp + gain, updatedAt: Date.now(),
      });
      refs[i] = { ...r, level, className: ch.className, species: ch.species };
    } catch {
      failed.push(r.name);
    }
  }
  await updateDoc(ref(c.id), {
    level: clampLevel((c.level ?? 1) + 1),
    characterRefs: JSON.parse(JSON.stringify(refs)),
  });
  return failed;
}

/**
 * "Rast für Gruppe" (DM): applies a short or long rest to every linked character, touching only fields the
 * rules allow the DM (currentHp, slotsUsed, usesUsed, hitDiceUsed, spellCasts, concentration, exhaustion, updatedAt).
 * Short rest: Warlock Pact Magic slots return and short-rest uses (usesUsed keys starting with "sr:") reset;
 * spending Hit Dice stays the player's choice. Long rest: HP, all slots, all uses, Hit Dice per settings,
 * concentration ends, one Exhaustion level goes away (SRD 5.2).
 */
export async function restParty(c: CampaignDoc, kind: "short" | "long") {
  const s = settingsOf(c);
  const failed: string[] = [];
  for (const r of c.characterRefs ?? []) {
    const cRef = doc(db, "users", r.uid, "characters", r.characterId);
    try {
      const snap = await getDoc(cRef);
      const ch = snap.data() as (Character & Record<string, unknown>) | undefined;
      if (!ch || ch.campaignId !== c.id) throw new Error("not linked");
      const uses = (ch.usesUsed ?? {}) as Record<string, number>;
      const patch: Record<string, unknown> = { updatedAt: Date.now() };
      if (kind === "short") {
        const slots = { ...(ch.slotsUsed ?? {}) };
        if (slots.pact) { slots.pact = 0; patch.slotsUsed = slots; }
        patch.usesUsed = Object.fromEntries(Object.entries(uses).map(([k, v]) => [k, k.startsWith("sr:") ? 0 : v]));
      } else {
        patch.currentHp = s.rest.longRestHp === "all"
          ? ch.maxHp
          : Math.min(ch.maxHp, ch.currentHp + Math.ceil(ch.maxHp / 2));
        patch.slotsUsed = {};
        patch.usesUsed = {};
        patch.spellCasts = {};
        patch.concentration = deleteField();
        const usedDice = Number(ch.hitDiceUsed ?? 0);
        patch.hitDiceUsed = s.rest.longRestHitDice === "all" ? 0 : Math.max(0, usedDice - Math.max(1, Math.floor(ch.level / 2)));
        if (typeof ch.exhaustion === "number" && ch.exhaustion > 0) patch.exhaustion = ch.exhaustion - 1;
      }
      await updateDoc(cRef, patch);
    } catch {
      failed.push(r.name);
    }
  }
  return failed;
}

/** Link for creating a character at the campaign level (the builder may read these params). */
export const builderLink = (c: CampaignDoc) => `/builder?campaign=${encodeURIComponent(c.id)}&level=${c.level ?? 1}`;

// Maps saved for this campaign by the Maps page. The DM reads all; players may only query maps that are
// visibleToPlayers or that they created themselves (firestore.rules), so they get two merged listeners.
export function watchCampaignMaps(id: string, uid: string, isDm: boolean, cb: (maps: CampaignMap[]) => void, onError: (e: Error) => void) {
  const col = collection(db, "campaigns", id, "maps");
  const toMaps = (docs: { id: string; data: () => unknown }[]) =>
    docs.map((d) => ({ ...(d.data() as Omit<CampaignMap, "id">), id: d.id }));
  const sorted = (l: CampaignMap[]) => [...l].sort((a, b) => b.createdAt - a.createdAt);
  if (isDm) return onSnapshot(col, (s) => cb(sorted(toMaps(s.docs))), onError);
  let visible: CampaignMap[] = [];
  let own: CampaignMap[] = [];
  const emit = () => cb(sorted([...visible, ...own.filter((m) => !visible.some((v) => v.id === m.id))]));
  const u1 = onSnapshot(query(col, where("visibleToPlayers", "==", true)), (s) => { visible = toMaps(s.docs); emit(); }, onError);
  const u2 = onSnapshot(query(col, where("createdBy", "==", uid)), (s) => { own = toMaps(s.docs); emit(); }, onError);
  return () => { u1(); u2(); };
}

/** DM: show or hide a map for players. */
export const setMapVisible = (id: string, mapId: string, visible: boolean) =>
  updateDoc(doc(db, "campaigns", id, "maps", mapId), { visibleToPlayers: visible });

/** DM: allow homebrew / imported content-pack spells and options (settings.allowHomebrew, mirrored top-level). */
export const setAllowHomebrew = (id: string, allow: boolean) =>
  updateDoc(ref(id), { "settings.allowHomebrew": allow, allowHomebrew: allow });

/** Stable hash of a string, for seeded banners. */
export function hashString(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const CLASS_COLORS: Record<string, string> = {
  Barbarian: "#b5452f", Bard: "#ab5aa8", Cleric: "#8e9aa5", Druid: "#6b8f3a", Fighter: "#7a5a3c", Monk: "#4f8fb8",
  Paladin: "#c9a43a", Ranger: "#3f7a52", Rogue: "#555a64", Sorcerer: "#c2414c", Warlock: "#7a4fb0", Wizard: "#3a62b5",
};
export const classColor = (c?: string) => (c && CLASS_COLORS[c]) || "#4a4a55";

/** Local sample campaign for /campaigns/demo (no Firestore). */
export const DEMO_ID = "demo";
export const DEMO_DM = "demo-dm";
export const DEMO_CAMPAIGN: CampaignDoc = {
  id: DEMO_ID,
  name: "Die Ruinen von Schattenfels",
  description: "Eine Gruppe Abenteurer erkundet die vergessene Zwergenfestung unter dem Schattenfels – Gerüchte sprechen von einem erwachten Drachen.",
  ownerId: DEMO_DM,
  members: [DEMO_DM, "demo-p1", "demo-p2", "demo-p3", "demo-p4"],
  memberNames: { [DEMO_DM]: "Mira (DM)", "demo-p1": "Jonas", "demo-p2": "Lea", "demo-p3": "Felix", "demo-p4": "Sara" },
  characterRefs: [
    { uid: "demo-p1", characterId: "c1", name: "Thorin Eisenfaust", level: 5, className: "Fighter", species: "Dwarf" },
    { uid: "demo-p2", characterId: "c2", name: "Elara Mondlicht", level: 5, className: "Wizard", species: "Elf" },
    { uid: "demo-p3", characterId: "c3", name: "Pip Flinkfuß", level: 4, className: "Rogue", species: "Halfling" },
    { uid: "demo-p4", characterId: "c4", name: "Seraphine", level: 5, className: "Cleric", species: "Human" },
  ],
  createdAt: Date.UTC(2026, 10, 1),
  level: 5,
  activeMapId: "m1",
  settings: { ...DEFAULT_SETTINGS, startLevel: 3, multiclass: true, rest: { ...DEFAULT_SETTINGS.rest, playersMayRest: false } },
  notes: "Sitzung 4: Die Gruppe hat das Tor der Festung geöffnet.\n- NSC: Bruder Aldric (Händler, misstrauisch)\n- Quest: Finde den Runenschlüssel\n- Loot: 120 gp, Heiltrank ×2",
};
export const DEMO_INVENTORY: PartyInventory = {
  items: [
    { id: "i1", name: "Potion of Healing", qty: 3, weight: 0.5, notes: "2d4 + 2 HP", holder: "party" },
    { id: "i2", name: "Rope, Hempen (50 feet)", qty: 1, weight: 10, notes: "", holder: "demo-p1" },
    { id: "i3", name: "Runenschlüssel (Fragment)", qty: 1, notes: "Questgegenstand – leuchtet bei Zwergenrunen", holder: "demo-p2" },
    { id: "i4", name: "Thieves' Tools", qty: 1, weight: 1, notes: "", holder: "demo-p3" },
    { id: "i5", name: "Torch", qty: 6, weight: 1, notes: "", holder: "party" },
  ],
  coins: { cp: 34, sp: 120, ep: 0, gp: 245, pp: 3 },
};
export const DEMO_MAPS: CampaignMap[] = [
  { id: "m1", name: "Festungstor – Ebene 1", kind: "dungeon", seed: "schattenfels",
    data: JSON.stringify({ seed: "schattenfels", width: 48, height: 32, rooms: 9, theme: "dungeon" }), createdAt: 2, visibleToPlayers: true },
  { id: "m2", name: "Die Taverne zum Krummen Krug", kind: "dungeon", seed: "krug",
    data: JSON.stringify({ seed: "krug", width: 30, height: 22, rooms: 4, theme: "tavern" }), createdAt: 1 },
  { id: "m3", name: "Weltkarte Nordlande", kind: "azgaar", seed: "424242", createdAt: 0, visibleToPlayers: true },
];
