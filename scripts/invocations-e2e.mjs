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
  const email = `invocation-owner-${run}@example.test`;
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
  await p.waitForURL(url => url.pathname === "/characters");
  return [p, a];
}

const errors = [];
const dialog = p => p.getByRole("dialog", { name: "Stufenaufstieg" });
import { mkdirSync } from "node:fs";
const out = process.argv[2] ?? "../shots/invocations";
mkdirSync(out, { recursive: true });
const selectClass = (p, name) => p.locator(".lu-row").filter({ has: p.getByText(name, { exact: true }) });

const tag = name => name + " (Eldritch Invocation)";
const eb = "Eldritch Blast";
const armor = "Armor of Shadows";
const target = "Agonizing Blast: " + eb;
const spell = (p, name) => p.locator(".sh-spell").filter({ has: p.locator(".sh-spell-name").filter({ hasText: name }) });
try {
  const [p, user] = await account();
  try {
    for (const [width, ruleset] of [[390, "5e-2014"], [1440, "5e-2024"]]) {
      const legacy = width === 390;
      const id = "warlock-" + width;
      const path = "users/" + user.localId + "/characters/" + id;
      await p.setViewportSize({ width, height: 900 });
      await request(path, user, {
        ownerId: user.localId, name: "Rin", className: "Warlock", level: legacy ? 2 : 1, ruleset,
        species: "Human", background: legacy ? "Acolyte" : "Soldier",
        abilities: { str: 10, dex: 14, con: 14, int: 14, wis: 10, cha: 16 },
        maxHp: legacy ? 17 : 10, currentHp: 10, tempHp: 0, ac: 12, speed: 30,
        skillProficiencies: [], savingThrows: ["wis", "cha"], equipment: [], notes: "Keep",
        spells: [eb, "Mage Hand", "Charm Person", "Hellish Rebuke", ...(legacy ? ["Expeditious Retreat"] : [])],
        features: ["Pact Magic", tag(armor), ...(legacy ? [tag("Agonizing Blast")] : [])],
        ...(legacy && { subclass: "The Fiend" }),
      });
      await p.goto(base + "/sheet/" + id + "?tab=spells");
      await b(p, "Level Up").click();
      await selectClass(p, "Warlock").click();
      const d = dialog(p);
      const next = () => b(d, "Weiter").click();
      await next();
      await next();
      await b(d, "Grad 1").click();
      await d.locator(".bld-spell:not(.on) .bld-spell-main:enabled").first().click();
      await next();
      const choice = d.getByTestId("invocation-choice");
      await choice.waitFor();
      const add = name => choice.getByLabel("Invocation hinzufügen").selectOption(name);
      assert(await b(d, "Weiter").isDisabled());
      if (legacy) {
        await b(choice, "Tauschen: " + armor).click();
        const option = choice.locator("option").filter({ hasText: "Book of Ancient Secrets" });
        assert.equal(await option.count(), 0);
        await choice.getByLabel("Pact Boon").selectOption("Pact of the Tome");
        await add("Book of Ancient Secrets");
        for (const [i, name] of ["Fire Bolt", "Sacred Flame", "Light"].entries())
          await choice.getByLabel("Tome Cantrip " + (i + 1)).selectOption(name);
        assert(await b(d, "Weiter").isDisabled());
        await choice.getByLabel("Tome Ritual 1").selectOption("Alarm");
        await choice.getByLabel("Tome Ritual 2").selectOption("Identify");
      } else {
        await add(target);
        assert.equal(await choice.locator("select option").filter({ hasText: target }).count(), 0);
        await add("Eldritch Spear: " + eb);
        await b(choice, "Tauschen: " + armor).click();
        await b(choice, "Tausch zurücksetzen").click();
      }
      assert(await choice.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
      await choice.scrollIntoViewIfNeeded();
      await p.screenshot({ path: out + "/" + width + "-invocations.png" });
      await next();
      await b(d, "Aufsteigen").click();
      await d.waitFor({ state: "hidden" });
      await p.reload();
      const row = spell(p, eb);
      await row.waitFor();
      assert.equal(await row.locator(".dmg").innerText(), "1d10+3");
      const saved = await request(path, user);
      const names = saved.features.arrayValue.values.map(v => v.stringValue);
      assert(names.includes("Pact Magic"));
      assert.equal(saved.notes.stringValue, "Keep");
      assert.equal(saved.spells.arrayValue.values.length, legacy ? 6 : 5);
      if (legacy) {
        assert(names.includes("Pact of the Tome (Pact Boon)") && names.includes(tag("Book of Ancient Secrets")));
        assert(!names.includes(tag(armor)));
        assert.equal(names.filter(n => n.endsWith("(Tome Cantrip)")).length, 3);
        assert.equal(names.filter(n => n.endsWith("(Tome Ritual)")).length, 2);
        await spell(p, "Fire Bolt").waitFor();
        await b(spell(p, "Alarm"), "Cast").click();
        const ritual = p.getByRole("dialog", { name: "Alarm wirken" });
        await ritual.waitFor();
        assert.equal(await ritual.locator(".sh-slotpick button").count(), 1);
        await ritual.getByRole("button", { name: /Ritual/ }).click();
        await ritual.waitFor({ state: "hidden" });
        assert.equal((await request(path, user)).slotsUsed, undefined);
      } else {
        assert(names.includes(tag(target)) && names.includes(tag(armor)));
        assert.match(await row.innerText(), /180 feet/);
      }
      await row.evaluate(el => el.scrollIntoView({ block: "center" }));
      await p.screenshot({ path: out + "/" + width + "-spells.png" });
      console.log("PASS", width, ruleset, "Warlock invocation advancement, persisted spells and roll modifiers");
    }
    // A non-caster enters Warlock at class level one. The granting class controls the
    // slot limit and the carried feature, while the combined level sets cantrip scaling.
    const path = "users/" + user.localId + "/characters/entry";
    await request(path, user, {
      ownerId: user.localId, name: "Rin", className: "Fighter", level: 4, ruleset: "5e-2024",
      species: "Human", subclass: "Champion", background: "Soldier",
      abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 10, cha: 16 },
      maxHp: 36, currentHp: 32, tempHp: 0, ac: 12, speed: 30, skillProficiencies: [], savingThrows: ["str", "con"],
      spells: [], equipment: [], features: ["Second Wind"], notes: "Keep",
      weaponMasteries: ["greatsword", "flail", "javelin", "longbow"],
    });
    await p.goto(base + "/sheet/entry");
    await b(p, "Level Up").click();
    await selectClass(p, "Warlock").click();
    const d = dialog(p);
    for (let i = 0; i < 2; i++) await b(d, "Weiter").click();
    for (const [tab, spells] of [["Cantrips", [eb, "Mage Hand"]], ["Grad 1", ["Charm Person", "Hellish Rebuke"]]]) {
      await b(d, tab).click();
      for (const name of spells)
        await d.locator(".bld-spell-main").filter({ has: p.getByText(name, { exact: true }) }).click();
    }
    await b(d, "Weiter").click();
    const add = d.getByLabel("Invocation hinzufügen");
    await add.waitFor();
    assert.equal(await add.locator("option").filter({ hasText: /Agonizing Blast/ }).count(), 0);
    await add.selectOption("Pact of the Chain");
    await b(d, "Weiter").click();
    await b(d, "Aufsteigen").click();
    await d.waitFor({ state: "hidden" });
    await p.goto(base + "/sheet/entry?tab=spells");
    await spell(p, eb).waitFor();
    assert.match(await spell(p, eb).innerText(), /2 Strahlen/);
    assert.equal(await spell(p, eb).locator(".dmg").innerText(), "1d10");
    await b(spell(p, "Find Familiar"), "Cast").click();
    await spell(p, "Find Familiar").getByText(/1× gewirkt/).waitFor();
    await p.reload();
    await spell(p, "Find Familiar").getByText(/1× gewirkt/).waitFor();
    const saved = await request(path, user);
    assert.equal(saved.slotsUsed, undefined);
    assert.deepEqual(saved.features.arrayValue.values.map(v => v.stringValue), ["Second Wind"]);
    assert(saved.progression.mapValue.fields.secondary.mapValue.fields.Warlock.mapValue.fields.features
      .arrayValue.values.some(v => v.stringValue === tag("Pact of the Chain")));
    console.log("PASS Fighter 4 / Warlock 1: unlocks, separate beam rolls, slot-free Chain and track isolation");
    assert.deepEqual(errors, []);
  } catch (e) {
    await p.screenshot({ path: out + "/failed.png" });
    console.error(errors, (await p.locator("body").innerText()).slice(-1450));
    throw e;
  }
} finally {
  await browser.close();
}
