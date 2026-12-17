// Authenticated demo-tavern only. Pass the screenshot directory as argv[2].
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const cunning = "Magical Cunning";
const master = "Eldritch Master";
const short = "☾ Kurze Rast";
const long = "☀ Lange Rast";
const mixedName = "Bard 9 + Warlock 11";
const action = (page, name) => b(page, name + " einsetzen");
const row = (page, key) => page.locator(".sh-use").filter({ has: action(page, key) });
const count = (map, key) => Number(map?.mapValue.fields?.[key]?.integerValue ?? 0);

async function seed(owner, id, level, legacy, campaignId) {
  const warlock = {
    subclass: legacy ? "The Fiend" : "Fiend Patron",
    features: ["Pact Magic", "True Seeing (Mystic Arcanum)"],
    spells: ["Eldritch Blast", "Invisibility"],
  };
  const path = "users/" + owner.localId + "/characters/" + id;
  // Seed progressed sheets as emulator admin; all play and verification use signed-in sessions.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, level, ruleset: legacy ? "5e-2014" : "5e-2024",
    species: "Elf", background: "Acolyte", equipment: [], notes: "Keep",
    abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 12, cha: 18 },
    maxHp: 120, currentHp: 70, tempHp: 0, ac: 12, speed: 30, skillProficiencies: [],
    usesUsed: { "Mystic Arcanum 6": 1, custom: 2 }, spellCasts: { Invisibility: 1 }, concentration: "Invisibility",
    ...(campaignId ? {
      campaignId, name: mixedName, className: "Bard", subclass: "College of Lore",
      savingThrows: ["dex", "cha"], features: ["Spellcasting"], spells: ["Vicious Mockery", "Healing Word"],
      progression: {
        order: ["Bard", "Warlock"], levels: { Bard: 9, Warlock: 11 }, last: "Warlock",
        secondary: { Warlock: warlock },
      },
      slotsUsed: { 1: 2, 5: 1, pact: 3 },
    } : {
      ...warlock, name: id, className: "Warlock", savingThrows: ["wis", "cha"], slotsUsed: { pact: 4 },
    }),
  });
  return { owner, path, initial, id, key: legacy ? master : cunning };
}

async function persisted(sheet, pact, used, afterLongRest = false, firstLevel = 0) {
  const { initial, key } = sheet;
  const expected = {
    pact, used, arcanum: afterLongRest ? 0 : 1,
    ordinary: afterLongRest ? [firstLevel, 0] : [1, 5].map(level => count(initial.slotsUsed, level)),
  };
  let actual;
  for (let i = 0; i < 40; i++) {
    const saved = await request(sheet.path, sheet.owner);
    actual = {
      pact: count(saved.slotsUsed, "pact"), used: count(saved.usesUsed, key),
      arcanum: count(saved.usesUsed, "Mystic Arcanum 6"),
      ordinary: [1, 5].map(level => count(saved.slotsUsed, level)),
    };
    if (isDeepStrictEqual(actual, expected)) {
      assert.equal(count(saved.usesUsed, key === master ? cunning : master), 0);
      assert.equal(count(saved.usesUsed, "custom"), 2);
      assert.deepEqual(saved.progression, initial.progression);
      if (!afterLongRest) {
        assert.deepEqual(saved.currentHp, initial.currentHp);
        assert.deepEqual(saved.concentration, initial.concentration);
        assert.deepEqual(saved.spellCasts, initial.spellCasts);
      }
      return;
    }
    await delay(150);
  }
  assert.deepEqual(actual, expected, sheet.id);
}

async function open(page, sheet, asDM = false) {
  const route = asDM ? sheet.owner.localId + "/" + sheet.id : sheet.id;
  await page.goto(base + "/sheet/" + route + "?tab=actions");
  await page.getByText("Aktionen im Kampf", { exact: true }).waitFor();
}

