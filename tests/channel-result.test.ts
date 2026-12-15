import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import test from "node:test";

const { channelResult } = await import("../src/rules/channelResult.ts");
const fixed = (total: number) => (expression: string) => ({
  expression, total, rolls: [], modifier: 0, mode: "normal" as const, nat1: false, nat20: false,
});
const power = { sparkDice: 3, wisdom: 4, supreme: true, searDice: 4, preserve: 85, dc: 18 };

test("Supreme Healing maximizes only healing; odd damage halves down", () => {
  const heal = channelResult(power, "heal");
  assert.equal(heal.total, 28);
  assert.equal(heal.roll, undefined);
  for (const action of ["radiant", "necrotic"] as const) {
    const hit = channelResult(power, action, fixed(13));
    assert.equal(hit.roll?.expression, "3d8+4");
    assert.equal(hit.total, 13);
    assert.match(hit.detail, /SG 18.*6/);
  }
});

test("Divine Spark allows zero, without healing or damaging the caster", () => {
  const weak = { ...power, supreme: false, sparkDice: 1, wisdom: -2 };
  for (const action of ["heal", "radiant"] as const) {
    const hit = channelResult(weak, action, fixed(-1));
    assert.equal(hit.total, 0);
    assert.equal(hit.roll?.total, 0);
    assert.equal(hit.roll?.expression, "1d8-2");
  }
});

test("Sear uses one shared roll without Wisdom bonus; plain turn and Preserve Life need no roll", () => {
  const sear = channelResult(power, "sear", fixed(21));
  assert.equal(sear.roll?.expression, "4d8");
  assert.equal(sear.total, 21);
  assert.equal(channelResult(power, "turn").roll, undefined);
  assert.equal(channelResult(power, "preserve").total, 85);
});
