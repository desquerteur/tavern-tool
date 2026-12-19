import { useState } from "react";
import { tr } from "../i18n/locale";
import type { PrivateSpell } from "../lib/privateSpells";

interface Props {
  name: string;
  initial?: PrivateSpell;
  onSave: (entry: PrivateSpell) => Promise<void>;
  onClose: () => void;
}

/** Only the two casting facts are editable. The name belongs to the spell list. */
export function PrivateSpellEditor({ name, initial, onSave, onClose }: Props) {
  const [level, setLevel] = useState(initial?.level.toString() ?? "");
  const [concentration, setConcentration] = useState(initial?.concentration ?? false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const close = () => { if (!busy) onClose(); };
  const save = async () => {
    if (busy || !level) return;
    setBusy(true);
    try {
      await onSave({ name, level: Number(level), concentration });
      onClose();
    } catch (e) {
      setBusy(false);
      setError((e as Error).message || tr("Speichern fehlgeschlagen.", "Could not save."));
    }
  };
  return <div className="sh-sheet-backdrop" onClick={close}>
    <div className="sh-sheet tall" role="dialog" aria-modal="true" aria-labelledby="private-spell-title"
      onClick={e => e.stopPropagation()} onKeyDown={e => { if (e.key === "Escape") close(); }}>
      <div className="sh-sheet-head">
        <h3 id="private-spell-title">{name}</h3>
        <button className="sh-x" aria-label={tr("Schließen", "Close")} disabled={busy} onClick={close}>×</button>
      </div>
      <p className="muted">{tr("Nur für diesen Solo-Charakter. Schaden und weitere Effekte am Tisch klären.",
        "Only for this solo character. Resolve damage and other effects at the table.")}</p>
      <label className="sh-temp-edit">{tr("Zaubergrad", "Spell level")}
        <select autoFocus required value={level} data-testid="private-spell-level" disabled={busy} onChange={e => setLevel(e.target.value)}>
          <option value="" disabled>{tr("Grad wählen", "Choose a level")}</option>
          <option value="0">{tr("Zaubertrick", "Cantrip")}</option>
          {Array.from({ length: 9 }, (_, i) => <option key={i} value={i + 1}>{tr("Grad", "Level")} {i + 1}</option>)}
        </select>
      </label>
      <div className="sh-focus-check">
        <label><input type="checkbox" data-testid="private-spell-concentration" checked={concentration}
          disabled={busy} onChange={e => setConcentration(e.target.checked)} /> {tr("Konzentration", "Concentration")}</label>
      </div>
      {error && <p className="sh-error" role="alert">{error}</p>}
      <button className="primary" data-testid="private-spell-save" disabled={busy || !level}
        onClick={() => void save()}>{tr("Speichern", "Save")}</button>
    </div>
  </div>;
}
