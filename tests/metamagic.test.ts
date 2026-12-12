import test from "node:test";
import assert from "node:assert/strict";
import { metaOptions, metaCount, withMeta, metaKnown, metaProblem, sorcererTrack, metaSpend, checkMetaAdvance, pointKey } from "../src/rules/metamagic.ts";
import { choiceCounts } from "../src/lib/levelup.ts";
import { pendingEditFields } from "../src/lib/pendingEdits.ts";
import { loadRules } from "../src/rules/index.ts";
import { multiclassResources } from "../src/rules/multiclassRecovery.ts";
import type { Character } from "../src/lib/types.ts";

const old = "5e-2014", revised = "5e-2024";
const twin = "Twinned Spell", quick = "Quickened Spell", high = "Heightened Spell", seek = "Seeking Spell";
const initial = [quick, twin];
const sorc = { className: "Sorcerer", level: 3, ruleset: old, features: withMeta(["Alert (Feat)"], initial),
  ownerId: "test", abilities: { cha: 16 } } as Character;
const mixed = { ...sorc, ruleset: revised, className: "Wizard", level: 11, features: [],
  progression: { levels: { Wizard: 9, Sorcerer: 2 }, order: ["Wizard", "Sorcerer"], last: "Sorcerer",
    secondary: { Sorcerer: { features: withMeta([], initial), spells: [] } } } } as Character;

test("both sets of milestones use Sorcerer levels", () => {
  for (const [edition, expected] of [[old, [0,0,0,2,2,3,3,4,4]], [revised, [0,0,2,2,2,4,4,6,6]]] as const) {
    const levels = [0,1,2,3,9,10,16,17,20];
    assert.deepEqual(levels.map(l => metaCount(edition, l)), expected);
    assert.deepEqual(levels.map(l => choiceCounts("Sorcerer", l, edition).metamagic), expected);
    assert.equal(choiceCounts("Wizard", 17, edition).metamagic, 0);
  }
});
test("catalogs exclude revised options in 2014 and keep distinct costs", () => {
  const costs = (id: string) => Object.fromEntries(metaOptions(id).map(m => [m.name, m.cost]));
  const shared = { "Careful Spell": 1, "Distant Spell": 1, "Extended Spell": 1, "Empowered Spell": 1,
    "Subtle Spell": 1, [quick]: 2 };
  assert.deepEqual(costs(old), { ...shared, [high]: 3, [twin]: "level" });
  assert.deepEqual(costs(revised), { ...shared, [high]: 2, [twin]: 1, [seek]: 1, "Transmuted Spell": 1 });
});
test("no duplicates, unknown options, early picks or cross-edition substitutions", () => {
  for (const picks of [[quick, quick], [quick], [quick, seek], [quick, "Custom"]]) assert.ok(metaProblem(old, 3, picks));
  assert.ok(metaProblem(old, 2, initial));
  assert.equal(metaProblem(revised, 2, initial), undefined);
  assert.deepEqual(withMeta(sorc.features, [high]), ["Alert (Feat)", "Heightened Spell (Metamagic)"]);
  assert.deepEqual(metaKnown(sorc.features), initial);
});
test("old choices stay locked; revised levels allow exactly one optional swap even on milestones", () => {
  assert.ok(metaProblem(old, 10, [quick, high, "Careful Spell"], initial));
  assert.equal(metaProblem(old, 10, [...initial, high], initial), undefined);
  assert.equal(metaProblem(revised, 3, [quick, seek], initial), undefined);
  assert.ok(metaProblem(revised, 3, [high, seek], initial));
  assert.equal(metaProblem(revised, 10, [quick, high, seek, "Subtle Spell"], initial), undefined);
  assert.ok(metaProblem(revised, 10, ["Careful Spell", high, seek, "Subtle Spell"], initial));
});
test("2014 Twinned costs actual grade (minimum one), 2024 costs one; reject invalid grades", () => {
  assert.equal(metaSpend(old, sorc, twin, 0), 1);
  assert.equal(metaSpend(old, { ...sorc, level: 19 }, twin, 9), 9);
  assert.equal(metaSpend(revised, mixed, twin, 4), 1);
  for (const n of [-1, 1.5, 10, NaN]) assert.throws(() => metaSpend(old, sorc, twin, n));
});
test("secondary track controls permission, cost cap and rest reset", () => {
  assert.deepEqual(sorcererTrack(mixed), { level: 2, picks: initial });
  assert.equal(metaSpend(revised, mixed, quick, 0), 2);
  assert.throws(() => metaSpend(revised, mixed, seek, 0));
  const spent = { ...mixed, usesUsed: { [pointKey]: 1 } };
  assert.throws(() => metaSpend(revised, spent, quick, 0));
  const result = multiclassResources(spent, [{ className: "Wizard", level: 9 }, { className: "Sorcerer", level: 2 }]);
  assert.equal(result.uses.find(u => u.key === pointKey)?.max, 2);
  assert.equal(result.shortRest[pointKey], undefined);
  assert.ok(!result.longRest[pointKey]);
});
test("transaction validator reads the advanced path and never requires a swap on another class", () => {
  const after = structuredClone(mixed.progression!);
  after.levels.Sorcerer++;
  after.secondary.Sorcerer.features = withMeta([], [seek, high]);
  assert.throws(() => checkMetaAdvance(revised, mixed, { level: 12, progression: after }));
  after.secondary.Sorcerer.features = withMeta([], [quick, high]);
  checkMetaAdvance(revised, mixed, { level: 12, progression: after });
  assert.throws(() => checkMetaAdvance(old, sorc, { level: 4, features: withMeta([], [quick, high]) }));
  checkMetaAdvance(old, { ...sorc, features: [] }, { level: 4, features: sorc.features });
});
test("DM approvals reject invalid new tags while preserving untouched legacy choices", async () => {
  const rules = await loadRules(old);
  const review = (before: Character, features: string[]) => {
    const pendingEdit = { by: "test", at: 123, changes: { features } };
    return pendingEditFields({ ...before, pendingEdit }, pendingEdit, "test", rules);
  };
  assert.throws(() => review(sorc, withMeta([], [quick, seek])));
  assert.doesNotThrow(() => review({ ...sorc, features: [] }, ["Alert (Feat)"]));
  assert.doesNotThrow(() => review(sorc, withMeta([], [quick, high])));
});
