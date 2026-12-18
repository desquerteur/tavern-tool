// Firestore security rules tests. Run with `npm run test:rules` (needs Java and the Firebase CLI).
import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import { readFileSync } from "node:fs";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import {
  arrayRemove, arrayUnion, Bytes, collection, deleteDoc, deleteField, doc, getDoc, getDocs, query, serverTimestamp, setDoc,
  setLogLevel, Timestamp, updateDoc, where, writeBatch,
} from "firebase/firestore";

const { claimNaturalRecovery, commitLandTerrain, landChoiceSnapshot } = await import("../src/lib/landPlay.ts");

const TOKEN = "tok_abcdefghijklmnop";

setLogLevel("silent"); // denied requests are expected

let env;
const db = (uid) => env.authenticatedContext(uid).firestore();
const at = (uid, path) => doc(db(uid), path);

const read = (uid, path) => getDoc(at(uid, path));
const set = (uid, path, data) => setDoc(at(uid, path), data);
const update = (uid, path, data) => updateDoc(at(uid, path), data);
const remove = (uid, path) => deleteDoc(at(uid, path));

const ok = (name, op) => test(`ALLOW ${name}`, () => assertSucceeds(op()));
const no = (name, op) => test(`DENY  ${name}`, () => assertFails(op()));

const C = "campaigns/c1";
const CH1 = "users/p1/characters/ch1";
const CH2 = "users/p2/characters/ch2";
const CH3 = "users/p3/characters/ch3";

const character = (ownerId, extra = {}) => ({
  ownerId, name: "A", currentHp: 10, maxHp: 10, level: 3, ac: 15, notes: "", ...extra,
});

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-tavern",
    firestore: { rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8") },
  });
});

after(() => env?.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const admin = ctx.firestore();
    const seed = (path, data) => setDoc(doc(admin, path), data);
    await seed(C, {
      ownerId: "dm", members: ["dm", "p1", "p2"], memberNames: { dm: "DM", p1: "P1", p2: "P2" },
      name: "X", level: 3, notes: "", invite: { active: true, token: TOKEN },
    });
    await seed("campaigns/c2", { ownerId: "dm2", members: ["dm2", "p1"], memberNames: {}, name: "Y", invite: { active: false, token: "z".repeat(20) } });
    await seed("campaigns/free", { ownerId: "dm", members: ["dm", "p1"], memberNames: {}, name: "F", settings: { freeEdit: true } });
    await seed("users/p1/characters/freech", character("p1", { campaignId: "free", className: "Fighter" }));
    await seed("users/p1/characters/solo", character("p1", { className: "Fighter" }));
    await seed(`${C}/rolls/p1__ab0`, { uid: "p1", key: "ab0", dice: [6, 6, 6, 1], drop: 3, total: 18, reset: false, resets: 0 });
    await seed(`${C}/rolls/p2__ab0`, { uid: "p2", key: "ab0", dice: [1, 1, 1, 1], drop: 0, total: 3, reset: true, resets: 1 });
    await seed("users/p1/rolls/solo__ab0", { uid: "p1", key: "ab0", dice: [3, 3, 3, 3], total: 9, reset: false });
    await seed(`${CH1}/history/h1`, { by: "p1", at: 1, changes: ["name"] });
    await seed("invites/" + TOKEN, { campaignId: "c1", name: "X" });
    await seed(CH1, character("p1", { campaignId: "c1" }));
    await seed(CH2, character("p2", { campaignId: "c1" }));
    await seed(CH3, character("p3"));
    await seed(`${C}/state/inventory`, { items: [] });
    await seed(`${C}/state/settings`, { x: 1 });
    await seed(`${C}/state/initiative`, { order: [] });
    await seed(`${C}/dm/notes`, { text: "secret" });
    // m1 and "hidden" are DM maps without visibility, "visible" is shared, "own" is p1's hidden map
    await seed(`${C}/maps/m1`, { name: "M1" });
    await seed(`${C}/maps/hidden`, { name: "H", visibleToPlayers: false, createdBy: "dm" });
    await seed(`${C}/maps/visible`, { name: "V", visibleToPlayers: true, createdBy: "dm" });
    await seed(`${C}/maps/own`, { name: "O", visibleToPlayers: false, createdBy: "p1" });
    for (const m of ["m1", "hidden", "visible", "own"]) await seed(`${C}/maps/${m}/chunks/0`, { d: "x" });
    await seed(`${C}/presets/pre1`, { name: "P" });
  });
});

describe("characters", () => {
  ok("owner reads own character", () => read("p1", CH1));
  ok("owner updates own character", () => update("p1", CH1, { name: "B", ac: 18, notes: "n" }));
  ok("owner creates a character", () => set("p1", "users/p1/characters/new", character("p1")));
  ok("owner deletes own character", () => remove("p1", CH1));
  ok("DM reads a campaign character", () => read("dm", CH1));
  ok("party member reads a campaign character", () => read("p2", CH1));
  ok("DM updates currentHp, level, conditions, xp", () =>
    update("dm", CH1, { currentHp: 4, level: 4, conditions: ["prone"], xp: 100, updatedAt: 1 }));
  ok("DM updates slotsUsed", () => update("dm", CH1, { slotsUsed: { 1: 1 } }));
  ok("DM applies all rest fields", () => update("dm", CH1, {
    slotsUsed: {}, usesUsed: {}, hitDiceUsed: 0, spellCasts: {}, concentration: deleteField(),
    deathSaves: { s: 0, f: 0 }, exhaustion: 0, inspiration: true,
  }));
  no("player updates another player's HP", () => update("p1", CH2, { currentHp: 1 }));
  no("player updates another player's name", () => update("p1", CH2, { name: "Z" }));
  no("player deletes another player's character", () => remove("p1", CH2));
  // The DM may edit anything on a campaign character (17:22 brief), except owner and campaign link.
  ok("DM updates character name, ac, notes", () => update("dm", CH1, { name: "Z", ac: 1, notes: "z" }));
  ok("DM updates character spells and abilities", () => update("dm", CH1, { spells: ["fireball"], abilities: { str: 20 } }));
  ok("DM approves a pending edit", () => update("dm", CH1, { className: "Wizard", pendingEdit: deleteField() }));
  no("DM changes character ownerId", () => update("dm", CH1, { ownerId: "dm" }));
  no("DM reads a removed player's character", async () => {
    await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), C), { members: ["dm", "p2"] }, { merge: true }));
    await read("dm", CH1);
  });
  no("DM updates a removed player's HP", async () => {
    await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), C), { members: ["dm", "p2"] }, { merge: true }));
    await update("dm", CH1, { currentHp: 1 });
  });
  no("player adds a chunk to the DM's map", () => set("p1", `${C}/maps/visible/chunks/9`, { d: "evil" }));
  ok("player stages chunks before writing a new map doc", () => set("p1", `${C}/maps/brandnew/chunks/0`, { d: "y" }));
  no("DM changes character campaignId", () => update("dm", CH1, { campaignId: "c2" }));
  no("DM removes character campaignId", () => update("dm", CH1, { campaignId: deleteField() }));
  no("DM mixes allowed and forbidden fields", () => update("dm", CH1, { currentHp: 1, ownerId: "dm" }));
  no("DM deletes a character", () => remove("dm", CH1));
  no("outsider reads a campaign character", () => read("p3", CH1));
  no("DM reads a character outside any campaign", () => read("dm", CH3));
  no("signed-out user reads a character", () => getDoc(doc(env.unauthenticatedContext().firestore(), CH1)));
});

describe("campaign document", () => {
  ok("member reads campaign", () => read("p1", C));
  no("outsider reads campaign doc", () => read("p3", C));
  ok("outsider joins with the current invite token, adding only self", () =>
    update("p3", C, { members: arrayUnion("p3"), "memberNames.p3": "P3", joinToken: TOKEN }));
  no("outsider joins without a token", () =>
    update("p3", C, { members: arrayUnion("p3"), "memberNames.p3": "P3" }));
  no("outsider joins with a wrong token", () =>
    update("p3", C, { members: arrayUnion("p3"), "memberNames.p3": "P3", joinToken: "x".repeat(20) }));
  no("outsider joins while the invite link is switched off", async () => {
    await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), C), { invite: { active: false, token: TOKEN } }, { merge: true }));
    await update("p3", C, { members: arrayUnion("p3"), "memberNames.p3": "P3", joinToken: TOKEN });
  });
  no("outsider joins with the old token after a new link was made", async () => {
    await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), C), { invite: { active: true, token: "n".repeat(24) } }, { merge: true }));
    await update("p3", C, { members: arrayUnion("p3"), "memberNames.p3": "P3", joinToken: TOKEN });
  });
  no("outsider joins with an expired link", async () => {
    await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), C),
      { invite: { active: true, token: TOKEN, expiresAt: Timestamp.fromMillis(Date.now() - 60_000) } }, { merge: true }));
    await update("p3", C, { members: arrayUnion("p3"), "memberNames.p3": "P3", joinToken: TOKEN });
  });
  ok("outsider joins before the expiry date", async () => {
    await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), C),
      { invite: { active: true, token: TOKEN, expiresAt: Timestamp.fromMillis(Date.now() + 3_600_000) } }, { merge: true }));
    await update("p3", C, { members: arrayUnion("p3"), "memberNames.p3": "P3", joinToken: TOKEN });
  });
  ok("DM switches the invite link off and makes a new token", () =>
    update("dm", C, { invite: { active: false, token: "n".repeat(24) } }));
  no("player switches the invite link on", () => update("p1", C, { invite: { active: true, token: "p".repeat(24) } }));
  ok("player leaves, removing only self", () =>
    update("p1", C, { members: arrayRemove("p1"), "memberNames.p1": deleteField() }));
  ok("DM updates level and activeMapId", () => update("dm", C, { level: 4, activeMapId: "m1" }));
  ok("DM removes a player", () =>
    update("dm", C, { members: arrayRemove("p2"), "memberNames.p2": deleteField() }));
  ok("player updates notes and characterRefs", () =>
    update("p1", C, { notes: "hi", characterRefs: [{ uid: "p1", characterId: "ch1", name: "A" }] }));
  ok("player renames themselves", () => update("p1", C, { "memberNames.p1": "Neu" }));
  no("signed-out user reads campaign", () => getDoc(doc(env.unauthenticatedContext().firestore(), C)));
  no("player changes campaign level", () => update("p1", C, { level: 20 }));
  no("player changes activeMapId", () => update("p1", C, { activeMapId: "hidden" }));
  no("player takes ownership", () => update("p1", C, { ownerId: "p1" }));
  // Hand-over (account deletion): only to a member and only as the sole change; see tests/account-rules.test.mjs.
  ok("DM hands the campaign to a member", () => update("dm", C, { ownerId: "p1" }));
  no("DM hands the campaign to a non-member", () => update("dm", C, { ownerId: "outsider" }));
  no("DM hands over and renames in the same write", () => update("dm", C, { ownerId: "p1", name: "x" }));
  no("player removes another player", () => update("p1", C, { members: arrayRemove("p2") }));
  no("player renames another player", () => update("p1", C, { "memberNames.p2": "lol" }));
  no("player adds a third person", () => update("p1", C, { members: arrayUnion("p3") }));
  no("leaving player renames another player", () =>
    update("p1", C, { members: arrayRemove("p1"), "memberNames.p2": "lol" }));
  no("outsider joins while removing someone", () =>
    update("p3", C, { members: ["dm", "p1", "p3"], "memberNames.p3": "P3", joinToken: TOKEN }));
  no("outsider joins adding two uids", () =>
    update("p3", C, { members: arrayUnion("p3", "p4"), "memberNames.p3": "P3", joinToken: TOKEN }));
  no("outsider joins and renames a member", () =>
    update("p3", C, { members: arrayUnion("p3"), "memberNames.p1": "lol", joinToken: TOKEN }));
  no("outsider edits notes", () => update("p3", C, { notes: "x" }));
  no("player deletes the campaign", () => remove("p1", C));
});

describe("state and DM data", () => {
  ok("member reads inventory", () => read("p1", `${C}/state/inventory`));
  ok("DM writes inventory", () => set("dm", `${C}/state/inventory`, { items: [1] }));
  ok("member reads initiative", () => read("p1", `${C}/state/initiative`));
  ok("member writes initiative", () => set("p1", `${C}/state/initiative`, { order: [1] }));
  ok("DM reads DM notes", () => read("dm", `${C}/dm/notes`));
  ok("DM writes DM notes", () => set("dm", `${C}/dm/notes`, { text: "y" }));
  ok("DM creates private purse with history", () => set("dm", `${C}/dm/inventory`, {
    items: [], coins: { gp: 500 }, coinLog: [{ t: 1, delta: { gp: 1 }, note: "Private loot" }],
  }));
  no("player reads private purse", () => read("p1", `${C}/dm/inventory`));
  no("player changes private purse", () => set("p1", `${C}/dm/inventory`, { coins: { gp: 999 } }));
  no("outsider reads private purse", () => read("p3", `${C}/dm/inventory`));
  no("player writes inventory", () => set("p1", `${C}/state/inventory`, { items: [1] }));
  no("player writes settings", () => set("p1", `${C}/state/settings`, { x: 2 }));
  no("outsider reads inventory", () => read("p3", `${C}/state/inventory`));
  no("outsider writes initiative", () => set("p3", `${C}/state/initiative`, { order: [] }));
  no("player reads DM notes", () => read("p1", `${C}/dm/notes`));
  no("player writes DM notes", () => set("p1", `${C}/dm/notes`, { text: "y" }));
});

