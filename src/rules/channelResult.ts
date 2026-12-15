import { roll, type RollResult } from "../lib/dice";
import { fmtMod } from "../lib/types";
import type { ChannelAction, clericChannel } from "./clericChannel";

type Power = Pick<NonNullable<ReturnType<typeof clericChannel>>,
  "sparkDice" | "wisdom" | "dc" | "preserve" | "searDice" | "supreme">;
type Outcome = { label: string; detail: string; total?: number; roll?: RollResult; kind?: "heal" };

export function sparkFormula(p: Power) {
  return p.sparkDice + "d8" + (p.wisdom ? fmtMod(p.wisdom) : "");
}

// Resolve only after the claim commits. Targets and their saves belong to the table.
export function channelResult(p: Power, action: ChannelAction, dice = roll): Outcome {
  const turn = "WEI SG " + p.dc;
  if (action === "turn") return { label: "Turn Undead", detail: turn + " · Bei Misserfolg: Frightened und Incapacitated" };
  if (action === "preserve") return {
    label: "Preserve Life", total: p.preserve, kind: "heal", detail: "TP verteilen · Je Ziel bis zur Hälfte der maximalen TP",
  };
  if (action === "sear") {
    const result = dice(p.searDice + "d8");
    return { label: "Sear Undead · Radiant", total: result.total, roll: result,
      detail: result.expression + " · " + turn + " · Nur bei Misserfolg" };
  }
  const heal = action === "heal";
  const label = "Divine Spark · " + (heal ? "Heilung" : action === "radiant" ? "Radiant" : "Necrotic");
  if (heal && p.supreme) return {
    label, kind: "heal", total: 8 * p.sparkDice + p.wisdom, detail: "Supreme Healing · " + sparkFormula(p) + " maximiert",
  };
  const result = dice(sparkFormula(p));
  const total = Math.max(0, result.total);
  return { label, total, roll: { ...result, total }, kind: heal ? "heal" : undefined,
    detail: result.expression + (heal ? " · TP für ein anderes Ziel" : " · KON SG " + p.dc + " · Bei Erfolg: " + Math.floor(total / 2)) };
}