async function recover(page, sheet, remaining) {
  const button = action(page, sheet.key);
  await button.waitFor();
  assert.equal(await action(page, sheet.key === master ? cunning : master).count(), 0);
  const amount = count(sheet.initial.slotsUsed, "pact") - remaining;
  await row(page, sheet.key).getByText("+" + amount + " zurück").waitFor();
  await shot(page, "pact-" + sheet.id, row(page, sheet.key));
  await button.click();
  const confirm = page.getByRole("dialog", { name: "Ritual abschließen", exact: true });
  await b(confirm, "Ritual abschließen").click();
  await persisted(sheet, remaining, 1);
  await page.reload();
  await button.waitFor();
  assert(await button.isDisabled());
}

try {
  const [mobile, owner] = await account("pact", 390);
  const [desktop, dm] = await account("pact-dm", 1440);
  const cid = "pact-" + Date.now();
  await request("campaigns/" + cid, dm, {
    ownerId: dm.localId, members: [dm.localId, owner.localId], memberNames: {}, name: "Pact Magic",
    characterRefs: [{ uid: owner.localId, characterId: "party", name: mixedName, className: "Bard", level: 20 }],
    level: 20, createdAt: Date.now(), settings: { multiclass: true, ruleset: "5e-2024",
      rest: { variant: "standard", playersMayRest: false, longRestHp: "all" } },
  });
  const party = await seed(owner, "party", 20, false, cid);
  await open(mobile, party);
  assert(await b(mobile, short).isDisabled());
  assert(await b(mobile, long).isDisabled());
  // A one-minute rite is not a rest. Warlock 11, not total level 20, restores two of three.
  await recover(mobile, party, 1);
  await shot(mobile, "pact-spent", row(mobile, cunning));
  await open(desktop, party, true);
  await b(desktop, short).click();
  const panel = desktop.getByRole("dialog", { name: "Kurze Rast", exact: true });
  await b(panel, "Rast beenden").click();
  await panel.waitFor({ state: "hidden" });
  await persisted(party, 0, 1);
  await b(desktop, long).click();
  await persisted(party, 0, 0, true);
  await mobile.reload();
  await action(mobile, cunning).waitFor();
  assert(await action(mobile, cunning).isDisabled(), "no spent Pact Slots");
  await mobile.getByRole("tab", { name: "Zauber", exact: true }).click();
  await b(mobile, "Pact Slot 1 frei").click();
  await persisted(party, 1, 0, true);
  await mobile.getByRole("tab", { name: "Aktionen", exact: true }).click();
  // Queue a DM's ordinary-slot correction offline. Replaying it must not undo the owner's rite.
  await desktop.getByRole("tab", { name: "Zauber", exact: true }).click();
  await b(desktop, "Pact Slot 1 verbraucht").waitFor();
  await desktop.context().setOffline(true);
  try {
    await b(desktop, "Slot Grad 1 1 frei").click();
    await b(desktop, "Slot Grad 1 1 verbraucht").waitFor();
    await action(mobile, cunning).click();
    await b(mobile.locator("dialog.tt-confirm"), "Ritual abschließen").click();
    await persisted(party, 0, 1, true); // Capped at the one spent slot.
  } finally {
    await desktop.context().setOffline(false);
  }
  await persisted(party, 0, 1, true, 1);
  await mobile.getByRole("tab", { name: "Zauber", exact: true }).click();
  const healing = mobile.locator(".sh-spell").filter({ hasText: "Healing Word" });
  await b(healing, "Cast").click();
  const picker = mobile.getByRole("dialog", { name: "Healing Word wirken" });
  await picker.getByRole("button", { name: /Pact · Grad 5/ }).click();
  await persisted(party, 1, 1, true, 1);
  assert.equal(count((await request(party.path, owner)).spellCasts, "Healing Word"), 1);

  await open(desktop, await seed(dm, "legacy-19", 19, true));
  assert.equal(await action(desktop, master).count(), 0);
  assert.equal(await action(desktop, cunning).count(), 0);
  for (const legacy of [true, false]) {
    const capstone = await seed(dm, legacy ? "legacy-20" : "revised-20", 20, legacy);
    await open(desktop, capstone);
    await recover(desktop, capstone, 0);
    await b(desktop, long).click();
    await persisted(capstone, 0, 0, true);
  }
  assert.deepEqual(errors, []);
  console.log("Pact recovery passed: secondary Warlock, DM-only rests, slot isolation, Long Rest resets and both capstones.");
} finally {
  await browser.close();
}