describe("maps, chunks, presets", () => {
  const maps = (uid) => collection(db(uid), `${C}/maps`);

  ok("DM reads hidden map", () => read("dm", `${C}/maps/hidden`));
  ok("DM reads a player's hidden map and its chunk", async () => {
    await assertSucceeds(read("dm", `${C}/maps/own`));
    await read("dm", `${C}/maps/own/chunks/0`);
  });
  ok("DM lists all maps", () => getDocs(maps("dm")));
  ok("player reads visible map", () => read("p1", `${C}/maps/visible`));
  ok("player reads own hidden map", () => read("p1", `${C}/maps/own`));
  ok("player queries visible maps", () => getDocs(query(maps("p1"), where("visibleToPlayers", "==", true))));
  ok("player queries own maps", () => getDocs(query(maps("p1"), where("createdBy", "==", "p1"))));
  ok("player creates hidden map as self", () =>
    set("p1", `${C}/maps/new`, { name: "N", visibleToPlayers: false, createdBy: "p1" }));
  ok("DM creates visible map", () =>
    set("dm", `${C}/maps/new`, { name: "N", visibleToPlayers: true, createdBy: "dm" }));
  ok("DM changes visibility", () => update("dm", `${C}/maps/hidden`, { visibleToPlayers: true }));
  ok("DM deletes map", () => remove("dm", `${C}/maps/m1`));
  ok("player reads chunk of visible map", () => read("p1", `${C}/maps/visible/chunks/0`));
  ok("player reads chunk of own hidden map", () => read("p1", `${C}/maps/own/chunks/0`));
  ok("member creates a chunk", () => set("p1", `${C}/maps/own/chunks/1`, { d: "y" }));
  ok("DM reads chunk of hidden map", () => read("dm", `${C}/maps/hidden/chunks/0`));
  ok("DM deletes a chunk", () => remove("dm", `${C}/maps/own/chunks/0`));
  ok("member reads preset", () => read("p1", `${C}/presets/pre1`));
  ok("DM writes preset", () => set("dm", `${C}/presets/pre2`, { name: "Q" }));

  no("player reads hidden map", () => read("p1", `${C}/maps/hidden`));
  no("player reads map without visibility flag", () => read("p1", `${C}/maps/m1`));
  no("player lists all maps unfiltered", () => getDocs(maps("p1")));
  no("outsider reads visible map", () => read("p3", `${C}/maps/visible`));
  no("player creates visible map", () =>
    set("p1", `${C}/maps/new`, { name: "N", visibleToPlayers: true, createdBy: "p1" }));
  no("player creates map in someone else's name", () =>
    set("p1", `${C}/maps/new`, { name: "N", visibleToPlayers: false, createdBy: "p2" }));
  no("player reveals a hidden map", () => update("p1", `${C}/maps/hidden`, { visibleToPlayers: true }));
  no("player reveals own map", () => update("p1", `${C}/maps/own`, { visibleToPlayers: true }));
  no("player deletes map", () => remove("p1", `${C}/maps/m1`));
  no("player reads chunk of hidden map", () => read("p1", `${C}/maps/hidden/chunks/0`));
  no("outsider reads chunk", () => read("p3", `${C}/maps/visible/chunks/0`));
  no("outsider creates chunk", () => set("p3", `${C}/maps/visible/chunks/1`, { d: "y" }));
  no("player overwrites a chunk", () => set("p1", `${C}/maps/visible/chunks/0`, { d: "y" }));
  no("player deletes a chunk", () => remove("p1", `${C}/maps/own/chunks/0`));
  no("player writes preset", () => set("p1", `${C}/presets/pre2`, { name: "Q" }));
});

describe("locked rolls", () => {
  const roll = (uid, key, extra = {}) => ({ uid, key, label: "x", sides: 6, dice: [4, 4, 4, 4], drop: 0, total: 12,
    at: serverTimestamp(), reset: false, resets: 0, campaignId: "c1", ...extra });
  ok("player rolls a new campaign roll once", () => set("p1", `${C}/rolls/p1__ab1`, roll("p1", "ab1")));
  no("player overwrites a locked campaign roll", () => set("p1", `${C}/rolls/p1__ab0`, roll("p1", "ab0")));
  no("player updates a locked roll total", () => update("p1", `${C}/rolls/p1__ab0`, { total: 18, dice: [6, 6, 6, 6] }));
  no("player deletes a locked roll", () => remove("p1", `${C}/rolls/p1__ab0`));
  no("player marks own roll as reset", () => update("p1", `${C}/rolls/p1__ab0`, { reset: true }));
  no("player writes a roll in another player's name", () => set("p1", `${C}/rolls/p2__ab3`, roll("p2", "ab3")));
  no("player writes a roll with a client timestamp", () => set("p1", `${C}/rolls/p1__ab2`, roll("p1", "ab2", { at: 5 })));
  no("player creates a roll already marked reset", () => set("p1", `${C}/rolls/p1__ab2`, roll("p1", "ab2", { reset: true })));
  ok("player re-rolls once after a DM reset", () =>
    update("p2", `${C}/rolls/p2__ab0`, { dice: [5, 5, 5, 2], drop: 3, total: 15, at: serverTimestamp(), reset: false }));
  no("player changes the reset counter while re-rolling", () =>
    update("p2", `${C}/rolls/p2__ab0`, { dice: [5, 5, 5, 2], total: 15, at: serverTimestamp(), reset: false, resets: 0 }));
  ok("player reads own roll", () => read("p1", `${C}/rolls/p1__ab0`));
  no("player reads another player's roll", () => read("p1", `${C}/rolls/p2__ab0`));
  ok("DM reads a player's rolls", () => getDocs(query(collection(db("dm"), `${C}/rolls`), where("uid", "==", "p1"))));
  ok("DM resets a roll", () => update("dm", `${C}/rolls/p1__ab0`, { reset: true, resetAt: serverTimestamp(), resets: 1, history: [{ total: 18 }] }));
  no("DM rewrites a roll result", () => update("dm", `${C}/rolls/p1__ab0`, { total: 3 }));
  no("outsider writes a campaign roll", () => set("p3", `${C}/rolls/p3__ab0`, roll("p3", "ab0")));
  ok("solo roll created once", () => set("p1", "users/p1/rolls/new__ab0", roll("p1", "ab0", { campaignId: null })));
  no("solo roll overwritten", () => set("p1", "users/p1/rolls/solo__ab0", roll("p1", "ab0", { campaignId: null })));
  no("solo roll deleted", () => remove("p1", "users/p1/rolls/solo__ab0"));
});

describe("editing characters in a campaign", () => {
  ok("player edits name, notes, appearance", () => update("p1", CH1, { name: "N", notes: "x", appearance: "tall", backstory: "b" }));
  ok("player plays (HP, slots, equipment, prepared spells)", () =>
    update("p1", CH1, { currentHp: 2, slotsUsed: { 1: 1 }, equipment: ["Rope"], preparedSpells: ["Shield"] }));
  no("player levels up past the campaign level without a release", () => update("p1", CH1, { level: 4, maxHp: 16, spells: ["Fireball"] }));
  ok("player asks the DM for a mechanical change (pendingEdit)", () => update("p1", CH1, { pendingEdit: { changes: { className: "Wizard" } } }));
  no("player changes class without approval", () => update("p1", CH1, { className: "Wizard" }));
  no("player changes abilities without a level-up", () => update("p1", CH1, { abilities: { str: 20 } }));
  no("player changes spells outside a level-up", () => update("p1", CH1, { spells: ["Wish"] }));
  no("player jumps two levels", () => update("p1", CH1, { level: 5, abilities: { str: 20 } }));
  no("player overwrites stored ability rolls", () => update("p1", CH1, { abilityRolls: [{ dice: [6, 6, 6, 6], drop: 0 }] }));
  no("player changes species during a level-up", () => update("p1", CH1, { level: 4, species: "Elf" }));
  ok("free editing on: player changes class", () => update("p1", "users/p1/characters/freech", { className: "Wizard" }));
  ok("outside a campaign: player changes everything", () => update("p1", "users/p1/characters/solo", { className: "Wizard", abilities: { str: 18 } }));
  ok("player adds a history entry", () => set("p1", `${CH1}/history/h2`, { by: "p1", at: serverTimestamp(), changes: ["name"] }));
  ok("DM reads the history", () => getDocs(collection(db("dm"), `${CH1}/history`)));
  ok("DM adds a history entry", () => set("dm", `${CH1}/history/h3`, { by: "dm", at: serverTimestamp(), changes: ["className"] }));
  no("player edits a history entry", () => update("p1", `${CH1}/history/h1`, { changes: [] }));
  no("player deletes a history entry", () => remove("p1", `${CH1}/history/h1`));
  no("history entry in someone else's name", () => set("p1", `${CH1}/history/h4`, { by: "dm", at: serverTimestamp() }));
  no("other player reads the history", () => getDocs(collection(db("p2"), `${CH1}/history`)));
});

describe("structured inventory (items)", () => {
  const sword = { id: "a1", name: "Longsword", qty: 1, category: "weapon", srd: "longsword", equipped: true,
    weapon: { kind: "martial", ranged: false, dmg: "1d8", type: "Slashing", properties: ["Versatile"], versatile: "1d10" } };
  const custom = { id: "b2", name: "Glutklinge", qty: 1, category: "weapon", equipped: true, magicBonus: 1,
    weapon: { kind: "martial", ranged: false, dmg: "1d8", type: "Slashing", properties: [] },
    effects: [{ kind: "extraDamage", dice: "1d6", type: "Fire" }, { kind: "critDamage", dice: "1d8", type: "Cold" }] };
  const many = Array.from({ length: 101 }, (_, i) => ({ ...sword, id: `x${i}` }));
  ok("player equips SRD and custom items in a DM-controlled campaign (play state)", () => update("p1", CH1, { items: [sword, custom], ac: 18 }));
  ok("solo owner writes 100 items", () => update("p1", "users/p1/characters/solo", { items: many.slice(0, 100) }));
  no("more than 100 items", () => update("p1", "users/p1/characters/solo", { items: many }));
  no("items that are not a list", () => update("p1", "users/p1/characters/solo", { items: { a1: sword } }));
  ok("owner creates a character with items", () => set("p3", "users/p3/characters/new", character("p3", { items: [sword] })));
  no("owner creates a character with an oversized item list", () => set("p3", "users/p3/characters/new2", character("p3", { items: many })));
  ok("DM equips an item on a player's character", () => update("dm", CH1, { items: [custom] }));
  no("DM writes a non-list inventory", () => update("dm", CH1, { items: "Longsword" }));
  no("another player writes items on someone else's character", () => update("p2", CH1, { items: [custom] }));
  no("a stranger writes items on a solo character", () => update("p2", CH3, { items: [sword] }));
  no("a player still cannot raise abilities next to an item change", () => update("p1", CH1, { items: [custom], abilities: { str: 20 } }));
});

describe("guided level-up and subclass choice in a DM-controlled campaign", () => {
  const LOW = "users/p1/characters/low";     // level 2 in a level-3 campaign
  const REL = "users/p1/characters/rel";     // level 3, DM released a level-up
  const NOSUB = "users/p1/characters/nosub"; // level 3 without subclass
  const HASSUB = "users/p1/characters/hassub";
  const XPCH = "users/p1/characters/xpch";   // campaign with XP progression
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const admin = ctx.firestore();
      const seed = (path, data) => setDoc(doc(admin, path), data);
      await seed(LOW, character("p1", { campaignId: "c1", level: 2 }));
      await seed(REL, character("p1", { campaignId: "c1", pendingLevelUp: true }));
      await seed(NOSUB, character("p1", { campaignId: "c1", className: "Fighter" }));
      await seed(HASSUB, character("p1", { campaignId: "c1", className: "Fighter", subclass: "Champion" }));
      await seed("campaigns/xp", { ownerId: "dm", members: ["dm", "p1"], memberNames: {}, name: "XP", level: 1, settings: { progression: "xp" } });
      await seed(XPCH, character("p1", { campaignId: "xp", level: 1 }));
    });
  });
  ok("player levels up to the campaign level", () => update("p1", LOW, { level: 3, maxHp: 16, currentHp: 16 }));
  ok("player runs a released level-up (ASI, feat, spells, expertise) and clears the release", () =>
    update("p1", REL, { level: 4, maxHp: 18, abilities: { str: 18 }, features: ["Alert (Feat)"], spells: ["Shield"],
      preparedSpells: ["Shield"], expertise: ["Stealth"], pendingLevelUp: false }));
  no("released level-up that keeps the release flag", () => update("p1", REL, { level: 4, pendingLevelUp: true }));
  no("player releases a level-up for themselves", () => update("p1", CH1, { pendingLevelUp: true }));
  ok("DM releases a level-up (Gruppe aufsteigen)", () => update("dm", CH1, { pendingLevelUp: true }));
  ok("XP progression: player levels up without a release", () => update("p1", XPCH, { level: 2, maxHp: 16 }));
  ok("player picks the first subclass on its own (with HP and features)", () =>
    update("p1", NOSUB, { subclass: "Champion", maxHp: 13, features: ["Improved Critical (Unterklasse)"] }));
  no("first subclass together with an ability change", () => update("p1", NOSUB, { subclass: "Champion", abilities: { str: 20 } }));
  no("player swaps an existing subclass", () => update("p1", HASSUB, { subclass: "Battle Master" }));
});

describe("one campaign per character, invites, join requests", () => {
  no("character moves straight from one campaign to another", () => update("p1", CH1, { campaignId: "c2" }));
  ok("character leaves its campaign", () => update("p1", CH1, { campaignId: deleteField() }));
  ok("free character joins a campaign its owner belongs to", () => update("p1", "users/p1/characters/solo", { campaignId: "c2" }));
  no("character joins a campaign its owner is not in", () => update("p3", CH3, { campaignId: "c1" }));
  no("character created directly in a foreign campaign", () => set("p3", "users/p3/characters/x", character("p3", { campaignId: "c1" })));
  ok("anyone signed in reads an invite card by token", () => read("p3", "invites/" + TOKEN));
  no("listing invite cards", () => getDocs(collection(db("p3"), "invites")));
  ok("DM writes an invite card", () => set("dm", "invites/" + "n".repeat(24), { campaignId: "c1", name: "X" }));
  no("player writes an invite card", () => set("p1", "invites/" + "q".repeat(24), { campaignId: "c1", name: "X" }));
  ok("member refreshes the exact count on the current invite", () => update("p1", "invites/" + TOKEN, { players: 2 }));
  no("member writes an inaccurate invite count", () => update("p1", "invites/" + TOKEN, { players: 99 }));
  no("member edits invite metadata", () => update("p1", "invites/" + TOKEN, { players: 2, name: "Changed", active: false }));
  no("non-member refreshes the count", () => update("p3", "invites/" + TOKEN, { players: 2 }));
  no("invite ownership is immutable", () => update("dm2", "invites/" + TOKEN, { campaignId: "c2" }));
  no("member refreshes a superseded invite", async () => {
    await update("dm", C, { invite: { active: true, token: "n".repeat(24) } });
    return update("p1", "invites/" + TOKEN, { players: 2 });
  });
  ok("departing member atomically publishes the post-removal count", () => {
    const player = db("p1");
    const writes = writeBatch(player);
    writes.update(doc(player, C), { members: arrayRemove("p1"), "memberNames.p1": deleteField() });
    writes.update(doc(player, "invites/" + TOKEN), { players: 1 });
    return writes.commit();
  });
  ok("DM deletes the old invite card", () => remove("dm", "invites/" + TOKEN));
  ok("player sends a join request", () => set("p1", `${C}/requests/p1__solo`, { uid: "p1", characterId: "solo", status: "pending" }));
  no("player approves own request", () => set("p1", `${C}/requests/p1__solo`, { uid: "p1", characterId: "solo", status: "approved" }));
  no("player files a request for someone else", () => set("p1", `${C}/requests/p2__x`, { uid: "p2", characterId: "x", status: "pending" }));
  ok("DM approves a request", async () => {
    await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), `${C}/requests/p1__solo`), { uid: "p1", characterId: "solo", status: "pending" }));
    await update("dm", `${C}/requests/p1__solo`, { status: "approved", decidedAt: 1 });
  });
  no("other player reads a request", async () => {
    await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), `${C}/requests/p1__solo`), { uid: "p1", characterId: "solo", status: "pending" }));
    await read("p2", `${C}/requests/p1__solo`);
  });
});

