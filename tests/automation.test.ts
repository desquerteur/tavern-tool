import test from "node:test";
import assert from "node:assert/strict";
import { VISIBLE_AREAS, AREAS, automationOf, setArea, setAll, enabled, activeArea } from "../src/lib/automation.ts";

test("new and legacy campaigns default to maximum without mutating saved settings", () => {
  const old = Object.freeze({});
  assert.equal(AREAS.length, 12);
  for (const area of AREAS) {
    assert.equal(enabled(undefined, area), true);
    assert.equal(enabled(old, area), true);
  }
  assert.deepEqual(old, {});
});

test("one campaign can allow only reactions and another can disable only rests", () => {
  const manual = setAll(false);
  const a = setArea(manual, "reactions", true);
  const b = setArea(undefined, "resources", false);
  for (const area of AREAS) {
    assert.equal(enabled(manual, area), false);
    assert.equal(enabled(a, area), area === "reactions");
    assert.equal(enabled(b, area), area !== "resources");
  }
  assert.deepEqual(setArea(a, "reactions", false), manual);
  assert.deepEqual(setArea(b, "resources", true), setAll(true));
});

test("all off also covers future areas; invalid overrides fall back to the campaign default", () => {
  const loaded = automationOf({ defaultOn: false, overrides: { damage: "on", monsters: true } });
  assert.equal(loaded.defaultOn, false);
  assert.equal(enabled(loaded, "damage"), false);
  assert.equal(enabled(loaded, "monsters"), true);
  assert.deepEqual(automationOf(null), setAll(true));
  assert.deepEqual(automationOf({ defaultOn: "off" }), setAll(true));
  assert.deepEqual(automationOf(JSON.parse(JSON.stringify(loaded))), loaded);
});

test("sheet automation never leaks permissions across campaigns or uses pending settings", () => {
  assert.equal(activeArea("rolls", undefined, undefined, undefined), true);
  assert.equal(activeArea("rolls", "a", undefined, undefined), false);
  assert.equal(activeArea("rolls", "a", "b", setAll(true)), false);
  assert.equal(activeArea("rolls", "a", "a", undefined), true);
  assert.equal(activeArea("rolls", "a", "a", setAll(false)), false);
  assert.equal(activeArea("rolls", "b", "b", setArea(setAll(false), "rolls", true)), true);
});

test("the wizard exposes only integrated areas and preserves hidden policy choices", () => {
  assert(VISIBLE_AREAS.includes("rolls"));
  assert.equal(new Set(VISIBLE_AREAS).size, VISIBLE_AREAS.length);
  assert(VISIBLE_AREAS.includes("resources"));
  assert(!VISIBLE_AREAS.includes("movement"));
  const edited = setArea(setArea(undefined, "items", false), "rolls", false);
  assert.equal(enabled(edited, "items"), false);
  assert.equal(enabled(edited, "movement"), true);
});

test("spell slot spending is its own area, shown right after rest recovery and on by default", () => {
  assert.deepEqual(AREAS.slice(6), ["resources", "slots", "healing", "temporaryHp", "concentration", "movement"]);
  assert.equal(VISIBLE_AREAS[VISIBLE_AREAS.indexOf("resources") + 1], "slots");
  assert.equal(enabled(undefined, "slots"), true);
  assert.equal(enabled(automationOf({}), "slots"), true);
  // Turning off rest recovery leaves slot spending alone, and the other way round.
  assert.equal(enabled(setArea(undefined, "resources", false), "slots"), true);
  const manualSlots = setArea(undefined, "slots", false);
  assert.equal(enabled(manualSlots, "resources"), true);
  assert.equal(enabled(manualSlots, "slots"), false);
  assert.deepEqual(automationOf(JSON.parse(JSON.stringify(manualSlots))), manualSlots);
  // All off also covers the new area for existing all-off campaigns; solo play stays automatic.
  assert.equal(enabled(automationOf({ defaultOn: false, overrides: {} }), "slots"), false);
  assert.equal(activeArea("slots", undefined, undefined, setAll(false)), true);
  assert.equal(activeArea("slots", "a", undefined, undefined), false);
});

test("class self-healing follows the party baseline without affecting rests, slots or potions", () => {
  assert(VISIBLE_AREAS.includes("healing"));
  assert.equal(enabled(undefined, "healing"), true);
  assert.equal(enabled(setAll(false), "healing"), false);
  assert.equal(activeArea("healing", "a", "b", setAll(true)), false);
  assert.equal(activeArea("healing", undefined, undefined, setAll(false)), true);
  for (const baseline of [true, false]) {
    const policy = setArea(setAll(baseline), "healing", !baseline);
    assert.deepEqual(automationOf(JSON.parse(JSON.stringify(policy))), policy);
    assert.equal(enabled(policy, "healing"), !baseline);
    for (const key of ["resources", "slots", "items"] as const) assert.equal(enabled(policy, key), baseline);
  }
});

test("temporary HP grants are independent from healing and follow existing campaign presets", () => {
  assert.equal(VISIBLE_AREAS[VISIBLE_AREAS.indexOf("healing") + 1], "temporaryHp");
  assert.equal(activeArea("temporaryHp", "a", "b", setAll(true)), false);
  assert.equal(activeArea("temporaryHp", undefined, undefined, setAll(false)), true);
  assert.equal(enabled(automationOf({ defaultOn: false, overrides: { healing: true } }), "temporaryHp"), false);
  assert.equal(enabled(automationOf({ overrides: { healing: false } }), "temporaryHp"), true);
  for (const baseline of [true, false]) {
    const policy = setArea(setAll(baseline), "temporaryHp", !baseline);
    assert.deepEqual(automationOf(JSON.parse(JSON.stringify(policy))), policy);
    assert.equal(enabled(policy, "temporaryHp"), !baseline);
    for (const key of ["resources", "healing", "rolls"] as const) assert.equal(enabled(policy, key), baseline);
  }
});

test("concentration saves are independent from roll benefits and damage automation", () => {
  assert.equal(VISIBLE_AREAS.at(-1), "concentration");
  assert.equal(activeArea("concentration", undefined, undefined, setAll(false)), true);
  assert.equal(activeArea("concentration", "party", undefined, undefined), false);
  assert.equal(activeArea("concentration", "party", "party", undefined), true);
  for (const baseline of [true, false]) {
    const policy = setArea(setAll(baseline), "concentration", !baseline);
    assert.deepEqual(automationOf(JSON.parse(JSON.stringify(policy))), policy);
    assert.equal(enabled(policy, "concentration"), !baseline);
    for (const area of ["rolls", "damage"] as const) assert.equal(enabled(policy, area), baseline);
  }
});
