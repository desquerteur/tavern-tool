// Signed-in demo-tavern only. Pass ../shots/defy-death as argv[2].
// Champion 18 Defy Death (SRD 5.2.1): Advantage on death saving throws is a campaign roll benefit.
// Solo play and campaigns with roll benefits roll two d20 automatically; with the "rolls" area off the sheet
// rolls one ordinary d20 and offers a one-shot checkbox for the next death save. The 18–20 revival always applies.
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const admin = { idToken: "owner" };
const face = d => (d - 0.5) / 20;
const death = "Roll death save";

async function campaign(owner, id, on) {
  // Only seed as admin; the sheet reads it as the signed-in member.
  await request("campaigns/" + id, admin, {
    ownerId: owner.localId, members: [owner.localId], memberNames: {}, name: id, level: 18, createdAt: Date.now(),
    settings: { ruleset: "5e-2024", deathSavesPrivate: false, automation: { defaultOn: on, overrides: {} } },
  });
  return id;
}

async function benefits(id, on) {
  // Another client (the DM) flips the switch while the sheet stays open.
  await request("campaigns/" + id + "?updateMask.fieldPaths=settings.automation", admin,
    { settings: { automation: { defaultOn: on, overrides: {} } } });
}

const path = (owner, id) => "users/" + owner.localId + "/characters/" + id;

async function character(owner, id, campaignId, data = {}) {
  await request(path(owner, id), admin, {
    ownerId: owner.localId, name: id, ruleset: "5e-2024", className: "Fighter", subclass: "Champion", level: 18,
    species: "Human", background: "Soldier", equipment: [], spells: [], features: ["Second Wind"], notes: "",
    abilities: { str: 16, dex: 12, con: 16, int: 8, wis: 16, cha: 10 }, savingThrows: ["str", "con"],
    maxHp: 112, currentHp: 0, tempHp: 0, ac: 14, speed: 30, skillProficiencies: [], inspiration: false,
    exhaustion: 0, deathSaves: { success: 0, fail: 0 }, usesUsed: { custom: 2 },
    ...(campaignId && { campaignId }), ...data,
  });
  return id;
}

async function setHp(owner, id, currentHp, success = 0, fail = 0) {
  await request(path(owner, id) + "?updateMask.fieldPaths=currentHp&updateMask.fieldPaths=deathSaves", admin,
    { currentHp, deathSaves: { success, fail } });
}

async function persisted(owner, id, hp, success, fail) {
  // A local snapshot can precede the acknowledged write.
  for (let i = 0; ; i++) {
    const saved = await request(path(owner, id), owner);
    const saves = saved.deathSaves.mapValue.fields;
    const actual = [Number(saved.currentHp.integerValue), Number(saves.success.integerValue), Number(saves.fail.integerValue)];
    if (i < 50 && actual.join() !== [hp, success, fail].join()) {
      await delay(100);
      continue;
    }
    assert.deepEqual(actual, [hp, success, fail], id);
    assert.equal(Number(saved.exhaustion.integerValue), 0, id + ": exhaustion untouched");
    return;
  }
}

async function hooks(page) {
  await page.evaluate(async () => {
    if (window.defyStop) return;
    const { onRoll } = await import("/src/lib/rollEvents.ts");
    window.defyEvents = [];
    window.defyRandom = [];
    const random = Math.random;
    // Only dice.ts draws from the queue; everything else keeps real randomness.
    Math.random = () => window.defyRandom.length && new Error().stack.includes("/src/lib/dice.ts")
      ? window.defyRandom.shift() : random();
    window.defyStop = onRoll(event => window.defyEvents.push(event));
  });
}

async function open(page, id) {
  await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
  await page.goto(base + "/sheet/" + id + "?tab=actions");
  await page.getByRole("heading", { name: id, exact: true }).waitFor();
  await hooks(page);
}

async function visit(page, id) {
  // In-app navigation keeps the mounted sheet, so a local arm could leak to another character.
  await page.evaluate(to => {
    history.pushState({}, "", to);
    dispatchEvent(new PopStateEvent("popstate"));
  }, "/sheet/" + id + "?tab=actions");
  await page.getByRole("heading", { name: id, exact: true }).waitFor();
}

const manual = page => page.getByTestId("manual-defy-advantage");
const note = page => page.getByTestId("defy-death-note");

async function offered(page, checked = false) {
  await manual(page).waitFor();
  assert.equal(await manual(page).getAttribute("type"), "checkbox");
  assert.equal(await page.getByRole("checkbox", { name: /Advantage on the next death save/ }).getAttribute("data-testid"),
    "manual-defy-advantage");
  assert.equal(await manual(page).count(), 1, "one arm, inside the death saves");
  assert.equal(await page.locator(".sh-death").getByTestId("manual-defy-advantage").count(), 1);
  await manual(page).and(page.locator(checked ? ":checked" : ":not(:checked)")).waitFor();
  // The note names Advantage only while it applies; the revival range is always shown.
  await note(page).filter({ hasText: checked ? "Defy Death · Advantage · Regain 1 HP on a roll of 18–20"
    : /^Defy Death · Regain 1 HP on a roll of 18–20$/ }).waitFor();
}

async function arm(page) {
  await manual(page).check();
  await offered(page, true);
}

async function automatic(page, id) {
  await benefits(id, true);
  await manual(page).waitFor({ state: "detached" });
  await note(page).filter({ hasText: "Advantage" }).waitFor();
}