describe("coin purse and group funds", () => {
  const purse = { coins: { cp: 0, sp: 5, ep: 0, gp: 12, pp: 0 }, coinLog: [{ t: 1, delta: { gp: 2 }, note: "Loot" }] };
  const usesFunds = (on) => env.withSecurityRulesDisabled(ctx =>
    setDoc(doc(ctx.firestore(), C), { settings: { playersUseFunds: on } }, { merge: true }));
  ok("owner changes own purse", () => update("p1", CH1, purse));
  ok("owner changes own purse in a locked campaign", () => update("p1", CH1, { coins: { gp: 1 }, equipment: ["Rope"] }));
  no("player changes another player's purse", () => update("p1", CH2, purse));
  no("outsider changes a campaign character's purse", () => update("p3", CH1, purse));
  ok("DM changes a purse in own campaign", () => update("dm", CH1, purse));
  no("other campaign's DM changes the purse", () => update("dm2", CH1, purse));
  ok("DM changes the group funds", () => update("dm", `${C}/state/inventory`, purse));
  no("player takes from group funds when the setting is off", () => update("p1", `${C}/state/inventory`, purse));
  ok("player uses group funds when the DM allows it", async () => { await usesFunds(true); await update("p1", `${C}/state/inventory`, purse); });
  no("player changes items via the funds permission", async () => { await usesFunds(true); await update("p1", `${C}/state/inventory`, { items: [1] }); });
  no("outsider uses group funds even when allowed", async () => { await usesFunds(true); await update("p3", `${C}/state/inventory`, purse); });
});

describe("campaign roll log", () => {
  const L = `${C}/rollLog`;
  const entry = (uid, extra = {}) => ({
    uid, playerName: uid, characterId: null, characterName: null, label: "Perception", kind: "skill", expression: "1d20+3",
    dice: [{ sides: 20, value: 12, kept: true }], modifier: 3, total: 15, mode: "normal", nat20: false, nat1: false,
    locked: false, hidden: false, createdAt: serverTimestamp(), ...extra,
  });
  const seedLog = () => env.withSecurityRulesDisabled(async (ctx) => {
    const a = ctx.firestore();
    await setDoc(doc(a, `${L}/e1`), { ...entry("p1"), createdAt: Timestamp.now() });
    await setDoc(doc(a, `${L}/e2`), { ...entry("p2"), createdAt: Timestamp.now() });
    await setDoc(doc(a, `${L}/h1`), { ...entry("dm"), hidden: true, createdAt: Timestamp.now() });
  });
  const seeRolls = (on) => env.withSecurityRulesDisabled(ctx =>
    setDoc(doc(ctx.firestore(), C), { settings: { playersSeeRolls: on } }, { merge: true }));
  ok("player logs own roll", () => set("p1", `${L}/n1`, entry("p1")));
  no("player logs a roll for someone else", () => set("p1", `${L}/n2`, entry("p2")));
  no("player logs a hidden roll", () => set("p1", `${L}/n3`, entry("p1", { hidden: true })));
  ok("DM logs a hidden roll", () => set("dm", `${L}/n4`, entry("dm", { hidden: true })));
  no("outsider logs a roll", () => set("p3", `${L}/n5`, entry("p3")));
  no("roll with a forged time", () => set("p1", `${L}/n6`, entry("p1", { createdAt: Timestamp.fromMillis(1) })));
  no("player edits own roll", async () => { await seedLog(); await update("p1", `${L}/e1`, { total: 20 }); });
  no("player deletes own roll", async () => { await seedLog(); await remove("p1", `${L}/e1`); });
  ok("DM deletes a roll (retention)", async () => { await seedLog(); await remove("dm", `${L}/e1`); });
  no("player reads the DM's hidden roll", async () => { await seedLog(); await read("p1", `${L}/h1`); });
  ok("player lists non-hidden rolls (setting on by default)", async () => {
    await seedLog(); await getDocs(query(collection(db("p1"), L), where("hidden", "==", false)));
  });
  no("player lists all rolls including hidden", async () => { await seedLog(); await getDocs(collection(db("p1"), L)); });
  no("player reads another's roll when the setting is off", async () => { await seedLog(); await seeRolls(false); await read("p1", `${L}/e2`); });
  ok("player lists own rolls when the setting is off", async () => {
    await seedLog(); await seeRolls(false); await getDocs(query(collection(db("p1"), L), where("uid", "==", "p1")));
  });
  ok("DM lists all rolls", async () => { await seedLog(); await getDocs(collection(db("dm"), L)); });
});

describe("party list (characterRefs): players only touch their own refs", () => {
  const R1 = { uid: "p1", characterId: "ch1", name: "A", level: 3 };
  const R1b = { uid: "p1", characterId: "ch1b", name: "A2", level: 3 };
  const R2 = { uid: "p2", characterId: "ch2", name: "B", level: 3 };
  const P = "campaigns/party";
  beforeEach(async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), P), {
      ownerId: "dm", members: ["dm", "p1", "p2"], memberNames: { dm: "DM", p1: "P1", p2: "P2" }, name: "Party",
      characterRefs: [R1, R2],
    }));
  });
  ok("player adds a second own character", () => update("p1", P, { characterRefs: [R1, R2, R1b] }));
  ok("player removes own character, others stay", () => update("p1", P, { characterRefs: [R2] }));
  ok("player refreshes own ref (level), order changes", () => update("p1", P, { characterRefs: [R2, { ...R1, level: 4 }] }));
  ok("player updates notes without touching refs", () => update("p1", P, { notes: "x" }));
  no("player removes another player's character", () => update("p1", P, { characterRefs: [R1] }));
  no("player alters another player's ref", () => update("p1", P, { characterRefs: [R1, { ...R2, level: 20 }] }));
  no("player adds a ref in someone else's name", () => update("p1", P, { characterRefs: [R1, R2, { uid: "p2", characterId: "x", name: "X" }] }));
  no("player adds a ref without uid", () => update("p1", P, { characterRefs: [R1, R2, { characterId: "x", name: "X" }] }));
  no("player wipes the whole list", () => update("p1", P, { characterRefs: [] }));
  no("player replaces refs with a non-list", () => update("p1", P, { characterRefs: "nope" }));
  ok("DM removes any character", () => update("dm", P, { characterRefs: [R1] }));
  ok("DM levels up the whole party", () => update("dm", P, { characterRefs: [{ ...R1, level: 4 }, { ...R2, level: 4 }] }));
  no("outsider changes refs", () => update("p3", P, { characterRefs: [R1] }));
});

describe("in-app feedback", () => {
  const ADMIN = "ly7aHqjna7ZoQ4E2SAh5WVvmLve2";
  const fb = (uid, extra = {}) => ({
    uid, name: uid, type: "bug", title: "T", text: "Kaputt", context: { path: "/dice", version: "abc" },
    status: "neu", shotChunks: 0, shotBytes: 0, createdAt: serverTimestamp(), ...extra,
  });
  const seedFb = () => env.withSecurityRulesDisabled(async (ctx) => {
    const a = ctx.firestore();
    await setDoc(doc(a, "feedback/f1"), { ...fb("p1"), createdAt: Timestamp.now() });
    await setDoc(doc(a, "feedback/f2"), { ...fb("p2"), createdAt: Timestamp.now() });
    await setDoc(doc(a, "feedback/f1/shot/0"), { i: 0, uid: "p1", data: Bytes.fromUint8Array(new Uint8Array([1, 2])) });
  });
  const bytes = () => ({ i: 0, uid: "p1", data: Bytes.fromUint8Array(new Uint8Array([1, 2, 3])) });
  const item = (extra = {}) => fb("p1", { type: "item", context: { edition: "5e-2024" }, ...extra });
  const createItem = () => set("p1", "feedback/item", item());
  ok("player requests an item privately", createItem);
  no("unknown item edition", () => set("p1", "feedback/item", item({ context: { edition: "legacy" } })));
  no("item name cannot be blank", () => set("p1", "feedback/item", item({ title: "   " })));
  no("cannot preselect an item outcome", () => set("p1", "feedback/item", item({ outcome: "added" })));
  no("another player cannot read an item request", async () => { await createItem(); await read("p2", "feedback/item"); });
  no("author cannot approve an item", async () => { await createItem(); await update("p1", "feedback/item", { status: "erledigt", outcome: "added" }); });
  const decide = async (status, outcome) => {
    await createItem();
    await update(ADMIN, "feedback/item", { status, ...(outcome && { outcome }), updatedAt: serverTimestamp() });
  };
  ok("admin adds a requested item", () => decide("erledigt", "added"));
  ok("admin explains an item license refusal", () => decide("abgelehnt", "license"));
  ok("admin starts item review", () => decide("in_arbeit"));
  no("admin cannot decline an item without a reason", () => decide("abgelehnt"));
  no("item outcome must match status", () => decide("erledigt", "license"));
  no("ordinary feedback does not accept an item outcome", async () => {
    await seedFb(); await update(ADMIN, "feedback/f1", { status: "erledigt", outcome: "added" });
  });
  ok("user creates own feedback", () => set("p1", "feedback/n1", fb("p1")));
  no("user creates feedback for someone else", () => set("p1", "feedback/n2", fb("p2")));
  no("signed-out user creates feedback", () => setDoc(doc(env.unauthenticatedContext().firestore(), "feedback/n3"), fb("p1")));
  no("feedback with a preset status", () => set("p1", "feedback/n4", fb("p1", { status: "erledigt" })));
  no("feedback with extra fields", () => set("p1", "feedback/n5", fb("p1", { admin: true })));
  no("feedback with a forged time", () => set("p1", "feedback/n6", fb("p1", { createdAt: Timestamp.fromMillis(1) })));
  ok("user reads own feedback", async () => { await seedFb(); await read("p1", "feedback/f1"); });
  no("user reads someone else's feedback", async () => { await seedFb(); await read("p1", "feedback/f2"); });
  ok("user lists own feedback", async () => { await seedFb(); await getDocs(query(collection(db("p1"), "feedback"), where("uid", "==", "p1"))); });
  no("user lists all feedback", async () => { await seedFb(); await getDocs(collection(db("p1"), "feedback")); });
  no("user changes the status of own feedback", async () => { await seedFb(); await update("p1", "feedback/f1", { status: "erledigt" }); });
  no("user deletes own feedback", async () => { await seedFb(); await remove("p1", "feedback/f1"); });
  ok("admin lists all feedback", async () => { await seedFb(); await getDocs(collection(db(ADMIN), "feedback")); });
  ok("admin sets a status", async () => { await seedFb(); await update(ADMIN, "feedback/f2", { status: "in_arbeit", updatedAt: serverTimestamp() }); });
  no("admin edits the report text", async () => { await seedFb(); await update(ADMIN, "feedback/f2", { text: "x" }); });
  ok("user uploads a screenshot chunk before the report", () => set("p1", "feedback/n7/shot/0", bytes()));
  no("screenshot chunk after the report exists", async () => { await seedFb(); await set("p1", "feedback/f1/shot/1", bytes()); });
  no("screenshot chunk for someone else", () => set("p1", "feedback/n8/shot/0", { ...bytes(), uid: "p2" }));
  no("too many screenshot chunks", () => set("p1", "feedback/n9/shot/7", bytes()));
  ok("user reads own screenshot", async () => { await seedFb(); await read("p1", "feedback/f1/shot/0"); });
  no("other user reads the screenshot", async () => { await seedFb(); await read("p2", "feedback/f1/shot/0"); });
  ok("admin reads the screenshot", async () => { await seedFb(); await read(ADMIN, "feedback/f1/shot/0"); });
});

describe("campaign automation", () => {
  const policy = { defaultOn: false, overrides: { rolls: true } };
  no("player changes an automation override", () => update("p1", C, { "settings.automation.overrides.rolls": false }));
  no("players with free character editing change automation", () => update("p1", "campaigns/free", { "settings.automation": policy }));
  no("another campaign's DM changes automation", () => update("dm2", C, { "settings.automation": policy }));
  test("DM policy reaches members only in the selected campaign", async () => {
    await assertSucceeds(update("dm", C, { "settings.automation": policy }));
    for (const uid of ["dm", "p1", "p2"]) assert.deepEqual((await read(uid, C)).data().settings.automation, policy);
    assert.equal((await read("p1", "campaigns/c2")).data().settings?.automation, undefined);
    await assertSucceeds(update("dm", C, { "settings.automation": { defaultOn: true, overrides: {} } }));
    assert.deepEqual((await read("p1", C)).data().settings.automation, { defaultOn: true, overrides: {} });
  });
});

describe("ruleset isolation", () => {
  no("owner changes legacy character edition", () => update("p1", CH1, { ruleset: "5e-2014" }));
  ok("owner explicitly tags legacy 2024 character", () => update("p1", CH1, { ruleset: "5e-2024" }));
  no("DM changes character edition", () => update("dm", CH1, { ruleset: "5e-2014" }));
  no("DM changes campaign edition", () => update("dm", C, { "settings.ruleset": "5e-2014" }));
  ok("DM explicitly tags legacy 2024 campaign", () => update("dm", C, { "settings.ruleset": "5e-2024" }));
  no("create mismatched character directly in campaign", () => set("p1", "users/p1/characters/wrong", character("p1", { campaignId: "c1", ruleset: "5e-2014" })));
  test("mismatched solo character cannot attach; matching can", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), "campaigns/old"), { ownerId: "dm", members: ["dm", "p1"], settings: { ruleset: "5e-2014" } });
      await setDoc(doc(ctx.firestore(), "users/p1/characters/old"), character("p1", { ruleset: "5e-2014" }));
    });
    await assertFails(update("p1", "users/p1/characters/solo", { campaignId: "old" }));
    await assertSucceeds(update("p1", "users/p1/characters/old", { campaignId: "old" }));
  });
});

