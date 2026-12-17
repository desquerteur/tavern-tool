// Signed-in demo-tavern only. Run: node scripts/stonecunning-e2e.mjs ../shots/stonecunning
import assert from "node:assert/strict";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const custom = { custom: 2 };
const action = "Steingespür einsetzen";
const skill = "Stonecunning";
const title = "Stonecunning · History";
const extras = page => page.getByRole("tab", { name: "Extras", exact: true });
const log = page => page.getByRole("tabpanel").locator(".sh-log");

async function locale(page, lang) {
  await page.locator("select.locale-switch").selectOption(lang);
  await page.locator('html[lang="' + lang + '"]').waitFor();
}

async function seed(page, owner, id, overrides = {}) {
  const path = "users/" + owner.localId + "/characters/" + id;
  const legacy = overrides.ruleset === "5e-2014";
  // Only seed as admin. Read all subsequent state as the signed-in player.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, level: 5, background: "Criminal",
    abilities: { str: 10, dex: 16, con: 14, int: 14, wis: 10, cha: 14 },
    equipment: [], spells: [], skillProficiencies: [], notes: "Keep", usesUsed: custom,
    currentHp: 8, maxHp: 38, tempHp: 0, ac: 13,
    ...(legacy ? {
      species: "Hill Dwarf", speed: 25, className: "Rogue", savingThrows: ["dex", "int"],
      features: ["Expertise", "Stonecunning"],
    } : {
      ruleset: "5e-2024", species: "Dwarf", speed: 30, className: "Warlock", savingThrows: ["wis", "cha"],
      features: ["Pact Magic"],
      // Neither class alone has PB +3.
      progression: {
        order: ["Warlock", "Sorcerer"], levels: { Warlock: 2, Sorcerer: 3 }, last: "Sorcerer",
        secondary: { Sorcerer: { subclass: "Draconic Sorcery", features: ["Font of Magic"], spells: ["Fire Bolt"] } },
      },
    }),
    ...overrides,
  });
  await page.goto(base + "/sheet/" + id + "?tab=actions");
  await page.getByText(legacy ? "Actions in combat" : "Aktionen im Kampf", { exact: true }).waitFor();
  return { path, owner, initial };
}

async function check({ path, owner, initial }, spent, rested = false) {
  const saved = await request(path, owner);
  const counters = Object.fromEntries(Object.entries(saved.usesUsed.mapValue.fields)
    .map(([k, v]) => [k, Number(v.integerValue)]));
  assert.deepEqual(counters, spent ? { ...custom, Stonecunning: spent } : custom, path);
  assert.deepEqual(saved.currentHp, rested ? initial.maxHp : initial.currentHp);
  for (const key of ["level", "ruleset", "species", "progression", "features", "abilities", "skillProficiencies", "expertise", "maxHp", "notes"]) {
    assert.deepEqual(saved[key], initial[key], path + ": " + key);
  }
}

async function choose(dialog, label) {
  await b(dialog, label).click();
  await dialog.waitFor({ state: "hidden" });
}

