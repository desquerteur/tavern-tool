// Savage Attacker (SRD 5.2.1 origin feat, CC-BY-4.0): once per turn, after hitting with a weapon, roll the
// weapon's damage dice twice and use either roll. Only the weapon dice are rolled again; flat modifiers and
// extra damage dice count once. Signed-in regression against the local demo-tavern emulators only
// (auth 9099, firestore 8089, Vite 8080 with VITE_USE_EMULATOR=1). Never point it at production.
// Usage: node scripts/savage-attacker-e2e.mjs ../shots/savage-attacker
//
// Faces are forced only while the damage click runs synchronously: both weapon sets (set 1, then set 2) and
// any extra dice are drawn in that click; the single roll event arrives only when the player confirms.
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

// UI contract shared with the sheet integration (Actions tab).
const text = {
  en: {
    auto: "Savage Attacker: use on next weapon damage", manual: "Savage Attacker: next weapon damage only",
    group: "Savage Attacker", first: "First roll", second: "Second roll", use: "Use roll",
    used: "Used this turn", turn: "New turn", close: "Close",
  },
  de: {
    auto: "Wilder Angreifer: beim nächsten Waffenschaden nutzen", manual: "Wilder Angreifer: nur beim nächsten Waffenschaden",
    group: "Wilder Angreifer", first: "Erster Wurf", second: "Zweiter Wurf", use: "Wurf verwenden",
    used: "In diesem Zug verwendet", turn: "Neuer Zug", close: "Schließen",
  },
};
const control = page => page.locator('[data-testid="savage-attacker"]');
const toggle = page => control(page).getByRole("checkbox");
const choice = page => page.locator('[role="dialog"][data-testid="savage-choice"]');
// A radio is named after its set and that set's final total, e.g. "Second roll · 10".
const radio = (page, which, total, lang = "en") => choice(page).getByRole("radiogroup", { name: text[lang].group })
  .getByRole("radio", { name: text[lang][which] + " · " + total, exact: true });
/** Both radios exist with exactly these totals. */
async function offered(page, first, second, lang = "en") {
  await radio(page, "first", first, lang).waitFor();
  await radio(page, "second", second, lang).waitFor();
  assert.equal(await choice(page).getByRole("radio").count(), 2, "exactly two sets are offered");
}
const names = { Longsword: "Longsword|Langschwert", "Unarmed Strike": "Unarmed Strike|Waffenloser Angriff", Emberedge: "Emberedge" };
const row = (page, name) => page.locator(".sh-attack")
  .filter({ has: page.locator("strong", { hasText: new RegExp("^(" + names[name] + ")$") }) });
const damage = (page, name) => row(page, name).locator("button.sh-roll.dmg").first();
const attack = (page, name) => row(page, name).locator("button.sh-roll:not(.dmg)");
const dice = result => result.rolls.map(d => [d.sides, d.value, d.kept]);

async function listen(page) {
  await page.evaluate(async () => {
    const { onRoll } = await import("/src/lib/rollEvents.ts");
    window.savageStop?.();
    window.savageEvents = [];
    window.savageStop = onRoll(event => window.savageEvents.push(event));
  });
}
const drain = page => page.evaluate(() => window.savageEvents.splice(0));

/** Clicks with Math.random forced to [face, sides] pairs; every face must be drawn inside the click. */
async function forced(button, faces) {
  const left = await button.evaluate((el, values) => {
    const previous = Math.random;
    try {
      Math.random = () => { const [face, sides] = values.shift() ?? [1, 2]; return (face - 0.5) / sides; };
      el.click();
      return values.length;
    } finally { Math.random = previous; }
  }, faces);
  assert.equal(left, 0, "every forced face must be drawn inside the click");
}

/** Exactly one roll event, and no duplicate arriving shortly after. */
async function single(page, id, kind = "damage") {
  await page.waitForFunction(() => window.savageEvents.length > 0);
  await delay(300);
  const events = await drain(page);
  assert.equal(events.length, 1, id + ": one " + kind + " roll, one roll event");
  assert.equal(events[0].kind, kind, id);
  return events[0];
}

/** Damage click while Savage Attacker is armed: both sets drawn, the choice opens, nothing is emitted yet. */
async function savageRoll(page, button, faces, id) {
  await forced(button, faces);
  await choice(page).waitFor();
  assert(await choice(page).evaluate(el => el.matches(":modal") && el.contains(document.activeElement)),
    id + ": pending damage must keep focus inside a modal dialog");
  await delay(300);
  assert.deepEqual(await drain(page), [], id + ": no roll event before the final choice");
}

