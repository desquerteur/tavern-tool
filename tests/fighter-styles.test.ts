import test from "node:test";
import assert from "node:assert/strict";
import { checkFighterStyles, fighterChoices, fighterPicks, withFighterPicks } from "../src/rules/fighterStyles.ts";
import { ownsChoice } from "../src/rules/featEligibility.ts";
import type { Character } from "../src/lib/types.ts";

const old = "5e-2014", revised = "5e-2024";
const first = "Defense (Fighting Style)";
const second = "Archery (Champion Fighting Style)";
const fighter = (level: number, features: string[] = [first]) =>
  ({ level, features, className: "Fighter", subclass: "Champion" }) as Character;

test("creation and first secondary level require one edition-specific style", () => {
  for (const id of [old, revised]) {
    const draft = fighterChoices(id, undefined, 1, undefined, [], {}, false);
    assert(draft.problem);
    assert.equal(draft.firstOptions.length, id === old ? 6 : 4);
    assert.equal(draft.swap, false);
    const entry = fighterChoices(id, { level: 0 }, 1, undefined, [], { first: "Dueling" }, true);
    assert.equal(!!entry.problem, id !== old);
    assert(!entry.swap);
  }
});

test("Champion unlocks by class level, including late subclass selection", () => {
  for (const [id, level] of [[old, 10], [revised, 7]] as const) {
    assert(!fighterChoices(id, undefined, level - 1, "Champion", [], { first: "Defense" }, false).problem);
    assert(fighterChoices(id, undefined, level, "Champion", [], { first: "Defense" }, false).problem);
    const before = fighter(level - 1);
    assert.throws(() => checkFighterStyles(id, before, fighter(level), "advance"));
    checkFighterStyles(id, before, fighter(level, [first, second]), "advance");
    assert.throws(() => checkFighterStyles(id, { ...fighter(level), subclass: undefined }, fighter(level), "subclass"));
    checkFighterStyles(id, { ...fighter(level), subclass: undefined }, fighter(level, [first, second]), "subclass");
  }
});

test("only the starting grant may change on a further revised Fighter level", () => {
  const change = ["Archery (Fighting Style)", "Defense (Champion Fighting Style)"];
  checkFighterStyles(revised, fighter(6), fighter(7, change), "advance");
  assert.throws(() => checkFighterStyles(old, fighter(9), fighter(10, change), "advance"));
  assert.throws(() => checkFighterStyles(revised, fighter(7, [first, second]), fighter(8, change), "advance"));
  assert.throws(() => checkFighterStyles(revised, fighter(1), fighter(1, ["Archery (Fighting Style)"]), "review"));
  assert.throws(() => checkFighterStyles(revised, fighter(1), fighter(2, []), "advance"));
});

test("duplicates and stale picks conflict with Champion, pending ASIs and other tracks", () => {
  assert(ownsChoice([second], "Archery"));
  assert(fighterChoices(revised, fighter(6), 7, "Champion", [first], { champion: "Defense" }, true).problem);
  for (const tag of ["Archery (Feat)", "Archery (Fighting Style)", second]) {
    const m = fighterChoices(revised, fighter(6), 7, "Champion", [first, tag], { champion: "Archery" }, true);
    assert(m.problem);
    assert(!m.firstOptions.some(o => o.name === "Archery"));
  }
  assert.throws(() => checkFighterStyles(revised, fighter(7, [first, second]),
    fighter(8, [first, second, "Archery (Feat)"]), "advance"));
});

test("legacy tags stay intact on unrelated levels; rebuild cannot infer an ambiguous grant", () => {
  checkFighterStyles(revised, fighter(1, []), fighter(2, []), "advance");
  const high = fighter(19);
  assert(!fighterChoices(revised, high, 20, "Champion", [first], {}, true).swap);
  assert(fighterChoices(revised, high, 1, undefined, [], {}, false).problem);
  checkFighterStyles(revised, high, { ...fighter(1), subclass: undefined }, "review");
  const tags = withFighterPicks(["Alert (Feat)", first, second], { first: "Great Weapon Fighting" });
  assert.deepEqual(tags, ["Alert (Feat)", "Great Weapon Fighting (Fighting Style)"]);
  assert.equal(fighterPicks(tags).champion, undefined);
});

test("a secondary Fighter swap cannot be made while advancing the starter", () => {
  const source = (level: number, style: string, last = "Fighter") => ({
    className: "Monk", level: level + 1, features: [], progression: {
      order: ["Monk", "Fighter"], levels: { Monk: 1, Fighter: level }, last,
      secondary: { Fighter: { features: [style], spells: [] } },
    },
  }) as Character;
  const before = source(1, first);
  const next = "Archery (Fighting Style)";
  checkFighterStyles(revised, before, source(2, next), "advance");
  assert.throws(() => checkFighterStyles(revised, before, source(2, next, "Monk"), "advance"));
});

test("a Champion rebuild preserves both historical tags and DM review rejects losing either", () => {
  const historical = [first, "Archery (Fighting Style)"];
  const before = fighter(10, historical);
  for (const id of [old, revised]) {
    const m = fighterChoices(id, before, 11, "Champion", historical, {}, false);
    assert.deepEqual(withFighterPicks(["Action Surge"], m), ["Action Surge", ...historical]);
    assert.throws(() => checkFighterStyles(id, before, fighter(11, [first]), "review"));
    checkFighterStyles(id, before, fighter(11, historical), "review");
  }
});

test("exhausted SRD style pools do not block multiclass entry or Champion progression", () => {
  const tags = ["Defense (Feat)", "Archery (Feat)", "Two-Weapon Fighting (Feat)", "Great Weapon Fighting (Feat)"];
  const entry = fighterChoices(revised, { level: 0 }, 1, undefined, tags, {}, true);
  assert(!entry.firstOptions.length && !entry.problem);
  const existing = [first, ...tags.slice(1)];
  const grant = fighterChoices(revised, fighter(6, existing), 7, "Champion", existing, {}, true);
  assert(!grant.secondOptions.length && !grant.problem);
  checkFighterStyles(revised, fighter(6, existing), fighter(7, existing), "advance");
  assert.throws(() => checkFighterStyles(revised, fighter(6, existing.slice(0, -1)), fighter(7, existing.slice(0, -1)), "advance"));
});
