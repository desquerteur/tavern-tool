import test from "node:test";
import assert from "node:assert/strict";
import type { Character } from "../src/lib/types.ts";
import { masteryRestPatch, masteryTracks } from "../src/rules/masteryRest.ts";

const fighter = { spells: [], features: [], weaponMasteries: ["club", "spear", "flail"] };
const rogue = { spells: [], features: [], weaponMasteries: ["dagger", "rapier"] };
const progression = { order: ["Paladin", "Fighter", "Rogue"], last: "Fighter",
  levels: { Paladin: 4, Fighter: 2, Rogue: 1 }, secondary: { Fighter: fighter, Rogue: rogue } };
const c = { className: "Paladin", level: 7, ruleset: "5e-2024", progression,
  weaponMasteries: ["longbow", "mace"] } as Character;
const draft = { Paladin: ["spear", "dagger"], Fighter: ["club", "mace", "flail"], Rogue: ["dart", "sling"] };

test("change three tracks in one rest, including moving a choice between classes", () => {
  const patch = masteryRestPatch(c, c, draft);
  assert.deepEqual(patch.weaponMasteries, draft.Paladin);
  assert.deepEqual(patch.progression?.secondary.Fighter.weaponMasteries, draft.Fighter);
  assert.deepEqual(patch.progression?.secondary.Rogue.weaponMasteries, draft.Rogue);
  assert.equal(fighter.weaponMasteries[1], "spear");
});

test("secondary changes preserve concurrent unrelated edits and untouched tracks", () => {
  const current = { ...c, progression: { ...progression, secondary: { Rogue: rogue, Fighter: { ...fighter, features: ["Defense"] } } } };
  const patch = masteryRestPatch(current, c, { ...draft, Paladin: c.weaponMasteries!, Fighter: ["club", "handaxe", "flail"] });
  assert.equal(patch.weaponMasteries, undefined);
  assert.deepEqual(patch.progression?.secondary.Fighter.features, ["Defense"]);
  const same = Object.fromEntries(masteryTracks(c).map(t => [t.className, t.original]));
  assert.deepEqual(masteryRestPatch(c, c, same), {});
});

test("reject a second Fighter change, ineligible Rogue choice, missing or duplicate choices", () => {
  for (const change of [{ Fighter: ["sickle", "mace", "flail"] }, { Rogue: ["maul", "sling"] },
    { Rogue: ["dart"] }, { Rogue: ["dart", "dart"] }, { Rogue: ["club", "dart"] }, { Fighter: [] }]) {
    assert.throws(() => masteryRestPatch(c, c, { ...draft, ...change }));
  }
});

test("stale campaign, class level or choices invalidate an open rest", () => {
  for (const change of [{ campaignId: "other" }, { progression: { ...progression, levels: { Paladin: 3, Fighter: 3, Rogue: 1 } } },
    { progression: { ...progression, secondary: { Fighter: fighter, Rogue: { ...rogue, weaponMasteries: ["dart", "sling"] } } } }]) {
    assert.throws(() => masteryRestPatch({ ...c, ...change }, c, draft), /erneut/);
  }
});

test("legacy characters have no rest choices; Fighter count follows class level", () => {
  const legacy = { ...c, ruleset: "5e-2014" as const };
  assert.deepEqual(masteryTracks(legacy), []);
  assert.throws(() => masteryRestPatch(legacy, legacy, draft));
  assert.equal(masteryTracks(c)[1].level, 2);
  assert.throws(() => masteryRestPatch(c, c, { ...draft, Fighter: [...draft.Fighter, "sickle"] }));
});
