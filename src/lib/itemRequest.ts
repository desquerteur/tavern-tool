import type { Ruleset } from "../rules/types";

export const outcomes = ["added", "available", "license", "source", "scope"] as const;
export type Outcome = typeof outcomes[number];

export function tr(de: string, en: string, language = typeof document === "undefined" ? "de" : document.documentElement.lang) {
  return language.startsWith("en") ? en : de;
}

export function resultLabel(value: Outcome, language?: string) {
  switch (value) {
    case "added": return tr("Zum gemeinsamen Katalog hinzugefügt.", "Added to the shared catalog.", language);
    case "available": return tr("Bereits im Katalog dieser Edition enthalten.", "Already in this edition’s catalog.", language);
    case "license": return tr("Keine offene Lizenz für die Veröffentlichung.", "No open license for publication.", language);
    case "source": return tr("Die Quelle ließ sich nicht verifizieren.", "The source could not be verified.", language);
    case "scope": return tr("Passt nicht zum Regelwerk dieser Edition.", "Not supported by this edition’s rules.", language);
  }
}

export function decision(value: string) {
  if (value === "neu" || value === "in_arbeit") return { status: value };
  const outcome = outcomes.find(code => code === value);
  if (!outcome) throw Error("Invalid item decision");
  return { status: outcome === "added" || outcome === "available" ? "erledigt" : "abgelehnt", outcome };
}

export function requestInput(name: string, edition: Ruleset, source: string, notes: string) {
  const title = name.trim();
  const text = [source.trim(), notes.trim()].filter(Boolean).join("\n\n");
  if (!title || title.length > 100 || text.length > 1600) throw Error("Invalid item request");
  return { type: "item" as const, title, text, context: { edition } };
}
