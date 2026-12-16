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
      setError((e as Error).message || "HP konnten nicht gespeichert werden.");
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
      preview = offerEndurance && endure ? "Nach Schaden: 1 HP · Relentless Endurance verbraucht."
        : rage && attempt ? "Bei Erfolg: " + rage.hp + " HP · bei Fehlschlag: 0 HP."
        : after.deathSaves?.fail === 3 ? "Schaden wäre tödlich."
        : hp === 0 ? "Danach: " + after.deathSaves?.fail + " von 3 Fehlschlägen."
        : "Nach Schaden: " + (after.currentHp ?? hp) + " HP · " + (after.tempHp ?? expected.tempHp ?? 0) + " temp.";
    } catch (e) { invalidDamage = true; preview = (e as Error).message; }
  }
  const save = check?.kind === "save" ? check : attempt ? rage : null;
  return (
    <div className="sh-sheet-backdrop" onClick={dismiss}>
      <div className="sh-sheet tall sh-hp-change" role="dialog" aria-label="Hit Points ändern" onClick={e => e.stopPropagation()}>
        <div className="sh-sheet-head">
          <h3>Hit Points</h3>
          <button className="sh-x" aria-label="Schließen" disabled={busy} onClick={dismiss}>×</button>
        </div>
        <div className="sh-sheet-hp"><strong>{hp}</strong> / {max}
          {!!expected.tempHp && <span className="sh-temp"> +{expected.tempHp} temp</span>}
        </div>
        {dead ? <p>Gestorben. Nutze „HP setzen“ für eine Korrektur oder nach Wiederbelebung.</p>
          : hp > max ? <p>HP über dem aktuellen Maximum. Bitte zuerst korrigieren.</p>
          : hp === 0 && <>
            <p>{stable ? "Stabilisiert. " : ""}Bei 0 HP zählt jeder Schaden als Fehlschlag, auch wenn temporäre HP ihn abfangen. Kritisch: zwei Fehlschläge.</p>
            <label className="sh-hp-critical">
              <input type="checkbox" checked={critical} disabled={busy} onChange={e => setCritical(e.target.checked)} />
              Kritischer Treffer
            </label>
          </>}
        <input type="number" inputMode="numeric" min={0} step={1} autoFocus={hp > 0} value={amount} placeholder="Betrag"
          aria-label="Betrag" disabled={busy} onChange={e => { setAmount(e.target.value); setSurvival(null); }} />
        {amount && !valid ? <p className="sh-error">Nur ganze Zahlen ab 0.</p>
          : preview && <p className="sh-hp-preview" aria-live="polite">{preview}</p>}
        {offerEndurance && <section className="sh-focus-check" aria-label="Relentless Endurance">
          <label className="sh-hp-critical">
            <input aria-label="Relentless Endurance" type="checkbox" checked={endure} disabled={busy}
              onChange={e => setSurvival(e.target.checked ? "endurance" : null)} />
            <strong>Relentless Endurance</strong>
          </label>
          <small>1 HP statt 0, einmal pro langer Rast.{rage && " Wähle höchstens eine der beiden Fähigkeiten."}</small>
        </section>}
        {(check || rage) && <section className="sh-focus-check" aria-label={rage ? "Relentless Rage" : "Konzentration"}>
          {rage && <>
            <strong>Relentless Rage · SG {rage.dc}</strong>
            <label className="sh-hp-critical">
              <input aria-label="Relentless Rage" type="checkbox" checked={attempt} disabled={busy}
                onChange={e => setSurvival(e.target.checked ? "rage" : null)} />
              Rage ist aktiv – mit Damage würfeln
            </label>
            <small>Erfolg: {rage.hp} HP statt 0. Jeder Versuch erhöht den SG um 5 bis zur nächsten kurzen oder langen Rast.</small>
          </>}
          {check && <>
            <strong>Konzentration · {check.spell}</strong>
            {check.kind === "end" ? <p>Bei 0 HP endet die Konzentration ohne Wurf.</p>
              : check.kind === "protected" ? <p>Relentless Hunter schützt die Konzentration vor Schaden.</p>
              : <small>Pro Schadensquelle einzeln eingeben. Damage würfelt automatisch, auch bei temporären HP.</small>}
          </>}
          {save && <>
            <p aria-live="polite">CON {save.bonus >= 0 ? "+" : ""}{save.bonus}{!rage && " · SG " + save.dc}
              {save.mode === "adv" ? " · Vorteil" : save.mode === "dis" ? " · Nachteil" : " · Normal"}
              {check?.kind === "save" && check.eldritchMind && " · Eldritch Mind"}</p>
            <div className="sh-focus-options">
              <label className="sh-temp-edit">Situativer Bonus
                <input type="number" step={1} min={-99} max={99} placeholder="0" value={bonus}
                  disabled={busy} onChange={e => setBonus(e.target.value)} />
              </label>
              <label className="sh-hp-critical"><input type="checkbox" checked={advantage}
                disabled={busy} onChange={e => setAdvantage(e.target.checked)} />Vorteil</label>
              <label className="sh-hp-critical"><input type="checkbox" checked={disadvantage}
                disabled={busy} onChange={e => setDisadvantage(e.target.checked)} />Nachteil</label>
            </div>
            {!validBonus && <p className="sh-error">Nur ganze Zahlen von −99 bis 99.</p>}
          </>}
        </section>}
        <div className="sh-sheet-btns">
          <button className="sh-heal" disabled={busy || !ready || hp >= max} onClick={() => void submit({ kind: "heal", amount: n })}>Heal</button>
          <button className="sh-dmg" disabled={busy || !ready || invalidDamage || (!!save && !validBonus)} onClick={() => void submit(damage)}>Damage</button>
        </div>
        {hp === 0 && !dead && !stable && <div className="sh-hp-line">
          <small>Nach erfolgreicher Hilfe, z. B. Medicine SG 10.</small>
          <button disabled={busy} onClick={() => void submit({ kind: "stabilize" })}>Stabilisieren</button>
        </div>}
        <div className="sh-hp-line">
          <small>Korrektur: Betrag als HP übernehmen und Todesrettungswürfe zurücksetzen.</small>
          <button disabled={busy || !valid || n > max} onClick={() => void submit({ kind: "correct", amount: n })}>HP setzen</button>
        </div>
        <div className="sh-hp-line">
          <label className="sh-temp-edit">Temporary Hit Points
            <input type="number" inputMode="numeric" min={0} step={1} disabled={busy} value={temporary}
              onChange={e => setTemporary(e.target.value)} />
          </label>
          <button disabled={busy || !whole(temporary)} onClick={() => void submit({ kind: "temp", amount: Number(temporary) })}>Temp-HP setzen</button>
        </div>
        {error && <p role="alert" className="sh-error">{error} Öffne die HP erneut.</p>}
      </div>
    </div>
  );
}
