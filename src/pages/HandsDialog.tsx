import { useState } from "react";
import { handsCost, type HandsChoice, type layOnHands } from "../rules/layOnHands";

type Props = {
  pool: NonNullable<ReturnType<typeof layOnHands>>;
  busy: boolean;
  error: string;
  close: () => void;
  confirm: (choice: HandsChoice) => void;
};

export function HandsDialog({ pool, busy, error, close, confirm: applyChoice }: Props) {
  const [self, setSelf] = useState(false);
  const [amount, setAmount] = useState("");
  const [diseases, setDiseases] = useState("");
  const [poisons, setPoisons] = useState("");
  const [conditions, setConditions] = useState<string[]>([]);
  const choice = { self, heal: Number(amount), diseases: Number(diseases), poisons: Number(poisons), conditions };
  const remaining = pool.max - pool.used;
  const cost = handsCost(pool, choice);
  const cures = conditions.length + choice.diseases + choice.poisons;
  const invalid = pool.old && cures && choice.heal ? "Wähle entweder TP oder die Behandlung von Krankheiten und Giften."
    : self && choice.heal > pool.missing ? "Dir fehlen nur " + pool.missing + " TP."
    : choice.heal + 5 * cures > remaining ? "Nicht genug Punkte im Heilvorrat."
    : !cost && (amount || diseases || poisons || cures) ? "Gib ganze, nicht negative Werte ein und wähle mindestens einen Punkt." : "";
  const numberField = (name: string, value: string, set: (n: string) => void, max: number) => (
    <label className="sh-hands-number">{name}
      <input type="number" inputMode="numeric" min={0} step={1} max={max} placeholder="0"
        value={value} onChange={e => set(e.currentTarget.value)} />
    </label>
  );
  return (
    <div className="sh-sheet-backdrop" onClick={() => { if (!busy) close(); }}>
      <div className="sh-sheet tall sh-hands" role="dialog" aria-label="Lay on Hands" onClick={e => e.stopPropagation()}>
        <div className="sh-sheet-head"><h3>Lay on Hands</h3>
          <button className="sh-x" aria-label="Schließen" disabled={busy} onClick={close}>×</button>
        </div>
        <p>Paladin {pool.level} · {pool.old ? "Aktion" : "Bonusaktion"} · Berührung</p>
        <fieldset className="sh-channel" disabled={busy} aria-label="Heilung und Behandlung">
          <div className="sh-hands-grid">
            <label><input type="radio" name="hands-target" checked={!self} onChange={() => setSelf(false)} />Anderes Wesen</label>
            <label><input type="radio" name="hands-target" checked={self} onChange={() => setSelf(true)} />Ich selbst</label>
          </div>
          {numberField("Heilung in TP", amount, setAmount, self ? Math.min(pool.missing, remaining) : remaining)}
          <p className="muted">{self ? "Dir fehlen " + pool.missing + " TP. Heilung wird direkt eingetragen." : "Die TP am Ziel selbst eintragen."}</p>
          {pool.old ? <>
            <h4>Statt Heilung · je 5 Punkte</h4>
            {numberField("Krankheiten", diseases, setDiseases, Math.floor(remaining / 5))}
            {numberField("Gifte", poisons, setPoisons, Math.floor(remaining / 5))}
            <p>Wirkt nicht auf Untote oder Konstrukte.</p>
          </> : <>
            <h4>Zustände entfernen · je 5 Punkte</h4>
            {pool.level >= 14 && <p className="muted">Restoring Touch ist verfügbar.</p>}
            <div className="sh-hands-grid">
              {pool.conditions.map(name => <label key={name}>
                <input type="checkbox" checked={conditions.includes(name)}
                  onChange={e => setConditions(e.target.checked ? [...conditions, name] : conditions.filter(n => n !== name))} />
                {name}
              </label>)}
            </div>
          </>}
          <p className="muted">Entfernte {pool.old ? "Krankheiten und Gifte" : "Zustände"} selbst austragen.</p>
        </fieldset>
        <strong aria-live="polite">Heilvorrat: {remaining}/{pool.max}{cost ? " → " + (remaining - cost) + " übrig" : ""}</strong>
        {(error || invalid) && <p className="sh-error" role="alert">{error ? error + " Schließe Lay on Hands und öffne es erneut." : invalid}</p>}
        <button className="sh-heal" disabled={busy || !!error || !cost || !!invalid} onClick={() => applyChoice(choice)}>Bestätigen</button>
      </div>
    </div>
  );
}
