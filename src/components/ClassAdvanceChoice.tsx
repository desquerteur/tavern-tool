import { classAdvance, type ClassAdvance, type EntryPicks } from "../lib/classAdvance";
import type { Character } from "../lib/types";
import { MULTICLASS_REQ } from "../rules/common";
import type { AdvancementPolicy } from "../rules/multiclass";
import type { RulesEngine } from "../rules/types";

interface ChoiceProps {
  c: Character;
  rules: RulesEngine;
  policy?: AdvancementPolicy;
  error?: string;
  onSelect: (name: string) => void;
  onClose: () => void;
}

export function ClassAdvanceChoice({ c, rules, policy, error, onSelect, onClose }: ChoiceProps) {
  const prior = (name: string) => c.progression?.levels?.[name] ?? (name === c.className ? c.level : 0);
  const classes = [...rules.classes].sort((a, b) => prior(b.name) - prior(a.name));
  return (
    <div className="lu-overlay" role="dialog" aria-modal="true" aria-label="Klasse wählen">
      <header className="lu-head">
        <div className="lu-title">
          <small>Stufenaufstieg</small><strong>{c.name}</strong>
          <span>Gesamtstufe {c.level} → {c.level + 1}</span>
        </div>
        <button className="ghost lu-close" onClick={onClose} aria-label="Schließen">✕</button>
      </header>
      <div className="lu-body">
        <div className="stack">
          <div className="bld-intro">
            <h2>Welche Klasse steigt auf?</h2>
            <p className="muted">Für eine neue Klasse musst du die Voraussetzungen aller beteiligten Klassen erfüllen. Du erhältst keine weitere Startausrüstung oder Rettungswurf-Übung.</p>
          </div>
          {error && <p className="sh-error" role="alert">{error}</p>}
          {policy?.multiclass && <div className="lu-list">
            {classes.map(({ name, hitDie }) => {
              const level = prior(name);
              const req = MULTICLASS_REQ[name];
              const abilities = (req.all ?? req.any ?? []).join(req.any ? " oder " : " und ").toUpperCase();
              let blocked = "";
              try { classAdvance(rules, c, name, policy); }
              catch (e) { blocked = (e as Error).message; }
              return (
                <button className="lu-row" key={name} disabled={!!blocked} onClick={() => onSelect(name)}>
                  <span className="lu-row-main">
                    <strong>{name}</strong>
                    <small>{level ? `Stufe ${level} → ${level + 1}` : "Neu · Stufe 1"} · d{hitDie}</small>
                    <span>{abilities} ≥ 13{blocked ? " · " + blocked : ""}</span>
                  </span>
                </button>
              );
            })}
          </div>}
        </div>
      </div>
    </div>
  );
}

export function ClassAdvanceTraining({ advance, picks, onChange }: {
  advance: ClassAdvance; picks: EntryPicks; onChange: (picks: EntryPicks) => void;
}) {
  const training = advance.step.training;
  if (!training) return null;
  return (
    <div className="card stack">
      <h3>Übung durch {advance.current.className}</h3>
      {training.proficiencies.length > 0 && <p>{training.proficiencies.join(", ")}</p>}
      {training.skill !== "none" && (advance.skillOptions.length ? (
        <label>Fertigkeit
          <select value={picks.skill ?? ""} onChange={e => onChange({ ...picks, skill: e.target.value })}>
            <option value="">Fertigkeit wählen…</option>
            {advance.skillOptions.map(s => <option key={s}>{s}</option>)}
          </select>
        </label>
      ) : <p className="muted">Du bist bereits in allen verfügbaren Fertigkeiten geübt.</p>)}
      {training.instrument && (advance.instrumentOptions.length ? <label>Musikinstrument
        <select value={picks.instrument ?? ""} onChange={e => onChange({ ...picks, instrument: e.target.value })}>
          <option value="">Instrument wählen…</option>
          {advance.instrumentOptions.map(s => <option key={s}>{s}</option>)}
        </select>
      </label> : <p className="muted">Du beherrschst bereits alle verfügbaren Instrumente.</p>)}
      {!training.proficiencies.length && training.skill === "none" && <p className="muted">Keine zusätzlichen Übungen beim Einstieg.</p>}
    </div>
  );
}
