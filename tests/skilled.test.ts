import test from "node:test";
import assert from "node:assert/strict";
import { localeStore } from "../src/i18n/locale.ts";
import { getRules, loadRules } from "../src/rules/index.ts";
import { checkSkilled, retainedSkilled, skilledGrants, skilledOptions, skilledTag, skilledTraining, validSkilled } from "../src/rules/skilled.ts";
import { classAdvance } from "../src/lib/classAdvance.ts";
import { checkAdvancement, checkFeatPolicy } from "../src/lib/advancement.ts";
import { pendingEditFields } from "../src/lib/pendingEdits.ts";
import type { Character } from "../src/lib/types.ts";

const r = getRules("5e-2024");
const legacy = await loadRules("5e-2014");
const feat = "Skilled (Feat)";
const first = ["Arcana", "Lute", "History"];
const second = ["Nature", "Lyre", "Religion"];
const pair = (level: number, names: string[]) => [feat, skilledTag(level, names)];
const hero = (level: number, features: string[] = []) => ({
  className: "Fighter", level, subclass: "Champion", features, species: "Human", background: "Criminal",
  abilities: { str: 14, dex: 14, con: 12, int: 10, wis: 14, cha: 14 }, spells: [], skillProficiencies: ["Perception"],
  humanOriginFeat: { feat: "Skilled", skills: ["Performance"], tools: ["Drum", "Flute"] },
}) as Character;
const trained = hero(4, pair(4, first));
const twice = hero(6, [...trained.features, ...pair(6, second)]);

test("Skilled accepts any three new skills or tools and keeps their order", () => {
  const options = skilledOptions(r, hero(3));
  assert(validSkilled(first, options));
  assert(validSkilled(["Lute", "Lyre", "Horn"], options));
  assert(validSkilled(["History", "Arcana", "Deception"], options));
  for (const name of ["Arcana", "Perception", "Performance", "Drum", "Flute", "Stealth", "Thieves’ Tools", "Custom"]) {
    assert(!validSkilled(["Arcana", "History", name], options), name);
  }
  assert(!validSkilled(first.slice(0, 2), options));
  assert(!validSkilled([...first, "Horn"], options));
  assert.equal(trained.features[1], "Skilled 4: Arcana, Lute, History");
  checkSkilled(r, hero(3), trained, "advance");
});

test("only the correct 2024 class level and a matching marker activate a grant", () => {
  assert.deepEqual(skilledGrants(legacy, "Fighter", 4, trained.features), []);
  assert.deepEqual(skilledGrants(r, "Fighter", 3, trained.features), []);
  assert.deepEqual(skilledGrants(r, "Fighter", 4, [trained.features[1]]), []);
  assert.deepEqual(skilledGrants(r, "Bard", 6, pair(6, first)), []);
  assert.deepEqual(skilledGrants(r, "Fighter", 4, [feat, "Lessons of the First Ones: Skilled (Eldritch Invocation)"]), []);
  assert.deepEqual(skilledGrants(r, "Fighter", 6, twice.features).map(g => g.picks), [first, second]);
  assert.deepEqual(skilledGrants(r, "Rogue", 19, pair(19, first))[0].picks, first);
});

test("each repeat reserves earlier skills and tools and cannot replace a previous grant", () => {
  const old = { ...trained, level: 5 };
  checkSkilled(r, old, twice, "advance");
  for (const wrong of [[feat], pair(6, first), pair(6, ["Lute", "Nature", "Medicine"]), pair(4, second),
    pair(6, ["Stealth", "Religion", "Nature"]), pair(6, ["Religion", "Drum", "Nature"]), [...pair(6, second), feat]]) {
    assert.throws(() => checkSkilled(r, old, hero(6, [...old.features, ...wrong]), "advance"));
  }
  assert.throws(() => checkSkilled(r, old, hero(6, pair(4, second)), "advance"));
  assert.throws(() => checkSkilled(r, old, twice, "subclass"));
  assert.throws(() => checkFeatPolicy(old, twice, false));
  assert.throws(() => checkAdvancement({ ...old, features: [] }, old, twice));
  checkSkilled(r, hero(5, [feat]), hero(6, [feat, ...pair(6, second)]), "advance");
});

