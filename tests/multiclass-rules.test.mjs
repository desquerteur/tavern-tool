// Run sequentially with the other demo-tavern suites (they clear the shared emulator).
import assert from "node:assert/strict";
import { before, after, beforeEach, test } from "node:test";
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertFails as deny, assertSucceeds as allow } from "@firebase/rules-unit-testing";
import { writeBatch, deleteField, serverTimestamp, Timestamp, doc, getDoc, setDoc, setLogLevel, updateDoc } from "firebase/firestore";

setLogLevel("silent");
let env;
const path = "users/player/characters/hero";
const camp = "campaigns/table";
const ref = (user, key = path) => doc(env.authenticatedContext(user).firestore(), key);
const patch = (data, user = "player") => updateDoc(ref(user), data);
const settings = data => updateDoc(ref("dm", camp), data);
const scores = { str: 12, dex: 13, con: 14, int: 13, wis: 13, cha: 13 };
const base = { ownerId: "player", level: 2, className: "Fighter", abilities: scores, features: [], spells: [] };
const wizard = { features: [], spells: ["Shield"] };
const tracks = (fighter = 2, mage = 1, last = "Wizard", row = wizard) => ({
  order: ["Fighter", "Wizard"], last, levels: { Fighter: fighter, Wizard: mage }, secondary: { Wizard: row },
});
const enter = { level: 3, progression: tracks() };
const multi = { ...base, ...enter };
const seed = (data, campaignId = "table") => env.withSecurityRulesDisabled(ctx =>
  setDoc(doc(ctx.firestore(), path), campaignId ? { ...data, campaignId } : data));

before(async () => {
  env = await initializeTestEnvironment({ projectId: "demo-tavern",
    firestore: { rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8") } });
});
after(() => env?.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), camp), {
    ownerId: "dm", members: ["dm", "player", "other"], level: 20, settings: { multiclass: true },
  }));
  await seed(base);
});

test("solo, locked, DM, subsequent tracks and return to starter", async () => {
  await deny(patch(enter, "other"));
  await allow(patch(enter));
  await allow(patch({ level: 4, progression: tracks(2, 2) }, "dm"));
  await allow(patch({ level: 5, progression: tracks(3, 2, "Fighter"), subclass: "Champion" }));
  const third = { order: ["Fighter", "Wizard", "Cleric"], last: "Cleric",
    levels: { Fighter: 3, Wizard: 2, Cleric: 1 }, secondary: { Wizard: wizard, Cleric: { features: [], spells: [] } } };
  await allow(patch({ level: 6, progression: third }));
  await seed(base, null);
  await allow(patch(enter));
});

test("default off, free-edit, DM and allowlists cannot bypass policy; play still works", async () => {
  for (const policy of [{}, { multiclass: false, freeEdit: true },
    { multiclass: true, allowedClasses: ["Wizard"] }, { multiclass: true, allowedClasses: ["Fighter"] }]) {
    await settings({ settings: policy });
    await deny(patch(enter));
    await deny(patch(enter, "dm"));
  }
  await settings({ settings: { multiclass: true, allowedClasses: ["Fighter", "Wizard"] } });
  await allow(patch(enter));
  await settings({ settings: {} });
  await deny(patch({ level: 4, progression: tracks(2, 2) }));
  await allow(patch({ currentHp: 3 }));
  await allow(patch({ currentHp: 4 }, "dm"));
});

test("milestones, XP and one-use DM releases", async () => {
  await settings({ level: 2 });
  await deny(patch(enter));
  await deny(patch({ ...enter, pendingLevelUp: true }));
  await allow(patch({ pendingLevelUp: true }, "dm"));
  await deny(patch(enter));
  await allow(patch({ ...enter, pendingLevelUp: false }));
  await settings({ "settings.progression": "xp" });
  await deny(patch({ level: 4, progression: tracks(2, 2) }));
  await allow(patch({ xp: 2700 }, "dm"));
  await allow(patch({ level: 4, progression: tracks(2, 2) }));
});

test("entry checks all classes against old scores, including alternate Fighter ability", async () => {
  for (const abilities of [{ ...scores, dex: 12 }, { ...scores, int: 12 }, { ...scores, int: "13" }]) {
    await seed({ ...base, abilities });
    await deny(patch(enter));
    await deny(patch({ ...enter, abilities: scores }));
  }
  await seed({ ...base, abilities: { ...scores, str: 13, dex: 10 } });
  await allow(patch(enter));
  await seed({ ...multi, abilities: { ...scores, int: 12 } });
  await deny(patch({ level: 4, progression: { ...tracks(), order: ["Fighter", "Wizard", "Monk"], last: "Monk",
    levels: { Fighter: 2, Wizard: 1, Monk: 1 }, secondary: { Wizard: wizard, Monk: { features: [], spells: [] } } } }));
});

test("no create, pending, first subclass, attach, simultaneous rebuild or malformed entry", async () => {
  const copy = ref("player", "users/player/characters/copy");
  await deny(setDoc(copy, multi));
  await deny(setDoc(copy, { ...base, pendingLevelUp: true }));
  await deny(patch({ pendingEdit: { changes: enter } }));
  await deny(patch({ subclass: "Champion", progression: tracks() }));
  await deny(patch({ ...enter, savingThrows: ["int"] }));
  await deny(patch({ ...enter, features: ["extra"] }));
  await deny(patch({ ...enter, level: 4 }));
  for (const progression of [tracks(1, 2), tracks(2, 2), tracks(2, 1, "Fighter"),
    { ...tracks(), secondary: {} }, { ...tracks(), other: true }, tracks(2, 1, "Wizard", { ...wizard, level: 4 }),
    { order: ["Fighter", "Fake"], last: "Fake", levels: { Fighter: 2, Fake: 1 }, secondary: { Fake: wizard } }]) {
    await deny(patch({ level: 3, progression }));
  }
  await seed(base, null);
  await deny(patch({ ...enter, campaignId: "table" }));
});

test("solo copy must match its source; attachment checks actual class list", async () => {
  await seed(multi);
  const copy = ref("player", "users/player/characters/copy");
  const data = { ...multi, name: "Copy", copiedFrom: "hero" };
  await deny(setDoc(copy, { ...data, level: 8 }));
  await deny(setDoc(copy, { ...data, progression: tracks(1, 2) }));
  await deny(setDoc(copy, { ...data, campaignId: "table" }));
  await allow(setDoc(copy, data));
  await settings({ settings: {} });
  await deny(updateDoc(copy, { campaignId: "table" }));
  await settings({ settings: { multiclass: true, allowedClasses: ["Fighter"] } });
  await deny(updateDoc(copy, { campaignId: "table" }));
  await settings({ settings: { multiclass: true } });
  await allow(updateDoc(copy, { campaignId: "table" }));
});

test("no flattening, reordering, two-track changes or total-level unlocks", async () => {
  await seed(multi, null);
  await deny(patch({ progression: deleteField() }));
  await deny(patch({ level: 4 }));
  await deny(patch({ className: "Rogue" }));
  await deny(patch({ subclass: "Champion" }));
  await deny(patch({ "progression.secondary.Wizard.features": ["arbitrary"] }));
  await deny(patch({ level: 4, progression: { ...tracks(2, 2), order: ["Wizard", "Fighter"] } }));
  await deny(patch({ level: 4, progression: tracks(1, 3) }));
  await deny(patch({ level: 4, progression: tracks(3, 1, "Fighter", { ...wizard, spells: [] }) }));
  await deny(patch({ level: 4, progression: tracks(2, 2), abilities: { ...scores, int: 15 } }));
  await deny(patch({ level: 4, progression: tracks(2, 2, "Wizard", { ...wizard, subclass: "Evoker" }) }));
  await deny(patch({ level: 4, progression: tracks(2, 2), subclass: "Champion" }));
  await deny(patch({ level: 4, progression: tracks(3, 1, "Fighter"),
    weaponMasteries: ["greatsword", "flail", "javelin", "longbow"] }));
  await allow(patch({ level: 4, progression: tracks(3, 1, "Fighter"), subclass: "Champion" }));
  await allow(patch({ level: 5, progression: tracks(4, 1, "Fighter"), abilities: { ...scores, dex: 15 },
    weaponMasteries: ["greatsword", "flail", "javelin", "longbow"] }));
  await seed({ ...multi, level: 20, progression: tracks(19, 1) }, null);
  await deny(patch({ level: 21, progression: tracks(19, 2) }));
});

test("a secondary Wizard's Long Rest changes only its cantrip, never other progression", async () => {
  const row = { ...wizard, spells: ["Light", "Message", "Fire Bolt", "Shield"], preparedSpells: ["Shield"] };
  const progression = {
    order: ["Fighter", "Wizard", "Cleric"], levels: { Fighter: 2, Wizard: 1, Cleric: 1 }, last: "Cleric",
    secondary: { Wizard: row, Cleric: { features: [], spells: ["Guidance"] } },
  };
  const data = { ...multi, progression, level: 4, ruleset: "5e-2024", maxHp: 25, currentHp: 15,
    hitDiceSpent: { 10: 2, 6: 1, 8: 0 }, hitDiceUsed: 3, usesUsed: { "Arcane Recovery": 1, custom: 2 },
    slotsUsed: { 1: 1 }, spellCasts: { Shield: 1 }, concentration: "Light" };
  const key = "progression.secondary.Wizard.spells";
  const rest = {
    [key]: ["Light", "Mage Hand", "Fire Bolt", "Shield"], currentHp: 25, tempHp: 0, slotsUsed: {},
    spellCasts: {}, concentration: "", usesUsed: { custom: 2 }, deathSaves: { success: 0, fail: 0 },
    exhaustion: 0, hitDiceSpent: data.hitDiceSpent, hitDiceUsed: 3, pendingHitDiceRecovery: 2, updatedAt: 123,
  };
  await seed(data);
  await deny(patch({ [key]: rest[key] }));
  await deny(patch(rest, "other"));
  for (const extra of [
    { spells: ["Light"] }, { "progression.order": ["Fighter", "Cleric", "Wizard"] },
    { "progression.last": "Wizard" }, { "progression.levels.Wizard": 2 },
    { "progression.secondary.Cleric.spells": [] }, { "progression.secondary.Wizard.preparedSpells": [] },
    { "progression.secondary.Wizard.features": ["extra"] }, { "progression.secondary.Wizard.subclass": "Evoker" },
    { [key]: ["Light", "Mage Hand", "Mending", "Shield"] }, { [key]: ["Light", "Charm Person", "Fire Bolt", "Shield"] },
    { pendingHitDiceRecovery: 5 }, { usesUsed: {} }, { concentration: "Light" },
  ]) await deny(patch({ ...rest, ...extra }, "dm"));
  await allow(patch(rest));

  await seed({ ...data, ruleset: "5e-2014" });
  await deny(patch(rest, "dm"));
  await seed(data);
  await settings({ "settings.rest.playersMayRest": false });
  await deny(patch(rest));
  await allow(patch(rest, "dm"));
  await seed(data);
  await settings({ members: ["dm", "other"] });
  await deny(patch(rest, "dm"));
});

