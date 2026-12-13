import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { Timestamp } from "firebase/firestore";
import type { Character } from "../src/lib/types";
import type { HunterChoices } from "../src/rules/rangerHunter";

const { hunterChoicePatch, hunterChoiceResult, hunterSnapshot } = await import("../src/lib/hunterPlay.ts");

const prey = { prey: "Horde Breaker" } as const;
const picks = { ...prey, defense: "Escape the Horde" } as const;
const swap = { prey: "Colossus Slayer", defense: "Multiattack Defense" } as const;

function secondary(level: number, hunterChoices: HunterChoices = level >= 7 ? picks : prey) {
  return {
    id: "sheet", ownerId: "owner", ruleset: "5e-2024", className: "Fighter", subclass: "Champion", level: 12,
    hunterRestAt: Timestamp.fromMillis(123),
    progression: {
      order: ["Fighter", "Ranger", "Wizard"], last: "Wizard", levels: { Fighter: 11 - level, Ranger: level, Wizard: 1 },
      secondary: {
        Ranger: { subclass: "Hunter", spells: ["Alarm"], features: [], skill: "Stealth", hunterChoices },
        Wizard: { spells: ["Light"], features: [] },
      },
    },
  } as Character;
}

test("secondary Hunter uses Ranger levels for both rest types and never writes root picks", () => {
  for (const mode of ["short", "long"] as const) {
    assert.throws(() => hunterChoicePatch(secondary(2), swap, mode));
    for (const level of [3, 6, 7]) {
      const c = secondary(level);
      const before = secondary(level);
      const expected = secondary(level, level >= 7 ? swap : { prey: swap.prey });
      assert.deepEqual(hunterChoicePatch(c, swap, mode), { progression: expected.progression });
      assert.deepEqual(c, before);
      assert.deepEqual(hunterChoicePatch(c, {}, mode), {});
      assert.deepEqual(hunterChoicePatch(c, { prey: "Giant Killer", defense: "Steel Will" }, mode), {});
    }
  }
});

test("secondary exchange preserves current progression and fills missing picks only during a rest", () => {
  const c = secondary(7, prey);
  assert.throws(() => hunterChoiceResult(c, swap, "repair"));
  assert.throws(() => hunterChoicePatch(c, { prey: swap.prey }, "short"));
  c.progression!.secondary.Wizard.spells.push("Shield");
  const patch = hunterChoicePatch(c, { defense: swap.defense }, "long");
  assert.deepEqual(patch.progression!.secondary.Wizard.spells, ["Light", "Shield"]);
  assert.deepEqual(patch.progression!.secondary.Ranger.hunterChoices, { ...prey, defense: swap.defense });
  assert.throws(() => hunterChoicePatch({ ...c, ruleset: "5e-2014" }, swap, "long"));
  c.progression!.secondary.Ranger.subclass = "Other";
  assert.throws(() => hunterChoicePatch(c, swap, "short"));
});

test("snapshot distinguishes Ranger level and subclass from total level and primary identity", () => {
  const c = secondary(7);
  const snapshot = hunterSnapshot(c);
  assert.deepEqual(snapshot.choices, picks);
  assert.equal(snapshot.restAt, c.hunterRestAt);
  assert.notDeepEqual(snapshot, hunterSnapshot(secondary(8)));
  c.progression!.secondary.Ranger.subclass = "Other";
  assert.notDeepEqual(snapshot, hunterSnapshot(c));
});

test("primary multiclass Hunter keeps root choices and uses Ranger level even at the same total", () => {
  function primary(level: number) {
    return { ...secondary(level), className: "Ranger", subclass: "Hunter", hunterChoices: prey,
      progression: { order: ["Ranger", "Fighter"], last: "Ranger", levels: { Fighter: 12 - level, Ranger: level },
        secondary: { Fighter: { features: [], spells: [] } } } };
  }
  assert.notDeepEqual(hunterSnapshot(primary(6)), hunterSnapshot(primary(7)));
  assert.deepEqual(hunterChoicePatch(primary(6), swap, "long"), { hunterChoices: { prey: swap.prey } });
  assert.deepEqual(hunterChoicePatch(primary(7), swap, "repair"), { hunterChoices: { ...prey, defense: swap.defense } });
  assert.deepEqual(hunterChoicePatch({ ...primary(7), ruleset: "5e-2014" }, { defense: "Steel Will" }, "repair"),
    { hunterChoices: { ...prey, defense: "Steel Will" } });
});
