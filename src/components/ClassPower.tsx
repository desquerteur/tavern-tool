import { powerDescription, powerOptions, powerTitle } from "../rules/classPower";

type Props = { id: string; className: string; level: number; value?: string; onChange: (choice: string) => void };

export function ClassPower({ id, className, level, value, onChange }: Props) {
  const choices = powerOptions(id, className, level);
  if (!choices.length) return null;
  const title = powerTitle(className);
  return <section className="card stack" aria-label={title}>
    <h3>{title}</h3>
    <p className="muted">Wähle eine Option für deine {className}-Klasse. Diese Wahl ist dauerhaft.</p>
    {choices.map(choice => <label key={choice}>
      <input type="radio" name={title} aria-label={choice} checked={value === choice} onChange={() => onChange(choice)} /> <strong>{choice}</strong>
      <span className="muted"> · {powerDescription(className, level, choice)}</span>
    </label>)}
  </section>;
}
