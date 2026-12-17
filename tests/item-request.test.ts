import { test } from "node:test";
import assert from "node:assert/strict";
import { decision, requestInput, resultLabel } from "../src/lib/itemRequest";

test("requests only include deliberately supplied data and the selected edition", () => {
  assert.deepEqual(requestInput("  Lantern ", "5e-2014", " SRD 5.1 ", "  "), {
    type: "item", title: "Lantern", text: "SRD 5.1", context: { edition: "5e-2014" },
  });
  assert.throws(() => requestInput("  ", "5e-2024", "", ""));
  assert.throws(() => requestInput("x".repeat(101), "5e-2024", "", ""));
});
test("only matched decisions close a request and each has a bilingual explanation", () => {
  for (const [status, codes] of [["erledigt", ["added", "available"]], ["abgelehnt", ["license", "source", "scope"]]] as const) {
    for (const code of codes) {
      assert.deepEqual(decision(code), {status, outcome:code});
      assert.notEqual(resultLabel(code, "de"), resultLabel(code, "en"));
    }
  }
  assert.deepEqual(decision("in_arbeit"), {status:"in_arbeit"});
  assert.throws(() => decision("constructor"));
  assert.throws(() => decision("erledigt"));
});
