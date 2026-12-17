import test from "node:test";
import assert from "node:assert/strict";
import { localeStore } from "../src/i18n/locale.ts";
import { loadRules } from "../src/rules/index.ts";
import { checkInvocationAdvance, invocationDraft, invocationProblem, withInvocations, canReplaceInvocation } from "../src/rules/invocations.ts";
import { checkSkilled, lessonInput, LESSON_SKILLED, skilledOptions, skilledTraining } from "../src/rules/skilled.ts";
import { pendingEditFields } from "../src/lib/pendingEdits.ts";
import { classAdvance } from "../src/lib/classAdvance.ts";
import type { Character } from "../src/lib/types.ts";

const r = await loadRules("5e-2024");
const legacy = await loadRules("5e-2014");
const picks = ["Eldritch Mind", "Armor of Shadows", LESSON_SKILLED];
const training = ["Arcana", "Horn", "Nature"];
const choices = { picks, training, cantrips: [], rituals: [] };
const tags = withInvocations([], choices);
const bare = withInvocations([], { ...choices, training: [] });
const replaced = withInvocations(tags, { ...choices, picks: [...picks.slice(0, 2), "Misty Visions"] });
const hero = (features: string[] = tags) => ({
  className: "Warlock", level: 2, ruleset: r.id, species: "Human",
  abilities: { str: 14, dex: 14, con: 10, int: 10, wis: 14, cha: 16 },
  background: "Criminal", skillProficiencies: ["Deception"], spells: [], features,
  humanOriginFeat: { feat: "Skilled", skills: ["Performance"], tools: ["Flute", "Drum"] },
}) as Character;
const input = { rules: r, level: 2, spells: [], ...lessonInput(r, hero()) };

test("Lessons training has separate class-local tags; old bare choices remain inert", () => {
  assert.deepEqual(invocationDraft(tags).training, training);
  assert.deepEqual(withInvocations(tags, invocationDraft(tags)), tags);
  assert(!tags.includes("Skilled (Feat)"));
  assert.equal(invocationProblem(input, choices), undefined);
  assert(invocationProblem(input, invocationDraft(bare)));
  assert.equal(invocationProblem({ ...input, previous: bare }, invocationDraft(bare)), undefined);
  assert.equal(invocationProblem({ ...input, previous: bare }, choices), undefined);
  assert(!skilledTraining(r, hero(bare)).skills.includes("Arcana"));
  assert(!skilledTraining(legacy, hero()).skills.includes("Arcana"));
  assert(!skilledTraining(r, { ...hero(), className: "Bard" }).skills.includes("Arcana"));
  assert(!skilledTraining(r, { ...hero(), level: 1 }).skills.includes("Arcana"));
  assert(!skilledTraining(r, hero(tags.slice(-3))).skills.includes("Arcana"));
});

test("wrong, duplicate, fixed, Human and simultaneous ASI picks cannot be awarded", () => {
  for (const value of ["Arcana", "Performance", "Flute", "Stealth", "Thieves’ Tools", "Deception", "Custom"]) {
    assert(invocationProblem(input, { ...choices, training: ["Arcana", "Horn", value] }), value);
  }
  assert(invocationProblem({ ...input, ...lessonInput(r, hero(), ["Horn"]) }, choices));
  assert(invocationProblem(input, { ...choices, training: ["Nature"] }));
  assert(invocationProblem(input, { ...choices, picks: invocationDraft(replaced).picks }));
  assert(!skilledOptions(r, hero()).tools.includes("Horn"));
  assert(!skilledOptions(r, hero()).skills.includes("Nature"));
  assert(!classAdvance(r, hero(), "Bard", { multiclass: true }).instrumentOptions.includes("Horn"));
});

