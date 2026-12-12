// Requires the isolated demo-tavern auth + Firestore emulators and Vite with VITE_USE_EMULATOR=1.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = "http://127.0.0.1:8080";
const store = "http://127.0.0.1:8089/v1/projects/demo-tavern/databases/(default)/documents";
assert.match(await (await fetch(base + "/src/lib/firebase.ts")).text(), /VITE_USE_EMULATOR["']?\s*:\s*["']1/);
const browser = await chromium.launch({ channel: "chrome" });
const run = Date.now();
const password = "LocalOnly-E2E!";
const b = (p, name) => p.getByRole("button", { name, exact: true });
const field = v => typeof v === "number" ? { integerValue: v } : typeof v === "boolean" ? { booleanValue: v }
  : typeof v === "string" ? { stringValue: v }
  : Array.isArray(v) ? { arrayValue: { values: v.map(field) } } : { mapValue: { fields: fields(v) } };
const fields = v => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, field(x)]));
async function request(path, a, data) {
  const r = await fetch(store + "/" + path, { method: data ? "PATCH" : "GET",
    headers: { Authorization: "Bearer " + a.idToken, "Content-Type": "application/json" },
    body: data ? JSON.stringify({ fields: fields(data) }) : undefined });
  assert.equal(r.status, 200, `${path}: ${r.status === 200 ? "" : await r.text()}`);
  return (await r.json()).fields;
}
async function account() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await context.newPage();
  p.setDefaultTimeout(10000);
  await p.context().route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  p.on("dialog", dialog => dialog.accept());
  await p.addInitScript(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
  p.context().on("weberror", e => errors.push(e.error().message));
  const email = `multiclass-owner-${run}@example.test`;
  const r = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  assert.equal(r.status, 200);
  const a = await r.json();
  await p.goto(base + "/login?next=/characters");
  await p.locator("input[type=email]").fill(email);
  await p.locator("input[type=password]").fill(password);
  await p.locator("button[type=submit]").click();
  await p.waitForURL("**/characters");
  return [p, a];
}

