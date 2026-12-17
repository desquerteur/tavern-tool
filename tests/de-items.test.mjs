import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = file => JSON.parse(readFileSync(new URL("../" + file, import.meta.url), "utf8"));
const dir = "src/data/officialSrd/de/";
const sources = read(dir + "sources.json");
// The PDF sometimes encodes a discretionary line break as U+2011.
const compact = text => text.replace(/\u2011\s+(?=\p{Ll})/gu, "").replace(/\s+/g, "");

for (const [year, count, magicCount] of [[2014, 431, 240], [2024, 430, 258]]) {
  const edition = "5e-" + year;
  const { items } = read("src/data/items/srd-" + edition + ".json");
  const map = read("scripts/de-items-" + year + ".json");
  const de = read(dir + "items-" + edition + ".json");
  const { pages, sha256 } = read(dir + "pages-" + edition + ".json");
  const { firstPage, pdfSha256 } = sources[edition];

  test(edition + " German item overlays cover exactly the canonical IDs and mapped page ranges", () => {
    assert.equal(items.length, count);
    assert.equal(items.filter(item => item.category === "magic").length, magicCount);
    const ids = new Set(items.map(item => item.id));
    assert.equal(ids.size, count);
    assert.deepEqual(new Set(Object.keys(map)), ids);
    assert.deepEqual(new Set(Object.keys(de)), ids);
    assert.equal(sha256, pdfSha256);
    const occupied = new Set();
    for (const { id, category } of items) {
      const [name, ...ranges] = map[id];
      const overlay = de[id];
      assert.deepEqual(Object.keys(overlay).sort(), ["description", "name", "page"], id);
      assert.equal(overlay.name, name, id);
      assert.ok(name && overlay.description.trim(), id);
      assert.doesNotMatch(name + overlay.description, /Systemreferenzdokument|Wiederverkauf|\u00ad|\ufffd|\u200b/, id);
      assert.equal(overlay.page, Number(ranges[0].split(":")[0]), id);
      const fragments = [];
      for (const range of ranges) {
        assert.match(range, /^\d+:\d+-\d+$/, id);
        const [p, first, last] = range.split(/[:-]/).map(Number);
        assert.ok(first >= 2 && first <= last, id);
        const magic = category === "magic";
        const [low, high] = year === 2014 ? (magic ? [228, 283] : [66, 75]) : (magic ? [242, 294] : [102, 113]);
        assert.ok(p >= low && p <= high, id + " " + range);
        if (magic) {
          for (let n = first; n <= last; n++) {
            const line = p + ":" + n;
            assert.ok(!occupied.has(line), id + " overlaps another item at " + line);
            occupied.add(line);
          }
        }
        fragments.push(pages[p - firstPage]);
      }
      const source = compact(fragments.join(" "));
      if (category === "magic") assert.ok(source.includes(compact(name)), id);
      // Most items are contiguous. Two capacity entries have separate notes;
      // the revised crab apparatus table is on the previous PDF page.
      const separate = year === 2014 ? ["backpack", "pouch"].includes(id) : id === "apparatus-of-the-crab";
      const passages = separate ? overlay.description.split("\n") : [overlay.description];
      for (const passage of passages) assert.ok(source.includes(compact(passage)), id);
    }
  });

  test(edition + " German equipment rules and similar names stay edition- and ID-specific", () => {
    assert.equal(de.dagger.name, "Dolch");
    assert.match(de.dagger.description, /1W4 Stich/);
    assert.match(de["amulet-of-health"].description, /Konstitutionswert 19/);
    assert.match(de["wand-of-web"].description, year === 2014 ? /Rettungswurf-SG 15/ : /Rettungswurf-SG 13/);
    if (year === 2014) {
      assert.equal(de["amulet-of-health"].name, de["periapt-of-health"].name);
      assert.match(de["periapt-of-health"].description, /gegen alle Krankheiten immun/);
      assert.match(de.backpack.description, /außen am Rucksack/);
    } else {
      assert.match(de.dagger.description, /Einkerben/);
      assert.match(de["apparatus-of-the-crab"].description, /10 Die hintere Luke/);
      assert.match(de.antitoxin.description, /Gegengift/);
    }
  });
}
