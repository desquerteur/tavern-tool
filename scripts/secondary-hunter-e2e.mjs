// Signed-in owner and current DM on demo-tavern only. Pass the screenshot directory as argv[2].
import assert from "node:assert/strict";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const prey = "Hunter's Prey";
const defense = "Defensive Tactics";
const short = "☾ Kurze Rast";
const long = "☀ Lange Rast";
const label = (dialog, name) => dialog.getByLabel(name, { exact: true });

function fighter(ownerId, level, campaignId) {
  return {
    ownerId, name: "Fighter 4 + Hunter " + level, ruleset: "5e-2024", className: "Fighter",
    subclass: "Champion", level: 4 + level, ...(campaignId && { campaignId }),
    species: "Orc", background: "Soldier", abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 14, cha: 10 },
    maxHp: 60, currentHp: 17, tempHp: 3, ac: 14, speed: 30, hitDiceSpent: { 10: 2 }, hitDiceUsed: 2,
    skillProficiencies: ["Athletics", "Perception"], savingThrows: ["str", "con"],
    features: ["Second Wind"], spells: [], equipment: ["Longbow"], notes: "Keep on both rests",
    weaponMasteries: ["flail", "maul", "longbow"], slotsUsed: { 1: 1 },
    usesUsed: { "Second Wind": 2, "Favored Enemy": 1, custom: 2 },
    progression: {
      order: ["Fighter", "Ranger"], levels: { Fighter: 4, Ranger: level }, last: "Fighter",
      secondary: { Ranger: {
        subclass: "Hunter", skill: "Animal Handling", weaponMasteries: ["club", "dagger"],
        features: ["Favored Enemy"], spells: ["Alarm", "Goodberry", "Fog Cloud", "Longstrider"],
        hunterChoices: { prey: "Colossus Slayer", ...(level === 7 && { defense: "Escape the Horde" }) },
      } },
    },
  };
}

function checkRest(seed, saved, level, isLong) {
  const expected = structuredClone(seed.progression);
  const picks = expected.mapValue.fields.secondary.mapValue.fields.Ranger.mapValue.fields.hunterChoices.mapValue.fields;
  picks.prey.stringValue = isLong ? "Colossus Slayer" : "Horde Breaker";
  if (level === 7) picks.defense.stringValue = isLong ? "Escape the Horde" : "Multiattack Defense";
  assert.deepEqual(saved.progression, expected);
  assert.equal(saved.hunterChoices, undefined);
  assert.ok(saved.hunterRestAt?.timestampValue);
  for (const key of ["ownerId", "campaignId", "className", "subclass", "level", "features", "weaponMasteries", "notes"]) {
    assert.deepEqual(saved[key], seed[key], key);
  }
  const uses = saved.usesUsed.mapValue.fields;
  assert.equal(uses.custom.integerValue, "2");
  if (isLong) {
    assert.equal(saved.currentHp.integerValue, seed.campaignId ? "47" : "60");
    assert.equal(saved.tempHp.integerValue, "0");
    assert.equal(saved.hitDiceSpent.mapValue.fields["10"].integerValue, "0");
    assert.equal(saved.slotsUsed.mapValue.fields?.["1"], undefined);
    assert.equal(uses["Second Wind"], undefined);
    assert.equal(uses["Favored Enemy"], undefined);
  } else {
    for (const key of ["currentHp", "tempHp", "hitDiceSpent", "slotsUsed"]) assert.deepEqual(saved[key], seed[key], key);
    assert.equal(uses["Second Wind"].integerValue, "1");
    assert.equal(uses["Favored Enemy"].integerValue, "1");
  }
}

async function exchange(page, ownerPage, owner, level, campaignId) {
  const id = "mixed-hunter-" + level;
  const path = "users/" + owner.localId + "/characters/" + id;
  const data = fighter(owner.localId, level, campaignId);
  // A progressed character cannot be created directly by a player. Only the fixture uses emulator admin.
  const seed = await request(path, { idToken: "owner" }, data);
  const open = async (p, key) => {
    await p.goto(base + "/sheet/" + key + "?tab=features");
    await p.getByRole("heading", { name: data.name, exact: true }).waitFor();
    assert.equal(await b(p, "Hunter-Optionen wählen").count(), 0);
  };
  if (campaignId) {
    await open(ownerPage, id);
    assert(await b(ownerPage, short).isDisabled());
    assert(await b(ownerPage, long).isDisabled());
  }
  await open(page, campaignId ? owner.localId + "/" + id : id);
  const dialog = name => page.getByRole("dialog", { name, exact: true });
  const sr = dialog("Kurze Rast");
  const lr = dialog("Lange Rast · Hunter");
  await b(page, short).click();
  await label(sr, prey).selectOption("Horde Breaker");
  await b(sr, "Schließen").click();
  await sr.waitFor({ state: "hidden" });
  assert.deepEqual(await request(path, owner), seed, "cancel must not exchange or recharge");

  await b(page, short).click();
  assert.equal(await label(sr, prey).inputValue(), "Colossus Slayer");
  await label(sr, prey).selectOption("Horde Breaker");
  if (level === 7) await label(sr, defense).selectOption("Multiattack Defense");
  else assert.equal(await label(sr, defense).count(), 0, "total level 7 is not Ranger 7");
  await shot(page, "secondary-hunter-short", sr);
  await b(sr, "Rast beenden").click();
  await sr.waitFor({ state: "hidden" });
  const rested = await request(path, owner);
  checkRest(seed, rested, level, false);

  await page.reload();
  await b(page, long).click();
  assert.equal(await label(lr, prey).inputValue(), "Horde Breaker");
  await label(lr, prey).selectOption("Colossus Slayer");
  if (level === 7) {
    assert.equal(await label(lr, defense).inputValue(), "Multiattack Defense");
    await label(lr, defense).selectOption("Escape the Horde");
  } else assert.equal(await label(lr, defense).count(), 0);
  await shot(page, "secondary-hunter-long", lr);
  await b(lr, "Lange Rast abschließen").click();
  await lr.waitFor({ state: "hidden" });
  const saved = await request(path, owner);
  checkRest(seed, saved, level, true);
  assert.notEqual(saved.hunterRestAt.timestampValue, rested.hunterRestAt.timestampValue);
  await ownerPage.reload();
  await ownerPage.locator("p").filter({ hasText: prey + ": Colossus Slayer" }).waitFor();
  if (level === 7) await ownerPage.locator("p").filter({ hasText: defense + ": Escape the Horde" }).waitFor();
  if (campaignId) assert(await b(ownerPage, long).isDisabled());
}

try {
  const [mobile, owner] = await account("secondary-hunter", 390);
  const [desktop, dm] = await account("secondary-hunter-dm", 1440);
  await exchange(mobile, mobile, owner, 7);
  const campaignId = "secondary-hunter-" + Date.now();
  await request("campaigns/" + campaignId, dm, {
    ownerId: dm.localId, members: [dm.localId, owner.localId], memberNames: {}, name: "Hunter rests",
    level: 7, createdAt: Date.now(), settings: { multiclass: true, ruleset: "5e-2024",
      rest: { variant: "standard", playersMayRest: false, longRestHp: "half" } },
  });
  await exchange(desktop, mobile, owner, 3, campaignId);
  assert.deepEqual(errors, []);
  console.log("Secondary 2024 Hunter passed: mobile owner, locked player and desktop DM, Ranger 7/3 short and long rests.");
} finally {
  await browser.close();
}
