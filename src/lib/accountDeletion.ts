// Self-service account deletion on the Spark plan (no Cloud Functions): the signed-in client deletes every
// document it owns or authored, in batches of at most 400, and finally the caller deletes the Firebase Auth
// user. Every step lists what is still there, so an interrupted run simply continues when started again.
//
// Takes the Firestore instance as a parameter (no import of ./firebase) so the rules tests can run it against
// the emulator. The list of what is removed is documented in README.md › "Konto löschen".
//
// Rule exceptions this relies on (firestore.rules): while users/{uid}/profile/main.deletingAt is set
// ("accountDeleting()"), the user may delete their own solo rolls, character history, feedback reports and
// screenshot chunks, maps they added to a campaign, and – once they are no longer a member – their own
// campaign rolls and roll-log entries. A DM may delete a campaign's locked rolls while campaign.deleting is set.
import { tr } from "../i18n/locale.ts";
import {
  arrayUnion, collection, collectionGroup, deleteDoc, deleteField, doc, getDoc, getDocs, query, runTransaction,
  serverTimestamp, setDoc, updateDoc, where, writeBatch,
  type DocumentReference, type Firestore,
} from "firebase/firestore";

export type ProgressFn = (step: string) => void;

const BATCH = 400;

/** Deletes the given documents in batched writes (<= 400 per batch). Returns how many were deleted. */
export async function deleteRefs(db: Firestore, refs: DocumentReference[]) {
  for (let i = 0; i < refs.length; i += BATCH) {
    const batch = writeBatch(db);
    for (const r of refs.slice(i, i + BATCH)) batch.delete(r);
    await batch.commit();
  }
  return refs.length;
}

const listRefs = async (db: Firestore, path: string) => (await getDocs(collection(db, path))).docs.map((d) => d.ref);

/** Every document of a collection plus the named subcollections of each document (children first). */
async function treeRefs(db: Firestore, path: string, subs: string[] = []) {
  const parents = await listRefs(db, path);
  const children: DocumentReference[] = [];
  for (const p of parents) for (const s of subs) children.push(...await listRefs(db, `${p.path}/${s}`));
  return { children, parents };
}

/* ---------- overview for the confirmation dialog ---------- */

export interface CampaignSummary {
  id: string; name: string; players: number;
  /** Other members who could take over as DM (uid + display name). */
  heirs: { uid: string; name: string }[];
}
export interface AccountSummary {
  characters: { id: string; name: string }[];
  /** Campaigns the user leads: deleted together with the account. */
  dmCampaigns: CampaignSummary[];
  /** Campaigns the user plays in: left, own traces removed. */
  playerCampaigns: CampaignSummary[];
  feedback: number;
}

export async function summarizeAccount(db: Firestore, uid: string): Promise<AccountSummary> {
  const [chars, camps, fb] = await Promise.all([
    getDocs(collection(db, "users", uid, "characters")),
    getDocs(query(collection(db, "campaigns"), where("members", "array-contains", uid))),
    getDocs(query(collection(db, "feedback"), where("uid", "==", uid))).catch(() => null),
  ]);
  const toSummary = (d: { id: string; data: () => Record<string, unknown> }): CampaignSummary => {
    const c = d.data() as { name?: string; ownerId?: string; members?: string[]; memberNames?: Record<string, string> };
    const others = (c.members ?? []).filter((m) => m !== c.ownerId);
    return {
      id: d.id, name: String(c.name ?? d.id), players: others.length,
      heirs: others.filter((m) => m !== uid).map((m) => ({ uid: m, name: c.memberNames?.[m] ?? tr("Unbekannt", "Unknown") })),
    };
  };
  return {
    characters: chars.docs.map((d) => ({ id: d.id, name: String(d.data().name ?? tr("Unbenannt", "Unnamed")) })),
    dmCampaigns: camps.docs.filter((d) => d.data().ownerId === uid).map(toSummary),
    playerCampaigns: camps.docs.filter((d) => d.data().ownerId !== uid).map(toSummary),
    feedback: fb?.size ?? 0,
  };
}

