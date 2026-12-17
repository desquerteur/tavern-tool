import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";

const dir = new URL("../src/data/officialSrd/de/", import.meta.url);
const read = file => readFileSync(new URL(file, dir), "utf8").replace(/\r\n/g, "\n");
const sources = JSON.parse(read("sources.json"));
const sections = JSON.parse(read("chapters.json"));
const hash = text => createHash("sha256").update(text).digest("hex");

for (const [edition, version, path, first, last, indexHash, attributionHash] of [
  ["5e-2014", "5.1", "5.1/SRD_CC_v5.1_DE.pdf", 2, 450,
    "1692f39c4bc5d17a746b99de44c5b111fa76b4d5c4fe7a186eae322cab543427",
    "7855e9b56915346a4a8680f1b63e0efe9c98176601a19c488e6a9f373b9c5139"],
  ["5e-2024", "5.2.1", "5.2/DE_SRD_CC_v5.2.1.pdf", 5, 412,
    "c7fde6490da21dbb54389af906aa69dc77e755ffc5dfcb495f78a236f9b6f237",
    "5b5e16685bc0408f09984c37334d421ea9ec0c593db7388a975224809fa67cbd"],
]) {
  const legacy = edition === "5e-2014";
  const raw = read("pages-" + edition + ".json");
  const index = JSON.parse(raw);
  const page = n => index.pages[n - first];

  test(edition + " German search uses the reviewed PDF and page-one notice", () => {
    const source = sources[edition];
    assert.equal(source.pdf, "https://media.dndbeyond.com/compendium-images/srd/" + path);
    assert.equal(source.version, version);
    assert.equal(index.version, version);
    assert.equal(source.pdfSha256, index.sha256);
    assert.equal(source.license, "CC-BY-4.0");
    assert.ok(source.attribution.includes(source.licenseUrl));
    assert.equal(hash(source.attribution), attributionHash);
    assert.equal(hash(raw), indexHash);
    assert.deepEqual([source.firstPage, source.lastPage, source.pageCount], [first, last, last]);
  });

  test(edition + " German chapters and hits point to physical pages, including after blank leaves", () => {
    assert.deepEqual(index.chapters, sections[edition]);
    assert.equal(+Object.keys(index.chapters)[0], first);
    assert.equal(index.pages.length, last - first + 1);
    const anchors = legacy ? { 8: "Barbar Klassenmerkmale", 90: "Zeit In Situationen", 292: "Monster (A)" } : {};
    for (const [n, title] of Object.entries(index.chapters)) {
      assert.ok(page(+n).includes(anchors[n] ?? title), title);
    }
    index.pages.forEach((text, i) => {
      const n = first + i;
      if (legacy && n === 29) return assert.equal(text, "");
      assert.ok(text && text.trim() === text && text === text.normalize("NFC"), edition + " p. " + n);
      assert.doesNotMatch(text, /Systemreferenzdokument|Nicht für den Wiederverkauf|\uFFFD|\u00ad|\u200b|\s{2}/);
    });
    assert.match(page(legacy ? 15 : 42), /Tiergestalt/);
    assert.match(page(legacy ? 292 : 300), /Aboleth/);
    assert.match(page(last), legacy ? /Stadtwachen/ : /Wiesel/);
    assert.equal(index.pages.some(text => text.includes("Heldische Inspiration")), !legacy);
    if (legacy) {
      assert.match(page(8), /Kampfrausch-Anzahl/);
      assert.match(page(9), /Stärke- und/);
      assert.match(page(30), /^Kleriker Klassenmerkmale/);
      assert.match(page(54), /Stufe Übungsbonus Zaubereipunkte/);
    } else {
      assert.match(page(5), /Fernkampfangriffe/);
      assert.match(page(22), /Charaktererstellung/);
    }
  });
}
