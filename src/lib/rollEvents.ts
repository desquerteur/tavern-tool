// Central roll event bus. Every place that rolls dice (tray, sheet, builder, spells, level-up,
// initiative) calls emitRoll() with the already computed result. Listeners:
//  - the 3D dice overlay (animates to exactly these values; display only, never re-rolls)
//  - the campaign roll log (writes campaigns/{id}/rollLog when the roller has a campaign)
import type { RollResult } from "./dice";

export type RollKind =
  | "tray" | "attack" | "damage" | "skill" | "save" | "ability" | "initiative"
  | "spell" | "builder" | "levelup" | "gold" | "hp" | "deathsave" | "other";

export interface RollEvent {
  result: RollResult;
  /** Human label, German UI, e.g. "Angriff Langschwert", "Wahrnehmung", "Rettungswurf GES". */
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
