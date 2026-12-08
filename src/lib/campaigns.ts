import {
  addDoc, arrayRemove, arrayUnion, collection, deleteField, doc, getDocs, onSnapshot, query, updateDoc, where,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import { db } from "./firebase";
import type { Campaign, Character } from "./types";

export type CampaignDoc = Campaign & { id: string; notes?: string };
export type CharacterRef = NonNullable<Campaign["characterRefs"]>[number];

const displayName = (u: User) => u.displayName ?? "Unbekannt";
const ref = (id: string) => doc(db, "campaigns", id);

export const watchMyCampaigns = (uid: string, cb: (list: CampaignDoc[]) => void, onError: (e: Error) => void) =>
  onSnapshot(
    query(collection(db, "campaigns"), where("members", "array-contains", uid)),
    (s) => cb(s.docs.map((d) => ({ ...(d.data() as Campaign), id: d.id })).sort((a, b) => b.createdAt - a.createdAt)),
    onError,
  );

export const watchCampaign = (id: string, cb: (c: CampaignDoc | null) => void, onError: (e: Error) => void) =>
  onSnapshot(ref(id), (d) => cb(d.exists() ? { ...(d.data() as Campaign), id: d.id } : null), onError);

export async function createCampaign(user: User, name: string, description: string) {
  const data: Campaign = {
    name,
    description,
    ownerId: user.uid,
    members: [user.uid],
    memberNames: { [user.uid]: displayName(user) },
    characterRefs: [],
    createdAt: Date.now(),
  };
  return (await addDoc(collection(db, "campaigns"), data)).id;
}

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

export const attachCharacter = (id: string, r: CharacterRef) => updateDoc(ref(id), { characterRefs: arrayUnion(r) });

export const detachCharacter = (id: string, r: CharacterRef) => updateDoc(ref(id), { characterRefs: arrayRemove(r) });

export const saveNotes = (id: string, notes: string) => updateDoc(ref(id), { notes });

export async function myCharacters(uid: string) {
  const s = await getDocs(collection(db, "users", uid, "characters"));
  return s.docs.map((d) => ({ ...(d.data() as Character), id: d.id }));
}
