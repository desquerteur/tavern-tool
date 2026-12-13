import { readFileSync, writeFileSync } from "node:fs";

// Read the builder catalogs directly so a new proficiency cannot drift from the rules.
import "../tests/ts-hooks.mjs";
const { HUMAN_TOOLS } = await import("../src/rules/humanOrigin.ts");
const { SKILLS, BACKGROUNDS } = await import("../src/data/srd.ts");

const rules = new URL("../firestore.rules", import.meta.url);
const data = JSON.parse(readFileSync(new URL("../src/data/spells.json", import.meta.url), "utf8"));
const match = (list, level) => data.filter(s => s.level === level && s.classes.includes(list))
  .map(s => s.name.replace(/[|\\{}()[\]^$+*?.]/g, "\\$&")).join("|");
const format = (list, level) => JSON.stringify("^(" + match(list, level) + ")$");
const section = `    // BEGIN GENERATED MAGIC INITIATE CATALOG
    // Regenerate with node scripts/gen-initiate-rules.mjs after changing the SRD data.
    function skilledOptions(skills, tools, background) {
      return skills.hasOnly(${JSON.stringify(Object.keys(SKILLS))})
        && tools.hasOnly(${JSON.stringify(HUMAN_TOOLS)})
        && !skills.hasAny(${JSON.stringify(Object.fromEntries(BACKGROUNDS.map(b => [b.name, b.skills])))}.get(background, []));
    }
    function initiateOptions(list) {
      return list == 'Druid'
        ? [${format("Druid", 0)}, ${format("Druid", 1)}]
        : list == 'Cleric'
        ? [${format("Cleric", 0)}, ${format("Cleric", 1)}]
        : [${format("Wizard", 0)}, ${format("Wizard", 1)}];
    }
    // END GENERATED MAGIC INITIATE CATALOG`;
const original = readFileSync(rules, "utf8");
const markers = /    \/\/ BEGIN GENERATED MAGIC INITIATE CATALOG[\s\S]*?    \/\/ END GENERATED MAGIC INITIATE CATALOG/;
if (!markers.test(original)) throw new Error("Missing Magic Initiate catalog markers");
const generated = original.replace(markers, () => section);
if (process.argv.includes("--check")) {
  if (original.replaceAll("\r\n", "\n") !== generated.replaceAll("\r\n", "\n")) throw new Error("Firestore Magic Initiate catalog is stale.");
} else {
  writeFileSync(rules, generated);
}
