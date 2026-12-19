import { AreaDamagePanel } from "../components/AreaDamagePanel";
import { GroupDamageError, groupDamageResult, type GroupHit } from "../lib/groupDamage";
import { SpellDamagePanel } from "../components/SpellDamagePanel";
import MonsterActions from "../components/MonsterActions";
import { ReactionControls } from "../components/ReactionControls";
import { effectiveAc, reactionMode, startTurnOnce, type ReactionMode } from "../rules/reactions";
import { enabled } from "../lib/automation";
import { useConfirm } from "../components/useConfirm";
import { formatLocale, tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { reconcile, type Encounter as State } from "../lib/initiativeSync";
import { doc, onSnapshot, runTransaction } from "firebase/firestore";
import { db } from "../lib/firebase";
import { rollDie } from "../lib/dice";
import { emitRoll } from "../lib/rollEvents";
import { fmtMod, type Combatant } from "../lib/types";
import type { Automation } from "../lib/automation";
import { CONDITIONS, afterHpChange, conditionEffects, conditionsAuto, effectText, impliedConditions, type Ruleset } from "../lib/conditionPlay";
import "./Play.css";
import "./InitiativeConditions.css";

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

/** automation and ruleset come from the loaded campaign's settings; without a campaign the tracker is solo. */
export function InitiativeTracker({ campaignId, automation, ruleset, isDm = !campaignId }: {
  campaignId?: string;
  automation?: Automation;
  isDm?: boolean;
  ruleset?: Ruleset;
}) {
  const edition = ruleset ?? "5e-2024";
  const auto = conditionsAuto(automation && !campaignId ? "demo" : campaignId, automation);
  const reaction = automation && !enabled(automation, "reactions") ? "manual" : reactionMode(campaignId, campaignId, automation);
  // A notice belongs to the campaign it was raised in and disappears when switching campaigns.
  const [notice, setNotice] = useState<{ campaignId?: string; text: string }>();
  const noticeText = notice && notice.campaignId === campaignId ? notice.text : "";
  const [state, setState] = useState<State>(() => (campaignId ? EMPTY : loadLocal()));
  const ask = useConfirm([campaignId, state]);
  const [ready, setReady] = useState(!campaignId);
  const [error, setError] = useState<"load" | "save" | null>(null);
  const [damageError, setDamageError] = useState<{ campaignId?: string; text: string }>();
  const errorText = error === "load" ? tr("Initiative konnte nicht geladen werden.", "Could not load initiative.")
    : tr("Initiative konnte nicht gespeichert werden.", "Could not save initiative.");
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
        setError(e => e === "load" ? null : e);
      },
      () => setError("load"),
    );
  }, [campaignId]);

  const update = async (fn: (s: State) => State, expectedTurn?: State): Promise<boolean> => {
    try {
      if (campaignId) {
        const party = doc(db, "campaigns", campaignId);
        const fight = doc(party, "state", "initiative");
        await runTransaction(db, async tx => {
          const campaign = await tx.get(party);
          if (!campaign.exists()) throw new Error("Campaign unavailable");
          const latest = normalize((await tx.get(fight)).data());
          const next = reconcile(latest, campaign.data().settings ?? {}, { ruleset: edition, automation }, fn, expectedTurn);
          if (next !== latest) tx.set(fight, JSON.parse(JSON.stringify(next)));
        });
        // The listener owns shared state, including any later changes by other players.
      } else {
        const next = fn(current.current);
        localStorage.setItem(KEY, JSON.stringify(next));
        current.current = next;
        setState(next);
      }
      setError(null);
      return true;
    } catch (reason) {
      setDamageError(reason instanceof GroupDamageError ? { campaignId, text: reason.message } : undefined);
      setError("save");
      return false;
    }
  };

  const patch = (id: string, fn: (c: Combatant) => Combatant, expectedTurn?: State) =>
    update(s => {
      if (!s.combatants.some(c => c.id === id)) throw new Error("Combatant removed");
      return { ...s, combatants: s.combatants.map(c => c.id === id ? fn(c) : c) };
    }, expectedTurn);

  const changeHp = async (id: string, delta: number) => {
    let message = "";
    const saved = await patch(id, c => {
      if (c.hp === undefined) throw new Error("HP unavailable");
      const hp = Math.max(0, Math.min(c.maxHp ?? Infinity, c.hp + delta));
      const result = afterHpChange(c, hp, edition, auto);
      const names = (list: string[]) => list.map(x => term(x)).join(", ");
      message = result.added.length
        ? tr(`${c.name}: ${names(result.added)} automatisch gesetzt (0 TP) – Chip entfernen, um zu überstimmen.`,
          `${c.name}: ${names(result.added)} added automatically (0 HP) – remove a chip to override.`)
        : result.removed.length
          ? tr(`${c.name}: ${names(result.removed)} endet durch Heilung.`, `${c.name}: ${names(result.removed)} ended by healing.`)
          : "";
      return result.combatant;
    });
    if (saved) setNotice({ campaignId, text: message });
    return saved;
  };

  const damageEnabled = isDm && enabled(automation, "damage");
  const applyHits = async (hits: GroupHit[]) => {
    if (!damageEnabled) return false;
    let message = "";
    const saved = await update(latest => {
      const result = groupDamageResult(latest, hits, edition, auto);
      message = result.changes.map(({ name, before, after, added }) =>
        `${name}: ${before} → ${after}` + (added.length ? " · " + added.map(x => term(x)).join(", ") : "")).join("; ");
      return result.encounter;
    });
    if (saved) setNotice({ campaignId, text: message });
    return saved;
  };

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
      const combatants = dir === 1 ? s.combatants.map((c, i) => i === turn ? startTurnOnce(c, reaction, round) : c) : s.combatants;
      return { ...s, combatants, turn, round };
    }, state);
  };

  const targets = state.combatants.map(c => ({ ...c, ac: effectiveAc(c) }));
  if (error && !ready) return <div className="tracker"><p className="error">{errorText}</p></div>;
  if (!ready) return <p className="muted">{tr("Lade Initiative…", "Loading initiative…")}</p>;

  return (
    <div className="tracker" ref={root}>
      {error && <p className="error" role="alert">{error === "save" && damageError && damageError.campaignId === campaignId ? damageError.text : errorText}</p>}
      {!auto && <p className="muted condition-mode">{tr("Zustandsautomatik ist in dieser Kampagne aus – Zustände und ihre Effekte werden manuell verwaltet.", "Condition automation is off in this campaign – manage conditions and their effects manually.")}</p>}
      {noticeText && <p className="condition-notice" role="status">{noticeText}</p>}
      <AddForm campaignId={campaignId} startOpen={state.combatants.length === 0}
        onAdd={(c) => update((s) => withList(s, [...s.combatants, c]))} />
      {isDm && <details className="card add-card">
        <summary>{tr("Monsteraktionen", "Monster actions")}</summary>
        <MonsterActions key={JSON.stringify([campaignId, edition, auto, damageEnabled, enabled(automation, "monsters")])}
          onApply={damageEnabled && enabled(automation, "monsters")
            ? (id, amount, expectedAc) => applyHits([{ id, amount, expectedAc }])
            : undefined}
          conditionsEnabled={auto} edition={edition} automation={enabled(automation, "monsters")} targets={targets}
          campaignId={campaignId} onAddCombatant={c => update(s => withList(s, [...s.combatants, c]))} />
      </details>}
      {damageEnabled && state.combatants.length > 0 &&
        // Keyed like AreaDamagePanel: a campaign, edition or condition-policy change drops a shown cast.
        // Attack spells carry the effective AC the DM confirmed; the transaction refuses the hit when
        // the latest AC differs (Shield in between), as for monster hits. Saves keep the plain HP patch.
        <SpellDamagePanel key={JSON.stringify(["single", campaignId, edition, auto])} conditionsEnabled={auto} combatants={targets}
          ruleset={ruleset} campaignId={campaignId} automation="on"
          onApply={(id, amount, guard) => guard ? applyHits([{ id, amount, expectedAc: guard.expectedAc }]) : changeHp(id, -amount)} />}
      {damageEnabled && state.combatants.length > 0 &&
        <AreaDamagePanel key={JSON.stringify(["area", campaignId, edition, auto])} conditionsEnabled={auto}
          combatants={targets} ruleset={edition} campaignId={campaignId} onApply={applyHits} />}
      {state.combatants.length === 0 && <p className="card empty">{tr("Noch keine Teilnehmer.", "No combatants yet.")}</p>}
      {state.combatants.map((c, i) => (
        <Row key={c.id} c={c} active={i === state.turn} auto={auto} ruleset={edition} reaction={reaction} round={state.round} onHp={delta => changeHp(c.id, delta)}
          onPatch={(fn) => patch(c.id, fn, state)}
          onRemove={() => update((s) => withList(s, s.combatants.filter((x) => x.id !== c.id)))} />
      ))}
      {state.combatants.length > 0 && (
        <>
          <button className="ghost tracker-clear"
            onClick={async () => await ask(tr("Kampf beenden", "End combat"), tr("Alle Teilnehmer entfernen?", "Remove all combatants?"), true) && update(() => EMPTY)}>
            {tr("Kampf beenden", "End combat")}
          </button>
          <div className="turn-bar">
            <button onClick={() => step(-1)}>{tr("◀ Zurück", "◀ Previous")}</button>
            <div className="round"><small>{tr("Runde", "Round")}</small>{state.round.toLocaleString(formatLocale())}</div>
            <button className="primary" onClick={() => step(1)}>{tr("Nächster ▶", "Next ▶")}</button>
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
      <summary>{tr("＋ Teilnehmer hinzufügen", "＋ Add combatant")}</summary>
      <form className="add-form" onSubmit={submit}>
        <label className="wide">{tr("Name", "Name")}
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label className="half">{tr("Initiative", "Initiative")}
          <input type="number" placeholder={tr("würfeln", "roll")} value={init} onChange={(e) => setInit(e.target.value)} />
        </label>
        <label className="half" title={tr("Wird gewürfelt, wenn Initiative leer ist", "Rolled if initiative is blank")}>{tr("oder d20", "or d20")} {fmtMod(Number(bonus || 0))}
          <input type="number" value={bonus} onChange={(e) => setBonus(e.target.value)} />
        </label>
        <label>{tr("TP", "HP")}
          <input type="number" value={hp} onChange={(e) => setHp(e.target.value)} />
        </label>
        <label>{tr("RK", "AC")}
          <input type="number" value={ac} onChange={(e) => setAc(e.target.value)} />
        </label>
        <label>{tr("Typ", "Type")}
          <select value={isPlayer ? "p" : "m"} onChange={(e) => setIsPlayer(e.target.value === "p")}>
            <option value="m">{tr("Monster", "Monster")}</option>
            <option value="p">{tr("Spieler", "Player")}</option>
          </select>
        </label>
        <button className="primary">{tr("Hinzufügen", "Add")}</button>
      </form>
    </details>
  );
}

function Row({ c, active, auto, reaction, round, ruleset, onHp, onPatch, onRemove }: {
  c: Combatant;
  active: boolean;
  reaction: ReactionMode;
  round: number;
  auto: boolean;
  ruleset: Ruleset;
  onHp: (delta: number) => Promise<boolean>;
  onPatch: (fn: (c: Combatant) => Combatant) => void;
  onRemove: () => void;
}) {
  const [amount, setAmount] = useState("");

  // An empty amount field means 1, so the buttons work as quick -1 / +1.
  const changeHp = (sign: 1 | -1) => {
    const n = Math.abs(Number(amount || 1));
    if (!n) return;
    void onHp(sign * n).then(saved => { if (saved) setAmount(""); });
  };

  const implied = auto ? impliedConditions(c.conditions, ruleset) : [];
  const effects = auto ? conditionEffects([...c.conditions, ...implied], ruleset) : [];

  const ratio = c.maxHp ? Math.max(0, Math.min(1, (c.hp ?? 0) / c.maxHp)) : 0;

  return (
    <div className={`card combatant${active ? " active" : ""}${c.isPlayer ? " player" : ""}${c.hp === 0 ? " down" : ""}`}>
      <div className="combatant-head">
        <span className="init-box" title={tr("Initiative", "Initiative")}>{c.initiative.toLocaleString(formatLocale())}</span>
        <div className="combatant-name">
          <strong>{c.name}</strong>
          <small>{c.isPlayer ? tr("Spieler", "Player") : tr("Monster", "Monster")}{c.hp === 0 && tr(" · 0 TP", " · 0 HP")}</small>
        </div>
        {c.ac !== undefined && <span className="ac-shield" title={tr("Rüstungsklasse", "Armor Class")}><small>{tr("RK", "AC")}</small>{effectiveAc(c)?.toLocaleString(formatLocale())}</span>}
        <button className="remove" onClick={onRemove} aria-label={tr(`${c.name} entfernen`, `Remove ${c.name}`)}>✕</button>
      </div>
      {c.hp !== undefined && (
        <div className="hp-block">
          <div className="hp-info">
            <span>{tr("TP", "HP")} {c.hp.toLocaleString(formatLocale())} / {c.maxHp?.toLocaleString(formatLocale())}</span>
            <div className="hp-bar">
              <i className={ratio <= 0.25 ? "critical" : ratio <= 0.5 ? "hurt" : ""} style={{ width: `${ratio * 100}%` }} />
            </div>
          </div>
          <div className="hp-controls">
            <button className="dmg" onClick={() => changeHp(-1)} aria-label={tr("Schaden", "Damage")}>−</button>
            <input type="number" min="0" placeholder="1" inputMode="numeric" aria-label={tr("TP-Änderung", "HP change")}
              value={amount} onChange={(e) => setAmount(e.target.value)} />
            <button className="heal" onClick={() => changeHp(1)} aria-label={tr("Heilen", "Heal")}>+</button>
          </div>
        </div>
      )}
      <ReactionControls c={c} round={round} ruleset={ruleset} mode={reaction} offerShield={c.isPlayer} onPatch={onPatch} />
      <div className="conditions">
        {c.conditions.map((cond) => (
          <button key={cond} className="chip" title={tr("Entfernen", "Remove")}
            onClick={() => onPatch((x) => ({ ...x, conditions: x.conditions.filter((y) => y !== cond) }))}>
            {CONDITIONS.includes(cond) ? term(cond) : cond} ×
          </button>
        ))}
        {implied.map((cond) => (
          <span key={cond} className="chip implied" title={tr("Durch einen anderen Zustand enthalten", "Included by another condition")}>{term(cond)}</span>
        ))}
        <select aria-label={tr("Zustand hinzufügen", "Add condition")} value="" onChange={(e) => {
          const v = e.target.value;
          if (v) onPatch((x) => ({ ...x, conditions: [...x.conditions.filter((y) => y !== v), v] }));
        }}>
          <option value="">{tr("+ Zustand", "+ Condition")}</option>
          {CONDITIONS.filter((x) => !c.conditions.includes(x)).map((x) => <option key={x} value={x}>{term(x)}</option>)}
        </select>
      </div>
      {effects.length > 0 && (
        <ul className="condition-effects" aria-label={tr("Zustandseffekte", "Condition effects")}>
          {effects.map((e) => <li key={e}>{effectText(e, ruleset)}</li>)}
        </ul>
      )}
    </div>
  );
}

export default function Initiative() {
  return (
    <div className="page initiative-page">
      <h1>{tr("Initiative", "Initiative")}</h1>
      <InitiativeTracker />
    </div>
  );
}
