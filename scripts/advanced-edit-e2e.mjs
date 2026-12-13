// Signed-in regression. Requires demo-tavern emulators and Vite with VITE_USE_EMULATOR=1.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = "http://127.0.0.1:8080";
assert.match(await (await fetch(base + "/src/lib/firebase.ts")).text(), /VITE_USE_EMULATOR["']?\s*:\s*["']1/);
const email = `advanced-edit-${Date.now()}@example.test`;
const password = "LocalOnly-E2E!";
const signup = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password, returnSecureToken: true }),
});
assert.equal(signup.status, 200);
const { localId, idToken } = await signup.json();
const id = "advanced-fighter";
const url = `http://127.0.0.1:8089/v1/projects/demo-tavern/databases/(default)/documents/users/${localId}/characters/${id}`;
async function read() {
  const response = await fetch(url, { headers: { Authorization: "Bearer " + idToken } });
  assert.equal(response.status, 200);
  return (await response.json()).fields;
}

const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio"] });
try {
  const p = await browser.newPage({ serviceWorkers: "block", viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(30000);
  await p.context().route("**/*", r => new URL(r.request().url()).hostname === "127.0.0.1" ? r.continue() : r.abort());
  p.on("dialog", d => d.accept());
  const errors = [];
  p.on("pageerror", e => errors.push(e.message));
  await p.goto(base + "/login?next=/characters");
  await p.locator("input[type=email]").fill(email);
  await p.locator("input[type=password]").fill(password);
  await p.locator("button[type=submit]").click();
  await p.waitForURL("**/characters");

  // The creation array and background choices remain separate from Grappler, ASIs and the level-19 boon.
  const character = {
    ownerId: localId, name: "Rin", ruleset: "5e-2024", className: "Fighter", subclass: "Champion", level: 19,
    species: "Human", background: "Soldier", abilityMethod: "array",
    abilitySlots: { str: 0, dex: 1, con: 2, int: 3, wis: 4, cha: 5 },
    abilityBase: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
    abilityBonus: { plus2: "dex", plus1: "con" },
    abilities: { str: 16, dex: 21, con: 16, int: 12, wis: 10, cha: 8 },
    maxHp: 173, currentHp: 151, tempHp: 7, ac: 18, speed: 30,
    skillProficiencies: ["Athletics", "Intimidation", "History", "Insight", "Perception"], savingThrows: ["str", "con"],
    features: ["Second Wind", "Savage Attacker (Feat)", "Defense (Fighting Style)", "Grappler (Feat)",
      "Boon of Combat Prowess (Feat)", "Skilled (Feat)", "Skilled 4: Arcana, Lyre, Religion",
      "Skilled (Feat)", "Skilled 6: Medicine, Lute, Nature"],
    spells: [], equipment: ["Rope"], items: [{ id: "kit", name: "Torch", qty: 3, category: "gear" }],
    coins: { gp: 19 }, notes: "",
  };
  const field = v => typeof v === "number" ? { integerValue: v } : typeof v === "string" ? { stringValue: v }
    : Array.isArray(v) ? { arrayValue: { values: v.map(field) } } : { mapValue: { fields: fields(v) } };
  const fields = v => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, field(x)]));
  async function seed(data) {
    const created = await fetch(url, { method: "PATCH", headers: { Authorization: "Bearer " + idToken, "Content-Type": "application/json" },
      body: JSON.stringify({ fields: fields(data) }) });
    assert.equal(created.status, 200, await created.text());
    return read();
  }
  const before = await seed(character);
  const step = label => p.locator(".bld-step").filter({ hasText: label }).click();
  const click = (root, name) => root.getByRole("button", { name, exact: true }).click();
  async function save(name, baseline = before) {
    await step("Fertig");
    await p.locator("#bld-name").fill(name);
    assert.deepEqual(await p.locator(".bld-mini-abilities small").allTextContents(), ["16", "21", "16", "12", "10", "8"]);
    await click(p, "Speichern");
    await p.waitForURL("**/sheet/" + id).catch(async e => {
      console.error(errors, (await p.locator("body").innerText()).slice(-1200));
      throw e;
    });
    const saved = await read();
    assert.equal(saved.name.stringValue, name);
    for (const key of ["abilities", "abilityBase", "abilityBonus", "abilitySlots", "abilityMethod", "className",
      "subclass", "level", "ac", "maxHp", "currentHp", "tempHp", "equipment", "items", "coins"]) {
      assert.deepEqual(saved[key], baseline[key], key);
    }
    return saved;
  }
  await p.goto(base + "/builder/" + id);
  const renamed = await save("Rin II");
  assert.deepEqual(renamed.features, before.features);
  assert.deepEqual(renamed.skillProficiencies, before.skillProficiencies);

  await p.goto(base + "/builder/" + id);
  await step("Hintergrund");
  await click(p, "Ändern");
  await p.locator(".bld-choice-head").getByText("Criminal", { exact: true }).click();
  await click(p, "Hintergrund wählen");
  await click(p.locator(".bld-bonus-row").nth(0), "Dexterity");
  await click(p.locator(".bld-bonus-row").nth(1), "Constitution");
  const changed = await save("Rin III");
  assert.equal(changed.background.stringValue, "Criminal");
  assert.deepEqual(changed.features.arrayValue.values.map(v => v.stringValue).sort(),
    character.features.map(f => f === "Savage Attacker (Feat)" ? "Alert (Feat)" : f).sort());

  await p.goto(base + "/builder/" + id);
  await step("Hintergrund");

  // Criminal grants Dex, Con and Int. Move only creation points, not later gains.
  await click(p, "+1 / +1 / +1");
  await step("Fertig");
  const preview = p.locator(".bld-mini-abilities small");
  const tripleScores = ["16", "20", "16", "13", "10", "8"];
  assert.deepEqual(await preview.allTextContents(), tripleScores);
  await click(p, "Speichern");
  await p.waitForURL("**/sheet/" + id);
  const triple = await read();
  const allocation = triple.abilityBonus.mapValue.fields;
  assert.equal(allocation.plus2.stringValue, "");
  assert.equal(allocation.plus1.stringValue, "");
  assert.deepEqual(allocation.triple.arrayValue.values.map(v => v.stringValue).sort(), ["con", "dex", "int"]);
  assert.deepEqual(allocation.choice.arrayValue.values ?? [], []);
  const abilityKeys = ["str", "dex", "con", "int", "wis", "cha"];
  assert.deepEqual(abilityKeys.map(k => triple.abilities.mapValue.fields[k].integerValue), tripleScores);
  for (const key of ["abilityBase", "abilitySlots", "features", "level", "ac", "currentHp", "maxHp"]) {
    assert.deepEqual(triple[key], changed[key], key);
  }

  await p.goto(base + "/builder/" + id);
  await step("Fertig");
  assert.deepEqual(await preview.allTextContents(), tripleScores);
  await step("Hintergrund");
  await click(p, "+2 / +1");
  const bonus = p.locator(".bld-bonus-row");
  assert.equal(+allocation.earnedCeiling.mapValue.fields.dex.integerValue, 21);
  await click(bonus.nth(0), "Dexterity");
  await click(bonus.nth(1), "Constitution");
  await step("Fertig");
  assert.deepEqual(await preview.allTextContents(), ["16", "21", "16", "12", "10", "8"]);
  await click(p, "Speichern");
  await p.waitForURL("**/sheet/" + id);
  const restored = await read();
  assert.deepEqual(restored.abilities, changed.abilities);
  assert.equal(restored.abilityBonus.mapValue.fields.earnedCeiling, undefined);
  await p.goto(base + "/builder/" + id);
  await step("Hintergrund");
  await click(bonus.nth(0), "Dexterity");
  await click(bonus.nth(1), "Constitution");
  await click(bonus.nth(0), "Constitution");
  await step("Fertig");
  assert(await p.getByRole("button", { name: "Speichern", exact: true }).isDisabled(), "no incomplete pair via step navigation");
  await step("Hintergrund");
  await click(bonus.nth(1), "Dexterity");
  await step("Fertig");
  await click(p, "Speichern");
  await p.waitForURL("**/sheet/" + id);
  const moved = await read();
  const stats = moved.abilities.mapValue.fields;
  assert.deepEqual(abilityKeys.map(k => Number(stats[k].integerValue)), [16, 20, 17, 12, 10, 8]);
  const pair = moved.abilityBonus.mapValue.fields;
  assert.equal(pair.plus2.stringValue, "con");
  assert.equal(pair.plus1.stringValue, "dex");
  assert.deepEqual(pair.triple?.arrayValue.values ?? [], []);
  assert.deepEqual(moved.features, changed.features);
  assert.deepEqual(moved.ac, changed.ac);
  assert.deepEqual(moved.currentHp, changed.currentHp);
  assert.deepEqual(moved.maxHp, changed.maxHp);

  // A lower-level rebuild must not inherit untiered bonuses and choices from level 19.
  await p.goto(base + "/builder/" + id);
  await p.locator(".bld-level select").selectOption("1");
  await step("Klasse");
  await p.getByLabel("Fighting Style", { exact: true }).selectOption("Archery");
  await step("Fertig");
  await click(p, "Speichern");
  await p.waitForURL("**/sheet/" + id);
  const lowered = await read();
  assert.equal(Number(lowered.level.integerValue), 1);
  assert.equal(Number(lowered.abilities.mapValue.fields.dex.integerValue), 15);
  const tags = lowered.features.arrayValue.values.map(v => v.stringValue);
  assert(tags.includes("Alert (Feat)"));
  assert(!tags.some(t => t.startsWith("Skilled ")), "no bare or structured Skilled grants below level 4");
  assert(tags.includes("Archery (Fighting Style)"));
  for (const tag of ["Defense (Fighting Style)", "Grappler (Feat)", "Boon of Combat Prowess (Feat)"]) {
    assert(!tags.includes(tag), tag);
  }
  // An old sheet without a recorded allocation can still be renamed without inventing bonuses.
  const legacy = { ...character };
  delete legacy.abilityBonus;
  const original = await seed(legacy);
  assert.equal(original.abilityBonus, undefined);
  await p.goto(base + "/builder/" + id);
  const legacyRename = await save("Rin Legacy", original);
  assert.deepEqual(legacyRename.features, original.features);
  // An old capped choice can be retained as-is, but not reapplied over 20 on a rebuild.
  const capped = { ...character, abilityMethod: "manual", abilityBase: { ...character.abilityBase, dex: 19 },
    abilities: { ...character.abilities, dex: 20 } };
  await seed(capped);
  await p.goto(base + "/builder/" + id);
  await p.locator(".bld-level select").selectOption("1");
  await step("Klasse");
  await p.getByLabel("Fighting Style", { exact: true }).selectOption("Archery");
  await step("Fertig");
  assert(await p.getByRole("button", { name: "Speichern", exact: true }).isDisabled());
  await p.getByText(/Ein Hintergrundbonus darf keinen Wert über 20 erhöhen/).waitFor();
  assert.deepEqual(errors, []);
  console.log("Advanced 2024 edits preserve gains and play state across bonus modes and legacy renames; downlevel rebuilds choices.");
} finally {
  await browser.close();
}
