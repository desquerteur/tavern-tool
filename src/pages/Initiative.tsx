import { useEffect, useRef, useState, type FormEvent } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { rollDie } from "../lib/dice";
import { fmtMod, type Combatant } from "../lib/types";
import "./Play.css";

const CONDITIONS = [
  "Blinded", "Charmed", "Deafened", "Exhaustion", "Frightened", "Grappled", "Incapacitated", "Invisible",
  "Paralyzed", "Petrified", "Poisoned", "Prone", "Restrained", "Stunned", "Unconscious",
];

interface State {
  combatants: Combatant[];
  round: number;
  turn: number;
}

const EMPTY: State = { combatants: [], round: 1, turn: 0 };
const KEY = "tavern.initiative";

const normalize = (v: Partial<State> | undefined): State => ({
  combatants: v?.combatants ?? [],
  round: v?.round ?? 1,
  turn: v?.turn ?? 0,
});

function loadLocal(): State {
  try {
    return normalize(JSON.parse(localStorage.getItem(KEY) ?? "{}"));
  } catch {
    return EMPTY;
  }
}

/** Replaces the list (sorted by initiative) while the same combatant keeps the turn. */
function withList(s: State, list: Combatant[]): State {
  const sorted = [...list].sort((a, b) => b.initiative - a.initiative);
  const activeId = s.combatants[s.turn]?.id;
  const started = s.turn > 0 || s.round > 1;
  const i = started ? sorted.findIndex((c) => c.id === activeId) : -1;
  const turn = i >= 0 ? i : Math.max(0, Math.min(s.turn, sorted.length - 1));
  return { ...s, combatants: sorted, turn };
}

export function InitiativeTracker({ campaignId }: { campaignId?: string }) {
  const [state, setState] = useState<State>(() => (campaignId ? EMPTY : loadLocal()));
  const [ready, setReady] = useState(!campaignId);
  const [error, setError] = useState("");
  const current = useRef(state);

  useEffect(() => {
    if (!campaignId) return;
    setReady(false);
    return onSnapshot(
      doc(db, "campaigns", campaignId, "state", "initiative"),
      (snap) => {
        current.current = normalize(snap.data());
        setState(current.current);
        setReady(true);
        setError("");
      },
      (e) => setError(e.message),
    );
  }, [campaignId]);

  const update = (fn: (s: State) => State) => {
    const next = fn(current.current);
    current.current = next;
    setState(next);
    if (campaignId) {
      // JSON round trip drops undefined fields, which Firestore rejects.
      setDoc(doc(db, "campaigns", campaignId, "state", "initiative"), JSON.parse(JSON.stringify(next)))
        .catch((e) => setError(e.message));
    } else {
      localStorage.setItem(KEY, JSON.stringify(next));
    }
  };

  const patch = (id: string, fn: (c: Combatant) => Combatant) =>
    update((s) => ({ ...s, combatants: s.combatants.map((c) => (c.id === id ? fn(c) : c)) }));

  const step = (dir: 1 | -1) =>
    update((s) => {
      const n = s.combatants.length;
      if (!n) return s;
      let turn = s.turn + dir;
      let round = s.round;
      if (turn >= n) { turn = 0; round++; }
      if (turn < 0) {
        if (round === 1) return s;
        turn = n - 1;
        round--;
      }
      return { ...s, turn, round };
    });

  if (error && !ready) return <p className="error">{error}</p>;
  if (!ready) return <p className="muted">Lade Initiative…</p>;

  return (
    <div className="play tracker">
      <div className="card row between">
        <strong>Runde {state.round}</strong>
        <div className="row">
          <button onClick={() => step(-1)}>◀ Zurück</button>
          <button className="primary" onClick={() => step(1)}>Nächster Zug ▶</button>
          <button onClick={() => confirm("Alle Teilnehmer entfernen?") && update(() => EMPTY)}>Leeren</button>
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      <AddForm onAdd={(c) => update((s) => withList(s, [...s.combatants, c]))} />
      {state.combatants.length === 0 && <p className="muted">Noch keine Teilnehmer.</p>}
      {state.combatants.map((c, i) => (
        <Row key={c.id} c={c} active={i === state.turn}
          onPatch={(fn) => patch(c.id, fn)}
          onRemove={() => update((s) => withList(s, s.combatants.filter((x) => x.id !== c.id)))} />
      ))}
    </div>
  );
}

