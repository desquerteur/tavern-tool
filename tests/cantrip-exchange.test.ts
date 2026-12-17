import test from "node:test";
import assert from "node:assert/strict";
import { localeStore } from "../src/i18n/locale.ts";
import { loadRules } from "../src/rules/index.ts";
import { canExchangeLeveledOnAdvance, canExchangeCantrip, checkCantripAdvance } from "../src/rules/cantripExchange.ts";
import { checkInvocationAdvance } from "../src/rules/invocations.ts";
import type { Character } from "../src/lib/types.ts";

const old = await loadRules("5e-2014");
const revised = await loadRules("5e-2024");

test("rest preparation does not give a second leveled exchange on level-up", () => {
  for (const r of [old, revised]) {
    for (const cls of ["Cleric", "Druid", "Paladin", "Wizard"]) assert(!canExchangeLeveledOnAdvance(r, cls));
    for (const cls of ["Bard", "Sorcerer", "Warlock"]) assert(canExchangeLeveledOnAdvance(r, cls));
    assert.equal(canExchangeLeveledOnAdvance(r, "Ranger"), r === old);
  }
});

test("ordinary cantrips change on a further level of the relevant revised class only", () => {
  for (const name of ["Bard", "Cleric", "Druid", "Sorcerer", "Warlock"]) {
    assert.equal(canExchangeCantrip(old, name, 1), false);
    for (const level of [0, 1, 19, 20]) assert.equal(canExchangeCantrip(revised, name, level), level > 0 && level < 20);
  }
  for (const name of ["Wizard", "Fighter", "Ranger", "Paladin"]) assert.equal(canExchangeCantrip(revised, name, 2), false);
});

test("transaction rejects two swaps, missing or off-list replacements and legacy exchanges", () => {
  const c = { className: "Cleric", level: 1, spells: ["Guidance", "Sacred Flame", "Light"] } as Character;
  const patch = { level: 2, spells: ["Guidance", "Sacred Flame", "Thaumaturgy"] };
  checkCantripAdvance(revised, c, patch);
  assert.throws(() => checkCantripAdvance(old, c, patch));
  for (const names of [[], ["Sacred Flame"], ["Sacred Flame", "Fire Bolt"], ["Thaumaturgy", "Mending"]]) {
    assert.throws(() => checkCantripAdvance(revised, c, { level: 2, spells: ["Guidance", ...names] }));
  }
});

test("secondary Warlock cannot keep an invocation whose source cantrip was exchanged", ctx => {
  const features = ["Agonizing Blast: Eldritch Blast", "Armor of Shadows", "Eldritch Mind"].map(s => s + " (Eldritch Invocation)");
  const track = (level: number, spell: string) => ({
    order: ["Sorcerer", "Warlock"], last: "Warlock", levels: { Sorcerer: 3, Warlock: level },
    secondary: { Warlock: { features, spells: [spell, "Mage Hand"] } },
  });
  const c = { level: 5, className: "Sorcerer", spells: ["Eldritch Blast"], progression: track(2, "Eldritch Blast") } as Character;
  const patch = { level: 6, progression: track(3, "Minor Illusion") };
  checkCantripAdvance(revised, c, patch);
  const previous = localeStore.get();
  ctx.after(() => localeStore.choose(previous));
  for (const locale of ["de", "en", "de"] as const) {
    localeStore.choose(locale);
    assert.throws(() => checkInvocationAdvance(revised, c, patch),
      locale === "de" ? /Qualvoller Strahl: Noch kein passendes Ziel/ : /Agonizing Blast: No suitable target yet/);
  }
  checkInvocationAdvance(revised, c, { level: 6, progression: track(3, "Eldritch Blast") });
});
