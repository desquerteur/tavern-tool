import { getRuleset } from "./index";

export const RESOURCEFUL_KEY = "Resourceful";

/** SRD 5.2.1, p. 87: the revised Human trait. The 2014 Human has no such trait. */
export function hasResourceful(c: { species?: unknown; ruleset?: unknown }): boolean {
  return c.species === "Human" && getRuleset(c) === "5e-2024";
}

/**
 * "You gain Heroic Inspiration whenever you finish a Long Rest." Part of every finished Long Rest patch.
 * Writes only `true` and omits the key when Heroic Inspiration is already held, so special rest writes
 * never touch the field otherwise (firestore.rules accept the key only as exactly `true`).
 */
export function resourcefulRest(c: { species?: unknown; ruleset?: unknown; inspiration?: unknown }): { inspiration?: true } {
  return hasResourceful(c) && c.inspiration !== true ? { inspiration: true } : {};
}
