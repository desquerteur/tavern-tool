import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../src/rules/championSurvival";
import type { HpAction } from "../src/rules/hitPointChange";
import { DEMO_CASTER } from "../src/pages/sheetData.ts";
const { loadRules } = await import("../src/rules/index.ts");

const { hpPatch } = await import("../src/rules/hitPointChange.ts");
const revised = await loadRules("5e-2024");
const classic = await loadRules("5e-2014");
const sheet: SurvivalSheet = { ...DEMO_CASTER, ruleset: revised.id, maxHp: 13, currentHp: 6, tempHp: 4 };
const fallen = { ...sheet, currentHp: 0, deathSaves: { success: 2, fail: 1 } };
const reset = { success: 0, fail: 0 };
const stable = { success: 3, fail: 0 };
const dead = { success: 0, fail: 3 };
const damage = (amount: number, critical = false): HpAction => ({ kind: "damage", amount, critical });
const heal = (amount: number): HpAction => ({ kind: "heal", amount });
const correct = (amount: number): HpAction => ({ kind: "correct", amount });
const temp = (amount: number): HpAction => ({ kind: "temp", amount });
const stabilize = { kind: "stabilize" } as const;

for (const R of [classic, revised]) {
  const standing = { ...sheet, ruleset: R.id };
  const down = { ...fallen, ruleset: R.id };

  test(R.id + ": subtract temp first, and check only overflow for death when falling", () => {
    assert.deepEqual(hpPatch(standing, R, damage(3)), { tempHp: 1 });
    assert.deepEqual(hpPatch(standing, R, damage(5)), { tempHp: 0, currentHp: 5 });
    for (const n of [10, 22]) {
      assert.deepEqual(hpPatch(standing, R, damage(n, true)), { tempHp: 0, currentHp: 0, deathSaves: reset });
    }
    assert.deepEqual(hpPatch(standing, R, damage(23)), { tempHp: 0, currentHp: 0, deathSaves: dead });
  });

  test(R.id + ": damage at zero counts even if temporary HP absorb it", () => {
    assert.deepEqual(hpPatch(down, R, damage(1)), { tempHp: 3, deathSaves: { success: 2, fail: 2 } });
    assert.deepEqual(hpPatch(down, R, damage(2, true)), { tempHp: 2, deathSaves: { success: 2, fail: 3 } });
    const dying = { ...down, tempHp: 0, deathSaves: { success: 0, fail: 2 } };
    assert.deepEqual(hpPatch(dying, R, damage(1, true)), { deathSaves: dead });
    const protectedSheet = { ...down, tempHp: 15, deathSaves: undefined };
    assert.deepEqual(hpPatch(protectedSheet, R, damage(13)), { tempHp: 2, deathSaves: dead });
  });

  test(R.id + ": stabilize once; fresh damage starts a new track", () => {
    assert.deepEqual(hpPatch(down, R, stabilize), { deathSaves: stable });
    const safe = { ...down, deathSaves: stable };
    assert.throws(() => hpPatch(standing, R, stabilize));
    assert.throws(() => hpPatch(safe, R, stabilize));
    assert.deepEqual(hpPatch(safe, R, damage(3, true)), { tempHp: 1, deathSaves: { success: 0, fail: 2 } });
    assert.deepEqual(hpPatch(safe, R, heal(1)), { currentHp: 1, deathSaves: reset });
  });

  test(R.id + ": healing restores real HP; replacing temp HP never heals or stabilizes", () => {
    assert.deepEqual(hpPatch(standing, R, heal(Number.MAX_SAFE_INTEGER)), { currentHp: 13 });
    assert.deepEqual(hpPatch(down, R, heal(5)), { currentHp: 5, deathSaves: reset });
    assert.deepEqual(hpPatch(down, R, temp(20)), { tempHp: 20 });
    assert.deepEqual(hpPatch(down, R, temp(0)), { tempHp: 0 });
  });

  test(R.id + ": only explicit correction can undo death; fatal exhaustion still blocks play", () => {
    for (const state of [{ ...down, deathSaves: dead }, { ...down, exhaustion: 6 }]) {
      for (const action of [heal(1), damage(1), stabilize]) assert.throws(() => hpPatch(state, R, action));
      assert.deepEqual(hpPatch(state, R, correct(0)), { currentHp: 0, deathSaves: reset });
      assert.deepEqual(hpPatch(state, R, correct(4)), { currentHp: 4, deathSaves: reset });
    }
  });
}

