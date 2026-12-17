import { tr, formatLocale } from "../i18n/locale";
import { term } from "../i18n/terms";
import { spellName } from "../i18n/reference";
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
      <legend>{term("Evocation Savant", rules.id)}</legend>
      <p className="muted">{tr("Diese Magierzauber kommen zusätzlich ins Zauberbuch. Bereite sie auf dem Bogen wie andere Magierzauber vor.", "Add these extra Wizard spells to your spellbook. Prepare them on your sheet like other Wizard spells.")}</p>
      {picks.map(({ key, maxGrade, level }) => {
        const excluded = [...book, ...Object.entries(value).filter(([k]) => k !== key).map(([, name]) => name)];
        const options = savantSpellOptions(rules, maxGrade, excluded)
          .sort((a, b) => a.level - b.level || spellName(a.name, rules.id).localeCompare(spellName(b.name, rules.id), formatLocale()));
        const current = value[key] ?? "";
        return (
          <p key={key}>
            <label htmlFor={id + key}>{level ? tr(`Magierstufe ${level} (optional)`, `Wizard level ${level} (optional)`) : tr("Unterklassenzauber ", "Subclass spell ") + (key === "first" ? 1 : 2)}</label>{" "}
            <select id={id + key} value={current} onChange={event => onChange({ ...value, [key]: event.target.value })}>
              <option value="">{level ? tr("Überspringen", "Skip") : tr("Bitte wählen", "Please choose")}</option>
              {current && !options.some(s => s.name === current) && <option value={current}>{spellName(current, rules.id)} ({tr("nicht verfügbar", "unavailable")})</option>}
              {options.map(s => <option key={s.name} value={s.name}>{spellName(s.name, rules.id)} ({tr("Grad", "Level")} {s.level})</option>)}
            </select>
          </p>
        );
      })}
    </fieldset>
  );
}
