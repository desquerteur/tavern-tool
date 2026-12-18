// Local emulator only. A real member watches a DM change one of two campaigns.
import assert from "node:assert/strict";
import { account, base, browser, errors, request } from "./spell-test-session.mjs";

try {
  const [page, player] = await account("automation-player", 1440);
  const [dmPage, dm] = await account("automation-dm", 390);
  await page.locator("select.locale-switch").selectOption("en");
  await dmPage.locator("select.locale-switch").selectOption("en");
  const a = "auto-a-" + player.localId;
  const b = "auto-b-" + player.localId;
  const campaign = {
    ownerId: dm.localId, members: [dm.localId, player.localId], memberNames: {}, name: "Automation party",
    level: 1, characterRefs: [], settings: { ruleset: "5e-2024" },
  };
  const path = id => "campaigns/" + id;
  const sheet = id => "users/" + player.localId + "/characters/" + id;
  for (const id of [a, b]) {
    await request(path(id), dm, campaign);
    await request(sheet(id), { idToken: "owner" }, {
      ownerId: player.localId, campaignId: id, name: "Luck", ruleset: "5e-2024", species: "Halfling",
      className: "Rogue", level: 1, abilities: { str: 10, dex: 16, con: 12, int: 10, wis: 10, cha: 10 },
      background: "Acolyte", equipment: [], spells: [], features: [], skillProficiencies: [],
      savingThrows: ["dex", "int"], speed: 30, ac: 13, currentHp: 9, maxHp: 9, tempHp: 0,
    });
  }
  const open = async id => {
    await page.goto(base + "/sheet/" + id + "?tab=actions");
    await page.getByText("Actions in combat", { exact: true }).waitFor();
  };
  const automatic = page.getByRole("checkbox", { name: /Reroll a natural 1 once/, checked: true });
  const manual = page.getByRole("checkbox", { name: /next roll only/ });
  const settings = base + "/campaigns/" + a + "?setup=1&step=3";
  const wizard = dmPage.getByRole("dialog", { name: "Campaign settings" });
  const switchRolls = wizard.getByRole("switch", { name: "Roll benefits and rerolls" });
  const change = async (choice, previous) => {
    await dmPage.goto(settings);
    await switchRolls.waitFor();
    assert.equal(await switchRolls.isChecked(), previous);
    if (choice === "rolls") await switchRolls.check();
    else await wizard.getByRole("button", { name: choice, exact: true }).click();
    assert.equal(await switchRolls.isChecked(), choice !== "All off");
    const areaSwitches = wizard.getByRole("group", { name: "Automation", exact: true }).getByRole("switch");
    const states = await areaSwitches.evaluateAll(nodes => nodes.map(node => node.checked));
    assert(states.length > 0);
    assert.equal(states.filter(Boolean).length, choice === "rolls" ? 1 : choice === "All on" ? states.length : 0);
    await wizard.locator(".wiz-steps button").nth(5).click();
    await wizard.getByRole("button", { name: "Save", exact: true }).click();
    await wizard.getByRole("button", { name: "Done", exact: true }).waitFor();
    const data = (await request(path(a), player)).settings.mapValue.fields.automation.mapValue.fields;
    assert.equal(data.defaultOn.booleanValue, choice === "All on");
    assert.equal(data.overrides.mapValue.fields?.rolls?.booleanValue, choice === "rolls" ? true : undefined);
  };
  await page.goto(settings);
  await page.getByText("Automation party", { exact: true }).first().waitFor();
  assert.equal(await page.locator(".wiz").count(), 0, "members must not get DM setup via a deep link");
  await open(a);
  await automatic.waitFor();
  await change("All off", true);
  await manual.waitFor();
  assert.equal(await manual.isChecked(), false);
  await manual.check();
  await page.locator(".sh-saves button.sh-row").filter({ hasText: "WIS" }).click();
  assert.equal(await manual.isChecked(), false);
  await change("rolls", false);
  await automatic.waitFor();
  await change("All off", true);
  await manual.waitFor();
  await open(b);
  await automatic.waitFor();
  await open(a);
  await manual.waitFor();
  assert.equal(await manual.isChecked(), false);
  await change("All on", false);
  await automatic.waitFor();
  assert.deepEqual(errors, []);
  console.log("PASS live campaign changes, one-shot choice, isolation and reload");
} finally {
  await browser.close();
}
