import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { MagicInitiateChoice } from "./MagicInitiateChoice";
import type { InitiateList, MagicInitiate } from "../rules/magicInitiate";

export type InitiateDraft = { list?: InitiateList; picks?: Partial<MagicInitiate> };

export function LaterInitiateChoice({ kind, options, value, onChange }: {
  kind: "asi" | "lesson"; options: readonly InitiateList[]; value: InitiateDraft;
  onChange: (choice: InitiateDraft) => void;
}) {
  const list = options.find(l => l === value.list);
  return <div data-initiate={kind}>
    <fieldset className="mi-choice">
      <legend>{kind === "lesson" ? term("Lessons of the First Ones") : tr("Talent", "Feat")} · {term("Magic Initiate")}</legend>
      <label>{tr("Zauberliste", "Spell list")}
        <select value={list ?? ""} onChange={e => onChange({ list: options.find(l => l === e.target.value) })}>
          <option value="">{tr("Bitte wählen", "Please choose")}</option>
          {options.map(l => <option key={l} value={l}>{term(l)}</option>)}
        </select>
      </label>
      <p className="muted">{tr("Jede Zauberliste ist nur einmal wählbar.", "You can choose each spell list only once.")}</p>
    </fieldset>
    {list && <MagicInitiateChoice list={list} value={value.picks ?? {}} onChange={picks => onChange({ list, picks })} />}
  </div>;
}