/** Damage click with Savage Attacker not armed or not eligible: ordinary damage, no choice. */
async function ordinary(page, button, faces, id) {
  await forced(button, faces);
  const event = await single(page, id);
  assert.equal(await choice(page).count(), 0, id + ": no Savage Attacker choice");
  return event;
}

const fighter = (owner, id, { legacy = false, campaignId } = {}) => ({
  ownerId: owner.localId, ...(campaignId && { campaignId }), name: id, ruleset: legacy ? "5e-2014" : "5e-2024",
  species: "Human", className: "Fighter", level: 1, background: "Soldier",
  abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 10 },
  skillProficiencies: [], savingThrows: ["str", "con"], spells: [], equipment: ["Longsword"],
  features: ["Savage Attacker (Feat)"], speed: 30, ac: 16, currentHp: 12, maxHp: 12, tempHp: 0, notes: "Keep",
  // Inventory weapon with an always-on rider: the rider die is rolled once, never in the second set.
  items: [{
    id: "ember", name: "Emberedge", qty: 1, category: "weapon", equipped: true,
    weapon: { kind: "martial", ranged: false, dmg: "1d8", type: "Slashing", properties: [] },
    effects: [{ kind: "extraDamage", dice: "1d6", type: "Fire" }],
  }],
});

async function campaign(owner, id, rolls) {
  await request("campaigns/" + id, { idToken: "owner" }, {
    name: "Savage party", ownerId: "demo-dm", members: ["demo-dm", owner.localId], memberNames: {}, level: 1,
    characterRefs: [], settings: { ruleset: "5e-2024", automation: { defaultOn: true, overrides: rolls ? {} : { rolls: false } } },
  });
  return id;
}

async function open(page, owner, id, options) {
  const path = "users/" + owner.localId + "/characters/" + id;
  const initial = await request(path, { idToken: "owner" }, fighter(owner, id, options));
  await page.goto(base + "/sheet/" + id + "?tab=actions");
  await page.getByRole("heading", { name: id, exact: true }).waitFor();
  await page.getByText("Actions in combat", { exact: true }).waitFor();
  await row(page, "Longsword").waitFor();
  await listen(page);
  return { path, initial };
}

/** Savage Attacker is local turn state only: the character document must not change. */
async function untouched(sheet, owner, id) {
  await delay(600);
  assert.deepEqual(await request(sheet.path, owner), sheet.initial, id + ": no character write");
}

async function used(page, id) {
  await control(page).getByText(text.en.used, { exact: true }).waitFor();
  assert(await toggle(page).isDisabled(), id + ": disabled until a new turn");
  assert.equal(await toggle(page).isChecked(), false, id + ": used");
}

