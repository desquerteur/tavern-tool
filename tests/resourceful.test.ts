import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hasResourceful, resourcefulRest } from "../src/rules/resourceful.ts";
import { manualRestItems, manualRestPatch, withRequirements, type RestState } from "../src/lib/manualRest.ts";

// SRD 5.2.1 Human: "Resourceful. You gain Heroic Inspiration whenever you finish a Long Rest."
test("the official SRD 5.2.1 text backs the rule", () => {
  const pages = readFileSync(new URL("../src/data/officialSrd/pages-5e-2024.json", import.meta.url), "utf8");
  assert.match(pages, /Resourceful\. You gain Heroic Inspiration whenever you finish a Long Rest\./);
});

test("only revised Humans have Resourceful", () => {
  assert.equal(hasResourceful({ species: "Human", ruleset: "5e-2024" }), true);
  // Sheets without a ruleset are revised sheets (DEFAULT_RULESET).
  assert.equal(hasResourceful({ species: "Human" }), true);
  assert.equal(hasResourceful({ species: "Human", ruleset: "5e-2014" }), false);
  for (const species of ["Elf", "Orc", "Half-Orc", "human", "", undefined]) {
    assert.equal(hasResourceful({ species, ruleset: "5e-2024" }), false, String(species));
  }
});

test("a finished Long Rest grants Heroic Inspiration only when not already held", () => {
  assert.deepEqual(resourcefulRest({ species: "Human", ruleset: "5e-2024" }), { inspiration: true });
  assert.deepEqual(resourcefulRest({ species: "Human", ruleset: "5e-2024", inspiration: false }), { inspiration: true });
  // Already held: omit the key so special rest writes never touch the field.
  assert.deepEqual(resourcefulRest({ species: "Human", ruleset: "5e-2024", inspiration: true }), {});
  assert.deepEqual(resourcefulRest({ species: "Human", ruleset: "5e-2014" }), {});
  assert.deepEqual(resourcefulRest({ species: "Dwarf", ruleset: "5e-2024" }), {});
  // Never writes false or removes an existing inspiration.
  for (const c of [{ species: "Elf", inspiration: true }, { species: "Human", ruleset: "5e-2014", inspiration: true }]) {
    assert.equal("inspiration" in resourcefulRest(c), false);
  }
});

const human: RestState = { currentHp: 3, slotsUsed: { "1": 1 }, inspiration: false };
const humanLong: Partial<RestState> = { currentHp: 20, slotsUsed: {}, ...resourcefulRest({ species: "Human" }) };

test("manual long rest offers Heroic Inspiration as its own unticked choice", () => {
  const items = manualRestItems(human, humanLong);
  const item = items.find(i => i.id === "inspiration");
  assert.ok(item);
  assert.deepEqual(item.requires, []);
  assert.deepEqual(item.patch, { inspiration: true });
  assert.equal(items.at(-1)?.id, "inspiration");
  // Nothing is preselected and no other choice pulls it in.
  assert.deepEqual(manualRestPatch(human, humanLong, []), {});
  assert.deepEqual(manualRestPatch(human, humanLong, ["hp", "slots"]), { currentHp: 20, slotsUsed: {} });
  assert.equal(withRequirements(items, ["hp", "slots"]).has("inspiration"), false);
  assert.deepEqual(manualRestPatch(human, humanLong, ["inspiration"]), { inspiration: true });
  // "Select all" is the explicitly confirmed entire rest.
  assert.deepEqual(manualRestPatch(human, humanLong, items.map(i => i.id)), { currentHp: 20, slotsUsed: {}, inspiration: true });
});

test("no inspiration choice when already held, for non-Humans, 2014 Humans or short rests", () => {
  const held = { ...human, inspiration: true };
  assert.equal(manualRestItems(held, { ...humanLong, inspiration: true }).some(i => i.id === "inspiration"), false);
  assert.equal(manualRestItems(held, { currentHp: 20, slotsUsed: {}, ...resourcefulRest({ species: "Human", inspiration: true }) })
    .some(i => i.id === "inspiration"), false);
  for (const c of [{ species: "Elf" }, { species: "Human", ruleset: "5e-2014" }]) {
    const auto = { currentHp: 20, ...resourcefulRest(c) };
    assert.equal(manualRestItems(human, auto).some(i => i.id === "inspiration"), false);
  }
  // A short rest result carries no inspiration.
  assert.equal(manualRestItems(human, { currentHp: 3 }).some(i => i.id === "inspiration"), false);
});

test("a stale checklist is refused when inspiration was gained meanwhile", () => {
  const seen = manualRestItems(human, humanLong);
  const latest = { ...human, inspiration: true };
  assert.throws(() => manualRestPatch(latest, { currentHp: 20, slotsUsed: {}, ...resourcefulRest({ species: "Human", inspiration: true }) },
    ["inspiration"], seen), /changed|geändert/);
  // Unrelated picks still apply when their own effect is unchanged.
  assert.deepEqual(manualRestPatch(latest, { currentHp: 20, slotsUsed: {} }, ["hp"], seen), { currentHp: 20 });
});
