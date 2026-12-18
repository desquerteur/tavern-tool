import { enabled, type Automation } from "./automation";
import type { Combatant } from "./types";

export interface Encounter {
  combatants: Combatant[];
  round: number;
  turn: number;
}

interface Policy {
  ruleset?: string;
  automation?: Partial<Automation>;
}

const trackerAreas = ["damage", "conditions", "reactions", "monsters"] as const;

/** Run inside each Firestore attempt. Never merge by replacing a newer party snapshot. */
export function reconcile(latest: Encounter, actual: Policy, expected: Policy,
  change: (s: Encounter) => Encounter, expectedTurn?: Encounter): Encounter {
  if ((actual.ruleset ?? "5e-2024") !== (expected.ruleset ?? "5e-2024") ||
    trackerAreas.some(key => enabled(actual.automation, key) !== enabled(expected.automation, key))) {
    throw new Error("Tracker settings changed");
  }
  if (expectedTurn && (latest.round !== expectedTurn.round ||
      latest.combatants[latest.turn]?.id !== expectedTurn.combatants[expectedTurn.turn]?.id)) {
    throw new Error("Active turn changed");
  }
  return change(latest);
}
