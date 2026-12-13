import "./MagicInitiateChoice.css";
import { ABILITY_NAMES } from "../data/srd";
import { INITIATE_ABILITIES, initiateOptions, type InitiateList, type MagicInitiate } from "../rules/magicInitiate";

const fields = [["cantrip1", "Erster Cantrip", 0], ["cantrip2", "Zweiter Cantrip", 0], ["spell", "Zauber Grad 1", 1]] as const;

export function MagicInitiateChoice({ list, value, onChange, disabled }: {
  list: InitiateList; value: Partial<MagicInitiate>;
  onChange: (choice: Partial<MagicInitiate>) => void; disabled?: boolean;
}) {
  return (
    <fieldset className="mi-choice" disabled={disabled}>
      <legend>Magic Initiate ({list})</legend>
      <p className="muted">Die zwei Cantrips und der vorbereitete Zauber zählen nicht zu den Klassenlimits.
        Den Zauber kannst du einmal pro langer Rast ohne Slot wirken und zusätzlich mit Spell Slots.</p>
      <label>Zauberattribut
        <select value={value.ability ?? ""} onChange={e => onChange({ ...value, ability: (e.target.value || undefined) as MagicInitiate["ability"] | undefined })}>
          <option value="">Bitte wählen</option>
          {INITIATE_ABILITIES.map(a => <option key={a} value={a}>{ABILITY_NAMES[a]}</option>)}
        </select>
      </label>
      {fields.map(([key, label, level]) => (
        <label key={key}>{label}
          <select value={value[key] ?? ""} onChange={e => onChange({ ...value, [key]: e.target.value || undefined })}>
            <option value="">Bitte wählen</option>
            {initiateOptions(list, level).map(s => (
              <option key={s} disabled={key === "cantrip1" ? s === value.cantrip2 : key === "cantrip2" && s === value.cantrip1}>{s}</option>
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
  const changed = fields.find(([key]) => value[key] !== before[key])?.[0];
  return (
    <fieldset className="mi-choice">
      <legend>{versatile && "Versatile · "}Magic Initiate ({list}) · optionaler Tausch</legend>
      <p className="muted">Tausche bei diesem Stufenaufstieg höchstens einen Zauber gegen einen vom selben Grad.</p>
      {fields.map(([key, label, level]) => (
        <label key={key}>{label}
          <select value={value[key]} disabled={!!changed && changed !== key} onChange={e => onChange({ ...before, [key]: e.target.value })}>
            {initiateOptions(list, level).filter(s => key === "spell" || s !== before[key === "cantrip1" ? "cantrip2" : "cantrip1"]).map(s => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      ))}
      {changed && <button type="button" className="sh-mini" onClick={() => onChange(before)}>Tausch zurücksetzen</button>}
    </fieldset>
  );
}
