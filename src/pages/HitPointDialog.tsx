import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { spellName } from "../i18n/reference";
import { useRef, useState } from "react";
import type { RulesEngine } from "../rules/index";
import type { SurvivalSheet } from "../rules/championSurvival";
import { hpPatch, type HpAction } from "../rules/hitPointChange";
import { concentrationCheck } from "../rules/concentration";
import { canEndure } from "../rules/relentlessEndurance";
import { relentlessRage } from "../rules/relentlessRage";
import type { SaveOptions } from "../lib/hitPointPlay";

type Props = {
  current: SurvivalSheet;
  rules: RulesEngine;
  close: () => void;
  commit: (expected: SurvivalSheet, action: HpAction, options?: SaveOptions) => Promise<void>;
};

function whole(value: string) {
  return value !== "" && Number.isSafeInteger(Number(value)) && Number(value) >= 0;
}

export function HitPointDialog({ current, rules, close, commit }: Props) {
  // Retain the state the player opened, even when another device edits the sheet.
  const [expected] = useState(current);
  const [amount, setAmount] = useState("");
  const [temporary, setTemporary] = useState(String(expected.tempHp ?? 0));
  const [critical, setCritical] = useState(false);
  const [survival, setSurvival] = useState<"rage" | "endurance" | null>(null);
  const attempt = survival === "rage";
  const endure = survival === "endurance";
  const [bonus, setBonus] = useState("");
  const [advantage, setAdvantage] = useState(false);
  const [disadvantage, setDisadvantage] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const hp = expected.currentHp;
  const enduranceLabel = term("Relentless Endurance", rules.id);
  const rageLabel = term("Relentless Rage", rules.id);
  const max = rules.exhaustionMaxHp(expected.maxHp, expected.exhaustion ?? 0);
  const dead = (expected.deathSaves?.fail ?? 0) >= 3 || (expected.exhaustion ?? 0) >= 6;
  const stable = expected.deathSaves?.success === 3;
  const n = Number(amount);
  const valid = whole(amount);
  const ready = valid && n > 0 && !dead && hp <= max;
  const damage: HpAction = { kind: "damage", amount: n, critical };
  const validBonus = Number.isInteger(Number(bonus)) && Math.abs(Number(bonus)) <= 99;
  const options = { bonus: validBonus ? Number(bonus) : 0, advantage, disadvantage };
  let check: ReturnType<typeof concentrationCheck> = null;
  let rage: ReturnType<typeof relentlessRage> = null;
  let offerEndurance = false;
  let invalidDamage = false;
  const submit = async (choice: HpAction) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      let save: SaveOptions | undefined;
      if (offerEndurance && endure) save = { ...options, endurance: true };
      else if (rage && attempt) save = { ...options, relentless: true };
      else if (check?.kind === "save") save = options;
      await commit(expected, choice, choice.kind === "damage" ? save : undefined);
      close();
    } catch (e) {
      setError((e as Error).message || tr("TP konnten nicht gespeichert werden.", "Couldn’t save HP."));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  const dismiss = () => { if (!pending.current) close(); };
  let preview = "";
  if (ready) {
    try {
      const after = hpPatch(expected, rules, damage);
      offerEndurance = canEndure(expected, rules, damage);
      check = concentrationCheck(expected, rules, damage, options, offerEndurance && endure);
      rage = relentlessRage(expected, rules, damage, options);
      preview = offerEndurance && endure ? tr(`Nach Schaden: 1 TP · ${enduranceLabel} verbraucht.`, "After damage: 1 HP · Relentless Endurance spent.")
        : rage && attempt ? tr(`Bei Erfolg: ${rage.hp} TP · bei Fehlschlag: 0 TP.`, `Success: ${rage.hp} HP · Failure: 0 HP.`)
        : after.deathSaves?.fail === 3 ? tr("Schaden wäre tödlich.", "This damage would be fatal.")
        : hp === 0 ? tr(`Danach: ${after.deathSaves?.fail} von 3 Fehlschlägen.`, `After damage: ${after.deathSaves?.fail} of 3 failures.`)
        : tr(`Nach Schaden: ${after.currentHp ?? hp} TP · ${after.tempHp ?? expected.tempHp ?? 0} temporär.`,
            `After damage: ${after.currentHp ?? hp} HP · ${after.tempHp ?? expected.tempHp ?? 0} temporary.`);
    } catch (e) { invalidDamage = true; preview = (e as Error).message; }
  }
  const save = check?.kind === "save" ? check : attempt ? rage : null;
  return (
    <div className="sh-sheet-backdrop" onClick={dismiss}>
      <div className="sh-sheet tall sh-hp-change" role="dialog" aria-label={tr("Trefferpunkte ändern", "Change Hit Points")} onClick={e => e.stopPropagation()}>
        <div className="sh-sheet-head">
          <h3>{tr("Trefferpunkte", "Hit Points")}</h3>
          <button className="sh-x" aria-label={tr("Schließen", "Close")} disabled={busy} onClick={dismiss}>×</button>
        </div>
        <div className="sh-sheet-hp"><strong>{hp}</strong> / {max}
          {!!expected.tempHp && <span className="sh-temp"> +{expected.tempHp} {tr("temporär", "temporary")}</span>}
        </div>
        {dead ? <p>{tr("Gestorben. Nutze „TP setzen“ für eine Korrektur oder nach Wiederbelebung.", "Dead. Use “Set HP” to make a correction or after revival.")}</p>
          : hp > max ? <p>{tr("TP über dem aktuellen Maximum. Bitte zuerst korrigieren.", "HP exceed the current maximum. Correct them first.")}</p>
          : hp === 0 && <>
            <p>{stable ? tr("Stabilisiert. ", "Stable. ") : ""}{tr("Bei 0 TP zählt jeder Schaden als Fehlschlag, auch wenn temporäre TP ihn abfangen. Kritisch: zwei Fehlschläge.", "At 0 HP, any damage counts as a failure, even if temporary HP absorb it. A critical hit counts as two failures.")}</p>
            <label className="sh-hp-critical">
              <input type="checkbox" checked={critical} disabled={busy} onChange={e => setCritical(e.target.checked)} />
              {tr("Kritischer Treffer", "Critical hit")}
            </label>
          </>}
        <input type="number" inputMode="numeric" min={0} step={1} autoFocus={hp > 0} value={amount} placeholder={tr("Betrag", "Amount")}
          aria-label={tr("Betrag", "Amount")} disabled={busy} onChange={e => { setAmount(e.target.value); setSurvival(null); }} />
        {amount && !valid ? <p className="sh-error">{tr("Nur ganze Zahlen ab 0.", "Enter a whole number of 0 or more.")}</p>
          : preview && <p className="sh-hp-preview" aria-live="polite">{preview}</p>}
        {offerEndurance && <section className="sh-focus-check" aria-label={enduranceLabel}>
          <label className="sh-hp-critical">
            <input aria-label={enduranceLabel} type="checkbox" checked={endure} disabled={busy}
              onChange={e => setSurvival(e.target.checked ? "endurance" : null)} />
            <strong>{enduranceLabel}</strong>
          </label>
          <small>{tr("1 TP statt 0, einmal pro langer Rast.", "1 HP instead of 0, once per Long Rest.")}{rage && tr(" Wähle höchstens eine der beiden Fähigkeiten.", " Choose at most one of these two features.")}</small>
        </section>}
        {(check || rage) && <section className="sh-focus-check" aria-label={rage ? rageLabel : tr("Konzentration", "Concentration")}>
          {rage && <>
            <strong>{rageLabel} · {tr("SG", "DC")} {rage.dc}</strong>
            <label className="sh-hp-critical">
              <input aria-label={rageLabel} type="checkbox" checked={attempt} disabled={busy}
                onChange={e => setSurvival(e.target.checked ? "rage" : null)} />
              {tr("Kampfrausch ist aktiv – beim Anwenden von Schaden würfeln", "Rage is active – roll when applying damage")}
            </label>
            <small>{tr(`Erfolg: ${rage.hp} TP statt 0. Jeder Versuch erhöht den SG um 5 bis zur nächsten kurzen oder langen Rast.`,
              `Success: ${rage.hp} HP instead of 0. Each attempt raises the DC by 5 until your next Short or Long Rest.`)}</small>
          </>}
          {check && <>
            <strong>{tr("Konzentration", "Concentration")} · {spellName(check.spell, rules.id)}</strong>
            {check.kind === "end" ? <p>{tr("Bei 0 TP endet die Konzentration ohne Wurf.", "At 0 HP, Concentration ends without a roll.")}</p>
              : check.kind === "protected" ? <p>{tr("Unermüdlicher Jäger schützt die Konzentration vor Schaden.", "Relentless Hunter prevents damage from breaking Concentration.")}</p>
              : <small>{tr("Jede Schadensquelle einzeln eingeben. Beim Anwenden von Schaden wird automatisch gewürfelt, auch bei temporären TP.", "Enter each source of damage separately. Applying damage rolls the save automatically, even with temporary HP.")}</small>}
          </>}
          {save && <>
            <p aria-live="polite">{term("CON")} {save.bonus >= 0 ? "+" : ""}{save.bonus}{!rage && tr(" · SG ", " · DC ") + save.dc}
              {save.mode === "adv" ? tr(" · Vorteil", " · Advantage") : save.mode === "dis" ? tr(" · Nachteil", " · Disadvantage") : tr(" · Normal", " · Normal")}
              {check?.kind === "save" && check.eldritchMind && " · " + term("Eldritch Mind", rules.id)}</p>
            <div className="sh-focus-options">
              <label className="sh-temp-edit">{tr("Situativer Bonus", "Situational bonus")}
                <input type="number" step={1} min={-99} max={99} placeholder="0" value={bonus}
                  disabled={busy} onChange={e => setBonus(e.target.value)} />
              </label>
              <label className="sh-hp-critical"><input type="checkbox" checked={advantage}
                disabled={busy} onChange={e => setAdvantage(e.target.checked)} />{tr("Vorteil", "Advantage")}</label>
              <label className="sh-hp-critical"><input type="checkbox" checked={disadvantage}
                disabled={busy} onChange={e => setDisadvantage(e.target.checked)} />{tr("Nachteil", "Disadvantage")}</label>
            </div>
            {!validBonus && <p className="sh-error">{tr("Nur ganze Zahlen von −99 bis 99.", "Enter a whole number from −99 to 99.")}</p>}
          </>}
        </section>}
        <div className="sh-sheet-btns">
          <button className="sh-heal" disabled={busy || !ready || hp >= max} onClick={() => void submit({ kind: "heal", amount: n })}>{tr("Heilen", "Heal")}</button>
          <button className="sh-dmg" disabled={busy || !ready || invalidDamage || (!!save && !validBonus)} onClick={() => void submit(damage)}>{tr("Schaden", "Damage")}</button>
        </div>
        {hp === 0 && !dead && !stable && <div className="sh-hp-line">
          <small>{tr("Nach erfolgreicher Hilfe, z. B. Heilkunde SG 10.", "After successful aid, e.g. a DC 10 Medicine check.")}</small>
          <button disabled={busy} onClick={() => void submit({ kind: "stabilize" })}>{tr("Stabilisieren", "Stabilize")}</button>
        </div>}
        <div className="sh-hp-line">
          <small>{tr("Korrektur: Betrag als TP übernehmen und Todesrettungswürfe zurücksetzen.", "Correction: set HP to this amount and reset Death Saving Throws.")}</small>
          <button disabled={busy || !valid || n > max} onClick={() => void submit({ kind: "correct", amount: n })}>{tr("TP setzen", "Set HP")}</button>
        </div>
        <div className="sh-hp-line">
          <label className="sh-temp-edit">{tr("Temporäre Trefferpunkte", "Temporary Hit Points")}
            <input type="number" inputMode="numeric" min={0} step={1} disabled={busy} value={temporary}
              onChange={e => setTemporary(e.target.value)} />
          </label>
          <button disabled={busy || !whole(temporary)} onClick={() => void submit({ kind: "temp", amount: Number(temporary) })}>{tr("Temporäre TP setzen", "Set temporary HP")}</button>
        </div>
        {error && <p role="alert" className="sh-error">{error} {tr("Öffne die Trefferpunkte erneut.", "Reopen the Hit Points dialog.")}</p>}
      </div>
    </div>
  );
}
