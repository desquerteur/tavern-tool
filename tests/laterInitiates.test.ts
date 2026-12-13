import { test } from "node:test";
import assert from "node:assert/strict";
import { checkAdvancement, sameCastingSource } from "../src/lib/advancement";
import { classAdvance } from "../src/lib/classAdvance";
import { checkInitiateEdit } from "../src/lib/magicInitiatePlay";
import { LEVEL_UP_KEYS, type Character } from "../src/lib/types";
import { rules2024 } from "../src/rules/2024";
import {
  checkLaterInitiates, INITIATE_FEAT as feat, INITIATE_LESSON as lesson, initiateSources, retainedInitiates,
} from "../src/rules/magicInitiate";

const hero: Character = {
  ownerId: "test", name: "Example", className: "Fighter", level: 3, subclass: "Champion",
  species: "Human", background: "Soldier", abilities: { str: 14, dex: 13, con: 11, int: 14, wis: 13, cha: 13 },
  skillProficiencies: [], savingThrows: ["str", "con"], spells: [], features: [], equipment: [],
  maxHp: 22, currentHp: 19, tempHp: 0, speed: 30, ac: 12, notes: "",
};
const wizard = { ability: "int", cantrip1: "Fire Bolt", cantrip2: "Light", spell: "Shield" } as const;
const druid = { ability: "cha", cantrip1: "Guidance", cantrip2: "Druidcraft", spell: "Entangle" } as const;
const cleric = { ability: "wis", cantrip1: "Guidance", cantrip2: "Light", spell: "Bless" } as const;
const Wizard = { className: "Fighter", level: 4, picks: wizard };
const Druid = { className: "Warlock", level: 0, picks: druid };
const fourth = { ...hero, level: 4, features: [feat], laterInitiates: { Wizard } };
const second = { ...hero, className: "Warlock", level: 2, features: [lesson], laterInitiates: { Druid } };

test("a fresh ASI belongs to its class and cannot reuse either reserved Origin list", () => {
  checkInitiateEdit(hero, { level: 4, features: [feat], laterInitiates: { Wizard } });
  assert.deepEqual(initiateSources(fourth), [{ source: "Wizard", list: "Wizard", picks: wizard, key: "Magic Initiate: Wizard" }]);
  for (const patch of [
    { features: [] }, { background: "Sage" }, { ruleset: "5e-2014" as const },
    { humanOriginFeat: { feat: "Magic Initiate" as const, list: "Wizard" as const, picks: wizard } },
    { laterInitiates: { Wizard: { ...Wizard, level: 3 } } }, { laterInitiates: { Wizard: { ...Wizard, picks: cleric } } },
    { laterInitiates: { Wizard: { ...Wizard, className: "Wizard" } } }, { laterInitiates: {} },
  ]) {
    const next = { ...fourth, ...patch };
    assert(!initiateSources(next).some(g => g.source === "Wizard"));
    assert.throws(() => checkLaterInitiates(hero, next, "advance"));
  }
  assert.throws(() => checkLaterInitiates(undefined, fourth, "review"));
  assert.throws(() => checkLaterInitiates({ ...hero, level: 4 }, { ...fourth, level: 5 }, "advance"));
});

test("repeated ASIs need distinct eligible levels and one feat marker each, including level 19", () => {
  const grant = { className: "Fighter", level: 6, picks: cleric };
  const again = { ...fourth, level: 6, features: [feat, feat], laterInitiates: { Wizard, Cleric: grant } };
  checkLaterInitiates({ ...fourth, level: 5 }, again, "advance");
  assert.equal(initiateSources(again).length, 2);
  assert.deepEqual(initiateSources({ ...again, features: [feat] }), []);
  assert.deepEqual(initiateSources({ ...again, laterInitiates: { Wizard, Cleric: { ...grant, level: 4 } } }), []);
  assert.deepEqual(retainedInitiates(again, "Fighter", 5), { Wizard });
  assert.deepEqual(retainedInitiates(again, "Wizard", 6), {});
  checkLaterInitiates(again, fourth, "review");
  checkLaterInitiates({ ...again, level: 18 }, { ...again, level: 19, features: [feat, feat, feat],
    laterInitiates: { ...again.laterInitiates, Druid: { className: "Fighter", level: 19, picks: druid } } }, "advance");
});