const masteryHero = {
  ...base, level: 7, ruleset: "5e-2024", weaponMasteries: ["flail", "maul", "longbow"],
  progression: {
    order: ["Fighter", "Barbarian", "Rogue", "Ranger", "Paladin", "Wizard"], last: "Wizard",
    levels: { Fighter: 2, Barbarian: 1, Rogue: 1, Ranger: 1, Paladin: 1, Wizard: 1 },
    secondary: {
      Barbarian: { features: [], weaponMasteries: ["greataxe", "club"] },
      Rogue: { features: [], weaponMasteries: ["rapier", "shortbow"] },
      Ranger: { features: [], weaponMasteries: ["spear", "dart"] },
      Paladin: { features: [], weaponMasteries: ["lance", "sickle"] }, Wizard: wizard,
    },
  },
  currentHp: 12, maxHp: 32, slotsUsed: { 1: 1 }, spellCasts: { Shield: 1 }, concentration: "Light",
  usesUsed: { Rage: 1, custom: 2 },
};
const masteryRest = {
  currentHp: 32, tempHp: 0, slotsUsed: {}, spellCasts: {}, concentration: "", usesUsed: { custom: 2 },
  deathSaves: { success: 0, fail: 0 }, exhaustion: 0, hitDiceSpent: {}, hitDiceUsed: 0, pendingHitDiceRecovery: 0, updatedAt: 123,
};
const rogueKinds = "progression.secondary.Rogue.weaponMasteries";
const barbKinds = "progression.secondary.Barbarian.weaponMasteries";
const fighterKinds = "progression.secondary.Fighter.weaponMasteries";

const masteryPatch = (data, user = "player") => {
  const target = ref(user);
  return writeBatch(target.firestore).update(target, data)
    .set(doc(target, "history", "mastery"), { checkedAt: serverTimestamp() }).commit();
};

test("one owner Long Rest can exchange all five mastery tracks, including kinds released by another", async () => {
  await seed(masteryHero);
  await allow(masteryPatch({ ...masteryRest, weaponMasteries: ["flail", "maul", "rapier"],
    [rogueKinds]: ["dagger", "whip"], [barbKinds]: ["greataxe", "mace"],
    "progression.secondary.Ranger.weaponMasteries": ["longbow", "club"],
    "progression.secondary.Paladin.weaponMasteries": ["spear", "dart"] }));
  // An unrelated legacy overlap must not prevent another track from exchanging a kind.
  await seed({ ...masteryHero, weaponMasteries: ["flail", "maul", "club"] }, null);
  await allow(masteryPatch({ ...masteryRest, [rogueKinds]: ["dagger", "whip"] }));
});

test("secondary mastery exchanges enforce the rest, policy, class lists, counts and track isolation", async () => {
  const change = { [rogueKinds]: ["dagger", "whip"] };
  const rest = { ...masteryRest, ...change };
  await seed(masteryHero);
  await deny(masteryPatch(change));
  await deny(patch(rest));
  await deny(setDoc(ref("player", path + "/history/mastery"), { checkedAt: serverTimestamp() }));
  await deny(masteryPatch(rest, "other"));
  await deny(masteryPatch(rest, "dm"));
  for (const extra of [
    { [rogueKinds]: ["dagger"] }, { [rogueKinds]: ["dagger", "dagger"] },
    { [rogueKinds]: ["dagger", "longsword"] }, { [rogueKinds]: ["dagger", "maul"] },
    { [rogueKinds]: ["dagger", "spear"] }, { [barbKinds]: ["club", "whip"] },
    { [barbKinds]: ["club", "sling"] }, { [barbKinds]: ["mace", "glaive"] },
    { weaponMasteries: ["flail", "maul", "whip"] }, { weaponMasteries: ["flail", "glaive", "mace"] },
    { weaponMasteries: deleteField() }, { "progression.last": "Rogue" }, { "progression.levels.Rogue": 2 },
    { "progression.secondary.Rogue.features": ["bonus"] }, { "progression.secondary.Wizard.spells": [] },
    { "progression.secondary.Wizard.weaponMasteries": ["mace"] }, { "progression.secondary.Ranger": deleteField() },
    { "progression.secondary.Barbarian.weaponMasteries": [] }, { "progression.secondary.Fighter": {} },
    { className: "Rogue" }, { maxHp: 80 }, { pendingHitDiceRecovery: 8 }, { usesUsed: {} },
    { slotsUsed: { 1: 1 } }, { concentration: "Light" }, { tempHp: 4 }, { spellCasts: { Shield: 1 } },
  ]) await deny(masteryPatch({ ...rest, ...extra }));
  await deny(patch({ ...masteryRest, weaponMasteries: ["flail", "maul", "spear"] }));
  await settings({ "settings.rest.playersMayRest": false });
  await deny(masteryPatch(rest));
  await settings({ "settings.rest.playersMayRest": true });
  await allow(masteryPatch(rest));
  const later = { ...masteryRest, [rogueKinds]: ["dagger", "shortbow"] };
  await deny(patch(later)); // A previous check cannot be replayed.
  await allow(masteryPatch(later));
  await seed({ ...masteryHero, ruleset: "5e-2014" }, null);
  await deny(masteryPatch(rest));
});

test("a non-martial starter cannot fill a secondary track; Fighter uses class level and swaps one", async () => {
  const fighter = (kinds, level = 1) => ({ ...base, className: "Wizard", level: level + 4,
    progression: { order: ["Wizard", "Fighter"], levels: { Wizard: 4, Fighter: level }, last: "Fighter",
      secondary: { Fighter: { features: [], weaponMasteries: kinds } } } });
  const kinds = ["club", "mace", "dart", "spear"];
  const rest = { ...masteryRest, usesUsed: {}, [fighterKinds]: ["club", "mace", "dart", "longbow"] };
  await seed(fighter([]));
  await deny(patch({ [fighterKinds]: ["club"] }));
  await deny(patch({ ...rest, [fighterKinds]: ["club"] }));
  await seed(fighter(kinds));
  await deny(patch(rest));
  await seed(fighter(kinds, 4));
  await deny(patch({ ...rest, [fighterKinds]: ["club", "mace", "flail", "longbow"] }));
  await allow(patch(rest));
});

test("secondary preparation is isolated play for the owner and current DM, even at a locked table", async () => {
  const key = "progression.secondary.Wizard.preparedSpells";
  const spells = ["Light", "Shield", "Alarm", "Sleep", "Grease", "Mage Armor"];
  const progression = {
    order: ["Fighter", "Wizard", "Cleric"], levels: { Fighter: 2, Wizard: 1, Cleric: 1 }, last: "Cleric",
    secondary: { Wizard: { ...wizard, spells }, Cleric: { features: [], spells: ["Guidance"] } },
  };
  const sheet = { ...multi, progression, level: 4, spells: ["Charm Person"], spellCasts: { Shield: 1 },
    slotsUsed: { 1: 1 }, pendingLevelUp: true, updatedAt: 1 };
  await seed(sheet);
  await settings({ settings: { multiclass: false, freeEdit: false, rest: { playersMayRest: false } } });
  await deny(patch({ [key]: ["Shield"] }, "other"));
  await allow(patch({ [key]: spells.slice(1, 5), updatedAt: 2 }));
  for (const invalid of [[], "Shield", ["Shield", "Shield"], ["Light"], ["Charm Person"], ["Guidance"],
    ["Fireball"], spells.slice(1), deleteField()]) await deny(patch({ [key]: invalid }));
  for (const extra of [
    { updatedAt: "now" }, { updatedAt: deleteField() }, { currentHp: 1 }, { slotsUsed: {} }, { spellCasts: {} },
    { pendingLevelUp: false }, { className: "Rogue" }, { campaignId: null }, { preparedSpells: [] },
    { "progression.last": "Wizard" }, { "progression.order": ["Fighter", "Cleric", "Wizard"] },
    { "progression.levels.Wizard": 2 }, { "progression.secondary.Cleric.preparedSpells": ["Guidance"] },
    { "progression.secondary.Wizard.spells": ["Shield"] }, { "progression.secondary.Wizard.features": ["extra"] },
    { "progression.secondary.Wizard.savantSpells": { first: "Magic Missile", second: "Thunderwave" } },
  ]) await deny(patch({ [key]: ["Shield"], ...extra }, "dm"));
  await allow(patch({ [key]: ["Shield"] }, "dm"));
  await settings({ members: ["dm", "other"] });
  await deny(patch({ [key]: ["Alarm"] }, "dm"));
  await seed(sheet, null);
  await deny(patch({ [key]: ["Alarm"] }, "dm"));
  await allow(patch({ [key]: ["Alarm"] }));
});

test("secondary preparation uses the Wizard track, edition and existing Evoker choices", async () => {
  const key = "progression.secondary.Wizard.preparedSpells";
  const pair = { first: "Magic Missile", second: "Thunderwave" };
  const row = { ...wizard, subclass: "Evoker", savantSpells: pair };
  const sheet = { ...multi, level: 5, progression: tracks(2, 3, "Fighter", row) };
  await seed(sheet);
  await allow(patch({ [key]: ["Shield", pair.first, pair.second] }));
  await deny(patch({ [key]: ["Fireball"] }));
  for (const invalid of [
    { className: "Wizard" }, { ruleset: "5e-2014" },
    { progression: tracks(2, 3, "Wizard", { ...row, subclass: "School of Evocation" }) },
    { progression: tracks(3, 2, "Wizard", row) }, { progression: tracks(5, 0, "Wizard", row) },
  ]) {
    await seed({ ...sheet, ...invalid });
    await deny(patch({ [key]: [pair.first] }));
  }
  await seed({ ...multi, progression: { order: ["Fighter", "Cleric"], levels: { Fighter: 2, Cleric: 1 },
    last: "Cleric", secondary: { Cleric: { features: [], spells: ["Bless"] } } } });
  await deny(patch({ "progression.secondary.Cleric.preparedSpells": ["Bless"] }));
  await deny(patch({ [key]: ["Shield"] }));
});

