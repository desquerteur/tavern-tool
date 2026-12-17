import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { summaryText } from "../i18n/summaries";
import type { FighterPicks, fighterChoices } from "../rules/fighterStyles";

type Props = { model: ReturnType<typeof fighterChoices>; onChange: (picks: FighterPicks) => void };

export function FighterStyles({ model: m, onChange }: Props) {
  const label = m.swap ? tr("Kampfstil ersetzen", "Replace Fighting Style") : term("Fighting Style");
  const keep = term(m.keepFirst ?? "");
  const first = m.firstOptions.find(o => o.name === m.first);
  const second = m.secondOptions.find(o => o.name === m.champion);
  return <section className="card stack" aria-label={tr("Kampfstile", "Fighting Styles")}>
    <h3>{term("Fighting Style")}</h3>
    {m.retained && <p>{m.retained.map(tag => {
      const match = /^(.*) \((Champion )?Fighting Style\)$/.exec(tag);
      return match ? term(match[1]) + " (" + (match[2] ? tr("Kampfstil des Champions", "Champion Fighting Style") : term("Fighting Style")) + ")" : tag;
    }).join(" · ")}</p>}
    {!m.retained && m.keepFirst && <p>{m.ambiguous ? tr("Bisheriger Kampfstil", "Previous Fighting Style") : m.swap ? tr("Bisher (Kämpfer)", "Previous (Fighter)") : term("Fighter")}: <strong>{keep}</strong></p>}
    {m.ambiguous && m.showChampion && <p className="muted">{tr("Die Herkunft des bisherigen Kampfstils ist nicht vermerkt. Kein automatischer Tausch.", "The source of the previous Fighting Style is unknown. It won’t be replaced automatically.")}</p>}
    {!m.keepFirst && !m.firstOptions.length && <p className="muted">{tr("Alle verfügbaren Kampfstile sind bereits vergeben.", "All available Fighting Styles are already taken.")}</p>}
    {(!m.keepFirst || m.swap) && m.firstOptions.length > 0 && <label>{label}
      <select aria-label={label} value={m.first === m.keepFirst ? "" : m.first ?? ""} onChange={e => {
        const value = e.target.value || undefined;
        onChange({ first: value, champion: m.champion === (value || m.keepFirst) ? undefined : m.champion });
      }}>
        <option value="">{m.swap ? tr(`${keep} behalten`, `Keep ${keep}`) : m.requireFirst ? tr("Bitte wählen", "Please choose") : tr("Später ergänzen", "Choose later")}</option>
        {m.firstOptions.map(o => <option key={o.name} value={o.name}>{term(o.name)}</option>)}
      </select>
      {first && <small className="muted">{summaryText(first.summary)}</small>}
    </label>}
    {m.showChampion && !m.champion && !m.multipleOld && !m.secondOptions.length &&
      <p className="muted">{tr("Für den Champion ist kein weiterer Kampfstil aus dem SRD verfügbar.", "No additional SRD Fighting Style is available for the Champion.")}</p>}
    {m.showChampion && (m.previous.champion ? <p>{term("Champion")}: <strong>{term(m.champion ?? "")}</strong></p> : !m.multipleOld && m.secondOptions.length > 0 &&
      <label>{m.ambiguous ? tr("Bisherigen Stil als Kämpfer-Wahl behalten und Champion ergänzen", "Keep the previous style as your Fighter choice and add a Champion style") : tr("Zusätzlicher Kampfstil (Champion)", "Additional Fighting Style (Champion)")}
        <select aria-label={tr("Kampfstil des Champions", "Champion Fighting Style")} value={m.champion ?? ""}
          onChange={e => onChange({ first: m.first, champion: e.target.value || undefined })}>
          <option value="">{m.requireSecond ? tr("Bitte wählen", "Please choose") : tr("Später ergänzen", "Choose later")}</option>
          {m.secondOptions.map(o => <option key={o.name} value={o.name}>{term(o.name)}</option>)}
        </select>
        {second && <small className="muted">{summaryText(second.summary)}</small>}
      </label>)}
    {m.problem && <p className="muted" role="status">{m.problem}</p>}
    {m.problem && m.changed && <button onClick={() => onChange({})}>{tr("Auswahl zurücksetzen", "Reset selection")}</button>}
  </section>;
}
