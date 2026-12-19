import { rules2024 } from "../src/rules/2024";
import { test } from "node:test";
import assert from "node:assert/strict";
import { formRebuildFields, pendingEditFields, reviewedPendingEdit } from "../src/lib/pendingEdits";
import type { Character, PendingEdit } from "../src/lib/types";
import { LAND_CIRCLE } from "../src/rules/druidLand";

const makeRequest = (changes: Record<string, unknown>) =>
  ({ changes, at: 123, by: "player", byName: "Player" }) as PendingEdit;
const makeSheet = (pendingEdit: PendingEdit, extras: Partial<Character> = {}): Character => ({
  ownerId: "player", name: "Druid", className: "Druid", subclass: LAND_CIRCLE,
  ruleset: "5e-2024", species: "Elf", background: "Sage", level: 4,
  abilities: { str: 8, dex: 13, con: 14, int: 12, wis: 17, cha: 10 },
  maxHp: 28, currentHp: 24, tempHp: 0, ac: 11, speed: 30, skillProficiencies: [],
  savingThrows: ["int", "wis"], spells: [], equipment: [], features: [], notes: "",
  campaignId: "campaign", landTerrain: "Arid", landRestCampaign: "campaign",
  ...extras, pendingEdit,
});

test("approval and rejection are bound to the exact reviewed request", () => {
  const request = makeRequest({ abilityBonus: { plus2: "wis", plus1: "int", choice: ["wis", "int"] } });
  const sheet = makeSheet(request);
  const reordered = makeRequest({ abilityBonus: { choice: ["wis", "int"], plus1: "int", plus2: "wis" } });
  assert.equal(reviewedPendingEdit(sheet, reordered), request);
  assert.throws(() => reviewedPendingEdit(sheet, { ...request, byName: "Other" }), /nicht mehr aktuell/);
  const differentOrder = makeRequest({ abilityBonus: { plus2: "wis", plus1: "int", choice: ["int", "wis"] } });
  assert.throws(() => pendingEditFields(sheet, differentOrder, "player"), /nicht mehr aktuell/);
  assert.throws(() => pendingEditFields(sheet, makeRequest({ ...request.changes, level: 5 }), "player"), /nicht mehr aktuell/);
  assert.throws(() => reviewedPendingEdit(undefined, request), /nicht mehr aktuell/);
});

test("approval plan includes actual changes and Land cleanup, not no-op requested keys", () => {
  const request = makeRequest({
    className: "Fighter", level: 4, subclass: null, maxHp: 34, currentHp: 30, slotsUsed: {},
    spells: [], skillProficiencies: ["History"], savingThrows: ["str", "con"],
    abilitySlots: null, abilityRolls: null, rollScope: null, landRestCampaign: null,
  });
  const sheet = makeSheet(request, { slotsUsed: { "1": 2 }, rollScope: "old" });
  assert.deepEqual(pendingEditFields(sheet, structuredClone(request), "player"), {
    className: "Fighter", subclass: undefined, maxHp: 34, currentHp: 30, slotsUsed: {},
    skillProficiencies: ["History"], savingThrows: ["str", "con"], rollScope: undefined,
    landTerrain: undefined, landRestCampaign: undefined,
  });
});

test("Land choices remain editable and legacy cleanup is derived from the transaction sheet", () => {
  const revised = makeRequest({ landTerrain: "Polar" });
  assert.deepEqual(pendingEditFields(makeSheet(revised), revised, "player"), { landTerrain: "Polar" });
  const legacy = makeRequest({ subclass: null, landTerrain: null });
  const sheet = makeSheet(legacy, {
    ruleset: "5e-2014", landTerrain: "Forest", landBonusCantrip: "Guidance", landRestCampaign: undefined,
  });
  assert.deepEqual(pendingEditFields(sheet, legacy, "player"), {
    subclass: undefined, landTerrain: undefined, landBonusCantrip: undefined,
  });
});

