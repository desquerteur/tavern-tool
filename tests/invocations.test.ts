import assert from "node:assert/strict";
import test from "node:test";
import { loadRules } from "../src/rules/index.ts";
import { choiceCounts } from "../src/lib/levelup.ts";
import { pendingEditFields } from "../src/lib/pendingEdits.ts";
import type { Character } from "../src/lib/types.ts";
import { BOONS, canReplaceInvocation, checkInvocationAdvance, invocationCountFor, invocationDraft,
  invocationEffects, invocationOptions, invocationProblem, otherPreparedForTome, tomeChoices, withInvocations,
  type InvocationDraft, type InvocationInput } from "../src/rules/invocations.ts";

const old = await loadRules("5e-2014");
const revised = await loadRules("5e-2024");
const [blade, chain, tome] = BOONS;
const book = "Book of Ancient Secrets";
const eb = "Eldritch Blast";
const agonizing = "Agonizing Blast";
const spear = "Eldritch Spear";
const repelling = "Repelling Blast";
const armor = "Armor of Shadows";
const mind = "Eldritch Mind";
const cantrips = ["Fire Bolt", "Sacred Flame", "Light"];
const rituals = ["Alarm", "Identify"];
const draft = (...picks: string[]): InvocationDraft => ({ picks, cantrips: [], rituals: [] });
const tags = (...picks: string[]) => withInvocations([], draft(...picks));
const input: InvocationInput = { rules: revised, level: 2, spells: [eb, "Chill Touch"] };
const legacy = { ...input, rules: old };
const invalid = (i: InvocationInput, d: InvocationDraft) => assert.ok(invocationProblem(i, d));
const valid = (i: InvocationInput, d: InvocationDraft) => assert.equal(invocationProblem(i, d), undefined);

test("SRD tables: Warlock levels 0 to 20, from both engines, never total level", () => {
  for (const rules of [old, revised]) {
    const expected = rules === old ? [0,0,2,2,2,3,3,4,4,5,5,5,6,6,6,7,7,7,8,8,8]
      : [0,1,3,3,3,5,5,6,6,7,7,7,8,8,8,9,9,9,10,10,10];
    expected.forEach((n, l) => {
      assert.equal(invocationCountFor(rules, l), n);
      assert.equal(choiceCounts("Warlock", l, rules.id).invocations, n);
    });
    const opts = invocationOptions({ ...input, rules, level: 1 }, draft());
    assert.equal(new Set(opts.map(o => o.name)).size, rules === old ? 32 : 28);
    assert.deepEqual(opts.filter(o => !o.reason).map(o => o.name), rules === old ? [] : [armor, mind, ...BOONS]);
    for (const o of opts) assert(invocationOptions({ ...input, rules, level: o.level - 1 }, draft())
      .find(x => x.name === o.name)?.reason);
  }
});

test("2014: same-level Pact Boon and one swap, including a no-growth tier", () => {
  valid(legacy, draft(agonizing, armor));
  invalid({ ...legacy, spells: [] }, draft(agonizing, armor));
  invalid(legacy, { ...draft(armor, agonizing), boon: chain });
  const third = { ...legacy, level: 3, previous: tags(agonizing, armor) };
  invalid(third, draft(agonizing, armor));
  valid(third, { ...draft(agonizing, "Voice of the Chain Master"), boon: chain });
  invalid(third, { ...draft(agonizing, "Voice of the Chain Master"), boon: blade });
  invalid(third, { ...draft(spear, repelling), boon: chain });
  const wizard = { ...draft(agonizing, book), boon: tome, cantrips, rituals };
  valid(third, wizard);
  invalid(third, { ...wizard, rituals: [] });
  const fourth = { ...third, level: 4, previous: withInvocations([], wizard) };
  invalid(fourth, { ...draft(agonizing, armor), boon: blade });
  invalid(fourth, { ...wizard, cantrips: ["Fire Bolt", "Sacred Flame", "Message"] });
  valid(fourth, { ...wizard, picks: [agonizing, armor], rituals: [] });
});

