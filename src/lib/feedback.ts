import { tr } from "../i18n/locale";
import { decision, type Outcome } from "./itemRequest";
import type { Ruleset } from "../rules/types";
// In-app feedback (bug reports, feature requests) on the Spark plan: feedback/{id} holds the report,
// an optional screenshot is a WebP (~1280 px wide) split into Bytes chunks < 900 KB in
// feedback/{id}/shot/{n}. Chunks are written first, then the report doc (firestore.rules lets the
// author create chunks only while the report doc does not exist yet). Admins read and triage all.
import {
  Bytes, collection, deleteField, doc, getDocs, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc, where,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import { db } from "./firebase";
import { getRollContext } from "./rollLog";
import { CHUNK_BYTES, joinChunks, splitBytes, toBytes } from "./chunks";

/** Same list as firestore.rules isFeedbackAdmin(). */
export const FEEDBACK_ADMINS = ["ly7aHqjna7ZoQ4E2SAh5WVvmLve2"];
export const isFeedbackAdmin = (uid?: string | null) => !!uid && FEEDBACK_ADMINS.includes(uid);

export type FeedbackType = "bug" | "feature" | "other" | "item";
export type FeedbackStatus = "neu" | "in_arbeit" | "erledigt" | "abgelehnt";
export const TYPE_LABELS: Record<FeedbackType, string> = {
  get item() { return tr("Gegenstandsanfrage", "Item request"); },
  get bug() { return tr("Bug", "Bug"); },
  get feature() { return tr("Feature", "Feature"); },
  get other() { return tr("Sonstiges", "Other"); },
};
export const STATUS_LABELS: Record<FeedbackStatus, string> = {
  get neu() { return tr("Neu", "New"); },
  get in_arbeit() { return tr("In Arbeit", "In progress"); },
  get erledigt() { return tr("Erledigt", "Done"); },
  get abgelehnt() { return tr("Abgelehnt", "Declined"); },
};

export interface FeedbackContext {
  edition?: Ruleset;
  path: string;
  url: string;
  version: string;
  userAgent: string;
  viewport: string;
  screen: string;
  language: string;
  campaignId?: string;
  characterId?: string;
  characterName?: string;
  errors?: string[];
}

export interface Feedback {
  id: string;
  uid: string;
  name: string;
  type: FeedbackType;
  title: string;
  text: string;
  context: Partial<FeedbackContext>;
  status: FeedbackStatus;
  outcome?: Outcome;
  shotChunks: number;
  shotBytes: number;
  createdAt?: { toMillis(): number } | null;
  updatedAt?: { toMillis(): number } | null;
}

/* ---------- console error ring buffer (installed once at app start) ---------- */

const MAX_ERRORS = 20;
const errors: string[] = [];
export const redactCredentials = (s: string) => s
  .replace(/((?:access_token|id_token|refresh_token|oobCode|password|token|code)["'\s]*[:=]["'\s]*)([^&\s"'<>]+)/gi, "$1[redacted]")
  .replace(/Bearer\s+[A-Za-z0-9._~+/-]+=*/gi, "Bearer [redacted]");
const push = (s: string) => {
  s = redactCredentials(s);
  errors.push(`${new Date().toISOString().slice(11, 19)} ${s}`.slice(0, 500));
  if (errors.length > MAX_ERRORS) errors.shift();
};
const fmt = (a: unknown) =>
  a instanceof Error ? `${a.name}: ${a.message}` : typeof a === "string" ? a : (() => { try { return JSON.stringify(a); } catch { return String(a); } })();

let installed = false;
export function installErrorBuffer() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const orig = console.error.bind(console);
  console.error = (...args: unknown[]) => { push(args.map(fmt).join(" ")); orig(...args); };
  window.addEventListener("error", (e) => push(`${e.message} @ ${e.filename?.split("/").pop() ?? ""}:${e.lineno}`));
  window.addEventListener("unhandledrejection", (e) => push(`Unhandled: ${fmt(e.reason)}`));
}
export const recentErrors = () => [...errors];

/* ---------- context ---------- */

