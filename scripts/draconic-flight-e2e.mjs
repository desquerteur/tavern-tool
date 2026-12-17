// Signed-in demo-tavern only. Run: node scripts/draconic-flight-e2e.mjs ../shots/draconic-flight
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const key = "Draconic Flight";
const active = key + ":active";
const breath = "Breath Weapon";
const custom = { custom: 2 };
const flying = { ...custom, [key]: 1, [active]: 1 };
const spent = { ...flying, [active]: 0 };
const start = ({ page, de }) => b(page, de ? "Drakonischer Flug" : key);
const end = ({ page, de }) => b(page, de ? "Drakonischen Flug beenden" : "End Draconic Flight");
const speed = page => page.locator("[data-flight-speed]");
const dialog = (page, name) => page.getByRole("dialog", { name, exact: true });

async function seed(session, id, overrides = {}) {
  const { page, owner, de } = session;
  const path = "users/" + owner.localId + "/characters/" + id;
  // Privileged setup only. Read back all actual changes as the player.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, species: "Dragonborn", ruleset: "5e-2024",
    background: "Sage", className: "Warlock", level: 5, savingThrows: ["wis", "cha"],
    abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 10, cha: 16 },
    features: ["Pact Magic", "Breath Weapon (Dragonborn)", "Draconic Ancestry: Red (Dragonborn)"],
    equipment: [], skillProficiencies: [], spells: [], notes: "Keep", usesUsed: custom,
    maxHp: 38, currentHp: 8, tempHp: 2, exhaustion: 1, speed: 30, ac: 12,
    ...overrides,
  });
  await page.goto(base + "/sheet/" + id + "?tab=actions");
  await page.getByText(de ? "Aktionen im Kampf" : "Actions in combat", { exact: true }).waitFor();
  return { ...session, initial, path };
}

async function check({ path, owner, initial }, expected, hp = 8, fatigue = Number(initial.exhaustion.integerValue)) {
  // Extras can update optimistically; wait for its write before testing the reverse transition.
  let saved;
  for (let i = 0; i < 50; i++) {
    saved = await request(path, owner);
    if (Number(saved.exhaustion?.integerValue ?? 0) === fatigue) break;
    await delay(100);
  }
  assert.equal(Number(saved.exhaustion?.integerValue ?? 0), fatigue);
  assert.equal(Number(saved.currentHp.integerValue), hp);
  assert.deepEqual(Object.fromEntries(Object.entries(saved.usesUsed.mapValue.fields)
    .map(([k, v]) => [k, Number(v.integerValue)])), expected, path);
  for (const field of ["species", "level", "ruleset", "speed", "features", "abilities", "progression", "notes", "maxHp"]) {
    assert.deepEqual(saved[field], initial[field], path + ": " + field);
  }
}

async function airborne(sheet, feet = 25) {
  const { page, de } = sheet;
  await end(sheet).waitFor();
  await speed(page).waitFor();
  assert.equal((await speed(page).textContent()).replace(/\s+/g, " "), (de ? "Flug " : "Fly ") + feet + " ft");
}

async function grounded(sheet, available = false) {
  await start(sheet).waitFor();
  assert.equal(await start(sheet).isEnabled(), available, "only a Long Rest refunds the use");
  assert.equal(await end(sheet).count(), 0);
  assert.equal(await speed(sheet.page).count(), 0);
}

async function capture(sheet) {
  const { page } = sheet;
  const row = page.locator(".sh-use").filter({ has: end(sheet) });
  assert.match(await row.textContent(), sheet.de ? /10 Spielminuten.*Kampfunfähigkeit/ : /10 in-game minutes.*Incapacitated/);
  await shot(page, "draconic-flight-active", row);
  await shot(page, "draconic-flight-speed", page.locator(".sh-stat").filter({ has: speed(page) }));
}

