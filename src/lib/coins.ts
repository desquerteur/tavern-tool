// Coin purse logic: denominations, change-making, legacy coin items ("15 GP" in equipment) and
// transactional writes for a character's purse and the campaign's group funds (Gruppenkasse).
import { formatLocale, tr } from "../i18n/locale";
import { doc, runTransaction } from "firebase/firestore";
import { db } from "./firebase";

export type CoinKey = "cp" | "sp" | "ep" | "gp" | "pp";
export type Coins = Record<CoinKey, number>;
type CoinNoteKind = "loot" | "remainder" | "dm" | "to" | "refund";
export type CoinNote = string | { kind: CoinNoteKind; text?: string };
/** One purse entry; delta is signed per denomination. Untagged notes are always literal, including legacy entries. */
export interface CoinLogEntry { t: number; delta: Partial<Coins>; note?: string; noteKind?: CoinNoteKind; by?: string; byName?: string }

export function coinNoteText({ note = "", noteKind }: CoinLogEntry): string {
  switch (noteKind) {
    case "loot": return tr("Beute", "Loot");
    case "remainder": return (note || tr("Beute", "Loot")) + tr(" (Rest)", " (remainder)");
    case "dm": return tr("vom DM", "from the DM");
    case "to": return tr(`an ${note}`, `to ${note}`);
    case "refund": return tr(`Rückbuchung (${note})`, `Refund (${note})`);
    default: return note;
  }
}

export const COIN_KEYS: CoinKey[] = ["pp", "gp", "ep", "sp", "cp"];          // display order, largest first
export const COIN_VALUE: Coins = { cp: 1, sp: 10, ep: 50, gp: 100, pp: 1000 }; // in copper
/** Display labels only. Purse keys and accepted equipment aliases never change. */
export const COIN_LABEL: Record<CoinKey, string> = {
  get pp() { return tr("PM", "PP"); },
  get gp() { return tr("GM", "GP"); },
  get ep() { return tr("EM", "EP"); },
  get sp() { return tr("SM", "SP"); },
  get cp() { return tr("KM", "CP"); },
};
export const COIN_NAME: Record<CoinKey, string> = {
  get pp() { return tr("Platin", "platinum"); },
  get gp() { return tr("Gold", "gold"); },
  get ep() { return tr("Elektrum", "electrum"); },
  get sp() { return tr("Silber", "silver"); },
  get cp() { return tr("Kupfer", "copper"); },
};
export const ZERO: Coins = { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 };
export const LOG_MAX = 20;

/** Matches a pure coin entry such as "15 GP", "3 gm", "20 sp" (English and German abbreviations). */
/** Also decimals as players type them after spending: "25,5 GP" = 25 GP + 5 SP. */
const COIN_ITEM = /^\s*(\d+(?:[.,]\d+)?)\s*(cp|sp|ep|gp|pp|km|sm|em|gm|pm)\s*$/i;
const ALIAS: Record<string, CoinKey> = { km: "cp", sm: "sp", em: "ep", gm: "gp", pm: "pp" };

export function parseCoinItem(s: string): Coins | null {
  const m = COIN_ITEM.exec(String(s ?? ""));
  if (!m) return null;
  const k = m[2].toLowerCase();
  const key = (ALIAS[k] ?? k) as CoinKey;
  const n = Number(m[1].replace(",", "."));
  const whole = Math.floor(n);
  const r = { ...ZERO, [key]: whole } as Coins;
  const ch = changeFor(Math.round((n - whole) * COIN_VALUE[key]), key);
  for (const c of COIN_KEYS) r[c] += ch[c];
  return r;
}
export const isCoinItem = (s: string) => parseCoinItem(s) !== null;

export function normalize(c?: Partial<Coins> | null): Coins {
  const r = { ...ZERO };
  for (const k of COIN_KEYS) r[k] = Math.max(0, Math.floor(Number(c?.[k]) || 0));
  return r;
}
export function add(a: Partial<Coins>, b: Partial<Coins>, sign = 1): Coins {
  const r = { ...ZERO };
  for (const k of COIN_KEYS) r[k] = (Number(a[k]) || 0) + sign * (Number(b[k]) || 0);
  return r;
}
export const negate = (c: Partial<Coins>): Partial<Coins> =>
  Object.fromEntries(Object.entries(c).map(([k, v]) => [k, -(v ?? 0)]));
