import { formatLocale, tr } from "../i18n/locale";
import { rollModeText } from "../lib/rollText";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { DiceInputError, getHistory, roll, setHistory, subscribeHistory, type HistoryEntry, type RollMode, type RollResult } from "../lib/dice";
import { afterRollShown, emitRoll } from "../lib/rollEvents";
import { getRollContext, subscribeRollContext } from "../lib/rollLog";
import { DiceAnimSetting } from "./Dice3DSettings";
import "./DiceFab.css";

const SIDES = [4, 6, 8, 10, 12, 20, 100];

const critClass = (r: RollResult) => (r.nat20 ? " nat20" : r.nat1 ? " nat1" : "");
const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

function Rolls({ r }: { r: RollResult }) {
  return (
    <span className="dice-detail">
      {r.expression}{r.mode !== "normal" && ` ${rollModeText(r.mode)}`}: [
      {r.rolls.map((d, i) => (
        <span key={i}>{i > 0 && ", "}{d.kept ? d.value : <s>{d.value}</s>}</span>
      ))}
      ]{r.modifier !== 0 && ` ${signed(r.modifier)}`}
    </span>
  );
}

/** Dice pool, modifier, advantage, result and history. Used by the floating button and the dice page. */
export function DiceTray({ historyLimit = 10 }: { historyLimit?: number }) {
  const history = useSyncExternalStore(subscribeHistory, getHistory);
  const [pool, setPool] = useState<Record<number, number>>({});
  const [mod, setMod] = useState(0);
  const [mode, setMode] = useState<RollMode>("normal");
  const [expr, setExpr] = useState("");
  const [error, setError] = useState<Error | null>(null);

  const dice = SIDES.filter((s) => pool[s]).map((s) => `${pool[s]}d${s}`);
  // An empty pool rolls a single d20.
  const built = (dice.length ? dice.join("+") : "1d20") + (mod ? signed(mod) : "");

  // Campaign context (last sheet / campaign page): rolls go to its roll log; the DM may roll hidden.
  const ctx = useSyncExternalStore(subscribeRollContext, getRollContext);
  const [hidden, setHidden] = useState(false);

  const doRoll = (expression: string) => {
    try {
      const r = roll(expression, mode);
      setError(null);
      emitRoll({ result: r, label: hidden && ctx?.isDm ? "Verdeckter Wurf" : `Wurf ${r.expression}${r.mode !== "normal" ? ` ${r.mode}` : ""}`,
        kind: "tray", hidden: hidden && !!ctx?.isDm });
      // The tray's result box updates once the 3D dice have landed (no spoiler while they roll).
      afterRollShown(() => setHistory([{ ...r, id: crypto.randomUUID() }, ...getHistory()]));
    } catch (err) {
      setError(err as Error);
    }
  };

  const add = (sides: number, n: number) =>
    setPool((p) => ({ ...p, [sides]: Math.max(0, Math.min(100, (p[sides] ?? 0) + n)) }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    doRoll(expr);
  };

  const last: HistoryEntry | undefined = history[0];

  return (
    <div className="dice-tray">
      <div className="dice-result-slot" aria-live="polite">
        {last ? (
          <div key={last.id} className={"dice-result" + critClass(last)}>
            <div className="dice-total">{last.total.toLocaleString(formatLocale())}</div>
            <Rolls r={last} />
            {last.nat20 && <strong>{tr("Natürliche 20!", "Natural 20!")}</strong>}
            {!last.nat20 && last.nat1 && <strong>{tr("Natürliche 1!", "Natural 1!")}</strong>}
          </div>
        ) : (
          <div className="dice-result dice-hint">{tr("Würfel antippen, dann würfeln.", "Tap the dice, then roll.")}</div>
        )}
      </div>

      <div className="dice-grid">
        {SIDES.map((s) => (
          <div key={s} className={"die" + (pool[s] ? " selected" : "")}>
            <button className="die-add" onClick={() => add(s, 1)} aria-label={tr(`d${s} hinzufügen`, `Add d${s}`)}>
              d{s}
              {!!pool[s] && <span className="die-count">{pool[s]}</span>}
            </button>
            {!!pool[s] && (
              <button className="die-remove" onClick={() => add(s, -1)} aria-label={tr(`d${s} entfernen`, `Remove d${s}`)}>−</button>
            )}
          </div>
        ))}
        <button className="die-clear" disabled={!dice.length && !mod && mode === "normal"}
          onClick={() => { setPool({}); setMod(0); setMode("normal"); setError(null); }}>
          {tr("Leeren", "Clear")}
        </button>
      </div>

      <div className="dice-options">
        <div className="dice-mod" role="group" aria-label={tr("Modifikator", "Modifier")}>
          <button onClick={() => setMod(mod - 1)} aria-label={tr("Modifikator verringern", "Decrease modifier")}>−</button>
          <span><small>{tr("MOD", "MOD")}</small>{signed(mod)}</span>
          <button onClick={() => setMod(mod + 1)} aria-label={tr("Modifikator erhöhen", "Increase modifier")}>+</button>
        </div>
        {(["adv", "dis"] as const).map((m) => (
          <button key={m} className={"dice-mode " + m} aria-pressed={mode === m}
            aria-label={rollModeText(m)} title={rollModeText(m)}
            onClick={() => setMode(mode === m ? "normal" : m)}>
            {rollModeText(m, true)}
          </button>
        ))}
        {ctx?.isDm && (
          <button className="dice-mode hidden-roll" aria-pressed={hidden} title={tr("Verdeckt: nur die Spielleitung sieht den Wurf", "Hidden: only the DM can see this roll")}
            onClick={() => setHidden(!hidden)}>
            {hidden && "🙈 "}{tr("Verdeckt", "Hidden")}
          </button>
        )}
      </div>
      {ctx && <p className="dice-ctx muted">{tr("Wird im Würfelprotokoll der Kampagne gespeichert", "Saved to the campaign roll log")}{ctx.characterName ? ` (${ctx.characterName})` : ""}.</p>}

      <button className="primary dice-roll" onClick={() => doRoll(built)}>
        {tr("Würfeln", "Roll")} <span>{built}{mode !== "normal" && ` ${rollModeText(mode, true)}`}</span>
      </button>

      <DiceAnimSetting />
      <details className="dice-expr">
        <summary>{tr("Ausdruck eingeben", "Enter expression")}</summary>
        <form onSubmit={submit}>
          <input value={expr} onChange={(e) => setExpr(e.target.value)} placeholder={tr("z. B. 4d6kh3, 2d6+3", "e.g. 4d6kh3, 2d6+3")}
            aria-label={tr("Würfelausdruck", "Dice expression")} />
          <button>{tr("Würfeln", "Roll")}</button>
        </form>
      </details>
      {error && <p className="dice-error">{error instanceof DiceInputError ? error.describe() : tr("Wurf fehlgeschlagen.", "Roll failed.")}</p>}

      {history.length > 0 && (
        <div className="dice-history">
          <div className="dice-history-head">
            <h3>{tr("Verlauf", "History")}</h3>
            <button className="ghost" onClick={() => setHistory([])}>{tr("Löschen", "Clear")}</button>
          </div>
          {history.slice(0, historyLimit).map((r) => (
            <div key={r.id} className={"dice-history-row" + critClass(r)}>
              <b>{r.total.toLocaleString(formatLocale())}</b>
              <Rolls r={r} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Floating roll button that opens the tray as a bottom sheet. Mount once inside the router. */
export default function DiceFab() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  const [compact, setCompact] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  // Shrink the button while the page scrolls so it covers less content; restore shortly after.
  useEffect(() => {
    let timer: number | undefined;
    const onScroll = () => {
      setCompact(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setCompact(false), 900);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = overflow;
    };
  }, [open]);

  // The dice page already shows the tray.
  // Hidden where the page has its own dice UI or a fixed bottom action bar (builder Back/Next).
  // /maps: the embedded world map has its own controls in that corner.
  if (pathname === "/dice" || pathname.startsWith("/builder") || pathname.startsWith("/maps")
    || pathname.startsWith("/login") || pathname.startsWith("/join")) return null;

  return (
    <>
      <button className={compact ? "dice-fab compact" : "dice-fab"} onClick={() => setOpen(true)} aria-label={tr("Würfel öffnen", "Open dice tray")} aria-haspopup="dialog">🎲</button>
      {open && (
        <div className="dice-backdrop" onClick={() => setOpen(false)}>
          <div className="dice-sheet" role="dialog" aria-modal="true" aria-label={tr("Würfel", "Dice")} onClick={(e) => e.stopPropagation()}>
            <div className="dice-sheet-head">
              <h2>{tr("Würfel", "Dice")}</h2>
              <button className="ghost" onClick={() => setOpen(false)} aria-label={tr("Schließen", "Close")}>✕</button>
            </div>
            <DiceTray />
          </div>
        </div>
      )}
    </>
  );
}
