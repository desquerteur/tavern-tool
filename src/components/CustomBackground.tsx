import { tr } from "../i18n/locale";
import { term, languageTerm } from "../i18n/terms";
import { Fragment } from "react";
import { SKILLS } from "../data/srd";
import { languages, needsGM, personality, pickLabels, type BackgroundDetails } from "../rules/customBackground";

const traits = Object.keys(personality) as (keyof typeof personality)[];
const shelter = () => tr("Zuflucht der Gläubigen", "Shelter of the Faithful");
const traitLabels = {
  trait1: "Personality trait 1", trait2: "Personality trait 2", ideal: "Ideal", bond: "Bond", flaw: "Flaw",
};
const pickLabel = (kind: keyof typeof pickLabels) => tr(pickLabels[kind], {
  standard: "Language", language: "Language (GM)", tool: "Tool (GM)",
}[kind]);

export function CustomBackground({ name, skills, details: d, species, granted, allowGM, problem, setName, setSkills, setDetails }: {
  name: string; skills: string[]; details: BackgroundDetails; species: string; granted: string[];
  allowGM: boolean; problem: string;
  setName: (name: string) => void; setSkills: (skills: string[]) => void; setDetails: (d: BackgroundDetails) => void;
}) {
  const change = (patch: Partial<BackgroundDetails>) => setDetails({ ...d, approved: false, ...patch });
  return <section className="card bld-options custom-bg" aria-label={tr("Eigener Hintergrund", "Custom background")}>
    <label>{tr("Name des Hintergrunds", "Background name")}<input maxLength={60} value={name} onChange={e => setName(e.target.value)} /></label>
    <h3>{tr("Fertigkeiten", "Skills")} <span className="bld-count">{skills.length}/2</span></h3>
    <p className="muted">{tr("Fertigkeiten aus Klasse und Volk sind bereits vergeben.", "Skills granted by your class and race are already taken.")}</p>
    <div className="bld-chips">{Object.keys(SKILLS).map(s => {
      const on = skills.includes(s);
      return <button key={s} aria-pressed={on} className={`bld-chip ${on ? "on" : ""}`}
        disabled={!on && (granted.includes(s) || skills.length >= 2)}
        onClick={() => setSkills(on ? skills.filter(v => v !== s) : [...skills, s])}>{term(s, "5e-2014")}</button>;
    })}</div>
    <h3>{tr("Sprachen und Werkzeuge", "Languages and tools")}</h3>
    <p className="muted">{tr("Als Akolyth erhältst du zwei Sprachen. Wähle keine Sprache, die du bereits beherrschst.", "Acolyte grants two languages. Choose languages you don’t already know.")}
      {allowGM ? tr(" Weitere Sprachen und Werkzeuge aus anderen Hintergründen nur nach Absprache mit der Spielleitung (SL).", " Ask your GM before choosing other languages or tools from other backgrounds.") : tr(" In dieser Kampagne sind nur Standardsprachen verfügbar.", " Only standard languages are available in this campaign.")}</p>
    {([1, 2] as const).map(i => {
      const kind = d[`kind${i}`], pick = d[`pick${i}`];
      const other = i === 1 ? d.pick2 : d.pick1;
      return <div key={i} className="custom-bg-pair">
        {(allowGM || kind !== "standard") && <label>{tr("Art", "Type")} {i}
          <select value={kind} onChange={e => change({ [`kind${i}`]: e.target.value, [`pick${i}`]: "" })}>
            {(Object.keys(pickLabels) as (keyof typeof pickLabels)[]).map(id => <option key={id} value={id} disabled={!allowGM && id !== "standard"}>{pickLabel(id)}</option>)}
          </select>
        </label>}
        <label>{tr("Kenntnis", "Proficiency")} {i}
          {kind === "standard" ? <select value={pick} onChange={e => change({ [`pick${i}`]: e.target.value })}>
            <option value="">{tr("Sprache wählen", "Choose a language")}</option>
            {languages(species).map(l => <option key={l} value={l} disabled={l === other}>{languageTerm(l)}</option>)}
          </select> : <input maxLength={60} value={pick} onChange={e => change({ [`pick${i}`]: e.target.value })} />}
        </label>
      </div>;
    })}
    <label>{tr("Merkmal", "Feature")}
      <select value={d.feature !== null ? "gm" : "srd"} onChange={e => change({ feature: e.target.value === "gm" ? "" : null })}>
        <option value="srd">{shelter()} ({term("Acolyte", "5e-2014")})</option>
        {(allowGM || d.feature !== null) && <option value="gm" disabled={!allowGM}>{tr("Eigenes Merkmal (SL)", "Custom feature (GM)")}</option>}
      </select>
    </label>
    {d.feature !== null && <label>{tr("Beschreibung des Merkmals", "Feature description")}<textarea rows={3} maxLength={600} value={d.feature}
      onChange={e => change({ feature: e.target.value })} /></label>}
    {allowGM && needsGM(d) && <label className="custom-bg-confirm">
      <input type="checkbox" checked={d.approved} onChange={e => change({ approved: e.target.checked })} />
      {tr("Meine Spielleitung hat diesen Angaben zugestimmt.", "My GM has approved these details.")}
    </label>}
    <h3>{tr("Persönlichkeit", "Personality")}</h3>
    {traits.map(k => <label key={k}>{tr(personality[k], traitLabels[k])}
      <input maxLength={180} value={d[k]} onChange={e => setDetails({ ...d, [k]: e.target.value })} />
    </label>)}
    {problem && <p className="bld-hint" role="status">{problem}</p>}
  </section>;
}

export function CustomBackgroundSummary({ details: d }: { details: BackgroundDetails }) {
  return <>
    {([1, 2] as const).map(i => <Fragment key={i}><dt>{pickLabel(d[`kind${i}`])}</dt><dd>{d[`kind${i}`] === "standard" ? languageTerm(d[`pick${i}`]) : d[`pick${i}`]}</dd></Fragment>)}
    <dt>{tr("Merkmal", "Feature")}{d.feature && tr(" (SL)", " (GM)")}</dt><dd>{d.feature || shelter()}</dd>
    {traits.map(k => <Fragment key={k}><dt>{tr(personality[k], traitLabels[k])}</dt><dd>{d[k]}</dd></Fragment>)}
  </>;
}
