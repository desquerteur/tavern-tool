import { keepStartingClass } from "./advance-starter.mjs";
// Signed-in regression against demo-tavern only. Requires Vite at 8080 with VITE_USE_EMULATOR=1.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const base = "http://127.0.0.1:8080";
const store = "http://127.0.0.1:8089/v1/projects/demo-tavern/databases/(default)/documents";
const out = process.argv[2] ?? "../shots/bard-secrets";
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
const strings = v => v?.arrayValue?.values?.map(n => n.stringValue) ?? [];
async function request(path, a, data) {
  const r = await fetch(store + "/" + path, { method: data ? "PATCH" : "GET",
    headers: { Authorization: "Bearer " + a.idToken, "Content-Type": "application/json" },
    body: data ? JSON.stringify({ fields: fields(data) }) : undefined });
  assert.equal(r.status, 200, r.status === 200 ? path : await r.text());
  return (await r.json()).fields;
}
async function account(kind, width) {
  const p = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 }, serviceWorkers: "block", isMobile: width <= 390, hasTouch: width <= 390 });
  p.setDefaultTimeout(30000);
  await p.context().route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  p.on("dialog", dialog => dialog.accept());
  p.on("pageerror", e => errors.push(e.message));
  const email = `secrets-${kind}-${run}@example.test`;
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
  await p.getByRole("heading", { name: "Meine Charaktere" }).waitFor();
  return [p, a];
}
const errors = [];
const lore = ["Guidance", "Magic Missile"];
const skills = ["History", "Performance", "Persuasion", "Insight"];
const cantrips = ["Vicious Mockery", "Mage Hand", "Minor Illusion"];
const known = [
  "Bane", "Charm Person", "Cure Wounds", "Detect Magic", "Healing Word", "Heroism",
  "Hold Person", "Invisibility", "Dispel Magic", "Hypnotic Pattern", "Dimension Door", "Polymorph",
];

async function shot(p, label, anchor) {
  await anchor.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  assert(await anchor.evaluate(el => el.scrollWidth <= el.clientWidth + 1), label + ": panel overflow");
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), label + ": page overflow");
  await p.screenshot({ path: out + "/" + p.viewportSize().width + "-" + label + ".png" });
}

async function advance(edition) {
  const legacy = edition === 2014;
  const [p, user] = await account(edition, legacy ? 390 : 1440);
  const id = "bard-" + edition;
  const path = "users/" + user.localId + "/characters/" + id;
  const spells = [...cantrips, ...known, ...(legacy ? [] : ["Greater Invisibility", "Hold Monster"])];
  await request(path, user, {
    ownerId: user.localId, name: "Lyra " + edition, className: "Bard", subclass: "College of Lore",
    level: 9, ruleset: "5e-" + edition, species: "Elf", background: legacy ? "Acolyte" : "Soldier",
    abilities: { str: 10, dex: 14, con: 12, int: 10, wis: 12, cha: 18 },
    maxHp: 57, currentHp: 50, tempHp: 0, ac: 13, speed: 30,
    expertise: skills.slice(0, legacy ? 2 : 4), skillProficiencies: skills, savingThrows: ["dex", "cha"],
    spells, loreSpells: lore, equipment: ["Leather Armor"], features: [], notes: "Keep",
  });
  await p.goto(base + "/sheet/" + id + "?tab=spells");
  await b(p, "Level Up").click();
  await keepStartingClass(p);
  const d = p.getByRole("dialog", { name: "Stufenaufstieg" });
  const next = b(d, "Weiter");
  await next.click(); // Fixed HP
  if (legacy) {
    for (const skill of skills.slice(2)) await d.locator(".bld-chip").filter({ hasText: skill }).click();
  }
  await next.click(); // Features
  const hint = d.getByTestId("bard-secrets");
  await hint.waitFor();
  const search = d.getByLabel("Zauber suchen", { exact: true });
  const option = name => d.locator(".bld-spell-main").getByText(name, { exact: true });
  async function pick(name) {
    await search.fill(name);
    await option(name).click();
  }
  await b(d, "Alle").click();
  for (const name of [...spells, ...lore, ...(legacy ? [] : ["Sacred Flame", "Eldritch Blast", "Find Steed"])]) {
    assert.equal(await option(name).count(), 0, name + " should not be offered");
  }
  assert(await next.isDisabled());
  await pick("Light");
  if (legacy) await pick("Eldritch Blast");
  assert(await next.isDisabled(), "one leveled allowance remains");
  await pick("Fireball");
  assert(await next.isEnabled(), "the normal picks must be complete before an optional swap");
  await shot(p, "choices", hint);

  const remove = d.getByLabel("Zauber ersetzen", { exact: true });
  await remove.selectOption("Bane");
  assert(await next.isDisabled(), "an incomplete swap must block advancement");
  const replace = d.getByLabel("Neuer Zauber", { exact: true });
  await replace.waitFor();
  const choices = await replace.locator("option").evaluateAll(opts => opts.map(o => o.value));
  assert(choices.includes("Sleep"), "a regular Bard replacement must remain available");
  for (const name of [...spells, ...lore, "Fireball", "Light", "Find Steed", "Eldritch Blast", "Sacred Flame"]) {
    assert(!choices.includes(name), name + " should not be a replacement");
  }
  for (const name of ["Bless", "Goodberry", "Lightning Bolt"]) {
    assert.equal(choices.includes(name), !legacy, name + ": wrong replacement list");
  }
  if (legacy) {
    await remove.selectOption("");
  } else {
    await replace.selectOption("Bless");
    await search.fill("Bless");
    assert.equal(await option("Bless").count(), 0, "cannot learn the replacement twice");
    await shot(p, "swap", d.locator(".lu-swap"));
    await d.getByLabel("Cantrip ersetzen", { exact: true }).selectOption("Mage Hand");
    assert(await next.isDisabled());
    const replacement = d.getByLabel("Neuer Cantrip", { exact: true });
    const options = await replacement.locator("option").evaluateAll(opts => opts.map(o => o.value));
    for (const n of ["Light", "Eldritch Blast", "Sacred Flame", "Guidance"]) assert(!options.includes(n));
    await replacement.selectOption("Message");
    assert(await next.isEnabled());
  }
  await next.click();
  await b(d, "Aufsteigen").click();
  await d.waitFor({ state: "hidden" });
  await p.reload();
  await p.locator(".sh-line").filter({ hasText: "Bard 10" }).waitFor();
  const expected = [...spells.filter(n => legacy || n !== "Bane").map(n => !legacy && n === "Mage Hand" ? "Message" : n), "Light", "Fireball", legacy ? "Eldritch Blast" : "Bless"];
  const saved = await request(path, user);
  assert.equal(Number(saved.level.integerValue), 10);
  assert.deepEqual(strings(saved.spells).sort(), [...expected].sort());
  assert.deepEqual(strings(saved.loreSpells), lore);
  assert.deepEqual(strings(saved.expertise).sort(), [...skills].sort());
  const rows = p.locator(".sh-spell-name");
  await rows.first().waitFor();
  const sheet = await rows.evaluateAll(nodes => nodes.map(n => n.firstChild.textContent.trim()));
  assert.deepEqual(sheet.sort(), [...expected, ...lore].sort(), "exactly one sheet row per spell after reload");
  await shot(p, "sheet", rows.filter({ hasText: "Fireball" }));
  assert.deepEqual(errors, []);
  console.log("PASS " + edition + " Bard 9→10: Magical Secrets, swap rules, separate Lore picks and reload");
  await p.context().close();
}

try {
  await advance(2014);
  await advance(2024);
} finally {
  await browser.close();
}
