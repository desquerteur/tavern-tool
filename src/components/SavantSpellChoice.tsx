import { useId } from "react";
import { savantSpellOptions, type SavantPick, type SavantSpells } from "../rules/evocationSavant";
import type { RulesEngine } from "../rules/types";

export function SavantSpellChoice({ rules, picks, value, book, onChange }: {
  rules: RulesEngine;
  picks: readonly SavantPick[];
  value: SavantSpells;
  book: readonly string[];
  onChange: (value: SavantSpells) => void;
}) {
  const id = useId();
  return (
    <fieldset className="card">
      <legend>Evocation Savant</legend>
      <p className="muted">Diese Wizard-Zauber kommen zusätzlich ins Spellbook. Bereite sie auf dem Bogen wie andere Wizard-Zauber vor.</p>
      {picks.map(({ key, maxGrade, level }) => {
        const excluded = [...book, ...Object.entries(value).filter(([k]) => k !== key).map(([, name]) => name)];
        const options = savantSpellOptions(rules, maxGrade, excluded)
          .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
        const current = value[key] ?? "";
        return (
          <p key={key}>
            <label htmlFor={id + key}>{level ? 'Wizard-Stufe ' + level + ' (optional)' : 'Unterklassenzauber ' + (key === "first" ? 1 : 2)}</label>{" "}
            <select id={id + key} value={current} onChange={event => onChange({ ...value, [key]: event.target.value })}>
              <option value="">{level ? "Überspringen" : "Bitte wählen"}</option>
              {current && !options.some(s => s.name === current) && <option value={current}>{current} (nicht verfügbar)</option>}
              {options.map(s => <option key={s.name} value={s.name}>{s.name} (Grad {s.level})</option>)}
            </select>
          </p>
        );
      })}
    </fieldset>
  );
}
