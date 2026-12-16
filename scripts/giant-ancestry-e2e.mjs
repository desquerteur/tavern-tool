// Signed-in demo-tavern only. Pass ../shots/giant-ancestry as argv[2].
import assert from "node:assert/strict";
import { completeEquipment } from "./builder-equipment.mjs";
import { account, b, base, browser, errors, request, shot, strings } from "./spell-test-session.mjs";

const key = "Giant Ancestry";
const names = { Cloud: "Jaunt", Fire: "Burn", Frost: "Chill", Hill: "Tumble", Stone: "Endurance", Storm: "Thunder" };
const dice = { Fire: "1d10", Frost: "1d6", Stone: "1d12+2", Storm: "1d8" };
const tags = choice => [key + " (Goliath)", ...(choice ? [key + ": " + choice + " (Goliath)"] : [])];
const pathFor = (owner, id) => "users/" + owner.localId + "/characters/" + id;
const action = page => b(page, key + " einsetzen");
const row = page => page.locator(".sh-use").filter({ has: action(page) });
const pip = (page, n, spent) => b(page, key + " " + n + (spent ? " verbraucht" : " frei"));

async function show(page, id) {
  await page.goto(base + "/sheet/" + id + "?tab=actions");
  await page.getByText("Aktionen im Kampf", { exact: true }).waitFor();
}

async function build(page, owner) {
  const next = b(page, "Weiter →");
  const select = page.getByLabel(key, { exact: true });
  const step = label => page.locator(".bld-step").filter({ hasText: label }).click();
  async function pick(label, button) {
    await page.locator(".bld-choice-head").getByText(label, { exact: true }).click();
    await b(page, button).click();
  }
  await page.goto(base + "/builder?level=1");
  await page.getByRole("button", { name: /Regeln 2024/ }).click();
  await next.click();
  await pick("Fighter", "Klasse wählen");
  await page.getByLabel("Fighting Style", { exact: true }).selectOption("Defense");
  await b(page, "History").click();
  await b(page, "Perception").click();
  await next.click();
  await pick("Goliath", "Spezies wählen");
  assert.equal(await select.inputValue(), "");
  assert(await next.isDisabled(), "new Goliaths must choose their ancestry");
  const values = await select.evaluate(el => Array.from(el.options, o => o.value).filter(Boolean));
  assert.deepEqual(values.sort(), Object.keys(names).sort());
  await select.selectOption("Cloud");
  await shot(page, "ancestry-builder", page.locator(".bld-options").filter({ has: select }));
  await next.click();
  await page.getByRole("tab", { name: "Point Buy" }).click();
  await next.click();
  await pick("Soldier", "Hintergrund wählen");
  await b(page.locator(".bld-bonus-row").nth(0), "Strength").click();
  await b(page.locator(".bld-bonus-row").nth(1), "Constitution").click();
  await next.click();
  await completeEquipment(page);
  await next.click();
  await page.locator("#bld-name").fill("Kora");
  await b(page, "Speichern").click();
  await page.waitForURL("**/sheet/*");
  const id = new URL(page.url()).pathname.split("/").at(-1);
  const path = pathFor(owner, id);
  async function verify(name) {
    const saved = await request(path, owner);
    assert.equal(saved.name.stringValue, name);
    assert.equal(saved.species.stringValue, "Goliath");
    assert.equal(saved.ruleset.stringValue, "5e-2024");
    assert.deepEqual(strings(saved.features).filter(f => f.startsWith(key)).sort(), tags("Cloud"));
    return saved;
  }
  await verify("Kora");
  await page.goto(base + "/builder/" + id);
  await step("Spezies");
  assert.equal(await select.inputValue(), "Cloud");
  await step("Fertig");
  await page.locator("#bld-name").fill("Thara");
  await b(page, "Speichern").click();
  await page.waitForURL(base + "/sheet/" + id);
  const initial = await verify("Thara");
  await show(page, id);
  return { page, owner, path, initial };
}

async function seed(page, owner, id, choice, overrides = {}) {
  const path = pathFor(owner, id);
  // Only fixture creation is privileged. Reads and concurrent edits use the player.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, species: "Goliath", ruleset: "5e-2024",
    background: "Sage", className: "Warlock", level: 2, savingThrows: ["wis", "cha"],
    abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 10, cha: 16 },
    features: ["Pact Magic", ...tags(choice)], equipment: [], skillProficiencies: [],
    spells: ["Light", "Armor of Agathys"], notes: "Keep", usesUsed: { custom: 2 },
    maxHp: 18, currentHp: 8, tempHp: 5, speed: 35, ac: 12, ...overrides,
  });
  await show(page, id);
  return { page, owner, path, initial };
}

async function check({ path, owner, initial }, spent, rested = false) {
  const saved = await request(path, owner);
  const counters = fields => Object.fromEntries(Object.entries(fields.usesUsed?.mapValue.fields ?? {})
    .map(([k, v]) => [k, Number(v.integerValue)]));
  assert.deepEqual(counters(saved), { ...counters(initial), ...(spent && { [key]: spent }) }, path);
  for (const field of ["species", "features", "abilities", "progression", "notes", "speed", "spells", "maxHp"]) {
    assert.deepEqual(saved[field], initial[field], path + ": " + field);
  }
  assert.deepEqual(saved.currentHp, rested ? initial.maxHp : initial.currentHp);
  assert.equal(Number(saved.tempHp?.integerValue ?? 0), rested ? 0 : Number(initial.tempHp?.integerValue ?? 0));
}

