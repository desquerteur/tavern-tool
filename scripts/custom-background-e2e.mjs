import { keepStartingClass } from "./advance-starter.mjs";
// Signed-in custom background creation, editing and DM approval (demo-tavern emulators only).
import { completeEquipment } from "./builder-equipment.mjs";
// Requires the isolated demo-tavern emulators (auth 9099, firestore 8089) and Vite on 8080 with VITE_USE_EMULATOR=1.
// Never point it at production. Usage: node scripts/custom-background-e2e.mjs <screenshot-dir>
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const base = "http://127.0.0.1:8080";
const store = "http://127.0.0.1:8089/v1/projects/demo-tavern/databases/(default)/documents";
const out = process.argv[2] ?? "shots-background";
mkdirSync(out, { recursive: true });
assert.match(await (await fetch(base + "/src/lib/firebase.ts")).text(), /VITE_USE_EMULATOR["']?\s*:\s*["']1/);
const run = Date.now();
const password = "LocalOnly-E2E!";
const b = (p, name) => p.getByRole("button", { name, exact: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const field = v => typeof v === "number" ? (Number.isInteger(v) ? { integerValue: v } : { doubleValue: v }) : typeof v === "boolean" ? { booleanValue: v } : typeof v === "string" ? { stringValue: v }
  : Array.isArray(v) ? { arrayValue: { values: v.map(field) } } : { mapValue: { fields: fields(v) } };
const fields = v => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, field(x)]));
const plain = f => "stringValue" in f ? f.stringValue : "integerValue" in f ? Number(f.integerValue) : "doubleValue" in f ? f.doubleValue : "booleanValue" in f ? f.booleanValue
  : "arrayValue" in f ? (f.arrayValue.values ?? []).map(plain) : "mapValue" in f ? Object.fromEntries(Object.entries(f.mapValue.fields ?? {}).map(([k, x]) => [k, plain(x)])) : null;
async function request(path, a, data) {
  const r = await fetch(store + "/" + path, { method: data ? "PATCH" : "GET",
    headers: { Authorization: "Bearer " + a.idToken, "Content-Type": "application/json" }, body: data ? JSON.stringify({ fields: fields(data) }) : undefined });
  assert.equal(r.status, 200, `${path}: ${r.status === 200 ? "" : await r.text()}`);
  return plain({ mapValue: { fields: (await r.json()).fields } });
}
async function persisted(path, a, check) {
  for (let i = 0; i < 40; i++) { const d = await request(path, a); if (check(d)) return d; await sleep(150); }
  assert.fail("Persisted state did not match: " + path);
}
async function signUp(kind) {
  const r = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: `background-${kind}-${run}@example.test`, password, returnSecureToken: true }) });
  assert.equal(r.status, 200);
  return r.json();
}
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio"] });
async function page(kind, width) {
  const p = await browser.newPage({ viewport: { width, height: width <= 390 ? 844 : 900 }, deviceScaleFactor: width <= 390 ? 2 : 1, isMobile: width <= 390, hasTouch: width <= 390 });
  p.setDefaultTimeout(12000);
  await p.context().route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  await p.addInitScript(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
  p.errors = [];
  p.on("pageerror", e => { p.errors.push(String(e)); console.error("pageerror", e); });
  p.on("dialog", d => d.accept());
  await p.goto(base + "/login?next=/characters");
  await p.locator("input[type=email]").fill(`background-${kind}-${run}@example.test`);
  await p.locator("input[type=password]").fill(password);
  await p.locator("button[type=submit]").click();
  await p.waitForURL(url => url.pathname === "/characters");
  return p;
}
async function shot(p, name, full = true) {
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, name + ": horizontal overflow");
  await p.screenshot({ path: `${out}/${name}.png`, fullPage: full });
}
const pick = async (p, label, action) => {
  await p.locator(".bld-choice-head").filter({ has: p.getByText(label, { exact: true }) }).click();
  await b(p, action).click();
};
const next = p => b(p, "Weiter →").click();
const step = (p, label) => p.locator(".bld-step").filter({ hasText: label }).click();
const path = (a, id) => `users/${a.localId}/characters/${id}`;
const dm = await signUp("dm");
const player = await signUp("player");
const cid = "background-" + run;
const campaign = { ownerId: dm.localId, members: [dm.localId, player.localId], memberNames: {}, name: cid,
  level: 1, createdAt: run, settings: { ruleset: "5e-2014", freeEdit: false, allowHomebrew: false } };
