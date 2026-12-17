import { useConfirm } from "../components/useConfirm";
import { formatLocale, tr } from "../i18n/locale";
import { useState, type ReactNode } from "react";
import {
  COIN_KEYS, COIN_LABEL, COIN_NAME, COIN_VALUE, coinNoteText, coinWeight, fmtDelta, fmtGp, pay, totalGp, diff,
  type CoinKey, type CoinLogEntry, type Coins,
} from "../lib/coins";
import "./CoinPurse.css";

type PurseError = string | { coin: CoinKey } | { count: number; denom: CoinKey; balance: number };

function errorMessage(error: PurseError) {
  if (typeof error === "string") return error;
  if ("coin" in error) return tr(`Nicht genug ${COIN_NAME[error.coin]}.`, `Not enough ${COIN_NAME[error.coin]} coins.`);
  const amountDue = error.count.toLocaleString(formatLocale()) + " " + COIN_LABEL[error.denom];
  const cost = fmtGp((error.count * COIN_VALUE[error.denom]) / 100) + " " + COIN_LABEL.gp;
  const available = fmtGp(error.balance) + " " + COIN_LABEL.gp;
  return tr(`Nicht genug Geld: ${amountDue} kosten ${cost}, im Beutel sind ${available}.`,
    `Insufficient funds: ${amountDue} costs ${cost}, but you have ${available}.`);
}

/**
 * Coin purse (Geldbeutel / Gruppenkasse): ±1 / ±10 per denomination without a keyboard, an amount field
 * with "Hinzufügen" / "Bezahlen" (makes change after asking), an optional note and the last entries with undo.
 */
