import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { localeStore } from "../src/i18n/locale.ts";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SurvivalSheet } from "../src/rules/championSurvival";

const { rechargeLong, rechargeShort } = await import("../src/rules/sheetProgression.ts");
const { GIANTS, GIANT_KEY, giantFeature, giantChoice, isGiantMarker, giantAncestry } = await import("../src/rules/giantAncestry.ts");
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
const { giantPatch, claimGiant } = await import("../src/lib/giantAncestryPlay.ts");
hooks.deregister();

const trait = "Giant Ancestry (Goliath)";
const stone = { id: "giant", ownerId: "player", ruleset: "5e-2024", species: "Goliath", className: "Rogue",
  features: [trait, "Giant Ancestry: Stone (Goliath)"], abilities: { con: 14 },
  level: 1, currentHp: 10, maxHp: 10, tempHp: 2 } as SurvivalSheet;
const mixed: SurvivalSheet = { ...stone, level: 9, progression: {
  order: ["Rogue", "Fighter"], levels: { Rogue: 4, Fighter: 5 }, last: "Fighter",
  secondary: { Fighter: { features: [], spells: [] } },
}, usesUsed: { "Giant Ancestry": 3, other: 2 } };

test("the saved Stone choice updates its description but keeps the roll expression", ctx => {
  const previous = localeStore.get();
  ctx.after(() => localeStore.choose(previous));
  const choice = giantChoice(stone.features)!;
  for (const locale of ["de", "en", "de"] as const) {
    localeStore.choose(locale);
    assert.match(choice.detail,
      locale === "de" ? /1W12 [+] Konstitutionsmodifikator/ : /1d12 [+] your Constitution modifier/);
    assert.equal(giantFeature(choice.id), "Giant Ancestry: Stone (Goliath)");
    assert.equal(giantAncestry(stone)?.expression, "1d12+2");
  }
});

test("only one canonical choice marker is valid alongside the generic Goliath trait", () => {
  assert.equal(GIANT_KEY, "Giant Ancestry");
  assert.equal(isGiantMarker(trait), false);
  assert.equal(giantChoice(), undefined);
  assert.equal(giantChoice([trait]), undefined);
  const marker = giantFeature("Cloud");
  assert.equal(marker, "Giant Ancestry: Cloud (Goliath)");
  for (const extra of [marker, giantFeature("Fire"), "Giant Ancestry: Sea (Goliath)", "Giant Ancestry: Cloud",
    " giant ancestry: cloud (goliath)", "Giant Ancestry: Cloud (Goliath) ", "Giant Ancestry : Frost"]) {
    assert.ok(isGiantMarker(extra));
    assert.equal(giantChoice([marker, extra]), undefined);
  }
  assert.equal(giantChoice([null, marker] as never), undefined);
  assert.equal(giantChoice(marker as never), undefined);
});

test("unrelated homebrew names are not reserved ancestry markers", () => {
  const other = "Giant Ancestry Lore (Homebrew)";
  assert.equal(isGiantMarker(other), false);
  assert.equal(giantChoice([other, giantFeature("Cloud")])?.id, "Cloud");
});

test("each benefit resolves its own dice or no dice without changing HP or targets", () => {
  const dice = { Cloud: undefined, Fire: "1d10", Frost: "1d6", Hill: undefined, Stone: "1d12+2", Storm: "1d8" };
  assert.deepEqual(GIANTS.map(g => g.id), Object.keys(dice));
  for (const choice of GIANTS) {
    const c = { ...stone, features: [trait, giantFeature(choice.id), "Powerful Build (Goliath)"] };
    assert.equal(giantChoice(c.features), choice);
    assert.equal(giantAncestry(c)?.choice, choice);
    assert.equal(giantAncestry(c)?.expression, dice[choice.id]);
    assert.deepEqual(giantPatch(c), { usesUsed: { "Giant Ancestry": 1 } });
  }
});

test("Stone uses effective CON with signed modifiers and attunement", () => {
  const amulet = { id: "a", srd: "amulet-of-health", name: "Amulet of Health", category: "magic" as const,
    qty: 1, equipped: true, attunement: true, attuned: true };
  for (const [con, expression] of [[8, "1d12-1"], [10, "1d12+0"], [30, "1d12+10"]] as const) {
    assert.equal(giantAncestry({ ...stone, abilities: { ...stone.abilities, con } })?.expression, expression);
  }
  assert.equal(giantAncestry({ ...stone, items: [amulet] })?.expression, "1d12+4");
  assert.equal(giantAncestry({ ...stone, items: [{ ...amulet, attuned: false }] })?.expression, "1d12+2");
});

