import { automationOf, enabled, setAll, type Automation } from "./automation";
import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { validCustomSheet } from "../rules/customBackground";
import { revisedLandTrack } from "../rules/druidLand";
import { resourcefulRest } from "../rules/resourceful";
import { getRules, getRuleset, loadRules, meetsMulticlass } from "../rules";
import { BACKGROUNDS_2014, CLASSES_2014, RACES_2014 } from "../rules/2014/data";
import { MULTICLASS_REQ } from "../rules/common";
import { classLevels, type AdvancementPolicy } from "../rules/multiclass";
import { hasPact, mixedDiceRest, rechargeLong, rechargeShort, tirelessRest } from "../rules/sheetProgression";
import {
  addDoc, arrayRemove, arrayUnion, collection, collectionGroup, deleteDoc, deleteField, doc, getDoc, getDocs, onSnapshot,
  query, runTransaction, serverTimestamp, setDoc, Timestamp, updateDoc, where,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import { db } from "./firebase";
import type { Campaign, Character, SavedMap } from "./types";
import { getClass } from "../data/srd";
import type { CoinLogEntry } from "./coins";

type CampaignErrorCode = "campaign" | "class" | "progression" | "invite" | "attachment" | "request" | "rest";

/** Keep Error.message for existing callers, but let open views re-render in the current locale. */
export class CampaignError extends Error {
  readonly code: CampaignErrorCode;
  readonly describe: () => string;
  constructor(code: CampaignErrorCode, describe: () => string) {
    super(describe());
    this.code = code;
    this.describe = describe;
  }
}

/** Only display known application errors, never SDK diagnostics. */
export function campaignError(error: unknown): string | undefined {
  return error instanceof CampaignError ? error.describe() : undefined;
}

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
  /** Portrait revision (src/lib/images.ts); 0 = none, missing = unknown (older refs). */
  portraitRev?: number;
}

export type AbilityMethod = "standard" | "pointbuy" | "roll";
export type HpMethod = "average" | "roll" | "max";

/** Campaign rules set by the DM in the setup wizard (campaign doc field `settings`, DM-only writes). */
export interface CampaignSettings {
  automation?: Automation;
  ruleset?: "5e-2014" | "5e-2024";
  startLevel: number;
  startGold: { mode: "fixed" | "class" | "rolled"; gp: number };
  startEquipment: "packages" | "gold";
  abilityMethods: AbilityMethod[];
  /** Players may change class/species/abilities/spells without DM approval (firestore.rules editLocked). */
  freeEdit: boolean;
  /** Players may add to / take from the group funds (firestore.rules state/inventory). Default off. */
  playersUseFunds?: boolean;
  /** Players see the other players' rolls in the campaign roll log (firestore.rules rollLog). Default on. */
  playersSeeRolls?: boolean;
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
  automation: setAll(true),
  ruleset: "5e-2024",
  startLevel: 1,
  startGold: { mode: "class", gp: 0 },
  startEquipment: "packages",
  abilityMethods: ["standard", "pointbuy", "roll"],
  freeEdit: false,
  playersUseFunds: false,
  playersSeeRolls: true,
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
  standard: { get label() { return tr("Standard", "Standard"); }, shortHours: 1, longHours: 8, get text() { return tr("Kurze Rast: 1 Stunde · Lange Rast: 8 Stunden", "Short rest: 1 hour · Long rest: 8 hours"); } },
  gritty: { get label() { return tr("Harter Realismus", "Gritty realism"); }, shortHours: 8, longHours: 168, get text() { return tr("Kurze Rast: 8 Stunden · Lange Rast: 7 Tage", "Short rest: 8 hours · Long rest: 7 days"); } },
  heroic: { get label() { return tr("Epischer Heldenmut", "Epic heroism"); }, shortHours: 1 / 12, longHours: 1, get text() { return tr("Kurze Rast: 5 Minuten · Lange Rast: 1 Stunde", "Short rest: 5 minutes · Long rest: 1 hour"); } },
};

export const settingsOf = (c: Pick<CampaignDoc, "settings" | "allowHomebrew" | "level">): CampaignSettings => {
  const s = c.settings ?? {};
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    automation: automationOf(s.automation),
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
  /** Invite link state (DM-only writes). Joining needs joinToken == invite.token while active and not expired. */
  invite?: CampaignInvite;
};

export interface CampaignInvite {
  active: boolean;
  token: string;
  expiresAt?: Timestamp | null;
}

/** Public invite card at invites/{token}: what a non-member may see before joining. */
export interface InviteCard {
  campaignId: string;
  name: string;
  description?: string;
  level?: number;
  dmName?: string;
  players?: number;
  createdAt?: number;
  active: boolean;
  expiresAt?: Timestamp | null;
  banner?: { palette: number; motif: number };
}

/** Join request for a character that does not fit the campaign rules (campaigns/{cid}/requests/{uid}__{charId}). */
export interface JoinRequest {
  id: string;
  uid: string;
  playerName: string;
  characterId: string;
  characterName: string;
  /** Detached sheets are private. Only the class names are needed for DM review. */
  classNames?: string[];
  level?: number;
  className?: string;
  species?: string;
  diffs: string[];
  status: "pending" | "approved" | "rejected";
  createdAt: number;
  decidedAt?: number;
  note?: string;
}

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
export interface PartyInventory { items: PartyItem[]; coins: Coins; coinLog?: CoinLogEntry[] }
export const EMPTY_INVENTORY: PartyInventory = { items: [], coins: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 } };

/** kind "azgaar": self-hosted world map (gzip chunks in maps/{id}/chunks, see azgaarStore). */
export type CampaignMap = Omit<SavedMap, "kind"> & {
  id: string;
  kind: SavedMap["kind"] | "azgaar";
  previewDataUrl?: string;
  visibleToPlayers?: boolean;
  createdBy?: string;
};

