// Signed-in demo-tavern only. Run: node scripts/gnome-e2e.mjs ../shots/gnome
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { completeEquipment } from "./builder-equipment.mjs";
import { account, b, base, browser, errors, request, shot, strings } from "./spell-test-session.mjs";

const animals = "Speak with Animals";
const key = "Gnomish Lineage";
const spent = doc => Number(doc.usesUsed?.mapValue.fields?.[key]?.integerValue ?? 0);

// Cantrips and rituals use a non-blocking write; wait for the real server count, not the optimistic UI.
async function recorded(read, spell, count) {
  const end = Date.now() + 8000;
  for (;;) {
    const doc = await read();
    const actual = Number(doc.spellCasts?.mapValue.fields?.[spell]?.integerValue ?? 0);
    if (actual === count) return doc;
    if (actual > count || Date.now() >= end) assert.equal(actual, count, spell + " cast count");
    await delay(100);
  }
}

async function forestCasts(page, row, read, saved) {
  const cast = b(row, "Cast");
  const dialog = page.getByRole("dialog");
  const free = dialog.locator('[data-gnome-free="Speak with Animals"]');
  // Level 5 means three uses even on a Fighter. The second use must increment, not overwrite.
  for (let n = 1; n <= 3; n++) {
    await cast.click();
    assert((await free.innerText()).includes((4 - n) + "/3"));
    if (n === 2) await shot(page, "forest-free", free);
    await free.click();
    await dialog.waitFor({ state: "hidden" });
    const doc = await recorded(read, animals, n);
    assert.equal(spent(doc), n);
    assert.deepEqual(doc.slotsUsed?.mapValue.fields ?? {}, {});
    if (n === 1) await page.reload();
  }
  await b(page, "☾ Short rest").click();
  await b(page.getByRole("dialog", { name: "Short rest" }), "Finish rest").click();
  await dialog.waitFor({ state: "hidden" });
  assert.equal(spent(await read()), 3);
  await page.reload();
  await cast.click();
  const ritual = b(dialog, "Ritual No slot, +10 min");
  await ritual.waitFor();
  assert.equal(await free.count(), 0, "no fourth free use, even after a short rest");
  await ritual.click();
  const after = await recorded(read, animals, 4);
  assert.equal(spent(after), 3);
  assert.deepEqual(after.slotsUsed?.mapValue.fields ?? {}, {});

  await b(page, "☀ Long rest").click();
  await b(page.getByRole("dialog", { name: "Long rest · Weapon Mastery" }), "Finish long rest").click();
  await row.getByText(/3× without a slot/).waitFor();
  const rested = await read();
  assert.equal(spent(rested), 0);
  assert.deepEqual(rested.features, saved.features);
  await page.reload();
  await cast.click();
  assert((await free.innerText()).includes("3/3"));
  await free.click();
  await dialog.waitFor({ state: "hidden" });
  assert.equal(spent(await read()), 1);
}

// A Bard/Warlock can spend a regular or Pact slot without using the lineage pool.
async function paidCasts() {
  const [page, owner] = await account("gnome-paid", 390);
  const path = "users/" + owner.localId + "/characters/ForestCaster";
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: "Forest caster", level: 5, ruleset: "5e-2024",
    species: "Gnome", background: "Soldier", className: "Bard", skillProficiencies: ["Perception"],
    abilities: { str: 10, dex: 14, con: 12, int: 16, wis: 12, cha: 14 },
    maxHp: 34, currentHp: 32, tempHp: 0, ac: 14, speed: 30, savingThrows: ["dex", "cha"],
    features: [key + ": Forest Gnome | int (Gnome)"], spells: ["Faerie Fire"],
    usesUsed: { [key]: 1, custom: 2 }, equipment: [], notes: "", concentration: "Heroism",
    progression: { order: ["Bard", "Warlock"], levels: { Bard: 3, Warlock: 2 }, last: "Warlock",
      secondary: { Warlock: { features: ["Pact Magic"], spells: ["Hex"] } } },
  });
  await page.locator("select.locale-switch").selectOption("en");
  await page.goto(base + "/sheet/ForestCaster?tab=spells");
  const cast = b(page.locator('[data-spell-source="gnome"]').filter({ hasText: animals }), "Cast");
  const dialog = page.getByRole("dialog");
  for (const [i, label] of [/^Level 1/, /^Pact · Level 1/].entries()) {
    await cast.click();
    assert((await dialog.locator("[data-gnome-free]").innerText()).includes("2/3"));
    await dialog.getByRole("button", { name: label }).click();
    await dialog.waitFor({ state: "hidden" });
    const doc = await recorded(() => request(path, owner), animals, i + 1);
    assert.deepEqual(doc.slotsUsed.mapValue.fields, i === 0
      ? { 1: { integerValue: "1" } } : { 1: { integerValue: "1" }, pact: { integerValue: "1" } });
    for (const field of ["usesUsed", "concentration", "spells", "features", "progression"]) {
      assert.deepEqual(doc[field], initial[field], field);
    }
    await page.reload();
  }
  await page.close();
  console.log("PASS Forest Gnome regular and Pact slots");
}

