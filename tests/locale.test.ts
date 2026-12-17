import test from "node:test";
import assert from "node:assert/strict";
import { browserLocale, createLocaleStore, formatLocale, tr } from "../src/i18n/locale";

test("language negotiation uses the first supported preference, not the region", () => {
  assert.equal(browserLocale(["fr", "EN-gb", "de"]), "en");
  assert.equal(browserLocale(["de-AT", "en"]), "de");
  assert.equal(browserLocale(["de_CH"]), "de");
  assert.equal(browserLocale(["den", "es"]), "en");
  assert.equal(browserLocale([]), "de");
  assert.equal(formatLocale("en"), "en-US");
  assert.equal(formatLocale("de"), "de-AT");
  assert.equal(tr("Hallo", "Hello", "en"), "Hello");
});

test("guest and account preferences are independent and survive a new tab", () => {
  const values = new Map<string, string>();
  const storage = { getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); } };
  const store = createLocaleStore(storage, "en");
  const seen: string[] = [];
  const stop = store.subscribe(() => seen.push(store.get()));
  store.choose("de");
  store.identify("one");
  assert.equal(store.get(), "de");
  store.choose("en");
  store.identify("two");
  assert.equal(store.get(), "de");
  store.identify("one");
  assert.equal(store.get(), "en");
  stop();
  store.identify(null);
  assert.equal(store.get(), "de");
  assert.deepEqual(seen, ["de", "en", "de", "en"]);
  const again = createLocaleStore(storage, "de");
  again.identify("one");
  assert.equal(again.get(), "en");
  again.identify("two");
  assert.equal(again.get(), "de");
});

test("blocked and invalid storage cannot break the app or leak a selection across accounts", () => {
  const store = createLocaleStore({ getItem() { throw Error(); }, setItem() { throw Error(); } }, "de");
  store.identify("one");
  store.choose("en");
  store.identify(null);
  assert.equal(store.get(), "de");
  store.identify("one");
  assert.equal(store.get(), "en");
  assert.equal(createLocaleStore({ getItem: () => "xx", setItem() {} }, "en").get(), "en");
});
