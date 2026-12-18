import "./ts-hooks.mjs";
import { term } from "../src/i18n/terms.ts";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { localeStore } from "../src/i18n/locale.ts";
import { checkAdvancement, staleAdvancement } from "../src/lib/advancement.ts";
import { adrenalinePatch } from "../src/lib/adrenalineRushPlay.ts";
import { PENDING_EDIT_KEYS } from "../src/lib/pendingEdits.ts";
import type { Character } from "../src/lib/types.ts";

// Exercise the real formatters and errors without initializing the browser Firebase client.
const hooks = registerHooks({
  load(url, context, next) {
    if (url === new URL("../src/lib/firebase.ts", import.meta.url).href) {
      return { format: "module", source: "export const db = {};", shortCircuit: true };
    }
    return next(url, context);
  },
});
const { BuilderConflict, FIELD_LABELS, historyKeys, labelKeys } = await import("../src/lib/characters.ts");
const { applyDelta, COIN_LABEL, COIN_NAME, fmtDelta, fmtGp, parseCoinItem, ZERO } = await import("../src/lib/coins.ts");
const { compressImage } = await import("../src/lib/images.ts");
hooks.deregister();

test("play and persistence messages follow language switches without translating saved values", async () => {
  const previous = localeStore.get();
  const hero = { className: "Bard", level: 1, species: "Orc", currentHp: 10, maxHp: 10, speed: 30 } as Character;
  const keys = ["className", "abilityRolls", "rollScope", "Custom key"];
  try {
    for (const locale of ["de", "en", "de"] as const) {
      localeStore.choose(locale);
      const de = locale === "de";
      assert.match(staleAdvancement, de ? /Charakterbogen/ : /character sheet/);
      assert.throws(() => checkAdvancement(hero, hero, { level: 4 }), { message: staleAdvancement });
      assert.throws(() => adrenalinePatch({ ...hero, species: "Human" }, "replace"), de ? /Adrenalinrausch/ : /Adrenaline Rush/);
      assert.deepEqual(adrenalinePatch(hero, "replace"), { usesUsed: { "Adrenaline Rush": 1 }, tempHp: 2 });
      assert.match(new BuilderConflict().message, de ? /gespeichert/ : /saved/);
      await assert.rejects(compressImage(new Blob(), 256), de ? /Bilddatei/ : /image file/);
      assert.equal(labelKeys(keys), de ? "Klasse, Würfe, Custom key" : "Class, Rolls, Custom key");
      assert.equal(historyKeys(keys), "Klasse, Würfe, Custom key");
      for (const key of PENDING_EDIT_KEYS) assert.ok(Object.hasOwn(FIELD_LABELS, key), key);
      assert.equal(COIN_LABEL.gp, de ? "GM" : "GP");
      assert.equal(COIN_NAME.sp, de ? "Silber" : "silver");
      assert.equal(fmtGp(1.25), de ? "1,25" : "1.25");
      assert.equal(fmtDelta({ gp: 1, cp: -5 }), de ? "+1 GM -5 KM" : "+1 GP -5 CP");
      assert.deepEqual(parseCoinItem("1,25 GM"), parseCoinItem("1.25 GP"));
      assert.deepEqual(applyDelta(ZERO, [], { gp: -1 }), { error: de ? "Nicht genug Münzen." : "Not enough coins." });
    }
  } finally {
    localeStore.choose(previous);
  }
});

test("Elven Lineage daily cast names follow locale without changing the saved key", () => {
  const previous = localeStore.get();
  try {
    for (const level of [3, 5]) {
      const key = "Elven Lineage " + level;
      localeStore.choose("de");
      assert.equal(term(key), "Elfische Abstammung · Stufe " + level);
      localeStore.choose("en");
      assert.equal(term(key), "Elven Lineage · Level " + level);
    }
  } finally {
    localeStore.choose(previous);
  }
});

test("Tiefling cast labels separate the unlock level from the 2014 grade", () => {
  const previous = localeStore.get();
  try {
    for (const [locale, third, fifth] of [
      ["de", "Infernalisches Erbe · Grad 2", "Unholdisches Erbe · Stufe 5"],
      ["en", "Infernal Legacy · Level 2 spell", "Fiendish Legacy · Level 5"],
    ] as const) {
      localeStore.choose(locale);
      assert.equal(term("Infernal Legacy 3"), third);
      assert.equal(term("Fiendish Legacy 5"), fifth);
    }
  } finally { localeStore.choose(previous); }
});

test("creature size is not the armor category with the same English name", async () => {
  const { creatureSize } = await import("../src/i18n/terms.ts");
  const previous = localeStore.get();
  try {
    localeStore.choose("de");
    assert.equal(creatureSize("Medium"), "Mittelgroß");
    assert.equal(creatureSize("Small"), "Klein");
    assert.notEqual(term("Medium"), creatureSize("Medium"));
    localeStore.choose("en");
    assert.equal(creatureSize("Medium"), "Medium");
    assert.equal(creatureSize("Small"), "Small");
  } finally { localeStore.choose(previous); }
});
