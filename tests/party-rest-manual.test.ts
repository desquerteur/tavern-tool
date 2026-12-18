import { localeStore } from "../src/i18n/locale";
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import type { CampaignDoc } from "../src/lib/campaigns";
import { setArea, setAll } from "../src/lib/automation";

// No SDK initialization. Transactions read deterministic snapshots; onWrite lets a test change the live campaign.
const hooks = registerHooks({
  load(url, context, next) {
    if (url.endsWith("/src/lib/firebase.ts")) return {
      format: "module", shortCircuit: true,
      source: "export const db = { docs: new Map(), writes: new Map(), onWrite: null };",
    };
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export const doc = (root, ...parts) => [typeof root === "string" ? root : "", ...parts].filter(Boolean).join("/");
        export const collection = doc, deleteField = () => "<delete>", serverTimestamp = () => "<server>";
        export const runTransaction = (db, callback) => callback({
          get: async path => ({ data: () => db.docs.get(path), exists: () => db.docs.has(path) }),
          update: (path, fields) => { db.writes.set(path, fields); db.onWrite?.(path); },
          set: (path, data) => db.writes.set(path, data),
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
const { db } = await import("../src/lib/firebase") as unknown as {
  db: { docs: Map<string, unknown>; writes: Map<string, Record<string, unknown>>; onWrite: ((path: string) => void) | null };
};
hooks.deregister();

const sheet = (id: string, name: string) => ({
  id, name, ownerId: "u" + id, level: 4, className: "Fighter", species: "Human", campaignId: "a",
  abilities: { str: 14, dex: 10, con: 14, int: 10, wis: 10, cha: 10 }, background: "Sage", abilityMethod: "array",
  features: [], spells: [], maxHp: 36, currentHp: 5, tempHp: 3, slotsUsed: {}, usesUsed: { "Action Surge": 1 },
});
const refs = [
  { uid: "u1", characterId: "1", name: "Rin" },
  { uid: "u2", characterId: "2", name: "Tamsin" },
];
const on = { ...api.DEFAULT_SETTINGS, automation: setAll(true) };
const off = { ...on, automation: setArea(setAll(true), "resources", false) };
const camp = (settings = on) => ({ id: "a", ownerId: "dm", settings, characterRefs: refs }) as CampaignDoc;

function seed(settings = on) {
  db.writes.clear();
  db.docs.clear();
  db.onWrite = null;
  db.docs.set("users/u1/characters/1", sheet("1", "Rin"));
  db.docs.set("users/u2/characters/2", sheet("2", "Tamsin"));
  db.docs.set("campaigns/a", camp(settings));
}

test("party rest stays automatic when the resources switch is on", async () => {
  seed();
  assert.equal(api.restAutomatic(camp()), true);
  assert.deepEqual(await api.restParty(camp(), "long"), []);
  assert.equal(db.writes.get("users/u1/characters/1")?.currentHp, 36);
  assert.equal(db.writes.get("users/u2/characters/2")?.currentHp, 36);
});

test("an off switch on the live campaign blocks every bulk write, even from a stale page", async () => {
  for (const settings of [off, { ...on, automation: setAll(false) }]) {
    assert.equal(api.restAutomatic(camp(settings)), false);
    seed(settings);
    // The page still holds the old "on" campaign, the live document says off.
    await assert.rejects(api.restParty(camp(), "short"), (error: unknown) => {
      assert.ok(error instanceof api.CampaignError);
      assert.equal(error.code, "rest");
      return true;
    });
    assert.equal(db.writes.size, 0);
  }
});

test("switching off during a party rest stops before the next member and names who was already updated", async () => {
  const previous = localeStore.get();
  try {
    seed();
    db.onWrite = () => db.docs.set("campaigns/a", camp(off));
    localeStore.choose("en");
    await assert.rejects(api.restParty(camp(), "long"), (error: unknown) => {
      assert.ok(error instanceof api.CampaignError);
      assert.equal(error.code, "rest");
      assert.match(error.describe(), /Rin/);
      assert.doesNotMatch(error.describe(), /Tamsin/);
      localeStore.choose("de");
      assert.match(error.describe(), /Rin/);
      assert.match(error.describe(), /manuell/i);
      return true;
    });
    assert.ok(db.writes.has("users/u1/characters/1"));
    assert.equal(db.writes.has("users/u2/characters/2"), false);
  } finally { localeStore.choose(previous); }
});

test("manual party rest lists every character with a sheet link for the DM", () => {
  const c = { ...camp(off), characterRefs: [...refs, { uid: "dm", characterId: "9", name: "Mira" }] } as CampaignDoc;
  assert.deepEqual(api.manualRestParty(c, "dm"), [
    { name: "Rin", href: "/sheet/u1/1" },
    { name: "Tamsin", href: "/sheet/u2/2" },
    { name: "Mira", href: "/sheet/9" },
  ]);
  assert.deepEqual(api.manualRestParty({ ...c, characterRefs: undefined } as CampaignDoc, "dm"), []);
});

test("manual rest checklists differ for short and long rests and follow the campaign rest rules", () => {
  const previous = localeStore.get();
  try {
    localeStore.choose("en");
    const short = api.manualRestSteps(on, "short").join("\n");
    const long = api.manualRestSteps(on, "long").join("\n");
    assert.match(short, /1 hour/);
    assert.match(short, /Hit Point Dice/);
    assert.match(short, /Pact Magic/);
    assert.doesNotMatch(short, /all expended spell slots/i);
    assert.match(long, /8 hours/);
    assert.match(long, /maximum/i);
    assert.match(long, /half of the character's level/i);
    assert.match(long, /Exhaustion/);
    assert.match(long, /spell slots/i);
    assert.match(long, /Temporary Hit Points/);

    const generous = { ...on, rest: { ...on.rest, longRestHp: "half" as const, longRestHitDice: "all" as const } };
    const alt = api.manualRestSteps(generous, "long").join("\n");
    assert.match(alt, /half of their maximum/i);
    assert.match(alt, /all spent/i);

    const old = api.manualRestSteps({ ...on, ruleset: "5e-2014" }, "short").join("\n");
    assert.match(old, /Hit Dice/);
    assert.doesNotMatch(old, /Hit Point Dice/);

    const heroic = { ...on, rest: { ...on.rest, variant: "heroic" as const, shortHours: 1 / 12, longHours: 1 } };
    assert.match(api.manualRestSteps(heroic, "short").join("\n"), /5 minutes/);
    const gritty = { ...on, rest: { ...on.rest, variant: "gritty" as const, shortHours: 8, longHours: 168 } };
    assert.match(api.manualRestSteps(gritty, "long").join("\n"), /7 days/);

    localeStore.choose("de");
    const de = api.manualRestSteps(on, "long").join("\n");
    assert.match(de, /8 Stunden/);
    assert.match(de, /Trefferwürfel/);
    assert.match(de, /Zauberplätze/);
  } finally { localeStore.choose(previous); }
});

test("a DM long rest grants revised Humans Heroic Inspiration; short rests, 2014 and other species do not", async () => {
  seed();
  db.docs.set("users/u2/characters/2", { ...sheet("2", "Tamsin"), species: "Elf" });
  assert.deepEqual(await api.restParty(camp(), "short"), []);
  assert.equal("inspiration" in (db.writes.get("users/u1/characters/1") ?? {}), false);
  db.writes.clear();
  assert.deepEqual(await api.restParty(camp(), "long"), []);
  assert.equal(db.writes.get("users/u1/characters/1")?.inspiration, true);
  assert.equal("inspiration" in (db.writes.get("users/u2/characters/2") ?? {}), false);

  // Already held: the key stays out of the write.
  seed();
  db.docs.set("users/u1/characters/1", { ...sheet("1", "Rin"), inspiration: true });
  db.docs.set("users/u2/characters/2", { ...sheet("2", "Tamsin"), ruleset: "5e-2014" });
  assert.deepEqual(await api.restParty(camp(), "long"), []);
  assert.equal("inspiration" in (db.writes.get("users/u1/characters/1") ?? {}), false);
  assert.equal("inspiration" in (db.writes.get("users/u2/characters/2") ?? {}), false);
});

test("the DM's manual long rest checklist mentions Resourceful", () => {
  const previous = localeStore.get();
  try {
    localeStore.choose("en");
    assert.match(api.manualRestSteps(on, "long").join("\n"), /Resourceful.*Heroic Inspiration/);
    assert.doesNotMatch(api.manualRestSteps(on, "short").join("\n"), /Heroic Inspiration/);
    assert.doesNotMatch(api.manualRestSteps({ ...on, ruleset: "5e-2014" }, "long").join("\n"), /Heroic Inspiration/);
    localeStore.choose("de");
    assert.match(api.manualRestSteps(on, "long").join("\n"), /Resourceful/);
  } finally { localeStore.choose(previous); }
});
