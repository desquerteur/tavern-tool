// Requires the isolated demo-tavern auth + Firestore emulators and Vite with VITE_USE_EMULATOR=1.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const base = "http://127.0.0.1:8080";
const store = "http://127.0.0.1:8089/v1/projects/demo-tavern/databases/(default)/documents";
const out = process.argv[2] ?? "shots-class-resources";
mkdirSync(out, { recursive: true });
assert.match(await (await fetch(base + "/src/lib/firebase.ts")).text(), /VITE_USE_EMULATOR["']?\s*:\s*["']1/);
const browser = await chromium.launch({ channel: "chrome" });
const run = Date.now();
const password = "LocalOnly-E2E!";
const b = (p, name) => p.getByRole("button", { name, exact: true });
const sleeping = ms => new Promise(resolve => setTimeout(resolve, ms));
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
async function persisted(path, a, check) {
  for (let i = 0; i < 30; i++) {
    const data = await request(path, a);
    if (check(data)) return data;
    await sleeping(150);
  }
  assert.fail("Persisted state did not match: " + path);
}
async function account(kind, width) {
  const p = await browser.newPage({ viewport: { width, height: 900 }, isMobile: width <= 390, hasTouch: width <= 390 });
  p.setDefaultTimeout(10000);
  await p.context().route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  await p.addInitScript(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
  p.on("pageerror", e => errors.push(e.message));
  const email = `resources-${kind}-${run}@example.test`;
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
const amount = (d, key) => Number(d.usesUsed?.mapValue?.fields?.[key]?.integerValue ?? 0);
const resource = (p, key) => p.locator(".sh-use").filter({ has: p.getByText(key, { exact: true }) });
async function shot(p, label) {
  const panel = p.locator(".sh-use").first();
  await panel.evaluate(el => el.scrollIntoView({ block: "center" }));
  await sleeping(200);
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert(await p.locator(".sh-use").evaluateAll(rows => rows.every(el => el.scrollWidth <= el.clientWidth + 1)));
  await p.screenshot({ path: out + "/" + label + ".png" });
}
function character(a, name, ruleset, extra = {}) {
  return {
    ownerId: a.localId, name, className: "Fighter", level: 10, ruleset,
    species: "Human", background: "Soldier", abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 10, cha: 10 },
    maxHp: 80, currentHp: 30, tempHp: 0, ac: 14, speed: 30,
    skillProficiencies: [], savingThrows: ["str", "con"], spells: [], equipment: [], features: [], notes: "Keep",
    usesUsed: { "custom.points": 9 }, ...extra,
  };
}

try {
  const [mobile, player] = await account("player", 390);
  const [desk, dm] = await account("dm", 1440);
  for (const old of [true, false]) {
    const ruleset = old ? "5e-2014" : "5e-2024";
    const solo = "solo-" + ruleset + run;
    const doc = id => `users/${player.localId}/characters/${id}`;
    const group = "party-" + ruleset + run;
    const cid = "rest-" + ruleset + run;
    const name = "Solo " + ruleset;
    await request(doc(solo), player, character(player, name, ruleset));
    await mobile.goto(base + "/sheet/" + solo + "?tab=actions");
    const wind = resource(mobile, "Second Wind");
    await wind.waitFor();
    assert.equal(await wind.locator(".sh-box").count(), old ? 1 : 4);
    await wind.locator(".sh-mini").click();
    await persisted(doc(solo), player, d => amount(d, "Second Wind") === 1 && Number(d.currentHp.integerValue) > 30);
    if (!old) await wind.locator(".sh-box").nth(1).click();
    await b(resource(mobile, "Action Surge"), "Action Surge einsetzen").click();
    await b(resource(mobile, "Indomitable"), "Indomitable öffnen").click();
    await b(mobile, "Indomitable STR").click();
    await persisted(doc(solo), player, d => amount(d, "Action Surge") === 1 && amount(d, "Indomitable") === 1);
    await mobile.reload();
    await wind.waitFor();
    assert.equal(await wind.locator(".sh-box.on").count(), old ? 1 : 2);
    await shot(mobile, ruleset + "-solo-390");
    await b(mobile, "☾ Kurze Rast").click();
    await b(mobile, "Rast beenden").click();
    await persisted(doc(solo), player, d => amount(d, "Second Wind") === (old ? 0 : 1)
      && !amount(d, "Action Surge") && amount(d, "Indomitable") === 1 && amount(d, "custom.points") === 9);
    await b(mobile, "☀ Lange Rast").click();
    await b(mobile.locator("dialog.tt-confirm"), "Lange Rast").click();
    const saved = await persisted(doc(solo), player, d => !amount(d, "Second Wind") && !amount(d, "Indomitable")
      && amount(d, "custom.points") === 9 && Number(d.currentHp.integerValue) === 80);
    assert.equal(saved.notes.stringValue, "Keep");

    const campaign = { ownerId: dm.localId, members: [dm.localId], memberNames: {}, name: "Rests " + ruleset,
      level: 10, createdAt: run, settings: { ruleset, rest: { variant: "standard", playersMayRest: false } } };
    await request("campaigns/" + cid, dm, campaign);
    await request("campaigns/" + cid, dm, { ...campaign, members: [dm.localId, player.localId],
      characterRefs: [{ uid: player.localId, characterId: group, name: "Group", className: "Fighter", level: 10 }] });
    await request(doc(group), player, character(player, "Group", ruleset, { campaignId: cid,
      usesUsed: { "Second Wind": old ? 1 : 4, "Action Surge": 1, Indomitable: 1, "custom.points": 9 } }));
    await mobile.goto(base + "/sheet/" + group + "?tab=actions");
    await wind.waitFor();
    assert(await b(mobile, "☾ Kurze Rast").isDisabled());
    assert(await b(mobile, "☀ Lange Rast").isDisabled());
    await desk.goto(base + "/campaigns/" + cid);
    await b(desk, "Short Rest").click();
    await b(desk.locator("dialog.tt-confirm"), "Short Rest").click();
    await desk.getByText("Short Rest für die Gruppe ausgeführt").waitFor();
    await persisted(doc(group), player, d => amount(d, "Second Wind") === (old ? 0 : 3)
      && !amount(d, "Action Surge") && amount(d, "Indomitable") === 1 && amount(d, "custom.points") === 9);
    await mobile.reload();
    await wind.waitFor();
    assert.equal(await wind.locator(".sh-box.on").count(), old ? 0 : 3);
    await shot(mobile, ruleset + "-dm-short-390");
    await b(desk, "Long Rest").click();
    await b(desk.locator("dialog.tt-confirm"), "Long Rest").click();
    await desk.getByText("Long Rest für die Gruppe ausgeführt").waitFor();
    await persisted(doc(group), player, d => !amount(d, "Second Wind") && !amount(d, "Indomitable") && amount(d, "custom.points") === 9);
    await mobile.reload();
    await wind.waitFor();
    assert.equal(await mobile.locator(".sh-use .sh-box.on").count(), 0);

    const pool = "pool-" + ruleset + run;
    const path = `users/${dm.localId}/characters/${pool}`;
    await request(path, dm, character(dm, "Pool", ruleset, { className: "Sorcerer", level: 20 }));
    await desk.goto(base + "/sheet/" + pool + "?tab=actions");
    const points = desk.getByLabel("Sorcery Points übrig");
    await points.fill("8");
    await points.press("Enter");
    await persisted(path, dm, d => amount(d, "Sorcery Points") === 12);
    await b(desk, "☾ Kurze Rast").click();
    await b(desk, "Rast beenden").click();
    await persisted(path, dm, d => amount(d, "Sorcery Points") === (old ? 8 : 12));
    await desk.reload();
    assert.equal(await points.inputValue(), old ? "12" : "8");
    await shot(desk, ruleset + "-pool-1440");
    // A changed maximum must refresh the remaining amount even when spent uses stay constant.
    await request(path, dm, character(dm, "Pool", ruleset, { className: "Sorcerer", level: 19,
      usesUsed: { "Sorcery Points": old ? 8 : 12, "custom.points": 9 } }));
    await desk.waitForFunction(value => document.querySelector('[aria-label="Sorcery Points übrig"]')?.value === value, old ? "11" : "7");
    console.log(ruleset, "solo, party, reload and pool passed");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