/* ---------- campaigns the user leads ---------- */

interface CoinLogLike { by?: string; byName?: string; [k: string]: unknown }

/**
 * DM: deletes a campaign with everything below it (maps + chunks, locked rolls, roll log, join requests,
 * DM-only data, shared state, presets, the public invite card). Players keep their characters; their sheets
 * drop the stale campaign link on their next visit. With `scrubDm` (account deletion) the DM's own traces in
 * the party's character sheets – change-history entries and coin-log authorship – are removed first.
 */
export async function deleteCampaignTree(db: Firestore, cid: string, uid: string,
  opts: { scrubDm?: boolean; onProgress?: ProgressFn } = {}) {
  const say = opts.onProgress ?? (() => {});
  const campRef = doc(db, "campaigns", cid);
  const snap = await getDoc(campRef);
  if (!snap.exists()) return;
  const camp = snap.data() as { name?: string; ownerId: string; deleting?: boolean; invite?: { token?: string } };
  if (camp.ownerId !== uid) throw new Error(tr("Nur die Spielleitung kann diese Kampagne löschen.", "Only the DM can delete this campaign."));
  const label = tr(`Kampagne „${camp.name ?? cid}“`, `Campaign “${camp.name ?? cid}”`);
  // The marker lets the DM delete the players' locked rolls (firestore.rules campaigns/{cid}/rolls).
  if (!camp.deleting) await updateDoc(campRef, { deleting: true });

  if (opts.scrubDm) {
    say(`${label}: ${tr("deine Einträge in den Charakterbögen der Gruppe", "your entries on party members’ character sheets")}`);
    await scrubDmTraces(db, cid, uid);
  }

  say(`${label}: ${tr("Karten", "maps")}`);
  const maps = await treeRefs(db, `campaigns/${cid}/maps`, ["chunks"]);
  await deleteRefs(db, maps.children);
  await deleteRefs(db, maps.parents);
  for (const sub of ["rolls", "rollLog", "requests", "dm", "presets"]) {
    say(`${label}: ${SUB_LABELS[sub]}`);
    await deleteRefs(db, await listRefs(db, `campaigns/${cid}/${sub}`));
  }
  say(`${label}: ${tr("Inventar und gemeinsamer Stand", "inventory and shared state")}`);
  await deleteRefs(db, await listRefs(db, `campaigns/${cid}/state`));
  if (camp.invite?.token) await deleteDoc(doc(db, "invites", camp.invite.token)).catch(() => {});
  await deleteDoc(campRef);
}

/** DM (while still DM): their change-history entries and coin-log authorship in the party's character sheets. */
async function scrubDmTraces(db: Firestore, cid: string, uid: string) {
  const party = await getDocs(query(collectionGroup(db, "characters"), where("campaignId", "==", cid)));
  for (const ch of party.docs) {
    if (ch.ref.parent.parent?.id === uid) continue; // own characters go with the account
    const hist = await getDocs(query(collection(db, `${ch.ref.path}/history`), where("by", "==", uid)));
    await deleteRefs(db, hist.docs.map((d) => d.ref));
    const log = (ch.data().coinLog ?? []) as CoinLogLike[];
    if (log.some((e) => e.by === uid)) {
      await updateDoc(ch.ref, { coinLog: log.map((e) => (e.by === uid ? stripAuthor(e, "DM") : e)) });
    }
  }
}

/**
 * DM: hands a campaign to another member instead of deleting it (account deletion). First, while still DM,
 * the DM's traces in the party's sheets are removed and maps they added are credited to the new DM; then one
 * transaction sets the new ownerId (maps and presets included) and puts the new DM's name on the public invite card. The old DM is a
 * plain member afterwards and leaves like any player (leaveAsPlayer). Campaign content (notes, DM notes,
 * maps, inventory) stays with the group.
 */
