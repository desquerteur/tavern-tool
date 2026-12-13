// Signed-in demo-tavern only. Pass the screenshot directory as argv[2].
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const familiar = "Find Familiar";
const healing = "Healing Word";
const action = page => b(page.locator(".sh-use"), "Wild Companion");
const spell = (page, name) => page.locator(".sh-spell").filter({ hasText: name });
const counts = map => Object.fromEntries(Object.entries(map?.mapValue.fields ?? {}).map(([k, v]) => [k, Number(v.integerValue)]));

async function seed(owner, id, { mixed = false, legacy = false, level = 2 } = {}) {
  const path = "users/" + owner.localId + "/characters/" + id;
  const druid = { features: ["Spellcasting"], spells: ["Guidance", healing, "Fog Cloud"] };
  // Only fixture creation uses the local emulator's admin identity.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, level: level + Number(mixed), ruleset: legacy ? "5e-2014" : "5e-2024",
    species: "Elf", background: "Soldier", equipment: [], notes: "",
    abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 16, cha: 16 },
    maxHp: 17, currentHp: 14, tempHp: 0, ac: 14, speed: 30, skillProficiencies: [],
    concentration: "Fog Cloud", usesUsed: { custom: 2 }, slotsUsed: { 1: 1 },
    ...(mixed ? {
      className: "Warlock", savingThrows: ["wis", "cha"], features: ["Pact Magic"], spells: ["Eldritch Blast", "Hex"],
      progression: {
        order: ["Warlock", "Druid"], levels: { Warlock: 1, Druid: level }, last: "Druid",
        secondary: { Druid: druid },
      },
    } : { ...druid, className: "Druid", savingThrows: ["int", "wis"] }),
  });
  return { path, owner, initial, id };
}

async function persisted(sheet, casts, shape, slots) {
  const expected = { casts, uses: { custom: 2, ...(shape !== undefined && { "Wild Shape": shape }) }, slots,
    concentration: casts[familiar] ? "Fog Cloud" : "" };
  for (let i = 0; ; i++) {
    const saved = await request(sheet.path, sheet.owner);
    const actual = { casts: counts(saved.spellCasts), uses: counts(saved.usesUsed),
      slots: counts(saved.slotsUsed), concentration: saved.concentration?.stringValue };
    if (i < 50 && !isDeepStrictEqual(actual, expected)) {
      await delay(100);
      continue;
    }
    assert.deepEqual(actual, expected, sheet.id);
    for (const key of ["spells", "preparedSpells", "features", "progression"]) assert.deepEqual(saved[key], sheet.initial[key]);
    return;
  }
}

async function open(page, sheet, tab = "spells") {
  await page.goto(base + "/sheet/" + sheet.id + "?tab=" + tab);
  await page.getByRole("heading", { name: sheet.id, exact: true }).waitFor();
}

async function picker(page, left) {
  await action(page).click();
  const dialog = page.getByRole("dialog", { name: "Wild Companion", exact: true });
  await dialog.waitFor();
  const text = await dialog.innerText();
  for (const term of [familiar, "Magic Action", "ohne Material", "Fey", "Lange Rast"]) assert(text.includes(term), term);
  assert.doesNotMatch(text, /Ritual/i);
  const shape = b(dialog, "Wild Shape einsetzen");
  await shape.getByText(left + "/2 übrig", { exact: false }).waitFor();
  assert.equal(await shape.isDisabled(), !left);
  return { dialog, shape, ordinary: dialog.getByRole("button", { name: /^Grad 1/ }),
    pact: dialog.getByRole("button", { name: /^Pact · Grad 1/ }) };
}

async function shortRest(page) {
  await b(page, "☾ Kurze Rast").click();
  const dialog = page.getByRole("dialog", { name: "Kurze Rast", exact: true });
  await b(dialog, "Rast beenden").click();
  await dialog.waitFor({ state: "hidden" });
}

async function primary(page, sheet) {
  await open(page, sheet);
  const heal = b(spell(page, healing), "Cast");
  await heal.waitFor();
  assert.equal(await spell(page, familiar).count(), 0);
  const first = await picker(page, 2);
  assert.equal(await first.pact.count(), 0);
  await shot(page, "companion-costs", first.dialog);
  await first.ordinary.click();
  await persisted(sheet, { [familiar]: 1 }, undefined, { 1: 2 });
  await (await picker(page, 2)).shape.click();
  await persisted(sheet, { [familiar]: 2 }, 1, { 1: 2 });

  // One available grade: Healing Word pays immediately, preserving the companion's counters.
  await heal.click();
  const casts = { [familiar]: 2, [healing]: 1 };
  await persisted(sheet, casts, 1, { 1: 3 });
  const last = await picker(page, 1);
  assert(await last.ordinary.isDisabled());
  await last.shape.click();
  casts[familiar]++;
  await persisted(sheet, casts, 2, { 1: 3 });
  await page.reload();
  await action(page).waitFor();
  assert(await action(page).isDisabled());
  assert.equal(await spell(page, familiar).count(), 0);
  await shortRest(page);
  await persisted(sheet, casts, 1, { 1: 3 });
  const partial = await picker(page, 1);
  assert(await partial.ordinary.isDisabled());
  await b(partial.dialog, "Schließen").click();
  await b(page, "☀ Lange Rast").click();
  await persisted(sheet, {}, undefined, {});
  await page.reload();
  const full = await picker(page, 2);
  await full.ordinary.getByText("3/3 frei", { exact: true }).waitFor();
  await b(full.dialog, "Schließen").click();
}

async function secondary(page, sheet) {
  await open(page, sheet, "actions");
  const mixed = await picker(page, 2);
  assert(await mixed.ordinary.isEnabled());
  await shot(page, "companion-pact", mixed.dialog);
  await mixed.pact.click();
  await persisted(sheet, { [familiar]: 1 }, undefined, { 1: 1, pact: 1 });
  const spent = await picker(page, 2);
  assert(await spent.pact.isDisabled());
  await spent.shape.click();
  await persisted(sheet, { [familiar]: 2 }, 1, { 1: 1, pact: 1 });
  await shortRest(page);
  await persisted(sheet, { [familiar]: 2 }, 0, { 1: 1, pact: 0 });
  await page.reload();
  const restored = await picker(page, 2);
  assert(await restored.pact.isEnabled());
  await b(restored.dialog, "Schließen").click();
  await page.getByRole("tab", { name: "Zauber", exact: true }).click();
  for (const [source, known] of [["Warlock", "Hex"], ["Druid", healing]]) {
    await page.getByLabel("Zauberklasse").selectOption(source);
    await spell(page, known).waitFor();
    assert.equal(await spell(page, familiar).count(), 0);
  }
}

try {
  const [desktop, owner] = await account("companion", 1440);
  await primary(desktop, await seed(owner, "druid-two"));
  for (const [id, options] of [["legacy-druid", { legacy: true }], ["druid-one", { level: 1 }],
    ["warlock-druid-one", { mixed: true, level: 1 }]]) {
    await open(desktop, await seed(owner, id, options));
    await spell(desktop, options.mixed ? "Hex" : healing).waitFor();
    assert.equal(await action(desktop).count(), 0);
    assert.equal(await spell(desktop, familiar).count(), 0);
  }
  const [mobile, other] = await account("companion-mixed", 390);
  await secondary(mobile, await seed(other, "warlock-druid", { mixed: true }));
  assert.deepEqual(errors, []);
  console.log("Wild Companion passed: Wild Shape, ordinary and Pact payments, Healing Word, exhaustion, rests, no spell gains and exclusions.");
} finally {
  await browser.close();
}
