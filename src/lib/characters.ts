import { LAND_CIRCLE, landTerrains, revisedLand } from "../rules/druidLand";
import {
  addDoc, collection, deleteDoc, deleteField, doc, onSnapshot, orderBy, query, runTransaction, serverTimestamp, setDoc, updateDoc,
} from "firebase/firestore";
import { db } from "./firebase";
import type { Character, HistoryEntry, PendingEdit } from "./types";

export const charactersRef = (uid: string) => collection(db, "users", uid, "characters");
export const characterRef = (uid: string, id: string) => doc(db, "users", uid, "characters", id);
/** A fresh character id, e.g. for a builder draft whose rolls must survive a reload. */
export const newCharacterId = (uid: string) => doc(charactersRef(uid)).id;

// Firestore rejects undefined values (also nested), and the id lives in the document path.
const clean = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

/** Creates or overwrites a character and returns its id. */
export async function saveCharacter(uid: string, character: Character, id?: string) {
  const data = clean(Object.fromEntries(
    Object.entries({ ...character, ownerId: uid, updatedAt: Date.now() })
      .filter(([key, value]) => key !== "id" && value !== undefined),
  ));
  if (id) {
    await setDoc(characterRef(uid, id), data);
    return id;
  }
  return (await addDoc(charactersRef(uid), data)).id;
}

export const patchCharacter = (uid: string, id: string, patch: Partial<Character>) =>
  updateDoc(characterRef(uid, id), { ...patch, updatedAt: Date.now() });

/** Writes only the given keys; undefined values delete the field. */
export const updateCharacterFields = (uid: string, id: string, fields: Record<string, unknown>) =>
  updateDoc(characterRef(uid, id), {
    ...Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v === undefined ? deleteField() : clean(v)])),
    updatedAt: Date.now(),
  });

export const removeCharacter = (uid: string, id: string) => deleteDoc(characterRef(uid, id));

// ---- Change history: users/{uid}/characters/{id}/history (owner + campaign DM, append-only) ----
const historyCol = (uid: string, id: string) => collection(db, "users", uid, "characters", id, "history");

/** Appends a history entry with server time. Errors are swallowed: the log must never block a save. */
export async function logChange(
  uid: string, id: string, by: string, byName: string | undefined, changes: string[],
  extra: { pending?: boolean; summary?: string } = {},
) {
  if (!changes.length) return;
  try {
    await addDoc(historyCol(uid, id), {
      by, byName: byName ?? "", changes, pending: !!extra.pending, summary: extra.summary ?? "", at: serverTimestamp(),
    });
  } catch { /* ignore */ }
}

export const watchHistory = (uid: string, id: string, cb: (list: HistoryEntry[]) => void, onError?: (e: Error) => void) =>
  onSnapshot(query(historyCol(uid, id), orderBy("at", "desc")),
    (s) => cb(s.docs.map((d) => ({ ...(d.data() as HistoryEntry), id: d.id }))), (e) => onError?.(e));

/** DM: apply a player's pending mechanical change and log it. */
export async function applyPendingEdit(uid: string, id: string, pending: PendingEdit, dmUid: string, dmName?: string) {
  const target = characterRef(uid, id);
  await runTransaction(db, async tx => {
    const current = (await tx.get(target)).data() as Character | undefined;
    if (!current || current.pendingEdit?.at !== pending.at || current.pendingEdit.by !== pending.by) {
      throw new Error("Der Änderungsantrag ist nicht mehr aktuell.");
    }
    const change = current.pendingEdit.changes;
    const after = { ...current, ...change };
    const fields: Record<string, unknown> = { ...change, pendingEdit: deleteField(), updatedAt: Date.now() };
    // A rebuild can invalidate previously selected Land options or a DM-rest
    // release that was set after the original request. Use the actual sheet state.
    if (after.landTerrain === null || (current.landTerrain && !landTerrains(after.ruleset, after.className, after.level, after.subclass).length)) {
      fields.landTerrain = deleteField();
    }
    if (after.landBonusCantrip === null || (current.landBonusCantrip
      && !(after.ruleset === "5e-2014" && after.className === "Druid" && after.subclass === LAND_CIRCLE && after.level >= 2))) {
      fields.landBonusCantrip = deleteField();
    }
    if (current.landRestCampaign && !revisedLand(after)) fields.landRestCampaign = deleteField();
    tx.update(target, fields);
  });
  await logChange(uid, id, dmUid, dmName, Object.keys(pending.changes), { summary: [`Freigegeben (Antrag von ${pending.byName || "Spieler"})`, pending.changes.landTerrain, pending.changes.landBonusCantrip].filter(Boolean).join(" · ") });
}

/** DM: reject a pending change. */
export async function rejectPendingEdit(uid: string, id: string, pending: PendingEdit, dmUid: string, dmName?: string) {
  await updateCharacterFields(uid, id, { pendingEdit: undefined });
  await logChange(uid, id, dmUid, dmName, Object.keys(pending.changes), { summary: "Abgelehnt" });
}

export const FIELD_LABELS: Record<string, string> = {
  name: "Name", className: "Klasse", subclass: "Subklasse", landTerrain: "Circle-Gelände", landBonusCantrip: "Bonus-Cantrip", species: "Spezies", background: "Hintergrund",
  level: "Level", abilities: "Attribute", abilityBase: "Attribute (Basis)", abilityBonus: "Attributsboni",
  abilitySlots: "Attributsverteilung", abilityMethod: "Attributmethode", abilityRolls: "Würfe", rollScope: "Würfe",
  maxHp: "Max. HP", currentHp: "HP", ac: "AC", speed: "Speed", skillProficiencies: "Skills", savingThrows: "Saving Throws",
  spells: "Zauber", equipment: "Ausrüstung", features: "Merkmale", notes: "Notizen", expertise: "Expertise",
  appearance: "Aussehen", backstory: "Hintergrundgeschichte",
};
export const labelKeys = (keys: string[]) => [...new Set(keys.map((k) => FIELD_LABELS[k] ?? k))].join(", ");