const displayName = (u: User) => u.displayName ?? tr("Unbekannt", "Unknown");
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
  const token = newInviteToken();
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
    invite: { active: true, token, expiresAt: null },
  };
  const id = (await addDoc(collection(db, "campaigns"), data)).id;
  await refreshInviteCard(id);
  return id;
}

/** DM: edit name/description/settings later ("Kampagnen-Einstellungen"). The campaign level is not reset. */
export async function saveCampaignSetup(id: string, name: string, description: string, settings: CampaignSettings) {
  await updateDoc(ref(id), { name, description, settings: clean(settings), allowHomebrew: settings.allowHomebrew });
  await syncInviteCard(id);
}

export const clampLevel = (n: number) => Math.max(1, Math.min(20, Math.round(n) || 1));

/* ---------- Invite links ---------- */

const inviteRef = (token: string) => doc(db, "invites", token);

/** 24 url-safe random characters (the rules require at least 16). */
export function newInviteToken() {
  const abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, (b) => abc[b & 63]).join("");
}

export const inviteUrl = (token: string) => `${location.origin}/join/${token}`;

/** Extracts a token from a pasted link ("…/join/<token>") or a bare code. */
export function parseInviteInput(input: string) {
  const s = input.trim();
  const m = /\/join\/([A-Za-z0-9_-]{16,})/.exec(s);
  if (m) return m[1];
  return /^[A-Za-z0-9_-]{16,}$/.test(s) ? s : "";
}

export const inviteExpired = (inv?: { expiresAt?: Timestamp | null }) =>
  !!inv?.expiresAt && inv.expiresAt.toMillis() <= Date.now();

/** Builds the public card for the campaign's current token (DM only). */
function makeInviteCard(c: CampaignDoc): InviteCard {
  const card: InviteCard = {
    campaignId: c.id,
    name: c.name,
    description: c.description ?? "",
    level: c.level ?? 1,
    dmName: c.memberNames?.[c.ownerId] ?? "",
    players: c.members.filter((m) => m !== c.ownerId).length,
    createdAt: c.createdAt ?? Date.now(),
    active: c.invite?.active === true,
    expiresAt: c.invite?.expiresAt ?? null,
  };
  if (c.settings?.banner) card.banner = { palette: c.settings.banner.palette, motif: c.settings.banner.motif };
  return card;
}

function refreshInviteCard(id: string) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref(id));
    if (!snap.exists()) return;
    const c = { ...(snap.data() as CampaignDoc), id };
    if (c.invite?.token) tx.set(inviteRef(c.invite.token), makeInviteCard(c));
  });
}

/** DM refresh; read and write together so a concurrent join or leave cannot be overwritten with a stale count. */
export async function syncInviteCard(id: string) {
  await refreshInviteCard(id).catch(() => {});
}

/** DM: switch the link on/off. Old campaigns without a link get a fresh one. */
export async function setInviteActive(c: CampaignDoc, active: boolean) {
  const token = c.invite?.token ?? newInviteToken();
  await updateDoc(ref(c.id), { invite: { active, token, expiresAt: c.invite?.expiresAt ?? null } });
  await syncInviteCard(c.id);
}

/** DM: new token – the old link stops working at once. */
export async function regenerateInvite(c: CampaignDoc) {
  const old = c.invite?.token;
  const token = newInviteToken();
  await updateDoc(ref(c.id), { invite: { active: c.invite?.active ?? true, token, expiresAt: c.invite?.expiresAt ?? null } });
  await syncInviteCard(c.id);
  if (old && old !== token) await deleteDoc(inviteRef(old)).catch(() => {});
  return token;
}

/** DM: optional expiry (null = never). */
export async function setInviteExpiry(c: CampaignDoc, date: Date | null) {
  const token = c.invite?.token ?? newInviteToken();
  await updateDoc(ref(c.id), {
    invite: { active: c.invite?.active ?? true, token, expiresAt: date ? Timestamp.fromDate(date) : null },
  });
  await syncInviteCard(c.id);
}

export async function getInviteCard(token: string): Promise<InviteCard | null> {
  const snap = await getDoc(inviteRef(token));
  return snap.exists() ? (snap.data() as InviteCard) : null;
}

// Joining must commit first: non-members cannot read the campaign in a transaction.
function refreshInvitePlayerCount(id: string) {
  return runTransaction(db, async (tx) => {
    const c = (await tx.get(ref(id))).data() as CampaignDoc | undefined;
    if (!c?.invite?.token) return;
    const cardRef = inviteRef(c.invite.token);
    const card = (await tx.get(cardRef)).data() as InviteCard | undefined;
    const players = c.members.filter((uid) => uid !== c.ownerId).length;
    if (card?.campaignId === id && card.players !== players) tx.update(cardRef, { players });
  });
}

/** Join with a link token (firestore.rules: only adding yourself, current token, link on, not expired). */
export async function joinWithToken(token: string, user: User) {
  const card = await getInviteCard(token);
  if (!card) throw new CampaignError("invite", () => tr("Dieser Einladungslink ist ungültig oder wurde ersetzt.", "This invite link is invalid or has been replaced."));
  if (!card.active) throw new CampaignError("invite", () => tr("Der DM hat den Einladungslink ausgeschaltet.", "The DM has disabled the invite link."));
  if (inviteExpired(card)) throw new CampaignError("invite", () => tr("Dieser Einladungslink ist abgelaufen.", "This invite link has expired."));
  try {
    await updateDoc(ref(card.campaignId), {
      members: arrayUnion(user.uid), [`memberNames.${user.uid}`]: displayName(user), joinToken: token,
    });
  } catch {
    // Already a member? Then reading works and joining is not needed.
    const snap = await getDoc(ref(card.campaignId)).catch(() => null);
    if (!snap?.exists()) throw new CampaignError("invite", () => tr("Beitritt nicht möglich – der Link ist nicht mehr gültig.", "Can’t join – the link is no longer valid."));
  }
  // A refresh failure must not report a committed membership as a failed join.
  await refreshInvitePlayerCount(card.campaignId).catch(() => {});
  return card.campaignId;
}

