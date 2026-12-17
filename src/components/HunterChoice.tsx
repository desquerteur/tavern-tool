import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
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
      <label htmlFor={id}><strong>{term(group.label, edition)}</strong></label>
      <select id={id} value={pick ?? ""} disabled={disabled}
        onChange={e => {
          const option = group.options.find(o => o === e.target.value);
          if (option) onChange({ ...value, [group.key]: option });
        }}>
        <option value="" disabled>{tr("Bitte wählen", "Please choose")}</option>
        {group.options.map(option => <option key={option} value={option}>{term(option, edition)}</option>)}
      </select>
      <small className="muted">{pick ? hunterOptionSummary(pick, edition) : edition === "5e-2014"
        ? tr("Diese Auswahl bleibt fest.", "This choice is permanent.") : tr("Wechsel bei Abschluss einer kurzen oder langen Rast.", "You can switch at the end of a Short or Long Rest.")}</small>
    </div>;
  });
}
