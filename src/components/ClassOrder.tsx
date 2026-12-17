import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { orderDescription, orderOptions, orderTitle } from "../rules/classOrder";

type Props = { id: string; className: string; value?: string; onChange: (choice: string) => void };

export function ClassOrder({ id, className, value, onChange }: Props) {
  const choices = orderOptions(id, className);
  if (!choices.length) return null;
  const title = orderTitle(choices[0]);
  return <section className="card stack" aria-label={term(title ?? "")}>
    <h3>{term(title ?? "")}</h3>
    <p className="muted">{tr("Wähle eine dauerhafte Rolle. Zusätzliche Zaubertricks wählst du unter „Zauber“.", "Choose a permanent role. Select any extra cantrips under Spells.")}</p>
    {choices.map(choice => <label key={choice}>
      <input type="radio" name={title} aria-label={term(choice)} checked={value === choice} onChange={() => onChange(choice)} /> <strong>{term(choice)}</strong>
      <span className="muted"> · {orderDescription(choice)}</span>
    </label>)}
  </section>;
}
