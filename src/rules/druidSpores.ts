// Compatibility metadata and unlock checks only. The rule text comes from the owner's private pack.
// Source: Wizards of the Coast, Tasha's Cauldron of Everything (2020), Druid.
import type { ContentEntry } from "../lib/contentPacks";
import type { Feature } from "../data/progression";
import type { RulesEngine } from "./types";

export const SPORES_CIRCLE = "Circle of Spores";
export const SPORES_SOURCE = "TCE";
export const SPORES_SHORT_NAME = "Spores";
export const SPORES_BOOK = "Tasha’s Cauldron of Everything";
export const SPORES_LABEL = "TCE · privater Import";
export const SPORES_BOOK_URL = "https://www.dndbeyond.com/sources/dnd/tcoe";
export const isSporesPackId = (id: unknown): id is string => typeof id === "string" && /^[A-Za-z0-9]{20}$/.test(id);

const FEATURE_LEVELS: Readonly<Record<string, number>> = {
  "Circle Spells": 2, "Halo of Spores": 2, "Symbiotic Entity": 2,
  "Fungal Infestation": 6, "Spreading Spores": 10, "Fungal Body": 14,
};
const SPELL_ROWS: Readonly<Record<number, readonly string[]>> = {
  2: ["Chill Touch"],
  3: ["Blindness/Deafness", "Gentle Repose"],
  5: ["Animate Dead", "Gaseous Form"],
  7: ["Blight", "Confusion"],
  9: ["Cloudkill", "Contagion"],
};

type Raw = Record<string, unknown>;
export type SporesImport = { version: 1; features: Feature[]; spells: Record<number, string[]> };
const record = (v: unknown): v is Raw => typeof v === "object" && !!v && !Array.isArray(v);
const cantrip = SPELL_ROWS[2][0];

export function isTceSporesEntry(e: ContentEntry) {
  return e.type === "subclass" && e.name === SPORES_CIRCLE && e.source === SPORES_SOURCE && e.info?.Klasse === "Druid";
}

/** Check the subclass/class/source tuple and its linked records, not labels in the rendered prose. */
export function parseSporesImport(raw: Raw, features: Raw[], render: (node: unknown) => string): SporesImport | undefined {
  if (raw.name !== SPORES_CIRCLE || raw.shortName !== SPORES_SHORT_NAME || raw.source !== SPORES_SOURCE
    || raw.className !== "Druid" || raw.classSource !== "PHB" || raw._copy) return;
  const parsed = Object.entries(FEATURE_LEVELS).map(([name, level]): Feature | undefined => {
    const matches = features.filter(f => f.name === name && f.level === level
      && f.className === "Druid" && f.classSource === "PHB" && f.subclassShortName === SPORES_SHORT_NAME
      && f.subclassSource === SPORES_SOURCE && (f.source === undefined || f.source === SPORES_SOURCE) && !f._copy);
    if (matches.length !== 1) return;
    return { name, level, summary: render(matches[0].entries).slice(0, 4_000), subclass: true };
  });
  if (!parsed.every((f): f is Feature => !!f?.summary.trim())) return;
  const grants = raw.additionalSpells;
  if (!Array.isArray(grants) || grants.length !== 1 || !record(grants[0])) return;
  const group = grants[0];
  const known = record(group.known) ? group.known : {};
  const prepared = record(group.prepared) ? group.prepared : {};
  const spells: Record<number, string[]> = {};
  for (const [at, expected] of Object.entries(SPELL_ROWS)) {
    const row = +at === 2 ? known[at] ?? prepared[at] : prepared[at];
    if (!Array.isArray(row) || row.length !== expected.length) return;
    const tokens = row.map(token => typeof token === "string" ? token.toLowerCase() : "");
    const normalize = (token: string) => {
      const [name, source = "phb", extra] = token.replace(/#c$/, "").split("|");
      return source === "phb" && extra === undefined ? name : undefined;
    };
    if (!expected.every(name => tokens.some(token => normalize(token) === name.toLowerCase()
      && (name === cantrip || !token.endsWith("#c"))))) return;
    spells[+at] = [...expected];
  }
  return { version: 1, features: parsed, spells };
}

function validSporesEntry(e: ContentEntry): e is ContentEntry & { packId: string; spores: SporesImport } {
  const meta = e.spores;
  return isTceSporesEntry(e) && isSporesPackId(e.packId) && meta?.version === 1
    && Array.isArray(meta.features) && meta.features.length === Object.keys(FEATURE_LEVELS).length
    && Object.entries(FEATURE_LEVELS).every(([name, level]) => meta.features.some(f =>
      f?.name === name && f.level === level && typeof f.summary === "string" && f.subclass === true))
    && record(meta.spells) && Object.entries(SPELL_ROWS).every(([at, expected]) => {
      const row = meta.spells[+at];
      return Array.isArray(row) && row.length === expected.length && expected.every(name => row.includes(name));
    });
}

export function sporesImports(entries: ContentEntry[], className: string, allowed: boolean) {
  if (!allowed || className !== "Druid") return [];
  const matches = entries.filter(validSporesEntry);
  // An ambiguous pack must not be used as a provenance reference.
  return matches.filter((e) => matches.filter(other => other.packId === e.packId).length === 1);
}

export function selectedSpores(entries: ContentEntry[], className: string, subclass: string | undefined, packId: string | undefined, allowed: boolean) {
  return subclass === SPORES_CIRCLE && packId
    ? sporesImports(entries, className, allowed).find(e => e.packId === packId)
    : undefined;
}

export function sporesFeatures(spores: SporesImport, rules: RulesEngine) {
  return spores.features.map(f => ({ ...f, level: Math.max(f.level, rules.subclassLevel("Druid")) }));
}

/** Reuse edition-specific SRD spell data; do not silently substitute an unlicensed or different spell. */
export function sporesSpellNames(spores: SporesImport, rules: RulesEngine, level: number) {
  if (level < rules.subclassLevel("Druid")) return [];
  return Object.keys(SPELL_ROWS).flatMap(at => +at <= level
    ? spores.spells[+at].filter(name => rules.getSpell(name)?.level === (+at === 2 ? 0 : (+at + 1) / 2)) : []);
}