/** Can the signed-in user read this campaign (= is a member)? */
export async function readCampaign(id: string): Promise<CampaignDoc | null> {
  try {
    const snap = await getDoc(ref(id));
    return snap.exists() ? { ...(snap.data() as CampaignDoc), id } : null;
  } catch {
    return null;
  }
}

/** DM removes a player: their characters leave the party list, everyone else's stay (fresh read). */
export async function removeMember(c: CampaignDoc, uid: string) {
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref(c.id));
    const refs = ((snap.data() as CampaignDoc | undefined)?.characterRefs ?? []) as CharacterRef[];
    tx.update(ref(c.id), {
      members: arrayRemove(uid),
      [`memberNames.${uid}`]: deleteField(),
      characterRefs: clean(refs.filter((r) => r.uid !== uid)),
    });
  });
  await syncInviteCard(c.id);
}

/** DM-only in the UI. */
export async function setCampaignLevel(id: string, level: number) {
  await updateDoc(ref(id), { level: clampLevel(level) });
  await syncInviteCard(id);
}
export const setActiveMap = (id: string, mapId: string | null) =>
  updateDoc(ref(id), { activeMapId: mapId ?? deleteField() });

export const refFromCharacter = (uid: string, c: Character & { id: string }): CharacterRef => ({
  uid, characterId: c.id, name: c.name, level: c.level, className: c.className, species: c.species,
  portraitRev: c.portraitRev ?? 0,
});

/**
 * Changes the party list from the CURRENT campaign doc (transaction), so a stale snapshot never drops refs
 * that someone else added meanwhile. A player may have several characters; every change works per characterId.
 */
export async function updateRefs(id: string, fn: (refs: CharacterRef[]) => CharacterRef[]) {
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref(id));
    if (!snap.exists()) throw new CampaignError("attachment", () => tr("Kampagne nicht gefunden.", "Campaign not found."));
    const refs = ((snap.data() as CampaignDoc).characterRefs ?? []) as CharacterRef[];
    tx.update(ref(id), { characterRefs: clean(fn(refs)) });
  });
}

/** Recheck the live sheet and policy together. A stale request or party card never authorizes a class. */
export async function attachCharacter(id: string, r: CharacterRef) {
  const target = doc(db, "users", r.uid, "characters", r.characterId);
  await runTransaction(db, async tx => {
    const sheet = (await tx.get(target)).data() as Character | undefined;
    const camp = (await tx.get(ref(id))).data() as CampaignDoc | undefined;
    if (!sheet || !camp) throw new CampaignError("attachment", () => tr("Charakter oder Kampagne nicht gefunden.", "Character or campaign not found."));
    if (getRuleset(sheet) !== getRuleset(camp.settings)) throw new CampaignError("attachment", () => tr("Regelwerke stimmen nicht überein. Erstelle einen passenden Charakter.", "The rulesets don’t match. Create a character using the campaign rules."));
    if (sheet.campaignId && sheet.campaignId !== id) throw new CampaignError("attachment", () => tr("Dieser Charakter gehört bereits zu einer anderen Kampagne.", "This character already belongs to another campaign."));
    assertCampaignClasses(sheet, settingsOf(camp));
    const refs = (camp.characterRefs ?? []).filter(x => x.uid !== r.uid || x.characterId !== r.characterId);
    refs.push(refFromCharacter(r.uid, { ...sheet, id: r.characterId }));
    if (sheet.campaignId !== id) {
      tx.update(target, { campaignId: id, pendingLevelUp: deleteField(), pendingEdit: deleteField(), landRestCampaign: deleteField() });
    }
    tx.update(ref(id), { characterRefs: clean(refs) });
  });
}

/**
 * DM "Reparieren": characters whose doc says campaignId == this campaign but which are missing from the party
 * list (e.g. lost through an older leave/detach). Owner uid = users/{uid}/characters/{id}.
 */
export async function findOrphanCharacters(c: CampaignDoc): Promise<CharacterRef[]> {
  const snap = await getDocs(query(collectionGroup(db, "characters"), where("campaignId", "==", c.id)));
  const fresh = (await readCampaign(c.id)) ?? c;
  const listed = new Set((fresh.characterRefs ?? []).map((r) => r.characterId));
  return snap.docs
    .filter((d) => !listed.has(d.id))
    .map((d) => {
      const uid = d.ref.parent.parent?.id ?? "";
      return refFromCharacter(uid, { ...(d.data() as Character), id: d.id });
    })
    .filter((r) => r.uid && fresh.members.includes(r.uid));
}

/** DM: put the orphaned characters back into the party list. */
export const repairRefs = (id: string, missing: CharacterRef[]) =>
  updateRefs(id, (refs) => [...refs.filter((r) => !missing.some((m) => m.characterId === r.characterId)), ...missing]);

/** Clears a character's link to a campaign the owner can no longer read (left, removed or deleted). */
export const detachStale = (uid: string, characterId: string) =>
  updateDoc(doc(db, "users", uid, "characters", characterId), {
    campaignId: deleteField(), landRestCampaign: deleteField(), pendingLevelUp: deleteField(), pendingEdit: deleteField(),
  });

// Play state that a copy starts fresh with.
const PLAY_STATE = ["campaignId", "pendingEdit", "pendingLevelUp", "pendingHitDiceRecovery", "hitDiceSpent",
  "hunterRestAt", "xp", "coinLog", "portraitRev", "slotsUsed", "usesUsed", "hitDiceUsed", "spellCasts", "concentration",
  "deathSaves", "exhaustion", "inspiration", "conditions", "tempHp", "updatedAt", "landRestCampaign", "landRestAt"];