export const toCp =(c: Partial<Coins>) => COIN_KEYS.reduce((s, k) => s + (Number(c[k]) || 0) * COIN_VALUE[k], 0);
export const totalGp = (c: Partial<Coins>) => toCp(c) / 100;
export const coinCount = (c: Partial<Coins>) => COIN_KEYS.reduce((s, k) => s + (Number(c[k]) || 0), 0);
/** SRD: 50 coins weigh 1 lb. */
export const coinWeight = (c: Partial<Coins>) => coinCount(c) / 50;
export const isNegative = (c: Partial<Coins>) => COIN_KEYS.some((k) => (Number(c[k]) || 0) < 0);
export const diff = (before: Coins, after: Coins): Partial<Coins> => {
  const d: Partial<Coins> = {};
  for (const k of COIN_KEYS) if (after[k] !== before[k]) d[k] = after[k] - before[k];
  return d;
};
export const fmtGp = (gp: number) => gp.toLocaleString(formatLocale(), { maximumFractionDigits: 2 });
export const fmtDelta = (d: Partial<Coins>) =>
  COIN_KEYS.filter((k) => d[k]).map((k) => `${d[k]! > 0 ? "+" : ""}${d[k]!.toLocaleString(formatLocale())} ${COIN_LABEL[k]}`).join(" ");

/** Coins found in an equipment list and the list without them. */
export function splitEquipment(list: string[] | undefined): { coins: Coins; items: string[] } {
  const coins = { ...ZERO };
  const items: string[] = [];
  for (const s of list ?? []) {
    const p = parseCoinItem(s);
    if (p) for (const k of COIN_KEYS) coins[k] += p[k]; else items.push(s);
  }
  return { coins, items };
}

/** Change in denominations up to (not including) `below`, largest first, skipping electrum. */
function changeFor(cp: number, below: CoinKey): Coins {
  const r = { ...ZERO };
  for (const k of ["pp", "gp", "sp", "cp"] as CoinKey[]) {
    if (COIN_VALUE[k] >= COIN_VALUE[below]) continue;
    r[k] = Math.floor(cp / COIN_VALUE[k]);
    cp -= r[k] * COIN_VALUE[k];
  }
  return r;
}

/**
 * Pay `amount` coins of `denom`. Returns null if the purse can't cover it, else the new purse and
 * whether coins had to be broken (change made). Uses the coin itself first, then smaller coins,
 * then breaks the smallest larger coin and returns the change.
 */
export function pay(purse: Coins, amount: number, denom: CoinKey): { coins: Coins; changed: boolean } | null {
  const cost = amount * COIN_VALUE[denom];
  if (amount <= 0) return { coins: purse, changed: false };
  if (toCp(purse) < cost) return null;
  if (purse[denom] >= amount) return { coins: { ...purse, [denom]: purse[denom] - amount }, changed: false };
  const r = { ...purse };
  let d = cost - r[denom] * COIN_VALUE[denom];
  r[denom] = 0;
  const smallerDesc = COIN_KEYS.filter((k) => COIN_VALUE[k] < COIN_VALUE[denom]);       // largest first
  const largerAsc = [...COIN_KEYS].reverse().filter((k) => COIN_VALUE[k] > COIN_VALUE[denom]);
  for (const k of smallerDesc) {
    const n = Math.min(r[k], Math.floor(d / COIN_VALUE[k]));
    r[k] -= n; d -= n * COIN_VALUE[k];
  }
  const breakCoin = (k: CoinKey) => {
    r[k]--;
    if (COIN_VALUE[k] >= d) {
      const ch = changeFor(COIN_VALUE[k] - d, k);
      for (const c of COIN_KEYS) r[c] += ch[c];
      d = 0;
    } else d -= COIN_VALUE[k];
  };
  for (const k of largerAsc) while (d > 0 && r[k] > 0) breakCoin(k);
  for (const k of [...smallerDesc].reverse()) while (d > 0 && r[k] > 0) breakCoin(k);
  return d > 0 ? null : { coins: r, changed: true };
}

/** Split `amount` coins of `denom` among n players; the remainder stays with the group. */
export function split(amount: number, denom: CoinKey, n: number) {
  const each = n > 0 ? Math.floor(amount / n) : 0;
  return { each: { ...ZERO, [denom]: each } as Coins, rest: { ...ZERO, [denom]: amount - each * n } as Coins };
}