describe("Circle of the Land selection and campaign rest authorization", () => {
  const classic = { ruleset: "5e-2014", className: "Druid", subclass: "Circle of the Land" };
  const modern = { className: "Druid", subclass: "Circle of the Land" };
  const fresh = "users/p1/characters/land";
  const seed = (path, data) => env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), path), data, { merge: true }));
  const prep = async (rest, extra = {}) => {
    await seed(C, { settings: { rest: { playersMayRest: rest } } });
    await seed(CH1, { ...modern, landTerrain: "Arid", slotsUsed: { 1: 1 }, ...extra });
  };
  const long = () => ({ landTerrain: "Polar", landRestAt: serverTimestamp(),
    slotsUsed: {}, usesUsed: {}, spellCasts: {}, concentration: "", currentHp: 10 });
  test("Land rest clears both claims but cannot alter custom counters", async () => {
    const sentinel = { "custom.points": 9 };
    await prep(true, { level: 6, usesUsed: { ...sentinel, "Wild Shape": 2, "lr:circle-slots": 1, "lr:circle-spell": 1 } });
    for (const usesUsed of [{}, { ...sentinel, "lr:circle-spell": 1 }, { "custom.points": 8 }, { ...sentinel, extra: 1 }]) {
      await assertFails(update("p1", CH1, { ...long(), usesUsed }));
    }
    await assertSucceeds(update("p1", CH1, { ...long(), usesUsed: sentinel }));
  });
  ok("legacy terrain and a real legacy Druid cantrip on creation", () =>
    set("p1", fresh, character("p1", { ...classic, landTerrain: "Swamp", landBonusCantrip: "Resistance" })));
  no("legacy terrain too early", () => set("p1", fresh, character("p1", { ...classic, level: 2, landTerrain: "Coast" })));
  no("unknown or non-SRD terrain", () => set("p1", fresh, character("p1", { ...classic, landTerrain: "Underdark" })));
  no("terrain from another edition", () => set("p1", fresh, character("p1", { ...classic, landTerrain: "Arid" })));
  no("non-Druid terrain", () => set("p1", fresh, character("p1", { ...modern, className: "Cleric", landTerrain: "Arid" })));
  no("imported subclass gaining SRD terrain", () => set("p1", fresh, character("p1", { ...modern, subclass: "Other", landTerrain: "Arid" })));
  no("non-string territory", () => set("p1", fresh, character("p1", { ...modern, landTerrain: ["Arid"] })));
  no("non-Druid cantrip", () => set("p1", fresh, character("p1", { ...classic, landBonusCantrip: "Fire Bolt" })));
  no("2024 Druid getting the separate 2014 bonus", () => set("p1", fresh, character("p1", { ...modern, landBonusCantrip: "Guidance" })));
  no("owner creates a rest grant", () => set("p1", fresh, character("p1", { ...modern, campaignId: "c1", landTerrain: "Arid", landRestCampaign: "c1" })));
  ok("locked 2014 sheet permits missing-choice repair and normal play; change requires DM", async () => {
    await seed(C, { settings: { ruleset: "5e-2014" } });
    await seed(CH1, classic);
    await update("p1", CH1, { landTerrain: "Coast", landBonusCantrip: "Guidance" });
    await assertFails(update("p1", CH1, { landTerrain: "Forest" }));
    await assertFails(update("p1", CH1, { landTerrain: deleteField() }));
    await assertFails(update("p1", CH1, { landBonusCantrip: "Resistance" }));
    await assertFails(update("p1", CH1, { className: "Rogue", landTerrain: deleteField(), landBonusCantrip: deleteField() }));
    await update("p1", CH1, { notes: "kept" });
    return update("dm", CH1, { landTerrain: "Forest" });
  });
  ok("locked old sheet choosing subclass and typed choices together", async () => {
    await seed(C, { settings: { ruleset: "5e-2014" } });
    await seed(CH1, { ruleset: "5e-2014", className: "Druid" });
    return update("p1", CH1, { subclass: classic.subclass, landTerrain: "Forest", landBonusCantrip: "Guidance" });
  });
  ok("locked 2024 sheet can set its first choice even if the DM controls rests", async () => {
    await seed(C, { settings: { rest: { playersMayRest: false } } });
    await seed(CH1, modern);
    return update("p1", CH1, { landTerrain: "Arid" });
  });
  ok("2024 permitted self-rest can change terrain and reset play state atomically", async () => {
    await prep(true);
    await assertFails(update("p1", CH1, { landTerrain: "Polar" }));
    await assertFails(update("p1", CH1, { ...long(), landRestAt: Timestamp.fromMillis(7) }));
    await assertFails(update("p1", CH1, { ...long(), slotsUsed: { 1: 1 } }));
    return update("p1", CH1, long());
  });
  no("2024 blocked campaign rest cannot change terrain even with full reset", async () => {
    await prep(false);
    return update("p1", CH1, long());
  });
  ok("2024 DM rest unlocks one choice, cannot be forged, copied between campaigns or replayed", async () => {
    await prep(false);
    await assertFails(update("p1", CH1, { landRestCampaign: "c1" }));
    await assertFails(update("p2", CH1, { landRestCampaign: "c1" }));
    await assertFails(update("dm", CH1, { landRestCampaign: "c2" }));
    await update("dm", CH1, { landRestCampaign: "c1", slotsUsed: {} });
    await assertFails(update("p1", CH1, { campaignId: deleteField() }));
    await assertFails(update("p1", CH1, { landTerrain: "Polar", landRestCampaign: null, spells: ["Fireball"] }));
    await update("p1", CH1, { landTerrain: "Polar", landRestCampaign: null });
    await assertFails(update("p1", CH1, { landTerrain: "Tropical", landRestCampaign: null }));
    await update("dm", CH1, { landRestCampaign: "c1" });
    await update("p1", CH1, { campaignId: deleteField(), landRestCampaign: deleteField() });
    await update("p1", CH1, { campaignId: "c1" });
    return assertFails(update("p1", CH1, { landTerrain: "Tropical", landRestCampaign: null }));
  });
  test("an open Land dialog cannot consume a newer release from the same DM campaign", async () => {
    await prep(false);
    const issue = () => update("dm", CH1, { landRestCampaign: "c1", landRestAt: serverTimestamp() });
    await issue();
    const previous = landChoiceSnapshot((await read("p1", CH1)).data());
    await issue();
    const current = landChoiceSnapshot((await read("p1", CH1)).data());
    assert(!previous.issuedAt.isEqual(current.issuedAt));
    await assert.rejects(commitLandTerrain(at("p1", CH1), previous, "Polar"), /nicht mehr aktuell/);
    const pending = (await read("p1", CH1)).data();
    assert.equal(pending.landTerrain, "Arid");
    assert.equal(pending.landRestCampaign, "c1");
    await commitLandTerrain(at("p1", CH1), current, "Polar");
    await assert.rejects(commitLandTerrain(at("p1", CH1), current, "Tropical"), /nicht mehr aktuell/);
    const saved = (await read("p1", CH1)).data();
    assert.equal(saved.landTerrain, "Polar");
    assert.equal(saved.landRestCampaign, null);
  });
  test("concurrent Natural Recovery claims spend only one free cast and no spell slot", async () => {
    await prep(false, { level: 6, usesUsed: { "Wild Shape": 1 }, spellCasts: { Entangle: 2 } });
    const target = () => at("p1", CH1);
    await assert.rejects(claimNaturalRecovery(target(), "Fire Bolt", 0, false), /nicht für/);
    await assert.rejects(claimNaturalRecovery(target(), "Fog Cloud", 1, true), /nicht für/);
    const results = await Promise.allSettled([
      claimNaturalRecovery(target(), "Blur", 2, true),
      claimNaturalRecovery(target(), "Burning Hands", 1, false),
    ]);
    assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
    assert.match(results.find(r => r.status === "rejected").reason.message, /bereits verbraucht/);
    const chosen = results[0].status === "fulfilled" ? "Blur" : "Burning Hands";
    const saved = (await read("p1", CH1)).data();
    assert.deepEqual(saved.usesUsed, { "Wild Shape": 1, "lr:circle-spell": 1 });
    assert.deepEqual(saved.spellCasts, { Entangle: 2, [chosen]: 1 });
    assert.deepEqual(saved.slotsUsed, { 1: 1 });
    assert.equal(saved.concentration, chosen === "Blur" ? "Blur" : undefined);
  });
  ok("approved class rebuild discards obsolete terrain and rest release, not edition or other data", async () => {
    await prep(false);
    await update("dm", CH1, { landRestCampaign: "c1" });
    await update("p1", CH1, { pendingEdit: { changes: { className: "Rogue", subclass: "", landTerrain: null }, by: "p1", at: 1 } });
    await assertFails(update("dm", CH1, { className: "Rogue", subclass: "" }));
    await assertFails(update("dm", CH1, { ruleset: "5e-2014", landTerrain: "Forest" }));
    await update("dm", CH1, { className: "Rogue", subclass: "", landTerrain: deleteField(), landRestCampaign: deleteField(), pendingEdit: deleteField() });
    const data = (await read("p1", CH1)).data();
    if (data.className !== "Rogue" || data.campaignId !== "c1" || data.maxHp !== 10 || "landTerrain" in data || "landRestCampaign" in data) {
      throw new Error("Class rebuild did not preserve the intended character state");
    }
  });

});
describe("private TCE Circle of Spores", () => {
  const pid = "sporesValidPack12345";
  const wrong = "otherUserPack1234567";
  const meta = uid => `users/${uid}/content/${pid}`;
  const spores = (extra = {}) => character("p1", { className: "Druid", subclass: "Circle of Spores", sporesPackId: pid, ...extra });
  test("a valid owned pack links at the right level, and the DM cannot read its text", async () => {
    await assertSucceeds(set("p1", meta("p1"), { sporesVersion: 1 }));
    await assertSucceeds(set("p1", meta("p1") + "/items/0", { json: "synthetic" }));
    await assertFails(read("dm", meta("p1") + "/items/0"));
    await assertFails(set("p1", CH3.replace("p3", "p1"), spores({ level: 2 })));
    await assertSucceeds(set("p1", "users/p1/characters/legacy-spores", spores({ ruleset: "5e-2014", level: 2 })));
    await assertSucceeds(set("p1", "users/p1/characters/revised-spores", spores()));
  });
  test("rejects foreign/missing pack, non-TCE metadata, and invalid class", async () => {
    await assertSucceeds(set("p2", `users/p2/content/${wrong}`, { sporesVersion: 1 }));
    await assertSucceeds(set("p1", meta("p1"), { counts: { subclass: 1 } }));
    const path = "users/p1/characters/spores";
    await assertFails(set("p1", path, spores({ sporesPackId: wrong })));
    await assertFails(set("p1", path, spores()));
    await assertSucceeds(update("p1", meta("p1"), { sporesVersion: 1 }));
    await assertFails(set("p1", path, spores({ className: "Wizard" })));
    await assertSucceeds(set("p1", path, spores({ sporesPackId: null }))); // unrelated homebrew name is not reserved
  });
  test("blocks assignments while imports are off; retained reference does not block later play edits", async () => {
    await assertSucceeds(set("p1", meta("p1"), { sporesVersion: 1 }));
    const path = "users/p1/characters/spores";
    await assertFails(set("p1", path, spores({ campaignId: "c1" })));
    await assertSucceeds(update("dm", C, { "settings.allowHomebrew": true }));
    await assertSucceeds(set("p1", path, spores({ campaignId: "c1", subclass: "", sporesPackId: null })));
    await assertSucceeds(update("p1", path, { subclass: "Circle of Spores", sporesPackId: pid }));
    await assertSucceeds(update("dm", C, { "settings.allowHomebrew": false }));
    await assertSucceeds(remove("p1", meta("p1")));
    await assertSucceeds(update("p1", path, { notes: "This ordinary sheet edit still works." }));
    await assertFails(update("dm", path, { sporesPackId: wrong }));
  });
});

describe("College of Lore choice rules", () => {
  const classic = { ruleset: "5e-2014", className: "Bard", subclass: "College of Lore", level: 6 };
  const modern = { ruleset: "5e-2024", className: "Bard", subclass: "College of Lore", level: 6 };
  const solo = "users/p1/characters/lore-solo";
  const discoveries = ["Guidance", "Fireball"];
  const secrets = ["Eldritch Blast", "Find Steed"];

  ok("legacy Additional Magical Secrets from any class, including a cantrip", () =>
    set("p1", solo, character("p1", { ...classic, loreSpells: secrets })));
  no("2024 Magical Discoveries from Warlock or Paladin only", () =>
    set("p1", solo, character("p1", { ...modern, loreSpells: secrets })));
  no("Lore spells for other subclasses", () =>
    set("p1", solo, character("p1", { ...modern, subclass: "College of Valor", loreSpells: discoveries })));
  no("Lore spells before Bard 6", () =>
    set("p1", solo, character("p1", { ...modern, level: 5, loreSpells: discoveries })));
  no("duplicate Lore selections", () =>
    set("p1", solo, character("p1", { ...modern, loreSpells: ["Fireball", "Fireball"] })));
  no("a Lore spell double-counted as ordinary", () =>
    set("p1", solo, character("p1", { ...modern, loreSpells: discoveries, spells: ["Guidance"] })));
  no("an unlisted spell name passed off as Lore", () =>
    set("p1", solo, character("p1", { ...modern, loreSpells: ["Homebrew", "Fireball"] })));
  no("an initial high-level choice above the Bard 6 spell ceiling", async () => {
    await assertSucceeds(set("p1", solo, character("p1", { ...modern, level: 10 })));
    return update("p1", solo, { loreSpells: ["Polymorph", "Guidance"] });
  });
  no("fresh high-level build cannot claim a later revised replacement without a source", () =>
    set("p1", solo, character("p1", { ...modern, level: 7, loreSpells: ["Polymorph", "Guidance"], copiedFrom: "missing" })));
  ok("copied revised sheet retains a legal high-level discovery", async () => {
    await assertSucceeds(set("p1", solo, character("p1", { ...modern, loreSpells: discoveries })));
    await assertSucceeds(update("p1", solo, { level: 7, loreSpells: ["Polymorph", "Guidance"] }));
    return set("p1", "users/p1/characters/copied", character("p1", {
      ...modern, level: 7, loreSpells: ["Polymorph", "Guidance"], copiedFrom: "lore-solo",
    }));
  });
  no("2014 replacing Additional Magical Secrets with different any-class spells", async () => {
    await assertSucceeds(set("p1", solo, character("p1", { ...classic, loreSpells: secrets })));
    return update("p1", solo, { level: 7, loreSpells: ["Guidance", "Find Steed"] });
  });

  async function locked(picks = discoveries) {
    await assertSucceeds(update("dm", C, { level: 7 }));
    await assertSucceeds(update("dm", CH1, { ...modern, ...(picks ? { loreSpells: picks } : {}) }));
  }
  ok("old sheet fills both discoveries in a locked campaign", async () => {
    await locked(null);
    return update("p1", CH1, { loreSpells: discoveries });
  });
  no("late first choices cannot bypass other locked edits", async () => {
    await locked(null);
    return update("p1", CH1, { loreSpells: discoveries, spells: ["Bane"] });
  });
  ok("Bard 7 replaces one discovery with a new level-4 option in a locked campaign", async () => {
    await locked();
    await assertSucceeds(update("p1", CH1, { spellCasts: {} }));
    return update("p1", CH1, { level: 7, loreSpells: ["Polymorph", "Fireball"] });
  });
  no("Bard 7 replaces both discoveries", async () => {
    await locked();
    return update("p1", CH1, { level: 7, loreSpells: ["Polymorph", "Light"] });
  });
  no("same-level swap or removal of a stored pair", async () => {
    await locked();
    await assertFails(update("p1", CH1, { loreSpells: ["Light", "Fireball"] }));
    return update("p1", CH1, { loreSpells: deleteField() });
  });
  ok("DM rebuild can remove a pair only when no longer eligible", async () => {
    await locked();
    await assertFails(update("dm", CH1, { loreSpells: deleteField() }));
    return update("dm", CH1, { level: 5, loreSpells: deleteField() });
  });
});

