import assert from "node:assert/strict";
import test from "node:test";
import { localeStore } from "../src/i18n/locale";
import { readCopy, type Copy } from "../src/i18n/sheetNotices";
import {
  handsManualNote, handsSelfBlock, handsSelfEffect, healingButtonLabel, healingManualNote,
  windManualDetail, wholenessManualDetail,
} from "../src/pages/healingControls";

function both(value: Copy) {
  localeStore.choose("de");
  const de = readCopy(value);
  localeStore.choose("en");
  const en = readCopy(value);
  return { de, en };
}

test("auto mode keeps the old button labels, manual mode only offers spending", () => {
  localeStore.choose("en");
  assert.equal(healingButtonLabel("wind", true, 3), "1d10+3");
  assert.equal(healingButtonLabel("wind", false, 3), "Use");
  assert.equal(healingButtonLabel("body", true, 6), "Heal");
  assert.equal(healingButtonLabel("body", false, 6), "Use");
  localeStore.choose("de");
  assert.equal(healingButtonLabel("body", true, 6), "Heilen");
  assert.equal(healingButtonLabel("wind", false, 3), "Einsetzen");
});

test("manual Second Wind detail spends one use and points at the Change Hit Points dialog without a result", () => {
  const { de, en } = both(windManualDetail(4));
  assert.equal(en, "1 use expended · Roll 1d10+4 yourself and record the healing in the Change Hit Points dialog");
  assert.equal(de, "1 Nutzung verbraucht · 1d10+4 selbst würfeln und die Heilung im Dialog „Trefferpunkte ändern“ eintragen");
  assert.doesNotMatch(en, /\+\d+ HP|Roll: /);
});

test("manual Wholeness of Body detail names the formula (2024) or the fixed amount (2014)", () => {
  const revised = both(wholenessManualDetail({ old: false, formula: "1d8+3", level: 6, remaining: 2, max: 3 }));
  assert.equal(revised.en, "1 use expended · Roll 1d8+3 yourself (minimum 1) and record the healing in the Change Hit Points dialog · 2/3 remaining");
  assert.equal(revised.de, "1 Nutzung verbraucht · 1d8+3 selbst würfeln (mindestens 1) und die Heilung im Dialog „Trefferpunkte ändern“ eintragen · 2/3 übrig");
  const classic = both(wholenessManualDetail({ old: true, formula: "", level: 6, remaining: 0, max: 1 }));
  assert.equal(classic.en, "1 use expended · Record 18 HP in the Change Hit Points dialog · 0/1 remaining");
  assert.equal(classic.de, "1 Nutzung verbraucht · 18 TP im Dialog „Trefferpunkte ändern“ eintragen · 0/1 übrig");
});

test("self Lay on Hands effect: auto applies HP, manual only reports spent points", () => {
  assert.deepEqual(both(handsSelfEffect(5, true)), { de: "+5 TP", en: "+5 HP" });
  assert.deepEqual(both(handsSelfEffect(5, false)), {
    de: "5 Punkte verbraucht · 5 TP im Dialog „Trefferpunkte ändern“ eintragen",
    en: "5 points spent · Record 5 HP in the Change Hit Points dialog",
  });
});

test("manual hints explain the Change Hit Points dialog and never promise automatic healing", () => {
  for (const text of [both(healingManualNote("1d10+2")), both(handsManualNote())]) {
    assert.match(text.en, /Change Hit Points dialog/);
    assert.match(text.de, /Dialog „Trefferpunkte ändern“/);
    assert.doesNotMatch(text.en, /automatic/i);
  }
  assert.equal(both(healingManualNote("1d10+2")).en, "Manual healing: roll 1d10+2 yourself and record it in the Change Hit Points dialog.");
  assert.equal(both(healingManualNote("18 HP")).en, "Manual healing: record 18 HP yourself in the Change Hit Points dialog.");
});

test("self healing with Lay on Hands waits until the campaign policy is known", () => {
  localeStore.choose("en");
  assert.equal(handsSelfBlock({ self: true, heal: 3 }, false), "Loading campaign settings…");
  assert.equal(handsSelfBlock({ self: true, heal: 3 }, true), "");
  // Another creature, or a self cure without healing, is unaffected by the healing switch.
  assert.equal(handsSelfBlock({ self: false, heal: 3 }, false), "");
  assert.equal(handsSelfBlock({ self: true, heal: 0 }, false), "");
});
