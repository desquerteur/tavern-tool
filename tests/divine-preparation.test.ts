import test from "node:test";
import assert from "node:assert/strict";
import type { Character, SecondaryClass } from "../src/lib/types.ts";
import { checkedDivinePreparation, divinePreparation } from "../src/rules/divinePreparation.ts";
import { loadRules } from "../src/rules/index.ts";

const old = await loadRules("5e-2014");
const revised = await loadRules("5e-2024");
const cleric = ["Bane", "Command", "Healing Word", "Guiding Bolt"];
const druid = ["Goodberry", "Healing Word", "Entangle", "Detect Magic"];
function sheet(name: "Cleric" | "Druid", level = 1, track: Partial<SecondaryClass> = {}, rules = revised): Character {
  return { className: "Wizard", level: level + 8, ruleset: rules.id, abilities: { wis: 14 },
    spells: ["Light", "Shield"], preparedSpells: ["Shield"], progression: { order: ["Wizard", name], last: "Wizard",
      levels: { Wizard: 8, [name]: level }, secondary: { [name]: { features: [], spells: ["Guidance"], ...track } } } } as Character;
}

for (const name of ["Cleric", "Druid"] as const) {
  test(name + " uses its class level, not pooled slot grades, and effective Wisdom only in 2014", () => {
    const c = sheet(name, 1, {}, old);
    assert.equal(divinePreparation(old, c, name).limit, 3);
    c.items = [{ id: "c", name: "Amulet", qty: 1, category: "magic", equipped: true,
      effects: [{ kind: "ability", ability: "wis", mode: "bonus", value: 4, max: 20 }] }];
    assert.equal(divinePreparation(old, c, name).limit, 5);
    assert.equal(divinePreparation(old, { ...c, items: [], abilities: { ...c.abilities, wis: 6 } }, name).limit, 1);
    const state = divinePreparation(revised, { ...c, ruleset: revised.id }, name);
    assert.equal(state.limit, 4);
    assert.equal(state.level, 1);
    assert.ok(state.book.length > 4 && state.book.every(s => s.grade === 1));
    assert.ok(divinePreparation(revised, sheet(name, 3), name).book.some(s => s.grade === 2));
  });

  test(name + " requires a complete, distinct set of class spells and preserves cantrip order", () => {
    const c = sheet(name, 1, { spells: ["Resistance", "Detect Magic", "Guidance"] });
    const picks = name === "Cleric" ? cleric : druid;
    const before = structuredClone(c);
    assert.deepEqual(checkedDivinePreparation(revised, c, c, name, picks), ["Resistance", "Guidance", ...picks]);
    assert.deepEqual(c, before);
    for (const invalid of [[], picks.slice(1), [...picks, "Cure Wounds"],
      ...["Guidance", "Fireball", "Shield", "Hold Person", "Unknown", picks[1]].map(p => [p, ...picks.slice(1)])]) {
      assert.throws(() => checkedDivinePreparation(revised, c, c, name, invalid));
    }
  });
}

test("Life Domain always-prepared spells stay free and are retained only if already stored", () => {
  for (const rules of [old, revised]) {
    const c = sheet("Cleric", 3, { subclass: "Life Domain", spells: ["Light", "Bless", "Bane", "Guidance"] }, rules);
    const state = divinePreparation(rules, c, "Cleric");
    assert.deepEqual(state.prepared, ["Bane"]);
    assert.ok(!state.book.some(s => ["Bless", "Cure Wounds"].includes(s.name)));
    const picks = [...cleric, "Detect Magic", "Sanctuary"].slice(0, state.limit);
    assert.deepEqual(checkedDivinePreparation(rules, c, c, "Cleric", picks), ["Light", "Bless", "Guidance", ...picks]);
    assert.throws(() => checkedDivinePreparation(rules, c, c, "Cleric", ["Bless", ...picks.slice(1)]));
  }
});

test("legacy Land retains a stored bonus cantrip and fixed cross-class terrain spells without counting them", () => {
  const c = sheet("Druid", 3, { subclass: "Circle of the Land", landTerrain: "Coast", landBonusCantrip: "Mending",
    spells: ["Guidance", "Misty Step", "Entangle", "Mending", "Druidcraft"] }, old);
  const state = divinePreparation(old, c, "Druid");
  assert.deepEqual(state.prepared, ["Entangle"]);
  assert.ok(!state.book.some(s => s.name === "Misty Step"));
  assert.deepEqual(checkedDivinePreparation(old, c, c, "Druid", [...druid, "Fog Cloud"]),
    ["Guidance", "Misty Step", "Mending", "Druidcraft", ...druid, "Fog Cloud"]);
});

test("revised Land allows retaining or dropping existing ordinary overlaps, never adding new ones", () => {
  const c = sheet("Druid", 3, { subclass: "Circle of the Land", landTerrain: "Polar", spells: ["Guidance", "Fog Cloud"] });
  const state = divinePreparation(revised, c, "Druid");
  assert.deepEqual(state.prepared, ["Fog Cloud"]);
  assert.ok(!state.book.some(s => s.name === "Hold Person"));
  const picks = [...druid, "Cure Wounds"];
  for (const last of ["Fog Cloud", "Ice Knife"]) {
    assert.deepEqual(checkedDivinePreparation(revised, c, c, "Druid", [...picks, last]), ["Guidance", ...picks, last]);
  }
  assert.throws(() => checkedDivinePreparation(revised, c, c, "Druid", [...picks, "Hold Person"]));
});

test("unknown, off-class, over-grade, duplicated or ambiguous imports cannot be silently replaced", () => {
  for (const track of [{ spells: ["Unknown", "Shield", "Light", "Hold Person"] }, { spells: ["Guidance", "Guidance"] },
    { spells: ["Entangle", "Entangle"] }, { preparedSpells: [] }, { subclass: "Private Circle" },
    { landTerrain: "Polar" as const }, { landBonusCantrip: "Guidance" as const }]) {
    const c = sheet("Druid", 1, track);
    assert.ok(divinePreparation(revised, c, "Druid").unsupported.length);
    assert.throws(() => checkedDivinePreparation(revised, c, c, "Druid", druid));
  }
});

test("reject stale class, grant, list, campaign, owner, edition and capacity; tolerate unrelated sheet edits", () => {
  const c = sheet("Druid", 3, { subclass: "Circle of the Land", landTerrain: "Polar" });
  const picks = [...druid, "Cure Wounds", "Ice Knife"];
  for (const current of [sheet("Druid", 3, { subclass: "Circle of the Land", landTerrain: "Arid" }),
    sheet("Druid", 3, { subclass: "Circle of the Land", landTerrain: "Polar", spells: ["Mending"] }),
    { ...c, campaignId: "other" }, { ...c, ownerId: "other" }, { ...c, className: "Druid" },
    { ...c, ruleset: old.id }, sheet("Druid", 4), sheet("Cleric", 3)]) {
    assert.throws(() => checkedDivinePreparation(revised, current, c, "Druid", picks));
  }
  const legacy = sheet("Druid", 1, {}, old);
  assert.throws(() => checkedDivinePreparation(old, { ...legacy, abilities: { ...legacy.abilities, wis: 16 } }, legacy, "Druid", druid));
  const updated = { ...c, currentHp: 2, spells: ["Alarm"], preparedSpells: ["Alarm"] };
  assert.deepEqual(checkedDivinePreparation(revised, updated, c, "Druid", picks), ["Guidance", ...picks]);
});
