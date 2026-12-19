import test from "node:test";
import assert from "node:assert/strict";
import type { Character } from "../src/lib/types.ts";
import { wizardRestChoices, wizardRestPatch } from "../src/rules/wizardRest.ts";

const base = {
  className: "Wizard", ruleset: "5e-2024", level: 1, spells: ["Light", "Shield", "Mage Hand", "Message"],
  preparedSpells: ["Shield"], background: "Sage",
  magicInitiate: { ability: "int", cantrip1: "Mending", cantrip2: "Acid Splash", spell: "Alarm" },
} as Character;

test("exchange one ordinary Wizard cantrip in place without touching preparation or origin spells", () => {
  assert.deepEqual(wizardRestChoices(base)?.known, ["Light", "Mage Hand", "Message"]);
  assert.deepEqual(wizardRestPatch(base, base, "Mage Hand", "Fire Bolt"), { spells: ["Light", "Shield", "Fire Bolt", "Message"] });
  for (const [from, to] of [["Mending", "Fire Bolt"], ["Shield", "Fire Bolt"], ["Light", "Light"],
    ["Light", "Message"], ["Light", "Guidance"], ["Light", "Sleep"], ["Light", ""]]) {
    assert.throws(() => wizardRestPatch(base, base, from, to));
  }
});

test("no exchange on legacy, non-Wizard or ambiguous spell lists", () => {
  for (const patch of [{ ruleset: "5e-2014" as const }, { className: "Sorcerer" },
    { spells: ["Light", "Light"] }, { spells: ["Shield"] }]) {
    assert.equal(wizardRestChoices({ ...base, ...patch }), undefined);
  }
  assert.ok(wizardRestChoices({ ...base, ruleset: undefined, level: 20 }));
});

test("secondary swap preserves the latest unrelated progression without editing the primary list", () => {
  const track = { spells: base.spells, features: [], preparedSpells: ["Shield"] };
  const progression = { order: ["Bard", "Wizard"], last: "Wizard", levels: { Bard: 2, Wizard: 1 }, secondary: { Wizard: track } };
  const expected = { ...base, className: "Bard", spells: ["Light"], level: 3, progression };
  const current = { ...expected, progression: { ...progression, secondary: { Wizard: { ...track, preparedSpells: [] } } } };
  const patch = wizardRestPatch(current, expected, "Light", "Fire Bolt");
  assert.deepEqual(Object.keys(patch), ["progression"]);
  assert.deepEqual(patch.progression?.secondary.Wizard, { ...track, preparedSpells: [], spells: ["Fire Bolt", "Shield", "Mage Hand", "Message"] });
  assert.equal(track.spells[0], "Light");
  assert.throws(() => wizardRestPatch({ ...current, progression: { ...progression, levels: { Wizard: 2, Bard: 1 } } }, expected, "Light", "Fire Bolt"));
});

test("rest transaction rejects a stale spell list, class, campaign or edition", () => {
  for (const patch of [{ spells: ["Light", "Shield", "Mage Hand", "Minor Illusion"] }, { campaignId: "new" },
    { level: 2 }, { ruleset: "5e-2014" as const }, { className: "Bard" }]) {
    assert.throws(() => wizardRestPatch({ ...base, ...patch }, base, "Light", "Fire Bolt"), /erneut/);
  }
});

test("an older 2014 ruleset tag cannot offer a revised Wizard rest exchange", () => {
  const legacy = { ...base, ruleset: "2014" } as unknown as Character;
  assert.equal(wizardRestChoices(legacy), undefined);
  assert.throws(() => wizardRestPatch(legacy, legacy, "Light", "Fire Bolt"));
  const secondary = { ...legacy, className: "Bard", level: 2, spells: ["Light"],
    progression: { order: ["Bard", "Wizard"], last: "Wizard", levels: { Bard: 1, Wizard: 1 },
      secondary: { Wizard: { features: [], spells: base.spells } } } };
  assert.equal(wizardRestChoices(secondary), undefined);
});
