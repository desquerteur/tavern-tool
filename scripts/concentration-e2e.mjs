// Signed-in demo-tavern only. Pass ../shots/concentration as argv[2].
import assert from "node:assert/strict";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const mark = "Hunter's Mark";
const flag = page => page.locator(".sh-flag.conc");
const bonus = dialog => dialog.getByLabel("Situativer Bonus");

async function seed(page, owner, ruleset, className) {
  const revised = ruleset === "5e-2024";
  const ranger = className === "Ranger";
  const id = "focus-" + ruleset + "-" + className;
  const path = "users/" + owner.localId + "/characters/" + id;
  const spell = ranger ? mark : "Darkness";
  // Emulator-only fixture. All subsequent requests use the player's token.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, level: 13, ruleset, className,
    species: "Elf", background: "Soldier", equipment: [], notes: "Keep these notes.",
    features: ranger ? (revised ? ["Relentless Hunter"] : [])
      : ["Pact Magic", ...(revised ? ["Eldritch Mind (Eldritch Invocation)"] : [])],
    spells: ranger ? [mark] : ["Darkness", "Invisibility"],
    savingThrows: ranger ? ["str", "dex"] : ["wis", "cha"], skillProficiencies: ["History"],
    abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 16, cha: 16 },
    maxHp: 94, currentHp: 90, tempHp: 8, ac: 14, speed: 30,
    deathSaves: { success: 0, fail: 0 }, inspiration: true,
    slotsUsed: { 1: 1 }, spellCasts: { [spell]: 1 }, concentration: spell,
  });
  await page.goto(base + "/sheet/" + id + "?tab=actions");
  const sheet = { page, owner, path, initial, id, revised };
  await check(sheet, 90, 8, spell);
  return sheet;
}

async function check({ page, owner, path, initial, id }, hp, temp, spell) {
  await page.getByRole("button", { name: new RegExp("^Hit Points " + hp + " von 94\\b") }).waitFor();
  if (spell) await flag(page).filter({ hasText: spell }).waitFor();
  else await flag(page).waitFor({ state: "detached" });
  const saved = await request(path, owner);
  delete saved.updatedAt;
  assert.deepEqual(saved, {
    ...initial, currentHp: { integerValue: String(hp) }, tempHp: { integerValue: String(temp) },
    concentration: { stringValue: spell },
  }, id + ": signed-in state including unrelated fields");
}

async function preview({ page }, amount, spell, expected) {
  await page.getByRole("button", { name: /^Hit Points \d+ von/ }).click();
  const dialog = page.getByRole("dialog", { name: "Hit Points ändern" });
  await dialog.getByLabel("Betrag").fill(String(amount));
  const section = dialog.getByRole("region", { name: "Konzentration" });
  await section.getByText("Konzentration · " + spell, { exact: true }).waitFor();
  assert.match(await section.innerText(), expected);
  return dialog;
}

async function submit(dialog, action = "Damage") {
  await b(dialog, action).click();
  await dialog.waitFor({ state: "hidden" });
}

async function race(sheet) {
  const { page, owner, path } = sheet;
  const stale = await preview(sheet, 1, "Darkness", /SG 10/);
  await bonus(stale).fill("-99");
  // Only the spell changes. Wait for the snapshot behind the still-open dialog.
  await request(path + "?updateMask.fieldPaths=concentration", owner, { concentration: "Invisibility" });
  await flag(page).filter({ hasText: "Invisibility" }).waitFor();
  await b(stale, "Damage").click();
  await stale.getByRole("alert").filter({ hasText: "Konzentration" }).waitFor();
  await check(sheet, 90, 5, "Invisibility");
  await b(stale, "Schließen").click();
}

async function warlock(sheet) {
  const { page, revised } = sheet;
  const dialog = await preview(sheet, 3, "Darkness", revised ? /SG 10 · Vorteil · Eldritch Mind/ : /SG 10 · Normal/);
  if (page.viewportSize().width === 390) await shot(page, sheet.id, dialog);
  await dialog.getByLabel("Nachteil").check();
  assert.match(await dialog.innerText(), revised ? /SG 10 · Normal/ : /SG 10 · Nachteil/);
  await bonus(dialog).fill("100");
  assert(await b(dialog, "Damage").isDisabled());
  await bonus(dialog).fill("99");
  await submit(dialog);
  await page.getByText("Konzentration gehalten · SG 10 · Darkness", { exact: true }).waitFor();
  await check(sheet, 90, 5, "Darkness");
  await page.reload();
  await check(sheet, 90, 5, "Darkness");
  await race(sheet);

  // The DC uses all 69 damage, not just the 64 lost HP; only revised rules cap it.
  const dc = revised ? 30 : 34;
  const hit = await preview(sheet, 69, "Invisibility", new RegExp("SG " + dc + "\\b"));
  await bonus(hit).fill("-99");
  await submit(hit);
  await page.getByText("Konzentration verloren · SG " + dc + " · Invisibility", { exact: true }).waitFor();
  await check(sheet, 26, 0, "");
  await page.reload();
  await check(sheet, 26, 0, "");
}

async function ranger(sheet) {
  const { page, revised } = sheet;
  const hit = await preview(sheet, 25, mark, revised ? /Relentless Hunter/ : /SG 12/);
  if (revised) {
    assert.equal(await bonus(hit).count(), 0);
    if (page.viewportSize().width === 390) await shot(page, sheet.id, hit);
  } else {
    await bonus(hit).fill("99");
  }
  await submit(hit);
  await check(sheet, 73, 0, mark);
  const down = await preview(sheet, 73, mark, /endet/);
  assert.equal(await bonus(down).count(), 0);
  await submit(down);
  await check(sheet, 0, 0, "");
  await page.reload();
  await check(sheet, 0, 0, "");
}

try {
  for (const width of [1440, 390]) {
    const [page, owner] = await account("focus-" + width, width);
    for (const ruleset of ["5e-2014", "5e-2024"]) {
      await warlock(await seed(page, owner, ruleset, "Warlock"));
      await ranger(await seed(page, owner, ruleset, "Ranger"));
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log("Concentration passed: both editions and widths, temporary HP, save outcomes, cap, stale spell, Eldritch Mind, Hunter's Mark, zero HP and reload.");
} finally {
  await browser.close();
}
