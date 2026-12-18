// Signed-in 2024 Warlock creation and editing. Local demo-tavern emulators only.
import { chooseElf } from "./builder-elf.mjs";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { completeEquipment } from "./builder-equipment.mjs";

const base = "http://127.0.0.1:8080";
const store = "http://127.0.0.1:8089/v1/projects/demo-tavern/databases/(default)/documents";
const out = process.argv[2] ?? "../shots/invocations";
mkdirSync(out, { recursive: true });
assert.match(await (await fetch(base + "/src/lib/firebase.ts")).text(), /VITE_USE_EMULATOR["']?\s*:\s*["']1/);
const email = `invocation-builder-${Date.now()}@example.test`;
const password = "LocalOnly-E2E!";
const signup = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password, returnSecureToken: true }),
});
assert.equal(signup.status, 200);
const user = await signup.json();

const pact = "Pact of the Tome";
const cantrips = ["Fire Bolt", "Sacred Flame", "Light"];
const rituals = ["Alarm", "Identify"];
const regular = ["Eldritch Blast", "Mage Hand", "Charm Person", "Hellish Rebuke"];
const book = [...cantrips, ...rituals];
const expected = [pact + " (Eldritch Invocation)", ...cantrips.map(s => s + " (Tome Cantrip)"),
  ...rituals.map(s => s + " (Tome Ritual)")];
async function checkSaved(id, name) {
  const r = await fetch(`${store}/users/${user.localId}/characters/${id}`, {
    headers: { Authorization: "Bearer " + user.idToken },
  });
  assert.equal(r.status, 200);
  const { fields } = await r.json();
  const strings = field => fields[field].arrayValue.values.map(v => v.stringValue);
  assert.equal(fields.name.stringValue, name);
  assert.equal(fields.ruleset.stringValue, "5e-2024");
  assert.equal(fields.className.stringValue, "Warlock");
  const triple = fields.abilityBonus.mapValue.fields.triple.arrayValue.values.map(v => v.stringValue);
  assert.deepEqual(triple.sort(), ["con", "dex", "str"]);
  for (const key of triple) assert.equal(+fields.abilities.mapValue.fields[key].integerValue,
    +fields.abilityBase.mapValue.fields[key].integerValue + 1);
  assert.equal(Number(fields.level.integerValue), 1);
  assert.deepEqual(strings("spells").sort(), [...regular].sort(), "Tome spells must not consume class picks");
  assert.deepEqual(strings("features").filter(f => /\((Eldritch Invocation|Pact Boon|Tome Cantrip|Tome Ritual)\)$/.test(f)), expected);
  return fields;
}

const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio"] });
const p = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
p.setDefaultTimeout(30000);
const errors = [];
p.on("pageerror", e => errors.push(e.message));
const button = (root, name) => root.getByRole("button", { name, exact: true });
const next = button(p, "Weiter →");
const save = button(p, "Speichern");
const step = name => p.locator(".bld-step").filter({ hasText: name }).click();
const choice = p.getByTestId("invocation-choice");
const slot = i => choice.getByLabel(i < 3 ? "Tome Cantrip " + (i + 1) : "Tome Ritual " + (i - 2));
async function pick(label, action) {
  await p.locator(".bld-choice-head").filter({ has: p.getByText(label, { exact: true }) }).click();
  await button(p, action).click();
}
async function shot(name, anchor) {
  await anchor.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= 390), name + ": horizontal overflow");
  await p.screenshot({ path: `${out}/390-builder-${name}.png` });
}
async function reopen(id) {
  await p.goto(base + "/builder/" + id);
  await step("Zauber");
  await button(choice, "Entfernen: " + pact).waitFor();
  for (const [i, spell] of book.entries()) assert.equal(await slot(i).inputValue(), spell);
  assert(await next.isEnabled());
}

