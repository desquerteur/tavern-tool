// Signed-in demo-tavern only. Pass the screenshot directory as argv[2].
import { chooseElf } from "./builder-elf.mjs";
import assert from "node:assert/strict";
import { keepStartingClass } from "./advance-starter.mjs";
import { completeEquipment } from "./builder-equipment.mjs";
import { account, b, base, browser, errors, request, shot, strings } from "./spell-test-session.mjs";

const potent = "Potent Spellcasting";
const blessed = "Blessed Strikes";
const fury = "Elemental Fury";
const divine = "Divine Strike";
const primal = "Primal Strike";
const path = (owner, id) => "users/" + owner.localId + "/characters/" + id;
const region = (root, title) => root.getByRole("region", { name: title, exact: true });
const radio = (root, name) => root.getByRole("radio", { name, exact: true });

async function choose(page, root, next, title, strike, choice) {
  const section = region(root, title);
  await section.waitFor();
  assert.equal(await section.getByRole("radio").count(), 2);
  assert(await next.isDisabled(), title + " is required");
  const other = choice === strike ? potent : strike;
  await radio(section, other).check();
  await radio(section, choice).check();
  assert(!await radio(section, other).isChecked());
  assert(await next.isEnabled());
  await shot(page, title.replaceAll(" ", "-") + "-" + choice.replaceAll(" ", "-"), section);
}

function checkFeatures(field, order, title, choice) {
  const features = strings(field);
  assert(features.includes(order), "keep the level 1 order");
  assert.deepEqual(features.filter(f => f.startsWith(blessed + ":") || f.startsWith(fury + ":")), [title + ": " + choice]);
}

async function actions(page, strike) {
  await page.reload();
  const desktop = page.viewportSize().width === 1440;
  if (!desktop) await page.getByRole("tab", { name: "Aktionen", exact: true }).click();
  const panel = desktop ? page.locator(".sh-actions-card") : page.getByRole("tabpanel");
  await panel.getByText("Aktionen im Kampf", { exact: true }).waitFor();
  const section = region(panel, strike);
  await section.waitFor();
  const types = strike === divine ? ["Necrotic", "Radiant"] : ["Cold", "Fire", "Lightning", "Thunder"];
  for (const type of types) {
    assert(await b(section, type + " 1d8").isEnabled(), type + " uses class level, not total level");
    assert(await b(section, type + " kritisch 2d8").isEnabled());
  }
  assert.equal(await region(panel, strike === divine ? primal : divine).count(), 0);
}

async function fillSpells(root) {
  const free = root.locator(".bld-spell:not(.on) .bld-spell-main:enabled");
  for (let i = 0; i < 20 && await free.count(); i++) await free.first().click();
  assert.equal(await free.count(), 0, "spell picks capped");
}

async function build(page, owner, edition) {
  await page.goto(base + "/builder?level=7");
  const next = b(page, "Weiter →");
  const pick = async (label, action) => {
    await page.locator(".bld-choice-head").filter({ has: page.getByText(label, { exact: true }) }).click();
    await b(page, action).click();
  };
  await page.getByRole("button", { name: new RegExp("Regeln " + edition) }).click();
  await next.click();
  await pick("Druid", "Klasse wählen");
  for (const skill of ["Animal Handling", "Nature"]) await b(page, skill).click();
  await b(page, "Circle of the Land").click();
  if (edition === 2014) {
    await page.getByLabel("Heimatgelände").waitFor();
    assert.equal(await region(page, fury).count(), 0);
    assert.equal(await radio(page, potent).count(), 0);
    return;
  }
  await page.getByLabel("Landtyp").selectOption("Arid");
  await radio(page, "Warden").check();
  await choose(page, page, next, fury, primal, primal);
  await next.click();
  await pick("Elf", "Spezies wählen");
  await chooseElf(page);
  await next.click();
  await page.getByRole("tab", { name: "Point Buy" }).click();
  await next.click();
  await pick("Soldier", "Hintergrund wählen");
  await b(page.locator(".bld-bonus-row").nth(0), "Strength").click();
  await b(page.locator(".bld-bonus-row").nth(1), "Constitution").click();
  await next.click();
  await completeEquipment(page);
  await next.click();
  await page.locator(".bld-spell-main").first().waitFor();
  await fillSpells(page);
  await page.locator(".bld-spell-tab").last().click();
  await fillSpells(page);
  await next.click();
  await page.locator("#bld-name").fill("Elemental Druid");
  await b(page, "Speichern").click();
  await page.waitForURL("**/sheet/*");
  const id = new URL(page.url()).pathname.split("/").at(-1);
  const saved = await request(path(owner, id), owner);
  assert.equal(saved.level.integerValue, "7");
  checkFeatures(saved.features, "Primal Order: Warden", fury, primal);
  await actions(page, primal);
}