test("revised Goliaths use total proficiency and recover only on a Long Rest", () => {
  for (const [level, max] of [[1, 2], [5, 3], [9, 4], [13, 5], [17, 6], [20, 6]]) {
    assert.equal(giantAncestry({ ...stone, level })?.max, max);
  }
  assert.equal(giantAncestry({ ...stone, ruleset: undefined })?.max, 2);
  assert.equal(giantAncestry(mixed)?.max, 4);
  for (const c of [mixed, { ...mixed, progression: undefined }]) {
    const spent = { ...c, ...giantPatch(c) };
    assert.deepEqual(spent.usesUsed, { "Giant Ancestry": 4, other: 2 });
    assert.equal(giantAncestry(spent)?.available, false);
    assert.throws(() => giantPatch(spent));
    assert.deepEqual(rechargeShort(spent), {});
    assert.deepEqual(rechargeLong(spent), { other: 2 });
  }
});

test("invalid sheets, missing choices and incapacitated characters cannot spend", () => {
  for (const patch of [{ ruleset: "5e-2014" }, { ruleset: "unknown" }, { species: "Human" }, { features: [trait] },
    { features: undefined }, { currentHp: 0 }, { currentHp: 11 }, { currentHp: NaN }, { tempHp: -1 }, { maxHp: 0 },
    { exhaustion: 6 }, { exhaustion: -1 }, { deathSaves: { fail: 3, success: 0 } }, { deathSaves: null },
    { level: 10 }, { progression: null }, { items: null }, { items: [null] }, { abilities: { con: 31 } },
    { abilities: { con: 0 } }, { abilities: undefined }, { usesUsed: null }, { usesUsed: [] },
    ...[null, -1, 0.5, "1", 5].map(n => ({ usesUsed: { "Giant Ancestry": n } }))]) {
    const c = { ...mixed, ...patch } as SurvivalSheet;
    assert.ok(!giantAncestry(c)?.available);
    assert.throws(() => giantPatch(c));
  }
});

function transaction(snapshots: (SurvivalSheet | undefined)[], id = "giant") {
  const writes: unknown[][] = [];
  return { writes, target: { firestore: { snapshots, writes }, id } as unknown as DocumentReference };
}

test("retry only writes the shared use counter and timestamp, preserving concurrent unrelated spends", async () => {
  const { target, writes } = transaction([mixed, { ...mixed, usesUsed: { ...mixed.usesUsed, other: 3 } }]);
  await claimGiant(target, mixed);
  const fields = [["usesUsed", "Giant Ancestry"], 4, "updatedAt"];
  assert.deepEqual(writes.map(args => args.slice(0, -1)), [fields, fields]);
});

test("identity, progression, species, features, items, ability, health or use changes abort the spend", async () => {
  for (const patch of [{ id: "other" }, { ownerId: "other" }, { campaignId: "other" }, { ruleset: "5e-2014" as const },
    { progression: { ...mixed.progression!, last: "Rogue" } }, { species: "Human" }, { features: [giantFeature("Fire")] },
    { features: [...mixed.features, "Extra"] }, { items: [] }, { abilities: { ...mixed.abilities, con: 15 } },
    { exhaustion: 1 }, { currentHp: 9 }, { maxHp: 11 }, { tempHp: 8 }, { deathSaves: { success: 1, fail: 0 } },
    { usesUsed: { "Giant Ancestry": 2 } }, { usesUsed: { "Giant Ancestry": 4 } }]) {
    const { target, writes } = transaction([{ ...mixed, ...patch }]);
    await assert.rejects(claimGiant(target, mixed));
    assert.deepEqual(writes, []);
  }
  await assert.rejects(claimGiant(transaction([undefined]).target, mixed));
  await assert.rejects(claimGiant(transaction([mixed], "other").target, mixed));
});

test("a retry after a competing spend cannot consume a second use", async () => {
  const { target, writes } = transaction([stone, { ...stone, ...giantPatch(stone) }]);
  await assert.rejects(claimGiant(target, stone));
  assert.equal(writes.length, 1); // Only the discarded first attempt queued a write.
});
