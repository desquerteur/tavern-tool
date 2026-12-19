// DM panel for area damage spells (Fireball, Lightning Bolt, Burning Hands, Thunderwave, Cone of Cold)
// in the initiative tracker, campaign automation area "damage". The DM ticks the targets explicitly –
// nothing is inferred from a map. The pure engine in src/lib/areaDamage.ts rolls the damage once for
// the whole group and one save per target (Dexterity or Constitution, as the spell says); the DM can
// override every outcome and damage adjustment. All hits go out in one atomic onApply batch on an
// explicit click. Spell slots stay on the players' sheets;
// with condition automation on, known conditions preset automatic failure and Disadvantage (Dexterity
// saves only) and Resistance (any save). Thunderwave's push is shown, never moved. See style.md.
import { useRef, useState } from "react";
import { tr, formatLocale } from "../i18n/locale";
import { term } from "../i18n/terms";
import { spellName } from "../i18n/reference";
import { rollDie } from "../lib/dice";
import { emitRoll } from "../lib/rollEvents";
import type { Combatant } from "../lib/types";
import type { Ruleset } from "../rules/types";
import {
  AREA_SPELLS, areaDamageRollResult, castAreaSpell, planApply, resolveArea, saveRollResults, saveSuggestion, slotLevels,
  type ApplyPlan, type AreaShape, type AreaCast, type AreaRow, type Hit, type Modifier, type SaveMode, type SaveOutcome, type SaveSuggestion,
  type TargetChoice,
} from "../lib/areaDamage";
import "./AreaDamagePanel.css";

export interface AreaDamagePanelProps {
  combatants: Combatant[];
  ruleset: Ruleset;
  campaignId?: string;
  /** Campaign condition automation (conditionsAuto()). Off: no presets from conditions. */
  conditionsEnabled: boolean;
  /** Applies every hit in one atomic write. true marks the cast applied; false or a rejection
   *  keep it open for a retry. Only targets with tracked HP and damage above 0 are sent. */
  onApply: (hits: Hit[]) => Promise<boolean>;
}

interface Shown {
  key: string;
  cast: AreaCast;
  /** Names at cast time, so a removed combatant still reads in the result. */
  names: Record<string, string>;
  suggestions: Record<string, SaveSuggestion>;
  /** Targets with tracked HP at cast time: only these are applied, and all of them must still be. */
  tracked: string[];
}
type ApplyState = { key: string; state: "pending" | "failed" | "applied" };

const num = (value: string | undefined) => (value === undefined || value.trim() === "" ? undefined : Number(value));

const modeLabel = (mode: SaveMode) => mode === "advantage" ? tr("Vorteil", "Advantage")
  : mode === "disadvantage" ? tr("Nachteil", "Disadvantage") : tr("normal", "normal");

const modifierLabel = (m: Modifier) => m === "resistant" ? tr("Resistenz (halbiert)", "Resistance (half)")
  : m === "vulnerable" ? tr("Anfälligkeit (doppelt)", "Vulnerability (double)")
  : m === "immune" ? tr("Immunität (kein Schaden)", "Immunity (no damage)") : tr("keine", "none");

const areaText = (area: AreaShape) => area === "sphere20" ? tr("Kugel mit 6 m (20 ft) Radius", "20-foot-radius Sphere")
  : area === "line100x5" ? tr("Linie, 30 m (100 ft) lang und 1,5 m (5 ft) breit", "100-foot-long, 5-foot-wide Line")
  : area === "cone15" ? tr("Kegel von 4,5 m (15 ft), von dir ausgehend", "15-foot Cone from the caster")
  : area === "cube15" ? tr("Würfel mit 4,5 m (15 ft) Kantenlänge, von dir ausgehend", "15-foot Cube from the caster")
  : tr("Kegel von 18 m (60 ft), von dir ausgehend", "60-foot Cone from the caster");

