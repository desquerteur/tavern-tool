// Signed-in demo-tavern only. Run: node scripts/dragonborn-e2e.mjs ../shots/dragonborn
import assert from "node:assert/strict";
import { completeEquipment } from "./builder-equipment.mjs";
import { account, b, base, browser, errors, request, shot, strings } from "./spell-test-session.mjs";

const key = "Breath Weapon";
const colors = ["Black", "Blue", "Brass", "Bronze", "Copper", "Gold", "Green", "Red", "Silver", "White"];
const marker = color => "Draconic Ancestry: " + color + " (Dragonborn)";
const pathFor = (owner, id) => "users/" + owner.localId + "/characters/" + id;
const ancestry = page => page.getByLabel("Draconic Ancestry", { exact: true });
const action = (page, de = false) => b(page, de ? "Odemwaffe einsetzen" : "Use Breath Weapon");
const events = page => page.evaluate(() => window.sheetEvents);
const step = (page, name) => page.locator(".bld-step").filter({ hasText: name }).click();
const spent = saved => Number(saved.usesUsed?.mapValue.fields?.[key]?.integerValue ?? 0);

async function locale(page, lang) {
  await page.locator("select.locale-switch").selectOption(lang);
  await page.locator('html[lang="' + lang + '"]').waitFor();
}

async function show(page, id) {
  await page.goto(base + "/sheet/" + id + "?tab=actions");
  await page.getByText("Actions in combat", { exact: true }).waitFor();
  await page.evaluate(async () => {
    const { onRoll } = await import("/src/lib/rollEvents.ts");
    window.sheetEvents = [];
    onRoll(event => window.sheetEvents.push(event));
  });
}

async function save(page, owner, old, name, color) {
  await page.locator("#bld-name").fill(name);
  await b(page, "Save").click();
  await page.waitForURL("**/sheet/*");
  const id = new URL(page.url()).pathname.split("/").at(-1);
  const path = pathFor(owner, id);
  const saved = await request(path, owner);
  assert.equal(saved.name.stringValue, name);
  assert.equal(saved.species.stringValue, "Dragonborn");
  assert.equal(saved.ruleset.stringValue, old ? "5e-2014" : "5e-2024");
  const features = strings(saved.features);
  assert(features.includes("Breath Weapon (Dragonborn)"));
  assert.deepEqual(features.filter(f => f.startsWith("Draconic Ancestry:")), color ? [marker(color)] : []);
  return { id, path, saved };
}

async function build(page, owner, old) {
  const next = b(page, "Next →");
  async function pick(name, button) {
    await page.locator(".bld-choice-head").getByText(name, { exact: true }).click();
    await b(page, button).click();
  }
  await page.goto(base + "/builder?level=1");
  await page.getByRole("button", { name: old ? /Rules 2014/ : /Rules 2024/ }).click();
  await next.click();
  await pick("Fighter", "Choose class");
  await page.getByLabel("Fighting Style", { exact: true }).selectOption("Defense");
  await b(page, "History").click();
  await b(page, "Perception").click();
  await next.click();
  await pick("Dragonborn", old ? "Choose race" : "Choose species");
  const select = ancestry(page);
  assert.equal(await select.inputValue(), "");
  assert(await next.isDisabled(), "new Dragonborn need an explicit ancestry");
  assert.deepEqual((await select.evaluate(el => Array.from(el.options, o => o.value).filter(Boolean))).sort(), colors);
  await select.selectOption("Black");
  const panel = page.locator(".bld-options").filter({ has: select });
  assert.match(await panel.innerText(), /Damage Resistance: Acid/);
  assert.match(await panel.innerText(), /30 × 5 ft line · DEX save/);
  if (!old) {
    await locale(page, "de");
    assert.equal(await page.getByLabel("Drakonische Abstammung", { exact: true }).inputValue(), "Black");
    assert.match(await page.locator("option[value=Black]").textContent(), /Schwarz · Säure/);
    await locale(page, "en");
  }
  await shot(page, "ancestry", panel);
  await next.click();
  await page.getByRole("tab", { name: "Point buy" }).click();
  await next.click();
  await pick(old ? "Acolyte" : "Soldier", "Choose background");
  if (!old) {
    await b(page.locator(".bld-bonus-row").nth(0), "Strength").click();
    await b(page.locator(".bld-bonus-row").nth(1), "Constitution").click();
  }
  await next.click();
  await completeEquipment(page);
  await next.click();
  const { id } = await save(page, owner, old, "Ardis", "Black");
  await page.goto(base + "/builder/" + id);
  await step(page, old ? "Race" : "Species");
  assert.equal(await select.inputValue(), "Black");
  await select.selectOption("Green");
  assert.match(await panel.innerText(), old ? /15 ft cone · CON save/ : /DEX save/);
  await step(page, "Finish");
  const edited = await save(page, owner, old, "Kora", "Green");
  assert.equal(edited.id, id);
  return edited;
}

