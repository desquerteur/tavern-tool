// Central roll event bus. Every place that rolls dice (tray, sheet, builder, spells, level-up,
// initiative) calls emitRoll() with the already computed result. Listeners:
//  - the 3D dice overlay (animates to exactly these values; display only, never re-rolls)
//  - the campaign roll log (writes campaigns/{id}/rollLog when the roller has a campaign)
import type { Ruleset } from "../rules/types";
import type { RollResult } from "./dice";

export type RollKind =
  | "tray" | "attack" | "damage" | "skill" | "save" | "ability" | "initiative"
  | "spell" | "builder" | "levelup" | "gold" | "hp" | "deathsave" | "other";

export interface RollEvent {
  result: RollResult;
  /** Optional local display context only. Shared logs use the campaign edition. */
  edition?: Ruleset;
  /** Stable label for the shared log; translate only at render time. */
  label: string;
  kind: RollKind;
  /** Character that rolled, if any (used to resolve the campaign for the log). */
  characterId?: string;
  characterName?: string;
  campaignId?: string | null;
  /** Locked one-time builder/level-up roll (stored result). */
  locked?: boolean;
  /** DM hidden roll: only the DM sees it in the log. */
  hidden?: boolean;
  /** Skip the 3D animation (e.g. replaying a stored roll on reload). */
  silent?: boolean;
}

type Listener = (e: RollEvent) => void | Promise<void>;
const listeners = new Set<Listener>();

export function onRoll(l: Listener) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

// "Result shown" signal: the dice overlay calls rollShown() when its dice have landed (or it was
// skipped/closed), so page-level result toasts don't spoil the number while the dice still roll.
let animating = false;
const shownWaiters: Array<() => void> = [];
export function rollStarted() { animating = true; }
export function rollShown() {
  animating = false;
  shownWaiters.splice(0).forEach((f) => f());
}
/** Runs fn once the current roll's dice are shown (immediately if nothing animates; at most after 8 s). */
export function afterRollShown(fn: () => void) {
  if (!animating) { fn(); return; }
  let done = false;
  const run = () => { if (!done) { done = true; fn(); } };
  shownWaiters.push(run);
  window.setTimeout(run, 8000);
}

export function emitRoll(e: RollEvent) {
  for (const l of listeners) {
    try {
      const p = l(e);
      if (p && typeof (p as Promise<void>).catch === "function") (p as Promise<void>).catch((err) => console.warn("roll listener", err));
    } catch (err) {
      console.warn("roll listener", err);
    }
  }
}
