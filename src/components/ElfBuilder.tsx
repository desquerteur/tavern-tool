import { ABILITY_NAMES } from "../data/srd";
import { tr } from "../i18n/locale";
import { spellName } from "../i18n/reference";
import { term } from "../i18n/terms";
import { ELF_LINEAGES, elfCantrips, type ElfChoice } from "../rules/elf";

type Props = {
  legacy: boolean;
  optional: boolean;
  value: Partial<ElfChoice>;
  taken: string[];
  onChange: (choice: Partial<ElfChoice>) => void;
};

export function ElfBuilder({ legacy, optional, value, taken, onChange }: Props) {
  const { lineage, cantrip, ability, skill } = value;
  const title = legacy ? tr("Magier-Zaubertrick", "Wizard cantrip") : term("Elven Lineage");
  const placeholder = optional ? tr("Später wählen", "Choose later") : tr("Bitte wählen …", "Choose …");
  const casting = tr("Zauberattribut", "Spellcasting ability");
  const feet = tr("Fuß", "ft");
  const spells = !legacy && lineage ? ELF_LINEAGES[lineage] : undefined;
  return <section className="card stack">
    <h3>{title}</h3>
    {legacy ? <>
      <select aria-label={title} value={cantrip ?? ""} required={!optional}
        onChange={e => onChange({ cantrip: e.target.value })}>
        <option value="">{placeholder}</option>
        {elfCantrips(true).map(name => <option key={name} value={name}>{spellName(name, "5e-2014")}</option>)}
      </select>
      <p>{casting}: {term("Intelligence")} · {term("Keen Senses")}: {term("Perception")}</p>
    </> : <>
      <select aria-label={title} value={lineage ?? ""} required={!optional}
        onChange={e => onChange({ ...value, lineage: e.target.value as ElfChoice["lineage"] || undefined })}>
        <option value="">{placeholder}</option>
        {Object.keys(ELF_LINEAGES).map(id => <option key={id} value={id}>{term(id)}</option>)}
      </select>
      <label>{term("Keen Senses")}
        <select aria-label={term("Keen Senses")} required={!optional} value={skill ?? ""}
          onChange={e => onChange({ ...value, skill: e.target.value as ElfChoice["skill"] || undefined })}>
          <option value="">{placeholder}</option>
          {["Insight", "Perception", "Survival"].map(id =>
            <option key={id} value={id} disabled={taken.includes(id)}>{term(id)}</option>)}
        </select>
      </label>
      <label>{casting}
        <select aria-label={casting} required={!optional} value={ability ?? ""}
          onChange={e => onChange({ ...value, ability: e.target.value as ElfChoice["ability"] || undefined })}>
          <option value="">{placeholder}</option>
          {(["int", "wis", "cha"] as const).map(id => <option key={id} value={id}>{term(ABILITY_NAMES[id])}</option>)}
        </select>
      </label>
      {optional && (lineage || skill || ability) && <button type="button" onClick={() => onChange({})}>
        {tr("Alles später wählen", "Defer all choices")}
      </button>}
    </>}
    <p>{term("Darkvision")}: {lineage === "Drow" ? 120 : 60} {feet} · {term("Speed")}: {lineage === "Wood Elf" ? 35 : 30} {feet}</p>
    {spells && <>
      <p>{[cantrip ?? spells[0], spells[1], spells[2]].map((name, i) =>
        <span key={name}>{i > 0 && " · "}{tr("Stufe", "Level")} {1 + 2 * i}: {spellName(name, "5e-2024")}</span>)}</p>
      <p className="muted">{tr("Die Zauber ab Stufe 3 und 5 sind stets vorbereitet. Du kannst jeden einmal pro langer Rast kostenlos oder mit passenden Zauberplätzen wirken.",
        "The spells gained at levels 3 and 5 are always prepared. Cast each once per Long Rest for free or use appropriate spell slots.")}</p>
      {lineage === "High Elf" && <p className="muted">{tr("Nach einer langen Rast kannst du den Zaubertrick gegen einen anderen Magier-Zaubertrick tauschen.",
        "After a Long Rest, you can replace this cantrip with another Wizard cantrip.")}</p>}
    </>}
  </section>;
}
