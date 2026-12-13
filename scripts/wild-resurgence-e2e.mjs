// Signed-in demo-tavern only. Pass the screenshot directory as argv[2].
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const healing = "Healing Word";
const action = page => b(page.locator(".sh-use"), "Wild Resurgence");
const counts = map => Object.fromEntries(Object.entries(map?.mapValue.fields ?? {}).map(([k, v]) => [k, Number(v.integerValue)]));

async function open(page, owner, id, { mixed = false, legacy = false, level = 5 } = {}) {
  const path = "users/" + owner.localId + "/characters/" + id;
  const druid = { features: ["Spellcasting"], spells: ["Guidance", healing, "Fog Cloud"] };
  // Only the emulator fixture uses admin access. Verify writes as the signed-in player.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, level: level + Number(mixed), ruleset: legacy ? "5e-2014" : "5e-2024",
    species: "Elf", background: "Soldier", equipment: [], notes: "",
    abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 16, cha: 16 },
    maxHp: 38, currentHp: 35, tempHp: 0, ac: 14, speed: 30, skillProficiencies: [],
    concentration: "Fog Cloud", usesUsed: { custom: 2, "Wild Shape": mixed ? 2 : 1 },
    slotsUsed: mixed ? {} : { 1: 4 },
    ...(mixed ? {
      className: "Warlock", savingThrows: ["wis", "cha"], features: ["Pact Magic"], spells: ["Eldritch Blast", "Hex"],
      progression: {
        order: ["Warlock", "Druid"], levels: { Warlock: 1, Druid: level }, last: "Druid",
        secondary: { Druid: druid },
      },
    } : { ...druid, className: "Druid", savingThrows: ["int", "wis"] }),
  });
  await page.goto(base + "/sheet/" + id + "?tab=" + (mixed ? "actions" : "spells"));
  await page.getByRole("heading", { name: id, exact: true }).waitFor();
  await b(page.locator(".sh-use"), "Wild Shape 1 verbraucht").waitFor();
  return { path, owner, initial, id };
}

async function persisted(sheet, spent, slots, casts = {}) {
  const expected = { uses: { custom: 2, ...(spent !== undefined && { "Wild Shape": spent }) },
    slots, casts, concentration: spent === undefined ? "" : "Fog Cloud" };
  for (let i = 0; ; i++) {
    const saved = await request(sheet.path, sheet.owner);
    const actual = { uses: counts(saved.usesUsed), slots: counts(saved.slotsUsed),
      casts: counts(saved.spellCasts), concentration: saved.concentration?.stringValue };
    if (i < 50 && !isDeepStrictEqual(actual, expected)) {
      await delay(100);
      continue;
    }
    assert.deepEqual(actual, expected, sheet.id);
    for (const key of ["spells", "preparedSpells", "features", "progression"]) assert.deepEqual(saved[key], sheet.initial[key]);
    return;
  }
}

async function picker(page, remaining, canGain) {
  await action(page).click();
  const dialog = page.getByRole("dialog", { name: "Wild Resurgence", exact: true });
  await dialog.getByText(remaining + "/2 übrig", { exact: true }).waitFor();
  const gain = b(dialog, "Grad-1-Slot erhalten");
  assert.equal(await gain.isEnabled(), canGain);
  const first = b(dialog, "Grad 1 einsetzen");
  const second = b(dialog, "Grad 2 einsetzen");
  const pact = b(dialog, "Pact · Grad 1 einsetzen");
  if (remaining) {
    for (const button of [first, second, ...(await pact.count() ? [pact] : [])]) assert(await button.isDisabled());
  }
  return { dialog, gain, first, second, pact };
}

async function shortRest(page) {
  await b(page, "☾ Kurze Rast").click();
  const dialog = page.getByRole("dialog", { name: "Kurze Rast", exact: true });
  await b(dialog, "Rast beenden").click();
  await dialog.waitFor({ state: "hidden" });
}

