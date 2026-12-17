import { tr } from "../i18n/locale";
import { spellName } from "../i18n/reference";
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
      setError((e as Error).message || tr("Speichern fehlgeschlagen.", "Could not save."));
      setBusy(false);
    }
  };
  return <div className="sh-sheet-backdrop" onClick={close}>
    <div className="sh-sheet sh-wizard-rest" role="dialog" aria-modal="true" aria-labelledby="wizard-rest-title"
      onClick={e => e.stopPropagation()} onKeyDown={e => { if (e.key === "Escape") close(); }}>
      <div className="sh-sheet-head">
        <h3 id="wizard-rest-title">{tr("Lange Rast · Magier", "Long Rest · Wizard")}</h3>
        <button className="sh-x" aria-label={tr("Schließen", "Close")} autoFocus disabled={busy} onClick={close}>×</button>
      </div>
      <p className="muted">{description}</p>
      <label>{tr("Zaubertrick ersetzen", "Replace cantrip")}
        <select aria-label={tr("Zaubertrick ersetzen", "Replace cantrip")} disabled={busy || !mayRest} value={from}
          onChange={e => { setFrom(e.target.value); setTo(""); }}>
          <option value="">{tr("Alle behalten", "Keep all")}</option>
          {choices.known.map(name => <option key={name} value={name}>{spellName(name, "5e-2024")}</option>)}
        </select>
      </label>
      {from && <label>{tr("Neuer Magier-Zaubertrick", "New wizard cantrip")}
        <select aria-label={tr("Neuer Magier-Zaubertrick", "New wizard cantrip")} disabled={busy || !mayRest} value={to} onChange={e => setTo(e.target.value)}>
          <option value="">{tr("Bitte wählen", "Select one")}</option>
          {choices.available.map(name => <option key={name} value={name}>{spellName(name, "5e-2024")}</option>)}
        </select>
      </label>}
      {alternative && <button disabled={busy || !mayRest} onClick={() => { onClose(); alternative.open(); }}>
        {tr("Stattdessen:", "Instead:")} {alternative.label}
      </button>}
      {(!mayRest || error) && <p role="alert">{!mayRest ? tr("Die Spielleitung löst Rasten aus.", "The DM starts rests.") : error}</p>}
      <button className="primary" disabled={busy || !mayRest || (!!from && !to)} onClick={() => void submit()}>
        {tr("Lange Rast abschließen", "Finish Long Rest")}
      </button>
    </div>
  </div>;
}
