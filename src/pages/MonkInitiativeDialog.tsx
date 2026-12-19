import { tr } from "../i18n/locale";
import { readCopy } from "../i18n/sheetNotices";
import { term } from "../i18n/terms";
import { monkGain, type monkInitiative, type MonkChoice } from "../rules/monkInitiative";
import { metabolismBlock, metabolismButtonText, metabolismManualNote } from "./healingControls";

type Props = {
  pool: NonNullable<ReturnType<typeof monkInitiative>>;
  initiative?: number;
  busy: boolean;
  error: string;
  /** Campaign "healing" area: off restores Focus with Uncanny Metabolism but leaves HP to the player. */
  autoHeal: boolean;
  /** The campaign policy is known; until then Uncanny Metabolism can't be confirmed. */
  loaded: boolean;
  /** Why the previous choice was dropped (stale healing mode); does not block a new choice. */
  stale?: string;
  close: () => void;
  choose: (kind: MonkChoice["kind"]) => void;
};

export function MonkInitiativeDialog({ pool, initiative, busy, error, autoHeal, loaded, stale, close, choose }: Props) {
  const perfect = term(pool.old ? "Perfect Self" : "Perfect Focus");
  const remaining = pool.level - pool.spent;
  const dismiss = () => { if (!busy) close(); };
  const blocked = metabolismBlock(loaded);
  return (
    <div className="sh-sheet-backdrop" onClick={dismiss}>
      <div className="sh-sheet tall sh-inspiration" role="dialog" aria-label={tr("Initiative des Mönchs", "Monk initiative")} onClick={e => e.stopPropagation()}>
        <div className="sh-sheet-head">
          <h3>{tr("Initiative", "Initiative")}{initiative !== undefined && " · " + initiative}</h3>
          <button className="sh-x" aria-label={tr("Schließen", "Close")} disabled={busy} onClick={dismiss}>×</button>
        </div>
        <p>{term("Monk")} {pool.level} · <strong>{remaining}/{pool.level} {term(pool.key)}</strong></p>
        <p>{tr("Nur beim Initiativewurf. Wähle pro Wurf höchstens eine Erholung für den Mönch.", "Only when rolling Initiative. Choose at most one Monk recovery option per roll.")}</p>
        {stale && <p role="status" className="sh-error">{stale}</p>}
        {error && <p role="alert" className="sh-error">{error} {tr("Bitte öffne die Auswahl erneut.", "Please reopen the selection.")}</p>}
        <fieldset className="sh-channel" disabled={busy || !!error}>
          {!pool.old && <>
            <h4>{term("Uncanny Metabolism")}</h4>
            <p>{tr(`Alle verbrauchten Punkte zurückgewinnen und 1W${pool.die} + ${pool.level} TP heilen. Einmal pro langer Rast.`,
              `Regain all spent points and heal 1d${pool.die} + ${pool.level} HP. Once per Long Rest.`)}</p>
            {pool.metabolism && blocked && <p role="status" className="muted">{blocked}</p>}
            {pool.metabolism && loaded && !autoHeal && <p className="muted" data-testid="metabolism-manual-note">{readCopy(metabolismManualNote(pool.die, pool.level))}</p>}
            <div className="sh-slotpick">
              <button className="sh-patron" aria-label={term("Uncanny Metabolism")} data-healing={autoHeal ? "auto" : "manual"}
                disabled={!pool.metabolism || !loaded} onClick={() => choose("metabolism")}>
                <strong>{pool.used ? tr("Bereits eingesetzt", "Already used") : !pool.spent ? tr("Keine Punkte verbraucht", "No points spent")
                  : metabolismButtonText(pool.spent, autoHeal)}</strong>
              </button>
            </div>
          </>}
          {(pool.old || pool.level >= 15) && <>
            <h4>{perfect}</h4>
            <p>{pool.old ? tr("Bei leerem Ki-Vorrat erhältst du vier Punkte zurück.", "If you have no Ki Points left, regain four.")
              : tr("Statt Unglaublicher Stoffwechsel: Bei weniger als vier Punkten auf vier auffüllen.", "Instead of Uncanny Metabolism: if you have fewer than four points, recover up to four total.")}</p>
            <div className="sh-slotpick">
              <button className="sh-patron" aria-label={perfect} disabled={!pool.perfect} onClick={() => choose("perfect")}>
                <strong>{pool.perfect ? monkGain(pool.perfect, pool.old) : pool.old ? tr("Noch Ki übrig", "Ki remaining") : tr("Mindestens vier Punkte übrig", "At least four points left")}</strong>
              </button>
            </div>
          </>}
        </fieldset>
      </div>
    </div>
  );
}
