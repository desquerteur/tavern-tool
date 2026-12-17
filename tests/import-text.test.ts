import assert from "node:assert/strict";
import test from "node:test";
import { localeStore } from "../src/i18n/locale";
import { entryText, type GeneratedLabel } from "../src/i18n/importText";

test("import only translates section labels inserted by the importer", () => {
  const prologue = "— Actions —\n\nMy notes: Level 1\n\n";
  const entriesText = prologue + "— Actions —\n\nLevel up.";
  const generatedLabels: GeneratedLabel[] = [[prologue.length + 2, "Actions"]];
  localeStore.choose("de");
  assert.equal(entryText({ entriesText }), entriesText);
  assert.equal(entryText({ entriesText, generatedLabels }), prologue + "— Aktionen —\n\nLevel up.");
  localeStore.choose("en");
  assert.equal(entryText({ entriesText, generatedLabels }), entriesText);
});