// Campaign "Roll benefits and rerolls" on: offered by default, the better set preselected, either allowed.
async function campaignOn(page, owner, width) {
  const on = await campaign(owner, "savage-on-" + width + "-" + owner.localId, true);
  const id = "savage-on-" + width;
  const sheet = await open(page, owner, id, { campaignId: on });
  const box = page.getByRole("checkbox", { name: text.en.auto, exact: true });
  await box.waitFor();
  assert(await box.isChecked(), "campaign roll benefits offer Savage Attacker by default");

  // Unarmed Strike is not a weapon: ordinary damage, Savage Attacker stays armed.
  await ordinary(page, damage(page, "Unarmed Strike"), [], "unarmed");
  assert(await box.isChecked(), "Unarmed Strike does not use Savage Attacker");

  // Equipment Longsword 1d8+3: set 1 = 2+3 = 5, set 2 = 7+3 = 10; the better set is preselected.
  await savageRoll(page, damage(page, "Longsword"), [[2, 8], [7, 8]], "on");
  await offered(page, 5, 10);
  assert(await radio(page, "second", 10).isChecked(), "the better set is preselected");
  assert.equal(await radio(page, "first", 5).isChecked(), false);
  await shot(page, "savage-choice-on", choice(page));
  if (width === 390) {
    // The player may still take the lower set.
    await radio(page, "first", 5).check();
    await b(choice(page), text.en.use).click();
    const event = await single(page, "on lower");
    assert.deepEqual(dice(event.result), [[8, 2, true], [8, 7, false]], "the discarded set stays in the one roll");
    assert.equal(event.result.modifier, 3, "the modifier counts once");
    assert.equal(event.result.total, 5);
    assert.equal(event.campaignId, on, "the single result reaches the campaign log");
  } else {
    await b(choice(page), text.en.use).click();
    const event = await single(page, "on better");
    assert.deepEqual(dice(event.result), [[8, 2, false], [8, 7, true]]);
    assert.equal(event.result.modifier, 3);
    assert.equal(event.result.total, 10);
    assert.equal(event.campaignId, on);
  }
  await choice(page).waitFor({ state: "detached" });
  await used(page, "on");

  // Once per turn: the next weapon hit rolls ordinarily, with no choice.
  let event = await ordinary(page, damage(page, "Longsword"), [[4, 8]], "on used");
  assert.deepEqual(dice(event.result), [[8, 4, true]]);
  assert.equal(event.result.total, 7);

  // Only an explicit new turn re-enables it; with campaign roll benefits it is armed again.
  await b(control(page), text.en.turn).click();
  await page.getByRole("checkbox", { name: text.en.auto, exact: true, checked: true }).waitFor();

  // Inventory weapon with a 1d6 Fire rider: only the 1d8 is rolled twice, the rider once, the bonus once.
  // Set 1 = 6 + 3 + 4 = 13, set 2 = 1 + 3 + 4 = 8: the first set is the better one.
  await savageRoll(page, damage(page, "Emberedge"), [[6, 8], [1, 8], [4, 6]], "rider");
  await offered(page, 13, 8);
  assert(await radio(page, "first", 13).isChecked());
  await b(choice(page), text.en.use).click();
  event = await single(page, "rider");
  assert.deepEqual(dice(event.result), [[8, 6, true], [8, 1, false], [6, 4, true]], "set 1, set 2, then the rider once");
  assert.equal(event.result.modifier, 3);
  assert.equal(event.result.total, 13);
  await used(page, "rider");
  await b(control(page), text.en.turn).click();
  await box.waitFor();

  // Ordinary damage stays available: the player declines the offer for this hit.
  await box.uncheck();
  event = await ordinary(page, damage(page, "Longsword"), [[3, 8]], "declined");
  assert.deepEqual(dice(event.result), [[8, 3, true]]);
  assert.equal(event.result.total, 6);
  assert.equal(await toggle(page).isDisabled(), false, "declining does not use Savage Attacker");
  await box.check();

  if (width === 1440) {
    // Critical hit: the toast's critical damage doubles the weapon dice; both doubled sets are offered.
    // Critical clamp is 0. Set 1 = 1 + 2 + 3 = 6, set 2 = 8 + 7 + 3 = 18.
    await forced(attack(page, "Longsword"), [[20, 20]]);
    const attackEvent = await single(page, "critical attack", "attack");
    assert.equal(attackEvent.kind, "attack");
    assert.equal(attackEvent.result.criticalHit, true);
    const crit = page.locator(".sh-toast button.sh-crit-damage").filter({ hasNotText: /two-handed/ }).first();
    await crit.waitFor();
    await savageRoll(page, crit, [[1, 8], [2, 8], [8, 8], [7, 8]], "critical");
    await offered(page, 6, 18);
    assert(await radio(page, "second", 18).isChecked());
    await b(choice(page), text.en.use).click();
    event = await single(page, "critical");
    assert.deepEqual(dice(event.result), [[8, 1, false], [8, 2, false], [8, 8, true], [8, 7, true]]);
    assert.equal(event.result.modifier, 3);
    assert.equal(event.result.total, 18);
    await used(page, "critical");
  } else {
    // Escape after seeing the dice keeps the selected set: no free redraw, Savage Attacker is used.
    await savageRoll(page, damage(page, "Longsword"), [[1, 8], [8, 8]], "escape");
    await page.keyboard.press("Escape");
    event = await single(page, "escape");
    assert.deepEqual(dice(event.result), [[8, 1, false], [8, 8, true]], "Escape respects the visible choice");
    assert.equal(event.result.total, 11);
    await choice(page).waitFor({ state: "detached" });
    await used(page, "escape");
    event = await ordinary(page, damage(page, "Longsword"), [[5, 8]], "after escape");
    assert.equal(event.result.total, 8);
  }
  await untouched(sheet, owner, id);
}

