import { useId } from "react";
import { loreFeature } from "../rules/bardLore";
import type { RulesEngine } from "../rules/types";

type Option = { name: string; level: number };

export function LoreSpellChoice({ rules, options, value, onChange, original, disabled }: {
  rules: RulesEngine;
  options: readonly Option[];
  value: readonly string[];
  onChange: (value: string[]) => void;
  original?: readonly string[];
  disabled?: boolean;
}) {
  const id = useId();
  const ordered = [...options].sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  return (
    <fieldset className="card">
      <legend>{loreFeature(rules)}</legend>
      <p className="muted">{disabled
        ? rules.id === "5e-2024"
          ? "Gespeicherte Bonuszauber. Ein Tausch ist nur beim geführten Bard-Stufenaufstieg möglich."
          : "Gespeicherte Bonuszauber. Die ursprüngliche Auswahl bleibt hier unverändert."
        : original
        ? "Bei diesem Bard-Stufenaufstieg kannst du einen Discovery-Zauber ersetzen."
        : rules.id === "5e-2014"
          ? "Wähle zwei Cantrips oder Zauber bis Grad 3 aus beliebigen SRD-Klassenlisten. Sie zählen nicht zu deinen normalen Bard-Zaubern."
          : "Wähle zwei Cantrips oder Zauber bis Grad 3 von Cleric, Druid oder Wizard. Sie sind immer vorbereitet und zählen nicht zum Limit."}</p>
      {[0, 1].map(index => {
        const other = index === 0 ? 1 : 0;
        const current = value[index] ?? "";
        const locked = disabled || (!!original && value[other] !== original[other]);
        const choices = ordered.filter(spell => spell.name !== value[other] && !original?.includes(spell.name));
        return (
          <p key={index}>
            <label htmlFor={`${id}-${index}`}>Zauber {index + 1} </label>
            <select id={`${id}-${index}`} value={current} disabled={locked}
              onChange={event => onChange(index === 0 ? [event.target.value, value[1] ?? ""] : [value[0] ?? "", event.target.value])}>
              {!original && <option value="">Bitte wählen</option>}
              {original && <option value={original[index]}>{original[index]} (behalten)</option>}
              {current && current !== original?.[index] && !choices.some(spell => spell.name === current)
                && <option value={current}>{current} (bereits gewählt / nicht verfügbar)</option>}
              {choices.map(spell => <option key={spell.name} value={spell.name}>
                {spell.name} ({spell.level === 0 ? "Cantrip" : `Grad ${spell.level}`})
              </option>)}
            </select>
          </p>
        );
      })}
    </fieldset>
  );
}