test("secondary proficiency is class-local, participates in future entry choices and cannot change on another track", () => {
  const mixed: Character = { ...hero(7), progression: { order: ["Fighter", "Rogue"], last: "Rogue", levels: { Fighter: 3, Rogue: 4 },
    secondary: { Rogue: { subclass: "Thief", skill: "Deception", spells: [], features: pair(4, first) } } } };
  const entry = classAdvance(r, mixed, "Bard", { multiclass: true });
  assert(entry.skills.includes("History") && !entry.skillOptions.includes("History"));
  assert(!entry.skillOptions.includes("Deception") && !entry.skillOptions.includes("Performance"));
  assert(!entry.instrumentOptions.includes("Lute") && !entry.instrumentOptions.includes("Drum"));
  assert(!entry.trainingDone({ skill: "Nature", instrument: "Lute" }));
  assert(entry.trainingDone({ skill: "Nature", instrument: "Horn" }));
  const advanced = classAdvance(r, mixed, "Fighter", { multiclass: true });
  const result = { ...mixed, ...advanced.finish({ level: 4, features: pair(4, second) }, {}) };
  checkSkilled(r, mixed, result, "advance");
  assert(skilledTraining(r, result).skills.includes("Religion"));
  assert.throws(() => checkSkilled(r, mixed, { ...result, features: pair(4, first) }, "advance"));
  result.progression!.secondary = { Rogue: { ...mixed.progression!.secondary.Rogue, features: [] } };
  assert.throws(() => checkSkilled(r, mixed, result, "advance"));
});

test("secondary Rogue tools are fixed; Druid entry does not grant the starter kit", () => {
  const path = (name: string): Character => ({ ...trained, level: 5, background: "Soldier",
    progression: { order: ["Fighter", name], last: name, levels: { Fighter: 4, [name]: 1 },
      secondary: { [name]: { features: [], spells: [] } } } });
  assert(!skilledOptions(r, path("Rogue")).tools.includes("Thieves’ Tools"));
  assert(skilledOptions(r, path("Druid")).tools.includes("Herbalism Kit"));
  assert(!skilledOptions(r, { ...trained, className: "Druid" }).tools.includes("Herbalism Kit"));
  assert(!skilledOptions(r, { ...trained, background: "Sage" }).tools.includes("Calligrapher’s Supplies"));
});

test("Builder rebuilds retain earned grants, trim higher levels and never transfer a class choice", () => {
  assert.deepEqual(retainedSkilled(r, twice, "Fighter", 7, ["Alert (Feat)"]), ["Alert (Feat)", ...twice.features]);
  assert.deepEqual(retainedSkilled(r, twice, "Fighter", 5, twice.features), trained.features);
  assert.deepEqual(retainedSkilled(r, twice, "Fighter", 3, []), []);
  assert.deepEqual(retainedSkilled(r, twice, "Bard", 6, []), []);
  const warlock = { ...hero(8, [...pair(4, first), ...pair(8, second)]), className: "Warlock" };
  assert.deepEqual(retainedSkilled(r, warlock, "Warlock", 6, warlock.features.filter(t => t !== feat)), trained.features);
});

test("DM approvals reject forged or dropped choices and newly conflicting training", ctx => {
  const approve = (changes: Record<string, unknown>) => {
    const pendingEdit = { at: 1, by: "hero", changes };
    return pendingEditFields({ ...trained, pendingEdit }, pendingEdit, "hero", r);
  };
  const old = { ...trained, className: "Rogue", expertise: ["Arcana"] };
  const previous = localeStore.get();
  ctx.after(() => localeStore.choose(previous));
  for (const locale of ["de", "en", "de"] as const) {
    localeStore.choose(locale);
    const problem = locale === "de" ? /drei Übungen für „Begabt“/ : /three proficiencies for Skilled/;
    assert.throws(() => approve({ features: pair(4, second) }), problem);
    assert.throws(() => approve({ features: [] }), problem);
    assert.throws(() => approve({ skillProficiencies: ["History"] }), problem);
    assert.throws(() => approve({ background: "Sage" }), problem);
    assert.throws(() => approve({ humanOriginFeat: { feat: "Skilled", skills: ["Arcana"], tools: ["Drum", "Flute"] } }), problem);
    assert.throws(() => approve({ level: 3, features: [feat] }), problem);
    assert.throws(() => approve({ expertise: ["Nature"] }), problem);
    assert.throws(() => checkSkilled(r, old, { ...old, level: 3, features: [] }, "review"), problem);
  }
  checkSkilled(r, old, { ...old, level: 3, features: [], expertise: [] }, "review");
  checkSkilled(r, old, { ...old, level: 3, features: [], skillProficiencies: ["Arcana"] }, "review");
  assert.deepEqual(approve({ level: 3, features: [] }).features, []);
});
