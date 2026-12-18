// Signed-in demo-tavern only. Run: node scripts/tiefling-e2e.mjs ../shots/tiefling
import assert from "node:assert/strict";
import { completeEquipment } from "./builder-equipment.mjs";
import { account, b, base, browser, errors, request, shot, strings } from "./spell-test-session.mjs";

async function verify(width, lineage, legacy = false) {
  const species = "Tiefling";
  const prefix = legacy ? "Infernal Legacy" : "Fiendish Legacy";
  const [page, owner] = await account("legacy-" + lineage + "-" + width + "-" + legacy, width);
  const language = page.locator("select.locale-switch");
  await language.selectOption("en");
  await page.locator('html[lang="en"]').waitFor();
  const next = b(page, "Next →");
  const pick = async (name, action) => {
    await page.locator(".bld-choice-head").getByText(name, { exact: true }).click();
    await b(page, action).click();
  };
  await page.goto(base + "/builder?level=5");
  await page.getByRole("button", { name: legacy ? /Rules 2014/ : /Rules 2024/ }).click();
  await next.click();
  await pick("Fighter", "Choose class");
  await page.getByLabel("Fighting Style", { exact: true }).selectOption("Defense");
  for (const skill of ["History", "Acrobatics"]) await b(page, skill).click();
  await b(page, "Champion").click();
  await next.click();
  await pick(species, legacy ? "Choose race" : "Choose species");

  const choice = page.locator('select[name="tieflingLineage"]');
  const casting = page.locator('select[name="tieflingAbility"]');
  const size = page.locator('select[name="tieflingSize"]');
  if (legacy) {
    assert.equal(await choice.count() + await casting.count() + await size.count(), 0);
  } else {
    assert(await next.isDisabled());
    await choice.selectOption(lineage);
    await casting.selectOption("wis");
    assert(await next.isDisabled());
    await size.selectOption("Small");
    await shot(page, lineage + "-choices", choice);
  }
  await next.click();
  await page.getByRole("tab", { name: "Point buy" }).click();
  await next.click();
  await pick(legacy ? "Acolyte" : "Soldier", "Choose background");
  if (!legacy) {
    await b(page.locator(".bld-bonus-row").nth(0), "Strength").click();
    await b(page.locator(".bld-bonus-row").nth(1), "Constitution").click();
  }
  await next.click();
  await completeEquipment(page);
  await next.click();
  await page.locator("#bld-name").fill("Ember");
  await b(page, "Save").click();
  await page.waitForURL("**/sheet/*");
  const id = new URL(page.url()).pathname.split("/").at(-1);
  const read = () => request("users/" + owner.localId + "/characters/" + id, owner);
  const saved = await read();
  assert.equal(saved.ruleset.stringValue, legacy ? "5e-2014" : "5e-2024");
  assert.equal(saved.species.stringValue, species);
  assert.equal(Number(saved.level.integerValue), 5);
  assert.equal(Number(saved.speed.integerValue), 30);

  const markers = strings(saved.features).filter(f => f.startsWith("Fiendish Legacy:"));
  assert.deepEqual(markers, legacy ? [] : ["Fiendish Legacy: " + lineage + " | wis | Small (Tiefling)"]);
  assert.deepEqual(strings(saved.spells), []);
  await page.goto(base + "/sheet/" + id + "?tab=spells");
  const section = page.locator(".sh-tiefling");
  const [cantrip, third, fifth, resistance] = {
    Abyssal: ["Poison Spray", "Ray of Sickness", "Hold Person", "Poison"],
    Chthonic: ["Chill Touch", "False Life", "Ray of Enfeeblement", "Necrotic"],
    Infernal: ["Fire Bolt", "Hellish Rebuke", "Darkness", "Fire"],
  }[lineage];
  await section.getByText(prefix, { exact: false }).first().waitFor();
  const body = await section.innerText();
  assert(body.includes((legacy ? "Medium" : "Small") + " · Resistance: " + resistance));
  assert(body.includes(legacy ? "Charisma" : "Wisdom"));
  const rows = section.locator('[data-spell-source="tiefling"]');
  assert.equal(await rows.count(), legacy ? 3 : 4);
  for (const name of ["Thaumaturgy", ...(legacy ? [] : [cantrip]), third, fifth]) {
    assert.equal(await rows.filter({ hasText: name }).count(), 1);
  }
  if (lineage === "Infernal") {
    assert.equal(await rows.filter({ hasText: third }).locator(".dmg").innerText(), legacy ? "3d10" : "2d10");
  }
  if (legacy) {
    await rows.filter({ hasText: third }).locator(".sh-spell-main").click();
    const detail = page.getByRole("dialog");
    await detail.getByText("Infernal Legacy · Level 2 spell", { exact: true }).waitFor();
    assert(!(await detail.innerText()).includes("Using a Higher-Level Spell Slot"));
    await b(detail, "Close").click();
  }
  await shot(page, (legacy ? "old-" : "") + lineage + "-spells", section);
  for (const [level, name] of [[3, third], [5, fifth]]) {
    const row = rows.filter({ hasText: name });
    await b(row, "Cast").click();
    const dialog = page.getByRole("dialog");
    await dialog.locator('[data-tiefling-free="' + name + '"]').click();
    await dialog.waitFor({ state: "hidden" });
    const data = await read();
    assert.equal(Number(data.usesUsed.mapValue.fields[prefix + " " + level].integerValue), 1);
    assert.deepEqual(data.slotsUsed?.mapValue.fields ?? {}, {});
    assert.deepEqual(data.features, saved.features);
    await page.reload();
    await row.getByText(/expended/i).waitFor();
    assert(await b(row, "Cast").isDisabled());
  }
  await language.selectOption("de");
  await section.getByText(legacy ? /Infernalisches Erbe/ : /Unholdisches Erbe/).first().waitFor();
  await page.close();
}