test("2014 secondary preparation caps even an expanded spellbook at Wizard level plus ten", async () => {
  const key = "progression.secondary.Wizard.preparedSpells";
  const spells = ["Shield", "Charm Person", "Alarm", "Burning Hands", "Detect Magic", "Disguise Self",
    "Grease", "Mage Armor", "Sleep", "Magic Missile", "Thunderwave", "Find Familiar"];
  await seed({ ...multi, ruleset: "5e-2014", progression: tracks(2, 1, "Wizard", { ...wizard, spells }) }, null);
  await allow(patch({ [key]: spells.slice(0, 11) }));
  await deny(patch({ [key]: spells }));
});

test("secondary Evoker uses class tier and cannot rewrite the original picks", async () => {
  const pair = { first: "Magic Missile", second: "Thunderwave" };
  const evoker = { ...wizard, subclass: "Evoker", savantSpells: pair };
  const step = (l, row) => patch({ level: 2 + l, progression: tracks(2, l, "Wizard", row) });
  await seed({ ...multi, level: 4, progression: tracks(2, 2) });
  await deny(step(3, { ...evoker, savantSpells: { ...pair, 5: "Fireball" } }));
  await allow(step(3, evoker));
  await deny(step(4, { ...evoker, savantSpells: { ...pair, first: "Shatter" } }));
  await allow(step(4, evoker));
  await allow(step(5, { ...evoker, savantSpells: { ...pair, 5: "Fireball" } }));
});

test("starter Evoker/Sage locked advancement within the expression budget", async () => {
  const pair = { first: "Magic Missile", second: "Thunderwave" };
  const magicInitiate = { ability: "int", cantrip1: "Fire Bolt", cantrip2: "Light", spell: "Shield" };
  const progression = { order: ["Wizard", "Fighter"], levels: { Wizard: 4, Fighter: 1 }, last: "Fighter",
    secondary: { Fighter: { features: [], spells: [] } } };
  await seed({ ...base, level: 5, className: "Wizard", subclass: "Evoker", background: "Sage", magicInitiate,
    progression, savantSpells: pair, pendingLevelUp: true });
  await deny(patch({ level: 6, progression: { ...progression, levels: { Wizard: 4, Fighter: 2 } },
    pendingLevelUp: false, savantSpells: { ...pair, 5: "Fireball" } }));
  await allow(patch({ level: 6, progression: { ...progression, last: "Wizard", levels: { Wizard: 5, Fighter: 1 } },
    pendingLevelUp: false, savantSpells: { ...pair, 5: "Fireball" }, magicInitiate: { ...magicInitiate, cantrip1: "Ray of Frost" } }));
});

const sage = { ability: "int", cantrip1: "Fire Bolt", cantrip2: "Light", spell: "Shield" };
const versatile = { feat: "Magic Initiate", list: "Cleric",
  picks: { ability: "wis", cantrip1: "Sacred Flame", cantrip2: "Guidance", spell: "Bless" } };
const dual = { ...base, species: "Human", ruleset: "5e-2024", background: "Sage", magicInitiate: sage,
  humanOriginFeat: versatile, spellCasts: { Bless: 1 }, usesUsed: { "Versatile: Magic Initiate": 1 } };
const swaps = { magicInitiate: { ...sage, cantrip2: "Message" },
  humanOriginFeat: { ...versatile, picks: { ...versatile.picks, cantrip2: "Mending" } } };

test("dual Initiate: locked starter Evoker/Sage and Bard advance their class choices within budget", async () => {
  const pair = { first: "Magic Missile", second: "Thunderwave" };
  for (const [sheet, picks] of [
    [{ className: "Wizard", subclass: "Evoker", level: 4, savantSpells: pair },
      { savantSpells: { ...pair, 5: "Fireball" } }],
    [{ className: "Bard", subclass: "College of Lore", level: 6, loreSpells: ["Light", "Fireball"] },
      { loreSpells: ["Polymorph", "Fireball"] }],
  ]) {
    const { className, level } = sheet;
    const progression = { order: [className, "Fighter"], levels: { [className]: level, Fighter: 1 },
      last: "Fighter", secondary: { Fighter: { features: [], spells: [] } } };
    await seed({ ...dual, ...sheet, progression, level: level + 1, pendingLevelUp: true });
    const advance = { ...picks, ...swaps, level: level + 2, pendingLevelUp: false, spells: ["Dispel Magic"],
      progression: { ...progression, last: className, levels: { [className]: level + 1, Fighter: 1 } } };
    await deny(patch({ ...advance, humanOriginFeat: { feat: "Alert" } }));
    await allow(patch(advance));
  }
});

test("dual Initiate: locked Ranger entry and secondary Hunter keep table, track and replacement checks", async () => {
  const ranger = { features: ["Favored Enemy"], spells: ["Alarm", "Goodberry"],
    weaponMasteries: ["club", "dagger"], skill: "Animal Handling" };
  const progression = (level, row) => ({ order: ["Cleric", "Ranger"], levels: { Cleric: 2, Ranger: level },
    last: "Ranger", secondary: { Ranger: row } });
  await seed({ ...dual, className: "Cleric", currentHp: 4, maxHp: 17, slotsUsed: { 1: 1 } });
  const entry = { ...swaps, level: 3, currentHp: 12, maxHp: 25, updatedAt: 1, progression: progression(1, ranger) };
  await settings({ level: 2 });
  await deny(patch(entry));
  await settings({ level: 20, "settings.allowedClasses": ["Cleric"] });
  await deny(patch(entry));
  await settings({ "settings.allowedClasses": ["Cleric", "Ranger"] });
  await deny(patch({ ...entry, humanOriginFeat: { ...versatile, picks: { ...versatile.picks, ability: "cha" } } }));
  await deny(patch({ ...entry, humanOriginFeat: deleteField() }));
  await allow(patch(entry)).catch(e => { throw new Error("Dual Ranger entry", { cause: e }); });
  const second = { ...ranger, spells: [...ranger.spells, "Fog Cloud"] };
  await allow(patch({ level: 4, progression: progression(2, second) }));
  const hunter = { ...second, subclass: "Hunter", hunterChoices: { prey: "Horde Breaker" },
    spells: [...second.spells, "Longstrider"] };
  const advance = { level: 5, progression: progression(3, hunter), magicInitiate: sage, humanOriginFeat: versatile };
  await deny(patch({ ...advance, progression: progression(3, { ...hunter, skill: "Nature" }) }));
  await deny(patch({ ...advance, humanOriginFeat: { ...versatile, picks: { ...versatile.picks, spell: "Bane" } } }));
  await allow(patch(advance));
});

const checked = data => {
  const target = ref("player");
  return writeBatch(target.firestore).update(target, data)
    .set(doc(target,"history","initiates"), { checkedAt: serverTimestamp() }).commit();
};
test("later Initiate: only the advancing track grants a Lesson or ASI", async () => {
  const marker = "Lessons of the First Ones: Magic Initiate (Eldritch Invocation)";
  const feat = "Magic Initiate (Feat)";
  const cleric = { className: "Warlock", level: 0, picks: versatile.picks };
  const study = { className: "Warlock", level: 4, picks: sage };
  const next = (level, features, changes = {}) => ({ level: 2 + level, progression: {
    order: ["Fighter", "Warlock"], last: "Warlock", levels: { Fighter: 2, Warlock: level },
    secondary: { Warlock: { features, spells: [], ...(level >= 3 && { subclass: "Fiend Patron" }) } },
  }, ...changes });
  await deny(checked(next(1, [marker], { laterInitiates: { Cleric: cleric } })));
  await allow(patch(next(1, [])));
  await deny(checked(next(2, [marker, feat], { laterInitiates: { Wizard: study } })));
  await deny(checked(next(2, [], { laterInitiates: { Cleric: cleric } })));
  await deny(patch(next(2, [marker], { laterInitiates: { Cleric: cleric } })));
  await allow(checked(next(2, [marker], { laterInitiates: { Cleric: cleric } })));
  await deny(checked(next(3, [])));
  await allow(checked(next(3, [marker])));
  await deny(checked(next(4, [marker, feat], { laterInitiates: { Cleric: cleric, Wizard: { ...study, className: "Fighter" } } })));
  await allow(checked(next(4, [marker, feat], { laterInitiates: { Cleric: cleric, Wizard: study } })));
  await deny(checked(next(5, [marker], { laterInitiates: { Cleric: cleric } })));
  await allow(checked(next(5, [feat], { laterInitiates: { Wizard: study } })));
});

test("triple Initiate: locked Ranger entry and Hunter advancement fit the expression budget", async () => {
  const grant = { className: "Fighter", level: 4,
    picks: { ability: "wis", cantrip1: "Druidcraft", cantrip2: "Guidance", spell: "Entangle" } };
  const laterInitiates = { Druid: grant };
  await seed({ ...dual, level: 4, subclass: "Champion", features: ["Magic Initiate (Feat)"], laterInitiates });
  const ranger = { features: ["Favored Enemy"], spells: ["Alarm", "Goodberry"],
    weaponMasteries: ["club", "dagger"], skill: "Animal Handling" };
  const step = (level, row) => ({ level: level + 4, progression: { order: ["Fighter", "Ranger"],
    last: "Ranger", levels: { Fighter: 4, Ranger: level }, secondary: { Ranger: row } } });
  const replaced = { Druid: { ...grant, picks: { ...grant.picks, cantrip2: "Message" } } };
  await allow(checked({ ...step(1, ranger), ...swaps, laterInitiates: replaced }));
  await allow(checked(step(2, ranger)));
  const hunter = { ...ranger, subclass: "Hunter", hunterChoices: { prey: "Horde Breaker" } };
  await allow(checked({ ...step(3, hunter), magicInitiate: sage, humanOriginFeat: versatile, laterInitiates }));
});

test("mixed dice recovery respects campaign self-rest policy; DM can issue a choice", async () => {
  const rest = { slotsUsed: {}, usesUsed: {}, spellCasts: {}, concentration: "", pendingHitDiceRecovery: 1,
    hitDiceSpent: { 6: 1, 10: 1 }, hitDiceUsed: 2 };
  await seed({ ...multi, usesUsed: { "Channel Divinity:Cleric": 1 } });
  await settings({ "settings.rest.playersMayRest": false });
  await deny(patch(rest));
  await allow(patch(rest, "dm"));
  await allow(patch({ pendingHitDiceRecovery: 0, hitDiceSpent: { 6: 0, 10: 1 }, hitDiceUsed: 1 }));
  await settings({ "settings.rest.playersMayRest": true });
  await deny(patch({ ...rest, pendingHitDiceRecovery: 4 }));
  await allow(patch(rest));
});

