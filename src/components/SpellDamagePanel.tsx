// Standalone "damage spell" panel for the initiative tracker (campaign automation area "damage").
// It rolls with the pure engine in src/lib/spellDamage.ts, shows every number, and applies HP
// damage only when the DM clicks "Apply". It never expends spell slots (the sheet does that) and
// never adds conditions or other riders; those are listed as manual notes. See style.md.
import { useMemo, useRef, useState } from "react";
import { tr, formatLocale } from "../i18n/locale";
import { term } from "../i18n/terms";
import { spellName } from "../i18n/reference";
import { rollDie, type RollResult } from "../lib/dice";
import { emitRoll } from "../lib/rollEvents";
import type { Combatant } from "../lib/types";
import type { Ruleset } from "../rules/types";
import {
  DAMAGE_SPELLS, castDamageSpell, diceText, finalDamage, isCritical,
  type CastResult, type DamageAutomation, type Modifier, type Outcome,
} from "../lib/spellDamage";
import "./SpellDamagePanel.css";

/** Riders the panel does not automate. Short paraphrases, keyed by the English SRD name. */
const RIDERS: Record<string, () => string> = {
  "Ray of Frost": () => tr("Bewegungsrate −3 m (10 ft.) bis zum Beginn deines nächsten Zuges.", "Speed −10 ft. until the start of your next turn."),
  "Chill Touch": () => tr("Ziel kann bis zu deinem nächsten Zug keine TP zurückerhalten.", "Target can’t regain HP until your next turn."),
  "Shocking Grasp": () => tr("Ziel: keine Reaktionen bzw. Gelegenheitsangriffe bis zu seinem nächsten Zug.", "Target: no reactions or Opportunity Attacks until its next turn."),
  "Guiding Bolt": () => tr("Nächster Angriff gegen das Ziel hat Vorteil.", "The next attack roll against the target has Advantage."),
};

export interface SpellDamagePanelProps {
  combatants: Combatant[];
  /** From damageAutomation(); "off" renders nothing so manual play is unchanged. */
  automation: DamageAutomation;
  /** Campaign ruleset. Solo trackers leave it undefined and pick an edition here. */
  ruleset?: Ruleset;
  campaignId?: string;
  /** Apply final damage to one combatant. The caller patches HP (and runs any condition rules). */
  onApply: (targetId: string, amount: number) => void;
}

const num = (value: string) => (value.trim() === "" ? undefined : Number(value));
const d20Result = (value: number, bonus: number, critical = false): RollResult => ({
  expression: `1d20${bonus ? (bonus > 0 ? `+${bonus}` : bonus) : ""}`, mode: "normal", total: value + bonus,
  modifier: bonus, nat20: value === 20, nat1: value === 1, rolls: [{ sides: 20, value, kept: true }],
  ...(critical && { criticalHit: true }),
});

interface Shown { id: string; result: CastResult; targetId: string; casterName: string; applied: boolean }