async function primary(page, sheet) {
  const before = await picker(page, 1, true);
  assert.equal(await before.pact.count(), 0);
  await before.first.getByText("0/4 frei", { exact: true }).waitFor();
  await before.gain.click();
  await persisted(sheet, 2, { 1: 4, wildResurgence: 1 });

  // The fifth slot must be a real payment option, not a refunded spent slot.
  await page.reload();
  await b(page, "Slot Grad 1 5 frei").waitFor();
  await b(page.locator(".sh-spell").filter({ hasText: healing }), "Cast").click();
  const cast = page.getByRole("dialog", { name: healing + " wirken", exact: true });
  const grade = cast.getByRole("button", { name: /^Grad 1/ });
  await grade.getByText("1/5 frei", { exact: true }).waitFor();
  await grade.click();
  const casts = { [healing]: 1 };
  await persisted(sheet, 2, { 1: 5, wildResurgence: 1 }, casts);
  await b(page, "Slot Grad 1 5 verbraucht").waitFor();
  const empty = await picker(page, 0, false);
  assert(await empty.first.isDisabled());
  assert(await empty.second.isEnabled());
  await shot(page, "resurgence-exhausted", empty.dialog);
  await empty.second.click();
  const used = { 1: 5, 2: 1, wildResurgence: 1 };
  await persisted(sheet, 1, used, casts);
  await shortRest(page);
  await persisted(sheet, 0, used, casts);
  await page.reload();
  const blocked = await picker(page, 2, false);
  await blocked.first.getByText("0/5 frei", { exact: true }).waitFor();
  await b(blocked.dialog, "Schließen").click();

  await b(page, "☀ Lange Rast").click();
  await persisted(sheet, undefined, {});
  await page.reload();
  const reset = await picker(page, 2, true);
  await reset.first.getByText("4/4 frei", { exact: true }).waitFor();
  await b(reset.dialog, "Schließen").click();
  assert.equal(await page.getByRole("button", { name: /^Slot Grad 1 / }).count(), 4);
}

async function secondary(page, sheet) {
  const empty = await picker(page, 0, false);
  assert(await empty.first.isEnabled());
  assert(await empty.pact.isEnabled());
  await shot(page, "resurgence-pact", empty.dialog);
  await empty.pact.click();
  await persisted(sheet, 1, { pact: 1 });

  // Grant at full ordinary capacity, then pay from that pool while Pact is empty.
  await (await picker(page, 1, true)).gain.click();
  await persisted(sheet, 2, { pact: 1, wildResurgence: 1 });
  const full = await picker(page, 0, false);
  await full.first.getByText("5/5 frei", { exact: true }).waitFor();
  assert(await full.pact.isDisabled());
  await full.first.click();
  await persisted(sheet, 1, { 1: 1, pact: 1, wildResurgence: 1 });
  await shortRest(page);
  await persisted(sheet, 0, { 1: 1, pact: 0, wildResurgence: 1 });
  const restored = await picker(page, 2, false);
  await restored.pact.getByText("1/1 frei", { exact: true }).waitFor();
  await restored.first.getByText("4/5 frei", { exact: true }).waitFor();
  await b(restored.dialog, "Schließen").click();
}

try {
  const [desktop, owner] = await account("resurgence", 1440);
  await primary(desktop, await open(desktop, owner, "druid-five"));
  for (const [id, options] of [["legacy-druid", { legacy: true }], ["druid-four", { level: 4 }],
    ["warlock-druid-four", { mixed: true, level: 4 }]]) {
    await open(desktop, owner, id, options);
    assert.equal(await action(desktop).count(), 0, id);
  }
  const [mobile, other] = await account("resurgence-mixed", 390);
  await secondary(mobile, await open(mobile, other, "warlock-druid-five", { mixed: true }));
  assert.deepEqual(errors, []);
  console.log("Wild Resurgence passed: eligibility, fifth slot casting, ordinary and Pact exchanges without casts, both rests.");
} finally {
  await browser.close();
}