export function collectContext(includeErrors: boolean): FeedbackContext {
  const ctx = getRollContext();
  const safeUrl = new URL(location.href);
  for (const key of [...safeUrl.searchParams.keys()]) {
    if (/^(oobCode|access_token|id_token|refresh_token|code|password|token)$/i.test(key)) safeUrl.searchParams.delete(key);
  }
  safeUrl.hash = "";
  const c: FeedbackContext = {
    path: safeUrl.pathname + safeUrl.search,
    url: safeUrl.href,
    version: __APP_VERSION__,
    userAgent: navigator.userAgent,
    viewport: `${window.innerWidth}×${window.innerHeight}`,
    screen: `${screen.width}×${screen.height} @${window.devicePixelRatio}x`,
    language: navigator.language,
  };
  // The sheet route carries the character id; the campaign comes from the last opened campaign/sheet.
  const sheet = location.pathname.match(/^\/sheet\/(?:[^/]+\/)?([^/]+)$/);
  if (sheet && sheet[1] !== "demo") c.characterId = sheet[1];
  if (ctx?.campaignId) c.campaignId = ctx.campaignId;
  if (ctx?.characterId && (!c.characterId || c.characterId === ctx.characterId)) {
    c.characterId = ctx.characterId;
    if (ctx.characterName) c.characterName = ctx.characterName;
  }
  if (includeErrors) c.errors = recentErrors();
  return c;
}

/* ---------- screenshot encoding ---------- */

export const SHOT_CHUNK = CHUNK_BYTES;
const MAX_SHOT_BYTES = 4_000_000; // hard cap, the rules allow at most 5 chunks

/** Canvas → WebP bytes, at most 1280 px wide; lowers quality/size until it fits the cap. */
export async function encodeShot(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  let width = Math.min(1280, canvas.width);
  for (const q of [0.82, 0.7, 0.55, 0.4]) {
    const c = document.createElement("canvas");
    c.width = width;
    c.height = Math.round((canvas.height * width) / canvas.width);
    c.getContext("2d")!.drawImage(canvas, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", q));
    if (blob && blob.size <= MAX_SHOT_BYTES) return new Uint8Array(await blob.arrayBuffer());
    width = Math.round(width * 0.8);
  }
  throw new Error(tr("Der Screenshot ist zu groß.", "The screenshot is too large."));
}

/* ---------- writes ---------- */

export interface SubmitInput {
  type: FeedbackType;
  title: string;
  text: string;
  context: Partial<FeedbackContext>;
  shot?: Uint8Array | null;
}

export async function submitFeedback(user: User, input: SubmitInput): Promise<string> {
  const ref = doc(collection(db, "feedback"));
  const parts = splitBytes(input.shot, SHOT_CHUNK);
  for (let i = 0; i < parts.length; i++) {
    await setDoc(doc(db, "feedback", ref.id, "shot", String(i)), { i, uid: user.uid, data: toBytes(parts[i]) });
  }
  await setDoc(ref, {
    uid: user.uid,
    name: (user.displayName || user.email?.split("@")[0] || "Spieler").slice(0, 80),
    type: input.type,
    title: input.title.trim().slice(0, 140),
    text: input.text.trim().slice(0, 8000),
    context: JSON.parse(JSON.stringify(input.context)),
    status: "neu",
    shotChunks: parts.length,
    shotBytes: input.shot?.length ?? 0,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export const setFeedbackStatus = (id: string, status: FeedbackStatus) =>
  updateDoc(doc(db, "feedback", id), { status, updatedAt: serverTimestamp() });

export function setItemDecision(id: string, value: string) {
  const { status, outcome } = decision(value);
  return updateDoc(doc(db, "feedback", id), { status, outcome: outcome ?? deleteField(), updatedAt: serverTimestamp() });
}

/* ---------- reads ---------- */

const toFb = (d: { id: string; data: () => unknown }) => ({ id: d.id, ...(d.data() as Omit<Feedback, "id">) }) as Feedback;

/** Admin: every report; others: their own. */
export function watchFeedback(uid: string, admin: boolean, cb: (list: Feedback[]) => void, onError: (e: Error) => void) {
  const q = admin
    ? query(collection(db, "feedback"), orderBy("createdAt", "desc"))
    : query(collection(db, "feedback"), where("uid", "==", uid));
  return onSnapshot(q, (s) => {
    const list = s.docs.map(toFb);
    list.sort((a, b) => (b.createdAt?.toMillis() ?? Date.now()) - (a.createdAt?.toMillis() ?? Date.now()));
    cb(list);
  }, onError);
}

/** Loads a report's screenshot as an object URL (caller revokes it). */
export async function loadShot(f: Feedback): Promise<string | null> {
  if (!f.shotChunks) return null;
  const s = await getDocs(query(collection(db, "feedback", f.id, "shot"), where("uid", "==", f.uid)));
  const parts = joinChunks(s.docs.map((d) => d.data() as { i: number; data: Bytes }));
  if (!parts.length) return null;
  return URL.createObjectURL(new Blob(parts as BlobPart[], { type: "image/webp" }));
}