function AddForm({ onAdd }: { onAdd: (c: Combatant) => void }) {
  const [name, setName] = useState("");
  const [init, setInit] = useState("");
  const [bonus, setBonus] = useState("0");
  const [hp, setHp] = useState("");
  const [ac, setAc] = useState("");
  const [isPlayer, setIsPlayer] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    // An empty initiative field means: roll d20 + bonus.
    const initiative = init !== "" ? Number(init) : rollDie(20) + Number(bonus || 0);
    onAdd({
      id: crypto.randomUUID(),
      name: name.trim(),
      initiative,
      ...(hp !== "" && { hp: Number(hp), maxHp: Number(hp) }),
      ...(ac !== "" && { ac: Number(ac) }),
      isPlayer,
      conditions: [],
    });
    setName("");
    setInit("");
  };

  return (
    <form className="card row" onSubmit={submit}>
      <input className="grow" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
      <input className="num" type="number" placeholder="Init" value={init} onChange={(e) => setInit(e.target.value)} />
      <label className="muted" title="Wird gewürfelt, wenn Init leer ist">
        oder d20 {fmtMod(Number(bonus || 0))}{" "}
        <input className="num" type="number" value={bonus} onChange={(e) => setBonus(e.target.value)} />
      </label>
      <input className="num" type="number" placeholder="HP" value={hp} onChange={(e) => setHp(e.target.value)} />
      <input className="num" type="number" placeholder="AC" value={ac} onChange={(e) => setAc(e.target.value)} />
      <select value={isPlayer ? "p" : "m"} onChange={(e) => setIsPlayer(e.target.value === "p")}>
        <option value="m">Monster</option>
        <option value="p">Spieler</option>
      </select>
      <button className="primary">Hinzufügen</button>
    </form>
  );
}

function Row({ c, active, onPatch, onRemove }: {
  c: Combatant;
  active: boolean;
  onPatch: (fn: (c: Combatant) => Combatant) => void;
  onRemove: () => void;
}) {
  const [amount, setAmount] = useState("");

  const changeHp = (sign: 1 | -1) => {
    const n = Math.abs(Number(amount));
    if (!n) return;
    onPatch((x) => ({ ...x, hp: Math.max(0, Math.min(x.maxHp ?? Infinity, (x.hp ?? 0) + sign * n)) }));
    setAmount("");
  };

  return (
    <div className={`card combatant${active ? " active" : ""}${c.isPlayer ? " player" : ""}${c.hp === 0 ? " down" : ""}`}>
      <div className="row">
        <span className="init">{c.initiative}</span>
        <strong className="grow">{c.name} <small className="muted">{c.isPlayer ? "Spieler" : "Monster"}</small></strong>
        {c.ac !== undefined && <span className="muted">AC {c.ac}</span>}
        {c.hp !== undefined && (
          <>
            <span>HP {c.hp}/{c.maxHp}</span>
            <input className="num" type="number" min="0" placeholder="±" aria-label="HP-Änderung"
              value={amount} onChange={(e) => setAmount(e.target.value)} />
            <button onClick={() => changeHp(-1)}>Schaden</button>
            <button onClick={() => changeHp(1)}>Heilen</button>
          </>
        )}
        <button onClick={onRemove} aria-label={`${c.name} entfernen`}>✕</button>
      </div>
      <div className="row chips">
        {c.conditions.map((cond) => (
          <button key={cond} className="chip" title="Entfernen"
            onClick={() => onPatch((x) => ({ ...x, conditions: x.conditions.filter((y) => y !== cond) }))}>
            {cond} ×
          </button>
        ))}
        <select value="" onChange={(e) => {
          const v = e.target.value;
          if (v) onPatch((x) => ({ ...x, conditions: [...x.conditions.filter((y) => y !== v), v] }));
        }}>
          <option value="">+ Condition</option>
          {CONDITIONS.filter((x) => !c.conditions.includes(x)).map((x) => <option key={x}>{x}</option>)}
        </select>
      </div>
    </div>
  );
}

export default function Initiative() {
  return (
    <div className="page">
      <h1>Initiative</h1>
      <InitiativeTracker />
    </div>
  );
}
