// Emulator-only regression for pre-migration sheets. Loading them must not rewrite edition tags.
import assert from "node:assert/strict";
import { account, b, base, browser, errors, request, strings } from "./spell-test-session.mjs";

try {
  const [page, player] = await account("legacy-tag", 390);
  await page.locator("select.locale-switch").selectOption("en");
  const path = id => "users/" + player.localId + "/characters/" + id;
  const seed = async (id, fields) => {
    await request(path(id), { idToken: "owner" }, {
      ownerId: player.localId, name: id, level: 1, ruleset: "2014", species: "Human", background: "Acolyte",
      abilities: { str: 10, dex: 14, con: 14, int: 16, wis: 14, cha: 10 },
      maxHp: 8, currentHp: 2, tempHp: 1, ac: 12, speed: 30, skillProficiencies: [], equipment: [],
      spells: [], features: [], ...fields,
    });
    await page.goto(base + "/sheet/" + id);
  };

  const spells = ["Fire Bolt", "Light", "Mage Hand", "Shield", "Magic Missile", "Sleep", "Mage Armor", "Alarm", "Find Familiar"];
  await seed("old-wizard", { className: "Wizard", spells, preparedSpells: spells.slice(3, 7),
    slotsUsed: { 1: 1 }, spellCasts: { Shield: 1 }, savingThrows: ["int", "wis"] });
  await b(page, "☀ Long rest").click();
  await page.getByText("Long rest complete", { exact: true }).first().waitFor();
  const saved = await request(path("old-wizard"), player);
  assert.equal(saved.ruleset.stringValue, "2014");
  assert.deepEqual(strings(saved.spells), spells);
  assert.deepEqual(saved.slotsUsed.mapValue.fields ?? {}, {});
  assert.equal(saved.currentHp.integerValue, "8");

  await seed("old-hunter", { className: "Ranger", subclass: "Hunter", level: 15,
    hunterChoices: { prey: "Giant Killer" }, savingThrows: ["str", "dex"] });
  await b(page, "Choose Hunter options").click();
  const dialog = page.getByRole("dialog", { name: "Hunter options", exact: true });
  await dialog.waitFor();
  for (const value of ["Steel Will", "Volley", "Uncanny Dodge"]) {
    assert.equal(await dialog.locator('option[value="' + value + '"]').count(), 1);
  }
  assert.equal(await dialog.locator('option[value="Giant Killer"]').count(), 0, "keep existing Hunter’s Prey");
  assert.equal((await request(path("old-hunter"), player)).ruleset.stringValue, "2014");
  assert.deepEqual(errors, []);
  console.log("PASS legacy 2014 Wizard rest and Hunter choices without migration");
} finally {
  await browser.close();
}
