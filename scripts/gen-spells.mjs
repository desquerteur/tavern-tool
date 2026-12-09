// Generates src/data/spells.json from the Open5e API, document "srd-2024" (SRD 5.2 only).
// SRD 5.2 by Wizards of the Coast LLC, licensed under CC-BY-4.0.
// Usage: node scripts/gen-spells.mjs
import { writeFileSync } from "node:fs";

const CLASSES = ["Bard", "Cleric", "Druid", "Paladin", "Ranger", "Sorcerer", "Warlock", "Wizard"];
let url = "https://api.open5e.com/v2/spells/?document__key=srd-2024&limit=100";
const raw = [];
while (url) {
  const r = await (await fetch(url)).json();
  raw.push(...r.results.filter(s => s.document?.key === "srd-2024"));
  url = r.next;
}

const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const spells = raw.map(s => ({
  name: s.name,
  level: s.level,
  school: s.school?.name ?? "",
  castingTime: cap(s.casting_time ?? ""),
  ritual: !!s.ritual,
  range: s.range_text ?? "",
  components: [s.verbal && "V", s.somatic && "S", s.material && "M"].filter(Boolean).join(", "),
  material: s.material_specified || undefined,
  duration: cap(s.duration ?? ""),
  concentration: !!s.concentration,
  classes: (s.classes ?? []).map(c => c.name).filter(c => CLASSES.includes(c)),
  description: s.desc ?? "",
  higherLevels: s.higher_level || undefined,
  damage: s.damage_roll ? `${s.damage_roll}${s.damage_types?.length ? " " + s.damage_types.join("/") : ""}` : undefined,
  save: s.saving_throw_ability ? cap(s.saving_throw_ability) : undefined,
  attack: s.attack_roll ? (/melee/i.test(s.desc ?? "") ? "melee" : "ranged") : undefined,
})).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));

writeFileSync("src/data/spells.json", JSON.stringify(spells));
const perLevel = {};
for (const s of spells) perLevel[s.level] = (perLevel[s.level] ?? 0) + 1;
console.log("spells:", spells.length, "per level:", perLevel);
for (const c of CLASSES) console.log(c, spells.filter(s => s.classes.includes(c)).length);

await import("./gen-lore-rules.mjs");
await import("./gen-savant-rules.mjs");
await import("./gen-initiate-rules.mjs");
