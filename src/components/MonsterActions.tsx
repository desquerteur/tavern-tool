// Monster actions for the encounter: pick an SRD monster, roll its attacks from the open stat block
// data (src/lib/monsterActions.ts), or follow the manual path when the campaign turned this area off.
import { useState } from "react";
import { Link } from "react-router-dom";
import { formatLocale, getLocale, tr, type Locale } from "../i18n/locale";
import type { RollMode } from "../lib/dice";
import { emitRoll } from "../lib/rollEvents";
import { srdSource, useSrdSnapshot } from "../lib/useSrdSnapshot";
import { fmtMod, type Combatant } from "../lib/types";
import { term } from "../i18n/terms";
import {
  applyGate, monsterApplyPlan, monsterAttacks, monsterCombatStats, monsterRecharges, monsterSeesInvisible, rollMonsterAttack,
  rollRecharge, targetAttackPlan, toCombatant,
  type ApplyBlock, type AttackModeChoice, type HitDecision, type MonsterAttack, type MonsterAttackRoll, type MonsterAutomation,
  type MonsterRecharge, type MonsterSection, type SrdMonster, type TargetDistance,
} from "../lib/monsterActions";
import type { Modifier } from "../lib/spellDamage";
import type { Ruleset } from "../rules";
import "./MonsterActions.css";

const datasets = {
  de: {
    "5e-2014": () => import("../data/officialSrd/de/monsters-5e-2014.json"),
    "5e-2024": () => import("../data/officialSrd/de/monsters-5e-2024.json"),
  },
  en: {
    "5e-2014": () => import("../data/officialSrd/monsters-5e-2014.json"),
    "5e-2024": () => import("../data/officialSrd/monsters-5e-2024.json"),
  },
};

// Stable, module-level loader as useSrdSnapshot requires.
async function loadMonsters(edition: Ruleset, locale: Locale): Promise<SrdMonster[]> {
  const { default: data } = await datasets[locale][edition]();
  if (data.edition !== edition || !data.monsters.length) throw new Error("Monster dataset does not match the edition");
  return data.monsters as SrdMonster[];
}

const SECTION_LABELS: Record<MonsterSection, () => string> = {
  traits: () => tr("Merkmale", "Traits"),
  actions: () => tr("Aktionen", "Actions"),
  bonus: () => tr("Bonusaktionen", "Bonus Actions"),
  reactions: () => tr("Reaktionen", "Reactions"),
  legendary: () => tr("Legendäre Aktionen", "Legendary Actions"),
  lair: () => tr("Hortaktionen", "Lair Actions"),
};

const damageText = (attack: MonsterAttack) => attack.damage.filter((d) => !d.when || d.when === "advantage")
  .map((d) => `${d.dice || d.average} ${d.type}${d.when === "advantage" ? tr(" (bei Vorteil)", " (with Advantage)") : ""}`)
  .join(" + ");

const MODE_LABELS: Record<RollMode, () => string> = {
  normal: () => tr("Normal", "Normal"),
  adv: () => tr("Vorteil", "Advantage"),
  dis: () => tr("Nachteil", "Disadvantage"),
};

export interface MonsterActionsProps {
  edition: Ruleset;
  /**
   * The campaign's "monsters" area, from monsterAutomation(campaignId, loadedCampaignId, settings.automation).
   * true/false are accepted for callers that already resolved the policy (true = solo or on).
   */
  automation: MonsterAutomation | boolean;
  campaignId?: string | null;
  /**
   * Possible targets with a known AC (e.g. the initiative list); without one the DM compares the total.
   * Their conditions drive Advantage, Disadvantage and within-5-ft Critical Hits while conditionsEnabled.
   */
  targets?: (Pick<Combatant, "id" | "name" | "ac" | "hp"> & { conditions?: string[] })[];
  /** The campaign's "conditions" automation area (conditionsAuto); default true. */
  conditionsEnabled?: boolean;
  /** Adds the selected monster to the encounter; the button is hidden without it. */
  onAddCombatant?: (combatant: Combatant) => void;
  /**
   * Subtracts confirmed damage from a target's HP; resolves true once saved. Pass it only while the
   * campaign's "damage" area is on – without it the panel stays on the manual path (no apply button).
   */
  onApply?: (id: string, amount: number, expectedAc: number | undefined) => Promise<boolean>;
}

