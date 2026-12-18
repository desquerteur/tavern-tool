// Applying a rolled monster attack to a tracker target: the pure plan (hit decision, stale target,
// per-type damage adjustment, riders left to the DM) and the apply gate (repeat clicks, failed writes).
import test from "node:test";
import assert from "node:assert/strict";
import en2014 from "../src/data/officialSrd/monsters-5e-2014.json";
import { applyGate, monsterApplyPlan, monsterAttacks, rollMonsterAttack, type SrdMonster } from "../src/lib/monsterActions.ts";

const find = (id: string) => {
  const monster = (en2014 as { monsters: SrdMonster[] }).monsters.find((m) => m.id === id);
  assert.ok(monster, id);
  return monster!;
};

const faces = (...values: number[]) => {
  const queue = [...values];
  return (sides: number) => {
    const value = queue.shift();
    assert.ok(value !== undefined && value >= 1 && value <= sides, `no face for d${sides}`);
    return value!;
  };
};

const scimitar = monsterAttacks(find("goblin"))[0]; // +4, 1d6+2 slashing
const target = { ac: 15, hp: 20 };

test("a known hit against the target's current AC is suggested and applies the rolled total", () => {
  const roll = rollMonsterAttack(scimitar, { targetAc: 15, rng: faces(12, 4) });
  const plan = monsterApplyPlan(scimitar, roll, { target });
  assert.deepEqual([plan.suggested, plan.decision, plan.amount, plan.blocked], ["hit", "hit", 6, undefined]);
});

test("nothing is applied without a decision when the hit is not known", () => {
  const roll = rollMonsterAttack(scimitar, { rng: faces(12, 4) });
  const open = monsterApplyPlan(scimitar, roll, { target: { hp: 20 } });
  assert.deepEqual([open.suggested, open.decision, open.amount, open.blocked], [undefined, undefined, undefined, "decide"]);
  const decided = monsterApplyPlan(scimitar, roll, { target: { hp: 20 }, decision: { value: "hit", ac: undefined } });
  assert.deepEqual([decided.decision, decided.amount, decided.blocked], ["hit", 6, undefined]);
});

test("the DM's miss decision overrides a suggested hit and applies nothing", () => {
  const roll = rollMonsterAttack(scimitar, { targetAc: 15, rng: faces(12, 4) });
  const plan = monsterApplyPlan(scimitar, roll, { target, decision: { value: "miss", ac: target.ac } });
  assert.deepEqual([plan.suggested, plan.decision, plan.amount, plan.blocked], ["hit", "miss", 0, "miss"]);
});

test("a stale AC (e.g. Shield after the roll) re-evaluates the hit against the current AC", () => {
  const roll = rollMonsterAttack(scimitar, { targetAc: 15, rng: faces(12, 4) });
  assert.equal(roll.hit, true);
  const plan = monsterApplyPlan(scimitar, roll, { target: { ac: 20, hp: 20 } });
  assert.deepEqual([plan.suggested, plan.amount, plan.blocked], ["miss", 0, "miss"]);
});

test("natural 20 always hits and natural 1 always misses, whatever the current AC", () => {
  const crit = rollMonsterAttack(scimitar, { targetAc: 15, rng: faces(20, 6, 1) });
  assert.deepEqual([monsterApplyPlan(scimitar, crit, { target: { ac: 40, hp: 20 } }).suggested,
    monsterApplyPlan(scimitar, crit, { target: { ac: 40, hp: 20 } }).amount], ["hit", 9]);
  const fumble = rollMonsterAttack(scimitar, { targetAc: 2, rng: faces(1) });
  assert.equal(monsterApplyPlan(scimitar, fumble, { target: { ac: 2, hp: 20 } }).suggested, "miss");
});

test("a hit decided on a rolled miss is never auto-rolled: damage was not rolled", () => {
  const roll = rollMonsterAttack(scimitar, { targetAc: 15, rng: faces(5) });
  assert.deepEqual(roll.damage, []);
  const plan = monsterApplyPlan(scimitar, roll, { target, decision: { value: "hit", ac: target.ac } });
  assert.deepEqual([plan.amount, plan.blocked], [undefined, "not-rolled"]);
});