test("older Evoker without a Savant map advances without retroactive picks", async () => {
  const progression = { order: ["Wizard", "Fighter"], levels: { Wizard: 3, Fighter: 1 }, last: "Fighter",
    secondary: { Fighter: { features: [], spells: [] } } };
  await seed({ ...base, level: 4, className: "Wizard", subclass: "Evoker", progression });
  const step = (l, extra = {}) => patch({ level: l + 1,
    progression: { ...progression, last: "Wizard", levels: { Wizard: l, Fighter: 1 } }, ...extra });
  await deny(step(4, { savantSpells: { first: "Magic Missile", second: "Thunderwave" } }));
  await allow(step(4));
  await allow(step(5, { savantSpells: { 5: "Fireball" } }));
});

test("mixed Hunter short rest recharges Pact and Fighter counters but no other slots or claims", async () => {
  const progression = { order: ["Ranger", "Warlock", "Fighter"], levels: { Ranger: 3, Warlock: 1, Fighter: 2 },
    last: "Fighter", secondary: { Warlock: wizard, Fighter: { features: [], spells: [] } } };
  await seed({ ...base, level: 6, className: "Ranger", subclass: "Hunter", progression,
    hunterChoices: { prey: "Colossus Slayer" }, slotsUsed: { pact: 1, 1: 1 },
    usesUsed: { "Action Surge": 1, "Second Wind": 2, "Favored Enemy": 1, custom: 2 } });
  const rest = { hunterRestAt: serverTimestamp(), hunterChoices: { prey: "Horde Breaker" },
    slotsUsed: { pact: 0, 1: 1 }, usesUsed: { "Action Surge": 0, "Second Wind": 1, "Favored Enemy": 1, custom: 2 } };
  await deny(patch({ ...rest, slotsUsed: { pact: 0, 1: 0 } }));
  for (const key of ["Second Wind", "Favored Enemy", "custom"]) {
    await deny(patch({ ...rest, usesUsed: { ...rest.usesUsed, [key]: 0 } }));
  }
  await allow(patch(rest));
});

const hunterKey = "progression.secondary.Ranger.hunterChoices";
const hunterSwap = { prey: "Horde Breaker", defense: "Multiattack Defense" };
const secondaryHunter = (ranger, fighter = 4) => ({
  ...base, ruleset: "5e-2024", level: fighter + ranger + 1,
  progression: { order: ["Fighter", "Ranger", "Warlock"], last: "Warlock",
    levels: { Fighter: fighter, Ranger: ranger, Warlock: 1 },
    secondary: { Ranger: { subclass: "Hunter", features: [], spells: ["Alarm"],
      hunterChoices: { prey: "Colossus Slayer", ...(ranger >= 7 && { defense: "Escape the Horde" }) } },
      Warlock: { features: [], spells: [] } } },
  usesUsed: { "Action Surge": 1, "Second Wind": 2, "Favored Enemy": 1, custom: 2 },
  slotsUsed: { pact: 1, 1: 1 },
});

test("locked Hunter Long Rests can clear only unlocked, chosen Elven Lineage casts", async () => {
  const third = "Elven Lineage 3", fifth = "Elven Lineage 5";
  const marker = "Elven Lineage: Drow | int | Insight | Dancing Lights (Elf)";
  const hero = { ...secondaryHunter(3, 1), species: "Elf", features: ["Alert (Feat)", marker, "Other"],
    usesUsed: { [third]: 1, [fifth]: 1, custom: 2 } };
  const choice = { hunterRestAt: serverTimestamp(), [hunterKey]: { prey: "Horde Breaker" } };
  const long = { ...choice, slotsUsed: {}, spellCasts: {}, concentration: "", usesUsed: { custom: 2 } };
  for (const change of [{ species: "Human" }, { level: 4 }, { features: [] }, { features: [marker, marker] },
    { features: [marker.replace("Dancing Lights", "Light")] }, { features: ["Other~" + marker] },
    { features: [marker, " elven Lineage : broken"] }]) {
    await seed({ ...hero, ...change });
    await deny(patch(long));
  }
  await seed(hero);
  await deny(patch({ ...choice, ["usesUsed." + third]: 0 }));
  await deny(patch({ ...long, usesUsed: { custom: 2, [third]: 0 } }));
  await deny(patch({ ...long, usesUsed: {} }));
  await allow(patch(long, "dm")).catch(e => { throw new Error("Drow DM: " + e.message); });
  await seed(hero);
  await allow(patch(long)).catch(e => { throw new Error("Drow owner: " + e.message); });
  await seed({ ...hero, features: ["Elven Lineage: High Elf | wis | Perception | Light (Elf)"] });
  await allow(patch(long)).catch(e => { throw new Error("High Elf: " + e.message); });
  const primary = { hunterRestAt: serverTimestamp(), hunterChoices: { prey: "Horde Breaker" },
    slotsUsed: {}, spellCasts: {}, concentration: "", usesUsed: { custom: 2 } };
  await seed({ ...base, species: "Elf", usesUsed: hero.usesUsed, className: "Ranger", subclass: "Hunter", level: 3,
    hunterChoices: { prey: "Colossus Slayer" }, features: ["Elven Lineage: Wood Elf | cha | Survival | Druidcraft (Elf)"] });
  await deny(patch(primary));
  await allow(patch({ ...primary, usesUsed: { custom: 2, [fifth]: 1 } })).catch(e => { throw new Error("Wood Elf: " + e.message); });
});

test("locked secondary Hunter Long Rests reset only unlocked, chosen Fiendish Legacy casts", async () => {
  const third = "Fiendish Legacy 3", fifth = "Fiendish Legacy 5";
  const marker = "Fiendish Legacy: Abyssal | int | Small (Tiefling)";
  const hero = { ...secondaryHunter(3, 1), species: "Tiefling", features: ["Alert (Feat)", marker, "Other"],
    usesUsed: { [third]: 1, [fifth]: 1, custom: 2 } };
  const choice = { hunterRestAt: serverTimestamp(), [hunterKey]: { prey: "Horde Breaker" } };
  const long = { ...choice, slotsUsed: {}, spellCasts: {}, concentration: "", usesUsed: { custom: 2 } };
  for (const change of [
    { species: "Human" }, { level: 4 }, { ruleset: "5e-2014" },
    ...[[], [marker, marker], [marker, " fiendish\u00a0Legacy : broken"], ["Other~" + marker],
      [marker.replace("Abyssal", "Drow")], [marker.replace("int", "dex")], [marker.replace("Small", "Large")]]
      .map(features => ({ features })),
    ...[-1, 0.5, 2, "1"].map(used => ({ usesUsed: { ...hero.usesUsed, [third]: used } })),
    { usesUsed: { ...hero.usesUsed, [fifth]: 2 } },
    { usesUsed: { ...hero.usesUsed, "Infernal Legacy 3": 1 } },
  ]) {
    await seed({ ...hero, ...change });
    await deny(patch(long));
  }
  await seed(hero);
  await deny(patch({ ...choice, ["usesUsed." + third]: deleteField() }));
  await deny(patch({ ...long, usesUsed: { custom: 2, [third]: 0 } }));
  await deny(patch({ ...long, usesUsed: {} }));
  await allow(patch(long));
  await seed({ ...hero, features: ["Fiendish Legacy: Chthonic | wis | Medium (Tiefling)"] });
  await allow(patch(long, "dm"));
  await seed({ ...hero, features: ["Fiendish Legacy: Infernal | cha | Medium (Tiefling)"] });
  await allow(patch({ ...long, pendingHitDiceRecovery: 0, updatedAt: 123 }));
  const primary = { ...base, className: "Ranger", subclass: "Hunter", level: 3, species: "Tiefling",
    features: [marker], usesUsed: hero.usesUsed, hunterChoices: { prey: "Colossus Slayer" } };
  await seed(primary);
  const rest = { hunterRestAt: serverTimestamp(), hunterChoices: { prey: "Horde Breaker" },
    slotsUsed: {}, spellCasts: {}, concentration: "", usesUsed: { custom: 2, [fifth]: 1 } };
  await allow(patch(rest));
});

test("2014 mixed dice recovery resets only unlocked Infernal Legacy casts without a revised marker", async () => {
  const third = "Infernal Legacy 3", fifth = "Infernal Legacy 5";
  const hero = { ...multi, ruleset: "5e-2014", species: "Tiefling", hitDiceSpent: { 6: 1, 10: 2 },
    usesUsed: { [third]: 1, [fifth]: 1, custom: 2 } };
  const rest = { pendingHitDiceRecovery: 1, slotsUsed: {}, spellCasts: {}, concentration: "", usesUsed: { custom: 2 } };
  const early = { ...rest, usesUsed: { custom: 2, [fifth]: 1 } };
  for (const change of [
    { species: "Human" }, { ruleset: "5e-2024" }, { level: 2 },
    { features: ["Fiendish Legacy: Infernal | cha | Medium (Tiefling)"] }, { features: [" fiendish legacy :"] },
    { usesUsed: { ...hero.usesUsed, [third]: 2 } }, { usesUsed: { ...hero.usesUsed, "Fiendish Legacy 3": 1 } },
  ]) {
    await seed({ ...hero, ...change });
    await deny(patch(early));
  }
  await seed(hero);
  await deny(patch(rest));
  await allow(patch(early));
  await seed({ ...hero, ruleset: "2014" });
  await deny(patch(rest));
  await allow(patch(early));
  await seed({ ...hero, level: 5, progression: tracks(4, 1), hitDiceSpent: { 6: 1, 10: 4 } });
  await deny(patch({ ...rest, usesUsed: {} }));
  await allow(patch({ ...rest, pendingHitDiceRecovery: 2 }));
});

test("locked Hunter Long Rests clear only a revised Forest Gnome's valid Speak with Animals counter", async () => {
  const key = "Gnomish Lineage";
  const marker = "Gnomish Lineage: Forest Gnome | int (Gnome)";
  const rock = "Gnomish Lineage: Rock Gnome | int (Gnome)";
  const hero = { ...secondaryHunter(3, 1), species: "Gnome", features: ["Alert (Feat)", marker, "Other"],
    usesUsed: { [key]: 3, custom: 2 } }; // Total level 5: proficiency bonus 3.
  const choice = { hunterRestAt: serverTimestamp(), [hunterKey]: { prey: "Horde Breaker" } };
  const long = { ...choice, slotsUsed: {}, spellCasts: {}, concentration: "", usesUsed: { custom: 2 } };
  for (const change of [
    { species: "Rock Gnome" }, { ruleset: "5e-2014" }, { species: "Human" },
    ...[[], [rock], [marker, marker], [marker, rock], [marker, " gnomish Lineage : broken"],
      ["gnomish\u00a0lineage:", marker], [marker.replace("int", "dex")], [marker + " "], ["Other~" + marker]]
      .map(features => ({ features })),
    ...[-1, 0.5, 4, "1"].map(used => ({ usesUsed: { [key]: used, custom: 2 } })),
    { usesUsed: { ...hero.usesUsed, "Elven Lineage 3": 1 } },
  ]) {
    await seed({ ...hero, ...change });
    await deny(patch(long));
  }
  await seed(hero);
  await deny(patch({ ...choice, ["usesUsed." + key]: deleteField() }));
  await deny(patch({ ...long, usesUsed: { custom: 2, [key]: 0 } }));
  await deny(patch({ ...long, usesUsed: {} }));
  await deny(patch(long, "other"));
  await allow(patch(long));
  await seed({ ...hero, features: [marker.replace("int", "wis")] });
  await allow(patch(long, "dm"));
  await seed({ ...hero, features: [marker.replace("int", "cha")] });
  await allow(patch(long));
});

