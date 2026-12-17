// Campaign roll log: every roll made while a campaign is in context is appended to
// campaigns/{cid}/rollLog (firestore.rules: create own entries only, no update, DM deletes).
// Rolls are computed in the browser (no Cloud Functions on Spark), so the log is a record, not proof.
import { tr } from "../i18n/locale";
import {
  addDoc, collection, deleteDoc, getDocs, limit, onSnapshot, orderBy, query, serverTimestamp, Timestamp, where,
} from "firebase/firestore";
import { auth, db } from "./firebase";
import { onRoll, type RollEvent, type RollKind } from "./rollEvents";

export interface RollLogEntry {
  id: string;
  uid: string;
  playerName: string;
  characterId: string | null;
  characterName: string | null;
  label: string;
  kind: RollKind;
  expression: string;
  dice: { sides: number; value: number; kept: boolean }[];
  modifier: number;
  total: number;
  mode: "normal" | "adv" | "dis";
  nat20: boolean;
  nat1: boolean;
  locked: boolean;
  hidden: boolean;
  createdAt: Timestamp | null;
}

export const KIND_LABELS: Record<RollKind, string> = {
  get tray() { return tr("Würfelschale", "Dice tray"); },
  get attack() { return tr("Angriff", "Attack"); },
  get damage() { return tr("Schaden", "Damage"); },
  get skill() { return tr("Fertigkeit", "Skill"); },
  get save() { return tr("Rettungswurf", "Saving throw"); },
  get ability() { return tr("Attributswurf", "Ability check"); },
  get initiative() { return tr("Initiative", "Initiative"); },
  get spell() { return tr("Zauber", "Spell"); },
  get builder() { return tr("Charaktererstellung", "Character creation"); },
  get levelup() { return tr("Stufenaufstieg", "Level up"); },
  get gold() { return tr("Startgold", "Starting gold"); },
  get hp() { return tr("Trefferpunkte", "Hit points"); },
  get deathsave() { return tr("Todesrettungswurf", "Death saving throw"); },
  get other() { return tr("Sonstiges", "Other"); },
};

// ---- Roll context: which campaign/character the current page belongs to ----
// Set by the sheet and the campaign page; kept while navigating (the dice tray on another page still logs
// to the campaign last opened), stored per tab in sessionStorage.
export interface RollContext {
  campaignId: string;
  characterId?: string;
  characterName?: string;
  isDm?: boolean;
}
const CTX_KEY = "tavern.rollContext";
let ctx: RollContext | null = (() => {
  try { return JSON.parse(sessionStorage.getItem(CTX_KEY) ?? "null"); } catch { return null; }
})();
const ctxListeners = new Set<() => void>();
export const getRollContext = () => ctx;
export function setRollContext(next: RollContext | null) {
  if (JSON.stringify(next) === JSON.stringify(ctx)) return;
  ctx = next;
  try { sessionStorage.setItem(CTX_KEY, JSON.stringify(next)); } catch { /* private mode */ }
  ctxListeners.forEach((l) => l());
}
export const subscribeRollContext = (l: () => void) => { ctxListeners.add(l); return () => void ctxListeners.delete(l); };

const logCol = (cid: string) => collection(db, "campaigns", cid, "rollLog");

/** Writes one roll to the campaign log. Errors are swallowed (a missing log must never block a roll). */
export async function writeRoll(cid: string, e: RollEvent) {
  const user = auth.currentUser;
  if (!user || cid.startsWith("demo")) return;
  const r = e.result;
  // Keep the existing Firestore schema compatible: the human roll label carries critical status.
  const suffix = r.criticalHit ? " · Kritischer Treffer!" : "";
  await addDoc(logCol(cid), {
    uid: user.uid,
    playerName: user.displayName || user.email?.split("@")[0] || "Spieler",
    characterId: e.characterId ?? null,
    characterName: e.characterName ?? null,
    label: e.label.slice(0, 120 - suffix.length) + suffix,
    kind: e.kind,
    expression: r.expression.slice(0, 80),
    dice: r.rolls.slice(0, 100).map((d) => ({ sides: d.sides, value: d.value, kept: d.kept })),
    modifier: r.modifier,
    total: r.total,
    mode: r.mode,
    nat20: r.nat20,
    nat1: r.nat1,
    locked: !!e.locked,
    hidden: !!e.hidden,
    createdAt: serverTimestamp(),
  });
}