test("an approved rebuild clears a now-inapplicable Spores reference", () => {
  const request = makeRequest({ subclass: LAND_CIRCLE });
  const sheet = makeSheet(request, { subclass: "Circle of Spores", sporesPackId: "testpack".padEnd(20, "1"),
    landTerrain: undefined, landRestCampaign: undefined });
  assert.deepEqual(pendingEditFields(sheet, request, "player"), { subclass: LAND_CIRCLE, sporesPackId: undefined });
  const invalid = makeRequest({ subclass: LAND_CIRCLE, sporesPackId: "bad" });
  assert.throws(() => pendingEditFields({ ...sheet, pendingEdit: invalid }, invalid, "player"), /ungültige Felder/);
});

test("approval validates request ownership and restricts writes to rebuild mechanics", () => {
  const valid = makeRequest({ level: 5 });
  assert.throws(() => pendingEditFields(makeSheet(valid), valid, "other"), /ungültige Felder/);
  for (const changes of [{ notes: "Note" }, { preparedSpells: [] }, { pendingLevelUp: false },
    { landRestCampaign: null }, { currentHp: 20 }, { slotsUsed: {} }]) {
    const request = makeRequest(changes);
    assert.throws(() => pendingEditFields(makeSheet(request), request, "player"), /ungültige Felder/);
  }
});

test("Lore selections on a queued rebuild cannot overwrite a concurrently chosen pair", async () => {
  const request = makeRequest({ loreSpells: ["Guidance", "Fireball"] });
  const extras = { className: "Bard", subclass: "College of Lore", level: 6 };
  const sheet = makeSheet(request, { ...extras, landTerrain: undefined, landRestCampaign: undefined });
  assert.deepEqual(pendingEditFields(sheet, request, "player", rules2024), { loreSpells: ["Guidance", "Fireball"] });
  assert.throws(() => pendingEditFields({ ...sheet, loreSpells: ["Bless", "Light"] }, request, "player", rules2024), /ungültige Felder/);
  const invalid = makeRequest({ loreSpells: ["Eldritch Blast", "Fireball"] });
  assert.throws(() => pendingEditFields({ ...sheet, pendingEdit: invalid }, invalid, "player", rules2024), /ungültige Felder/);
  const remove = makeRequest({ loreSpells: null });
  assert.throws(() => pendingEditFields({ ...sheet, pendingEdit: remove, loreSpells: ["Guidance", "Fireball"] },
    remove, "player", rules2024), /ungültige Felder/);
  const rebuild = makeRequest({ level: 5 });
  assert.deepEqual(pendingEditFields({ ...sheet, pendingEdit: rebuild, loreSpells: ["Guidance", "Fireball"] },
    rebuild, "player", rules2024), { level: 5, loreSpells: undefined });
});

test("DM approval preserves earned Savant entries and validates a first subclass pair", () => {
  const pair = { first: "Magic Missile", second: "Shatter" };
  const entry = makeRequest({ subclass: "Evoker", savantSpells: pair });
  const wizard = makeSheet(entry, { className: "Wizard", subclass: undefined, landTerrain: undefined, landRestCampaign: undefined });
  assert.deepEqual(pendingEditFields(wizard, entry, "player", rules2024), entry.changes);
  assert.throws(() => pendingEditFields({ ...wizard, spells: ["Shatter"] }, entry, "player", rules2024), /ungültige Felder/);
  const old = { ...wizard, subclass: "Evoker", level: 5, savantSpells: { ...pair, 5: "Fireball" } };
  assert.throws(() => pendingEditFields({ ...old, pendingEdit: entry }, entry, "player", rules2024), /ungültige Felder/);
  const overlap = makeRequest({ spells: ["Fireball"] });
  assert.throws(() => pendingEditFields({ ...old, pendingEdit: overlap }, overlap, "player", rules2024), /ungültige Felder/);
  const leave = makeRequest({ className: "Fighter", subclass: null });
  assert.deepEqual(pendingEditFields({ ...old, pendingEdit: leave }, leave, "player", rules2024),
    { className: "Fighter", subclass: undefined, savantSpells: undefined });
});

