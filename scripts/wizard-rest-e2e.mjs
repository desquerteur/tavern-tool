// Signed-in sheet regression. Run with the isolated demo-tavern emulators and Vite.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { account, b, base, browser, errors, out, request, shot, strings } from "./spell-test-session.mjs";

const catalog = JSON.parse(readFileSync(new URL("../src/data/spells.json", import.meta.url), "utf8"));
const wizardList = catalog.filter(s => s.level === 0 && s.classes.includes("Wizard")).map(s => s.name);
const cantrips = ["Fire Bolt", "Light", "Mage Hand"];
const book = ["Shield", "Magic Missile", "Sleep", "Mage Armor", "Alarm", "Find Familiar"];
const prepared = book.slice(0, 4);
const cleric = ["Guidance", "Sacred Flame", "Light", "Bless", "Command", "Cure Wounds", "Guiding Bolt"];
const swap = names => names.map(n => n === "Light" ? "Ray of Frost" : n);
const path = (user, id) => "users/" + user.localId + "/characters/" + id;
const rest = p => b(p, "☀ Lange Rast");
const dialog = p => p.getByRole("dialog", { name: "Lange Rast · Wizard", exact: true });
const finish = p => b(dialog(p), "Lange Rast abschließen");
const old = p => dialog(p).getByLabel("Cantrip ersetzen", { exact: true });
const next = p => dialog(p).getByLabel("Neuer Wizard-Cantrip", { exact: true });

function wizard(user) {
  return {
    ownerId: user.localId, name: "Rin", className: "Wizard", level: 1, ruleset: "5e-2024",
    species: "Human", background: "Sage", abilities: { str: 10, dex: 14, con: 14, int: 16, wis: 14, cha: 10 },
    maxHp: 8, currentHp: 2, tempHp: 1, ac: 12, speed: 30, slotsUsed: { 1: 1 }, spellCasts: { Shield: 1 },
    skillProficiencies: [], savingThrows: ["int", "wis"], equipment: [], notes: "Keep",
    spells: [...cantrips, ...book], preparedSpells: prepared, features: [],
  };
}

async function options(select) {
  await select.waitFor();
  return select.locator("option").evaluateAll(nodes => nodes.map(n => n.value).filter(Boolean).sort());
}

async function choose(p, known) {
  await rest(p).click();
  assert.equal(await old(p).inputValue(), "");
  assert(await finish(p).isEnabled());
  assert.deepEqual(await options(old(p)), [...known].sort(), "only ordinary Wizard cantrips");
  await old(p).selectOption("Light");
  assert(await finish(p).isDisabled(), "partial swap cannot complete the rest");
  assert.deepEqual(await options(next(p)), wizardList.filter(n => !known.includes(n)).sort());
  await next(p).selectOption("Ray of Frost");
  assert(await finish(p).isEnabled());
}

async function rested(user, id) {
  // Native confirmation on 2014 sheets returns before the transaction completes.
  const deadline = Date.now() + 8000;
  let saved;
  do {
    saved = await request(path(user, id), user);
    if (!saved.slotsUsed?.mapValue.fields?.["1"]) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  } while (Date.now() < deadline);
  assert.deepEqual(saved.slotsUsed.mapValue.fields ?? {}, {});
  assert.deepEqual(saved.spellCasts.mapValue.fields ?? {}, {});
  assert.equal(saved.currentHp.integerValue, saved.maxHp.integerValue);
  assert.equal(saved.tempHp.integerValue, "0");
  assert.equal(saved.notes.stringValue, "Keep");
  return saved;
}

async function rows(p, expected) {
  const names = p.locator(".sh-spell:not([data-spell-source]) .sh-spell-name");
  await names.first().waitFor();
  assert.deepEqual(await names.evaluateAll(nodes => nodes.map(n => n.firstChild.textContent.trim()).sort()), [...expected].sort());
}

async function mobileRest(p, player, dm) {
  const id = "locked-wizard";
  const doc = path(player, id);
  const campaignId = "wizard-rest-" + Date.now();
  await request("campaigns/" + campaignId, dm, {
    ownerId: dm.localId, members: [dm.localId, player.localId], memberNames: {}, name: "Wizard Rest",
    level: 1, createdAt: Date.now(), settings: { ruleset: "5e-2024", freeEdit: false, rest: { playersMayRest: true } },
  });
  const seed = await request(doc, player, { ...wizard(player), campaignId,
    magicInitiate: { ability: "int", cantrip1: "Mending", cantrip2: "Minor Illusion", spell: "Grease" } });
  await p.goto(base + "/sheet/" + id + "?tab=spells");
  await choose(p, cantrips);
  await b(dialog(p), "Schließen").click();
  await dialog(p).waitFor({ state: "hidden" });
  assert.deepEqual(await request(doc, player), seed, "cancel must not rest or swap");

  await choose(p, cantrips);
  // A concurrent DM edit leaves the selected pair legal but invalidates the original list.
  const changed = ["Fire Bolt", "Light", "Message"];
  await request(doc + "?updateMask.fieldPaths=spells", dm, { spells: [...changed, ...book] });
  await finish(p).click();
  await dialog(p).getByRole("alert").filter({ hasText: /geändert/ }).waitFor();
  const stale = await request(doc, player);
  assert.deepEqual(strings(stale.spells), [...changed, ...book]);
  assert.deepEqual(stale.slotsUsed, seed.slotsUsed);
  assert.deepEqual(stale.currentHp, seed.currentHp);
  await b(dialog(p), "Schließen").click();
  await p.locator(".sh-spell-name").filter({ hasText: /^Message$/ }).waitFor();
  await choose(p, changed);
  await shot(p, "wizard-rest", dialog(p));
  await finish(p).click();
  await dialog(p).waitFor({ state: "hidden" });
  const saved = await rested(player, id);
  assert.deepEqual(strings(saved.spells), [...swap(changed), ...book]);
  assert.deepEqual(saved.preparedSpells, seed.preparedSpells);
  assert.deepEqual(saved.magicInitiate, seed.magicInitiate);
  await p.reload();
  await rows(p, [...swap(changed), ...prepared]);

  await request(doc + "?updateMask.fieldPaths=slotsUsed", player, { slotsUsed: { 1: 1 } });
  await rest(p).click();
  assert.equal(await old(p).inputValue(), "");
  await finish(p).click();
  await dialog(p).waitFor({ state: "hidden" });
  assert.deepEqual((await rested(player, id)).spells, saved.spells, "default rest keeps all spells");
  console.log("PASS 390px locked campaign: cancel, stale list, one swap, feat and preparation, reload, no swap");
}