interface LastRoll { id: string; attack: MonsterAttack; roll: MonsterAttackRoll; targetId?: string; targetName?: string; targetAc?: number }
/** The last recharge check the DM asked for; display only – spent/available is never stored. */
interface LastRecharge { recharge: MonsterRecharge; value: number; success: boolean; hidden: boolean }

const rechargeFaces = (r: MonsterRecharge) => (r.min === 6 ? "6" : `${r.min}–6`);
type ApplyView = { id: string; state: "pending" | "failed" | "applied"; amount?: number };

const DECISIONS: [HitDecision, () => string][] = [["hit", () => tr("Treffer", "Hit")], ["miss", () => tr("Verfehlt", "Miss")]];
const MODIFIERS: [Modifier, () => string][] = [
  ["none", () => tr("normal", "normal")],
  ["resistant", () => tr("Resistenz (halbiert)", "Resistance (half)")],
  ["vulnerable", () => tr("Anfälligkeit (doppelt)", "Vulnerability (double)")],
  ["immune", () => tr("Immunität (kein Schaden)", "Immunity (no damage)")],
];
const BLOCKS: Record<ApplyBlock, () => string> = {
  "no-target": () => tr("Das Ziel ist nicht mehr in der Initiative – Schaden bitte manuell eintragen.", "The target is no longer in the initiative – apply the damage manually."),
  "no-hp": () => tr("Ziel hat keine TP-Werte – Schaden bitte manuell eintragen.", "Target has no HP – apply the damage manually."),
  decide: () => tr("Treffer oder Verfehlt wählen.", "Choose Hit or Miss."),
  miss: () => tr("Verfehlt – kein Schaden.", "Miss – no damage."),
  "not-rolled": () => tr("Als Treffer gewertet, aber es wurde kein Schaden gewürfelt – bitte selbst würfeln und manuell eintragen.",
    "Counted as a hit, but no damage was rolled – roll it yourself and apply it manually."),
  "critical-unrolled": () => tr("Kritischer Treffer: Schadenswürfel verdoppeln und manuell eintragen.", "Critical Hit: double the damage dice and apply manually."),
  "no-damage": () => tr("Nach den Anpassungen bleibt kein Schaden.", "No damage left after adjustments."),
};

