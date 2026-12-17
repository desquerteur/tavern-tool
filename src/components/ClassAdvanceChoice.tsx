import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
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
    <div className="lu-overlay" role="dialog" aria-modal="true" aria-label={tr("Klasse wählen", "Choose a class")}>
      <header className="lu-head">
        <div className="lu-title">
          <small>{tr("Stufenaufstieg", "Level up")}</small><strong>{c.name}</strong>
          <span>{tr("Gesamtstufe", "Total level")} {c.level} → {c.level + 1}</span>
        </div>
        <button className="ghost lu-close" onClick={onClose} aria-label={tr("Schließen", "Close")}>✕</button>
      </header>
      <div className="lu-body">
        <div className="stack">
          <div className="bld-intro">
            <h2>{tr("Welche Klasse steigt auf?", "Which class do you want to level up?")}</h2>
            <p className="muted">{tr("Für eine neue Klasse musst du die Voraussetzungen aller beteiligten Klassen erfüllen. Du erhältst keine weitere Startausrüstung oder Rettungswurf-Übung.", "To add a class, you must meet the prerequisites for all classes involved. You gain no additional starting equipment or saving throw proficiencies.")}</p>
          </div>
          {error && <p className="sh-error" role="alert">{error}</p>}
          {policy?.multiclass && <div className="lu-list">
            {classes.map(({ name, hitDie }) => {
              const level = prior(name);
              const req = MULTICLASS_REQ[name];
              const abilities = (req.all ?? req.any ?? []).map(a => term(a.toUpperCase(), rules.id)).join(req.any ? tr(" oder ", " or ") : tr(" und ", " and "));
              let blocked = "";
              try { classAdvance(rules, c, name, policy); }
              catch (e) { blocked = (e as Error).message; }
              return (
                <button className="lu-row" key={name} disabled={!!blocked} onClick={() => onSelect(name)}>
                  <span className="lu-row-main">
                    <strong>{term(name, rules.id)}</strong>
                    <small>{level ? `${tr("Stufe", "Level")} ${level} → ${level + 1}` : tr("Neu · Stufe 1", "New · Level 1")} · {tr("W", "d")}{hitDie}</small>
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
  const display = (value: string) => term(value, advance.current.ruleset);
  if (!training) return null;
  return (
    <div className="card stack">
      <h3>{tr("Übung durch", "Proficiencies from")} {display(advance.current.className)}</h3>
      {training.proficiencies.length > 0 && <p>{training.proficiencies.map(display).join(", ")}</p>}
      {training.skill !== "none" && (advance.skillOptions.length ? (
        <label>{tr("Fertigkeit", "Skill")}
          <select value={picks.skill ?? ""} onChange={e => onChange({ ...picks, skill: e.target.value })}>
            <option value="">{tr("Fertigkeit wählen…", "Choose a skill…")}</option>
            {advance.skillOptions.map(s => <option key={s} value={s}>{display(s)}</option>)}
          </select>
        </label>
      ) : <p className="muted">{tr("Du bist bereits in allen verfügbaren Fertigkeiten geübt.", "You are already proficient in all available skills.")}</p>)}
      {training.instrument && (advance.instrumentOptions.length ? <label>{tr("Musikinstrument", "Musical instrument")}
        <select value={picks.instrument ?? ""} onChange={e => onChange({ ...picks, instrument: e.target.value })}>
          <option value="">{tr("Instrument wählen…", "Choose an instrument…")}</option>
          {advance.instrumentOptions.map(s => <option key={s} value={s}>{display(s)}</option>)}
        </select>
      </label> : <p className="muted">{tr("Du beherrschst bereits alle verfügbaren Instrumente.", "You are already proficient with all available instruments.")}</p>)}
      {!training.proficiencies.length && training.skill === "none" && <p className="muted">{tr("Keine zusätzlichen Übungen beim Einstieg.", "No additional proficiencies when joining this class.")}</p>}
    </div>
  );
}
