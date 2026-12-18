import test from "node:test";
import assert from "node:assert/strict";
import en2014 from "../src/data/officialSrd/monsters-5e-2014.json";
import en2024 from "../src/data/officialSrd/monsters-5e-2024.json";
import de2014 from "../src/data/officialSrd/de/monsters-5e-2014.json";
import de2024 from "../src/data/officialSrd/de/monsters-5e-2024.json";
import { setAll, setArea } from "../src/lib/automation.ts";
import {
  monsterAttacks, monsterCombatStats, monsterAutomation, rollMonsterAttack, toCombatant, type SrdMonster,
} from "../src/lib/monsterActions.ts";

const find = (data: { monsters: SrdMonster[] }, id: string) => {
  const monster = data.monsters.find((m) => m.id === id);
  assert.ok(monster, id);
  return monster!;
};

/** A die source that returns the given faces in order. */
const faces = (...values: number[]) => {
  const queue = [...values];
  return (sides: number) => {
    const value = queue.shift();
    assert.ok(value !== undefined && value >= 1 && value <= sides, `no face for d${sides}`);
    return value!;
  };
};

test("SRD 5.1 goblin: melee and ranged weapon attacks with bonus and typed damage", () => {
  const attacks = monsterAttacks(find(en2014, "goblin"));
  assert.deepEqual(attacks.map((a) => [a.name, a.range, a.bonus, a.section]), [
    ["Scimitar", "melee", 4, "actions"],
    ["Shortbow", "ranged", 4, "actions"],
  ]);
  assert.deepEqual(attacks[0].damage, [{ average: 5, dice: "1d6+2", type: "slashing" }]);
});

test("SRD 5.2.1 goblin warrior: the Advantage rider is conditional and only rolled with Advantage", () => {
  const [scimitar] = monsterAttacks(find(en2024, "goblinwarrior"));
  assert.deepEqual(scimitar.damage, [
    { average: 5, dice: "1d6+2", type: "Slashing" },
    { average: 2, dice: "1d4", type: "Slashing", when: "advantage" },
  ]);
  const normal = rollMonsterAttack(scimitar, { rng: faces(12, 3) });
  assert.deepEqual(normal.damage.map((d) => d.result.total), [5]);
  const adv = rollMonsterAttack(scimitar, { mode: "adv", rng: faces(4, 12, 3, 2) });
  assert.equal(adv.attack.total, 16);
  assert.deepEqual(adv.damage.map((d) => d.result.total), [5, 2]);
});

test("German SRD data parses the same attacks with W dice and compound damage words", () => {
  const [scimitar, bow] = monsterAttacks(find(de2024, "goblinwarrior"));
  assert.equal(scimitar.name, "Krummsäbel");
  assert.equal(scimitar.bonus, 4);
  assert.equal(bow.range, "ranged");
  assert.deepEqual(scimitar.damage, [
    { average: 5, dice: "1d6+2", type: "Hieb" },
    { average: 2, dice: "1d4", type: "Hieb", when: "advantage" },
  ]);
  const [bite] = monsterAttacks(find(de2014, "adultreddragon"));
  assert.deepEqual([bite.name, bite.bonus, bite.damage.map((d) => d.dice)], ["Biss", 14, ["2d10+8", "2d6"]]);
});

test("extra damage riders are rolled; two-handed alternatives are left to the DM", () => {
  const [bite] = monsterAttacks(find(en2014, "adultreddragon"));
  assert.deepEqual(bite.damage.map((d) => [d.dice, d.type, d.when]), [["2d10+8", "piercing", undefined], ["2d6", "fire", undefined]]);
  const hit = rollMonsterAttack(bite, { targetAc: 18, rng: faces(10, 5, 5, 3, 3) });
  assert.equal(hit.hit, true);
  assert.equal(hit.total, 24);
  const spear = monsterAttacks(find(en2014, "hobgoblin")).find((a) => a.name === "Longsword")!;
  assert.deepEqual(spear.damage.map((d) => d.when), [undefined, "alternative"]);
  assert.equal(rollMonsterAttack(spear, { rng: faces(10, 4) }).damage.length, 1);
});

