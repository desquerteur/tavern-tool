// Combat reactions for the initiative tracker: one reaction per round and the Shield spell.
// Rules text: Shield and the reaction timing are the same in the System Reference Document 5.1 and 5.2.1
// by Wizards of the Coast LLC (CC-BY-4.0): +5 AC until the start of your next turn, including against the
// triggering attack, and no damage from Magic Missile. Only the trigger wording differs.
import { tr, type Locale } from "../i18n/locale";
import { enabled, type Automation } from "../lib/automation";
import type { Combatant } from "../lib/types";
import type { SlotRow } from "./types";

/** auto: prompts and expiry run by themselves; manual: the table tracks by hand; pending: settings not loaded yet. */
export type ReactionMode = "auto" | "manual" | "pending";

export interface AcEffect {
  id: "shield";
  bonus: number;
  /** "turn": ends at the start of the owner's next turn (auto mode); "manual": stays until removed. */
  ends: "turn" | "manual";
  round?: number;
}
export interface ReactionState {
  used: boolean;
  round?: number;
  effects: AcEffect[];
  /** Round of the owner's last applied turn start (startTurnOnce); missing in data written before it existed. */
  turnRound?: number;
}
/** A tracker combatant with optional reaction data; extra fields ride along in campaigns/{id}/state/initiative. */
export type ReactionCombatant = Combatant & { reaction?: ReactionState };

const MAX_BONUS = 10;

/**
 * Solo play (no campaign) is automatic because every Shield remains an explicit choice. A campaign whose settings
 * are still loading, or belong to the previously open campaign, is pending: no prompt, no automatic expiry.
 */
export function reactionMode(campaignId: string | null | undefined, loadedId: string | undefined,
  policy: Partial<Automation> | undefined): ReactionMode {
  if (!campaignId) return "auto";
  if (campaignId !== loadedId) return "pending";
  return enabled(policy, "reactions") ? "auto" : "manual";
}

export function reactionOf(c: object): ReactionState {
  const raw = (c as { reaction?: unknown }).reaction as Partial<ReactionState> | null | undefined;
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.effects) && raw.effects !== undefined) return { used: false, effects: [] };
  const effects = (raw.effects ?? []).filter((e): e is AcEffect => !!e && e.id === "shield"
    && Number.isInteger(e.bonus) && e.bonus > 0 && e.bonus <= MAX_BONUS && (e.ends === "turn" || e.ends === "manual"));
  const used = raw.used === true;
  return { used, ...(used && Number.isInteger(raw.round) ? { round: raw.round } : {}), effects, ...markerOf(raw) };
}

/** The turn-start marker as a spreadable object; a corrupt value is dropped rather than trusted. */
const markerOf = (r: Partial<ReactionState>) =>
  Number.isInteger(r.turnRound) && r.turnRound! >= 1 ? { turnRound: r.turnRound } : {};

const withReaction = <T extends Combatant>(c: T, r: ReactionState): T & { reaction: ReactionState } => ({ ...c, reaction: r });

export function effectiveAc(c: Combatant & { reaction?: unknown }): number | undefined {
  if (c.ac === undefined || !Number.isFinite(c.ac)) return undefined;
  return c.ac + reactionOf(c).effects.reduce((sum, e) => sum + e.bonus, 0);
}

export function shieldRule(ruleset: string | undefined) {
  const classic = ruleset?.includes("2014") === true;
  return {
    bonus: 5,
    minSlot: 1,
    srd: classic ? "SRD 5.1" : "SRD 5.2.1",
    trigger: (locale?: Locale) => classic
      ? tr("Wenn du von einem Angriff getroffen wirst oder Ziel von Magic Missile bist.",
        "When you are hit by an attack or targeted by the magic missile spell.", locale)
      : tr("Wenn du von einem Angriffswurf getroffen wirst oder Ziel von Magic Missile bist.",
        "When you are hit by an attack roll or targeted by the Magic Missile spell.", locale),
  };
}

/**
 * What Shield would do against a known attack total. "not-hit": the attack misses anyway;
 * "miss": Shield turns the hit into a miss; "still-hit": too high, or a critical hit (natural 20 always hits).
 */
export function shieldVerdict({ attack, ac, critical = false }: { attack: number; ac: number | undefined; critical?: boolean })
  : "not-hit" | "miss" | "still-hit" | "unknown" {
  if (!Number.isFinite(attack) || ac === undefined || !Number.isFinite(ac)) return "unknown";
  if (critical) return "still-hit";
  if (attack < ac) return "not-hit";
  return attack < ac + shieldRule(undefined).bonus ? "miss" : "still-hit";
}

const usedError = () => new Error(tr("Die Reaktion ist in dieser Runde schon verbraucht.", "The reaction has already been used this round."));

