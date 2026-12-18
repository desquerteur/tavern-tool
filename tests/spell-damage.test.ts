import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  DAMAGE_SPELLS, damageSpell, damageAutomation, cantripDice, damageDice, castDamageSpell, finalDamage,
  isCritical, damagedHp, diceText, attackSituation, attackRollResult, damageRollResult, settleApply, type Rng,
} from "../src/lib/spellDamage.ts";
import { setAll, setArea } from "../src/lib/automation.ts";

/** Deterministic dice: a d20 always shows `d20`, every damage die shows `dmg`. */
const fixed = (d20: number, dmg: number): Rng => (sides) => (sides === 20 ? d20 : dmg);
const load = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8")) as
  { name: string; level: number; description: string; higherLevels?: string; save?: string; attack?: string }[];
const SRD = { "5e-2014": load("../src/data/srd51/spells.json"), "5e-2024": load("../src/data/spells.json") } as const;

test("every supported spell matches the repository's open SRD text", () => {
  for (const ruleset of ["5e-2014", "5e-2024"] as const) {
    assert.equal(DAMAGE_SPELLS[ruleset].length, 7);
    for (const s of DAMAGE_SPELLS[ruleset]) {
      const src = SRD[ruleset].find(x => x.name === s.name);
      assert.ok(src, `${ruleset} ${s.name}`);
      assert.equal(src.level, s.level, s.name);
      const text = src.description.toLowerCase();
      assert.ok(text.includes(`${s.dice}d${s.sides} ${s.type}`), `${ruleset} ${s.name} damage`);
      if (s.form === "attack") assert.ok(text.includes(`${s.range} spell attack`), `${ruleset} ${s.name} attack`);
      else assert.ok(text.includes(`${s.save!.toLowerCase()} saving throw`), `${ruleset} ${s.name} save`);
      if (s.onSave === "half") assert.ok(text.includes("half as much"), s.name);
      const more = (src.higherLevels ?? "").toLowerCase();
      if (s.level === 0) assert.ok(more.includes(`(4d${s.sides})`), `${s.name} cantrip scaling`);
      else assert.ok(more.includes(`increases by ${s.perSlot}d${s.sides} for each`), `${s.name} slot scaling`);
    }
  }
  // Edition differences are real, not copied across.
  assert.equal(damageSpell("5e-2014", "Inflict Wounds")!.form, "attack");
  assert.equal(damageSpell("5e-2024", "Inflict Wounds")!.form, "save");
  assert.equal(damageSpell("5e-2014", "Chill Touch")!.sides, 8);
  assert.equal(damageSpell("5e-2024", "Chill Touch")!.sides, 10);
});

test("campaign policy: solo is on, loading or switching is never on, the DM's choice wins", () => {
  assert.equal(damageAutomation(undefined, undefined, undefined), "on");
  assert.equal(damageAutomation(null, "a", setAll(false)), "on");
  assert.equal(damageAutomation("a", undefined, undefined), "loading");
  assert.equal(damageAutomation("a", "b", setAll(true)), "loading");
  assert.equal(damageAutomation("a", "a", undefined), "on"); // legacy campaign: default maximum
  assert.equal(damageAutomation("a", "a", setAll(false)), "off");
  assert.equal(damageAutomation("a", "a", setArea(setAll(true), "damage", false)), "off");
  assert.equal(damageAutomation("a", "a", setArea(setAll(false), "damage", true)), "on");
});

test("explicit slot and caster level drive scaling; invalid choices are rejected", () => {
  assert.deepEqual([1, 4, 5, 10, 11, 16, 17, 20].map(cantripDice), [1, 1, 2, 2, 3, 3, 4, 4]);
  const bolt = damageSpell("5e-2024", "Guiding Bolt")!;
  const fire = damageSpell("5e-2024", "Fire Bolt")!;
  assert.equal(damageDice(bolt, { slotLevel: 1 }), 4);
  assert.equal(damageDice(bolt, { slotLevel: 3 }), 6);
  assert.equal(damageDice(fire, { casterLevel: 11, slotLevel: 9 }), 3);
  assert.throws(() => damageDice(bolt, {}), /slot-level/);
  assert.throws(() => damageDice(bolt, { slotLevel: 0 }), /slot-level/);
  assert.throws(() => damageDice(bolt, { slotLevel: 10 }), /slot-level/);
  assert.throws(() => damageDice(fire, {}), /caster-level/);
  assert.throws(() => damageDice(fire, { casterLevel: 2.5 }), /caster-level/);
});

