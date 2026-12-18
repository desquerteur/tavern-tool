import "./ts-hooks.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { applyGroupDamage, groupDamageResult } from "../src/lib/groupDamage.ts";
import type { Encounter } from "../src/lib/initiativeSync.ts";
import type { Combatant } from "../src/lib/types.ts";

const fighter = (over: Partial<Combatant> = {}): Combatant =>
  ({ id: "p1", name: "Fighter", initiative: 15, hp: 12, maxHp: 20, isPlayer: true, conditions: [], ...over });
const goblin = (over: Partial<Combatant> = {}): Combatant =>
  ({ id: "m1", name: "Goblin", initiative: 10, hp: 7, maxHp: 7, isPlayer: false, conditions: [], ...over });

const encounter = (...combatants: Combatant[]): Encounter => ({ round: 2, turn: 1, combatants });

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const v of Object.values(value)) deepFreeze(v);
    Object.freeze(value);
  }
  return value;
}

test("applies every hit against the latest HP and keeps order, round, turn and other fields", () => {
  const bystander = goblin({ id: "m2", name: "Wolf", hp: 11, maxHp: 11 });
  const latest = deepFreeze({ ...encounter(fighter({ hp: 9 }), goblin(), bystander),
    combatants: [{ ...fighter({ hp: 9 }), reaction: { used: true } } as Combatant, goblin(), bystander] });
  const next = applyGroupDamage(latest, [{ id: "m1", amount: 4 }, { id: "p1", amount: 3 }], "5e-2024", true);
  assert.equal(next.round, 2);
  assert.equal(next.turn, 1);
  assert.deepEqual(next.combatants.map(c => c.id), ["p1", "m1", "m2"]);
  assert.deepEqual(next.combatants.map(c => c.hp), [6, 3, 11]);
  assert.deepEqual((next.combatants[0] as Combatant & { reaction?: unknown }).reaction, { used: true });
  assert.equal(next.combatants[2], bystander, "untouched combatants keep their identity");
});

test("damage stops at 0 HP and a player falls Unconscious and Prone through the condition rules", () => {
  for (const edition of ["5e-2014", "5e-2024"] as const) {
    const latest = deepFreeze(encounter(fighter({ hp: 5, conditions: ["Poisoned"] }), goblin({ hp: 2 })));
    const next = applyGroupDamage(latest, [{ id: "p1", amount: 8 }, { id: "m1", amount: 8 }], edition, true);
    assert.equal(next.combatants[0].hp, 0);
    assert.deepEqual(next.combatants[0].conditions, ["Poisoned", "Unconscious", "Prone"]);
    assert.equal(next.combatants[1].hp, 0);
    assert.deepEqual(next.combatants[1].conditions, [], "monsters at 0 HP are left to the DM");
  }
});

test("with condition automation off only HP changes", () => {
  const next = applyGroupDamage(encounter(fighter({ hp: 3 })), [{ id: "p1", amount: 10 }], "5e-2024", false);
  assert.equal(next.combatants[0].hp, 0);
  assert.deepEqual(next.combatants[0].conditions, []);
});

test("zero damage and targets already at 0 HP are accepted without re-adding removed conditions", () => {
  const down = fighter({ hp: 0, conditions: ["Prone"] });
  const latest = deepFreeze(encounter(down, goblin()));
  const next = applyGroupDamage(latest, [{ id: "p1", amount: 5 }, { id: "m1", amount: 0 }], "5e-2024", true);
  assert.equal(next.combatants[0].hp, 0);
  assert.deepEqual(next.combatants[0].conditions, ["Prone"], "a DM override at 0 HP stays");
  assert.equal(next.combatants[1].hp, 7);
});

test("does not mutate the encounter, its combatants or the hit list", () => {
  const latest = deepFreeze(encounter(fighter(), goblin()));
  const hits = deepFreeze([{ id: "p1", amount: 12 }, { id: "m1", amount: 1 }]);
  const before = JSON.stringify(latest);
  const next = applyGroupDamage(latest, hits, "5e-2024", true);
  assert.notEqual(next, latest);
  assert.equal(JSON.stringify(latest), before);
  assert.equal(next.combatants[0].hp, 0);
});

test("the detailed result names automatic condition changes per target", () => {
  const r = groupDamageResult(encounter(fighter({ hp: 4 }), goblin()), [{ id: "p1", amount: 4 }, { id: "m1", amount: 2 }], "5e-2014", true);
  assert.deepEqual(r.changes, [
    { id: "p1", name: "Fighter", before: 4, after: 0, added: ["Unconscious", "Prone"], removed: [] },
    { id: "m1", name: "Goblin", before: 7, after: 5, added: [], removed: [] },
  ]);
  assert.deepEqual(r.encounter.combatants.map(c => c.hp), [0, 5]);
});

test("rejects an empty or malformed group", () => {
  const latest = encounter(fighter(), goblin());
  assert.throws(() => applyGroupDamage(latest, [], "5e-2024", true), /no targets|keine ziele/i);
  assert.throws(() => applyGroupDamage(latest, null as never, "5e-2024", true));
  assert.throws(() => applyGroupDamage(latest, [null as never], "5e-2024", true));
  assert.throws(() => applyGroupDamage(latest, [{ id: "", amount: 1 }], "5e-2024", true));
  assert.throws(() => applyGroupDamage(latest, [{ id: 3 as never, amount: 1 }], "5e-2024", true));
});

test("rejects duplicate and missing targets", () => {
  const latest = encounter(fighter(), goblin());
  assert.throws(() => applyGroupDamage(latest, [{ id: "p1", amount: 1 }, { id: "p1", amount: 2 }], "5e-2024", true), /twice|doppelt/i);
  assert.throws(() => applyGroupDamage(latest, [{ id: "p1", amount: 1 }, { id: "gone", amount: 2 }], "5e-2024", true), /no longer|nicht mehr/i);
  const twins = encounter(fighter(), fighter({ name: "Copy" }));
  assert.throws(() => applyGroupDamage(twins, [{ id: "p1", amount: 1 }], "5e-2024", true), /ambiguous|mehrdeutig/i);
});

test("rejects negative, fractional, unsafe and non-numeric amounts", () => {
  const latest = encounter(fighter(), goblin());
  for (const amount of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER + 1, "3" as never]) {
    assert.throws(() => applyGroupDamage(latest, [{ id: "m1", amount }], "5e-2024", true), /damage|schaden/i, String(amount));
  }
});

test("rejects targets whose HP is unavailable or invalid", () => {
  for (const hp of [undefined, -2, 2.5, Number.NaN, Number.MAX_SAFE_INTEGER + 1]) {
    const latest = encounter(fighter(), goblin({ hp }));
    assert.throws(() => applyGroupDamage(latest, [{ id: "m1", amount: 1 }], "5e-2024", true), /HP|TP/, String(hp));
  }
});

test("rejects an unknown edition or a non-boolean switch", () => {
  const latest = encounter(fighter());
  assert.throws(() => applyGroupDamage(latest, [{ id: "p1", amount: 1 }], "5e-2030" as never, true), /ruleset|regelwerk/i);
  assert.throws(() => applyGroupDamage(latest, [{ id: "p1", amount: 1 }], "5e-2024", "yes" as never), /condition|zustand/i);
});

test("a single invalid hit applies nothing", () => {
  const latest = deepFreeze(encounter(fighter(), goblin({ hp: undefined })));
  const before = JSON.stringify(latest);
  assert.throws(() => applyGroupDamage(latest, [{ id: "p1", amount: 12 }, { id: "m1", amount: 3 }], "5e-2024", true));
  assert.equal(JSON.stringify(latest), before);
});