test("'critical if it hits' without an AC is not applied: the doubled dice were never rolled", () => {
  const roll = rollMonsterAttack(scimitar, { critOnHit: true, rng: faces(12, 4) });
  const plan = monsterApplyPlan(scimitar, roll, { target: { hp: 20 }, decision: { value: "hit", ac: undefined } });
  assert.deepEqual([plan.amount, plan.blocked], [undefined, "critical-unrolled"]);
});

test("a removed target or one without HP blocks the apply", () => {
  const roll = rollMonsterAttack(scimitar, { targetAc: 15, rng: faces(12, 4) });
  assert.equal(monsterApplyPlan(scimitar, roll, {}).blocked, "no-target");
  assert.equal(monsterApplyPlan(scimitar, roll, { target: { ac: 15 } }).blocked, "no-hp");
});

test("resistance, vulnerability and immunity apply per damage type, rounded down", () => {
  const [bite] = monsterAttacks(find("adultreddragon")); // 2d10+8 piercing plus 2d6 fire
  const roll = rollMonsterAttack(bite, { targetAc: 18, rng: faces(10, 5, 5, 3, 3) });
  const plain = monsterApplyPlan(bite, roll, { target: { ac: 18, hp: 100 } });
  assert.deepEqual(plain.parts.map((p) => [p.type, p.rolled, p.amount]), [["piercing", 18, 18], ["fire", 6, 6]]);
  assert.equal(plain.amount, 24);
  assert.equal(monsterApplyPlan(bite, roll, { target: { ac: 18, hp: 100 }, modifiers: { fire: "resistant" } }).amount, 21);
  assert.equal(monsterApplyPlan(bite, roll, { target: { ac: 18, hp: 100 }, modifiers: { piercing: "vulnerable", fire: "immune" } }).amount, 36);
  const none = monsterApplyPlan(bite, roll, { target: { ac: 18, hp: 100 }, modifiers: { piercing: "immune", fire: "immune" } });
  assert.deepEqual([none.amount, none.blocked], [0, "no-damage"]);
});

test("alternative and conditional riders are counted for the DM but never applied", () => {
  const longsword = monsterAttacks(find("hobgoblin")).find((a) => a.name === "Longsword")!;
  const roll = rollMonsterAttack(longsword, { targetAc: 10, rng: faces(10, 4) });
  const plan = monsterApplyPlan(longsword, roll, { target: { ac: 10, hp: 20 } });
  assert.equal(plan.manualRiders, 1);
  assert.equal(plan.amount, roll.damage[0].result.total);
  assert.equal(plan.parts.length, 1);
});

test("the gate applies a roll once: repeat clicks while pending and after success are skipped", async () => {
  const gate = applyGate();
  let writes = 0;
  let release!: (ok: boolean) => void;
  const first = gate.run("r1", () => { writes++; return new Promise<boolean>((resolve) => { release = resolve; }); });
  assert.equal(gate.pending(), "r1");
  assert.equal(await gate.run("r1", async () => { writes++; return true; }), "skipped");
  assert.equal(await gate.run("r2", async () => { writes++; return true; }), "skipped");
  release(true);
  assert.equal(await first, "applied");
  assert.equal(gate.pending(), null);
  assert.equal(gate.done("r1"), true);
  assert.equal(await gate.run("r1", async () => { writes++; return true; }), "skipped");
  assert.equal(writes, 1);
});

test("a failed or throwing write keeps the same roll open for a retry", async () => {
  const gate = applyGate();
  assert.equal(await gate.run("r1", async () => false), "failed");
  assert.equal(await gate.run("r1", async () => { throw new Error("offline"); }), "failed");
  assert.equal(gate.done("r1"), false);
  assert.equal(await gate.run("r1", async () => true), "applied");
  assert.equal(gate.done("r1"), true);
});

test("a hit override must be confirmed again after Shield raises AC", () => {
  const roll = rollMonsterAttack(scimitar, { targetAc: 15, rng: faces(12, 4) });
  const shielded = { ac: 20, hp: 20 };
  const changed = monsterApplyPlan(scimitar, roll, { target: shielded, decision: { value: "hit", ac: 15 } });
  assert.equal(changed.suggested, "miss");
  assert.equal(changed.blocked, "decide");
  assert.equal(changed.amount, undefined);
  const reviewed = monsterApplyPlan(scimitar, roll, { target: shielded, decision: { value: "hit", ac: 20 } });
  assert.equal(reviewed.amount, 6);
});
