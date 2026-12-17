import { test } from "node:test";
import assert from "node:assert/strict";
import { localeStore } from "../src/i18n/locale.ts";
import { pendingEditFields } from "../src/lib/pendingEdits";
import type { Character, PendingEdit } from "../src/lib/types";
import { rules2024 } from "../src/rules/2024";
import { checkPowers, powerDescription, powerFor, powerOptions, powerTitle, withPower } from "../src/rules/classPower";

const revised = "5e-2024";
const legacy = "5e-2014";
const potent = "Potent Spellcasting";
const divine = "Blessed Strikes: Divine Strike";
const primal = "Elemental Fury: Primal Strike";
const cleric = (level: number, features: string[] = []): Character =>
  ({ level, features, className: "Cleric", ruleset: revised, spells: [], skillProficiencies: [] }) as Character;
const multi = (level: number, features: string[] = [], primary = [divine]): Character => ({
  ...cleric(7 + level, primary), progression: {
    order: ["Cleric", "Druid"], last: "Druid", levels: { Cleric: 7, Druid: level },
    secondary: { Druid: { features, spells: [] } },
  },
});

test("only revised Cleric and Druid class levels 7+ grant these choices", () => {
  for (const [cls, strike, title] of [["Cleric", "Divine Strike", "Blessed Strikes"], ["Druid", "Primal Strike", "Elemental Fury"]]) {
    assert.equal(powerTitle(cls), title);
    assert.deepEqual(powerOptions(revised, cls, 7), [strike, potent]);
    assert.deepEqual(powerOptions(revised, cls, 6), []);
    assert.deepEqual(powerOptions(legacy, cls, 20), []);
    const tags = withPower([title, "Alert (Feat)"], cls, potent);
    assert.deepEqual(tags, [title, "Alert (Feat)", title + ": " + potent]);
    assert.equal(powerFor(revised, cls, 7, tags), potent);
    assert.equal(powerFor(revised, cls, 6, tags), undefined);
    assert.equal(powerFor(legacy, cls, 7, tags), undefined);
    assert.equal(powerFor(revised, cls, 7, [...tags, ...tags]), undefined);
    assert.deepEqual(withPower(tags, cls, ""), [title, "Alert (Feat)"]);
  }
  assert.deepEqual(powerOptions(revised, "Wizard", 7), []);
  assert.equal(powerFor(revised, "Druid", 7, [divine]), undefined);
  assert.deepEqual(withPower([divine], "Cleric", "Primal Strike"), [divine]);
  assert.deepEqual(withPower([divine], "Cleric", potent), ["Blessed Strikes: Potent Spellcasting"]);
});

test("the two powers improve at different class levels", ctx => {
  const previous = localeStore.get();
  ctx.after(() => localeStore.choose(previous));
  for (const locale of ["de", "en", "de"] as const) {
    localeStore.choose(locale);
    for (const [cls, strike, level, german] of [
      ["Cleric", "Divine Strike", 14, /Kleriker-Zaubertricks/],
      ["Druid", "Primal Strike", 15, /Druiden-Zaubertricks/],
    ] as const) {
      assert.match(powerDescription(cls, level - 1, strike), locale === "de" ? /1W8/ : /1d8/);
      assert.match(powerDescription(cls, level, strike), locale === "de" ? /2W8/ : /2d8/);
      assert.match(powerDescription(cls, level - 1, potent), locale === "de" ? german : new RegExp(cls));
      assert.notEqual(powerDescription(cls, level, potent), powerDescription(cls, level - 1, potent));
    }
  }
});

test("require the choice on crossing, permit old gaps and prevent removal or exchange", () => {
  const saved = cleric(7, [divine]);
  checkPowers(revised, cleric(6), saved, "Cleric");
  assert.throws(() => checkPowers(revised, cleric(6), cleric(7), "Cleric"));
  checkPowers(legacy, cleric(6), cleric(7), "Cleric");
  assert.throws(() => checkPowers(legacy, cleric(6), saved, "Cleric"));
  checkPowers(revised, cleric(7), cleric(8), "Cleric");
  checkPowers(revised, cleric(7), saved);
  checkPowers(revised, saved, cleric(6));
  assert.throws(() => checkPowers(revised, saved, cleric(6, [divine])));
  for (const features of [[], [divine, divine], [primal], [divine, primal], ["Blessed Strikes: Primal Strike"],
    ["Blessed Strikes: Potent Spellcasting"]]) {
    assert.throws(() => checkPowers(revised, saved, cleric(8, features), "Cleric"));
  }
  assert.throws(() => checkPowers(revised, cleric(7), { ...saved, className: "Wizard" }));
});

test("advancing one class cannot grant a choice on another track", () => {
  checkPowers(revised, multi(5), multi(6), "Druid");
  assert.throws(() => checkPowers(revised, multi(5), multi(6, [primal]), "Druid"));
  assert.throws(() => checkPowers(revised, multi(6), multi(7), "Druid"));
  checkPowers(revised, multi(6), multi(7, [primal]), "Druid");
  assert.throws(() => checkPowers(revised, multi(6, [], []), multi(7, [primal]), "Druid"));
  assert.throws(() => checkPowers(revised, multi(6), multi(7, [divine]), "Druid"));
  const both = multi(7, withPower([], "Druid", potent), withPower([], "Cleric", potent));
  checkPowers(revised, both, both);
  assert.throws(() => checkPowers(revised, both, multi(8, [primal], both.features), "Druid"));
});

test("DM approval checks even level-only proposals against the current saved choice", ctx => {
  function approve(sheet: Character, changes: Partial<Character>) {
    const pendingEdit: PendingEdit = { changes, at: 1, by: "player" };
    return pendingEditFields({ ...sheet, pendingEdit }, pendingEdit, "player", rules2024);
  }
  const previous = localeStore.get();
  ctx.after(() => localeStore.choose(previous));
  for (const locale of ["de", "en", "de"] as const) {
    localeStore.choose(locale);
    const problem = locale === "de" ? /Gesegnete Schläge: Wähle genau eine/ : /Blessed Strikes: Choose exactly one/;
    assert.throws(() => approve(cleric(6), { level: 7 }), problem);
    assert.deepEqual(approve(cleric(6), { level: 7, features: [divine] }), { level: 7, features: [divine] });
    assert.throws(() => approve(cleric(7, [divine]), { features: withPower([], "Cleric", potent) }), problem);
    assert.throws(() => approve(cleric(7), { features: [primal] }), problem);
  }
});