async function preview(page, choice) {
  await action(page).click();
  const dialog = page.getByRole("dialog", { name: key, exact: true });
  assert.equal(await dialog.getByRole("heading").innerText(), choice + "’s " + names[choice]);
  const roll = dialog.getByText(/^Wurf:/);
  if (dice[choice]) assert.equal(await roll.innerText(), "Wurf: " + dice[choice]);
  else assert.equal(await roll.count(), 0);
  const critical = dialog.getByRole("checkbox", { name: /Kritischer Treffer/ });
  if (choice === "Fire" || choice === "Frost") {
    assert(!(await critical.isChecked()));
    await critical.check();
    assert.equal(await roll.innerText(), choice === "Frost" ? "Wurf: 2d6" : "Wurf: 2d10");
    if (choice === "Fire") await critical.uncheck();
  } else assert.equal(await critical.count(), 0);
  return dialog;
}

async function finish(dialog, label) {
  await b(dialog, label).click();
  await dialog.waitFor({ state: "hidden" });
}

async function gates(page, owner) {
  await seed(page, owner, "Unchosen", null);
  await pip(page, 1, false).waitFor(); // Existing manual counter, not a default benefit.
  assert.equal(await action(page).count(), 0);
  for (const [id, overrides] of [["Legacy", { ruleset: "5e-2014" }], ["Elf", { species: "Elf" }]]) {
    await seed(page, owner, id, "Cloud", overrides);
    assert.equal(await action(page).count(), 0, id);
    assert.equal(await pip(page, 1, false).count(), 0, id);
  }
}

async function cloud(page, owner) {
  const sheet = await build(page, owner);
  await pip(page, 2, false).waitFor();
  assert.equal(await row(page).locator(".sh-box").count(), 2);
  await shot(page, "ancestry-action", row(page));
  const dialog = await preview(page, "Cloud");
  assert.match(await dialog.innerText(), /30 ft/);
  await shot(page, "ancestry-cloud", dialog);
  await finish(dialog, "Abbrechen");
  await check(sheet, 0);
  await finish(await preview(page, "Cloud"), "Einsetzen");
  await page.reload();
  await pip(page, 1, true).waitFor();
  await check(sheet, 1);
}

async function stale(page, owner) {
  const sheet = await seed(page, owner, "Storm", "Storm");
  const dialog = await preview(page, "Storm");
  const features = ["Pact Magic", ...tags("Frost")];
  await request(sheet.path + "?updateMask.fieldPaths=features", owner, { features });
  await b(dialog, "Einsetzen").click();
  await dialog.getByRole("alert").waitFor();
  const saved = await request(sheet.path, owner);
  assert.deepEqual(strings(saved.features), features);
  assert.deepEqual(saved.usesUsed, sheet.initial.usesUsed, "a stale benefit must not spend a use");
}

async function rests(page, owner) {
  // PB +3 from total level; neither class alone would grant a third use.
  const sheet = await seed(page, owner, "Frost", "Frost", { level: 5, progression: {
    order: ["Warlock", "Sorcerer"], levels: { Warlock: 2, Sorcerer: 3 }, last: "Sorcerer",
    secondary: { Sorcerer: { subclass: "Draconic Sorcery", features: ["Font of Magic"], spells: ["Fire Bolt"] } },
  } });
  await pip(page, 3, false).waitFor();
  assert.equal(await row(page).locator(".sh-box").count(), 3);
  for (let use = 1; use <= 3; use++) {
    const dialog = await preview(page, "Frost");
    if (use === 1) await shot(page, "ancestry-frost", dialog);
    await finish(dialog, "Einsetzen");
    await pip(page, use, true).waitFor();
    await check(sheet, use);
  }
  assert(await action(page).isDisabled());
  await b(page, "☾ Kurze Rast").click();
  await finish(page.getByRole("dialog", { name: "Kurze Rast", exact: true }), "Rast beenden");
  assert(await action(page).isDisabled());
  await check(sheet, 3);
  await b(page, "☀ Lange Rast").click();
  await pip(page, 1, false).waitFor();
  await check(sheet, 0, true);
  assert(await action(page).isEnabled());
}

try {
  const [mobile, player] = await account("giant-mobile", 390);
  await cloud(mobile, player);
  const [desktop, owner] = await account("giant", 1440);
  await gates(desktop, owner);
  for (const choice of ["Fire", "Hill", "Stone"]) {
    const sheet = await seed(desktop, owner, choice, choice);
    await finish(await preview(desktop, choice), "Einsetzen");
    await pip(desktop, 1, true).waitFor();
    await check(sheet, 1);
  }
  await stale(desktop, owner);
  await rests(desktop, owner);
  assert.deepEqual(errors, []);
  console.log("Giant Ancestry passed: builder, rename, gates, six benefits, cancel, stale choice, PB, reload and rests.");
} finally {
  await browser.close();
}
