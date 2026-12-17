// No browser-owned prompts:
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

test("the app does not open blocking browser prompts", () => {
  for (const path of readdirSync("src", { recursive: true, encoding: "utf8" })) {
    if (!/\.tsx?$/.test(path)) continue;
    const source = readFileSync(join("src", path), "utf8");
    assert.doesNotMatch(source, /\b(?:confirm|alert|prompt)\s*\(/, path);
  }
});