export async function handOverCampaign(db: Firestore, cid: string, uid: string, newOwner: string, onProgress: ProgressFn = () => {}) {
  const campRef = doc(db, "campaigns", cid);
  const snap = await getDoc(campRef);
  if (!snap.exists()) return;
  const camp = snap.data() as CampaignLike & { name?: string; memberNames?: Record<string, string> };
  if (camp.ownerId !== uid) return; // already handed over (resumed run)
  if (newOwner === uid || !camp.members.includes(newOwner)) throw new Error(tr("Die neue Spielleitung ist kein Mitglied der Kampagne.", "The new DM is not a member of this campaign."));
  const heir = camp.memberNames?.[newOwner] ?? tr("ein Mitglied", "a member");
  onProgress(tr(`Kampagne „${camp.name ?? cid}“ an ${heir} übergeben`, `Transfer campaign “${camp.name ?? cid}” to ${heir}`));
  await scrubDmTraces(db, cid, uid);
  for (const sub of ["maps", "presets"]) {
    const own = await getDocs(query(collection(db, "campaigns", cid, sub), where("createdBy", "==", uid)));
    for (const m of own.docs) await updateDoc(m.ref, { createdBy: newOwner });
  }
  await runTransaction(db, async (tx) => {
    const c = (await tx.get(campRef)).data() as typeof camp | undefined;
    if (!c || c.ownerId !== uid) return;
    const cardRef = c.invite?.token ? doc(db, "invites", c.invite.token) : null;
    const card = cardRef ? (await tx.get(cardRef)).data() as { campaignId?: string } | undefined : undefined;
    // Card first while the caller is still DM in the rules' view (get() sees the state before this write).
    if (cardRef && card?.campaignId === cid) {
      tx.update(cardRef, { dmName: c.memberNames?.[newOwner] ?? "", players: c.members.filter((m) => m !== newOwner).length });
    }
    tx.update(campRef, { ownerId: newOwner });
  });
}

const SUB_LABELS: Record<string, string> = {
  get rolls() { return tr("gesperrte Würfe", "locked rolls"); },
  get rollLog() { return tr("Würfelprotokoll", "roll log"); },
  get requests() { return tr("Beitrittsanfragen", "join requests"); },
  get dm() { return tr("DM-Notizen und versteckter Geldbeutel", "DM notes and hidden purse"); },
  get presets() { return tr("Vorlagen", "presets"); },
};

const stripAuthor = (e: CoinLogLike, byName: string) => {
  const rest = { ...e };
  delete rest.by;
  return { ...rest, byName };
};

/**
 * DM housekeeping: party-inventory items held by someone who is no longer a member go back to the group,
 * and coin-log entries of former members lose their uid and name. Runs when the DM opens the campaign,
 * so data of a deleted (or removed) player does not linger in DM-owned documents.
 */
export async function scrubFormerMembers(db: Firestore, cid: string) {
  const campRef = doc(db, "campaigns", cid);
  const changed = await runTransaction(db, async (tx) => {
    const camp = (await tx.get(campRef)).data() as { members?: string[] } | undefined;
    if (!camp?.members) return 0;
    const members = new Set(camp.members);
    const refs = [doc(db, "campaigns", cid, "state", "inventory"), doc(db, "campaigns", cid, "dm", "inventory")];
    const snaps = await Promise.all(refs.map((r) => tx.get(r)));
    let n = 0;
    snaps.forEach((s, i) => {
      if (!s.exists()) return;
      const data = s.data() as { items?: { holder?: string }[]; coinLog?: CoinLogLike[] };
      const patch = scrubInventory(data, members);
      if (patch) { tx.update(refs[i], patch); n++; }
    });
    return n;
  });
  return changed;
}