test("locked Hunter rests can only clear Stonecunning for a revised Dwarf on a Long Rest", async () => {
  const hero = { ...secondaryHunter(3, 1), species: "Dwarf", usesUsed: { Stonecunning: 3, custom: 2 } };
  const choice = { hunterRestAt: serverTimestamp(), [hunterKey]: { prey: "Horde Breaker" } };
  const long = { ...choice, slotsUsed: {}, spellCasts: {}, concentration: "", usesUsed: { custom: 2 } };
  await seed({ ...hero, species: "Elf" });
  await deny(patch(long));
  await seed(hero);
  await deny(patch({ ...choice, "usesUsed.Stonecunning": 0 }));
  await deny(patch({ ...long, usesUsed: { custom: 2, Stonecunning: 1 } }));
  await deny(patch({ ...long, usesUsed: {} }));
  await allow(patch(long, "dm"));
});

for (const [species, trait] of [["Goliath", "Large Form"], ["Dragonborn", "Draconic Flight"]]) {
  const active = trait + ":active";
  test(`locked Hunter rests can end ${trait} but cannot refund it early or erase unrelated counters`, async () => {
    const hero = { ...secondaryHunter(3, 1), species,
      usesUsed: { [trait]: 1, [active]: 1, custom: 2 } };
    const choice = { hunterRestAt: serverTimestamp(), [hunterKey]: { prey: "Horde Breaker" } };
    const short = { ...choice, [`usesUsed.${active}`]: 0 };
    const long = { ...choice, slotsUsed: {}, spellCasts: {}, concentration: "", usesUsed: { custom: 2 } };
    for (const change of [{ species: species === "Dragonborn" ? "Goliath" : "Dragonborn" }, { level: 4 }]) {
      await seed({ ...hero, ...change });
      await deny(patch(short));
      await deny(patch(long));
    }
    await seed({ ...hero, usesUsed: { [active]: 1, custom: 2 } });
    await deny(patch(short));
    await seed(hero);
    await deny(patch({ ...short, [`usesUsed.${trait}`]: 0 }));
    await deny(patch({ ...short, [`usesUsed.${active}`]: 2 }));
    await deny(patch({ ...long, usesUsed: { custom: 2, [active]: 1 } }));
    await deny(patch({ ...long, usesUsed: { custom: 2, [trait]: 1 } }));
    await deny(patch({ ...long, usesUsed: {} }));
    await allow(patch(short));
    await seed(hero);
    await allow(patch(long, "dm"));
  });
}

test("locked Hunter rests reset Relentless Rage only at Barbarian 11 and preserve custom counters", async () => {
  const hero = level => ({ ...base, ruleset: "5e-2024", className: "Ranger", subclass: "Hunter", level: level + 3,
    hunterChoices: { prey: "Colossus Slayer" }, usesUsed: { Rage: 2, "Relentless Rage": 4, custom: 2 },
    progression: { order: ["Ranger", "Barbarian"], last: "Barbarian", levels: { Ranger: 3, Barbarian: level },
      secondary: { Barbarian: { features: [], spells: [] } } } });
  const choice = { hunterRestAt: serverTimestamp(), hunterChoices: { prey: "Horde Breaker" } };
  const short = { ...choice, "usesUsed.Rage": 1, "usesUsed.Relentless Rage": 0 };
  const long = { ...choice, slotsUsed: {}, spellCasts: {}, concentration: "", usesUsed: { custom: 2 } };
  await seed(hero(10));
  await deny(patch(short));
  await deny(patch(long));
  await seed(hero(11));
  await deny(patch({ ...short, "usesUsed.Relentless Rage": 1 }));
  await deny(patch({ ...short, "usesUsed.custom": 0 }));
  await allow(patch(short));
  await seed(hero(11));
  await deny(patch({ ...long, usesUsed: {} }));
  await allow(patch(long));
});

for (const ruleset of ["5e-2014", "5e-2024"]) {
  test(ruleset + " mixed dice rest clears Relentless Rage on a locked Barbarian", async () => {
    const progression = { order: ["Barbarian", "Fighter"], levels: { Barbarian: 11, Fighter: 1 }, last: "Fighter",
      secondary: { Fighter: { features: [], spells: [] } } };
    await seed({ ...base, className: "Barbarian", level: 12, ruleset, progression,
      usesUsed: { "Relentless Rage": 3, Rage: 2, custom: 2 }, hitDiceSpent: { 12: 8, 10: 1 } });
    const rest = { pendingHitDiceRecovery: 6, slotsUsed: {}, spellCasts: {}, concentration: "" };
    await deny(patch({ ...rest, usesUsed: {} }));
    await allow(patch({ ...rest, usesUsed: { custom: 2 } }));
  });
}

test("Hunter Short Rest permits one Tireless step for Ranger 10, including secondary tracks", async () => {
  for (const primary of [true, false]) {
    const make = level => primary ? { ...base, className: "Ranger", level, ruleset: "5e-2024",
      subclass: "Hunter", hunterChoices: hunterSwap } : secondaryHunter(level);
    const rest = { hunterRestAt: serverTimestamp(), exhaustion: 2 };
    await seed({ ...make(9), exhaustion: 3 });
    await deny(patch(rest));
    await seed({ ...make(10), exhaustion: 6 });
    await deny(patch({ ...rest, exhaustion: 5 }));
    await seed({ ...make(10), exhaustion: 3 });
    for (const exhaustion of [0, 1, 4, deleteField()]) await deny(patch({ ...rest, exhaustion }));
    await allow(patch(rest));
  }
});

test("secondary Hunter short rest isolates the Ranger row, class level and recharge", async () => {
  await seed(secondaryHunter(3));
  const picks = { prey: hunterSwap.prey };
  const rest = { [hunterKey]: picks, hunterRestAt: serverTimestamp(),
    slotsUsed: { pact: 0, 1: 1 }, "usesUsed.Action Surge": 0, "usesUsed.Second Wind": 1 };
  await deny(patch({ [hunterKey]: picks }));
  await deny(patch({ [hunterKey]: picks }, "dm"));
  for (const bad of [hunterSwap, { prey: "Giant Killer" }, { ...picks, extra: true }, {}, deleteField()]) {
    await deny(patch({ ...rest, [hunterKey]: bad }));
  }
  for (const change of [{ hunterRestAt: Timestamp.fromMillis(7) }, { hunterChoices: picks },
    { "progression.levels.Ranger": 7 }, { "progression.order": ["Fighter", "Ranger"] },
    { "progression.last": "Ranger" }, { "progression.secondary.Warlock.features": ["Alert"] },
    { "progression.secondary.Ranger.spells": [] }, { "progression.secondary.Ranger.subclass": "Other" },
    { level: 9 }, { "usesUsed.Second Wind": 0 }, { "usesUsed.Favored Enemy": 0 }, { slotsUsed: {} }]) {
    await deny(patch({ ...rest, ...change }));
  }
  await allow(patch(rest));
  await allow(patch({ hunterRestAt: serverTimestamp() }));
});

for (const [starter, unlock] of [["Cleric", 2], ["Paladin", 3]]) {
  test("secondary Hunter short rest recharges only the correct " + starter + " starter counter", async () => {
    const other = starter === "Cleric" ? "Paladin" : "Cleric";
    const hero = secondaryHunter(3);
    const sheet = level => ({ ...hero, className: starter, level: level + 6,
      usesUsed: { "Channel Divinity": 2, ["Channel Divinity:" + starter]: 2, ["Channel Divinity:" + other]: 2 },
      progression: { order: [starter, "Ranger", other], last: other, levels: { [starter]: level, Ranger: 3, [other]: 3 },
        secondary: { Ranger: hero.progression.secondary.Ranger, [other]: { features: [], spells: [] } } } });
    const rest = { hunterRestAt: serverTimestamp(), "usesUsed.Channel Divinity": 1,
      ["usesUsed.Channel Divinity:" + other]: 1, [hunterKey]: { prey: hunterSwap.prey } };
    await seed(sheet(unlock - 1));
    await deny(patch(rest));
    await seed(sheet(unlock));
    await deny(patch({ ...rest, ["usesUsed.Channel Divinity:" + starter]: 1 }));
    await deny(patch({ ...rest, "usesUsed.Channel Divinity": 0 }));
    await allow(patch(rest));
    await allow(patch({ hunterRestAt: serverTimestamp(), "usesUsed.Channel Divinity": 0 }));
  });
}

test("secondary Hunter long rest respects policy, membership, complete picks and daily resets", async () => {
  await seed(secondaryHunter(7));
  await settings({ settings: { multiclass: false, rest: { playersMayRest: false } } });
  const rest = { [hunterKey]: hunterSwap, hunterRestAt: serverTimestamp(), slotsUsed: {},
    currentHp: 10, tempHp: 0, spellCasts: {}, concentration: "", usesUsed: { custom: 2 } };
  await deny(patch(rest));
  await deny(patch(rest, "other"));
  for (const bad of [{ prey: hunterSwap.prey }, { ...hunterSwap, defense: "Steel Will" },
    { ...hunterSwap, multiattack: "Volley" }]) {
    await deny(patch({ ...rest, [hunterKey]: bad }, "dm"));
  }
  await deny(patch({ ...rest, usesUsed: {} }, "dm"));
  await deny(patch({ ...rest, "progression.secondary.Ranger.skill": "Nature" }, "dm"));
  await allow(patch(rest, "dm"));
  await settings({ members: ["dm", "other"] });
  await deny(patch({ ...rest, [hunterKey]: { ...hunterSwap, defense: "Escape the Horde" } }, "dm"));
});

