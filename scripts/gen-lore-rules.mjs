// Derive the Firestore choice catalog from the bundled SRD spell lists.
import { readFileSync, writeFileSync } from "node:fs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const firestore = new URL("../firestore.rules", import.meta.url);
const classes2014 = ["Bard", "Cleric", "Druid", "Paladin", "Ranger", "Sorcerer", "Warlock", "Wizard"];
const classes2024 = ["Cleric", "Druid", "Wizard"];
const list = (path, classes) => JSON.parse(read(path)).filter(s => s.classes.some(c => classes.includes(c)));
const legacy = list("../src/data/srd51/spells.json", classes2014);
const revised = list("../src/data/spells.json", classes2024);

// Exact RE2 alternatives need only one expression per group, unlike giant maps/lists.
const escape = s => s.replace(/[|\\{}()[\]^$+*?.]/g, "\\$&");
function matches(spells) {
  if (!spells.length) return "false";
  const pattern = "^(" + spells.map(s => escape(s.name)).join("|") + ")$";
  return `spell.matches(${JSON.stringify(pattern)})`;
}

const start = "      // BEGIN GENERATED LORE CATALOG";
const end = "      // END GENERATED LORE CATALOG";
const section = `${start}
      // Regenerate with node scripts/gen-lore-rules.mjs when the SRD data changes.
      function loreSpellFits(ruleset, spell, bardLevel) {
        return ruleset == '5e-2014'
          ? ${matches(legacy.filter(s => s.level <= 3))}
          : (${matches(revised.filter(s => s.level <= 3))}
${[4, 5, 6, 7, 8, 9].map(level => `            || (bardLevel >= ${level * 2 - 1} && ${matches(revised.filter(s => s.level === level))})`).join("\n")});
      }
${end}`;
const original = readFileSync(firestore, "utf8");
if (!original.includes(start) || !original.includes(end)) throw new Error("Missing Lore catalog markers");
const generated = original.replace(/      \/\/ BEGIN GENERATED LORE CATALOG[\s\S]*?      \/\/ END GENERATED LORE CATALOG/, () => section);
if (process.argv.includes("--check")) {
  if (original.replaceAll("\r\n", "\n") !== generated.replaceAll("\r\n", "\n")) throw new Error("Firestore Lore catalog is stale.");
} else {
  writeFileSync(firestore, generated);
}