let current;
try {
  await request("campaigns/" + cid, dm, campaign);
  for (const width of [390, 1440]) {
    const mobile = width === 390;
    const p = current = await page("player", width);
    await p.goto(base + (mobile ? "/builder?level=3" : "/builder?campaign=" + cid));
    if (mobile) {
      await p.getByRole("button", { name: /Regeln 2014/ }).click();
      await next(p);
    }
    await pick(p, "Fighter", "Klasse wählen");
    await p.getByLabel("Fighting Style", { exact: true }).selectOption("Defense");
    if (mobile) await b(p, "Champion").click();
    for (const skill of ["Athletics", "Survival"]) await b(p, skill).click();
    await next(p);
    await pick(p, mobile ? "High Elf" : "Half-Elf", "Volk wählen");
    if (mobile) await p.getByLabel("Magier-Zaubertrick", { exact: true }).selectOption("Fire Bolt");
    if (!mobile) {
      await p.getByLabel("Spezies-Skill 1").selectOption("Nature");
      await p.getByLabel("Spezies-Skill 2").selectOption("Perception");
    }
    await next(p);
    if (!mobile) {
      await b(p, "Strength").first().click();
      await b(p, "Wisdom").first().click();
    }
    await next(p);
    await pick(p, "Eigener Hintergrund", "Hintergrund wählen");
    assert(await b(p, "Weiter →").isDisabled());
    await p.getByLabel("Name des Hintergrunds").fill("Sternendeuter");
    for (const skill of ["Athletics", "Perception"]) assert(await b(p, skill).isDisabled());
    for (const skill of ["Arcana", "History"]) await b(p, skill).click();
    await p.getByLabel("Kenntnis 1").selectOption("Giant");
    if (mobile) {
      await p.getByLabel("Art 2").selectOption("tool");
      await p.getByLabel("Kenntnis 2").fill("Lute");
      await p.getByLabel("Merkmal", { exact: false }).selectOption("gm");
      await p.getByLabel("Beschreibung des Merkmals").fill("Zugang zur Sternwarte");
      await p.getByLabel("Meine Spielleitung").check();
    } else {
      assert.equal(await p.getByLabel("Art 2").count(), 0);
      await p.getByLabel("Kenntnis 2").selectOption("Goblin");
    }
    for (const [label, value] of Object.entries({ "Charakterzug 1": "Still", "Charakterzug 2": "Neugierig",
      Ideal: "Wahrheit", Bindung: "Mein Orden", Schwäche: "Ungeduld" })) await p.getByLabel(label).fill(value);
    await shot(p, width + "-builder");
    await next(p);
    await completeEquipment(p);
    assert.match(await p.getByTestId("equipment-result").innerText(), /15 GP/);
    if (!mobile) {
      await p.getByTestId("class-equipment").locator(".bld-pack").filter({ hasText: "Startgold" }).click();
      await p.getByText("Mit Startgold entfällt laut SRD 5.1").waitFor();
      assert.equal(await p.getByTestId("background-equipment").count(), 0);
    }
    await next(p);
    await p.locator("#bld-name").fill("Sirius");
    await b(p, "Speichern").click();
    await p.waitForURL("**/sheet/*");
    const id = new URL(p.url()).pathname.split("/").at(-1);
    const target = path(player, id);
    const saved = await request(target, player);
    assert(saved.features.includes("Defense (Fighting Style)"));
    assert.deepEqual(saved.backgroundSkills, ["Arcana", "History"]);
    assert.deepEqual(saved.skillProficiencies, ["Arcana", "History", "Athletics", "Survival", ...(mobile ? [] : ["Nature"]), "Perception"]);
    const differences = await p.evaluate(async sheet => {
      const { checkCharacter } = await import("/src/lib/campaigns.ts");
      const check = allowedBackgrounds => checkCharacter(sheet,
        { ruleset: "5e-2014", allowHomebrew: false, allowedBackgrounds }, 1,
        { species: [sheet.species], backgrounds: ["Acolyte"] });
      return { standard: check([]), restricted: check([sheet.background]) };
    }, saved);
    assert.equal(differences.standard.some(line => line.includes("Homebrew aus")), mobile);
    assert(differences.restricted.some(line => line.includes("ist nicht erlaubt")));
    const expectedGold = mobile ? 15 : await p.evaluate(async () =>
      (await import("/src/rules/2014/index.ts")).rules2014.startingGold("Fighter").fixed);
    assert.equal(saved.coins.gp, expectedGold);
    if (!mobile) assert.equal(saved.items?.length ?? 0, 0);
    await p.goto(base + "/sheet/" + id + "?tab=background");
    await p.getByText(mobile ? "Zugang zur Sternwarte" : "Shelter of the Faithful", { exact: true }).waitFor();
    await shot(p, width + "-sheet");
    let beforeEdit = saved;
    if (mobile) {
      // Advance the actual character, then emulate damage and an AC adjustment.
      await b(p, "Level Up").click();
      await keepStartingClass(p);
      const wizard = p.getByRole("dialog", { name: "Stufenaufstieg" });
      await b(wizard, "Weiter").click();
      await wizard.locator(".lu-ab").filter({ hasText: "Constitution" }).click();
      await b(wizard, "Weiter").click();
      await b(wizard, "Weiter").click();
      await b(wizard, "Aufsteigen").click();
      const advanced = await persisted(target, player, x => x.level === 4);
      assert.equal(advanced.abilities.con, saved.abilities.con + 2);
      await p.evaluate(async ({ uid, id, fields, advanced }) => {
        const { updateCharacterFields } = await import("/src/lib/characters.ts");
        await updateCharacterFields(uid, id, fields, advanced);
      }, { uid: player.localId, id, advanced, fields: {
        ac: advanced.ac + 1, currentHp: advanced.currentHp - 5,
      } });
      beforeEdit = await persisted(target, player, x => x.ac === advanced.ac + 1 && x.currentHp === advanced.currentHp - 5);
      assert(beforeEdit.features.includes("Defense (Fighting Style)"));
    }
    const assertPreserved = sheet => {
      for (const k of ["abilities", "abilityBase", "abilityBonus", "abilitySlots", "features", "level", "ac", "maxHp",
        "currentHp", "tempHp", "coins", "items"]) assert.deepEqual(sheet[k], beforeEdit[k], k);
    };
    await p.goto(base + "/builder/" + id);
    await step(p, "Hintergrund");
    assert.equal(await p.getByLabel("Kenntnis 2").inputValue(), mobile ? "Lute" : "Goblin");
    if (mobile) await p.getByLabel("Name des Hintergrunds").fill("Sternforscher");
    await p.getByLabel("Ideal").fill("Frieden");
    await step(p, "Fertig");
    await b(p, "Speichern").click();
    await p.waitForURL("**/sheet/*");
    if (!mobile) {
      const queued = await persisted(target, player, x => x.pendingEdit?.changes.customBackground?.ideal === "Frieden");
      assert.equal(queued.customBackground.ideal, "Wahrheit");
      const review = current = await page("dm", width);
      await review.goto(base + "/sheet/" + player.localId + "/" + id);
      await b(review, "Freigeben").click();
      await persisted(target, player, x => !x.pendingEdit && x.customBackground.ideal === "Frieden");
      assert.deepEqual(review.errors, []);
      await review.close();
      current = p;
    }
    const edited = await persisted(target, player, x => x.customBackground.ideal === "Frieden");
    assertPreserved(edited);
    if (mobile) assert.equal(edited.background, "Sternforscher");
    assert.deepEqual(edited.skillProficiencies, saved.skillProficiencies);
    if (mobile) {
      await p.goto(base + "/builder/" + id);
      await step(p, "Hintergrund");
      await b(p, "Ändern").click();
      await pick(p, "Acolyte", "Hintergrund wählen");
      await step(p, "Fertig");
      await b(p, "Speichern").click();
      const reset = await persisted(target, player, x => x.background === "Acolyte");
      assertPreserved(reset);
      assert.equal(reset.customBackground, undefined);
      assert.equal(reset.backgroundSkills, undefined);
      assert.deepEqual(reset.skillProficiencies, ["Insight", "Religion", "Athletics", "Survival", "Perception"]);
      await p.goto(base + "/builder");
      await p.getByRole("button", { name: /Regeln 2024/ }).click();
    } else {
      const restricted = cid + "-limited";
      await request("campaigns/" + restricted, dm, { ...campaign, settings: { ...campaign.settings, allowedBackgrounds: ["Acolyte"] } });
      await p.goto(base + "/builder?campaign=" + restricted);
    }
    await step(p, "Hintergrund");
    await p.getByText("Acolyte", { exact: true }).first().waitFor();
    assert.equal(await p.getByText("Eigener Hintergrund", { exact: true }).count(), 0);
    assert.deepEqual(p.errors, []);
    console.log("PASS", width, mobile ? "GM picks, Acolyte kit, edit, cleanup, 2024 exclusion" : "Half-Elf, gold, rehydrate, DM approval, allowlist");
    await p.close();
  }
} catch (e) {
  if (current && !current.isClosed()) console.error(current.url(), await current.locator("body").innerText());
  throw e;
} finally {
  await browser.close();
}
