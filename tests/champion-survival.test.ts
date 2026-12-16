import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import type { SurvivalSheet } from "../src/rules/championSurvival";
import type { RulesEngine } from "../src/rules/types";

const { rules2014: classic } = await import("../src/rules/2014/index.ts");
const { rules2024: revised } = await import("../src/rules/2024/index.ts");
const { DEMO_CASTER } = await import("../src/pages/sheetData.ts");
const { championSurvival, rollDeathSave, deathSavePatch } = await import("../src/rules/championSurvival.ts");

const champion: SurvivalSheet = { ...DEMO_CASTER, className: "Fighter", level: 18, subclass: "Champion",
  maxHp: 41, currentHp: 20, inspiration: true };
const down = { ...champion, currentHp: 0 };
const normal = { ...down, className: "Wizard", subclass: "Evoker" };
const none = { heroic: false, survivor: false, defy: false, movement: false, healing: 0 };
const reset = { success: 0, fail: 0 };
const revived = { currentHp: 1, deathSaves: reset };

test("Champion unlocks use Fighter level, not total level or current Inspiration", () => {
  for (const [level, movement, heroic, survivor] of [[2, false, false, false], [3, true, false, false],
    [9, true, false, false], [10, true, true, false], [17, true, true, false], [18, true, true, true]] as const) {
    const mixed = { ...champion, level: 20, className: "Wizard", subclass: "Evoker", progression: {
      order: ["Wizard", "Fighter"], last: "Fighter", levels: { Wizard: 20 - level, Fighter: level },
      secondary: { Fighter: { features: [], spells: [], subclass: "Champion" } },
    } };
    assert.deepEqual(championSurvival(mixed, revised), { movement, heroic, survivor, defy: survivor, healing: survivor ? 7 : 0 });
    assert.deepEqual(championSurvival(mixed, classic), { ...none, survivor, healing: survivor ? 7 : 0 });
    assert.deepEqual(championSurvival({ ...mixed, level: 19 }, revised), none);
  }
  for (const c of [normal, { ...champion, className: "Wizard" }, { ...champion, subclass: "Other" },
    { ...champion, level: 21 }, { ...champion, level: 17.5 }]) assert.deepEqual(championSurvival(c, revised), none);
});

test("Survivor checks positive HP against half effective maximum, uses active CON and caps healing", () => {
  const amulet = { id: "1", name: "Amulet", qty: 1, category: "magic" as const, equipped: true, attunement: true,
    effects: [{ kind: "ability" as const, ability: "con" as const, mode: "set" as const, value: 19 }] };
  for (const R of [classic, revised]) {
    const heal = (patch: Partial<SurvivalSheet>) => championSurvival({ ...champion, ...patch }, R).healing;
    assert.equal(heal({ currentHp: 0 }), 0);
    assert.equal(heal({ currentHp: 1, exhaustion: 6 }), 0);
    assert.equal(heal({ currentHp: 21 }), 0);
    assert.equal(heal({ currentHp: 1 }), 7);
    assert.equal(heal({ currentHp: 2, maxHp: 5 }), 3);
    assert.equal(heal({ items: [amulet] }), 7);
    assert.equal(heal({ items: [{ ...amulet, attuned: true }] }), 9);
    assert.equal(heal({ abilities: { ...champion.abilities, con: 1 } }), 0);
    assert.equal(heal({ currentHp: 11, exhaustion: 4 }), R === classic ? 0 : 7);
    assert.equal(heal({ currentHp: 10, exhaustion: 4 }), 7);
  }
});

function dice(t: TestContext, ...faces: number[]) {
  t.mock.method(Math, "random", () => {
    const face = faces.shift();
    assert.ok(face, "unexpected extra die");
    return (face - 0.5) / 20;
  });
}
function resolve(c: SurvivalSheet, R: RulesEngine) {
  return deathSavePatch(c, R, rollDeathSave(c, R));
}