test("Hunter rebuilds fill only unlocked groups and cannot overwrite a pick made while awaiting approval", () => {
  const request = makeRequest({ level: 7, hunterChoices: { prey: "Colossus Slayer", defense: "Escape the Horde" } });
  const ranger = makeSheet(request, {
    className: "Ranger", subclass: "Hunter", level: 6, hunterChoices: { prey: "Colossus Slayer" },
    landTerrain: undefined, landRestCampaign: undefined,
  });
  assert.deepEqual(pendingEditFields(ranger, request, "player", rules2024), request.changes);
  assert.throws(() => pendingEditFields({
    ...ranger, hunterChoices: { prey: "Horde Breaker" },
  }, request, "player", rules2024));
  const downgrade = makeRequest({ level: 2 });
  const reduced = makeSheet(downgrade, { ...ranger, pendingEdit: downgrade });
  assert.deepEqual(pendingEditFields(reduced, downgrade, "player", rules2024), { level: 2 });
  const missing = makeRequest({ level: 7 });
  assert.throws(() => pendingEditFields({ ...ranger, pendingEdit: missing }, missing, "player", rules2024));
});

test("Magic Initiate pending edits preserve overlap and cannot overwrite a freshly selected choice", () => {
  const magicInitiate = { ability: "wis", cantrip1: "Fire Bolt", cantrip2: "Light", spell: "Shield" } as const;
  const choose = makeRequest({ magicInitiate });
  const sheet = makeSheet(choose, { spells: ["Light", "Shield"] });
  assert.deepEqual(pendingEditFields(sheet, choose, "player"), { magicInitiate });
  assert.throws(() => pendingEditFields({
    ...sheet, magicInitiate: { ...magicInitiate, cantrip1: "Ray of Frost" },
  }, choose, "player"), /ungültige Felder/);
  const leave = makeRequest({ background: "Soldier" });
  assert.deepEqual(pendingEditFields({ ...sheet, pendingEdit: leave, magicInitiate }, leave, "player"), {
    background: "Soldier", magicInitiate: undefined,
  });
});

test("Versatile approval checks the current species, background, skills and feats", () => {
  const req = makeRequest({ humanOriginFeat: { feat: "Alert" } });
  const sheet = makeSheet(req, { species: "Human" });
  assert.deepEqual(pendingEditFields(sheet, req, "player", rules2024), req.changes);
  for (const changed of [{ species: "Elf" }, { background: "Criminal" }, { features: ["Alert (Feat)"] }]) {
    assert.throws(() => pendingEditFields({ ...sheet, ...changed }, req, "player", rules2024), /ungültige/);
  }
  const train = makeRequest({ humanOriginFeat: { feat: "Skilled", skills: ["Nature"], tools: ["Flute", "Dice"] } });
  const human = makeSheet(train, { species: "Human" });
  assert.deepEqual(pendingEditFields(human, train, "player", rules2024), train.changes);
  assert.throws(() => pendingEditFields({ ...human, skillProficiencies: ["Nature"] }, train, "player", rules2024), /ungültige/);
});

test("rebuilds end Large Form only on loss of eligibility, without refunding or overwriting counters", () => {
  const current = { ...makeSheet(makeRequest({}), { species: "Goliath", level: 5 }),
    usesUsed: { "Large Form": 1, "Large Form:active": 1, custom: 2 } };
  for (const change of [{ species: "Elf" }, { level: 4 }]) {
    assert.deepEqual(formRebuildFields(current, change), { "usesUsed.Large Form:active": 0 });
  }
  for (const change of [{ level: 6 }, { pendingEdit: makeRequest({ species: "Elf" }) }, { name: "Peak" }]) {
    assert.deepEqual(formRebuildFields(current, change), {});
  }
  assert.deepEqual(formRebuildFields({ ...current, usesUsed: {} }, { species: "Elf" }), {});
});

