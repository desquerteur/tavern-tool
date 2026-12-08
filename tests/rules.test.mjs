// Firestore security rules tests. Run with `npm run test:rules` (needs Java and the Firebase CLI).
import { after, before, beforeEach, describe, test } from "node:test";
import { readFileSync } from "node:fs";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import {
  arrayRemove, arrayUnion, collection, deleteDoc, deleteField, doc, getDoc, getDocs, query, setDoc, setLogLevel,
  updateDoc, where,
} from "firebase/firestore";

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
      name: "X", level: 3, notes: "",
    });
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
  no("DM updates character name", () => update("dm", CH1, { name: "Z" }));
  no("DM updates character ac", () => update("dm", CH1, { ac: 1 }));
  no("DM updates character notes", () => update("dm", CH1, { notes: "z" }));
  no("DM updates character spells", () => update("dm", CH1, { spells: ["fireball"] }));
  no("DM updates character abilities", () => update("dm", CH1, { abilities: { str: 20 } }));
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
  no("DM mixes allowed and forbidden fields", () => update("dm", CH1, { currentHp: 1, name: "Z" }));
  no("DM deletes a character", () => remove("dm", CH1));
  no("outsider reads a campaign character", () => read("p3", CH1));
  no("DM reads a character outside any campaign", () => read("dm", CH3));
  no("signed-out user reads a character", () => getDoc(doc(env.unauthenticatedContext().firestore(), CH1)));
});

describe("campaign document", () => {
  ok("outsider reads campaign (invite link)", () => read("p3", C));
  ok("outsider joins, adding only self", () =>
    update("p3", C, { members: arrayUnion("p3"), "memberNames.p3": "P3" }));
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
  no("DM changes ownerId", () => update("dm", C, { ownerId: "p1" }));
  no("player removes another player", () => update("p1", C, { members: arrayRemove("p2") }));
  no("player renames another player", () => update("p1", C, { "memberNames.p2": "lol" }));
  no("player adds a third person", () => update("p1", C, { members: arrayUnion("p3") }));
  no("leaving player renames another player", () =>
    update("p1", C, { members: arrayRemove("p1"), "memberNames.p2": "lol" }));
  no("outsider joins while removing someone", () =>
    update("p3", C, { members: ["dm", "p1", "p3"], "memberNames.p3": "P3" }));
  no("outsider joins adding two uids", () =>
    update("p3", C, { members: arrayUnion("p3", "p4"), "memberNames.p3": "P3" }));
  no("outsider joins and renames a member", () =>
    update("p3", C, { members: arrayUnion("p3"), "memberNames.p1": "lol" }));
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
