import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { DEMO_CASTER } from "../src/pages/sheetData.ts";
import { concentrationChoiceKey } from "../src/pages/concentrationChoice.ts";
import { loadRules } from "../src/rules/index.ts";

const rules = await loadRules("5e-2024");
const sheet = { ...DEMO_CASTER, ruleset: rules.id, campaignId: "party", concentration: "Haste" };
const hit = { kind: "damage", amount: 4, critical: false } as const;
const options = { bonus: 0, advantage: false, disadvantage: false, benefits: "manual", eldritchMind: false } as const;
const key = concentrationChoiceKey(sheet, rules, hit, options, false);

test("a manual choice belongs to one hit and set of modifiers, even when DC and net Advantage stay the same", () => {
  assert.ok(key);
  assert.notEqual(key, concentrationChoiceKey(sheet, rules, { ...hit, amount: 5 }, options, false));
  for (const change of [{ bonus: 1 }, { advantage: true, disadvantage: true }, { benefits: "auto" } as const, { eldritchMind: true }]) {
    assert.notEqual(key, concentrationChoiceKey(sheet, rules, hit, { ...options, ...change }, false));
  }
});

test("recasting, losing the spell, changing parties, CON or survival eligibility invalidates a decision", () => {
  assert.equal(key, concentrationChoiceKey({ ...sheet }, rules, hit, options, false));
  for (const change of [{ spellCasts: { Haste: 1 } }, { concentration: "Fly" }, { campaignId: "other" },
    { abilities: { ...sheet.abilities, con: 18 } }]) {
    assert.notEqual(key, concentrationChoiceKey({ ...sheet, ...change }, rules, hit, options, false));
  }
  assert.equal(concentrationChoiceKey({ ...sheet, concentration: "" }, rules, hit, options, false), undefined);
  const orc = { ...sheet, species: "Orc", currentHp: 1 };
  assert.equal(concentrationChoiceKey(orc, rules, hit, options, false), undefined);
  assert.ok(concentrationChoiceKey(orc, rules, hit, options, true));
  assert.equal(concentrationChoiceKey({ ...orc, usesUsed: { "Relentless Endurance": 1 } }, rules, hit, options, true), undefined);
});
