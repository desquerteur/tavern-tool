import { test } from "node:test";
import assert from "node:assert/strict";
import { checkSource, checkTree } from "../scripts/check-locales.mjs";

test("the JSX guard detects raw copy, accessibility strings and missing pairs", () => {
  const view = code => checkSource("sample.tsx", code);
  assert.equal(view('const el = <button title="Open">Öffnen</button>').length, 2);
  assert.equal(view('const el = <input placeholder={tr("Suchen", "")}/>').length, 1);
  assert.equal(view('const el = <p>{flag ? "Lädt…" : user.name}</p>').length, 1);
  assert.equal(view('const el = <input aria-label="Suche"/>').length, 1);
  assert.deepEqual(view('const el = <p title={tr("Name","Name")}>{user.name}</p>'), []);
});
test("every page and component has bilingual UI copy", () => assert.deepEqual(checkTree(), []));
