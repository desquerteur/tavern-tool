import test from "node:test";
import assert from "node:assert/strict";
import { VISIBLE_AREAS, AREAS, automationOf, setArea, setAll, enabled, activeArea } from "../src/lib/automation.ts";

test("new and legacy campaigns default to maximum without mutating saved settings", () => {
  const old = Object.freeze({});
  assert.equal(AREAS.length, 8);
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
