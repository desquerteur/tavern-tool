import { useEffect, useState, type FormEvent } from "react";
import { roll, type RollMode, type RollResult } from "../lib/dice";
import "./Play.css";

const KEY = "tavern.diceHistory";
type Entry = RollResult & { id: string };

function loadHistory(): Entry[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

const critClass = (r: RollResult) => (r.nat20 ? " nat20" : r.nat1 ? " nat1" : "");

export default function Dice() {
  const [history, setHistory] = useState<Entry[]>(loadHistory);
  const [expr, setExpr] = useState("1d20+5");
  const [mode, setMode] = useState<RollMode>("normal");
  const [error, setError] = useState("");

  useEffect(() => localStorage.setItem(KEY, JSON.stringify(history)), [history]);

  const doRoll = (e: string) => {
    try {
      const r = roll(e, mode);
      setError("");
      setHistory((h) => [{ ...r, id: crypto.randomUUID() }, ...h].slice(0, 30));
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    doRoll(expr);
  };

  const last = history[0];

  return (
    <div className="page play">
      <h1>Würfel</h1>
      <div className="card">
        <div className="dice-buttons">
          {[4, 6, 8, 10, 12, 20, 100].map((s) => (
            <button key={s} onClick={() => doRoll(`1d${s}`)}>d{s}</button>
          ))}
        </div>
        <div className="row">
          {(["adv", "dis"] as const).map((m) => (
            <button key={m} aria-pressed={mode === m} className={mode === m ? "primary" : ""}
              onClick={() => setMode(mode === m ? "normal" : m)}>
              {m === "adv" ? "Advantage (Vorteil)" : "Disadvantage (Nachteil)"}
            </button>
          ))}
        </div>
        <form className="row" onSubmit={submit}>
          <input className="grow" value={expr} onChange={(e) => setExpr(e.target.value)}
            placeholder="z. B. 2d6+3, 4d6kh3, 1d20+5 adv" aria-label="Würfelausdruck" />
          <button className="primary">Würfeln</button>
        </form>
        {error && <p className="error">{error}</p>}
      </div>

      {last && (
        <div key={last.id} className={"card result" + critClass(last)}>
          <div className="total">{last.total}</div>
          <Rolls r={last} />
          {last.nat20 && <strong>Natural 20!</strong>}
          {!last.nat20 && last.nat1 && <strong>Natural 1!</strong>}
        </div>
      )}

      {history.length > 0 && (
        <div className="card">
          <div className="row between">
            <h3>Verlauf</h3>
            <button onClick={() => setHistory([])}>Leeren</button>
          </div>
          {history.map((r) => (
            <div key={r.id} className={"history-row" + critClass(r)}>
              <b>{r.total}</b>
              <Rolls r={r} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Rolls({ r }: { r: RollResult }) {
  return (
    <span className="muted">
      {r.expression}{r.mode !== "normal" && ` ${r.mode}`}: [
      {r.rolls.map((d, i) => (
        <span key={i}>{i > 0 && ", "}{d.kept ? d.value : <s>{d.value}</s>}</span>
      ))}
      ]{r.modifier !== 0 && ` ${r.modifier > 0 ? "+" : ""}${r.modifier}`}
    </span>
  );
}