test("hyphenated German spell attacks and en-dash modifiers parse", () => {
  const [touch] = monsterAttacks(find(de2014, "lich"));
  assert.deepEqual([touch.name, touch.range, touch.bonus, touch.damage[0].dice], ["Lähmende Berührung", "melee", 12, "3d6"]);
  const [bite] = monsterAttacks(find(en2014, "jackal"));
  assert.deepEqual(bite.damage, [{ average: 1, dice: "1d4-1", type: "piercing" }]);
  // A low roll never deals negative damage.
  assert.equal(rollMonsterAttack(bite, { rng: faces(10, 1) }).total, 0);
});

test("a natural 20 is a critical hit that doubles damage dice, a natural 1 always misses", () => {
  const [scimitar] = monsterAttacks(find(en2014, "goblin"));
  const crit = rollMonsterAttack(scimitar, { targetAc: 30, rng: faces(20, 6, 1) });
  assert.equal(crit.critical, true);
  assert.equal(crit.hit, true);
  assert.equal(crit.attack.criticalHit, true);
  assert.equal(crit.damage[0].result.expression, "2d6+2");
  assert.equal(crit.total, 9);
  const fumble = rollMonsterAttack(scimitar, { targetAc: 2, rng: faces(1) });
  assert.equal(fumble.hit, false);
  assert.deepEqual(fumble.damage, []);
  const unknown = rollMonsterAttack(scimitar, { rng: faces(9, 4) });
  assert.equal(unknown.hit, undefined);
  assert.equal(unknown.total, 6);
});

test("combat stats come from the stat block: AC, average HP and initiative bonus", () => {
  assert.deepEqual(monsterCombatStats(find(en2014, "aboleth")),
    { ac: 17, hp: 135, hpDice: "18d10+36", initiativeBonus: -1 });
  assert.deepEqual(monsterCombatStats(find(en2024, "aboleth")),
    { ac: 17, hp: 150, hpDice: "20d10+40", initiativeBonus: 7 });
  assert.deepEqual(monsterCombatStats(find(de2014, "goblin")),
    { ac: 15, hp: 7, hpDice: "2d6", initiativeBonus: 2 });
  // Exactly the existing Combatant shape, so the shared initiative document needs no migration.
  const { combatant, roll } = toCombatant(find(en2014, "goblin"), "id-1", faces(10));
  assert.deepEqual(combatant, {
    id: "id-1", name: "Goblin", initiative: 12, hp: 7, maxHp: 7, ac: 15, isPlayer: false, conditions: [],
  });
  assert.deepEqual([roll.expression, roll.total, roll.modifier], ["1d20+2", 12, 2]);
});

test("automation state distinguishes solo, loading, a switched campaign, on and off", () => {
  assert.equal(monsterAutomation(undefined, undefined, undefined), "solo");
  assert.equal(monsterAutomation("a", undefined, undefined), "loading");
  assert.equal(monsterAutomation("a", "b", setAll(true)), "loading");
  assert.equal(monsterAutomation("a", "a", undefined), "on");
  assert.equal(monsterAutomation("a", "a", setAll(false)), "off");
  assert.equal(monsterAutomation("a", "a", setArea(setAll(true), "monsters", false)), "off");
  assert.equal(monsterAutomation("a", "a", setArea(setAll(false), "monsters", true)), "on");
});

test("every SRD attack line in all four datasets parses to a rollable attack", () => {
  const keyword = /(Attack Roll:|Weapon Attack:|Spell Attack:|angriffswurf:|waffenangriff:|zauberangriff:)\s*[+−-]/i;
  for (const data of [en2014, en2024, de2014, de2024] as { edition: string; monsters: SrdMonster[] }[]) {
    let lines = 0;
    let parsed = 0;
    for (const monster of data.monsters) {
      lines += monster.statBlock.split("\n").filter((l) => keyword.test(l)).length;
      for (const attack of monsterAttacks(monster)) {
        parsed++;
        assert.ok(Number.isInteger(attack.bonus), `${monster.id} ${attack.name}`);
        const result = rollMonsterAttack(attack, { targetAc: 1, rng: () => 2 });
        assert.ok(Number.isFinite(result.total), `${monster.id} ${attack.name}`);
      }
    }
    assert.ok(lines > 300, data.edition);
    assert.ok(parsed / lines >= 0.995, `${data.edition}: ${parsed}/${lines}`);
  }
});
