// Signed-in demo-tavern regression. Requires Vite and the isolated Auth/Firestore emulators.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { account, b, base, browser, errors, out, request, shot, strings } from "./spell-test-session.mjs";

const sorted = names => [...names].sort();

async function advance(p, cls, legacy, level, picks) {
  await b(p, "Level Up").click();
  await p.locator(".lu-row").filter({ has: p.getByText(cls, { exact: true }) }).click();
  const d = p.getByRole("dialog", { name: "Stufenaufstieg" });
  const next = b(d, "Weiter");
  await next.click(); // Fixed HP
  if (level === 1 && cls === "Ranger") await d.getByLabel("Fertigkeit").selectOption({ index: 1 });
  if (!legacy) {
    const choices = d.getByTestId("weapon-mastery").locator("button");
    await choices.nth(0).click();
    await choices.nth(1).click();
  } else if (level === 2) {
    await d.locator(".lu-row").getByText("Defense", { exact: true }).click();
  }
  await next.click();
  if (picks.length) {
    await b(d, "Grad 1").click();
    for (const name of picks) await d.locator(".bld-spell-main").getByText(name, { exact: true }).click();
    await next.click();
  }
  await b(d, "Aufsteigen").click();
  await d.waitFor({ state: "hidden" });
}

async function rows(p, expected) {
  const names = p.locator(".sh-spell:not([data-spell-source]) .sh-spell-name");
  await names.first().waitFor();
  assert.deepEqual(await names.evaluateAll(nodes => nodes.map(n => n.firstChild.textContent.trim()).sort()), sorted(expected));
}

async function prepare(edition, cls, width) {
  const legacy = edition === 2014;
  const ranger = cls === "Ranger";
  const starter = legacy ? "Druid" : "Cleric";
  const primary = legacy ? ["Druidcraft", "Guidance", "Entangle", "Detect Magic", "Healing Word"]
    : ["Guidance", "Sacred Flame", "Light", "Bless", "Command", "Cure Wounds", "Guiding Bolt", "Healing Word"];
  const initial = ranger ? ["Alarm", "Goodberry"] : legacy ? ["Bless", "Command", "Heroism"] : ["Bless", "Command"];
  const grants = ranger && !legacy ? ["Hunter's Mark"] : [];
  const replacements = legacy ? ["Cure Wounds", "Detect Magic", "Shield of Faith"] : ["Cure Wounds"];
  const changed = [...initial.slice(replacements.length), ...replacements];
  const id = "half-" + edition + "-" + cls;
  const [p, user] = await account(id, width);
  const path = "users/" + user.localId + "/characters/" + id;
  const track = doc => doc.progression.mapValue.fields.secondary.mapValue.fields[cls].mapValue.fields;
  await request(path, user, {
    ownerId: user.localId, name: "Rin", className: starter, level: legacy ? 1 : 2, ruleset: "5e-" + edition,
    species: "Human", background: legacy ? "Acolyte" : "Soldier",
    abilities: { str: 14, dex: 14, con: 14, int: 10, wis: 14, cha: 14 },
    maxHp: legacy ? 10 : 17, currentHp: 4, tempHp: 1, ac: 12, speed: 30, slotsUsed: { 1: 1 }, spellCasts: { "Healing Word": 1 },
    skillProficiencies: [], savingThrows: legacy ? ["int", "wis"] : ["wis", "cha"], equipment: [], notes: "Keep",
    spells: primary, features: legacy ? [] : ["Divine Order: Protector"],
  });
  await p.goto(base + "/sheet/" + id + "?tab=spells");
  // Legacy half casters only start casting on their second class level.
  await advance(p, cls, legacy, 1, legacy ? [] : initial);
  if (legacy) {
    await p.reload();
    await advance(p, cls, legacy, 2, initial);
  }
  const source = p.getByLabel("Zauberklasse");
  const open = b(p, "Zauber vorbereiten");
  const d = p.getByRole("dialog", { name: cls + " · Zauber vorbereiten", exact: true });
  async function reload(picks) {
    await p.reload();
    assert.equal(await source.inputValue(), starter);
    await rows(p, primary);
    assert.equal(await open.count(), 0, "starter still uses spell management");
    await source.selectOption(cls);
    await rows(p, [...picks, ...grants]);
  }
  await reload(initial);
  const before = await request(path, user);
  assert.deepEqual(strings(before.spells), primary);
  assert.deepEqual(sorted(strings(track(before).spells)), sorted(initial));
  if (legacy && ranger) {
    assert.equal(await open.count(), 0, "2014 Ranger knows spells rather than preparing them");
    await shot(p, id, source);
    assert.deepEqual(await request(path, user), before);
    await p.context().close();
    console.log("PASS", edition, width + "px:", starter, "/", cls, "known spells only after reload");
    return;
  }

  const catalog = JSON.parse(readFileSync(new URL(legacy ? "../src/data/srd51/spells.json" : "../src/data/spells.json", import.meta.url), "utf8"));
  const legal = catalog.filter(s => s.classes.includes(cls) && s.level === 1 && !grants.includes(s.name)).map(s => s.name);
  const save = b(d, "Auswahl speichern");
  async function swap() {
    await open.click();
    await d.waitFor();
    assert.equal(await d.getByText(/einen vorbereiteten Zauber tauschen/).count(), legacy ? 0 : 1);
    const options = d.locator("button[aria-pressed]");
    assert.deepEqual(await options.evaluateAll(nodes => nodes.map(n => n.getAttribute("aria-label")).sort()), sorted(legal));
    assert.deepEqual(await d.locator('button[aria-pressed="true"]').evaluateAll(nodes => nodes.map(n => n.getAttribute("aria-label")).sort()), sorted(initial));
    assert(await b(d, replacements[0]).isDisabled(), "class preparation limit reached");
    await b(d, initial[0]).click();
    assert(await save.isDisabled(), "an incomplete list cannot be saved");
    if (legacy) {
      for (const name of initial.slice(1)) await b(d, name).click();
    } else {
      assert(await b(d, initial[1]).isDisabled(), "only one original pick may be removed");
      await b(d, initial[0]).click();
      assert(await b(d, initial[1]).isEnabled(), "undo restores the exchange");
      await b(d, initial[0]).click();
    }
    for (const name of replacements) await b(d, name).click();
    if (!legacy) assert(await b(d, initial[1]).isDisabled(), "filling the slot must not reset the exchange");
    assert(await save.isEnabled());
  }
  await swap();
  await b(d, "Schließen").click();
  await d.waitFor({ state: "hidden" });
  assert.deepEqual(await request(path, user), before, "cancel must discard the draft");
  await swap();
  await shot(p, id, d);
  await save.click();
  await d.waitFor({ state: "hidden" });
  const saved = await request(path, user);
  assert.deepEqual(sorted(strings(track(saved).spells)), sorted(changed));
  const expected = structuredClone(before);
  track(expected).spells = track(saved).spells;
  delete expected.updatedAt;
  delete saved.updatedAt;
  assert.deepEqual(saved, expected, "only the secondary spell list may change");
  await reload(changed);
  await p.context().close();
  console.log("PASS", edition, width + "px:", starter, "/", cls, "catalog, exchange limit, cancel and isolated save/reload");
}

