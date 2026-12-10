// Signed-in item presets / custom items regression against demo-tavern emulators only (never production).
// Requires: firebase emulators (auth 9099, firestore 8089, project demo-tavern) and Vite at 8080 with
// VITE_USE_EMULATOR=1. Screenshots (390 px phone) go to shots-items/.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const base = "http://127.0.0.1:8080";
const store = "http://127.0.0.1:8089/v1/projects/demo-tavern/databases/(default)/documents";
const shots = new URL("../shots-items/", import.meta.url);
mkdirSync(shots, { recursive: true });
assert.match(await (await fetch(base + "/src/lib/firebase.ts")).text(), /VITE_USE_EMULATOR["']?\s*:\s*["']1/);
const run = Date.now();
const email = `items-${run}@example.test`;
const password = "LocalOnly-E2E!";
const signup = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password, returnSecureToken: true }),
});
assert.equal(signup.status, 200);
const account = await signup.json();
const authHeader = { Authorization: "Bearer " + account.idToken, "Content-Type": "application/json" };
const field = v => typeof v === "number" ? { integerValue: v } : typeof v === "string" ? { stringValue: v }
  : Array.isArray(v) ? { arrayValue: { values: v.map(field) } } : { mapValue: { fields: fields(v) } };
const fields = v => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, field(x)]));
async function seed(path, data) {
  const r = await fetch(store + "/" + path, { method: "PATCH", headers: authHeader, body: JSON.stringify({ fields: fields(data) }) });
  assert.equal(r.status, 200, r.status === 200 ? path : await r.text());
}
async function fixture(suffix, ruleset) {
  const id = `items-${suffix}-${run}`;
  await seed("campaigns/" + id, { ownerId: account.localId, members: [account.localId], memberNames: {}, name: id, level: 1,
    createdAt: run, settings: { ruleset } });
  await seed(`users/${account.localId}/characters/${id}`, {
    ownerId: account.localId, name: id, updatedAt: run, className: "Fighter", ruleset, campaignId: id, level: 1,
    species: "Human", background: "Soldier", abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 10, cha: 10 },
    maxHp: 12, currentHp: 12, ac: 12, speed: 30, skillProficiencies: ["Athletics"], savingThrows: ["str", "con"],
    spells: [], equipment: ["Rope"], features: [], notes: "",
  });
  return id;
}
const revised = await fixture("revised", "5e-2024");
const legacy = await fixture("legacy", "5e-2014");
async function stored(id) {
  const r = await fetch(store + `/users/${account.localId}/characters/${id}`, { headers: authHeader });
  assert.equal(r.status, 200);
  return (await r.json()).fields;
}

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--mute-audio"] });
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  p.setDefaultTimeout(10000);
  const errors = [];
  p.on("pageerror", error => { errors.push(String(error)); console.error("Page error:", error); });
  await p.context().route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  await p.addInitScript(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
  await p.goto(base + "/login?next=/characters");
  await p.locator("input[type=email]").fill(email);
  await p.locator("input[type=password]").fill(password);
  await p.locator("button[type=submit]").click();
  await p.waitForURL("**/characters");

  const shot = async name => {
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.equal(overflow, 0, `${name}: horizontal overflow`);
    await p.screenshot({ path: new URL(name + ".png", shots).pathname.replace(/^\/([A-Za-z]:)/, "$1") });
  };
  const sheetShot = async name => {
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.equal(overflow, 0, `${name}: horizontal overflow`);
    await p.screenshot({ path: new URL(name + ".png", shots).pathname.replace(/^\/([A-Za-z]:)/, "$1"), fullPage: true });
  };
  const tab = name => p.getByRole("tab", { name, exact: true });
  const ac = () => p.locator(".sh-ac .sh-shield strong").innerText();
  const attackRow = name => p.locator(".sh-attack").filter({ has: p.locator("strong", { hasText: new RegExp(`^${name}$`) }) });
  const itemRow = name => p.locator(".inv-item").filter({ has: p.locator(".inv-name strong", { hasText: name }) });

  async function open(id) {
    await p.goto(base + "/sheet/" + id);
    await p.getByRole("heading", { name: id, exact: true }).waitFor({ timeout: 30000 }).catch(async (error) => {
      await p.screenshot({ path: new URL("debug-open.png", shots).pathname.replace(/^\/([A-Za-z]:)/, "$1") });
      console.error((await p.locator("body").innerText()).slice(0, 800));
      throw error;
    });
    await p.evaluate(async () => {
      const { onRoll } = await import("/src/lib/rollEvents.ts");
      window.itemEvents = [];
      window.itemRandom = [];
      window.stopItemTest?.();
      const random = window.itemOriginalRandom ??= Math.random;
      Math.random = () => window.itemRandom.length && new Error().stack.includes("/src/lib/dice.ts") ? window.itemRandom.shift() : random();
      window.stopItemTest = onRoll(event => window.itemEvents.push(event));
    });
  }
  /** Clicks a roll button with forced random values (0..1) and returns the one emitted roll. */
  async function roll(button, randoms = []) {
    await p.evaluate(values => { window.itemRandom = values; window.itemEvents = []; }, randoms);
    await button.click();
    await p.waitForFunction(() => window.itemEvents.length > 0);
    const events = await p.evaluate(() => window.itemEvents);
    assert.equal(events.length, 1, "one roll event per click");
    return events[0];
  }
  async function addFromSrd(query, name, action) {
    await p.getByRole("button", { name: "+ Aus Regelwerk" }).click();
    await p.getByLabel("Gegenstände suchen").fill(query);
    await p.locator(".inv-result").filter({ has: p.locator("strong", { hasText: new RegExp(`^${name}$`) }) }).first().click();
    await p.getByRole("button", { name: action, exact: true }).click();
    await p.locator(".inv-picker").waitFor({ state: "detached" });
    await itemRow(name).first().waitFor();
  }

  // ---- 2024 Fighter: SRD longsword + chain mail + shield ----
  await open(revised);
  await tab("Inventar").click();
  assert.equal(await ac(), "12");
  await p.getByRole("button", { name: "+ Aus Regelwerk" }).click();
  await p.getByLabel("Gegenstände suchen").fill("long");
  await p.locator(".inv-result").first().waitFor();
  await p.getByRole("tab", { name: "Waffen" }).click();
  await shot("01-picker-weapons-2024");
  await p.locator(".inv-result").filter({ has: p.locator("strong", { hasText: /^Longsword$/ }) }).click();
  await p.getByText(/Mastery: Sap/).first().waitFor();
  await shot("02-picker-detail-longsword");
  await p.getByRole("button", { name: "Hinzufügen & anlegen", exact: true }).click();
  await itemRow("Longsword").waitFor();
  await addFromSrd("chain mail", "Chain Mail", "Hinzufügen & anlegen");
  await addFromSrd("shield", "Shield", "Hinzufügen & anlegen");
  await p.waitForFunction(() => document.querySelector(".sh-ac .sh-shield strong")?.textContent === "18");
  assert.equal(await ac(), "18");
  assert.match(await p.locator(".inv-ac").innerText(), /Chain Mail 16[\s\S]*Shield 2/);
  await sheetShot("03-inventory-equipped-2024");
  // Converting the free-text line keeps it (Rope is gear, not equipable).
  await tab("Aktionen").click();
  const longsword = attackRow("Longsword");
  const atk = await roll(longsword.locator("button.sh-roll:not(.dmg)"), [0.5]);
  assert.equal(atk.result.modifier, 5);
  const dmg = await roll(longsword.locator("button.sh-roll.dmg"), [0.5]);
  assert.equal(dmg.result.expression, "1d8+3");
  console.log("PASS 2024: SRD longsword/chain mail/shield equipped, AC 18, attack +5, damage 1d8+3");

  // ---- Custom weapon with +1d6 fire and a 1d8 cold critical extra ----
  await tab("Inventar").click();
  await p.getByRole("button", { name: "+ Eigener Gegenstand" }).click();
  await p.getByLabel("Name").fill("Glutklinge");
  await p.getByLabel("Schaden", { exact: true }).fill("1d8");
  await p.getByLabel("Kategorie").selectOption("martial");
  await p.getByLabel("Effekt hinzufügen").selectOption("extraDamage");
  await p.getByLabel("Effekt hinzufügen").selectOption("critDamage");
  await shot("04-custom-weapon-editor");
  await p.getByRole("button", { name: "Speichern" }).click();
  await itemRow("Glutklinge").getByRole("button", { name: "Anlegen" }).click();
  await itemRow("Glutklinge").locator(".inv-toggle.on").waitFor();
  await tab("Aktionen").click();
  const blade = attackRow("Glutklinge");
  assert.match(await blade.innerText(), /1d8\+3\+1d6/);
  const bladeDmg = await roll(blade.locator("button.sh-roll.dmg"), [0.5, 0.5]);
  assert.equal(bladeDmg.result.expression, "1d8+3+1d6");
  assert.equal(bladeDmg.result.rolls.length, 2);
  await p.locator(".sh-toast").getByText(/Slashing \+ \d+ Fire/).waitFor();
  const crit = await roll(blade.locator("button.sh-roll:not(.dmg)"), [0.99]);
  assert.equal(crit.result.criticalHit, true);
  const critBtn = p.locator(".sh-toast").getByRole("button", { name: /Kritischen Schaden würfeln · 2d8\+3\+2d6\+1d8/ });
  await critBtn.waitFor();
  await sheetShot("05-actions-crit-2024");
  const critDmg = await roll(critBtn, [0.5, 0.5, 0.5, 0.5, 0.5]);
  assert.equal(critDmg.result.expression, "2d8+3+2d6+1d8");
  assert.equal(critDmg.result.rolls.length, 5);
  console.log("PASS 2024: custom weapon +1d6 Fire extra damage and 1d8 Cold critical extra");

  // ---- Magic item with an ability effect (attuned) ----
  await tab("Inventar").click();
  await addFromSrd("gauntlets", "Gauntlets of Ogre Power", "Anlegen & einstimmen");
  const str = p.locator("button.sh-ability").filter({ has: p.getByText(/^(STR|Strength)$/) });
  await p.waitForFunction(() => [...document.querySelectorAll("button.sh-ability .sh-ability-score")].some(e => e.textContent === "19"));
  assert.equal(await str.locator(".sh-ability-score").innerText(), "19");
  assert.match(await str.getAttribute("title"), /Basis 16 · Gauntlets of Ogre Power: 19/);
  assert.match(await p.locator(".inv-attune-count").innerText(), /1\/3/);
  await sheetShot("06-inventory-magic-attuned");
  await tab("Aktionen").click();
  assert.equal((await roll(attackRow("Longsword").locator("button.sh-roll:not(.dmg)"), [0.5])).result.modifier, 6);
  console.log("PASS 2024: Gauntlets of Ogre Power set Strength 19 while attuned; attack +6");

  // ---- Reload: everything persists ----
  await p.reload();
  await p.getByRole("heading", { name: revised, exact: true }).waitFor();
  assert.equal(await ac(), "18");
  assert.equal(await p.locator("button.sh-ability").filter({ has: p.getByText(/^(STR|Strength)$/) }).locator(".sh-ability-score").innerText(), "19");
  await tab("Aktionen").click();
  await attackRow("Glutklinge").waitFor();
  const doc = await stored(revised);
  const items = doc.items.arrayValue.values.map(v => v.mapValue.fields);
  assert.deepEqual(items.map(i => i.name.stringValue), ["Longsword", "Chain Mail", "Shield", "Glutklinge", "Gauntlets of Ogre Power"]);
  assert.equal(doc.ac.integerValue, "18");
  assert.equal(doc.abilities.mapValue.fields.str.integerValue, "16", "stored base Strength unchanged");
  console.log("PASS 2024: reload persists items, AC 18 and the effective Strength; base score untouched");

  // ---- 2014 Fighter: SRD 5.1 catalog, no Weapon Mastery ----
  await open(legacy);
  await tab("Inventar").click();
  await p.getByRole("button", { name: "+ Aus Regelwerk" }).click();
  await p.getByLabel("Gegenstände suchen").fill("longsword");
  await p.locator(".inv-result").filter({ has: p.locator("strong", { hasText: /^Longsword$/ }) }).click();
  assert.equal(await p.getByText(/Mastery/).count(), 0, "SRD 5.1 has no Weapon Mastery");
  assert.match(await p.locator(".inv-picker").innerText(), /SRD 5\.1/);
  await p.getByRole("button", { name: "Hinzufügen & anlegen", exact: true }).click();
  await addFromSrd("chain mail", "Chain Mail", "Hinzufügen & anlegen");
  await p.waitForFunction(() => document.querySelector(".sh-ac .sh-shield strong")?.textContent === "16");
  await sheetShot("07-inventory-2014");
  await tab("Aktionen").click();
  const legacyAtk = await roll(attackRow("Longsword").locator("button.sh-roll:not(.dmg)"), [0.5]);
  assert.equal(legacyAtk.result.modifier, 5);
  console.log("PASS 2014: SRD 5.1 longsword + chain mail, AC 16, attack +5");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
