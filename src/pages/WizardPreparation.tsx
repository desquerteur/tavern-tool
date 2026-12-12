import { useState } from "react";
import type { Character } from "../lib/types";
import type { RulesEngine } from "../rules/types";
import { wizardPreparation } from "../rules/wizardPreparation";

interface Props {
  expected: Character;
  rules: RulesEngine;
  onClose: () => void;
  onSave: (picks: string[]) => Promise<void>;
}

export function WizardPreparation({ expected, rules, onClose, onSave }: Props) {
  const [{ book, level, limit, prepared, unsupported }] = useState(() => wizardPreparation(rules, expected));
  const [picks, setPicks] = useState(prepared);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const close = () => { if (!busy) onClose(); };
  const changed = picks.length !== prepared.length || picks.some(name => !prepared.includes(name));
  const canSave = !busy && changed && !unsupported.length && picks.length > 0 && picks.length <= limit;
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
        <h3 id="prep-title">Wizard · Zauber vorbereiten</h3>
        <button className="sh-x" aria-label="Schließen" autoFocus disabled={busy} onClick={close}>×</button>
      </div>
      <p className="muted">Nach einer langen Rast kannst du deine Auswahl ändern.
        {rules.id === "5e-2024" && level >= 5 && " Nach einer kurzen Rast darfst du einen Zauber tauschen."}
        {" "}Speichern löst keine Rast aus.</p>
      <strong aria-live="polite">Vorbereitet {picks.length}/{limit} · Wizard {level}</strong>
      {unsupported.length > 0
        ? <p role="alert">Nicht prüfbare Vorbereitung: {unsupported.join(", ")}. Zum Schutz deiner Auswahl bleibt sie unverändert.</p>
        : <div className="sh-prep-list">
          {book.map(({ name, grade, savant }) => {
            const active = picks.includes(name);
            return <button key={name} aria-label={name} aria-pressed={active} className={active ? "sh-toggle on" : "sh-toggle"}
              disabled={busy || (!active && picks.length >= limit)}
              onClick={() => setPicks(active ? picks.filter(s => s !== name) : [...picks, name])}>
              <span>{active && "✓ "}{name}</span><small>{savant && "Savant · "}Grad {grade}</small>
            </button>;
          })}
          {!book.length && <p>Keine passenden SRD-Zauber im Zauberbuch.</p>}
        </div>}
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={!canSave} onClick={() => void save()}>Auswahl speichern</button>
    </div>
  </div>;
}
