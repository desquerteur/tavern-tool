import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { summaryText } from "../i18n/summaries";
import { FEATS } from "../data/feats";
import { SKILLS } from "../data/srd";
import { backgroundTool, HUMAN_TOOLS, humanInitiateLists, humanOriginOptions, type OriginDraft } from "../rules/humanOrigin";
import { MagicInitiateChoice } from "./MagicInitiateChoice";

export function HumanOriginChoice({ value, onChange, background, features, skills, tools, problem, optional }: {
  value?: OriginDraft; onChange: (choice?: OriginDraft) => void; background: string;
  features: string[]; skills: string[]; tools: string[]; problem?: string; optional: boolean;
}) {
  const options = humanOriginOptions(background, features);
  const lists = humanInitiateLists(background);
  const selected = value?.feat === "Skilled" ? [...value.skills, ...value.tools] : [];
  const blocked = [...tools, backgroundTool(background)];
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
    <legend>{term("Versatile")} · {term("Human")}</legend>
    <p className="muted">{tr("Wähle zusätzlich zum Hintergrund ein Herkunftstalent.", "Choose an Origin Feat in addition to your background.")}{optional && tr(" Bei älteren Bögen kannst du die Wahl später nachholen.", " On older sheets, you can make this choice later.")}</p>
    <label>{term("Origin Feat")}
      <select aria-label={term("Versatile")} value={value && options.includes(value.feat) ? value.feat : ""} onChange={e => choose(e.target.value)}>
        <option value="">{tr("Bitte wählen", "Please choose")}</option>
        {options.map(f => <option key={f} value={f}>{term(f)}</option>)}
      </select>
    </label>
    {value && <p>{summaryText(FEATS.find(f => f.name === value.feat)?.summary ?? "")}</p>}
    {value?.feat === "Skilled" && [0, 1, 2].map(i => <label key={i}>{tr("Übung", "Proficiency")} {i + 1}
      <select aria-label={`${tr("Übung", "Proficiency")} ${i + 1}`} disabled={i > selected.length} value={selected[i] ?? ""} onChange={e => change(i, e.target.value)}>
        <option value="">{tr("Bitte wählen", "Please choose")}</option>
        <optgroup label={tr("Fertigkeiten", "Skills")}>{Object.keys(SKILLS).filter(s => selected[i] === s || (!skills.includes(s) && !selected.includes(s))).map(s => <option key={s} value={s}>{term(s)}</option>)}</optgroup>
        <optgroup label={tr("Werkzeuge", "Tools")}>{HUMAN_TOOLS.filter(t => selected[i] === t || (!blocked.includes(t) && !selected.includes(t))).map(t => <option key={t} value={t}>{term(t)}</option>)}</optgroup>
      </select>
    </label>)}
    {value?.feat === "Magic Initiate" && <>
      <label>{tr("Zauberliste", "Spell list")}
        <select aria-label={tr("Zauberliste", "Spell list")} value={value.list && lists.includes(value.list) ? value.list : ""} onChange={e => onChange({ feat: "Magic Initiate", list: lists.find(l => l === e.target.value), picks: {} })}>
          <option value="">{tr("Bitte wählen", "Please choose")}</option>
          {lists.map(l => <option key={l} value={l}>{term(l)}</option>)}
        </select>
      </label>
      {value.list && lists.includes(value.list) && <MagicInitiateChoice list={value.list} value={value.picks} onChange={picks => onChange({ ...value, picks })} />}
    </>}
    {optional && value && <button type="button" onClick={() => onChange()}>{tr("Auswahl zurücksetzen", "Reset selection")}</button>}
    {problem && <p className="bld-hint" aria-live="polite">{problem}</p>}
  </fieldset>;
}
