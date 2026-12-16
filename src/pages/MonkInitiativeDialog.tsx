import { monkGain, type monkInitiative, type MonkChoice } from "../rules/monkInitiative";

type Props = {
  pool: NonNullable<ReturnType<typeof monkInitiative>>;
  initiative?: number;
  busy: boolean;
  error: string;
  close: () => void;
  choose: (kind: MonkChoice["kind"]) => void;
};

export function MonkInitiativeDialog({ pool, initiative, busy, error, close, choose }: Props) {
  const perfect = pool.old ? "Perfect Self" : "Perfect Focus";
  const remaining = pool.level - pool.spent;
  const dismiss = () => { if (!busy) close(); };
  return (
    <div className="sh-sheet-backdrop" onClick={dismiss}>
      <div className="sh-sheet tall sh-inspiration" role="dialog" aria-label="Monk-Initiative" onClick={e => e.stopPropagation()}>
        <div className="sh-sheet-head">
          <h3>Initiative{initiative !== undefined && " · " + initiative}</h3>
          <button className="sh-x" aria-label="Schließen" disabled={busy} onClick={dismiss}>×</button>
        </div>
        <p>Monk {pool.level} · <strong>{remaining}/{pool.level} {pool.key}</strong></p>
        <p>Nur beim Initiativewurf. Pro Wurf höchstens eine Monk-Erholung wählen.</p>
        {error && <p role="alert" className="sh-error">{error} Bitte öffne die Auswahl erneut.</p>}
        <fieldset className="sh-channel" disabled={busy || !!error}>
          {!pool.old && <>
            <h4>Uncanny Metabolism</h4>
            <p>Alle verbrauchten Punkte zurück und 1d{pool.die} + {pool.level} HP heilen. Einmal pro langer Rast.</p>
            <div className="sh-slotpick">
              <button className="sh-patron" aria-label="Uncanny Metabolism" disabled={!pool.metabolism}
                onClick={() => choose("metabolism")}>
                <strong>{pool.used ? "Bereits eingesetzt" : !pool.spent ? "Keine Punkte verbraucht"
                  : monkGain(pool.spent, false) + " · Heilen"}</strong>
              </button>
            </div>
          </>}
          {(pool.old || pool.level >= 15) && <>
            <h4>{perfect}</h4>
            <p>{pool.old ? "Bei leerem Ki-Vorrat erhältst du vier Punkte zurück."
              : "Statt Uncanny Metabolism: Bei weniger als vier Punkten auf vier auffüllen."}</p>
            <div className="sh-slotpick">
              <button className="sh-patron" aria-label={perfect} disabled={!pool.perfect} onClick={() => choose("perfect")}>
                <strong>{pool.perfect ? monkGain(pool.perfect, pool.old) : pool.old ? "Noch Ki übrig" : "Mindestens vier Punkte übrig"}</strong>
              </button>
            </div>
          </>}
        </fieldset>
      </div>
    </div>
  );
}