async function manual(session) {
  // A pre-ancestry sheet, level 5 in total but below 5 in each class.
  const sheet = await seed(session, "Unchosen", {
    features: ["Pact Magic", "Breath Weapon (Dragonborn)"],
    progression: {
      order: ["Warlock", "Sorcerer"], levels: { Warlock: 2, Sorcerer: 3 }, last: "Sorcerer",
      secondary: { Sorcerer: { subclass: "Draconic Sorcery", features: ["Font of Magic"], spells: ["Fire Bolt"] } },
    },
  });
  await grounded(sheet, true);
  await start(sheet).click();
  await airborne(sheet);
  await check(sheet, flying);
  await sheet.page.reload();
  await airborne(sheet);
  await capture(sheet);
  await end(sheet).click();
  await grounded(sheet);
  await check(sheet, spent);
  await sheet.page.reload();
  await grounded(sheet);
}

async function gates(session) {
  for (const [id, override] of [["Legacy", { ruleset: "5e-2014" }], ["Below", { level: 4 }], ["Elf", { species: "Elf" }]]) {
    const sheet = await seed(session, id, { ...override, usesUsed: flying });
    assert.equal(await start(sheet).count(), 0, id);
    assert.equal(await end(sheet).count(), 0, id);
    assert.equal(await speed(sheet.page).count(), 0, id);
  }
  await grounded(await seed(session, "Unconscious", { currentHp: 0 }));
}

async function finish(panel, label) {
  await b(panel, label).click();
  await panel.waitFor({ state: "hidden" });
}

async function rests(session) {
  const sheet = await seed(session, "Rest");
  const { page } = sheet;
  await start(sheet).click();
  await airborne(sheet);
  await capture(sheet);
  await b(page, "Use Breath Weapon").click();
  const panel = dialog(page, breath);
  await panel.locator('input[type=radio][value="line"]').check();
  await finish(panel, "Roll damage");
  await b(page.locator(".sh-toast"), "Close").click();
  await airborne(sheet);
  await check(sheet, { ...flying, [breath]: 1 });
  await b(page, "☾ Short rest").click();
  await finish(dialog(page, "Short rest"), "Finish rest");
  await grounded(sheet);
  await check(sheet, { ...spent, [breath]: 1 });
  // Recharge both an elapsed flight and one that was still active.
  for (const stillActive of [false, true]) {
    if (stillActive) {
      await start(sheet).click();
      await airborne(sheet, 30);
      await check(sheet, flying, 38, 0);
    }
    await b(page, "☀ Long rest").click();
    await start(sheet).and(page.locator(":enabled")).waitFor();
    await grounded(sheet, true);
    await check(sheet, custom, 38, 0);
  }
}

async function hitPoints(session) {
  const sheet = await seed(session, "Incapacitated", { level: 6 });
  const { page } = sheet;
  await start(sheet).click();
  await airborne(sheet);
  // Two temporary HP absorb the first hit; the next one drops the character to zero.
  for (const [action, amount, hp] of [["Damage", 2, 8], ["Damage", 8, 0], ["Heal", 4, 4]]) {
    await page.getByRole("button", { name: /^Hit Points \d+ of 38\b/ }).click();
    const panel = dialog(page, "Change Hit Points");
    await panel.getByLabel("Amount", { exact: true }).fill(String(amount));
    await finish(panel, action);
    if (hp === 8) await airborne(sheet);
    else await grounded(sheet);
    await check(sheet, hp === 8 ? flying : spent, hp);
  }
  await page.reload();
  await grounded(sheet);
}

async function exhaustion(session) {
  const sheet = await seed(session, "Exhaustion", { exhaustion: 5 });
  const { page } = sheet;
  await start(sheet).click();
  await airborne(sheet, 5);
  await page.getByRole("tab", { name: "Extras", exact: true }).click();
  await b(page, "Increase Exhaustion").click();
  await check(sheet, spent, 8, 6);
  await b(page, "Decrease Exhaustion").click();
  await check(sheet, spent, 8, 5);
  await page.goto(base + "/sheet/Exhaustion?tab=actions");
  await grounded(sheet);
}

try {
  for (const width of [390, 1440]) {
    const [page, owner] = await account("draconic-flight-" + width, width);
    page.setDefaultTimeout(8000);
    const session = { page, owner, de: width === 390 };
    await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
    if (session.de) await manual(session);
    else {
      await page.locator("select.locale-switch").selectOption("en");
      await page.locator('html[lang="en"]').waitFor();
      await gates(session);
      await rests(session);
      await hitPoints(session);
      await exhaustion(session);
    }
    await page.close();
    console.log("Draconic Flight passed", width, session.de ? "DE" : "EN");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
