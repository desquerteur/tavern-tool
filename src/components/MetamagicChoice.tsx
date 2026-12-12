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
  const options = metaOptions(edition);
  const count = metaCount(edition, level);
  const problem = metaProblem(edition, level, value, previous);
  const legacy = edition === "5e-2014";
  const removed = options.find(o => previous.includes(o.name) && !value.includes(o.name));
  const remove = (index: number) => onChange(value.filter((_, i) => i !== index));

  return (
    <section className="card bld-options" data-testid="metamagic-choice" aria-labelledby={id}>
      <h3 id={id}>Metamagic <span className="bld-count">{value.length}/{count}</span></h3>
      {!!previous.length && <p className="bld-hint">{legacy
        ? "Deine bisherigen Optionen bleiben fest."
        : removed ? "Zum Tausch abgewählt: " + removed.name + "."
        : "Du kannst eine bisherige Option abwählen und durch eine andere ersetzen."}</p>}
      {value.map((name, i) => (!options.some(o => o.name === name) || value.indexOf(name) !== i) && (
        <button type="button" key={i} onClick={() => remove(i)}>Ungültigen Eintrag entfernen: {name}</button>
      ))}
      <div className="lu-list">
        {options.map(({ name, cost, summary }, index) => {
          const selected = value.includes(name);
          const fixed = previous.includes(name) && (legacy || !!removed);
          const description = id + "-" + index;
          return (
            <button type="button" key={name} className={`lu-row${selected ? " on" : ""}`}
              aria-label={name} aria-describedby={description} aria-pressed={selected}
              disabled={selected ? fixed : value.length >= count}
              onClick={() => selected ? remove(value.indexOf(name)) : onChange([...value, name])}>
              <span className="lu-row-main">
                <strong>{name}</strong>
                <span id={description}>
                  <small>{cost === "level" ? "Zaubergrad (mind. 1)" : cost} {cost === 1 ? "Sorcery Point" : "Sorcery Points"}</small>
                  {" · "}{summary}
                </span>
              </span>
              <span className="bld-spell-box" aria-hidden>✓</span>
            </button>
          );
        })}
      </div>
      <small role="status">{problem ?? "Auswahl vollständig."}</small>
    </section>
  );
}
