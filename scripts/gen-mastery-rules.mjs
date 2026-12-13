// Keep Firestore's Weapon Mastery allowlists tied to the bundled SRD 5.2.1 Weapons table
// (src/data/items/srd-5e-2024.json). Run with --check in CI/tests; without it, rewrites firestore.rules.
import { readFileSync, writeFileSync } from "node:fs";

const firestore = new URL("../firestore.rules", import.meta.url);
const catalog = JSON.parse(readFileSync(new URL("../src/data/items/srd-5e-2024.json", import.meta.url), "utf8"));
const weapons = catalog.items.filter(i => i.category === "weapon" && i.weapon?.mastery);
const has = (w, p) => w.weapon.properties.some(x => x.toLowerCase() === p);
// Barbarian: Simple or Martial Melee weapons. Rogue: weapons it is proficient with (Simple; Martial with Finesse or Light).
const barbarian = weapons.filter(w => !w.weapon.ranged);
const rogue = weapons.filter(w => w.weapon.kind === "simple" || has(w, "finesse") || has(w, "light"));
// One split instead of evaluating each literal on high-cost multiclass writes.
const list = l => {
  if (l.some(w => !/^[a-z0-9-]+$/.test(w.id))) throw new Error("Unexpected mastery ID");
  return `'${l.map(w => w.id).join(",")}'.split(',')`;
};
const block = /    \/\/ BEGIN GENERATED WEAPON MASTERY CATALOG[\s\S]*?    \/\/ END GENERATED WEAPON MASTERY CATALOG/;
const original = readFileSync(firestore, "utf8");
if (!block.test(original)) throw new Error("Missing Weapon Mastery catalog markers.");
const generated = original.replace(block, () => [
  "    // BEGIN GENERATED WEAPON MASTERY CATALOG",
  "    // Regenerate with node scripts/gen-mastery-rules.mjs when the SRD data changes.",
  "    function masteryKinds(className) {",
  `      return className == 'Barbarian' ? ${list(barbarian)}`,
  `        : className == 'Rogue' ? ${list(rogue)}`,
  `        : ${list(weapons)};`,
  "    }",
  "    // END GENERATED WEAPON MASTERY CATALOG",
].join("\n"));
if (process.argv.includes("--check")) {
  if (original.replaceAll("\r\n", "\n") !== generated.replaceAll("\r\n", "\n")) throw new Error("Firestore Weapon Mastery catalog is stale.");
} else {
  writeFileSync(firestore, generated);
}
