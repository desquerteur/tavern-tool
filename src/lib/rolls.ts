// Locked dice rolls: every builder roll (ability sets, starting gold, HP) and every level-up HP roll
// is written once to Firestore and can never be rolled again (firestore.rules: create once, no update
// except after a DM reset). Paths:
//   campaigns/{cid}/rolls/{uid}__{key}   rolls made for a campaign (DM reads all, resets)
//   users/{uid}/rolls/{scope}__{key}      solo rolls without a campaign (scope = draft/character id)
// Keys: ab0..ab5 (4d6 drop lowest), gold, hp2..hp20 (creation), {charId}_hp{n} (level-up on the sheet).
import { formatLocale, tr } from "../i18n/locale";
import {
  collection, doc, getDoc, getDocs, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where, type Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";
import { rollDie } from "./dice";
import { emitRoll } from "./rollEvents";

export interface RollRecord {
  advancementClass?: string;
  uid: string;
  key: string;
  label: string;
  sides: number;
  dice: number[];
  drop?: number;          // index of the dropped die (4d6 drop lowest)
  total: number;
  at?: Timestamp | null;  // server time of the roll
  reset?: boolean;        // DM reset: the player may roll this once more
  resets?: number;
  resetAt?: Timestamp | null;
  history?: { dice: number[]; total: number; at?: Timestamp | null }[];
  campaignId?: string | null;
  characterId?: string | null;
}

/** Where a set of rolls lives: a campaign (per player) or a solo draft/character. */
export type RollScope = { kind: "campaign"; campaignId: string; uid: string } | { kind: "solo"; uid: string; scope: string };

export const scopeOf = (uid: string, campaignId: string | null | undefined, soloScope: string): RollScope =>
  campaignId ? { kind: "campaign", campaignId, uid } : { kind: "solo", uid, scope: soloScope };

/** Stored on the character so an edit later finds the same locked rolls. */
export const scopeId = (s: RollScope) => (s.kind === "campaign" ? `campaign:${s.campaignId}` : `solo:${s.scope}`);
export const parseScopeId = (uid: string, id?: string): RollScope | null => {
  if (!id) return null;
  if (id.startsWith("campaign:")) return { kind: "campaign", campaignId: id.slice(9), uid };
  if (id.startsWith("solo:")) return { kind: "solo", uid, scope: id.slice(5) };
  return null;
};

export const rollDoc = (s: RollScope, key: string) => (s.kind === "campaign"
  ? doc(db, "campaigns", s.campaignId, "rolls", `${s.uid}__${key}`)
  : doc(db, "users", s.uid, "rolls", `${s.scope}__${key}`));

export async function getRoll(s: RollScope, key: string): Promise<RollRecord | null> {
  try {
    const snap = await getDoc(rollDoc(s, key));
    return snap.exists() ? (snap.data() as RollRecord) : null;
  } catch {
    return null;
  }
}

export async function getRolls(s: RollScope, keys: string[]): Promise<Record<string, RollRecord>> {
  const list = await Promise.all(keys.map((k) => getRoll(s, k)));
  return Object.fromEntries(keys.map((k, i) => [k, list[i]]).filter(([, r]) => r)) as Record<string, RollRecord>;
}

/** Live view of a set of rolls (second tab, DM reset). */
export function watchRolls(s: RollScope, keys: string[], cb: (rolls: Record<string, RollRecord>) => void) {
  const state: Record<string, RollRecord> = {};
  const unsubs = keys.map((k) => onSnapshot(rollDoc(s, k), (snap) => {
    if (snap.exists()) state[k] = snap.data() as RollRecord; else delete state[k];
    cb({ ...state });
  }, () => {}));
  return () => unsubs.forEach((u) => u());
}

export const isOpen = (r?: RollRecord | null) => !r || r.reset === true;

/**
 * Rolls `count` dice with `sides` sides once and locks the result. If the roll already exists (another tab,
 * a reload), the stored result wins and is returned instead. dropLowest: 4d6 drop lowest.
 */
export async function lockRoll(s: RollScope, key: string, opts: {
  label: string; sides: number; count: number; advancementClass?: string; dropLowest?: boolean; characterId?: string | null; characterName?: string;
}): Promise<RollRecord> {
  const ref = rollDoc(s, key);
  const existing = await getRoll(s, key);
  if (existing && !existing.reset) return existing;
  const dice = Array.from({ length: opts.count }, () => rollDie(opts.sides));
  const drop = opts.dropLowest ? dice.indexOf(Math.min(...dice)) : undefined;
  const total = dice.reduce((sum, d, i) => (i === drop ? sum : sum + d), 0);
  const data: Record<string, unknown> = {
    uid: s.uid, key, label: opts.label, sides: opts.sides, dice, total, at: serverTimestamp(), reset: false,
    campaignId: s.kind === "campaign" ? s.campaignId : null, characterId: opts.characterId ?? null,
  };
  if (opts.advancementClass) data.advancementClass = opts.advancementClass;
  if (drop !== undefined) data.drop = drop;
  try {
    if (existing?.reset) {
      await updateDoc(ref, data);
    } else {
      data.resets = 0;
      await setDoc(ref, data);
    }
  } catch {
    // Lost a race against another tab (or the rules said no): the stored roll is the truth.
    const stored = await getRoll(s, key);
    if (stored) return stored;
    throw new Error(tr("Wurf konnte nicht gespeichert werden.", "Could not save the roll."));
  }
  // Freshly locked: show it (3D dice) and log it to the campaign (rollLog). Stored rolls returned above are not re-announced.
  emitRoll({
    result: {
      expression: `${opts.count}d${opts.sides}${opts.dropLowest ? `kh${opts.count - 1}` : ""}`, mode: "normal", total, modifier: 0,
      rolls: dice.map((value, i) => ({ sides: opts.sides, value, kept: i !== drop })),
      nat20: opts.sides === 20 && opts.count === 1 && dice[0] === 20, nat1: opts.sides === 20 && opts.count === 1 && dice[0] === 1,
    },
    label: opts.label,
    kind: key === "gold" ? "gold" : key.startsWith("ab") ? "builder" : key.includes("_hp") ? "levelup" : "hp",
    characterId: opts.characterId ?? undefined,
    characterName: opts.characterName,
    campaignId: s.kind === "campaign" ? s.campaignId : null,
    locked: true,
  });
  return (await getRoll(s, key)) ?? ({ ...data, at: null } as unknown as RollRecord);
}

/** DM: all rolls a player made in this campaign. */
export const watchPlayerRolls = (campaignId: string, uid: string, cb: (rolls: RollRecord[]) => void, onError?: (e: Error) => void) =>
  onSnapshot(query(collection(db, "campaigns", campaignId, "rolls"), where("uid", "==", uid)),
    (s) => cb(s.docs.map((d) => d.data() as RollRecord).sort((a, b) => a.key.localeCompare(b.key, "en", { numeric: true }))),
    (e) => onError?.(e));

export const listPlayerRolls = async (campaignId: string, uid: string) =>
  (await getDocs(query(collection(db, "campaigns", campaignId, "rolls"), where("uid", "==", uid)))).docs.map((d) => d.data() as RollRecord);

/** DM: allow one more roll of the given keys; the old result goes into the roll's history. */
export async function resetRolls(campaignId: string, uid: string, rolls: RollRecord[]) {
  for (const r of rolls) {
    await updateDoc(doc(db, "campaigns", campaignId, "rolls", `${uid}__${r.key}`), {
      reset: true, resetAt: serverTimestamp(), resets: (r.resets ?? 0) + 1,
      history: [...(r.history ?? []), { dice: r.dice, total: r.total, at: r.at ?? null }],
    });
  }
}

export const ABILITY_KEYS = ["ab0", "ab1", "ab2", "ab3", "ab4", "ab5"];
export const fmtTime = (t?: Timestamp | null) => (t ? t.toDate().toLocaleString(formatLocale(), { dateStyle: "short", timeStyle: "short" }) : "–");
