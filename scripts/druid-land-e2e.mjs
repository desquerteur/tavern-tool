import { chooseElf } from "./builder-elf.mjs";
import { keepStartingClass } from "./advance-starter.mjs";
// Requires the isolated demo-tavern auth + Firestore emulators and Vite with VITE_USE_EMULATOR=1.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { completeEquipment } from "./builder-equipment.mjs";

const base = "http://127.0.0.1:8080";
const store = "http://127.0.0.1:8089/v1/projects/demo-tavern/databases/(default)/documents";
const out = process.argv[2] ?? "shots-druid-land";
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
  p.setDefaultTimeout(30000);
  await p.context().route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  p.on("pageerror", e => console.error("pageerror", e));
  const email = `land-${kind}-${run}@example.test`;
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
function druid(a, name, extra = {}) {
  return {
    ownerId: a.localId, name, className: "Druid", subclass: "Circle of the Land", level: 3,
    species: "Elf", background: "Acolyte", abilities: { str: 10, dex: 12, con: 12, int: 10, wis: 14, cha: 10 },
    maxHp: 24, currentHp: 12, tempHp: 0, ac: 11, speed: 30, skillProficiencies: [], savingThrows: ["int", "wis"],
    spells: ["Guidance", "Mending", "Produce Flame", "Healing Word", "Entangle", "Goodberry", "Speak with Animals", "Barkskin"],
    equipment: ["Quarterstaff"], features: [], notes: "Keep these notes", coins: { gp: 17, cp: 0, sp: 0, ep: 0, pp: 0 },
    ...extra,
  };
}
async function shot(p, name) {
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  await p.screenshot({ timeout: 60000, path: `${out}/${name}.png`, fullPage: true });
}
const row = (p, spell) => p.locator(".sh-spell").filter({ has: p.locator(".sh-spell-name").filter({ hasText: new RegExp("^" + spell) }) });
const chooseTerrain = async (p, button, label, terrain, screenshot) => {
  await b(p, button).click();
  const dialog = p.getByRole("dialog");
  await dialog.getByLabel(label).selectOption(terrain);
  if (screenshot) await shot(p, screenshot);
  await b(dialog, button === "☀ Lange Rast" ? "Lange Rast abschließen" : "Auswahl speichern").click();
  await dialog.waitFor({ state: "hidden" });
};

