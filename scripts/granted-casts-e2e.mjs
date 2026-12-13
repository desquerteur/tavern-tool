// Signed-in demo-tavern only. Pass the screenshot directory as argv[2].
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const smite = { spell: "Divine Smite", feature: "Paladin’s Smite", max: 1 };
const steed = { spell: "Find Steed", feature: "Faithful Steed", max: 1 };
const mark = { spell: "Hunter's Mark", feature: "Favored Enemy", max: 2 };
const source = page => page.getByLabel("Zauberklasse");
const row = (page, grant) => page.locator(".sh-spell").filter({ hasText: grant.spell });
const tracker = (page, grant) => page.locator(".sh-use").filter({ hasText: grant.feature });
const counts = map => Object.fromEntries(Object.entries(map?.mapValue.fields ?? {}).map(([k, v]) => [k, Number(v.integerValue)]));

async function seed(owner, id, { mixed = false, legacy = false, ranger = false } = {}) {
  const path = "users/" + owner.localId + "/characters/" + id;
  // Only historical/progressed fixture creation uses the local emulator's admin identity.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, level: mixed ? 6 : 5, ruleset: legacy ? "5e-2014" : "5e-2024",
    species: "Elf", background: "Soldier", className: ranger ? "Ranger" : "Paladin",
    abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 14, cha: 16 },
    maxHp: 45, currentHp: 32, tempHp: 0, ac: 14, speed: 30, skillProficiencies: [],
    savingThrows: ranger ? ["str", "dex"] : ["wis", "cha"], equipment: [], notes: "",
    features: ["Spellcasting"], spells: ranger ? ["Alarm", mark.spell] : ["Bless", steed.spell],
    concentration: ranger ? "Fog Cloud" : "Bless", usesUsed: { custom: 2 },
    slotsUsed: mixed || legacy ? { 1: 1 } : { 1: 4, 2: 2 },
    ...(mixed && { progression: {
      order: ["Paladin", "Ranger"], levels: { Paladin: 5, Ranger: 1 }, last: "Ranger",
      secondary: { Ranger: { features: ["Favored Enemy"], spells: ["Alarm", "Goodberry"] } },
    } }),
  });
  return { path, owner, initial, id };
}

async function persisted(sheet, casts, used, slots, concentration) {
  const expected = { casts, used: { custom: 2, ...used }, slots, concentration };
  for (let i = 0; ; i++) {
    const saved = await request(sheet.path, sheet.owner);
    const actual = { casts: counts(saved.spellCasts), used: counts(saved.usesUsed),
      slots: counts(saved.slotsUsed), concentration: saved.concentration?.stringValue };
    if (i < 50 && !isDeepStrictEqual(actual.casts, casts)) {
      await delay(100);
      continue;
    }
    assert.deepEqual(actual, expected, sheet.id);
    for (const key of ["progression", "spells", "features"]) assert.deepEqual(saved[key], sheet.initial[key]);
    return;
  }
}

async function open(page, sheet) {
  await page.goto(base + "/sheet/" + sheet.id + "?tab=spells");
  await page.getByRole("heading", { name: sheet.id, exact: true }).waitFor();
}

async function spellRow(page, grant, left) {
  const spell = row(page, grant);
  await spell.getByText(grant.feature + " · " + (left ? left + "× ohne Slot" : "verbraucht"), { exact: true }).waitFor();
  assert.equal(await spell.count(), 1);
  assert.equal(await spell.getByText("UP", { exact: true }).count(), 1);
  return b(spell, "Cast");
}

async function shortcut(page, grant, left) {
  const use = tracker(page, grant);
  await use.getByText(left + "/" + grant.max + " übrig", { exact: true }).waitFor();
  assert.equal(await use.locator(".sh-box, input").count(), 0);
  assert.equal(await b(use, "Nutzen").count(), 0);
  const button = b(use, "Zum Zauber");
  if (left) await use.locator("button:enabled").waitFor();
  assert.equal(await button.isDisabled(), !left);
  return button;
}

async function picker(page, grant, left, fromTracker = false) {
  const action = await (fromTracker ? shortcut : spellRow)(page, grant, left);
  await action.click();
  const dialog = page.getByRole("dialog", { name: grant.spell + " wirken", exact: true });
  await dialog.waitFor();
  const free = b(dialog, grant.feature + " einsetzen");
  if (left) {
    await free.getByText("Ohne Slot · " + left + "/" + grant.max + " übrig · Lange Rast", { exact: true }).waitFor();
    assert(await free.isEnabled());
  } else assert.equal(await dialog.locator(".sh-patron").count(), 0);
  return { dialog, free, paid: dialog.getByRole("button", { name: /^Grad / }) };
}

