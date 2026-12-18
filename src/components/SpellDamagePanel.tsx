// Standalone "damage spell" panel for the initiative tracker (campaign automation area "damage").
// It rolls with the pure engine in src/lib/spellDamage.ts, shows every number, and applies HP
// damage only when the DM clicks "Apply". It never expends spell slots (the sheet does that) and
// never adds conditions or other riders; those are listed as manual notes. With condition
// automation on, the target's and caster's conditions preselect the attack mode, the damage
// adjustment and an automatic save failure; distance is only ever the DM's explicit choice.
// See style.md.
import { useMemo, useRef, useState } from "react";
import { tr, formatLocale } from "../i18n/locale";
import { term } from "../i18n/terms";
import { spellName } from "../i18n/reference";
import { rollDie } from "../lib/dice";
import { emitRoll } from "../lib/rollEvents";
import type { Combatant } from "../lib/types";
import type { Ruleset } from "../rules/types";
import {
  DAMAGE_SPELLS, attackRollResult, attackSituation, castDamageSpell, damageRollResult, diceText, finalDamage,
  isCritical, saveRollResult, settleApply,
  type ApplyDamage, type AttackMode, type CastResult, type DamageAutomation, type Distance, type Modifier,
  type Outcome, type SituationReason,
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
  /** Campaign condition automation (conditionsAuto()). Off: nothing is preselected from
   *  conditions; attack mode, outcome and adjustment stay fully manual. Default true. */
  conditionsEnabled?: boolean;
  /** Campaign ruleset. Solo trackers leave it undefined and pick an edition here. */
  ruleset?: Ruleset;
  campaignId?: string;
  /** Apply final damage to one combatant. The caller patches HP (and runs any condition rules).
   *  Return nothing for a synchronous patch, or a Promise<boolean> for a transactional one: the
   *  cast is marked applied only on true; false or a rejection keep it open for a retry. */
  onApply: ApplyDamage;
}

const num = (value: string) => (value.trim() === "" ? undefined : Number(value));

interface Shown {
  id: string; result: CastResult; targetId: string; casterName: string; applied: boolean;
  /** Condition suggestions at cast time, frozen with the roll. */
  reasons: SituationReason[]; suggestedModifier: Modifier;
}
type ApplyState = { id: string; state: "pending" | "failed" };

const modeLabel = (mode: AttackMode) => mode === "advantage" ? tr("Vorteil", "Advantage")
  : mode === "disadvantage" ? tr("Nachteil", "Disadvantage") : tr("normal", "normal");

function reasonText(r: SituationReason, rules: Ruleset): string {
  const c = "condition" in r ? term(r.condition, rules) : "";
  switch (r.kind) {
    case "advantage": return tr(`Ziel ${c}: Angriffe mit Vorteil`, `Target ${c}: attacks have Advantage`);
    case "disadvantage": return r.caster
      ? tr(`Zaubernde Person ${c}: eigene Angriffe mit Nachteil`, `Caster ${c}: own attacks have Disadvantage`)
      : tr(`Ziel ${c}, weiter als 1,5 m: Nachteil`, `Target ${c}, farther than 5 ft: Disadvantage`);
    case "proneNear": return tr(`Ziel ${term("Prone", rules)}, innerhalb 1,5 m: Vorteil`, "Target Prone, within 5 ft: Advantage");
    case "proneDistance": return tr(`Ziel ${term("Prone", rules)}: innerhalb 1,5 m Vorteil, sonst Nachteil – Entfernung wählen`,
      "Target Prone: Advantage within 5 ft, otherwise Disadvantage – choose the distance");
    case "critWithin5": return tr(`Ziel ${c}, innerhalb 1,5 m: ein Treffer ist kritisch`, `Target ${c}, within 5 ft: a hit is a Critical Hit`);
    case "critDistance": return tr(`Ziel ${c}: Treffer aus 1,5 m sind kritisch – Entfernung wählen`,
      `Target ${c}: hits from within 5 ft are critical – choose the distance`);
    case "resistance": return tr(`Ziel ${c}: Resistenz gegen jeden Schaden`, `Target ${c}: Resistance to all damage`);
    case "autoFail": return tr(`Ziel ${c}: GES-Rettungswurf scheitert automatisch`, `Target ${c}: automatically fails the DEX save`);
  }
}

