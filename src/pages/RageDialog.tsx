import type { barbarianRage, RageChoice } from "../rules/barbarianRage";

type Props = {
  pool: NonNullable<ReturnType<typeof barbarianRage>>;
  choice: RageChoice;
  concentration?: string;
  initiative?: number;
  busy: boolean;
  error: string;
  close: () => void;
  confirm: () => void;
};

function duration(legacy: boolean, persistent: boolean) {
  if (legacy) return persistent
    ? "Bis zu 1 Minute. Endet bei Bewusstlosigkeit oder wenn du sie per Bonusaktion beendest."
    : "Bis zu 1 Minute. Endet bei Bewusstlosigkeit oder am Zugende, falls du seit deinem letzten Zug weder einen Gegner angegriffen noch Schaden genommen hast. Per Bonusaktion beendbar.";
  return persistent
    ? "10 Minuten ohne Verlängerung. Endet bei Bewusstlosigkeit oder wenn du schwere Rüstung anlegst."
    : "Bis Ende deines nächsten Zugs. Mit Angriffswurf gegen einen Gegner, erzwungenem Rettungswurf eines Gegners oder Bonusaktion jeweils um eine Runde verlängern (max. 10 Minuten). Endet bei Incapacitated oder schwerer Rüstung.";
}

export function RageDialog({ pool, choice, concentration, initiative, busy, error, close, confirm }: Props) {
  const recover = choice === "recover";
  const title = recover ? "Persistent Rage" : "Rage";
  const dismiss = () => { if (!busy) close(); };
  return (
    <div className="sh-sheet-backdrop" onClick={dismiss}>
      <div className="sh-sheet tall sh-inspiration" role="dialog" aria-label={title} onClick={e => e.stopPropagation()}>
        <div className="sh-sheet-head">
          <h3>{title}</h3>
          <button className="sh-x" aria-label="Schließen" disabled={busy} onClick={dismiss}>×</button>
        </div>
        {recover ? <>
          <p>Nur beim Initiativewurf{initiative !== undefined && " (" + initiative + ")"} · einmal pro langer Rast.</p>
          <p>Rage: <strong>{pool.max - pool.spent}/{pool.max} → {pool.max}/{pool.max}</strong></p>
        </> : <>
          <p>Bonusaktion · Barbarian {pool.level} · {pool.unlimited ? "unbegrenzt"
            : `${pool.max - pool.spent} → ${pool.max - pool.spent - 1} Nutzungen`}</p>
          {concentration && <p><strong>Beendet deine Konzentration auf {concentration}.</strong></p>}
          <p>Während Rage kannst du nicht zaubern oder dich auf Zauber konzentrieren.</p>
          {pool.heavy ? <p><strong>Schwere Rüstung: keine Rage-Vorteile.</strong></p> : <>
            <p><strong>+{pool.damage} Schaden</strong> {pool.legacy ? "bei Nahkampf-Waffenangriffen mit STR"
              : "bei Waffenangriffen oder Unarmed Strikes mit STR"}. Vorteil auf STR-Proben und STR-Rettungswürfe.
              Resistenz gegen Wucht-, Stich- und Hiebschaden.</p>
            {!pool.legacy && pool.level >= 7 && <p>Instinctive Pounce: Beim Start bis zur halben Bewegungsrate bewegen.</p>}
          </>}
          <p>{duration(pool.legacy, pool.level >= 15)}</p>
          <p>Dauer und Effekte am Tisch anwenden.</p>
        </>}
        {error && <p role="alert" className="sh-error">{error}</p>}
        <div className="sh-slotpick">
          <button className="primary sh-patron" disabled={busy || !!error} onClick={confirm}>
            {recover ? "Alle Nutzungen zurückgewinnen" : "Rage beginnen"}
          </button>
          <button className="sh-patron" disabled={busy} onClick={dismiss}>Abbrechen</button>
        </div>
      </div>
    </div>
  );
}
