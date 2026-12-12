import { sameCastingSource } from "../src/lib/advancement";
import { test } from "node:test";
import assert from "node:assert/strict";
import { FEATS } from "../src/data/feats";
import { rules2014 as old } from "../src/rules/2014";
import { rules2024 as revised } from "../src/rules/2024";
import { canRecall, eligibleFeat, ownsChoice, recallCost, RECALL, styleChoices } from "../src/rules/featEligibility";
import type { Character, Abilities } from "../src/lib/types";

const abilities = { str: 10, dex: 13, con: 12, int: 16, wis: 14, cha: 14 } as Abilities;
const feat = (name: string) => FEATS.find(f => f.name === name)!;
const track = (className: string, level: number) => ({ className, level });
const tag = RECALL + " (Feat)";
const wizard = { className: "Wizard", level: 19, features: [tag], abilities } as Character;

test("Spell Recall needs actual Spellcasting and total level 19, not Pact Magic or an origin feat", () => {
  const ok = (...tracks: ReturnType<typeof track>[]) => eligibleFeat(revised, tracks, ["Magic Initiate (Feat)"], abilities, feat(RECALL));
  assert(!ok(track("Wizard", 18)));
  assert(!ok(track("Fighter", 19)));
  assert(!ok(track("Warlock", 20)));
  for (const name of ["Bard","Cleric","Druid","Paladin","Ranger","Sorcerer","Wizard"]) {
    assert(ok(track("Fighter", 18), track(name, 1)), name);
  }
  assert(!eligibleFeat(old, [track("Wizard", 19)], [], abilities, feat(RECALL)));
});
test("style prerequisites include all tracks and exclude already owned styles under either tag", () => {
  const ok = (level: number, features: string[] = []) => eligibleFeat(revised, [track("Paladin", level), track("Wizard", 4)], features, abilities, feat("Defense"));
  assert(!ok(1));
  assert(ok(2));
  for (const tag of ["Defense (Feat)", "Defense (Fighting Style)"]) {
    assert(!ok(2, [tag]));
    assert(!styleChoices(revised.id, "Fighter", [tag]).some(s => s.name === "Defense"));
  }
  assert(ownsChoice(["Lessons of the First Ones: Alert (Eldritch Invocation)"], "Alert"));
  assert(!eligibleFeat(revised, [track("Wizard", 4)], ["Lessons of the First Ones: Alert (Eldritch Invocation)"], abilities, feat("Alert")));
  assert(eligibleFeat(revised, [track("Wizard", 4)], ["Skilled (Feat)"], abilities, feat("Skilled")));
});
test("2014 Fighting Style pools are class-specific; 2024 alternatives stay separate", () => {
  const names = (name: string) => styleChoices(old.id, name, []).map(s => s.name);
  assert.deepEqual(names("Fighter"), ["Archery","Defense","Dueling","Great Weapon Fighting","Protection","Two-Weapon Fighting"]);
  assert.deepEqual(names("Ranger"), ["Archery","Defense","Dueling","Two-Weapon Fighting"]);
  assert.deepEqual(names("Paladin"), ["Defense","Dueling","Great Weapon Fighting","Protection"]);
  assert(styleChoices(revised.id, "Paladin", []).some(f => f.name === "Blessed Warrior"));
  assert.equal(styleChoices(revised.id, "Fighter", []).length, 4);
});
test("only matching 1d4 faces save a slot, regardless of spell's base grade", () => {
  for (let grade = 1; grade <= 4; grade++) {
    assert(canRecall(revised, wizard, grade));
    for (let face = 1; face <= 4; face++) assert.equal(recallCost(grade, face), Number(grade !== face));
  }
  for (const grade of [0,5,9,1.5,NaN]) assert(!canRecall(revised, wizard, grade));
  assert.throws(() => recallCost(1, 0));
  assert(!canRecall(old, wizard, 2));
  assert(!canRecall(revised, { ...wizard, level: 18 }, 1));
  assert(!canRecall(revised, { ...wizard, features: [] }, 1));
  assert(!canRecall(revised, { ...wizard, className: "Warlock" }, 1));
});
test("a secondary track can own the boon independently of the casting class", () => {
  assert(canRecall(revised, { ...wizard, features: [], progression: {
    order: ["Wizard", "Fighter"], levels: { Wizard: 15, Fighter: 4 }, last: "Fighter",
    secondary: { Fighter: { features: [tag], spells: [] } },
  } }, 4));
});

test("Spell Recall rechecks grant and preparation changes, ignoring unrelated play state", () => {
  const ready = { ...wizard, spells: ["Shield"], preparedSpells: ["Shield"] };
  assert(sameCastingSource(ready, { ...ready, currentHp: 1, slotsUsed: { "2": 1 } }));
  assert(!sameCastingSource(ready, { ...ready, preparedSpells: [] }));
  assert(!sameCastingSource(ready, { ...ready, features: [] }));
  assert(!sameCastingSource(ready, { ...ready, background: "Sage" }));
});