// The same Warlock spell can be paid from class slots in either edition,
// but the 2014 racial row itself must never offer the Pact slot.
async function payment(legacy) {
  const [page, owner] = await account("rebuke-" + legacy, 390);
  const path = "users/" + owner.localId + "/characters/Rebuke";
  const spell = "Hellish Rebuke";
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: "Rebuke", level: 3, ruleset: legacy ? "5e-2014" : "5e-2024",
    species: "Tiefling", className: "Warlock", background: "Acolyte", skillProficiencies: [],
    abilities: { str: 10, dex: 14, con: 12, int: 16, wis: 12, cha: 14 },
    maxHp: 24, currentHp: 24, tempHp: 0, ac: 14, speed: 30, savingThrows: ["wis", "cha"],
    features: legacy ? ["Pact Magic"] : ["Pact Magic", "Fiendish Legacy: Infernal | int | Small (Tiefling)"],
    spells: [spell], usesUsed: { custom: 2 }, equipment: [], notes: "",
  });
  await page.locator("select.locale-switch").selectOption("en");
  await page.goto(base + "/sheet/Rebuke?tab=spells");
  const section = page.locator(".sh-tiefling");
  const cast = b(section.locator(".sh-spell").filter({ hasText: spell }), "Cast");
  const dialog = page.getByRole("dialog");
  await cast.click();
  const free = dialog.locator('[data-tiefling-free="Hellish Rebuke"]');
  await free.waitFor();
  const pact = dialog.getByRole("button", { name: /^Pact · Level 2/ });
  if (legacy) {
    assert.equal(await pact.count(), 0);
    await free.click();
    await dialog.waitFor({ state: "hidden" });
    assert(await cast.isDisabled());
    const classRow = page.locator(".sh-spell:not([data-spell-source])").filter({ hasText: spell });
    assert.equal(await classRow.locator(".dmg").innerText(), "2d10");
    await b(classRow, "Cast").click();
  } else {
    await pact.click();
    await dialog.waitFor({ state: "hidden" });
  }
  await page.locator(".sh-spell:not([data-spell-source])").filter({ hasText: spell }).getByText(legacy ? /Cast 2×/ : /Cast 1×/).waitFor();
  const current = await request(path, owner);
  assert.equal(Number(current.slotsUsed.mapValue.fields.pact.integerValue), 1);
  assert.deepEqual(current.spells, initial.spells);
  if (legacy) assert.equal(Number(current.usesUsed.mapValue.fields["Infernal Legacy 3"].integerValue), 1);
  else assert.deepEqual(current.usesUsed, initial.usesUsed);
  await page.close();
}

try {
  await payment(true);
  await payment(false);
  await verify(390, "Infernal", true);
  await verify(390, "Infernal");
  await verify(1440, "Abyssal");
  await verify(390, "Chthonic");
  assert.deepEqual(errors, []);
  console.log("PASS Tiefling creation and casting in both editions");
} finally {
  await browser.close();
}
