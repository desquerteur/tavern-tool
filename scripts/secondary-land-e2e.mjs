// Authenticated demo-tavern only. Pass the screenshot directory as argv[2].
import assert from "node:assert/strict";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const long = "☀ Lange Rast";
const released = "Landtyp nach Rast wählen";
const spell = (page, name) => page.locator(".sh-spell-name").filter({ hasText: new RegExp("^" + name) });
const path = (owner, id) => "users/" + owner.localId + "/characters/" + id;

function fighter(ownerId, level, campaignId) {
  return {
    ownerId, name: "Fighter 4 + Land Druid " + level, ruleset: "5e-2024", className: "Fighter",
    subclass: "Champion", level: 4 + level, ...(campaignId && { campaignId }),
    species: "Orc", background: "Soldier", abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 14, cha: 10 },
    maxHp: 60, currentHp: 17, tempHp: 3, ac: 14, speed: 30, hitDiceSpent: { 10: 2 }, hitDiceUsed: 2,
    skillProficiencies: ["Athletics", "Perception"], savingThrows: ["str", "con"],
    features: ["Second Wind"], spells: [], equipment: ["Longbow"], notes: "Keep on rest",
    weaponMasteries: ["flail", "maul", "longbow"], slotsUsed: { 2: 1 }, usesUsed: { "Second Wind": 2, custom: 2 },
    progression: {
      order: ["Fighter", "Druid"], levels: { Fighter: 4, Druid: level }, last: "Fighter",
      secondary: { Druid: {
        subclass: "Circle of the Land", landTerrain: "Arid", features: ["Primal Order: Warden"],
        spells: ["Guidance", "Mending", "Healing Word", "Entangle"],
      } },
    },
  };
}

function checkRest(seed, saved, terrain) {
  const expected = structuredClone(seed.progression);
  expected.mapValue.fields.secondary.mapValue.fields.Druid.mapValue.fields.landTerrain.stringValue = terrain;
  assert.deepEqual(saved.progression, expected);
  assert.equal(saved.landTerrain, undefined, "do not write the Fighter's terrain");
  assert.ok(saved.landRestAt?.timestampValue);
  for (const key of ["ownerId", "campaignId", "className", "subclass", "level", "features", "spells", "weaponMasteries", "notes"]) {
    assert.deepEqual(saved[key], seed[key], key);
  }
  assert.equal(saved.currentHp.integerValue, seed.campaignId ? "47" : "60");
  assert.equal(saved.tempHp.integerValue, "0");
  assert.equal(saved.slotsUsed.mapValue.fields?.["2"], undefined);
  assert.equal(saved.usesUsed.mapValue.fields.custom.integerValue, "2");
  assert.equal(saved.usesUsed.mapValue.fields["Second Wind"], undefined);
}

async function open(page, id, data) {
  await page.goto(base + "/sheet/" + id + "?tab=spells");
  await page.getByRole("heading", { name: data.name, exact: true }).waitFor();
  await spell(page, "Guidance").waitFor();
  assert.equal(await b(page, "Gelände wählen").count(), 0, "no secondary repair outside a rest");
  assert.equal(await b(page, released).count(), 0);
}