async function build(p, a, edition, terrain) {
  const name = `New ${edition} Druid`;
  await p.goto(base + "/builder?level=3");
  const next = () => b(p, "Weiter →").click();
  const pick = async (label, action) => {
    await p.locator(".bld-choice-head").filter({ has: p.getByText(label, { exact: true }) }).click();
    await b(p, action).click();
  };
  await p.getByRole("button", { name: new RegExp("Regeln " + edition) }).click();
  await next();
  await pick("Druid", "Klasse wählen");
  for (const skill of ["Animal Handling", "Nature"]) await b(p, skill).click();
  await b(p, "Circle of the Land").click();
  assert(await b(p, "Weiter →").isDisabled());
  await p.getByLabel(edition === 2014 ? "Heimatgelände" : "Landtyp").selectOption(terrain);
  if (edition === 2014) await p.getByLabel("Bonus-Cantrip (Circle of the Land)").selectOption("Produce Flame");
  if (edition === 2024) {
    assert(await b(p, "Weiter →").isDisabled(), "Primal Order required after choosing the terrain");
    await p.getByRole("radio", { name: "Magician", exact: true }).check();
    await p.locator('section[aria-label="Primal Order"]').screenshot({ timeout: 60000, path: `${out}/2024-magician.png` });
  } else {
    assert.equal(await p.getByRole("region", { name: "Primal Order" }).count(), 0);
  }
  await next();
  await pick(edition === 2014 ? "Hill Dwarf" : "Elf", "Spezies wählen");
  if (edition === 2024) await chooseElf(p);
  await next();
  await p.getByRole("tab", { name: "Point Buy" }).click();
  await next();
  await pick("Acolyte", "Hintergrund wählen");
  if (edition === 2024) {
    await p.getByLabel("Zauberattribut").selectOption("wis");
    await p.getByLabel("Erster Cantrip").selectOption("Sacred Flame");
    await p.getByLabel("Zweiter Cantrip").selectOption("Thaumaturgy");
    await p.getByLabel("Zauber Grad 1").selectOption("Shield of Faith");
    await b(p.locator(".bld-bonus-row").nth(0), "Intelligence").click();
    await b(p.locator(".bld-bonus-row").nth(1), "Wisdom").click();
  }
  await next();
  await completeEquipment(p);
  await next();
  const grant = edition === 2014 ? "Produce Flame" : "Fire Bolt";
  assert.equal(await p.locator(".bld-spell-main").filter({ has: p.getByText(grant, { exact: true }) }).count(), 0);
  const unselected = p.locator(".bld-spell:not(.on) .bld-spell-main:enabled");
  for (let i = 0; i < 10 && await unselected.count(); i++) await unselected.first().click();
  const cantrips = await p.locator(".bld-spell.on .bld-spell-text strong").allTextContents();
  if (edition === 2024) {
    assert.equal(cantrips.length, 3, "Magician adds one ordinary Druid cantrip");
    assert.equal(await unselected.count(), 0, "no fourth ordinary pick");
  }
  await p.locator(".bld-spell-tab").last().click();
  for (let i = 0; i < 20 && await unselected.count(); i++) await unselected.first().click();
  await shot(p, `${edition}-builder`);
  await next();
  await p.locator("#bld-name").fill(name);
  await b(p, "Speichern").click();
  await p.waitForURL("**/sheet/*");
  const id = p.url().split("/").at(-1);
  const data = await request(`users/${a.localId}/characters/${id}`, a);
  assert.equal(data.landTerrain.stringValue, terrain);
  if (edition === 2014) assert.equal(data.landBonusCantrip.stringValue, grant);
  assert(!data.spells.arrayValue.values.some(n => n.stringValue === grant));
  if (edition === 2024) {
    assert(data.features.arrayValue.values.some(n => n.stringValue === "Primal Order: Magician"));
    for (const spell of cantrips) assert(data.spells.arrayValue.values.some(n => n.stringValue === spell));
    await p.reload();
    await p.getByRole("heading", { name, exact: true }).waitFor();
    // Empty point buy + Acolyte gives INT 10, WIS 9. The minimum +1 stacks
    // with Nature proficiency, but must not spill over to Religion.
    for (const [skill, expected] of [["Arcana", "+1"], ["Nature", "+3"], ["Religion", "+2"]]) {
      const row = p.locator(".sh-row").filter({ has: p.getByText(skill, { exact: true }) });
      assert.equal(await row.locator(".sh-row-val").textContent(), expected, skill);
    }
    console.log("PASS Primal Order: Magician quota, saved cantrips and minimum skill bonus after reload");
  }
}