async function secondaryRest(p, user) {
  const id = "cleric-wizard";
  const doc = path(user, id);
  const starter = { ...wizard(user), className: "Cleric", maxHp: 10, background: "Soldier",
    savingThrows: ["wis", "cha"], features: ["Divine Order: Protector"], spells: cleric, spellCasts: { Bless: 1 } };
  delete starter.preparedSpells;
  await request(doc, user, starter);
  await p.goto(base + "/sheet/" + id + "?tab=spells");

  // Create a genuine second track through advancement. Both classes know Light.
  await b(p, "Level Up").click();
  await p.locator(".lu-row").filter({ has: p.getByText("Wizard", { exact: true }) }).click();
  const d = p.getByRole("dialog", { name: "Stufenaufstieg" });
  await b(d, "Weiter").click();
  await b(d, "Weiter").click();
  for (const [label, names] of [["Cantrips", cantrips], ["Grad 1", book]]) {
    await b(d, label).click();
    for (const name of names) await d.locator(".bld-spell-main").getByText(name, { exact: true }).click();
  }
  const prep = d.locator(".bld-options").filter({ hasText: "Vorbereiten" });
  for (const name of prepared) await b(prep, name).click();
  await b(d, "Weiter").click();
  await b(d, "Aufsteigen").click();
  await d.waitFor({ state: "hidden" });
  await p.reload();
  const source = p.getByLabel("Zauberklasse");
  assert.equal(await source.inputValue(), "Cleric");
  const before = await request(doc, user);
  const track = saved => saved.progression.mapValue.fields.secondary.mapValue.fields.Wizard.mapValue.fields;
  assert.equal(before.slotsUsed.mapValue.fields["1"].integerValue, "1");
  await choose(p, cantrips);
  await finish(p).click();
  await dialog(p).waitFor({ state: "hidden" });
  const saved = await rested(user, id);
  assert.deepEqual(strings(saved.spells), cleric);
  assert.deepEqual(strings(track(saved).spells), swap(strings(track(before).spells)));
  assert.deepEqual(track(saved).preparedSpells, track(before).preparedSpells);
  assert.deepEqual(saved.progression.mapValue.fields.levels, before.progression.mapValue.fields.levels);
  await p.reload();
  await rows(p, cleric);
  await source.selectOption("Wizard");
  await rows(p, [...swap(cantrips), ...prepared]);
  console.log("PASS desktop Cleric / Wizard: only Wizard exchanged Light, spellbook and preparation retained");
}

async function legacyRest(p, user) {
  const id = "legacy-wizard";
  const seed = await request(path(user, id), user, { ...wizard(user), ruleset: "5e-2014" });
  await p.goto(base + "/sheet/" + id + "?tab=spells");
  const [confirm] = await Promise.all([p.waitForEvent("dialog"), rest(p).click()]);
  assert.equal(confirm.type(), "confirm");
  assert.match(confirm.message(), /^Lange Rast/);
  assert.equal(await dialog(p).count(), 0);
  const saved = await rested(user, id);
  assert.deepEqual(saved.spells, seed.spells);
  assert.deepEqual(saved.preparedSpells, seed.preparedSpells);
  await p.reload();
  await rows(p, [...cantrips, ...prepared]);
  console.log("PASS 2014 Wizard: ordinary confirmation, no exchange, rest persisted");
}

try {
  const [mobile, player] = await account("wizard-player", 390);
  const [desktop, dm] = await account("wizard-dm", 1440);
  await mobileRest(mobile, player, dm);
  await secondaryRest(desktop, dm);
  await legacyRest(desktop, dm);
  assert.deepEqual(errors, []);
} catch (error) {
  for (const context of browser.contexts()) for (const p of context.pages()) {
    await p.screenshot({ path: out + "/" + p.viewportSize().width + "-wizard-rest-failed.png" });
    console.error(p.url(), errors, (await p.locator("body").innerText()).slice(-1000));
  }
  throw error;
} finally {
  await browser.close();
}
