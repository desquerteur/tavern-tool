import { ABILITY_NAMES } from "../data/srd";
import { tr } from "../i18n/locale";
import { spellName } from "../i18n/reference";
import { creatureSize, term } from "../i18n/terms";
import { TIEFLING_LEGACIES, type TieflingChoice } from "../rules/tiefling";

type Props = {
  optional: boolean;
  value: Partial<TieflingChoice>;
  onChange: (choice: Partial<TieflingChoice>) => void;
};

export function TieflingBuilder({ optional, value, onChange }: Props) {
  const { lineage, ability, size } = value;
  const legacy = lineage && TIEFLING_LEGACIES[lineage];
  const title = term("Fiendish Legacy", "5e-2024");
  const casting = tr("Zauberattribut", "Spellcasting ability");
  const sizeTitle = tr("Größenkategorie", "Size");
  const required = !optional || !!(lineage || ability || size);
  const placeholder = required ? tr("Bitte wählen …", "Choose …") : tr("Später wählen", "Choose later");
  return <section className="card stack">
    <h3>{title}</h3>
    <select name="tieflingLineage" aria-label={title} value={lineage ?? ""} required={required}
      onChange={e => onChange({ ...value, lineage: e.target.value as TieflingChoice["lineage"] || undefined })}>
      <option value="">{placeholder}</option>
      {Object.keys(TIEFLING_LEGACIES).map(id => <option key={id} value={id}>{term(id, "5e-2024")}</option>)}
    </select>
    <label>{casting}
      <select name="tieflingAbility" aria-label={casting} value={ability ?? ""} required={required}
        onChange={e => onChange({ ...value, ability: e.target.value as TieflingChoice["ability"] || undefined })}>
        <option value="">{placeholder}</option>
        {(["int", "wis", "cha"] as const).map(id => <option key={id} value={id}>{term(ABILITY_NAMES[id])}</option>)}
      </select>
    </label>
    <label>{sizeTitle}
      <select name="tieflingSize" aria-label={sizeTitle} value={size ?? ""} required={required}
        onChange={e => onChange({ ...value, size: e.target.value as TieflingChoice["size"] || undefined })}>
        <option value="">{placeholder}</option>
        {(["Small", "Medium"] as const).map(id => <option key={id} value={id}>{creatureSize(id)}</option>)}
      </select>
    </label>
    {optional && required && <button type="button" onClick={() => onChange({})}>
      {tr("Alles später wählen", "Defer all choices")}
    </button>}
    {legacy && <>
      <p>{tr("Resistenz", "Resistance")}: {term(legacy.resistance)} · {tr("Zaubertricks", "Cantrips")}: {spellName("Thaumaturgy", "5e-2024")}, {spellName(legacy.cantrip, "5e-2024")}</p>
      <p>{tr("Stufe", "Level")} 3: {spellName(legacy.third, "5e-2024")} · {tr("Stufe", "Level")} 5: {spellName(legacy.fifth, "5e-2024")}</p>
      <p className="muted">{tr("Ab der jeweiligen Stufe sind diese Zauber immer vorbereitet. Du kannst jeden einmal pro langer Rast kostenlos oder mit passenden Zauberplätzen wirken.",
        "From the indicated level, each spell is always prepared. Cast each once per Long Rest for free or use appropriate spell slots.")}</p>
    </>}
  </section>;
}