export function SpellDamagePanel({ combatants, automation, ruleset, campaignId, onApply }: SpellDamagePanelProps) {
  const [edition, setEdition] = useState<Ruleset>(ruleset ?? "5e-2024");
  const rules = ruleset ?? edition;
  const spells = DAMAGE_SPELLS[rules];
  const [spellKey, setSpellKey] = useState(spells[0].name);
  const spell = spells.find(s => s.name === spellKey) ?? spells[0];
  const [casterId, setCasterId] = useState("");
  const [targetId, setTargetId] = useState("");
  const [slot, setSlot] = useState("");
  const [level, setLevel] = useState("");
  const [bonus, setBonus] = useState("");
  const [dc, setDc] = useState("");
  const [saveBonus, setSaveBonus] = useState("");
  const [modifier, setModifier] = useState<Modifier>("none");
  const [shown, setShown] = useState<Shown>();
  const [outcome, setOutcome] = useState<Outcome>();
  const [error, setError] = useState("");
  // Guards a double click or a re-render from applying the same cast twice.
  const applied = useRef(new Set<string>());

  const target = combatants.find(c => c.id === targetId);
  const shownTarget = shown && combatants.find(c => c.id === shown.targetId);
  const amount = useMemo(() => (shown && outcome ? finalDamage(shown.result, outcome, modifier) : undefined),
    [shown, outcome, modifier]);

  if (automation === "off") return null;
  if (automation === "loading") {
    return <p className="muted spell-damage-wait">{tr("Kampagnen-Einstellungen werden geladen…", "Loading campaign settings…")}</p>;
  }

  const slotOptions = spell.level ? Array.from({ length: 10 - spell.level }, (_, i) => spell.level + i) : [];
  const label = spellName(spell.name, rules);
  const typeLabel = term(spell.type[0].toUpperCase() + spell.type.slice(1), rules);

  const cast = () => {
    setError("");
    if (!target) return setError(tr("Bitte ein Ziel wählen.", "Choose a target."));
    const caster = combatants.find(c => c.id === casterId);
    try {
      const result = castDamageSpell({
        spell, slotLevel: num(slot), casterLevel: num(level), attackBonus: num(bonus), targetAc: target.ac,
        saveDc: num(dc), saveBonus: num(saveBonus),
      }, rollDie);
      const casterName = caster?.name ?? "";
      const who = casterName || label;
      if (result.attack) {
        emitRoll({ result: d20Result(result.attack.value, result.attack.bonus, result.attack.critical),
          label: `${spell.name} · ${target.name}`, kind: "attack", characterName: who, campaignId: campaignId ?? null });
      }
      if (result.save) {
        emitRoll({ result: d20Result(result.save.value, result.save.bonus),
          label: `${spell.name} · ${spell.save} save · ${target.name}`, kind: "save", characterName: target.name, campaignId: campaignId ?? null });
      }
      const values = result.damage.values;
      emitRoll({ result: { expression: diceText(result), mode: "normal", total: result.damage.total, modifier: 0,
        nat20: false, nat1: false, rolls: values.map(value => ({ sides: result.damage.sides, value, kept: true })) },
        label: `${spell.name} · ${spell.type}`, kind: "damage", characterName: who, campaignId: campaignId ?? null });
      setShown({ id: crypto.randomUUID(), result, targetId: target.id, casterName, applied: false });
      setOutcome(result.rolledOutcome);
      setModifier("none");
    } catch (e) {
      const code = (e as Error).message;
      setError(code === "slot-level" ? tr("Bitte den verbrauchten Zauberplatz wählen.", "Choose the expended spell slot.")
        : code === "caster-level" ? tr("Bitte die Charakterstufe (1–20) des Zaubernden eingeben.", "Enter the caster’s character level (1–20).")
        : code === "attack-bonus" ? tr("Bitte den Zauberangriffsbonus eingeben.", "Enter the spell attack bonus.")
        : code === "save-dc" ? tr("Bitte den Zauberrettungswurf-SG eingeben.", "Enter the spell save DC.")
        : tr("Zauber konnte nicht gewürfelt werden.", "Couldn’t roll the spell."));
    }
  };

  const apply = () => {
    if (!shown || shown.applied || amount === undefined || !shownTarget || shownTarget.hp === undefined) return;
    if (applied.current.has(shown.id)) return;
    applied.current.add(shown.id);
    setShown({ ...shown, applied: true });
    onApply(shown.targetId, amount);
  };

  const n = (v: number) => v.toLocaleString(formatLocale());
  const r = shown?.result;
  const outcomes: [Outcome, string][] = r?.spell.form === "attack"
    ? [["hit", tr("Treffer", "Hit")], ["miss", tr("Verfehlt", "Miss")]]
    : [["fail", tr("Rettungswurf misslungen", "Save failed")], ["success", tr("Rettungswurf geschafft", "Save succeeded")]];

  return (
    <details className="card add-card spell-damage">
      <summary>{tr("✦ Schadenszauber", "✦ Damage spell")}</summary>
      <div className="spell-damage-body">
        <div className="add-form">
          {!ruleset && (
            <label className="wide">{tr("Regelwerk", "Ruleset")}
              <select value={edition} onChange={e => { setEdition(e.target.value as Ruleset); setShown(undefined); }}>
                <option value="5e-2024">{tr("Regeln: SRD 5.2.1 (2024)", "Rules: SRD 5.2.1 (2024)")}</option>
                <option value="5e-2014">{tr("Regeln: SRD 5.1 (2014)", "Rules: SRD 5.1 (2014)")}</option>
              </select>
            </label>
          )}
          <label className="half">{tr("Zaubernde Person", "Caster")}
            <select value={casterId} onChange={e => setCasterId(e.target.value)}>
              <option value="">{tr("— ohne —", "— none —")}</option>
              {combatants.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="half">{tr("Zauber", "Spell")}
            <select value={spell.name} onChange={e => { setSpellKey(e.target.value); setShown(undefined); }}>
              {spells.map(s => <option key={s.name} value={s.name}>{spellName(s.name, rules)}{s.level ? "" : tr(" (Zaubertrick)", " (cantrip)")}</option>)}
            </select>
          </label>
          {spell.level ? (
            <label className="half">{tr("Verbrauchter Zauberplatz", "Expended slot")}
              <select value={slot} onChange={e => setSlot(e.target.value)} required>
                <option value="">{tr("Grad wählen", "Choose level")}</option>
                {slotOptions.map(l => <option key={l} value={l}>{tr(`Grad ${l}`, `Level ${l}`)}</option>)}
              </select>
            </label>
          ) : (
            <label className="half">{tr("Charakterstufe", "Character level")}
              <input type="number" min="1" max="20" inputMode="numeric" value={level} onChange={e => setLevel(e.target.value)} />
            </label>
          )}
          {spell.form === "attack" ? (
            <label className="half">{tr("Zauberangriffsbonus", "Spell attack bonus")}
              <input type="number" inputMode="numeric" value={bonus} onChange={e => setBonus(e.target.value)} />
            </label>
          ) : (
            <label className="half">{tr("Zauberrettungswurf-SG", "Spell save DC")}
              <input type="number" min="1" inputMode="numeric" value={dc} onChange={e => setDc(e.target.value)} />
            </label>
          )}
          <label className="half">{tr("Ziel", "Target")}
            <select value={targetId} onChange={e => setTargetId(e.target.value)}>
              <option value="">{tr("Ziel wählen", "Choose target")}</option>
              {combatants.map(c => <option key={c.id} value={c.id}>{c.name}{c.ac !== undefined ? ` · ${tr("RK", "AC")} ${n(c.ac)}` : ""}</option>)}
            </select>
          </label>
          {spell.form === "save" && (
            <label className="half">{tr(`Rettungswurfbonus (${term(spell.save!, rules)})`, `${spell.save} save bonus`)}
              <input type="number" inputMode="numeric" placeholder={tr("leer = SL entscheidet", "blank = DM decides")}
                value={saveBonus} onChange={e => setSaveBonus(e.target.value)} />
            </label>
          )}
          <p className="spell-damage-note wide">
            {spell.level
              ? tr("Der Zauberplatz wird hier nicht abgezogen – verbrauche ihn auf dem Charakterbogen.", "This panel doesn’t expend the slot – expend it on the character sheet.")
              : tr("Zaubertricks verbrauchen keinen Zauberplatz.", "Cantrips don’t expend a slot.")}
            {spell.form === "attack" && target && target.ac === undefined && " " + tr("Ziel ohne RK: du entscheidest Treffer oder Verfehlt.", "Target has no AC: you decide hit or miss.")}
          </p>
          <button type="button" className="primary" onClick={cast}>{tr(`${label} würfeln`, `Roll ${label}`)}</button>
          {error && <p className="error wide" role="alert">{error}</p>}
        </div>

        {r && shown && (
          <div className="spell-damage-result" aria-live="polite">
            <strong>{shown.casterName ? `${shown.casterName}: ` : ""}{spellName(r.spell.name, rules)}
              {r.slotLevel ? tr(` (Grad ${r.slotLevel})`, ` (level ${r.slotLevel})`) : ""} → {shownTarget?.name ?? "?"}</strong>
            {r.attack && (
              <span>{tr("Angriff", "Attack")}: {tr("W20", "d20")} {n(r.attack.value)} {r.attack.bonus >= 0 ? "+" : "−"} {n(Math.abs(r.attack.bonus))} = {n(r.attack.total)}
                {r.attack.ac !== undefined && ` ${tr("gegen RK", "vs AC")} ${n(r.attack.ac)}`}
                {r.attack.value === 20 && ` · ${tr("Kritischer Treffer", "Critical Hit")}`}
                {r.attack.value === 1 && ` · ${tr("natürliche 1", "natural 1")}`}</span>
            )}
            {r.save && (
              <span>{term(r.spell.save!, rules)}: {tr("W20", "d20")} {n(r.save.value)} {r.save.bonus >= 0 ? "+" : "−"} {n(Math.abs(r.save.bonus))} = {n(r.save.total)} {tr("gegen SG", "vs DC")} {n(r.save.dc)}</span>
            )}
            <span>{tr("Schaden", "Damage")}: {diceText(r)} [{r.damage.values.map(n).join(", ")}] = {n(r.damage.total)} {typeLabel}
              {outcome && isCritical(r, outcome) ? tr(" (Würfel verdoppelt)", " (dice doubled)") : ""}</span>
            <div className="spell-damage-choices" role="radiogroup" aria-label={tr("Ergebnis", "Outcome")}>
              {outcomes.map(([key, text]) => (
                <button key={key} type="button" role="radio" aria-checked={outcome === key} disabled={shown.applied}
                  className={outcome === key ? "chip on" : "chip"} onClick={() => setOutcome(key)}>{text}</button>
              ))}
            </div>
            <label>{tr("Schadensanpassung des Ziels", "Target’s damage adjustment")}
              <select value={modifier} disabled={shown.applied} onChange={e => setModifier(e.target.value as Modifier)}>
                <option value="none">{tr("keine", "none")}</option>
                <option value="resistant">{tr("Resistenz (halbiert)", "Resistance (half)")}</option>
                <option value="vulnerable">{tr("Anfälligkeit (doppelt)", "Vulnerability (double)")}</option>
                <option value="immune">{tr("Immunität (kein Schaden)", "Immunity (no damage)")}</option>
              </select>
            </label>
            {RIDERS[r.spell.name] && outcome !== "miss" && outcome !== "success" && (
              <small className="muted">{tr("Nicht automatisiert", "Not automated")}: {RIDERS[r.spell.name]()}</small>
            )}
            {shownTarget?.hp === undefined
              ? <small className="muted">{tr("Ziel hat keine TP-Werte – Schaden bitte manuell eintragen.", "Target has no HP – apply the damage manually.")}</small>
              : (
                <button type="button" className="primary" disabled={shown.applied || amount === undefined} onClick={apply}>
                  {shown.applied ? tr("✓ Angewendet", "✓ Applied")
                    : amount === undefined ? tr("Ergebnis wählen", "Choose an outcome")
                    : tr(`${n(amount)} Schaden auf ${shownTarget.name} anwenden`, `Apply ${n(amount)} damage to ${shownTarget.name}`)}
                </button>
              )}
          </div>
        )}
      </div>
    </details>
  );
}
