import {
  addDoc, collection, deleteDoc, deleteField, doc, getDocs, onSnapshot, orderBy, query, runTransaction, serverTimestamp, setDoc, updateDoc,
} from "firebase/firestore";
import { customAllowed, validCustomSheet } from "../rules/customBackground";
import { db } from "./firebase";
import { loadRules } from "../rules";
import { pendingEditFields, reviewedPendingEdit } from "./pendingEdits";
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

/**
 * Deletes a character with its subcollections: the doc first (firestore.rules lets the owner remove history
 * entries once the character is gone), then change history and portrait chunks (best effort).
 */
export async function removeCharacter(uid: string, id: string) {
  await deleteDoc(characterRef(uid, id));
  const sub = await Promise.all(["history", "portrait"].map((s) =>
    getDocs(collection(db, "users", uid, "characters", id, s)).then((q) => q.docs).catch(() => [])));
  await Promise.all(sub.flat().map((d) => deleteDoc(d.ref).catch(() => {})));
}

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
  const history = doc(historyCol(uid, id));
  await runTransaction(db, async tx => {
    const current = (await tx.get(target)).data() as Character | undefined;
    if (!current) throw new Error("Der Änderungsantrag ist nicht mehr aktuell.");
    const applied = pendingEditFields(current, pending, uid, await loadRules(current.ruleset));
    const after = { ...current, ...applied };
    if (current.campaignId && after.customBackground && ["background", "customBackground", "backgroundSkills"].some(k => Object.hasOwn(applied, k))) {
      const campaign = (await tx.get(doc(db, "campaigns", current.campaignId))).data();
      if (!campaign || !customAllowed(after.ruleset ?? "", campaign.settings?.allowedBackgrounds)
        || !validCustomSheet(after, campaign.settings?.allowHomebrew ?? campaign.allowHomebrew ?? false)) {
        throw new Error("Der eigene Hintergrund passt nicht zu den aktuellen Kampagnenregeln.");
      }
    }
    tx.update(target, {
      ...Object.fromEntries(Object.entries(applied).map(([key, value]) => [key, value === undefined ? deleteField() : value])),
      pendingEdit: deleteField(), updatedAt: Date.now(),
    });
    const changes = Object.keys(applied);
    if (changes.length) {
      tx.set(history, {
        by: dmUid, byName: dmName ?? "", changes, pending: false, at: serverTimestamp(),
        summary: [`Freigegeben (Antrag von ${pending.byName || "Spieler"})`, applied.landTerrain, applied.landBonusCantrip, Array.isArray(applied.loreSpells) ? applied.loreSpells.join(", ") : undefined,
          applied.savantSpells ? "Evocation Savant: " + Object.values(applied.savantSpells).join(", ") : undefined]
          .filter(Boolean).join(" · "),
      });
    }
  });
}

/** DM: reject only the request currently under review. */
export async function rejectPendingEdit(uid: string, id: string, pending: PendingEdit, dmUid: string, dmName?: string) {
  const target = characterRef(uid, id);
  const changes = await runTransaction(db, async tx => {
    const current = (await tx.get(target)).data() as Character | undefined;
    const rejected = reviewedPendingEdit(current, pending);
    tx.update(target, { pendingEdit: deleteField(), updatedAt: Date.now() });
    return Object.keys(rejected.changes ?? {});
  });
  await logChange(uid, id, dmUid, dmName, changes, { summary: "Abgelehnt" });
}

export const FIELD_LABELS: Record<string, string> = {
  loreSpells: "College of Lore · Zauber",
  savantSpells: "Evocation Savant · Spellbook",
  weaponMasteries: "Weapon Mastery", items: "Inventar", coins: "Geldbeutel",
  backgroundSkills: "Hintergrund-Skills", customBackground: "Eigener Hintergrund",
  name: "Name", className: "Klasse", subclass: "Subklasse", hunterChoices: "Hunter-Entscheidungen", sporesPackId: "TCE-Import", landTerrain: "Circle-Gelände", landBonusCantrip: "Bonus-Cantrip", magicInitiate: "Magic Initiate", species: "Spezies", background: "Hintergrund",
  level: "Level", abilities: "Attribute", abilityBase: "Attribute (Basis)", abilityBonus: "Attributsboni",
  abilitySlots: "Attributsverteilung", abilityMethod: "Attributmethode", abilityRolls: "Würfe", rollScope: "Würfe",
  maxHp: "Max. HP", currentHp: "HP", ac: "AC", speed: "Speed", skillProficiencies: "Skills", savingThrows: "Saving Throws",
  spells: "Zauber", equipment: "Ausrüstung", features: "Merkmale", notes: "Notizen", expertise: "Expertise",
  appearance: "Aussehen", backstory: "Hintergrundgeschichte",
};
export const labelKeys = (keys: string[]) => [...new Set(keys.map((k) => FIELD_LABELS[k] ?? k))].join(", ");
