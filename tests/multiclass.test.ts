import test from "node:test";
import assert from "node:assert/strict";
import { localeStore } from "../src/i18n/locale.ts";
import { getRules, loadRules } from "../src/rules/index.ts";
import { advanceClass, classCasting, classLevels, nextProgression, projectClass, entryTraining, hitDicePools, spellPools, totalLevel } from "../src/rules/multiclass.ts";

const old = await loadRules("5e-2014");
const revised = getRules("5e-2024");
const ability = { str: 13, dex: 13, con: 10, int: 13, wis: 13, cha: 13 };
const allowed = { multiclass: true };
const t = (className: string, level = 1) => ({ className, level });

test("legacy single class is derived without writes; invalid tracks fail closed", () => {
  const c = Object.freeze(t("Fighter", 5));
  assert.deepEqual(classLevels(c), [c]);
  for (const classes of [[], [t("Wizard", 5)], [t("Fighter", 4)], [t("Fighter"), t("Fighter", 4)],
    [t("Fighter", 4), t("constructor")], [t("Fighter", 5), t("Bard", 0)], [t("Fighter", 2.5), t("Bard", 2.5)]]) {
    assert.throws(() => classLevels({ ...c, progression: { order: classes.map(t => t.className), last: 'Fighter', levels: Object.fromEntries(classes.map(t => [t.className, t.level])), secondary: Object.fromEntries(classes.slice(1).map(t => [t.className, { features: [], spells: [] }])) } }));
  }
  assert.throws(() => totalLevel([t("Wizard", 20), t("Rogue")]));
  assert.throws(() => advanceClass([t("Wizard", 20)], "Rogue", ability, allowed));
});

test("prerequisites apply on entry to all held classes and target, not on normal advancement", ctx => {
  const tracks = [t("Fighter", 4), t("Monk", 2)];
  const low = { ...ability, wis: 12, cha: 12 };
  const previous = localeStore.get();
  ctx.after(() => localeStore.choose(previous));
  for (const locale of ["de", "en", "de"] as const) {
    localeStore.choose(locale);
    assert.throws(() => advanceClass(tracks, "Paladin", low, allowed),
      locale === "de" ? /Attributvoraussetzungen fehlen: Mönch, Paladin/ : /Ability score requirements not met: Monk, Paladin/);
  }
  assert.throws(() => advanceClass(tracks, "Wizard", ability, { multiclass: false }));
  assert.throws(() => advanceClass(tracks, "Wizard", ability, { ...allowed, allowedClasses: ["Fighter", "Wizard"] }));
  assert.throws(() => advanceClass(tracks, "Wizard", ability, { ...allowed, allowedClasses: ["Fighter", "Monk"] }));
  assert.throws(() => advanceClass(tracks, "constructor", ability, allowed));
  assert.deepEqual(advanceClass(tracks, "Monk", low, allowed), [t("Fighter", 4), t("Monk", 3)]);
  assert.deepEqual(advanceClass(tracks, "Wizard", { ...ability, str: 8 }, allowed), [...tracks, t("Wizard")]);
  assert.equal(totalLevel(tracks), 6);
});

test("one spellcasting class retains its own table even with Pact Magic", () => {
  for (const r of [old, revised]) {
    for (const c of r.classes) for (let level = 1; level <= 20; level++) {
      assert.deepEqual(spellPools(r, [t(c.name, level)]), r.spellSlots(c.name, level));
    }
  }
  const tracks = [t("Paladin", 3), t("Warlock", 5), t("Ranger")];
  assert.deepEqual(spellPools(old, tracks), [...old.spellSlots("Paladin", 3), ...old.spellSlots("Warlock", 5)]);
  assert.deepEqual(spellPools(revised, [t("Fighter"), t("Warlock", 2)]), revised.spellSlots("Warlock", 2));
});

test("odd half-caster levels round by edition; shared slots do not expand either spell list", () => {
  const tracks = [t("Ranger", 3), t("Wizard", 3), t("Warlock", 3)];
  for (const r of [old, revised]) {
    assert.deepEqual(spellPools(r, tracks), [...r.spellSlots("Wizard", r === old ? 4 : 5), ...r.spellSlots("Warlock", 3)]);
    const lists = classCasting(r, tracks, ability);
    assert.deepEqual(lists.map(c => [c.ability, c.maxSpellLevel]), [["wis", 1], ["int", 2], ["cha", 2]]);
    assert.deepEqual(lists[1].spells, r.spellCount("Wizard", 3, ability));
  }
  assert.equal(classCasting(old, [t("Ranger")], ability).length, 0);
  assert.equal(classCasting(revised, [t("Ranger")], ability).length, 1);
});

test("hit dice merge by size; limited entry training is edition-specific", () => {
  for (const r of [old, revised]) {
    assert.deepEqual(hitDicePools(r, [t("Paladin", 4), t("Fighter", 2), t("Wizard")]), { 10: 6, 6: 1 });
    for (const c of r.classes) assert.ok(entryTraining(r.id, c.name));
    assert.equal(entryTraining(r.id, "Rogue").skill, "class");
    assert.equal(entryTraining(r.id, "Bard").instrument, true);
    assert.equal(entryTraining(r.id, "Fighter").proficiencies.includes("Heavy Armor"), false);
    assert.equal(entryTraining(r.id, "Druid").proficiencies.includes("Medium Armor"), r === old);
    assert.equal(entryTraining(r.id, "Monk").proficiencies.length, r === old ? 2 : 0);
  }
});

test("progression round trip: order and choices survive returning to the starting class", () => {
  const c = { ...t("Fighter", 4), subclass: "Champion", abilities: ability, weaponMasteries: ["club"],
    features: ["Defense"], spells: [], magicInitiate: { spell: "Bless" } } as import("../src/lib/types.ts").Character;
  const wizard = { spells: ["Light", "Shield"], features: ["Spellcasting"] };
  const sheet = { ...c, level: 5, progression: nextProgression(c, "Wizard", allowed, wizard) };
  const projected = projectClass(sheet, "Wizard");
  assert.equal(projected.level, 1);
  assert.equal(projected.subclass, undefined);
  assert.equal(projected.magicInitiate, undefined);
  assert.equal(projected.weaponMasteries, undefined);
  assert.deepEqual(projected.spells, wizard.spells);
  const advanced = { ...sheet, level: 6, progression: nextProgression(sheet, "Fighter", allowed) };
  assert.deepEqual(classLevels(advanced), [t("Fighter", 5), t("Wizard")]);
  assert.equal(projectClass(advanced, "Fighter").subclass, "Champion");
  assert.deepEqual(advanced.progression.secondary.Wizard, wizard);
  assert.equal(sheet.progression.levels.Fighter, 4);
  assert.throws(() => classLevels({ ...advanced, level: 7 }));
  assert.throws(() => classLevels({ ...advanced, progression: { ...advanced.progression, secondary: {} } }));
  assert.throws(() => nextProgression(sheet, "Bard", allowed));
});
