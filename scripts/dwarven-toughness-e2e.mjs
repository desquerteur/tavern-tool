// Signed-in creation and round-trip rebuild on the isolated demo-tavern emulators.
import assert from "node:assert/strict";
import { completeEquipment } from "./builder-equipment.mjs";
import { account, b, base, browser, errors, request, shot, strings } from "./spell-test-session.mjs";

async function verify(old) {
  const [page, owner] = await account("toughness-" + (old ? "legacy" : "revised"), old ? 1440 : 390);
  await page.locator("select.locale-switch").selectOption("en");
  await page.locator('html[lang="en"]').waitFor();
  const dwarf = old ? "Hill Dwarf" : "Dwarf";
  const other = old ? "Rock Gnome" : "Orc";
  const choose = old ? "Choose race" : "Choose species";
  const step = name => page.locator(".bld-step").filter({ hasText: name }).click();
  const pick = async (name, action) => {
    await page.locator(".bld-choice-head").getByText(name, { exact: true }).click();
    await b(page, action).click();
  };
  const next = b(page, "Next →");
  await page.goto(base + "/builder?level=1");
  await page.getByRole("button", { name: old ? /Rules 2014/ : /Rules 2024/ }).click();
  await next.click();
  await pick("Fighter", "Choose class");
  await page.getByLabel("Fighting Style", { exact: true }).selectOption("Defense");
  await b(page, "History").click();
  await b(page, "Perception").click();
  await next.click();
  await pick(dwarf, choose);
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
  await page.locator("#bld-name").fill("Bera");
  let id;
  for (const [index, species] of [dwarf, other, dwarf].entries()) {
    if (index) {
      await page.goto(base + "/builder/" + id);
      await step(old ? "Race" : "Species");
      await b(page.locator(".bld-picked"), "Change").click();
      await pick(species, choose);
      await step("Finish");
    }
    await b(page, "Save").click();
    await page.waitForURL("**/sheet/*");
    id ??= new URL(page.url()).pathname.split("/").at(-1);
    const path = "users/" + owner.localId + "/characters/" + id;
    const saved = await request(path, owner);
    assert.equal(saved.species.stringValue, species);
    const con = Number(saved.abilities.mapValue.fields.con.integerValue);
    const expected = 10 + Math.floor((con - 10) / 2) + Number(species === dwarf) + (index ? 4 : 0);
    assert.equal(Number(saved.maxHp.integerValue), expected, species + " maximum");
    assert.equal(Number(saved.currentHp.integerValue), expected - (index ? 2 : 0), species + " HP");
    if (species === dwarf) {
      const traits = strings(saved.features);
      assert(traits.includes("Dwarven Toughness (" + dwarf + ")"));
      assert(traits.includes("Stonecunning (" + dwarf + ")"));
    }
    if (!index) {
      // Preserve a table adjustment and two points of damage through both edits.
      await request(path + "?updateMask.fieldPaths=maxHp&updateMask.fieldPaths=currentHp", owner,
        { maxHp: expected + 4, currentHp: expected + 2 });
    }
  }
  const hp = page.getByRole("button", { name: /^Hit Points [0-9]+ of / });
  await shot(page, "toughness-rebuild", hp);
  console.log("Dwarven Toughness passed", dwarf, "creation and both rebuild directions");
  await page.close();
}

try {
  await verify(false);
  await verify(true);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
