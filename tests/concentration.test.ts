import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { DEMO_CASTER } from "../src/pages/sheetData.ts";
import type { SurvivalSheet } from "../src/rules/championSurvival";

const { loadRules } = await import("../src/rules/index.ts");
const { concentrationCheck } = await import("../src/rules/concentration.ts");
const revised = await loadRules("5e-2024");
const classic = await loadRules("5e-2014");
const sheet: SurvivalSheet = { ...DEMO_CASTER, ruleset: revised.id, concentration: "Haste", tempHp: 80 };
const damage = (amount: number) => ({ kind: "damage", amount, critical: false } as const);
const situational = { bonus: 0, advantage: false, disadvantage: false };
const save = { kind: "save", spell: "Haste", dc: 10, bonus: 2, mode: "normal", eldritchMind: false };
const mark = "Hunter's Mark";
const mind = "Eldritch Mind (Eldritch Invocation)";

function secondary(name: string, level: number, features: string[] = []): SurvivalSheet {
  return { ...sheet, level: level + 1, progression: {
    order: ["Wizard", name], last: name, levels: { Wizard: 1, [name]: level },
    secondary: { [name]: { features, spells: [] } },
  } };
}

for (const R of [classic, revised]) {
  const c = { ...sheet, ruleset: R.id };
  test(R.id + ": only damage during active concentration triggers a check", () => {
    for (const kind of ["heal", "correct", "temp"] as const) {
      assert.equal(concentrationCheck(c, R, { kind, amount: 1 }), null);
    }
    assert.equal(concentrationCheck(c, R, { kind: "stabilize" }), null);
    for (const concentration of ["", undefined]) {
      assert.equal(concentrationCheck({ ...c, concentration }, R, damage(1)), null);
    }
  });

  test(R.id + ": use damage before temporary HP; only revised DC caps at 30", () => {
    assert.deepEqual(concentrationCheck(c, R, damage(1)), save);
    assert.deepEqual(concentrationCheck(c, R, damage(25)), { ...save, dc: 12 });
    assert.deepEqual(concentrationCheck(c, R, damage(75)), { ...save, dc: R === revised ? 30 : 37 });
    assert.deepEqual(concentrationCheck({ ...c, tempHp: 20 }, R, damage(26)), { ...save, dc: 13 });
  });

  test(R.id + ": reaching or already at zero HP ends concentration even with temporary HP", () => {
    const end = { kind: "end", spell: "Haste" };
    assert.deepEqual(concentrationCheck(c, R, damage(107)), end);
    assert.deepEqual(concentrationCheck({ ...c, currentHp: 0 }, R, damage(1)), end);
  });

  test(R.id + ": use total proficiency, effective CON, applicable save items and exhaustion", () => {
    const caster: SurvivalSheet = { ...secondary("Ranger", 8), ruleset: R.id, savingThrows: ["con"], exhaustion: 3,
      items: [{ id: "1", name: "Charm", qty: 1, category: "magic", equipped: true, effects: [
        { kind: "ability", ability: "con", mode: "set", value: 19 }, { kind: "save", value: 1 },
        { kind: "save", ability: "con", value: 2 }, { kind: "save", ability: "wis", value: 3 },
      ] }] };
    // CON +4, proficiency +4, items +3, situational -1, revised exhaustion -6.
    assert.deepEqual(concentrationCheck(caster, R, damage(2), { ...situational, bonus: -1, advantage: true }),
      { ...save, bonus: R === revised ? 4 : 10, mode: R === revised ? "adv" : "normal" });
  });
}

test("only revised Ranger 13+ protects the exact Hunter's Mark, never at zero HP", () => {
  const ranger = { ...secondary("Ranger", 13), concentration: mark };
  const protectedMark = { kind: "protected", spell: mark };
  assert.deepEqual(concentrationCheck(ranger, revised, damage(2)), protectedMark);
  assert.deepEqual(concentrationCheck({ ...sheet, className: "Ranger", level: 13, concentration: mark }, revised, damage(2)), protectedMark);
  assert.deepEqual(concentrationCheck(ranger, revised, damage(107)), { kind: "end", spell: mark });
  assert.deepEqual(concentrationCheck({ ...ranger, concentration: mark + " II" }, revised, damage(1)), { ...save, spell: mark + " II" });
  assert.deepEqual(concentrationCheck({ ...secondary("Ranger", 12), concentration: mark }, revised, damage(1)), { ...save, spell: mark });
  assert.deepEqual(concentrationCheck({ ...ranger, ruleset: classic.id }, classic, damage(1)), { ...save, spell: mark });
});