async function fillOlderRanger() {
  const id = "older-ranger";
  const [p, user] = await account(id, 390);
  const path = "users/" + user.localId + "/characters/" + id;
  // Only the local demo emulator seeds this historical document. Save as the signed-in player.
  await request(path, { idToken: "owner" }, {
    ownerId: user.localId, name: "Rin", className: "Cleric", level: 3, ruleset: "5e-2024",
    species: "Human", background: "Soldier", abilities: { str: 14, dex: 14, con: 14, int: 10, wis: 14, cha: 14 },
    maxHp: 25, currentHp: 12, ac: 12, speed: 30, spells: ["Guidance", "Bless"], features: ["Divine Order: Protector"],
    equipment: [], skillProficiencies: [], savingThrows: ["wis", "cha"],
    progression: { order: ["Cleric", "Ranger"], last: "Ranger", levels: { Cleric: 2, Ranger: 1 },
      secondary: { Ranger: { features: [], spells: ["Alarm", "Hunter's Mark"] } } },
  });
  await p.goto(base + "/sheet/" + id + "?tab=spells");
  const source = p.getByLabel("Zauberklasse");
  await source.selectOption("Ranger");
  await b(p, "Zauber vorbereiten").click();
  const d = p.getByRole("dialog", { name: "Ranger · Zauber vorbereiten" });
  await d.getByText(/Ergänze die freien Plätze/).waitFor();
  assert(await b(d, "Alarm").isDisabled());
  await b(d, "Goodberry").click();
  await b(d, "Auswahl speichern").click();
  await d.waitFor({ state: "hidden" });
  await p.reload();
  await source.selectOption("Ranger");
  await rows(p, ["Alarm", "Hunter's Mark", "Goodberry"]);
  await b(p, "Zauber vorbereiten").click();
  await d.getByText(/einen vorbereiteten Zauber tauschen/).waitFor();
  assert(await b(d, "Alarm").isEnabled());
  await p.context().close();
  console.log("PASS older Ranger: fill only, reload, normal exchange restored");
}

try {
  await fillOlderRanger();
  await prepare(2014, "Paladin", 1440);
  await prepare(2014, "Ranger", 390);
  await prepare(2024, "Paladin", 390);
  await prepare(2024, "Ranger", 1440);
  assert.deepEqual(errors, []);
} catch (error) {
  for (const context of browser.contexts()) for (const p of context.pages()) {
    await p.screenshot({ path: out + "/" + p.viewportSize().width + "-half-failed.png" });
    console.error(p.url(), errors, (await p.locator("body").innerText()).slice(-1000));
  }
  throw error;
} finally {
  await browser.close();
}
