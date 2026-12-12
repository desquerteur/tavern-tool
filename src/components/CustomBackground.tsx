import { Fragment } from "react";
import { SKILLS } from "../data/srd";
import { languages, needsGM, personality, pickLabels, type BackgroundDetails } from "../rules/customBackground";

const traits = Object.keys(personality) as (keyof typeof personality)[];
const shelter = "Shelter of the Faithful";

export function CustomBackground({ name, skills, details: d, species, granted, allowGM, problem, setName, setSkills, setDetails }: {
  name: string; skills: string[]; details: BackgroundDetails; species: string; granted: string[];
  allowGM: boolean; problem: string;
  setName: (name: string) => void; setSkills: (skills: string[]) => void; setDetails: (d: BackgroundDetails) => void;
}) {
  const change = (patch: Partial<BackgroundDetails>) => setDetails({ ...d, approved: false, ...patch });
  return <section className="card bld-options custom-bg" aria-label="Eigener Hintergrund">
    <label>Name des Hintergrunds<input maxLength={60} value={name} onChange={e => setName(e.target.value)} /></label>
    <h3>Skills <span className="bld-count">{skills.length}/2</span></h3>
    <p className="muted">Skills aus Klasse und Spezies sind bereits vergeben.</p>
    <div className="bld-chips">{Object.keys(SKILLS).map(s => {
      const on = skills.includes(s);
      return <button key={s} aria-pressed={on} className={`bld-chip ${on ? "on" : ""}`}
        disabled={!on && (granted.includes(s) || skills.length >= 2)}
        onClick={() => setSkills(on ? skills.filter(v => v !== s) : [...skills, s])}>{s}</button>;
    })}</div>
    <h3>Sprachen und Werkzeuge</h3>
    <p className="muted">Acolyte gewährt zwei Sprachen. Wähle keine bereits beherrschte Sprache.
      {allowGM ? " Weitere Sprachen und Werkzeuge aus anderen Hintergründen nur nach Absprache mit der Spielleitung (SL)." : " In dieser Kampagne sind nur Standardsprachen verfügbar."}</p>
    {([1, 2] as const).map(i => {
      const kind = d[`kind${i}`], pick = d[`pick${i}`];
      const other = i === 1 ? d.pick2 : d.pick1;
      return <div key={i} className="custom-bg-pair">
        {(allowGM || kind !== "standard") && <label>Art {i}
          <select value={kind} onChange={e => change({ [`kind${i}`]: e.target.value, [`pick${i}`]: "" })}>
            {Object.entries(pickLabels).map(([id, label]) => <option key={id} value={id} disabled={!allowGM && id !== "standard"}>{label}</option>)}
          </select>
        </label>}
        <label>Kenntnis {i}
          {kind === "standard" ? <select value={pick} onChange={e => change({ [`pick${i}`]: e.target.value })}>
            <option value="">Sprache wählen</option>
            {languages(species).map(l => <option key={l} disabled={l === other}>{l}</option>)}
          </select> : <input maxLength={60} value={pick} onChange={e => change({ [`pick${i}`]: e.target.value })} />}
        </label>
      </div>;
    })}
    <label>Merkmal
      <select value={d.feature !== null ? "gm" : "srd"} onChange={e => change({ feature: e.target.value === "gm" ? "" : null })}>
        <option value="srd">{shelter} (Acolyte)</option>
        {(allowGM || d.feature !== null) && <option value="gm" disabled={!allowGM}>Eigenes Merkmal (SL)</option>}
      </select>
    </label>
    {d.feature !== null && <label>Beschreibung des Merkmals<textarea rows={3} maxLength={600} value={d.feature}
      onChange={e => change({ feature: e.target.value })} /></label>}
    {allowGM && needsGM(d) && <label className="custom-bg-confirm">
      <input type="checkbox" checked={d.approved} onChange={e => change({ approved: e.target.checked })} />
      Meine Spielleitung hat diesen Angaben zugestimmt.
    </label>}
    <h3>Persönlichkeit</h3>
    {traits.map(k => <label key={k}>{personality[k]}
      <input maxLength={180} value={d[k]} onChange={e => setDetails({ ...d, [k]: e.target.value })} />
    </label>)}
    {problem && <p className="bld-hint" role="status">{problem}</p>}
  </section>;
}

export function CustomBackgroundSummary({ details: d }: { details: BackgroundDetails }) {
  return <>
    {([1, 2] as const).map(i => <Fragment key={i}><dt>{pickLabels[d[`kind${i}`]]}</dt><dd>{d[`pick${i}`]}</dd></Fragment>)}
    <dt>Merkmal{d.feature && " (SL)"}</dt><dd>{d.feature || shelter}</dd>
    {traits.map(k => <Fragment key={k}><dt>{personality[k]}</dt><dd>{d[k]}</dd></Fragment>)}
  </>;
}
