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
