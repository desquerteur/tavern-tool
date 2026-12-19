import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { spellName } from "../i18n/reference";
import { useRef, useState } from "react";
import type { RulesEngine } from "../rules/index";
import type { SurvivalSheet } from "../rules/championSurvival";
import { hpPatch, type HpAction } from "../rules/hitPointChange";
import { concentrationCheck, type RollBenefits } from "../rules/concentration";
import { canEndure } from "../rules/relentlessEndurance";
import { relentlessRage } from "../rules/relentlessRage";
import { RollBenefitsError, type SaveOptions } from "../lib/hitPointPlay";
import { concentrationChoiceKey } from "./concentrationChoice";

type Props = {
  current: SurvivalSheet;
  rules: RulesEngine;
  /** Live campaign roll benefits: "auto" in solo, demo and enabled campaigns; "manual" offers an Eldritch Mind opt-in. */
  rollBenefits: RollBenefits;
  concentrationAuto: boolean;
  close: () => void;
  commit: (expected: SurvivalSheet, action: HpAction, options?: SaveOptions) => Promise<void>;
};

function whole(value: string) {
  return value !== "" && Number.isSafeInteger(Number(value)) && Number(value) >= 0;
}

export function HitPointDialog({ current, rules, rollBenefits, concentrationAuto, close, commit }: Props) {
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
  // Eldritch Mind opt-in (roll benefits off): valid only for the policy, campaign and spell it was ticked under.
  const [eldritchFor, setEldritchFor] = useState<string>();
  const eldritchKey = JSON.stringify([rollBenefits, expected.campaignId ?? null, expected.concentration ?? ""]);
  const eldritchArmed = rollBenefits === "manual" && eldritchFor === eldritchKey;
  const [choiceFor, setChoiceFor] = useState<{ key: string; result: "success" | "failure" }>();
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
  const options: SaveOptions = { bonus: validBonus ? Number(bonus) : 0, advantage, disadvantage,
    benefits: rollBenefits, eldritchMind: eldritchArmed };
  let check: ReturnType<typeof concentrationCheck> = null;
  let rage: ReturnType<typeof relentlessRage> = null;
  let offerEndurance = false;
  let invalidDamage = false;
  /** This damage needs a concentration save with Eldritch Mind; with roll benefits off it shows the opt-in. */
  let eldritch = false;
  const submit = async (choice: HpAction) => {
    if (pending.current || (choice.kind === "damage" && damageBlocked)) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      // The opt-in travels only with the save it was offered for.
      const base = { ...options, eldritchMind: eldritch && eldritchArmed,
        ...(concentrationResult && { concentrationResult }) };
      let save: SaveOptions | undefined;
      if (offerEndurance && endure) save = { ...base, endurance: true };
      else if (rage && attempt) save = { ...base, relentless: true };
      else if (check?.kind === "save") save = base;
      await commit(expected, choice, choice.kind === "damage" ? save : undefined);
      close();
    } catch (e) {
      // A policy switch between showing and saving: the player decides again in the new mode.
      setChoiceFor(undefined);
      if (e instanceof RollBenefitsError) setEldritchFor(undefined);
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
  eldritch = check?.kind === "save" && check.eldritchMind;
  // A changed policy, campaign or check drops the opt-in (adjusting state during render), so it never returns on its own.
  if (eldritchFor !== undefined && !busy && (eldritchFor !== eldritchKey || !eldritch)) setEldritchFor(undefined);
  const manual = !concentrationAuto && check?.kind === "save";
  // Compare the frozen preview with the live sheet. Never transfer an answer to a different cast.
  function liveChoiceKey() {
    if (!manual || invalidDamage || !validBonus) return;
    const shown = concentrationChoiceKey(expected, rules, damage, options, endure, check);
    try {
      if (current === expected || concentrationChoiceKey(current, rules, damage, options, endure) === shown) return shown;
    } catch {
      // The live sheet can no longer resolve this damage. Reopen to get its new state.
    }
  }
  const choiceKey = liveChoiceKey();
  if (choiceFor && choiceFor.key !== choiceKey) setChoiceFor(undefined);
  const concentrationResult = choiceFor && choiceFor.key === choiceKey ? choiceFor.result : undefined;
  const eldritchOn = eldritch && (rollBenefits === "auto" || eldritchArmed);
  const eldritchLabel = term("Eldritch Mind", rules.id);
  const save = check?.kind === "save" ? check : attempt ? rage : null;
  const damageBlocked = !ready || invalidDamage || (!!save && !validBonus) || (manual && !concentrationResult);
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
          aria-label={tr("Betrag", "Amount")} disabled={busy} onChange={e => { setAmount(e.target.value); setSurvival(null); setEldritchFor(undefined); setChoiceFor(undefined); }} />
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
              : manual ? <small>{tr("Würfle für jede Schadensquelle selbst, auch bei temporären TP. Erreicht dein Wurf mit dem angezeigten Modifikator mindestens den SG, behältst du die Konzentration.",
                "Roll separately for each damage source, even with temporary HP. If your roll plus the shown modifier meets or beats the DC, you maintain Concentration.")}</small>
              : <small>{tr("Jede Schadensquelle einzeln eingeben. Beim Anwenden von Schaden wird automatisch gewürfelt, auch bei temporären TP.", "Enter each source of damage separately. Applying damage rolls the save automatically, even with temporary HP.")}</small>}
          </>}
          {save && <>
            <p aria-live="polite">{term("CON")} {save.bonus >= 0 ? "+" : ""}{save.bonus}{(check?.kind === "save" || !rage) && tr(" · SG ", " · DC ") + save.dc}
              {save.mode === "adv" ? tr(" · Vorteil", " · Advantage") : save.mode === "dis" ? tr(" · Nachteil", " · Disadvantage") : tr(" · Normal", " · Normal")}
              {eldritchOn && " · " + eldritchLabel}</p>
            {eldritch && (rollBenefits === "auto"
              ? <small data-testid="eldritch-mind-mode" data-mode="auto">{eldritchLabel} · {tr("Vorteil automatisch.", "Advantage applies automatically.")}</small>
              : <div data-testid="eldritch-mind-mode" data-mode="manual">
                <label className="sh-hp-critical">
                  <input type="checkbox" data-testid="manual-eldritch-mind" checked={eldritchArmed} disabled={busy}
                    onChange={e => setEldritchFor(e.target.checked ? eldritchKey : undefined)} />
                  {eldritchLabel} · {tr("Vorteil auf diesen Konzentrationswurf", "Advantage on this Concentration save")}
                </label>
                <small>{tr("Wurfvorteile der Kampagne sind aus. Gilt nur für diesen Schaden.", "Campaign roll benefits are off. Applies to this damage only.")}</small>
              </div>)}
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
            {manual && validBonus && !invalidDamage && (choiceKey
              ? <div role="radiogroup" aria-label={tr("Konzentrationswurf", "Concentration save")} aria-required="true">
                <label className="sh-hp-critical">
                  <input type="radio" name="concentration-result" data-testid="concentration-success" disabled={busy}
                    checked={concentrationResult === "success"} onChange={() => setChoiceFor({ key: choiceKey, result: "success" })} />
                  {tr("Erfolg · Konzentration behalten", "Success · Keep Concentration")}
                </label>
                <label className="sh-hp-critical">
                  <input type="radio" name="concentration-result" data-testid="concentration-failure" disabled={busy}
                    checked={concentrationResult === "failure"} onChange={() => setChoiceFor({ key: choiceKey, result: "failure" })} />
                  {tr("Fehlschlag · Konzentration beenden", "Failure · End Concentration")}
                </label>
              </div>
              : <p role="alert" className="sh-error">{tr("Charakter geändert. Öffne die Trefferpunkte erneut.", "Character changed. Reopen the Hit Points dialog.")}</p>)}
          </>}
        </section>}
        <div className="sh-sheet-btns">
          <button className="sh-heal" disabled={busy || !ready || hp >= max} onClick={() => void submit({ kind: "heal", amount: n })}>{tr("Heilen", "Heal")}</button>
          <button className="sh-dmg" disabled={busy || damageBlocked} onClick={() => void submit(damage)}>{tr("Schaden", "Damage")}</button>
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
