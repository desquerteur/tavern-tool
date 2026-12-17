import { useConfirm } from "../components/useConfirm";
import { useState, type ReactNode } from "react";
import {
  COIN_KEYS, COIN_LABEL, COIN_NAME, COIN_VALUE, coinWeight, fmtDelta, fmtGp, pay, totalGp, diff,
  type CoinKey, type CoinLogEntry, type Coins,
} from "../lib/coins";
import "./CoinPurse.css";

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
  const [err, setErr] = useState("");
  const ask = useConfirm([coins, amount, denom, note, busy, canSpend]);
  const editable = canAdd || canSpend;

  const run = async (p: () => Promise<unknown>) => {
    setErr(""); setBusy(true);
    try { await p(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const step = (k: CoinKey, n: number) => {
    if (n < 0 && coins[k] + n < 0) { setErr(`Nicht genug ${COIN_NAME[k]}.`); return; }
    run(() => onChange({ [k]: n }, note || undefined));
  };
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  const doAdd = () => n > 0 && run(async () => { await onChange({ [denom]: n }, note || undefined); setAmount(""); setNote(""); });
  const doPay = async () => {
    if (n <= 0) return;
    const r = pay(coins, n, denom);
    if (!r) { setErr(`Nicht genug Geld: ${n} ${COIN_LABEL[denom]} kosten ${fmtGp((n * COIN_VALUE[denom]) / 100)} GM, im Beutel sind ${fmtGp(totalGp(coins))} GM.`); return; }
    if (r.changed && !await ask("Wechseln und bezahlen", `Nicht genug ${COIN_NAME[denom]}münzen – Wechselgeld machen?\n${fmtDelta(diff(coins, r.coins))}`)) return;
    run(async () => { await onChange(diff(coins, r.coins), note || undefined); setAmount(""); setNote(""); });
  };

  return (
    <section className="purse">
      <div className="purse-head">
        <h4 className="purse-title">{title}</h4>
        <span className="purse-total" title="Gesamtwert in Goldmünzen">≈ {fmtGp(totalGp(coins))} GM</span>
      </div>
      <div className="purse-coins">
        {COIN_KEYS.map((k) => (
          <div key={k} className={`purse-coin c-${k}`}>
            <span className="purse-chip" aria-hidden>{COIN_LABEL[k]}</span>
            <b className="purse-num" aria-label={`${coins[k]} ${COIN_NAME[k]}`}>{coins[k].toLocaleString("de-AT")}</b>
            {editable && (
              <div className="purse-steps">
                {canSpend && <button disabled={busy || coins[k] < 10} onClick={() => step(k, -10)} aria-label={`10 ${COIN_NAME[k]} abziehen`}>−10</button>}
                {canSpend && <button disabled={busy || coins[k] < 1} onClick={() => step(k, -1)} aria-label={`1 ${COIN_NAME[k]} abziehen`}>−</button>}
                {canAdd && <button disabled={busy} onClick={() => step(k, 1)} aria-label={`1 ${COIN_NAME[k]} hinzufügen`}>+</button>}
                {canAdd && <button disabled={busy} onClick={() => step(k, 10)} aria-label={`10 ${COIN_NAME[k]} hinzufügen`}>+10</button>}
              </div>
            )}
          </div>
        ))}
      </div>
      {editable && (
        <form className="purse-form" onSubmit={(e) => { e.preventDefault(); doAdd(); }}>
          <div className="purse-row">
            <input type="number" min={1} inputMode="numeric" placeholder="Betrag" value={amount} aria-label="Betrag"
              onChange={(e) => setAmount(e.target.value)} />
            <select value={denom} onChange={(e) => setDenom(e.target.value as CoinKey)} aria-label="Münzart">
              {COIN_KEYS.map((k) => <option key={k} value={k}>{COIN_LABEL[k]}</option>)}
            </select>
          </div>
          <input className="purse-note" placeholder="Notiz (optional), z. B. Taverne" maxLength={80} value={note}
            onChange={(e) => setNote(e.target.value)} aria-label="Notiz" />
          <div className="purse-row">
            {canAdd && <button type="submit" className="purse-add" disabled={busy || n <= 0}>Hinzufügen</button>}
            {canSpend && <button type="button" className="purse-pay" disabled={busy || n <= 0} onClick={doPay}>Bezahlen</button>}
          </div>
        </form>
      )}
      {!editable && readOnlyHint && <p className="muted purse-hint">{readOnlyHint}</p>}
      {err && <p className="purse-err" role="alert">{err}</p>}
      {showWeight && <p className="muted purse-hint">Münzgewicht: {fmtGp(coinWeight(coins))} lb (50 Münzen = 1 lb)</p>}
      {children}
      {log.length > 0 && (
        <div className="purse-log">
          <div className="purse-log-head">
            <span className="sh-label">Letzte Buchungen</span>
            {onUndo && editable && <button className="ghost" disabled={busy} onClick={() => run(onUndo)}>↶ Rückgängig</button>}
          </div>
          <ul>
            {log.slice(0, 8).map((e) => (
              <li key={`${e.t}-${fmtDelta(e.delta)}`}>
                <span className={`purse-delta${Object.values(e.delta).some((v) => (v ?? 0) < 0) ? " neg" : ""}`}>{fmtDelta(e.delta) || "±0"}</span>
                <span className="purse-log-note">{e.note ?? ""}{e.byName ? ` · ${e.byName}` : ""}</span>
                <time className="muted">{new Date(e.t).toLocaleTimeString("de-AT", { hour: "2-digit", minute: "2-digit" })}</time>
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
    <button className="coin-chip" onClick={onClick} title="Geldbeutel öffnen" aria-label={`Geldbeutel: ${fmtGp(totalGp(coins))} Goldmünzen`}>
      <span aria-hidden>🪙</span> {fmtGp(Math.floor(totalGp(coins) * 100) / 100)} GM
    </button>
  );
}