/** Pure part of scrubFormerMembers: the fields to write, or null when nothing refers to a former member. */
export function scrubInventory(data: { items?: { holder?: string }[]; coinLog?: CoinLogLike[] }, members: Set<string>) {
  const gone = (u?: string) => !!u && u !== "party" && !members.has(u);
  const patch: Record<string, unknown> = {};
  if ((data.items ?? []).some((it) => gone(it.holder))) {
    patch.items = (data.items ?? []).map((it) => (gone(it.holder) ? { ...it, holder: "party" } : it));
  }
  if ((data.coinLog ?? []).some((e) => gone(e.by))) {
    patch.coinLog = (data.coinLog ?? []).map((e) => (gone(e.by) ? stripAuthor(e, "Ehemaliges Mitglied") : e));
  }
  return Object.keys(patch).length ? patch : null;
}

/* ---------- campaigns the user plays in ---------- */

interface CampaignLike {
  ownerId: string; members: string[]; characterRefs?: { uid: string }[]; invite?: { token?: string };
}

/** Player: removes their maps and join requests, takes their characters out of the party and leaves. */
async function leaveAsPlayer(db: Firestore, cid: string, uid: string) {
  const campRef = doc(db, "campaigns", cid);
  const maps = await getDocs(query(collection(db, "campaigns", cid, "maps"), where("createdBy", "==", uid)));
  for (const m of maps.docs) {
    await deleteRefs(db, await listRefs(db, `${m.ref.path}/chunks`));
    await deleteDoc(m.ref);
  }
  const reqs = await getDocs(query(collection(db, "campaigns", cid, "requests"), where("uid", "==", uid)));
  await deleteRefs(db, reqs.docs.map((d) => d.ref));
  // Party list first (member rule: own refs only), then the membership itself (leave rule).
  await runTransaction(db, async (tx) => {
    const c = (await tx.get(campRef)).data() as CampaignLike | undefined;
    const refs = c?.characterRefs ?? [];
    if (c && refs.some((r) => r.uid === uid)) tx.update(campRef, { characterRefs: refs.filter((r) => r.uid !== uid) });
  });
  // Leave rule: only members and the own memberNames entry change; the invite card's player count follows.
  try {
    await runTransaction(db, async (tx) => {
      const c = (await tx.get(campRef)).data() as CampaignLike | undefined;
      if (!c?.members.includes(uid)) return;
      const cardRef = c.invite?.token ? doc(db, "invites", c.invite.token) : null;
      const card = cardRef ? (await tx.get(cardRef)).data() as { campaignId?: string; players?: number } | undefined : undefined;
      tx.update(campRef, { members: c.members.filter((m) => m !== uid), [`memberNames.${uid}`]: deleteField() });
      const players = c.members.filter((m) => m !== uid && m !== c.ownerId).length;
      if (cardRef && card?.campaignId === cid && card.players !== players) tx.update(cardRef, { players });
    });
  } catch (error) {
    if ((error as { code?: string }).code !== "permission-denied") throw error;
    const c = (await getDoc(campRef)).data() as CampaignLike | undefined;
    if (c?.members.includes(uid)) await updateDoc(campRef, { members: c.members.filter((m) => m !== uid), [`memberNames.${uid}`]: deleteField() });
  }
}

/** Former member: their locked rolls and roll-log entries in that campaign (allowed only after leaving). */
async function deleteCampaignTraces(db: Firestore, cid: string, uid: string) {
  for (const sub of ["rolls", "rollLog"]) {
    const s = await getDocs(query(collection(db, "campaigns", cid, sub), where("uid", "==", uid)));
    await deleteRefs(db, s.docs.map((d) => d.ref));
  }
}

/* ---------- the whole account ---------- */

/** Collections under users/{uid} with the subcollections of their documents. "profile" is handled last. */
const USER_TREE: [string, string[]][] = [
  ["characters", ["history", "portrait"]],
  ["rolls", []],
  ["content", ["items"]],
  ["maps", ["chunks"]],
  ["presets", []],
  ["avatar", []],
];

/** Per campaign the user leads: "delete", or the uid of the member who takes over as DM. */
export type DmCampaignChoices = Record<string, "delete" | string>;

