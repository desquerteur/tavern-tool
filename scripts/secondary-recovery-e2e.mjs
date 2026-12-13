// Authenticated demo-tavern only. Pass the screenshot directory as argv[2].
import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { setTimeout as delay } from "node:timers/promises";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const short = "☾ Kurze Rast";
const long = "☀ Lange Rast";
const dialog = (page, name) => page.getByRole("dialog", { name, exact: true });
const row = (page, name) => page.locator(".sh-spell").filter({
  has: page.locator(".sh-spell-name").filter({ hasText: new RegExp("^" + name) }),
});
const count = (field, key) => Number(field?.mapValue.fields?.[key]?.integerValue ?? 0);

async function seed(owner, id, legacy = false, campaignId) {
  const level = legacy ? 2 : 6;
  const data = {
    ownerId: owner.localId, name: "Fighter 4 + Land Druid " + level, ruleset: legacy ? "5e-2014" : "5e-2024",
    className: "Fighter", subclass: "Champion", level: 4 + level, ...(campaignId && { campaignId }),
    species: "Elf", background: "Soldier", abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 14, cha: 10 },
    maxHp: 52, currentHp: 30, tempHp: 0, ac: 14, speed: 30, skillProficiencies: [], savingThrows: ["str", "con"],
    features: ["Second Wind"], spells: [], equipment: [], notes: "Keep on rest",
    ...(!legacy && { weaponMasteries: ["flail", "maul", "longbow"] }),
    slotsUsed: legacy ? { 1: 1 } : { 1: 2, 2: 1, 3: 3 }, usesUsed: { "Second Wind": 1, custom: 2 },
    progression: {
      order: ["Fighter", "Druid"], levels: { Fighter: 4, Druid: level }, last: "Fighter",
      secondary: { Druid: {
        subclass: "Circle of the Land", features: legacy ? [] : ["Primal Order: Warden"],
        ...(legacy ? { landBonusCantrip: "Produce Flame" } : { landTerrain: "Polar" }),
        spells: ["Guidance", "Mending", "Healing Word", "Entangle"],
      } },
    },
  };
  const path = "users/" + owner.localId + "/characters/" + id;
  // Only seeding an already progressed sheet requires emulator admin.
  const initial = await request(path, { idToken: "owner" }, data);
  return { owner, id, path, initial };
}

async function persisted(sheet, freeCast, recovery, slots) {
  const expected = { freeCast, recovery, slots };
  let actual;
  for (let i = 0; i < 40; i++) {
    const saved = await request(sheet.path, sheet.owner);
    actual = {
      freeCast: count(saved.usesUsed, "lr:circle-spell"),
      recovery: count(saved.usesUsed, "lr:circle-slots"),
      slots: [1, 2, 3].map(key => count(saved.slotsUsed, key)),
    };
    if (isDeepStrictEqual(actual, expected)) {
      assert.deepEqual(saved.progression, sheet.initial.progression);
      assert.equal(saved.landTerrain, undefined);
      assert.equal(count(saved.usesUsed, "custom"), 2);
      return saved;
    }
    await delay(150);
  }
  assert.deepEqual(actual, expected, sheet.id);
}

async function open(page, sheet, dm = false) {
  const route = dm ? sheet.owner.localId + "/" + sheet.id : sheet.id;
  await page.goto(base + "/sheet/" + route + "?tab=spells");
  await row(page, "Healing Word").waitFor();
}

async function castFree(page) {
  await b(row(page, "Sleet Storm"), "Cast").click();
  const cast = dialog(page, "Sleet Storm wirken");
  await cast.getByRole("button", { name: /Natural Recovery/ }).click();
  await cast.waitFor({ state: "hidden" });
  await page.locator(".sh-concbar").getByText("Sleet Storm", { exact: true }).waitFor();
  await page.getByText(/Natural Recovery: verbraucht/).waitFor();
}

async function rest(page, budget) {
  await b(page, short).click();
  const panel = dialog(page, "Kurze Rast");
  await panel.getByText("Gewählte Slot-Grade: 0/" + budget).waitFor();
  return panel;
}

async function finish(panel) {
  await b(panel, "Rast beenden").click();
  await panel.waitFor({ state: "hidden" });
}