test("secondary Hunter requires a revised, active Ranger track and never repairs outside rest", async () => {
  const valid = secondaryHunter(7);
  const rest = { [hunterKey]: hunterSwap, hunterRestAt: serverTimestamp() };
  const other = secondaryHunter(7);
  other.progression.secondary.Ranger.subclass = "Other";
  const dormant = secondaryHunter(7);
  dormant.progression.order = ["Fighter", "Warlock"];
  for (const invalid of [{ ...valid, ruleset: "5e-2014" }, other, dormant, secondaryHunter(21)]) {
    await seed(invalid, null);
    await deny(patch(rest));
  }
  await seed(secondaryHunter(2), null);
  await deny(patch({ ...rest, [hunterKey]: { prey: hunterSwap.prey } }));
  delete valid.progression.secondary.Ranger.hunterChoices;
  await seed(valid, null);
  await deny(patch({ [hunterKey]: hunterSwap }));
  await deny(patch({ ...rest, [hunterKey]: { prey: hunterSwap.prey } }));
  await allow(patch(rest));
});

test("secondary Hunter transaction detects a different Ranger level or newer unchanged rest", async () => {
  await import("./ts-hooks.mjs");
  const { commitHunterChoice, hunterSnapshot } = await import("../src/lib/hunterPlay.ts");
  const target = ref("player");
  await seed(secondaryHunter(3));
  const snapshot = async () => hunterSnapshot((await getDoc(target)).data(), target.id);
  const stale = await snapshot();
  await seed(secondaryHunter(4, 3)); // Same total level, subclass and prey.
  const swap = expected => commitHunterChoice(target, expected, { prey: hunterSwap.prey }, "short", () => ({}));
  await assert.rejects(swap(stale), /nicht mehr aktuell/);
  const current = await snapshot();
  await commitHunterChoice(target, current, { prey: "Colossus Slayer" }, "short", () => ({}));
  await assert.rejects(swap(current), /nicht mehr aktuell/);
  await swap(await snapshot());
  const sheet = (await getDoc(target)).data();
  assert.deepEqual(sheet.progression.secondary.Ranger.hunterChoices, { prey: hunterSwap.prey });
  assert.equal(sheet.hunterChoices, undefined);
});

for (const legacy of [false, true]) {
  test("mixed dice recovery clears Open Hand uses but retains unrelated counters: " + (legacy ? 2014 : 2024), async () => {
    const progression = { order: ["Fighter", "Monk"], levels: { Fighter: 1, Monk: 6 }, last: "Monk",
      secondary: { Monk: { subclass: legacy ? "Way of the Open Hand" : "Warrior of the Open Hand", features: [], spells: [] } } };
    await seed({ ...base, ruleset: legacy ? "5e-2014" : "5e-2024", level: 7, progression,
      usesUsed: { "Wholeness of Body": 1, custom: 2 }, hitDiceSpent: { 8: 4, 10: 1 } }, null);
    const rest = { pendingHitDiceRecovery: 3, slotsUsed: {}, spellCasts: {}, concentration: "" };
    await deny(patch({ ...rest, usesUsed: {} }));
    await allow(patch({ ...rest, usesUsed: { custom: 2 } }));
  });
}

test("2014 mixed dice choice clears Ki but cannot remove daily or custom uses", async () => {
  const progression = { order: ["Monk", "Fighter"], levels: { Monk: 2, Fighter: 1 }, last: "Fighter",
    secondary: { Fighter: { features: [], spells: [] } } };
  await seed({ ...base, className: "Monk", ruleset: "5e-2014", level: 3, progression,
    usesUsed: { "Ki Points": 2, "Arcane Recovery": 1, custom: 2 }, hitDiceSpent: { 8: 1, 10: 1 } }, null);
  const rest = { pendingHitDiceRecovery: 1, slotsUsed: {}, spellCasts: {}, concentration: "" };
  await deny(patch({ ...rest, usesUsed: { custom: 2 } }));
  await deny(patch({ ...rest, usesUsed: { "Arcane Recovery": 1 } }));
  await allow(patch({ ...rest, usesUsed: { "Arcane Recovery": 1, custom: 2 } }));
});
test("divine preparation allows one track, never its cantrips, grants, other classes or unrelated state", async () => {
  const key = "progression.secondary.Cleric.spells";
  const can = ["Guidance", "Light", "Mending"];
  const spells = [...can, "Command", "Bless", "Healing Word", "Cure Wounds"];
  const row = { spells, features: [] };
  const progression = { order: ["Fighter", "Cleric", "Druid"], last: "Druid",
    levels: { Fighter: 6, Cleric: 1, Druid: 3 }, secondary: { Cleric: row, Druid: { spells: ["Guidance"], features: [] } } };
  const data = { ...base, level: 10, progression };
  const next = [...can, "Command", "Bless", "Healing Word", "Bane"];
  await seed(data);
  await settings({ settings: { multiclass: false, freeEdit: false, rest: { playersMayRest: false } } });
  await deny(patch({ [key]: next }, "other"));
  for (const bad of [next.slice(1), next.slice(0,-1), [...next, "Cure Wounds"], [...next, "Guidance"],
    ["Mending", "Guidance", "Light", ...next.slice(3)], ["Thaumaturgy", ...next.slice(1)],
    ...["Shield", "Aid", "Command", "Light", "Custom", 1].map(n => [...next.slice(0,-1), n])]) {
    await deny(patch({ [key]: bad }));
  }
  for (const extra of [{ currentHp: 1 }, { slotsUsed: {} }, { spells: ["Shield"] },
    { "progression.levels.Cleric": 2 }, { "progression.secondary.Cleric.features": ["Extra"] },
    { "progression.secondary.Cleric.preparedSpells": [] }, { "progression.secondary.Druid.spells": [] }]) {
    await deny(patch({ [key]: next, ...extra }, "dm"));
  }
  await allow(patch({ [key]: next }));
  await allow(patch({ [key]: spells }, "dm"));
  await settings({ members: ["dm", "other"] });
  await deny(patch({ [key]: next }, "dm"));
  await seed({ ...data, ruleset: "5e-2014", progression: { ...progression, secondary: {
    ...progression.secondary, Cleric: { ...row, subclass: "Life Domain" } } } }, null);
  await deny(patch({ [key]: [...can, "Command", "Healing Word"] }));
  await allow(patch({ [key]: [...can, "Bless", "Cure Wounds", "Bane", "Healing Word"] }));
});

const landKey = "progression.secondary.Druid.landTerrain";
const secondaryLand = (druid = 3, fighter = 3) => ({
  ...base, ruleset: "5e-2024", level: fighter + druid + 1,
  slotsUsed: { 1: 1 }, usesUsed: { custom: 2, "Wild Shape": 1 }, spellCasts: { Shield: 1 }, concentration: "Web",
  progression: { order: ["Fighter", "Wizard", "Druid"], last: "Druid",
    levels: { Fighter: fighter, Wizard: 1, Druid: druid },
    secondary: { Wizard: wizard, Druid: { features: [], spells: ["Guidance", "Goodberry"],
      subclass: "Circle of the Land", landTerrain: "Polar" } } },
});
const landReset = { slotsUsed: {}, spellCasts: {}, usesUsed: { custom: 2 }, currentHp: 10, tempHp: 0,
  deathSaves: { success: 0, fail: 0 }, concentration: "", updatedAt: 1 };
const landSelf = { ...landReset, landRestAt: serverTimestamp(), [landKey]: "Arid" };
const landGrant = { ...landReset, landRestAt: serverTimestamp(), landRestCampaign: "table", concentration: deleteField() };
const landSpend = { landRestCampaign: null, [landKey]: "Tropical" };

test("secondary Land self-rest isolates one field, uses the current policy and permits keeping terrain", async () => {
  await seed(secondaryLand());
  await settings({ settings: { multiclass: false, freeEdit: true, rest: { playersMayRest: false } } });
  await deny(patch(landSelf));
  await settings({ "settings.rest.playersMayRest": true });
  await deny(patch(landSelf, "other"));
  await deny(patch(landSelf, "dm"));
  await deny(patch({ [landKey]: "Arid" }));
  for (const extra of [
    { landRestAt: Timestamp.fromMillis(7) }, { landRestCampaign: "table" }, { [landKey]: "Coast" },
    { [landKey]: deleteField() }, { landTerrain: "Arid" }, { campaignId: deleteField() },
    { "progression.levels.Druid": 4 }, { "progression.last": "Wizard" },
    { "progression.secondary.Wizard.spells": [] }, { "progression.secondary.Druid.spells": ["Shield"] },
    { spells: ["Shield"] }, { usesUsed: {} }, { concentration: "Web" }, { slotsUsed: { 1: 1 } },
    { spellCasts: { Shield: 1 } }, { pendingHitDiceRecovery: 8 },
  ]) await deny(patch({ ...landSelf, ...extra }));
  await allow(patch({ ...landSelf, pendingHitDiceRecovery: 1 }));
  await allow(patch(landSelf));
  await settings({ members: ["dm", "other"] });
  await deny(patch({ ...landSelf, [landKey]: "Temperate" }));
  await deny(patch(landGrant, "dm"));
});

test("secondary Land party rests issue one campaign-bound choice, including unchanged terrain", async () => {
  await seed(secondaryLand());
  await settings({ "settings.rest.playersMayRest": false });
  await deny(patch(landGrant));
  await deny(patch(landGrant, "other"));
  await deny(patch({ landRestCampaign: "table" }, "dm"));
  for (const extra of [{ landRestCampaign: "elsewhere" }, { landRestAt: Timestamp.fromMillis(7) },
    { [landKey]: "Arid" }, { usesUsed: {} }, { currentHp: 12, spells: ["Web"] }, { spellCasts: { Shield: 1 } }]) {
    await deny(patch({ ...landGrant, ...extra }, "dm"));
  }
  await allow(patch(landGrant, "dm"));
  await deny(patch(landSpend, "dm"));
  await deny(patch(landSpend, "other"));
  await deny(patch({ [landKey]: "Tropical" }));
  await deny(patch({ ...landSpend, "progression.secondary.Druid.features": ["Extra"] }));
  await deny(patch({ landRestCampaign: null, currentHp: 5 }));
  await allow(patch({ landRestCampaign: null }));
  await deny(patch(landSpend));
  await allow(patch(landGrant, "dm"));
  await allow(patch(landSpend));
  await deny(patch({ ...landSpend, [landKey]: "Temperate" }));
  await allow(patch(landGrant, "dm"));
  await settings({ members: ["dm", "other"] });
  await deny(patch({ landRestCampaign: null }));
  await deny(patch({ ...landSpend, [landKey]: "Temperate" }));
  await deny(patch({ campaignId: deleteField() }));
  await allow(patch({ campaignId: deleteField(), landRestCampaign: deleteField() }));
  await deny(patch({ ...landSpend, [landKey]: "Temperate" }));
});

