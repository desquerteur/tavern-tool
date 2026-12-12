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
  p.setDefaultTimeout(12000);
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
      "Boon of Combat Prowess (Feat)"],
    spells: [], equipment: ["Rope"], items: [{ id: "kit", name: "Torch", qty: 3, category: "gear" }],
    coins: { gp: 19 }, notes: "",
  };
  const field = v => typeof v === "number" ? { integerValue: v } : typeof v === "string" ? { stringValue: v }
    : Array.isArray(v) ? { arrayValue: { values: v.map(field) } } : { mapValue: { fields: fields(v) } };
  const fields = v => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, field(x)]));
  const created = await fetch(url, { method: "PATCH", headers: { Authorization: "Bearer " + idToken, "Content-Type": "application/json" },
    body: JSON.stringify({ fields: fields(character) }) });
  assert.equal(created.status, 200, await created.text());
  const before = await read();
  const step = label => p.locator(".bld-step").filter({ hasText: label }).click();
  const click = (root, name) => root.getByRole("button", { name, exact: true }).click();
  async function save(name) {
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
      assert.deepEqual(saved[key], before[key], key);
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
  const bonus = p.locator(".bld-bonus-row");
  await click(bonus.nth(0), "Dexterity");
  await click(bonus.nth(1), "Constitution");
  await click(bonus.nth(0), "Constitution");
  await click(bonus.nth(1), "Dexterity");
  await step("Fertig");
  await click(p, "Speichern");
  await p.waitForURL("**/sheet/" + id);
  const moved = await read();
  const stats = moved.abilities.mapValue.fields;
  assert.deepEqual(["str", "dex", "con"].map(k => Number(stats[k].integerValue)), [16, 20, 17]);
  assert.deepEqual(moved.features, changed.features);
  assert.deepEqual(moved.ac, changed.ac);
  assert.deepEqual(moved.currentHp, changed.currentHp);
  assert.deepEqual(moved.maxHp, changed.maxHp);

  // A lower-level rebuild must not inherit untiered bonuses and choices from level 19.
  await p.goto(base + "/builder/" + id);
  await p.locator(".bld-level select").selectOption("1");
  await step("Fertig");
  await click(p, "Speichern");
  await p.waitForURL("**/sheet/" + id);
  const lowered = await read();
  assert.equal(Number(lowered.level.integerValue), 1);
  assert.equal(Number(lowered.abilities.mapValue.fields.dex.integerValue), 15);
  const tags = lowered.features.arrayValue.values.map(v => v.stringValue);
  assert(tags.includes("Alert (Feat)"));
  for (const tag of ["Defense (Fighting Style)", "Grappler (Feat)", "Boon of Combat Prowess (Feat)"]) {
    assert(!tags.includes(tag), tag);
  }
  assert.deepEqual(errors, []);
  console.log("Advanced 2024 edits preserve level-up gains and play state; downlevel rebuilds choices.");
} finally {
  await browser.close();
}