describe("revised Wizard cantrip exchange on a locked sheet", () => {
  const spells = ["Fire Bolt", "Light", "Mage Hand", "Shield"];
  const rest = {
    currentHp: 10, tempHp: 0, slotsUsed: {}, spellCasts: {}, concentration: "", usesUsed: { custom: 2 },
    hitDiceUsed: 0, deathSaves: { success: 0, fail: 0 }, exhaustion: 0, updatedAt: 123,
    spells: ["Ray of Frost", ...spells.slice(1)],
  };
  const seed = (extra = {}) => env.withSecurityRulesDisabled(ctx =>
    setDoc(doc(ctx.firestore(), CH1), character("p1", {
      campaignId: "c1", className: "Wizard", ruleset: "5e-2024", spells, preparedSpells: ["Shield"],
      currentHp: 4, slotsUsed: { 1: 1 }, spellCasts: { Shield: 1 }, concentration: "Light",
      usesUsed: { "Arcane Recovery": 1, "Magic Initiate": 1, "Versatile: Magic Initiate": 1, custom: 2 }, ...extra,
    })));

  test("one Wizard cantrip, never a rebuild or another spell source", async () => {
    await seed();
    for (const bad of [
      ["Ray of Frost", "Message", "Mage Hand", "Shield"],
      ["Ray of Frost", "Mage Hand", "Light", "Shield"],
      ["Fire Bolt", "Light", "Mage Hand", "Ray of Frost"],
      ["Magic Missile", ...spells.slice(1)], ["Guidance", ...spells.slice(1)],
      ["Light", ...spells.slice(1)], spells.slice(1), [...spells, "Message"],
    ]) await assertFails(update("p1", CH1, { ...rest, spells: bad }));
    for (const extra of [
      { preparedSpells: [] }, { maxHp: 99 }, { features: ["extra"] }, { usesUsed: {} },
      { usesUsed: { custom: 2, "Versatile: Magic Initiate": 1 } },
      { usesUsed: { custom: 2, "Arcane Recovery": 1 } }, { slotsUsed: { 1: 1 } },
      { spellCasts: { Shield: 1 } }, { concentration: "Light" }, { pendingHitDiceRecovery: 1 },
    ]) await assertFails(update("p1", CH1, { ...rest, ...extra }));
    await assertFails(update("p1", CH1, { spells: rest.spells }));
    await assertFails(update("p2", CH1, rest));
    await assertSucceeds(update("p1", CH1, rest));
  });

  test("only a revised Wizard, with self-rest permission or a member's DM", async () => {
    for (const extra of [{ ruleset: "5e-2014" }, { className: "Sorcerer" },
      { spells: ["Fire Bolt", "Light", "Light", "Shield"] }]) {
      await seed(extra);
      await assertFails(update("p1", CH1, rest));
    }
    await seed();
    await update("dm", C, { "settings.rest.playersMayRest": false });
    await assertFails(update("p1", CH1, rest));
    await assertSucceeds(update("dm", CH1, rest));
  });
});

describe("revised Evocation Savant", () => {
  const solo = "users/p1/characters/evoker";
  const evoker = { className: "Wizard", subclass: "Evoker", ruleset: "5e-2024" };
  const pair = { first: "Magic Missile", second: "Scorching Ray" };
  const create = changes => set("p1", solo, character("p1", { ...evoker, ...changes }));

  ok("level 3 Evoker initial pair", () => create({ savantSpells: pair }));
  ok("all nine high-level Savant choices fit within the rules budget", () => create({
    level: 20, savantSpells: { ...pair, 5: "Fireball", 7: "Wall of Fire", 9: "Wall of Force", 11: "Chain Lightning",
      13: "Forcecage", 15: "Sunburst", 17: "Meteor Swarm" },
  }));
  for (const [label, extras] of Object.entries({
    cantrip: { savantSpells: { ...pair, first: "Fire Bolt" } },
    wrongSchool: { savantSpells: { ...pair, first: "Shield" } },
    wrongClass: { savantSpells: { ...pair, first: "Cure Wounds" } },
    futureTier: { savantSpells: { ...pair, 5: "Fireball" } },
    unknownTier: { level: 6, savantSpells: { ...pair, 6: "Fireball" } },
    wrongGrade: { level: 9, savantSpells: { ...pair, 5: "Wall of Force" } },
    duplicate: { level: 5, savantSpells: { ...pair, 5: "Magic Missile" } },
    overlap: { savantSpells: pair, spells: ["Magic Missile"] },
    incompletePair: { savantSpells: { first: "Magic Missile" } },
    legacyEdition: { ruleset: "5e-2014", savantSpells: pair },
    nonWizard: { className: "Fighter", savantSpells: pair },
    list: { savantSpells: Object.values(pair) },
    wrongType: { savantSpells: { ...pair, first: false } },
  })) no("Savant create: " + label, () => create(extras));

  test("locked first-subclass choice grants just the initial pair, even at a tier milestone", async () => {
    await assertSucceeds(update("dm", CH1, { className: "Wizard", level: 7 }));
    await assertFails(update("p1", CH1, { subclass: "Evoker" }));
    await assertFails(update("p1", CH1, { subclass: "Evoker", savantSpells: { ...pair, 7: "Ice Storm" } }));
    await assertSucceeds(update("p1", CH1, { subclass: "Evoker", savantSpells: pair }));
    await assertFails(update("p1", CH1, { savantSpells: { ...pair, 7: "Ice Storm" } }));
    await assertSucceeds(update("p1", CH1, { preparedSpells: ["Magic Missile"] }));
  });

  test("a released locked level-up may append one eligible spell at the new tier and preserve the pair", async () => {
    await update("dm", CH1, { className: "Wizard", level: 4, subclass: "Evoker", savantSpells: pair, pendingLevelUp: true })
      .catch(error => assert.fail("DM seed: " + error.message));
    const advance = { level: 5, pendingLevelUp: false, spells: ["Shield", "Counterspell"] };
    await assertFails(update("p1", CH1, { ...advance, savantSpells: { ...pair, first: "Burning Hands", 5: "Fireball" } }));
    await assertFails(update("p1", CH1, { ...advance, savantSpells: { ...pair, 5: "Ice Storm" } }));
    const saved = { ...pair, 5: "Shatter" }; // eligible below the new tier
    await update("p1", CH1, { ...advance, savantSpells: saved }).catch(error => assert.fail("Locked level-up: " + error.message));
    await assertFails(update("dm", CH1, { spells: ["Shatter"] }));
    await assertFails(update("dm", CH1, { savantSpells: deleteField() }));
    await update("dm", CH1, { className: "Fighter", subclass: deleteField(), savantSpells: deleteField() })
      .catch(error => assert.fail("DM class rebuild: " + error.message));
  });

  test("an old Evoker may claim the next tier but cannot backfill or bank a previous pick", async () => {
    await assertSucceeds(create({ level: 6 }));
    await assertFails(update("p1", solo, { savantSpells: pair }));
    await assertFails(update("p1", solo, { level: 7, savantSpells: { 5: "Fireball", 7: "Ice Storm" } }));
    await assertSucceeds(update("p1", solo, { level: 7, savantSpells: { 7: "Ice Storm" } }));
    await assertFails(update("p1", solo, { level: 8, savantSpells: { 7: "Ice Storm", 5: "Fireball" } }));
  });
});

describe("Ranger Hunter choice transitions", () => {
  const HUNT = "users/p1/characters/revised-hunter";
  const hunter = (extra = {}) => character("p1", {
    className: "Ranger", subclass: "Hunter", ruleset: "5e-2024", species: "Orc", ...extra,
  });
  const choices = { prey: "Colossus Slayer", defense: "Escape the Horde" };
  const swapped = { prey: "Horde Breaker", defense: "Multiattack Defense" };
  const stamp = () => ({ hunterRestAt: serverTimestamp() });
  const legacyAt15 = { prey: "Giant Killer", defense: "Steel Will", multiattack: "Volley", superiorDefense: "Evasion" };

  test("CREATE requires unlocked choices, forbids early, legacy-only, foreign and forged state", async () => {
    await assertFails(set("p1", HUNT, hunter()));
    await assertFails(set("p1", HUNT, hunter({ hunterChoices: choices })));
    await assertFails(set("p1", HUNT, hunter({ hunterChoices: { prey: "Giant Killer" } })));
    await assertFails(set("p1", HUNT, hunter({ className: "Fighter", hunterChoices: { prey: choices.prey } })));
    await assertFails(set("p1", HUNT, hunter({ level: 7, hunterChoices: { ...choices, extra: true } })));
    await assertFails(set("p1", HUNT, hunter({ level: 7, hunterChoices: choices, ...stamp() })));
    await assertSucceeds(set("p1", HUNT, hunter({ level: 7, hunterChoices: choices })));
    await assertSucceeds(set("p1", "users/p1/characters/legacy-hunter",
      hunter({ level: 15, ruleset: "5e-2014", hunterChoices: legacyAt15 })));
  });

  test("UPGRADE requires the new tier; never changes old picks", async () => {
    await assertSucceeds(set("p1", HUNT, hunter({ campaignId: "free", level: 6, hunterChoices: { prey: choices.prey } })));
    await assertFails(update("p1", HUNT, { level: 7 }));
    await assertFails(update("p1", HUNT, { level: 7, hunterChoices: swapped }));
    await assertFails(update("p1", HUNT, { level: 7, hunterChoices: swapped, ...stamp() }));
    await assertFails(update("dm", HUNT, { level: 7, hunterChoices: swapped }));
    await assertSucceeds(update("p1", HUNT, { level: 7, hunterChoices: choices }));
    await assertFails(update("p1", HUNT, { hunterChoices: deleteField() }));
    await assertFails(update("p1", HUNT, { hunterChoices: { prey: choices.prey, defense: null } }));
    await assertFails(update("p1", HUNT, { subclass: deleteField(), hunterChoices: deleteField() }));
    await assertSucceeds(update("p1", HUNT, { level: 6 }));
    await assertFails(update("p1", HUNT, { hunterChoices: swapped, ...stamp() }));
    await assertFails(update("p1", HUNT, { level: 7, hunterChoices: swapped }));
    await assertSucceeds(update("p1", HUNT, { level: 7 }));
  });

  test("Locked campaign can choose Hunter and prey atomically during level 2 to 3", async () => {
    await assertSucceeds(set("p1", HUNT, character("p1", { className: "Ranger", campaignId: "c1", level: 2 })));
    await assertFails(update("p1", HUNT, { level: 3, subclass: "Hunter" }));
    await assertSucceeds(update("p1", HUNT, { level: 3, subclass: "Hunter", hunterChoices: { prey: choices.prey } }));
    await assertFails(update("p1", HUNT, { level: 4, hunterChoices: { prey: swapped.prey } }));
  });

  test("REPAIR is allowed once on older locked sheets but does not permit a swap", async () => {
    await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), HUNT), hunter({ level: 7, campaignId: "c1" })));
    await assertSucceeds(update("p1", HUNT, { hunterChoices: choices }));
    await assertFails(update("p1", HUNT, { hunterChoices: swapped }));
    await assertFails(update("dm", HUNT, { hunterChoices: swapped }));
  });

  test("REST follows current campaign policy and preserves unrelated play and mechanics", async () => {
    await update("dm", C, { "settings.rest.playersMayRest": false });
    await assertSucceeds(set("p1", HUNT, hunter({ campaignId: "c1", level: 7, hunterChoices: choices,
      usesUsed: { "Adrenaline Rush": 2, "Favored Enemy": 1 }, slotsUsed: { 1: 1 } })));
    await assertFails(update("p1", HUNT, { hunterChoices: swapped, ...stamp() }));
    await assertFails(update("p2", HUNT, { hunterChoices: swapped, ...stamp() }));
    await assertFails(update("dm", HUNT, { hunterChoices: swapped, hunterRestAt: Timestamp.fromMillis(7) }));
    await assertFails(update("dm", HUNT, { hunterChoices: swapped, ...stamp(), level: 8 }));
    await assertFails(update("dm", HUNT, { hunterChoices: { prey: swapped.prey }, ...stamp() }));
    await assertFails(update("dm", HUNT, { hunterChoices: swapped, ...stamp(), spells: ["Heal"] }));
    await assertFails(update("dm", HUNT, { hunterChoices: swapped, ...stamp(), usesUsed: { "Adrenaline Rush": 0 } }));
    await assertSucceeds(update("dm", HUNT, {
      hunterChoices: swapped, ...stamp(), "usesUsed.Adrenaline Rush": 0,
    }));
    assert.equal((await read("p1", HUNT)).data().usesUsed["Favored Enemy"], 1);
    await update("dm", C, { "settings.rest.playersMayRest": true });
    const long = { currentHp: 10, tempHp: 0, slotsUsed: {}, usesUsed: {}, spellCasts: {}, concentration: "", hitDiceUsed: 0 };
    await assertSucceeds(update("p1", HUNT, { hunterChoices: choices, ...stamp(), ...long }));
    await assertSucceeds(update("p1", HUNT, stamp())); // keeping both options is also legal
    assert.deepEqual((await read("p1", HUNT)).data().hunterChoices, choices);
  });

  test("REST never swaps SRD 5.1 options; preserve all legacy locks on later levels", async () => {
    const { superiorDefense, ...earlier } = legacyAt15;
    await assertSucceeds(set("p1", HUNT, hunter({ ruleset: "5e-2014", level: 14, hunterChoices: earlier })));
    await assertFails(update("p1", HUNT, { hunterChoices: { ...earlier, prey: choices.prey }, ...stamp() }));
    await assertFails(update("p1", HUNT, { level: 15 }));
    await assertSucceeds(update("p1", HUNT, { level: 15, hunterChoices: legacyAt15 }));
    await assertFails(update("p1", HUNT, { hunterChoices: { ...legacyAt15, superiorDefense: "Uncanny Dodge" } }));
  });

  test("REST transaction rejects a dialog opened before a newer unchanged-choice rest", async () => {
    const { commitHunterChoice, hunterSnapshot } = await import("../src/lib/hunterPlay.ts");
    await set("p1", HUNT, hunter({ level: 7, hunterChoices: choices }));
    const expected = hunterSnapshot((await read("p1", HUNT)).data());
    await commitHunterChoice(at("p1", HUNT), expected, choices, "short", () => ({}));
    await assert.rejects(commitHunterChoice(at("p1", HUNT), expected, swapped, "short", () => ({})), /nicht mehr aktuell/);
    assert.deepEqual((await read("p1", HUNT)).data().hunterChoices, choices);
  });
});

