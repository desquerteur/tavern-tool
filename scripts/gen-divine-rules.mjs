// Run with node --import ./tests/ts-hooks.mjs scripts/gen-divine-rules.mjs [--check].
import { readFileSync, writeFileSync } from "node:fs";
import { loadRules } from "../src/rules/index.ts";
import { landSpells, landTerrains } from "../src/rules/druidLand.ts";
import { subclassSpellBenefits } from "../src/rules/subclassSpells.ts";

const file = new URL("../firestore.rules", import.meta.url);
const source = readFileSync(file, "utf8").replaceAll("\r\n", "\n");
const block = /      \/\/ BEGIN GENERATED DIVINE CATALOG[\s\S]*?      \/\/ END GENERATED DIVINE CATALOG/;
if (!block.test(source)) throw new Error("Missing divine catalog markers");
const join = names => {
  if (names.some(n => !n || n.includes(",")) || new Set(names).size !== names.length) throw new Error("Invalid catalog");
  return names.join(",");
};
const lines = [
  "      // BEGIN GENERATED DIVINE CATALOG",
  "      // Regenerate via scripts/gen-divine-rules.mjs. Spells sorted by grade, then cumulative ends.",
  "      function divineCatalog(revised, cleric) {",
];
for (const id of ["5e-2024", "5e-2014"]) {
  const r = await loadRules(id);
  for (const name of ["Cleric", "Druid"]) {
    const cantrips = join(r.classSpells(name, 0).map(s => s.name));
    const pool = r.classSpells(name).filter(s => s.level > 0).sort((a, b) => a.level - b.level);
    const ends = Array.from({ length: 9 }, (_, i) => pool.filter(s => s.level <= i + 1).length);
    const prefix = id === "5e-2024" ? name === "Cleric" ? "return revised ? (cleric ? " : "  : "
      : name === "Cleric" ? "  : (cleric ? " : "  : ";
    const end = name === "Cleric" ? "" : id === "5e-2024" ? ")" : ");";
    lines.push("        " + prefix + JSON.stringify([cantrips, join(pool.map(s => s.name)), ends]) + end);
  }
}
lines.push("      }", "      function divineGrants(revised, cleric, terrain) {");
for (const id of ["5e-2024", "5e-2014"]) {
  const r = await loadRules(id);
  const life = [...subclassSpellBenefits(r, "Cleric", 9, r.subclassOf("Cleric")).fixed];
  const land = Object.fromEntries(landTerrains(id, "Druid", 9, r.subclassOf("Druid"))
    .map(t => [t, join(landSpells(id, 9, t))]));
  lines.push("        " + (id === "5e-2024" ? "return revised ? " : "  : ") + "(cleric ? "
    + JSON.stringify(join(life)) + " : " + JSON.stringify(land) + "[terrain])" + (id === "5e-2014" ? ";" : ""));
}
lines.push("      }", "      // Half caster: pool, class grants, oath grants, then per-level [end, class count, oath count, quota].",
  "      function halfCatalog(revised, paladin) {");
for (const [id, name, prefix] of [
  ["5e-2024", "Ranger", "return !paladin ? "],
  ["5e-2024", "Paladin", "  : revised ? "],
  ["5e-2014", "Paladin", "  : "],
]) {
  const r = await loadRules(id);
  const pool = r.classSpells(name).filter(s => s.level > 0).sort((a, b) => a.level - b.level);
  const base = new Set(), oath = new Set();
  const levels = Array.from({ length: 19 }, (_, i) => {
    const level = i + 1;
    const max = Math.max(0, ...r.spellSlots(name, level).map(s => s.spellLevel));
    const fixed = subclassSpellBenefits(r, name, level).fixed;
    for (const spell of fixed) base.add(spell);
    for (const spell of subclassSpellBenefits(r, name, level, r.subclassOf(name)).fixed) {
      if (!fixed.has(spell)) oath.add(spell);
    }
    const limit = id === "5e-2024" ? r.spellCount(name, level).count : Math.floor(level / 2) + 10;
    return [pool.filter(s => s.level <= max).length, base.size, oath.size, limit];
  });
  const catalog = [join(pool.map(s => s.name)), [...base], [...oath], levels.map(row => row.join(':')).join(',')];
  lines.push("        " + prefix + JSON.stringify(catalog) + (id === "5e-2014" ? ";" : ""));
}
lines.push("      }", "      // END GENERATED DIVINE CATALOG");
const updated = source.replace(block, () => lines.join("\n"));
if (process.argv.includes("--check")) {
  if (updated !== source) throw new Error("Stale divine spell catalog");
} else writeFileSync(file, updated);
