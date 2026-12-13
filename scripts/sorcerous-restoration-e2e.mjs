// Authenticated demo-tavern only. Pass the screenshot directory as argv[2].
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const short = "☾ Kurze Rast";
const long = "☀ Lange Rast";
const points = "Sorcery Points";
const restoration = "Sorcerous Restoration";
const arcane = "Arcane Recovery";
const mixedName = "Wizard 3 + Sorcerer 5";
const group = panel => panel.getByRole("group", { name: restoration, exact: true });
const chooser = panel => group(panel).getByRole("combobox", { name: "Sorcery Points zurückgewinnen", exact: true });
const count = (map, key) => Number(map?.mapValue.fields?.[key]?.integerValue ?? 0);

async function seed(owner, id, campaignId) {
  const legacy = id === "legacy";
  const mixed = id === "mixed" || !!campaignId;
  const sorcerer = {
    subclass: "Draconic Sorcery", features: ["Font of Magic", restoration],
    spells: ["Ray of Frost", "Minor Illusion", "Prestidigitation", "Message", "Thunderwave"],
  };
  const path = "users/" + owner.localId + "/characters/" + id;
  // Only the progressed fixtures need emulator admin. All subsequent requests use signed-in sessions.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, background: "Sage", ...(campaignId && { campaignId }),
    abilities: { str: 10, dex: 14, con: 14, int: 16, wis: 10, cha: 16 },
    maxHp: 50, currentHp: 30, tempHp: 0, ac: 12, speed: 30, notes: "Keep",
    skillProficiencies: [], equipment: [], ruleset: legacy ? "5e-2014" : "5e-2024",
    ...(mixed ? {
      name: mixedName, species: "Orc", className: "Wizard", level: 8, subclass: "Evoker",
      savingThrows: ["int", "wis"], features: ["Spellcasting", arcane],
      spells: ["Fire Bolt", "Light", "Mage Hand", "Shield", "Magic Missile", "Sleep", "Mage Armor", "Alarm", "Find Familiar"],
      preparedSpells: ["Shield", "Magic Missile", "Sleep", "Mage Armor"],
      progression: {
        order: ["Wizard", "Sorcerer"], levels: { Wizard: 3, Sorcerer: 5 }, last: "Sorcerer",
        secondary: { Sorcerer: sorcerer },
      },
      slotsUsed: { 1: 2, 2: 1 }, usesUsed: { [points]: 5, "Adrenaline Rush": 1, custom: 2 },
    } : {
      ...sorcerer, name: legacy ? "Legacy Sorcerer" : "Solo Sorcerer", species: "Elf",
      className: "Sorcerer", level: legacy ? 20 : 10, savingThrows: ["con", "cha"],
      usesUsed: { [points]: legacy ? 8 : 3, custom: 2 },
    }),
  });
  return { owner, id, path, initial };
}

async function persisted(sheet, spent, claimed, wizard = 0, slots = [0, 0]) {
  const expected = { spent, claimed, wizard, slots, rush: 0 };
  let actual;
  for (let i = 0; i < 40; i++) {
    const saved = await request(sheet.path, sheet.owner);
    actual = {
      spent: count(saved.usesUsed, points), claimed: count(saved.usesUsed, restoration),
      wizard: count(saved.usesUsed, arcane), slots: [1, 2].map(key => count(saved.slotsUsed, key)),
      rush: count(saved.usesUsed, "Adrenaline Rush"),
    };
    if (isDeepStrictEqual(actual, expected)) {
      assert.equal(count(saved.usesUsed, "custom"), 2);
      assert.deepEqual(saved.progression, sheet.initial.progression);
      assert.deepEqual(saved.spells, sheet.initial.spells);
      return;
    }
    await delay(150);
  }
  assert.deepEqual(actual, expected, sheet.path);
}

async function open(page, sheet, asDM = false) {
  const { id } = sheet;
  const route = asDM ? sheet.owner.localId + "/" + id : id;
  await page.goto(base + "/sheet/" + route + "?tab=actions");
  await page.getByText(points, { exact: true }).waitFor();
}

