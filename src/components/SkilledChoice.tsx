import type { skilledOptions } from "../rules/skilled";

export function SkilledChoice({ options, picks, onChange }: {
  options: ReturnType<typeof skilledOptions>; picks: string[]; onChange: (picks: string[]) => void;
}) {
  return <fieldset className="mi-choice skilled-choice">
    <legend>Skilled · {picks.length}/3</legend>
    <p className="muted">Wähle drei neue Übungen. Du kannst Fertigkeiten und Werkzeuge frei kombinieren.</p>
    {[0, 1, 2].map(i => {
      const current = picks[i] ?? "";
      const stale = !!current && !options.skills.includes(current) && !options.tools.includes(current);
      const available = (name: string) => name === current || !picks.includes(name);
      return <label key={i}>Übung {i + 1}
        <select aria-label={`Übung ${i + 1}`} aria-invalid={stale} disabled={i > picks.length} value={current} onChange={e => {
          const next = [...picks];
          if (e.target.value) next[i] = e.target.value;
          else next.splice(i, 1);
          onChange(next);
        }}>
          <option value="">Bitte wählen</option>
          {stale && <option disabled value={current}>{current} · neu wählen</option>}
          <optgroup label="Fertigkeiten">{options.skills.filter(available).map(s => <option key={s}>{s}</option>)}</optgroup>
          <optgroup label="Werkzeuge">{options.tools.filter(available).map(t => <option key={t}>{t}</option>)}</optgroup>
        </select>
      </label>;
    })}
  </fieldset>;
}