/** Spends the reaction and adds +5 AC. In manual mode the bonus stays until someone removes it. */
export function castShield<T extends Combatant>(c: T, { round, mode }: { round: number; mode: ReactionMode }) {
  if (mode === "pending") throw new Error(tr("Kampagneneinstellungen werden noch geladen.", "Campaign settings are still loading."));
  const r = reactionOf(c);
  if (r.used) throw usedError();
  const effect: AcEffect = { id: "shield", bonus: shieldRule(undefined).bonus, ends: mode === "auto" ? "turn" : "manual", round };
  return withReaction(c, { ...markerOf(r), used: true, round, effects: [...r.effects.filter(e => e.id !== "shield"), effect] });
}

/** Any other reaction (Opportunity Attack, Readied action …): the table resolves it, the tracker only records it. */
export function markReaction<T extends Combatant>(c: T, round: number) {
  const r = reactionOf(c);
  if (r.used) throw usedError();
  return withReaction(c, { ...r, used: true, round });
}

/** Manual correction: the reaction is available again; AC effects stay. */
export function resetReaction<T extends Combatant>(c: T) {
  const r = reactionOf(c);
  return withReaction(c, { ...markerOf(r), used: false, effects: r.effects });
}

export function endEffect<T extends Combatant>(c: T, id: AcEffect["id"]) {
  const r = reactionOf(c);
  return withReaction(c, { ...r, effects: r.effects.filter(e => e.id !== id) });
}

/**
 * Unconditional turn start: only auto mode restores the reaction and ends Shield. The tracker uses startTurnOnce,
 * which also stops Previous followed by Next from starting the same turn twice.
 */
export function startTurn<T extends Combatant>(c: T, mode: ReactionMode): T {
  if (mode !== "auto" || (c as ReactionCombatant).reaction === undefined) return c;
  const r = reactionOf(c);
  return withReaction(c, { ...markerOf(r), used: false, effects: r.effects.filter(e => e.ends !== "turn") });
}

/**
 * The tracker's forward step into combatant c's turn in `round`. Each turn start is applied once: the round is
 * stored as reaction.turnRound, and stepping into a turn whose round is not newer than that marker (Previous, then
 * Next, even across a round) changes nothing, so a reaction or Shield used after the real start survives.
 *
 * Needs no context beyond the round: a reaction used during the owner's own turn, or before its first turn of the
 * combat, is ordered correctly by the marker alone. Only data without a marker (written before markers existed, or
 * a turn started while settings were pending) is ambiguous: telling whether a reaction from this round came before
 * or after the start would need the turn index at the time of use, which is not stored. Then the turn starts as it
 * always did. Manual mode records the start but clears nothing; pending changes nothing.
 */
export function startTurnOnce<T extends Combatant>(c: T, mode: ReactionMode, round: number): T {
  if (mode === "pending" || !Number.isInteger(round) || round < 1) return c;
  const r = reactionOf(c);
  if (r.turnRound !== undefined && r.turnRound >= round) return c;
  const base = mode === "auto" ? { used: false, effects: r.effects.filter(e => e.ends !== "turn") } : r;
  return withReaction(c, { ...base, turnRound: round });
}

/** Free slots that can cast Shield, lowest level first; Shield gains nothing from a higher slot. */
export function shieldSlots(rows: SlotRow[], slotsUsed: Record<string, number> | undefined) {
  return rows
    .filter(row => row.spellLevel >= shieldRule(undefined).minSlot)
    .map(row => ({ key: row.key, spellLevel: row.spellLevel, left: row.total - Math.max(0, slotsUsed?.[row.key] ?? 0) }))
    .filter(s => s.left > 0)
    .sort((a, b) => a.spellLevel - b.spellLevel);
}

/** New slotsUsed after spending one slot; the caller writes it with its own concurrency check. */
export function spendShieldSlot(rows: SlotRow[], slotsUsed: Record<string, number> | undefined, key: string) {
  if (!shieldSlots(rows, slotsUsed).some(s => s.key === key)) {
    throw new Error(tr("Kein freier Zauberplatz für Shield.", "No free spell slot for Shield."));
  }
  return { ...slotsUsed, [key]: Math.max(0, slotsUsed?.[key] ?? 0) + 1 };
}

type SpellSheet = { spells?: string[]; preparedSpells?: string[]; magicInitiate?: { spell?: string } };

/** Offers Shield when the sheet lists it anywhere; the player still decides, and a wrong offer is just declined. */
export function listsShield(c: SpellSheet): boolean {
  return [...(Array.isArray(c.spells) ? c.spells : []), ...(Array.isArray(c.preparedSpells) ? c.preparedSpells : []),
    c.magicInitiate?.spell].includes("Shield");
}
