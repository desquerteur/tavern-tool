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
  const email = `advancement-owner-${run}@example.test`;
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
async function open(p, id) {
  await p.goto(base + "/sheet/" + id);
  // A campaign sheet only enables rests after receiving its settings.
  await b(p, "☾ Kurze Rast").and(p.locator(":enabled")).waitFor();
  await b(p, "Level Up").click();
  if (id === "solo" || id === "damage") {
    await p.locator(".lu-row").filter({ hasText: "Fighter" }).click();
  }
  await dialog(p).waitFor();
}
async function review(p) {
  await b(dialog(p), "Weiter").click();
  await b(dialog(p), "Weiter").click();
  await b(dialog(p), "Aufsteigen").waitFor();
}
const roll = p => b(dialog(p), "d10 würfeln (einmalig)").click();
const submit = p => b(dialog(p), "Aufsteigen").click();

try {
  const [p, user] = await account();
  const uid = user.localId;
  const path = id => `users/${uid}/characters/${id}`;
  const create = (id, extra = {}) => request(path(id), user, {
    ownerId: uid, name: "Arin", className: "Fighter", level: 1, ruleset: "5e-2014",
    species: "Human", background: "Soldier", abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 10, cha: 10 },
    maxHp: 12, currentHp: 9, tempHp: 0, ac: 12, speed: 30, skillProficiencies: [], savingThrows: ["str", "con"],
    spells: [], equipment: [], features: [], notes: "Keep", ...extra,
  });
  const read = id => request(path(id), user);
  const other = await p.context().newPage();
  other.setDefaultTimeout(10000);
  await create("solo");
  await Promise.all([open(p, "solo"), open(other, "solo")]);
  await Promise.all([review(p), review(other)]);
  await create("solo", { notes: "Another edit", tempHp: 6 });
  await submit(p);
  await dialog(p).waitFor({ state: "hidden" });
  // Wait for the second tab's sheet to advance, not just for the first tab's transaction to finish.
  await other.locator(".sh-line").filter({ hasText: "Human Fighter 2" }).waitFor();
  assert.match(await dialog(other).locator(".lu-title").innerText(), /Stufe 1 → 2/);
  await submit(other);
  await dialog(other).getByRole("alert").filter({ hasText: "geändert" }).waitFor();
  const saved = await read("solo");
  assert.equal(Number(saved.level.integerValue), 2);
  assert.equal(Number(saved.maxHp.integerValue), 20);
  assert.equal(Number(saved.currentHp.integerValue), 17);
  assert.equal(Number(saved.tempHp.integerValue), 6);
  assert.equal(saved.notes.stringValue, "Another edit");
  await other.close();

  await create("damage");
  await open(p, "damage");
  await review(p);
  await create("damage", { currentHp: 3 });
  await submit(p);
  await dialog(p).getByRole("alert").filter({ hasText: "geändert" }).waitFor();
  assert.equal(Number((await read("damage")).currentHp.integerValue), 3);
  assert.equal(Number((await read("damage")).level.integerValue), 1);

  const campaignId = "advance-" + run;
  await request("campaigns/" + campaignId, user, { ownerId: uid, members: [uid], memberNames: {}, name: "Advance",
    level: 2, createdAt: run, settings: { ruleset: "5e-2014", hpMethod: "roll" } });
  // Creation scope may refer to a former campaign or a solo draft. Reopen to check lock reuse.
  for (const [id, rollScope] of [["moved", "campaign:missing-" + run], ["joined", "solo:original"]]) {
    await create(id, { campaignId, rollScope });
    await open(p, id);
    await roll(p);
    await review(p);
    const path = `campaigns/${campaignId}/rolls/${uid}__${id}_hp2`;
    const before = await request(path, user);
    assert.equal(before.campaignId.stringValue, campaignId);
    await open(p, id);
    await roll(p);
    await review(p);
    await submit(p);
    await dialog(p).waitFor({ state: "hidden" });
    assert.equal(Number((await read(id)).maxHp.integerValue), 14 + Number(before.total.integerValue));
    assert.deepEqual(await request(path, user), before);
  }

  await create("wrong", { campaignId });
  await open(p, "wrong");
  await p.evaluate(async ({ uid, campaignId }) => {
    const { lockRoll } = await import("/src/lib/rolls.ts");
    await lockRoll({ kind: "campaign", uid, campaignId }, "wrong_hp2",
      { label: "Old class", characterId: "wrong", sides: 8, count: 1 });
  }, { uid, campaignId });
  await roll(p);
  await dialog(p).getByRole("alert").filter({ hasText: "kein gültiger d10" }).waitFor();
  assert(await b(dialog(p), "Weiter").isDisabled());

  await create("locked", { campaignId });
  await open(p, "locked");
  await roll(p);
  await review(p);
  await p.evaluate(async ({ uid, campaignId }) => {
    const { getRoll, resetRolls } = await import("/src/lib/rolls.ts");
    const record = await getRoll({ kind: "campaign", uid, campaignId }, "locked_hp2");
    await resetRolls(campaignId, uid, [record]);
  }, { uid, campaignId });
  await submit(p);
  await dialog(p).getByRole("alert").filter({ hasText: "kein gültiger d10" }).waitFor();
  assert.equal(Number((await read("locked")).level.integerValue), 1);
  await open(p, "locked");
  await roll(p);
  await review(p);
  const record = await request(`campaigns/${campaignId}/rolls/${uid}__locked_hp2`, user);
  assert.equal(record.reset.booleanValue, false);
  assert.equal(Number(record.sides.integerValue), 10);
  await submit(p);
  await dialog(p).waitFor({ state: "hidden" });
  assert.equal(Number((await read("locked")).maxHp.integerValue), 14 + Number(record.total.integerValue));
  // Change the campaign policy after a valid feat has reached the confirmation step.
  await p.setViewportSize({ width: 390, height: 900 });
  const featsId = "feats-" + run;
  const feats = { ownerId: uid, members: [uid], memberNames: {}, name: "Feat", level: 4, createdAt: run,
    settings: { ruleset: "5e-2014", hpMethod: "average", feats: true } };
  await request("campaigns/" + featsId, user, feats);
  await create("feat", { campaignId: featsId, level: 3, subclass: "Champion" });
  await open(p, "feat");
  await b(dialog(p), "Weiter").click();
  await b(dialog(p), "Feat").click();
  await dialog(p).getByRole("button", { name: /Grappler/ }).click();
  await review(p);
  await request("campaigns/" + featsId, user, { ...feats, settings: { ...feats.settings, feats: false } });
  await dialog(p).getByRole("alert").filter({ hasText: "Feats sind nicht mehr erlaubt" }).waitFor();
  assert(await b(dialog(p), "Aufsteigen").isDisabled());
  await b(dialog(p), "Attribute wählen").click();
  await b(dialog(p), "+2 auf eins").waitFor();
  assert.equal(Number((await read("feat")).level.integerValue), 3);
  assert.deepEqual(errors, []);
  console.log("PASS: signed-in stale review, independent edits, damage, transferred HP lock reuse, mismatch, reset and valid roll.");
} finally {
  await browser.close();
}