describe("2024 Human Versatile", () => {
  const ref = "users/p1/characters/versatile";
  const alert = { feat: "Alert" };
  const savage = { feat: "Savage Attacker" };
  const skilled = { feat: "Skilled", skills: ["Arcana", "Perception"], tools: ["Flute"] };
  const wizard = { ability: "int", cantrip1: "Fire Bolt", cantrip2: "Light", spell: "Shield" };
  const cleric = { ability: "cha", cantrip1: "Guidance", cantrip2: "Light", spell: "Bless" };
  const druid = { ability: "wis", cantrip1: "Druidcraft", cantrip2: "Guidance", spell: "Entangle" };
  const initiate = (list, picks) => ({ feat: "Magic Initiate", list, picks });
  const origin = initiate("Druid", druid);
  const grant = "Versatile: Magic Initiate";
  const build = (humanOriginFeat, extra = {}) => character("p1", {
    ruleset: "5e-2024", species: "Human", className: "Fighter", background: "Soldier",
    skillProficiencies: ["Athletics", "Intimidation", "Survival"], humanOriginFeat, ...extra,
  });

  const feat = "Magic Initiate (Feat)";
  const lesson = "Lessons of the First Ones: Magic Initiate (Eldritch Invocation)";
  const grantAt = (className, level, picks) => ({ className, level, picks });
  const learned = grantAt("Warlock", 0, druid);
  const study = grantAt("Warlock", 4, cleric);
  const warlock = { className: "Warlock", level: 4, features: [lesson, feat],
    laterInitiates: { Druid: learned, Cleric: study } };

  const checked = data => {
    const target = at("p1",ref);
    return writeBatch(target.firestore).update(target,data)
      .set(doc(target,"history","initiates"), {checkedAt:serverTimestamp()}).commit();
  };
  test("later Initiate: create checks source markers, attained class levels, unique lists and picks", async () => {
    const sheet = build(alert, warlock);
    for (const patch of [
      { ruleset: "5e-2014" }, { level: 3 }, { features: [lesson] }, { features: [feat] },
      { className: "Fighter" }, { background: "Acolyte" }, { humanOriginFeat: origin },
      { usesUsed: { "Magic Initiate: Druid": 1 } }, { laterInitiates: { Ranger: learned } },
      { laterInitiates: { Wizard: learned } }, { laterInitiates: { Druid: {} } },
      { laterInitiates: { Druid: { ...learned, extra: true } } },
      { laterInitiates: { Druid: { ...learned, level: 2 } } },
      { laterInitiates: { Druid: { ...learned, picks: { ...druid, spell: "Bless" } } } },
      { laterInitiates: { Druid: learned, Wizard: { ...learned, picks: wizard } } },
      { features: [feat, feat], laterInitiates: { Cleric: study, Wizard: { ...study, picks: wizard } } },
    ]) await assertFails(set("p1", ref, { ...sheet, ...patch }));
    await assertSucceeds(set("p1", ref, sheet));
    await assertFails(checked({ features: [feat] }));
    await assertFails(checked({ laterInitiates: { Druid: learned }, features: [lesson] }));
    await assertFails(checked({ background: "Acolyte" }));
    await assertFails(checked({ humanOriginFeat: origin }));
    await assertFails(checked({ "laterInitiates.Druid.picks.spell": "Healing Word" }));
    await assertSucceeds(checked({ level: 2, features: [lesson], laterInitiates: { Druid: learned } }));
    await assertSucceeds(checked({ features: [], laterInitiates: deleteField() }));
    await assertSucceeds(checked({ features: [lesson], laterInitiates: { Druid: learned } }));
  });

  test("later Initiate: an old bare marker cannot pay for a new grant", async () => {
    await assertSucceeds(set("p1", ref, build(alert, { className: "Warlock", features: [feat] })));
    const step = { level: 4, laterInitiates: { Cleric: study } };
    await assertFails(checked(step));
    await assertFails(checked({ ...step, features: [feat,feat,feat] }));
    await assertSucceeds(checked({ ...step, features: [feat,feat] }));
  });

  test("later Initiate: locked ASI and Lesson together, one legal replacement each, no silent removal", async () => {
    await assertSucceeds(set("p1", ref, build(alert, { className: "Warlock", campaignId: "c1", features: [] })));
    await assertFails(checked(warlock));
    await assertSucceeds(update("dm", ref, { pendingLevelUp: true }));
    const advance = { ...warlock, pendingLevelUp: false };
    await assertFails(checked({ ...advance, features: [feat] }));
    await assertFails(checked({ ...advance, features: [lesson] }));
    await assertFails(update("p1", ref, advance));
    await assertFails(set("p1", ref + "/history/initiates", { checkedAt: serverTimestamp() }));
    await assertSucceeds(checked(advance));
    await assertFails(update("p1", ref, { features: [] }));
    await assertSucceeds(update("dm", ref, { pendingLevelUp: true }));
    const next = { level: 5, pendingLevelUp: false };
    for (const patch of [
      { laterInitiates: deleteField() }, { features: [] },
      { "laterInitiates.Druid.level": 4 }, { "laterInitiates.Cleric.className": "Fighter" },
      { "laterInitiates.Druid.picks.ability": "int" }, { "laterInitiates.Druid.picks.spell": "Shield" },
      { "laterInitiates.Druid.picks.cantrip2": "Druidcraft" },
      { "laterInitiates.Druid.picks.spell": "Healing Word", "laterInitiates.Druid.picks.cantrip2": "Message" },
      { "laterInitiates.Wizard": { ...study, picks: wizard }, features: [lesson, feat, feat] },
    ]) await assertFails(checked({ ...next, ...patch }));
    await assertSucceeds(checked({ ...next, "laterInitiates.Druid.picks.spell": "Healing Word",
      "laterInitiates.Cleric.picks.cantrip1": "Mending" }));
    await assertSucceeds(update("dm", ref, { pendingLevelUp: true }));
    await assertSucceeds(checked({ level: 6, pendingLevelUp: false, features: [feat],
      "laterInitiates.Druid": deleteField() }));
  });

  test("later Initiate: independent counters for identical spells, all-or-none party and solo resets", async () => {
    const a = "Magic Initiate: Druid", b = "Magic Initiate: Cleric";
    const spell = "Healing Word";
    const reset = { usesUsed: {}, slotsUsed: {}, spellCasts: {}, concentration: "" };
    const claim = { usesUsed: { [a]: 1 }, spellCasts: { [spell]: 1 } };
    const same = { Druid: { ...learned, picks: { ...druid, spell } }, Cleric: { ...study, picks: { ...cleric, spell } } };
    await assertFails(update("p1", CH1, claim));
    await assertSucceeds(set("p1", ref, build(alert, { ...warlock, laterInitiates: same })));
    for (const patch of [
      { usesUsed: { [a]: 2 } }, { usesUsed: { [a]: 1, [b]: 1 } }, { usesUsed: { "Magic Initiate: Wizard": 1 } },
      { spellCasts: { Bless: 1 } }, { concentration: "Bless" }, { spellCasts: { [spell]: 2 } },
    ]) await assertFails(update("p1", ref, { ...claim, ...patch }));
    await assertSucceeds(update("p1", ref, claim));
    await assertSucceeds(update("p1", ref, reset));
    await assertSucceeds(update("p1", ref, { campaignId: "c1" }));
    await assertSucceeds(update("dm", C, { settings: { rest: { playersMayRest: false } } }));
    await assertSucceeds(update("p1", ref, claim));
    await assertSucceeds(update("p1", ref, { usesUsed: { [a]: 1, [b]: 1 }, spellCasts: { [spell]: 2 } }));
    await assertFails(update("p1", ref, reset));
    await assertFails(update("dm", ref, { ...reset, usesUsed: { [b]: 1 } }));
    await assertSucceeds(update("dm", ref, reset));
    await assertSucceeds(update("p1", ref, claim));
  });

  test("requires a 2024 Human and an exact, available Origin choice", async () => {
    for (const [i, data] of [
      build(alert, { ruleset: "5e-2014" }), build(alert, { species: "Elf" }),
      build(alert, { background: "Criminal" }), build(savage), build({ feat: "Tough" }),
      build(null), build({ ...alert, bonus: true }), build({ ...origin, bonus: true }),
      build(initiate("Wizard", wizard), { background: "Sage" }),
      build(initiate("Cleric", cleric), { background: "Acolyte" }),
      build(initiate("Bard", wizard)), build(initiate("Druid", wizard)),
      build(initiate("Druid", { ...druid, spell: "Shield" })),
      build(initiate("Druid", { ...druid, cantrip2: "Druidcraft" })),
      build(initiate("Druid", { ...druid, extra: true })),
      build(alert, { background: "Druid", magicInitiate: druid }),
      build(origin, { usesUsed: { [grant]: 1 } }),
    ].entries()) await assertFails(set("p1", ref + "-bad-" + i, data));
    for (const [i, feat] of [alert, skilled, origin, initiate("Wizard", wizard), initiate("Cleric", cleric)].entries()) {
      await assertSucceeds(set("p1", ref + i, build(feat)));
    }
    await assertSucceeds(set("p1", ref, build(savage, { background: "Criminal" })));
  });

  test("Skilled grants exactly three new proficiencies, kept separate on rebuild", async () => {
    await assertSucceeds(set("p1", ref, build(skilled)));
    for (const patch of [
      { skills: ["Nature"] }, { skills: ["Nature", "Nature"] }, { skills: ["Nature", "Survival"] },
      { skills: ["Nature", "Invented"] }, { skills: ["Nature", 3] }, { tools: [42] },
      { tools: ["Fake"] }, { skills: [], tools: ["Dice", "Dice", "Flute"] }, { extra: [] },
    ]) await assertFails(update("p1", ref, { humanOriginFeat: { ...skilled, ...patch } }));
    await assertFails(update("p1", ref, { skillProficiencies: ["Perception"] }));
    await assertFails(update("p1", ref, { background: "Sage" }));
    await assertFails(update("p1", ref, { species: "Elf" }));
    await assertSucceeds(update("p1", ref, { humanOriginFeat: { ...skilled, tools: ["Thieves’ Tools"] } }));
    await assertFails(update("p1", ref, { className: "Rogue" }));
    await assertFails(update("p1", ref, { className: "Druid", humanOriginFeat: { ...skilled, tools: ["Herbalism Kit"] } }));
    await assertSucceeds(update("p1", ref, { humanOriginFeat: alert }));
    await assertFails(update("p1", ref, { background: "Criminal" }));
    await assertSucceeds(update("p1", ref, { species: "Elf", humanOriginFeat: deleteField() }));
  });

  test("legacy sheets remain playable; only the DM can apply a locked rebuild", async () => {
    await assertSucceeds(update("dm", CH1, { species: "Human", background: "Sage", className: "Wizard" }));
    await assertSucceeds(update("p1", CH1, { currentHp: 8 }));
    await assertFails(update("p1", CH1, { humanOriginFeat: alert }));
    await assertSucceeds(update("p1", CH1, { pendingEdit: { changes: { humanOriginFeat: origin } } }));
    await assertFails(update("dm", CH1, { humanOriginFeat: initiate("Wizard", wizard) }));
    await assertSucceeds(update("dm", CH1, { humanOriginFeat: origin, pendingEdit: deleteField(), pendingLevelUp: true }));
    await assertFails(update("p1", CH1, { humanOriginFeat: deleteField() }));
    await assertFails(update("p1", CH1, { level: 4, pendingLevelUp: false, humanOriginFeat: alert }));
    await assertSucceeds(update("p1", CH1, { level: 4, pendingLevelUp: false }));
  });

  test("dual Initiate: a locked Human changes one pick per grant only with an authorized level", async () => {
    await assertSucceeds(set("p1", ref, build(origin, { campaignId: "c1", background: "Sage", magicInitiate: wizard })));
    const change = picks => initiate("Druid", { ...druid, ...picks });
    const replaced = change({ spell: "Healing Word" });
    const advance = { level: 4, pendingLevelUp: false, humanOriginFeat: replaced };
    await assertFails(update("p1", ref, advance));
    await assertFails(update("p1", ref, { ...advance, campaignId: deleteField() }));
    await assertSucceeds(update("dm", ref, { pendingLevelUp: true }));
    await assertFails(update("p1", ref, { humanOriginFeat: replaced }));
    await assertFails(update("p1", ref, { ...advance, level: 5 }));
    await assertFails(update("p2", ref, advance));
    await assertFails(update("p1", ref, { ...advance, campaignId: "free" }));
    await assertFails(update("p1", ref, { ...advance, background: "Acolyte", magicInitiate: cleric }));
    for (const humanOriginFeat of [
      deleteField(), null, alert, initiate("Cleric", cleric), { ...replaced, extra: true },
      change({ extra: true }), change({ ability: "int" }), change({ spell: "Shield" }),
      change({ spell: "Mending" }), change({ cantrip1: "Healing Word" }), change({ cantrip2: "Light" }),
      change({ cantrip2: druid.cantrip1 }), change({ cantrip1: "Mending", cantrip2: "Produce Flame" }),
      change({ spell: "Healing Word", cantrip1: "Produce Flame" }),
    ]) await assertFails(update("p1", ref, { ...advance, humanOriginFeat }));
    await assertFails(update("p1", ref, { level: 4, pendingLevelUp: false, "humanOriginFeat.picks.spell": deleteField() }));
    await assertFails(update("p1", ref, { ...advance, magicInitiate: { ...wizard, spell: "Sleep", cantrip1: "Message" } }));
    await assertSucceeds(update("p1", ref, advance));
    await assertFails(update("p1", ref, { level: 5, "humanOriginFeat.picks.cantrip2": "Mending" }));
    await assertSucceeds(update("dm", C, { level: 5 }));
    await assertSucceeds(update("p1", ref, { level: 5, "humanOriginFeat.picks.cantrip2": "Mending",
      "magicInitiate.spell": "Sleep" }));
  });

  test("dual Initiate: no locked feat acquisition or conversion, including on legacy sheets", async () => {
    const advance = { level: 4, pendingLevelUp: false, humanOriginFeat: initiate("Druid", { ...druid, spell: "Healing Word" }) };
    for (const extra of [{ ruleset: "5e-2014" }, { species: "Elf" }, { humanOriginFeat: alert }, { humanOriginFeat: null }]) {
      await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), ref),
        build(origin, { campaignId: "c1", pendingLevelUp: true, ...extra })));
      await assertFails(update("p1", ref, advance));
    }
    await assertSucceeds(set("p1", ref + "-legacy", character("p1", { species: "Human", campaignId: "c1" })));
    await assertSucceeds(update("dm", ref + "-legacy", { pendingLevelUp: true }));
    await assertFails(update("p1", ref + "-legacy", advance));
  });

  test("dual Initiate: locked Evoker/Sage and Lore Bard replace both grants alongside class picks", async () => {
    const pair = { first: "Magic Missile", second: "Thunderwave" };
    for (const [sheet, picks] of [
      [{ className: "Wizard", subclass: "Evoker", level: 4, savantSpells: pair },
        { savantSpells: { ...pair, 5: "Fireball" } }],
      [{ className: "Bard", subclass: "College of Lore", level: 6, loreSpells: ["Guidance", "Fireball"] },
        { loreSpells: ["Polymorph", "Fireball"] }],
    ]) {
      const path = ref + sheet.className;
      await assertSucceeds(set("p1", path, build(origin, { ...sheet, campaignId: "c1", background: "Sage",
        magicInitiate: wizard, spells: ["Detect Magic"], spellCasts: { "Detect Magic": 1 } })));
      await assertSucceeds(update("dm", path, { pendingLevelUp: true }));
      await assertSucceeds(update("p1", path, { ...picks, level: sheet.level + 1, pendingLevelUp: false,
        spells: ["Detect Magic", "Dispel Magic"], magicInitiate: { ...wizard, cantrip2: "Message" },
        humanOriginFeat: initiate("Druid", { ...druid, cantrip2: "Mending" }) })).catch(e => { throw new Error(sheet.className, { cause: e }); });
    }
  });

  test("concurrent grants for the same spell keep independent claims and a shared cast count", async () => {
    const { claimMagicInitiate } = await import("../src/lib/magicInitiatePlay.ts");
    const spell = "Healing Word";
    await assertSucceeds(set("p1", ref, build(initiate("Druid", { ...druid, spell }), {
      background: "Acolyte", magicInitiate: { ...cleric, spell }, campaignId: "c1",
    })));
    const results = await Promise.allSettled(["human", "human", "feat"].map(source =>
      claimMagicInitiate(at("p1", ref), spell, false, source)));
    assert.equal(results.filter(x => x.status === "fulfilled").length, 2,
      results.map(r => r.status === "fulfilled" ? "ok" : r.reason.message).join("; "));
    const sheet = (await read("p1", ref)).data();
    assert.deepEqual(sheet.usesUsed, { [grant]: 1, "Magic Initiate": 1 });
    assert.deepEqual(sheet.spellCasts, { [spell]: 2 });
  });

  test("a stored zero does not prevent Long Rest or mask a background claim", async () => {
    const reset = { slotsUsed: {}, usesUsed: {}, spellCasts: {}, concentration: "" };
    await assertSucceeds(set("p1", ref, build(origin, { background: "Acolyte", magicInitiate: cleric, campaignId: "c1",
      usesUsed: { [grant]: 0, "Magic Initiate": 0 } })));
    await assertSucceeds(update("dm", C, { settings: { rest: { playersMayRest: false } } }));
    await assertSucceeds(update("p1", ref, { usesUsed: { [grant]: 0, "Magic Initiate": 1 }, spellCasts: { Bless: 1 } }));
    await assertFails(update("p1", ref, reset));
    await assertSucceeds(update("dm", ref, reset));
    await assertSucceeds(set("p1", ref + "-solo", build(origin, { usesUsed: { [grant]: 0 } })));
    await assertSucceeds(update("p1", ref + "-solo", reset));
  });

  test("tracks each free cast separately and requires a complete authorized rest", async () => {
    const human = { [grant]: 1 };
    const both = { ...human, "Magic Initiate": 1 };
    const claim = { usesUsed: human, spellCasts: { Entangle: 1 }, concentration: "Entangle" };
    const reset = { slotsUsed: {}, usesUsed: {}, spellCasts: {}, concentration: "" };
    await assertFails(update("p1", CH1, claim));
    await assertSucceeds(set("p1", ref, build(origin, { background: "Acolyte", magicInitiate: cleric, campaignId: "c1" })));
    await assertSucceeds(update("dm", C, { settings: { rest: { playersMayRest: false } } }));
    for (const patch of [
      { usesUsed: both }, { usesUsed: { [grant]: 2 } }, { usesUsed: { ...human, other: 1 } },
      { spellCasts: { Bless: 1 } }, { spellCasts: { Entangle: 2 } }, { concentration: "Bless" },
    ]) await assertFails(update("p1", ref, { ...claim, ...patch }));
    await assertSucceeds(update("p1", ref, claim));
    await assertFails(update("p1", ref, { usesUsed: {}, spellCasts: {} }));
    await assertSucceeds(update("p1", ref, { usesUsed: both, spellCasts: { Entangle: 1, Bless: 1 } }));
    await assertFails(update("p1", ref, reset));
    await assertFails(update("dm", ref, { ...reset, usesUsed: human }));
    await assertFails(update("dm", ref, { ...reset, usesUsed: { "Magic Initiate": 1 } }));
    await assertSucceeds(update("dm", ref, reset));
    await assertSucceeds(update("p1", ref, claim));
    await assertSucceeds(update("dm", C, { settings: { rest: { playersMayRest: true } } }));
    await assertSucceeds(update("p1", ref, reset));
  });

  test("Resourceful: a Long Rest that resets the Versatile cast may also grant, never clear, inspiration", async () => {
    const seedSheet = data => env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), ref), data));
    const reset = { slotsUsed: {}, usesUsed: {}, spellCasts: {}, concentration: "" };
    const sheet = build(origin, { campaignId: "c1", usesUsed: { [grant]: 1 }, spellCasts: { Entangle: 1 } });
    for (const actor of ["p1", "dm"]) {
      await seedSheet({ ...sheet, ruleset: "2024" });
      await assertSucceeds(update(actor, ref, { ...reset, inspiration: true }));
      await seedSheet({ ...sheet, ruleset: "2014" });
      await assertFails(update(actor, ref, { ...reset, inspiration: true }));
    }
    await seedSheet(sheet);
    for (const inspiration of [false, "yes"]) await assertFails(update("p1", ref, { ...reset, inspiration }));
    await assertFails(update("p1", ref, { ...reset, inspiration: true, name: "Z", spellCasts: { Entangle: 1 } }));
    await assertSucceeds(update("p1", ref, { ...reset, inspiration: true }));
    await seedSheet({ ...sheet, inspiration: true });
    for (const inspiration of [false, deleteField()]) {
      await assertFails(update("p1", ref, { ...reset, inspiration }));
      await assertFails(update("dm", ref, { ...reset, inspiration }));
    }
    await assertSucceeds(update("dm", ref, reset));
    // DM party Long Rest shape (restParty): full play-state reset plus the Resourceful grant.
    const party = { currentHp: 10, tempHp: 0, deathSaves: { success: 0, fail: 0 }, slotsUsed: {}, usesUsed: {},
      spellCasts: {}, concentration: deleteField(), hitDiceUsed: 0, exhaustion: 0, updatedAt: 2, inspiration: true };
    await seedSheet({ ...sheet, concentration: "Entangle", exhaustion: 1, hitDiceUsed: 2 });
    await assertFails(update("dm", ref, { ...party, inspiration: false }));
    await assertSucceeds(update("dm", ref, party));
    // Background and Versatile casts spent together reset in one ordinary owner rest.
    const both = build(origin, { background: "Acolyte", magicInitiate: cleric, campaignId: "c1",
      usesUsed: { [grant]: 1, "Magic Initiate": 1 }, spellCasts: { Entangle: 1, Bless: 1 } });
    await seedSheet(both);
    await assertFails(update("p1", ref, { ...reset, usesUsed: { "Magic Initiate": 1 }, inspiration: true }));
    await assertSucceeds(update("p1", ref, { ...reset, inspiration: true }));
    await seedSheet({ ...both, inspiration: true });
    await assertFails(update("p1", ref, { ...reset, inspiration: false }));
    await seedSheet({ ...both, species: "Elf" });
    await assertFails(update("dm", ref, { ...reset, inspiration: true }));
    await assertSucceeds(update("dm", ref, reset));
  });
});

