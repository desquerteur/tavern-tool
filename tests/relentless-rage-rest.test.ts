import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import type { SurvivalSheet } from "../src/rules/championSurvival";

const { rechargeLong, rechargeShort } = await import("../src/rules/sheetProgression.ts");
const attempts = "Relentless Rage";
const used = { [attempts]: 9, custom: 2 };

for (const ruleset of ["5e-2014", "5e-2024"] as const) {
  const hero = { className: "Barbarian", level: 11, ruleset, usesUsed: used } as SurvivalSheet;
  const mixed = (barbarian: number): SurvivalSheet => ({ ...hero, className: "Ranger", level: 14, progression: {
    order: ["Ranger", "Barbarian"], last: "Barbarian", levels: { Ranger: 14 - barbarian, Barbarian: barbarian },
    secondary: { Barbarian: { features: [], spells: [] } },
  } });

  test(ruleset + " resets Relentless Rage attempts independently of the Rage pool at both rests", () => {
    for (const sheet of [hero, mixed(11)]) {
      const spent = { ...sheet, usesUsed: { ...used, Rage: 2 } };
      assert.deepEqual(rechargeShort(spent), ruleset === "5e-2014" ? { [attempts]: 0 } : { [attempts]: 0, Rage: 1 });
      assert.deepEqual(rechargeLong(spent), { custom: 2 });
      assert.deepEqual(spent.usesUsed, { ...used, Rage: 2 });
      const reset = { ...sheet, usesUsed: { [attempts]: 0 } };
      assert.deepEqual(rechargeShort(reset), {});
      assert.deepEqual(rechargeLong(reset), {});
    }
    assert.deepEqual(rechargeShort({ ...hero, level: 20 }), { [attempts]: 0 });
  });

  test(ruleset + " never resets a namesake counter without Barbarian 11", () => {
    for (const sheet of [mixed(10), { ...hero, level: 10 }, { ...hero, className: "Rogue" }]) {
      assert.deepEqual(rechargeShort(sheet), {});
      assert.deepEqual(rechargeLong(sheet), used);
    }
  });
}
