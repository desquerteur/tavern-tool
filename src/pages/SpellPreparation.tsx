import { useState } from "react";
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
  const [snapshot] = useState(() =>
    track === "Wizard" ? wizardPreparation(rules, expected) : divinePreparation(rules, expected, track));
  const { book, level, limit, prepared, unsupported } = snapshot;
  const fillOnly = "fillOnly" in snapshot && snapshot.fillOnly;
  const singleSwap = !fillOnly && "singleSwap" in snapshot && snapshot.singleSwap;
  const [query, setQuery] = useState("");
  const shown = book.filter(s => s.name.toLowerCase().includes(query.trim().toLowerCase()));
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
      setError((e as Error).message || "Speichern fehlgeschlagen.");
    }
  };
  return <div className="sh-sheet-backdrop" onClick={close}>
    <div className="sh-sheet sh-prep" role="dialog" aria-modal="true" aria-labelledby="prep-title"
      onClick={e => e.stopPropagation()} onKeyDown={e => { if (e.key === "Escape") close(); }}>
      <div className="sh-sheet-head">
        <h3 id="prep-title">{track} · Zauber vorbereiten</h3>
        <button className="sh-x" aria-label="Schließen" autoFocus disabled={busy} onClick={close}>×</button>
      </div>
      <p className="muted">{fillOnly
        ? "Deine Klassenzauber zählen nicht mehr zum Limit. Ergänze die freien Plätze. Deine bisherige Auswahl bleibt erhalten."
        : singleSwap
        ? "Nach einer langen Rast kannst du einen vorbereiteten Zauber tauschen. Wähle zuerst den bisherigen Zauber ab."
        : "Nach einer langen Rast kannst du deine Auswahl ändern."}
        {track === "Wizard" && rules.id === "5e-2024" && level >= 5 && " Nach einer kurzen Rast darfst du einen Zauber tauschen."}
        {" "}Speichern löst keine Rast aus.</p>
      <strong aria-live="polite">Vorbereitet {picks.length}/{limit} · {track} {level}</strong>
      {book.length > 10 && !unsupported.length && <input type="search" aria-label="Zauber suchen"
        placeholder="Zauber suchen" value={query} onChange={e => setQuery(e.target.value)} />}
      {unsupported.length > 0
        ? <p role="alert">Nicht prüfbare Vorbereitung: {unsupported.join(", ")}. Zum Schutz deiner Auswahl bleibt sie unverändert.</p>
        : <div className="sh-prep-list">
          {shown.map(entry => {
            const { name, grade } = entry;
            const savant = "savant" in entry && entry.savant === true;
            const active = picks.includes(name);
            return <button key={name} aria-label={name} aria-pressed={active} className={active ? "sh-toggle on" : "sh-toggle"}
              disabled={busy || (!active && picks.length >= limit)
                || (active && prepared.includes(name) && (fillOnly || (singleSwap && removed > 0)))}
              onClick={() => { setPicks(active ? picks.filter(s => s !== name) : [...picks, name]); setQuery(""); }}>
              <span>{active && "✓ "}{name}</span><small>{savant && "Savant · "}Grad {grade}</small>
            </button>;
          })}
          {!shown.length && <p>Keine passenden SRD-Zauber.</p>}
        </div>}
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={!canSave} onClick={() => void save()}>Auswahl speichern</button>
    </div>
  </div>;
}
