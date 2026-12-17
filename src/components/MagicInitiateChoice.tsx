import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { spellName } from "../i18n/reference";
import "./MagicInitiateChoice.css";
import { ABILITY_NAMES } from "../data/srd";
import { INITIATE_ABILITIES, initiateOptions, type InitiateList, type MagicInitiate } from "../rules/magicInitiate";

const fields = () => [
  ["cantrip1", tr("Erster Zaubertrick", "First cantrip"), 0],
  ["cantrip2", tr("Zweiter Zaubertrick", "Second cantrip"), 0],
  ["spell", tr("Zauber des 1. Grades", "Level 1 spell"), 1],
] as const;

export function MagicInitiateChoice({ list, value, onChange, disabled }: {
  list: InitiateList; value: Partial<MagicInitiate>;
  onChange: (choice: Partial<MagicInitiate>) => void; disabled?: boolean;
}) {
  return (
    <fieldset className="mi-choice" disabled={disabled}>
      <legend>{term("Magic Initiate")} ({term(list)})</legend>
      <p className="muted">{tr("Die zwei Zaubertricks und der vorbereitete Zauber zählen nicht zu den Klassenlimits. Du kannst den Zauber einmal pro langer Rast ohne Zauberplatz wirken und zusätzlich mit Zauberplätzen.",
        "The two cantrips and the prepared spell don’t count against your class limits. You can cast the spell once per Long Rest without a spell slot and also cast it using spell slots.")}</p>
      <label>{tr("Zauberattribut", "Spellcasting ability")}
        <select value={value.ability ?? ""} onChange={e => onChange({ ...value, ability: (e.target.value || undefined) as MagicInitiate["ability"] | undefined })}>
          <option value="">{tr("Bitte wählen", "Please choose")}</option>
          {INITIATE_ABILITIES.map(a => <option key={a} value={a}>{term(ABILITY_NAMES[a])}</option>)}
        </select>
      </label>
      {fields().map(([key, label, level]) => (
        <label key={key}>{label}
          <select value={value[key] ?? ""} onChange={e => onChange({ ...value, [key]: e.target.value || undefined })}>
            <option value="">{tr("Bitte wählen", "Please choose")}</option>
            {initiateOptions(list, level).map(s => (
              <option key={s} value={s} disabled={key === "cantrip1" ? s === value.cantrip2 : key === "cantrip2" && s === value.cantrip1}>{spellName(s, "5e-2024")}</option>
            ))}
          </select>
        </label>
      ))}
    </fieldset>
  );
}

export function MagicInitiateReplacement({ list, before, value, onChange, versatile }: {
  versatile?: boolean; list: InitiateList; before: MagicInitiate; value: MagicInitiate; onChange: (choice: MagicInitiate) => void;
}) {
  const changed = fields().find(([key]) => value[key] !== before[key])?.[0];
  return (
    <fieldset className="mi-choice">
      <legend>{versatile && term("Versatile") + " · "}{term("Magic Initiate")} ({term(list)}) · {tr("optionaler Tausch", "optional replacement")}</legend>
      <p className="muted">{tr("Tausche bei diesem Stufenaufstieg höchstens einen Zauber gegen einen vom selben Grad.", "When you level up, you can replace one spell with another of the same level.")}</p>
      {fields().map(([key, label, level]) => (
        <label key={key}>{label}
          <select value={value[key]} disabled={!!changed && changed !== key} onChange={e => onChange({ ...before, [key]: e.target.value })}>
            {initiateOptions(list, level).filter(s => key === "spell" || s !== before[key === "cantrip1" ? "cantrip2" : "cantrip1"]).map(s => (
              <option key={s} value={s}>{spellName(s, "5e-2024")}</option>
            ))}
          </select>
        </label>
      ))}
      {changed && <button type="button" className="sh-mini" onClick={() => onChange(before)}>{tr("Tausch zurücksetzen", "Undo replacement")}</button>}
    </fieldset>
  );
}