test("secondary Land validates the active revised track and allows repair only at a rest after unlock", async () => {
  const other = secondaryLand();
  other.progression.secondary.Druid.subclass = "Other";
  const dormant = secondaryLand();
  dormant.progression.order = ["Fighter", "Wizard"];
  for (const invalid of [{ ...secondaryLand(), ruleset: "5e-2014" }, secondaryLand(2), secondaryLand(17), other, dormant]) {
    await seed(invalid);
    await deny(patch(landSelf));
    await deny(patch(landGrant, "dm"));
  }
  const low = secondaryLand(2);
  delete low.progression.secondary.Druid.subclass;
  delete low.progression.secondary.Druid.landTerrain;
  await seed(low, null);
  await allow(patch({ level: 7, progression: secondaryLand().progression }));
  const missing = secondaryLand();
  delete missing.progression.secondary.Druid.landTerrain;
  await seed(missing, null);
  await deny(patch({ [landKey]: "Polar" }));
  await deny(patch({ level: 8, progression: secondaryLand(4).progression }));
  await allow(patch(landSelf));
});

test("secondary Land rest checks both live recovery modes before using a captured patch", async () => {
  await import("./ts-hooks.mjs");
  const { commitLandTerrain, landChoiceSnapshot } = await import("../src/lib/landPlay.ts");
  await seed(secondaryLand());
  const target = ref("player");
  const before = (await getDoc(target)).data();
  const expected = landChoiceSnapshot(before, target.id);
  const rest = () => commitLandTerrain(target, expected, "Arid", () => landReset,
    { longRestHp: "all", longRestHitDice: "half" });
  await settings({ "settings.rest.longRestHp": "half" });
  await assert.rejects(rest(), /Rastregeln/);
  await settings({ "settings.rest.longRestHp": "all", "settings.rest.longRestHitDice": "all" });
  await assert.rejects(rest(), /Rastregeln/);
  assert.deepEqual((await getDoc(target)).data(), before);
  await settings({ "settings.rest.longRestHitDice": "half" });
  await rest();
  assert.equal((await getDoc(target)).data().progression.secondary.Druid.landTerrain, "Arid");
});

test("secondary Land release survives play and advancement but an open dialog cannot spend a newer grant", async () => {
  await import("./ts-hooks.mjs");
  const { commitLandTerrain, landChoiceSnapshot } = await import("../src/lib/landPlay.ts");
  const target = ref("player");
  const snapshot = async () => landChoiceSnapshot((await getDoc(target)).data());
  await seed(secondaryLand());
  await allow(patch(landGrant, "dm"));
  const stale = await snapshot();
  await allow(patch(landGrant, "dm"));
  await assert.rejects(commitLandTerrain(target, stale, "Arid"), /nicht mehr aktuell/);
  const oldLevel = await snapshot();
  await allow(patch({ level: 8, progression: secondaryLand(4).progression }));
  await assert.rejects(commitLandTerrain(target, oldLevel, "Arid"), /nicht mehr aktuell/);
  await allow(patch({ subclass: "Champion" }));
  await allow(patch({ currentHp: 5 }));
  await commitLandTerrain(target, await snapshot(), "Temperate");
  const saved = (await getDoc(target)).data();
  assert.equal(saved.progression.secondary.Druid.landTerrain, "Temperate");
  assert.equal(saved.landRestCampaign, null);
  assert.equal(saved.currentHp, 5);
  assert.equal(saved.landTerrain, undefined);
});

test("secondary Land Druid preserves fixed entries, excludes new temporary grants and caps level 19 at grade nine", async () => {
  const key = "progression.secondary.Druid.spells";
  const can = ["Guidance", "Druidcraft"];
  const first = ["Cure Wounds", "Healing Word", "Entangle", "Faerie Fire", "Goodberry", "Fog Cloud"];
  const row = { spells: [...can, ...first], features: [], subclass: "Circle of the Land", landTerrain: "Polar" };
  const seedDruid = (druid, level, ruleset = "5e-2024") => seed({ ...base, ruleset, level: level + 1,
    progression: { order: ["Fighter", "Druid"], last: "Fighter", levels: { Fighter: 1, Druid: level },
      secondary: { Druid: druid } } }, null);
  await seedDruid(row, 3);
  const next = [...can, ...first.slice(0,5), "Moonbeam"];
  await deny(patch({ [key]: [...next.slice(0,-1), "Call Lightning"] }));
  await allow(patch({ [key]: next }));
  await deny(patch({ [key]: row.spells }));
  await seedDruid({ ...row, landTerrain: "Coast", spells: [...can, "Mirror Image", "Goodberry"] }, 3, "5e-2014");
  await deny(patch({ [key]: [...can, "Moonbeam"] }));
  await allow(patch({ [key]: [...can, "Mirror Image", "Moonbeam"] }));
  await seedDruid({ spells: [...can, "Goodberry"], features: [] }, 19, "5e-2014");
  await allow(patch({ [key]: [...can, "Shapechange"] }));
});

const paladinKey = "progression.secondary.Paladin.spells";
const rangerKey = "progression.secondary.Ranger.spells";
const seedHalfCaster = (ruleset, name, level, spells, extra = {}) => seed({
  ...base, ruleset, abilities: { ...scores, str: 13 }, level: 3 + level,
  progression: { order: ["Fighter", name], last: name, levels: { Fighter: 3, [name]: level },
    secondary: { [name]: { features: [], spells, ...extra } } },
}, null);

test("2014 secondary Paladin can replace the whole list from level two, unlike a known-spell Ranger", async () => {
  const next = ["Bless", "Command"];
  await seedHalfCaster("5e-2014", "Paladin", 1, []);
  await deny(patch({ [paladinKey]: ["Bless"] }));
  await seedHalfCaster("5e-2014", "Ranger", 2, ["Alarm", "Goodberry"]);
  await deny(patch({ [rangerKey]: ["Alarm", "Cure Wounds"] }));
  await seedHalfCaster("5e-2014", "Paladin", 2, ["Heroism", "Cure Wounds"]);
  for (const bad of [[], ["Aid"], ["Searing Smite"], ["Goodberry"], ["Bless", "Bless"]]) {
    await deny(patch({ [paladinKey]: bad }));
  }
  await allow(patch({ [paladinKey]: next }));

  const fixed = ["Protection from Evil and Good", "Sanctuary"];
  await seedHalfCaster("5e-2014", "Paladin", 3, [...fixed, ...next], { subclass: "Oath of Devotion" });
  await deny(patch({ [paladinKey]: ["Heroism", "Cure Wounds"] }));
  await deny(patch({ [paladinKey]: fixed }));
  await allow(patch({ [paladinKey]: [...fixed, "Heroism", "Cure Wounds"] }));
});

test("2014 secondary Paladin bounds picks at half level rounded down plus ten and unlocks grade five at 17", async () => {
  const picks = ["Bless", "Command", "Cure Wounds", "Detect Evil and Good", "Detect Magic", "Divine Favor",
    "Heroism", "Purify Food and Drink", "Shield of Faith", "Aid", "Branding Smite", "Find Steed"];
  await seedHalfCaster("5e-2014", "Paladin", 5, ["Bless"]);
  await deny(patch({ [paladinKey]: [...picks, "Locate Object"] }));
  await allow(patch({ [paladinKey]: picks }));
  await seedHalfCaster("5e-2014", "Paladin", 16, ["Bless"]);
  await deny(patch({ [paladinKey]: ["Raise Dead"] }));
  await seedHalfCaster("5e-2014", "Paladin", 17, ["Bless"]);
  await allow(patch({ [paladinKey]: ["Raise Dead"] }));
});

test("2024 half-casters exchange exactly one ordinary preparation on one track, even at a locked table", async () => {
  const paladin = ["Bless", "Command"];
  const ranger = ["Alarm", "Goodberry"];
  const progression = { order: ["Fighter", "Paladin", "Ranger"], last: "Ranger",
    levels: { Fighter: 3, Paladin: 1, Ranger: 1 }, secondary: {
      Paladin: { features: [], spells: paladin }, Ranger: { features: [], spells: ranger },
    } };
  await seed({ ...base, abilities: { ...scores, str: 13 }, ruleset: "5e-2024", level: 5, progression });
  await settings({ settings: { multiclass: false, freeEdit: false, rest: { playersMayRest: false } } });
  const next = ["Bless", "Cure Wounds"];
  const swap = ["Alarm", "Cure Wounds"];
  await deny(patch({ [paladinKey]: next }, "other"));
  for (const [key, spells, wrongClass] of [[paladinKey, paladin, "Goodberry"], [rangerKey, ranger, "Bless"]]) {
    const [first, second] = spells;
    for (const bad of [[second, first], ["Cure Wounds", "Detect Magic"], [first], [...spells, "Cure Wounds"],
      [first, first], [first, wrongClass], [first, "Aid"], [first, "Guidance"], [first, "Custom"],
      [first, 1], "Cure Wounds", deleteField()]) {
      await deny(patch({ [key]: bad }));
    }
  }
  for (const extra of [{ [rangerKey]: swap }, { currentHp: 1 }, { "progression.levels.Paladin": 2 },
    { "progression.secondary.Paladin.features": ["Extra"] }, { "progression.secondary.Paladin.preparedSpells": next }]) {
    await deny(patch({ [paladinKey]: next, ...extra }, "dm"));
  }
  await allow(patch({ [paladinKey]: next, updatedAt: 2 }));
  await allow(patch({ [rangerKey]: swap }, "dm"));
});

test("2024 secondary Paladin and Ranger preserve stored grants without counting or adding them", async () => {
  const fixed = ["Divine Smite", "Find Steed", "Shield of Faith"];
  const picks = ["Bless", "Command", "Cure Wounds", "Detect Magic", "Heroism", "Divine Favor"];
  const next = [...picks.slice(0, -1), "Shining Smite"];
  await seedHalfCaster("5e-2024", "Paladin", 5, [...fixed, ...picks], { subclass: "Oath of Devotion" });
  for (const bad of [fixed.slice(1), [...fixed, "Aid"], [...fixed].reverse()]) {
    await deny(patch({ [paladinKey]: [...bad, ...next] }));
  }
  await deny(patch({ [paladinKey]: [...fixed, ...picks.slice(0, -1), "Revivify"] }));
  await allow(patch({ [paladinKey]: [...fixed, ...next] }));

  const mark = "Hunter's Mark";
  await seedHalfCaster("5e-2024", "Ranger", 1, ["Alarm", "Goodberry"]);
  await deny(patch({ [rangerKey]: [mark, "Alarm", "Entangle"] }));
  await seedHalfCaster("5e-2024", "Ranger", 1, [mark, "Alarm", "Goodberry"]);
  await deny(patch({ [rangerKey]: ["Alarm", "Entangle"] }));
  await allow(patch({ [rangerKey]: [mark, "Alarm", "Entangle"] }));
  await seedHalfCaster("5e-2024", "Ranger", 1, ["Alarm"]);
  await deny(patch({ [rangerKey]: ["Alarm", "Entangle"] }));
});

