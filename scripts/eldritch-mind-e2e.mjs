// Signed-in demo-tavern only. Pass ../shots/eldritch-mind as argv[2].
// Eldritch Mind (SRD 5.2.1 Eldritch Invocation: Advantage on Constitution saves to maintain Concentration)
// as a campaign roll benefit ("rolls" automation area). Solo and campaigns with roll benefits on apply it
// automatically; with them off the Hit Points dialog offers an unchecked opt-in for this one damage check.
// Policy switches, amount changes and other characters drop a pending opt-in; nothing is ever rerolled.
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const admin = { idToken: "owner" };
const face = d => (d - 0.5) / 20;
const mind = "Eldritch Mind (Eldritch Invocation)";

// Vary only roll benefits: these cases exercise Eldritch Mind on an in-app save.
const automation = on => ({ defaultOn: true, overrides: on ? {} : { rolls: false } });

async function campaign(owner, id, on) {
  // Only seed as admin; the sheet reads it as the signed-in member.
  await request("campaigns/" + id, admin, {
    ownerId: owner.localId, members: [owner.localId], memberNames: {}, name: id, level: 13,
    createdAt: Date.now(), settings: { ruleset: "5e-2024", automation: automation(on) },
  });
  return id;
}

async function benefits(id, on) {
  // Another client (the DM) flips the switch while the dialog stays open.
  await request("campaigns/" + id + "?updateMask.fieldPaths=settings.automation", admin,
    { settings: { automation: automation(on) } });
}

async function character(owner, id, campaignId, features = ["Pact Magic", mind]) {
  const path = "users/" + owner.localId + "/characters/" + id;
  await request(path, admin, {
    ownerId: owner.localId, name: id, level: 13, ruleset: "5e-2024", className: "Warlock", ...(campaignId ? { campaignId } : {}),
    species: "Elf", background: "Soldier", equipment: [], notes: "Keep these notes.", features,
    spells: ["Darkness", "Invisibility"], savingThrows: ["wis", "cha"], skillProficiencies: ["History"],
    abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 16, cha: 16 },
    maxHp: 94, currentHp: 90, tempHp: 0, ac: 14, speed: 30, exhaustion: 0,
    deathSaves: { success: 0, fail: 0 }, spellCasts: { Darkness: 1 }, concentration: "Darkness",
  });
  return { id, path };
}

async function hooks(page) {
  await page.evaluate(async () => {
    if (window.mindStop) return;
    const { onRoll } = await import("/src/lib/rollEvents.ts");
    window.mindEvents = [];
    window.mindRandom = [];
    const random = Math.random;
    // Only dice.ts draws from the queue; everything else keeps real randomness.
    Math.random = () => window.mindRandom.length && new Error().stack.includes("/src/lib/dice.ts")
      ? window.mindRandom.shift() : random();
    window.mindStop = onRoll(event => window.mindEvents.push(event));
  });
}

async function open(page, id) {
  await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
  await page.goto(base + "/sheet/" + id + "?tab=actions");
  await page.getByRole("heading", { name: id, exact: true }).waitFor();
  await hooks(page);
}

async function visit(page, id) {
  // In-app navigation keeps the mounted sheet, so a local opt-in could leak to another character.
  await page.evaluate(path => {
    history.pushState({}, "", path);
    dispatchEvent(new PopStateEvent("popstate"));
  }, "/sheet/" + id + "?tab=actions");
  await page.getByRole("heading", { name: id, exact: true }).waitFor();
}

async function dialog(page, amount) {
  await page.getByRole("button", { name: /^Hit Points \d+/ }).click();
  const d = page.getByRole("dialog", { name: "Change Hit Points" });
  await d.getByLabel("Amount").fill(String(amount));
  await d.getByRole("region", { name: "Concentration" }).getByText("Concentration · Darkness", { exact: true }).waitFor();
  return d;
}

const opt = d => d.getByTestId("manual-eldritch-mind");
const line = async d => d.getByRole("region", { name: "Concentration" }).locator("p[aria-live]").innerText();

async function mode(d, expected, checked = false) {
  await d.locator(`[data-testid="eldritch-mind-mode"][data-mode="${expected}"]`).waitFor();
  if (expected === "auto") {
    assert.equal(await opt(d).count(), 0, "automatic mode shows no opt-in");
    assert.match(await line(d), /DC 10 · Advantage · Eldritch Mind/);
    return;
  }
  await opt(d).and(d.locator(checked ? ":checked" : ":not(:checked)")).waitFor();
  assert.equal(await opt(d).getAttribute("type"), "checkbox");
  assert.equal(await d.getByTestId("manual-eldritch-mind").count(), 1, "one opt-in per damage check");
  if (checked) assert.match(await line(d), /DC 10 · Advantage · Eldritch Mind/);
  else {
    assert.match(await line(d), /DC 10 · Normal/);
    assert.doesNotMatch(await line(d), /Eldritch Mind/);
  }
}