async function advance(page, owner, mixed) {
  const id = mixed ? "secondary" : "primary";
  const doc = path(owner, id);
  const clericOrder = "Divine Order: Protector";
  const druidOrder = "Primal Order: Warden";
  // Only the pre-existing multiclass fixture needs emulator admin; all play and reads use the owner.
  await request(doc, mixed ? { idToken: "owner" } : owner, {
    ownerId: owner.localId, name: "Cleric " + id, ruleset: "5e-2024", className: "Cleric",
    subclass: "Life Domain", level: mixed ? 14 : 6, species: "Elf", background: "Soldier",
    abilities: { str: 12, dex: 12, con: 14, int: 10, wis: 16, cha: 10 },
    maxHp: 45, currentHp: 33, tempHp: 0, ac: 13, speed: 30, equipment: [], notes: "Keep",
    skillProficiencies: ["Insight", "Religion"], savingThrows: ["wis", "cha"],
    features: mixed ? [clericOrder, blessed + ": " + divine] : [clericOrder],
    spells: ["Guidance", "Sacred Flame", "Light", "Thaumaturgy", "Command", "Guiding Bolt", "Healing Word"],
    ...(mixed && { progression: {
      order: ["Cleric", "Druid"], levels: { Cleric: 8, Druid: 6 }, last: "Cleric",
      secondary: { Druid: {
        subclass: "Circle of the Land", landTerrain: "Arid", features: [druidOrder],
        spells: ["Starry Wisp", "Druidcraft", "Mending", "Entangle", "Goodberry", "Fog Cloud"],
      } },
    } }),
  });
  await page.goto(base + "/sheet/" + id);
  await b(page, "Level Up").click();
  if (mixed) await page.locator(".lu-row").filter({ has: page.getByText("Druid", { exact: true }) }).click();
  else await keepStartingClass(page);
  const dialog = page.getByRole("dialog", { name: "Stufenaufstieg", exact: true });
  const next = b(dialog, "Weiter");
  await next.click(); // Fixed HP
  if (mixed) await choose(page, dialog, next, fury, primal, potent);
  else await choose(page, dialog, next, blessed, divine, divine);
  await next.click();
  await dialog.locator(".bld-spell-main").first().waitFor();
  await fillSpells(dialog);
  await next.click();
  await b(dialog, "Aufsteigen").click();
  await dialog.waitFor({ state: "hidden" });
  const saved = await request(doc, owner);
  assert.equal(saved.level.integerValue, mixed ? "15" : "7");
  checkFeatures(saved.features, clericOrder, blessed, divine);
  await actions(page, divine);
  if (!mixed) return;

  const progression = saved.progression.mapValue.fields;
  assert.equal(progression.levels.mapValue.fields.Druid.integerValue, "7");
  checkFeatures(progression.secondary.mapValue.fields.Druid.mapValue.fields.features, druidOrder, fury, potent);
  await page.getByRole("tab", { name: "Zauber", exact: true }).click();
  for (const [cls, name] of [["Cleric", "Sacred Flame"], ["Druid", "Starry Wisp"]]) {
    await page.getByLabel("Zauberklasse").selectOption(cls);
    const row = page.locator(".sh-spell-main").filter({ hasText: name });
    assert.equal((await row.innerText()).includes(potent), cls === "Druid");
    await row.click();
    const detail = page.getByRole("dialog", { name, exact: true });
    const text = await detail.innerText();
    assert.equal(text.includes(potent), cls === "Druid", "Potent Spellcasting stays with its class");
    if (cls === "Druid") {
      assert.match(text, /3d8\+3\b/, "cantrip scales with total level and adds Wisdom");
      assert(text.includes("Potent Spellcasting · WEI +3"));
      await shot(page, "potent-cantrip", detail);
    }
    await b(detail, "Schließen").click();
  }
}

try {
  const [desktop, first] = await account("power-builder", 1440);
  await build(desktop, first, 2024);
  await build(desktop, first, 2014);
  const [mobile, second] = await account("power-advance", 390);
  await advance(mobile, second, false);
  await advance(mobile, second, true);
  assert.deepEqual(errors, []);
  console.log("Class powers passed: creation, legacy exclusion, primary and secondary advancement, actions and cantrip details.");
} finally {
  await browser.close();
}