/**
 * Deletes every Firestore document of the account `uid` (the signed-in user of `db`). Campaigns the user
 * leads are handed over (`choices[cid]` = new DM's uid) or deleted with all their data (`"delete"`, the
 * default for a campaign without a choice – the dialog requires one for each); campaigns they play in are
 * left. Resumable: run it again after an interruption. The caller deletes the Firebase Auth user afterwards.
 */
export async function deleteAccountData(db: Firestore, uid: string, onProgress: ProgressFn = () => {},
  choices: DmCampaignChoices = {}) {
  const profileRef = doc(db, "users", uid, "profile", "main");
  const camps = await getDocs(query(collection(db, "campaigns"), where("members", "array-contains", uid)));
  const previous = ((await getDoc(profileRef)).data()?.deletingCampaigns ?? []) as string[];
  const allIds = [...new Set([...previous, ...camps.docs.map((d) => d.id)])];

  onProgress(tr("Löschung vorbereiten", "Preparing to delete your account"));
  // Marker first: it unlocks the narrow delete rules and remembers the campaigns for a resumed run.
  await setDoc(profileRef, {
    deletingAt: serverTimestamp(), ...(allIds.length ? { deletingCampaigns: arrayUnion(...allIds) } : {}),
  }, { merge: true });

  const handedOver = new Set<string>();
  for (const c of camps.docs) {
    if (c.data().ownerId !== uid) continue;
    const heir = choices[c.id];
    if (heir && heir !== "delete") {
      await handOverCampaign(db, c.id, uid, heir, onProgress);
      handedOver.add(c.id);
    } else {
      await deleteCampaignTree(db, c.id, uid, { scrubDm: true, onProgress });
    }
  }
  for (const c of camps.docs) {
    if (c.data().ownerId === uid && !handedOver.has(c.id)) continue;
    const name = String(c.data().name ?? c.id);
    onProgress(tr(`Kampagne „${name}“ verlassen`, `Leave campaign “${name}”`));
    await leaveAsPlayer(db, c.id, uid);
  }
  onProgress(tr("Deine Würfe in Kampagnen", "Your campaign rolls"));
  for (const cid of allIds) await deleteCampaignTraces(db, cid, uid);

  onProgress(tr("Feedback-Meldungen und Screenshots", "Feedback reports and screenshots"));
  const shots = await getDocs(query(collectionGroup(db, "shot"), where("uid", "==", uid)));
  await deleteRefs(db, shots.docs.map((d) => d.ref));
  const reports = await getDocs(query(collection(db, "feedback"), where("uid", "==", uid)));
  await deleteRefs(db, reports.docs.map((d) => d.ref));

  for (const [coll, subs] of USER_TREE) {
    onProgress(USER_LABELS[coll]);
    const t = await treeRefs(db, `users/${uid}/${coll}`, subs);
    await deleteRefs(db, t.children);
    await deleteRefs(db, t.parents);
  }
  onProgress(tr("Profil", "Profile"));
  await deleteRefs(db, (await listRefs(db, `users/${uid}/profile`)).filter((r) => r.id !== "main"));
  await deleteDoc(profileRef);
}

const USER_LABELS: Record<string, string> = {
  get characters() { return tr("Charaktere, Porträts und Änderungsverläufe", "Characters, portraits and change history"); },
  get rolls() { return tr("Würfe ohne Kampagne", "Rolls outside campaigns"); },
  get content() { return tr("Inhaltspakete", "Content packs"); },
  get maps() { return tr("Karten", "Maps"); },
  get presets() { return tr("Kartenvorlagen", "Map presets"); },
  get avatar() { return tr("Profilbild", "Profile picture"); },
};

/** Browser storage that belongs to the signed-in person (device settings such as the dice animation stay). */
export const PERSONAL_STORAGE_KEYS = ["tavern.diceHistory", "tavern.initiative"];