/** "Als Kopie hinzufügen": duplicates one of the caller's characters without campaign and play state. */
export async function copyCharacter(uid: string, c: Character & { id: string }) {
  const data: Record<string, unknown> = { ...c };
  delete data.id;
  for (const k of PLAY_STATE) delete data[k];
  data.name = tr(`${c.name} (Kopie)`, `${c.name} (copy)`);
  data.currentHp = c.maxHp;
  data.tempHp = 0;
  data.updatedAt = Date.now();
  data.copiedFrom = c.id;
  const newRef = await addDoc(collection(db, "users", uid, "characters"), clean(data));
  return { ...(clean(data) as unknown as Character), id: newRef.id };
}

/* ---------- Rules check and join requests ---------- */

type CampaignSheet = Pick<Character, "className" | "level" | "progression" | "abilities"> & { classes?: unknown[] };

function campaignClassNames(ch: CampaignSheet): string[] {
  if (ch.progression !== undefined) return classLevels(ch).map(row => row.className);
  if (!Array.isArray(ch.classes) || ch.classes.length < 2) return [ch.className];
  // Old imports used an array; never let an unrecognized row bypass the allowlist.
  const names = ch.classes.map(row => {
    const name = typeof row === "string" ? row : (row as { className?: string })?.className;
    if (!name) throw new CampaignError("progression", () => tr("Ungültige Klassenverteilung.", "Invalid class progression."));
    return name;
  });
  return [ch.className, ...names.filter(name => name !== ch.className)];
}

function classDifferences(names: string[], settings: AdvancementPolicy): string[] {
  // Validate request snapshots independently of the character (which a DM cannot yet read).
  if (!names.length || new Set(names).size !== names.length || names.some(name =>
    typeof name !== "string" || !name.trim() || (names.length > 1 && !Object.hasOwn(MULTICLASS_REQ, name)))) {
    throw new CampaignError("progression", () => tr("Ungültige Klassenverteilung.", "Invalid class progression."));
  }
  const diffs = names.length > 1 && !settings.multiclass ? ["Multiclassing ist nicht erlaubt"] : [];
  for (const name of names) {
    if (settings.allowedClasses?.length && !settings.allowedClasses.includes(name)) {
      diffs.push(`Klasse ${name} ist in dieser Kampagne nicht erlaubt`);
    }
  }
  return diffs;
}

function sheetClassDifferences(ch: CampaignSheet, settings: AdvancementPolicy) {
  const names = campaignClassNames(ch);
  const diffs = classDifferences(names, settings);
  if (Array.isArray(ch.classes) && ch.classes.length > 1 && ch.progression === undefined) {
    diffs.push("Die alte Klassenliste enthält keine gültige Stufenverteilung.");
  }
  if (names.length > 1) {
    const unmet = names.filter(name => !ch.abilities || !meetsMulticlass(name, ch.abilities));
    if (unmet.length) diffs.push("Attributvoraussetzungen fehlen: " + unmet.join(", "));
  }
  return diffs;
}

export function assertCampaignClasses(ch: CampaignSheet, settings: AdvancementPolicy & Pick<CampaignSettings, "ruleset">) {
  const diffs = sheetClassDifferences(ch, settings);
  if (diffs.length) throw new CampaignError("class", () => diffs.map((diff) => campaignDifference(diff, settings.ruleset)).join(" · "));
}

const legacyOptions = { classes: CLASSES_2014, species: RACES_2014, backgrounds: BACKGROUNDS_2014 };

/** A homebrew name may coincide with an unrelated rule label, e.g. a class named "Torch". */
export function campaignOption(kind: keyof typeof legacyOptions, name: string, edition?: CampaignSettings["ruleset"]) {
  const options = edition === "5e-2014" ? legacyOptions : getRules(edition);
  return options[kind].some((option) => option.name === name) ? term(name, edition) : name;
}

/** Join requests store differences as German sentences. Translate only known formats at display time. */
export function campaignDifference(diff: string, edition?: CampaignSettings["ruleset"]): string {
  switch (diff) {
    case "Multiclassing ist nicht erlaubt":
      return tr("Klassenkombinationen sind nicht erlaubt", "Multiclassing is not allowed");
    case "Die alte Klassenliste enthält keine gültige Stufenverteilung.":
      return tr(diff, "The old class list has no valid level distribution.");
    case "Ungültige Klassenverteilung.":
      return tr(diff, "Invalid class progression.");
    case "Regelwerke stimmen nicht überein – bitte einen neuen Charakter mit dem Kampagnenregelwerk erstellen.":
      return tr(diff, "The rulesets don’t match. Create a new character using the campaign rules.");
    case "Attributwerte wurden von Hand eingetragen":
      return tr(diff, "Ability scores were entered manually");
    case "Attributmethode unbekannt (Charakter aus einer älteren Version)":
      return tr(diff, "Unknown ability score method (character from an older version)");
    case "Eigener Hintergrund ist unvollständig oder ungültig":
      return tr(diff, "Custom background is incomplete or invalid");
  }
  const level = /^Level (\d+) statt Kampagnenlevel (\d+)$/.exec(diff);
  if (level) return tr(`Stufe ${level[1]} statt Kampagnenstufe ${level[2]}`, `Level ${level[1]} instead of campaign level ${level[2]}`);
  const unmet = /^Attributvoraussetzungen fehlen: (.+)$/.exec(diff);
  if (unmet) {
    const classes = unmet[1].split(", ").map((name) => campaignOption("classes", name, edition)).join(", ");
    return tr(`Attributvoraussetzungen fehlen: ${classes}`, `Ability score prerequisites not met: ${classes}`);
  }
  const denied = /^Klasse (.+) ist in dieser Kampagne nicht erlaubt$/.exec(diff);
  if (denied) {
    const name = campaignOption("classes", denied[1], edition);
    return tr(`Klasse ${name} ist in dieser Kampagne nicht erlaubt`, `The ${name} class is not allowed in this campaign`);
  }
  const method = /^Attributmethode (Standard Array|Point Buy|Würfeln) ist nicht erlaubt$/.exec(diff);
  if (method) {
    const name = method[1] === "Standard Array" ? tr("Standardwerte", "standard array")
      : method[1] === "Point Buy" ? tr("Punktekauf", "point buy") : tr("Würfeln", "rolling");
    return tr(`Attributmethode ${name} ist nicht erlaubt`, `Ability score method not allowed: ${name}`);
  }
  const option = /^(Spezies|Hintergrund) (.+) ist (nicht erlaubt|kein SRD-Inhalt \(Homebrew aus\))$/.exec(diff);
  if (option) {
    const kind = option[1] === "Spezies" ? (edition === "5e-2014" ? tr("Volk", "Race") : tr("Spezies", "Species")) : tr("Hintergrund", "Background");
    if (option[3] === "nicht erlaubt") {
      const name = campaignOption(option[1] === "Spezies" ? "species" : "backgrounds", option[2], edition);
      return tr(`${kind} ${name} ist nicht erlaubt`, `${kind} not allowed: ${name}`);
    }
    return tr(`${kind} ${option[2]} ist kein SRD-Inhalt (eigene Inhalte deaktiviert)`,
      `${kind} outside the SRD: ${option[2]} (homebrew disabled)`);
  }
  return diff;
}

