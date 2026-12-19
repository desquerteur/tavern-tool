// Signed-in demo-tavern only. Pass ../shots/concentration-policy as argv[2].
// A DM changes the policy while another member has the Hit Points dialog open.
import assert from "node:assert/strict";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

async function run(width) {
  const [page, player] = await account("focus-player-" + width, width);
  const [dmPage, dm] = await account("focus-dm-" + width, width);
  for (const p of [page, dmPage]) await p.locator("select.locale-switch").selectOption("en");
  await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));

  const campaignId = "focus-" + player.localId;
  const party = "campaigns/" + campaignId;
  const path = id => "users/" + player.localId + "/characters/" + id;
  const ids = ["Automatic", "Manual"];
  const admin = { idToken: "owner" };
  await request(party, admin, {
    ownerId: dm.localId, members: [dm.localId, player.localId], memberNames: {}, name: "Focus party",
    level: 13, settings: { ruleset: "5e-2024" },
    characterRefs: ids.map(id => ({ uid: player.localId, characterId: id, name: id })),
  });
  const initial = new Map();
  for (const id of ids) {
    initial.set(id, await request(path(id), admin, {
      ownerId: player.localId, campaignId, name: id, ruleset: "5e-2024", level: 13, className: "Warlock",
      species: "Elf", background: "Soldier", equipment: [], notes: "Keep these notes.",
      features: ["Pact Magic", "Eldritch Mind (Eldritch Invocation)"], spells: ["Darkness"],
      savingThrows: ["wis", "cha"], skillProficiencies: ["History"],
      abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 16, cha: 16 },
      maxHp: 94, currentHp: 90, tempHp: 8, ac: 14, speed: 30, exhaustion: 0,
      deathSaves: { success: 0, fail: 0 }, spellCasts: { Darkness: 1 }, concentration: "Darkness",
    }));
  }

  async function policy(choice) {
    await dmPage.goto(base + "/campaigns/" + campaignId + "?setup=1&step=3");
    const wizard = dmPage.getByRole("dialog", { name: "Campaign settings" });
    const area = wizard.getByRole("switch", { name: "Concentration saves on damage" });
    await area.waitFor();
    assert.equal(await area.isChecked(), choice !== "on");
    if (choice === "All off") await b(wizard, choice).click();
    else await area.setChecked(choice === "on");
    assert.equal(await area.isChecked(), choice === "on");
    assert.equal(await wizard.getByRole("switch", { name: "Roll benefits and rerolls" }).isChecked(), choice !== "All off");
    await wizard.locator(".wiz-steps button").nth(5).click();
    await b(wizard, "Save").click();
    await b(wizard, "Done").waitFor();
    const settings = (await request(party, player)).settings.mapValue.fields.automation.mapValue.fields;
    assert.equal(settings.defaultOn.booleanValue, choice !== "All off");
    assert.equal(settings.overrides.mapValue.fields?.concentration?.booleanValue, choice === "off" ? false : undefined);
  }

  async function open(id, faces) {
    await page.goto(base + "/sheet/" + id + "?tab=actions");
    await page.getByRole("heading", { name: id, exact: true }).waitFor();
    await page.evaluate(async values => {
      const { onRoll } = await import("/src/lib/rollEvents.ts");
      window.focusProbe = { draws: 0, events: [] };
      const random = Math.random;
      // Count every dice draw, including an unexpected retry or an unannounced manual roll.
      Math.random = () => {
        if (!new Error().stack.includes("/src/lib/dice.ts")) return random();
        return ((values[window.focusProbe.draws++] ?? 1) - 0.5) / 20;
      };
      onRoll(event => window.focusProbe.events.push(event));
    }, faces);
  }

  const dialog = page.getByRole("dialog", { name: "Change Hit Points" });
  const section = dialog.getByRole("region", { name: "Concentration" });
  const line = section.locator("p[aria-live]");
  const success = dialog.getByTestId("concentration-success");
  const failure = dialog.getByTestId("concentration-failure");
  const damage = b(dialog, "Damage");
  const amount = dialog.getByLabel("Amount");
  async function preview(n) {
    await page.getByRole("button", { name: /^Hit Points \d+/ }).click();
    await amount.fill(String(n));
    await section.getByText("Concentration · Darkness", { exact: true }).waitFor();
  }
  async function automatic() {
    await section.locator('[data-testid="eldritch-mind-mode"][data-mode="auto"]').waitFor();
    await success.waitFor({ state: "detached" });
    assert.equal(await failure.count(), 0);
    assert(await damage.isEnabled());
  }
  async function unselected() {
    await success.waitFor();
    for (const input of [success, failure]) {
      assert.equal(await input.getAttribute("type"), "radio");
      assert.equal(await input.isChecked(), false);
    }
    assert(await damage.isDisabled(), "no damage until the player reports a result");
    assert(await b(dialog, "Heal").isEnabled(), "healing does not require a save");
  }
  async function stored(id, hp, tempHp, concentration) {
    const saved = await request(path(id), player);
    delete saved.updatedAt;
    assert.deepEqual(saved, {
      ...initial.get(id), currentHp: { integerValue: String(hp) }, tempHp: { integerValue: String(tempHp) },
      concentration: { stringValue: concentration },
    }, id + ": HP and spell saved together, unrelated fields unchanged");
  }
  async function apply(id, hp, tempHp, concentration, expectedRolls) {
    await damage.click();
    await dialog.waitFor({ state: "hidden" });
    await stored(id, hp, tempHp, concentration);
    const { draws, events } = await page.evaluate(() => window.focusProbe);
    assert.equal(draws, expectedRolls.flat().length, id + ": exact dice count");
    assert.equal(events.length, expectedRolls.length, id + ": exact roll event count");
    for (const [i, event] of events.entries()) {
      assert.equal(event.kind, "save");
      assert.equal(event.campaignId, campaignId);
      assert.equal(event.result.mode, "adv");
      assert.deepEqual(event.result.rolls.map(d => d.value), expectedRolls[i]);
    }
  }

  // A legacy campaign with no automation object defaults to one automatic save per source.
  await open("Automatic", [3, 18, 2, 4]);
  await preview(3);
  await automatic();
  await apply("Automatic", 90, 5, "Darkness", [[3, 18]]);
  await preview(7);
  await automatic();
  await apply("Automatic", 88, 0, "", [[3, 18], [2, 4]]);

  await open("Manual", []);
  await preview(25);
  await automatic();
  await policy("off");
  await unselected();
  assert.match(await line.innerText(), /\+2 · DC 12 · Advantage · Eldritch Mind/);
  await failure.check();
  assert(await damage.isEnabled());
  await amount.fill("26");
  await unselected();
  assert.match(await line.innerText(), /\+2 · DC 13 · Advantage · Eldritch Mind/);
  await shot(page, "manual-save", section);
  await success.check();
  await policy("on");
  await automatic();
  await policy("All off");
  await unselected();
  const opt = dialog.getByTestId("manual-eldritch-mind");
  await opt.waitFor();
  assert.equal(await opt.isChecked(), false);
  assert.match(await line.innerText(), /DC 13 · Normal/);
  await opt.check();
  assert.match(await line.innerText(), /DC 13 · Advantage · Eldritch Mind/);
  await success.check();
  await stored("Manual", 90, 8, "Darkness");
  await apply("Manual", 72, 0, "Darkness", []);

  await preview(3);
  await unselected();
  assert.equal(await opt.isChecked(), false);
  await success.check();
  await failure.check();
  assert.equal(await success.isChecked(), false);
  await apply("Manual", 69, 0, "", []);
  await page.close();
  await dmPage.close();
}

try {
  for (const width of [390, 1440]) await run(width);
  assert.deepEqual(errors, []);
  console.log("Concentration policy passed: automatic and manual success/failure, no manual dice or events, live DM changes, All off and independent roll benefits at 390 and 1440.");
} finally {
  await browser.close();
}
