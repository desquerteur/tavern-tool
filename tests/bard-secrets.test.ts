import { test } from "node:test";
import assert from "node:assert/strict";
import { rules2014 as old } from "../src/rules/2014";
import { rules2024 as revised } from "../src/rules/2024";
import { bardSecrets, checkBardAdvance, secretGain } from "../src/rules/bardSecrets";
import { pendingEditFields } from "../src/lib/pendingEdits";
import type { Character, Abilities } from "../src/lib/types";
import type { RulesEngine } from "../src/rules/types";

const stats = { cha: 18 } as Abilities;
const options = (rules: RulesEngine, level: number, spells: string[] = []) =>
  bardSecrets(rules, "Bard", level, stats, spells, n => rules.getSpell(n)?.level ?? 1)!;
const bard = (level: number, spells: string[]) => ({ className: "Bard", level, spells, features: [], abilities: stats } as Character);
const cantrips = ["Mage Hand", "Light", "Minor Illusion", "Vicious Mockery"];
test("2014 unlocks two choices at each milestone, 2024 only the prepared increase", () => {
  const levels = [9,10,11,12,13,14,15,16,17,18,19,20];
  assert.deepEqual(levels.map(n => secretGain(old, n, stats)), [0,2,0,0,0,2,0,0,0,2,0,0]);
  assert.deepEqual(levels.map(n => secretGain(revised, n, stats)), [0,1,1,0,1,0,1,0,1,1,1,1]);
  assert.equal(options(old, 9), undefined);
  assert.equal(bardSecrets(old, "Wizard", 10, stats, [], () => 1), undefined);
});
test("2014 secret cantrips consume known spells, never ordinary cantrip places", () => {
  const picks = options(old, 10, ["Eldritch Blast", "Sacred Flame", ...cantrips]);
  assert.equal(picks.cantrips, 4);
  assert.equal(picks.known, 2);
  assert.equal(picks.used, 2);
  assert(!picks.allows("Fireball", 3));
  assert(picks.allows("Sleep", 1));
  assert.equal(options(old, 10, [...cantrips, "Message"]).known, 1);
  assert.equal(options(old, 10, ["Eldritch Blast"]).cantrips, 0);
});
test("historical grade ceilings cannot be spent retroactively", () => {
  for (const [level, cap] of [[10,5],[14,7],[18,9]]) {
    const pool = options(old, level).pool;
    const high = pool.filter(s => !s.classes.includes("Bard") && s.level === cap).map(s => s.name);
    assert(high.length >= 3);
    assert(!options(old, level, high.slice(0, 2)).problem);
    assert(options(old, level, high.slice(0, 3)).problem);
    assert(pool.every(s => s.level <= cap));
  }
  assert(options(old, 13, ["Disintegrate"]).problem);
});
test("revised lists exclude foreign cantrips and non-eligible casters", () => {
  const picks = options(revised, 10);
  for (const n of ["Bless","Fireball","Goodberry","Light"]) assert(picks.pool.some(s => s.name === n), n);
  for (const n of ["Eldritch Blast","Find Steed","Sacred Flame"]) assert(options(revised, 10, [n]).problem, n);
  assert(!options(revised, 10, ["Bless","Fireball"]).problem);
  assert(options(revised, 10, ["Bless","Fireball","Goodberry"]).problem);
  assert(options(revised, 10, ["Light","Light"]).problem);
});
test("2014 swaps cannot reassign old secret capacity", () => {
  const before = bard(10, [...cantrips, "Bane"]);
  assert.throws(() => checkBardAdvance(old, before, { level: 11, spells: [...cantrips, "Fireball"] }));
  checkBardAdvance(old, before, { level: 11, spells: [...cantrips, "Sleep"] });
  for (const n of [10,14,18]) checkBardAdvance(old, bard(n - 1, []), { level: n, spells: ["Fireball", "Eldritch Blast"] });
});
test("2024 exchanges on a plateau: one cantrip and one prepared spell, independently of Lore", () => {
  const before = { ...bard(11, ["Light", "Sleep"]), loreSpells: ["Guidance","Magic Missile"] as [string,string] };
  checkBardAdvance(revised, before, { level: 12, spells: ["Mage Hand", "Fireball"] });
  for (const spells of [["Mage Hand","Fireball","Bless"],["Light","Magic Missile"],["Sacred Flame","Bless"]]) {
    assert.throws(() => checkBardAdvance(revised, before, { level: 12, spells }));
  }
});
test("secondary Bard advancement uses its own list and slot ceiling", () => {
  const sheet = (n: number, spells: string[]) => ({ className: "Wizard", spells: ["Fireball"], level: n + 4, abilities: stats,
    progression: { order: ["Wizard","Bard"], levels: { Wizard: 4, Bard: n }, last: "Bard",
      secondary: { Bard: { features: [], spells } } } } as Character);
  checkBardAdvance(revised, sheet(9, []), sheet(10, ["Fireball"]));
  assert.throws(() => checkBardAdvance(revised, sheet(9, []), sheet(10, ["Disintegrate"])));
});
test("DM review rechecks high-level list changes", () => {
  const request = { by: "test", at: 1, changes: { spells: ["Eldritch Blast"] } };
  const current = { ...bard(10, ["Light"]), pendingEdit: request };
  assert.throws(() => pendingEditFields(current, request, "test", revised));
  assert.doesNotThrow(() => pendingEditFields(current, request, "test", old));
});
test("2014 ordinary spells use current slots between milestones", () => {
  for (const n of [11,13,15,17]) {
    const max = Math.max(...old.spellSlots("Bard", n).map(row => row.spellLevel));
    const spell = old.classSpells("Bard", max)[0];
    assert(spell);
    const picks = options(old, n);
    assert(picks.allows(spell.name, max));
    assert(!options(old, n, [spell.name]).problem);
    assert(!picks.pool.some(s => s.level === max && !s.classes.includes("Bard")));
  }
});
test("custom cantrip in a complete list does not block advancement or review", () => {
  const known = revised.classSpells("Bard").filter(s => s.level > 0 && s.level <= 4).slice(0, 15).map(s => s.name);
  const before = bard(9, ["Custom Cantrip", ...cantrips.slice(0, 2), ...known.slice(0, 14)]);
  const spells = ["Custom Cantrip", ...cantrips.slice(0, 3), ...known];
  checkBardAdvance(revised, before, { level: 10, spells });
  const request = { by: "test", at: 1, changes: { spells, level: 10 } };
  pendingEditFields({ ...before, pendingEdit: request }, request, "test", revised);
  assert.throws(() => checkBardAdvance(revised, before, { level: 10, spells: [...spells, "Fireball"] }));
});
