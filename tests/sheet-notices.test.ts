import assert from "node:assert/strict";
import test from "node:test";
import { localeStore } from "../src/i18n/locale";
import { channelCopy, damageDetail, d20Detail, readCopy, restDuration, type Copy } from "../src/i18n/sheetNotices";

function switches(value: Copy, de: string, en: string) {
  for (const language of ["de", "en", "de"] as const) {
    localeStore.choose(language);
    assert.equal(readCopy(value), language === "de" ? de : en);
  }
}

test("typed damage snapshots numbers and expression, never reinterprets opaque text", () => {
  const parts = [{ total: 7, type: "Slashing" }, { total: 3, type: "Fire" }];
  const detail = damageDetail(parts, "1d8+4+1d6", "5e-2014");
  parts[0].total = 90;
  switches(detail, "7 Hieb + 3 Feuer · 1d8+4+1d6", "7 Slashing + 3 Fire · 1d8+4+1d6");
  switches("Fire · Stärke", "Fire · Stärke", "Fire · Stärke");
});

test("d20 explanation keeps the face, exhaustion penalty and critical movement", () => {
  switches(d20Detail(20, 4, "adv", ["−2 Exhaustion"], 15),
    "d20 (20) +4 · Vorteil · −2 Erschöpfung · Bemerkenswerter Athlet: bis zu 15 ft. ohne Gelegenheitsangriffe",
    "d20 (20) +4 · Advantage · −2 Exhaustion · Remarkable Athlete: up to 15 ft. without provoking opportunity attacks");
  switches(d20Detail(2, -1, "dis", ["Disadvantage (Exhaustion 3)"]),
    "d20 (2) -1 · Nachteil (Erschöpfung 3)", "d20 (2) -1 · Disadvantage (Exhaustion 3)");
});

test("rest durations retain the original variant or custom hours", () => {
  switches(restDuration("gritty", true, 8), "7 Tage", "7 days");
  switches(restDuration("heroic", false, 1), "5 Minuten", "5 minutes");
  switches(restDuration(undefined, true, 7.5), "7,5 Stunden", "7.5 hours");
});

test("channel copy formats the existing save and damage, not a new roll", () => {
  const copy = channelCopy("Divine Spark · Fire", "2d8+2 · KON SG 15 · Bei Erfolg: 6", "5e-2024");
  switches(copy.detail, "2d8+2 · KON SG 15 · Bei Erfolg: 6", "2d8+2 · CON save DC 15 · On success: 6");
});

test("Brave cancels legacy exhaustion disadvantage without hiding a revised penalty", () => {
  switches(d20Detail(12, 3, "normal", ["Disadvantage (Exhaustion 3)"]),
    "d20 (12) +3 · Vorteil und Nachteil heben sich auf (Erschöpfung 3)",
    "d20 (12) +3 · Advantage and Disadvantage cancel (Exhaustion 3)");
  switches(d20Detail(12, 3, "normal", ["−4 Exhaustion"]),
    "d20 (12) +3 · −4 Erschöpfung", "d20 (12) +3 · −4 Exhaustion");
});