describe("2024 background Magic Initiate", () => {
  const cleric = { ability: "cha", cantrip1: "Sacred Flame", cantrip2: "Light", spell: "Bless" };
  const wizard = { ability: "wis", cantrip1: "Fire Bolt", cantrip2: "Light", spell: "Shield" };
  const spent = { "Magic Initiate": 1 };
  const reset = { slotsUsed: {}, usesUsed: {}, spellCasts: {}, concentration: "", currentHp: 10 };
  const choice = (magicInitiate = cleric) => ({ magicInitiate });

  test("validates the background, edition, exact shape, distinct cantrips and same-list spell grades", async () => {
    const build = (extra = {}) => character("p1", { className: "Fighter", background: "Acolyte", ruleset: "5e-2024", ...extra });
    for (const [i, extra] of [
      { background: "Soldier" }, { ruleset: "5e-2014" }, { magicInitiate: wizard },
      choice({ ...cleric, ability: "str" }), choice({ ...cleric, cantrip2: cleric.cantrip1 }),
      choice({ ...cleric, spell: "Light" }), choice({ ...cleric, cantrip1: "Fire Bolt" }),
      choice({ ...cleric, extra: "field" }), choice(null), { usesUsed: spent },
    ].entries()) await assertFails(set("p1", `users/p1/characters/invalid-mi-${i}`, build({ ...choice(), ...extra })));
    await assertSucceeds(set("p1", "users/p1/characters/cleric-mi", build(choice())));
    await assertSucceeds(set("p1", "users/p1/characters/wizard-mi", build({ background: "Sage", ...choice(wizard) })));
    await assertSucceeds(set("p1", "users/p1/characters/legacy-mi", build()));
  });

  test("can fill an old locked sheet, but replaces only one spell at a permitted level-up", async () => {
    await assertSucceeds(update("dm", CH1, { background: "Acolyte", spells: ["Light", "Bless"] }));
    await assertFails(update("p1", CH1, { ...choice(), spells: ["Light"] }));
    await assertSucceeds(update("p1", CH1, choice()));
    assert.deepEqual((await read("p1", CH1)).data().spells, ["Light", "Bless"]);
    const changed = { ...cleric, cantrip1: "Guidance" };
    await assertFails(update("p1", CH1, choice(changed)));
    await assertFails(update("p1", CH1, { level: 4, ...choice(changed) }));
    await assertSucceeds(update("dm", CH1, { pendingLevelUp: true }));
    const advance = { level: 4, pendingLevelUp: false };
    await assertFails(update("p1", CH1, { ...advance, ...choice({ ...changed, spell: "Bane" }) }));
    await assertFails(update("p1", CH1, { ...advance, ...choice({ ...changed, ability: "wis" }) }));
    await assertFails(update("p1", CH1, { ...advance, magicInitiate: deleteField() }));
    await assertSucceeds(update("p1", CH1, { ...advance, ...choice(changed) }));
  });

  test("a combined locked Evoker/Sage level-up fits the Firestore evaluation budget", async () => {
    const pair = { first: "Magic Missile", second: "Thunderwave" };
    await assertSucceeds(update("dm", CH1, {
      ruleset: "5e-2024", className: "Wizard", background: "Sage", level: 4, subclass: "Evoker",
      species: "Human", humanOriginFeat: { feat: "Magic Initiate", list: "Cleric", picks: cleric },
      savantSpells: pair, pendingLevelUp: true, spellCasts: {}, ...choice(wizard),
    })).catch(e => assert.fail("DM assignment: " + e.message));
    await assertSucceeds(update("p1", CH1, {
      level: 5, pendingLevelUp: false, savantSpells: { ...pair, 5: "Fireball" },
      ...choice({ ...wizard, cantrip1: "Ray of Frost" }),
    })).catch(e => assert.fail("Combined owner level-up: " + e.message));
  });

  test("claims atomically, preserves other counters and requires a permitted long-rest reset", async () => {
    const { claimMagicInitiate } = await import("../src/lib/magicInitiatePlay.ts");
    await assertSucceeds(update("dm", CH1, { background: "Acolyte", ...choice(), usesUsed: { "sr:Other": 2 } }));
    await assertSucceeds(update("dm", C, { settings: { rest: { playersMayRest: false } } }));
    await assertFails(update("p1", CH1, { usesUsed: spent, spellCasts: { Bless: 1 } }));
    await assertFails(update("p1", CH1, { usesUsed: { "sr:Other": 2, ...spent }, spellCasts: { Bane: 1 } }));
    const results = await Promise.allSettled([0, 1].map(() => claimMagicInitiate(at("p1", CH1), "Bless", true)));
    assert.equal(results.filter(x => x.status === "fulfilled").length, 1);
    const sheet = (await read("p1", CH1)).data();
    assert.deepEqual(sheet.usesUsed, { "sr:Other": 2, ...spent });
    assert.equal(sheet.spellCasts.Bless, 1);
    assert.equal(sheet.concentration, "Bless");

    await assertFails(update("p1", CH1, reset));
    await assertFails(update("dm", CH1, { usesUsed: { "sr:Other": 0 } }));
    await assertSucceeds(update("dm", CH1, { usesUsed: { "sr:Other": 0, ...spent } }));
    for (const usesUsed of [{}, { "sr:Other": 1 }, { "sr:Other": 0, injected: 1 }]) {
      await assertFails(update("dm", CH1, { ...reset, usesUsed, concentration: deleteField() }));
    }
    const preserved = { ...reset, usesUsed: { "sr:Other": 0 } };
    await assertFails(update("p1", CH1, preserved));
    await assertSucceeds(update("dm", CH1, { ...preserved, concentration: deleteField() }));
    await assertSucceeds(claimMagicInitiate(at("p1", CH1), "Bless", true));
    await assertSucceeds(update("dm", C, { settings: { rest: { playersMayRest: true } } }));
    await assertFails(update("p1", CH1, { ...reset, magicInitiate: deleteField() }));
    await assertSucceeds(update("p1", CH1, preserved));
    await assertSucceeds(claimMagicInitiate(at("p1", CH1), "Bless", true));
  });
});

test("locked Hunter advances with an Acolyte replacement and only a long rest refreshes it", async () => {
  const { claimMagicInitiate } = await import("../src/lib/magicInitiatePlay.ts");
  const ref = "users/p1/characters/acolyte-hunter-combined";
  const feat = { ability: "wis", cantrip1: "Sacred Flame", cantrip2: "Light", spell: "Bless" };
  const prey = { prey: "Colossus Slayer" };
  await assertSucceeds(set("p1", ref, character("p1", {
    ruleset: "5e-2024", className: "Ranger", background: "Acolyte", campaignId: "c1", level: 2, magicInitiate: feat,
  })));
  await assertSucceeds(update("p1", ref, {
    level: 3, subclass: "Hunter", hunterChoices: prey, magicInitiate: { ...feat, cantrip1: "Guidance" },
  }));
  await assertSucceeds(claimMagicInitiate(at("p1", ref), "Bless", true));
  await assertSucceeds(update("p1", ref, { "usesUsed.sentinel": 3, "usesUsed.Favored Enemy": 2 }));
  const rest = { hunterRestAt: serverTimestamp(), hunterChoices: { prey: "Horde Breaker" }, usesUsed: { sentinel: 3 } };
  await assertFails(update("p1", ref, rest));
  const long = { ...rest, slotsUsed: {}, spellCasts: {}, concentration: "" };
  await assertFails(update("p1", ref, { ...long, usesUsed: {} }));
  await assertFails(update("p1", ref, { ...long, usesUsed: { sentinel: 3, "Magic Initiate": 1 } }));
  await assertSucceeds(update("p1", ref, long));
  await assertSucceeds(claimMagicInitiate(at("p1", ref), "Bless", true));
});

