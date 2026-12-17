import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { localeStore } from "../src/i18n/locale.ts";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../src/rules/championSurvival";

const { rechargeLong, rechargeShort } = await import("../src/rules/sheetProgression.ts");
const { DRAGONS, BREATH_KEY, dragonFeature, dragonChoice, isDragonMarker, breathWeapon } = await import("../src/rules/dragonborn.ts");
const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export class FieldPath { constructor(...parts) { return parts; } }
        export const runTransaction = async (db, callback) => {
          for (const current of db.snapshots) await callback({
            get: async () => ({ data: () => current }),
            update: (_, ...args) => db.writes.push(args),
          });
        };
      `,
    };
    return next(url, context);
  },
});
const { breathPatch, claimBreath } = await import("../src/lib/breathWeaponPlay.ts");
hooks.deregister();

const trait = "Draconic Ancestry (Dragonborn)";
const green = { id: "dragon", ownerId: "player", ruleset: "5e-2024", species: "Dragonborn", className: "Rogue",
  features: [trait, "Draconic Ancestry: Green (Dragonborn)"], abilities: { con: 14 },
  level: 1, currentHp: 10, maxHp: 10, tempHp: 2 } as SurvivalSheet;
const mixed: SurvivalSheet = { ...green, level: 11, progression: {
  order: ["Rogue", "Fighter"], levels: { Rogue: 6, Fighter: 5 }, last: "Fighter",
  secondary: { Fighter: { features: [], spells: [] } },
}, usesUsed: { "Breath Weapon": 3, other: 2 } };

test("only one exact Dragonborn marker counts; generic traits and unrelated features survive", ctx => {
  const previous = localeStore.get();
  ctx.after(() => localeStore.choose(previous));
  for (const lang of ["de", "en"] as const) {
    localeStore.choose(lang);
    assert.equal(BREATH_KEY, "Breath Weapon");
    assert.equal(dragonFeature("Green"), "Draconic Ancestry: Green (Dragonborn)");
    assert.equal(breathWeapon(green)?.expression, "1d10");
  }
  const other = "Draconic Ancestry Lore (Homebrew)";
  assert.equal(isDragonMarker(trait), false);
  assert.equal(isDragonMarker(other), false);
  assert.equal(dragonChoice([trait, other, dragonFeature("Green")])?.id, "Green");
  assert.equal(dragonChoice(), undefined);
  assert.equal(dragonChoice([trait]), undefined);
  for (const extra of [dragonFeature("Green"), dragonFeature("Red"), dragonFeature("Purple"),
    "Draconic Ancestry: Green", " draconic ancestry : green (dragonborn)", "Draconic Ancestry: Green (Dragonborn) "]) {
    assert.ok(isDragonMarker(extra));
    assert.equal(dragonChoice([...green.features, extra]), undefined);
  }
  assert.equal(dragonChoice([null, ...green.features] as never), undefined);
  assert.equal(dragonChoice(green.features[1] as never), undefined);
});

test("ancestry fixes damage in both editions but only fixes shape and save in 2014", () => {
  const rows = [
    ["Black", "Acid", "line", "DEX"], ["Blue", "Lightning", "line", "DEX"],
    ["Brass", "Fire", "line", "DEX"], ["Bronze", "Lightning", "line", "DEX"],
    ["Copper", "Acid", "line", "DEX"], ["Gold", "Fire", "cone", "DEX"],
    ["Green", "Poison", "cone", "CON"], ["Red", "Fire", "cone", "DEX"],
    ["Silver", "Cold", "cone", "CON"], ["White", "Cold", "cone", "CON"],
  ];
  assert.equal(DRAGONS.length, rows.length);
  for (const [id, type, shape, save] of rows) {
    const c = { ...green, features: [dragonFeature(id)] };
    const choice = dragonChoice(c.features);
    assert.deepEqual(choice, { id, type, shape, save });
    const old = breathWeapon({ ...c, ruleset: "5e-2014" })!;
    const revised = breathWeapon(c)!;
    assert.deepEqual([old.choice, old.shape, old.save], [choice, shape, save]);
    assert.deepEqual([revised.choice, revised.shape, revised.save], [choice, undefined, "DEX"]);
  }
});

test("damage, save DC and uses scale at separate character-level thresholds", () => {
  for (const [level, pb, legacy, revised] of [
    [1, 2, "2d6", "1d10"], [4, 2, "2d6", "1d10"], [5, 3, "2d6", "2d10"], [6, 3, "3d6", "2d10"],
    [9, 4, "3d6", "2d10"], [10, 4, "3d6", "2d10"], [11, 4, "4d6", "3d10"], [13, 5, "4d6", "3d10"],
    [15, 5, "4d6", "3d10"], [16, 5, "5d6", "3d10"], [17, 6, "5d6", "4d10"], [20, 6, "5d6", "4d10"],
  ] as const) {
    for (const ruleset of ["5e-2014", "5e-2024", "2014", "2024", undefined]) {
      const old = ruleset?.endsWith("2014") ?? false;
      const pool = breathWeapon({ ...green, ruleset, level } as SurvivalSheet)!;
      assert.deepEqual([pool.old, pool.expression, pool.max, pool.dc], [old, old ? legacy : revised, old ? 1 : pb, 10 + pb]);
    }
  }
});

test("only active CON effects count toward the save DC", () => {
  const amulet = { id: "a", srd: "amulet-of-health", name: "Amulet of Health", category: "magic" as const,
    qty: 1, equipped: true, attunement: true, attuned: true };
  for (const ruleset of ["5e-2014", "5e-2024"] as const) {
    const c = { ...green, ruleset, abilities: { ...green.abilities, con: 8 } };
    assert.equal(breathWeapon({ ...c, items: [amulet] })?.dc, 14);
    assert.equal(breathWeapon({ ...c, items: [{ ...amulet, attuned: false }] })?.dc, 9);
    assert.equal(breathWeapon({ ...c, items: [{ ...amulet, equipped: false }] })?.dc, 9);
  }
});

test("single and multiclass spends share one counter, recharging on the edition's rest", () => {
  for (const progression of [mixed.progression, undefined]) {
    for (const ruleset of ["5e-2014", "5e-2024"] as const) {
      const old = ruleset === "5e-2014";
      const c = { ...mixed, progression, ruleset, usesUsed: old ? { other: 2 } : mixed.usesUsed };
      const pool = breathWeapon(c)!;
      assert.deepEqual([pool.dc, pool.expression, pool.max], [14, old ? "4d6" : "3d10", old ? 1 : 4]);
      const spent = { ...c, ...breathPatch(c) };
      assert.deepEqual(spent.usesUsed, { "Breath Weapon": pool.max, other: 2 });
      assert.equal(breathWeapon(spent)?.available, false);
      assert.throws(() => breathPatch(spent));
      assert.deepEqual(rechargeShort(spent), old ? { "Breath Weapon": 0 } : {});
      assert.deepEqual(rechargeLong(spent), { other: 2 });
    }
  }
});

test("invalid sheets, missing choices and incapacitated characters cannot spend", () => {
  for (const patch of [{ ruleset: "5e-2014" }, { ruleset: "unknown" }, { ruleset: null }, { species: "Human" }, { features: [trait] },
    { features: undefined }, { currentHp: 0 }, { currentHp: 11 }, { currentHp: NaN }, { tempHp: -1 }, { maxHp: 0 },
    { exhaustion: 6 }, { exhaustion: -1 }, { deathSaves: { fail: 3, success: 0 } }, { deathSaves: null },
    { level: 10 }, { progression: null }, { items: null }, { items: [null] }, { items: ["amulet"] }, { abilities: { con: 31 } },
    { items: [{ equipped: true, effects: [{ kind: "ability", ability: "con", mode: "set", value: 31 }] }] },
    { abilities: { con: 0 } }, { abilities: undefined }, { usesUsed: null }, { usesUsed: [] },
    ...[null, -1, 0.5, "1", 5].map(n => ({ usesUsed: { "Breath Weapon": n } }))]) {
    const c = { ...mixed, ...patch } as SurvivalSheet;
    assert.ok(!breathWeapon(c)?.available);
    assert.throws(() => breathPatch(c));
  }
});

function transaction(snapshots: (SurvivalSheet | undefined)[], id = "dragon") {
  const writes: unknown[][] = [];
  return { writes, target: { firestore: { snapshots, writes }, id } as unknown as DocumentReference };
}

test("retry only writes the shared use counter and timestamp, preserving concurrent unrelated spends", async () => {
  const { target, writes } = transaction([mixed, { ...mixed, usesUsed: { ...mixed.usesUsed, other: 3 } }]);
  await claimBreath(target, mixed);
  const fields = [["usesUsed", "Breath Weapon"], 4, "updatedAt"];
  assert.deepEqual(writes.map(args => args.slice(0, -1)), [fields, fields]);
});

test("identity, progression, species, features, items, ability, health or use changes abort the spend", async () => {
  for (const patch of [{ id: "other" }, { ownerId: "other" }, { campaignId: "other" }, { ruleset: "5e-2014" as const },
    { progression: { ...mixed.progression!, last: "Rogue" } }, { species: "Human" }, { features: [dragonFeature("Red")] },
    { features: [...mixed.features, "Extra"] }, { equipment: [] }, { items: [] }, { abilities: { ...mixed.abilities, con: 15 } },
    { exhaustion: 1 }, { currentHp: 9 }, { maxHp: 11 }, { tempHp: 8 }, { deathSaves: { success: 1, fail: 0 } },
    { usesUsed: { "Breath Weapon": 2 } }, { usesUsed: { "Breath Weapon": 4 } }]) {
    const { target, writes } = transaction([{ ...mixed, ...patch }]);
    await assert.rejects(claimBreath(target, mixed));
    assert.deepEqual(writes, []);
  }
  await assert.rejects(claimBreath(transaction([undefined]).target, mixed));
  await assert.rejects(claimBreath(transaction([mixed], "other").target, mixed));
});

test("a retry after a competing spend cannot consume a second use", async () => {
  const { target, writes } = transaction([green, { ...green, ...breathPatch(green) }]);
  await assert.rejects(claimBreath(target, green));
  assert.equal(writes.length, 1); // Only the discarded first attempt queued a write.
});