const METHOD_FROM_CHAR: Record<string, AbilityMethod> = { array: "standard", standard: "standard", pointbuy: "pointbuy", roll: "roll" };
const METHOD_NAMES: Record<AbilityMethod, string> = { standard: "Standard Array", pointbuy: "Point Buy", roll: "Würfeln" };

/**
 * Differences between a character and the campaign rules, as German sentences (empty = fits).
 * srd: the SRD species/background names, so homebrew ones can be spotted.
 */
export function checkCharacter(
  ch: Character & { abilityMethod?: string; classes?: unknown[] },
  settings: CampaignSettings,
  campaignLevel: number,
  srd: { species: string[]; backgrounds: string[] },
): string[] {
  const diffs: string[] = [];
  if (getRuleset(ch) !== getRuleset(settings)) diffs.push("Regelwerke stimmen nicht überein – bitte einen neuen Charakter mit dem Kampagnenregelwerk erstellen.");
  if (ch.level !== campaignLevel) diffs.push(`Level ${ch.level} statt Kampagnenlevel ${campaignLevel}`);
  try {
    diffs.push(...sheetClassDifferences(ch, settings));
  } catch {
    diffs.push("Ungültige Klassenverteilung.");
  }
  if (settings.allowedSpecies?.length && !settings.allowedSpecies.includes(ch.species)) {
    diffs.push(`Spezies ${ch.species} ist nicht erlaubt`);
  }
  const custom = ch.customBackground !== undefined || ch.backgroundSkills !== undefined;
  if (settings.allowedBackgrounds?.length && (custom || !settings.allowedBackgrounds.includes(ch.background))) {
    diffs.push(`Hintergrund ${ch.background} ist nicht erlaubt`);
  }
  const method = ch.abilityMethod ? METHOD_FROM_CHAR[ch.abilityMethod] : undefined;
  if (!method) {
    diffs.push(ch.abilityMethod === "manual"
      ? "Attributwerte wurden von Hand eingetragen"
      : "Attributmethode unbekannt (Charakter aus einer älteren Version)");
  } else if (settings.abilityMethods?.length && !settings.abilityMethods.includes(method)) {
    diffs.push(`Attributmethode ${METHOD_NAMES[method]} ist nicht erlaubt`);
  }
  if (custom && settings.allowHomebrew && !validCustomSheet(ch, true)) {
    diffs.push("Eigener Hintergrund ist unvollständig oder ungültig");
  }
  if (!settings.allowHomebrew) {
    if (ch.species && !srd.species.includes(ch.species)) diffs.push(`Spezies ${ch.species} ist kein SRD-Inhalt (Homebrew aus)`);
    if (ch.background && (custom ? !validCustomSheet(ch, false) : !srd.backgrounds.includes(ch.background))) diffs.push(`Hintergrund ${ch.background} ist kein SRD-Inhalt (Homebrew aus)`);
  }
  return diffs;
}

const requestsCol = (cid: string) => collection(db, "campaigns", cid, "requests");

export async function requestJoin(cid: string, user: User, ch: Character & { id: string }, diffs: string[]) {
  const data: Omit<JoinRequest, "id"> = {
    uid: user.uid, playerName: displayName(user), characterId: ch.id, characterName: ch.name,
    level: ch.level, className: ch.className, classNames: campaignClassNames(ch), species: ch.species, diffs, status: "pending", createdAt: Date.now(),
  };
  await setDoc(doc(requestsCol(cid), `${user.uid}__${ch.id}`), clean(data));
}

/** DM: all requests of the campaign. */
export const watchRequests = (cid: string, cb: (list: JoinRequest[]) => void, onError?: (e: Error) => void) =>
  onSnapshot(requestsCol(cid),
    (s) => cb(s.docs.map((d) => ({ ...(d.data() as Omit<JoinRequest, "id">), id: d.id })).sort((a, b) => b.createdAt - a.createdAt)),
    (e) => onError?.(e));

/** Player: their own requests, read by id (the rules check the "{uid}__" id prefix, which a query cannot prove). */
export function watchOwnRequests(cid: string, uid: string, characterIds: string[], cb: (list: JoinRequest[]) => void) {
  const state: Record<string, JoinRequest> = {};
  const unsubs = characterIds.map((charId) => onSnapshot(doc(requestsCol(cid), `${uid}__${charId}`), (d) => {
    if (d.exists()) state[charId] = { ...(d.data() as Omit<JoinRequest, "id">), id: d.id }; else delete state[charId];
    cb(Object.values(state));
  }, () => {}));
  return () => unsubs.forEach((u) => u());
}

