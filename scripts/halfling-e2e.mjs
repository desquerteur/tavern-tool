// Local demo-tavern only. Force faces only during the synchronous save click.
import assert from "node:assert/strict";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

async function verify(width, legacy) {
  const [page, owner] = await account("luck-" + width + "-" + legacy, width);
  const path = "users/" + owner.localId + "/characters/Luck";
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: "Luck", ruleset: legacy ? "5e-2014" : "5e-2024",
    species: legacy ? "Lightfoot Halfling" : "Halfling", className: "Rogue", level: 1,
    abilities: { str: 10, dex: 16, con: 12, int: 10, wis: 10, cha: 10 },
    background: "Acolyte", equipment: [], spells: [], features: [], skillProficiencies: [],
    savingThrows: ["dex", "int"], speed: legacy ? 25 : 30, ac: 13, currentHp: 9, maxHp: 9, tempHp: 0,
  });
  const locale = page.locator("select.locale-switch");
  await locale.selectOption("en");
  await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off" })));
  await page.goto(base + "/sheet/Luck?tab=actions");
  await page.getByText("Actions in combat", { exact: true }).waitFor();
  const luck = page.getByRole("checkbox", { name: /Reroll a natural 1/ });
  const brave = page.getByRole("checkbox", { name: /Advantage on the next save/ });
  if (!(await luck.isVisible())) await b(page, "Skills").click();
  const save = page.locator(".sh-saves button.sh-row").filter({ hasText: "WIS" });
  const roll = faces => save.evaluate(async (button, values) => {
    const { onRoll } = await import("/src/lib/rollEvents.ts");
    const results = [];
    const stop = onRoll(event => results.push(event.result));
    const previous = Math.random;
    try {
      Math.random = () => ((values.shift() ?? 10) - 0.5) / 20;
      button.click();
      return results;
    } finally { Math.random = previous; stop(); }
  }, faces);
  assert.equal((await roll([1]))[0].nat1, true);
  await luck.check();
  await brave.check();
  await shot(page, legacy ? "lucky" : "luck", luck.locator(".."));
  const events = await roll([1, 13, 20]);
  assert.equal(events.length, 1);
  assert.equal(events[0].mode, "adv");
  assert.deepEqual(events[0].rolls.map(d => [d.value, d.kept]), [[1, false], [13, false], [20, true]]);
  assert.equal(events[0].nat20, true);
  assert(!(await brave.isChecked()));
  const [second] = await roll([1, 1]);
  assert.equal(second.mode, "normal");
  assert.equal(second.nat1, true);
  assert.equal(second.rolls.length, 2);
  await locale.selectOption("de");
  assert(await page.getByRole("checkbox", { name: /Halblingsglück/ }).isChecked());
  assert.deepEqual(await request(path, owner), initial);
  await page.close();
}

try {
  await verify(390, false);
  await verify(1440, true);
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