test("attack spells: AC decides, natural 20 crits with doubled dice, natural 1 misses, no AC leaves it to the DM", () => {
  const bolt = damageSpell("5e-2014", "Guiding Bolt")!;
  const hit = castDamageSpell({ spell: bolt, slotLevel: 2, attackBonus: 5, targetAc: 15 }, fixed(10, 3));
  assert.equal(hit.rolledOutcome, "hit");
  assert.equal(hit.attack!.total, 15);
  assert.equal(hit.damage.values.length, 5);
  assert.equal(finalDamage(hit, "hit"), 15);
  assert.equal(finalDamage(hit, "miss"), 0); // DM override, e.g. Shield
  assert.equal(diceText(hit), "5d6");

  const miss = castDamageSpell({ spell: bolt, slotLevel: 1, attackBonus: 5, targetAc: 16 }, fixed(10, 3));
  assert.equal(miss.rolledOutcome, "miss");

  const crit = castDamageSpell({ spell: bolt, slotLevel: 1, attackBonus: 0, targetAc: 30 }, fixed(20, 2));
  assert.equal(crit.rolledOutcome, "hit");
  assert.equal(crit.damage.values.length, 8);
  assert.equal(isCritical(crit, "hit"), true);
  assert.equal(isCritical(crit, "miss"), false);
  assert.equal(finalDamage(crit, "hit"), 16);

  const fumble = castDamageSpell({ spell: bolt, slotLevel: 1, attackBonus: 20, targetAc: 5 }, fixed(1, 2));
  assert.equal(fumble.rolledOutcome, "miss");

  const blind = castDamageSpell({ spell: bolt, slotLevel: 1, attackBonus: 5 }, fixed(12, 2));
  assert.equal(blind.rolledOutcome, undefined);
  assert.equal(blind.attack!.ac, undefined);
  assert.throws(() => castDamageSpell({ spell: bolt, slotLevel: 1 }, fixed(12, 2)), /attack-bonus/);
  assert.throws(() => finalDamage(blind, "fail"), /outcome/);
});

test("save spells: no damage or half on success, a rolled save has no natural 20 rule, no bonus means DM decides", () => {
  const flame = damageSpell("5e-2024", "Sacred Flame")!;
  const wounds = damageSpell("5e-2024", "Inflict Wounds")!;
  const failed = castDamageSpell({ spell: flame, casterLevel: 5, saveDc: 13, saveBonus: 2 }, fixed(10, 7));
  assert.equal(failed.rolledOutcome, "fail");
  assert.equal(failed.save!.total, 12);
  assert.equal(finalDamage(failed, "fail"), 14);
  assert.equal(finalDamage(failed, "success"), 0);

  const saved = castDamageSpell({ spell: wounds, slotLevel: 2, saveDc: 13, saveBonus: 3 }, fixed(10, 5));
  assert.equal(saved.rolledOutcome, "success");
  assert.equal(saved.damage.total, 15);
  assert.equal(finalDamage(saved, "success"), 7); // half, rounded down
  assert.equal(finalDamage(saved, "success", "resistant"), 3); // rounded down again

  const nat1 = castDamageSpell({ spell: flame, casterLevel: 1, saveDc: 5, saveBonus: 10 }, fixed(1, 4));
  assert.equal(nat1.rolledOutcome, "success");

  const manual = castDamageSpell({ spell: flame, casterLevel: 1, saveDc: 13 }, fixed(20, 4));
  assert.equal(manual.save, undefined);
  assert.equal(manual.rolledOutcome, undefined);
  assert.throws(() => finalDamage(manual, "hit"), /outcome/);
  assert.throws(() => castDamageSpell({ spell: flame, casterLevel: 1 }, fixed(20, 4)), /save-dc/);
});

