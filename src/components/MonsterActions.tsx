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
  monsterAttacks, monsterCombatStats, monsterSeesInvisible, rollMonsterAttack, targetAttackPlan, toCombatant,
  type AttackModeChoice, type MonsterAttack, type MonsterAttackRoll, type MonsterAutomation, type MonsterSection,
  type SrdMonster, type TargetDistance,
} from "../lib/monsterActions";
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
  targets?: (Pick<Combatant, "id" | "name" | "ac"> & { conditions?: string[] })[];
  /** The campaign's "conditions" automation area (conditionsAuto); default true. */
  conditionsEnabled?: boolean;
  /** Adds the selected monster to the encounter; the button is hidden without it. */
  onAddCombatant?: (combatant: Combatant) => void;
}

interface LastRoll { attack: MonsterAttack; roll: MonsterAttackRoll; targetName?: string; targetAc?: number }

export default function MonsterActions({ edition, automation, campaignId, targets = [], conditionsEnabled = true, onAddCombatant }: MonsterActionsProps) {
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

  const state: MonsterAutomation = automation === true ? "on" : automation === false ? "off" : automation;
  const automatic = state === "on" || state === "solo";
  const monster = monsters?.find((m) => m.id === selectedId);
  const needle = query.trim().toLowerCase();
  const matches = needle && monsters ? monsters.filter((m) => m.name.toLowerCase().includes(needle)).slice(0, 8) : [];
  const withAc = targets.filter((t) => t.ac !== undefined);
  const target = withAc.find((t) => t.id === targetId);
  const fmt = (n: number) => n.toLocaleString(formatLocale());

  // The distance is never assumed and belongs to one attacker/target pair: reset it when either changes.
  const select = (m: SrdMonster) => { setSelectedId(m.id); setQuery(""); setLast(undefined); setDistance(""); };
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
    if (!automatic || !monster) return;
    const roll = rollMonsterAttack(attack, { mode, targetAc: target?.ac, critOnHit: plan.critOnHit });
    const label = `${monster.name}: ${attack.name}`;
    const base = { characterName: monster.name, campaignId: campaignId ?? null, edition, hidden };
    emitRoll({ ...base, result: roll.attack, label, kind: "attack" });
    for (const { part, result } of roll.damage) emitRoll({ ...base, result, label: `${label} · ${part.type}`, kind: "damage" });
    setLast({ attack, roll, targetName: target?.name, targetAc: target?.ac });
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

          {automatic && attacks.length > 0 && (
            <div className="monster-options">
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
                    ? <button type="button" className="primary" onClick={() => rollAttack(attack)}>{tr("Würfeln", "Roll")}</button>
                    : <code className="monster-manual-dice">{tr("1W20", "1d20")}{fmtMod(attack.bonus)}</code>}
                </div>
              ))}
            </div>
          ))}
          {!attacks.length && <p className="muted">{tr("Keine Angriffe mit Angriffswurf – siehe Werteblock.", "No attacks with an attack roll – see the stat block.")}</p>}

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
