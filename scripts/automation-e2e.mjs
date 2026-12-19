// Local emulator only. A real member watches a DM change one of two campaigns.
import assert from "node:assert/strict";
import { account, base, browser, errors, request, shot } from "./spell-test-session.mjs";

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
    const ruleset = id === a ? "5e-2024" : "5e-2014";
    await request(path(id), dm, { ...campaign, settings: { ruleset } });
    await request(path(id), { idToken: "owner" }, {
      ...campaign, settings: { ruleset }, characterRefs: [{ uid: player.localId, characterId: id, name: "Luck" }],
    });
    await request(sheet(id), { idToken: "owner" }, {
      ownerId: player.localId, campaignId: id, name: "Luck", ruleset, species: id === a ? "Halfling" : "Lightfoot Halfling",
      className: "Rogue", level: 1, abilities: { str: 10, dex: 16, con: 12, int: 10, wis: 10, cha: 10 },
      background: "Acolyte", equipment: [], spells: [], features: [], skillProficiencies: [],
      savingThrows: ["dex", "int"], speed: 30, ac: 13, currentHp: 1, maxHp: 9, tempHp: 3, exhaustion: 0,
      items: [{ id: "p1", name: "Potion of Healing", qty: id === a ? 3 : 1, category: "gear", srd: "potion-of-healing" }],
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
    assert.equal(states.length, 11);
    // New areas append after the existing ones, so older order-based checks stay valid.
    const names = await areaSwitches.evaluateAll(nodes => nodes.map(node => node.closest("label")?.querySelector("b")?.textContent));
    assert.deepEqual(names.slice(-5), ["Rest recovery", "Spell slot spending", "Class self-healing", "Temporary HP grants", "Concentration saves on damage"]);
    if (choice === "rolls") await shot(dmPage, "automation", wizard.getByRole("group", { name: "Automation", exact: true }));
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
  const encounter = path(a) + "/state/initiative";
  const tracker = base + "/campaigns/" + a + "?tab=initiative";
  const fighter = dmPage.locator(".combatant.player").first();
  const panel = dmPage.locator(".spell-damage");
  const setupFight = async () => {
    await request(encounter, dm, { turn: 0, round: 1, combatants: [
      { id: "p", name: "Scout", hp: 1, maxHp: 10, initiative: 19, isPlayer: true, conditions: [], ac: 15 },
      { id: "m", name: "Owl", hp: 5, maxHp: 5, initiative: 10, isPlayer: false, conditions: [], ac: 12 },
    ] });
    await dmPage.goto(tracker);
    await fighter.waitFor();
  };
  const potion = async (id, on) => {
    await page.goto(base + "/sheet/" + id + "?tab=inventory");
    await page.locator(".inv-name").filter({ hasText: "Potion of Healing" }).click();
    const use = page.locator(".item-use");
    await use.locator(".item-use-effect").filter({ hasText: id === a ? /Bonus Action/ : / · Action$/ }).waitFor();
    if (on) {
      await use.getByLabel("Own roll").fill("5");
      await use.getByRole("button", { name: "Apply", exact: true }).click();
      await page.locator(".sh-toast-detail").filter({ hasText: id === a ? "+5 HP (roll 5)" : "+5 HP (roll 5) · Last one used" }).waitFor();
    } else {
      await use.getByText(/DM turned off/).waitFor();
      assert.equal(await use.getByRole("button", { name: "Drink & roll" }).count(), 0);
      await use.getByRole("button", { name: "Use up one" }).click();
      await page.locator(".sh-toast-detail").filter({ hasText: /One used/ }).waitFor();
    }
    const saved = await request(sheet(id), player);
    assert.equal(Number(saved.currentHp.integerValue), on ? 6 : 1);
    if (id === b) assert.equal(saved.items.arrayValue.values?.length ?? 0, 0);
    else assert.equal(Number(saved.items.arrayValue.values[0].mapValue.fields.qty.integerValue), on ? 1 : 2);
  };
  const monster = async on => {
    const box = dmPage.locator(".monster-actions");
    await dmPage.locator("summary").filter({ hasText: "Monster actions" }).click();
    await box.getByRole("searchbox").fill("Wolf");
    await box.locator(".monster-matches strong").getByText("Wolf", { exact: true }).click();
    if (on) {
      await box.locator(".monster-attack .primary").first().click();
      await box.locator(".monster-result").waitFor();
      await shot(dmPage, "monster", box);
    } else {
      await box.locator(".monster-manual-dice").first().waitFor();
      assert.equal(await box.locator(".monster-attack button").count(), 0);
      assert.equal(await box.getByRole("button", { name: /Add to initiative/ }).count(), 0);
    }
    await box.getByRole("searchbox").fill("Ankheg");
    await box.locator(".monster-matches strong").getByText("Ankheg", { exact: true }).click();
    const recharge = box.locator(".monster-recharge");
    await recharge.waitFor();
    if (on) {
      await recharge.locator("button[data-recharge]").first().click();
      const status = recharge.locator("[data-recharge-result]");
      await status.waitFor();
      const face = Number((await status.locator("strong").innerText()).split(": ").pop());
      assert(Number.isInteger(face) && face >= 1 && face <= 6);
      assert.equal(await status.getAttribute("data-recharge-result"), face === 6 ? "success" : "failure");
      await shot(dmPage, "recharge", recharge);
    } else {
      assert.equal(await recharge.locator("button").count(), 0);
      assert.match(await recharge.locator("code").first().innerText(), /1d6: 6/);
    }
    await dmPage.locator("summary").filter({ hasText: "Monster actions" }).click();
  };
  await open(a);
  await automatic.waitFor();
  await change("All off", true);
  await manual.waitFor();
  assert.equal(await manual.isChecked(), false);
  const overview = base + "/campaigns/" + a;
  const partyRest = dmPage.locator(".camp-rest");
  await dmPage.goto(overview);
  const check = partyRest.getByRole("checkbox", { name: "Luck" });
  await check.check();
  const link = partyRest.getByRole("link", { name: "Open sheet" });
  assert.equal(await link.getAttribute("href"), "/sheet/" + player.localId + "/" + a);
  await partyRest.getByRole("button", { name: "Long rest" }).click();
  assert.equal(await check.isChecked(), false);
  await check.check();
  await shot(dmPage, "manual-party-rest", partyRest);
  await dmPage.reload();
  await check.waitFor();
  assert.equal(await check.isChecked(), false);
  assert.equal(Number((await request(sheet(a), player)).currentHp.integerValue), 1);
  await setupFight();
  assert.equal(await panel.count(), 0);
  assert.equal(await dmPage.getByTestId("area-damage").count(), 0);
  await fighter.locator(".dmg").click();
  await fighter.locator(".hp-info").getByText(/0 \/ 10/).waitFor();
  assert.equal(await fighter.locator(".conditions .chip").count(), 0);
  await monster(false);
  await manual.check();
  await page.locator(".sh-saves button.sh-row").filter({ hasText: "WIS" }).click();
  assert.equal(await manual.isChecked(), false);
  await potion(a, false);
  await open(a);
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
  await dmPage.goto(overview);
  await partyRest.getByRole("button", { name: "Long rest" }).waitFor();
  assert.equal(await partyRest.getByRole("checkbox").count(), 0);
  await setupFight();
  await monster(true);
  await fighter.locator(".reaction-shield").click();
  await fighter.locator(".reaction-prompt button.primary").click();
  await fighter.locator(".ac-shield").filter({ hasText: /20/ }).waitFor();
  for (const active of ["Owl", "Scout"]) {
    await dmPage.locator(".turn-bar .primary").click();
    await dmPage.locator(".combatant.active").getByText(active, { exact: true }).waitFor();
  }
  await fighter.locator(".ac-shield").filter({ hasText: /15/ }).waitFor();
  await fighter.getByRole("button", { name: "Other reaction" }).click();
  await fighter.getByText("Reaction used", { exact: true }).waitFor();
  await dmPage.locator(".turn-bar button").first().click();
  await dmPage.locator(".combatant.active").getByText("Owl", { exact: true }).waitFor();
  await dmPage.locator(".turn-bar .primary").click();
  await dmPage.locator(".combatant.active").getByText("Scout", { exact: true }).waitFor();
  assert(await fighter.getByText("Reaction used", { exact: true }).isVisible());
  // Tracker updates must not leave duplicate spell panels mounted.
  assert.equal(await panel.count(), 1, "one single-target spell panel");
  assert.equal(await dmPage.getByTestId("area-damage").count(), 1, "one area spell panel");
  await panel.locator("summary").click();
  await panel.locator("select").filter({ has: dmPage.locator('option[value="Fire Bolt"]') }).selectOption("Fire Bolt");
  await panel.getByLabel("Character level").fill("5");
  await panel.getByLabel("Spell attack bonus").fill("6");
  await panel.locator("label").filter({ hasText: /^Target/ }).locator("select").selectOption("p");
  await panel.getByRole("button", { name: /Roll Fire Bolt/ }).click();
  await panel.getByRole("radio", { name: "Hit", exact: true }).click();
  await panel.getByRole("button", { name: /Apply .* damage to Scout/ }).click();
  await fighter.locator(".conditions .chip").filter({ hasText: "Unconscious" }).waitFor();
  const monsterSummary = dmPage.locator("summary").filter({ hasText: "Monster actions" });
  await monsterSummary.click();
  const options = dmPage.locator(".monster-options");
  await options.locator("label").filter({ hasText: /^Target/ }).locator("select").selectOption("p");
  const distance = options.locator("label").filter({ hasText: /^Distance to target/ }).locator("select");
  assert.equal(await distance.inputValue(), "", "the DM must confirm distance");
  await distance.selectOption("within5");
  await dmPage.locator(".monster-crit-note").waitFor();
  await distance.selectOption("beyond5");
  await dmPage.locator(".monster-conditions").getByText(/Advantage and Disadvantage cancel/).waitFor();
  assert.equal(await dmPage.locator(".monster-crit-note").count(), 0);
  await monsterSummary.click();
  await fighter.locator(".heal").click();
  await fighter.locator(".conditions .chip").filter({ hasText: "Unconscious" }).waitFor({ state: "hidden" });
  assert(await fighter.locator(".conditions .chip").filter({ hasText: "Prone" }).isVisible());
  await potion(a, true);
  await potion(b, true);
  await page.goto(tracker);
  await page.locator(".combatant.player").first().waitFor();
  assert.equal(await page.locator('.monster-actions, .spell-damage, [data-testid="area-damage"]').count(), 0);
  const playerRow = page.locator(".combatant.player").first();
  await playerRow.locator(".hp-info").getByText(/1 \/ 10/).waitFor();
  await Promise.all([playerRow.locator(".heal").click(), fighter.locator(".heal").click()]);
  for (const row of [playerRow, fighter]) {
    await row.locator(".hp-info").getByText(/3 \/ 10/).waitFor();
    assert(await row.locator(".conditions .chip").filter({ hasText: "Prone" }).isVisible());
  }
  const savedFight = await request(encounter, player);
  assert.equal(Number(savedFight.combatants.arrayValue.values[0].mapValue.fields.hp.integerValue), 3);
  // Turn off only recovery, not roll assists, and leave the other campaign alone.
  // An automatic Wizard dialog opened before a DM switch must not commit a whole rest.
  const wizId = "wizard-" + a;
  await request(sheet(wizId), { idToken: "owner" }, {
    ownerId: player.localId, campaignId: a, name: "Rin", ruleset: "5e-2024", species: "Halfling",
    className: "Wizard", level: 1, abilities: { str: 10, dex: 14, con: 14, int: 16, wis: 14, cha: 10 },
    background: "Sage", equipment: [], spells: ["Fire Bolt", "Light", "Mage Hand", "Shield"],
    features: [], skillProficiencies: [], savingThrows: ["int", "wis"], speed: 30, ac: 12, currentHp: 2, maxHp: 8,
  });
  await open(wizId);
  await automatic.waitFor();
  await page.locator("button.sh-rest").filter({ hasText: "Long rest" }).click();
  const wizardRest = page.getByRole("dialog", { name: "Long Rest · Wizard" });
  await wizardRest.waitFor();
  const manualRecovery = async id => {
    await dmPage.goto(base + "/campaigns/" + id + "?setup=1&step=3");
    const recovery = wizard.getByRole("switch", { name: "Rest recovery" });
    await recovery.waitFor();
    assert(await recovery.isChecked());
    await recovery.uncheck();
    assert(await switchRolls.isChecked());
    await wizard.locator(".wiz-steps button").nth(5).click();
    await wizard.getByRole("button", { name: "Save", exact: true }).click();
    await wizard.getByRole("button", { name: "Done", exact: true }).waitFor();
    const policy = (await request(path(id), player)).settings.mapValue.fields.automation.mapValue.fields;
    assert.equal(policy.defaultOn.booleanValue, true);
    assert.equal(policy.overrides.mapValue.fields.resources.booleanValue, false);
    if (id === a) {
      await wizardRest.getByRole("button", { name: "Finish Long Rest" }).click();
      await wizardRest.getByRole("alert").filter({ hasText: /rest rules have changed/ }).waitFor();
      assert.equal(Number((await request(sheet(wizId), player)).currentHp.integerValue), 2);
    }
    await open(id);
    await automatic.waitFor();
    await page.locator("button.sh-rest").filter({ hasText: "Long rest" }).click();
    const dialog = page.getByRole("dialog", { name: "Manual long rest" });
    const choices = dialog.getByRole("group", { name: "Manual recovery" });
    await choices.waitFor();
    const apply = dialog.getByRole("button", { name: "Apply selected", exact: true });
    assert(await apply.isDisabled());
    assert.equal(await choices.locator("input:checked").count(), 0);
    const before = await request(sheet(id), player);
    assert.equal(Number(before.currentHp.integerValue), 6);
    assert.equal(Number(before.tempHp.integerValue), 3);
    await choices.getByRole("checkbox", { name: /Hit points 6 → 9/ }).check();
    assert.equal(await choices.locator("input:checked").count(), 1);
    await shot(page, id === a ? "manual-2024" : "manual-2014", choices);
    await apply.click();
    await dialog.waitFor({ state: "hidden" });
    const after = await request(sheet(id), player);
    assert.equal(Number(after.currentHp.integerValue), 9);
    assert.equal(Number(after.tempHp.integerValue), 3, "unchecked temporary HP must remain");
  };
  await manualRecovery(a);
  assert.equal((await request(path(b), player)).settings.mapValue.fields.automation, undefined);
  await manualRecovery(b);
  const landId = "land-" + a;
  await request(sheet(landId), { idToken: "owner" }, {
    ownerId: player.localId, campaignId: a, name: "Oak", ruleset: "5e-2024", species: "Halfling",
    className: "Druid", subclass: "Circle of the Land", landTerrain: "Arid", level: 3,
    abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 16, cha: 10 },
    background: "Sage", equipment: [], spells: [], features: [], skillProficiencies: [],
    savingThrows: ["int", "wis"], speed: 30, ac: 12, currentHp: 2, maxHp: 20,
  });
  await open(landId);
  await automatic.waitFor();
  await page.locator("button.sh-rest").filter({ hasText: "Long rest" }).click();
  await page.getByRole("button", { name: /Change terrain/ }).click();
  const terrain = page.getByRole("dialog", { name: "Long rest", exact: true });
  await terrain.getByText(/complete long rest/).waitFor();
  await terrain.getByLabel("Land type").selectOption("Polar");
  assert.equal(Number((await request(sheet(landId), player)).currentHp.integerValue), 2);
  await terrain.getByRole("button", { name: "Finish long rest" }).click();
  await terrain.waitFor({ state: "hidden" });
  const result = await request(sheet(landId), player);
  assert.equal(result.landTerrain.stringValue, "Polar");
  assert.equal(Number(result.currentHp.integerValue), 20);
  // One shared damage roll, two explicit targets and one atomic tracker update.
  const areaFight = { turn: 0, round: 1, combatants: [
    { id: "p", name: "Scout", hp: 100, maxHp: 100, initiative: 19, isPlayer: true, conditions: [], ac: 15 },
    { id: "m", name: "Owl", hp: 100, maxHp: 100, initiative: 10, isPlayer: false, conditions: [], ac: 1 },
  ] };
  await request(encounter, dm, areaFight);
  await dmPage.goto(tracker);
  const area = dmPage.getByTestId("area-damage");
  const field = name => area.getByTestId("area-" + name);
  await area.locator("summary").click();
  // Switching save abilities must not carry a Dexterity bonus into Constitution.
  for (const [spell, slot, save, min, max] of [
    ["Burning Hands", "1", "Dexterity", 3, 18],
    ["Thunderwave", "1", "Constitution", 2, 16],
    ["Cone of Cold", "5", "Constitution", 8, 64],
  ]) {
    await field("spell").selectOption(spell);
    await field("slot").selectOption(slot);
    await field("dc").fill("15");
    await field("pick-p").check();
    assert.match(await area.locator("legend").first().textContent(), new RegExp(save));
    if (spell === "Burning Hands") await field("bonus-p").fill("4");
    if (spell === "Thunderwave") assert.equal(await field("bonus-p").inputValue(), "");
    await field("roll").click();
    await field("result").waitFor();
    const damage = Number((await field("damage-total").innerText()).match(/=\s*(\d+)/)?.[1]);
    assert(damage >= min && damage <= max, spell);
    if (spell === "Thunderwave") {
      await field("outcome-p-fail").click();
      await field("push-p").waitFor();
      await shot(dmPage, "thunderwave", field("result"));
      await field("outcome-p-success").click();
      assert.equal(await field("push-p").count(), 0);
    }
  }
  assert.equal(Number((await request(encounter, player)).combatants.arrayValue.values[0].mapValue.fields.hp.integerValue), 100);
  await field("spell").selectOption("Fireball");
  await field("slot").selectOption("3");
  await field("dc").fill("15");
  for (const id of ["p", "m"]) await field("pick-" + id).check();
  await field("bonus-p").fill("2");
  await field("roll").click();
  await field("result").waitFor();
  const total = Number((await field("damage-total").innerText()).match(/=\s*(\d+)/)?.[1]);
  assert(total >= 8 && total <= 48);
  assert.match(await field("row-p").getAttribute("data-outcome"), /^(fail|success)$/);
  await field("outcome-p-fail").click();
  await field("outcome-m-success").click();
  await field("modifier-m").selectOption("resistant");
  assert.equal(Number(await field("row-p").getAttribute("data-amount")), total);
  assert.equal(Number(await field("row-m").getAttribute("data-amount")), Math.floor(total / 4));
  const fits = async button => assert(await button.evaluate(el =>
    el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1 &&
    el.getBoundingClientRect().right <= innerWidth), "Damage confirmation must fit on mobile");
  await fits(field("apply"));
  await shot(dmPage, "area-damage", field("result"));
  await request(encounter, dm, { ...areaFight, combatants: areaFight.combatants.slice(0, 1) });
  await field("blocked").waitFor();
  assert(await field("apply").isDisabled());
  assert.equal(Number((await request(encounter, player)).combatants.arrayValue.values[0].mapValue.fields.hp.integerValue), 100);
  await request(encounter, dm, areaFight);
  await field("blocked").waitFor({ state: "hidden" });
  await field("apply").click();
  await area.locator('[data-testid="area-apply"][data-state="applied"]').waitFor();
  const trackerHp = async () => (await request(encounter, player)).combatants.arrayValue.values
    .map(row => Number(row.mapValue.fields.hp.integerValue));
  assert.deepEqual(await trackerHp(), [100 - total, 100 - Math.floor(total / 4)]);
  // A low AC keeps this exercise short; a natural 1 is still a real miss, never free damage.
  await area.locator("summary").click();
  await monsterSummary.click();
  const attacks = dmPage.locator(".monster-actions");
  await attacks.getByRole("searchbox").fill("Wolf");
  await attacks.locator(".monster-matches strong").getByText("Wolf", { exact: true }).click();
  await options.locator("label").filter({ hasText: /^Target/ }).locator("select").selectOption("m");
  const applyHit = attacks.locator(".monster-apply-button");
  for (let attempt = 0; attempt < 6; attempt++) {
    await attacks.locator(".monster-attack button[data-attack]").first().click();
    await attacks.locator(".monster-apply").waitFor();
    if (await applyHit.count()) break;
    assert.equal(await attacks.locator(".monster-apply-blocked").getAttribute("data-blocked"), "miss");
  }
  const amount = Number((await applyHit.innerText()).match(/apply (\d+) damage to Owl/i)?.[1]);
  assert(amount > 0);
  await attacks.locator('[data-decision="miss"]').click();
  assert.equal(await applyHit.count(), 0);
  await attacks.locator('[data-decision="hit"]').click();
  const shieldFight = structuredClone(areaFight);
  shieldFight.combatants[0].hp -= total;
  shieldFight.combatants[1].hp -= Math.floor(total / 4);
  shieldFight.combatants[1].reaction = { used: true, effects: [{ id: "shield", bonus: 5, ends: "turn" }] };
  await request(encounter, dm, shieldFight);
  await attacks.locator('.monster-apply-blocked[data-blocked="decide"]').waitFor();
  assert.equal(await applyHit.count(), 0, "the old Hit override is invalid after Shield");
  await attacks.locator('[data-decision="hit"]').click();
  await fits(applyHit);
  await shot(dmPage, "monster-confirm", attacks.locator(".monster-apply"));
  await applyHit.click();
  await attacks.locator(".monster-apply-done").waitFor();
  assert.equal(await applyHit.count(), 0);
  assert.deepEqual(await trackerHp(), [100 - total, 100 - Math.floor(total / 4) - amount]);
  // A spell attack Hit confirmed against an old AC must not survive Shield or an AC edit from
  // another client: the roll stays, HP stays, and only a fresh decision applies once to the latest HP.
  await monsterSummary.click();
  const scoutAt = (hp, ac, shield) => {
    const next = structuredClone(areaFight);
    Object.assign(next.combatants[0], { hp, ac });
    if (shield) next.combatants[0].reaction = { used: true, effects: [{ id: "shield", bonus: 5, ends: "turn" }] };
    return next;
  };
  await request(encounter, dm, scoutAt(60, 15));
  await fighter.locator(".hp-info").getByText(/60 \/ 100/).waitFor();
  await panel.locator("summary").click();
  await panel.locator("select").filter({ has: dmPage.locator('option[value="Fire Bolt"]') }).selectOption("Fire Bolt");
  await panel.getByLabel("Character level").fill("5");
  await panel.getByLabel("Spell attack bonus").fill("6");
  await panel.locator("label").filter({ hasText: /^Target/ }).locator("select").selectOption("p");
  const bolt = panel.locator("[data-spell-result]");
  const chip = key => bolt.locator(`button[data-spell-outcome="${key}"]`);
  const confirmed = bolt.locator('button[data-spell-outcome][aria-checked="true"]');
  const reconfirm = bolt.getByTestId("spell-reconfirm");
  const boltApply = bolt.locator("button[data-spell-apply]");
  const boltAc = bolt.locator("[data-spell-ac]");
  const attackLine = bolt.locator("span").filter({ hasText: /^Attack/ }).first();
  const flat = async locator => (await locator.innerText()).replace(/\s+/g, " ");
  const rolled = async () => {
    const attack = (await flat(attackLine)).match(/d20 .*?= \d+/)?.[0];
    const damage = (await flat(bolt.locator("span").filter({ hasText: /^Damage/ }).first())).match(/\[[^\]]*\] = \d+/)?.[0];
    assert(attack && damage, "the attack and damage rolls must be shown");
    return { attack, damage };
  };
  const boltDamage = async () => Number((await boltApply.innerText()).match(/apply (\d+) damage to Scout/i)?.[1]);
  // A natural 1 is a real miss under the SRD, so it is rerolled here instead of forced to Hit.
  let first;
  for (let attempt = 0; attempt < 6 && !first; attempt++) {
    await panel.getByRole("button", { name: /Roll Fire Bolt/ }).click();
    await attackLine.waitFor();
    if (!/natural 1/.test(await flat(attackLine))) first = await rolled();
  }
  assert(first, "six natural 1s in a row");
  await chip("hit").click();
  await bolt.locator('button[data-spell-outcome="hit"][aria-checked="true"]').waitFor();
  assert.equal(await reconfirm.count(), 0);
  assert(await boltApply.isEnabled());
  const boltAmount = await boltDamage();
  assert(boltAmount > 0);
  const stale = async (currentAc, hp, label) => {
    await reconfirm.waitFor();
    assert.equal(await confirmed.count(), 0, "an AC change must drop the confirmed outcome");
    assert(await boltApply.isDisabled(), "no damage without a fresh decision");
    assert.match(await boltApply.textContent(), /Choose an outcome/);
    assert.match(await boltApply.getAttribute("data-blocked"), /^(review|outcome)$/);
    assert.equal(await boltAc.getAttribute("data-rolled-ac"), "15");
    assert.equal(await boltAc.getAttribute("data-current-ac"), String(currentAc));
    assert.deepEqual(await rolled(), first, "an AC change must never reroll");
    assert.equal((await trackerHp())[0], hp);
    if (label) {
      await fits(boltApply);
      await shot(dmPage, label, bolt);
    }
  };
  const rehit = async () => {
    await chip("hit").click();
    await reconfirm.waitFor({ state: "hidden" });
    assert(await boltApply.isEnabled());
    assert.equal(await boltDamage(), boltAmount);
  };
  // Shield cast on another client after the DM confirmed Hit.
  await request(encounter, dm, scoutAt(60, 15, true));
  await stale(20, 60, "spell-reconfirm");
  await rehit();
  // An explicit AC edit plus damage elsewhere: the reviewed Hit is stale again.
  await request(encounter, dm, scoutAt(55, 17));
  await fighter.locator(".ac-shield").filter({ hasText: /17/ }).waitFor();
  await stale(17, 55);
  await rehit();
  // Shield lands between the click and the transaction: the commit retries, sees the new AC and refuses.
  const commit = /^http:\/\/127\.0\.0\.1:8089\/.*\/documents:commit/;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await dmPage.route(commit, async route => { await gate; await route.continue(); }, { times: 1 });
  try {
    await Promise.all([dmPage.waitForRequest(commit, { timeout: 10000 }), boltApply.click()]);
    await request(encounter, dm, scoutAt(55, 17, true));
  } finally {
    release();
  }
  await panel.locator('[data-spell-result][data-state="failed"]').waitFor();
  await dmPage.getByRole("alert").filter({ hasText: "Armor Class changed. Review the hit again." }).waitFor();
  await stale(22, 55);
  await rehit();
  await boltApply.dblclick();
  await panel.locator('[data-spell-result][data-state="applied"]').waitFor();
  assert(await boltApply.isDisabled());
  assert.equal((await trackerHp())[0], 55 - boltAmount, "the fresh Hit applies once to the latest HP");
  await fighter.locator(".hp-info").getByText(new RegExp("\\b" + (55 - boltAmount) + " / 100")).waitFor();
  // Shield expiring later must not rewrite a completed hit or reopen its Apply button.
  await request(encounter, dm, scoutAt(55 - boltAmount, 17));
  await fighter.locator(".ac-shield").filter({ hasText: /17/ }).waitFor();
  assert.equal(await boltAc.getAttribute("data-current-ac"), "22");
  assert.equal(await chip("hit").getAttribute("aria-checked"), "true");
  assert(await boltApply.isDisabled());
  assert.deepEqual(await rolled(), first);
  assert.deepEqual(errors, []);
  console.log("PASS live campaign changes, one-shot choice, isolation, reload and spell Shield review");
} finally {
  await browser.close();
}