test("explicit damage modifiers and HP application stay simple and visible", () => {
  const fire = damageSpell("5e-2024", "Fire Bolt")!;
  const r = castDamageSpell({ spell: fire, casterLevel: 1, attackBonus: 5, targetAc: 10 }, fixed(15, 7));
  assert.equal(finalDamage(r, "hit", "resistant"), 3);
  assert.equal(finalDamage(r, "hit", "vulnerable"), 14);
  assert.equal(finalDamage(r, "hit", "immune"), 0);
  assert.equal(damagedHp(10, 7), 3);
  assert.equal(damagedHp(5, 7), 0);
  assert.equal(damagedHp(undefined, 7), undefined);
  assert.throws(() => damagedHp(10, -1), /amount/);
});

/** Deterministic dice: d20s come from the queue in order, every damage die shows `dmg`. */
const queue = (d20s: number[], dmg: number): Rng => (sides) => {
  if (sides !== 20) return dmg;
  const v = d20s.shift();
  if (v === undefined) throw new Error("unexpected d20");
  return v;
};

test("attack mode: advantage keeps the higher d20, disadvantage the lower, normal rolls one", () => {
  const fire = damageSpell("5e-2024", "Fire Bolt")!;
  const base = { spell: fire, casterLevel: 1, attackBonus: 5, targetAc: 15 };
  const adv = castDamageSpell({ ...base, mode: "advantage" }, queue([4, 17], 3));
  assert.deepEqual(adv.attack!.rolls, [4, 17]);
  assert.equal(adv.attack!.mode, "advantage");
  assert.equal(adv.attack!.value, 17);
  assert.equal(adv.rolledOutcome, "hit");
  const dis = castDamageSpell({ ...base, mode: "disadvantage" }, queue([17, 4], 3));
  assert.equal(dis.attack!.value, 4);
  assert.equal(dis.rolledOutcome, "miss");
  // A natural 20 counts only on the kept die.
  const advCrit = castDamageSpell({ ...base, mode: "advantage" }, queue([20, 3], 3));
  assert.equal(advCrit.attack!.critical, true);
  assert.equal(advCrit.damage.values.length, 2);
  const disNo = castDamageSpell({ ...base, mode: "disadvantage" }, queue([20, 3], 3));
  assert.equal(disNo.attack!.critical, false);
  assert.equal(disNo.attack!.value, 3);
  const normal = castDamageSpell(base, queue([12], 3));
  assert.deepEqual(normal.attack!.rolls, [12]);
  assert.equal(normal.attack!.mode, "normal");
});

test("explicit crit on hit (Paralyzed/Unconscious within 5 ft) doubles the dice; a natural 1 still misses", () => {
  const grasp = damageSpell("5e-2014", "Shocking Grasp")!;
  const r = castDamageSpell({ spell: grasp, casterLevel: 5, attackBonus: 5, targetAc: 12, critOnHit: true }, queue([10], 4));
  assert.equal(r.attack!.critical, true);
  assert.equal(r.attack!.autoCrit, true);
  assert.equal(r.damage.values.length, 4);
  assert.equal(diceText(r), "4d8");
  assert.equal(isCritical(r, "hit"), true);
  assert.equal(isCritical(r, "miss"), false);
  assert.equal(finalDamage(r, "hit"), 16);
  const nat1 = castDamageSpell({ spell: grasp, casterLevel: 1, attackBonus: 5, targetAc: 2, critOnHit: true }, queue([1], 4));
  assert.equal(nat1.rolledOutcome, "miss");
  // Without the explicit choice nothing is assumed.
  const plain = castDamageSpell({ spell: grasp, casterLevel: 5, attackBonus: 5, targetAc: 12 }, queue([10], 4));
  assert.equal(plain.attack!.critical, false);
  assert.equal(plain.attack!.autoCrit, false);
  assert.equal(plain.damage.values.length, 2);
});

