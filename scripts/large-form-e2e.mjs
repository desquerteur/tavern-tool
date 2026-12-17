// Signed-in demo-tavern only. Pass ../shots/large-form as argv[2].
import assert from "node:assert/strict";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const key = "Large Form";
const active = key + ":active";
const start = page => b(page, "Use Large Form");
const end = page => b(page, "End Large Form");
const dialog = (page, name) => page.getByRole("dialog", { name, exact: true });
const custom = { custom: 2 };
const spent = { ...custom, [key]: 1, [active]: 0 };
const transformed = { ...spent, [active]: 1 };

async function seed(page, owner, id, overrides = {}) {
  const path = "users/" + owner.localId + "/characters/" + id;
  // Only seed as admin; verify persistence and perform concurrent edits as the player.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, species: "Goliath", ruleset: "5e-2024",
    background: "Sage", className: "Warlock", level: 5, savingThrows: ["wis", "cha"],
    abilities: { str: 12, dex: 14, con: 14, int: 10, wis: 10, cha: 16 },
    features: ["Pact Magic", "Giant Ancestry (Goliath)", "Giant Ancestry: Cloud (Goliath)"],
    equipment: [], skillProficiencies: [], spells: ["Light", "Armor of Agathys"],
    notes: "Keep", usesUsed: custom, maxHp: 38, currentHp: 28, tempHp: 5, speed: 35, ac: 12,
    ...overrides,
  });
  await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off" })));
  await page.goto(base + "/sheet/" + id + "?tab=actions");
  await page.getByText("Actions in combat", { exact: true }).waitFor();
  return { owner, path, initial };
}

async function check({ path, owner, initial }, expected, rested = false) {
  const saved = await request(path, owner);
  const counters = Object.fromEntries(Object.entries(saved.usesUsed.mapValue.fields)
    .map(([k, v]) => [k, Number(v.integerValue)]));
  assert.deepEqual(counters, expected, path);
  // Speed is derived, never written back to the character.
  for (const field of ["species", "level", "speed", "features", "abilities", "progression", "notes", "spells", "maxHp"]) {
    assert.deepEqual(saved[field], initial[field], path + ": " + field);
  }
  assert.deepEqual(saved.currentHp, rested ? initial.maxHp : initial.currentHp);
  assert.equal(Number(saved.tempHp?.integerValue ?? 0), rested ? 0 : 5);
}

async function speed(page, feet) {
  const stat = page.locator(".sh-stat").filter({ has: page.getByText("Speed", { exact: true }) });
  assert.equal((await stat.locator(".sh-stat-val").textContent()).replace(/\s/g, ""), feet + "ft");
}

async function rolls(page, large) {
  await page.evaluate(async () => {
    const { onRoll } = await import("/src/lib/rollEvents.ts");
    window.formRolls = [];
    window.stopFormRolls = onRoll(event => window.formRolls.push(event));
  });
  const ability = name => page.locator("button.sh-ability").filter({ hasText: name });
  const skill = name => page.locator(".sh-collapse-body button.sh-row").filter({ hasText: name });
  if (!(await skill("Athletics").isVisible())) await b(page, "Skills").click();
  await ability(/Strength|STR/i).press("Enter");
  await skill("Athletics").press("Enter");
  await ability(/Dexterity|DEX/i).press("Enter");
  await skill("Acrobatics").press("Enter");
  await page.locator(".sh-saves button.sh-row").filter({ hasText: "STR" }).press("Enter");
  const events = await page.evaluate(() => {
    window.stopFormRolls();
    return window.formRolls;
  });
  const mode = large ? "adv" : "normal";
  assert.deepEqual(events.map(e => [e.kind, e.result.mode]), [
    ["ability", mode], ["skill", mode], ["ability", "normal"], ["skill", "normal"], ["save", "normal"],
  ]);
  for (const { result } of events) {
    assert.deepEqual(result.rolls.map(d => d.sides), result.mode === "adv" ? [20, 20] : [20]);
    assert.deepEqual(result.rolls.filter(d => d.kept).map(d => d.value), [Math.max(...result.rolls.map(d => d.value))]);
  }
}