// Campaign roll benefits off (and solo): explicit opt-in for the next weapon hit, no preselection.
async function optIn(page, owner, width, campaignId) {
  const id = (campaignId ? "savage-off-" : "savage-solo-") + width;
  const sheet = await open(page, owner, id, { campaignId });
  const box = page.getByRole("checkbox", { name: text.en.manual, exact: true });
  await box.waitFor();
  assert.equal(await box.isChecked(), false, "Savage Attacker is opt-in without campaign roll benefits");
  assert.equal(await page.getByRole("checkbox", { name: text.en.auto, exact: true }).count(), 0);

  // Not opted in: ordinary damage, nothing used.
  let event = await ordinary(page, damage(page, "Longsword"), [[2, 8]], id + " ordinary");
  assert.deepEqual(dice(event.result), [[8, 2, true]]);
  assert.equal(event.result.total, 5);

  await box.check();
  await savageRoll(page, damage(page, "Longsword"), [[7, 8], [2, 8]], id);
  await offered(page, 10, 5);
  assert.equal(await radio(page, "first", 10).isChecked(), false, "no preselection without campaign roll benefits");
  assert.equal(await radio(page, "second", 5).isChecked(), false);
  const use = b(choice(page), text.en.use);
  assert(await use.isDisabled(), "a set must be chosen explicitly");
  await shot(page, campaignId ? "savage-choice-off" : "savage-choice-solo", choice(page));
  if (width === 390) {
    // Either set may be chosen, even the lower one.
    await radio(page, "second", 5).check();
    await use.click();
    event = await single(page, id + " choice");
    assert.deepEqual(dice(event.result), [[8, 7, false], [8, 2, true]]);
    assert.equal(event.result.total, 5);
  } else {
    // Closing with no selection keeps set 1.
    await b(choice(page), text.en.close).click();
    event = await single(page, id + " closed");
    assert.deepEqual(dice(event.result), [[8, 7, true], [8, 2, false]]);
    assert.equal(event.result.total, 10);
  }
  assert.equal(event.campaignId ?? null, campaignId ?? null);
  await choice(page).waitFor({ state: "detached" });
  await used(page, id);
  await ordinary(page, damage(page, "Longsword"), [[4, 8]], id + " used");

  // A new turn re-enables the opt-in, which stays unchecked.
  await b(control(page), text.en.turn).click();
  await box.waitFor();
  assert.equal(await box.isDisabled(), false);
  assert.equal(await box.isChecked(), false, "the opt-in is not re-armed by a new turn");

  // German UI names.
  await page.locator("select.locale-switch").selectOption("de");
  await page.getByRole("checkbox", { name: text.de.manual, exact: true }).waitFor();
  await page.getByRole("checkbox", { name: text.de.manual, exact: true }).check();
  await savageRoll(page, damage(page, "Longsword"), [[3, 8], [6, 8]], id + " de");
  await offered(page, 6, 9, "de");
  await radio(page, "second", 9, "de").check();
  await b(choice(page), text.de.use).click();
  event = await single(page, id + " de");
  assert.equal(event.result.total, 9);
  await control(page).getByText(text.de.used, { exact: true }).waitFor();
  await b(control(page), text.de.turn).waitFor();
  await page.locator("select.locale-switch").selectOption("en");
  await untouched(sheet, owner, id);
}

// SRD 5.1 has no such feat rule here: a 2014 sheet never offers it and rolls ordinarily.
async function legacy(page, owner) {
  const id = "savage-2014";
  const sheet = await open(page, owner, id, { legacy: true });
  assert.equal(await control(page).count(), 0, "no Savage Attacker control on 2014 sheets");
  const event = await ordinary(page, damage(page, "Longsword"), [[1, 8]], "2014");
  assert.deepEqual(dice(event.result), [[8, 1, true]]);
  assert.equal(event.result.total, 4);
  await untouched(sheet, owner, id);
}

async function run(width) {
  const [page, owner] = await account("savage-" + width, width);
  await page.locator("select.locale-switch").selectOption("en");
  await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
  await campaignOn(page, owner, width);
  await optIn(page, owner, width, await campaign(owner, "savage-off-" + width + "-" + owner.localId, false));
  if (width === 390) await optIn(page, owner, width);
  else await legacy(page, owner);
  await page.close();
}

try {
  await run(390);
  await run(1440);
  assert.deepEqual(errors, []);
  console.log("Savage Attacker passed: campaign default with better set preselected, opt-in when off and solo, either set, rider and bonus once, critical, Escape keeps selection, close without selection commits set 1, once per turn and New turn, 2014 negative, single roll events, no writes.");
} finally { await browser.close(); }