test("revised: multiple pact invocations and protected prerequisites", () => {
  valid(input, draft(blade, chain, mind));
  invalid(input, { ...draft(blade, chain, mind), boon: blade });
  invalid(input, draft(blade, blade, mind));
  const picks = [blade, "Thirsting Blade", chain, armor, mind];
  valid({ ...input, level: 5 }, draft(...picks));
  invalid({ ...input, level: 5 }, draft(...picks.slice(1), "Eldritch Smite"));
  const next = { ...input, level: 6, previous: tags(...picks) };
  assert.equal(canReplaceInvocation(next, blade), false);
  assert.equal(canReplaceInvocation(next, "Thirsting Blade"), true);
  invalid(next, draft(...picks.slice(1), "Fiendish Vigor"));
  valid(next, draft(...picks.slice(0, -1), "Fiendish Vigor"));
  invalid(next, draft(...picks.slice(0, -2), "Fiendish Vigor", "Mask of Many Faces"));
});

test("revised: spell target, damage, range, attack and repeatability", () => {
  const b = agonizing + ": ";
  valid(input, draft(b + eb, b + "Chill Touch", repelling + ": Chill Touch"));
  invalid(input, draft(b + eb, b + eb, armor));
  invalid(input, draft(b + eb, spear + ": Chill Touch", armor));
  invalid({ ...input, spells: ["Fire Bolt"] }, draft(b + "Fire Bolt", armor, mind));
  const d = { ...draft(tome, b + "Sacred Flame", spear + ": Fire Bolt"), cantrips, rituals };
  valid(input, d);
  invalid(input, { ...d, picks: [tome, b + eb, repelling + ": Sacred Flame"] });
  invalid(input, { ...d, picks: [tome, b + eb, b + "Light"] });
  invalid(input, { ...d, cantrips: [eb, "Fire Bolt", "Sacred Flame"] });
  invalid(input, { ...d, rituals: ["Alarm", "Alarm"] });
  invalid({ ...input, otherPrepared: ["Identify"] }, d);
  const x = { ...input, spells: ["True Strike", "Poison Spray"] };
  valid(x, draft(b + "True Strike", repelling + ": True Strike", spear + ": Poison Spray"));
  invalid(x, draft(b + "True Strike", repelling + ": True Strike", spear + ": True Strike"));
});

test("Lessons cannot double an origin feat except where the feat permits it", () => {
  const prefix = "Lessons of the First Ones: ";
  valid(input, { ...draft(prefix + "Alert", prefix + "Skilled", armor), training: ["Nature", "History", "Dice"] });
  invalid({ ...input, background: "Criminal" }, draft(prefix + "Alert", mind, armor));
  invalid({ ...input, otherFeatures: ["Alert (Feat)"] }, draft(prefix + "Alert", mind, armor));
  valid({ ...input, background: "Sage" }, draft(prefix + "Magic Initiate", mind, armor));
  invalid(input, draft(prefix + "Skilled", prefix + "Skilled", armor));
});

test("feature tags preserve old imports; no new arbitrary or untargeted selections", () => {
  const past = tags("Private choice", agonizing, repelling);
  const d = invocationDraft(past);
  const features = ["Alert (Feat)", "Other", ...past];
  valid({ ...input, level: 3, previous: features }, d);
  invalid(input, d);
  invalid(input, draft(armor, mind, agonizing));
  assert.deepEqual(withInvocations(features, d), features);
  assert.equal(invocationEffects(revised, { className: "Warlock", level: 3, features }).bonus(eb, 4), 0);
});

test("old abbreviated picks survive together; real targets still require the cantrip", () => {
  const prior = tags(armor, agonizing + ": EB", spear + ": EB");
  valid({ ...input, level: 3, previous: prior }, invocationDraft(prior));
  invalid(input, invocationDraft(prior));
  const canonical = tags(armor, agonizing + ": " + eb, spear + ": " + eb);
  invalid({ ...input, spells: [], level: 3, previous: canonical }, invocationDraft(canonical));
  const bad = tags(armor, agonizing + ": Light", spear + ": Mage Hand");
  const effects = invocationEffects(revised, { className: "Warlock", level: 3, features: bad });
  assert.equal(effects.bonus("Light", 3), 0);
  assert.equal(effects.range("Mage Hand", "30 feet"), "30 feet");
});

test("queued feat changes cannot duplicate Alert from Lessons", () => {
  const features = tags(mind, armor, "Lessons of the First Ones: Alert");
  const request = { at: 2, by: "owner", changes: { features: [...features, "Alert (Feat)"] } };
  const c = { className: "Warlock", level: 2, features, background: "Soldier", spells: [eb],
    ruleset: revised.id, pendingEdit: request } as unknown as Character;
  assert.throws(() => pendingEditFields(c, request, "owner", revised));
});

