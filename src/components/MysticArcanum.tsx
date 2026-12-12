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
      <h3 id={id}>Mystic Arcanum <span className="bld-count">{selected.length}/{rows.length}</span></h3>
      <p className="bld-hint">Jeden gewählten Zauber kannst du einmal pro langer Rast ohne Zauberplatz wirken.
        {" "}Er zählt nicht zu deinen Zaubern aus Pact Magic.</p>
      {rows.some(row => row.original) && <p className="bld-hint">{locked
        ? "Deine bisherigen Zauber bleiben fest."
        : "Bei diesem Warlock-Aufstieg kannst du einen bisherigen Zauber durch einen anderen desselben Grades ersetzen."}</p>}
      {rows.map(row => {
        const { grade, options, original } = row;
        const field = id + "-" + grade;
        const spell = options.find(s => s.name === row.selected);
        const update = (name: string) => onChange(rows.flatMap(r => (r === row ? name : r.selected) ?? []));
        return <div key={grade} className="land-choice">
          <label htmlFor={field}><strong>Mystic Arcanum · Grad {grade}</strong></label>
          <select id={field} data-testid={"arcanum-" + grade} value={row.selected ?? ""}
            disabled={!!original && (locked || (!!changed && changed !== row))}
            onChange={e => update(e.target.value)}>
            <option value="" disabled>Zauber wählen</option>
            {options.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
          </select>
          {spell && <small className="muted">{spell.school} · {spell.castingTime} · {spell.range} · {spell.duration}</small>}
          {original && original !== row.selected && <button type="button" onClick={() => update(original)}>
            {original} wiederherstellen
          </button>}
        </div>;
      })}
      {selected.length !== value.length && <button type="button" onClick={() => onChange(selected)}>
        Ungültige oder doppelte Einträge entfernen
      </button>}
      <small role="status">{problem ?? "Auswahl vollständig."}</small>
    </section>
  );
}
