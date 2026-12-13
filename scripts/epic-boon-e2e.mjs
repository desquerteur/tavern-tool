// Signed-in regression against demo-tavern only. Requires Vite at 8080 with VITE_USE_EMULATOR=1.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { keepStartingClass } from "./advance-starter.mjs";

const base = "http://127.0.0.1:8080";
const store = "http://127.0.0.1:8089/v1/projects/demo-tavern/databases/(default)/documents";
const out = process.argv[2] ?? "../shots/epic-boon";
mkdirSync(out, { recursive: true });
assert.match(await (await fetch(base + "/src/lib/firebase.ts")).text(), /VITE_USE_EMULATOR["']?\s*:\s*["']1/);
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--mute-audio"] });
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
  assert.equal(r.status, 200, r.status === 200 ? path : await r.text());
  return (await r.json()).fields;
}
async function account(width) {
  const p = await browser.newPage({ viewport: { width, height: 900 }, isMobile: width <= 390, hasTouch: width <= 390 });
  p.setDefaultTimeout(25000);
  await p.context().route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  p.on("dialog", dialog => dialog.accept());
  p.on("pageerror", e => errors.push(e.message));
  await p.addInitScript(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
  const email = `epic-boon-${width}-${run}@example.test`;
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
  // Wait for the signed-in route to mount before replacing it with a deep link.
  await p.getByRole("heading", { name: "Meine Charaktere" }).waitFor();
  return [p, a];
}

const errors = [];
const recall = "Boon of Spell Recall";
const spell = "Magic Missile";
const doc = (a, id) => `users/${a.localId}/characters/${id}`;
const count = (field, key) => Number(field?.mapValue?.fields?.[key]?.integerValue ?? 0);

async function sheet(p, a, className, level, features) {
  const id = `${className}-${level}`;
  const caster = className === "Wizard";
  await request(doc(a, id), a, {
    ownerId: a.localId, name: id, className, subclass: caster ? "Evoker" : "Champion", level, ruleset: "5e-2024",
    species: "Human", background: "Soldier", abilities: { str: 16, dex: 14, con: 12, int: 16, wis: 10, cha: 10 },
    maxHp: 96, currentHp: 96, tempHp: 0, ac: 12, speed: 30, skillProficiencies: [], expertise: [],
    savingThrows: caster ? ["int", "wis"] : ["str", "con"], spells: caster ? [spell] : [],
    preparedSpells: caster ? [spell] : [], equipment: [], features, notes: "",
  });
  await p.goto(base + "/sheet/" + id + (level === 19 ? "?tab=spells" : ""));
  await p.getByRole("heading", { name: id, exact: true }).waitFor().catch(async error => {
    console.error(id, errors, (await p.locator("body").innerText()).slice(-800));
    throw error;
  });
  return doc(a, id);
}

async function shot(p, label) {
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  await p.screenshot({ path: `${out}/${label}-${p.viewportSize().width}.png` });
}

async function feats(p, a, caster) {
  await sheet(p, a, caster ? "Wizard" : "Fighter", 18, caster ? [] : ["Archery (Fighting Style)"]);
  await b(p, "Level Up").click();
  await keepStartingClass(p);
  const dialog = p.getByRole("dialog", { name: "Stufenaufstieg" });
  await b(dialog, "Weiter").click();
  await b(dialog, "Feat").click();
  const option = name => dialog.locator(".lu-row").getByText(name, { exact: true });
  const control = option("Boon of Combat Prowess");
  await control.waitFor();
  if (caster) {
    await option(recall).click();
    await dialog.locator(".lu-ab").filter({ hasText: "Intelligence" }).click();
    assert(await b(dialog, "Weiter").isEnabled());
  } else {
    await option("Defense").waitFor();
    assert.equal(await option("Archery").count(), 0);
    assert.equal(await option(recall).count(), 0);
    await control.scrollIntoViewIfNeeded();
  }
  await shot(p, caster ? "wizard-feats" : "fighter-feats");
}

async function savedCast(path, account, expected) {
  // Read only after the cast counter changes: a successful recall leaves slots untouched.
  const deadline = Date.now() + 5000;
  do {
    const saved = await request(path, account);
    const casts = count(saved.spellCasts, spell);
    if (casts >= expected) {
      assert.equal(casts, expected);
      return saved.slotsUsed;
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  } while (Date.now() < deadline);
  assert.fail(`Missing persisted cast ${expected}`);
}

async function casting(p, a) {
  const path = await sheet(p, a, "Wizard", 19, [recall + " (Feat)"]);
  const row = p.locator(".sh-spell").filter({ has: p.locator(".sh-spell-name", { hasText: spell }) });
  const result = p.getByTestId("spell-recall-result");
  async function cast(level) {
    await b(row, "Cast").click();
    const modal = p.getByRole("dialog", { name: spell + " wirken" });
    await modal.getByText("Grad " + level, { exact: true }).click();
    await modal.waitFor({ state: "hidden" });
  }
  await cast(1);
  await result.waitFor();
  const match = /1d4:\s*([1-4])\b/.exec(await result.innerText());
  assert(match, "Spell Recall must show the rolled d4 face");
  await result.scrollIntoViewIfNeeded();
  await shot(p, "spell-recall");
  const debit = match[1] === "1" ? 0 : 1;
  const first = await savedCast(path, a, 1);
  assert.equal(count(first, "1"), debit);
  assert.equal(count(first, "5"), 0);

  // A fresh sheet cannot accidentally match a previous toast or cast log entry.
  await p.reload();
  await row.getByText(/1× gewirkt/).waitFor();
  await cast(5);
  await row.getByText(/2× gewirkt/).waitFor();
  assert.equal(await result.count(), 0);
  const second = await savedCast(path, a, 2);
  assert.equal(count(second, "1"), debit);
  assert.equal(count(second, "5"), 1);
  console.log(`PASS ${p.viewportSize().width}px: Spell Recall d4=${match[1]}, level 1 debit=${debit}, level 5 spent normally`);
}

try {
  for (const width of [390, 1440]) {
    const [page, user] = await account(width);
    await feats(page, user, false);
    await feats(page, user, true);
    await casting(page, user);
    await page.context().close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