const errors = [];
const dialog = p => p.getByRole("dialog", { name: "Stufenaufstieg" });
import { mkdirSync } from "node:fs";
const out = process.argv[2] ?? "../shots/multiclass";
mkdirSync(out, { recursive: true });
const selectClass = (p, name) => p.locator(".lu-row").filter({ has: p.getByText(name, { exact: true }) });
async function level(p, name, width, step) {
  await b(p, "Level Up").click();
  const chooser = p.getByRole("dialog", { name: "Klasse wählen" });
  await chooser.waitFor();
  assert(await selectClass(p, "Wizard").isDisabled());
  if (!step) await p.screenshot({ path: out + "/" + width + "-choose.png" });
  await selectClass(p, name).click();
  const d = dialog(p);
  await d.waitFor();
  await b(d, "Weiter").click();
  await b(d, "Weiter").click();
  if (!step) await p.screenshot({ path: out + "/" + width + "-review.png" });
  await b(d, "Aufsteigen").click();
  await d.waitFor({ state: "hidden" });
  await p.reload();
  await p.locator(".sh-line").filter({ hasText: "Monk" }).waitFor();
}
try {
  const [p, user] = await account();
  try {
    for (const [width, ruleset] of [[390, "5e-2014"], [1440, "5e-2024"]]) {
      const id = "mixed-" + width;
      const path = "users/" + user.localId + "/characters/" + id;
      await p.setViewportSize({ width, height: 900 });
      await request(path, user, {
        ownerId: user.localId, name: "Kira", className: "Fighter", level: 1, ruleset,
        species: "Human", background: ruleset === "5e-2014" ? "Acolyte" : "Soldier",
        abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 14, cha: 10 },
        maxHp: 12, currentHp: 9, tempHp: 0, ac: 12, speed: 30, skillProficiencies: [], savingThrows: ["str", "con"],
        spells: [], equipment: [], features: [], notes: "Keep", hitDiceUsed: 1,
        ...(width === 1440 && { weaponMasteries: ["greatsword", "flail", "javelin"] }),
      });
      await p.goto(base + "/sheet/" + id + "?tab=actions");
      for (const [i, name] of ["Monk", "Monk", "Fighter"].entries()) {
        await level(p, name, width, i);
        const saved = await request(path, user);
        const levels = saved.progression.mapValue.fields.levels.mapValue.fields;
        assert.equal(Number(saved.level.integerValue), i + 2);
        assert.equal(Number(levels.Fighter.integerValue), i === 2 ? 2 : 1);
        assert.equal(Number(levels.Monk.integerValue), i === 0 ? 1 : 2);
        assert.equal(Number(saved.maxHp.integerValue), [19, 26, 34][i]);
        assert.equal(Number(saved.currentHp.integerValue), [16, 23, 31][i]);
        assert.equal(saved.notes.stringValue, "Keep");
        assert.equal(saved.className.stringValue, "Fighter");
        assert.equal(saved.subclass, undefined);
      }
      const resource = p.locator(".sh-use").filter({ has: p.getByText(width === 390 ? "Ki Points" : "Focus Points", { exact: true }) });
      await resource.waitFor();
      assert.equal(await resource.locator(".sh-box").count(), 2);
      await b(resource, "Nutzen").click();
      await b(p, "☾ Kurze Rast").click();
      const rest = p.getByRole("dialog", { name: "Kurze Rast" });
      await rest.waitFor();
      await p.screenshot({ path: out + "/" + width + "-dice.png" });
      await rest.getByRole("button", { name: /1d8/ }).click();
      await b(rest, "Rast beenden").click();
      await rest.waitFor({ state: "hidden" });
      await p.reload();
      await resource.waitFor();
      const saved = await request(path, user);
      assert.equal(Number(saved.hitDiceSpent.mapValue.fields["8"].integerValue), 1);
      assert.equal(Number(saved.hitDiceSpent.mapValue.fields["10"].integerValue), 1);
      assert.equal(await resource.locator(".sh-box.on").count(), 0);
      await resource.evaluate(el => el.scrollIntoView({ block: "center" }));
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await p.screenshot({ path: out + "/" + width + "-sheet.png" });
      console.log(width, ruleset, "entry, repeat, return, persisted HP, dice and short rest passed");
    }
    // A spellbook and prepared list belong to Wizard, not the original Pact Magic track.
    const path = "users/" + user.localId + "/characters/dual-caster";
    const campaignId = "casting-" + run;
    await request("campaigns/" + campaignId, user, { ownerId: user.localId, members: [user.localId], memberNames: {},
      name: "Casting", level: 3, createdAt: run, settings: { ruleset: "5e-2024", multiclass: true,
        allowedClasses: ["Warlock", "Wizard"], hpMethod: "average" } });
    await request(path, user, {
      campaignId, ownerId: user.localId, name: "Rin", className: "Warlock", level: 2, ruleset: "5e-2024",
      species: "Human", background: "Sage",
      abilities: { str: 10, dex: 14, con: 14, int: 14, wis: 10, cha: 16 },
      maxHp: 17, currentHp: 17, tempHp: 0, ac: 12, speed: 30, skillProficiencies: [], savingThrows: ["wis", "cha"],
      spells: ["Eldritch Blast", "Mage Hand", "Charm Person", "Hellish Rebuke", "Hex"],
      equipment: [], features: [], notes: "",
    });
    await p.goto(base + "/sheet/dual-caster?tab=spells");
    await b(p, "☾ Kurze Rast").and(p.locator(":enabled")).waitFor();
    await b(p, "Level Up").click();
    await selectClass(p, "Wizard").waitFor();
    assert(await selectClass(p, "Bard").isDisabled());
    await selectClass(p, "Wizard").click();
    const d = dialog(p);
    await b(d, "Weiter").click();
    await b(d, "Weiter").click();
    for (const [label, count] of [["Cantrips", 3], ["Grad 1", 6]]) {
      await b(d, label).click();
      for (let i = 0; i < count; i++) await d.locator(".bld-spell:not(.on) .bld-spell-main:enabled").first().click();
    }
    const prep = d.locator(".bld-options").filter({ hasText: "Vorbereiten" });
    for (let i = 0; i < 4; i++) await prep.locator(".bld-chip:not(.on):enabled").first().click();
    await b(d, "Weiter").click();
    await b(d, "Aufsteigen").click();
    await d.waitFor({ state: "hidden" });
    await p.reload();
    const source = p.getByLabel("Zauberklasse");
    assert.equal(await source.inputValue(), "Warlock");
    const stats = p.locator(".sh-spellstats .sh-stat-val");
    assert.deepEqual((await stats.allTextContents()).slice(0, 2), ["+5", "13"]);
    await source.selectOption("Wizard");
    assert.deepEqual((await stats.allTextContents()).slice(0, 2), ["+4", "12"]);
    assert.equal(await p.locator(".sh-level-head").filter({ hasText: "Pact Slots" }).locator(".sh-box").count(), 2);
    assert.equal(await p.locator(".sh-level .sh-level-head").filter({ hasText: "Grad 1" }).locator(".sh-box").count(), 2);
    const saved = await request(path, user);
    const wizard = saved.progression.mapValue.fields.secondary.mapValue.fields.Wizard.mapValue.fields;
    assert.equal(wizard.spells.arrayValue.values.length, 9);
    assert.equal(wizard.preparedSpells.arrayValue.values.length, 4);
    assert.equal(saved.spells.arrayValue.values.length, 5);
    await p.screenshot({ path: out + "/dual-caster.png" });
    console.log("Warlock 2 + Wizard 1, spellbook, preparation, independent stats and slot pools passed");
    assert.deepEqual(errors, []);
  } catch (e) {
    await p.screenshot({ path: out + "/failed.png" });
    console.error(errors, (await p.locator("body").innerText()).slice(-1400));
    throw e;
  }
} finally {
  await browser.close();
}
