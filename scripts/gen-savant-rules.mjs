// Keep Firestore's bounded Savant allowlist tied to the official bundled SRD list.
import { readFileSync, writeFileSync } from "node:fs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const firestore = new URL("../firestore.rules", import.meta.url);
const eligible = JSON.parse(read("../src/data/spells.json"))
  .filter(s => s.classes.includes("Wizard") && s.school === "Evocation" && s.level > 0);
const rows = Array.from({ length: 9 }, (_, i) => eligible.filter(s => s.level === i + 1)
  .map(s => JSON.stringify(s.name) + ": " + s.level).join(", ")).filter(Boolean);
const block = /      \/\/ BEGIN GENERATED SAVANT CATALOG[\s\S]*?      \/\/ END GENERATED SAVANT CATALOG/;
const original = readFileSync(firestore, "utf8");
if (!block.test(original)) throw new Error("Missing Savant catalog markers.");
const generated = original.replace(block, () => [
  "      // BEGIN GENERATED SAVANT CATALOG",
  "      // Regenerate with node scripts/gen-savant-rules.mjs when the SRD data changes.",
  "      function savantSpellGrades() {",
  "        return {",
  rows.map(row => "          " + row).join(",\n"),
  "        };",
  "      }",
  "      // END GENERATED SAVANT CATALOG",
].join("\n"));
if (process.argv.includes("--check")) {
  if (original.replaceAll("\r\n", "\n") !== generated.replaceAll("\r\n", "\n")) throw new Error("Firestore Savant catalog is stale.");
} else {
  writeFileSync(firestore, generated);
}
