// Signed-in demo-tavern only. Run: node scripts/elf-e2e.mjs ../shots/elf
import assert from "node:assert/strict";
import { completeEquipment } from "./builder-equipment.mjs";
import { account, b, base, browser, errors, request, shot, strings } from "./spell-test-session.mjs";

async function verify(width, legacy) {
  const [page, owner] = await account("elf-" + width, width);
  await page.locator("select.locale-switch").selectOption("en");
  await page.locator('html[lang="en"]').waitFor();
  const next = b(page, "Next →");
  const field = name => page.getByLabel(name, { exact: true });
  const pick = async (name, action) => {
    await page.locator(".bld-choice-head").getByText(name, { exact: true }).click();
    await b(page, action).click();
  };
  const species = legacy ? "High Elf" : "Elf";
  const choices = legacy ? { "Wizard cantrip": "Fire Bolt" }
    : { "Elven Lineage": "Wood Elf", "Keen Senses": "Survival", "Spellcasting ability": "wis" };
  const marker = legacy ? "Elven Lineage: High Elf | int | Perception | Fire Bolt (High Elf)"
    : "Elven Lineage: Wood Elf | wis | Survival | Druidcraft (Elf)";
  const speed = legacy ? 30 : 35;
  await page.goto(base + "/builder?level=5");
  await page.getByRole("button", { name: legacy ? /Rules 2014/ : /Rules 2024/ }).click();
  await next.click();
  await pick("Fighter", "Choose class");
  await field("Fighting Style").selectOption("Defense");
  for (const skill of ["History", "Acrobatics"]) await b(page, skill).click();
  await b(page, "Champion").click();
  await next.click();
  await pick(species, legacy ? "Choose race" : "Choose species");
  assert(await next.isDisabled(), "new Elves must choose their traits");
  if (legacy) {
    assert.equal(await field("Elven Lineage").count(), 0);
    assert.equal(await field("Wizard cantrip").locator('option[value="Elementalism"]').count(), 0);
  } else {
    const ids = await field("Elven Lineage").evaluate(el => [...el.options].map(o => o.value).filter(Boolean));
    assert.deepEqual(ids.sort(), ["Drow", "High Elf", "Wood Elf"]);
  }
  for (const [label, value] of Object.entries(choices)) await field(label).selectOption(value);
  await shot(page, "choices", field(legacy ? "Wizard cantrip" : "Elven Lineage"));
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
  await page.locator("#bld-name").fill(legacy ? "Selyn" : "Alder");
  await b(page, "Save").click();
  await page.waitForURL("**/sheet/*");
  const id = new URL(page.url()).pathname.split("/").at(-1);
  const path = "users/" + owner.localId + "/characters/" + id;
  const saved = await request(path, owner);
  assert.equal(saved.ruleset.stringValue, legacy ? "5e-2014" : "5e-2024");
  assert.equal(saved.species.stringValue, species);
  assert.equal(Number(saved.level.integerValue), 5);
  assert.equal(Number(saved.speed.integerValue), speed);
  assert.deepEqual(strings(saved.features).filter(f => f.startsWith("Elven Lineage:")), [marker]);
  assert(strings(saved.skillProficiencies).includes(legacy ? "Perception" : "Survival"));
  assert.deepEqual(strings(saved.spells), [], "lineage spells must not consume class choices");
  await page.goto(base + "/builder/" + id);
  await page.locator(".bld-step").filter({ hasText: legacy ? "Race" : "Species" }).click();
  for (const [label, value] of Object.entries(choices)) assert.equal(await field(label).inputValue(), value);

  await page.goto(base + "/sheet/" + id + "?tab=spells");
  const speedStat = page.locator(".sh-stat").filter({ has: page.getByText("Speed", { exact: true }) });
  assert.equal(await speedStat.locator(".sh-stat-val").textContent(), speed + "ft");
  const group = page.locator(".sh-elf");
  const names = legacy ? ["Fire Bolt"] : ["Druidcraft", "Longstrider", "Pass without Trace"];
  for (const name of names) await group.locator(".sh-spell-name").filter({ hasText: name }).waitFor();
  assert.equal(await group.locator(".sh-spell").count(), names.length);
  const score = Number(saved.abilities.mapValue.fields[legacy ? "int" : "wis"].integerValue);
  const attack = 3 + Math.floor((score - 10) / 2);
  assert((await group.innerText()).includes((legacy ? "Intelligence" : "Wisdom")
    + " · Spell Attack +" + attack + " · Save DC " + (8 + attack)));
  await shot(page, "spells", group);
  if (!legacy) {
    const cast = name => b(group.locator(".sh-spell").filter({ hasText: name }), "Cast");
    await cast("Longstrider").click();
    const free = page.getByRole("dialog").locator('[data-elf-free="Longstrider"]');
    await shot(page, "free-cast", free);
    await free.click();
    await free.waitFor({ state: "hidden" });
    await group.locator(".sh-spell").filter({ hasText: "Longstrider" }).locator(".sh-cast:disabled").waitFor();
    await page.reload();
    assert(await cast("Longstrider").isDisabled(), "a noncaster cannot spend the same free use twice");
    assert(await cast("Pass without Trace").isEnabled(), "the level 5 grant remains available");
    const used = await request(path, owner);
    assert.equal(Number(used.usesUsed.mapValue.fields["Elven Lineage 3"].integerValue), 1);
    assert.deepEqual(used.slotsUsed?.mapValue.fields ?? {}, {});
    await b(page, "☀ Long rest").click();
    await b(page.getByRole("dialog", { name: "Long rest · Weapon Mastery" }), "Finish long rest").click();
    await cast("Longstrider").click();
    await free.waitFor();
    const rested = await request(path, owner);
    assert.equal(Number(rested.usesUsed?.mapValue.fields?.["Elven Lineage 3"]?.integerValue ?? 0), 0);
    assert.deepEqual(rested.features, saved.features);
  }
  console.log("PASS Elf creation, persisted choices and spells", width, legacy ? "2014" : "2024 + free cast and Long Rest");
  await page.close();
}

try {
  await verify(390, false);
  await verify(1440, true);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
