import { tr } from "../i18n/locale";
// Rules versions: "5e-2014" (SRD 5.1) and "5e-2024" (SRD 5.2). getRules(ruleset) returns the engine.
// The 2024 engine is bundled; the 2014 engine (with its spell data) is loaded on demand – call loadRules()
// or use the useRules() hook, which re-renders once it is there.
import { useEffect, useSyncExternalStore } from "react";
import { rules2024 } from "./2024";
import type { RulesEngine, Ruleset } from "./types";

export type { D20Effect, D20Kind, Feature, RulesBackground, RulesClass, RulesEngine, RulesSpecies, Ruleset, SlotRow, SpellCount } from "./types";
export { meetsMulticlass } from "./common";

export const DEFAULT_RULESET: Ruleset = "5e-2024";
export const RULESETS: { id: Ruleset; label: string; srd: string; year: number; blurb: string }[] = [
  { id: "5e-2024", get label() { return tr("Regeln 2024 (SRD 5.2)", "Rules 2024 (SRD 5.2)"); }, srd: "SRD 5.2", year: 2024,
    get blurb() { return tr("Die überarbeiteten Regeln: Spezies, Attributsboni und Herkunftstalente aus dem Hintergrund, Waffenmeisterschaft und Unterklassen ab Stufe 3.", "Revised rules: species, ability bonuses and an Origin feat from your background, Weapon Mastery, and subclasses at level 3."); } },
  { id: "5e-2014", get label() { return tr("Regeln 2014 (SRD 5.1)", "Rules 2014 (SRD 5.1)"); }, srd: "SRD 5.1", year: 2014,
    get blurb() { return tr("Die klassischen Regeln: Völker mit festen Attributsboni, Unterklassen je nach Klasse ab Stufe 1–3 und eine Erschöpfungstabelle.", "Classic rules: races with fixed ability bonuses, subclasses at levels 1–3 depending on class, and an exhaustion table."); } },
];

/** Accepts stored values (also legacy "2014"/"2024") and falls back to 2024 – the version all old data was built with. */
export function normalizeRuleset(value: unknown): Ruleset {
  if (typeof value === "string" && value.includes("2014")) return "5e-2014";
  return DEFAULT_RULESET;
}

/** Ruleset of a character or a campaign settings object (missing = 2024). */
export const getRuleset = (x?: { ruleset?: unknown } | null): Ruleset => normalizeRuleset(x?.ruleset);

export const rulesetLabel = (r: Ruleset) => RULESETS[r === "5e-2014" ? 1 : 0].label;

/** Subclass level without loading the 2014 data (2014: Cleric/Sorcerer/Warlock 1, Druid/Wizard 2, else 3). */
export function subclassLevel(className: string, ruleset?: Ruleset | string): number {
  if (normalizeRuleset(ruleset) === "5e-2014") return ({ Cleric: 1, Sorcerer: 1, Warlock: 1, Druid: 2, Wizard: 2 } as Record<string, number>)[className] ?? 3;
  return 3;
}

// ---- engine registry (2014 lazy) ----
let rules2014: RulesEngine | undefined;
let loading: Promise<RulesEngine> | undefined;
const listeners = new Set<() => void>();

export function loadRules(ruleset: Ruleset | string | undefined): Promise<RulesEngine> {
  if (normalizeRuleset(ruleset) === "5e-2024") return Promise.resolve(rules2024);
  if (rules2014) return Promise.resolve(rules2014);
  loading ??= import("./2014").then((m) => {
    rules2014 = m.rules2014;
    listeners.forEach((l) => l());
    return m.rules2014;
  });
  return loading;
}

/** The engine if it is loaded (2024 always), else undefined. */
export function getRulesIfLoaded(ruleset: Ruleset | string | undefined): RulesEngine | undefined {
  return normalizeRuleset(ruleset) === "5e-2014" ? rules2014 : rules2024;
}

/**
 * The engine of a ruleset. For 2014 before its data has loaded this returns the 2024 engine as a stand-in;
 * components should use useRules() and wait for `ready`.
 */
export function getRules(ruleset: Ruleset | string | undefined): RulesEngine {
  return getRulesIfLoaded(ruleset) ?? rules2024;
}

const subscribe = (l: () => void) => { listeners.add(l); return () => void listeners.delete(l); };

/** React hook: the engine of a ruleset plus whether it is the real one (2014 loads on demand). */
export function useRules(ruleset: Ruleset | string | undefined): { rules: RulesEngine; ready: boolean } {
  const id = normalizeRuleset(ruleset);
  const loaded = useSyncExternalStore(subscribe, () => getRulesIfLoaded(id));
  useEffect(() => { if (!loaded) loadRules(id).catch(() => {}); }, [id, loaded]);
  return { rules: loaded ?? rules2024, ready: Boolean(loaded) };
}

// ---- imported content (5etools sources) ----
const SOURCES_2024 = new Set(["XPHB", "XDMG", "XMM"]);
const SOURCES_2014 = new Set(["PHB", "DMG", "MM", "XGE", "TCE", "VGM", "MTF", "MPMM", "SCAG", "EEPC", "EGW", "FTD", "SCC", "AAG", "BMT", "TDCSR"]);
/** Which rules version an imported 5etools source belongs to (undefined = homebrew/unknown, fits both). */
export function sourceRuleset(source?: string): Ruleset | undefined {
  const s = (source ?? "").toUpperCase();
  if (SOURCES_2024.has(s)) return "5e-2024";
  if (SOURCES_2014.has(s)) return "5e-2014";
  return undefined;
}
/** Imported entries usable under a ruleset: its own books plus homebrew of unknown origin. */
export const fitsRuleset = (source: string | undefined, ruleset: Ruleset) => {
  const r = sourceRuleset(source);
  return !r || r === ruleset;
};
