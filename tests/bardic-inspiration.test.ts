import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../src/pages/sheetData";
import type { BardicChoice } from "../src/rules/bardicInspiration";

const { bardicInspiration } = await import("../src/rules/bardicInspiration.ts");
const { rechargeLong, rechargeShort } = await import("../src/rules/sheetProgression.ts");
const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export class FieldPath { constructor(...parts) { return parts; } }
        export const runTransaction = (db, callback) => callback({
          get: async () => ({ data: () => db.current }),
          update: (_, ...args) => db.writes.push(args),
        });
      `,
    };
    return next(url, context);
  },
});
const { bardicPatch, claimBardic } = await import("../src/lib/bardicInspirationPlay.ts");
hooks.deregister();

const key = "Bardic Inspiration";
const bard = { ownerId: "player", className: "Bard", ruleset: "5e-2024", level: 5,
  abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 16 } } as SheetCharacter;
const mixed: SheetCharacter = { ...bard, className: "Warlock", level: 10, progression: {
  order: ["Warlock", "Bard"], last: "Bard", levels: { Warlock: 5, Bard: 5 },
  secondary: { Bard: { features: [], spells: [] } },
}, usesUsed: { [key]: 1, other: 2 } };
const classic = { ...bard, ruleset: "5e-2014" as const };
const empty = { ...bard, level: 18, usesUsed: { [key]: 3 } };
const give = { kind: "give" } as const;
const initiative = { kind: "initiative" } as const;
const slot = (key: string): BardicChoice => ({ kind: "slot", key });

test("actual Bard level sets the die; the pool uses effective Charisma, minimum one", () => {
  for (const c of [classic, bard]) {
    for (const [level, die] of [[1, 6], [4, 6], [5, 8], [9, 8], [10, 10], [14, 10], [15, 12]]) {
      assert.equal(bardicInspiration({ ...c, level })?.die, die);
    }
    assert.equal(bardicInspiration({ ...c, abilities: { ...c.abilities, cha: 8 } })?.max, 1);
  }
  assert.deepEqual(bardicInspiration({ ...mixed, items: [{ id: "1", name: "Crown", category: "magic",
    qty: 1, equipped: true, effects: [{ kind: "ability", ability: "cha", mode: "bonus", value: 2 }] }] }),
    { old: false, level: 5, die: 8, max: 4, used: 1, font: true, superior: 0 });
});

test("giving spends one shared use; both editions recharge on short rests only from Bard 5", () => {
  assert.deepEqual(bardicPatch(mixed, give), { usesUsed: { [key]: 2, other: 2 } });
  assert.throws(() => bardicPatch(empty, give));
  for (const ruleset of ["5e-2014", "5e-2024"] as const) {
    const novice = { ...mixed, ruleset, progression: { ...mixed.progression!, levels: { Warlock: 6, Bard: 4 } } };
    assert.equal(bardicInspiration(novice)?.font, false);
    assert.equal(rechargeShort(novice)[key], undefined);
    assert.deepEqual(rechargeLong(novice), { other: 2 });
    assert.equal(rechargeShort({ ...mixed, ruleset })[key], 0);
    assert.throws(() => bardicPatch(novice, slot("1")));
  }
});

test("Superior Inspiration restores only expended uses, to two revised or one classic", () => {
  for (const [c, level, used, gain] of [[classic, 19, 3, 0], [classic, 20, 3, 1], [classic, 20, 2, 0],
    [bard, 17, 3, 0], [bard, 18, 3, 2], [bard, 18, 2, 1], [bard, 20, 1, 0]] as const) {
    const sheet = { ...c, level, usesUsed: { [key]: used } };
    assert.equal(bardicInspiration(sheet)?.superior, gain);
    if (gain) assert.deepEqual(bardicPatch(sheet, initiative), { usesUsed: { [key]: used - gain } });
    else assert.throws(() => bardicPatch(sheet, initiative));
  }
  const low = { ...empty, abilities: { ...bard.abilities, cha: 12 }, usesUsed: { [key]: 1 } };
  assert.deepEqual(bardicPatch(low, initiative), { usesUsed: { [key]: 0 } });
});

test("revised Font exchanges one available regular or Pact slot without casting", () => {
  for (const k of ["1", "3", "pact"]) {
    const c = { ...mixed, slotsUsed: { [k]: 1, "2": 1 } };
    assert.deepEqual(bardicPatch(c, slot(k)), {
      usesUsed: { [key]: 0, other: 2 }, slotsUsed: { [k]: 2, "2": 1 },
    });
  }
  assert.throws(() => bardicPatch(bard, slot("1")));
  assert.throws(() => bardicPatch({ ...classic, usesUsed: { [key]: 1 } }, slot("1")));
  for (const k of ["", "4", "0", "constructor", "wildResurgence"]) assert.throws(() => bardicPatch(mixed, slot(k)));
  for (const n of [null, -1, 0.5, 2, "1"]) {
    assert.throws(() => bardicPatch({ ...mixed, slotsUsed: { pact: n as number } }, slot("pact")));
  }
  assert.throws(() => bardicPatch({ ...mixed, slotsUsed: [] as never }, slot("1")));
});

test("malformed progression, Charisma and counters never grant charges", () => {
  for (const c of [{ ...bard, className: "Fighter" }, { ...mixed, level: 11 },
    { ...bard, abilities: { ...bard.abilities, cha: NaN } }, { ...bard, usesUsed: [] as never },
    ...[null, -1, 0.5, 4, "1"].map(n => ({ ...bard, usesUsed: { [key]: n as number } }))]) {
    assert.equal(bardicInspiration(c), undefined);
    assert.throws(() => bardicPatch(c, give));
  }
});

function transaction(current?: SheetCharacter) {
  const db = { current, writes: [] as unknown[][] };
  const target = { firestore: db } as unknown as DocumentReference;
  return { writes: db.writes, claim: (expected: SheetCharacter, choice: BardicChoice) =>
    claimBardic(target, expected, choice) };
}

test("one atomic write targets only the chosen counters, preserving unrelated live edits", async () => {
  for (const [c, choice, spent] of [[mixed, give, 2], [empty, initiative, 1], [mixed, slot("pact"), 0]] as const) {
    const tx = transaction({ ...c, slotsUsed: { "1": 1 }, concentration: "Bless" });
    await tx.claim(c, choice);
    const stamp = tx.writes[0].at(-1);
    assert.equal(typeof stamp, "number");
    assert.deepEqual(tx.writes, [[["usesUsed", key], spent,
      ...(choice.kind === "slot" ? [["slotsUsed", "pact"], 1] : []), "updatedAt", stamp]]);
  }
});

test("stale claims fail even if two different initiative states would end at the same count", async () => {
  for (const current of [undefined, { ...mixed, ownerId: "other" }, { ...mixed, slotsUsed: { pact: 1 } },
    { ...mixed, usesUsed: { [key]: 2 } }, { ...mixed, abilities: { ...mixed.abilities, cha: 18 } }]) {
    const tx = transaction(current);
    await assert.rejects(tx.claim(mixed, slot("pact")));
    assert.deepEqual(tx.writes, []);
  }
  const tx = transaction({ ...empty, usesUsed: { [key]: 2 } });
  await assert.rejects(tx.claim(empty, initiative));
  assert.deepEqual(tx.writes, []);
});
