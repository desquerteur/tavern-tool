import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";

const dir = new URL("../src/data/officialSrd/", import.meta.url);
const read = (file) => readFileSync(new URL(file, dir), "utf8").replace(/\r\n/g, "\n");
const parse = (file) => JSON.parse(read(file));
const sources = parse("sources.json");
const audit = parse("audit.json");
const cases = [
  ["5e-2014", "5.1", 317, "srd-2014", "Armor Class", /Hit Points 135\b/, /Enslave \(3\/Day\)/],
  ["5e-2024", "5.2.1", 330, "srd-2024", "AC", /HP 150\b/, /Dominate Mind \(2\/Day\)/],
];

for (const [edition, version, count, apiKey, ac, hp, ability] of cases) {
  test(edition + " ships only the audited official monster snapshot", () => {
    const source = sources[edition];
    const raw = read("monsters-" + edition + ".json");
    const { edition: actualEdition, version: actualVersion, monsters } = JSON.parse(raw);
    assert.equal(actualEdition, edition);
    assert.equal(actualVersion, version);
    assert.equal(monsters.length, count);
    assert.equal(audit[edition].pdfCount, count);
    assert.equal(audit[edition].datasetSha256, createHash("sha256").update(raw).digest("hex"));
    assert.equal(source.license, "CC-BY-4.0");
    assert.equal(source.open5eKey, apiKey);
    assert.equal(source.publisher, "Wizards of the Coast LLC");
    assert.equal(new URL(source.pdf).hostname, "media.dndbeyond.com");
    assert.match(source.pdfSha256, /^[0-9a-f]{64}$/);
    assert.equal(new Set(monsters.map(({ id }) => id)).size, count);
    assert.ok(monsters.every((m) =>
      m.page >= source.firstPage && m.page <= source.lastPage &&
      m.classification && m.statBlock.startsWith(ac + " ") &&
      /STR \d+ \(/.test(m.statBlock) && /^(?:[0-9]+|1\/[248])$/.test(m.cr)));
    assert.ok(!monsters.some(({ id }) => ["beholder", "mindflayer", "giantfly"].includes(id)));

    const aboleth = monsters.find(({ id }) => id === "aboleth");
    assert.equal(aboleth.page, source.firstPage);
    assert.match(aboleth.statBlock, hp);
    assert.match(aboleth.statBlock, ability);
  });
}

test("known scope/edition differences are not silently imported", () => {
  const older = parse("monsters-5e-2014.json").monsters;
  const newer = parse("monsters-5e-2024.json").monsters;
  assert.ok(older.some(({ id }) => id === "bugbear"));
  assert.ok(!older.some(({ id }) => id === "bugbearstalker"));
  assert.ok(newer.some(({ id }) => id === "bugbearstalker"));
  assert.ok(audit["5e-2014"].open5e.apiOnly.includes("Giant Rat (Diseased)"));
  assert.ok(audit["5e-2024"].open5e.apiOnly.includes("Giant Fly"));
});
for (const [edition, version] of cases) {
  test(edition + " page search matches the authorised PDF, item edition and section links", () => {
    const raw = read("pages-" + edition + ".json");
    const { chapters, pages, sha256, version: actual } = JSON.parse(raw);
    const legacy = edition === "5e-2014";
    const first = legacy ? 3 : 5;
    assert.equal(actual, version);
    assert.equal(sha256, sources[edition].pdfSha256);
    assert.equal(sha256, parse("../items/sources.json")[edition].pdfSha256);
    assert.equal(createHash("sha256").update(raw).digest("hex"), audit[edition].searchSha256);
    assert.deepEqual(chapters, parse("chapters.json")[edition]);
    assert.equal(+Object.keys(chapters)[0], first);
    assert.equal(pages.length, legacy ? 401 : 360);
    assert.ok(pages.every(page => page.trim() && !page.includes("\uFFFD")));
    assert.match(pages[(legacy ? 19 : 41) - first], /Wild Shape/);
    assert.equal(pages.some(page => page.includes("Heroic Inspiration")), !legacy);
    assert.match(pages[+Object.keys(chapters).at(-1) - first], legacy ? /Nonplayer Characters/ : /Animals/);
  });
}

test("revised chapter links target the printed headings, not early bookmarks", () => {
  const { chapters, pages } = parse("pages-5e-2024.json");
  for (const [page, name] of Object.entries(chapters)) assert.ok(pages[Number(page) - 5].includes(name), name);
  assert.deepEqual([83, 87, 89, 104].map(n => chapters[n]), ["Character Origins", "Feats", "Equipment", "Spells"]);
});