export async function decideRequest(cid: string, id: string, status: "approved" | "rejected", note = "") {
  const target = doc(requestsCol(cid), id);
  await runTransaction(db, async tx => {
    if (status === "approved") {
      const request = (await tx.get(target)).data() as JoinRequest | undefined;
      const camp = (await tx.get(ref(cid))).data() as CampaignDoc | undefined;
      if (!request?.className || !camp) throw new CampaignError("request", () => tr("Anfrage oder Kampagne nicht gefunden.", "Request or campaign not found."));
      const names = request.classNames ?? [request.className];
      if (!Array.isArray(names) || names[0] !== request.className) throw new CampaignError("progression", () => tr("Ungültige Klassenverteilung.", "Invalid class progression."));
      const diffs = classDifferences(names, settingsOf(camp));
      if (diffs.length) throw new CampaignError("class", () => diffs.map((diff) => campaignDifference(diff, camp.settings?.ruleset)).join(" · ") + tr(". Bitte zuerst die Kampagnenregeln anpassen.", ". Adjust the campaign rules first."));
    }
    tx.update(target, { status, decidedAt: Date.now(), note });
  });
}

export const deleteRequest = (cid: string, id: string) => deleteDoc(doc(requestsCol(cid), id));

/** ownUid: the signed-in user; only their own character doc gets its campaignId cleared. */
export async function detachCharacter(id: string, r: CharacterRef, ownUid: string) {
  // Only this one character leaves; the player's other characters stay in the party.
  await updateRefs(id, (refs) => refs.filter((x) => x.characterId !== r.characterId));
  if (r.uid === ownUid) {
    await detachStale(r.uid, r.characterId).catch(() => {});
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
    cb({ items: data?.items ?? [], coins: { ...EMPTY_INVENTORY.coins, ...(data?.coins ?? {}) }, coinLog: data?.coinLog ?? [] });
  }, onError);

// Firestore rejects undefined fields, so strip them before writing.
// Items only: coins and their log change through coins.ts changeGroupCoins (transaction), so an item edit
// never overwrites a coin change made at the same time.
export const saveInventory = (id: string, inv: PartyInventory) =>
  setDoc(invRef(id), JSON.parse(JSON.stringify({ items: inv.items })), { merge: true });

// DM-only data (campaigns/{id}/dm/*): hidden items and secret notes.
const dmRef = (id: string, name: string) => doc(db, "campaigns", id, "dm", name);

export const watchHiddenInventory = (id: string, cb: (inv: PartyInventory) => void, onError: (e: Error) => void) =>
  onSnapshot(dmRef(id, "inventory"), (d) => {
    const data = d.data() as Partial<PartyInventory> | undefined;
    cb({ items: data?.items ?? [], coins: { ...EMPTY_INVENTORY.coins, ...(data?.coins ?? {}) }, coinLog: data?.coinLog ?? [] });
  }, onError);
export const saveHiddenInventory = (id: string, inv: PartyInventory) =>
  setDoc(dmRef(id, "inventory"), JSON.parse(JSON.stringify({ items: inv.items })), { merge: true });

export const watchDmNotes = (id: string, cb: (notes: string) => void, onError: (e: Error) => void) =>
  onSnapshot(dmRef(id, "notes"), (d) => cb(String(d.data()?.text ?? "")), onError);
export const saveDmNotes = (id: string, text: string) => setDoc(dmRef(id, "notes"), { text, updatedAt: Date.now() });

/** A player leaves: first detach their own characters (member update), then remove themselves (leave rule). */
export async function leaveCampaign(c: CampaignDoc, uid: string) {
  const fresh = await readCampaign(c.id);
  const mine = (fresh?.characterRefs ?? c.characterRefs ?? []).filter((r) => r.uid === uid);
  if (mine.length) await updateRefs(c.id, (refs) => refs.filter((r) => r.uid !== uid));
  for (const r of mine) {
    await detachStale(uid, r.characterId).catch(() => {});
  }
  const campaignRef = ref(c.id);
  const removal = { members: arrayRemove(uid), [`memberNames.${uid}`]: deleteField() };
  try {
    await runTransaction(db, async (tx) => {
      const current = (await tx.get(campaignRef)).data() as CampaignDoc | undefined;
      if (!current?.members.includes(uid)) return;
      const cardRef = current.invite?.token ? inviteRef(current.invite.token) : null;
      const card = cardRef ? (await tx.get(cardRef)).data() as InviteCard | undefined : undefined;
      tx.update(campaignRef, removal);
      const players = current.members.filter((m) => m !== uid && m !== current.ownerId).length;
      if (cardRef && card?.campaignId === c.id && card.players !== players) tx.update(cardRef, { players });
    });
  } catch (error) {
    // Older rules may not permit the counter write yet. Keep the existing leave operation available.
    if ((error as { code?: string }).code !== "permission-denied") throw error;
    await updateDoc(campaignRef, removal);
  }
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
  // The campaign level rises first, then every character below it gets `pendingLevelUp`: its sheet opens the
  // guided level-up wizard (HP, subclass, ASI/feat, spells) for the player instead of a silent level bump.
  const target = Math.min(20, (c.level ?? 1) + 1);
  await setCampaignLevel(c.id, target);
  const failed: string[] = [];
  const refs = [...((await readCampaign(c.id))?.characterRefs ?? c.characterRefs ?? [])];
  for (const r of refs) {
    const cRef = doc(db, "users", r.uid, "characters", r.characterId);
    try {
      const snap = await getDoc(cRef);
      const ch = snap.data() as Character | undefined;
      if (!ch || ch.campaignId !== c.id) throw new Error("not linked");
      if (ch.level >= 20 || ch.level >= target) continue;
      await updateDoc(cRef, { pendingLevelUp: true, updatedAt: Date.now() });
    } catch {
      failed.push(r.name);
    }
  }
  return failed;
}

/** After a player's own level-up: refresh level/subclass on their party ref (rules: own refs only). */
export const refreshOwnRef = (id: string, characterId: string, patch: Partial<CharacterRef>) =>
  updateRefs(id, (refs) => refs.map((r) => (r.characterId === characterId ? { ...r, ...patch } : r)));

type RestSheet = Character & {
  hitDiceUsed?: number;
  exhaustion?: number;
  usesUsed?: Record<string, number>;
};

