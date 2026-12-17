import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { localeStore } from "../src/i18n/locale.ts";
import type { CoinNote } from "../src/lib/coins.ts";

const hooks = registerHooks({
  load(url, context, next) {
    if (url === new URL("../src/lib/firebase.ts", import.meta.url).href) {
      return { format: "module", source: "export const db = {};", shortCircuit: true };
    }
    return next(url, context);
  },
});
const { applyDelta, coinNoteText, ZERO } = await import("../src/lib/coins.ts");
hooks.deregister();

function entry(note: CoinNote) {
  const result = applyDelta(ZERO, [], { gp: 1 }, note);
  assert.ok(result.coinLog);
  return result.coinLog[0];
}

test("saved loot, gift and refund labels follow the reader, never the writer", () => {
  const previous = localeStore.get();
  try {
    localeStore.choose("de");
    const custom = "A".repeat(80);
    const log = [
      entry({ kind: "loot" }), entry({ kind: "remainder", text: " " }),
      entry({ kind: "remainder", text: custom }), entry({ kind: "dm" }),
      entry({ kind: "to", text: "Beute" }), entry({ kind: "refund", text: "Loot" }),
    ];
    assert.ok(!("note" in log[0]) && !("note" in log[1]));
    const saved = JSON.stringify(log);
    localeStore.choose("en");
    assert.deepEqual(log.map(coinNoteText), ["Loot", "Loot (remainder)", custom + " (remainder)", "from the DM", "to Beute", "Refund (Loot)"]);
    localeStore.choose("de");
    assert.deepEqual(log.map(coinNoteText), ["Beute", "Beute (Rest)", custom + " (Rest)", "vom DM", "an Beute", "Rückbuchung (Loot)"]);
    assert.equal(JSON.stringify(log), saved);
    for (const note of ["Beute", "Loot", "Loot (remainder)", "Beute (Rest)", "vom DM", "Refund (Loot)", "loot"]) {
      const literal = entry(note);
      assert.ok(!("noteKind" in literal));
      for (const locale of ["en", "de"] as const) {
        localeStore.choose(locale);
        assert.equal(coinNoteText(literal), note);
      }
    }
  } finally { localeStore.choose(previous); }
});