try {
  await p.context().route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  await p.addInitScript(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
  await p.goto(base + "/login?next=/characters");
  await p.locator("input[type=email]").fill(email);
  await p.locator("input[type=password]").fill(password);
  await p.locator("button[type=submit]").click();
  await p.waitForURL(url => url.pathname === "/characters");
  await p.goto(base + "/builder?level=1");
  await p.getByRole("button", { name: /Regeln 2024/ }).click();
  await next.click();
  await pick("Warlock", "Klasse wählen");
  for (const skill of ["Arcana", "Deception"]) await button(p, skill).click();
  await next.click();
  await pick("Elf", "Spezies wählen");
  await chooseElf(p);
  await next.click();
  await next.click(); // Standard Array
  await pick("Soldier", "Hintergrund wählen");
  assert(await next.isDisabled(), "no allocation");
  await button(p.locator(".bld-bonus-row").nth(0), "Strength").click();
  assert(await next.isDisabled(), "incomplete allocation");
  assert(await button(p.locator(".bld-bonus-row").nth(1), "Strength").isDisabled());
  await button(p.locator(".bld-bonus-row").nth(1), "Constitution").click();
  assert(await next.isEnabled());
  await button(p, "+1 / +1 / +1").click();
  await shot("triple", p.getByRole("group", { name: "Verteilung der Attributsboni" }));
  await next.click();
  await completeEquipment(p);
  await next.click();
  for (const [i, name] of regular.entries()) {
    if (i === 2) await p.locator(".bld-spell-tab").nth(1).click();
    await p.locator(".bld-spell-main").filter({ has: p.getByText(name, { exact: true }) }).click();
  }
  assert(await next.isDisabled(), "missing invocation");
  await choice.getByLabel("Invocation hinzufügen").selectOption(pact);
  assert.equal(await slot(0).locator('option[value="Mage Hand"]').count(), 0);
  for (const [i, name] of book.slice(0, -1).entries()) await slot(i).selectOption(name);
  for (const [i, name] of book.slice(0, -1).entries()) assert.equal(await slot(i).inputValue(), name);
  assert(await slot(1).locator('option[value="Fire Bolt"]').evaluate(o => o.disabled));
  assert(await slot(4).locator('option[value="Alarm"]').evaluate(o => o.disabled));
  assert(await next.isDisabled(), "one ritual missing");

  // Direct step navigation must not bypass the guard.
  await step("Fertig");
  await p.locator("#bld-name").fill("Tome Warlock");
  await p.getByText("Es fehlt noch: Eldritch Invocations (Zauber)", { exact: true }).waitFor();
  assert(await save.isDisabled());
  await step("Zauber");
  await slot(4).selectOption(rituals[1]);
  assert(await choice.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  await shot("tome", choice);
  await next.click();
  const summary = p.getByTestId("builder-invocations");
  assert.equal(await summary.innerText(), "Eldritch Invocations: " + [pact, ...book].join(", "));
  await shot("summary", summary);
  await save.click();
  await p.waitForURL("**/sheet/*");
  const id = new URL(p.url()).pathname.split("/").at(-1);
  await checkSaved(id, "Tome Warlock");

  await p.goto(base + "/sheet/" + id + "?tab=spells");
  const spell = name => p.locator(".sh-spell-name").filter({ hasText: name });
  await spell("Fire Bolt").waitFor();
  await p.reload();
  for (const name of regular) await spell(name).waitFor();
  for (const name of book) await spell(name).getByText("Tome", { exact: true }).waitFor();
  await p.locator(".sh-elf .sh-spell-name").waitFor();
  assert.equal(await p.locator(".sh-spell-name").count(), regular.length + book.length + 1);
  await p.getByText("Cantrips 2/2 · Vorbereitet 2/2", { exact: true }).waitFor();
  await shot("sheet", spell("Alarm"));

  await reopen(id);
  await step("Fertig");
  await p.locator("#bld-name").fill("Renamed Warlock");
  await save.click();
  await p.waitForURL(base + "/sheet/" + id);
  const fields = await checkSaved(id, "Renamed Warlock");
  await reopen(id);

  // Simulate a pre-grant Warlock who counted Contact Other Plane and has incomplete invocations.
  const path = `${store}/users/${user.localId}/characters/old-patron`;
  fields.level = { integerValue: "9" };
  fields.subclass = { stringValue: "Fiend Patron" };
  fields.spells.arrayValue.values.push({ stringValue: "Contact Other Plane" });
  const seed = await fetch(path, { method: "PATCH", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
    body: JSON.stringify({ fields }) });
  assert.equal(seed.status, 200);
  await p.goto(base + "/builder/old-patron");
  await step("Zauber");
  await button(p, "Invocations bearbeiten").waitFor();
  await step("Fertig");
  await p.locator("#bld-name").fill("Kept Patron");
  await save.click();
  await p.waitForURL(base + "/sheet/old-patron");
  const saved = await fetch(path, { headers: { Authorization: "Bearer " + user.idToken } });
  assert.equal(saved.status, 200);
  const updated = (await saved.json()).fields;
  assert.equal(updated.name.stringValue, "Kept Patron");
  assert.deepEqual(updated.spells, fields.spells);
  assert.deepEqual(updated.features, fields.features);
  assert.deepEqual(errors, []);
  console.log("PASS 390 2024 Warlock creation, Tome guards, saved class and book spells, sheet reload and rename");
} catch (error) {
  console.error(p.url(), errors, (await p.locator("body").innerText()).slice(-1600));
  await p.screenshot({ path: out + "/failed-builder.png" });
  throw error;
} finally {
  await browser.close();
}
