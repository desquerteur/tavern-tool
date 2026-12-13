// Authenticated demo-tavern only. Pass the screenshot directory as argv[2].
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const short = "☾ Kurze Rast";
const long = "☀ Lange Rast";
const arcane = "Arcane Recovery";
const natural = "Natural Recovery";
const recovery = (panel, name) => panel.getByRole("group", { name: name + " · Spell Slots", exact: true });
const select = (group, level, n) => group.getByLabel(new RegExp("^Grad " + level + " ")).selectOption(String(n));
const finish = panel => b(panel, "Rast beenden");
const count = (map, key) => Number(map?.mapValue.fields?.[key]?.integerValue ?? 0);

async function seed(owner, id, campaignId) {
  const legacy = id === "legacy";
  const wizard = {
    features: ["Spellcasting", arcane],
    spells: ["Fire Bolt", "Light", "Mage Hand", "Shield", "Magic Missile", "Sleep", "Mage Armor", "Alarm", "Find Familiar"],
    preparedSpells: ["Shield", "Magic Missile", "Sleep", "Mage Armor"],
  };
  const path = "users/" + owner.localId + "/characters/" + id;
  // Only seed progressed sheets with emulator admin. All reads and UI writes use real user sessions.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, species: "Elf", background: "Sage", ...(campaignId && { campaignId }),
    abilities: { str: 10, dex: 14, con: 14, int: 16, wis: 14, cha: 10 },
    maxHp: legacy ? 8 : 54, currentHp: 5, tempHp: 0, ac: 12, speed: 30,
    skillProficiencies: [], savingThrows: ["int", "wis"], equipment: ["Spellbook"], notes: "Keep",
    ...(legacy ? {
      name: "Legacy Wizard", className: "Wizard", level: 1, ruleset: "5e-2014", ...wizard,
      slotsUsed: { 1: 2 }, usesUsed: { custom: 2 },
    } : {
      name: "Land Druid 6 + Wizard 3", className: "Druid", level: 9, ruleset: "5e-2024",
      subclass: "Circle of the Land", landTerrain: "Polar", features: ["Primal Order: Warden"],
      spells: ["Guidance", "Mending", "Produce Flame", "Healing Word", "Entangle"],
      slotsUsed: { 1: 3, 2: 1, 3: 1 }, usesUsed: { custom: 2, "lr:circle-spell": 1 },
      progression: {
        order: ["Druid", "Wizard"], levels: { Druid: 6, Wizard: 3 }, last: "Wizard",
        secondary: { Wizard: { ...wizard, subclass: "Evoker" } },
      },
    }),
  });
  return { owner, id, path, initial };
}

async function persisted(sheet, wizard, land, freeCast, slots) {
  const expected = { wizard, land, freeCast, slots };
  let actual;
  for (let i = 0; i < 40; i++) {
    const saved = await request(sheet.path, sheet.owner);
    actual = {
      wizard: count(saved.usesUsed, arcane), land: count(saved.usesUsed, "lr:circle-slots"),
      freeCast: count(saved.usesUsed, "lr:circle-spell"),
      slots: [1, 2, 3].map(key => count(saved.slotsUsed, key)),
    };
    if (isDeepStrictEqual(actual, expected)) {
      assert.equal(count(saved.usesUsed, "custom"), 2);
      assert.deepEqual(saved.progression, sheet.initial.progression);
      assert.deepEqual(saved.spells, sheet.initial.spells);
      assert.deepEqual(saved.landTerrain, sheet.initial.landTerrain);
      return;
    }
    await delay(150);
  }
  assert.deepEqual(actual, expected, sheet.id);
}

async function open(page, sheet, asDM = false) {
  const route = asDM ? sheet.owner.localId + "/" + sheet.id : sheet.id;
  await page.goto(base + "/sheet/" + route + "?tab=actions");
  await b(page, arcane + " 1 frei").waitFor();
}

async function rest(page) {
  await b(page, short).click();
  const panel = page.getByRole("dialog", { name: "Kurze Rast", exact: true });
  await recovery(panel, arcane).waitFor();
  return panel;
}

async function save(panel) {
  await finish(panel).click();
  await panel.waitFor({ state: "hidden" });
}

