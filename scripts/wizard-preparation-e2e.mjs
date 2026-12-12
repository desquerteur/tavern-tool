// Signed-in demo-tavern regression. Run with Vite and the isolated Auth/Firestore emulators.
import assert from "node:assert/strict";
import { account, b, base, browser, errors, out, request, shot, strings } from "./spell-test-session.mjs";

const cantrips = ["Fire Bolt", "Light", "Mage Hand"];
const book = ["Shield", "Magic Missile", "Sleep", "Mage Armor", "Alarm", "Find Familiar"];
const track = doc => doc.progression.mapValue.fields.secondary.mapValue.fields.Wizard.mapValue.fields;
const sorted = names => [...names].sort();

async function advance(p, prepared) {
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
}

async function rows(p, expected) {
  const names = p.locator(".sh-spell:not([data-spell-source]) .sh-spell-name");
  await names.first().waitFor();
  assert.deepEqual(await names.evaluateAll(nodes => nodes.map(n => n.firstChild.textContent.trim()).sort()), sorted(expected));
}

async function prepare(edition, width) {
  const [p, user] = await account("preparation-" + edition, width);
  const id = "cleric-wizard-" + edition;
  const path = "users/" + user.localId + "/characters/" + id;
  const legacy = edition === 2014;
  // INT 14 gives three prepared spells in 2014, versus four in 2024, at Wizard 1.
  const initial = book.slice(0, legacy ? 3 : 4);
  const changed = [...initial.slice(1), "Alarm"];
  const cleric = ["Guidance", "Sacred Flame", "Light", "Command", "Guiding Bolt",
    ...(legacy ? ["Healing Word"] : ["Bless", "Cure Wounds"])];
  await request(path, user, {
    ownerId: user.localId, name: "Rin", className: "Cleric", level: 1, ruleset: "5e-" + edition,
    species: "Human", background: "Soldier", abilities: { str: 10, dex: 14, con: 14, int: 14, wis: 14, cha: 10 },
    maxHp: 10, currentHp: 4, tempHp: 1, ac: 12, speed: 30, slotsUsed: { 1: 1 }, spellCasts: { Bless: 1 },
    skillProficiencies: [], savingThrows: ["wis", "cha"], equipment: [], notes: "Keep", spells: cleric,
    ...(legacy ? { subclass: "Life Domain", features: [] } : { features: ["Divine Order: Protector"] }),
  });
  await p.goto(base + "/sheet/" + id + "?tab=spells");
  await advance(p, initial);
  await p.reload();
  const source = p.getByLabel("Zauberklasse");
  const open = b(p, "Zauber vorbereiten");
  const d = p.getByRole("dialog", { name: "Wizard · Zauber vorbereiten", exact: true });
  const clericRows = legacy ? [...cleric, "Bless", "Cure Wounds"] : cleric;
  assert.equal(await source.inputValue(), "Cleric");
  assert.equal(await open.count(), 0);
  await rows(p, clericRows);
  await source.selectOption("Wizard");
  await rows(p, [...cantrips, ...initial]);
  const before = await request(path, user);
  assert.deepEqual(sorted(strings(track(before).spells)), sorted([...cantrips, ...book]));
  assert.deepEqual(sorted(strings(track(before).preparedSpells)), sorted(initial));

  async function swap() {
    await open.click();
    await d.waitFor();
    assert.equal(await d.locator("button[aria-pressed]").count(), book.length);
    for (const name of book) {
      assert.equal(await b(d, name).getAttribute("aria-pressed"), String(initial.includes(name)), name);
    }
    assert(await b(d, "Alarm").isDisabled(), "cannot exceed the Wizard class limit");
    await b(d, "Shield").click();
    await b(d, "Alarm").click();
    assert.equal(await b(d, "Alarm").getAttribute("aria-pressed"), "true");
    assert(await b(d, "Shield").isDisabled());
  }
  await swap();
  await b(d, "Schließen").click();
  await d.waitFor({ state: "hidden" });
  assert.deepEqual(await request(path, user), before, "cancel must discard the draft");

  await swap();
  await shot(p, "wizard-preparation-" + edition, d);
  await b(d, "Auswahl speichern").click();
  await d.waitFor({ state: "hidden" });
  const saved = await request(path, user);
  assert.deepEqual(sorted(strings(track(saved).preparedSpells)), sorted(changed));
  // No rest, starter edit, spellbook rewrite or other progression change.
  const expected = structuredClone(before);
  track(expected).preparedSpells = track(saved).preparedSpells;
  delete expected.updatedAt;
  delete saved.updatedAt;
  assert.deepEqual(saved, expected);
  await p.reload();
  assert.equal(await source.inputValue(), "Cleric");
  await rows(p, clericRows);
  await source.selectOption("Wizard");
  await rows(p, [...cantrips, ...changed]);
  console.log("PASS", edition, width + "px: Cleric / Wizard preparation cap, cancel, isolated save and reload");
}

try {
  await prepare(2024, 390);
  await prepare(2014, 1440);
  assert.deepEqual(errors, []);
} catch (error) {
  for (const context of browser.contexts()) for (const p of context.pages()) {
    await p.screenshot({ path: out + "/" + p.viewportSize().width + "-wizard-preparation-failed.png" });
    console.error(p.url(), errors, (await p.locator("body").innerText()).slice(-1000));
  }
  throw error;
} finally {
  await browser.close();
}