try {
  const [mobile, player] = await account("player", 390);
  const [desk, dm] = await account("dm", 1440);
  const doc = id => `users/${player.localId}/characters/${id}-${run}`;
  const open = async (p, id, name) => {
    await p.goto(base + "/sheet/" + id + "-" + run + "?tab=spells");
    await p.getByRole("heading", { name, exact: true }).waitFor();
  };
  const cid = "land-" + run;
  const block = "campaigns/" + cid;
  await request(block, dm, { ownerId: dm.localId, members: [dm.localId], memberNames: {}, name: "Rest Test",
    level: 6, createdAt: run, settings: { rest: { variant: "standard", playersMayRest: false } } });
  await request(block, dm, { ownerId: dm.localId, members: [dm.localId, player.localId], memberNames: {}, name: "Rest Test",
    level: 6, createdAt: run, characterRefs: [{ uid: player.localId, characterId: "group-" + run, name: "Group Druid", className: "Druid", level: 6 }],
    settings: { rest: { variant: "standard", playersMayRest: false } } });

  await request(doc("legacy"), player, druid(player, "Old Coast Druid", { ruleset: "5e-2014", slotsUsed: { 1: 1 } }));
  await open(mobile, "legacy", "Old Coast Druid");
  await chooseTerrain(mobile, "Gelände wählen", "Heimatgelände", "Coast", "2014-repair-mobile");
  await b(mobile, "Bonus-Cantrip wählen").click();
  const bonusDialog = mobile.getByRole("dialog");
  await bonusDialog.getByLabel("Bonus-Cantrip (Circle of the Land)").selectOption("Produce Flame");
  await b(bonusDialog, "Auswahl speichern").click();
  await bonusDialog.waitFor({state: "hidden"});
  await mobile.reload();
  await row(mobile, "Mirror Image").waitFor();
  assert.equal(await row(mobile, "Produce Flame").count(), 1);
  await mobile.getByText("Cantrips 2/2", { exact: false }).waitFor();
  await b(row(mobile, "Mirror Image"), "Cast").click();
  const old = await persisted(doc("legacy"), player, c => c.slotsUsed?.mapValue?.fields?.["2"]?.integerValue === "1");
  assert.equal(old.landTerrain.stringValue, "Coast");
  assert.equal(old.landBonusCantrip.stringValue, "Produce Flame");
  const short = p => p.getByRole("dialog", { name: "Kurze Rast", exact: true });
  const used = (c, key) => Number(c.usesUsed?.mapValue?.fields?.[key]?.integerValue ?? 0);
  const spent = (c, key) => Number(c.slotsUsed?.mapValue?.fields?.[key]?.integerValue ?? 0);
  await b(mobile, "☾ Kurze Rast").click();
  await short(mobile).getByLabel(/Grad 1 /).selectOption("1");
  await short(mobile).getByLabel(/Grad 2 /).selectOption("1");
  assert(await b(short(mobile), "Rast beenden").isDisabled());
  await short(mobile).getByLabel(/Grad 1 /).selectOption("0");
  await shot(mobile, "2014-slot-recovery-mobile");
  await b(short(mobile), "Rast beenden").click();
  await short(mobile).waitFor({ state: "hidden" });
  await persisted(doc("legacy"), player, c => used(c, "lr:circle-slots") === 1 && spent(c, "2") === 0 && spent(c, "1") === 1);
  await b(mobile, "☾ Kurze Rast").click();
  await short(mobile).getByText("Verbraucht bis zur nächsten langen Rast.").waitFor();
  await b(short(mobile), "Rast beenden").click();
  await persisted(doc("legacy"), player, c => used(c, "lr:circle-slots") === 1);
  await b(mobile, "☀ Lange Rast").click();
  await b(mobile.locator("dialog.tt-confirm"), "Lange Rast").click();
  await persisted(doc("legacy"), player, c => used(c, "lr:circle-slots") === 0 && spent(c, "1") === 0);
  assert.equal(old.notes.stringValue, "Keep these notes");
  assert.equal(old.coins.mapValue.fields.gp.integerValue, "17");
  await shot(mobile, "2014-spells-mobile");

  await request(doc("group"), player, druid(player, "Group Druid", {
    campaignId: cid, ruleset: "5e-2024", level: 6, slotsUsed: { 2: 1 }, landTerrain: "Arid",
    spells: ["Guidance", "Mending", "Produce Flame", "Healing Word", "Fog Cloud", "Entangle"],
  }));
  await open(mobile, "group", "Group Druid");
  await row(mobile, "Fire Bolt").waitFor();
  assert(await b(mobile, "☀ Lange Rast").isDisabled());
  assert(await b(mobile, "☾ Kurze Rast").isDisabled());
  await desk.goto(base + "/campaigns/" + cid);
  await b(desk, "Long Rest").click();
  await b(desk.locator("dialog.tt-confirm"), "Long Rest").click();
  await desk.getByText("Long Rest für die Gruppe ausgeführt").waitFor();
  const firstGrant = await persisted(doc("group"), player, c => c.landRestCampaign?.stringValue === cid && !c.slotsUsed?.mapValue?.fields?.["2"]);
  await b(mobile, "Landtyp nach Rast wählen").click();
  const stale = mobile.getByRole("dialog");
  await stale.getByLabel("Landtyp").selectOption("Tropical");
  await b(desk, "Long Rest").click();
  await b(desk.locator("dialog.tt-confirm"), "Long Rest").click();
  const secondGrant = await persisted(doc("group"), player, c => c.landRestAt?.timestampValue
    && c.landRestAt.timestampValue !== firstGrant.landRestAt.timestampValue);
  await b(stale, "Auswahl speichern").click();
  await stale.getByText(/nicht mehr aktuell/).waitFor();
  const unconsumed = await request(doc("group"), player);
  assert.equal(unconsumed.landRestAt.timestampValue, secondGrant.landRestAt.timestampValue);
  assert.equal(unconsumed.landRestCampaign.stringValue, cid);
  assert.equal(unconsumed.landTerrain.stringValue, "Arid");
  await b(stale, "Schließen").click();
  await chooseTerrain(mobile, "Landtyp nach Rast wählen", "Landtyp", "Polar", "2024-dm-choice-mobile");
  await mobile.reload();
  await row(mobile, "Ray of Frost").waitFor();
  assert.equal(await row(mobile, "Fire Bolt").count(), 0);
  assert.equal(await row(mobile, "Fog Cloud").count(), 1);
  assert(await b(mobile, "☀ Lange Rast").isDisabled());
  assert(await b(mobile, "☾ Kurze Rast").isDisabled());
  assert.equal(await b(mobile, "Landtyp nach Rast wählen").count(), 0);
  await b(row(mobile, "Ray of Frost"), "Wirken").click();
  await persisted(doc("group"), player, c => c.spellCasts?.mapValue?.fields?.["Ray of Frost"]?.integerValue === "1");
  await b(row(mobile, "Sleet Storm"), "Cast").click();
  await mobile.getByRole("button", { name: /Natural Recovery/ }).click();
  const group = await persisted(doc("group"), player, c => c.usesUsed?.mapValue?.fields?.["lr:circle-spell"]?.integerValue === "1");
  assert.equal(group.landTerrain.stringValue, "Polar");
  assert(!group.slotsUsed.mapValue.fields?.["3"], "Natural Recovery must not spend a normal slot");
  await shot(mobile, "2024-group-persisted-mobile");

  await request(`users/${dm.localId}/characters/solo-${run}`, dm, druid(dm, "Solo Druid", { level: 6, landTerrain: "Arid", slotsUsed: { 3: 1 },
    spells: ["Guidance", "Mending", "Produce Flame", "Healing Word", "Fog Cloud", "Entangle"] }));
  const solo = `users/${dm.localId}/characters/solo-${run}`;
  await open(desk, "solo", "Solo Druid");
  await row(desk, "Fireball").waitFor();
  await chooseTerrain(desk, "☀ Lange Rast", "Landtyp", "Tropical", "2024-self-rest-desktop");
  await desk.reload();
  await row(desk, "Acid Splash").waitFor();
  assert.equal(await row(desk, "Fireball").count(), 0);
  const revised = await request(solo, dm);
  assert.equal(revised.landTerrain.stringValue, "Tropical");
  assert(!revised.slotsUsed.mapValue.fields?.["3"]);
  assert(revised.landRestAt.timestampValue);
  assert.equal(revised.notes.stringValue, "Keep these notes");
  await b(row(desk, "Stinking Cloud"), "Cast").click();
  await desk.getByRole("button", { name: /Natural Recovery/ }).click();
  await persisted(solo, dm, c => used(c, "lr:circle-spell") === 1);
  await request(solo + "?updateMask.fieldPaths=slotsUsed", dm, { slotsUsed: { 1: 2, 2: 1 } });
  await b(desk, "☾ Kurze Rast").click();
  await short(desk).getByLabel(/Grad 1 /).selectOption("1");
  await short(desk).getByLabel(/Grad 2 /).selectOption("1");
  await shot(desk, "2024-slot-recovery-desktop");
  // A concurrent edit can make a previously legal choice invalid; do not partially recover.
  await request(solo + "?updateMask.fieldPaths=slotsUsed", dm, { slotsUsed: { 1: 2 } });
  // The live sheet now rejects the stale selection before submission.
  await short(desk).getByRole("alert").waitFor();
  assert(await b(short(desk), "Rast beenden").isDisabled());
  await persisted(solo, dm, c => used(c, "lr:circle-slots") === 0 && spent(c, "1") === 2);
  await b(short(desk), "Slot-Auswahl zurücksetzen").click();
  assert.equal(await short(desk).getByLabel(/Grad 1 /).inputValue(), "0");
  await short(desk).getByLabel(/Grad 1 /).selectOption("2");
  await b(short(desk), "Rast beenden").click();
  await short(desk).waitFor({ state: "hidden" });
  await persisted(solo, dm, c => used(c, "lr:circle-spell") === 1 && used(c, "lr:circle-slots") === 1 && spent(c, "1") === 0);
  await desk.reload();
  await desk.getByText(/Natural Recovery: verbraucht/).waitFor();
  await chooseTerrain(desk, "☀ Lange Rast", "Landtyp", "Temperate");
  await desk.getByText(/Natural Recovery: 1× ohne Slot/).waitFor();
  await persisted(solo, dm, c => used(c, "lr:circle-slots") === 0 && used(c, "lr:circle-spell") === 0);
  await shot(desk, "2024-spells-desktop");
  await chooseTerrain(desk, "☀ Lange Rast", "Landtyp", "Polar");
  await b(desk, "Zauber verwalten").click();
  const picker = desk.getByRole("dialog", { name: "Zauber verwalten" });
  const overlap = picker.getByRole("checkbox", { name: /Fog Cloud/ });
  assert(await overlap.isChecked());
  await overlap.click();
  await persisted(solo, dm, c => !c.spells.arrayValue.values.some(v => v.stringValue === "Fog Cloud"));
  await picker.getByRole("checkbox", { name: /Fog Cloud/ }).waitFor({ state: "hidden" });
  await b(picker, "Schließen").click();
  await row(desk, "Fog Cloud").waitFor();
  await chooseTerrain(desk, "☀ Lange Rast", "Landtyp", "Temperate");
  await row(desk, "Fog Cloud").waitFor({ state: "hidden" });

  // Existing 2014 Druid advancing into the terrain choice, rather than repairing
  // a pre-populated level afterwards.
  await request(doc("advance"), player, druid(player, "Druid Advancement", {
    ruleset: "5e-2014", level: 2, landBonusCantrip: "Produce Flame", spells: ["Guidance", "Mending", "Healing Word", "Entangle", "Goodberry", "Speak with Animals"],
  }));
  await open(mobile, "advance", "Druid Advancement");
  await b(mobile, "Level Up").click();
  await keepStartingClass(mobile);
  const advance = mobile.getByRole("dialog", { name: "Stufenaufstieg" });
  await b(advance, "Weiter").click();
  await advance.getByLabel("Heimatgelände").selectOption("Forest");
  await shot(mobile, "2014-level-up-mobile");
  await b(advance, "Weiter").click();
  await advance.locator(".bld-spell-main").filter({ has: mobile.getByText("Moonbeam", { exact: true }) }).click();
  await b(advance, "Weiter").click();
  await b(advance, "Aufsteigen").click();
  await advance.waitFor({ state: "hidden" });
  const advanced = await persisted(doc("advance"), player, c => c.level?.integerValue === "3" && c.landTerrain?.stringValue === "Forest");
  assert.equal(advanced.notes.stringValue, "Keep these notes");
  await mobile.reload();
  await row(mobile, "Spider Climb").waitFor();
  await row(mobile, "Moonbeam").waitFor();

  // Existing 2014 characters can choose the previously missing subclass and its bonus together.
  await request(doc("late"), player, druid(player, "Late Druid", {
    ruleset: "5e-2014", subclass: "", level: 2, spells: ["Guidance", "Mending", "Healing Word"],
  }));
  await open(mobile, "late", "Late Druid");
  await b(mobile, "Unterklasse wählen").click();
  const late = mobile.getByRole("dialog", { name: "Stufenaufstieg" });
  await late.locator(".bld-choice-head").filter({ has: mobile.getByText("Circle of the Land", { exact: true }) }).click();
  await b(late, "Circle of the Land wählen").click();
  await b(late, "Weiter").click();
  await late.getByLabel("Bonus-Cantrip (Circle of the Land)").selectOption("Produce Flame");
  await b(late, "Weiter").click();
  await b(late, "Übernehmen").click();
  await late.waitFor({ state: "hidden" });
  await row(mobile, "Produce Flame").waitFor();
  const lateData = await request(doc("late"), player);
  assert.equal(lateData.subclass.stringValue, "Circle of the Land");
  assert.equal(lateData.landBonusCantrip.stringValue, "Produce Flame");
  assert(!lateData.landTerrain);

  // Under DM-only rest settings, only the DM can complete an individual short rest.
  await request(doc("group") + "?updateMask.fieldPaths=slotsUsed", player, { slotsUsed: { 3: 1 } });
  await desk.goto(base + "/sheet/" + player.localId + "/group-" + run);
  await b(desk, "☾ Kurze Rast").click();
  await short(desk).getByLabel(/Grad 3 /).selectOption("1");
  await b(short(desk), "Rast beenden").click();
  await short(desk).waitFor({ state: "hidden" });
  await persisted(doc("group"), player, c => used(c, "lr:circle-slots") === 1 && spent(c, "3") === 0);
  await desk.goto(base + "/campaigns/" + cid);
  await b(desk, "Short Rest").click();
  await b(desk.locator("dialog.tt-confirm"), "Short Rest").click();
  await desk.getByText("Short Rest für die Gruppe ausgeführt").waitFor();
  await persisted(doc("group"), player, c => used(c, "lr:circle-slots") === 1);

  // Simulate an existing pending change (including older requests that never had
  // a terrain key). The signed-in DM applies it through the sheet UI.
  await desk.goto(base + "/campaigns/" + cid);
  await b(desk, "Long Rest").click();
  await b(desk.locator("dialog.tt-confirm"), "Long Rest").click();
  await persisted(doc("group"), player, c => c.landRestCampaign?.stringValue === cid
    && used(c, "lr:circle-slots") === 0 && used(c, "lr:circle-spell") === 0);
  await request(doc("group") + "?updateMask.fieldPaths=pendingEdit", player, { pendingEdit: {
    changes: { className: "Rogue", subclass: "" }, by: player.localId, byName: "QA Player", at: run,
  } });
  await desk.goto(base + "/sheet/" + player.localId + "/group-" + run);
  await b(desk, "Freigeben").click();
  const rebuilt = await persisted(doc("group"), player, c => c.className?.stringValue === "Rogue");
  assert(!rebuilt.landTerrain && !rebuilt.landRestCampaign && !rebuilt.pendingEdit);
  assert.equal(rebuilt.coins.mapValue.fields.gp.integerValue, "17");
  assert.equal(rebuilt.ruleset.stringValue, "5e-2024");

  await build(mobile, player, 2014, "Mountain");
  await build(desk, dm, 2024, "Arid");
  console.log("PASS: persisted legacy terrain/bonus and normal slot, DM release and stale dialog rejection, revised cantrip and free cast, transactional slot recovery in both editions, solo rest and refresh, overlapping spell removal, guided advancement, late subclass, and builders for both editions.");
} finally {
  await browser.close();
}