test("condition situation: advantage, explicit 5 ft crit, Prone by distance, Petrified resistance", () => {
  const atk = { form: "attack" as const, enabled: true };
  const para = attackSituation({ ...atk, ruleset: "5e-2024", target: ["Paralyzed"], distance: "unknown" });
  assert.equal(para.mode, "advantage");
  assert.equal(para.critOnHit, false); // range is never assumed
  assert.equal(para.distanceMatters, true);
  assert.equal(para.modifier, "none");
  assert.equal(attackSituation({ ...atk, ruleset: "5e-2024", target: ["Paralyzed"], distance: "within5" }).critOnHit, true);
  assert.equal(attackSituation({ ...atk, ruleset: "5e-2024", target: ["Paralyzed"], distance: "beyond5" }).critOnHit, false);

  // SRD 5.2.1 Unconscious includes Prone: farther than 5 ft, Advantage and Disadvantage cancel.
  const far = attackSituation({ ...atk, ruleset: "5e-2024", target: ["Unconscious"], distance: "beyond5" });
  assert.equal(far.mode, "normal");
  assert.equal(far.critOnHit, false);
  const near = attackSituation({ ...atk, ruleset: "5e-2024", target: ["Unconscious"], distance: "within5" });
  assert.equal(near.mode, "advantage");
  assert.equal(near.critOnHit, true);
  const open = attackSituation({ ...atk, ruleset: "5e-2024", target: ["Unconscious"], distance: "unknown" });
  assert.equal(open.mode, "advantage");
  assert.ok(open.reasons.some(x => x.kind === "proneDistance"));
  // SRD 5.1 tracks Prone as its own chip.
  assert.equal(attackSituation({ ...atk, ruleset: "5e-2014", target: ["Unconscious"], distance: "beyond5" }).mode, "advantage");
  assert.equal(attackSituation({ ...atk, ruleset: "5e-2014", target: ["Unconscious", "Prone"], distance: "beyond5" }).mode, "normal");
  assert.equal(attackSituation({ ...atk, ruleset: "5e-2014", target: ["Prone"], distance: "within5" }).mode, "advantage");
  assert.equal(attackSituation({ ...atk, ruleset: "5e-2014", target: ["Prone"], distance: "unknown" }).mode, "normal");

  const stone = attackSituation({ ...atk, ruleset: "5e-2014", target: ["Petrified"], distance: "unknown" });
  assert.equal(stone.mode, "advantage");
  assert.equal(stone.modifier, "resistant");
  assert.equal(stone.distanceMatters, false);
  for (const c of ["Blinded", "Restrained", "Stunned"]) {
    assert.equal(attackSituation({ ...atk, ruleset: "5e-2024", target: [c], distance: "unknown" }).mode, "advantage", c);
  }
  // The caster's own unconditional Disadvantage cancels it.
  assert.equal(attackSituation({ ...atk, ruleset: "5e-2024", target: ["Stunned"], caster: ["Poisoned"], distance: "unknown" }).mode, "normal");
  assert.equal(attackSituation({ ...atk, ruleset: "5e-2024", target: [], caster: ["Restrained"], distance: "unknown" }).mode, "disadvantage");
  assert.equal(attackSituation({ ...atk, ruleset: "5e-2024", target: ["Charmed"], distance: "unknown" }).mode, "normal");

  // Condition automation off: nothing is preselected, not even with an explicit distance.
  const off = attackSituation({ form: "attack", enabled: false, ruleset: "5e-2024", target: ["Paralyzed", "Petrified"], distance: "within5" });
  assert.deepEqual([off.mode, off.critOnHit, off.modifier, off.distanceMatters, off.autoFailSave], ["normal", false, "none", false, false]);
  assert.deepEqual(off.reasons, []);
});

