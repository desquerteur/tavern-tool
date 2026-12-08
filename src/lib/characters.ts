import { addDoc, collection, deleteDoc, doc, setDoc, updateDoc } from "firebase/firestore";
import { db } from "./firebase";
import type { Character } from "./types";

export const charactersRef = (uid: string) => collection(db, "users", uid, "characters");
export const characterRef = (uid: string, id: string) => doc(db, "users", uid, "characters", id);

/** Creates or overwrites a character and returns its id. */
export async function saveCharacter(uid: string, character: Character, id?: string) {
  // Firestore rejects undefined values, and the id lives in the document path.
  const data = Object.fromEntries(
    Object.entries({ ...character, ownerId: uid, updatedAt: Date.now() })
      .filter(([key, value]) => key !== "id" && value !== undefined),
  );
  if (id) {
    await setDoc(characterRef(uid, id), data);
    return id;
  }
  return (await addDoc(charactersRef(uid), data)).id;
}

export const patchCharacter = (uid: string, id: string, patch: Partial<Character>) =>
  updateDoc(characterRef(uid, id), { ...patch, updatedAt: Date.now() });

export const removeCharacter = (uid: string, id: string) => deleteDoc(characterRef(uid, id));