export function CoinPurse({ title, coins, log = [], onChange, onUndo, canAdd = true, canSpend = true, showWeight, readOnlyHint, children }: {
  title: string;
  coins: Coins;
  log?: CoinLogEntry[];
  /** Applies a signed delta per denomination; rejects with a message if the purse can't cover it. */
  onChange: (delta: Partial<Coins>, note?: string) => Promise<unknown>;
  onUndo?: () => Promise<unknown>;
  canAdd?: boolean;
  canSpend?: boolean;
  showWeight?: boolean;
  readOnlyHint?: string;
  children?: ReactNode;
}) {
  const [amount, setAmount] = useState("");
  const [denom, setDenom] = useState<CoinKey>("gp");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<PurseError>("");
  const ask = useConfirm([coins, amount, denom, note, busy, canSpend]);
  const editable = canAdd || canSpend;

  const run = async (p: () => Promise<unknown>) => {
    setErr(""); setBusy(true);
    try { await p(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const step = (k: CoinKey, n: number) => {
    if (n < 0 && coins[k] + n < 0) { setErr({ coin: k }); return; }
    run(() => onChange({ [k]: n }, note || undefined));
  };
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  const doAdd = () => n > 0 && run(async () => { await onChange({ [denom]: n }, note || undefined); setAmount(""); setNote(""); });
  const doPay = async () => {
    if (n <= 0) return;
    const r = pay(coins, n, denom);
    if (!r) { setErr({ count: n, denom, balance: totalGp(coins) }); return; }
    if (r.changed && !await ask(tr("Wechseln und bezahlen", "Make change and pay"), tr(`Nicht genug ${COIN_NAME[denom]}münzen – Wechselgeld machen?`, `Not enough ${COIN_NAME[denom]} coins. Make change?`) + "\n" + fmtDelta(diff(coins, r.coins)))) return;
    run(async () => { await onChange(diff(coins, r.coins), note || undefined); setAmount(""); setNote(""); });
  };

  return (
    <section className="purse">
      <div className="purse-head">
        <h4 className="purse-title">{title}</h4>
        <span className="purse-total" title={tr("Gesamtwert in Goldmünzen", "Total value in gold pieces")}>≈ {fmtGp(totalGp(coins))} {COIN_LABEL.gp}</span>
      </div>
      <div className="purse-coins">
        {COIN_KEYS.map((k) => (
          <div key={k} className={`purse-coin c-${k}`}>
            <span className="purse-chip" aria-hidden>{COIN_LABEL[k]}</span>
            <b className="purse-num" aria-label={`${coins[k].toLocaleString(formatLocale())} ${COIN_NAME[k]}`}>{coins[k].toLocaleString(formatLocale())}</b>
            {editable && (
              <div className="purse-steps">
                {canSpend && <button disabled={busy || coins[k] < 10} onClick={() => step(k, -10)} aria-label={tr(`10 ${COIN_NAME[k]} abziehen`, `Subtract 10 ${COIN_NAME[k]}`)}>−10</button>}
                {canSpend && <button disabled={busy || coins[k] < 1} onClick={() => step(k, -1)} aria-label={tr(`1 ${COIN_NAME[k]} abziehen`, `Subtract 1 ${COIN_NAME[k]}`)}>−</button>}
                {canAdd && <button disabled={busy} onClick={() => step(k, 1)} aria-label={tr(`1 ${COIN_NAME[k]} hinzufügen`, `Add 1 ${COIN_NAME[k]}`)}>+</button>}
                {canAdd && <button disabled={busy} onClick={() => step(k, 10)} aria-label={tr(`10 ${COIN_NAME[k]} hinzufügen`, `Add 10 ${COIN_NAME[k]}`)}>+10</button>}
              </div>
            )}
          </div>
        ))}
      </div>
      {editable && (
        <form className="purse-form" onSubmit={(e) => { e.preventDefault(); doAdd(); }}>
          <div className="purse-row">
            <input type="number" min={1} inputMode="numeric" placeholder={tr("Betrag", "Amount")} value={amount} aria-label={tr("Betrag", "Amount")}
              onChange={(e) => setAmount(e.target.value)} />
            <select value={denom} onChange={(e) => setDenom(e.target.value as CoinKey)} aria-label={tr("Münzart", "Denomination")}>
              {COIN_KEYS.map((k) => <option key={k} value={k}>{COIN_LABEL[k]}</option>)}
            </select>
          </div>
          <input className="purse-note" placeholder={tr("Notiz (optional), z. B. Taverne", "Note (optional), e.g. tavern")} maxLength={80} value={note}
            onChange={(e) => setNote(e.target.value)} aria-label={tr("Notiz", "Note")} />
          <div className="purse-row">
            {canAdd && <button type="submit" className="purse-add" disabled={busy || n <= 0}>{tr("Hinzufügen", "Add")}</button>}
            {canSpend && <button type="button" className="purse-pay" disabled={busy || n <= 0} onClick={doPay}>{tr("Bezahlen", "Pay")}</button>}
          </div>
        </form>
      )}
      {!editable && readOnlyHint && <p className="muted purse-hint">{readOnlyHint}</p>}
      {err && <p className="purse-err" role="alert">{errorMessage(err)}</p>}
      {showWeight && <p className="muted purse-hint">{tr("Münzgewicht:", "Coin weight:")} {fmtGp(coinWeight(coins))} {tr("Pfund (50 Münzen = 1 Pfund)", "lb (50 coins = 1 lb)")}</p>}
      {children}
      {log.length > 0 && (
        <div className="purse-log">
          <div className="purse-log-head">
            <span className="sh-label">{tr("Letzte Buchungen", "Recent transactions")}</span>
            {onUndo && editable && <button className="ghost" disabled={busy} onClick={() => run(onUndo)}>{tr("↶ Rückgängig", "↶ Undo")}</button>}
          </div>
          <ul>
            {log.slice(0, 8).map((e) => (
              <li key={`${e.t}-${fmtDelta(e.delta)}`}>
                <span className={`purse-delta${Object.values(e.delta).some((v) => (v ?? 0) < 0) ? " neg" : ""}`}>{fmtDelta(e.delta) || "±0"}</span>
                <span className="purse-log-note">{coinNoteText(e)}{e.byName ? ` · ${!e.by && e.byName === "Ehemaliges Mitglied" ? tr(e.byName, "Former member") : e.byName}` : ""}</span>
                <time className="muted">{new Date(e.t).toLocaleTimeString(formatLocale(), { hour: "2-digit", minute: "2-digit" })}</time>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/** Small header chip, e.g. "🪙 37 GM". */
export function CoinChip({ coins, onClick }: { coins: Coins; onClick?: () => void }) {
  return (
    <button className="coin-chip" onClick={onClick} title={tr("Geldbeutel öffnen", "Open coin purse")} aria-label={tr(`Geldbeutel: ${fmtGp(totalGp(coins))} Goldmünzen`, `Coin purse: ${fmtGp(totalGp(coins))} gold pieces`)}>
      <span aria-hidden>🪙</span> {fmtGp(Math.floor(totalGp(coins) * 100) / 100)} {COIN_LABEL.gp}
    </button>
  );
}
