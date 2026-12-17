import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import type { skilledOptions } from "../rules/skilled";

export function SkilledChoice({ options, picks, onChange }: {
  options: ReturnType<typeof skilledOptions>; picks: string[]; onChange: (picks: string[]) => void;
}) {
  return <fieldset className="mi-choice skilled-choice">
    <legend>{term("Skilled")} · {picks.length}/3</legend>
    <p className="muted">{tr("Wähle drei neue Übungen. Du kannst Fertigkeiten und Werkzeuge frei kombinieren.", "Choose three new proficiencies in any combination of skills and tools.")}</p>
    {[0, 1, 2].map(i => {
      const current = picks[i] ?? "";
      const stale = !!current && !options.skills.includes(current) && !options.tools.includes(current);
      const available = (name: string) => name === current || !picks.includes(name);
      return <label key={i}>{tr("Übung", "Proficiency")} {i + 1}
        <select aria-label={`${tr("Übung", "Proficiency")} ${i + 1}`} aria-invalid={stale} disabled={i > picks.length} value={current} onChange={e => {
          const next = [...picks];
          if (e.target.value) next[i] = e.target.value;
          else next.splice(i, 1);
          onChange(next);
        }}>
          <option value="">{tr("Bitte wählen", "Please choose")}</option>
          {stale && <option disabled value={current}>{current} · {tr("neu wählen", "choose again")}</option>}
          <optgroup label={tr("Fertigkeiten", "Skills")}>{options.skills.filter(available).map(s => <option key={s} value={s}>{term(s)}</option>)}</optgroup>
          <optgroup label={tr("Werkzeuge", "Tools")}>{options.tools.filter(available).map(t => <option key={t} value={t}>{term(t)}</option>)}</optgroup>
        </select>
      </label>;
    })}
  </fieldset>;
}
