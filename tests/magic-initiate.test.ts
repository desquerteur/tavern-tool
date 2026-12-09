import { test } from "node:test";
import assert from "node:assert/strict";
import { initiateList, initiateOptions, validInitiate, validInitiateTransition, type MagicInitiate } from "../src/rules/magicInitiate";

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