/** Whether the DM's party rest writes recovery to the sheets (automation area "resources"). */
export const restAutomatic = (c: Pick<CampaignDoc, "settings" | "allowHomebrew" | "level">) =>
  enabled(settingsOf(c).automation, "resources");

/** Manual party rest: every character with the sheet link the DM opens to adjust recovery by hand. */
export const manualRestParty = (c: CampaignDoc, uid: string) => (c.characterRefs ?? []).map(r => ({
  name: r.name,
  href: r.uid === uid ? `/sheet/${r.characterId}` : `/sheet/${r.uid}/${r.characterId}`,
}));

function restDuration(hours: number) {
  if (hours < 1) {
    const m = Math.round(hours * 60);
    return tr(`${m} ${m === 1 ? "Minute" : "Minuten"}`, `${m} ${m === 1 ? "minute" : "minutes"}`);
  }
  if (hours >= 24 && hours % 24 === 0) {
    const d = hours / 24;
    return tr(`${d} ${d === 1 ? "Tag" : "Tage"}`, `${d} ${d === 1 ? "day" : "days"}`);
  }
  return tr(`${hours} ${hours === 1 ? "Stunde" : "Stunden"}`, `${hours} ${hours === 1 ? "hour" : "hours"}`);
}

/** What the DM checks on each sheet when rest recovery is manual. Mirrors the automatic path, nothing more. */
export function manualRestSteps(s: CampaignSettings, kind: "short" | "long"): string[] {
  const old = s.ruleset === "5e-2014";
  const dice = old ? "Hit Dice" : "Hit Point Dice";
  if (kind === "short") return [
    tr(`Dauer laut Kampagne: ${restDuration(s.rest.shortHours)}.`, `Duration in this campaign: ${restDuration(s.rest.shortHours)}.`),
    tr("Trefferwürfel: Jeder Charakter darf verfügbare Trefferwürfel ausgeben; jeder Würfel heilt sein Ergebnis + Konstitutionsmodifikator. Die Spieler würfeln selbst.",
      `${dice}: each character may spend available ${dice}; each die heals its roll + Constitution modifier. Players roll themselves.`),
    tr("Paktmagie (Pact Magic): Verbrauchte Zauberplätze von Hexenmeistern zurücksetzen.",
      "Pact Magic: reset a Warlock's expended Pact Magic slots."),
    tr("Merkmale, die sich bei einer Kurzen Rast erholen, laut ihrem Text zurücksetzen (manche nur um einen Einsatz).",
      "Reset features that recover on a Short Rest as their text says (some regain only one use)."),
  ];
  const fullHp = s.rest.longRestHp === "all";
  const allDice = s.rest.longRestHitDice === "all";
  return [
    tr(`Dauer laut Kampagne: ${restDuration(s.rest.longHours)}.`, `Duration in this campaign: ${restDuration(s.rest.longHours)}.`),
    fullHp
      ? tr("Trefferpunkte auf das Maximum setzen.", "Set Hit Points to their maximum.")
      : tr("Trefferpunkte um die Hälfte des Maximums erhöhen (Kampagnenregel), höchstens bis zum Maximum.",
        "Raise Hit Points by half of their maximum (campaign rule), up to the maximum."),
    ...(old ? [tr("Ab Erschöpfungsstufe 4 gilt das halbierte TP-Maximum.", "From Exhaustion level 4 the Hit Point maximum is halved.")] : []),
    tr("Temporäre Trefferpunkte entfernen und Todesrettungswürfe zurücksetzen.", "Remove Temporary Hit Points and reset Death Saving Throws."),
    allDice
      ? tr("Alle verbrauchten Trefferwürfel zurückgeben (Kampagnenregel).", `Restore all spent ${dice} (campaign rule).`)
      : tr("Verbrauchte Trefferwürfel bis zur Hälfte der Charakterstufe zurückgeben (mindestens 1).",
        `Restore spent ${dice} up to half of the character's level (minimum 1).`),
    tr("Alle verbrauchten Zauberplätze zurücksetzen, auch Paktmagie, und laufende Konzentration beenden.",
      "Reset all expended spell slots, including Pact Magic, and end ongoing Concentration."),
    tr("Merkmale, die sich bei einer Kurzen oder Langen Rast erholen, laut ihrem Text zurücksetzen.",
      "Reset features that recover on a Short or Long Rest as their text says."),
    old
      ? tr("Erschöpfung (Exhaustion) um 1 Stufe senken, wenn der Charakter gegessen und getrunken hat.",
        "Lower Exhaustion by 1 level if the character has had food and drink.")
      : tr("Erschöpfung (Exhaustion) um 1 Stufe senken.", "Lower Exhaustion by 1 level."),
    ...(old ? [] : [tr("Einfallsreich (Resourceful, Mensch): Heldische Inspiration (Heroic Inspiration) erhalten, falls noch nicht vorhanden.",
      "Resourceful (Human): gain Heroic Inspiration if not already held.")]),
  ];
}

const REST_OFF = "rest-off";

/**
 * Use the live sheet and campaign settings for each party member. No short-rest die is spent for a player.
 * Each transaction rechecks the live resources switch, so a page opened before the DM switched it off never
 * bulk-writes; a switch during the run stops before the next member.
 */
