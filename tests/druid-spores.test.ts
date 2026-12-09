import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import type { ContentEntry } from "../src/lib/contentPacks";
import { subclassOptions } from "../src/lib/levelup";
import { rules2014 } from "../src/rules/2014";
import { rules2024 } from "../src/rules/2024";
import { parseSporesImport, selectedSpores, sporesFeatures, SPORES_CIRCLE } from "../src/rules/druidSpores";
import { subclassSpellBenefits, subclassSpellChoices } from "../src/rules/subclassSpells";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/spores-tce.json", import.meta.url), "utf8"));
const render = (node: unknown) => Array.isArray(node) ? node.join("\n") : "";
const packId = "testpack".padEnd(20, "1");
const parsed = () => {
  const data = fixture();
  const result = parseSporesImport(data.subclass[0], data.subclassFeature, render);
  assert(result);
  return result;
};
const base: ContentEntry = {
  type: "subclass", name: SPORES_CIRCLE, source: "TCE", info: { Klasse: "Druid" }, entriesText: "",
};

test("TCE import recognizes structured identity, edition, feature levels, and fixed spell rows", () => {
  for (const mutate of [
    (f: ReturnType<typeof fixture>) => { f.subclass[0].source = "HB"; },
    f => { f.subclass[0].classSource = "XPHB"; },
    f => { f.subclassFeature[0].subclassSource = "GGR"; },
    f => { f.subclassFeature[0].level = 3; },
    f => { f.subclassFeature.push(f.subclassFeature[0]); },
    f => { f.subclass[0].additionalSpells[0].prepared[3][0] = "scorching ray"; },
    f => { f.subclass[0].additionalSpells[0].known[2][0] = "chill touch|XPHB#c"; },
  ]) {
    const data = fixture();
    mutate(data);
    assert.equal(parseSporesImport(data.subclass[0], data.subclassFeature, render), undefined);
  }
  assert.equal(parsed().features.length, 6);
  assert.match(parsed().features[0].summary, /Synthetic fixture text/);
});

test("marked TCE stays distinct from a same-named homebrew and requires its own live pack and permission", () => {
  const homebrew = { ...base, source: "MYHB" };
  const entry = { ...base, packId, spores: parsed() };
  const entries = [homebrew, entry];
  const options = subclassOptions("Druid", entries, true, "5e-2024");
  assert.deepEqual(options.filter(o => o.name === SPORES_CIRCLE).map(o => o.source), ["MYHB", "TCE"]);
  assert.equal(subclassOptions("Druid", entries, false, "5e-2024").length, 1);
  assert.equal(selectedSpores(entries, "Druid", SPORES_CIRCLE, undefined, true), undefined);
  assert.equal(selectedSpores(entries, "Druid", SPORES_CIRCLE, packId, false), undefined);
  assert.equal(selectedSpores([homebrew], "Druid", SPORES_CIRCLE, packId, true), undefined);
  assert.equal(selectedSpores([entry, entry], "Druid", SPORES_CIRCLE, packId, true), undefined);
  assert.equal(selectedSpores(entries, "Druid", SPORES_CIRCLE, packId, true), entry);
});

test("the legacy subclass starts at 2 or 3 and grants SRD spells outside normal picks", () => {
  const meta = parsed();
  for (const rules of [rules2014, rules2024]) {
    const at = rules.subclassLevel("Druid");
    assert.deepEqual(sporesFeatures(meta, rules).map(f => f.level), [at, at, at, 6, 10, 14]);
    const benefits = (level: number) => subclassSpellBenefits(rules, "Druid", level, SPORES_CIRCLE, undefined, undefined, meta);
    assert.equal(benefits(at - 1).prepared.size, 0);
    assert.deepEqual([...benefits(2).prepared], at === 2 ? ["Chill Touch"] : []);
    assert.deepEqual([...benefits(3).prepared], ["Chill Touch", "Blindness/Deafness", "Gentle Repose"]);
    assert.equal(benefits(5).prepared.size, 5);
    assert.equal(benefits(7).prepared.size, 7);
    assert.equal(benefits(9).prepared.size, 9);
    assert.equal(benefits(9).bonusCantrips, 0);
    const gains = benefits(9);
    assert(gains.temporary.has("Blight"));
    assert(!gains.fixed.has("Blight"));
    assert(!subclassSpellChoices(rules, "Druid", gains).some(s => s.name === "Blight"));
    assert(subclassSpellChoices(rules, "Druid", gains, ["Blight"]).some(s => s.name === "Blight"));
    assert.equal(subclassSpellBenefits(rules, "Druid", 20, SPORES_CIRCLE).prepared.size, 0);
    assert.equal(subclassSpellBenefits(rules, "Wizard", 20, SPORES_CIRCLE, undefined, undefined, meta).prepared.size, 0);
  }
});