async function verify(width, kind) {
  const legacy = kind === "legacy";
  const forest = kind === "forest";
  const species = legacy ? "Rock Gnome" : "Gnome";
  const lineage = forest ? "Forest Gnome" : "Rock Gnome";
  const ability = forest ? "wis" : "cha";
  const [page, owner] = await account("gnome-" + kind + "-" + width, width);
  const language = page.locator("select.locale-switch");
  await language.selectOption("en");
  await page.locator('html[lang="en"]').waitFor();
  const next = b(page, "Next →");
  const pick = async (name, action) => {
    await page.locator(".bld-choice-head").getByText(name, { exact: true }).click();
    await b(page, action).click();
  };
  await page.goto(base + "/builder?level=5");
  await page.getByRole("button", { name: legacy ? /Rules 2014/ : /Rules 2024/ }).click();
  await next.click();
  await pick("Fighter", "Choose class");
  await page.getByLabel("Fighting Style", { exact: true }).selectOption("Defense");
  for (const skill of ["History", "Acrobatics"]) await b(page, skill).click();
  await b(page, "Champion").click();
  await next.click();
  await pick(species, legacy ? "Choose race" : "Choose species");
  const choice = page.locator('select[name="gnomeLineage"]');
  const casting = page.locator('select[name="gnomeAbility"]');
  if (legacy) {
    assert.equal(await choice.count() + await casting.count(), 0);
  } else {
    assert(await next.isDisabled(), "lineage required");
    const options = field => field.evaluate(el => [...el.options].map(o => o.value).filter(Boolean).sort());
    assert.deepEqual(await options(choice), ["Forest Gnome", "Rock Gnome"]);
    await choice.selectOption(lineage);
    assert(await next.isDisabled(), "casting ability required");
    assert.deepEqual(await options(casting), ["cha", "int", "wis"]);
    await casting.selectOption(ability);
    await shot(page, kind + "-choices", choice);
  }
  await next.click();
  await page.getByRole("tab", { name: "Point buy" }).click();
  await next.click();
  await pick(legacy ? "Acolyte" : "Soldier", "Choose background");
  if (!legacy) {
    await b(page.locator(".bld-bonus-row").nth(0), "Strength").click();
    await b(page.locator(".bld-bonus-row").nth(1), "Constitution").click();
  }
  await next.click();
  await completeEquipment(page);
  await next.click();
  await page.locator("#bld-name").fill(forest ? "Moss" : "Flint");
  await b(page, "Save").click();
  await page.waitForURL("**/sheet/*");
  const id = new URL(page.url()).pathname.split("/").at(-1);
  const read = () => request("users/" + owner.localId + "/characters/" + id, owner);
  const saved = await read();
  assert.equal(saved.ruleset.stringValue, legacy ? "5e-2014" : "5e-2024");
  assert.equal(saved.species.stringValue, species);
  assert.equal(Number(saved.level.integerValue), 5);
  assert.equal(Number(saved.speed.integerValue), legacy ? 25 : 30);
  const traits = strings(saved.features);
  assert.deepEqual(traits.filter(f => f.startsWith(key + ":")), legacy ? [] : [key + ": " + lineage + " | " + ability + " (Gnome)"]);
  assert.deepEqual(strings(saved.spells), [], "lineage spells must not consume class choices");
  if (legacy) assert(traits.includes("Tinker (Rock Gnome)"));
  else {
    await page.goto(base + "/builder/" + id);
    await page.locator(".bld-step").filter({ hasText: "Species" }).click();
    assert.equal(await choice.inputValue(), lineage);
    assert.equal(await casting.inputValue(), ability);
  }

  await page.goto(base + "/sheet/" + id + "?tab=spells");
  await b(page, "☀ Long rest").waitFor();
  const group = page.getByRole("region", { name: key, exact: true });
  const spells = page.locator('[data-spell-source="gnome"]');
  if (legacy) {
    assert.equal(await group.count(), 0);
    assert.equal(await spells.count(), 0);
  } else {
    const names = forest ? ["Minor Illusion", animals] : ["Mending", "Prestidigitation"];
    for (const name of names) await group.locator(".sh-spell-name").filter({ hasText: name }).waitFor();
    assert.equal(await spells.count(), 2);
    const score = Number(saved.abilities.mapValue.fields[ability].integerValue);
    const attack = 3 + Math.floor((score - 10) / 2);
    assert((await group.innerText()).includes((forest ? "Wisdom" : "Charisma")
      + " · Spell Attack +" + attack + " · Save DC " + (8 + attack)));
    await shot(page, kind + "-spells", group);
    if (forest) {
      await forestCasts(page, spells.filter({ hasText: animals }), read, saved);
    } else {
      for (const name of names) {
        await b(spells.filter({ hasText: name }), "Cast").click();
        const doc = await recorded(read, name, 1);
        assert.equal(spent(doc), 0);
        assert.deepEqual(doc.slotsUsed?.mapValue.fields ?? {}, {});
      }
    }
    await language.selectOption("de");
    const de = page.getByRole("region", { name: "Gnomische Abstammung", exact: true });
    await de.getByText(forest ? /Waldgnom/ : /Felsengnom/).first().waitFor();
    await shot(page, kind + "-de", de);
  }
  console.log("PASS Gnome", kind, width);
  await page.close();
}

try {
  for (const width of [390, 1440]) {
    await verify(width, "forest");
    await verify(width, "rock");
  }
  await verify(1440, "legacy");
  await paidCasts();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
