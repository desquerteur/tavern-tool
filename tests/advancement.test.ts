import { test } from "node:test";
import assert from "node:assert/strict";
import { localeStore } from "../src/i18n/locale.ts";
import { checkAdvancement, checkFeatPolicy, hpScope, levelReleased, lockedHpValue, staleAdvancement, type HpLock } from "../src/lib/advancement.ts";
import type { Character } from "../src/lib/types.ts";
import type { RollRecord } from "../src/lib/rolls.ts";

const sheet: Character = {
  ownerId: "player", name: "Arin", ruleset: "5e-2024", className: "Bard", subclass: "College of Lore",
  level: 6, species: "Human", background: "Sage", campaignId: "group", rollScope: "campaign:group",
  abilities: { str: 10, dex: 12, con: 14, int: 10, wis: 10, cha: 16 },
  ac: 11, currentHp: 28, maxHp: 45, tempHp: 0, speed: 30, notes: "",
  spells: ["Light"], equipment: [], skillProficiencies: [], features: [], savingThrows: [],
};
const gain = { level: 7, ac: 11, currentHp: 35, maxHp: 52 };
const magicInitiate = { ability: "cha", cantrip1: "Fire Bolt", cantrip2: "Light", spell: "Shield" } as const;
const loreSpells: [string, string] = ["Fireball", "Haste"];

test("advance exactly once against reviewed state; reject a same-level overwrite, skip or level 21", () => {
  checkAdvancement(sheet, sheet, gain);
  assert.throws(() => checkAdvancement({ ...sheet, ...gain }, sheet, gain), { message: staleAdvancement });
  for (const level of [6, 8, 7.5, NaN]) assert.throws(() => checkAdvancement(sheet, sheet, { level }));
  const capped = { ...sheet, level: 20 };
  assert.throws(() => checkAdvancement(capped, capped, { level: 21 }));
});

test("ordinary, Lore, Initiate and combined advancement share all conflict checks", () => {
  for (const extra of [{}, { loreSpells }, { magicInitiate }, { loreSpells, magicInitiate }]) {
    const patch = { ...gain, ...extra };
    const conflicts: Partial<Character>[] = [
      { campaignId: "other" }, { rollScope: "solo:draft" }, { className: "Wizard" }, { ruleset: "5e-2014" },
      { currentHp: 7 }, { maxHp: 46 }, { ac: 13 }, { abilities: { ...sheet.abilities, con: 15 } },
      { pendingLevelUp: true }, { equipment: ["Shield"] }, { spells: ["Haste"] }, { preparedSpells: ["Light"] },
      { features: ["Tough"] }, { expertise: ["Arcana"] }, { background: "Acolyte" }, { loreSpells }, { magicInitiate },
    ];
    for (const change of conflicts) {
      assert.throws(() => checkAdvancement({ ...sheet, ...change }, sheet, patch), { message: staleAdvancement });
    }
    const unrelated = { ...sheet, notes: "Updated", tempHp: 4, slotsUsed: { 1: 1 }, updatedAt: 123,
      abilities: { cha: 16, str: 10, int: 10, dex: 12, con: 14, wis: 10 } };
    checkAdvancement(unrelated, sheet, patch);
  }
});

test("first subclass and choice backfills do not require a level or overwrite unrelated play", () => {
  const prior = { ...sheet, subclass: undefined };
  checkAdvancement(prior, prior, { subclass: "College of Lore", loreSpells });
  assert.throws(() => checkAdvancement(sheet, prior, { subclass: "College of Lore" }));
  for (const patch of [{ loreSpells }, { magicInitiate }]) {
    checkAdvancement({ ...sheet, currentHp: 20 }, sheet, patch);
    assert.throws(() => checkAdvancement({ ...sheet, ...patch }, sheet, patch));
  }
  assert.throws(() => checkAdvancement({ ...sheet, spells: ["Fireball"] }, sheet, { loreSpells }));
  assert.throws(() => checkAdvancement({ ...sheet, background: "Acolyte" }, sheet, { magicInitiate }));
});

test("a locked HP roll must match character, campaign, key, die and total", () => {
  const lock: HpLock = { scope: { kind: "campaign", uid: "player", campaignId: "group" },
    key: "hero_hp7", characterId: "hero", sides: 8 };
  const roll: RollRecord = { uid: "player", campaignId: "group", characterId: "hero", key: lock.key,
    sides: 8, dice: [4], total: 4, label: "HP", reset: false };
  assert.equal(lockedHpValue(roll, lock), 4);
  const target = { ...lock, targetClass: "Bard", startingClass: "Monk" };
  assert.throws(() => lockedHpValue(roll, target));
  assert.throws(() => lockedHpValue({ ...roll, advancementClass: "Monk" }, target));
  assert.equal(lockedHpValue({ ...roll, advancementClass: "Bard" }, target), 4);
  assert.equal(lockedHpValue(roll, { ...target, targetClass: "Monk" }), 4);
  assert.throws(() => lockedHpValue(undefined, lock));
  for (const change of [{ reset: true }, { uid: "another" }, { key: "hero_hp6" }, { campaignId: null },
    { characterId: "other" }, { sides: 10 }, { sides: 6 }, { dice: [4, 4] }, { drop: 0 }, { total: 5 },
    ...[0, 9, 4.5].map(total => ({ total, dice: [total] }))]) {
    assert.throws(() => lockedHpValue({ ...roll, ...change }, lock));
  }
});

test("campaign level, XP and explicit releases are rechecked against the current total", () => {
  assert.equal(levelReleased(sheet, "milestone", 6), false);
  assert.equal(levelReleased(sheet, "milestone", 7), true);
  assert.equal(levelReleased({ ...sheet, xp: 22999 }, "xp", 7), false);
  assert.equal(levelReleased({ ...sheet, xp: 23000 }, "xp", 6), true);
  assert.equal(levelReleased({ ...sheet, pendingLevelUp: true }, "xp", 6), true);
  assert.equal(levelReleased({ level: 20, pendingLevelUp: true }), false);
});

test("active table owns advancement rolls, not a former campaign or original solo draft", () => {
  for (const rollScope of ["solo:original", "campaign:former", undefined]) {
    assert.deepEqual(hpScope({ ...sheet, rollScope }, "id"), { kind: "campaign", uid: "player", campaignId: "group" });
  }
  assert.deepEqual(hpScope({ ...sheet, campaignId: undefined }, "id"), { kind: "solo", uid: "player", scope: "id" });
  assert.deepEqual(hpScope({ ...sheet, campaignId: undefined, rollScope: "solo:draft" }, "id"),
    { kind: "solo", uid: "player", scope: "draft" });
});

test("disabling feats during a review blocks new choices, not previous feats or class training", ctx => {
  const prior = { ...sheet, features: ["Alert (Feat)"] };
  const gained = { ...gain, features: [...prior.features, "Alert (Feat)"] };
  const previous = localeStore.get();
  ctx.after(() => localeStore.choose(previous));
  for (const locale of ["de", "en", "de"] as const) {
    localeStore.choose(locale);
    assert.throws(() => checkFeatPolicy(prior, gained, false),
      locale === "de" ? /Talente sind nicht mehr erlaubt/ : /Feats are no longer allowed/);
  }
  checkFeatPolicy(prior, gained, true);
  checkFeatPolicy(prior, { ...gain, features: [...prior.features, "Defense (Fighting Style)"] }, false);
  checkFeatPolicy(prior, gain, false);
});