/** One click, one death save event, exactly the queued dice; returns the kept face. */
async function save(page, faces) {
  await page.evaluate(values => { window.defyRandom = values; window.defyEvents = []; }, faces.map(face));
  await b(page, death).click();
  await page.waitForFunction(() => window.defyEvents.length > 0);
  await delay(50);
  const events = await page.evaluate(() => window.defyEvents);
  assert.equal(events.length, 1, "one press emits one death save");
  const [{ kind, result }] = events;
  assert.equal(kind, "deathsave");
  assert.equal(result.mode, faces.length === 2 ? "adv" : "normal", JSON.stringify(faces));
  assert.deepEqual(result.rolls.map(d => [d.sides, d.value]), faces.map(d => [20, d]));
  assert.equal(await page.evaluate(() => window.defyRandom.length), 0, "no extra die drawn");
  const best = Math.max(...faces);
  assert.deepEqual(result.rolls.map(d => d.kept), faces.map((d, i) => d === best && faces.indexOf(best) === i));
  assert.equal(result.total, best);
  return best;
}

async function down(page, owner, id, success = 0, fail = 0) {
  await setHp(owner, id, 0, success, fail);
  await b(page, death).waitFor();
}

async function manualCampaign(page, owner) {
  const party = await campaign(owner, "defy-party-" + owner.localId, false);
  const fighter = await character(owner, "Defy-" + owner.localId.slice(0, 6), party);
  const other = await character(owner, "Other-" + owner.localId.slice(0, 6), party);
  await open(page, fighter);
  await offered(page);
  await shot(page, "defy-manual", page.locator(".sh-death"));

  // Off: one ordinary d20; 18–20 still revives, other faces count normally.
  await save(page, [18]);
  await persisted(owner, fighter, 1, 0, 0);
  await down(page, owner, fighter);
  await save(page, [12]);
  await persisted(owner, fighter, 0, 1, 0);
  await offered(page, false);

  // The arm covers exactly the next death save, then turns itself off.
  await arm(page);
  await shot(page, "defy-armed", page.locator(".sh-death"));
  await save(page, [4, 17]);
  await persisted(owner, fighter, 0, 2, 0);
  await offered(page, false);
  await save(page, [5]);
  await persisted(owner, fighter, 0, 2, 1);
  await arm(page);
  await save(page, [3, 19]);
  await persisted(owner, fighter, 1, 0, 0);

  // Policy changes in either direction drop a pending arm; it never returns on its own.
  await down(page, owner, fighter);
  await arm(page);
  await automatic(page, party);
  await save(page, [3, 9]);
  await persisted(owner, fighter, 0, 0, 1);
  await save(page, [6, 11]); // Automatic Advantage is never consumed.
  await persisted(owner, fighter, 0, 1, 1);
  await benefits(party, false);
  await offered(page, false);
  await save(page, [13]);
  await persisted(owner, fighter, 0, 2, 1);

  // Leaving 0 HP ends eligibility, so the arm is gone when the character drops again.
  await arm(page);
  await setHp(owner, fighter, 10);
  await b(page, death).waitFor({ state: "detached" });
  assert.equal(await manual(page).count(), 0, "no death saves, no arm");
  await down(page, owner, fighter);
  await offered(page, false);
  await save(page, [2]);
  await persisted(owner, fighter, 0, 0, 1);

  // Navigation to another character starts without the first sheet's arm.
  await arm(page);
  await visit(page, other);
  await offered(page, false);
  await save(page, [7]);
  await persisted(owner, other, 0, 0, 1);
  await visit(page, fighter);
  await offered(page, false);
}

async function automaticPlay(page, owner) {
  // Solo: automatic Advantage, no checkbox.
  const solo = await character(owner, "Solo-" + owner.localId.slice(0, 6));
  await open(page, solo);
  await note(page).filter({ hasText: "Defy Death · Advantage · Regain 1 HP on a roll of 18–20" }).waitFor();
  assert.equal(await manual(page).count(), 0);
  await shot(page, "defy-solo", page.locator(".sh-death"));
  await save(page, [3, 18]);
  await persisted(owner, solo, 1, 0, 0);

  // Enabled campaign: automatic; switching off mid-session offers the arm, switching on hides it again.
  const party = await campaign(owner, "defy-auto-" + owner.localId, true);
  const fighter = await character(owner, "Party-" + owner.localId.slice(0, 6), party);
  await visit(page, fighter);
  await note(page).filter({ hasText: "Advantage" }).waitFor();
  assert.equal(await manual(page).count(), 0);
  await save(page, [8, 14]);
  await persisted(owner, fighter, 0, 1, 0);
  await benefits(party, false);
  await offered(page, false);
  await save(page, [9]);
  await persisted(owner, fighter, 0, 1, 1);
  await automatic(page, party);
  await save(page, [20, 2]);
  await persisted(owner, fighter, 1, 0, 0);

  // 2014 Champions have no Defy Death: no note, no arm, one die, only a 20 revives.
  const legacyParty = await campaign(owner, "defy-legacy-" + owner.localId, false);
  const legacy = await character(owner, "Legacy-" + owner.localId.slice(0, 6), legacyParty, { ruleset: "5e-2014" });
  await visit(page, legacy);
  await b(page, death).waitFor();
  assert.equal(await note(page).count(), 0);
  assert.equal(await manual(page).count(), 0);
  await save(page, [18]);
  await persisted(owner, legacy, 0, 1, 0);
}

try {
  const [mobile, player] = await account("defy-mobile", 390);
  await mobile.locator("select.locale-switch").selectOption("en");
  await manualCampaign(mobile, player);
  const [desktop, owner] = await account("defy-desktop", 1440);
  await desktop.locator("select.locale-switch").selectOption("en");
  await automaticPlay(desktop, owner);
  assert.deepEqual(errors, []);
  console.log("Defy Death passed: solo and enabled campaigns automatic, roll benefits off with one-shot arm, live switches, eligibility and navigation resets, 2014 unaffected, at 390 and 1440.");
} finally {
  await browser.close();
}
