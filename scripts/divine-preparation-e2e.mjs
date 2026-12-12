// Signed-in demo-tavern regression. Run with Vite and the isolated Auth/Firestore emulators.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { account, b, base, browser, errors, out, request, shot, strings } from "./spell-test-session.mjs";

const sorted = names => [...names].sort();

async function advance(p, cls, cantrips, picks) {
  await b(p, "Level Up").click();
  await p.locator(".lu-row").filter({ has: p.getByText(cls, { exact: true }) }).click();
  const d = p.getByRole("dialog", { name: "Stufenaufstieg" });
  const next = b(d, "Weiter");
  await next.click(); // Fixed HP
  if (cls === "Cleric") {
    await d.locator(".bld-choice-head").filter({ hasText: "Life Domain" }).click();
    await b(d, "Life Domain wählen").click();
    await next.click();
  } else {
    assert(await next.isDisabled(), "secondary Druid requires a Primal Order");
    await d.getByRole("radio", { name: "Magician", exact: true }).check();
  }
  await next.click();
  for (const [label, names] of [["Cantrips", cantrips], ["Grad 1", picks]]) {
    await b(d, label).click();
    for (const name of names) await d.locator(".bld-spell-main").getByText(name, { exact: true }).click();
  }
  await next.click();
  await b(d, "Aufsteigen").click();
  await d.waitFor({ state: "hidden" });
}

async function rows(p, expected) {
  const names = p.locator(".sh-spell:not([data-spell-source]) .sh-spell-name");
  await names.first().waitFor();
  assert.deepEqual(await names.evaluateAll(nodes => nodes.map(n => n.firstChild.textContent.trim()).sort()), sorted(expected));
}

async function prepare(edition, width) {
  const legacy = edition === 2014;
  const starter = legacy ? "Druid" : "Cleric";
  const cls = legacy ? "Cleric" : "Druid";
  const id = "divine-" + edition + "-" + cls;
  const [p, user] = await account(id, width);
  const path = "users/" + user.localId + "/characters/" + id;
  const track = doc => doc.progression.mapValue.fields.secondary.mapValue.fields[cls].mapValue.fields;
  // Both tracks know Guidance. The revised Druid gets a third cantrip from Magician,
  // but no grade 2 preparations despite the combined caster level of three.
  const primary = legacy ? ["Druidcraft", "Guidance", "Entangle", "Detect Magic", "Healing Word"]
    : ["Guidance", "Sacred Flame", "Light", "Bless", "Command", "Cure Wounds", "Guiding Bolt", "Healing Word"];
  const cantrips = legacy ? ["Guidance", "Sacred Flame", "Light"] : ["Druidcraft", "Guidance", "Mending"];
  const initial = legacy ? ["Command", "Guiding Bolt", "Healing Word"] : ["Entangle", "Goodberry", "Fog Cloud", "Faerie Fire"];
  const grants = legacy ? ["Bless", "Cure Wounds"] : [];
  const replacement = legacy ? "Sanctuary" : "Thunderwave";
  const changed = [...initial.slice(1), replacement];
  const catalog = JSON.parse(readFileSync(new URL(legacy ? "../src/data/srd51/spells.json" : "../src/data/spells.json", import.meta.url), "utf8"));
  const legal = catalog.filter(s => s.classes.includes(cls) && s.level === 1 && !grants.includes(s.name)).map(s => s.name);

  await request(path, user, {
    ownerId: user.localId, name: "Rin", className: starter, level: legacy ? 1 : 2, ruleset: "5e-" + edition,
    species: "Human", background: legacy ? "Acolyte" : "Soldier",
    abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 14, cha: 10 },
    maxHp: legacy ? 10 : 17, currentHp: 4, tempHp: 1, ac: 12, speed: 30, slotsUsed: { 1: 1 }, spellCasts: { "Healing Word": 1 },
    skillProficiencies: [], savingThrows: legacy ? ["int", "wis"] : ["wis", "cha"], equipment: [], notes: "Keep",
    spells: primary, features: legacy ? [] : ["Divine Order: Protector"],
  });
  await p.goto(base + "/sheet/" + id + "?tab=spells");
  await advance(p, cls, cantrips, initial);
  const source = p.getByLabel("Zauberklasse");
  const open = b(p, "Zauber vorbereiten");
  const d = p.getByRole("dialog", { name: cls + " · Zauber vorbereiten", exact: true });

  async function reload(picks) {
    await p.reload();
    assert.equal(await source.inputValue(), starter);
    await rows(p, primary);
    assert.equal(await open.count(), 0, "starter still uses spell management");
    await source.selectOption(cls);
    await rows(p, [...cantrips, ...picks, ...grants]);
  }
  await reload(initial);
  const before = await request(path, user);
  assert.deepEqual(strings(before.spells), primary);
  assert.deepEqual(sorted(strings(track(before).spells)), sorted([...cantrips, ...initial]));
  if (legacy) assert.equal(track(before).subclass.stringValue, "Life Domain");
  else assert(strings(track(before).features).includes("Primal Order: Magician"));

  async function swap() {
    await open.click();
    await d.waitFor();
    const options = d.locator("button[aria-pressed]");
    assert.deepEqual(await options.evaluateAll(nodes => nodes.map(n => n.getAttribute("aria-label")).sort()), sorted(legal));
    assert.deepEqual(await d.locator('button[aria-pressed="true"]').evaluateAll(nodes => nodes.map(n => n.getAttribute("aria-label")).sort()), sorted(initial));
    assert(await b(d, replacement).isDisabled(), "class preparation limit reached");
    await b(d, initial[0]).click();
    await b(d, replacement).click();
    assert.equal(await b(d, replacement).getAttribute("aria-pressed"), "true");
    assert(await b(d, initial[0]).isDisabled());
  }
  await swap();
  await b(d, "Schließen").click();
  await d.waitFor({ state: "hidden" });
  assert.deepEqual(await request(path, user), before, "cancel must discard the draft");
  await swap();
  await shot(p, id, d);
  await b(d, "Auswahl speichern").click();
  await d.waitFor({ state: "hidden" });
  const saved = await request(path, user);
  assert.deepEqual(sorted(strings(track(saved).spells)), sorted([...cantrips, ...changed]));
  const expected = structuredClone(before);
  track(expected).spells = track(saved).spells;
  delete expected.updatedAt;
  delete saved.updatedAt;
  assert.deepEqual(saved, expected, "only the secondary spell list may change");
  await reload(changed);
  console.log("PASS", edition, width + "px:", starter, "/", cls, "catalog, cap, cancel, cantrips, grants and isolated save/reload");
}

try {
  await prepare(2014, 1440);
  await prepare(2024, 390);
  assert.deepEqual(errors, []);
} catch (error) {
  for (const context of browser.contexts()) for (const p of context.pages()) {
    await p.screenshot({ path: out + "/" + p.viewportSize().width + "-divine-failed.png" });
    console.error(p.url(), errors, (await p.locator("body").innerText()).slice(-1000));
  }
  throw error;
} finally {
  await browser.close();
}