let started = false;
/** Registers the log writer once at app start. */
export function startRollLog() {
  if (started) return;
  started = true;
  onRoll(async (e) => {
    if (e.silent && !e.locked) return;
    // An explicit campaignId (also null = "no campaign") wins over the page context.
    const cid = e.campaignId !== undefined ? e.campaignId : ctx?.campaignId ?? null;
    if (!cid) return;
    const fromCtx = ctx && ctx.campaignId === cid ? ctx : null;
    const ev: RollEvent = {
      ...e,
      characterId: e.characterId ?? fromCtx?.characterId,
      characterName: e.characterName ?? fromCtx?.characterName,
      hidden: !!e.hidden && !!fromCtx?.isDm,
    };
    try { await writeRoll(cid, ev); } catch (err) { console.warn("roll log", err); }
  });
}

const toEntry = (d: { id: string; data: () => unknown }) => ({ id: d.id, ...(d.data() as Omit<RollLogEntry, "id">) }) as RollLogEntry;
export const MAX_LOG = 500;

/**
 * Live roll log. The query must match the rules: the DM reads everything; a player reads
 * non-hidden entries when "Spieler sehen die Würfe der anderen" is on, else only their own.
 */
export function watchRollLog(cid: string, uid: string, isDm: boolean, seeOthers: boolean,
  cb: (list: RollLogEntry[]) => void, onError?: (e: Error) => void) {
  const base = logCol(cid);
  const q = isDm ? query(base, orderBy("createdAt", "desc"), limit(MAX_LOG))
    : seeOthers ? query(base, where("hidden", "==", false), orderBy("createdAt", "desc"), limit(MAX_LOG))
      : query(base, where("uid", "==", uid), orderBy("createdAt", "desc"), limit(MAX_LOG));
  return onSnapshot(q, (s) => cb(s.docs.map(toEntry)), (e) => onError?.(e));
}

/** DM: new rolls from now on (live toast on any page). */
export function watchNewRolls(cid: string, cb: (e: RollLogEntry) => void) {
  const since = Timestamp.now();
  return onSnapshot(query(logCol(cid), where("createdAt", ">", since), orderBy("createdAt", "asc")), (s) => {
    s.docChanges().forEach((ch) => { if (ch.type === "added") cb(toEntry(ch.doc)); });
  }, () => {});
}

/** DM: delete entries older than 30 days and beyond the newest 500 (opportunistic retention). */
export async function pruneRollLog(cid: string) {
  try {
    const cutoff = Timestamp.fromMillis(Date.now() - 30 * 24 * 3600 * 1000);
    const old = await getDocs(query(logCol(cid), where("createdAt", "<", cutoff), limit(200)));
    await Promise.all(old.docs.map((d) => deleteDoc(d.ref)));
    const all = await getDocs(query(logCol(cid), orderBy("createdAt", "desc"), limit(MAX_LOG + 200)));
    await Promise.all(all.docs.slice(MAX_LOG).map((d) => deleteDoc(d.ref)));
  } catch (e) {
    console.warn("roll log prune", e);
  }
}

/** "Grom: Angriff 17 (d20: 13 +4)" */
export function rollSummary(e: Pick<RollLogEntry, "dice" | "modifier" | "mode">) {
  const groups = new Map<number, string[]>();
  for (const d of e.dice) {
    const list = groups.get(d.sides) ?? [];
    list.push(d.kept ? String(d.value) : `~${d.value}~`);
    groups.set(d.sides, list);
  }
  const dice = [...groups].map(([s, v]) => `d${s}: ${v.join(", ")}`).join(" · ");
  const m = e.modifier ? ` ${e.modifier > 0 ? "+" : "−"}${Math.abs(e.modifier)}` : "";
  return `${dice}${m}`;
}
