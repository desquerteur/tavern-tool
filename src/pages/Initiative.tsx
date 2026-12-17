import { useConfirm } from "../components/useConfirm";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { rollDie } from "../lib/dice";
import { emitRoll } from "../lib/rollEvents";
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
  const ask = useConfirm([campaignId, state]);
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

  const root = useRef<HTMLDivElement>(null);

  const step = (dir: 1 | -1) => {
    // Keep the combatant whose turn it is on screen.
    requestAnimationFrame(() => root.current?.querySelector(".combatant.active")?.scrollIntoView({ block: "nearest" }));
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
  };

  if (error && !ready) return <div className="tracker"><p className="error">{error}</p></div>;
  if (!ready) return <p className="muted">Lade Initiative…</p>;

  return (
    <div className="tracker" ref={root}>
      {error && <p className="error">{error}</p>}
      <AddForm campaignId={campaignId} startOpen={state.combatants.length === 0}
        onAdd={(c) => update((s) => withList(s, [...s.combatants, c]))} />
      {state.combatants.length === 0 && <p className="card empty">Noch keine Teilnehmer.</p>}
      {state.combatants.map((c, i) => (
        <Row key={c.id} c={c} active={i === state.turn}
          onPatch={(fn) => patch(c.id, fn)}
          onRemove={() => update((s) => withList(s, s.combatants.filter((x) => x.id !== c.id)))} />
      ))}
      {state.combatants.length > 0 && (
        <>
          <button className="ghost tracker-clear"
            onClick={async () => await ask("Kampf beenden", "Alle Teilnehmer entfernen?", true) && update(() => EMPTY)}>
            Kampf beenden
          </button>
          <div className="turn-bar">
            <button onClick={() => step(-1)}>◀ Zurück</button>
            <div className="round"><small>Runde</small>{state.round}</div>
            <button className="primary" onClick={() => step(1)}>Nächster ▶</button>
          </div>
        </>
      )}
    </div>
  );
}

function AddForm({ startOpen, onAdd, campaignId }: { startOpen: boolean; onAdd: (c: Combatant) => void; campaignId?: string }) {
  const [open, setOpen] = useState(startOpen);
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
    let initiative = Number(init);
    if (init === "") {
      const d = rollDie(20);
      const b = Number(bonus || 0);
      initiative = d + b;
      emitRoll({ result: { expression: `1d20${b ? (b > 0 ? `+${b}` : b) : ""}`, mode: "normal", total: initiative, modifier: b,
        nat20: d === 20, nat1: d === 1, rolls: [{ sides: 20, value: d, kept: true }] },
        label: `Initiative ${name.trim()}`, kind: "initiative", characterName: name.trim(), campaignId: campaignId ?? null });
    }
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
    <details className="card add-card" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>＋ Teilnehmer hinzufügen</summary>
      <form className="add-form" onSubmit={submit}>
        <label className="wide">Name
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label className="half">Initiative
          <input type="number" placeholder="würfeln" value={init} onChange={(e) => setInit(e.target.value)} />
        </label>
        <label className="half" title="Wird gewürfelt, wenn Initiative leer ist">oder d20 {fmtMod(Number(bonus || 0))}
          <input type="number" value={bonus} onChange={(e) => setBonus(e.target.value)} />
        </label>
        <label>HP
          <input type="number" value={hp} onChange={(e) => setHp(e.target.value)} />
        </label>
        <label>AC
          <input type="number" value={ac} onChange={(e) => setAc(e.target.value)} />
        </label>
        <label>Typ
          <select value={isPlayer ? "p" : "m"} onChange={(e) => setIsPlayer(e.target.value === "p")}>
            <option value="m">Monster</option>
            <option value="p">Spieler</option>
          </select>
        </label>
        <button className="primary">Hinzufügen</button>
      </form>
    </details>
  );
}

function Row({ c, active, onPatch, onRemove }: {
  c: Combatant;
  active: boolean;
  onPatch: (fn: (c: Combatant) => Combatant) => void;
  onRemove: () => void;
}) {
  const [amount, setAmount] = useState("");

  // An empty amount field means 1, so the buttons work as quick -1 / +1.
  const changeHp = (sign: 1 | -1) => {
    const n = Math.abs(Number(amount || 1));
    if (!n) return;
    onPatch((x) => ({ ...x, hp: Math.max(0, Math.min(x.maxHp ?? Infinity, (x.hp ?? 0) + sign * n)) }));
    setAmount("");
  };

  const ratio = c.maxHp ? Math.max(0, Math.min(1, (c.hp ?? 0) / c.maxHp)) : 0;

  return (
    <div className={`card combatant${active ? " active" : ""}${c.isPlayer ? " player" : ""}${c.hp === 0 ? " down" : ""}`}>
      <div className="combatant-head">
        <span className="init-box" title="Initiative">{c.initiative}</span>
        <div className="combatant-name">
          <strong>{c.name}</strong>
          <small>{c.isPlayer ? "Spieler" : "Monster"}{c.hp === 0 && " · 0 HP"}</small>
        </div>
        {c.ac !== undefined && <span className="ac-shield" title="Armor Class"><small>AC</small>{c.ac}</span>}
        <button className="remove" onClick={onRemove} aria-label={`${c.name} entfernen`}>✕</button>
      </div>
      {c.hp !== undefined && (
        <div className="hp-block">
          <div className="hp-info">
            <span>HP {c.hp} / {c.maxHp}</span>
            <div className="hp-bar">
              <i className={ratio <= 0.25 ? "critical" : ratio <= 0.5 ? "hurt" : ""} style={{ width: `${ratio * 100}%` }} />
            </div>
          </div>
          <div className="hp-controls">
            <button className="dmg" onClick={() => changeHp(-1)} aria-label="Schaden">−</button>
            <input type="number" min="0" placeholder="1" inputMode="numeric" aria-label="HP-Änderung"
              value={amount} onChange={(e) => setAmount(e.target.value)} />
            <button className="heal" onClick={() => changeHp(1)} aria-label="Heilen">+</button>
          </div>
        </div>
      )}
      <div className="conditions">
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
    <div className="page initiative-page">
      <h1>Initiative</h1>
      <InitiativeTracker />
    </div>
  );
}
