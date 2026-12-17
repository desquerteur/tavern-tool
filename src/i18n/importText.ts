import { tr } from "./locale";

// Mark only generated substrings. Player text and legacy entries are opaque, even
// when they contain headings identical to our importer’s own section titles.
const headings = {
  Spellcasting: "Zauberwirken", Traits: "Merkmale", Actions: "Aktionen", "Bonus Actions": "Bonusaktionen",
  Reactions: "Reaktionen", "Legendary Actions": "Legendäre Aktionen", Level: "Stufe",
  "(Basiert auf „": "(Based on “",
  "“ – diese Daten sind in der Datei nicht enthalten.)": "” — these details are not included in the file.)",
};
type Label = keyof typeof headings;
export type GeneratedLabel = [number, Label];
export function entryText(entry: { entriesText: string; generatedLabels?: GeneratedLabel[] }) {
  const { entriesText: text, generatedLabels } = entry;
  if (!Array.isArray(generatedLabels)) return text;
  let result = "", start = 0;
  for (const pair of generatedLabels) {
    if (!Array.isArray(pair)) continue;
    const [at, key] = pair;
    if (!Number.isInteger(at) || at < start || typeof key !== "string" ||
      !Object.hasOwn(headings, key) || !text.startsWith(key, at)) continue;
    result += text.slice(start, at) + (key.startsWith("(") || key.startsWith("“")
      ? tr(key, headings[key]) : tr(headings[key], key));
    start = at + key.length;
  }
  return result + text.slice(start);
}
