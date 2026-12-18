import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  DAMAGE_SPELLS, damageSpell, damageAutomation, cantripDice, damageDice, castDamageSpell, finalDamage,
  isCritical, damagedHp, diceText, type Rng,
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