test("Defy Death revives on kept 18–20 even below DC, without changing natural or attack flags", t => {
  dice(t, 1, 18, 19, 7, 20, 20, 17, 15, 19, 19);
  const c = { ...down, exhaustion: 5, deathSaves: { success: 1, fail: 2 } };
  for (const face of [18, 19, 20]) {
    const roll = rollDeathSave(c, revised);
    assert.equal(roll.mode, "adv");
    assert.equal(roll.total, face - 10);
    assert.equal(roll.nat20, face === 20);
    assert.equal(roll.nat1, false);
    assert.equal(roll.criticalHit, undefined);
    assert.deepEqual(deathSavePatch(c, revised, roll), revived);
  }
  assert.deepEqual(resolve(c, revised), { deathSaves: { success: 1, fail: 3 } });
  assert.deepEqual(resolve(down, classic), { deathSaves: { success: 1, fail: 0 } });
  assert.deepEqual(resolve({ ...down, level: 17 }, revised), { deathSaves: { success: 1, fail: 0 } });
});

test("only generic active saves apply, exhaustion modifies DC outcome, not the revival threshold", t => {
  dice(t, 10, 11, 19, 17, 5);
  const c: SurvivalSheet = { ...normal, exhaustion: 1, items: [
    { id: "1", name: "Ward", qty: 1, category: "magic", equipped: true,
      effects: [{ kind: "save", value: 1 }, { kind: "save", ability: "con", value: 5 }, { kind: "check", value: 3 }] },
    { id: "2", name: "Ring", qty: 1, category: "magic", equipped: true, attunement: true, effects: [{ kind: "save", value: 2 }] },
  ] };
  assert.deepEqual(resolve(c, revised), { deathSaves: { success: 0, fail: 1 } });
  assert.deepEqual(resolve({ ...c, deathSaves: { success: 2, fail: 2 } }, revised), { deathSaves: { success: 3, fail: 0 } });
  assert.deepEqual(resolve(c, classic), { deathSaves: { success: 1, fail: 0 } });
  assert.deepEqual(resolve({ ...down, items: c.items }, revised), { deathSaves: { success: 1, fail: 0 } });
});

test("legacy exhaustion drops a 20; kept 1 counts twice (capped), kept 20 clears both counters", t => {
  dice(t, 20, 1, 1, 20);
  const c = { ...normal, exhaustion: 3 };
  const roll = rollDeathSave(c, classic);
  assert.equal(roll.mode, "dis");
  assert.equal(roll.nat20, false);
  assert.equal(roll.nat1, true);
  assert.deepEqual(deathSavePatch(c, classic, roll), { deathSaves: { success: 0, fail: 2 } });
  const last = { ...normal, deathSaves: { success: 2, fail: 2 } };
  assert.deepEqual(resolve(last, classic), { deathSaves: { success: 2, fail: 3 } });
  assert.deepEqual(resolve(last, revised), revived);
});

test("rejects terminal or malformed saves, stale modifiers and invalid kept dice", t => {
  dice(t, 4, 18);
  const roll = rollDeathSave(down, revised);
  for (const c of [champion, { ...down, currentHp: -1 }, { ...down, exhaustion: 6 }, { ...down, deathSaves: { success: 3, fail: 0 } },
    { ...down, deathSaves: { success: 0, fail: 3 } }, { ...down, deathSaves: { success: -1, fail: 0 } },
    { ...down, deathSaves: { success: 1, fail: 1.5 } }]) {
    assert.throws(() => rollDeathSave(c, revised), /Todesrettungswurf/);
    assert.throws(() => deathSavePatch(c, revised, roll));
  }
  assert.throws(() => deathSavePatch({ ...down, exhaustion: 1 }, revised, roll));
  assert.throws(() => deathSavePatch(normal, revised, roll));
  for (const invalid of [{ ...roll, total: 26 }, { ...roll, nat20: true }, { ...roll, rolls: [] },
    { ...roll, rolls: roll.rolls.map(d => ({ ...d, kept: true })) },
    { ...roll, total: 4, rolls: roll.rolls.map(d => ({ ...d, kept: !d.kept })) },
    { ...roll, total: 21, rolls: roll.rolls.map(d => ({ ...d, value: 21 })) }]) {
    assert.throws(() => deathSavePatch(down, revised, invalid));
  }
});