const logEntry = (delta: Partial<Coins>, note: CoinNote | undefined, by?: { uid: string; name?: string }): CoinLogEntry => {
  const e: CoinLogEntry = { t: Date.now(), delta };
  const text = typeof note === "string" ? note : note?.text;
  if (typeof note === "object") e.noteKind = note.kind;
  if (text?.trim()) e.note = text.trim().slice(0, 80);
  if (by) { e.by = by.uid; if (by.name) e.byName = by.name; }
  return e;
};

/** New purse state with a log entry, or an error message (not enough coins). */
export function applyDelta(purse: Coins, log: CoinLogEntry[], delta: Partial<Coins>, note?: CoinNote, by?: { uid: string; name?: string }) {
  const coins = add(purse, delta);
  if (isNegative(coins)) return { error: tr("Nicht genug Münzen.", "Not enough coins.") } as const;
  return { coins, coinLog: [logEntry(delta, note, by), ...log].slice(0, LOG_MAX) } as const;
}

/**
 * Character purse write in a transaction (DM gifts and the player may write at the same time).
 * Legacy coin items in `equipment` are folded into the purse and removed on the first write.
 */
export async function changeCharacterCoins(uid: string, charId: string, delta: Partial<Coins>, note?: CoinNote,
  by?: { uid: string; name?: string }, undoLast = false) {
  const ref = doc(db, "users", uid, "characters", charId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error(tr("Charakter nicht gefunden.", "Character not found."));
    const data = snap.data() as { coins?: Coins; coinLog?: CoinLogEntry[]; equipment?: string[] };
    const legacy = splitEquipment(data.equipment);
    const purse = add(normalize(data.coins), legacy.coins);
    let log = data.coinLog ?? [];
    let d = delta;
    if (undoLast) {
      if (!log.length) throw new Error(tr("Nichts rückgängig zu machen.", "Nothing to undo."));
      d = Object.fromEntries(Object.entries(log[0].delta).map(([k, v]) => [k, -(v ?? 0)]));
      log = log.slice(1);
    }
    const coins = add(purse, d);
    if (isNegative(coins)) throw new Error(tr("Nicht genug Münzen.", "Not enough coins."));
    const coinLog = undoLast ? log : [logEntry(d, note, by), ...log].slice(0, LOG_MAX);
    const upd: Record<string, unknown> = { coins, coinLog, updatedAt: Date.now() };
    if (legacy.items.length !== (data.equipment ?? []).length) upd.equipment = legacy.items;
    tx.update(ref, upd);
  });
}

/** Group funds (campaigns/{id}/state/inventory): coins and their log only; items stay untouched. */
export async function changeGroupCoins(campaignId: string, delta: Partial<Coins>, note?: CoinNote,
  by?: { uid: string; name?: string }, undoLast = false) {
  return changeCampaignCoins(campaignId, false, delta, note, by, undoLast);
}

/** Private DM purse: the same transaction semantics, protected by DM-only document rules. */
export async function changeHiddenCoins(campaignId: string, delta: Partial<Coins>, note?: string,
  by?: { uid: string; name?: string }, undoLast = false) {
  return changeCampaignCoins(campaignId, true, delta, note, by, undoLast);
}

async function changeCampaignCoins(campaignId: string, hidden: boolean, delta: Partial<Coins>, note?: CoinNote,
  by?: { uid: string; name?: string }, undoLast = false) {
  const ref = doc(db, "campaigns", campaignId, hidden ? "dm" : "state", "inventory");
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const data = (snap.data() ?? {}) as { coins?: Coins; coinLog?: CoinLogEntry[] };
    const purse = normalize(data.coins);
    let log = data.coinLog ?? [];
    let d = delta;
    if (undoLast) {
      if (!log.length) throw new Error(tr("Nichts rückgängig zu machen.", "Nothing to undo."));
      d = Object.fromEntries(Object.entries(log[0].delta).map(([k, v]) => [k, -(v ?? 0)]));
      log = log.slice(1);
    }
    const coins = add(purse, d);
    if (isNegative(coins)) throw new Error(hidden ? tr("Nicht genug Münzen im versteckten Geldbeutel.", "Not enough coins in the hidden purse.") : tr("Nicht genug Münzen in der Gruppenkasse.", "Not enough coins in the party funds."));
    const coinLog = undoLast ? log : [logEntry(d, note, by), ...log].slice(0, LOG_MAX);
    if (snap.exists()) tx.update(ref, { coins, coinLog });
    else tx.set(ref, { items: [], coins, coinLog });
  });
}
