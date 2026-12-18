import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { InventoryItem } from "../src/rules/items";
import { DEMO_CASTER } from "../src/pages/sheetData.ts";

// Firestore stand-in: each snapshot is offered to the transaction callback in turn.
const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export const doc = (db, path, id) => ({ path, id });
        export const runTransaction = async (db, callback) => {
          let result;
          for (const current of db.snapshots) result = await callback({
            get: async ref => ref.path === "campaigns"
              ? { exists: () => !!db.campaign, data: () => db.campaign }
              : { data: () => current },
            update: (_, data) => db.writes.push(data),
          });
          return result;
        };
      `,
    };
    return next(url, context);
  },
});
const { loadRules } = await import("../src/rules/index.ts");
const { itemUseRule, itemUsePatch, itemAutomation, healingRange, unknownPotency, itemUseNotice } = await import("../src/rules/itemUse.ts");
const { claimItemUse } = await import("../src/lib/itemUsePlay.ts");
const { localeStore } = await import("../src/i18n/locale.ts");
hooks.deregister();

const revised = await loadRules("5e-2024");
const classic = await loadRules("5e-2014");

const potion = (over: Partial<InventoryItem> = {}): InventoryItem =>
  ({ id: "p1", name: "Potion of Healing", qty: 2, category: "gear", srd: "potion-of-healing", ...over });
const rope: InventoryItem = { id: "r1", name: "Rope, Hempen (50 feet)", qty: 1, category: "gear", srd: "rope-hempen-50-feet" };
const sheetFor = (R: { id: "5e-2014" | "5e-2024" }, over: Record<string, unknown> = {}) => ({
  ...DEMO_CASTER, ruleset: R.id, maxHp: 20, currentHp: 5, tempHp: 0, exhaustion: 0,
  deathSaves: { success: 0, fail: 0 }, items: [potion(), rope], ...over,
});

test("SRD healing potions resolve their potency from id, variant, name or rarity", () => {
  for (const R of [classic, revised]) {
    const rule = itemUseRule(R.id, potion());
    assert.deepEqual(rule?.effect, { kind: "heal", dice: "2d4+2" });
    assert.equal(rule?.action, R.id === "5e-2014" ? "action" : "bonus");
  }
  const family2014 = potion({ srd: "potion-of-healing-magic", category: "magic" });
  const family2024 = potion({ srd: "potions-of-healing", category: "magic" });
  assert.equal(itemUseRule("5e-2014", { ...family2014, name: "Potion of Greater Healing" })?.effect?.kind, "heal");
  assert.deepEqual(itemUseRule("5e-2014", { ...family2014, name: "Potion of Greater Healing" })?.effect, { kind: "heal", dice: "4d4+4" });
  assert.deepEqual(itemUseRule("5e-2024", { ...family2024, name: "Potion of Healing (superior)" })?.effect, { kind: "heal", dice: "8d4+8" });
  assert.deepEqual(itemUseRule("5e-2024", { ...family2024, rarity: "Very Rare" })?.effect, { kind: "heal", dice: "10d4+20" });
  assert.deepEqual(itemUseRule("5e-2024", { ...family2024, variant: "greater" })?.effect, { kind: "heal", dice: "4d4+4" });
  assert.deepEqual(itemUseRule("5e-2024", { ...family2024, name: "Heiltrank (größerer)" })?.effect, { kind: "heal", dice: "4d4+4" });
  assert.deepEqual(itemUseRule("5e-2024", { ...family2024, rarity: "common" })?.effect, { kind: "heal", dice: "2d4+2" });
  assert.deepEqual(itemUseRule("5e-2024", { ...family2024, rarity: "Selten" })?.effect, { kind: "heal", dice: "8d4+8" });
  // Agreeing signals stay automatic.
  assert.deepEqual(itemUseRule("5e-2014", { ...family2014, name: "Potion of Superior Healing", rarity: "rare" })?.effect, { kind: "heal", dice: "8d4+8" });
  assert.deepEqual(healingRange("10d4+20"), { min: 30, max: 60 });
  const heroism = itemUseRule("5e-2024", potion({ srd: "potion-of-heroism", category: "magic", name: "Potion of Heroism" }));
  assert.deepEqual(heroism?.effect, { kind: "temp", amount: 10 });
  assert.ok(heroism?.manual, "Bless stays a manual reminder");
  // Unknown and custom items are never guessed; they can only be consumed manually.
  assert.equal(itemUseRule("5e-2024", rope), undefined);
  assert.equal(itemUseRule("5e-2024", potion({ srd: undefined })), undefined);
  // A 5.1 id that does not exist in the other edition's catalog is not borrowed.
  assert.equal(itemUseRule("5e-2024", family2014), undefined);
});

test("a healing potion of unclear potency is never guessed: manual use only", () => {
  const family2014 = potion({ srd: "potion-of-healing-magic", category: "magic" });
  const family2024 = potion({ srd: "potions-of-healing", category: "magic", name: "Potions of Healing" });
  const unclear: [Parameters<typeof itemUseRule>[0], InventoryItem][] = [
    // The family entry straight from the catalog says nothing about its potency.
    ["5e-2014", family2014],
    ["5e-2024", family2024],
    ["5e-2024", { ...family2024, rarity: "rarity varies" }],
    // Contradicting signals.
    ["5e-2024", { ...family2024, name: "Potion of Healing (greater)", rarity: "rare" }],
    ["5e-2024", { ...family2024, variant: "supreme", name: "Potion of Healing (superior)" }],
    ["5e-2024", { ...family2024, name: "Greater or superior healing" }],
    // A variant or rarity the table does not know.
    ["5e-2024", { ...family2024, variant: "legendary" }],
    ["5e-2024", { ...family2024, rarity: "legendary" }],
    // The single SRD entry is the common potion; a name claiming more is a contradiction.
    ["5e-2024", potion({ name: "Potion of Superior Healing" })],
    ["5e-2014", potion({ rarity: "uncommon" })],
  ];
  for (const [edition, item] of unclear) {
    assert.equal(itemUseRule(edition, item), undefined, `${edition} ${JSON.stringify(item)}`);
    assert.equal(unknownPotency(edition, item), true, `${edition} ${item.name}`);
    const R = edition === "5e-2014" ? classic : revised;
    const sheet = sheetFor(R, { items: [item] });
    assert.throws(() => itemUsePatch(sheet, R, "p1", { kind: "auto", rolled: 6 }), "no automatic roll for an unclear potency");
    assert.deepEqual(itemUsePatch(sheet, R, "p1", { kind: "consume" }).patch, { items: [{ ...item, qty: 1 }] });
  }
  // Known potions, Heroism, other editions' ids and ordinary gear are not "unknown potency".
  assert.equal(unknownPotency("5e-2024", potion()), false);
  assert.equal(unknownPotency("5e-2024", { ...family2024, variant: "greater" }), false);
  assert.equal(unknownPotency("5e-2024", potion({ srd: "potion-of-heroism", name: "Potion of Heroism" })), false);
  assert.equal(unknownPotency("5e-2024", family2014), false);
  assert.equal(unknownPotency("5e-2024", rope), false);
  assert.equal(unknownPotency("5e-2024", potion({ srd: undefined })), false);
});

test("the use result is a sheet notice in both languages, also after the last potion is gone", () => {
  const before = localeStore.get();
  try {
    const R = revised;
    const last = potion({ qty: 1 });
    const out = itemUsePatch(sheetFor(R, { items: [last, rope] }), R, "p1", { kind: "auto", rolled: 7 });
    assert.deepEqual(out.patch.items, [rope], "the item and its own controls are gone");
    const healed = itemUseNotice(last, out.rule, { kind: "auto", rolled: 7 }, out.gained);
    assert.equal(healed.kind, "heal");
    assert.equal(healed.total, 7);
    localeStore.choose("en");
    assert.equal(healed.label(), "Potion of Healing");
    assert.equal(healed.detail(), "+7 HP (roll 7) · Last one used");
    localeStore.choose("de");
    assert.equal(healed.detail(), "+7 TP (Wurf 7) · Letztes Stück verbraucht");
    const capped = itemUseNotice(potion(), out.rule, { kind: "auto", rolled: 7 }, 2);
    assert.equal(capped.detail(), "+2 TP (Wurf 7)");
    const hero = potion({ srd: "potion-of-heroism", name: "Potion of Heroism", qty: 1 });
    const heroRule = itemUseRule("5e-2024", hero);
    localeStore.choose("en");
    assert.equal(itemUseNotice(hero, heroRule, { kind: "auto" }, 10).detail(), "Gained 10 temporary HP · Last one used");
    assert.equal(itemUseNotice(hero, heroRule, { kind: "auto" }, 0).detail(), "Your temporary HP are already higher and stay. · Last one used");
    assert.equal(itemUseNotice(hero, heroRule, { kind: "auto" }, 10).total, undefined);
    const manual = itemUseNotice(potion(), undefined, { kind: "consume" }, 0);
    assert.equal(manual.kind, undefined);
    assert.equal(manual.detail(), "One used. Enter any effect yourself.");
  } finally {
    localeStore.choose(before);
  }
});

test("drinking heals within the exhaustion-reduced maximum and consumes exactly one", () => {
  for (const R of [classic, revised]) {
    const c = sheetFor(R);
    const out = itemUsePatch(c, R, "p1", { kind: "auto", rolled: 7 });
    assert.equal(out.patch.currentHp, 12);
    assert.equal(out.gained, 7);
    assert.deepEqual(out.patch.items, [{ ...potion(), qty: 1 }, rope]);
    assert.deepEqual(c.items, [potion(), rope], "input is not mutated");
    // Last potion leaves the list; overheal stops at the maximum.
    const last = itemUsePatch(sheetFor(R, { currentHp: 18, items: [potion({ qty: 1 }), rope] }), R, "p1", { kind: "auto", rolled: 10 });
    assert.deepEqual(last.patch.items, [rope]);
    assert.equal(last.patch.currentHp, 20);
    assert.equal(last.gained, 2);
    // 0 HP: the potion revives and clears death saves.
    const down = itemUsePatch(sheetFor(R, { currentHp: 0, deathSaves: { success: 1, fail: 2 } }), R, "p1", { kind: "auto", rolled: 4 });
    assert.equal(down.patch.currentHp, 4);
    assert.deepEqual(down.patch.deathSaves, { success: 0, fail: 0 });
  }
  // Exhaustion 4 in the 2014 rules halves the HP maximum.
  const tired = itemUsePatch(sheetFor(classic, { exhaustion: 4, currentHp: 5 }), classic, "p1", { kind: "auto", rolled: 10 });
  assert.equal(tired.patch.currentHp, 10);
});

test("invalid rolls, missing items, the dead and AC-relevant equipped items are refused", () => {
  const R = revised;
  assert.throws(() => itemUsePatch(sheetFor(R), R, "p1", { kind: "auto", rolled: 3 }));
  assert.throws(() => itemUsePatch(sheetFor(R), R, "p1", { kind: "auto", rolled: 11 }));
  assert.throws(() => itemUsePatch(sheetFor(R), R, "p1", { kind: "auto", rolled: 6.5 }));
  assert.throws(() => itemUsePatch(sheetFor(R), R, "p1", { kind: "auto" }));
  assert.throws(() => itemUsePatch(sheetFor(R), R, "nope", { kind: "consume" }));
  assert.throws(() => itemUsePatch(sheetFor(R), R, "r1", { kind: "auto", rolled: 5 }), "no automatic rule for rope");
  assert.throws(() => itemUsePatch(sheetFor(R, { items: [potion({ qty: 0 })] }), R, "p1", { kind: "consume" }));
  assert.throws(() => itemUsePatch(sheetFor(R, { deathSaves: { success: 0, fail: 3 }, currentHp: 0 }), R, "p1", { kind: "auto", rolled: 5 }));
  const ring: InventoryItem = { id: "a1", name: "Lucky stone", qty: 1, category: "magic", equipped: true, effects: [{ kind: "ac", value: 1 }] };
  assert.throws(() => itemUsePatch(sheetFor(R, { items: [ring] }), R, "a1", { kind: "consume" }));
  const shield: InventoryItem = { id: "s1", name: "Shield", qty: 1, category: "armor", srd: "shield", equipped: true, armor: { type: "shield", ac: 2 } };
  assert.throws(() => itemUsePatch(sheetFor(R, { items: [shield] }), R, "s1", { kind: "consume" }));
  assert.deepEqual(itemUsePatch(sheetFor(R, { items: [{ ...shield, equipped: false }] }), R, "s1", { kind: "consume" }).patch.items, []);
  assert.throws(() => itemUsePatch(sheetFor(classic), R, "p1", { kind: "consume" }), "ruleset mismatch");
});

test("manual use only adjusts the inventory; Heroism keeps the higher temporary HP", () => {
  const R = revised;
  const manual = itemUsePatch(sheetFor(R), R, "p1", { kind: "consume" });
  assert.deepEqual(Object.keys(manual.patch), ["items"]);
  assert.equal(manual.gained, 0);
  const rope0 = itemUsePatch(sheetFor(R), R, "r1", { kind: "consume" });
  assert.deepEqual(rope0.patch.items, [potion()]);
  const hero = potion({ id: "h1", srd: "potion-of-heroism", category: "magic", name: "Potion of Heroism", qty: 1 });
  const low = itemUsePatch(sheetFor(R, { tempHp: 3, items: [hero] }), R, "h1", { kind: "auto" });
  assert.equal(low.patch.tempHp, 10);
  assert.deepEqual(low.patch.items, []);
  const high = itemUsePatch(sheetFor(R, { tempHp: 12, items: [hero] }), R, "h1", { kind: "auto" });
  assert.equal(high.patch.tempHp, undefined);
  assert.equal(high.gained, 0);
});

test("campaign policy state separates solo, loading or switching, on and off", () => {
  assert.equal(itemAutomation(undefined, undefined, false), "on");
  assert.equal(itemAutomation(null, "x", false), "on");
  assert.equal(itemAutomation("a", undefined, true), "loading");
  assert.equal(itemAutomation("a", "b", true), "loading");
  assert.equal(itemAutomation("a", "a", true), "on");
  assert.equal(itemAutomation("a", "a", false), "off");
  // Settings that cannot be read (deleted campaign, no access) are reported, not shown as loading forever.
  assert.equal(itemAutomation("a", undefined, true, "a"), "unavailable");
  assert.equal(itemAutomation("a", undefined, true, "b"), "loading", "a failure of another campaign is not borrowed");
  assert.equal(itemAutomation("a", "a", true, "b"), "on");
  assert.equal(itemAutomation(undefined, undefined, false, "a"), "on");
});

test("the transaction writes once against an unchanged sheet and refuses concurrent changes", async () => {
  const R = revised;
  const expected = sheetFor(R, { id: "ch1" });
  // Firestore may return map keys in another order; that is not a change.
  const reordered = { ...expected, items: [{ srd: "potion-of-healing", qty: 2, category: "gear", name: "Potion of Healing", id: "p1" }, rope] };
  const db = { snapshots: [reordered], writes: [] as Record<string, unknown>[] };
  const target = { firestore: db, id: "ch1" } as unknown as DocumentReference;
  const out = await claimItemUse(target, expected, R, "p1", { kind: "auto", rolled: 6 });
  assert.equal(out.gained, 6);
  assert.equal(db.writes.length, 1);
  assert.equal(db.writes[0].currentHp, 11);
  assert.equal((db.writes[0].items as InventoryItem[])[0].qty, 1);
  assert.equal(typeof db.writes[0].updatedAt, "number");

  for (const changed of [
    { ...expected, currentHp: 6 },
    { ...expected, items: [potion({ qty: 1 }), rope] },
    { ...expected, items: [potion(), rope, { ...rope, id: "r2" }] },
    { ...expected, ownerId: "someone-else" },
    { ...expected, ruleset: "5e-2014" },
    undefined,
  ]) {
    const stale = { snapshots: [changed], writes: [] as unknown[] };
    await assert.rejects(claimItemUse({ firestore: stale, id: "ch1" } as unknown as DocumentReference, expected, R, "p1", { kind: "auto", rolled: 6 }));
    assert.equal(stale.writes.length, 0);
  }
  // A manual consume ignores HP changes made meanwhile; only the inventory must be unchanged.
  const manual = { snapshots: [{ ...expected, currentHp: 9 }], writes: [] as Record<string, unknown>[] };
  await claimItemUse({ firestore: manual, id: "ch1" } as unknown as DocumentReference, expected, R, "p1", { kind: "consume" });
  assert.deepEqual(Object.keys(manual.writes[0]).sort(), ["items", "updatedAt"]);
});

test("an item use rechecks campaign membership and policy at commit time", async () => {
  const expected = sheetFor(revised, { id: "p", campaignId: "a" });
  const blocked = { settings: { automation: { defaultOn: false } } };
  for (const [sheet, campaign] of [[expected, blocked], [expected, undefined], [{ ...expected, campaignId: "b" }, {}]]) {
    const db = { snapshots: [sheet], campaign, writes: [] };
    const ref = { firestore: db, id: "p" } as unknown as DocumentReference;
    await assert.rejects(claimItemUse(ref, expected, revised, "p1", { kind: "auto", rolled: 5 }));
    assert.equal(db.writes.length, 0);
  }
  for (const [campaign, kind] of [[blocked, "consume"], [{}, "auto"]] as const) {
    const db = { snapshots: [expected], campaign, writes: [] };
    const ref = { firestore: db, id: "p" } as unknown as DocumentReference;
    const result = await claimItemUse(ref, expected, revised, "p1", kind === "consume" ? { kind } : { kind, rolled: 6 });
    assert.equal(result.gained, kind === "consume" ? 0 : 6);
    assert.equal(db.writes.length, 1);
  }
});