async function swap(page, group) {
  const trigger = group ? released : long;
  const dialog = page.getByRole("dialog", { name: group ? "Circle of the Land" : "Lange Rast", exact: true });
  const pick = dialog.getByLabel("Landtyp");
  await b(page, trigger).click();
  assert.equal(await pick.inputValue(), "Arid");
  await pick.selectOption(group ? "Polar" : "Tropical");
  const preview = await dialog.locator(".land-choice small").innerText();
  assert.match(preview, group ? /Ray of Frost/ : /Stinking Cloud/);
  assert.doesNotMatch(preview, group ? /Sleet Storm/ : /Polymorph/, "use Druid level, not total level");
  await shot(page, group ? "secondary-land-released" : "secondary-land-rest", dialog);
  await b(dialog, group ? "Auswahl speichern" : "Lange Rast abschließen").click();
  await dialog.waitFor({ state: "hidden" });
  await page.reload();
  await spell(page, group ? "Ray of Frost" : "Acid Splash").waitFor();
  await spell(page, group ? "Hold Person" : "Stinking Cloud").waitFor();
  await spell(page, "Healing Word").waitFor();
  for (const name of ["Fire Bolt", "Fireball", group ? "Sleet Storm" : "Polymorph"]) {
    assert.equal(await spell(page, name).count(), 0, name);
  }
  assert.equal(await b(page, released).count(), 0);
  assert.equal(await b(page, "Gelände wählen").count(), 0);
}

try {
  const [mobile, owner] = await account("secondary-land", 390);
  const [desktop, dm] = await account("secondary-land-dm", 1440);
  // Progressed sheets cannot be created directly by players. Only seed data uses emulator admin.
  const fixture = { idToken: "owner" };
  const solo = fighter(owner.localId, 5);
  const soloPath = path(owner, "solo");
  const seed = await request(soloPath, fixture, solo);
  await open(mobile, "solo", solo);
  await spell(mobile, "Fireball").waitFor();
  await b(mobile, long).click();
  const rest = mobile.getByRole("dialog", { name: "Lange Rast", exact: true });
  await rest.getByLabel("Landtyp").selectOption("Polar");
  await b(rest, "Schließen").click();
  await rest.waitFor({ state: "hidden" });
  assert.deepEqual(await request(soloPath, owner), seed, "cancel must not change terrain or recharge");
  await swap(mobile, false);
  const rested = await request(soloPath, owner);
  checkRest(seed, rested, "Tropical");
  assert.equal(rested.landRestCampaign, undefined);

  const missing = fighter(owner.localId, 3);
  delete missing.progression.secondary.Druid.landTerrain;
  await request(path(owner, "missing"), fixture, missing);
  await open(mobile, "missing", missing);

  const cid = "secondary-land-" + Date.now();
  const group = fighter(owner.localId, 3, cid);
  await request("campaigns/" + cid, dm, {
    ownerId: dm.localId, members: [dm.localId, owner.localId], memberNames: {}, name: "Land rests",
    characterRefs: [{ uid: owner.localId, characterId: "party", name: group.name, className: group.className, level: group.level }],
    level: group.level, createdAt: Date.now(), settings: { multiclass: true, ruleset: "5e-2024",
      rest: { variant: "standard", playersMayRest: false, longRestHp: "half" } },
  });
  const partyPath = path(owner, "party");
  const member = await request(partyPath, fixture, group);
  await open(mobile, "party", group);
  await spell(mobile, "Fire Bolt").waitFor();
  assert(await b(mobile, long).isDisabled());
  assert(await b(mobile, "☾ Kurze Rast").isDisabled());
  await desktop.goto(base + "/campaigns/" + cid);
  await b(desktop, "Long Rest").click();
  await desktop.getByText("Long Rest für die Gruppe ausgeführt").waitFor();
  const grant = await request(partyPath, owner);
  checkRest(member, grant, "Arid");
  assert.equal(grant.landRestCampaign.stringValue, cid);
  await shot(desktop, "secondary-land-party", desktop.locator(".camp-rest"));
  await swap(mobile, true);
  const chosen = await request(partyPath, owner);
  checkRest(member, chosen, "Polar");
  assert.equal(chosen.landRestCampaign?.stringValue, undefined);
  assert.deepEqual(chosen.landRestAt, grant.landRestAt, "using the grant must not trigger another rest");
  assert(await b(mobile, long).isDisabled());
  assert.deepEqual(errors, []);
  console.log("Secondary 2024 Land passed: mobile self-rest, DM party release, one-use locked owner choice and spell grants.");
} finally {
  await browser.close();
}
