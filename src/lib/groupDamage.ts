import { effectiveAc } from "../rules/reactions";
import { tr } from "../i18n/locale";
import { afterHpChange, type Ruleset } from "./conditionPlay";
import type { Encounter } from "./initiativeSync";
import type { Combatant } from "./types";

// Multi-target damage for the initiative tracker (one roll, several creatures). HP falls to 0 at
// the lowest, following SRD 5.1 / SRD 5.2.1 by Wizards of the Coast LLC (CC BY 4.0); the 0-HP
// condition rules come from conditionPlay. Resistance, saves and halving stay with the table:
// every hit carries the final amount for its target.

export class GroupDamageError extends Error {}

export interface GroupHit {
  id: string;
  amount: number;
  /** Attack rolls only. An intervening Shield requires the DM to review the hit again. */
  expectedAc?: number;
}

export interface GroupDamageChange {
  id: string;
  name: string;
  before: number;
  after: number;
  added: string[];
  removed: string[];
}

export interface GroupDamageResult {
  encounter: Encounter;
  changes: GroupDamageChange[];
}

const RULESETS: readonly Ruleset[] = ["5e-2014", "5e-2024"];

const validHp = (hp: unknown): hp is number => Number.isSafeInteger(hp) && (hp as number) >= 0;

/**
 * Validates the whole group first, then applies every hit to the latest snapshot in one step.
 * Throws on any invalid hit, so nothing is ever applied in part. Pure: inputs stay untouched.
 * Run it inside each Firestore transaction attempt, on the freshly read encounter.
 */
export function groupDamageResult(latest: Encounter, hits: readonly GroupHit[], edition: Ruleset,
  conditionsEnabled: boolean): GroupDamageResult {
  if (!RULESETS.includes(edition)) throw new GroupDamageError(tr("Unbekanntes Regelwerk.", "Unknown ruleset."));
  if (typeof conditionsEnabled !== "boolean") {
    throw new GroupDamageError(tr("Ungültige Einstellung für Zustandsautomatik.", "Invalid condition automation setting."));
  }
  if (!latest || !Array.isArray(latest.combatants)) throw new GroupDamageError(tr("Begegnung nicht verfügbar.", "Encounter unavailable."));
  if (!Array.isArray(hits) || hits.length === 0) throw new GroupDamageError(tr("Keine Ziele ausgewählt.", "No targets selected."));

  const amounts = new Map<string, number>();
  for (const hit of hits) {
    if (!hit || typeof hit.id !== "string" || hit.id === "") throw new GroupDamageError(tr("Ungültiges Ziel.", "Invalid target."));
    if (amounts.has(hit.id)) throw new GroupDamageError(tr("Ein Ziel ist doppelt ausgewählt.", "A target is selected twice."));
    if (!Number.isSafeInteger(hit.amount) || hit.amount < 0) {
      throw new GroupDamageError(tr("Schaden muss eine ganze Zahl ab 0 sein.", "Damage must be a whole number of 0 or more."));
    }
    amounts.set(hit.id, hit.amount);
  }

  for (const hit of hits) {
    const id = hit.id;
    const matches = latest.combatants.filter(c => c?.id === id);
    if (matches.length === 0) throw new GroupDamageError(tr("Ein Ziel ist nicht mehr in der Begegnung.", "A target is no longer in the encounter."));
    if (matches.length > 1) throw new GroupDamageError(tr("Ziel ist mehrdeutig.", "Target is ambiguous."));
    if ("expectedAc" in hit && effectiveAc(matches[0]) !== hit.expectedAc) {
      throw new GroupDamageError(tr("Die Rüstungsklasse hat sich geändert. Prüfe den Treffer erneut.",
        "Armor Class changed. Review the hit again."));
    }
    if (!validHp(matches[0].hp)) {
      throw new GroupDamageError(tr(`${matches[0].name}: TP nicht verfügbar.`, `${matches[0].name}: HP unavailable.`));
    }
  }

  const changes: GroupDamageChange[] = [];
  const byId = new Map<string, Combatant>();
  for (const c of latest.combatants) {
    const amount = amounts.get(c.id);
    if (amount === undefined) continue;
    const before = c.hp as number;
    const after = Math.max(0, before - amount);
    const result = afterHpChange(c, after, edition, conditionsEnabled);
    byId.set(c.id, result.combatant);
    changes.push({ id: c.id, name: c.name, before, after, added: result.added, removed: result.removed });
  }

  const combatants = latest.combatants.map(c => byId.get(c.id) ?? c);
  // Changes follow the order of the hits, the way the DM picked the targets.
  const order = [...amounts.keys()];
  changes.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  return { encounter: { ...latest, combatants }, changes };
}

/** The updated encounter after a grouped damage roll; see groupDamageResult for the rules. */
export function applyGroupDamage(latest: Encounter, hits: readonly GroupHit[], edition: Ruleset,
  conditionsEnabled: boolean): Encounter {
  return groupDamageResult(latest, hits, edition, conditionsEnabled).encounter;
}