test("Lessons must be gained or lost on Warlock; a bare legacy marker grants no spells", () => {
  const first = { ...hero, className: "Warlock", level: 1 };
  const bare = { ...second, laterInitiates: undefined };
  checkLaterInitiates(undefined, second, "review");
  checkLaterInitiates(first, second, "advance");
  checkLaterInitiates(second, first, "review");
  checkLaterInitiates(second, { ...first, level: 3 }, "advance");
  checkLaterInitiates(bare, second, "review");
  checkLaterInitiates(bare, { ...bare, level: 3 }, "advance");
  assert.deepEqual(initiateSources(bare), []);
  assert.throws(() => checkLaterInitiates(first, bare, "advance"));
  assert.throws(() => checkLaterInitiates(second, bare, "review"));
  assert.throws(() => checkLaterInitiates(second, { ...first, level: 2 }, "advance"));
  assert.throws(() => checkLaterInitiates(undefined, { ...second, level: 1 }, "review"));
  assert.throws(() => checkLaterInitiates(undefined, { ...second, className: "Bard" }, "review"));
});

test("independent swaps on an unrelated class level retain the source, ability and at least two picks", () => {
  const mixed = { ...fourth, level: 6, laterInitiates: { Wizard, Druid },
    progression: { order: ["Fighter", "Warlock"], last: "Warlock", levels: { Fighter: 4, Warlock: 2 },
      secondary: { Warlock: { features: [lesson], spells: [] } } } };
  const step = classAdvance(rules2024, mixed, "Monk", { multiclass: true });
  const changed = { Wizard: { ...Wizard, picks: { ...wizard, spell: "Magic Missile" } },
    Druid: { ...Druid, picks: { ...druid, cantrip1: "Produce Flame" } } };
  const patch = step.finish({ level: 1, laterInitiates: changed }, {});
  assert.deepEqual(patch.laterInitiates, changed);
  assert(!("laterInitiates" in patch.progression!.secondary.Monk));
  checkInitiateEdit(mixed, patch);
  assert.equal(initiateSources({ ...mixed, ...patch }).length, 2);
  for (const laterInitiates of [{ Wizard }, { Druid },
    { Wizard, Druid: { ...Druid, picks: { ...changed.Druid.picks, spell: "Healing Word" } } },
    { Wizard, Druid: { ...Druid, picks: { ...druid, ability: "wis" as const } } },
    { Wizard, Cleric: { ...Druid, picks: cleric } },
  ]) assert.throws(() => checkInitiateEdit(mixed, { ...patch, laterInitiates }));
  assert.throws(() => checkInitiateEdit(mixed, { laterInitiates: changed }));
  assert.throws(() => checkLaterInitiates(mixed, { ...mixed, ...patch }, "review"));
  assert.throws(() => checkAdvancement({ ...mixed, laterInitiates: changed }, mixed, { level: 7 }));
  assert(!sameCastingSource(mixed, { ...mixed, laterInitiates: changed }));
  assert(LEVEL_UP_KEYS.includes("laterInitiates"));
});

test("Warlock can earn both grants together, with separate sources alongside Versatile", () => {
  const previous = { ...hero, className: "Warlock", humanOriginFeat: { feat: "Magic Initiate", list: "Cleric", picks: cleric } } as const;
  const after = { ...previous, features: [lesson, feat], level: 4, laterInitiates: {
    Wizard: { ...Wizard, className: "Warlock" }, Druid,
  } };
  checkLaterInitiates(previous, after, "advance");
  assert.deepEqual(initiateSources(after).map(g => g.source), ["human", "Druid", "Wizard"]);
  checkLaterInitiates(fourth, { ...second, laterInitiates: { Wizard: { ...Druid, picks: wizard } } }, "review");
  assert.throws(() => checkLaterInitiates(after, { ...after, features: [feat] }, "review"));
});

test("secondary ASI reads its own level and marker rather than the primary's", () => {
  const before = { ...fourth, level: 7, progression: { order: ["Fighter", "Wizard"], last: "Wizard",
    levels: { Fighter: 4, Wizard: 3 }, secondary: { Wizard: { features: [], spells: [], subclass: "Evoker" } } } };
  const laterInitiates = { Wizard, Cleric: { className: "Wizard", level: 4, picks: cleric } };
  const step = classAdvance(rules2024, before, "Wizard", { multiclass: true });
  const patch = step.finish({ level: 4, features: [feat], laterInitiates }, {});
  checkInitiateEdit(before, patch);
  assert.equal(initiateSources({ ...before, ...patch }).length, 2);
  assert.throws(() => checkInitiateEdit(before, step.finish({ level: 4, laterInitiates }, {})));
});
