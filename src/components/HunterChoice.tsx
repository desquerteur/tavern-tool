import { useId } from "react";
import type { Character } from "../lib/types";
import { hunterOptionSummary, hunterPick, type HunterChoices, type HunterGroup } from "../rules/rangerHunter";

export function HunterChoice({ groups, value, edition, onChange, disabled }: {
  groups: readonly HunterGroup[];
  value?: HunterChoices;
  edition: Character["ruleset"];
  onChange: (value: HunterChoices) => void;
  disabled?: boolean;
}) {
  const baseId = useId();
  return groups.map(group => {
    const pick = hunterPick(group, value);
    const id = baseId + "-" + group.key;
    return <div key={group.key} className="land-choice">
      <label htmlFor={id}><strong>{group.label}</strong></label>
      <select id={id} value={pick ?? ""} disabled={disabled}
        onChange={e => {
          const option = group.options.find(o => o === e.target.value);
          if (option) onChange({ ...value, [group.key]: option });
        }}>
        <option value="" disabled>Bitte wählen</option>
        {group.options.map(option => <option key={option}>{option}</option>)}
      </select>
      <small className="muted">{pick ? hunterOptionSummary(pick, edition) : edition === "5e-2014"
        ? "Diese Auswahl bleibt fest." : "Wechsel bei Abschluss einer kurzen oder langen Rast."}</small>
    </div>;
  });
}
