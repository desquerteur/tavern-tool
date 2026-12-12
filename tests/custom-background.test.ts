import assert from "node:assert/strict";
import { test } from "node:test";
import { backgroundError, customAllowed, emptyDetails, type BackgroundDetails } from "../src/rules/customBackground";
import { pendingEditFields } from "../src/lib/pendingEdits";
import type { Character } from "../src/lib/types";

const details: BackgroundDetails = { ...emptyDetails, pick1: "Giant", pick2: "Goblin",
  trait1: "Quiet", trait2: "Patient", bond: "Home", flaw: "Jealous", ideal: "Hope" };
const skills = ["History", "Arcana"];
const check = (d = details, picked = skills, other = ["Survival"], allowGM = false, name = "Scholar") =>
  backgroundError(name, picked, d, "High Elf", other, allowGM);

test("only unrestricted 2014 allows customization; Acolyte cannot be impersonated", () => {
  assert(customAllowed("5e-2014", []));
  assert(!customAllowed("5e-2014", ["Acolyte"]));
  assert(!customAllowed("5e-2024"));
  assert(check(details, skills, [], true, "  ACoLyte "));
  assert.equal(check(), "");
});

test("reject missing, duplicated, unknown or overlapping skills, languages and incomplete traits", () => {
  for (const pair of [[], ["History"], ["Arcana", "Arcana"], ["Arcana", "Unknown"], ["Arcana", "Survival"]]) {
    assert(check(details, pair));
  }
  for (const pick1 of ["Goblin", "Common", "Elvish", "Celestial", ""]) assert(check({ ...details, pick1 }));
  assert(check({ ...details, flaw: " " }));
});

test("GM options require permission, nonempty text and confirmation", () => {
  const gm: BackgroundDetails = { ...details, kind1: "tool", pick1: "Lute", feature: "Safe lodging", approved: true };
  assert(check(gm));
  assert(check({ ...gm, approved: false }, skills, [], true));
  assert(check({ ...gm, pick1: " " }, skills, [], true));
  assert.equal(check(gm, skills, [], true), "");
});

test("DM approvals reject malformed/2024 requests and support removal of both custom fields", () => {
  const apply = (changes: Record<string, unknown>, ruleset = "5e-2014") => {
    const pendingEdit = { changes, at: 1, by: "owner", byName: "" };
    return pendingEditFields({ ruleset, className: "Fighter", level: 1, species: "High Elf",
      background: "Scholar", backgroundSkills: skills, customBackground: details,
      skillProficiencies: [...skills, "Athletics", "Survival", "Perception"], pendingEdit } as Character, pendingEdit, "owner");
  };
  assert.throws(() => apply({ customBackground: { ...details, pick1: "Elvish" } }));
  assert.throws(() => apply({ backgroundSkills: skills }, "5e-2024"));
  assert.throws(() => apply({ background: "Acolyte" }));
  assert.deepEqual(apply({ customBackground: { ...details, ideal: "Peace" } }), { customBackground: { ...details, ideal: "Peace" } });
  assert.deepEqual(apply({ background: "Acolyte", backgroundSkills: null, customBackground: null }),
    { background: "Acolyte", backgroundSkills: undefined, customBackground: undefined });
});
