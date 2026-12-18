import assert from "node:assert/strict";
import test from "node:test";
import { SPECIES } from "../src/data/srd.ts";
import { localeStore } from "../src/i18n/locale.ts";
import type { SheetCharacter } from "../src/pages/sheetData";
import { limitedUses, longRestUses, shortRestUses } from "../src/rules/classResources.ts";
import { multiclassResources } from "../src/rules/multiclassRecovery.ts";
import { isTieflingMarker, tieflingChoice, tieflingFeature, tieflingGrants, tieflingResources, tieflingSpells,
  TIEFLING_LEGACIES, type TieflingChoice } from "../src/rules/tiefling.ts";

const marker = "Fiendish Legacy: Abyssal | int | Small (Tiefling)";
const base = { className: "Rogue", species: "Tiefling", level: 5, features: [marker] } as SheetCharacter;
const old = { ...base, ruleset: "5e-2014" as const, features: ["Infernal Legacy"] };

test("revised Tieflings have Darkvision even before selecting a legacy", () => {
  assert.ok(SPECIES.find(s => s.name === "Tiefling")?.traits.includes("Darkvision"));
});

test("only unlocked counters from the matching edition reset, and only on a Long Rest", () => {
  for (const [sheet, name, other] of [[base, "Fiendish Legacy", "Infernal Legacy"], [old, "Infernal Legacy", "Fiendish Legacy"]] as const) {
    const third = name + " 3", fifth = name + " 5";
    const untouched = { [other + " 3"]: 1, custom: 2 };
    const usesUsed = { ...untouched, [third]: 1, [fifth]: 1 };
    const c = { ...sheet, usesUsed };
    assert.deepEqual(limitedUses(c).map(u => [u.key, u.max, u.reset]), [[third, 1, "long"], [fifth, 1, "long"]]);
    assert.deepEqual(shortRestUses(c), {});
    assert.deepEqual(longRestUses(c), untouched);
    assert.deepEqual(longRestUses({ ...c, level: 4 }), { ...untouched, [fifth]: 1 });
    assert.deepEqual(longRestUses({ ...c, level: 2 }), usesUsed);
    const mixed = multiclassResources(c, [{ className: "Rogue", level: 2 }, { className: "Fighter", level: 3 }]);
    assert.deepEqual(mixed.uses.filter(u => u.key.includes("Legacy")).map(u => u.key), [third, fifth]);
    assert.deepEqual(mixed.longRest, untouched);
  }
});

test("the legacy free Hellish Rebuke is cast at level 2, not its base level", ctx => {
  const previous = localeStore.get();
  ctx.after(() => localeStore.choose(previous));
  const revised = { ...base, features: [marker.replace("Abyssal", "Infernal")] };
  for (const locale of ["en", "de"] as const) {
    localeStore.choose(locale);
    assert.match(limitedUses(old)[0]?.note ?? "", locale === "en" ? /Hellish Rebuke.*level 2/i : /Grad 2/i);
    assert.doesNotMatch(limitedUses(revised)[0].note, /(?:level|Grad) 2/i);
  }
});

test("only one canonical choice supplies revised spells; old sheets never default to a revised legacy", () => {
  const choice = { lineage: "Abyssal", ability: "int", size: "Small" } as const;
  assert.equal(tieflingFeature(choice), marker);
  assert.deepEqual(tieflingChoice({ ...base, ruleset: "2024", features: ["Fiendish Legacy", marker] }), choice);
  assert.deepEqual(tieflingChoice({ species: "Tiefling", ruleset: "2014" }), { lineage: "Infernal", ability: "cha", size: "Medium" });
  assert.equal(isTieflingMarker("Fiendish Legacy"), false);
  assert.equal(isTieflingMarker("  fiendish LEGACY : broken"), true);
  for (const c of [{ ...base, species: "Elf" }, { ...base, ruleset: "unknown" }, { ...old, features: [marker] },
    ...[undefined, [], ["Fiendish Legacy", "Otherworldly Presence"], [marker, marker], [marker, " fiendish legacy : broken"],
      [marker, null], [marker + " "], [marker.replace("int", "dex")], [marker.replace("Small", "Large")],
      [marker.replace("Abyssal", "constructor")], [marker.replace("Tiefling", "Elf")]].map(features => ({ ...base, features }))]) {
    const sheet = c as SheetCharacter;
    assert.equal(tieflingChoice(sheet), undefined);
    assert.deepEqual(tieflingSpells(sheet), []);
    assert.deepEqual(tieflingGrants(sheet), []);
    assert.deepEqual(limitedUses(sheet), []);
    assert.deepEqual(longRestUses({ ...sheet, usesUsed: { "Fiendish Legacy 3": 1 } }), { "Fiendish Legacy 3": 1 });
  }
});

