// Reaction controls for one initiative-tracker combatant: the reaction of this round and the Shield spell.
// Self-contained: it changes the combatant only through onPatch and a spell slot only through onSpendSlot.
import { useId, useState } from "react";
import { formatLocale, tr } from "../i18n/locale";
import { spellName } from "../i18n/reference";
import { normalizeRuleset, type SlotRow } from "../rules";
import {
  castShield, effectiveAc, endEffect, markReaction, reactionOf, resetReaction, shieldRule, shieldSlots, shieldVerdict,
  type ReactionCombatant, type ReactionMode,
} from "../rules/reactions";
import "./ReactionControls.css";

export interface ShieldCaster {
  /** The linked sheet's slot rows (rules.spellSlots plus multiclass/pact/Resurgence adjustments). */
  rows: SlotRow[];
  slotsUsed: Record<string, number> | undefined;
  /** Writes slotsUsed[key] + 1 on the character with its own concurrency check (see spendShieldSlot). */
  onSpendSlot: (key: string) => Promise<void>;
}

export function ReactionControls({ c, round, mode, ruleset, offerShield, caster, onPatch }: {
  c: ReactionCombatant;
  round: number;
  mode: ReactionMode;
  ruleset?: string;
  /** Show the Shield choice (e.g. listsShield(sheet), or every player combatant when no sheet is linked). */
  offerShield: boolean;
  /** A linked sheet: Shield spends a slot. Without it the player marks the slot on their own sheet. */
  caster?: ShieldCaster;
  onPatch: (fn: (c: ReactionCombatant) => ReactionCombatant) => void;
}) {
  const edition = normalizeRuleset(ruleset);
  const rule = shieldRule(edition);
  const shield = spellName("Shield", edition);
  const state = reactionOf(c);
  const ac = effectiveAc(c);
  const active = state.effects.some(e => e.id === "shield");
  const [open, setOpen] = useState(false);
  const [attack, setAttack] = useState("");
  const [critical, setCritical] = useState(false);
  const slots = caster ? shieldSlots(caster.rows, caster.slotsUsed) : [];
  const [slot, setSlot] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const promptId = useId();
  const pending = mode === "pending";

  // Check against the rendered state for a visible error, then patch the latest state (a no-op if it changed).
  const apply = (fn: (x: ReactionCombatant) => ReactionCombatant) => {
    try {
      fn(c);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return false;
    }
    onPatch(x => { try { return fn(x); } catch { return x; } });
    return true;
  };

  const cast = async () => {
    setError("");
    const key = caster ? (slot || slots[0]?.key) : undefined;
    if (caster && !key) { setError(tr("Kein freier Zauberplatz für Shield.", "No free spell slot for Shield.")); return; }
    // Validate the reaction before a slot is spent; the patch itself re-checks the latest tracker state.
    try { castShield(c, { round, mode }); } catch (e) { setError(e instanceof Error ? e.message : String(e)); return; }
    setBusy(true);
    try {
      if (key) await caster!.onSpendSlot(key);
      if (apply(x => castShield(x, { round, mode }))) { setOpen(false); setAttack(""); setCritical(false); }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const verdict = shieldVerdict({ attack: attack === "" ? Number.NaN : Number(attack), ac: c.ac, critical });
  const verdictText = {
    unknown: tr(`${shield}: +${rule.bonus} RK bis zum Beginn deines nächsten Zuges, auch gegen den auslösenden Angriff.`,
      `${shield}: +${rule.bonus} AC until the start of your next turn, including against the triggering attack.`),
    "not-hit": tr("Der Angriff verfehlt ohnehin – keine Reaktion nötig.", "The attack misses anyway – no reaction needed."),
    miss: tr(`Mit ${shield} verfehlt der Angriff.`, `With ${shield}, the attack misses.`),
    "still-hit": critical
      ? tr("Ein kritischer Treffer trifft trotzdem; die RK gilt aber bis zu deinem Zug.", "A critical hit still hits; the AC still lasts until your turn.")
      : tr(`Auch mit ${shield} trifft der Angriff.`, `The attack still hits even with ${shield}.`),
  }[verdict];

  return (
    <div className={`reactions${state.used ? " used" : ""}`}>
      <span className="reaction-state" title={tr("Eine Reaktion bis zum Beginn deines nächsten Zuges", "One reaction until the start of your next turn")}>
        {state.used ? tr("Reaktion verbraucht", "Reaction used") : tr("Reaktion bereit", "Reaction ready")}
      </span>
      {active && ac !== undefined && (
        <span className="reaction-effect">{tr(`${shield} +${rule.bonus} · RK ${ac.toLocaleString(formatLocale())}`,
          `${shield} +${rule.bonus} · AC ${ac.toLocaleString(formatLocale())}`)}</span>
      )}
      {pending && <span className="muted">{tr("Kampagnenregeln laden…", "Loading campaign rules…")}</span>}
      {!pending && offerShield && !state.used && (
        <button type="button" className="reaction-shield" aria-expanded={open} aria-controls={promptId}
          onClick={() => { setOpen(!open); setError(""); }}>
          {mode === "auto" ? tr(`Getroffen? ${shield}`, `Hit? ${shield}`) : tr(`${shield} +${rule.bonus} RK`, `${shield} +${rule.bonus} AC`)}
        </button>
      )}
      {!pending && !state.used && (
        <button type="button" className="ghost" onClick={() => apply(x => markReaction(x, round))}>
          {tr("Andere Reaktion", "Other reaction")}
        </button>
      )}
      {!pending && state.used && (
        <button type="button" className="ghost" onClick={() => apply(resetReaction)}>{tr("Reaktion zurücksetzen", "Reset reaction")}</button>
      )}
      {!pending && active && (
        <button type="button" className="ghost" onClick={() => apply(x => endEffect(x, "shield"))}>
          {tr(`${shield} beenden`, `End ${shield}`)}
        </button>
      )}
      {open && !pending && !state.used && (
        <div className="reaction-prompt" id={promptId} role="group" aria-label={tr(`${shield} als Reaktion`, `${shield} as a reaction`)}>
          <p className="muted">{rule.trigger()} <small>({rule.srd})</small></p>
          <div className="reaction-row">
            <label>{tr("Angriffswurf (optional)", "Attack roll (optional)")}
              <input type="number" inputMode="numeric" value={attack} onChange={e => setAttack(e.target.value)} />
            </label>
            <label className="reaction-check">
              <input type="checkbox" checked={critical} onChange={e => setCritical(e.target.checked)} />
              {tr("Kritischer Treffer (natürliche 20)", "Critical hit (natural 20)")}
            </label>
            {caster && slots.length > 1 && (
              <label>{tr("Zauberplatz", "Spell slot")}
                <select value={slot || slots[0].key} onChange={e => setSlot(e.target.value)}>
                  {slots.map(s => (
                    <option key={s.key} value={s.key}>
                      {s.key === "pact" ? tr(`Paktplatz (Grad ${s.spellLevel})`, `Pact slot (level ${s.spellLevel})`)
                        : tr(`Grad ${s.spellLevel}`, `Level ${s.spellLevel}`)} · {tr(`${s.left} frei`, `${s.left} left`)}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <p className={`reaction-verdict ${verdict}`} aria-live="polite">{verdictText}</p>
          {!caster && <p className="muted">{tr("Streiche den Zauberplatz auf deinem Bogen.", "Mark the spell slot on your sheet.")}</p>}
          {mode === "manual" && <p className="muted">{tr("Manuell: Der Bonus bleibt, bis du ihn beendest.", "Manual: the bonus stays until you end it.")}</p>}
          <div className="reaction-row">
            <button type="button" className="primary" disabled={busy || (!!caster && !slots.length)} onClick={cast}>
              {tr(`${shield} wirken`, `Cast ${shield}`)}
            </button>
            <button type="button" className="ghost" onClick={() => { setOpen(false); setError(""); }}>
              {tr("Nicht reagieren", "Don’t react")}
            </button>
          </div>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
