import { useEffect, useRef, useState } from "react";
import { breathSave, breathShape, dragonName, type BreathShape } from "../i18n/dragonborn";
import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { BREATH_KEY, type breathWeapon } from "../rules/dragonborn";

type Pool = NonNullable<ReturnType<typeof breathWeapon>>;

export default function BreathDialog({ pool, busy, error, close, onRoll }: {
  pool: Pool;
  busy: boolean;
  error: string;
  close: () => void;
  onRoll: (shape: BreathShape) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [picked, setPicked] = useState<BreathShape>();
  const shape = pool.shape ?? picked;
  const edition = pool.old ? "5e-2014" : "5e-2024";
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);

  return <dialog ref={dialog} className="sh-sheet tall sh-inspiration sh-breath" aria-label={term(BREATH_KEY, edition)}
    onCancel={e => { e.preventDefault(); if (!busy) close(); }}
    onClick={e => {
      if (busy || e.target !== e.currentTarget) return;
      const r = e.currentTarget.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
    }}>
    <div className="sh-sheet-head"><h3>{term(BREATH_KEY, edition)} · {dragonName(pool.choice.id)}</h3></div>
    <p>{pool.old ? tr("Aktion", "Action") : tr("Ersetzt einen Angriff deiner Angriffsaktion in deinem Zug.", "Replaces one attack of the Attack action on your turn.")}</p>
    {pool.shape ? <p><strong>{breathShape(pool.shape)}</strong></p> : (
      <fieldset disabled={busy || !!error}>
        <legend>{tr("Bereich wählen", "Choose an area")}</legend>
        {(["cone", "line"] as const).map(value => (
          <label key={value} className="sh-hp-critical">
            <input type="radio" name="breath-shape" value={value} checked={picked === value} onChange={() => setPicked(value)} />
            {breathShape(value)}
          </label>
        ))}
      </fieldset>
    )}
    <p><strong>{pool.expression} {term(pool.choice.type, edition)}</strong> · {breathSave(pool.save, pool.dc)}</p>
    <p>{tr("Jede Kreatur im Bereich würfelt selbst. Bei Erfolg erleidet sie halben Schaden. Trage den Schaden am Ziel ein.",
      "Each creature in the area makes its own save, taking half damage on success. Apply damage to each target manually.")}</p>
    <p className="muted">{tr("Übrig: ", "Remaining: ")}{pool.max - pool.used}/{pool.max} · {pool.old
      ? tr("Erholung nach kurzer oder langer Rast", "Restored after a short or long rest")
      : tr("Erholung nach langer Rast", "Restored after a long rest")}</p>
    {error && <p className="sh-error" role="alert">{error}</p>}
    <div className="sh-sheet-btns">
      <button disabled={busy} onClick={close}>{tr("Abbrechen", "Cancel")}</button>
      <button className="primary" disabled={!shape || busy || !!error} onClick={() => shape && onRoll(shape)}>
        {tr("Schaden würfeln", "Roll damage")}
      </button>
    </div>
  </dialog>;
}