async function preview(page, old, shape, de = false) {
  await action(page, de).click();
  const dialog = page.getByRole("dialog", { name: de ? "Odemwaffe" : key, exact: true });
  await dialog.waitFor();
  if (old) {
    assert.equal(await dialog.getByRole("radio").count(), 0);
    assert((await dialog.innerText()).includes(shape === "cone" ? "15 ft cone" : "30 × 5 ft line"));
  } else {
    assert.equal(await dialog.getByRole("radio").count(), 2);
    assert(await b(dialog, de ? "Schaden würfeln" : "Roll damage").isDisabled());
    await dialog.locator('input[type=radio][value="' + shape + '"]').check();
  }
  return dialog;
}

async function finish(dialog, label) {
  await b(dialog, label).click();
  await dialog.waitFor({ state: "hidden" });
}

async function createdSheet(page, owner, old) {
  const { id, path, saved } = await build(page, owner, old);
  await show(page, id);
  const dc = 10 + Math.floor((Number(saved.abilities.mapValue.fields.con.integerValue) - 10) / 2);
  const dice = old ? "2d6" : "1d10";
  const saveText = (old ? "CON" : "DEX") + " save DC " + dc;
  const row = page.locator(".sh-use").filter({ has: action(page) });
  await shot(page, "action", row);
  assert.equal(await row.locator(".sh-box").count(), old ? 1 : 2);
  await finish(await preview(page, old, "cone"), "Cancel");
  assert.deepEqual(await request(path, owner), saved);
  assert.deepEqual(await events(page), []);
  if (!old) await locale(page, "de");
  const dialog = await preview(page, old, old ? "cone" : "line", !old);
  assert((await dialog.innerText()).includes(old ? "2d6 Poison · " + saveText : "1d10 Gift · GES-Rettungswurf SG " + dc));
  await shot(page, "breath", dialog);
  await finish(dialog, old ? "Roll damage" : "Schaden würfeln");
  const toast = page.locator(".sh-toast");
  const total = Number(await toast.locator(".sh-toast-total").innerText());
  const half = Math.floor(total / 2);
  assert((await toast.innerText()).includes((old ? "On success: " : "Bei Erfolg: ") + half));
  await b(toast, old ? "Close" : "Schließen").click();
  const log = page.getByRole("tabpanel").locator(".sh-log");
  await page.getByRole("tab", { name: "Extras", exact: true }).click();
  if (!old) {
    assert.match(await log.innerText(), /Odemwaffe · Gift/);
    assert.match(await log.innerText(), /Linie \(30 × 5 Fuß\)/);
    await locale(page, "en");
  }
  const shape = old ? "15 ft cone" : "30 × 5 ft line";
  assert.deepEqual(await log.locator(":scope > *").allTextContents(), [
    String(total), "Breath Weapon · Poison", [dice, shape, saveText, "On success: " + half].join(" · "),
  ]);
  await shot(page, "history", log);
  const rolls = await events(page);
  assert.equal(rolls.length, 1);
  assert.equal(rolls[0].kind, "damage");
  assert.equal(rolls[0].label, "Breath Weapon · Poison");
  assert.equal(rolls[0].result.expression, dice);
  assert.equal(rolls[0].result.total, total);
  await show(page, id);
  await b(page, "Breath Weapon 1 expended").waitFor();
  const used = await request(path, owner);
  assert.equal(spent(used), 1);
  assert.deepEqual(used.features, saved.features);
  assert.deepEqual(used.currentHp, saved.currentHp);

  // Simulate an existing, pre-automation sheet. Renaming must not invent an ancestry.
  const features = strings(saved.features).filter(f => f !== marker("Green"));
  await request(path + "?updateMask.fieldPaths=features", owner, { features });
  await show(page, id);
  await b(page, "Breath Weapon 1 expended").waitFor();
  assert.equal(await action(page).count(), 0);
  await page.goto(base + "/builder/" + id);
  await step(page, old ? "Race" : "Species");
  assert.equal(await ancestry(page).inputValue(), "");
  await step(page, "Finish");
  const renamed = await save(page, owner, old, "Unchosen", null);
  assert.equal(renamed.id, id);
  assert.equal(spent(renamed.saved), 1);
}

