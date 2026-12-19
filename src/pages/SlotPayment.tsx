import { tr } from "../i18n/locale";
import { recallCost } from "../rules/featEligibility";
import { recallFace, type SlotConsequence } from "../lib/slotPayment";

/**
 * Manual spell slot payment (campaign automation area "slots" off): names the exact slot,
 * the spell and its Concentration consequence; nothing is written before "Spend slot".
 * With Boon of Spell Recall the player enters their own d4 instead of an app roll.
 */
export function SlotPaymentPanel({ spell, level, pact, free, total, consequence, recallLabel, recallInput, onRecallInput,
  busy, onConfirm, onCancel }: {
  spell: string; level: number; pact: boolean; free: number; total: number; consequence: SlotConsequence;
  /** Set when Boon of Spell Recall applies to this slot. */
  recallLabel?: string; recallInput: string; onRecallInput: (value: string) => void;
  busy: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  const slot = pact ? tr(`Paktplatz (Grad ${level})`, `Pact slot (level ${level})`) : tr(`Zauberplatz Grad ${level}`, `Level ${level} slot`);
  const face = recallLabel ? recallFace(recallInput) : undefined;
  const ready = !busy && free > 0 && (!recallLabel || face !== undefined);
  return (
    <div className="sh-slotpay" data-testid="slot-pay-panel" role="group" aria-label={tr("Zauberplatz ausgeben", "Spend spell slot")}>
      <p><strong>{spell}</strong> · {slot} · {free}/{total} {tr("frei", "available")}</p>
      {consequence.kind !== "none" && <p className="muted" data-testid="slot-pay-concentration">
        {consequence.kind === "replace"
          ? tr(`Konzentration auf ${consequence.ended} endet; Konzentration auf ${spell} beginnt.`,
            `Concentration on ${consequence.ended} ends; Concentration on ${spell} begins.`)
          : consequence.kind === "restart" ? tr(`Konzentration auf ${spell} beginnt neu.`, `Concentration on ${spell} restarts.`)
          : tr(`Konzentration auf ${spell} beginnt.`, `Concentration on ${spell} begins.`)}
      </p>}
      {recallLabel && <label className="sh-slotpay-recall">
        <span>{recallLabel}: {tr("dein eigener W4-Wurf (1–4)", "your own d4 roll (1–4)")}</span>
        <input type="number" inputMode="numeric" min={1} max={4} step={1} data-testid="slot-pay-recall" value={recallInput}
          disabled={busy} onChange={e => onRecallInput(e.target.value)} />
        <small className="muted" aria-live="polite">{face === undefined
          ? tr("Gib das Ergebnis deines W4 ein.", "Enter the result of your d4.")
          : recallCost(level, face) ? tr(`W4 ${face}: Der Platz wird verbraucht.`, `d4 ${face}: The slot is expended.`)
          : tr(`W4 ${face} entspricht dem Grad: Der Platz wird nicht verbraucht.`, `d4 ${face} matches the slot level: The slot isn’t expended.`)}</small>
      </label>}
      {!recallLabel && <p className="muted">{pact ? tr(`Dabei wird 1 Paktplatz (Grad ${level}) verbraucht.`, `This expends 1 Pact slot (level ${level}).`)
        : tr(`Dabei wird 1 Zauberplatz des ${level}. Grades verbraucht.`, `This expends 1 level ${level} spell slot.`)}</p>}
      <div className="sh-slotpay-actions">
        <button type="button" data-testid="slot-pay-cancel" disabled={busy} onClick={onCancel}>{tr("Abbrechen", "Cancel")}</button>
        <button type="button" className="primary" data-testid="slot-pay-confirm" disabled={!ready} onClick={onConfirm}>{tr("Platz ausgeben", "Spend slot")}</button>
      </div>
    </div>
  );
}