for (const ruleset of ["5e-2014", "5e-2024"] as const) {
  const traits = [...(ruleset === "5e-2014" ? ["Draconic Ancestry (Dragonborn)"] : []),
    "Breath Weapon (Dragonborn)", "Damage Resistance (Dragonborn)"];
  const black = "Draconic Ancestry: Black (Dragonborn)";
  const gold = "Draconic Ancestry: Gold (Dragonborn)";
  function approve(changes: Record<string, unknown>, before: Partial<Character> = {}) {
    const request = makeRequest(changes);
    const sheet = makeSheet(request, { ruleset, className: "Barbarian", subclass: undefined,
      landTerrain: undefined, landRestCampaign: undefined, species: "Dragonborn", features: [...traits, black], ...before });
    const inPlay = { ...sheet, usesUsed: { "Breath Weapon": 1 } };
    return pendingEditFields(inPlay, request, "player");
  }

  test(`${ruleset}: only existing unchosen Dragonborn can defer ancestry on review`, () => {
    const elf = { species: "Elf", features: ["Fey Ancestry (Elf)"] };
    assert.throws(() => approve({ species: "Dragonborn", features: traits }, elf), /ungültige Felder/);
    const later = { features: [...traits, "Rage"] };
    assert.deepEqual(approve(later, { features: traits }), later);
    for (const id of ["Black", "Blue", "Brass", "Bronze", "Copper", "Gold", "Green", "Red", "Silver", "White"]) {
      const chosen = { species: "Dragonborn", features: [...traits, `Draconic Ancestry: ${id} (Dragonborn)`] };
      assert.deepEqual(approve(chosen, elf), chosen);
    }
    const advance = { features: [...traits, black, "Extra Attack"], level: 5 };
    assert.deepEqual(approve(advance), advance);
    const rebuild = { features: [...traits, gold, "Extra Attack"], level: 5 };
    assert.deepEqual(approve(rebuild), rebuild);
    assert.deepEqual(approve(rebuild, { features: traits }), rebuild);
    const other = { species: "Human", features: [] };
    assert.deepEqual(approve(other), other);
  });

  test(`${ruleset}: reject erased, duplicate, malformed and misplaced Draconic Ancestry`, () => {
    for (const choices of [[], [black, black], [gold, black], ["Draconic Ancestry: Pink (Dragonborn)"],
      [gold, "Draconic Ancestry: Black"], ["Draconic Ancestry: Schwarz (Dragonborn)"]]) {
      assert.throws(() => approve({ features: [...traits, ...choices] }), /ungültige Felder/);
    }
    assert.throws(() => approve({ species: "Elf" }), /ungültige Felder/);
    assert.throws(() => approve({ ruleset: "other" }), /ungültige Felder/);
    assert.throws(() => approve({ features: [gold] }, { species: "Elf", features: [] }), /ungültige Felder/);
  });
}

test("rebuilds retract wings on lost eligibility or zero HP, not on unrelated or queued changes", () => {
  const current = { ...makeSheet(makeRequest({}), { species: "Dragonborn", level: 5 }),
    usesUsed: { "Draconic Flight": 1, "Draconic Flight:active": 1, "Breath Weapon": 2 } };
  for (const change of [{ species: "Elf" }, { level: 4 }, { ruleset: "5e-2014" }, { maxHp: 4, currentHp: 0 }]) {
    assert.deepEqual(formRebuildFields(current, change), { "usesUsed.Draconic Flight:active": 0 });
  }
  for (const change of [{ level: 6 }, { currentHp: 1 }, { pendingEdit: makeRequest({ species: "Elf" }) }, { features: [] }]) {
    assert.deepEqual(formRebuildFields(current, change), {});
  }
  assert.deepEqual(formRebuildFields({ ...current, usesUsed: {} }, { species: "Elf" }), {});
});

test("approving an unrelated change preserves legacy Land cantrips and level-two Spores references", () => {
  const request = makeRequest({ skillProficiencies: ["History"] });
  for (const ruleset of ["2014", "5e-2014"] as const) {
    for (const fields of [
      { subclass: LAND_CIRCLE, landBonusCantrip: "Guidance" },
      { subclass: "Circle of Spores", sporesPackId: "testpack".padEnd(20, "1") },
    ]) {
      const current = makeSheet(request, { ...fields, level: 2, ruleset: ruleset as Character["ruleset"],
        landTerrain: undefined, landRestCampaign: undefined });
      assert.deepEqual(pendingEditFields(current, request, "player"), request.changes);
    }
  }
});

test("old-tagged 2014 Humans cannot receive a 2024 Versatile feat in review", () => {
  const request = makeRequest({ humanOriginFeat: { feat: "Alert" } });
  const current = makeSheet(request, { species: "Human", ruleset: "2014" as Character["ruleset"],
    landTerrain: undefined, landRestCampaign: undefined });
  assert.throws(() => pendingEditFields(current, request, "player"), /ungültige Felder/);
});