/** Feet to the metres the German SRD uses (5 ft = 1,5 m). */
const metres = (feet: number) => (feet * 0.3).toLocaleString("de-DE", { maximumFractionDigits: 1 });

const errorText = (code: string) => code === "slot-level" ? tr("Bitte den verbrauchten Zauberplatz wählen.", "Choose the expended spell slot.")
  : code === "save-dc" ? tr("Bitte den Zauberrettungswurf-SG (1–40) eingeben.", "Enter the spell save DC (1–40).")
  : code === "no-targets" ? tr("Bitte mindestens ein Ziel ankreuzen.", "Tick at least one target.")
  : code === "save-bonus" ? tr("Rettungswurfboni müssen ganze Zahlen von −10 bis 30 sein.", "Save bonuses must be whole numbers from −10 to 30.")
  : tr("Zauber konnte nicht gewürfelt werden.", "Couldn’t roll the spell.");

export function AreaDamagePanel({ combatants, ruleset, campaignId, conditionsEnabled, onApply }: AreaDamagePanelProps) {
  const spells = AREA_SPELLS[ruleset];
  const [spellKey, setSpellKey] = useState(spells[0].name);
  const spell = spells.find(s => s.name === spellKey) ?? spells[0];
  const [slot, setSlot] = useState("");
  const [dc, setDc] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [bonus, setBonus] = useState<Record<string, string>>({});
  // Manual choices override the condition presets per target until the DM resets them.
  const [manualMode, setManualMode] = useState<Record<string, SaveMode>>({});
  const [manualFail, setManualFail] = useState<Record<string, boolean>>({});
  const [shown, setShown] = useState<Shown>();
  const [choices, setChoices] = useState<Record<string, TargetChoice>>({});
  const [error, setError] = useState("");
  const [applyState, setApplyState] = useState<ApplyState>();
  // Guards a double click, a re-render or a stale cast from applying a batch twice.
  const applied = useRef(new Set<string>());
  const pending = useRef<string | null>(null);

  const n = (v: number) => v.toLocaleString(formatLocale());
  const byId = new Map(combatants.map(c => [c.id, c]));
  const suggestion = (c: Combatant) => saveSuggestion(c.conditions, ruleset, conditionsEnabled, spell.save);
  const modeOf = (c: Combatant) => Object.hasOwn(manualMode, c.id) ? manualMode[c.id] : suggestion(c).mode;
  const failOf = (c: Combatant) => Object.hasOwn(manualFail, c.id) ? manualFail[c.id] : suggestion(c).autoFail;
  const busy = applyState?.state === "pending";
  const label = spellName(spell.name, ruleset);
  const typeLabel = (type: string) => term(type[0].toUpperCase() + type.slice(1), ruleset);
  const saveLabel = term(spell.save, ruleset);

  const pickSpell = (name: string) => {
    const next = spells.find(s => s.name === name) ?? spells[0];
    setSpellKey(next.name);
    setShown(undefined);
    // A slot below the new spell's level can't cast it; the DM chooses again.
    setSlot(s => { const l = num(s); return l !== undefined && l < next.level ? "" : s; });
    // Presets and manual save choices belong to one ability: no Dexterity choice carries into a Constitution save.
    if (next.save !== spell.save) { setBonus({}); setManualMode({}); setManualFail({}); }
  };

  const toggle = (id: string, on: boolean) =>
    setPicked(p => (on ? (p.includes(id) ? p : [...p, id]) : p.filter(x => x !== id)));

  const cast = () => {
    if (pending.current) return;
    setError("");
    // Target order follows the tracker, not the click order.
    const targets = combatants.filter(c => picked.includes(c.id));
    try {
      const result = castAreaSpell({ spell, slotLevel: num(slot), dc: num(dc), targets: targets.map(c => ({
        id: c.id, bonus: num(bonus[c.id]), mode: modeOf(c), autoFail: failOf(c),
      })) }, rollDie);
      const key = crypto.randomUUID();
      const names = Object.fromEntries(targets.map(c => [c.id, c.name]));
      const suggestions = Object.fromEntries(targets.map(c => [c.id, suggestion(c)]));
      emitRoll({ result: areaDamageRollResult(result), label: `${spell.name} · ${spell.type}`, kind: "damage",
        characterName: spell.name, campaignId: campaignId ?? null });
      for (const s of saveRollResults(result)) {
        emitRoll({ result: s.result, label: `${spell.name} · ${spell.save} save · ${names[s.id]}`, kind: "save",
          characterName: names[s.id], campaignId: campaignId ?? null });
      }
      const tracked = targets.filter(c => c.hp !== undefined && Number.isFinite(c.hp)).map(c => c.id);
      setShown({ key, cast: result, names, suggestions, tracked });
      setChoices(Object.fromEntries(targets.map(c => [c.id, { modifier: suggestions[c.id].modifier }])));
      setApplyState(undefined);
    } catch (e) {
      setError(errorText((e as Error).message));
    }
  };

  const rows: AreaRow[] = shown ? resolveArea(shown.cast, choices) : [];
  const plan: ApplyPlan = shown ? planApply(rows, shown.tracked, combatants) : { ok: true, hits: [] };
  const hits: Hit[] = plan.ok ? plan.hits : [];
  const blocked = !plan.ok && plan.reason === "roster-changed" ? plan.ids : [];
  const undecided = !plan.ok && plan.reason === "undecided";
  const done = !!shown && (applyState?.key === shown.key && applyState.state === "applied");
  const failed = !!shown && applyState?.key === shown.key && applyState.state === "failed";
  const applyStateAttr = !shown ? undefined : done ? "applied" : busy ? "pending" : blocked.length ? "blocked"
    : undecided ? "undecided" : !hits.length ? "empty" : failed ? "failed" : "ready";
  const sum = hits.reduce((a, h) => a + h.amount, 0);

  const apply = async () => {
    if (!shown || done || !plan.ok || !hits.length) return;
    if (applied.current.has(shown.key) || pending.current) return;
    const key = shown.key;
    const batch = hits;
    pending.current = key;
    setApplyState({ key, state: "pending" });
    let ok = false;
    try {
      ok = (await onApply(batch)) === true;
    } catch {
      ok = false;
    }
    pending.current = null;
    if (ok) applied.current.add(key);
    // Functional update: a newer cast keeps its own state.
    setApplyState(s => (s && s.key !== key ? s : { key, state: ok ? "applied" : "failed" }));
  };

  const choose = (id: string, patch: TargetChoice) => setChoices(c => ({ ...c, [id]: { ...c[id], ...patch } }));
  const locked = done || busy;

  return (
    <details className="card add-card area-damage" data-testid="area-damage">
      <summary>{tr("✦ Flächenzauber", "✦ Area spell")}</summary>
      <div className="area-damage-body">
        <div className="add-form">
          <label className="half">{tr("Zauber", "Spell")}
            <select data-testid="area-spell" value={spell.name} disabled={busy}
              onChange={e => pickSpell(e.target.value)}>
              {spells.map(s => <option key={s.name} value={s.name}>{spellName(s.name, ruleset)}</option>)}
            </select>
          </label>
          <label className="half">{tr("Verbrauchter Zauberplatz", "Expended slot")}
            <select data-testid="area-slot" value={slot} disabled={busy} onChange={e => setSlot(e.target.value)} required>
              <option value="">{tr("Grad wählen", "Choose level")}</option>
              {slotLevels(spell).map(l =>
                <option key={l} value={l}>{tr(`Grad ${l}`, `Level ${l}`)}</option>)}
            </select>
          </label>
          <label className="half">{tr("Zauberrettungswurf-SG", "Spell save DC")}
            <input data-testid="area-dc" type="number" min="1" max="40" inputMode="numeric" value={dc} disabled={busy}
              onChange={e => setDc(e.target.value)} />
          </label>
          <p className="area-damage-note wide">
            {tr(`${label}: ${areaText(spell.area)}. Kreuze die Kreaturen im Bereich selbst an – Karten werden nicht ausgewertet.`,
              `${label}: ${areaText(spell.area)}. Tick the creatures in the area yourself – maps are not read.`)}
            {spell.failPush !== undefined && <span data-testid="area-push-note">{" "}{tr(
              `Bei misslungenem Rettungswurf wird eine Kreatur ${metres(spell.failPush)} m (${spell.failPush} ft) von dir weggestoßen – verschiebe sie selbst.`,
              `On a failed save a creature is pushed ${spell.failPush} feet away from the caster – move it yourself.`)}</span>}
          </p>

          <fieldset className="area-damage-targets wide" disabled={busy}>
            <legend>{tr(`Ziele · ${saveLabel}-Rettungswurf`, `Targets · ${spell.save} save`)}</legend>
            {combatants.length === 0 && <p className="muted">{tr("Noch keine Kampfteilnehmer.", "No combatants yet.")}</p>}
            {combatants.map(c => {
              const on = picked.includes(c.id);
              const sug = suggestion(c);
              const mode = modeOf(c);
              const fail = failOf(c);
              return (
                <div key={c.id} className={on ? "area-damage-target on" : "area-damage-target"} data-testid={`area-target-${c.id}`}>
                  <label className="area-damage-pick">
                    <input type="checkbox" data-testid={`area-pick-${c.id}`} checked={on} onChange={e => toggle(c.id, e.target.checked)} />
                    <span>{c.name}{c.hp !== undefined ? ` · ${tr("TP", "HP")} ${n(c.hp)}` : ""}</span>
                  </label>
                  {on && (
                    <div className="area-damage-target-setup">
                      <label>{tr("Bonus", "Bonus")}
                        <input type="number" inputMode="numeric" data-testid={`area-bonus-${c.id}`} disabled={fail}
                          placeholder={tr("leer = SL", "blank = DM")} value={bonus[c.id] ?? ""}
                          onChange={e => setBonus(b => ({ ...b, [c.id]: e.target.value }))} />
                      </label>
                      <label>{tr("Wurf", "Roll")}
                        <select data-testid={`area-mode-${c.id}`} value={mode} disabled={fail}
                          onChange={e => setManualMode(m => ({ ...m, [c.id]: e.target.value as SaveMode }))}>
                          {(["normal", "advantage", "disadvantage"] as const).map(m => (
                            <option key={m} value={m}>{modeLabel(m)}{m === sug.mode && m !== "normal" ? tr(" · Vorschlag", " · suggested") : ""}</option>
                          ))}
                        </select>
                      </label>
                      <label className="area-damage-check">
                        <input type="checkbox" data-testid={`area-autofail-${c.id}`} checked={fail}
                          onChange={e => setManualFail(m => ({ ...m, [c.id]: e.target.checked }))} />
                        {tr("scheitert automatisch", "fails automatically")}
                      </label>
                      {(sug.failCondition || sug.modeCondition || sug.resistCondition) && (
                        <small className="muted area-damage-reason">
                          {[sug.failCondition && tr(`${term(sug.failCondition, ruleset)}: ${saveLabel}-Rettungswurf scheitert automatisch`,
                              `${sug.failCondition}: fails ${spell.save} saves automatically`),
                            sug.modeCondition && tr(`${term(sug.modeCondition, ruleset)}: Nachteil bei ${saveLabel}-Rettungswürfen`,
                              `${sug.modeCondition}: Disadvantage on ${spell.save} saves`),
                            sug.resistCondition && tr(`${term(sug.resistCondition, ruleset)}: Resistenz gegen jeden Schaden`,
                              `${sug.resistCondition}: Resistance to all damage`),
                          ].filter(Boolean).join(" · ")}
                        </small>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </fieldset>

          <p className="area-damage-note wide">
            {tr("Der Zauberplatz wird hier nicht abgezogen – die Spielerin bzw. der Spieler verbraucht ihn auf dem Charakterbogen.",
              "This panel doesn’t expend the slot – the player expends it on their character sheet.")}
          </p>
          <button type="button" className="primary" data-testid="area-roll" disabled={busy} onClick={cast}>
            {tr(`${label} würfeln (${picked.length} ${picked.length === 1 ? "Ziel" : "Ziele"})`,
              `Roll ${label} (${picked.length} ${picked.length === 1 ? "target" : "targets"})`)}
          </button>
          {error && <p className="error wide" role="alert" data-testid="area-error">{error}</p>}
        </div>

        {shown && (
          <div className="area-damage-result" aria-live="polite" data-testid="area-result">
            <strong>{spellName(shown.cast.spell.name, ruleset)} {tr(`(Grad ${shown.cast.slotLevel})`, `(level ${shown.cast.slotLevel})`)}
              {" · "}{tr("SG", "DC")} {n(shown.cast.dc)}</strong>
            <span data-testid="area-damage-total">
              {tr("Schaden für alle", "Damage for all")}: {shown.cast.damage.dice}{tr("W", "d")}{shown.cast.damage.sides}
              {" "}[{shown.cast.damage.values.map(n).join(", ")}] = {n(shown.cast.damage.total)} {typeLabel(shown.cast.spell.type)}
            </span>
            <ul className="area-damage-rows">
              {rows.map((row) => {
                const s = shown.cast.saves.find(x => x.id === row.id)!;
                const c = byId.get(row.id);
                const name = c?.name ?? shown.names[row.id];
                const line = row.line;
                return (
                  <li key={row.id} data-testid={`area-row-${row.id}`} data-outcome={row.outcome ?? ""}
                    data-amount={row.amount ?? ""}>
                    <strong>{name}</strong>
                    <span>
                      {s.autoFail ? tr("Rettungswurf scheitert automatisch – kein Wurf", "Save fails automatically – no roll")
                        : s.value === undefined ? tr("Kein Bonus – du entscheidest", "No bonus – you decide")
                        : <>{tr("W20", "d20")}{s.mode !== "normal" && ` (${modeLabel(s.mode)})`}{" "}
                          {s.rolls.length > 1 ? `${s.rolls.map(n).join(" / ")} → ${n(s.value)}` : n(s.value)}
                          {" "}{s.bonus! >= 0 ? "+" : "−"} {n(Math.abs(s.bonus!))} = {n(s.total!)} {tr("gegen SG", "vs DC")} {n(shown.cast.dc)}</>}
                    </span>
                    <div className="area-damage-choices" role="radiogroup" aria-label={tr(`Ergebnis für ${name}`, `Outcome for ${name}`)}>
                      {([["fail", tr("misslungen", "failed")], ["success", tr("geschafft", "succeeded")]] as [SaveOutcome, string][]).map(([key, text]) => (
                        <button key={key} type="button" role="radio" aria-checked={row.outcome === key} disabled={locked}
                          data-testid={`area-outcome-${row.id}-${key}`} className={row.outcome === key ? "chip on" : "chip"}
                          onClick={() => choose(row.id, { outcome: key })}>{text}</button>
                      ))}
                      <select aria-label={tr("Schadensanpassung", "Damage adjustment")} data-testid={`area-modifier-${row.id}`}
                        value={row.modifier} disabled={locked} onChange={e => choose(row.id, { modifier: e.target.value as Modifier })}>
                        {(["none", "resistant", "vulnerable", "immune"] as const).map(m => <option key={m} value={m}>{modifierLabel(m)}</option>)}
                      </select>
                    </div>
                    {row.overridden && <small className="muted">{tr("Ergebnis manuell geändert", "Outcome changed manually")}</small>}
                    {row.outcome === "fail" && shown.cast.spell.failPush !== undefined && (
                      <small className="muted" data-testid={`area-push-${row.id}`}>{tr(
                        `Weggestoßen: ${metres(shown.cast.spell.failPush)} m (${shown.cast.spell.failPush} ft) – bitte selbst verschieben`,
                        `Pushed ${shown.cast.spell.failPush} feet away – move it yourself`)}</small>
                    )}
                    {shown.suggestions[row.id]?.modifier !== "none" && row.modifier !== shown.suggestions[row.id]?.modifier && (
                      <small className="muted">{tr("Anpassung manuell geändert", "Adjustment changed manually")}</small>
                    )}
                    <span className="area-damage-total" data-testid={`area-total-${row.id}`}>
                      {!line ? tr("Ergebnis wählen", "Choose an outcome") : <>
                        {n(line.base)}
                        {row.outcome === "success" && <> → {tr("halbiert", "half")} {n(line.afterSave)}
                          {line.savedRoundedDown && tr(` (${n(line.base / 2)} abgerundet)`, ` (${n(line.base / 2)} rounded down)`)}</>}
                        {row.modifier !== "none" && <> → {modifierLabel(row.modifier)} {n(line.amount)}
                          {line.roundedDown && tr(" (abgerundet)", " (rounded down)")}</>}
                        {" = "}<b>{n(line.amount)}</b> {typeLabel(shown.cast.spell.type)}
                        {!done && c && c.hp !== undefined && shown.tracked.includes(row.id) && line.amount > 0 && tr(` · TP ${n(c.hp)} → ${n(Math.max(0, c.hp - line.amount))}`,
                          ` · HP ${n(c.hp)} → ${n(Math.max(0, c.hp - line.amount))}`)}
                      </>}
                      {!c ? " · " + tr("nicht mehr im Kampf", "no longer in combat")
                        : !shown.tracked.includes(row.id) ? " · " + tr("beim Wurf ohne TP – bitte manuell eintragen", "no HP at the roll – apply manually")
                        : c.hp === undefined ? " · " + tr("TP-Wert fehlt", "HP missing") : ""}
                    </span>
                  </li>
                );
              })}
            </ul>
            <button type="button" className="primary" data-testid="area-apply" data-state={applyStateAttr}
              aria-busy={busy || undefined} disabled={done || busy || !plan.ok || !hits.length} onClick={apply}>
              {done ? tr("✓ Angewendet", "✓ Applied")
                : busy ? tr("Wird angewendet…", "Applying…")
                : blocked.length ? tr("Anwenden gesperrt – Ziele geändert", "Apply blocked – targets changed")
                : undecided ? tr("Erst alle Ergebnisse wählen", "Choose every outcome first")
                : !hits.length ? tr("Kein Schaden anzuwenden", "No damage to apply")
                : failed ? tr(`Erneut versuchen: ${n(sum)} Schaden auf ${hits.length} Ziele`, `Retry: apply ${n(sum)} damage to ${hits.length} targets`)
                : tr(`Schaden auf ${hits.length} ${hits.length === 1 ? "Ziel" : "Ziele"} anwenden (gesamt ${n(sum)})`,
                  `Apply damage to ${hits.length} ${hits.length === 1 ? "target" : "targets"} (${n(sum)} total)`)}
            </button>
            {!done && blocked.length > 0 && (
              <p className="error" role="alert" data-testid="area-blocked">{tr(
                `Seit dem Wurf fehlt bei ${blocked.map(id => shown.names[id]).join(", ")} der Eintrag oder der TP-Wert. Es wurde nichts angewendet – bitte neu würfeln oder den Schaden manuell eintragen.`,
                `Since the roll, ${blocked.map(id => shown.names[id]).join(", ")} left the tracker or lost their HP. Nothing was applied – roll again or apply the damage manually.`)}</p>
            )}
            {failed && (
              <p className="error" role="alert" data-testid="area-error">{tr("Schaden konnte nicht angewendet werden – nichts wurde geändert. Bitte TP prüfen und erneut versuchen.",
                "Couldn’t apply the damage – nothing was changed. Check the HP and try again.")}</p>
            )}
          </div>
        )}
      </div>
    </details>
  );
}
