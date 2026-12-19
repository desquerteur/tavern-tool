import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { useState } from "react";
import { handsCost, type HandsChoice, type layOnHands } from "../rules/layOnHands";
import { readCopy } from "../i18n/sheetNotices";
import { handsManualNote, handsSelfBlock } from "./healingControls";

type Props = {
  pool: NonNullable<ReturnType<typeof layOnHands>>;
  busy: boolean;
  error: string;
  /** Campaign "healing" area: off spends points for self healing but leaves HP to the player. */
  autoHeal: boolean;
  /** The campaign policy is known; until then self healing can't be confirmed. */
  loaded: boolean;
  /** Why the previous choice was dropped (stale healing mode); does not block a new choice. */
  notice: string;
  close: () => void;
  confirm: (choice: HandsChoice) => void;
};

export function HandsDialog({ pool, busy, error, autoHeal, loaded, notice, close, confirm: applyChoice }: Props) {
  const [self, setSelf] = useState(false);
  const [amount, setAmount] = useState("");
  const [diseases, setDiseases] = useState("");
  const [poisons, setPoisons] = useState("");
  const [conditions, setConditions] = useState<string[]>([]);
  const choice = { self, heal: Number(amount), diseases: Number(diseases), poisons: Number(poisons), conditions };
  const remaining = pool.max - pool.used;
  const cost = handsCost(pool, choice);
  const cures = conditions.length + choice.diseases + choice.poisons;
  const invalid = pool.old && cures && choice.heal ? tr("Wähle entweder TP oder die Behandlung von Krankheiten und Giften.", "Choose either HP restoration or treatment of diseases and poisons.")
    : self && choice.heal > pool.missing ? tr(`Dir fehlen nur ${pool.missing} TP.`, `You’re only missing ${pool.missing} HP.`)
    : choice.heal + 5 * cures > remaining ? tr("Nicht genug Punkte im Heilvorrat.", "Not enough points in your healing pool.")
    : !cost && (amount || diseases || poisons || cures) ? tr("Gib ganze, nicht negative Werte ein und wähle mindestens einen Punkt.", "Enter nonnegative whole numbers and spend at least one point.")
    : handsSelfBlock(choice, loaded);
  const numberField = (name: string, value: string, set: (n: string) => void, max: number) => (
    <label className="sh-hands-number">{name}
      <input type="number" inputMode="numeric" min={0} step={1} max={max} placeholder="0"
        value={value} onChange={e => set(e.currentTarget.value)} />
    </label>
  );
  return (
    <div className="sh-sheet-backdrop" onClick={() => { if (!busy) close(); }}>
      <div className="sh-sheet tall sh-hands" role="dialog" aria-label={term("Lay on Hands")} data-healing={autoHeal ? "auto" : "manual"}
        onClick={e => e.stopPropagation()}>
        <div className="sh-sheet-head"><h3>{term("Lay on Hands")}</h3>
          <button className="sh-x" aria-label={tr("Schließen", "Close")} disabled={busy} onClick={close}>×</button>
        </div>
        <p>{term("Paladin")} {pool.level} · {pool.old ? tr("Aktion", "Action") : tr("Bonusaktion", "Bonus Action")} · {tr("Berührung", "Touch")}</p>
        <fieldset className="sh-channel" disabled={busy} aria-label={tr("Heilung und Behandlung", "Healing and treatment")}>
          <div className="sh-hands-grid">
            <label><input type="radio" name="hands-target" checked={!self} onChange={() => setSelf(false)} />{tr("Anderes Wesen", "Another creature")}</label>
            <label><input type="radio" name="hands-target" checked={self} onChange={() => setSelf(true)} />{tr("Ich selbst", "Myself")}</label>
          </div>
          {numberField(tr("Heilung in TP", "HP to restore"), amount, setAmount, self ? Math.min(pool.missing, remaining) : remaining)}
          <p className="muted">{!self ? tr("Die TP am Ziel selbst eintragen.", "Update the target’s HP manually.")
            : autoHeal ? tr(`Dir fehlen ${pool.missing} TP. Heilung wird direkt eingetragen.`, `You’re missing ${pool.missing} HP. Healing applies automatically.`)
            : tr(`Dir fehlen ${pool.missing} TP.`, `You’re missing ${pool.missing} HP.`)}</p>
          {self && loaded && !autoHeal && <p className="muted" data-testid="healing-manual-note">{readCopy(handsManualNote())}</p>}
          {pool.old ? <>
            <h4>{tr("Statt Heilung · je 5 Punkte", "Instead of healing · 5 points each")}</h4>
            {numberField(tr("Krankheiten", "Diseases"), diseases, setDiseases, Math.floor(remaining / 5))}
            {numberField(tr("Gifte", "Poisons"), poisons, setPoisons, Math.floor(remaining / 5))}
            <p>{tr("Wirkt nicht auf Untote oder Konstrukte.", "Has no effect on Undead or Constructs.")}</p>
          </> : <>
            <h4>{tr("Zustände entfernen · je 5 Punkte", "Remove conditions · 5 points each")}</h4>
            {pool.level >= 14 && <p className="muted">{tr("Erquickende Berührung ist verfügbar.", "Restoring Touch is available.")}</p>}
            <div className="sh-hands-grid">
              {pool.conditions.map(name => <label key={name}>
                <input type="checkbox" checked={conditions.includes(name)}
                  onChange={e => setConditions(e.target.checked ? [...conditions, name] : conditions.filter(n => n !== name))} />
                {term(name)}
              </label>)}
            </div>
          </>}
          <p className="muted">{pool.old ? tr("Geheilte Krankheiten und neutralisierte Gifte selbst austragen.", "Remove cured diseases and neutralized poisons manually.")
            : tr("Entfernte Zustände selbst austragen.", "Remove cured conditions manually.")}</p>
        </fieldset>
        <strong aria-live="polite">{tr("Heilvorrat:", "Healing pool:")} {remaining}/{pool.max}{cost ? tr(` → ${remaining - cost} übrig`, ` → ${remaining - cost} left`) : ""}</strong>
        {notice && !error && <p className="sh-error" role="status">{notice}</p>}
        {(error || invalid) && <p className="sh-error" role="alert">{error ? error + tr(" Schließe Handauflegen und öffne es erneut.", " Close and reopen Lay on Hands.") : invalid}</p>}
        <button className="sh-heal" disabled={busy || !!error || !cost || !!invalid} onClick={() => applyChoice(choice)}>{tr("Bestätigen", "Confirm")}</button>
      </div>
    </div>
  );
}
