// Emulator only. Resourceful must obey both the edition and the DM's recovery switch.
import assert from "node:assert/strict";
import { account, base, browser, b, errors, request, shot } from "./spell-test-session.mjs";

try {
  const [page, player] = await account("resourceful", 390);
  await page.locator("select.locale-switch").selectOption("en");
  const owner = { idToken: "owner" };
  const path = id => "users/" + player.localId + "/characters/" + id;
  const seed = async (id, ruleset, manual = false) => {
    const campaignId = "human-" + id + "-" + player.localId;
    await request("campaigns/" + campaignId, owner, {
      ownerId: "dm", members: ["dm", player.localId], memberNames: {}, name: "Rest party",
      level: 1, characterRefs: [{ uid: player.localId, characterId: id, name: "Oak" }],
      settings: { ruleset, automation: { defaultOn: true, overrides: manual ? { resources: false } : {} } },
    });
    await request(path(id), owner, {
      ownerId: player.localId, campaignId, name: "Oak", ruleset, species: "Human",
      className: "Monk", level: 1, abilities: { str: 10, dex: 16, con: 12, int: 10, wis: 14, cha: 10 },
      ...(ruleset === "5e-2024" ? {
        humanOriginFeat: { feat: "Magic Initiate", list: "Druid", picks: {
          ability: "wis", cantrip1: "Druidcraft", cantrip2: "Guidance", spell: "Entangle",
        } },
        usesUsed: { "Versatile: Magic Initiate": 1 }, spellCasts: { Entangle: 1 }, concentration: "Entangle",
      } : {}),
      background: "Soldier", equipment: [], spells: [], features: [], skillProficiencies: [],
      savingThrows: ["str", "dex"], speed: 30, ac: 15, currentHp: 1, maxHp: 9, tempHp: 3, inspiration: false,
    });
    await page.goto(base + "/sheet/" + id);
  };
  const long = b(page, "☀ Long rest");
  const state = async id => {
    const c = await request(path(id), player);
    return [Number(c.currentHp.integerValue), Number(c.tempHp.integerValue), c.inspiration.booleanValue];
  };
  for (const [id, ruleset, grant] of [["legacy", "5e-2014", false], ["revised", "5e-2024", true]]) {
    await seed(id, ruleset);
    await long.click();
    await page.getByText("Long rest complete", { exact: true }).first().waitFor();
    assert.deepEqual(await state(id), [9, 0, grant], ruleset);
    if (grant) {
      const recovered = await request(path(id), player);
      assert.equal(recovered.usesUsed.mapValue.fields?.["Versatile: Magic Initiate"], undefined);
      assert.equal(recovered.concentration.stringValue, "");
    }
    await page.reload();
    await long.waitFor();
    if (grant) await page.locator(".sh-flag.insp").waitFor();
    else assert.equal(await page.locator(".sh-flag.insp").count(), 0);
  }
  await seed("manual", "5e-2024", true);
  const dialog = page.getByRole("dialog", { name: "Manual long rest" });
  const inspiration = dialog.getByRole("checkbox", { name: /Inspiration/i });
  const apply = b(dialog, "Apply selected");
  await long.click();
  await inspiration.waitFor();
  assert.equal(await inspiration.isChecked(), false);
  assert(await apply.isDisabled());
  await dialog.getByTestId("manual-rest-hp").check();
  await apply.click();
  await dialog.waitFor({ state: "hidden" });
  assert.deepEqual(await state("manual"), [9, 3, false]);
  await long.click();
  await inspiration.check();
  await shot(page, "resourceful", dialog);
  await apply.click();
  await dialog.waitFor({ state: "hidden" });
  assert.deepEqual(await state("manual"), [9, 3, true]);
  const kept = await request(path("manual"), player);
  assert.equal(kept.concentration.stringValue, "Entangle");
  assert.equal(Number(kept.usesUsed.mapValue.fields["Versatile: Magic Initiate"].integerValue), 1);
  await long.click();
  await dialog.waitFor();
  assert.equal(await inspiration.count(), 0, "Inspiration does not stack");
  assert.deepEqual(errors, []);
  console.log("PASS Human Resourceful: both editions, automatic, manual opt-in, no stacking");
} finally {
  await browser.close();
}