const legacies: [TieflingChoice, string, string, string, string][] = [
  [{ lineage: "Abyssal", ability: "int", size: "Small" }, "Poison", "Poison Spray", "Ray of Sickness", "Hold Person"],
  [{ lineage: "Chthonic", ability: "wis", size: "Medium" }, "Necrotic", "Chill Touch", "False Life", "Ray of Enfeeblement"],
  [{ lineage: "Infernal", ability: "cha", size: "Medium" }, "Fire", "Fire Bolt", "Hellish Rebuke", "Darkness"],
];

test("all three revised legacies grant the chosen cantrip and resistance; only revised Infernal grants Fire Bolt", () => {
  for (const [choice, resistance, cantrip, third, fifth] of legacies) {
    assert.equal(TIEFLING_LEGACIES[choice.lineage].resistance, resistance);
    const revised = { ...base, ruleset: "5e-2024" as const, features: [tieflingFeature(choice)] };
    assert.deepEqual(tieflingChoice(revised), choice);
    checkProgression(revised, "Fiendish Legacy", ["Thaumaturgy", cantrip], third, fifth);
  }
  checkProgression(old, "Infernal Legacy", ["Thaumaturgy"], "Hellish Rebuke", "Darkness");
});

function checkProgression(sheet: SheetCharacter, prefix: string, cantrips: string[], third: string, fifth: string) {
  const a = prefix + " 3", b = prefix + " 5";
  for (const level of [1, 2, 3, 4, 5, 20]) {
    const c = { ...sheet, level, usesUsed: { [a]: 1 } };
    const unlocked = level < 3 ? [] : level < 5 ? [third] : [third, fifth];
    assert.deepEqual(tieflingSpells(c), [...cantrips, ...unlocked]);
    assert.deepEqual(tieflingGrants(c), [
      { spell: third, key: a, name: a, max: 1, used: 1, remaining: 0 },
      { spell: fifth, key: b, name: b, max: 1, used: 0, remaining: 1 },
    ].slice(0, unlocked.length));
  }
}

test("unlocks follow total character level, never inconsistent class tracks or invalid levels", () => {
  const mixed = { ...base, progression: { order: ["Rogue", "Fighter"], levels: { Rogue: 3, Fighter: 2 },
    last: "Fighter", secondary: { Fighter: { features: [], spells: [] } } } };
  assert.deepEqual(tieflingSpells(mixed), ["Thaumaturgy", "Poison Spray", "Ray of Sickness", "Hold Person"]);
  assert.deepEqual(tieflingResources(mixed), [
    { key: "Fiendish Legacy 3", spell: "Ray of Sickness" }, { key: "Fiendish Legacy 5", spell: "Hold Person" },
  ]);
  assert.deepEqual(tieflingSpells({ ...mixed, level: 6 }), []);
  assert.deepEqual(tieflingGrants({ ...mixed, level: 6 }), []);
  for (const level of [0, 3.5, 21, NaN]) assert.deepEqual(tieflingResources({ ...base, level }), []);
});

test("corrupt counters never grant additional free casts", () => {
  for (const used of [-1, 0.5, 2, "0", null]) {
    const sheet = { ...base, usesUsed: { "Fiendish Legacy 3": used } } as SheetCharacter;
    assert.deepEqual(tieflingGrants(sheet).map(g => g.spell), ["Hold Person"]);
    assert.ok(tieflingSpells(sheet).includes("Ray of Sickness"));
    assert.deepEqual(longRestUses({ ...sheet, usesUsed: { ...sheet.usesUsed, "Fiendish Legacy 5": 1 } }), sheet.usesUsed);
  }
  for (const usesUsed of [null, []]) assert.deepEqual(tieflingGrants({ ...old, usesUsed } as unknown as SheetCharacter), []);
});
