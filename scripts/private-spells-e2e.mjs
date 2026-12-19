// Signed in, demo-tavern emulators only. Run: node scripts/private-spells-e2e.mjs ../shots/private-spells
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { account, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const spark = { name: "Amber Test Spark", level: 0, concentration: false };
const veil = { name: "Violet Test Veil", level: 3, concentration: true };
const lower = { 1: 1, 2: 1 };
const counts = map => Object.fromEntries(Object.entries(map.mapValue.fields ?? {})
  .map(([key, value]) => [key, Number(value.integerValue)]));

async function run(width) {
  const [page, player] = await account("private-" + width, width);
  if (width === 1440) await page.locator("select.locale-switch").selectOption("en");
  const uid = player.localId;
  const path = id => "users/" + uid + "/characters/" + id;
  const fixture = {
    ownerId: uid, name: "Card Tester", className: "Wizard", level: 5, ruleset: "5e-2024",
    species: "Human", background: "Sage", features: [], equipment: [], notes: "",
    skillProficiencies: [], savingThrows: ["int", "wis"], speed: 30, ac: 12,
    abilities: { str: 10, dex: 14, con: 14, int: 16, wis: 12, cha: 10 },
    currentHp: 32, maxHp: 32, tempHp: 0, slotsUsed: lower, spellCasts: {}, concentration: "",
    spells: ["Fire Bolt", spark.name, veil.name], preparedSpells: [spark.name, veil.name],
  };
  const seed = { idToken: "owner" }; // Emulator fixture creation only.
  await request(path("solo"), seed, fixture);
  const row = name => page.locator(".sh-spell").filter({ has: page.locator(".sh-spell-name", { hasText: name }) });
  const cast = card => row(card.name).locator(".sh-cast");
  const edit = card => row(card.name).getByTestId("private-spell-edit");
  const open = async id => {
    await page.goto(base + "/sheet/" + id + "?tab=spells");
    await cast(spark).waitFor();
    await cast(veil).waitFor();
    // A read-only sheet or a global casting block must not satisfy the negative checks.
    const srd = row(/Fire Bolt|Feuerpfeil/);
    await srd.locator(".sh-cast:enabled").waitFor();
    assert.equal(await srd.getByTestId("private-spell-edit").count(), 0);
  };
  const configure = async card => {
    await edit(card).click();
    await page.getByTestId("private-spell-level").selectOption(String(card.level));
    await page.getByTestId("private-spell-concentration").setChecked(card.concentration);
    const save = page.getByTestId("private-spell-save");
    if (card.concentration) await shot(page, "private-editor", save);
    await save.click();
    await save.waitFor({ state: "hidden" });
  };
  // Read with the player's token, not the optimistic view or the fixture credentials.
  const check = async (id, cards, casts = {}, slots = lower, concentration = "") => {
    const expected = { cards, casts, slots, concentration };
    for (let i = 0; ; i++) {
      const doc = await request(path(id), player);
      const actual = {
        cards: (doc.privateSpells?.arrayValue.values ?? []).map(item => {
          const fields = item.mapValue.fields;
          return { name: fields.name.stringValue, level: Number(fields.level.integerValue),
            concentration: fields.concentration.booleanValue };
        }).sort((a, b) => a.name.localeCompare(b.name)),
        casts: counts(doc.spellCasts), slots: counts(doc.slotsUsed), concentration: doc.concentration.stringValue,
      };
      if (isDeepStrictEqual(actual, expected)) return;
      if (i >= 50) assert.deepEqual(actual, expected, width + "px: " + id);
      await delay(100);
    }
  };

  await open("solo");
  assert(await cast(spark).isDisabled(), "missing metadata must not default to a paid spell");
  assert(await cast(veil).isDisabled());
  await shot(page, "private-unconfigured", row(spark.name));
  await configure(spark);
  await check("solo", [spark]);
  await page.reload();
  await edit(spark).waitFor();
  assert(await cast(veil).isDisabled(), "configuring one name must not enable the other");
  await cast(spark).click();
  const free = { [spark.name]: 1 };
  await check("solo", [spark], free);

  await configure(veil);
  const cards = [spark, veil];
  await check("solo", cards, free);
  await page.reload();
  await edit(veil).waitFor();
  // Wizard 5 has lower slots available, but only level 3 is legal here.
  await cast(veil).click();
  const both = { ...free, [veil.name]: 1 };
  await check("solo", cards, both, { ...lower, 3: 1 }, veil.name);
  await page.reload();
  await page.locator(".sh-flag.conc").filter({ hasText: veil.name }).waitFor();
  await shot(page, "private-concentrating", row(veil.name));

  // Simulate a character joining a table with leftover solo metadata.
  const campaignId = "cards-" + uid;
  await request("campaigns/" + campaignId, seed, {
    ownerId: uid, members: [uid], memberNames: {}, name: "Card Table", level: 5,
    characterRefs: [{ uid, characterId: "linked", name: fixture.name }], settings: { ruleset: fixture.ruleset },
  });
  await request(path("linked"), seed, { ...fixture, campaignId, privateSpells: cards });
  await open("linked");
  assert.equal(await page.getByTestId("private-spell-edit").count(), 0);
  for (const card of cards) assert(await cast(card).isDisabled(), "campaign used solo card: " + card.name);
  await check("linked", cards);
  await page.close();
}

try {
  for (const width of [390, 1440]) await run(width);
  assert.deepEqual(errors, []);
  console.log("PASS private spell cards: unknown blocked, free cantrip, level 3 + concentration, campaign isolation");
} finally {
  await browser.close();
}
