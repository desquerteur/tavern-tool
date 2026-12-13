// Signed-in mobile regression. Run only against demo-tavern emulators with VITE_USE_EMULATOR=1.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { completeEquipment } from "./builder-equipment.mjs";

const base = "http://127.0.0.1:8080";
const store = "http://127.0.0.1:8089/v1/projects/demo-tavern/databases/(default)/documents";
const out = process.argv[2] ?? "shots-human-origin";
assert.match(await (await fetch(base + "/src/lib/firebase.ts")).text(), /VITE_USE_EMULATOR["']?\s*:\s*["']1/);
mkdirSync(out, { recursive: true });

const email = `versatile-${Date.now()}@example.test`;
const password = "LocalOnly-E2E!";
const signup = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password, returnSecureToken: true }),
});
assert.equal(signup.status, 200);
const { localId, idToken } = await signup.json();
async function verifySaved(id, name) {
  const response = await fetch(`${store}/users/${localId}/characters/${id}`, {
    headers: { Authorization: "Bearer " + idToken },
  });
  assert.equal(response.status, 200);
  const c = (await response.json()).fields;
  assert.equal(c.name.stringValue, name);
  assert.equal(c.ruleset.stringValue, "5e-2024");
  assert.equal(c.species.stringValue, "Human");
  assert.equal(c.background.stringValue, "Soldier");
  assert.deepEqual(c.humanOriginFeat.mapValue.fields, { feat: { stringValue: "Alert" } });
  assert.deepEqual(c.skillProficiencies.arrayValue.values.map(v => v.stringValue).sort(),
    ["Athletics", "History", "Intimidation", "Nature", "Perception"]);
  const features = c.features.arrayValue.values.map(v => v.stringValue);
  assert.equal(features.filter(f => f === "Savage Attacker (Feat)").length, 1);
  assert(features.includes("Skillful (Human)"));
  assert(!features.includes("Alert (Feat)"), "Versatile must not create another background or level-up tag");
}

const browser = await chromium.launch({ channel: "chrome" });
let p;
try {
  p = await browser.newPage({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block",
  });
  p.setDefaultTimeout(15000);
  await p.context().route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1"
    ? route.continue() : route.abort());
  const errors = [];
  p.on("pageerror", e => { console.error(e.message); errors.push(e.message); });
  const click = (name, root = p) => root.getByRole("button", { name, exact: true }).click();
  const next = () => click("Weiter →");
  const pick = async (label, action) => {
    await p.locator(".bld-choice-head").getByText(label, { exact: true }).click();
    await click(action);
  };
  const step = label => p.locator(".bld-step").filter({ hasText: label }).click();
  const skill = p.getByLabel("Spezies-Skill 1", { exact: true });
  const versatile = p.getByLabel("Versatile", { exact: true });
  const available = () => versatile.evaluate(select => Array.from(select.options)
    .filter(option => !option.matches(":disabled")).map(option => option.value));
  async function shot(name) {
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Horizontal overflow");
    if (name === "features") await p.getByRole("region", { name: "Versatile" }).evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
    else await p.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await p.screenshot({ path: `${out}/390-${name}.png`, fullPage: false });
  }

  await p.goto(base + "/login?next=/characters");
  await p.locator("input[type=email]").fill(email);
  await p.locator("input[type=password]").fill(password);
  await p.locator("button[type=submit]").click();
  await p.waitForURL("**/characters");
  await p.getByRole("heading", { name: "Meine Charaktere" }).waitFor();
  await p.goto(base + "/builder?level=1");
  await p.getByRole("button", { name: /Regeln 2024/ }).click();
  await next();
  await pick("Fighter", "Klasse wählen");
  await p.getByLabel("Fighting Style", { exact: true }).selectOption("Defense");
  await click("History");
  await click("Perception");
  await next();
  await pick("Human", "Spezies wählen");
  await skill.selectOption("Nature");
  await next();
  await p.getByRole("tab", { name: "Point Buy" }).click();
  await next();

  // Switching backgrounds must also invalidate a previously legal duplicate.
  await pick("Criminal", "Hintergrund wählen");
  assert(!(await available()).includes("Alert"));
  await versatile.selectOption("Savage Attacker");
  await click("Ändern");
  await pick("Soldier", "Hintergrund wählen");
  assert(!(await available()).includes("Savage Attacker"));
  await click("Strength", p.locator(".bld-bonus-row").nth(0));
  await click("Constitution", p.locator(".bld-bonus-row").nth(1));
  assert(await p.getByRole("button", { name: "Weiter →", exact: true }).isDisabled());
  await versatile.selectOption("Alert");
  await shot("background");
  await next();
  await completeEquipment(p);
  await next();
  await p.locator("#bld-name").fill("Versatile Fighter");
  await click("Speichern");
  await p.waitForURL("**/sheet/*");
  const id = new URL(p.url()).pathname.split("/").at(-1);
  await verifySaved(id, "Versatile Fighter");

  await p.goto(base + "/sheet/" + id + "?tab=features");
  const panel = p.getByRole("tabpanel");
  await panel.getByText(/Versatile/).first().waitFor();
  assert.match(await panel.innerText(), /Versatile · Alert/i);
  assert.match(await panel.innerText(), /Savage Attacker/);
  await shot("features");

  await p.goto(base + "/builder/" + id);
  await step("Spezies");
  assert.equal(await skill.inputValue(), "Nature");
  await step("Hintergrund");
  assert.equal(await versatile.inputValue(), "Alert");
  await step("Fertig");
  await p.locator("#bld-name").fill("Versatile Fighter II");
  await click("Speichern");
  await p.waitForURL("**/sheet/" + id);
  await verifySaved(id, "Versatile Fighter II");
  await p.goto(base + "/builder/" + id);
  await step("Hintergrund");
  await versatile.selectOption("Skilled");
  const training = i => p.getByLabel("Übung " + i, { exact: true });
  assert.equal(await training(1).locator("option").filter({ hasText: /^Nature$/ }).count(), 0);
  await training(1).selectOption("Arcana");
  await training(2).selectOption("Flute");
  await training(3).selectOption("Lute");
  await step("Fertig");
  await click("Speichern");
  await p.waitForURL("**/sheet/" + id);
  await p.goto(base + "/sheet/" + id + "?tab=features");
  await panel.getByText("Versatile · Skilled", { exact: true }).waitFor();
  assert.match(await panel.innerText(), /Arcana · Flute · Lute/);
  await p.goto(base + "/builder/" + id);
  await step("Hintergrund");
  assert.equal(await training(1).inputValue(), "Arcana");
  assert.equal(await training(3).inputValue(), "Lute");
  await versatile.selectOption("Magic Initiate");
  await p.getByLabel("Zauberliste", { exact: true }).selectOption("Druid");
  await p.getByLabel("Zauberattribut").selectOption("wis");
  await p.getByLabel("Erster Cantrip").selectOption("Druidcraft");
  await p.getByLabel("Zweiter Cantrip").selectOption("Guidance");
  await p.getByLabel("Zauber Grad 1").selectOption("Goodberry");
  await step("Fertig");
  await click("Speichern");
  await p.waitForURL("**/sheet/" + id);
  await p.goto(base + "/sheet/" + id + "?tab=spells");
  await p.getByRole("region", { name: "Versatile: Magic Initiate" }).getByText("Goodberry").first().waitFor();
  assert.deepEqual(errors, []);
  console.log("PASS 390px: Human Skillful + Versatile, background exclusions, sheet and edit round trip");
} catch (error) {
  console.error(p.url(), (await p.locator("body").innerText()).slice(-1600));
  throw error;
} finally {
  await browser.close();
}
