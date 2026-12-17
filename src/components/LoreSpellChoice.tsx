import { tr, formatLocale } from "../i18n/locale";
import { term } from "../i18n/terms";
import { spellName } from "../i18n/reference";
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
  const ordered = [...options].sort((a, b) => a.level - b.level || spellName(a.name, rules.id).localeCompare(spellName(b.name, rules.id), formatLocale()));
  return (
    <fieldset className="card">
      <legend>{term(loreFeature(rules), rules.id)}</legend>
      <p className="muted">{disabled
        ? rules.id === "5e-2024"
          ? tr("Gespeicherte Bonuszauber. Ein Tausch ist nur beim geführten Stufenaufstieg als Barde möglich.", "Saved bonus spells. You can only replace a spell during guided Bard level-up.")
          : tr("Gespeicherte Bonuszauber. Die ursprüngliche Auswahl bleibt hier unverändert.", "Saved bonus spells. You can’t change the original choices here.")
        : original
        ? tr("Bei diesem Stufenaufstieg als Barde kannst du einen Zauber aus Magische Entdeckungen ersetzen.", "When you gain this Bard level, you can replace one Magical Discoveries spell.")
        : rules.id === "5e-2014"
          ? tr("Wähle zwei Zaubertricks oder Zauber bis Grad 3 aus beliebigen SRD-Klassenlisten. Sie zählen nicht zu deinen normalen Bardenzaubern.", "Choose two cantrips or spells up to level 3 from any SRD class lists. They don’t count against your normal Bard spell limit.")
          : tr("Wähle zwei Zaubertricks oder Zauber bis Grad 3 aus den Listen von Kleriker, Druide oder Magier. Sie sind immer vorbereitet und zählen nicht zum Limit.", "Choose two cantrips or spells up to level 3 from the Cleric, Druid, or Wizard lists. They are always prepared and don’t count against your limit.")}</p>
      {[0, 1].map(index => {
        const other = index === 0 ? 1 : 0;
        const current = value[index] ?? "";
        const locked = disabled || (!!original && value[other] !== original[other]);
        const choices = ordered.filter(spell => spell.name !== value[other] && !original?.includes(spell.name));
        return (
          <p key={index}>
            <label htmlFor={`${id}-${index}`}>{tr("Zauber", "Spell")} {index + 1} </label>
            <select id={`${id}-${index}`} value={current} disabled={locked}
              onChange={event => onChange(index === 0 ? [event.target.value, value[1] ?? ""] : [value[0] ?? "", event.target.value])}>
              {!original && <option value="">{tr("Bitte wählen", "Please choose")}</option>}
              {original && <option value={original[index]}>{spellName(original[index], rules.id)} ({tr("behalten", "keep")})</option>}
              {current && current !== original?.[index] && !choices.some(spell => spell.name === current)
                && <option value={current}>{spellName(current, rules.id)} ({tr("bereits gewählt / nicht verfügbar", "already chosen / unavailable")})</option>}
              {choices.map(spell => <option key={spell.name} value={spell.name}>
                {spellName(spell.name, rules.id)} ({spell.level === 0 ? term("Cantrip") : term(`Level ${spell.level}`)})
              </option>)}
            </select>
          </p>
        );
      })}
    </fieldset>
  );
}
