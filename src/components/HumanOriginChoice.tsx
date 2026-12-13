import { FEATS } from "../data/feats";
import { SKILLS } from "../data/srd";
import { HUMAN_TOOLS, humanInitiateLists, humanOriginOptions, type OriginDraft } from "../rules/humanOrigin";
import { MagicInitiateChoice } from "./MagicInitiateChoice";

export function HumanOriginChoice({ value, onChange, background, features, skills, tools, problem, optional }: {
  value?: OriginDraft; onChange: (choice?: OriginDraft) => void; background: string;
  features: string[]; skills: string[]; tools: string[]; problem?: string; optional: boolean;
}) {
  const options = humanOriginOptions(background, features);
  const lists = humanInitiateLists(background);
  const selected = value?.feat === "Skilled" ? [...value.skills, ...value.tools] : [];
  const blocked = [...tools, ...(background === "Criminal" ? ["Thieves’ Tools"]
    : ["Acolyte", "Sage"].includes(background) ? ["Calligrapher’s Supplies"] : [])];
  function choose(feat: string) {
    if (feat === "Magic Initiate") onChange({ feat, picks: {} });
    else if (feat === "Skilled") onChange({ feat, skills: [], tools: [] });
    else if (feat === "Alert" || feat === "Savage Attacker") onChange({ feat });
    else onChange();
  }
  function change(index: number, name: string) {
    const next = [...selected];
    next[index] = name;
    onChange({ feat: "Skilled", skills: next.filter(s => Object.hasOwn(SKILLS, s)), tools: next.filter(t => HUMAN_TOOLS.includes(t)) });
  }
  return <fieldset className="mi-choice">
    <legend>Versatile · Human</legend>
    <p className="muted">Wähle zusätzlich zum Hintergrund ein Origin Feat.{optional && " Bei älteren Bögen kannst du die Wahl später nachholen."}</p>
    <label>Origin Feat
      <select aria-label="Versatile" value={value && options.includes(value.feat) ? value.feat : ""} onChange={e => choose(e.target.value)}>
        <option value="">Bitte wählen</option>
        {options.map(f => <option key={f}>{f}</option>)}
      </select>
    </label>
    {value && <p>{FEATS.find(f => f.name === value.feat)?.summary}</p>}
    {value?.feat === "Skilled" && [0, 1, 2].map(i => <label key={i}>Übung {i + 1}
      <select aria-label={`Übung ${i + 1}`} disabled={i > selected.length} value={selected[i] ?? ""} onChange={e => change(i, e.target.value)}>
        <option value="">Bitte wählen</option>
        <optgroup label="Fertigkeiten">{Object.keys(SKILLS).filter(s => selected[i] === s || (!skills.includes(s) && !selected.includes(s))).map(s => <option key={s}>{s}</option>)}</optgroup>
        <optgroup label="Werkzeuge">{HUMAN_TOOLS.filter(t => selected[i] === t || (!blocked.includes(t) && !selected.includes(t))).map(t => <option key={t}>{t}</option>)}</optgroup>
      </select>
    </label>)}
    {value?.feat === "Magic Initiate" && <>
      <label>Zauberliste
        <select aria-label="Zauberliste" value={value.list && lists.includes(value.list) ? value.list : ""} onChange={e => onChange({ feat: "Magic Initiate", list: lists.find(l => l === e.target.value), picks: {} })}>
          <option value="">Bitte wählen</option>
          {lists.map(l => <option key={l}>{l}</option>)}
        </select>
      </label>
      {value.list && lists.includes(value.list) && <MagicInitiateChoice list={value.list} value={value.picks} onChange={picks => onChange({ ...value, picks })} />}
    </>}
    {optional && value && <button type="button" onClick={() => onChange()}>Auswahl zurücksetzen</button>}
    {problem && <p className="bld-hint" aria-live="polite">{problem}</p>}
  </fieldset>;
}