async function preview(page) {
  await start(page).click();
  const panel = dialog(page, key);
  const room = panel.getByRole("checkbox", { name: "Enough room to become Large" });
  const confirm = b(panel, "Transform");
  assert(!(await room.isChecked()));
  assert(await confirm.isDisabled());
  await room.check();
  assert(await confirm.isEnabled());
  return panel;
}

async function finish(panel, label) {
  await b(panel, label).click();
  await panel.waitFor({ state: "hidden" });
}

async function exhausted(page, sheet) {
  await start(page).waitFor();
  assert(await start(page).isDisabled(), "ending the effect must not refund its use");
  assert.equal(await end(page).count(), 0);
  await speed(page, 35);
  await check(sheet, spent);
}

async function gates(page, owner) {
  for (const [id, overrides] of [["Below", { level: 4 }], ["Legacy", { ruleset: "5e-2014" }], ["Elf", { species: "Elf" }]]) {
    await seed(page, owner, id, { ...overrides, usesUsed: transformed });
    assert.equal(await start(page).count(), 0, id);
    assert.equal(await end(page).count(), 0, id);
    await speed(page, 35);
  }
  await seed(page, owner, "Unconscious", { currentHp: 0 });
  assert(await start(page).isDisabled(), "activation requires a Bonus Action");
}

async function manual(page, owner) {
  // Neither class alone is level 5. Older sheets have no Giant Ancestry choice.
  const sheet = await seed(page, owner, "Unchosen", {
    features: ["Pact Magic", "Giant Ancestry (Goliath)"],
    progression: {
      order: ["Warlock", "Sorcerer"], levels: { Warlock: 2, Sorcerer: 3 }, last: "Sorcerer",
      secondary: { Sorcerer: { subclass: "Draconic Sorcery", features: ["Font of Magic"], spells: ["Fire Bolt"] } },
    },
  });
  await speed(page, 35);
  const panel = await preview(page);
  await shot(page, "large-form-room", panel);
  await finish(panel, "Cancel");
  await check(sheet, custom);
  await finish(await preview(page), "Transform");
  await end(page).waitFor();
  await speed(page, 45);
  await page.reload();
  await end(page).waitFor();
  await check(sheet, transformed);
  await speed(page, 45);
  await shot(page, "large-form-active", end(page));
  await rolls(page, true);
  await end(page).click();
  await exhausted(page, sheet);
  await page.reload();
  await exhausted(page, sheet);
  await rolls(page, false);
}

async function rests(page, owner) {
  const sheet = await seed(page, owner, "Rest", { level: 20 });
  const panel = await preview(page);
  await shot(page, "large-form-room", panel);
  await finish(panel, "Transform");
  await end(page).waitFor();
  await check(sheet, transformed);
  await b(page, "☾ Short rest").click();
  await finish(dialog(page, "Short rest"), "Finish rest");
  await exhausted(page, sheet);
  // Recover once from spent and once directly from active.
  for (const stillActive of [false, true]) {
    if (stillActive) {
      await finish(await preview(page), "Transform");
      await end(page).waitFor();
      await speed(page, 45);
    }
    await b(page, "☀ Long rest").click();
    await start(page).and(page.locator(":enabled")).waitFor();
    await speed(page, 35);
    await check(sheet, custom, true);
  }
}

async function stale(page, owner) {
  const sheet = await seed(page, owner, "Stale");
  const panel = await preview(page);
  // Another client already transformed and ended the effect while this preview was open.
  await request(sheet.path + "?updateMask.fieldPaths=usesUsed", owner, { usesUsed: spent });
  await b(panel, "Transform").click();
  await panel.getByRole("alert").waitFor();
  await check(sheet, spent);
}

try {
  const [mobile, player] = await account("large-form-mobile", 390);
  await mobile.locator("select.locale-switch").selectOption("en");
  await manual(mobile, player);
  const [desktop, owner] = await account("large-form", 1440);
  await desktop.locator("select.locale-switch").selectOption("en");
  await gates(desktop, owner);
  await rests(desktop, owner);
  await stale(desktop, owner);
  assert.deepEqual(errors, []);
  console.log("Large Form passed: gates, multiclass, space, cancel, reload, Speed, STR checks, manual end, rests and stale spend.");
} finally {
  await browser.close();
}
