import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { localeStore } from "../src/i18n/locale";

const hooks = registerHooks({
  load(url, context, next) {
    if (url.endsWith("/src/lib/firebase.ts")) {
      return { format: "module", source: "export const db = {};", shortCircuit: true };
    }
    return next(url, context);
  },
});
const { assertCampaignClasses, campaignError, CampaignError, DEFAULT_SETTINGS } = await import("../src/lib/campaigns");
hooks.deregister();

test("campaign errors keep their code across locales and never render backend messages", () => {
  const previous = localeStore.get();
  try {
    localeStore.choose("en");
    const sheet = { className: "Warlock", level: 1, abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 14 } };
    assert.throws(() => assertCampaignClasses(sheet, { ...DEFAULT_SETTINGS, allowedClasses: ["Fighter"] }), error => {
      assert.ok(error instanceof CampaignError);
      assert.equal(error.code, "class");
      assert.equal(error.message, "The Warlock class is not allowed in this campaign");
      assert.equal(campaignError(error), error.message);
      localeStore.choose("de");
      assert.equal(campaignError(error), "Klasse Hexenmeister ist in dieser Kampagne nicht erlaubt");
      assert.equal(error.code, "class");
      return true;
    });
    assert.equal(campaignError(Object.assign(new Error("SDK diagnostics"), { code: "class" })), undefined);
    assert.equal(campaignError(null), undefined);
  } finally { localeStore.choose(previous); }
});