export async function restParty(c: CampaignDoc, kind: "short" | "long") {
  const failed: string[] = [];
  const done: string[] = [];
  for (const r of c.characterRefs ?? []) {
    const cRef = doc(db, "users", r.uid, "characters", r.characterId);
    try {
      await runTransaction(db, async tx => {
        const ch = (await tx.get(cRef)).data() as RestSheet | undefined;
        const camp = (await tx.get(ref(c.id))).data() as CampaignDoc | undefined;
        if (camp && !restAutomatic(camp)) throw new Error(REST_OFF);
        if (!ch || ch.campaignId !== c.id || !camp) throw new Error("not linked");
        const { rest } = settingsOf(camp);
        const patch: Record<string, unknown> = { updatedAt: Date.now() };
        if (kind === "short") {
          if (ch.slotsUsed?.pact && hasPact(ch)) patch.slotsUsed = { ...ch.slotsUsed, pact: 0 };
          Object.assign(patch, tirelessRest(ch));
          const recharge = rechargeShort(ch, rest);
          if (Object.keys(recharge).length) patch.usesUsed = { ...ch.usesUsed, ...recharge };
        } else {
          const rules = await loadRules(ch.ruleset);
          const fatigue = Math.max(0, Math.min(6, ch.exhaustion ?? 0));
          const maxHp = rules.exhaustionMaxHp(ch.maxHp, fatigue);
          patch.currentHp = rest.longRestHp === "all" ? maxHp : Math.min(maxHp, ch.currentHp + Math.floor(maxHp / 2));
          patch.tempHp = 0;
          patch.deathSaves = { success: 0, fail: 0 };
          if (revisedLandTrack(ch)) {
            patch.landRestCampaign = c.id;
            patch.landRestAt = serverTimestamp();
          }
          patch.slotsUsed = {};
          patch.usesUsed = rechargeLong(ch);
          patch.spellCasts = {};
          patch.concentration = deleteField();
          if (ch.progression) {
            Object.assign(patch, mixedDiceRest(ch, rules, rest.longRestHitDice));
          } else {
            const used = Math.min(ch.level, ch.hitDiceUsed ?? 0);
            patch.hitDiceUsed = rest.longRestHitDice === "all" ? 0 : Math.max(0, used - Math.max(1, Math.floor(ch.level / 2)));
          }
          if (fatigue > 0) patch.exhaustion = fatigue - 1;
          // SRD 5.2.1 Human Resourceful; omitted when already held.
          Object.assign(patch, resourcefulRest(ch));
        }
        tx.update(cRef, patch);
      });
      done.push(r.name);
    } catch (error) {
      if (error instanceof Error && error.message === REST_OFF) {
        const names = done.join(", ");
        throw new CampaignError("rest", () => names
          ? tr(`Automatische Rast-Erholung ist ausgeschaltet. Bereits aktualisiert: ${names}. Alle anderen bitte manuell anpassen.`,
            `Automatic rest recovery is turned off. Already updated: ${names}. Adjust everyone else manually.`)
          : tr("Automatische Rast-Erholung ist ausgeschaltet. Es wurde nichts geändert – bitte die Bögen manuell anpassen.",
            "Automatic rest recovery is turned off. Nothing was changed. Adjust the sheets manually."));
      }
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
export const setPlayersSeeRolls = (id: string, on: boolean) =>
  updateDoc(ref(id), { "settings.playersSeeRolls": on });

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
  get name() { return tr("Die Ruinen von Schattenfels", "The Ruins of Shadowrock"); },
  get description() { return tr("Eine Gruppe Abenteurer erkundet die vergessene Zwergenfestung unter dem Schattenfels – Gerüchte sprechen von einem erwachten Drachen.", "A band of adventurers explores the forgotten dwarven fortress beneath Shadowrock. Rumor has it that a dragon has awakened."); },
  ownerId: DEMO_DM,
  members: [DEMO_DM, "demo-p1", "demo-p2", "demo-p3", "demo-p4"],
  memberNames: { [DEMO_DM]: "Mira", "demo-p1": "Jonas", "demo-p2": "Lea", "demo-p3": "Felix", "demo-p4": "Sara" },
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
  get notes() { return tr("Sitzung 4: Die Gruppe hat das Tor der Festung geöffnet.\n- NSC: Bruder Aldric (Händler, misstrauisch)\n- Auftrag: Finde den Runenschlüssel\n- Beute: 120 GM, 2 Heiltränke", "Session 4: The party opened the fortress gate.\n- NPC: Brother Aldric (merchant, suspicious)\n- Quest: Find the rune key\n- Loot: 120 gp, 2 potions of healing"); },
};
export const DEMO_INVENTORY: PartyInventory = {
  items: [
    { id: "i1", get name() { return tr("Heiltrank", "Potion of Healing"); }, qty: 3, weight: 0.5, get notes() { return tr("2W4 + 2 TP", "2d4 + 2 HP"); }, holder: "party" },
    { id: "i2", get name() { return tr("Hanfseil (50 Fuß)", "Hempen rope (50 feet)"); }, qty: 1, weight: 10, notes: "", holder: "demo-p1" },
    { id: "i3", get name() { return tr("Runenschlüssel (Fragment)", "Rune key (fragment)"); }, qty: 1, get notes() { return tr("Questgegenstand – leuchtet bei Zwergenrunen", "Quest item – glows near dwarven runes"); }, holder: "demo-p2" },
    { id: "i4", get name() { return tr("Diebeswerkzeug", "Thieves’ tools"); }, qty: 1, weight: 1, notes: "", holder: "demo-p3" },
    { id: "i5", get name() { return tr("Fackel", "Torch"); }, qty: 6, weight: 1, notes: "", holder: "party" },
  ],
  coins: { cp: 34, sp: 120, ep: 0, gp: 245, pp: 3 },
};
export const DEMO_MAPS: CampaignMap[] = [
  { id: "m1", get name() { return tr("Festungstor – Ebene 1", "Fortress gate – Level 1"); }, kind: "dungeon", seed: "schattenfels",
    data: JSON.stringify({ seed: "schattenfels", width: 48, height: 32, rooms: 9, theme: "dungeon" }), createdAt: 2, visibleToPlayers: true },
  { id: "m2", get name() { return tr("Die Taverne zum Krummen Krug", "The Crooked Tankard Tavern"); }, kind: "dungeon", seed: "krug",
    data: JSON.stringify({ seed: "krug", width: 30, height: 22, rooms: 4, theme: "tavern" }), createdAt: 1 },
  { id: "m3", get name() { return tr("Weltkarte Nordlande", "World map of the Northlands"); }, kind: "azgaar", seed: "424242", createdAt: 0, visibleToPlayers: true },
];
