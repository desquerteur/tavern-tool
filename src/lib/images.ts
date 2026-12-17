// Character portraits and profile avatars without Cloud Storage or third-party hosts: the picture is
// cropped to a square and compressed to WebP in the browser, then stored as Bytes chunks (src/lib/chunks.ts):
//   users/{uid}/characters/{charId}/portrait/{n}  { i, rev, type, data }  (+ character field portraitRev)
//   users/{uid}/avatar/{n}                        { i, rev, type, data }  (+ users/{uid}/profile/main.avatarRev)
// Readers: portraits follow the character's read rules (owner + its campaign), avatars are owner-only
// (firestore.rules). Both are removed with the character / the account (src/lib/accountDeletion.ts).
import { tr } from "../i18n/locale.ts";
import { useEffect, useState } from "react";
import {
  collection, deleteDoc, deleteField, doc, getDocs, onSnapshot, serverTimestamp, setDoc, updateDoc, type Bytes,
} from "firebase/firestore";
import { db } from "./firebase";
import { joinChunks, splitBytes, toBytes } from "./chunks";

export const PORTRAIT_PX = 512;
export const AVATAR_PX = 256;
/** firestore.rules allows chunk ids 0..3; a 512 px WebP is ~20–80 KB, so one chunk is the normal case. */
const MAX_CHUNKS = 4;
const MAX_IMAGE_BYTES = 600_000;

export interface EncodedImage { bytes: Uint8Array; type: string }

/** Center-crops to a square of at most `size` px and encodes as WebP (JPEG where WebP encoding is missing). */
export async function compressImage(file: Blob, size: number): Promise<EncodedImage> {
  if (!file.type.startsWith("image/")) throw new Error(tr("Bitte eine Bilddatei wählen.", "Choose an image file."));
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw new Error(tr("Dieses Bild kann der Browser nicht lesen.", "Your browser cannot read this image.")); }
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - side) / 2;
  const sy = (bitmap.height - side) / 2;
  let px = Math.min(size, side);
  try {
    for (const q of [0.85, 0.75, 0.6, 0.45]) {
      const c = document.createElement("canvas");
      c.width = c.height = px;
      const g = c.getContext("2d")!;
      g.imageSmoothingQuality = "high";
      g.drawImage(bitmap, sx, sy, side, side, 0, 0, px, px);
      let blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", q));
      if (!blob || blob.type !== "image/webp") blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", q));
      if (blob && blob.size <= MAX_IMAGE_BYTES) return { bytes: new Uint8Array(await blob.arrayBuffer()), type: blob.type };
      px = Math.round(px * 0.8);
    }
  } finally {
    bitmap.close();
  }
  throw new Error(tr("Das Bild ist zu groß.", "This image is too large."));
}

const portraitCol = (uid: string, charId: string) => `users/${uid}/characters/${charId}/portrait`;
const avatarCol = (uid: string) => `users/${uid}/avatar`;

/** Writes the chunks of a new revision, then drops chunk ids the new picture no longer uses. */
async function writeImage(colPath: string, img: EncodedImage, rev: number) {
  const parts = splitBytes(img.bytes);
  if (parts.length > MAX_CHUNKS) throw new Error(tr("Das Bild ist zu groß.", "This image is too large."));
  for (let i = 0; i < parts.length; i++) {
    await setDoc(doc(db, colPath, String(i)), { i, rev, type: img.type, data: toBytes(parts[i]) });
  }
  for (let i = parts.length; i < MAX_CHUNKS; i++) await deleteDoc(doc(db, colPath, String(i))).catch(() => {});
}

async function clearImage(colPath: string) {
  for (let i = 0; i < MAX_CHUNKS; i++) await deleteDoc(doc(db, colPath, String(i))).catch(() => {});
}

/* ---------- read with an in-memory cache (object URLs live for the session) ---------- */

const cache = new Map<string, Promise<string | null>>();

async function fetchImage(colPath: string): Promise<string | null> {
  const s = await getDocs(collection(db, colPath));
  const docs = s.docs.map((d) => d.data() as { i: number; rev: number; type?: string; data: Bytes });
  if (!docs.length) return null;
  // Only the newest revision counts (an interrupted upload may leave an older chunk behind).
  const rev = Math.max(...docs.map((d) => d.rev ?? 0));
  const mine = docs.filter((d) => (d.rev ?? 0) === rev);
  return URL.createObjectURL(new Blob(joinChunks(mine) as BlobPart[], { type: mine[0].type ?? "image/webp" }));
}

/** rev: known revision; undefined = unknown (try once per session), 0/null = no picture. */
export function loadImage(colPath: string, rev: number | null | undefined): Promise<string | null> {
  if (rev === 0 || rev === null) return Promise.resolve(null);
  const key = `${colPath}@${rev ?? "?"}`;
  let p = cache.get(key);
  if (!p) {
    p = fetchImage(colPath).catch(() => null);
    cache.set(key, p);
  }
  return p;
}

function useImage(colPath: string | null, rev: number | null | undefined) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    setUrl(null);
    if (colPath) loadImage(colPath, rev).then((u) => { if (live) setUrl(u); });
    return () => { live = false; };
  }, [colPath, rev]);
  return url;
}

/* ---------- portraits ---------- */

export const usePortrait = (uid?: string | null, charId?: string | null, rev?: number | null) =>
  useImage(uid && charId ? portraitCol(uid, charId) : null, rev);

/** Uploads a portrait for one of the caller's characters and returns its revision. */
export async function savePortrait(uid: string, charId: string, file: Blob): Promise<number> {
  const img = await compressImage(file, PORTRAIT_PX);
  const rev = Date.now();
  await writeImage(portraitCol(uid, charId), img, rev);
  await updateDoc(doc(db, "users", uid, "characters", charId), { portraitRev: rev, updatedAt: Date.now() });
  return rev;
}

export async function removePortrait(uid: string, charId: string) {
  await clearImage(portraitCol(uid, charId));
  await updateDoc(doc(db, "users", uid, "characters", charId), { portraitRev: deleteField(), updatedAt: Date.now() });
}

/** Deletes a character's portrait chunks (used when the character itself is deleted). */
export const deletePortraitChunks = (uid: string, charId: string) => clearImage(portraitCol(uid, charId));

/* ---------- avatar ---------- */

/** The signed-in user's avatar (live: follows profile/main.avatarRev). */
export function useAvatar(uid?: string | null) {
  const [rev, setRev] = useState<number | null>(null);
  useEffect(() => {
    setRev(null);
    if (!uid) return;
    return onSnapshot(doc(db, "users", uid, "profile", "main"),
      (d) => setRev(Number(d.data()?.avatarRev ?? 0) || null), () => setRev(null));
  }, [uid]);
  return useImage(uid && rev ? avatarCol(uid) : null, rev);
}

export async function saveAvatar(uid: string, file: Blob) {
  const img = await compressImage(file, AVATAR_PX);
  const rev = Date.now();
  await writeImage(avatarCol(uid), img, rev);
  await setDoc(doc(db, "users", uid, "profile", "main"), { avatarRev: rev, updatedAt: serverTimestamp() }, { merge: true });
}

export async function removeAvatar(uid: string) {
  await clearImage(avatarCol(uid));
  await setDoc(doc(db, "users", uid, "profile", "main"), { avatarRev: deleteField(), updatedAt: serverTimestamp() }, { merge: true });
}