test("secondary preparation fits the rules budget on a fully rested Dragonborn", async () => {
  const fixed = ["Divine Smite", "Find Steed", "Shield of Faith"];
  const picks = ["Bless", "Command", "Cure Wounds", "Detect Magic", "Heroism", "Divine Favor"];
  await seed({
    ...base, species: "Dragonborn", ruleset: "5e-2024", level: 8, maxHp: 60, currentHp: 60, tempHp: 0,
    slotsUsed: {}, spellCasts: {}, concentration: "", usesUsed: {}, deathSaves: { success: 0, fail: 0 },
    progression: { order: ["Fighter", "Paladin"], last: "Paladin", levels: { Fighter: 3, Paladin: 5 },
      secondary: { Paladin: { features: [], spells: [...fixed, ...picks], subclass: "Oath of Devotion" } } },
  });
  const spells = [...fixed, ...picks.slice(0, -1), "Shining Smite"];
  await allow(patch({ [paladinKey]: spells, updatedAt: 1 }));
});

test("old Ranger and Paladin sheets fill only the places previously used by class grants", async () => {
  const mark = "Hunter's Mark";
  await seedHalfCaster("5e-2024", "Ranger", 1, [mark, "Alarm"]);
  await deny(patch({ [rangerKey]: [mark, "Entangle", "Goodberry"] }));
  await allow(patch({ [rangerKey]: [mark, "Alarm", "Goodberry"] }));
  const old = ["Divine Smite", "Find Steed", "Shield of Faith", "Bless", "Command", "Heroism", "Detect Magic"];
  await seedHalfCaster("5e-2024", "Paladin", 5, old, { subclass: "Oath of Devotion" });
  await deny(patch({ [paladinKey]: [...old, "Cure Wounds"] }));
  await allow(patch({ [paladinKey]: [...old, "Cure Wounds", "Divine Favor"] }));
  await seedHalfCaster("5e-2024", "Paladin", 5, old.slice(1, -1), { subclass: "Oath of Devotion" });
  await deny(patch({ [paladinKey]: [...old.slice(1, -1), "Detect Magic", "Cure Wounds", "Divine Favor"] }));
});

test("revised Ranger entry fits the budget with skill, masteries, spells and prior casts", async () => {
  const b = { ...base, ruleset: "5e-2024", className: "Cleric", currentHp: 4, maxHp: 17,
    spellCasts: { "Healing Word": 1 }, slotsUsed: { 1: 1 }, abilities: { ...scores, dex: 14, wis: 14 } };
  const entry = { level: 3, currentHp: 12, maxHp: 25, updatedAt: 1, progression: {
    order: ["Cleric", "Ranger"], levels: { Cleric: 2, Ranger: 1 }, last: "Ranger",
    secondary: { Ranger: { features: ["Favored Enemy"], spells: ["Alarm", "Goodberry"],
      weaponMasteries: ["club", "dagger"], skill: "Animal Handling" } },
  } };
  for (const cid of [null, "table"]) {
    await seed(b, cid);
    const premature = structuredClone(entry);
    premature.progression.secondary.Ranger.hunterChoices = { prey: "Horde Breaker" };
    await deny(patch(premature));
    await allow(patch(entry));
  }
});

// 2024 Human Resourceful: a combined special Long Rest may also grant Heroic Inspiration.
// It can only set it to true; clearing stays on the ordinary toggle.
const resourceful = { species: "Human", ruleset: "5e-2024" };
const clearInspiration = [false, deleteField()];

test("Resourceful: ordinary mixed Hit Dice rests keep the inspiration toggle for owner and DM", async () => {
  const rest = { slotsUsed: {}, usesUsed: {}, spellCasts: {}, concentration: "", pendingHitDiceRecovery: 1,
    hitDiceSpent: { 6: 1, 10: 1 }, hitDiceUsed: 2, inspiration: true };
  await seed({ ...multi, ...resourceful, usesUsed: { "Channel Divinity:Cleric": 1 } });
  await allow(patch(rest));
  await seed({ ...multi, ...resourceful, usesUsed: { "Channel Divinity:Cleric": 1 } });
  await settings({ "settings.rest.playersMayRest": false });
  await deny(patch(rest));
  await allow(patch(rest, "dm"));
});

test("Resourceful: secondary Wizard rest with mixed Hit Dice grants, never clears, for owner, DM and solo", async () => {
  const row = { ...wizard, spells: ["Light", "Message", "Fire Bolt", "Shield"], preparedSpells: ["Shield"] };
  const progression = {
    order: ["Fighter", "Wizard", "Cleric"], levels: { Fighter: 2, Wizard: 1, Cleric: 1 }, last: "Cleric",
    secondary: { Wizard: row, Cleric: { features: [], spells: ["Guidance"] } },
  };
  const data = { ...multi, ...resourceful, progression, level: 4, maxHp: 25, currentHp: 15,
    hitDiceSpent: { 10: 2, 6: 1, 8: 0 }, hitDiceUsed: 3, usesUsed: { "Arcane Recovery": 1, custom: 2 },
    slotsUsed: { 1: 1 }, spellCasts: { Shield: 1 }, concentration: "Light" };
  const key = "progression.secondary.Wizard.spells";
  const rest = {
    [key]: ["Light", "Mage Hand", "Fire Bolt", "Shield"], currentHp: 25, tempHp: 0, slotsUsed: {},
    spellCasts: {}, concentration: "", usesUsed: { custom: 2 }, deathSaves: { success: 0, fail: 0 },
    exhaustion: 0, hitDiceSpent: data.hitDiceSpent, hitDiceUsed: 3, pendingHitDiceRecovery: 2, updatedAt: 123,
  };
  await seed(data);
  for (const inspiration of [false, "yes", null]) await deny(patch({ ...rest, inspiration }));
  await deny(patch({ ...rest, inspiration: true, pendingHitDiceRecovery: 5 }));
  await deny(patch({ ...rest, inspiration: true }, "other"));
  await allow(patch({ ...rest, inspiration: true }));
  await seed(data);
  await settings({ "settings.rest.playersMayRest": false });
  await deny(patch({ ...rest, inspiration: true }));
  await allow(patch({ ...rest, inspiration: true }, "dm"));
  for (const inspiration of clearInspiration) {
    await deny(patch({ ...rest, [key]: row.spells, inspiration }, "dm"));
  }
  await seed({ ...data, species: "Elf" });
  await deny(patch({ ...rest, inspiration: true }, "dm"));
  await allow(patch(rest, "dm"));
  await seed({ ...data, inspiration: true }, null);
  for (const inspiration of clearInspiration) await deny(patch({ ...rest, inspiration }));
  await allow(patch(rest));
  await seed(data, null);
  await allow(patch({ ...rest, inspiration: true }));
});

test("Resourceful: one owner Long Rest exchanges secondary masteries and grants inspiration", async () => {
  const rest = { ...masteryRest, [rogueKinds]: ["dagger", "whip"] };
  await seed({ ...masteryHero, ...resourceful });
  for (const inspiration of [false, "yes"]) await deny(masteryPatch({ ...rest, inspiration }));
  await deny(masteryPatch({ ...rest, inspiration: true }, "dm"));
  await allow(masteryPatch({ ...rest, inspiration: true }));
  await seed({ ...masteryHero, ...resourceful, inspiration: true });
  for (const inspiration of clearInspiration) await deny(masteryPatch({ ...rest, inspiration }));
  await seed({ ...masteryHero, species: "Orc" });
  await deny(masteryPatch({ ...rest, inspiration: true }));
  await allow(masteryPatch(rest));
  await seed({ ...masteryHero, ...resourceful }, null);
  await allow(masteryPatch({ ...rest, inspiration: true }));
});

test("Resourceful: secondary Hunter Long Rest grants inspiration for DM and owner; a Short Rest cannot", async () => {
  const hero = { ...secondaryHunter(7), ...resourceful };
  const rest = { [hunterKey]: hunterSwap, hunterRestAt: serverTimestamp(), slotsUsed: {},
    currentHp: 10, tempHp: 0, spellCasts: {}, concentration: "", usesUsed: { custom: 2 } };
  const short = { [hunterKey]: hunterSwap, hunterRestAt: serverTimestamp() };
  await seed(hero);
  await deny(patch({ ...short, inspiration: true }));
  await deny(patch({ ...short, inspiration: true, "usesUsed.Action Surge": 0 }, "dm"));
  await allow(patch(short));
  await seed(hero);
  await settings({ settings: { multiclass: false, rest: { playersMayRest: false } } });
  await deny(patch({ ...rest, inspiration: true }));
  await deny(patch({ ...rest, inspiration: false }, "dm"));
  await deny(patch({ ...rest, inspiration: true, "progression.secondary.Ranger.skill": "Nature" }, "dm"));
  await allow(patch({ ...rest, inspiration: true }, "dm"));
  for (const inspiration of clearInspiration) await deny(patch({ ...rest, inspiration }, "dm"));
  await seed({ ...hero, species: "Dwarf" });
  await deny(patch({ ...rest, inspiration: true }, "dm"));
  await seed(hero, null);
  await allow(patch({ ...rest, inspiration: true }));
});

test("Resourceful: secondary Land self-rest and DM release grant inspiration; spending the release cannot", async () => {
  const hero = { ...secondaryLand(), ...resourceful };
  await seed(hero);
  for (const inspiration of [false, "yes"]) await deny(patch({ ...landSelf, inspiration }));
  await deny(patch({ ...landSelf, inspiration: true }, "other"));
  await allow(patch({ ...landSelf, pendingHitDiceRecovery: 1, inspiration: true }));
  for (const inspiration of clearInspiration) await deny(patch({ ...landSelf, inspiration }));
  await seed(hero);
  await settings({ "settings.rest.playersMayRest": false });
  await deny(patch({ ...landSelf, inspiration: true }));
  await deny(patch({ ...landGrant, inspiration: false }, "dm"));
  await allow(patch({ ...landGrant, inspiration: true }, "dm"));
  for (const inspiration of clearInspiration) await deny(patch({ ...landGrant, inspiration }, "dm"));
  await seed(hero);
  await allow(patch(landGrant, "dm"));
  await deny(patch({ ...landSpend, inspiration: true }));
  await allow(patch(landSpend));
  await seed({ ...hero, species: "Gnome" });
  await deny(patch({ ...landGrant, inspiration: true }, "dm"));
  await allow(patch(landGrant, "dm"));
  await seed(hero, null);
  await allow(patch({ ...landSelf, inspiration: true }));
});