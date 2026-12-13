import test from "node:test";
import assert from "node:assert/strict";
import { getRules, loadRules } from "../src/rules/index.ts";
import { classAdvance } from "../src/lib/classAdvance.ts";
import type { Character } from "../src/lib/types.ts";

const old = await loadRules("5e-2014");
const revised = getRules("5e-2024");
const policy = { multiclass: true };
const hero: Character = {
  ownerId: "test", name: "Example", className: "Fighter", level: 3, subclass: "Champion",
  species: "Human", background: "Soldier", abilities: { str: 14, dex: 13, con: 11, int: 14, wis: 13, cha: 13 },
  skillProficiencies: ["Athletics", "Acrobatics"], savingThrows: ["str", "con"],
  spells: [], features: ["Defense (Fighting Style)"], weaponMasteries: ["dagger", "club", "shortbow"],
  equipment: ["Shield"], maxHp: 22, currentHp: 19, tempHp: 0, speed: 30, ac: 12, notes: "", pendingLevelUp: true,
};

test("a first Wizard step starts empty; only the secondary path receives the new book", () => {
  for (const rules of [old, revised]) {
    const start = classAdvance(rules, hero, "Wizard", policy);
    assert.equal(start.current.level, 0);
    assert.deepEqual(start.current.features, []);
    assert.deepEqual(start.current.spells, []);
    assert.equal(start.current.subclass, undefined);
    assert.equal(start.current.weaponMasteries, undefined);
    assert.equal(start.step.spellbookAdditions, 6);
    assert.equal(start.step.asi, false);
    const book = rules.classSpells("Wizard", 1).slice(0, 6).map(s => s.name);
    const patch = start.finish({ level: 1, spells: book, preparedSpells: book.slice(0, 3), maxHp: 26, currentHp: 23,
      pendingLevelUp: false, savingThrows: ["int", "wis"], equipment: [], skillProficiencies: [] }, {});
    assert.deepEqual(patch, { level: 4, maxHp: 26, currentHp: 23, pendingLevelUp: false, progression: {
      order: ["Fighter", "Wizard"], last: "Wizard", levels: { Fighter: 3, Wizard: 1 },
      secondary: { Wizard: { features: [], spells: book, preparedSpells: book.slice(0, 3) } },
    } });
    const hero4 = { ...hero, ...patch };
    const again = classAdvance(rules, hero4, "Wizard", policy);
    assert.equal(again.current.level, 1);
    assert.equal(again.step.spellbookAdditions, 2);
    assert.deepEqual(again.current.spells, book);
    const fighter = classAdvance(rules, hero4, "Fighter", policy);
    assert.equal(fighter.current.level, 3);
    assert.equal(fighter.step.asi, true);
    assert.equal(fighter.step.hpGain("Human", 13), 11);
    const abilities = { ...hero.abilities, con: 13 };
    const advanced = fighter.finish({ level: 4, abilities }, {});
    assert.equal(advanced.level, 5);
    assert.deepEqual(advanced.abilities, abilities);
    assert.deepEqual(advanced.progression?.levels, { Fighter: 4, Wizard: 1 });
    assert.deepEqual(advanced.progression?.secondary, patch.progression!.secondary);
    assert.deepEqual(hero4.features, hero.features);
  }
});

test("entry training, expertise, mastery and later features stay on the selected path", () => {
  const rogue = classAdvance(revised, hero, "Rogue", policy);
  assert.equal(rogue.trainingDone({ skill: "Athletics" }), false);
  assert.equal(rogue.trainingDone({ skill: "Nature" }), false);
  assert.throws(() => rogue.finish({ level: 1 }, {}));
  const picks = { expertise: ["Stealth", "Acrobatics"], weaponMasteries: ["rapier", "shortsword"] };
  const entry = rogue.finish({ level: 1, ...picks }, { skill: "Stealth" });
  assert.equal(entry.skillProficiencies, undefined);
  assert.deepEqual(entry.progression?.secondary.Rogue, { ...picks, features: [], spells: [], skill: "Stealth" });
  const bard = classAdvance(revised, { ...hero, ...entry }, "Bard", policy);
  assert.ok(bard.skills.includes("Stealth"));
  assert.ok(!bard.skillOptions.includes("Stealth"));
  assert.deepEqual(bard.expertise, picks.expertise);
  assert.throws(() => bard.finish({ level: 1 }, { skill: "Arcana" }));
  const next = bard.finish({ level: 1 }, { skill: "Arcana", instrument: "Lute" });
  assert.deepEqual(next.progression?.secondary.Bard, { spells: [], features: [], skill: "Arcana", instrument: "Lute" });
  const again = classAdvance(revised, { ...hero, ...next }, "Rogue", policy);
  const updated = again.finish({ level: 2, features: ["Example (Feat)"] }, {});
  assert.deepEqual(updated.progression?.secondary.Rogue, { ...picks, spells: [], skill: "Stealth", features: ["Example (Feat)"] });
  assert.deepEqual(updated.progression?.secondary.Bard, next.progression?.secondary.Bard);
  assert.equal(updated.level, 6);
  assert.equal(updated.features, undefined);
});

