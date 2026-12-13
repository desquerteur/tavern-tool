import "../pages/LevelUp.css";
import type { WarriorDraft, warriorStyle } from "../rules/warriorStyle";

type Props = { model: NonNullable<ReturnType<typeof warriorStyle>>; onChange: (draft: WarriorDraft) => void };

export function WarriorStyle({ model: m, onChange }: Props) {
  const replacing = m.swap && m.saved.some(p => !m.picks.includes(p));
  const editable = m.swap || !m.saved.length;
  return <section className="card stack warrior-styles" aria-label="Fighting Style">
    {!m.previous.style ? <>
      <h3>Fighting Style <span className="bld-count">{m.style ? 1 : 0}/1</span></h3>
      {m.optional && <p className="muted">Auf diesem Bogen fehlt der Kampfstil. Du kannst ihn jetzt ergänzen oder später wählen.</p>}
      <div className="lu-list">
        {m.options.map(s => <button key={s.name} type="button" className={`lu-row${s.name === m.style ? " on" : ""}`}
          aria-pressed={s.name === m.style} onClick={() => { if (m.style !== s.name) onChange({ style: s.name }); }}>
          <span className="lu-row-main"><strong>{s.name}</strong><span>{s.summary}</span></span>
          <span className="bld-spell-box" aria-hidden>✓</span>
        </button>)}
      </div>
    </> : <h3>Fighting Style · {m.style}</h3>}
    {m.active && <div className="warrior-cantrips stack">
      <strong>{m.list}-Cantrips <span className="bld-count">{m.picks.length}/2</span></strong>
      <p className="muted">Diese Cantrips zählen als {m.cls}-Zauber mit {m.cls === "Paladin" ? "Charisma" : "Wisdom"} und belegen keine Vorbereitungsplätze.</p>
      {m.swap && <p>Optional: Wähle einen bisherigen Cantrip ab und einen neuen aus.</p>}
      {m.optional && m.previous.style && <p>Du kannst die beiden fehlenden Cantrips jetzt ergänzen oder später wählen.</p>}
      {editable ? <div className="bld-chips">{m.pool.map(p => {
        const picked = m.picks.includes(p);
        const disabled = picked ? replacing && m.saved.includes(p) : m.picks.length >= 2;
        return <button type="button" key={p} aria-pressed={picked} className={`bld-chip${picked ? " on" : ""}`} disabled={disabled}
          onClick={() => onChange({ style: m.style, picks: picked ? m.picks.filter(n => n !== p) : [...m.picks, p] })}>{p}</button>;
      })}</div> : <p>{m.picks.join(" · ")}</p>}
      {m.swap && m.changed && !m.problem && <p>{m.summary}</p>}
      {m.swap && m.changed && <button type="button" onClick={() => onChange({})}>Zurücksetzen</button>}
    </div>}
    {m.problem && <p className="muted" role="status">{m.problem}</p>}
    {m.optional && m.changed && <button type="button" onClick={() => onChange({})}>Später wählen</button>}
  </section>;
}
