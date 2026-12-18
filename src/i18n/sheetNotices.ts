import { fmtMod } from "../lib/types";
import type { RollMode } from "../lib/dice";
import type { Ruleset } from "../rules/types";
import { formatLocale, tr } from "./locale";
import { term } from "./terms";

// Store only display data for this session. A locale change may render a notice many
// times; no dice, sheet state, database operations or action handlers belong here.
export type Copy = string | (() => string);
export const readCopy = (value: Copy) => typeof value === "string" ? value : value();
export const copy = (de: string, en: string) => () => tr(de, en);
export const ruleCopy = (edition: Ruleset) => (name: string) => () => term(name, edition);
export const joinCopy = (...parts: Copy[]) => () => parts.map(readCopy).filter(Boolean).join(" · ");
export const surround = (value: Copy, de: string, en: string) => () => tr(de, en).replace("{}", () => readCopy(value));

export function damageDetail(parts: { total: number; type: string }[], expression: string, edition: Ruleset) {
  const values = parts.map(({ total, type }) => () => total + " " + term(type, edition));
  return () => values.map(readCopy).join(" + ") + " · " + expression;
}

export function d20Detail(face: number | undefined, bonus: number, mode: RollMode, notes: string[], movement?: number) {
  const base = "d20 (" + face + ") " + fmtMod(bonus);
  // Only rule-engine exhaustion notes, never player-authored text.
  const penalty = notes.join("; ");
  const cancelled = mode === "normal" && penalty.startsWith("Disadvantage (Exhaustion ");
  const penaltyDe = penalty.replace("Exhaustion", "Erschöpfung").replace("Disadvantage",
    cancelled ? "Vorteil und Nachteil heben sich auf" : "Nachteil");
  const penaltyEn = cancelled ? penalty.replace("Disadvantage", "Advantage and Disadvantage cancel") : penalty;
  return joinCopy(base, mode === "adv" ? copy("Vorteil", "Advantage") : "",
    copy(penaltyDe, penaltyEn),
    movement === undefined ? "" : copy(
      "Bemerkenswerter Athlet: bis zu " + movement + " ft. ohne Gelegenheitsangriffe",
      "Remarkable Athlete: up to " + movement + " ft. without provoking opportunity attacks"));
}

// Rest variants (campaign settings); older settings carry shortHours/longHours instead.
const restVariants = (): Record<string, [string, string]> => ({
  standard: [tr("1 Stunde", "1 hour"), tr("8 Stunden", "8 hours")], gritty: [tr("8 Stunden", "8 hours"), tr("7 Tage", "7 days")], heroic: [tr("5 Minuten", "5 minutes"), tr("1 Stunde", "1 hour")],
});
function fmtHours(h: number) {
  const count = h < 1 ? Math.round(h * 60) : h >= 24 ? Math.round(h / 24) : h;
  const unit = h < 1 ? count === 1 ? tr("Minute", "minute") : tr("Minuten", "minutes")
    : h >= 24 ? count === 1 ? tr("Tag", "day") : tr("Tage", "days")
    : count === 1 ? tr("Stunde", "hour") : tr("Stunden", "hours");
  return count.toLocaleString(formatLocale()) + " " + unit;
}

export function restDuration(variant: string | undefined, long: boolean, hours: number) {
  return () => {
    const variants = restVariants();
    return variant && Object.hasOwn(variants, variant) ? variants[variant][long ? 1 : 0] : fmtHours(hours);
  };
}

export function channelCopy(label: string, detail: string, edition: Ruleset) {
  const rule = (name: string) => term(name, edition);
  return {
    label: () => label.split(" · ").map(s => s === "Heilung" ? tr(s, "Healing") : rule(s)).join(" · "),
    detail: () => tr(detail.replace("Frightened und Incapacitated", "verängstigt und kampfunfähig").replace("Supreme Healing", rule("Supreme Healing")),
      detail.replace("WEI SG", "WIS save DC").replace("KON SG", "CON save DC")
        .replace("Bei Misserfolg: Frightened und Incapacitated", "On failure: Frightened and Incapacitated")
        .replace("TP verteilen · Je Ziel bis zur Hälfte der maximalen TP", "Distribute HP · Up to half of each target’s maximum HP")
        .replace("Nur bei Misserfolg", "Only on a failure").replace("maximiert", "maximized")
        .replace("TP für ein anderes Ziel", "HP for another target").replace("Bei Erfolg:", "On success:")),
  };
}

/** Capture a pure formatter and its original inputs, not the surrounding component. */
export function defer<T extends unknown[]>(format: (...args: T) => string, ...args: T) {
  return () => format(...args);
}
