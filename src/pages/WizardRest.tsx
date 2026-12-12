import { useState } from "react";
import type { Character } from "../lib/types";
import { wizardRestChoices } from "../rules/wizardRest";

interface Props {
  expected: Character;
  description: string;
  mayRest: boolean;
  onClose: () => void;
  onSave: (from: string, to: string) => Promise<void>;
  alternative?: { label: string; open: () => void };
}

export function WizardRest({ expected, description, mayRest, onClose, onSave, alternative }: Props) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const choices = wizardRestChoices(expected);
  if (!choices) return null;
  const close = () => { if (!busy) onClose(); };
  const submit = async () => {
    if (busy || !mayRest || (from && !to)) return;
    setBusy(true);
    setError("");
    try {
      await onSave(from, to);
      onClose();
    } catch (e) {
      setError((e as Error).message || "Speichern fehlgeschlagen.");
      setBusy(false);
    }
  };
  return <div className="sh-sheet-backdrop" onClick={close}>
    <div className="sh-sheet sh-wizard-rest" role="dialog" aria-modal="true" aria-labelledby="wizard-rest-title"
      onClick={e => e.stopPropagation()} onKeyDown={e => { if (e.key === "Escape") close(); }}>
      <div className="sh-sheet-head">
        <h3 id="wizard-rest-title">Lange Rast · Wizard</h3>
        <button className="sh-x" aria-label="Schließen" autoFocus disabled={busy} onClick={close}>×</button>
      </div>
      <p className="muted">{description}</p>
      <label>Cantrip ersetzen
        <select aria-label="Cantrip ersetzen" disabled={busy || !mayRest} value={from}
          onChange={e => { setFrom(e.target.value); setTo(""); }}>
          <option value="">Alle behalten</option>
          {choices.known.map(name => <option key={name}>{name}</option>)}
        </select>
      </label>
      {from && <label>Neuer Wizard-Cantrip
        <select aria-label="Neuer Wizard-Cantrip" disabled={busy || !mayRest} value={to} onChange={e => setTo(e.target.value)}>
          <option value="">Bitte wählen</option>
          {choices.available.map(name => <option key={name}>{name}</option>)}
        </select>
      </label>}
      {alternative && <button disabled={busy || !mayRest} onClick={() => { onClose(); alternative.open(); }}>
        Stattdessen: {alternative.label}
      </button>}
      {(!mayRest || error) && <p role="alert">{!mayRest ? "Rasten löst der Spielleiter aus." : error}</p>}
      <button className="primary" disabled={busy || !mayRest || (!!from && !to)} onClick={() => void submit()}>
        Lange Rast abschließen
      </button>
    </div>
  </div>;
}