test("advancing can complete an old grant but cannot silently retarget it; removal clears all picks", () => {
  checkInvocationAdvance(r, hero(bare), { level: 3, features: tags });
  const changed = withInvocations(tags, { ...choices, training: ["Arcana", "Lute", "Nature"] });
  assert.throws(() => checkInvocationAdvance(r, hero(), { level: 3, features: changed }));
  assert.throws(() => checkSkilled(r, hero(), { ...hero(changed), level: 3 }, "advance"));
  assert.throws(() => checkSkilled(r, hero(), hero(replaced), "subclass"));
  assert(!replaced.some(t => t.endsWith(" (Lessons Skilled)")));
  checkInvocationAdvance(r, hero(), { level: 3, features: replaced });
  assert(!skilledTraining(r, hero(replaced)).skills.includes("Nature"));
});

test("Expertise on another class blocks losing the sole source of proficiency", ctx => {
  const mixed: Character = { ...hero(), level: 3, progression: { order: ["Warlock", "Rogue"],
    last: "Rogue", levels: { Warlock: 2, Rogue: 1 }, secondary: {
      Rogue: { features: [], spells: [], skill: "History", expertise: ["Arcana", "History"] },
    } } };
  const warlockStep = classAdvance(r, mixed, "Warlock", { multiclass: true });
  const patch = warlockStep.finish({ level: 3, features: replaced }, {});
  const previous = localeStore.get();
  ctx.after(() => localeStore.choose(previous));
  for (const locale of ["de", "en", "de"] as const) {
    localeStore.choose(locale);
    const lock = lessonInput(r, mixed);
    assert.match(lock.trainingLock!,
      locale === "de" ? /Expertise benötigt diese Übung: Arkane Kunde/ : /Expertise requires this proficiency: Arcana/);
    assert(!canReplaceInvocation({ ...input, ...lock, previous: tags }, LESSON_SKILLED));
    assert.throws(() => checkSkilled(r, mixed, { ...mixed, ...patch }, "advance"), /Expertise/);
    assert.throws(() => checkInvocationAdvance(r, mixed, patch), /Expertise/);
  }
  const alsoTrained = { ...mixed, skillProficiencies: ["Deception", "Arcana"] };
  assert.equal(lessonInput(r, alsoTrained).trainingLock, undefined);
  checkSkilled(r, alsoTrained, { ...alsoTrained, ...patch }, "advance");
});

test("secondary Warlock benefits cannot be swapped during a starter-class level", () => {
  const mixed: Character = { ...hero([]), className: "Rogue", level: 4, progression: {
    order: ["Rogue", "Warlock"], last: "Warlock", levels: { Rogue: 2, Warlock: 2 },
    secondary: { Warlock: { features: tags, spells: [] } },
  } };
  const advance = classAdvance(r, mixed, "Rogue", { multiclass: true });
  assert(advance.skills.includes("Nature"));
  const patch = advance.finish({ level: 3 }, {});
  checkSkilled(r, mixed, { ...mixed, ...patch }, "advance");
  patch.progression!.secondary = { Warlock: { features: replaced, spells: [] } };
  assert.throws(() => checkSkilled(r, mixed, { ...mixed, ...patch }, "advance"));
});

test("DM approvals recheck training even if invocation tags did not change", ctx => {
  const approve = (changes: Record<string, unknown>, c = hero()) => {
    const pendingEdit = { at: 1, by: "hero", changes };
    return pendingEditFields({ ...c, pendingEdit }, pendingEdit, "hero", r);
  };
  const previous = localeStore.get();
  ctx.after(() => localeStore.choose(previous));
  for (const locale of ["de", "en", "de"] as const) {
    localeStore.choose(locale);
    const problem = locale === "de" ? /drei Übungen für „Begabt“/ : /three proficiencies for Skilled/;
    assert.throws(() => approve({ skillProficiencies: ["Arcana"] }), problem);
    assert.throws(() => approve({ background: "Sage" }), problem);
    assert.throws(() => approve({ humanOriginFeat: { feat: "Skilled", skills: ["History"], tools: ["Drum", "Horn"] } }), problem);
    assert.throws(() => approve({ features: bare }), problem);
  }
  assert.deepEqual(approve({ features: tags }, hero(bare)).features, tags);
});