async function rest(page) {
  await b(page, short).click();
  const panel = page.getByRole("dialog", { name: "Kurze Rast", exact: true });
  await panel.waitFor();
  return panel;
}

async function options(panel, expected) {
  const select = chooser(panel);
  assert.equal(await select.inputValue(), "0");
  assert.deepEqual(await select.locator("option").evaluateAll(opts => opts.map(o => Number(o.value))), expected);
  return select;
}

async function save(panel) {
  await b(panel, "Rast beenden").click();
  await panel.waitFor({ state: "hidden" });
}

try {
  const [mobile, owner] = await account("restoration", 390);
  const [desktop, dm] = await account("restoration-dm", 1440);

  const mixed = await seed(owner, "mixed");
  await open(mobile, mixed);
  const panel = await rest(mobile);
  const select = await options(panel, [0, 1, 2]); // Sorcerer 5, not character level 8.
  await select.selectOption("2");
  await select.selectOption("0");
  await save(panel);
  await persisted(mixed, 5, 0, 0, [2, 1]); // Adrenaline Rush resets even when both recoveries are skipped.
  await rest(mobile);
  await select.selectOption("2");
  const wizard = panel.getByRole("group", { name: arcane + " · Spell Slots", exact: true });
  await wizard.getByLabel(/^Grad 2 /).selectOption("1");
  await shot(mobile, "restoration-combined", panel);
  await save(panel);
  await persisted(mixed, 3, 1, 1, [2, 0]);
  await mobile.reload();
  await b(mobile, restoration + " 1 verbraucht").waitFor();
  await rest(mobile);
  await group(panel).getByText(/Verbraucht/i).waitFor();
  assert.equal(await chooser(panel).count(), 0);
  await save(panel);
  await persisted(mixed, 3, 1, 1, [2, 0]);
  await b(mobile, long).click();
  await b(mobile.getByRole("dialog", { name: "Lange Rast · Wizard" }), "Lange Rast abschließen").click();
  await persisted(mixed, 0, 0);
  await rest(mobile);
  await group(panel).getByText("Keine Sorcery Points verbraucht.").waitFor();
  assert.equal(await chooser(panel).count(), 0);
  await b(panel, "Schließen").click();
  await b(mobile, points + " 1 frei").click();
  await persisted(mixed, 1, 0);
  await options(await rest(mobile), [0, 1]);
  await b(panel, "Schließen").click();

  const solo = await seed(dm, "solo");
  await open(desktop, solo);
  const primary = await rest(desktop);
  const partial = await options(primary, [0, 1, 2, 3]); // Only three spent, even with a five-point budget.
  await partial.selectOption("1");
  await shot(desktop, "restoration-partial", primary);
  await save(primary);
  await persisted(solo, 2, 1);
  await desktop.reload();
  assert.equal(await desktop.getByLabel("Sorcery Points übrig").inputValue(), "8");

  const legacy = await seed(dm, "legacy");
  await open(desktop, legacy);
  const old = await rest(desktop);
  assert.equal(await group(old).count(), 0);
  await save(old);
  await persisted(legacy, 4, 0);

  const cid = "restoration-" + Date.now();
  await request("campaigns/" + cid, dm, {
    ownerId: dm.localId, members: [dm.localId, owner.localId], memberNames: {}, name: restoration,
    characterRefs: [{ uid: owner.localId, characterId: "party", name: mixedName, className: "Wizard", level: 8 }],
    level: 8, createdAt: Date.now(), settings: { multiclass: true, ruleset: "5e-2024",
      rest: { variant: "standard", playersMayRest: false, longRestHp: "all" } },
  });
  const party = await seed(owner, "party", cid);
  await open(mobile, party);
  assert(await b(mobile, short).isDisabled());
  assert(await b(mobile, long).isDisabled());
  await open(desktop, party, true);
  const delegated = await rest(desktop);
  await chooser(delegated).selectOption("2");
  await shot(desktop, "restoration-dm", delegated);
  await save(delegated);
  await persisted(party, 3, 1, 0, [2, 1]);
  assert.deepEqual(errors, []);
  console.log("Sorcerous Restoration passed: optional and partial recovery, combined Wizard rest, resets, 2014 and DM-only rests.");
} finally {
  await browser.close();
}