async function revised(page, owner) {
  const use = b(page, action);
  const row = page.locator(".sh-use").filter({ has: use });
  const dialog = page.locator("dialog.tt-confirm");
  const toast = page.locator(".sh-toast");
  await seed(page, owner, "Elf", { species: "Elf", features: [skill] });
  assert.equal(await use.count(), 0, "an imported trait name does not grant the action");
  await seed(page, owner, "Down", { currentHp: 0 });
  assert(await use.isDisabled());

  const sheet = await seed(page, owner, "Thora");
  assert.equal(await row.locator(".sh-box").count(), 3);
  assert.equal(await page.locator('.sh-collapse-body [aria-label="Steingespür"]').count(), 0);
  await use.click();
  const preview = await dialog.locator("p").innerText();
  assert.match(preview, /Stein berühren/i);
  assert.match(preview, /60\s*ft/);
  assert.match(preview, /10\s*(Spiel)?[Mm]in/);
  await shot(page, "stonecunning-confirm", dialog);
  await choose(dialog, "Abbrechen");
  await check(sheet, 0);
  assert.equal(await toast.count(), 0);

  for (let spent = 1; spent <= 3; spent++) {
    await use.click();
    await choose(dialog, action);
    await toast.filter({ hasText: "Erschütterungssinn" }).waitFor();
    await b(toast, "Schließen").click();
    await check(sheet, spent);
    if (spent === 1) {
      await extras(page).click();
      await log(page).filter({ hasText: "Erschütterungssinn" }).waitFor();
      assert.equal(await log(page).count(), 1, "cancel creates no history entry");
      await page.getByRole("tab", { name: "Aktionen", exact: true }).click();
      await page.reload();
      await use.waitFor();
    }
    assert.equal(await row.locator(".sh-box.on").count(), spent);
    assert.equal(await use.isEnabled(), spent < 3);
  }
  await b(page, "☾ Kurze Rast").click();
  await choose(page.getByRole("dialog", { name: "Kurze Rast", exact: true }), "Rast beenden");
  await check(sheet, 3);
  assert(await use.isDisabled());
  await b(page, "☀ Lange Rast").click();
  await toast.filter({ hasText: "Lange Rast beendet" }).waitFor();
  await check(sheet, 0, true);
  assert.equal(await row.locator(".sh-box.on").count(), 0);
  assert(await use.isEnabled());
}

async function legacy(page, owner) {
  const ruleset = "5e-2014";
  const special = b(page, skill);
  const history = page.locator(".sh-collapse-body button.sh-row").filter({ has: page.getByText("History", { exact: true }) });
  await seed(page, owner, "HighElf", { ruleset, species: "High Elf" });
  await history.waitFor();
  assert.equal(await special.count(), 0);
  for (const [id, ordinary] of [["Untrained", 2], ["Trained", 5], ["Expert", 8]]) {
    const sheet = await seed(page, owner, id, {
      ruleset, skillProficiencies: ordinary > 2 ? ["History"] : [], expertise: ordinary === 8 ? ["History"] : [],
    });
    await special.waitFor();
    assert.equal(await special.locator(".sh-row-abbr").innerText(), "INT");
    assert.equal(await special.locator(".sh-row-val").innerText(), "+8");
    assert.match(await page.locator("#stone-history").innerText(), /origin of stonework/i);
    assert.equal(await page.locator(".sh-use").filter({ hasText: skill }).count(), 0);
    assert.equal(await history.locator(".sh-row-val").innerText(), "+" + ordinary);
    await page.evaluate(async () => {
      const { onRoll } = await import("/src/lib/rollEvents.ts");
      window.stoneRolls = [];
      onRoll(event => window.stoneRolls.push(event));
    });
    await history.click();
    const toast = page.locator(".sh-toast");
    await toast.getByText("History", { exact: true }).waitFor();
    await b(toast, "Close").click();
    await special.click();
    await toast.getByText(title, { exact: true }).waitFor();
    if (ordinary === 2) await shot(page, "stonecunning-history", special);
    await b(toast, "Close").click();
    await extras(page).click();
    const labels = log(page).locator("strong");
    assert.deepEqual(await labels.allTextContents(), [title, "History"]);
    await locale(page, "de");
    assert.deepEqual(await labels.allTextContents(), ["Steingespür · Geschichte", "Geschichte"]);
    await locale(page, "en");
    // INT +2 plus twice PB, instead of (never stacked with) the normal proficiency bonus.
    const rolls = await page.evaluate(() => window.stoneRolls);
    assert.deepEqual(rolls.map(e => [e.kind, e.result.modifier, e.result.rolls.map(d => d.sides)]),
      [["skill", ordinary, [20]], ["skill", 8, [20]]]);
    assert.equal(rolls[1].label, title);
    await check(sheet, 0);
  }
}

try {
  for (const width of [390, 1440]) {
    const [page, owner] = await account("stonecunning-" + width, width);
    page.setDefaultTimeout(8000);
    await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
    if (width === 390) await revised(page, owner);
    else {
      await locale(page, "en");
      await legacy(page, owner);
    }
    await page.close();
    console.log("Stonecunning passed", width, width === 390 ? "DE 2024" : "EN 2014");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
