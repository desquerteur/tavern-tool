import { test } from "node:test";
import assert from "node:assert/strict";
import { localeStore } from "../src/i18n/locale.ts";
import { loadRules } from "../src/rules/index.ts";
import { checkOrders, orderBonus, orderDescription, orderExtra, orderFor, orderOptions, withOrder } from "../src/rules/classOrder.ts";
import { revisedAttackFor } from "../src/rules/items.ts";
import type { Character } from "../src/lib/types.ts";

const revised = await loadRules("5e-2024");
const legacy = await loadRules("5e-2014");
const cleric = { className: "Cleric", level: 1, features: [], abilities: { str: 10, dex: 10 },
  spells: ["Guidance", "Sacred Flame", "Light"] } as Character;
const caster = { ...cleric, features: withOrder([], "Thaumaturge"), spells: [...cleric.spells, "Mending"] };
const druid = (choice?: string): Character => ({ ...caster, level: 2, progression: {
  last: "Druid", order: ["Cleric", "Druid"], levels: { Cleric: 1, Druid: 1 },
  secondary: { Druid: { features: withOrder([], choice ?? ""), spells: ["Druidcraft", "Guidance", ...(choice === "Magician" ? ["Mending"] : [])] } },
} });

test("order descriptions switch languages without changing saved roles", ctx => {
  const previous = localeStore.get();
  ctx.after(() => localeStore.choose(previous));
  for (const locale of ["de", "en", "de"] as const) {
    localeStore.choose(locale);
    assert.match(orderDescription("Magician"), locale === "de" ? /Arkane Kunde und Naturkunde/ : /Arcana and Nature/);
    assert.match(orderDescription("Thaumaturge"), locale === "de" ? /Arkane Kunde und Religion/ : /Arcana and Religion/);
    assert.equal(orderFor(revised.id, "Cleric", caster.features), "Thaumaturge");
  }
});

test("only revised matching classes recognize a single role", () => {
  assert.deepEqual(orderOptions(legacy.id, "Druid"), []);
  assert.deepEqual(orderOptions(revised.id, "Wizard"), []);
  assert.deepEqual(orderOptions(revised.id, "Cleric"), ["Protector", "Thaumaturge"]);
  assert.deepEqual(orderOptions(revised.id, "Druid"), ["Warden", "Magician"]);
  assert.equal(orderFor(legacy.id, "Cleric", caster.features), undefined);
  assert.equal(orderFor(revised.id, "Druid", caster.features), undefined);
  assert.equal(orderFor(revised.id, "Cleric", [...caster.features, "Divine Order: Protector"]), undefined);
  assert.deepEqual(withOrder(["Alert (Feat)", ...caster.features], "Protector"), ["Alert (Feat)", "Divine Order: Protector"]);
});

test("distinct caster roles stack only on Arcana with a separate minimum per role", () => {
  const both = ["Thaumaturge", "Magician"];
  assert.equal(orderBonus(both, "Arcana", -2), 2);
  assert.equal(orderBonus(both, "Arcana", 3), 6);
  assert.equal(orderBonus(both, "Religion", 3), 3);
  assert.equal(orderBonus(both, "Nature", 3), 3);
  assert.equal(orderBonus(both, "History", 3), 0);
  assert.equal(orderBonus(["Warden", "Protector"], "Arcana", 4), 0);
  assert.deepEqual([...both, "Warden", "Protector", undefined].map(orderExtra), [1, 1, 0, 0, 0]);
});

test("martial proficiency from either track respects explicit item overrides", () => {
  const roll = (c: Character, override?: boolean) => revisedAttackFor(c, { dmg: "1d8", type: "Slashing" }, { hit: 0, dmg: 0 }, "Test", override).hit;
  assert.equal(roll(caster), 0);
  assert.equal(roll({ ...cleric, features: withOrder([], "Protector") }), 2);
  assert.equal(roll(druid("Warden")), 2);
  assert.equal(roll(druid("Warden"), false), 0);
  assert.equal(roll(druid("Magician")), 0);
});

test("legacy gaps may stay empty or be completed; no removal, replacement or incomplete extra pick", () => {
  checkOrders(revised, cleric, cleric);
  checkOrders(revised, cleric, caster);
  assert.throws(() => checkOrders(revised, cleric, { ...caster, spells: cleric.spells }));
  assert.throws(() => checkOrders(revised, caster, cleric));
  assert.throws(() => checkOrders(revised, caster, { ...cleric, features: withOrder([], "Protector") }));
  assert.throws(() => checkOrders(revised, cleric, { ...caster, features: [...caster.features, ...caster.features] }));
  checkOrders(legacy, caster, cleric);
});

test("first secondary Order is required and cannot change unrelated choices", () => {
  checkOrders(revised, caster, druid("Magician"), "Druid");
  checkOrders(revised, caster, druid("Warden"), "Druid");
  assert.throws(() => checkOrders(revised, caster, druid(), "Druid"));
  assert.throws(() => checkOrders(revised, cleric, druid("Magician"), "Druid"));
  assert.throws(() => checkOrders(revised, druid("Warden"), druid("Magician"), "Druid"));
});
