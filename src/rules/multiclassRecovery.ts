import { tr } from "../i18n/locale";
import { limitedUses, longRestUses, shortRestUses, type LimitedUse } from "./classResources";
import { getRuleset, type RulesEngine } from "./index";
import { hitDicePools, totalLevel, type ClassLevel } from "./multiclass";

type ResourceContext = Omit<Parameters<typeof limitedUses>[0], "className" | "level">;
const CHANNEL = "Channel Divinity";

/** SRD 5.1 pp. 56–58, SRD 5.2.1 pp. 24–26 and class entries (CC BY 4.0).
 * Short rest returns a sparse patch; long rest returns the replacement map. */
export function multiclassResources(c: ResourceContext, tracks: readonly ClassLevel[]) {
  // Neutral class/species names isolate the two parts of the single-class tables.
  const species = { ...c, className: "", level: totalLevel(tracks) };
  const old = getRuleset(c) === "5e-2014";
  const uses: LimitedUse[] = [];
  for (const [index, track] of tracks.entries()) {
    const subclass = index === 0 ? c.subclass : c.progression?.secondary?.[track.className]?.subclass;
    for (const use of limitedUses({ ...c, ...track, subclass, species: "" })) {
      if (use.key !== CHANNEL) {
        uses.push(use);
      } else if (old) {
        const shared = uses.find(u => u.key === CHANNEL);
        if (shared) shared.max = Math.max(shared.max, use.max);
        else uses.push(use);
      } else {
        // Never re-key spent uses when the other class reaches its unlock level.
        uses.push({
          ...use,
          key: index === 0 ? CHANNEL : CHANNEL + ":" + track.className,
          name: tracks.length === 1 ? use.name : use.name + " (" + track.className + ")",
        });
      }
    }
  }
  uses.push(...limitedUses(species));

  return { uses, shortRest: shortRestUses(species, uses), longRest: longRestUses(species, uses) };
}

type Dice = Readonly<Record<number, number>>;
const sum = (dice: Dice) => Object.values(dice).reduce((a, b) => a + b, 0);

function checkedDice(counts: Dice, limits: Dice): Dice {
  if (!counts || typeof counts !== "object" || Array.isArray(counts)) throw new Error(tr("Ungültige Trefferwürfel.", "Invalid Hit Dice."));
  for (const [key, count] of Object.entries(counts)) {
    if (!Object.hasOwn(limits, key) || !Number.isInteger(count) || count < 0 || count > limits[Number(key)]) {
      throw new Error(tr("Ungültige Anzahl an Trefferwürfeln: W", "Invalid Hit Dice count: d") + key);
    }
  }
  return Object.freeze(Object.fromEntries(Object.keys(limits).map(key => [key, counts[Number(key)] ?? 0])));
}

/** A numeric value is the old single-class count, not a sum to redistribute.
 * Pass the returned per-size spent counts into the next snapshot after each operation. */
export function hitDiceRecovery(
  rules: RulesEngine, tracks: readonly ClassLevel[], used: number | Dice = 0, longRestHitDice?: "half" | "all" | number,
) {
  const pools = Object.freeze(hitDicePools(rules, tracks));
  const starter = tracks[0];
  const starterDie = rules.getClass(starter.className)!.hitDie;
  if (typeof used === "number" && used > starter.level) throw new Error(tr("Zu viele Trefferwürfel der Startklasse verbraucht.", "Too many Hit Dice spent for the starting class."));
  const spent = checkedDice(typeof used === "number" ? { [starterDie]: used } : used, pools);
  const level = sum(pools);
  if (typeof longRestHitDice === "number" && (!Number.isInteger(longRestHitDice) || longRestHitDice < 0 || longRestHitDice > level)) throw new Error(tr("Ungültige Anzahl zurückgewonnener Trefferwürfel.", "Invalid number of recovered Hit Dice."));
  const budget = typeof longRestHitDice === "number" ? longRestHitDice : longRestHitDice === "all" ? level
    : longRestHitDice === "half" ? Math.max(1, Math.floor(level / 2)) : rules.longRestHitDice(level);
  const recoverable = Math.min(sum(spent), budget);
  const needsChoice = recoverable < sum(spent) && Object.values(spent).filter(n => n > 0).length > 1;

  function spend(die: number): Dice {
    if (!Number.isInteger(die) || !Object.hasOwn(pools, die) || spent[die] >= pools[die]) {
      throw new Error(tr("Kein Trefferwürfel dieser Größe verfügbar.", "No Hit Die of that size is available."));
    }
    return { ...spent, [die]: spent[die] + 1 };
  }

  function recover(choice?: Dice): Dice {
    if (needsChoice && choice === undefined) throw new Error(tr("Wähle die Trefferwürfel, die du zurückerhalten möchtest.", "Choose which Hit Dice to recover."));
    const selected = choice === undefined ? undefined : checkedDice(choice, spent);
    if (selected && sum(selected) !== recoverable) throw new Error(tr("Falsche Anzahl an Trefferwürfeln für die Erholung.", "Incorrect number of Hit Dice to recover."));
    const next = { ...spent };
    for (const key of Object.keys(spent)) {
      const die = Number(key);
      // Without a choice all spent dice return, or only one size was spent.
      next[die] -= selected ? selected[die] : Math.min(spent[die], recoverable);
    }
    return next;
  }

  return { pools, spent, recoverable, needsChoice, spend, recover };
}
