import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { summaryText } from "../i18n/summaries";
import { spellName } from "../i18n/reference";
import "../pages/LevelUp.css";
import type { WarriorDraft, warriorStyle } from "../rules/warriorStyle";

type Props = { model: NonNullable<ReturnType<typeof warriorStyle>>; onChange: (draft: WarriorDraft) => void };

export function WarriorStyle({ model: m, onChange }: Props) {
  const replacing = m.swap && m.saved.some(p => !m.picks.includes(p));
  const editable = m.swap || !m.saved.length;
  const cantrip = (name: string) => spellName(name, "5e-2024");
  const replaced = m.saved.find(p => !m.picks.includes(p));
  const added = m.picks.find(p => !m.saved.includes(p));
  return <section className="card stack warrior-styles" aria-label={term("Fighting Style")}>
    {!m.previous.style ? <>
      <h3>{term("Fighting Style")} <span className="bld-count">{m.style ? 1 : 0}/1</span></h3>
      {m.optional && <p className="muted">{tr("Auf diesem Bogen fehlt der Kampfstil. Du kannst ihn jetzt ergänzen oder später wählen.", "This sheet has no Fighting Style. Choose one now or later.")}</p>}
      <div className="lu-list">
        {m.options.map(s => <button key={s.name} type="button" className={`lu-row${s.name === m.style ? " on" : ""}`}
          aria-pressed={s.name === m.style} onClick={() => { if (m.style !== s.name) onChange({ style: s.name }); }}>
          <span className="lu-row-main"><strong>{term(s.name)}</strong><span>{summaryText(s.summary)}</span></span>
          <span className="bld-spell-box" aria-hidden>✓</span>
        </button>)}
      </div>
    </> : <h3>{term("Fighting Style")} · {term(m.style ?? "")}</h3>}
    {m.active && <div className="warrior-cantrips stack">
      <strong>{tr(`${term(m.list)}-Zaubertricks`, `${m.list} cantrips`)} <span className="bld-count">{m.picks.length}/2</span></strong>
      <p className="muted">{tr(`Diese Zaubertricks zählen als ${term(m.cls)}-Zauber mit ${m.cls === "Paladin" ? "Charisma" : "Weisheit"} und zählen nicht zum Limit für vorbereitete Zauber.`,
        `These cantrips count as ${m.cls} spells, use ${m.cls === "Paladin" ? "Charisma" : "Wisdom"}, and don’t count against your prepared spell limit.`)}</p>
      {m.swap && <p>{tr("Optional: Wähle einen bisherigen Zaubertrick ab und einen neuen aus.", "Optional: Deselect one previous cantrip and choose a new one.")}</p>}
      {m.optional && m.previous.style && <p>{tr("Du kannst die beiden fehlenden Zaubertricks jetzt ergänzen oder später wählen.", "You can choose the two missing cantrips now or later.")}</p>}
      {editable ? <div className="bld-chips">{m.pool.map(p => {
        const picked = m.picks.includes(p);
        const disabled = picked ? replacing && m.saved.includes(p) : m.picks.length >= 2;
        return <button type="button" key={p} aria-pressed={picked} className={`bld-chip${picked ? " on" : ""}`} disabled={disabled}
          onClick={() => onChange({ style: m.style, picks: picked ? m.picks.filter(n => n !== p) : [...m.picks, p] })}>{cantrip(p)}</button>;
      })}</div> : <p>{m.picks.map(cantrip).join(" · ")}</p>}
      {m.swap && m.changed && !m.problem && <p>{term(m.style ?? "")}{replaced && added ? `: ${cantrip(replaced)} → ${cantrip(added)}` : " · " + m.picks.map(cantrip).join(" · ")}</p>}
      {m.swap && m.changed && <button type="button" onClick={() => onChange({})}>{tr("Zurücksetzen", "Reset")}</button>}
    </div>}
    {m.problem && <p className="muted" role="status">{m.problem}</p>}
    {m.optional && m.changed && <button type="button" onClick={() => onChange({})}>{tr("Später wählen", "Choose later")}</button>}
  </section>;
}