export default function MonsterActions({ edition, automation, campaignId, targets = [], conditionsEnabled = true, onAddCombatant, onApply }: MonsterActionsProps) {
  const locale = getLocale();
  const source = srdSource(edition, locale);
  const { data: monsters, error } = useSrdSnapshot(edition, locale, loadMonsters);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>();
  const [choice, setChoice] = useState<AttackModeChoice>("auto");
  const [distance, setDistance] = useState<TargetDistance | "">("");
  const [targetId, setTargetId] = useState("");
  const [hidden, setHidden] = useState(false);
  const [last, setLast] = useState<LastRoll>();
  const [lastRecharge, setLastRecharge] = useState<LastRecharge>();
  // Hit decision and per-type damage adjustments belong to one roll; a new roll starts from the suggestion.
  const [decision, setDecision] = useState<{ id: string; value: HitDecision; ac: number | undefined }>();
  const [modifiers, setModifiers] = useState<{ id: string; value: Record<string, Modifier> }>();
  const [applyView, setApplyView] = useState<ApplyView>();
  // One gate per panel: blocks a double click, a second apply while a write is pending and re-applying a roll.
  const [gate] = useState(applyGate);

  const state: MonsterAutomation = automation === true ? "on" : automation === false ? "off" : automation;
  const automatic = state === "on" || state === "solo";
  const monster = monsters?.find((m) => m.id === selectedId);
  const needle = query.trim().toLowerCase();
  const matches = needle && monsters ? monsters.filter((m) => m.name.toLowerCase().includes(needle)).slice(0, 8) : [];
  const withAc = targets.filter((t) => t.ac !== undefined);
  const target = withAc.find((t) => t.id === targetId);
  const fmt = (n: number) => n.toLocaleString(formatLocale());

  // The distance is never assumed and belongs to one attacker/target pair: reset it when either changes.
  const select = (m: SrdMonster) => {
    if (gate.pending()) return;
    setSelectedId(m.id); setQuery(""); setLast(undefined); setLastRecharge(undefined); setDistance("");
  };
  const pickTarget = (id: string) => { setTargetId(id); setDistance(""); };
  const sees = monster ? monsterSeesInvisible(monster) : false;
  const planFor = (c: AttackModeChoice) => targetAttackPlan({
    choice: c, conditions: target?.conditions, ruleset: edition, distance: distance || undefined, conditionsEnabled, seesInvisible: sees,
  });
  const plan = planFor(choice);
  const autoPlan = planFor("auto");
  const distanceMatters = conditionsEnabled && !!target && (autoPlan.needsDistance || !!distance);
  const invisibleSeen = conditionsEnabled && sees && !!target?.conditions?.includes("Invisible");
  const conditionNotes = conditionsEnabled && !!target && (autoPlan.advantage.length > 0 || autoPlan.disadvantage.length > 0
    || autoPlan.needsDistance || plan.critOnHit || invisibleSeen);
  const mode = plan.mode;
  const names = (list: string[]) => list.map((c) => term(c, edition)).join(", ");

  const rollAttack = (attack: MonsterAttack) => {
    // A new roll would replace the one whose damage is being written; wait for the write to settle.
    if (!automatic || !monster || gate.pending()) return;
    const roll = rollMonsterAttack(attack, { mode, targetAc: target?.ac, critOnHit: plan.critOnHit });
    const label = `${monster.name}: ${attack.name}`;
    const base = { characterName: monster.name, campaignId: campaignId ?? null, edition, hidden };
    emitRoll({ ...base, result: roll.attack, label, kind: "attack" });
    for (const { part, result } of roll.damage) emitRoll({ ...base, result, label: `${label} · ${part.type}`, kind: "damage" });
    setLast({ id: crypto.randomUUID(), attack, roll, targetId: target?.id, targetName: target?.name, targetAc: target?.ac });
  };

  // Only when the DM asks: one d6, shown and logged like any roll. Whether the action is spent stays with the DM.
  const checkRecharge = (recharge: MonsterRecharge) => {
    if (!automatic || !monster) return;
    const { result, success } = rollRecharge(recharge);
    emitRoll({ result, label: `${monster.name}: ${recharge.name} (${recharge.label})`, kind: "other",
      characterName: monster.name, campaignId: campaignId ?? null, edition, hidden });
    setLastRecharge({ recharge, value: result.total, success, hidden });
  };

  // The roll keeps its own target: picking another one afterwards never redirects the damage.
  const rolledTarget = last?.targetId ? targets.find((t) => t.id === last.targetId) : undefined;
  const lastDecision = last && decision?.id === last.id ? decision : undefined;
  const lastModifiers = last && modifiers?.id === last.id ? modifiers.value : {};
  const view = last && applyView?.id === last.id ? applyView : undefined;
  const busy = applyView?.state === "pending";
  const canApply = automatic && !!onApply && !!last?.targetId;
  const applyPlan = canApply && last
    ? monsterApplyPlan(last.attack, last.roll, { target: rolledTarget, decision: lastDecision, modifiers: lastModifiers })
    : undefined;
  const locked = busy || view?.state === "applied";

  const apply = async () => {
    if (!onApply || !last || !applyPlan || applyPlan.blocked || applyPlan.amount === undefined || !last.targetId) return;
    const { id, targetId: to } = last;
    if (gate.pending() || gate.done(id)) return;
    const amount = applyPlan.amount;
    setApplyView({ id, state: "pending", amount });
    const outcome = await gate.run(id, () => onApply(to, amount, rolledTarget?.ac));
    if (outcome === "skipped") return;
    // Functional update: only the roll that was written is marked, never a newer one.
    setApplyView((v) => (v?.id === id ? { id, state: outcome === "applied" ? "applied" : "failed", amount } : v));
  };

  const add = () => {
    if (!automatic || !monster || !onAddCombatant) return;
    const { combatant, roll } = toCombatant(monster, crypto.randomUUID());
    emitRoll({ result: roll, label: `Initiative ${monster.name}`, kind: "initiative", characterName: monster.name, campaignId: campaignId ?? null, hidden });
    onAddCombatant(combatant);
  };

  if (error) return <p className="card" role="alert">{tr("Monsterdaten konnten nicht geladen werden.", "Could not load monster data.")}</p>;
  if (!monsters) return <p className="muted" role="status">{tr("Monster werden geladen …", "Loading monsters …")}</p>;

  const attacks = monster ? monsterAttacks(monster) : [];
  const stats = monster ? monsterCombatStats(monster) : undefined;
  const sections = [...new Set(attacks.map((a) => a.section))];
  const recharges = monster ? monsterRecharges(monster) : [];

  return (
    <section className="card monster-actions" aria-label={tr("Monsteraktionen", "Monster actions")}>
      <h2>{tr("Monsteraktionen", "Monster actions")}</h2>
      <div className="monster-pick">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
          aria-label={tr("SRD-Monster suchen", "Search SRD monsters")} placeholder={tr("SRD-Monster suchen …", "Search SRD monsters …")} />
        {matches.length > 0 && (
          <ul className="monster-matches">
            {matches.map((m) => (
              <li key={m.id}><button type="button" onClick={() => select(m)}>
                <strong>{m.name}</strong> <span className="muted">{tr("HG", "CR")} {m.cr}</span>
              </button></li>
            ))}
          </ul>
        )}
      </div>

      {state === "loading" && <p className="muted" role="status">{tr("Kampagneneinstellungen werden geladen …", "Loading campaign settings …")}</p>}
      {state === "off" && (
        <p className="monster-manual">{tr(
          "Automatik für Monsteraktionen ist in dieser Kampagne aus. Würfle selbst mit den Werten unten.",
          "Monster action automation is off in this campaign. Roll yourself with the values below.")}</p>
      )}

      {monster && stats && (
        <>
          <div className="monster-head">
            <div>
              <strong>{monster.name}</strong>
              <small>{monster.classification} · {tr("HG", "CR")} {monster.cr}</small>
            </div>
            <span>{tr("RK", "AC")} {stats.ac ?? "—"} · {tr("TP", "HP")} {stats.hp ?? "—"} · {tr("Init.", "Init.")} {fmtMod(stats.initiativeBonus)}</span>
            {automatic && onAddCombatant && <button type="button" onClick={add}>{tr("＋ Zur Initiative", "＋ Add to initiative")}</button>}
          </div>

          {automatic && (attacks.length > 0 || recharges.length > 0) && (
            <div className="monster-options">
              {attacks.length > 0 && <>
              <label>{tr("Wurf", "Roll")}
                <select value={choice} onChange={(e) => setChoice(e.target.value as AttackModeChoice)}>
                  <option value="auto">{conditionsEnabled
                    ? tr(`Automatisch: ${MODE_LABELS[autoPlan.mode]()}`, `Automatic: ${MODE_LABELS[autoPlan.mode]()}`)
                    : MODE_LABELS.normal()}</option>
                  {(conditionsEnabled ? (["normal", "adv", "dis"] as const) : (["adv", "dis"] as const))
                    .map((m) => <option key={m} value={m}>{MODE_LABELS[m]()}</option>)}
                </select>
              </label>
              <label>{tr("Ziel", "Target")}
                <select value={targetId} onChange={(e) => pickTarget(e.target.value)}>
                  <option value="">{tr("RK unbekannt", "AC unknown")}</option>
                  {withAc.map((t) => <option key={t.id} value={t.id}>{t.name} ({tr("RK", "AC")} {t.ac})</option>)}
                </select>
              </label>
              {distanceMatters && (
                <label>{tr("Abstand zum Ziel", "Distance to target")}
                  <select value={distance} onChange={(e) => setDistance(e.target.value as TargetDistance | "")}>
                    <option value="">{tr("Nicht angegeben", "Not given")}</option>
                    <option value="within5">{tr("Bis 1,5 m (5 ft)", "Within 5 ft")}</option>
                    <option value="beyond5">{tr("Weiter als 1,5 m (5 ft)", "Beyond 5 ft")}</option>
                  </select>
                </label>
              )}
              </>}
              {campaignId && <label className="monster-hidden"><input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} />
                {tr("Verdeckt würfeln", "Roll hidden")}</label>}
            </div>
          )}
          {automatic && attacks.length > 0 && conditionNotes && (
            <ul className="monster-conditions" aria-label={tr("Zustände des Ziels", "Target conditions")}>
              {autoPlan.advantage.length > 0 && <li>{tr("Vorteil durch", "Advantage from")} {names(autoPlan.advantage)}</li>}
              {autoPlan.disadvantage.length > 0 && <li>{tr("Nachteil durch", "Disadvantage from")} {names(autoPlan.disadvantage)}</li>}
              {autoPlan.advantage.length > 0 && autoPlan.disadvantage.length > 0 && <li>{tr("Vorteil und Nachteil heben sich auf.", "Advantage and Disadvantage cancel.")}</li>}
              {!plan.automatic && <li>{tr(`Manuell gewählt: ${MODE_LABELS[plan.mode]()}`, `Manual choice: ${MODE_LABELS[plan.mode]()}`)}</li>}
              {plan.critOnHit && <li className="monster-crit-note">{tr("Treffer sind Critical Hits (Ziel bis 1,5 m, gelähmt oder bewusstlos).", "Hits are Critical Hits (target within 5 ft, Paralyzed or Unconscious).")}</li>}
              {autoPlan.needsDistance && <li>{tr("Abstand angeben: Er entscheidet über Liegend und über Critical Hits gegen gelähmte oder bewusstlose Ziele.", "Give the distance: it decides Prone and Critical Hits against Paralyzed or Unconscious targets.")}</li>}
              {invisibleSeen && <li>{tr("Blindsicht oder Wahrer Blick: Unsichtbar wird nicht angerechnet – prüfe die Reichweite.", "Blindsight or Truesight: Invisible is not counted – check the range.")}</li>}
            </ul>
          )}

          {sections.map((section) => (
            <div key={section} className="monster-section">
              <h3>{SECTION_LABELS[section]()}</h3>
              {attacks.filter((a) => a.section === section).map((attack, i) => (
                <div key={`${attack.name}-${i}`} className="monster-attack">
                  <div>
                    <strong>{attack.name}</strong>
                    <small>{fmtMod(attack.bonus)} · {damageText(attack) || tr("kein Schaden", "no damage")}</small>
                  </div>
                  {automatic
                    ? <button type="button" className="primary" disabled={busy} data-attack={attack.name} onClick={() => rollAttack(attack)}>{tr("Würfeln", "Roll")}</button>
                    : <code className="monster-manual-dice">{tr("1W20", "1d20")}{fmtMod(attack.bonus)}</code>}
                </div>
              ))}
            </div>
          ))}
          {!attacks.length && <p className="muted">{tr("Keine Angriffe mit Angriffswurf – siehe Werteblock.", "No attacks with an attack roll – see the stat block.")}</p>}

          {recharges.length > 0 && (
            <div className="monster-section monster-recharge" aria-label={tr("Aufladung", "Recharge")}>
              <h3>{tr("Aufladung", "Recharge")}</h3>
              {recharges.map((recharge, i) => (
                <div key={`${recharge.name}-${i}`} className="monster-attack">
                  <div>
                    <strong>{recharge.name}</strong>
                    <small>{recharge.label} · {SECTION_LABELS[recharge.section]()}</small>
                  </div>
                  {automatic
                    ? <button type="button" data-recharge={recharge.name} onClick={() => checkRecharge(recharge)}>
                      {tr("Aufladung würfeln", "Roll recharge")}</button>
                    : <code className="monster-manual-dice">{tr("1W6", "1d6")}: {rechargeFaces(recharge)}</code>}
                </div>
              ))}
              {automatic && lastRecharge && (
                <p className={`monster-recharge-result ${lastRecharge.success ? "ok" : "miss"}`} role="status"
                  data-recharge-result={lastRecharge.success ? "success" : "failure"}>
                  <strong>{lastRecharge.recharge.name}: {fmt(lastRecharge.value)}</strong>{" "}
                  {lastRecharge.success
                    ? tr(`– aufgeladen (${rechargeFaces(lastRecharge.recharge)})`, `– recharged (${rechargeFaces(lastRecharge.recharge)})`)
                    : tr(`– nicht aufgeladen (${rechargeFaces(lastRecharge.recharge)} nötig)`, `– not recharged (needs ${rechargeFaces(lastRecharge.recharge)})`)}
                  {lastRecharge.hidden && <small className="muted"> {tr("· verdeckt", "· hidden")}</small>}
                </p>
              )}
              <small className="muted">{automatic
                ? tr("Nur auf Anfrage: ein W6. Ob die Aktion verbraucht oder verfügbar ist, verfolgt die SL – es wird nichts gespeichert.",
                  "Only on request: one d6. Whether the action is spent or available is tracked by the GM – nothing is stored.")
                : tr("Solange die Aktion verbraucht ist, würfle zu Beginn des Monsterzugs selbst 1W6; bei der angegebenen Augenzahl ist sie wieder verfügbar.",
                  "While the action is spent, roll 1d6 yourself at the start of the monster's turn; on the listed faces it is available again.")}</small>
            </div>
          )}

          {last && (
            <div className={`monster-result${last.roll.critical ? " crit" : ""}${last.roll.hit === false ? " miss" : ""}`} role="status">
              <strong>{last.attack.name}: {fmt(last.roll.attack.total)}</strong>
              <span>
                {last.roll.critical ? tr("Kritischer Treffer", "Critical Hit")
                  : last.roll.criticalIfHit ? tr("Bei Treffer kritisch: Schadenswürfel verdoppeln", "Critical if it hits: double the damage dice")
                  : last.roll.hit === true ? tr(`Treffer gegen ${last.targetName} (RK ${last.targetAc})`, `Hit vs ${last.targetName} (AC ${last.targetAc})`)
                    : last.roll.hit === false ? tr("Verfehlt", "Miss") : tr("Mit der RK des Ziels vergleichen", "Compare with the target's AC")}
              </span>
              {last.roll.damage.length > 0 && (
                <span>{tr("Schaden", "Damage")} {fmt(last.roll.total)}: {last.roll.damage.map((d) => `${fmt(d.result.total)} ${d.part.type}`).join(" + ")}</span>
              )}
              {last.attack.damage.some((d) => d.when === "alternative" || d.when === "conditional") && (
                <small>{tr("Bedingter oder alternativer Schaden: siehe Werteblock, die SL entscheidet.", "Conditional or alternative damage: see the stat block, the GM decides.")}</small>
              )}
            </div>
          )}

          {last && applyPlan && (
            <div className="monster-apply" aria-label={tr("Schaden anwenden", "Apply damage")}>
              <strong>{tr(`Ziel des Wurfs: ${last.targetName}`, `Target of the roll: ${last.targetName}`)}</strong>
              {rolledTarget && rolledTarget.ac !== last.targetAc && (
                <small className="monster-apply-stale">{tr(`RK seit dem Wurf geändert (${last.targetAc ?? "–"} → ${rolledTarget.ac ?? "–"}) – Treffer neu bewertet.`,
                  `AC changed since the roll (${last.targetAc ?? "–"} → ${rolledTarget.ac ?? "–"}) – hit re-evaluated.`)}</small>
              )}
              {rolledTarget && (
                <div className="monster-apply-decision" role="radiogroup" aria-label={tr("Treffer-Entscheidung", "Hit decision")}>
                  {DECISIONS.map(([key, text]) => (
                    <button key={key} type="button" role="radio" aria-checked={applyPlan.decision === key} disabled={locked}
                      data-decision={key} className={applyPlan.decision === key ? "chip on" : "chip"}
                      onClick={() => setDecision({ id: last.id, value: key, ac: rolledTarget.ac })}>
                      {text()}{applyPlan.suggested === key && tr(" (Vorschlag)", " (suggested)")}
                    </button>
                  ))}
                </div>
              )}
              {applyPlan.decision === "hit" && applyPlan.parts.map((p) => (
                <label key={p.type} className="monster-apply-modifier">{tr(`${p.type}: ${fmt(p.rolled)} – Anpassung des Ziels`, `${p.type}: ${fmt(p.rolled)} – target's adjustment`)}
                  <select value={lastModifiers[p.type] ?? "none"} disabled={locked} data-damage-type={p.type}
                    onChange={(e) => setModifiers({ id: last.id, value: { ...lastModifiers, [p.type]: e.target.value as Modifier } })}>
                    {MODIFIERS.map(([key, text]) => <option key={key} value={key}>{text()}</option>)}
                  </select>
                </label>
              ))}
              {applyPlan.decision === "hit" && applyPlan.manualRiders > 0 && (
                <small className="muted">{tr("Bedingter oder alternativer Schaden ist nicht enthalten.", "Conditional or alternative damage is not included.")}</small>
              )}
              {view?.state === "applied"
                ? <p className="monster-apply-done" role="status">{tr(`✓ ${fmt(view.amount ?? 0)} Schaden auf ${last.targetName} angewendet`,
                  `✓ Applied ${fmt(view.amount ?? 0)} damage to ${last.targetName}`)}</p>
                : applyPlan.blocked
                  ? <small className="muted monster-apply-blocked" data-blocked={applyPlan.blocked}>{BLOCKS[applyPlan.blocked]()}</small>
                  : (
                    <button type="button" className="primary monster-apply-button" aria-busy={busy || undefined} disabled={busy} onClick={apply}>
                      {busy ? tr("Wird angewendet…", "Applying…")
                        : view?.state === "failed" ? tr(`Erneut versuchen: ${fmt(applyPlan.amount!)} Schaden auf ${last.targetName}`, `Retry: apply ${fmt(applyPlan.amount!)} damage to ${last.targetName}`)
                        : tr(`${fmt(applyPlan.amount!)} Schaden auf ${last.targetName} anwenden`, `Apply ${fmt(applyPlan.amount!)} damage to ${last.targetName}`)}
                    </button>
                  )}
              {view?.state === "failed" && (
                <p className="error" role="alert">{tr("Schaden konnte nicht angewendet werden – bitte TP prüfen und erneut versuchen. Es wird nicht neu gewürfelt.",
                  "Couldn’t apply the damage – check the HP and try again. Nothing is rerolled.")}</p>
              )}
              {hidden && <small className="muted">{tr("Angewendeter Schaden ist in der Initiative für alle sichtbar.", "Applied damage is visible to everyone in the initiative.")}</small>}
            </div>
          )}

          <details className="monster-statblock">
            <summary>{tr("Werteblock", "Stat block")}</summary>
            <p lang={locale}>{monster.statBlock}</p>
          </details>
        </>
      )}

      <p className="muted small">
        {tr("Spielwerte aus dem SRD", "Stat blocks from SRD")} {source.version} · <Link to="/about">{tr("CC BY 4.0 und Quellen", "CC BY 4.0 and sources")}</Link>
      </p>
    </section>
  );
}
