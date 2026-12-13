import { test } from "node:test";
import assert from "node:assert/strict";
import catalog from "../src/data/items/srd-5e-2024.json";
import { classTools, HUMAN_TOOLS, humanInitiateLists, humanOriginOptions, humanOriginProblem, type HumanOrigin } from "../src/rules/humanOrigin";

const problem = (choice?: HumanOrigin, background = "Sage", features: string[] = [], skills: string[] = [], tools: string[] = []) =>
  humanOriginProblem(choice, background, features, skills, tools);
const skilled = (skills: string[], tools: string[]): HumanOrigin => ({ feat: "Skilled", skills, tools });
const picks = { ability: "wis", cantrip1: "Druidcraft", cantrip2: "Guidance", spell: "Goodberry" } as const;
const druid = { feat: "Magic Initiate", list: "Druid", picks } as const;

test("Versatile requires an Origin feat and excludes nonrepeatable background, feat and Lessons choices", () => {
  assert(problem());
  assert(problem({ feat: "Grappler" } as unknown as HumanOrigin));
  assert.deepEqual(humanOriginOptions("Sage", []).sort(), ["Alert", "Magic Initiate", "Savage Attacker", "Skilled"]);
  assert(problem({ feat: "Alert" }, "Criminal"));
  assert(problem({ feat: "Savage Attacker" }, "Soldier"));
  assert(problem({ feat: "Alert" }, "Sage", ["Alert (Feat)"]));
  assert(problem({ feat: "Savage Attacker" }, "Sage", ["Lessons of the First Ones: Savage Attacker (Eldritch Invocation)"]));
  assert.equal(problem({ feat: "Alert" }, "Soldier"), undefined);
  assert.equal(problem({ feat: "Savage Attacker" }, "Criminal"), undefined);
});

test("Magic Initiate keeps the background list reserved and validates the Human spell picks independently", () => {
  assert.deepEqual(humanInitiateLists("Sage"), ["Cleric", "Druid"]);
  assert.deepEqual(humanInitiateLists("Acolyte"), ["Druid", "Wizard"]);
  assert.deepEqual(humanInitiateLists("Soldier"), ["Cleric", "Druid", "Wizard"]);
  assert.equal(problem(druid, "Sage", ["Magic Initiate (Feat)"]), undefined);
  const wizard = { feat: "Magic Initiate", list: "Wizard",
    picks: { ability: "int", cantrip1: "Fire Bolt", cantrip2: "Light", spell: "Shield" } } as const;
  assert(problem(wizard, "Sage"));
  assert.equal(problem(wizard, "Acolyte"), undefined);
  assert(problem({ ...druid, list: "Cleric" }, "Soldier"));
  assert(problem({ ...druid, list: "Warlock" } as unknown as HumanOrigin));
  assert(problem({ ...druid, picks: { ...picks, cantrip2: "Druidcraft" } }));
  assert(problem({ ...druid, picks: { ...picks, spell: "Shield" } }));
});

test("Skilled can repeat with three distinct, new skill or tool proficiencies in any combination", () => {
  assert.equal(problem(skilled(["Athletics", "Deception", "Nature"], [])), undefined);
  assert.equal(problem(skilled([], ["Dice", "Lute", "Flute"])), undefined);
  assert(problem(skilled([], ["Dice", "Lute", "Herbalism Kit"]), "Soldier", [], [], classTools("Druid")));
  const mixed = skilled(["Nature"], ["Dice", "Lute"]);
  assert.equal(problem(mixed, "Sage", ["Skilled (Feat)"]), undefined);
  assert(problem(mixed, "Sage", [], ["Nature"]));
  assert(problem(mixed, "Soldier", [], [], ["Dice"]));
  assert(problem(skilled(["Arcana"], ["Dice", "Lute"])));
  assert(problem(skilled([], ["Dice", "Lute", "Calligrapher’s Supplies"]), "Acolyte"));
  assert(problem(skilled([], ["Dice", "Lute", "Thieves’ Tools"]), "Criminal"));
  assert(problem(skilled(["Nature", "Nature"], ["Dice"])));
  assert(problem(skilled(["Nature"], ["Dice", "Dice"])));
  assert(problem(skilled(["Nature"], ["Dice"])));
  assert(problem(skilled(["Nature", "Athletics"], ["Dice", "Lute"])));
  assert(problem(skilled(["toString"], ["Dice", "Lute"])));
  assert(problem(skilled(["Nature"], ["Gaming Set", "Lute"])));
  assert(problem({ feat: "Skilled" } as HumanOrigin));
});

test("Skilled offers each 2024 SRD tool variant separately, without loading the inventory in the builder", () => {
  assert.deepEqual([...HUMAN_TOOLS].sort(), catalog.items.filter(i => i.category === "tool").map(i => i.name).sort());
});
