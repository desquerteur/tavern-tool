import type { FighterPicks, fighterChoices } from "../rules/fighterStyles";

type Props = { model: ReturnType<typeof fighterChoices>; onChange: (picks: FighterPicks) => void };

export function FighterStyles({ model: m, onChange }: Props) {
  const label = m.swap ? "Fighting Style ersetzen" : "Fighting Style";
  const first = m.firstOptions.find(o => o.name === m.first);
  const second = m.secondOptions.find(o => o.name === m.champion);
  return <section className="card stack" aria-label="Kampfstile">
    <h3>Fighting Style</h3>
    {m.retained && <p>{m.retained.join(" · ")}</p>}
    {!m.retained && m.keepFirst && <p>{m.ambiguous ? "Bisheriger Kampfstil" : m.swap ? "Bisher (Fighter)" : "Fighter"}: <strong>{m.keepFirst}</strong></p>}
    {m.ambiguous && m.showChampion && <p className="muted">Die Herkunft des bisherigen Kampfstils ist nicht vermerkt. Kein automatischer Tausch.</p>}
    {!m.keepFirst && !m.firstOptions.length && <p className="muted">Alle verfügbaren Kampfstile sind bereits vergeben.</p>}
    {(!m.keepFirst || m.swap) && m.firstOptions.length > 0 && <label>{label}
      <select aria-label={label} value={m.first === m.keepFirst ? "" : m.first ?? ""} onChange={e => {
        const value = e.target.value || undefined;
        onChange({ first: value, champion: m.champion === (value || m.keepFirst) ? undefined : m.champion });
      }}>
        <option value="">{m.swap ? m.keepFirst + " behalten" : m.requireFirst ? "Bitte wählen" : "Später ergänzen"}</option>
        {m.firstOptions.map(o => <option key={o.name}>{o.name}</option>)}
      </select>
      {first && <small className="muted">{first.summary}</small>}
    </label>}
    {m.showChampion && !m.champion && !m.multipleOld && !m.secondOptions.length &&
      <p className="muted">Für Champion ist kein weiterer Kampfstil aus dem SRD verfügbar.</p>}
    {m.showChampion && (m.previous.champion ? <p>Champion: <strong>{m.champion}</strong></p> : !m.multipleOld && m.secondOptions.length > 0 &&
      <label>{m.ambiguous ? "Bisherigen Stil als Fighter-Wahl behalten und Champion ergänzen" : "Zusätzlicher Kampfstil (Champion)"}
        <select aria-label="Champion Fighting Style" value={m.champion ?? ""}
          onChange={e => onChange({ first: m.first, champion: e.target.value || undefined })}>
          <option value="">{m.requireSecond ? "Bitte wählen" : "Später ergänzen"}</option>
          {m.secondOptions.map(o => <option key={o.name}>{o.name}</option>)}
        </select>
        {second && <small className="muted">{second.summary}</small>}
      </label>)}
    {m.problem && <p className="muted" role="status">{m.problem}</p>}
    {m.problem && m.changed && <button onClick={() => onChange({})}>Auswahl zurücksetzen</button>}
  </section>;
}