describe("SRD starting equipment and 2024 Weapon Mastery", () => {
  const WM = "users/p1/characters/wm";
  const ROGUE = "users/p1/characters/wmrogue";
  const LEGACY = "users/p1/characters/wmlegacy";
  const SOLO = "users/p1/characters/wmsolo";
  const fighter = (extra = {}) => character("p1", { ruleset: "5e-2024", className: "Fighter", level: 1, ...extra });
  const rest = { currentHp: 10, tempHp: 0, slotsUsed: {}, usesUsed: {}, spellCasts: {}, concentration: "", hitDiceUsed: 0,
    deathSaves: { success: 0, fail: 0 }, exhaustion: 0, updatedAt: 1 };
  const kit = [{ id: "a1", name: "Chain Mail", qty: 1, category: "armor", srd: "chain-mail", equipped: true, armor: { type: "heavy", ac: 16 } },
    { id: "a2", name: "Greatsword", qty: 1, category: "weapon", srd: "greatsword", equipped: true }];
  beforeEach(() => env.withSecurityRulesDisabled(async (ctx) => {
    const admin = ctx.firestore();
    await setDoc(doc(admin, WM), fighter({ campaignId: "c1", level: 3, weaponMasteries: ["greatsword", "flail", "javelin"] }));
    await setDoc(doc(admin, ROGUE), fighter({ campaignId: "c1", className: "Rogue", weaponMasteries: ["dagger", "shortbow"] }));
    await setDoc(doc(admin, LEGACY), fighter({ campaignId: "c1", level: 3 }));
    await setDoc(doc(admin, SOLO), fighter({ weaponMasteries: ["greatsword", "flail", "javelin"] }));
  }));

  ok("create: 2024 Fighter with starting items, coins and three masteries", () => set("p1", "users/p1/characters/new",
    fighter({ items: kit, coins: { cp: 0, sp: 0, ep: 0, gp: 4, pp: 0 }, weaponMasteries: ["greatsword", "flail", "javelin"] })));
  no("create: four masteries at Fighter 1", () => set("p1", "users/p1/characters/new", fighter({ weaponMasteries: ["greatsword", "flail", "javelin", "longbow"] })));
  no("create: a duplicate kind", () => set("p1", "users/p1/characters/new", fighter({ weaponMasteries: ["greatsword", "greatsword"] })));
  no("create: an unknown kind", () => set("p1", "users/p1/characters/new", fighter({ weaponMasteries: ["lightsaber"] })));
  no("create: 2014 rules have no Weapon Mastery", () => set("p1", "users/p1/characters/new", fighter({ ruleset: "5e-2014", weaponMasteries: ["greatsword"] })));
  no("create: a Wizard has no Weapon Mastery", () => set("p1", "users/p1/characters/new", fighter({ className: "Wizard", weaponMasteries: ["dagger"] })));
  no("create: Barbarian picks a ranged weapon", () => set("p1", "users/p1/characters/new", fighter({ className: "Barbarian", weaponMasteries: ["longbow"] })));
  no("create: Rogue picks a Longsword", () => set("p1", "users/p1/characters/new", fighter({ className: "Rogue", weaponMasteries: ["longsword"] })));
  no("create: more than 100 items", () => set("p1", "users/p1/characters/new", fighter({ items: Array.from({ length: 101 }, (_, i) => ({ id: String(i) })) })));

  // Campaign c1 is level 3: the DM releases the level-up (pendingLevelUp) first.
  const release = () => env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), WM), { pendingLevelUp: true }, { merge: true }));
  ok("locked level-up 3 → 4 adds the fourth kind", async () => {
    await release();
    await update("p1", WM, { level: 4, maxHp: 18, weaponMasteries: ["greatsword", "flail", "javelin", "longbow"], pendingLevelUp: false });
  });
  no("locked: a fourth kind without the level-up", () => update("p1", WM, { maxHp: 18, weaponMasteries: ["greatsword", "flail", "javelin", "longbow"] }));
  no("locked level-up adds two kinds at once", async () => {
    await release();
    await update("p1", WM, { level: 4, maxHp: 18, weaponMasteries: ["greatsword", "flail", "javelin", "longbow", "maul"], pendingLevelUp: false });
  });
  no("locked: swap without a Long Rest", () => update("p1", WM, { weaponMasteries: ["greatsword", "flail", "longbow"] }));
  test("mastery rest preserves custom counters", async () => {
    await assertSucceeds(update("p1", WM, { usesUsed: { sentinel: 3, "Action Surge": 1 } }));
    const swap = { ...rest, weaponMasteries: ["greatsword", "flail", "longbow"] };
    await assertFails(update("p1", WM, swap));
    await assertFails(update("p1", WM, { ...swap, usesUsed: { sentinel: 4 } }));
    await assertSucceeds(update("p1", WM, { ...swap, usesUsed: { sentinel: 3 } }));
  });
  ok("locked: Long Rest swaps one Fighter kind", () => update("p1", WM, { ...rest, weaponMasteries: ["greatsword", "flail", "longbow"] }));
  no("locked: Long Rest swaps two Fighter kinds", () => update("p1", WM, { ...rest, weaponMasteries: ["greatsword", "maul", "longbow"] }));
  no("locked: Long Rest swap drops a kind", () => update("p1", WM, { ...rest, weaponMasteries: ["greatsword", "flail"] }));
  no("locked: Long Rest swap with spell slots left", () => update("p1", WM, { ...rest, slotsUsed: { 1: 1 }, weaponMasteries: ["greatsword", "flail", "longbow"] }));
  no("locked: Long Rest swap smuggles another field", () => update("p1", WM, { ...rest, name: "Z", weaponMasteries: ["greatsword", "flail", "longbow"] }));
  ok("locked: Rogue Long Rest changes both kinds", () => update("p1", ROGUE, { ...rest, weaponMasteries: ["rapier", "scimitar"] }));
  no("locked: Long Rest swap when the campaign forbids self rests", async () => {
    await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), C), { settings: { rest: { playersMayRest: false } } }, { merge: true }));
    await update("p1", WM, { ...rest, weaponMasteries: ["greatsword", "flail", "longbow"] });
  });
  ok("locked: an older sheet fills its missing kinds without a rest", () => update("p1", LEGACY, { weaponMasteries: ["greatsword", "flail", "javelin"], updatedAt: 1 }));
  no("locked: filling more kinds than the level allows", () => update("p1", LEGACY, { weaponMasteries: ["greatsword", "flail", "javelin", "longbow"] }));
  ok("locked: unrelated play changes keep working", () => update("p1", WM, { currentHp: 3, updatedAt: 2 }));
  ok("DM sets valid kinds", () => update("dm", WM, { weaponMasteries: ["maul", "flail", "javelin"] }));
  no("DM sets invalid kinds", () => update("dm", WM, { weaponMasteries: ["maul", "flail", "javelin", "longbow"] }));

  ok("solo rebuild changes kinds freely", () => update("p1", SOLO, { weaponMasteries: ["longbow", "maul", "dagger"] }));
  no("solo rebuild to Wizard keeps kinds", () => update("p1", SOLO, { className: "Wizard" }));
  ok("solo rebuild to Wizard removes kinds", () => update("p1", SOLO, { className: "Wizard", weaponMasteries: deleteField() }));
  no("solo: switching the edition keeps kinds", () => update("p1", SOLO, { ruleset: "5e-2014" }));
});

// 2024 Human Resourceful: every finished Long Rest grants Heroic Inspiration. The narrow
// special rest routes may set it to true in the same write, but can never clear it.
describe("2024 Human Resourceful on special Long Rests", () => {
  const seed = (path, data) => env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), path), data));
  const human = { ruleset: "5e-2024", species: "Human" };
  const HUNT = "users/p1/characters/resourceful-hunter";
  const WM = "users/p1/characters/resourceful-wm";
  const reset = { currentHp: 10, tempHp: 0, slotsUsed: {}, usesUsed: {}, spellCasts: {}, concentration: "",
    hitDiceUsed: 0, deathSaves: { success: 0, fail: 0 }, exhaustion: 0, updatedAt: 1 };
  const clears = [false, deleteField()];
  const malformed = [false, "yes", 1, null];

  test("ordinary locked Long Rest keeps the existing inspiration toggle", async () => {
    await seed(CH1, character("p1", { ...human, campaignId: "c1", className: "Fighter", slotsUsed: { 1: 1 } }));
    await assertSucceeds(update("p1", CH1, { ...reset, inspiration: true }));
    await assertSucceeds(update("p1", CH1, { inspiration: false }));
  });

  test("primary Land self-rest grants inspiration with the terrain, never clears it", async () => {
    const druid = character("p1", { ...human, campaignId: "c1", className: "Druid", subclass: "Circle of the Land",
      landTerrain: "Arid", slotsUsed: { 1: 1 } });
    const long = terrain => ({ ...reset, landTerrain: terrain, landRestAt: serverTimestamp() });
    await seed(CH1, druid);
    for (const inspiration of malformed) await assertFails(update("p1", CH1, { ...long("Polar"), inspiration }));
    await assertFails(update("p1", CH1, { ...long("Polar"), inspiration: true, name: "Z" }));
    await assertSucceeds(update("p1", CH1, { ...long("Polar"), inspiration: true }));
    for (const inspiration of clears) await assertFails(update("p1", CH1, { ...long("Arid"), inspiration }));
    await assertSucceeds(update("p1", CH1, long("Arid"))); // an existing grant stays untouched
    assert.equal((await read("p1", CH1)).data().inspiration, true);
    await seed(CH1, { ...druid, species: "Elf" });
    await assertFails(update("p1", CH1, { ...long("Polar"), inspiration: true }));
    await assertSucceeds(update("p1", CH1, long("Polar")));
    await seed(CH1, druid);
    await update("dm", C, { "settings.rest.playersMayRest": false });
    await assertFails(update("p1", CH1, { ...long("Polar"), inspiration: true }));
  });

  test("Hunter Long Rest grants inspiration for the owner and the DM; a Short Rest cannot", async () => {
    const hunter = character("p1", { ...human, campaignId: "c1", className: "Ranger", subclass: "Hunter", level: 7,
      hunterChoices: { prey: "Colossus Slayer", defense: "Escape the Horde" }, slotsUsed: { 1: 1 },
      usesUsed: { "Second Wind": 1 } });
    const long = { ...reset, hunterChoices: { prey: "Horde Breaker", defense: "Multiattack Defense" },
      hunterRestAt: serverTimestamp() };
    await seed(HUNT, hunter);
    // A Short Rest (stamp without the full reset) never grants Resourceful.
    await assertFails(update("p1", HUNT, { hunterRestAt: serverTimestamp(), inspiration: true }));
    await assertSucceeds(update("p1", HUNT, { hunterRestAt: serverTimestamp() }));
    for (const inspiration of malformed) await assertFails(update("p1", HUNT, { ...long, inspiration }));
    await assertFails(update("p2", HUNT, { ...long, inspiration: true }));
    await assertSucceeds(update("p1", HUNT, { ...long, inspiration: true }));
    for (const inspiration of clears) await assertFails(update("p1", HUNT, { ...long, inspiration }));
    for (const inspiration of clears) await assertFails(update("dm", HUNT, { ...long, inspiration }));
    await seed(HUNT, hunter);
    await update("dm", C, { "settings.rest.playersMayRest": false });
    await assertFails(update("p1", HUNT, { ...long, inspiration: true }));
    await assertSucceeds(update("dm", HUNT, { ...long, inspiration: true }));
    await seed(HUNT, { ...hunter, species: "Orc" });
    await assertFails(update("dm", HUNT, { ...long, inspiration: true }));
    await assertSucceeds(update("dm", HUNT, long));
  });

  test("locked Wizard cantrip rest grants inspiration and preserves the separate DM edit permission", async () => {
    const spells = ["Fire Bolt", "Light", "Mage Hand", "Shield"];
    const wizard = character("p1", { ...human, campaignId: "c1", className: "Wizard", spells,
      slotsUsed: { 1: 1 }, spellCasts: { Shield: 1 }, usesUsed: { "Arcane Recovery": 1, custom: 2 } });
    const rest = { ...reset, usesUsed: { custom: 2 }, spells: ["Ray of Frost", ...spells.slice(1)] };
    await seed(CH1, wizard);
    for (const inspiration of malformed) await assertFails(update("p1", CH1, { ...rest, inspiration }));
    await assertFails(update("p1", CH1, { ...rest, inspiration: true, preparedSpells: ["Shield"] }));
    await assertSucceeds(update("p1", CH1, { ...rest, inspiration: true }));
    for (const inspiration of clears) {
      await assertFails(update("p1", CH1, { ...rest, spells, inspiration }));
      // The DM also has ordinary spell editing rights, unlike a locked player.
      // Reset a spent feat as well so the general path must enforce the same grant rule.
      await seed(CH1, { ...wizard, inspiration: true, usesUsed: { "Magic Initiate": 1, custom: 2 } });
      await assertFails(update("dm", CH1, { ...rest, inspiration }));
      await seed(CH1, { ...wizard, spells: rest.spells, inspiration: true });
    }
    await seed(CH1, wizard);
    await assertSucceeds(update("dm", CH1, { ...rest, inspiration: true }));
    await seed(CH1, { ...wizard, species: "Dwarf" });
    await assertFails(update("p1", CH1, { ...rest, inspiration: true }));
    await assertSucceeds(update("p1", CH1, rest));
  });

  test("locked mastery rest grants inspiration only on the rest branch", async () => {
    const fighter = character("p1", { ...human, campaignId: "c1", className: "Fighter", level: 3,
      weaponMasteries: ["greatsword", "flail", "javelin"] });
    const swap = { ...reset, weaponMasteries: ["greatsword", "flail", "longbow"] };
    await seed(WM, fighter);
    for (const inspiration of malformed) await assertFails(update("p1", WM, { ...swap, inspiration }));
    await assertSucceeds(update("p1", WM, { ...swap, inspiration: true }));
    for (const inspiration of clears) {
      await assertFails(update("p1", WM, { ...swap, weaponMasteries: ["greatsword", "flail", "javelin"], inspiration }));
    }
    await seed(WM, { ...fighter, level: 3, weaponMasteries: ["greatsword"] });
    // Filling missing kinds outside a rest is not a Long Rest.
    await assertFails(update("p1", WM, { weaponMasteries: ["greatsword", "flail", "javelin"], updatedAt: 1, inspiration: true }));
    await assertSucceeds(update("p1", WM, { weaponMasteries: ["greatsword", "flail", "javelin"], updatedAt: 1 }));
    await seed(WM, { ...fighter, species: "Halfling" });
    await assertFails(update("p1", WM, { ...swap, inspiration: true }));
    await assertSucceeds(update("p1", WM, swap));
  });
});

describe("Custom background mechanics are campaign locked", () => {
  no("player edits custom background text", () => update("p1", CH1, { customBackground: { feature: "new" } }));
  no("player changes background skills during level-up", () => update("p1", CH1, { level: 4, backgroundSkills: ["Nature", "Arcana"] }));
  ok("DM approves background fields", () => update("dm", CH1, { backgroundSkills: ["Nature", "Arcana"], customBackground: {} }));
});
