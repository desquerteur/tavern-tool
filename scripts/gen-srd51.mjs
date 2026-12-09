// Generates the 2014-rules data (System Reference Document 5.1) from the Open5e API, document "srd-2014".
// SRD 5.1 by Wizards of the Coast LLC, licensed under CC-BY-4.0
// (https://creativecommons.org/licenses/by/4.0/legalcode). Only SRD 5.1 content is fetched; no other source.
// Output: src/data/srd51/spells.json, src/data/srd51/features.json, src/data/srd51/feats.json
// Usage: node scripts/gen-srd51.mjs
import { mkdirSync, writeFileSync } from "node:fs";

const API = "https://api.open5e.com/v2";
const DOC = "srd-2014";
const OUT = "src/data/srd51";
mkdirSync(OUT, { recursive: true });

async function all(path) {
  let url = `${API}/${path}/?document__key=${DOC}&limit=100`;
  const out = [];
  while (url) {
    const r = await (await fetch(url)).json();
    out.push(...r.results.filter((x) => (x.document?.key ?? DOC) === DOC));
    url = r.next;
  }
  return out;
}

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const CLASSES = ["Bard", "Cleric", "Druid", "Paladin", "Ranger", "Sorcerer", "Warlock", "Wizard"];

// ---- Spells (same shape as src/data/spells.json) ----
// Class lists: Open5e's srd-2014 lists mix in subclass spells (e.g. Circle of the Land), and Paladin is empty.
// The base-class lists come from 5e-bits/5e-database (MIT code; SRD 5.1 content), field `classes` only.
const BITS = "https://raw.githubusercontent.com/5e-bits/5e-database/main/src/2014/en/5e-SRD-Spells.json";
const classLists = new Map((await (await fetch(BITS)).json()).map((s) => [s.name.toLowerCase(), (s.classes ?? []).map((c) => c.name)]));
const rawSpells = await all("spells");
const spells = rawSpells.map((s) => ({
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
  classes: (classLists.get(s.name.toLowerCase()) ?? (s.classes ?? []).map((c) => c.name)).filter((c) => CLASSES.includes(c)),
  description: s.desc ?? "",
  higherLevels: s.higher_level || undefined,
  damage: s.damage_roll ? `${s.damage_roll}${s.damage_types?.length ? " " + s.damage_types.join("/") : ""}` : undefined,
  save: s.saving_throw_ability ? cap(s.saving_throw_ability) : undefined,
  attack: s.attack_roll ? (/melee/i.test(s.desc ?? "") ? "melee" : "ranged") : undefined,
})).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
writeFileSync(`${OUT}/spells.json`, JSON.stringify(spells));

// ---- Class and subclass features: [level, name, summary] rows ----
const summary = (desc) => {
  const text = (desc ?? "").replace(/\r/g, "").replace(/\n+/g, " ").replace(/\s+/g, " ").trim();
  if (text.length <= 240) return text;
  const cut = text.slice(0, 240);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("; "));
  return end > 80 ? cut.slice(0, end + 1) : `${cut.trimEnd()}…`;
};
// Ability Score Improvement rows are left out: the 2014 engine adds them from its own (complete) level table.
const rowsOf = (cls) => (cls.features ?? [])
  .filter((f) => f.feature_type !== "CLASS_TABLE_DATA" && (f.gained_at ?? []).length && f.name !== "Ability Score Improvement")
  .flatMap((f) => f.gained_at.map((g) => [g.level, f.name, summary(f.desc)]))
  .sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1]));
const tableOf = (cls) => Object.fromEntries((cls.features ?? [])
  .filter((f) => f.feature_type === "CLASS_TABLE_DATA")
  .map((f) => [f.name, Object.fromEntries((f.data_for_class_table ?? []).map((d) => [d.level, d.column_value]))]));

const rawClasses = await all("classes");
const features = {};
for (const c of rawClasses.filter((x) => !x.subclass_of)) features[c.name] = { rows: rowsOf(c), table: tableOf(c) };
for (const s of rawClasses.filter((x) => x.subclass_of)) {
  const parent = features[s.subclass_of.name];
  if (parent) parent.subclass = { name: s.name, rows: rowsOf(s) };
}
writeFileSync(`${OUT}/features.json`, JSON.stringify(features));

// ---- Feats (SRD 5.1 has one: Grappler) ----
const feats = (await all("feats")).map((f) => ({ name: f.name, summary: summary(f.desc), prerequisite: f.prerequisite || undefined }));
writeFileSync(`${OUT}/feats.json`, JSON.stringify(feats));

console.log("spells:", spells.length, "classes:", Object.keys(features).length,
  "subclasses:", Object.values(features).filter((f) => f.subclass).length, "feats:", feats.length);
for (const c of CLASSES) console.log(c, spells.filter((s) => s.classes.includes(c)).length);

await import("./gen-lore-rules.mjs");