test("policy and unsupported subclasses fail closed without migrating single-class sheets", () => {
  const plain = classAdvance(revised, hero, "Fighter", policy);
  assert.deepEqual(plain.finish({ level: 4 }, {}), { level: 4 });
  assert.throws(() => classAdvance(revised, hero, "Wizard", { multiclass: false }));
  assert.throws(() => classAdvance(revised, hero, "Wizard", { ...policy, allowedClasses: ["Fighter"] }));
  assert.throws(() => classAdvance(revised, { ...hero, subclass: "Private" }, "Wizard", policy));
  const entry = classAdvance(revised, hero, "Cleric", policy).finish({ level: 1 }, {});
  const mixed = { ...hero, ...entry };
  assert.throws(() => classAdvance(revised, mixed, "Fighter", { multiclass: false }));
  assert.throws(() => classAdvance(revised, mixed, "Cleric", policy).finish({ level: 5 }, {}));
  assert.throws(() => classAdvance(revised, { ...mixed, level: 9 }, "Wizard", policy));
});

test("secondary ASI updates global abilities without replacing the starter's subclass or feats", () => {
  const root = { ...hero, level: 6, progression: {
    order: ["Fighter", "Wizard"], last: "Wizard", levels: { Fighter: 3, Wizard: 3 },
    secondary: { Wizard: { features: ["Example (Feat)"], spells: ["Light", "Shield"], subclass: "Evoker",
      expertise: ["Arcana"], preparedSpells: ["Shield"], savantSpells: { first: "Burning Hands", second: "Magic Missile" } } },
  } };
  const wizard = classAdvance(revised, root, "Wizard", policy);
  assert.equal(wizard.current.level, 3);
  assert.equal(wizard.current.subclass, "Evoker");
  assert.deepEqual(wizard.features, ["Defense (Fighting Style)", "Example (Feat)"]);
  assert.equal(wizard.step.asi, true);
  const abilities = { ...hero.abilities, con: 13 };
  const gain = wizard.step.hpGain("Human", abilities.con, "Evoker");
  assert.equal(gain, 11);
  const result = wizard.finish({ level: 4, abilities, maxHp: root.maxHp + gain, spells: ["Light", "Shield", "Web", "Shatter"] }, {});
  assert.equal(result.level, 7);
  assert.deepEqual(result.abilities, abilities);
  assert.equal(result.subclass, undefined);
  assert.equal(result.spells, undefined);
  assert.deepEqual(result.progression?.secondary.Wizard, { ...root.progression.secondary.Wizard, spells: ["Light", "Shield", "Web", "Shatter"] });
  assert.equal(root.progression.levels.Wizard, 3);
});

test("both Magic Initiate swaps stay on the character during multiclass entry", () => {
  const magicInitiate = { ability: "cha", cantrip1: "Guidance", cantrip2: "Light", spell: "Bless" } as const;
  const origin = { feat: "Magic Initiate", list: "Druid",
    picks: { ability: "wis", cantrip1: "Druidcraft", cantrip2: "Guidance", spell: "Goodberry" } } as const;
  const step = classAdvance(revised, { ...hero, background: "Acolyte", humanOriginFeat: origin, magicInitiate }, "Monk", policy);
  const changes = { magicInitiate: { ...magicInitiate, spell: "Healing Word" },
    humanOriginFeat: { ...origin, picks: { ...origin.picks, spell: "Entangle" } } };
  const patch = step.finish({ level: 1, ...changes }, {});
  assert.equal(patch.level, 4);
  assert.deepEqual(patch.humanOriginFeat, changes.humanOriginFeat);
  assert.deepEqual(patch.magicInitiate, changes.magicInitiate);
  assert.deepEqual(patch.progression?.secondary.Monk, { features: [], spells: [] });
});