export function SpellDamagePanel({ combatants, automation, conditionsEnabled = true, ruleset, campaignId, onApply }: SpellDamagePanelProps) {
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
  // Manual choices hold for the caster/target pair they were made for; a new pair starts from
  // the suggestion again.
  const [manualMode, setManualMode] = useState<{ key: string; mode: AttackMode }>();
  const [distanceSel, setDistanceSel] = useState<{ targetId: string; value: Distance }>();
  const [modifier, setModifier] = useState<Modifier>("none");
  const [shown, setShown] = useState<Shown>();
  const [outcome, setOutcome] = useState<Outcome>();
  const [error, setError] = useState("");
  const [applyState, setApplyState] = useState<ApplyState>();
  // Guards a double click or a re-render from applying the same cast twice, and a second apply
  // (or a stale cast) while the caller's patch is still pending.
  const applied = useRef(new Set<string>());
  const pending = useRef<string | null>(null);

  const target = combatants.find(c => c.id === targetId);
  const caster = combatants.find(c => c.id === casterId);
  const shownTarget = shown && combatants.find(c => c.id === shown.targetId);
  const amount = useMemo(() => (shown && outcome ? finalDamage(shown.result, outcome, modifier) : undefined),
    [shown, outcome, modifier]);
  const distance: Distance = distanceSel?.targetId === targetId ? distanceSel.value : "unknown";
  const situation = attackSituation({ ruleset: rules, form: spell.form, save: spell.save, target: target?.conditions ?? [],
    caster: caster?.conditions ?? [], distance, enabled: conditionsEnabled });
  const pairKey = `${casterId}|${targetId}`;
  const mode: AttackMode = manualMode?.key === pairKey ? manualMode.mode : situation.mode;
  const busy = applyState?.state === "pending";

  if (automation === "off") return null;
  if (automation === "loading") {
    return <p className="muted spell-damage-wait">{tr("Kampagnen-Einstellungen werden geladen…", "Loading campaign settings…")}</p>;
  }

  const slotOptions = spell.level ? Array.from({ length: 10 - spell.level }, (_, i) => spell.level + i) : [];
  const label = spellName(spell.name, rules);
  const typeLabel = term(spell.type[0].toUpperCase() + spell.type.slice(1), rules);

  const cast = () => {
    if (pending.current) return;
    setError("");
    setApplyState(undefined);
    if (!target) return setError(tr("Bitte ein Ziel wählen.", "Choose a target."));
    try {
      const result = castDamageSpell({
        spell, slotLevel: num(slot), casterLevel: num(level), attackBonus: num(bonus), targetAc: target.ac,
        mode, critOnHit: situation.critOnHit, saveDc: num(dc), saveBonus: num(saveBonus), autoFailSave: situation.autoFailSave,
      }, rollDie);
      const casterName = caster?.name ?? "";
      const who = casterName || label;
      const attackRoll = attackRollResult(result);
      if (attackRoll) {
        emitRoll({ result: attackRoll, label: `${spell.name} · ${target.name}`, kind: "attack", characterName: who, campaignId: campaignId ?? null });
      }
      const saveRoll = saveRollResult(result);
      if (saveRoll) {
        emitRoll({ result: saveRoll, label: `${spell.name} · ${spell.save} save · ${target.name}`, kind: "save",
          characterName: target.name, campaignId: campaignId ?? null });
      }
      emitRoll({ result: damageRollResult(result), label: `${spell.name} · ${spell.type}`, kind: "damage",
        characterName: who, campaignId: campaignId ?? null });
      setShown({ id: crypto.randomUUID(), result, targetId: target.id, casterName, applied: false,
        reasons: situation.reasons, suggestedModifier: situation.modifier });
      setOutcome(result.rolledOutcome);
      setModifier(situation.modifier);
    } catch (e) {
      const code = (e as Error).message;
      setError(code === "slot-level" ? tr("Bitte den verbrauchten Zauberplatz wählen.", "Choose the expended spell slot.")
        : code === "caster-level" ? tr("Bitte die Charakterstufe (1–20) des Zaubernden eingeben.", "Enter the caster’s character level (1–20).")
        : code === "attack-bonus" ? tr("Bitte den Zauberangriffsbonus eingeben.", "Enter the spell attack bonus.")
        : code === "save-dc" ? tr("Bitte den Zauberrettungswurf-SG eingeben.", "Enter the spell save DC.")
        : tr("Zauber konnte nicht gewürfelt werden.", "Couldn’t roll the spell."));
    }
  };

  const apply = async () => {
    if (!shown || shown.applied || amount === undefined || !shownTarget || shownTarget.hp === undefined) return;
    if (applied.current.has(shown.id) || pending.current) return;
    const { id, targetId: to } = shown;
    pending.current = id;
    setApplyState({ id, state: "pending" });
    const ok = await settleApply(() => onApply(to, amount));
    pending.current = null;
    if (ok) {
      applied.current.add(id);
      // Functional update: only the cast that was applied is marked, never a newer one.
      setShown(s => (s && s.id === id ? { ...s, applied: true } : s));
      setApplyState(s => (s?.id === id ? undefined : s));
    } else {
      setApplyState({ id, state: "failed" });
    }
  };

  const n = (v: number) => v.toLocaleString(formatLocale());
  const r = shown?.result;
  const failed = shown && applyState?.id === shown.id && applyState.state === "failed";
  const outcomes: [Outcome, string][] = r?.spell.form === "attack"
    ? [["hit", tr("Treffer", "Hit")], ["miss", tr("Verfehlt", "Miss")]]
    : [["fail", tr("Rettungswurf misslungen", "Save failed")], ["success", tr("Rettungswurf geschafft", "Save succeeded")]];
  const distances: [Distance, string][] = [
    ["within5", tr("innerhalb 1,5 m (5 ft)", "within 5 ft")],
    ["beyond5", tr("weiter als 1,5 m", "farther than 5 ft")],
    ["unknown", tr("offen", "not set")],
  ];
  const plan = situation.reasons;

  return (
    <details className="card add-card spell-damage">
      <summary>{tr("✦ Schadenszauber", "✦ Damage spell")}</summary>
      <div className="spell-damage-body">
        <div className="add-form">
          {!ruleset && (
            <label className="wide">{tr("Regelwerk", "Ruleset")}
              <select value={edition} disabled={busy} onChange={e => { setEdition(e.target.value as Ruleset); setShown(undefined); }}>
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
            <select value={spell.name} disabled={busy} onChange={e => { setSpellKey(e.target.value); setShown(undefined); }}>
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
          {spell.form === "attack" && (
            <label className="half">{tr("Angriffswurf", "Attack roll")}
              <select value={mode} onChange={e => setManualMode({ key: pairKey, mode: e.target.value as AttackMode })}>
                {(["normal", "advantage", "disadvantage"] as const).map(m => (
                  <option key={m} value={m}>{modeLabel(m)}{conditionsEnabled && target && m === situation.mode && m !== "normal"
                    ? tr(" · Vorschlag", " · suggested") : ""}</option>
                ))}
              </select>
            </label>
          )}
          {spell.form === "save" && (
            <label className="half">{tr(`Rettungswurfbonus (${term(spell.save!, rules)})`, `${spell.save} save bonus`)}
              <input type="number" inputMode="numeric" placeholder={tr("leer = SL entscheidet", "blank = DM decides")}
                disabled={situation.autoFailSave} value={saveBonus} onChange={e => setSaveBonus(e.target.value)} />
            </label>
          )}
          {spell.form === "attack" && situation.distanceMatters && target && (
            <div className="spell-damage-distance wide">
              <span id="spell-damage-distance">{tr("Entfernung zum Ziel", "Distance to target")}</span>
              <div className="spell-damage-choices" role="radiogroup" aria-labelledby="spell-damage-distance">
                {distances.map(([key, text]) => (
                  <button key={key} type="button" role="radio" aria-checked={distance === key}
                    className={distance === key ? "chip on" : "chip"}
                    onClick={() => setDistanceSel({ targetId: target.id, value: key })}>{text}</button>
                ))}
              </div>
            </div>
          )}
          {conditionsEnabled && target && plan.length > 0 && (
            <ul className="spell-damage-reasons wide" aria-label={tr("Aus Zuständen", "From conditions")}>
              {plan.map(x => <li key={JSON.stringify(x)}>{reasonText(x, rules)}</li>)}
              {spell.form === "attack" && manualMode?.key === pairKey && manualMode.mode !== situation.mode && (
                <li>{tr(`Manuell gewählt: ${modeLabel(mode)} (Vorschlag: ${modeLabel(situation.mode)})`,
                  `Chosen manually: ${modeLabel(mode)} (suggested: ${modeLabel(situation.mode)})`)}</li>
              )}
            </ul>
          )}
          <p className="spell-damage-note wide">
            {spell.level
              ? tr("Der Zauberplatz wird hier nicht abgezogen – verbrauche ihn auf dem Charakterbogen.", "This panel doesn’t expend the slot – expend it on the character sheet.")
              : tr("Zaubertricks verbrauchen keinen Zauberplatz.", "Cantrips don’t expend a slot.")}
            {spell.form === "attack" && target && target.ac === undefined && " " + tr("Ziel ohne RK: du entscheidest Treffer oder Verfehlt.", "Target has no AC: you decide hit or miss.")}
          </p>
          <button type="button" className="primary" disabled={busy} onClick={cast}>{tr(`${label} würfeln`, `Roll ${label}`)}</button>
          {error && <p className="error wide" role="alert">{error}</p>}
        </div>

        {r && shown && (
          <div className="spell-damage-result" aria-live="polite">
            <strong>{shown.casterName ? `${shown.casterName}: ` : ""}{spellName(r.spell.name, rules)}
              {r.slotLevel ? tr(` (Grad ${r.slotLevel})`, ` (level ${r.slotLevel})`) : ""} → {shownTarget?.name ?? "?"}</strong>
            {r.attack && (
              <span>{tr("Angriff", "Attack")}{r.attack.mode !== "normal" && ` (${modeLabel(r.attack.mode)})`}: {tr("W20", "d20")}{" "}
                {r.attack.rolls.length > 1 ? `${r.attack.rolls.map(n).join(" / ")} → ${n(r.attack.value)}` : n(r.attack.value)}
                {" "}{r.attack.bonus >= 0 ? "+" : "−"} {n(Math.abs(r.attack.bonus))} = {n(r.attack.total)}
                {r.attack.ac !== undefined && ` ${tr("gegen RK", "vs AC")} ${n(r.attack.ac)}`}
                {r.attack.value === 20 && ` · ${tr("Kritischer Treffer", "Critical Hit")}`}
                {r.attack.value === 1 && ` · ${tr("natürliche 1", "natural 1")}`}
                {r.attack.autoCrit && r.attack.value !== 20 && ` · ${tr("Treffer ist kritisch (innerhalb 1,5 m)", "a hit is critical (within 5 ft)")}`}</span>
            )}
            {r.save && (
              <span>{term(r.spell.save!, rules)}: {tr("W20", "d20")} {n(r.save.value)} {r.save.bonus >= 0 ? "+" : "−"} {n(Math.abs(r.save.bonus))} = {n(r.save.total)} {tr("gegen SG", "vs DC")} {n(r.save.dc)}</span>
            )}
            {r.autoFailSave && (
              <span>{tr(`${term(r.spell.save!, rules)}: scheitert automatisch – kein Wurf`, `${r.spell.save} save: fails automatically – no roll`)}</span>
            )}
            <span>{tr("Schaden", "Damage")}: {diceText(r)} [{r.damage.values.map(n).join(", ")}] = {n(r.damage.total)} {typeLabel}
              {outcome && isCritical(r, outcome) ? tr(" (Würfel verdoppelt)", " (dice doubled)") : ""}</span>
            <div className="spell-damage-choices" role="radiogroup" aria-label={tr("Ergebnis", "Outcome")}>
              {outcomes.map(([key, text]) => (
                <button key={key} type="button" role="radio" aria-checked={outcome === key} disabled={shown.applied || busy}
                  className={outcome === key ? "chip on" : "chip"} onClick={() => setOutcome(key)}>{text}</button>
              ))}
            </div>
            <label>{tr("Schadensanpassung des Ziels", "Target’s damage adjustment")}
              <select value={modifier} disabled={shown.applied || busy} onChange={e => setModifier(e.target.value as Modifier)}>
                <option value="none">{tr("keine", "none")}</option>
                <option value="resistant">{tr("Resistenz (halbiert)", "Resistance (half)")}</option>
                <option value="vulnerable">{tr("Anfälligkeit (doppelt)", "Vulnerability (double)")}</option>
                <option value="immune">{tr("Immunität (kein Schaden)", "Immunity (no damage)")}</option>
              </select>
            </label>
            {shown.suggestedModifier !== "none" && (
              <small className="muted">{shown.reasons.filter(x => x.kind === "resistance").map(x => reasonText(x, rules)).join(" · ")}
                {modifier !== shown.suggestedModifier && tr(" – manuell geändert", " – changed manually")}</small>
            )}
            {RIDERS[r.spell.name] && outcome !== "miss" && outcome !== "success" && (
              <small className="muted">{tr("Nicht automatisiert", "Not automated")}: {RIDERS[r.spell.name]()}</small>
            )}
            {shownTarget?.hp === undefined
              ? <small className="muted">{tr("Ziel hat keine TP-Werte – Schaden bitte manuell eintragen.", "Target has no HP – apply the damage manually.")}</small>
              : (
                <button type="button" className="primary" aria-busy={busy || undefined}
                  disabled={shown.applied || busy || amount === undefined} onClick={apply}>
                  {shown.applied ? tr("✓ Angewendet", "✓ Applied")
                    : busy ? tr("Wird angewendet…", "Applying…")
                    : amount === undefined ? tr("Ergebnis wählen", "Choose an outcome")
                    : failed ? tr(`Erneut versuchen: ${n(amount)} Schaden auf ${shownTarget.name}`, `Retry: apply ${n(amount)} damage to ${shownTarget.name}`)
                    : tr(`${n(amount)} Schaden auf ${shownTarget.name} anwenden`, `Apply ${n(amount)} damage to ${shownTarget.name}`)}
                </button>
              )}
            {failed && (
              <p className="error" role="alert">{tr("Schaden konnte nicht angewendet werden – bitte TP prüfen und erneut versuchen.",
                "Couldn’t apply the damage – check the HP and try again.")}</p>
            )}
          </div>
        )}
      </div>
    </details>
  );
}