try {
  const [mobile, owner] = await account("arcane", 390);
  const [desktop, dm] = await account("arcane-dm", 1440);

  const legacy = await seed(dm, "legacy");
  await open(desktop, legacy);
  const daily = await rest(desktop);
  const old = recovery(daily, arcane);
  await old.getByText("Gewählte Slot-Grade: 0/1").waitFor();
  assert.equal(await recovery(daily, natural).count(), 0);
  await select(old, 1, 1);
  await shot(desktop, "arcane-daily", daily);
  await save(daily);
  await persisted(legacy, 1, 0, 0, [1, 0, 0]);
  await b(desktop, long).click(); // Native 2014 confirmation is accepted by the session.
  await persisted(legacy, 1, 0, 0, [0, 0, 0]);
  await desktop.reload();
  await rest(desktop);
  await old.getByText(/Heute verbraucht/).waitFor();
  assert.equal(await old.getByRole("combobox").count(), 0);
  await b(daily, "Schließen").click();
  await b(desktop, arcane + " 1 verbraucht").click();
  await persisted(legacy, 0, 0, 0, [0, 0, 0]);

  const mixed = await seed(owner, "mixed");
  await open(mobile, mixed);
  const panel = await rest(mobile);
  const wizard = recovery(panel, arcane);
  const land = recovery(panel, natural);
  await wizard.getByText("Gewählte Slot-Grade: 0/2").waitFor();
  await land.getByText("Gewählte Slot-Grade: 0/3").waitFor();
  await select(wizard, 2, 1);
  await select(wizard, 1, 1);
  assert(await finish(panel).isDisabled(), "unused Land budget cannot fund Wizard recovery");
  await select(wizard, 1, 0);
  await select(land, 2, 1);
  assert(await finish(panel).isDisabled(), "both features cannot return the same spent level-2 slot");
  await panel.getByRole("alert").filter({ hasText: /dieselben Spell Slots/ }).waitFor();
  await shot(mobile, "arcane-overlap", panel);
  await b(panel, "Slot-Auswahl zurücksetzen").click();
  await wizard.getByText("Gewählte Slot-Grade: 0/2").waitFor();
  await land.getByText("Gewählte Slot-Grade: 0/3").waitFor();
  await select(land, 2, 1);
  await select(land, 1, 2);
  assert(await finish(panel).isDisabled(), "unused Wizard budget cannot fund Land recovery");
  await select(land, 1, 1);
  await select(wizard, 1, 2);
  assert(await finish(panel).isEnabled(), "three distinct spent level-1 slots may be split between features");
  await shot(mobile, "arcane-combined", panel);
  await save(panel);
  await persisted(mixed, 1, 1, 1, [0, 0, 1]);
  await mobile.reload();
  await rest(mobile);
  for (const group of [wizard, land]) {
    await group.getByText(/Verbraucht/i).waitFor();
    assert.equal(await group.getByRole("combobox").count(), 0);
  }
  await b(panel, "Schließen").click();
  await b(mobile, long).click();
  await b(mobile.getByRole("dialog", { name: "Lange Rast · Wizard" }), "Lange Rast abschließen").click();
  await persisted(mixed, 0, 0, 0, [0, 0, 0]);

  const cid = "arcane-" + Date.now();
  await request("campaigns/" + cid, dm, {
    ownerId: dm.localId, members: [dm.localId, owner.localId], memberNames: {}, name: "Arcane Recovery",
    characterRefs: [{ uid: owner.localId, characterId: "party", name: "Land Druid 6 + Wizard 3", className: "Druid", level: 9 }],
    level: 9, createdAt: Date.now(), settings: { multiclass: true, ruleset: "5e-2024",
      rest: { variant: "standard", playersMayRest: false, longRestHp: "all" } },
  });
  const party = await seed(owner, "party", cid);
  await open(mobile, party);
  assert(await b(mobile, short).isDisabled());
  assert(await b(mobile, long).isDisabled());
  await open(desktop, party, true);
  const delegated = await rest(desktop);
  await select(recovery(delegated, arcane), 2, 1);
  await shot(desktop, "arcane-dm", delegated);
  await save(delegated);
  await persisted(party, 1, 0, 1, [3, 0, 1]);
  await rest(desktop);
  await select(recovery(delegated, natural), 3, 1);
  await save(delegated);
  await persisted(party, 1, 1, 1, [3, 0, 0]);
  assert.deepEqual(errors, []);
  console.log("Arcane Recovery passed: 2014 daily use, 2024 combined recovery, shared-slot checks, resets and DM-only rests.");
} finally {
  await browser.close();
}
