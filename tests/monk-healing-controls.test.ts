import assert from "node:assert/strict";
import test from "node:test";
import { localeStore } from "../src/i18n/locale";
import { readCopy, type Copy } from "../src/i18n/sheetNotices";
import {
  metabolismBlock, metabolismButtonText, metabolismChoice, metabolismFormula, metabolismManualDetail, metabolismManualNote,
} from "../src/pages/healingControls";

function both(value: Copy) {
  localeStore.choose("de");
  const de = readCopy(value);
  localeStore.choose("en");
  const en = readCopy(value);
  return { de, en };
}

test("the Martial Arts formula keeps die and Monk level", () => {
  assert.equal(metabolismFormula(6, 2), "1d6+2");
  assert.equal(metabolismFormula(10, 12), "1d10+12");
});

test("only a live automatic mode rolls; manual sends the explicit null roll", () => {
  let rolls = 0;
  const roll = () => { rolls++; return 4; };
  assert.deepEqual(metabolismChoice(true, roll), { kind: "metabolism", rolled: 4 });
  assert.equal(rolls, 1);
  assert.deepEqual(metabolismChoice(false, roll), { kind: "metabolism", rolled: null });
  assert.equal(rolls, 1, "manual mode never rolls a die");
});

test("button text: auto heals, manual only restores the points", () => {
  localeStore.choose("en");
  assert.equal(metabolismButtonText(3, true), "+3 Focus Points · Heal");
  assert.equal(metabolismButtonText(1, false), "+1 Focus Point · Use");
  localeStore.choose("de");
  assert.equal(metabolismButtonText(3, true), "+3 Fokuspunkte · Heilen");
  assert.equal(metabolismButtonText(2, false), "+2 Fokuspunkte · Einsetzen");
});

test("manual note names the die formula and the Change Hit Points dialog", () => {
  const { de, en } = both(metabolismManualNote(8, 5));
  assert.equal(en, "Manual healing: roll 1d8+5 yourself and record it in the Change Hit Points dialog.");
  assert.equal(de, "Heilung manuell: 1d8+5 selbst würfeln und im Dialog „Trefferpunkte ändern“ eintragen.");
});

test("manual toast restores points without a result or HP total", () => {
  const { de, en } = both(metabolismManualDetail(3, 6, 2));
  assert.equal(en, "+3 Focus Points · Roll 1d6+2 yourself and record the healing in the Change Hit Points dialog");
  assert.equal(de, "+3 Fokuspunkte · 1d6+2 selbst würfeln und die Heilung im Dialog „Trefferpunkte ändern“ eintragen");
  assert.doesNotMatch(en, /\+\d+ HP|Roll: |automatic/i);
});

test("Uncanny Metabolism waits until the campaign policy is known", () => {
  localeStore.choose("en");
  assert.equal(metabolismBlock(false), "Loading campaign settings…");
  assert.equal(metabolismBlock(true), "");
  localeStore.choose("de");
  assert.equal(metabolismBlock(false), "Kampagnen-Einstellungen werden geladen…");
});