test("per-source range, passive effects and class-local spell grants", () => {
  const warlock = { level: 5, className: "Warlock", features: tags(agonizing, spear, "Beguiling Influence") };
  const classic = invocationEffects(old, warlock);
  assert.equal(classic.range(eb, "120 feet"), "300 feet");
  assert.equal(classic.bonus(eb, 4), 4);
  assert.equal(classic.bonus(eb, -1), -1);
  assert.deepEqual(classic.skills, ["Deception", "Persuasion"]);
  const features = withInvocations([], { ...draft(tome, chain, spear + ": " + eb,
    agonizing + ": Fire Bolt", "Lessons of the First Ones: Alert"), cantrips, rituals });
  const effects = invocationEffects(revised, { ...warlock, features });
  assert.equal(effects.range(eb, "120 feet"), "270 feet");
  assert.equal(effects.bonus("Fire Bolt", 3), 3);
  assert.equal(effects.bonus("Fire Bolt", -1), 0);
  assert.equal(effects.bonus(eb, 3), 0);
  assert(effects.familiar && effects.alert);
  assert.deepEqual(effects.cantrips, cantrips);
  assert.deepEqual(effects.rituals, rituals);
  assert.equal(invocationEffects(revised, { ...warlock, className: "Wizard", features }).bonus("Fire Bolt", 3), 0);
});

test("2024 Tome excludes Warrior cantrips only from eligible class tracks", () => {
  const features = (style: string, pick: string) => [
    `${style} (Fighting Style)`, `Guidance (${style})`, `${pick} (${style})`,
  ];
  const sheet = (ranger: number) => ({
    className: "Paladin", level: 4 + ranger, spells: [], features: features("Blessed Warrior", "Sacred Flame"),
    ruleset: revised.id, progression: {
      order: ["Paladin", "Ranger", "Warlock"], last: "Warlock", levels: { Paladin: 2, Ranger: ranger, Warlock: 2 },
      secondary: {
        Ranger: { features: features("Druidic Warrior", "Starry Wisp"), spells: [] },
        Warlock: { features: tags(tome), spells: input.spells },
      },
    },
  } as unknown as Character);
  const pool = (level: number) => tomeChoices({ ...input, otherPrepared: otherPreparedForTome(revised, sheet(level)) }, draft(tome)).cantrips;
  const choices = pool(2);
  assert(!choices.includes("Guidance") && !choices.includes("Sacred Flame") && !choices.includes("Starry Wisp"));
  assert(pool(1).includes("Starry Wisp"));
  assert.deepEqual(otherPreparedForTome(old, sheet(2)), []);
});

test("Wizard book vs prepared spells, background picks and multiclass entry", () => {
  const c = { className: "Wizard", level: 5, spells: ["Message", "Identify", "Alarm"], preparedSpells: ["Alarm"],
    background: "Sage", magicInitiate: { ability: "int", cantrip1: "Light", cantrip2: "Fire Bolt", spell: "Shield" },
    features: [], ruleset: revised.id } as unknown as Character;
  const pool = tomeChoices({ ...input, otherPrepared: otherPreparedForTome(revised, c) }, draft(tome));
  assert(pool.rituals.includes("Identify") && !pool.rituals.includes("Alarm"));
  assert(!pool.cantrips.includes("Light") && !pool.cantrips.includes("Message"));
  const advance = (features: string[]) => checkInvocationAdvance(revised, c, { level: 6, progression: {
    order: ["Wizard", "Warlock"], last: "Warlock", levels: { Wizard: 5, Warlock: 1 },
    secondary: { Warlock: { features, spells: [eb] } } } });
  assert.doesNotThrow(() => advance(tags(armor)));
  assert.throws(() => advance(tags(agonizing + ": " + eb)));
  assert.throws(() => advance(tags(armor, blade)));
});

test("a reviewed DM edit cannot introduce invalid Warlock choices or silently change old picks", () => {
  const check = (features: string[]) => {
    const request = { at: 1, by: "owner", changes: { features } };
    const c = { className: "Warlock", level: 1, background: "Soldier", spells: [eb], features: tags(mind),
      ruleset: revised.id, pendingEdit: request } as unknown as Character;
    return pendingEditFields(c, request, "owner", revised);
  };
  assert.throws(() => check(tags(agonizing + ": " + eb)));
  assert.deepEqual(check(tags(armor)), { features: tags(armor) });
});
