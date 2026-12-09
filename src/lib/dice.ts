// Dice expression parser/roller: "2d6+3", "d20", "4d6kh3", "1d20+5 adv", "d20 dis".
export type RollMode = "normal" | "adv" | "dis";

export interface DieRoll {
  sides: number;
  value: number;
  kept: boolean;
}

export interface RollResult {
  expression: string;
  mode: RollMode;
  total: number;
  rolls: DieRoll[];
  modifier: number;
  /** Attack-only critical result, independent of the natural face flags. */
  criticalHit?: boolean;
  nat20: boolean;
  nat1: boolean;
}

export const rollDie = (sides: number) => Math.floor(Math.random() * sides) + 1;

// Roll history, shared by the floating dice tray and the dice page.
export type HistoryEntry = RollResult & { id: string };
const HISTORY_KEY = "tavern.diceHistory";
const listeners = new Set<() => void>();
let history: HistoryEntry[] | undefined;

export function getHistory(): HistoryEntry[] {
  if (!history) {
    try {
      const v = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]");
      history = Array.isArray(v) ? v : [];
    } catch {
      history = [];
    }
  }
  return history!;
}

export function setHistory(next: HistoryEntry[]) {
  history = next.slice(0, 30);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {
    // Storage full or blocked: the history then lives only until reload.
  }
  listeners.forEach((l) => l());
}

export function subscribeHistory(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Rolls an expression; throws an Error with a German message if it is invalid. */
export function roll(input: string, mode: RollMode = "normal"): RollResult {
  let expr = input.toLowerCase().trim();
  const suffix = expr.match(/\s*(adv|dis|vorteil|nachteil)$/);
  if (suffix) {
    mode = suffix[1] === "adv" || suffix[1] === "vorteil" ? "adv" : "dis";
    expr = expr.slice(0, suffix.index);
  }
  // Spaces are only allowed around operators; German "W6" notation is accepted.
  expr = expr.replace(/\s*([+-])\s*/g, "$1").replace(/w(?=\d)/g, "d");
  if (!expr) throw new Error("Bitte einen Ausdruck eingeben.");

  const term = /([+-]?)(?:(\d*)d(\d+)(?:(kh|kl)(\d+))?|(\d+))/y;
  const rolls: DieRoll[] = [];
  let total = 0;
  let modifier = 0;
  let nat20 = false;
  let nat1 = false;
  let pos = 0;

  while (pos < expr.length) {
    term.lastIndex = pos;
    const m = term.exec(expr);
    if (!m || (pos > 0 && !m[1])) throw new Error(`Ungültiger Ausdruck: ${input}`);
    pos = term.lastIndex;
    const sign = m[1] === "-" ? -1 : 1;

    if (m[6] !== undefined) {
      modifier += sign * Number(m[6]);
      total += sign * Number(m[6]);
      continue;
    }

    let count = Number(m[2] || 1);
    const sides = Number(m[3]);
    if (count < 1 || count > 100 || sides < 2 || sides > 1000) {
      throw new Error("Erlaubt sind 1–100 Würfel mit 2–1000 Seiten.");
    }
    let keep = m[4] as "kh" | "kl" | undefined;
    let keepN = Number(m[5] || count);
    // Advantage/disadvantage applies to a single d20.
    if (mode !== "normal" && sides === 20 && count === 1 && !keep) {
      count = 2;
      keepN = 1;
      keep = mode === "adv" ? "kh" : "kl";
    }

    const group: DieRoll[] = Array.from({ length: count }, () => ({ sides, value: rollDie(sides), kept: !keep }));
    if (keep) {
      [...group]
        .sort((a, b) => (keep === "kh" ? b.value - a.value : a.value - b.value))
        .slice(0, keepN)
        .forEach((d) => { d.kept = true; });
    }
    for (const d of group) {
      if (!d.kept) continue;
      total += sign * d.value;
      if (sides === 20 && d.value === 20) nat20 = true;
      if (sides === 20 && d.value === 1) nat1 = true;
    }
    rolls.push(...group);
  }

  return { expression: expr, mode, total, rolls, modifier, nat20, nat1 };
}
