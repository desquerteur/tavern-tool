import "./ts-hooks.mjs";
import test from "node:test";
import assert from "node:assert/strict";
const { strikeEffect, potentEffect } = await import("../src/rules/powerEffects.ts");

const druid = { className: "Druid", level: 15 };
const cleric = { className: "Cleric", level: 14 };
const potent = "Potent Spellcasting";
const wisp = { name: "Starry Wisp", level: 0, range: "60 feet" };

test("Divine and Primal Strike scale at different class levels; critical doubles only dice", () => {
  const divine = strikeEffect(cleric, "Divine Strike")!;
  assert.deepEqual(divine.types, ["Necrotic", "Radiant"]);
  assert.equal(divine.dice, "2d8");
  assert.equal(divine.critical, "4d8");
  assert.equal(strikeEffect({ ...cleric, level: 13 }, "Divine Strike")?.dice, "1d8");
  assert.equal(strikeEffect({ ...druid, level: 14 }, "Primal Strike")?.critical, "2d8");
  assert.deepEqual(strikeEffect(druid, "Primal Strike")?.types, ["Cold", "Fire", "Lightning", "Thunder"]);
  assert.equal(strikeEffect(druid, "Primal Strike")?.dice, "2d8");
  assert.equal(strikeEffect(druid, "Divine Strike"), undefined);
  assert.equal(strikeEffect(cleric, potent), undefined);
  assert.equal(strikeEffect({ ...druid, level: 6 }, "Primal Strike"), undefined);
});

test("Potent Spellcasting uses signed Wisdom; Cleric vitality follows Cleric level", () => {
  const flame = { ...wisp, name: "Sacred Flame" };
  assert.equal(potentEffect(cleric, potent, flame, 4, 17)?.bonus, 4);
  assert.equal(potentEffect(cleric, potent, flame, 4, 17)?.tempHp, 8);
  assert.equal(potentEffect(cleric, potent, flame, -1, 17)?.bonus, -1);
  assert.equal(potentEffect(cleric, potent, flame, -1, 17)?.tempHp, 0);
  assert.equal(potentEffect({ ...cleric, level: 13 }, potent, flame, 4, 20)?.tempHp, 0);
  assert.equal(potentEffect(cleric, potent, flame, 4, 17)?.range, "60 feet");
});

test("Improved Elemental Fury adds 300 feet only to eligible Druid ranges", () => {
  const range = (range: string) => potentEffect(druid, potent, { ...wisp, range }, 3, 16)?.range;
  assert.equal(range("10 feet"), "310 feet");
  for (const r of ["Self", "Self (15-foot cone)", "Touch", "5 feet"]) assert.equal(range(r), r);
  assert.equal(potentEffect({ ...druid, level: 14 }, potent, wisp, 3, 20)?.range, "60 feet");
  assert.equal(potentEffect(druid, potent, wisp, 3, 16)?.range, "360 feet");
  const spare = { ...wisp, name: "Spare the Dying", range: "15 feet" };
  assert.equal(potentEffect(druid, potent, spare, 4, 16)?.range, "360 feet");
  assert.equal(potentEffect(druid, potent, spare, 4, 17)?.range, "420 feet");
});

test("No effect without eligible class source, choice and cantrip", () => {
  assert.equal(potentEffect(druid, undefined, wisp, 4, 20), undefined);
  assert.equal(potentEffect(druid, "Primal Strike", wisp, 4, 20), undefined);
  assert.equal(potentEffect(druid, potent, { ...wisp, level: 1 }, 4, 20), undefined);
  assert.equal(potentEffect(druid, potent, { ...wisp, homebrew: true }, 4, 20), undefined);
  assert.equal(potentEffect({ ...druid, className: "Ranger" }, potent, wisp, 4, 20), undefined);
  assert.equal(potentEffect({ ...druid, level: 6 }, potent, wisp, 4, 20), undefined);
});
