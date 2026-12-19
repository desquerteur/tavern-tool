import test from "node:test";
import assert from "node:assert/strict";
import { traitAdvantage, traitAuto, traitKey, traitScopes, traitSources, type TraitTraits } from "../src/lib/traitAdvantagePlay.ts";

const none: TraitTraits = { champion: false, feral: false, largeForm: false };
const all: TraitTraits = { champion: true, feral: true, largeForm: true };

test("Remarkable Athlete covers initiative and Athletics only", () => {
  const t = { ...none, champion: true };
  assert.deepEqual(traitSources(t, { kind: "initiative" }), ["Remarkable Athlete"]);
  assert.deepEqual(traitSources(t, { kind: "skill", skill: "Athletics", ability: "str" }), ["Remarkable Athlete"]);
  assert.deepEqual(traitSources(t, { kind: "ability", ability: "str" }), []);
  assert.deepEqual(traitSources(t, { kind: "ability", ability: "dex" }), []);
  assert.deepEqual(traitSources(t, { kind: "skill", skill: "Acrobatics", ability: "dex" }), []);
});

test("Feral Instinct covers initiative only", () => {
  const t = { ...none, feral: true };
  assert.deepEqual(traitSources(t, { kind: "initiative" }), ["Feral Instinct"]);
  assert.deepEqual(traitSources(t, { kind: "skill", skill: "Athletics", ability: "str" }), []);
  assert.deepEqual(traitSources(t, { kind: "ability", ability: "str" }), []);
});

test("active Large Form covers Strength checks and Strength skills, not initiative", () => {
  const t = { ...none, largeForm: true };
  assert.deepEqual(traitSources(t, { kind: "ability", ability: "str" }), ["Large Form"]);
  assert.deepEqual(traitSources(t, { kind: "skill", skill: "Athletics", ability: "str" }), ["Large Form"]);
  assert.deepEqual(traitSources(t, { kind: "ability", ability: "con" }), []);
  assert.deepEqual(traitSources(t, { kind: "skill", skill: "Stealth", ability: "dex" }), []);
  assert.deepEqual(traitSources(t, { kind: "initiative" }), []);
});

test("sources combine without duplicates and characters without them have nothing", () => {
  assert.deepEqual(traitSources(all, { kind: "initiative" }), ["Remarkable Athlete", "Feral Instinct"]);
  assert.deepEqual(traitSources(all, { kind: "skill", skill: "Athletics", ability: "str" }), ["Remarkable Athlete", "Large Form"]);
  assert.deepEqual(traitSources(none, { kind: "initiative" }), []);
  assert.deepEqual(traitScopes(none), []);
});

test("scopes describe what the one-shot checkbox would cover", () => {
  assert.deepEqual(traitScopes(all), [
    { source: "Remarkable Athlete", scope: "initiative-athletics" },
    { source: "Feral Instinct", scope: "initiative" },
    { source: "Large Form", scope: "strength" },
  ]);
  assert.deepEqual(traitScopes({ ...none, largeForm: true }), [{ source: "Large Form", scope: "strength" }]);
});

test("solo, demo and enabled campaigns apply trait advantage automatically; disabled campaigns do not", () => {
  assert.equal(traitAuto({ campaignId: null, demo: false, rollBenefits: true }), true);
  assert.equal(traitAuto({ campaignId: undefined, demo: false, rollBenefits: true }), true);
  assert.equal(traitAuto({ campaignId: "c1", demo: true, rollBenefits: false }), true);
  assert.equal(traitAuto({ campaignId: "c1", demo: false, rollBenefits: true }), true);
  assert.equal(traitAuto({ campaignId: "c1", demo: false, rollBenefits: false }), false);
});

test("automatic advantage never consumes; manual advantage needs the checkbox and is used once", () => {
  const src = ["Feral Instinct"] as const;
  assert.deepEqual(traitAdvantage([...src], true, false), { advantage: true, consume: false });
  assert.deepEqual(traitAdvantage([...src], true, true), { advantage: true, consume: false });
  assert.deepEqual(traitAdvantage([...src], false, false), { advantage: false, consume: false });
  assert.deepEqual(traitAdvantage([...src], false, true), { advantage: true, consume: true });
});

test("an ineligible roll keeps the one-shot armed and rolls normally", () => {
  assert.deepEqual(traitAdvantage([], false, true), { advantage: false, consume: false });
  assert.deepEqual(traitAdvantage([], true, false), { advantage: false, consume: false });
});

test("the arm key changes with character, campaign, policy and eligibility", () => {
  const base = { channel: "u1/a", campaignId: "c1" as string | null, demo: false, rollBenefits: false, traits: { ...none, champion: true } };
  const key = traitKey(base);
  assert.equal(traitKey({ ...base }), key);
  assert.notEqual(traitKey({ ...base, channel: "u1/b" }), key);
  assert.notEqual(traitKey({ ...base, campaignId: "c2" }), key);
  assert.notEqual(traitKey({ ...base, campaignId: null }), key);
  assert.notEqual(traitKey({ ...base, rollBenefits: true }), key);
  assert.notEqual(traitKey({ ...base, demo: true }), key);
  assert.notEqual(traitKey({ ...base, traits: { ...none, champion: true, largeForm: true } }), key);
  assert.notEqual(traitKey({ ...base, traits: { ...none, feral: true } }), key);
});
