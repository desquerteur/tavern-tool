import test from "node:test";
import assert from "node:assert/strict";
import en2014 from "../src/data/officialSrd/monsters-5e-2014.json";
import en2024 from "../src/data/officialSrd/monsters-5e-2024.json";
import de2014 from "../src/data/officialSrd/de/monsters-5e-2014.json";
import de2024 from "../src/data/officialSrd/de/monsters-5e-2024.json";
import { monsterRecharges, rollRecharge, type SrdMonster } from "../src/lib/monsterActions.ts";

type Dataset = { edition: string; monsters: SrdMonster[] };
const all = [en2014, en2024, de2014, de2024] as Dataset[];

const find = (data: Dataset, id: string) => {
  const monster = data.monsters.find((m) => m.id === id);
  assert.ok(monster, id);
  return monster!;
};
const summary = (data: Dataset, id: string) => monsterRecharges(find(data, id)).map((r) => [r.name, r.min, r.section, r.label]);

test("SRD 5.1 recharge actions: name, lowest d6 face, section and the printed marker", () => {
  assert.deepEqual(summary(en2014 as Dataset, "adultblackdragon"), [["Acid Breath", 5, "actions", "Recharge 5–6"]]);
  assert.deepEqual(summary(en2014 as Dataset, "ankheg"), [["Acid Spray", 6, "actions", "Recharge 6"]]);
  assert.deepEqual(summary(en2014 as Dataset, "blinkdog"), [["Teleport", 4, "actions", "Recharge 4–6"]]);
  // An attack action can recharge too; the attack itself stays in monsterAttacks.
  assert.deepEqual(summary(de2014 as Dataset, "ettercap"), [["Netz", 5, "actions", "Aufladung 5–6"]]);
});

test("SRD 5.2.1 recharge actions include bonus actions and reactions, in English and German", () => {
  assert.deepEqual(summary(en2024 as Dataset, "pitfiend"), [["Hellfire Spellcasting", 4, "actions", "Recharge 4–6"]]);
  assert.deepEqual(summary(de2024 as Dataset, "pitfiend"), [["Höllenfeuer-Zauberwirken", 4, "actions", "Aufladung 4–6"]]);
  assert.deepEqual(summary(de2024 as Dataset, "ankheg"), [["Säure versprühen", 6, "actions", "Aufladung 6"]]);
  for (const data of [en2024, de2024] as Dataset[]) {
    const sections = new Set(data.monsters.flatMap((m) => monsterRecharges(m).map((r) => r.section)));
    assert.deepEqual([...sections].sort(), ["actions", "bonus", "reactions"], data.edition);
  }
});

test("rest-based recharges are not d6 recharges and are left out", () => {
  assert.deepEqual(monsterRecharges(find(en2014 as Dataset, "boar")), []);
  assert.deepEqual(monsterRecharges(find(en2024 as Dataset, "cloaker")), []);
  assert.deepEqual(monsterRecharges(find(de2024 as Dataset, "cloaker")), []);
});

test("every Recharge X–6 marker of all four datasets is recognized, and German matches English per monster", () => {
  const marker = /\((?:Recharge|Aufladung) \d/;
  const expected: Record<string, number> = { "5e-2014": 66, "5e-2024": 86 };
  for (const data of all) {
    const lines = data.monsters.reduce((n, m) => n + m.statBlock.split("\n").filter((l) => marker.test(l)).length, 0);
    const found = data.monsters.reduce((n, m) => n + monsterRecharges(m).length, 0);
    assert.equal(found, lines, data.edition);
    assert.equal(found, expected[data.edition], data.edition);
  }
  for (const [en, de] of [[en2014, de2014], [en2024, de2024]] as [Dataset, Dataset][]) {
    for (const monster of en.monsters) {
      const german = de.monsters.find((m) => m.id === monster.id);
      if (!german) continue;
      assert.deepEqual(monsterRecharges(german).map((r) => [r.min, r.section]), monsterRecharges(monster).map((r) => [r.min, r.section]),
        `${en.edition} ${monster.id}`);
    }
  }
});

test("only precise markers at the start of an entry count; nothing is guessed", () => {
  const block = (...lines: string[]) => ({ statBlock: ["Actions", ...lines].join("\n") });
  // ASCII hyphen as written by content packs.
  assert.deepEqual(monsterRecharges(block("Fire Breath (Recharge 5-6). Each creature …")).map((r) => [r.min, r.label]), [[5, "Recharge 5–6"]]);
  for (const line of [
    "Fire Breath (Recharge 5). Ambiguous single face other than 6.",
    "Fire Breath (Recharge 4–5). Range not ending at 6.",
    "Fire Breath (Recharge 7–6). Impossible face.",
    "Fire Breath (Recharge 1–6). Always recharges – not a printed SRD range.",
    "Bite. The dragon uses its breath (Recharge 5–6) if it can.",
    "Fire Breath (Recharge 5–6) without a sentence end",
    "Fire Breath (Recharges after a Short or Long Rest). Rest-based.",
  ]) assert.deepEqual(monsterRecharges(block(line)), [], line);
});

test("rollRecharge rolls exactly one d6 and succeeds from the lowest printed face", () => {
  const [breath] = monsterRecharges(find(en2014 as Dataset, "adultblackdragon"));
  const fail = rollRecharge(breath, () => 4);
  assert.equal(fail.success, false);
  assert.deepEqual([fail.result.expression, fail.result.total, fail.result.modifier, fail.result.rolls], ["1d6", 4, 0, [{ sides: 6, value: 4, kept: true }]]);
  assert.equal(rollRecharge(breath, () => 5).success, true);
  assert.equal(rollRecharge(breath, () => 6).success, true);
  const [spray] = monsterRecharges(find(en2014 as Dataset, "ankheg"));
  assert.equal(rollRecharge(spray, () => 5).success, false);
  assert.equal(rollRecharge(spray, () => 6).success, true);
  const sides: number[] = [];
  rollRecharge(spray, (s) => { sides.push(s); return 1; });
  assert.deepEqual(sides, [6]);
  // Natural-face flags belong to d20 rolls only.
  assert.deepEqual([fail.result.nat20, fail.result.nat1, fail.result.mode], [false, false, "normal"]);
});
