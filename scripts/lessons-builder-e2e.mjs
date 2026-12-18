// Signed-in demo-tavern only. Run: node scripts/lessons-builder-e2e.mjs ../shots/lessons
import { chooseElf } from "./builder-elf.mjs";
import assert from "node:assert/strict";
import { completeEquipment } from "./builder-equipment.mjs";
import { account, b, base, browser, errors, out, request, shot, strings } from "./spell-test-session.mjs";

const lessons = "Lessons of the First Ones: Skilled";
const invocations = ["Armor of Shadows", "Eldritch Mind", lessons];
const spells = ["Eldritch Blast", "Mage Hand", "Charm Person", "Hellish Rebuke", "Hex"];
const classSkills = ["Arcana", "Deception"];
const backgroundSkills = ["Sleight of Hand", "Stealth"];
const initial = ["History", "Lute", "Medicine"];
const revised = ["History", "Smith’s Tools", "Medicine"];

async function run(p, user) {
  const next = b(p, "Weiter →");
  const save = b(p, "Speichern");
  const step = name => p.locator(".bld-step").filter({ hasText: name }).click();
  const choice = p.getByTestId("invocation-choice");
  const panel = choice.locator(".skilled-choice");
  const slot = i => panel.getByLabel("Übung " + (i + 1), { exact: true });
  const nameInput = p.locator("#bld-name");
  async function pick(label, action) {
    await p.locator(".bld-choice-head").filter({ has: p.getByText(label, { exact: true }) }).click();
    await b(p, action).click();
  }
  async function checkSaved(id, name, picks) {
    const fields = await request("users/" + user.localId + "/characters/" + id, user);
    assert.equal(fields.name.stringValue, name);
    assert.equal(fields.ruleset.stringValue, "5e-2024");
    assert.equal(fields.className.stringValue, "Warlock");
    assert.equal(Number(fields.level.integerValue), 2);
    assert.deepEqual(strings(fields.spells).sort(), [...spells].sort());
    assert.deepEqual(strings(fields.skillProficiencies).sort(), [...classSkills, ...backgroundSkills, "Survival"].sort(),
      "Lessons must not leak into permanent class, background or species skills");
    const features = strings(fields.features);
    assert(!features.includes("Skilled (Feat)"), "an invocation is not a level-up feat");
    assert.deepEqual(features.filter(f => /\((Eldritch Invocation|Lessons Skilled)\)$/.test(f)), [
      ...invocations.map(s => s + " (Eldritch Invocation)"), ...picks.map(s => s + " (Lessons Skilled)"),
    ]);
  }
  async function reopen(id, picks) {
    await p.goto(base + "/builder/" + id);
    await step("Zauber");
    await b(choice, "Entfernen: " + lessons).waitFor();
    for (const [i, name] of picks.entries()) assert.equal(await slot(i).inputValue(), name);
    assert(await next.isEnabled());
  }

  await p.goto(base + "/builder?level=2");
  await p.getByRole("button", { name: /Regeln 2024/ }).click();
  await next.click();
  await pick("Warlock", "Klasse wählen");
  for (const skill of classSkills) await b(p, skill).click();
  await next.click();
  await pick("Elf", "Spezies wählen");
  await chooseElf(p);
  await next.click();
  await next.click(); // Standard array
  await pick("Criminal", "Hintergrund wählen");
  await b(p, "+1 / +1 / +1").click();
  await next.click();
  await completeEquipment(p);
  await next.click();
  for (const [i, name] of spells.entries()) {
    if (i === 2) await p.locator(".bld-spell-tab").nth(1).click();
    await p.locator(".bld-spell-main").filter({ has: p.getByText(name, { exact: true }) }).click();
  }
  for (const name of invocations) await choice.getByLabel("Invocation hinzufügen").selectOption(name);
  await panel.waitFor();
  assert.equal(await panel.locator("select").count(), 3);
  const blocked = [...classSkills, ...backgroundSkills, "Survival", "Thieves’ Tools"];
  for (const [i, pick] of initial.entries()) {
    assert(await next.isDisabled(), "incomplete Lessons selection: " + i);
    const available = await slot(i).evaluate(el => [...el.options].filter(o => !o.matches(":disabled")).map(o => o.value));
    for (const name of blocked) assert(!available.includes(name), "duplicate training offered: " + name);
    if (i === 2) {
      await step("Fertig");
      await nameInput.fill("Lessons Warlock");
      await p.getByText("Es fehlt noch: Eldritch Invocations (Zauber)", { exact: true }).waitFor();
      assert(await save.isDisabled(), "direct navigation must not skip the third pick");
      await step("Zauber");
    }
    await slot(i).selectOption(pick);
    blocked.push(pick);
  }
  assert(await next.isEnabled());
  await shot(p, "lessons-builder", panel);
  await next.click();
  const summary = p.getByTestId("builder-invocations");
  assert((await summary.innerText()).includes(lessons));
  await shot(p, "lessons-builder-summary", summary);
  await save.click();
  await p.waitForURL("**/sheet/*");
  const id = new URL(p.url()).pathname.split("/").at(-1);
  await checkSaved(id, "Lessons Warlock", initial);

  // Even an otherwise unchanged saved invocation must not allow a new class skill to overlap.
  await reopen(id, initial);
  await step("Klasse");
  await b(p, "Arcana").click();
  if (await b(p, "History").isEnabled()) {
    await b(p, "History").click();
    await step("Fertig");
    assert(await save.isDisabled(), "History is already granted by Lessons");
    await step("Klasse");
    await b(p, "History").click();
  }
  await b(p, "Arcana").click();
  await step("Zauber");
  await slot(1).selectOption(revised[1]);
  await next.click();
  await save.click();
  await p.waitForURL(base + "/sheet/" + id);
  await checkSaved(id, "Lessons Warlock", revised);

  await reopen(id, revised);
  await step("Fertig");
  await nameInput.fill("Renamed Warlock");
  await save.click();
  await p.waitForURL(base + "/sheet/" + id);
  await checkSaved(id, "Renamed Warlock", revised);
  assert.deepEqual(errors, []);
  console.log("PASS 390 Warlock 2: Lessons Skilled creation, duplicate guards, rebuild and rename");
}

try {
  const [p, user] = await account("lessons-builder", 390);
  try {
    await run(p, user);
  } catch (error) {
    console.error(p.url(), errors, (await p.locator("body").innerText()).slice(-1600));
    await p.screenshot({ path: out + "/failed-lessons-builder.png" });
    throw error;
  }
} finally {
  await browser.close();
}
