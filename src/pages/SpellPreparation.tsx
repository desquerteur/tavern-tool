import { getLocale, tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { spellName } from "../i18n/reference";
import { useMemo, useState } from "react";
import type { Character } from "../lib/types";
import type { RulesEngine } from "../rules/types";
import { wizardPreparation } from "../rules/wizardPreparation";
import { divinePreparation, type DivineClass } from "../rules/divinePreparation";

export type PreparationClass = "Wizard" | DivineClass;
interface Props {
  track: PreparationClass;
  expected: Character;
  rules: RulesEngine;
  onClose: () => void;
  onSave: (picks: string[]) => Promise<void>;
}

export function SpellPreparation({ track, expected, rules, onClose, onSave }: Props) {
  const locale = getLocale();
  const snapshot = useMemo(() =>
    track === "Wizard" ? wizardPreparation(rules, expected) : divinePreparation(rules, expected, track), [rules, expected, track, locale]);
  const { book, level, limit, prepared, unsupported } = snapshot;
  const fillOnly = "fillOnly" in snapshot && snapshot.fillOnly;
  const singleSwap = !fillOnly && "singleSwap" in snapshot && snapshot.singleSwap;
  const [query, setQuery] = useState("");
  const display = (name: string) => spellName(name, rules.id);
  const search = query.trim().toLowerCase();
  const shown = book.filter(s => display(s.name).toLowerCase().includes(search) || s.name.toLowerCase().includes(search));
  const [picks, setPicks] = useState(prepared);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const close = () => { if (!busy) onClose(); };
  const changed = picks.length !== prepared.length || picks.some(name => !prepared.includes(name));
  const removed = prepared.filter(name => !picks.includes(name)).length;
  const canSave = (!singleSwap || removed === 1) && !busy && changed && !unsupported.length && picks.length > 0 && picks.length <= limit && (track === "Wizard" || picks.length === limit);
  const save = async () => {
    if (!canSave) return;
    setBusy(true);
    try {
      await onSave(picks);
      onClose();
    } catch (e) {
      setBusy(false);
      setError((e as Error).message || tr("Speichern fehlgeschlagen.", "Could not save."));
    }
  };
  return <div className="sh-sheet-backdrop" onClick={close}>
    <div className="sh-sheet sh-prep" role="dialog" aria-modal="true" aria-labelledby="prep-title"
      onClick={e => e.stopPropagation()} onKeyDown={e => { if (e.key === "Escape") close(); }}>
      <div className="sh-sheet-head">
        <h3 id="prep-title">{term(track, rules.id)} · {tr("Zauber vorbereiten", "Prepare spells")}</h3>
        <button className="sh-x" aria-label={tr("Schließen", "Close")} autoFocus disabled={busy} onClick={close}>×</button>
      </div>
      <p className="muted">{fillOnly
        ? tr("Deine Klassenzauber zählen nicht mehr zum Limit. Ergänze die freien Plätze. Deine bisherige Auswahl bleibt erhalten.", "Your class spells no longer count toward the limit. Fill the remaining slots. Your current selections will be kept.")
        : singleSwap
        ? tr("Nach einer langen Rast kannst du einen vorbereiteten Zauber tauschen. Wähle zuerst den bisherigen Zauber ab.", "After a Long Rest you can replace one prepared spell. Deselect the old spell first.")
        : tr("Nach einer langen Rast kannst du deine Auswahl ändern.", "You can change your selection after a Long Rest.")}
        {track === "Wizard" && rules.id === "5e-2024" && level >= 5 && tr(" Nach einer kurzen Rast darfst du einen Zauber tauschen.", " You can replace one spell after a Short Rest.")}
        {" "}{tr("Speichern löst keine Rast aus.", "Saving does not trigger a rest.")}</p>
      <strong aria-live="polite">{tr("Vorbereitet", "Prepared")} {picks.length}/{limit} · {term(track, rules.id)} {level}</strong>
      {book.length > 10 && !unsupported.length && <input type="search" aria-label={tr("Zauber suchen", "Search spells")}
        placeholder={tr("Zauber suchen", "Search spells")} value={query} onChange={e => setQuery(e.target.value)} />}
      {unsupported.length > 0
        ? <p role="alert">{tr("Vorbereitung nicht überprüfbar:", "Unable to verify preparation:")} {unsupported.map(display).join(", ")}. {tr("Zum Schutz deiner Auswahl bleibt sie unverändert.", "Your selection has been left unchanged to protect it.")}</p>
        : <div className="sh-prep-list">
          {shown.map(entry => {
            const { name, grade } = entry;
            const savant = "savant" in entry && entry.savant === true;
            const active = picks.includes(name);
            return <button key={name} aria-label={display(name)} aria-pressed={active} className={active ? "sh-toggle on" : "sh-toggle"}
              disabled={busy || (!active && picks.length >= limit)
                || (active && prepared.includes(name) && (fillOnly || (singleSwap && removed > 0)))}
              onClick={() => { setPicks(active ? picks.filter(s => s !== name) : [...picks, name]); setQuery(""); }}>
              <span>{active && "✓ "}{display(name)}</span><small>{savant && term("Evocation Savant", rules.id) + " · "}{tr("Grad", "Level")} {grade}</small>
            </button>;
          })}
          {!shown.length && <p>{tr("Keine passenden SRD-Zauber.", "No matching SRD spells.")}</p>}
        </div>}
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={!canSave} onClick={() => void save()}>{tr("Auswahl speichern", "Save selection")}</button>
    </div>
  </div>;
}