/** Applies the damage with queued d20 faces and checks the one emitted save. */
async function apply(page, d, faces) {
  await page.evaluate(values => { window.mindRandom = values; window.mindEvents = []; }, faces.map(face));
  await b(d, "Damage").click();
  await d.waitFor({ state: "hidden" });
  await page.waitForFunction(() => window.mindEvents.length > 0);
  await delay(50);
  const events = await page.evaluate(() => window.mindEvents);
  assert.equal(events.length, 1, "one damage emits one save");
  assert.equal(events[0].kind, "save");
  assert.equal(events[0].result.mode, faces.length === 2 ? "adv" : "normal", JSON.stringify(faces));
  assert.deepEqual(events[0].result.rolls.map(r => [r.sides, r.value]), faces.map(f => [20, f]));
  assert.equal(await page.evaluate(() => window.mindRandom.length), 0, "no extra die, no reroll");
}

async function stored(owner, path, hp, spell = "Darkness") {
  const saved = await request(path, owner);
  assert.equal(saved.currentHp.integerValue, String(hp));
  assert.equal(saved.concentration.stringValue, spell);
  assert.equal(saved.notes.stringValue, "Keep these notes.");
}

async function manualCampaign(page, owner) {
  const party = await campaign(owner, "mind-party-" + owner.localId, false);
  const pact = await character(owner, "Mind-" + owner.localId.slice(0, 6), party);
  const plain = await character(owner, "Plain-" + owner.localId.slice(0, 6), party, ["Pact Magic"]);

  await open(page, pact.id);
  let d = await dialog(page, 3);
  await mode(d, "manual");
  await shot(page, "manual-" + page.viewportSize().width, d);
  await opt(d).check();
  await mode(d, "manual", true);
  // A new amount is a new damage check: the opt-in starts unchecked again.
  await d.getByLabel("Amount").fill("4");
  await mode(d, "manual");
  await opt(d).check();
  // Other modifiers still combine: Disadvantage cancels the opted-in Advantage.
  await d.getByLabel("Disadvantage").check();
  assert.match(await line(d), /DC 10 · Normal · Eldritch Mind/);
  await d.getByLabel("Disadvantage").uncheck();

  // A policy switch in either direction drops the pending opt-in; it never comes back on its own.
  await benefits(party, true);
  await mode(d, "auto");
  await benefits(party, false);
  await mode(d, "manual");
  await opt(d).check();
  await apply(page, d, [4, 17]);
  await stored(owner, pact.path, 86);

  // Unticked: one ordinary d20.
  d = await dialog(page, 2);
  await mode(d, "manual");
  await apply(page, d, [11]);
  await stored(owner, pact.path, 84);

  // Heal never waits on the roll policy and offers nothing.
  d = await dialog(page, 1);
  await b(d, "Heal").click();
  await d.waitFor({ state: "hidden" });
  await stored(owner, pact.path, 85);

  // Automatic: two dice with no opt-in, and the opt-in from manual mode is not carried over.
  await benefits(party, true);
  d = await dialog(page, 3);
  await mode(d, "auto");
  await apply(page, d, [5, 15]);
  await stored(owner, pact.path, 82);
  await benefits(party, false);

  // Another character on the same mounted sheet starts clean and without the invocation sees nothing.
  d = await dialog(page, 3);
  await opt(d).check();
  await b(d, "Close").click();
  await visit(page, plain.id);
  d = await dialog(page, 3);
  for (let i = 0; i < 5; i++) {
    assert.equal(await d.getByTestId("eldritch-mind-mode").count(), 0, "no invocation, no Eldritch Mind mode");
    await delay(100);
  }
  await apply(page, d, [9]);
  await visit(page, pact.id);
  d = await dialog(page, 3);
  await mode(d, "manual");
  await b(d, "Close").click();
}

async function removedMember(page, owner) {
  const absent = "removed-" + owner.localId;
  await request("campaigns/" + absent, admin, {
    ownerId: "other", members: ["other"], name: absent, settings: { ruleset: "5e-2024" },
  });
  const pact = await character(owner, "Removed-" + owner.localId.slice(0, 6), absent);
  await open(page, pact.id);
  await page.getByTestId("campaign-unavailable").waitFor();
  const d = await dialog(page, 3);
  await mode(d, "manual");
  await d.getByTestId("concentration-success").waitFor();
  assert(await b(d, "Damage").isDisabled());
  await d.getByTestId("concentration-success").check();
  await page.evaluate(() => { window.mindRandom = [0.05, 0.1]; });
  await b(d, "Damage").click();
  await d.waitFor({ state: "hidden" });
  await stored(owner, pact.path, 87);
  assert.deepEqual(await page.evaluate(() => window.mindEvents), [], "no local or campaign roll for a removed member");
  assert.deepEqual(await page.evaluate(() => window.mindRandom), [0.05, 0.1], "the removed member rolls at the table");
}

async function solo(page, owner) {
  const pact = await character(owner, "Solo-" + owner.localId.slice(0, 6), null);
  await open(page, pact.id);
  const d = await dialog(page, 3);
  await mode(d, "auto");
  await apply(page, d, [3, 18]);
  await stored(owner, pact.path, 87);
}

try {
  for (const width of [390, 1440]) {
    const [page, owner] = await account("mind-" + width, width);
    await page.locator("select.locale-switch").selectOption("en");
    await manualCampaign(page, owner);
    await solo(page, owner);
    if (width === 390) await removedMember(page, owner);
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log("Eldritch Mind passed: automatic solo and campaign saves, manual opt-in per damage check, live policy switches, Disadvantage, heal and navigation at 390 and 1440.");
} finally {
  await browser.close();
}