async function mixedGrants(page, sheet) {
  await open(page, sheet);
  const paid = await picker(page, smite, 1);
  await paid.dialog.getByRole("button", { name: /^Grad 1/ }).click();
  const casts = { [smite.spell]: 1 };
  const used = {};
  const slots = { 1: 2 };
  await persisted(sheet, casts, used, slots, "Bless");
  await (await picker(page, smite, 1, true)).free.click();
  casts[smite.spell]++;
  used["Paladins Smite"] = 1;
  await persisted(sheet, casts, used, slots, "Bless");
  await shortcut(page, smite, 0);
  const spent = await picker(page, smite, 0);
  assert(await spent.paid.first().isEnabled());
  await b(spent.dialog, "Schließen").click();

  // A tracker shortcut switches the active class; Ranger 1 gets two uses, not the level-6 budget.
  const first = await picker(page, mark, 2, true);
  assert.equal(await source(page).inputValue(), "Ranger");
  await shot(page, "favored-enemy", first.dialog);
  await first.free.click();
  casts[mark.spell] = used[mark.feature] = 1;
  await persisted(sheet, casts, used, slots, mark.spell);
  await page.reload();
  await source(page).selectOption("Ranger");
  await shortcut(page, mark, 1);
  await (await picker(page, mark, 1)).free.click();
  casts[mark.spell] = used[mark.feature] = 2;
  await persisted(sheet, casts, used, slots, mark.spell);
  await shortcut(page, mark, 0);
  await spellRow(page, mark, 0);
  await (await picker(page, steed, 1, true)).free.click();
  casts[steed.spell] = used[steed.feature] = 1;
  await persisted(sheet, casts, used, slots, mark.spell);
  await spellRow(page, steed, 0);
  await b(page, "☾ Kurze Rast").click();
  const rest = page.getByRole("dialog", { name: "Kurze Rast", exact: true });
  await b(rest, "Rast beenden").click();
  await rest.waitFor({ state: "hidden" });
  await persisted(sheet, casts, used, slots, mark.spell);
  await b(page, "☀ Lange Rast").click();
  await persisted(sheet, {}, {}, {}, "");
  await page.reload();
  for (const grant of [smite, steed, mark]) await shortcut(page, grant, grant.max);
  await shot(page, "grants-recharged", tracker(page, steed));
}

async function lastUse(page, sheet) {
  const other = await browser.newPage({
    serviceWorkers: "block", storageState: await page.context().storageState({ indexedDB: true }),
  });
  await other.context().route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  other.on("pageerror", e => errors.push(e.message));
  await Promise.all([open(page, sheet), open(other, sheet)]);
  const ready = await picker(page, smite, 1);
  assert.equal(await ready.paid.count(), 2);
  assert.equal(await ready.dialog.locator(".sh-slotpick button:disabled").count(), 2);
  await shot(page, "smite-no-slots", ready.dialog);
  const stale = await picker(other, smite, 1);
  // Pause one real transaction after its read. The other tab spends the last use first.
  const commit = /^http:\/\/127\.0\.0\.1:8089\/.*\/documents:commit/;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await other.route(commit, async route => { await gate; await route.continue(); }, { times: 1 });
  try {
    await Promise.all([other.waitForRequest(commit, { timeout: 10000 }), stale.free.click()]);
    await ready.free.click();
    await ready.dialog.waitFor({ state: "hidden" });
  } finally {
    release();
  }
  await stale.dialog.getByRole("alert").filter({ hasText: /geändert|verbraucht/ }).waitFor();
  await other.close();
  await persisted(sheet, { [smite.spell]: 1 }, { "Paladins Smite": 1 }, { 1: 4, 2: 2 }, "Bless");
  await page.reload();
  assert(await (await spellRow(page, smite, 0)).isDisabled());
  const remaining = await picker(page, steed, 1);
  assert(await remaining.paid.first().isDisabled());
  await remaining.free.click();
  await persisted(sheet, { [smite.spell]: 1, [steed.spell]: 1 },
    { "Paladins Smite": 1, [steed.feature]: 1 }, { 1: 4, 2: 2 }, "Bless");
  await page.reload();
  assert(await (await spellRow(page, steed, 0)).isDisabled());
}

try {
  const [desktop, owner] = await account("grants", 1440);
  await mixedGrants(desktop, await seed(owner, "paladin-ranger", { mixed: true }));
  for (const grant of [mark, steed]) {
    const legacy = await seed(owner, "legacy-" + (grant === mark ? "ranger" : "paladin"), { legacy: true, ranger: grant === mark });
    await open(desktop, legacy);
    const spell = row(desktop, grant);
    await spell.waitFor();
    assert.doesNotMatch(await spell.innerText(), /ohne Slot|verbraucht/);
    assert.equal(await row(desktop, smite).count(), 0);
    for (const feature of [mark, steed, smite]) assert.equal(await tracker(desktop, feature).count(), 0);
    if (grant === mark) {
      await b(spell, "Cast").click();
      const dialog = desktop.getByRole("dialog", { name: grant.spell + " wirken" });
      await dialog.waitFor();
      assert.equal(await dialog.locator(".sh-patron").count(), 0);
      await b(dialog, "Schließen").click();
    }
  }
  const [mobile, primary] = await account("grants-primary", 390);
  await lastUse(mobile, await seed(primary, "paladin-no-slots"));
  assert.deepEqual(errors, []);
  console.log("Granted casts passed: both Paladin grants, Ranger 1, paid/empty slots, concentration, rests, last-use conflict and legacy.");
} finally {
  await browser.close();
}
