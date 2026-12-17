import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { spellName } from "../i18n/reference";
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
    ? tr("Bis zu 1 Minute. Endet bei Bewusstlosigkeit oder wenn du den Kampfrausch per Bonusaktion beendest.", "Up to 1 minute. Ends if you fall unconscious or end it as a Bonus Action.")
    : tr("Bis zu 1 Minute. Endet bei Bewusstlosigkeit oder am Zugende, falls du seit deinem letzten Zug weder einen Gegner angegriffen noch Schaden genommen hast. Per Bonusaktion beendbar.", "Up to 1 minute. Ends if you fall unconscious or end your turn without attacking a hostile creature or taking damage since your last turn. You can end it as a Bonus Action.");
  return persistent
    ? tr("10 Minuten ohne Verlängerung. Endet bei Bewusstlosigkeit oder wenn du schwere Rüstung anlegst.", "10 minutes without extensions. Ends if you fall unconscious or don heavy armor.")
    : tr("Bis Ende deines nächsten Zugs. Mit Angriffswurf gegen einen Gegner, erzwungenem Rettungswurf eines Gegners oder Bonusaktion jeweils um eine Runde verlängern (max. 10 Minuten). Endet, wenn du kampfunfähig wirst oder schwere Rüstung anlegst.", "Until the end of your next turn. Extend by one round at a time (up to 10 minutes) by making an attack roll against an enemy, forcing an enemy to make a saving throw or using a Bonus Action. Ends if you become Incapacitated or don heavy armor.");
}

export function RageDialog({ pool, choice, concentration, initiative, busy, error, close, confirm }: Props) {
  const recover = choice === "recover";
  const title = term(recover ? "Persistent Rage" : "Rage");
  const dismiss = () => { if (!busy) close(); };
  return (
    <div className="sh-sheet-backdrop" onClick={dismiss}>
      <div className="sh-sheet tall sh-inspiration" role="dialog" aria-label={title} onClick={e => e.stopPropagation()}>
        <div className="sh-sheet-head">
          <h3>{title}</h3>
          <button className="sh-x" aria-label={tr("Schließen", "Close")} disabled={busy} onClick={dismiss}>×</button>
        </div>
        {recover ? <>
          <p>{tr("Nur beim Initiativewurf", "Only when rolling Initiative")}{initiative !== undefined && " (" + initiative + ")"} · {tr("einmal pro langer Rast.", "once per Long Rest.")}</p>
          <p>{term("Rage")}: <strong>{pool.max - pool.spent}/{pool.max} → {pool.max}/{pool.max}</strong></p>
        </> : <>
          <p>{tr("Bonusaktion · Barbar", "Bonus Action · Barbarian")} {pool.level} · {pool.unlimited ? tr("unbegrenzt", "unlimited")
            : `${pool.max - pool.spent} → ${pool.max - pool.spent - 1} ${tr("Nutzungen", "uses")}`}</p>
          {concentration && <p><strong>{tr("Beendet deine Konzentration auf", "Ends your Concentration on")} {spellName(concentration, pool.legacy ? "5e-2014" : "5e-2024")}.</strong></p>}
          <p>{tr("Im Kampfrausch kannst du nicht zaubern oder dich auf Zauber konzentrieren.", "While raging, you can’t cast spells or concentrate on them.")}</p>
          {pool.heavy ? <p><strong>{tr("Schwere Rüstung: keine Vorteile durch Kampfrausch.", "Heavy armor: no Rage benefits.")}</strong></p> : <>
            <p><strong>+{pool.damage} {tr("Schaden", "damage")}</strong> {pool.legacy ? tr("bei Nahkampf-Waffenangriffen mit STÄ", "on melee weapon attacks using Strength")
              : tr("bei Waffenangriffen oder waffenlosen Angriffen mit STÄ", "on weapon attacks or Unarmed Strikes using Strength")}. {tr("Vorteil auf STÄ-Proben und STÄ-Rettungswürfe. Resistenz gegen Wucht-, Stich- und Hiebschaden.",
                "Advantage on Strength checks and Strength saving throws. Resistance to Bludgeoning, Piercing and Slashing damage.")}</p>
            {!pool.legacy && pool.level >= 7 && <p>{tr("Instinktiver Sprung: Beim Start bis zur halben Bewegungsrate bewegen.", "Instinctive Pounce: move up to half your Speed when you start your Rage.")}</p>}
          </>}
          <p>{duration(pool.legacy, pool.level >= 15)}</p>
          <p>{tr("Dauer und Effekte am Tisch anwenden.", "Track duration and effects at the table.")}</p>
        </>}
        {error && <p role="alert" className="sh-error">{error}</p>}
        <div className="sh-slotpick">
          <button className="primary sh-patron" disabled={busy || !!error} onClick={confirm}>
            {recover ? tr("Alle Nutzungen zurückgewinnen", "Regain all uses") : tr("Kampfrausch beginnen", "Start Rage")}
          </button>
          <button className="sh-patron" disabled={busy} onClick={dismiss}>{tr("Abbrechen", "Cancel")}</button>
        </div>
      </div>
    </div>
  );
}
