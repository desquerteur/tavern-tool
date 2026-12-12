import { pendingEditFields } from "../src/lib/pendingEdits.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { loadRules } from "../src/rules/index.ts";
import { arcanumGrades, arcanumKnown, arcanumProblem, castableArcana, checkArcanumAdvance, warlockTrack, withArcanum } from "../src/rules/mysticArcanum.ts";

const old = await loadRules("5e-2014");
const revised = await loadRules("5e-2024");
const six = "Eyebite", seven = "Plane Shift", eight = "Glibness", nine = "Foresight";
const picks = [six, seven, eight, nine];

test("one Warlock spell per unlocked grade, distinct from Pact Magic and unrelated tags", () => {
  for (const level of [1, 10, 11, 12, 13, 14, 15, 16, 17, 20]) {
    const count = [11, 13, 15, 17].filter(n => n <= level).length;
    assert.deepEqual(arcanumGrades(level), [6, 7, 8, 9].slice(0, count));
    for (const rules of [old, revised]) {
      assert.equal(arcanumProblem(rules, level, picks.slice(0, count)), undefined);
      if (count) assert.ok(arcanumProblem(rules, level, picks.slice(0, count - 1)));
      if (count < 4) assert.ok(arcanumProblem(rules, level, picks.slice(0, count + 1)));
    }
  }
  const other = ["Mystic Arcanum (6th level)", "Alert (Feat)", "Pact Magic"];
  const features = withArcanum(other, picks);
  assert.deepEqual(arcanumKnown(features), picks);
  assert.deepEqual(withArcanum(features, [six]), [...other, "Eyebite (Mystic Arcanum)"]);
});

test("incomplete legacy sheets keep only unambiguous unlocked grades castable", () => {
  for (const rules of [old, revised]) {
    assert.deepEqual(castableArcana(rules, 15, [six, eight]), [six, eight]);
    assert.deepEqual(castableArcana(rules, 15, [six, "True Seeing", eight, nine]), [eight]);
    assert.deepEqual(castableArcana(rules, 17, [six, six, "Heal", nine]), [nine]);
  }
});

test("reject duplicate grades, off-list, unavailable and cross-edition spells", () => {
  for (const rules of [old, revised]) {
    for (const invalid of [[six, six], [six, "True Seeing"], [six, eight], [six, "Wish"], ["Heal", seven],
      ["Dream", seven], ["unknown", seven], [six, seven, seven]]) assert.ok(arcanumProblem(rules, 13, invalid));
  }
  assert.ok(arcanumProblem(revised, 11, ["Mass Suggestion"]));
  assert.equal(arcanumProblem(old, 11, ["Mass Suggestion"]), undefined);
  assert.ok(arcanumProblem(old, 17, [six, seven, eight, "Gate"]));
  assert.equal(arcanumProblem(revised, 17, [six, seven, eight, "Gate"]), undefined);
});

test("fill gaps without spending an exchange; only revised Warlock levels allow one swap", () => {
  const previous = [eight, six];
  const swapped = ["True Seeing", seven, eight, nine];
  for (const rules of [old, revised]) {
    assert.equal(arcanumProblem(rules, 17, picks, previous), undefined);
    assert.ok(arcanumProblem(rules, 17, swapped, previous, true));
    assert.ok(arcanumProblem(rules, 17, ["True Seeing", seven, "Demiplane", nine], previous));
  }
  assert.ok(arcanumProblem(old, 17, swapped, previous));
  assert.equal(arcanumProblem(revised, 17, swapped, previous), undefined);
});

test("primary legacy completion preserves every existing grade, even outside level-up", () => {
  const c = { className: "Warlock", level: 13, features: withArcanum([], [seven]) };
  for (const rules of [old, revised]) {
    checkArcanumAdvance(rules, c, { features: ["Alert (Feat)", ...c.features] });
    checkArcanumAdvance(rules, c, { features: withArcanum([], [six, seven]) });
    assert.throws(() => checkArcanumAdvance(rules, c, { features: withArcanum([], [six, "Forcecage"]) }));
    assert.throws(() => checkArcanumAdvance(rules, c, { level: 14 }));
    checkArcanumAdvance(rules, c, { level: 14, features: withArcanum([], [six, seven]) });
  }
});

test("secondary Warlock advances use only Warlock levels and the transaction's current picks", () => {
  const c = { className: "Wizard", level: 16, features: ["Spellcasting"], progression: {
    order: ["Wizard", "Warlock"], last: "Wizard", levels: { Wizard: 4, Warlock: 12 },
    secondary: { Warlock: { features: withArcanum([], [six]), spells: ["Eldritch Blast"] } },
  } };
  assert.deepEqual(warlockTrack(c), { level: 12, picks: [six] });
  const primary = { ...c, className: "Warlock", features: withArcanum([], [six]),
    progression: { ...c.progression, order: ["Warlock", "Wizard"], secondary: { Wizard: { features: [], spells: [] } } } };
  assert.deepEqual(warlockTrack(primary), { level: 12, picks: [six] });
  const after = structuredClone(c.progression);
  after.last = "Warlock";
  after.levels.Warlock++;
  const patch = { level: 17, progression: after };
  assert.throws(() => checkArcanumAdvance(revised, c, patch));
  after.secondary.Warlock.features = withArcanum([], picks);
  assert.throws(() => checkArcanumAdvance(revised, c, patch));
  after.secondary.Warlock.features = withArcanum([], ["True Seeing", seven]);
  checkArcanumAdvance(revised, c, patch);
  assert.throws(() => checkArcanumAdvance(old, c, patch));
  after.last = "Wizard";
  after.levels = { Wizard: 5, Warlock: 12 };
  after.secondary.Warlock.features = withArcanum([], ["True Seeing"]);
  assert.throws(() => checkArcanumAdvance(revised, c, patch));
  after.secondary.Warlock.features = [];
  checkArcanumAdvance(revised, { ...c, progression: { ...c.progression, secondary: after.secondary } }, patch);
});

test("DM review checks higher-level Arcanum rebuilds but preserves unchanged legacy choices", () => {
  const review = (picks: string[]) => {
    const features = withArcanum(["Pact Magic"], picks);
    const request = { at: 1, by: "owner", changes: { features } };
    const c = { className: "Warlock", level: 11, background: "Soldier", spells: [], features: ["Pact Magic"],
      ruleset: revised.id, pendingEdit: request } as unknown as Character;
    return pendingEditFields(c, request, "owner", revised);
  };
  assert.deepEqual(review([]), {});
  assert.deepEqual(review([six]), { features: withArcanum(["Pact Magic"], [six]) });
  assert.throws(() => review([seven]));
  assert.throws(() => review(["Heal"]));
  assert.throws(() => review([six, six]));
});
