import { test } from "node:test";
import assert from "node:assert/strict";
import { initiateSources, validHumanSwap, initiateList, initiateOptions, validInitiate, validInitiateTransition, type MagicInitiate } from "../src/rules/magicInitiate";

const magicInitiate = { ability: "cha", cantrip1: "Fire Bolt", cantrip2: "Light", spell: "Shield" } as const;
const sage = { background: "Sage", ruleset: "5e-2024", level: 3, magicInitiate } as const;

test("Magic Initiate only attaches to the two revised backgrounds", () => {
  assert.equal(initiateList(sage), "Wizard");
  assert.equal(initiateList({ background: "Acolyte" }), "Cleric");
  assert.equal(initiateList({ ...sage, ruleset: "5e-2014" }), undefined);
  assert.equal(initiateList({ ...sage, background: "Soldier" }), undefined);
  assert.equal(validInitiate("Wizard", magicInitiate), true);
  assert.equal(validInitiate("Cleric", magicInitiate), false);
  assert.equal(validInitiate("Wizard", { ...magicInitiate, cantrip1: "Light" }), false);
  assert.equal(validInitiate("Wizard", { ...magicInitiate, spell: "Guiding Bolt" }), false);
  assert(initiateOptions("Cleric", 1).includes("Healing Word"));
  assert(!initiateOptions("Wizard", 1).includes("Eldritch Blast"));
});

test("one same-grade replacement only", () => {
  const picked = (fields: Partial<MagicInitiate>) => ({ ...sage, level: 4, magicInitiate: { ...magicInitiate, ...fields } });
  assert(validInitiateTransition({ ...sage, magicInitiate: undefined }, sage));
  assert(validInitiateTransition(sage, picked({ cantrip2: "Ray of Frost" })));
  assert(validInitiateTransition(sage, picked({ spell: "Magic Missile" })));
  assert(!validInitiateTransition(sage, { ...picked({ spell: "Magic Missile" }), level: 3 }));
  assert(!validInitiateTransition(sage, picked({ spell: "Fireball" })));
  assert(!validInitiateTransition(sage, picked({ ability: "int" })));
  assert(!validInitiateTransition(sage, picked({ cantrip2: "Ray of Frost", spell: "Magic Missile" })));
});

test("Human Spell Change is independent of the background swap and cannot rebuild either grant", () => {
  const picks = { ability: "wis", cantrip1: "Guidance", cantrip2: "Druidcraft", spell: "Entangle" } as const;
  const grant = { feat: "Magic Initiate", list: "Druid", picks } as const;
  const before = { ...sage, species: "Human", humanOriginFeat: grant };
  // Imported old tags cannot turn a revised origin marker into a legacy free cast.
  const legacy = { ...before, ruleset: "2014" } as unknown as typeof before;
  assert.deepEqual(initiateSources(legacy), []);
  const draft = (changes: Partial<MagicInitiate>) => ({ ...before, level: 4,
    humanOriginFeat: { ...grant, picks: { ...picks, ...changes } }, magicInitiate: { ...magicInitiate, spell: "Magic Missile" } });
  const next = draft({ spell: "Healing Word" });
  assert(validHumanSwap(before, next));
  assert(validInitiateTransition(before, next));
  assert(validHumanSwap(before, draft({ cantrip1: "Produce Flame" })));
  assert(!validHumanSwap(before, draft({ spell: "Shield" })));
  assert(!validHumanSwap(before, draft({ cantrip2: "Guidance" })));
  assert(!validHumanSwap(before, draft({ spell: "Healing Word", ability: "cha" })));
  assert(!validHumanSwap(before, draft({ spell: "Healing Word", cantrip1: "Produce Flame" })));
  assert(!validHumanSwap(before, { ...next, level: 3 }));
  assert(!validHumanSwap(before, { ...next, level: 5 }));
  assert(!validHumanSwap(before, { ...next, species: "Elf" }));
  assert(!validHumanSwap(before, { ...next, humanOriginFeat: { feat: "Alert" } }));
  assert(!validHumanSwap({ ...before, humanOriginFeat: undefined }, next));
  assert(!validHumanSwap({ ...before, ruleset: "5e-2014" }, { ...next, ruleset: "5e-2014" }));
});