test("only a revised Warlock's tagged Eldritch Mind grants advantage; any disadvantage cancels it", () => {
  const warlock = secondary("Warlock", 1, [mind]);
  const advantage = { ...save, mode: "adv", eldritchMind: true };
  assert.deepEqual(concentrationCheck(warlock, revised, damage(1)), advantage);
  assert.deepEqual(concentrationCheck({ ...sheet, className: "Warlock", features: [mind] }, revised, damage(1)), advantage);
  assert.deepEqual(concentrationCheck(warlock, revised, damage(1), { bonus: 0, advantage: true, disadvantage: true }),
    { ...save, eldritchMind: true });
  assert.deepEqual(concentrationCheck({ ...warlock, ruleset: classic.id }, classic, damage(1)), save);
  assert.deepEqual(concentrationCheck({ ...secondary("Warlock", 1), features: [mind] }, revised, damage(1)), save);
  assert.deepEqual(concentrationCheck(secondary("Warlock", 1, ["Eldritch Mind"]), revised, damage(1)), save);
});

test("with campaign roll benefits off, Eldritch Mind applies only on the player's opt-in", () => {
  const warlock = secondary("Warlock", 1, [mind]);
  const off = { ...situational, benefits: "manual" as const };
  const plain = { ...save, eldritchMind: true };
  const advantage = { ...plain, mode: "adv" };
  assert.deepEqual(concentrationCheck(warlock, revised, damage(1), off), plain);
  assert.deepEqual(concentrationCheck(warlock, revised, damage(1), { ...off, eldritchMind: false }), plain);
  assert.deepEqual(concentrationCheck(warlock, revised, damage(1), { ...off, eldritchMind: true }), advantage);
  // Explicit "auto" equals the previous default; an opt-in adds nothing there.
  for (const s of [{ ...situational, benefits: "auto" as const }, { ...situational, benefits: "auto" as const, eldritchMind: true }]) {
    assert.deepEqual(concentrationCheck(warlock, revised, damage(1), s), advantage);
  }
  // Other modifiers, exhaustion and disadvantage still combine as before.
  assert.deepEqual(concentrationCheck(warlock, revised, damage(1), { ...off, eldritchMind: true, disadvantage: true }), plain);
  assert.deepEqual(concentrationCheck(warlock, revised, damage(1), { ...off, advantage: true }), advantage);
  assert.deepEqual(concentrationCheck({ ...warlock, exhaustion: 1 }, revised, damage(1), { ...off, eldritchMind: true, bonus: 3 }),
    { ...advantage, bonus: 3 });
  // The opt-in never grants Advantage without the invocation or outside revised rules.
  assert.deepEqual(concentrationCheck(sheet, revised, damage(1), { ...off, eldritchMind: true }), save);
  assert.deepEqual(concentrationCheck({ ...warlock, ruleset: classic.id }, classic, damage(1), { ...off, eldritchMind: true }), save);
  assert.deepEqual(concentrationCheck(warlock, revised, damage(107), { ...off, eldritchMind: true }), { kind: "end", spell: "Haste" });
});

test("damage and edition are checked by HP rules; situational bonus must be an integer from -99 through 99", () => {
  assert.throws(() => concentrationCheck(sheet, classic, damage(1)));
  assert.throws(() => concentrationCheck(sheet, revised, damage(0)));
  for (const bonus of [-100, 100, 0.5, NaN, Infinity]) {
    assert.throws(() => concentrationCheck(sheet, revised, damage(1), { ...situational, bonus }));
  }
  for (const bonus of [-99, 99]) {
    assert.deepEqual(concentrationCheck(sheet, revised, damage(1), { ...situational, bonus, disadvantage: true }),
      { ...save, bonus: bonus + 2, mode: "dis" });
  }
});
