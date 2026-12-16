import {
  addDoc, collection, deleteDoc, deleteField, doc, getDocs, onSnapshot, orderBy, query, runTransaction, serverTimestamp, updateDoc, type Transaction,
} from "firebase/firestore";
import { stampInitiates } from "./initiateStamp";
import { assertCampaignClasses, settingsOf, type CampaignDoc } from "./campaigns";
import { customAllowed, validCustomSheet } from "../rules/customBackground";
import { db } from "./firebase";
import { loadRules } from "../rules";
import { formRebuildFields, pendingEditFields, reviewedPendingEdit, sameValue } from "./pendingEdits";
import type { Character, HistoryEntry, PendingEdit } from "./types";

export const charactersRef = (uid: string) => collection(db, "users", uid, "characters");
export const characterRef = (uid: string, id: string) => doc(db, "users", uid, "characters", id);
/** A fresh character id, e.g. for a builder draft whose rolls must survive a reload. */
export const newCharacterId = (uid: string) => doc(charactersRef(uid)).id;

// Firestore rejects undefined values (also nested), and the id lives in the document path.
const clean = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

export class BuilderConflict extends Error {
  constructor() {
    super("Dieser Charakter wurde bereits gespeichert oder inzwischen weiterentwickelt. Bitte öffne den aktuellen Charakterbogen.");
  }
}

async function currentCampaign(tx: Transaction, id: string) {
  const camp = (await tx.get(doc(db, "campaigns", id))).data() as CampaignDoc | undefined;
  if (!camp) throw new Error("Kampagne nicht mehr verfügbar.");
  return settingsOf(camp);
}

/** A draft URL can be shared between tabs. It must never overwrite a finished sheet. */
export async function saveCharacter(uid: string, character: Character, id?: string) {
  const data = clean(Object.fromEntries(
    Object.entries({ ...character, ownerId: uid, updatedAt: Date.now() })
      .filter(([key, value]) => key !== "id" && value !== undefined),
  ));
  const target = characterRef(uid, id ?? newCharacterId(uid));
  await runTransaction(db, async tx => {
    if ((await tx.get(target)).exists()) throw new BuilderConflict();
    if (character.campaignId) assertCampaignClasses(character, await currentCampaign(tx, character.campaignId));
    tx.set(target, data);
  });
  return target.id;
}

export const patchCharacter = (uid: string, id: string, patch: Partial<Character>) =>
  updateDoc(characterRef(uid, id), { ...patch, updatedAt: Date.now() });

/** Builder only. A stale single-class draft must never replace choices on a newer progression.
 * Compare structural fields only; unrelated play updates do not invalidate a draft. */
export async function updateCharacterFields(uid: string, id: string, fields: Record<string, unknown>, expected: Character) {
  const target = characterRef(uid, id);
  await runTransaction(db, async tx => {
    const current = (await tx.get(target)).data() as Character | undefined;
    if (!current || current.progression !== undefined || expected.progression !== undefined
      || current.level !== expected.level || current.className !== expected.className
      || current.campaignId !== expected.campaignId) throw new BuilderConflict();
    const requested = (fields.pendingEdit as PendingEdit | undefined)?.changes ?? {};
    // Builder edits to a source of training also depend on the other sources
    // and on Expertise, even if those fields are not written by this edit.
    const training = ["laterInitiates", "features", "skillProficiencies", "humanOriginFeat", "background", "species", "expertise"] as const;
    if (training.some(key => Object.hasOwn(fields, key) || Object.hasOwn(requested, key))
      && training.some(key => !sameValue(current[key], expected[key]))) throw new BuilderConflict();
    if ((Object.hasOwn(fields, "spells") || Object.hasOwn(requested, "spells"))
      && !sameValue(current.spells, expected.spells)) throw new BuilderConflict();
    if (current.campaignId && Object.hasOwn(fields, "className")) {
      assertCampaignClasses({ ...current, ...fields }, await currentCampaign(tx, current.campaignId));
    }
    stampInitiates(tx, target, current, fields);
    tx.update(target, {
      ...formRebuildFields(current, fields),
      ...Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v === undefined ? deleteField() : clean(v)])),
      updatedAt: Date.now(),
    });
  });
}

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
    const changingBackground = after.customBackground && ["background", "customBackground", "backgroundSkills"].some(k => Object.hasOwn(applied, k));
    if (current.campaignId) {
      const settings = await currentCampaign(tx, current.campaignId);
      assertCampaignClasses(after, settings);
      if (changingBackground && (!customAllowed(after.ruleset ?? "", settings.allowedBackgrounds)
        || !validCustomSheet(after, settings.allowHomebrew))) {
        throw new Error("Der eigene Hintergrund passt nicht zu den aktuellen Kampagnenregeln.");
      }
    }
    stampInitiates(tx, target, current, applied);
    tx.update(target, {
      ...formRebuildFields(current, applied),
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
  name: "Name", className: "Klasse", subclass: "Subklasse", hunterChoices: "Hunter-Entscheidungen", sporesPackId: "TCE-Import", landTerrain: "Circle-Gelände", landBonusCantrip: "Bonus-Cantrip", humanOriginFeat: "Versatile (Human)", laterInitiates: "Magic Initiate (Feat / Lessons)", magicInitiate: "Magic Initiate", species: "Spezies", background: "Hintergrund",
  level: "Level", abilities: "Attribute", abilityBase: "Attribute (Basis)", abilityBonus: "Attributsboni",
  abilitySlots: "Attributsverteilung", abilityMethod: "Attributmethode", abilityRolls: "Würfe", rollScope: "Würfe",
  maxHp: "Max. HP", currentHp: "HP", ac: "AC", speed: "Speed", skillProficiencies: "Skills", savingThrows: "Saving Throws",
  spells: "Zauber", equipment: "Ausrüstung", features: "Merkmale", notes: "Notizen", expertise: "Expertise",
  appearance: "Aussehen", backstory: "Hintergrundgeschichte",
};
export const labelKeys = (keys: string[]) => [...new Set(keys.map((k) => FIELD_LABELS[k] ?? k))].join(", ");