async function resources(page, owner, old) {
  const id = old ? "Legacy" : "Revised";
  const path = pathFor(owner, id);
  const features = ["Pact Magic", "Breath Weapon (Dragonborn)", marker("Black")];
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, species: "Dragonborn", ruleset: old ? "5e-2014" : "5e-2024",
    background: "Sage", className: "Warlock", level: old ? 6 : 5, savingThrows: ["wis", "cha"],
    abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 10, cha: 16 },
    features, equipment: [], skillProficiencies: [], spells: [], notes: "Keep", usesUsed: { custom: 2 },
    maxHp: 25, currentHp: 8, tempHp: 5, speed: 30, ac: 12,
    ...(!old && { progression: {
      order: ["Warlock", "Sorcerer"], levels: { Warlock: 2, Sorcerer: 3 }, last: "Sorcerer",
      secondary: { Sorcerer: { subclass: "Draconic Sorcery", features: ["Font of Magic"], spells: ["Fire Bolt"] } },
    } }),
  });
  async function check(count, rested = false) {
    const saved = await request(path, owner);
    assert.equal(spent(saved), count);
    assert.deepEqual(saved.usesUsed.mapValue.fields.custom, initial.usesUsed.mapValue.fields.custom);
    for (const field of ["features", "species", "abilities", "progression", "notes", "maxHp"]) {
      assert.deepEqual(saved[field], initial[field], id + ": " + field);
    }
    assert.deepEqual(saved.currentHp, rested ? initial.maxHp : initial.currentHp);
    assert.equal(Number(saved.tempHp.integerValue), rested ? 0 : 5);
  }
  await show(page, id);
  const max = old ? 1 : 3;
  for (let n = 1; n <= max; n++) {
    const dialog = await preview(page, old, n === 2 ? "cone" : "line");
    assert((await dialog.innerText()).includes((old ? "3d6" : "2d10") + " Acid · DEX save DC 13"));
    await finish(dialog, "Roll damage");
    await b(page, "Breath Weapon " + n + " expended").waitFor();
    await check(n);
  }
  assert(await action(page).isDisabled());
  assert.equal((await events(page)).length, max);
  await b(page, "☾ Short rest").click();
  await finish(page.getByRole("dialog", { name: "Short rest", exact: true }), "Finish rest");
  await check(old ? 0 : max);
  assert.equal(await action(page).isEnabled(), old);
  if (old) await finish(await preview(page, true, "line"), "Roll damage");
  await b(page, "☀ Long rest").click();
  await b(page, "Breath Weapon 1 available").waitFor();
  await check(0, true);
  assert(await action(page).isEnabled());

  // A concurrent ancestry change must not spend a use or announce damage.
  const before = await events(page);
  const dialog = await preview(page, old, "line");
  const changed = [...features.slice(0, -1), marker("White")];
  await request(path + "?updateMask.fieldPaths=features", owner, { features: changed });
  await b(dialog, "Roll damage").click();
  await dialog.getByRole("alert").waitFor();
  const saved = await request(path, owner);
  assert.deepEqual(strings(saved.features), changed);
  assert.equal(spent(saved), 0);
  assert.deepEqual(await events(page), before);
}

try {
  for (const [width, old] of [[390, false], [1440, true]]) {
    const [page, owner] = await account("dragon-" + width, width);
    page.setDefaultTimeout(8000);
    await locale(page, "en");
    await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
    await createdSheet(page, owner, old);
    await resources(page, owner, old);
    await page.close();
    console.log("Dragonborn passed", width, old ? "2014" : "2024");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
