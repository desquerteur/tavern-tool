import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { spellName, spellText } from "../i18n/reference";
import { useId } from "react";
import { arcanumProblem, arcanumRows } from "../rules/mysticArcanum";
import type { RulesEngine } from "../rules/types";

export function MysticArcanum({ rules, level, value, previous = [], fixed = false, onChange }: {
  rules: RulesEngine;
  level: number;
  value: string[];
  previous?: string[];
  fixed?: boolean;
  onChange: (picks: string[]) => void;
}) {
  const id = useId();
  const rows = arcanumRows(rules, level, value, previous);
  if (!rows.length) return null;
  const selected = rows.flatMap(row => row.selected ?? []);
  const locked = fixed || rules.id === "5e-2014";
  const changed = rows.find(row => row.original && row.original !== row.selected);
  const problem = arcanumProblem(rules, level, value, previous, fixed);
  return (
    <section className="card bld-options" data-testid="mystic-arcanum" aria-labelledby={id}>
      <h3 id={id}>{term("Mystic Arcanum", rules.id)} <span className="bld-count">{selected.length}/{rows.length}</span></h3>
      <p className="bld-hint">{tr("Jeden gewählten Zauber kannst du einmal pro langer Rast ohne Zauberplatz wirken. Er zählt nicht zu deinen Zaubern aus Paktmagie.",
        "You can cast each chosen spell once per Long Rest without a spell slot. It doesn’t count against your Pact Magic spell limit.")}</p>
      {rows.some(row => row.original) && <p className="bld-hint">{locked
        ? tr("Deine bisherigen Zauber bleiben fest.", "Your previous spells are fixed.")
        : tr("Beim Stufenaufstieg als Hexenmeister kannst du einen bisherigen Zauber durch einen anderen desselben Grades ersetzen.", "When you gain this Warlock level, you can replace one previous spell with another of the same level.")}</p>}
      {rows.map(row => {
        const { grade, options, original } = row;
        const field = id + "-" + grade;
        const selectedSpell = options.find(s => s.name === row.selected);
        const spell = selectedSpell && spellText(selectedSpell, rules.id);
        const update = (name: string) => onChange(rows.flatMap(r => (r === row ? name : r.selected) ?? []));
        return <div key={grade} className="land-choice">
          <label htmlFor={field}><strong>{term("Mystic Arcanum", rules.id)} · {term(`Level ${grade}`)}</strong></label>
          <select id={field} data-testid={"arcanum-" + grade} value={row.selected ?? ""}
            disabled={!!original && (locked || (!!changed && changed !== row))}
            onChange={e => update(e.target.value)}>
            <option value="" disabled>{tr("Zauber wählen", "Choose a spell")}</option>
            {options.map(s => <option key={s.name} value={s.name}>{spellName(s.name, rules.id)}</option>)}
          </select>
          {spell && <small className="muted">{spell.school} · {spell.castingTime} · {spell.range} · {spell.duration}</small>}
          {original && original !== row.selected && <button type="button" onClick={() => update(original)}>
            {tr(`${spellName(original, rules.id)} wiederherstellen`, `Restore ${original}`)}
          </button>}
        </div>;
      })}
      {selected.length !== value.length && <button type="button" onClick={() => onChange(selected)}>
        {tr("Ungültige oder doppelte Einträge entfernen", "Remove invalid or duplicate entries")}
      </button>}
      <small role="status">{problem ?? tr("Auswahl vollständig.", "Selection complete.")}</small>
    </section>
  );
}
