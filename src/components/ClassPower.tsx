import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { powerDescription, powerOptions, powerTitle } from "../rules/classPower";

type Props = { id: string; className: string; level: number; value?: string; onChange: (choice: string) => void };

export function ClassPower({ id, className, level, value, onChange }: Props) {
  const choices = powerOptions(id, className, level);
  if (!choices.length) return null;
  const title = powerTitle(className);
  return <section className="card stack" aria-label={term(title ?? "")}>
    <h3>{term(title ?? "")}</h3>
    <p className="muted">{tr(`Wähle eine Option für die Klasse ${term(className)}. Diese Wahl ist dauerhaft.`, `Choose an option for your ${className} class. This choice is permanent.`)}</p>
    {choices.map(choice => <label key={choice}>
      <input type="radio" name={title} aria-label={term(choice)} checked={value === choice} onChange={() => onChange(choice)} /> <strong>{term(choice)}</strong>
      <span className="muted"> · {powerDescription(className, level, choice)}</span>
    </label>)}
  </section>;
}