test("save spells: resistance and automatic Dexterity save failure, no attack mode", () => {
  const flame = attackSituation({ form: "save", save: "Dexterity", enabled: true, ruleset: "5e-2014", target: ["Petrified"], distance: "within5" });
  assert.deepEqual([flame.mode, flame.critOnHit, flame.modifier, flame.autoFailSave, flame.distanceMatters], ["normal", false, "resistant", true, false]);
  const con = attackSituation({ form: "save", save: "Constitution", enabled: true, ruleset: "5e-2024", target: ["Paralyzed"], distance: "unknown" });
  assert.equal(con.autoFailSave, false);
  assert.equal(attackSituation({ form: "save", save: "Dexterity", enabled: false, ruleset: "5e-2024", target: ["Stunned"], distance: "unknown" }).autoFailSave, false);

  const spell = damageSpell("5e-2024", "Sacred Flame")!;
  const r = castDamageSpell({ spell, casterLevel: 1, saveDc: 13, saveBonus: 9, autoFailSave: true }, queue([], 6));
  assert.equal(r.save, undefined);
  assert.equal(r.autoFailSave, true);
  assert.equal(r.rolledOutcome, "fail");
  assert.equal(finalDamage(r, "fail"), 6);
  assert.equal(finalDamage(r, "success"), 0); // DM override stays possible
});

test("emitted rolls show both d20s with kept flags and every damage die", () => {
  const fire = damageSpell("5e-2024", "Fire Bolt")!;
  const adv = castDamageSpell({ spell: fire, casterLevel: 1, attackBonus: 5, targetAc: 15, mode: "advantage" }, queue([4, 17], 3));
  const a = attackRollResult(adv)!;
  assert.equal(a.expression, "1d20+5");
  assert.equal(a.mode, "adv");
  assert.deepEqual(a.rolls, [{ sides: 20, value: 4, kept: false }, { sides: 20, value: 17, kept: true }]);
  assert.equal(a.total, 22);
  assert.equal(a.modifier, 5);
  assert.equal(a.nat20, false);
  assert.equal(a.criticalHit, undefined);

  const dis = castDamageSpell({ spell: fire, casterLevel: 1, attackBonus: -1, targetAc: 15, mode: "disadvantage" }, queue([20, 1], 3));
  const d = attackRollResult(dis)!;
  assert.equal(d.expression, "1d20-1");
  assert.equal(d.mode, "dis");
  assert.deepEqual(d.rolls.map(x => x.kept), [false, true]);
  assert.equal(d.nat1, true);
  assert.equal(d.nat20, false);

  const grasp = damageSpell("5e-2024", "Shocking Grasp")!;
  const crit = castDamageSpell({ spell: grasp, casterLevel: 1, attackBonus: 0, targetAc: 5, critOnHit: true }, queue([9], 2));
  assert.equal(attackRollResult(crit)!.criticalHit, true);
  const dmg = damageRollResult(crit);
  assert.equal(dmg.expression, "2d8");
  assert.equal(dmg.total, 4);
  assert.deepEqual(dmg.rolls, [{ sides: 8, value: 2, kept: true }, { sides: 8, value: 2, kept: true }]);
  // A condition crit with an unknown AC is only marked once the DM resolves the hit.
  const unknown = castDamageSpell({ spell: grasp, casterLevel: 1, attackBonus: 0, critOnHit: true }, queue([9], 2));
  assert.equal(attackRollResult(unknown)!.criticalHit, undefined);
  assert.equal(attackRollResult(castDamageSpell({ spell: damageSpell("5e-2024", "Sacred Flame")!, casterLevel: 1, saveDc: 13 }, queue([], 2))), undefined);
});

test("apply callback: void or true counts as applied; false, a rejection or a throw allow a retry", async () => {
  assert.equal(await settleApply(() => undefined), true);
  assert.equal(await settleApply(() => Promise.resolve(true)), true);
  assert.equal(await settleApply(() => Promise.resolve(false)), false);
  assert.equal(await settleApply(() => Promise.reject(new Error("x"))), false);
  assert.equal(await settleApply(() => { throw new Error("sync"); }), false);
});
