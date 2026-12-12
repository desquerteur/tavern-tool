import { orderDescription, orderOptions, orderTitle } from "../rules/classOrder";

type Props = { id: string; className: string; value?: string; onChange: (choice: string) => void };

export function ClassOrder({ id, className, value, onChange }: Props) {
  const choices = orderOptions(id, className);
  if (!choices.length) return null;
  const title = orderTitle(choices[0]);
  return <section className="card stack" aria-label={title}>
    <h3>{title}</h3>
    <p className="muted">Wähle eine dauerhafte Rolle. Zusätzliche Cantrips wählst du unter Zauber.</p>
    {choices.map(choice => <label key={choice}>
      <input type="radio" name={title} aria-label={choice} checked={value === choice} onChange={() => onChange(choice)} /> <strong>{choice}</strong>
      <span className="muted"> · {orderDescription(choice)}</span>
    </label>)}
  </section>;
}
