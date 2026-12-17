import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { summaryText } from "../i18n/summaries";
import { useId } from "react";
import { metaCount, metaOptions, metaProblem } from "../rules/metamagic";
import "../pages/LevelUp.css";

export function MetamagicChoice({ edition, level, value, previous = [], onChange }: {
  edition: string;
  level: number;
  value: string[];
  previous?: string[];
  onChange: (picks: string[]) => void;
}) {
  const id = useId();
  const ruleset = edition === "5e-2014" ? "5e-2014" : "5e-2024";
  const options = metaOptions(edition);
  const count = metaCount(edition, level);
  const problem = metaProblem(edition, level, value, previous);
  const legacy = edition === "5e-2014";
  const removed = options.find(o => previous.includes(o.name) && !value.includes(o.name));
  const remove = (index: number) => onChange(value.filter((_, i) => i !== index));

  return (
    <section className="card bld-options" data-testid="metamagic-choice" aria-labelledby={id}>
      <h3 id={id}>{term("Metamagic", ruleset)} <span className="bld-count">{value.length}/{count}</span></h3>
      {!!previous.length && <p className="bld-hint">{legacy
        ? tr("Deine bisherigen Optionen bleiben fest.", "Your previous options are fixed.")
        : removed ? tr("Zum Tausch abgewählt: ", "Selected for replacement: ") + term(removed.name, ruleset) + "."
        : tr("Du kannst eine bisherige Option abwählen und durch eine andere ersetzen.", "You can deselect one previous option and replace it with another.")}</p>}
      {value.map((name, i) => (!options.some(o => o.name === name) || value.indexOf(name) !== i) && (
        <button type="button" key={i} onClick={() => remove(i)}>{tr("Ungültigen Eintrag entfernen", "Remove invalid entry")}: {options.some(o => o.name === name) ? term(name, ruleset) : name}</button>
      ))}
      <div className="lu-list">
        {options.map(({ name, cost, summary }, index) => {
          const selected = value.includes(name);
          const fixed = previous.includes(name) && (legacy || !!removed);
          const description = id + "-" + index;
          return (
            <button type="button" key={name} className={`lu-row${selected ? " on" : ""}`}
              aria-label={term(name, ruleset)} aria-describedby={description} aria-pressed={selected}
              disabled={selected ? fixed : value.length >= count}
              onClick={() => selected ? remove(value.indexOf(name)) : onChange([...value, name])}>
              <span className="lu-row-main">
                <strong>{term(name, ruleset)}</strong>
                <span id={description}>
                  <small>{cost === "level" ? tr("Zaubergrad (mind. 1)", "Spell level (min. 1)") : cost} {cost === 1 ? tr("Zaubereipunkt", "Sorcery Point") : term("Sorcery Points", ruleset)}</small>
                  {" · "}{summaryText(summary, ruleset)}
                </span>
              </span>
              <span className="bld-spell-box" aria-hidden>✓</span>
            </button>
          );
        })}
      </div>
      <small role="status">{problem ?? tr("Auswahl vollständig.", "Selection complete.")}</small>
    </section>
  );
}