try {
  const [mobile, owner] = await account("recovery", 390);
  const [desktop, dm] = await account("recovery-dm", 1440);
  const solo = await seed(owner, "solo");
  await open(mobile, solo);
  await mobile.getByText(/Natural Recovery: 1× ohne Slot/).waitFor();
  await b(row(mobile, "Healing Word"), "Cast").click();
  const normal = dialog(mobile, "Healing Word wirken");
  await normal.waitFor();
  assert.equal(await normal.getByRole("button", { name: /Natural Recovery/ }).count(), 0);
  await b(normal, "Schließen").click();

  // All third-level slots are spent; a Circle spell is still available exactly once.
  await castFree(mobile);
  const cast = await persisted(solo, 1, 0, [2, 1, 3]);
  assert.equal(cast.concentration.stringValue, "Sleet Storm");
  assert.equal(count(cast.spellCasts, "Sleet Storm"), 1);
  assert(await b(row(mobile, "Sleet Storm"), "Cast").isDisabled());
  await shot(mobile, "secondary-recovery-cast", mobile.locator(".sh-concbar"));

  const panel = await rest(mobile, 3);
  await panel.getByLabel(/Grad 1 /).selectOption("2");
  await panel.getByLabel(/Grad 2 /).selectOption("1");
  assert(await b(panel, "Rast beenden").isDisabled(), "budget uses Druid level, not character level");
  await panel.getByLabel(/Grad 1 /).selectOption("1");
  await shot(mobile, "secondary-recovery-slots", panel);
  await finish(panel);
  await persisted(solo, 1, 1, [1, 0, 3]);
  await mobile.reload();
  await mobile.getByText(/Natural Recovery: verbraucht/).waitFor();
  await b(mobile, short).click();
  await panel.getByText("Verbraucht bis zur nächsten langen Rast.").waitFor();
  await b(panel, "Schließen").click();
  await b(mobile, long).click();
  await b(dialog(mobile, "Lange Rast"), "Lange Rast abschließen").click();
  const reset = await persisted(solo, 0, 0, [0, 0, 0]);
  assert.equal(reset.concentration.stringValue, "");
  assert.equal(count(reset.spellCasts, "Sleet Storm"), 0);
  await mobile.reload();
  await mobile.getByText(/Natural Recovery: 1× ohne Slot/).waitFor();

  const legacy = await seed(dm, "legacy", true);
  await open(desktop, legacy);
  assert.equal(await desktop.getByText(/Natural Recovery:/).count(), 0);
  await b(row(desktop, "Healing Word"), "Cast").click();
  await persisted(legacy, 0, 0, [2, 0, 0]);
  const old = await rest(desktop, 1);
  const grade = old.getByLabel(/Grad 1 /);
  assert.equal(await grade.locator("option").count(), 2, "only zero or one slot at Druid 2");
  await grade.selectOption("1");
  await shot(desktop, "secondary-recovery-legacy", old);
  await finish(old);
  await persisted(legacy, 0, 1, [1, 0, 0]);

  // A DM-only rest can restore slots first without spending the owner's free cast.
  const cid = "secondary-recovery-" + Date.now();
  await request("campaigns/" + cid, dm, {
    ownerId: dm.localId, members: [dm.localId, owner.localId], memberNames: {}, name: "Recovery",
    characterRefs: [{ uid: owner.localId, characterId: "party", name: "Fighter 4 + Land Druid 6", className: "Fighter", level: 10 }],
    level: 10, createdAt: Date.now(), settings: { multiclass: true, ruleset: "5e-2024",
      rest: { variant: "standard", playersMayRest: false, longRestHp: "all" } },
  });
  const party = await seed(owner, "party", false, cid);
  await open(mobile, party);
  assert(await b(mobile, short).isDisabled());
  assert(await b(mobile, long).isDisabled());
  await open(desktop, party, true);
  const delegated = await rest(desktop, 3);
  await delegated.getByLabel(/Grad 3 /).selectOption("1");
  await finish(delegated);
  await persisted(party, 0, 1, [2, 1, 2]);
  await mobile.reload();
  await castFree(mobile);
  await persisted(party, 1, 1, [2, 1, 2]);
  assert.deepEqual(errors, []);
  console.log("Secondary Land recovery passed: 2024 free cast, concentration, independent rest counters, 2014 slots and DM-only rest.");
} finally {
  await browser.close();
}
