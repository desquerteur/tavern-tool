import { execFileSync } from "node:child_process";
import test from "node:test";

test("divine preparation rules follow both SRD spell lists and grant tables", () => {
  execFileSync(process.execPath, ["--import", "./tests/ts-hooks.mjs", "scripts/gen-divine-rules.mjs", "--check"]);
});
