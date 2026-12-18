import { ABILITY_NAMES } from "../data/srd";
import { tr } from "../i18n/locale";
import { spellName } from "../i18n/reference";
import { term } from "../i18n/terms";
import type { GnomeChoice } from "../rules/gnome";

type Props = {
  optional: boolean;
  value: Partial<GnomeChoice>;
  onChange: (choice: Partial<GnomeChoice>) => void;
};

export function GnomeBuilder({ optional, value, onChange }: Props) {
  const { lineage, ability } = value;
  const title = term("Gnomish Lineage", "5e-2024");
  const casting = tr("Zauberattribut", "Spellcasting ability");
  const placeholder = optional ? tr("Später wählen", "Choose later") : tr("Bitte wählen …", "Choose …");
  return <section className="card stack">
    <h3>{title}</h3>
    <select name="gnomeLineage" aria-label={title} value={lineage ?? ""} required={!optional || !!ability}
      onChange={e => onChange({ ...value, lineage: e.target.value as GnomeChoice["lineage"] || undefined })}>
      <option value="">{placeholder}</option>
      {["Forest Gnome", "Rock Gnome"].map(id => <option key={id} value={id}>{term(id, "5e-2024")}</option>)}
    </select>
    <label>{casting}
      <select name="gnomeAbility" aria-label={casting} value={ability ?? ""} required={!optional || !!lineage}
        onChange={e => onChange({ ...value, ability: e.target.value as GnomeChoice["ability"] || undefined })}>
        <option value="">{placeholder}</option>
        {(["int", "wis", "cha"] as const).map(id => <option key={id} value={id}>{term(ABILITY_NAMES[id])}</option>)}
      </select>
    </label>
    {optional && (lineage || ability) && <button type="button" onClick={() => onChange({})}>
      {tr("Alles später wählen", "Defer all choices")}
    </button>}
    {lineage === "Forest Gnome" && <>
      <p>{spellName("Minor Illusion", "5e-2024")} · {spellName("Speak with Animals", "5e-2024")}</p>
      <p className="muted">{tr("Mit Tieren sprechen ist immer vorbereitet. Pro langer Rast kannst du den Zauber so oft kostenlos wirken, wie dein Übungsbonus beträgt, oder Zauberplätze nutzen.",
        "Speak with Animals is always prepared. You can cast it for free a number of times equal to your Proficiency Bonus per Long Rest, or use spell slots.")}</p>
    </>}
    {lineage === "Rock Gnome" && <>
      <p>{spellName("Mending", "5e-2024")} · {spellName("Prestidigitation", "5e-2024")}</p>
      <p className="muted">{tr("Mit Taschenspielerei kannst du in 10 Minuten ein Uhrwerk bauen. Bis zu drei Geräte bleiben jeweils 8 Stunden funktionsfähig.",
        "Cast Prestidigitation for 10 minutes to build a clockwork device. You can have up to three devices at once, each lasting 8 hours.")}</p>
    </>}
  </section>;
}
