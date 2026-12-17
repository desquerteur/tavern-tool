import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const dir = new URL("../src/data/officialSrd/", import.meta.url);
const read = file => JSON.parse(readFileSync(new URL(file, dir), "utf8"));

function abilities(text) {
  const pattern = /(?:STR|STÄ|DEX|GES|CON|KON|INT|WIS|WEI|CHA) (\d+) \(([+−-]\d+)(?:, (?:Save|RW) ([+−-]?\d+))?\)/g;
  return Array.from(text.matchAll(pattern), match => match.slice(1));
}

for (const [edition, count] of [["5e-2014", 317], ["5e-2024", 330]]) {
  const file = "monsters-" + edition + ".json";
  const canonical = read(file);
  const de = read("de/" + file);
  const byId = new Map(de.monsters.map(m => [m.id, m]));
  const legacy = edition === "5e-2014";

  test(edition + " German stat blocks match canonical IDs, scores, modifiers and saves", () => {
    assert.equal(de.version, canonical.version);
    assert.equal(de.edition, edition);
    assert.equal(de.monsters.length, count);
    assert.equal(byId.size, count);
    assert.equal(new Set(de.monsters.map(m => m.name)).size, count);
    assert.deepEqual(new Set(byId.keys()), new Set(canonical.monsters.map(m => m.id)));
    for (const en of canonical.monsters) {
      const m = byId.get(en.id);
      assert.equal(m.cr, en.cr, m.id);
      assert.equal(parseInt(m.armor, 10), parseInt(en.armor, 10), m.id);
      assert.equal(parseInt(m.hp, 10), parseInt(en.hp, 10), m.id);
      assert.equal(m.initiative?.replace("–", "−") ?? null, en.initiative, m.id);
      assert.equal(abilities(m.statBlock).length, 6, m.id);
      assert.deepEqual(abilities(m.statBlock), abilities(en.statBlock), m.id);
    }
  });

  test(edition + " every German monster link opens the page containing its translated name", () => {
    const { firstPage } = read("de/sources.json")[edition];
    const { pages } = read("de/pages-" + edition + ".json");
    for (const { id, name, page } of de.monsters) {
      assert.ok(pages[page - firstPage]?.includes(name), id + " on page " + page);
    }
  });

  test(edition + " German text uses local source pages and excludes adjacent material", () => {
    for (const { id, page, name, classification, statBlock, cr } of de.monsters) {
      assert.ok(name && classification.includes(","), id);
      assert.ok(legacy ? (page >= 292 && page <= 401 || page >= 410 && page <= 450)
        : page >= 300 && page <= 412, id);
      assert.match(statBlock, legacy ? /^Rüstungsklasse / : /^RK /, id);
      assert.match(statBlock, /^Bewegungsrate /m, id);
      assert.ok(statBlock.includes((legacy ? "\nHerausforderungsgrad " : "\nHG ") + cr + " "), id);
      assert.doesNotMatch(statBlock, /Systemreferenzdokument|Wiederverkauf|Variante:|\u00ad|\ufffd/, id);
    }
    const withoutActions = de.monsters.filter(m => !m.statBlock.includes("\nAktionen\n"));
    assert.deepEqual(withoutActions.map(m => m.id).sort(), legacy
      ? ["frog", "seahorse", "shrieker"] : ["shriekerfungus"]);
    assert.equal(de.monsters.filter(m => m.statBlock.includes("\nLegendäre Aktionen\n")).length, 30);
    assert.equal(byId.get("aboleth").page, legacy ? 292 : 300);
    assert.match(byId.get("aboleth").statBlock, legacy
      ? /Versklaven \(3-mal täglich\)/ : /Gedanken beherrschen \(2-mal täglich\)/);
    assert.equal(byId.get("guard").name, "Wache");
    assert.equal(byId.get("guard").page, legacy ? 450 : 383);
    assert.equal(byId.get("ancientsilverdragon").page, legacy ? 328 : 371);
    assert.match(byId.get("drafthorse").statBlock, /Wuchtschaden\.$/);
  });
}
