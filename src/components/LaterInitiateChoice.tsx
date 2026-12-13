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
      <legend>{kind === "lesson" ? "Lessons of the First Ones" : "Feat"} · Magic Initiate</legend>
      <label>Zauberliste
        <select value={list ?? ""} onChange={e => onChange({ list: options.find(l => l === e.target.value) })}>
          <option value="">Bitte wählen</option>
          {options.map(l => <option key={l}>{l}</option>)}
        </select>
      </label>
      <p className="muted">Jede Zauberliste ist nur einmal wählbar.</p>
    </fieldset>
    {list && <MagicInitiateChoice list={list} value={value.picks ?? {}} onChange={picks => onChange({ list, picks })} />}
  </div>;
}