test("classic exhaustion halves the cap for healing, correction and both instant-death checks", () => {
  const c = { ...sheet, currentHp: 3, tempHp: 0, exhaustion: 4, ruleset: classic.id };
  assert.deepEqual(hpPatch(c, classic, heal(12)), { currentHp: 6 });
  assert.throws(() => hpPatch(c, classic, correct(7)));
  assert.deepEqual(hpPatch(c, classic, damage(9)), { currentHp: 0, deathSaves: dead });
  assert.deepEqual(hpPatch({ ...c, currentHp: 0 }, classic, damage(6)), { deathSaves: dead });
  assert.deepEqual(hpPatch({ ...c, ruleset: revised.id }, revised, heal(12)), { currentHp: 13 });
  assert.throws(() => hpPatch({ ...c, currentHp: 9 }, classic, heal(1)));
  assert.deepEqual(hpPatch({ ...c, currentHp: 9 }, classic, correct(6)), { currentHp: 6, deathSaves: reset });
});

test("reject invalid action amounts, malformed counters and mismatched rules before changing HP", () => {
  for (const n of [-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    for (const action of [damage(n), heal(n), correct(n), temp(n)]) assert.throws(() => hpPatch(sheet, revised, action));
  }
  for (const action of [damage(0), heal(0), correct(14)]) assert.throws(() => hpPatch(sheet, revised, action));
  assert.throws(() => hpPatch(sheet, classic, heal(1)));
  for (const edit of [{ currentHp: -1 }, { tempHp: -1 }, { maxHp: 0 }, { exhaustion: -1 },
    { deathSaves: { success: 4, fail: 0 } }, { deathSaves: { success: 0, fail: 0.5 } }]) {
    assert.throws(() => hpPatch({ ...fallen, ...edit }, revised, damage(2)));
  }
});

// Substitute only the Firestore boundary; the claim must validate each snapshot and issue a narrow update.
const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export const doc = (db, ...path) => ({ firestore: db, path: path.join("/") });
        export const runTransaction = async (db, callback) => {
          const run = () => callback({
            get: async ref => {
              if (!ref.path) return { data: () => ref.firestore.current };
              // Campaign reads: record them so tests can prove unrelated writes never wait on the policy.
              (ref.firestore.reads ??= []).push(ref.path);
              if (ref.firestore.campaignError) throw ref.firestore.campaignError;
              return { data: () => ref.firestore.campaigns?.[ref.path] };
            },
            update: (ref, data) => ref.firestore.writes.push(data),
          });
          if (db.retry) await run();
          return run();
        };
      `,
    };
    return next(url, context);
  },
});
const { claimHpChange, RollBenefitsError } = await import("../src/lib/hitPointPlay.ts");
hooks.deregister();

function db(current?: SurvivalSheet, id = sheet.id) {
  const writes: Record<string, unknown>[] = [];
  return { writes, ref: { id, firestore: { current, writes } } as unknown as DocumentReference };
}

test("damage commits HP, temp and saves together without reverting unrelated edits", async () => {
  const expected = { ...sheet, id: undefined }; // Character ids normally live only in the document path.
  const { ref, writes } = db({ ...expected, notes: "new notes", inspiration: true });
  const result = await claimHpChange(ref, expected, revised, damage(23));
  const patch = { currentHp: 0, tempHp: 0, deathSaves: dead };
  assert.deepEqual(result.patch, patch);
  assert.deepEqual(writes, [{ ...patch, updatedAt: writes[0].updatedAt }]);
  assert.ok(Number.isSafeInteger(writes[0].updatedAt));
});

test("stale identity, rules, HP and saves block even a correction, with no writes", async () => {
  for (const edit of [{ ownerId: "other" }, { id: "other" }, { campaignId: "group" }, { ruleset: classic.id },
    { level: 6 }, { maxHp: 14 }, { currentHp: 1 }, { tempHp: 0 }, { exhaustion: 1 },
    { deathSaves: { success: 1, fail: 1 } }, { deathSaves: { success: 2, fail: 2 } }]) {
    const { ref, writes } = db({ ...fallen, ...edit });
    await assert.rejects(claimHpChange(ref, fallen, revised, correct(5)));
    assert.deepEqual(writes, []);
  }
  for (const { ref, writes } of [db(), db(fallen, "other")]) {
    await assert.rejects(claimHpChange(ref, fallen, revised, correct(5)));
    assert.deepEqual(writes, []);
  }
});

const focused = { ...sheet, concentration: "Haste", spellCasts: { Haste: 1 } };
test("all damage checks the opening spell and save inputs, even if concentration started later", async () => {
  for (const edit of [{ concentration: "Fly" }, { concentration: "" }, { spellCasts: { Haste: 2 } },
    { savingThrows: ["con"] }, { abilities: { ...sheet.abilities, con: 20 } }, { items: [] }, { features: ["new"] }]) {
    const { ref, writes } = db({ ...focused, ...edit } as SurvivalSheet);
    await assert.rejects(claimHpChange(ref, focused, revised, damage(1)));
    assert.deepEqual(writes, []);
  }
  await assert.rejects(claimHpChange(db(focused).ref, sheet, revised, damage(1)));
});

test("roll once on retry; even a natural 20 can lose concentration through temporary HP", async t => {
  const { ref, writes } = db({ ...focused, notes: "changed" });
  Object.assign(ref.firestore, { retry: true });
  const random = t.mock.method(Math, "random", () => 0.999);
  const result = await claimHpChange(ref, focused, revised, damage(1), { bonus: -30, advantage: false, disadvantage: false });
  assert.equal(random.mock.callCount(), 1);
  assert.equal(result.roll?.nat20, true);
  assert.deepEqual(result.patch, { tempHp: 3, concentration: "" });
  assert.equal(writes.length, 2);
  for (const write of writes) assert.deepEqual(write, { ...result.patch, updatedAt: write.updatedAt });
});

test("a natural 1 can pass; falling ends the spell without rolling; corrections never roll", async t => {
  const random = t.mock.method(Math, "random", () => 0);
  const claim = (a: HpAction) => claimHpChange(db(focused).ref, focused, revised, a,
    { bonus: 20, advantage: false, disadvantage: false });
  const pass = await claim(damage(1));
  assert.equal(pass.roll?.nat1, true);
  assert.deepEqual(pass.patch, { tempHp: 3 });
  assert.equal((await claim(damage(10))).patch.concentration, "");
  assert.equal((await claim(correct(0))).patch.concentration, undefined);
  assert.equal(random.mock.callCount(), 1);
});

test("falling to zero ends Draconic Flight without refunding or changing other resources", async () => {
  const active = "Draconic Flight:active";
  const usesUsed = { "Draconic Flight": 1, [active]: 1, "Breath Weapon": 1 };
  const flying = { ...sheet, species: "Dragonborn", level: 5, usesUsed };
  for (const action of [damage(10), damage(25), correct(0)]) {
    const { ref, writes } = db({ ...flying, usesUsed: { ...usesUsed, "Breath Weapon": 2 } });
    const result = await claimHpChange(ref, flying, revised, action);
    assert.deepEqual(result.patch.usesUsed, { ...usesUsed, [active]: 0 });
    assert.equal(writes[0]["usesUsed." + active], 0);
    assert.deepEqual(Object.keys(writes[0]).filter(k => k.startsWith("usesUsed")), ["usesUsed." + active]);
  }
  for (const action of [damage(9), heal(1), correct(2), temp(1)]) {
    const { ref, writes } = db(flying);
    await claimHpChange(ref, flying, revised, action);
    assert.equal(writes[0]["usesUsed." + active], undefined);
  }
  // An activation after opening the damage dialog must not survive the knockout.
  const newer = db(flying);
  await claimHpChange(newer.ref, { ...flying, usesUsed: {} }, revised, damage(10));
  assert.equal(newer.writes[0]["usesUsed." + active], 0);
  const old = db({ ...flying, ruleset: classic.id });
  await claimHpChange(old.ref, { ...flying, ruleset: classic.id }, classic, damage(10));
  assert.equal(old.writes[0]["usesUsed." + active], undefined);
});

// Eldritch Mind (SRD 5.2.1) as a campaign roll benefit: the transaction rechecks the live "rolls" area.
const mind = "Eldritch Mind (Eldritch Invocation)";
const warlock: SurvivalSheet = { ...focused, className: "Warlock", features: [mind] };
const situation = { bonus: 0, advantage: false, disadvantage: false };
const auto = { ...situation, benefits: "auto" as const };
const manual = { ...situation, benefits: "manual" as const };
const policy = (defaultOn: boolean, overrides = {}) => ({ settings: { automation: { defaultOn, overrides } } });
function party(current: SurvivalSheet, campaign?: unknown) {
  const store = db({ ...current, campaignId: "party" });
  Object.assign(store.ref.firestore, { campaigns: campaign === undefined ? {} : { "campaigns/party": campaign }, reads: [] });
  return { ...store, reads: (store.ref.firestore as unknown as { reads: string[] }).reads };
}
const member = { ...warlock, campaignId: "party" };

test("Eldritch Mind stays automatic in solo play and in campaigns with roll benefits on", async t => {
  const random = t.mock.method(Math, "random", () => 0.5);
  const solo = db(warlock);
  for (const options of [undefined, auto]) {
    const result = await claimHpChange(solo.ref, warlock, revised, damage(1), options);
    assert.equal(result.roll?.mode, "adv");
  }
  const on = party(warlock, policy(true));
  const result = await claimHpChange(on.ref, member, revised, damage(1), auto);
  assert.equal(result.roll?.mode, "adv");
  assert.deepEqual(on.reads, ["campaigns/party"]);
  assert.equal(on.writes.length, 1);
  const rolled = party(warlock, policy(false, { rolls: true, concentration: true }));
  assert.equal((await claimHpChange(rolled.ref, member, revised, damage(1), auto)).roll?.mode, "adv");
  assert.equal(random.mock.callCount(), 8, "four Advantage saves, two dice each");
});

test("with roll benefits off, Eldritch Mind needs the opt-in and rolls once on retry", async t => {
  const random = t.mock.method(Math, "random", () => 0.5);
  // Concentration automation on, roll benefits off by baseline or override.
  for (const campaign of [policy(false, { concentration: true }), policy(true, { rolls: false })]) {
    const plain = party(warlock, campaign);
    assert.equal((await claimHpChange(plain.ref, member, revised, damage(1), manual)).roll?.mode, "normal");
    const armed = party(warlock, campaign);
    Object.assign(armed.ref.firestore, { retry: true });
    const before = random.mock.callCount();
    const result = await claimHpChange(armed.ref, member, revised, damage(1), { ...manual, eldritchMind: true });
    assert.equal(result.roll?.mode, "adv");
    assert.equal(random.mock.callCount() - before, 2, "two dice once, never rerolled on a retry");
    assert.equal(armed.writes.length, 2);
    assert.deepEqual(armed.reads, ["campaigns/party", "campaigns/party"]);
  }
});

test("a stale roll benefits mode or a campaign connection failure blocks the Eldritch Mind save with no writes", async () => {
  const cases: [SurvivalSheet, unknown, object][] = [
    [member, policy(false), auto], [member, policy(false), {}], [member, undefined, auto],
    [member, policy(true), manual], [member, policy(true), { ...manual, eldritchMind: true }],
  ];
  for (const [expected, campaign, options] of cases) {
    const store = party(warlock, campaign);
    await assert.rejects(claimHpChange(store.ref, expected, revised, damage(1), { ...situation, ...options }), /roll benefits|Wurfvorteile/);
    assert.deepEqual(store.writes, []);
  }
  // Solo play is always automatic; a manual mode shown there is stale too.
  const solo = db(warlock);
  await assert.rejects(claimHpChange(solo.ref, warlock, revised, damage(1), manual));
  assert.deepEqual(solo.writes, []);
  for (const code of ["unavailable", "deadline-exceeded"]) {
    const store = party(warlock, policy(false));
    Object.assign(store.ref.firestore, { campaignError: Object.assign(new Error(code), { code }) });
    await assert.rejects(claimHpChange(store.ref, member, revised, damage(1), manual), /campaign|Kampagne/);
    assert.deepEqual(store.writes, []);
  }
});

test("an Eldritch Mind opt-in is rejected when it cannot apply, before any roll", async t => {
  const random = t.mock.method(Math, "random", () => 0.5);
  const armed = { ...manual, eldritchMind: true };
  for (const [expected, options] of [
    [member, { ...auto, eldritchMind: true }], [{ ...focused, campaignId: "party" }, armed],
    [{ ...member, ruleset: classic.id }, armed], [{ ...member, concentration: "" }, armed],
  ] as [SurvivalSheet, object][]) {
    const store = party(expected, policy(false));
    await assert.rejects(claimHpChange(store.ref, expected, expected.ruleset === classic.id ? classic : revised, damage(1), options),
      /Eldritch Mind|Schauerlicher Verstand/);
    assert.deepEqual(store.writes, []);
  }
  assert.equal(random.mock.callCount(), 0);
  for (const bad of [{ ...manual, benefits: "maybe" }, { ...manual, eldritchMind: "yes" }]) {
    await assert.rejects(claimHpChange(party(warlock, policy(false)).ref, member, revised, damage(1), bad as never));
  }
});

test("actions without a concentration save never read or wait on the policy", async () => {
  const offline = Object.assign(new Error("offline"), { code: "unavailable" });
  for (const [current, action, options] of [
    [warlock, heal(1), undefined], [warlock, correct(5), undefined], [warlock, temp(2), undefined],
    [warlock, damage(10), manual], [{ ...warlock, concentration: "" }, damage(1), manual],
    [{ ...focused, className: "Ranger", level: 13, concentration: "Hunter's Mark" }, damage(1), manual],
  ] as [SurvivalSheet, HpAction, object | undefined][]) {
    const store = party(current, policy(true));
    Object.assign(store.ref.firestore, { campaignError: offline });
    const R = current.ruleset === classic.id ? classic : revised;
    await claimHpChange(store.ref, { ...current, campaignId: "party" }, R, action, options as never);
    assert.deepEqual(store.reads, []);
    assert.equal(store.writes.length, 1);
  }
});

test("lost campaign access allows only local, manually resolved Eldritch Mind saves", async () => {
  for (const optIn of [false, true]) {
    const store = party(warlock, policy(true));
    Object.assign(store.ref.firestore, { campaignError: Object.assign(new Error("removed"), { code: "permission-denied" }) });
    await assert.rejects(claimHpChange(store.ref, member, revised, damage(1), auto), /roll benefits|Wurfvorteile/);
    assert.deepEqual(store.writes, []);
    const result = await claimHpChange(store.ref, member, revised, damage(1), { ...manual, eldritchMind: optIn, concentrationResult: "failure" });
    assert.equal(result.localOnly, true);
    assert.equal(result.roll, undefined);
    assert.equal(result.check?.kind === "save" && result.check.mode, optIn ? "adv" : "normal");
    assert.equal(result.patch.concentration, "");
    assert.equal(store.writes.length, 1);
  }
});

test("manual saves apply exactly the chosen outcome together with damage, without dice", async t => {
  const random = t.mock.method(Math, "random", () => 0.5);
  for (const R of [classic, revised]) {
    const caster = { ...focused, campaignId: "party", ruleset: R.id };
    for (const concentrationResult of ["success", "failure"] as const) {
      const store = party(caster, policy(false));
      const result = await claimHpChange(store.ref, caster, R, damage(6), { ...manual, concentrationResult });
      assert.equal(result.roll, undefined);
      assert.equal(result.concentrationResult, concentrationResult);
      assert.equal(result.check?.kind === "save" && result.check.dc, 10);
      assert.deepEqual(store.writes, [{ currentHp: 4, tempHp: 0, updatedAt: store.writes[0].updatedAt,
        ...(concentrationResult === "failure" ? { concentration: "" } : {}) }]);
    }
  }
  assert.equal(random.mock.callCount(), 0);
});

test("manual concentration still shows automatic Eldritch Mind, but rechecks both switches", async t => {
  const random = t.mock.method(Math, "random", () => 0.5);
  const choice = { ...auto, concentrationResult: "success" as const };
  const store = party(member, policy(true, { concentration: false }));
  const result = await claimHpChange(store.ref, member, revised, damage(1), choice);
  assert.equal(result.check?.kind === "save" && result.check.mode, "adv");
  assert.equal(result.roll, undefined);
  assert.deepEqual(store.reads, ["campaigns/party"]);
  const changed = party(member, policy(false));
  await assert.rejects(claimHpChange(changed.ref, member, revised, damage(1), choice), RollBenefitsError);
  assert.deepEqual(changed.writes, []);
  assert.equal(random.mock.callCount(), 0);
});

test("even without Eldritch Mind, stale concentration in either direction blocks dice and writes", async t => {
  const random = t.mock.method(Math, "random", () => 0.5);
  const caster = { ...focused, campaignId: "party" };
  const choice = { ...manual, concentrationResult: "failure" as const };
  for (const on of [true, false]) {
    const store = party(caster, policy(on));
    await assert.rejects(claimHpChange(store.ref, caster, revised, damage(1), on ? choice : undefined), RollBenefitsError);
    assert.deepEqual(store.writes, []);
  }
  const solo = db(focused);
  await assert.rejects(claimHpChange(solo.ref, focused, revised, damage(1), choice), RollBenefitsError);
  assert.deepEqual(solo.writes, []);
  const deleted = party(caster);
  await assert.rejects(claimHpChange(deleted.ref, caster, revised, damage(1)), RollBenefitsError);
  assert.deepEqual(deleted.writes, []);
  assert.equal((await claimHpChange(deleted.ref, caster, revised, damage(1), choice)).localOnly, true);
  assert.equal(random.mock.callCount(), 0);
});

test("invalid results and manual decisions without a save are rejected before rolling", async t => {
  const random = t.mock.method(Math, "random", () => 0.5);
  for (const [current, action, concentrationResult] of [
    [focused, damage(1), "maybe"], [focused, damage(1), null], [focused, damage(1), false],
    [focused, heal(1), "failure"], [focused, damage(10), "success"], [{ ...sheet, concentration: "" }, damage(1), "failure"],
    [{ ...focused, className: "Ranger", level: 13, concentration: "Hunter's Mark" }, damage(1), "failure"],
  ] as [SurvivalSheet, HpAction, unknown][]) {
    const store = party(current, policy(false));
    await assert.rejects(claimHpChange(store.ref, { ...current, campaignId: "party" }, revised, action,
      { ...manual, concentrationResult } as never));
    assert.deepEqual(store.writes, []);
  }
  assert.equal(random.mock.callCount(), 0);
});

test("a retry rechecks concentration even when roll benefits are irrelevant", async t => {
  const random = t.mock.method(Math, "random", () => 0.5);
  const caster = { ...focused, campaignId: "party" };
  const store = party(caster);
  let on = false;
  Object.assign(store.ref.firestore, { retry: true, campaigns: {
    get "campaigns/party"() { on = !on; return policy(on, { rolls: false }); },
  } });
  await assert.rejects(claimHpChange(store.ref, caster, revised, damage(1), manual), RollBenefitsError);
  assert.deepEqual(store.reads, ["campaigns/party", "campaigns/party"]);
  assert.equal(random.mock.callCount(), 1);
  assert.equal(store.writes.length, 1, "only the first, discarded attempt staged an update");
});

test("Relentless Endurance and a failed manual save commit together, without a roll", async t => {
  const random = t.mock.method(Math, "random", () => 0.5);
  const caster = { ...focused, campaignId: "party", species: "Orc" };
  const store = party(caster, policy(false));
  const result = await claimHpChange(store.ref, caster, revised, damage(10),
    { ...manual, endurance: true, concentrationResult: "failure" });
  assert.equal(result.roll, undefined);
  assert.deepEqual(store.writes, [{ currentHp: 1, tempHp: 0, deathSaves: reset, concentration: "",
    "usesUsed.Relentless Endurance": 1, updatedAt: store.writes[0].updatedAt }]);
  assert.equal(random.mock.callCount(), 0);
});
