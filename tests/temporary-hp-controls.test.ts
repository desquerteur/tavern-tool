import assert from "node:assert/strict";
import test from "node:test";
import { localeStore } from "../src/i18n/locale";
import { readCopy, type Copy } from "../src/i18n/sheetNotices";
import {
  isStalePolicy, offerManualNote, rushManualDetail, staleReplacementDetail, tempHpActionLabel, tempHpManualNote,
  tirelessFormula, tirelessManualDetail,
} from "../src/pages/temporaryHpControls";

function both(value: Copy) {
  localeStore.choose("de");
  const de = readCopy(value);
  localeStore.choose("en");
  const en = readCopy(value);
  return { de, en };
}

test("auto mode keeps the old accessible names, manual mode names the spend", () => {
  localeStore.choose("en");
  assert.equal(tempHpActionLabel("rush", true), "Use Adrenaline Rush");
  assert.equal(tempHpActionLabel("tireless", true), "Use Tireless");
  assert.equal(tempHpActionLabel("rush", false), "Spend Adrenaline Rush use");
  assert.equal(tempHpActionLabel("tireless", false), "Spend Tireless use");
  localeStore.choose("de");
  assert.equal(tempHpActionLabel("rush", true), "Adrenalinrausch einsetzen");
  assert.equal(tempHpActionLabel("tireless", true), "Unermüdlichkeit einsetzen");
  assert.equal(tempHpActionLabel("rush", false), "Nutzung von Adrenalinrausch verbrauchen");
  assert.equal(tempHpActionLabel("tireless", false), "Nutzung von Unermüdlichkeit verbrauchen");
});

test("Tireless formula uses the signed Wisdom modifier", () => {
  assert.equal(tirelessFormula(3), "1d8+3");
  assert.equal(tirelessFormula(0), "1d8+0");
  assert.equal(tirelessFormula(-1), "1d8-1");
});

test("manual Adrenaline Rush keeps the Dash and points at the Change Hit Points dialog without applying HP", () => {
  const { de, en } = both(rushManualDetail({ dash: 30, amount: 3 }));
  assert.equal(en, "Dash · +30 ft · 1 use expended · Record 3 temporary HP yourself in the Change Hit Points dialog (they don’t stack)");
  assert.equal(de, "Spurt · +30 ft · 1 Nutzung verbraucht · 3 temporäre TP selbst im Dialog „Trefferpunkte ändern“ eintragen (nicht kumulativ)");
});

test("manual Tireless names the dice and minimum, without a rolled result", () => {
  const { de, en } = both(tirelessManualDetail(2));
  assert.equal(en, "1 use expended · Roll 1d8+2 yourself (minimum 1) and record the temporary HP in the Change Hit Points dialog (they don’t stack)");
  assert.equal(de, "1 Nutzung verbraucht · 1d8+2 selbst würfeln (mindestens 1) und die temporären TP im Dialog „Trefferpunkte ändern“ eintragen (nicht kumulativ)");
  assert.doesNotMatch(en, /Roll: |Gained/);
});

test("row notes explain the manual path and never promise automatic temporary HP", () => {
  const rush = both(tempHpManualNote("rush", "3"));
  const tired = both(tempHpManualNote("tireless", "1d8+2"));
  assert.equal(rush.en, "Manual temporary HP: record 3 temporary HP yourself in the Change Hit Points dialog.");
  assert.equal(rush.de, "Temporäre TP manuell: 3 temporäre TP selbst im Dialog „Trefferpunkte ändern“ eintragen.");
  assert.equal(tired.en, "Manual temporary HP: roll 1d8+2 yourself (minimum 1) and record it in the Change Hit Points dialog.");
  assert.equal(tired.de, "Temporäre TP manuell: 1d8+2 selbst würfeln (mindestens 1) und im Dialog „Trefferpunkte ändern“ eintragen.");
  for (const text of [rush, tired]) assert.doesNotMatch(text.en, /automatic/i);
});

test("a stale Tireless replacement reports that nothing was refunded", () => {
  assert.deepEqual(both(staleReplacementDetail()), {
    de: "Temporäre TP nicht ersetzt · Die Nutzung bleibt verbraucht",
    en: "Temporary HP not replaced · The use stays expended",
  });
});

test("an open Tireless replacement offer after a switch to manual keeps the use spent and points at the dialog", () => {
  assert.deepEqual(both(offerManualNote(6)), {
    de: "Temporäre TP werden jetzt manuell eingetragen. Die Nutzung bleibt verbraucht. Willst du 6 temporäre TP statt der bisherigen, trage sie selbst im Dialog „Trefferpunkte ändern“ ein.",
    en: "Temporary HP are now recorded manually. The use stays expended. To take 6 temporary HP instead of your current ones, record them yourself in the Change Hit Points dialog.",
  });
});

test("only errors flagged stale count as a changed campaign policy", () => {
  assert.equal(isStalePolicy(Object.assign(new Error("x"), { stale: true })), true);
  assert.equal(isStalePolicy(Object.assign(new Error("x"), { stale: "yes" })), false);
  assert.equal(isStalePolicy(new Error("x")), false);
  assert.equal(isStalePolicy(undefined), false);
  assert.equal(isStalePolicy(null), false);
});
