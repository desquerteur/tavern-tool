import { localeStore } from "../src/i18n/locale";
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import type { CampaignDoc } from "../src/lib/campaigns";
import type { Character } from "../src/lib/types";
import { pendingEditFields, reviewedPendingEdit } from "../src/lib/pendingEdits";

// No SDK initialization. Record writes against deterministic transaction snapshots in this test process.
const hooks = registerHooks({
  load(url, context, next) {
    if (url.endsWith("/src/lib/firebase.ts")) return {
      format: "module", shortCircuit: true,
      source: "export const db = { docs: new Map(), writes: new Map() };",
    };
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export const doc = (root, ...parts) => [typeof root === "string" ? root : "", ...parts].filter(Boolean).join("/");
        export const collection = doc, deleteField = () => "<delete>", serverTimestamp = () => "<server>";
        export const runTransaction = (db, callback) => callback({
          get: async path => ({ data: () => db.docs.get(path), exists: () => db.docs.has(path) }),
          update: (path, fields) => db.writes.set(path, fields), set: (path, data) => db.writes.set(path, data),
        });
        export const addDoc = async () => ({ id: "copy" });
        export const arrayRemove = null, arrayUnion = null, collectionGroup = null, deleteDoc = null,
          getDoc = null, getDocs = null, onSnapshot = null, query = null, setDoc = null, Timestamp = null,
          updateDoc = null, where = null, orderBy = null;
      `,
    };
    return next(url, context);
  },
});
const api = await import("../src/lib/campaigns");
const edit = await import("../src/lib/characters");
const { db } = await import("../src/lib/firebase") as unknown as {
  db: { docs: Map<string, unknown>; writes: Map<string, Record<string, unknown>> };
};
hooks.deregister();

const ch = {
  id: "p", name: "Rin", ownerId: "u", level: 5, className: "Fighter", species: "Elf",
  abilities: { str: 13, dex: 10, con: 13, int: 10, wis: 10, cha: 13 },
  background: "Sage", abilityMethod: "array", features: [], spells: [], maxHp: 41, currentHp: 1, tempHp: 6,
  progression: {
    order: ["Fighter", "Warlock"], last: "Warlock", levels: { Fighter: 3, Warlock: 2 },
    secondary: { Warlock: { features: ["Pact Magic"], spells: ["Hex"] } },
  },
} as Character & { id: string };
const allowed = { ...api.DEFAULT_SETTINGS, multiclass: true };
const restrictions = { ...allowed, allowedClasses: ["Fighter"], multiclass: false };
const target = "users/u/characters/p";
const card = api.refFromCharacter("u", ch);
const camp = { id: "a", settings: allowed, characterRefs: [card] } as CampaignDoc;
function seed(sheet: object, settings = allowed) {
  db.writes.clear();
  db.docs.clear();
  db.docs.set(target, sheet);
  db.docs.set("campaigns/a", { ...camp, settings });
}

test("all class restrictions appear in the join check and remain binding on fresh attachment and DM review", async () => {
  assert.deepEqual(api.checkCharacter(ch, restrictions, 5, { species: ["Elf"], backgrounds: ["Sage"] }),
    ["Multiclassing ist nicht erlaubt", "Klasse Warlock ist in dieser Kampagne nicht erlaubt"]);
  assert.throws(() => api.assertCampaignClasses({ ...ch, level: 6 }, allowed), /Gesamtstufe/);
  const before = localeStore.get();
  try {
    for (const [locale, expected] of [["de", /Hexenmeister/], ["en", /Warlock/]] as const) {
      localeStore.choose(locale);
      assert.throws(() => api.assertCampaignClasses({ ...ch, abilities: { ...ch.abilities, cha: 12 } }, allowed), expected);
      seed(ch, restrictions);
      await assert.rejects(api.attachCharacter("a", card), expected);
      db.docs.set("campaigns/a/requests/u__p", { className: "Fighter", classNames: ["Fighter", "Warlock"] });
      await assert.rejects(api.decideRequest("a", "u__p", "approved"), expected);
      assert.equal(db.writes.size, 0);
    }
  } finally { localeStore.choose(before); }
  seed(ch);
  await api.attachCharacter("a", { ...card, level: 1 });
  assert.deepEqual(db.writes.get("campaigns/a")?.characterRefs, [card]);
  assert.equal(db.writes.get(target)?.pendingLevelUp, "<delete>");
});

test("display language changes neither join request snapshots nor custom labels", () => {
  const previous = localeStore.get();
  try {
    const differences = () => api.checkCharacter(ch, restrictions, 4, { species: ["Elf"], backgrounds: ["Sage"] });
    localeStore.choose("de");
    const persisted = differences();
    assert.equal(api.campaignOption("classes", "Wizard"), "Magier");
    assert.equal(api.campaignOption("classes", "Dwarf"), "Dwarf");
    assert.equal(api.campaignOption("species", "Dwarf", "5e-2024"), "Zwerg");
    assert.equal(api.campaignOption("species", "Wizard"), "Wizard");
    assert.equal(api.campaignOption("species", "Hill Dwarf", "5e-2014"), "Hügelzwerg");
    assert.equal(api.campaignDifference("Hintergrund Wizard ist nicht erlaubt"), "Hintergrund Wizard ist nicht erlaubt");
    assert.equal(api.campaignDifference(persisted[0]), "Stufe 5 statt Kampagnenstufe 4");
    assert.equal(api.REST_VARIANTS.heroic.text, "Kurze Rast: 5 Minuten · Lange Rast: 1 Stunde");
    assert.equal(api.DEMO_CAMPAIGN.name, "Die Ruinen von Schattenfels");
    localeStore.choose("en");
    assert.deepEqual(differences(), persisted);
    assert.deepEqual(persisted.map((line) => api.campaignDifference(line)), [
      "Level 5 instead of campaign level 4", "Multiclassing is not allowed", "The Warlock class is not allowed in this campaign",
    ]);
    assert.equal(api.campaignDifference("Hintergrund Kräuterkundiger ist nicht erlaubt"), "Background not allowed: Kräuterkundiger");
    assert.equal(api.campaignDifference("My custom note"), "My custom note");
    assert.equal(api.REST_VARIANTS.heroic.text, "Short rest: 5 minutes · Long rest: 1 hour");
    assert.equal(api.DEMO_CAMPAIGN.name, "The Ruins of Shadowrock");
  } finally { localeStore.choose(previous); }
});

test("copies retain choices but no grants, provenance timestamps or spent counters", async () => {
  const source = { ...ch, campaignId: "a", pendingLevelUp: true, pendingHitDiceRecovery: 2,
    hitDiceSpent: { 8: 1 }, hunterRestAt: {}, slotsUsed: { pact: 2 }, usesUsed: { Rage: 1 } };
  const copy = await api.copyCharacter("u", source as typeof ch);
  assert.deepEqual(copy.progression, ch.progression);
  assert.equal(copy.currentHp, ch.maxHp);
  assert.equal(copy.tempHp, 0);
  for (const key of ["campaignId", "pendingLevelUp", "pendingHitDiceRecovery", "hitDiceSpent", "hunterRestAt", "slotsUsed", "usesUsed"]) {
    assert.equal(Object.hasOwn(copy, key), false, key);
  }
});

test("stale Builder edits cannot erase Arcanum completion or a changed spell list", async () => {
  const before = { ...ch, progression: undefined, className: "Warlock", level: 11 };
  seed({ ...before, features: ["True Seeing (Mystic Arcanum)"], spells: ["Hex"] });
  for (const changes of [{ features: ["Pact Magic"] }, { spells: ["Bane"] }]) {
    await assert.rejects(edit.updateCharacterFields("u", "p", changes, before), edit.BuilderConflict);
    await assert.rejects(edit.updateCharacterFields("u", "p", { pendingEdit: { changes } }, before), edit.BuilderConflict);
  }
  assert.equal(db.writes.size, 0);
  await edit.updateCharacterFields("u", "p", { name: "Renamed" }, before);
  assert.equal(db.writes.get(target)?.name, "Renamed");
});

test("a stale draft, direct rebuild and queued approval cannot flatten a multiclass sheet", async () => {
  const before = { ...ch, progression: undefined, level: 3 };
  const pendingEdit = { by: "u", changes: { className: "Wizard" }, at: 1 };
  seed(ch);
  await assert.rejects(edit.saveCharacter("u", before, "p"), edit.BuilderConflict);
  await assert.rejects(edit.updateCharacterFields("u", "p", { level: 4 }, before), edit.BuilderConflict);
  assert.throws(() => pendingEditFields({ ...ch, pendingEdit }, pendingEdit, "u"), /veraltet/);
  assert.equal(reviewedPendingEdit({ ...ch, pendingEdit }, pendingEdit), pendingEdit);
  assert.equal(db.writes.size, 0);
  seed({ ...before, currentHp: 14 });
  await edit.updateCharacterFields("u", "p", { name: "Chris" }, before);
  assert.equal(Object.hasOwn(db.writes.get(target)!, "currentHp"), false);
  seed({ ...before, pendingEdit, campaignId: "a" }, restrictions);
  const previous = localeStore.get();
  try {
    localeStore.choose("de");
    await assert.rejects(edit.applyPendingEdit("u", "p", pendingEdit, "dm"), /Magier/);
    localeStore.choose("en");
    await assert.rejects(edit.applyPendingEdit("u", "p", pendingEdit, "dm"), /Wizard/);
  } finally { localeStore.choose(previous); }
  assert.equal(db.writes.size, 0);
});

test("party short rest recharges Pact and class counters without touching other slots or spending dice", async () => {
  seed({ ...ch, campaignId: "a", slotsUsed: { pact: 2, 1: 1 },
    usesUsed: { "Action Surge": 1, "Second Wind": 2, "Magical Cunning": 1, Other: 3 } });
  assert.deepEqual(await api.restParty(camp, "short"), []);
  const patch = db.writes.get(target)!;
  assert.deepEqual(patch.slotsUsed, { pact: 0, 1: 1 });
  assert.deepEqual(patch.usesUsed, { "Action Surge": 0, "Second Wind": 1, "Magical Cunning": 1, Other: 3 });
  assert.equal(Object.hasOwn(patch, "hitDiceSpent"), false);
});

test("party rests renew a multiclass Dwarf's Stonecunning only on a Long Rest", async () => {
  const usesUsed = { Stonecunning: 3, "Action Surge": 1, custom: 2 };
  const hero = { ...ch, campaignId: "a", species: "Dwarf", usesUsed };
  seed(hero);
  assert.deepEqual(await api.restParty(camp, "short"), []);
  assert.deepEqual(db.writes.get(target)?.usesUsed, { ...usesUsed, "Action Surge": 0 });
  seed(hero);
  assert.deepEqual(await api.restParty(camp, "long"), []);
  assert.deepEqual(db.writes.get(target)?.usesUsed, { custom: 2 });
});

for (const [species, trait] of [["Goliath", "Large Form"], ["Dragonborn", "Draconic Flight"]]) {
  const active = trait + ":active";
  test(`party rests respect the ten-minute duration of ${trait} at total level five`, async () => {
    const ancestry = species === "Dragonborn" ? "Breath Weapon" : "Giant Ancestry";
    const usesUsed = { [trait]: 1, [active]: 1, [ancestry]: 2, "Action Surge": 1, custom: 3 };
    const hero = { ...ch, campaignId: "a", species, usesUsed };
    for (const timing of [{ variant: "heroic" as const, shortHours: 1 / 12 }, { shortHours: 9 / 60 }]) {
      seed(hero, { ...allowed, rest: { ...allowed.rest, ...timing } });
      assert.deepEqual(await api.restParty(camp, "short"), []);
      assert.deepEqual(db.writes.get(target)?.usesUsed, { ...usesUsed, "Action Surge": 0 });
    }
    for (const shortHours of [10 / 60, 1]) {
      seed(hero, { ...allowed, rest: { ...allowed.rest, shortHours } });
      assert.deepEqual(await api.restParty(camp, "short"), []);
      assert.deepEqual(db.writes.get(target)?.usesUsed, { ...usesUsed, [active]: 0, "Action Surge": 0 });
    }
    seed(hero);
    assert.deepEqual(await api.restParty(camp, "long"), []);
    assert.deepEqual(db.writes.get(target)?.usesUsed, { custom: 3 });
  });
}

test("party long rest applies live settings now, preserving mixed die choice until resolved or fully restored", async () => {
  const sheet = { ...ch, campaignId: "a", hitDiceSpent: { 8: 1, 10: 3 },
    usesUsed: { "Action Surge": 1, "Magical Cunning": 1, Other: 3 } };
  seed(sheet, { ...allowed, rest: { ...allowed.rest, longRestHp: "half" } });
  assert.deepEqual(await api.restParty(camp, "long"), []);
  const first = db.writes.get(target)!;
  assert.equal(first.currentHp, 21);
  assert.equal(first.tempHp, 0);
  assert.deepEqual(first.usesUsed, { Other: 3 });
  assert.deepEqual(first.slotsUsed, {});
  assert.equal(first.pendingHitDiceRecovery, 2);
  assert.deepEqual(first.hitDiceSpent, sheet.hitDiceSpent);
  seed({ ...sheet, pendingHitDiceRecovery: 2 });
  assert.deepEqual(await api.restParty(camp, "long"), []);
  assert.deepEqual(db.writes.get(target)?.hitDiceSpent, { 8: 0, 10: 0 });
  assert.equal(db.writes.get(target)?.pendingHitDiceRecovery, 0);
  assert.equal(db.writes.get(target)?.hitDiceUsed, 0);
  seed(sheet, { ...allowed, rest: { ...allowed.rest, longRestHitDice: "all" } });
  assert.deepEqual(await api.restParty(camp, "long"), []);
  assert.deepEqual(db.writes.get(target)?.hitDiceSpent, { 8: 0, 10: 0 });
});

test("2014 party recovery preserves daily uses and converts a legacy spent count only on multiclass", async () => {
  const old = { ...ch, ruleset: "5e-2014", campaignId: "a", hitDiceUsed: 3, usesUsed: { "Arcane Recovery": 1, "Second Wind": 1 } };
  seed({ ...old, progression: {
    order: ["Fighter", "Wizard"], last: "Wizard", levels: { Fighter: 3, Wizard: 2 },
    secondary: { Wizard: { features: [], spells: [] } },
  } });
  assert.deepEqual(await api.restParty(camp, "long"), []);
  assert.deepEqual(db.writes.get(target)?.usesUsed, { "Arcane Recovery": 1 });
  assert.deepEqual(db.writes.get(target)?.hitDiceSpent, { 6: 0, 10: 1 });
  assert.equal(db.writes.get(target)?.hitDiceUsed, 1);
  seed({ ...old, progression: undefined });
  assert.deepEqual(await api.restParty(camp, "long"), []);
  assert.equal(db.writes.get(target)?.hitDiceUsed, 1);
  assert.equal(Object.hasOwn(db.writes.get(target)!, "hitDiceSpent"), false);
});

test("party Short Rests reduce only a revised Ranger's nonterminal exhaustion, without spending Tireless", async () => {
  for (const [level, exhaustion, old, expected] of [[10, 3, false, 2], [9, 3, false, undefined],
    [10, 0, false, undefined], [10, 6, false, undefined], [10, 3, true, undefined]] as const) {
    seed({ ...ch, campaignId: "a", ruleset: old ? "5e-2014" : "5e-2024", exhaustion, level: level + 3,
      usesUsed: { Tireless: 1 }, progression: { order: ["Fighter", "Ranger"], levels: { Fighter: 3, Ranger: level },
        last: "Ranger", secondary: { Ranger: { features: [], spells: [] } } } });
    assert.deepEqual(await api.restParty(camp, "short"), []);
    const result = db.writes.get(target)!;
    assert.equal(result.exhaustion, expected);
    assert.equal(result.usesUsed, undefined);
    assert.equal(result.tempHp, undefined);
  }
});
