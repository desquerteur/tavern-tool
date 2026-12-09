// Signed-in regression against demo-tavern only. Requires Vite at 8080 with VITE_USE_EMULATOR=1.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = "http://127.0.0.1:8080";
const store = "http://127.0.0.1:8089/v1/projects/demo-tavern/databases/(default)/documents";
assert.match(await (await fetch(base + "/src/lib/firebase.ts")).text(), /VITE_USE_EMULATOR["']?\s*:\s*["']1/);
const run = Date.now();
const email = `champion-${run}@example.test`;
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
  const r = await fetch(store + "/" + path, { method: "PATCH", headers: authHeader,
    body: JSON.stringify({ fields: fields(data) }) });
  assert.equal(r.status, 200, r.status === 200 ? path : await r.text());
}

async function fixture(suffix, ruleset, extra) {
  const id = `champion-${suffix}-${run}`;
  await seed("campaigns/" + id, { ownerId: account.localId, members: [account.localId],
    memberNames: {}, name: id, level: extra.level, createdAt: run, settings: { ruleset } });
  await seed(`users/${account.localId}/characters/${id}`, {
    ownerId: account.localId, name: id, updatedAt: run, className: "Fighter", subclass: "Champion", ruleset, campaignId: id,
    species: "Elf", background: "Acolyte", abilities: { str: 16, dex: 14, con: 12, int: 10, wis: 10, cha: 10 },
    maxHp: 40, currentHp: 40, ac: 12, speed: 30, feat: "",
    skillProficiencies: ["Athletics"], expertise: ["Stealth"], savingThrows: ["str", "con"],
    spells: [], equipment: ["Longsword"], features: [], ...extra,
  });
  return id;
}
const old = await fixture("legacy", "5e-2014", { level: 7 });
const revise = await fixture("revised", "5e-2024", { level: 15, features: ["Alert"], exhaustion: 1 });
const spent = await fixture("legacy-exhausted", "5e-2014", { level: 15, exhaustion: 3 });

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--mute-audio"] });
try {
  const p = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  p.setDefaultTimeout(10000);
  p.on("pageerror", error => console.error("Page error:", error));
  await p.context().route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  await p.addInitScript(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
  await p.goto(base + "/login?next=/characters");
  await p.locator("input[type=email]").fill(email);
  await p.locator("input[type=password]").fill(password);
  await p.locator("button[type=submit]").click();
  await p.waitForURL("**/characters");
  const toast = p.locator(".sh-toast");
  const weapon = name => p.locator(".sh-attack").filter({ has: p.getByText(name, { exact: true }) }).locator("button.sh-roll:not(.dmg)");
  const skill = name => p.locator(".sh-collapse-body button.sh-row").filter({ has: p.getByText(name, { exact: true }) });
  const stat = name => p.locator("button.sh-stat").filter({ has: p.getByText(name, { exact: true }) });
  const strCheck = p.locator("button.sh-ability").filter({ has: p.getByText("Strength", { exact: true }) });
  const strSave = p.locator(".sh-saves button.sh-row").filter({ has: p.getByText("STR", { exact: true }) });

  async function open(id, anim = "off") {
    if (!p.url().endsWith("/characters")) await p.locator('a[href="/characters"]:visible').first().click();
    await p.locator(`a.mc-card-body[href="/sheet/${id}"]`).click();
    await p.getByRole("heading", { name: id, exact: true }).waitFor().catch(async error => {
      throw new Error(`Sheet ${p.url()} did not render: ${(await p.locator("body").innerText()).slice(0, 1000)}`, { cause: error });
    });
    await p.evaluate(async anim => {
      const { setDiceSettings } = await import("/src/components/Dice3DSettings.tsx");
      setDiceSettings({ anim, sound: false });
      const { onRoll } = await import("/src/lib/rollEvents.ts");
      window.championEvents = [];
      window.championRandom = [];
      window.stopChampionTest?.();
      const random = window.championOriginalRandom ??= Math.random;
      Math.random = () => window.championRandom.length && new Error().stack.includes("/src/lib/dice.ts")
        ? window.championRandom.shift() : random();
      window.stopChampionTest = onRoll(event => window.championEvents.push(event));
    }, anim);
    await p.getByRole("button", { name: /Skills/ }).press("Enter");
  }
  async function clickRoll(button, faces, sides = 20) {
    await p.evaluate(values => { window.championRandom = values; window.championEvents = []; }, faces.map(d => (d - 0.5) / sides));
    await button.press("Enter");
    await p.waitForFunction(() => window.championEvents.length > 0);
    const events = await p.evaluate(() => window.championEvents);
    assert.equal(events.length, 1, "click must emit exactly one roll");
    assert.deepEqual(events[0].result.rolls.map(d => d.value), faces);
    assert.equal(events[0].locked, undefined);
    return events[0].result;
  }
  async function savedCritical(id, label) {
    for (let i = 0; i < 30; i++) {
      const r = await fetch(store + `/campaigns/${id}/rollLog`, { headers: authHeader });
      assert.equal(r.status, 200);
      const { documents = [] } = await r.json();
      const f = documents.map(d => d.fields).find(f => f.label.stringValue.includes(label));
      if (f) return f;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.fail("critical roll was not logged");
  }

  await open(old, "short");
  const attack = await clickRoll(weapon("Longsword"), [19]);
  assert.equal(attack.criticalHit, true);
  assert.equal(attack.nat20, false);
  const overlay = p.locator(".d3-result");
  await overlay.getByText("Kritischer Treffer!", { exact: true }).waitFor();
  assert.equal(await overlay.getByText("Natural 20!", { exact: true }).count(), 0);
  assert.equal(await overlay.evaluate(el => el.classList.contains("nat20")), false);
  await overlay.click();
  const logged = await savedCritical(old, "Longsword – Angriff · Kritischer Treffer!");
  assert.equal(logged.nat20.booleanValue, false);
  assert.equal(logged.locked.booleanValue, false);
  assert.equal(logged.dice.arrayValue.values[0].mapValue.fields.value.integerValue, "19");
  const damage = await clickRoll(toast.getByRole("button", { name: /Kritischen Schaden würfeln \(zweihändig\)/ }), [2, 4], 10);
  assert.equal(damage.expression, "2d10+3");
  assert.equal(damage.total, 9);
  await overlay.waitFor();
  await overlay.click();

  await open(old);
  assert.equal((await clickRoll(weapon("Unarmed Strike"), [19])).criticalHit, true);
  assert.equal(await toast.getByRole("button", { name: /Kritischen Schaden/ }).count(), 0);
  assert.equal((await clickRoll(stat("Initiative"), [11])).modifier, 4);
  assert.equal((await clickRoll(strCheck, [11])).modifier, 5);
  assert.equal((await clickRoll(strSave, [11])).modifier, 6);
  assert.equal((await clickRoll(skill("Acrobatics"), [11])).modifier, 4);
  assert.equal((await clickRoll(skill("Athletics"), [11])).modifier, 6);
  assert.equal((await clickRoll(skill("Stealth"), [11])).modifier, 8);
  assert.equal((await clickRoll(skill("Perception"), [11])).modifier, 0);
  console.log("PASS: signed-in legacy attack, exact overlay/log, optional versatile damage, saves and physical checks");

  await open(revise);
  const init = await clickRoll(stat("Initiative"), [9, 15]);
  assert.equal(init.mode, "adv");
  assert.deepEqual(init.rolls.map(d => d.kept), [false, true]);
  assert.equal(init.modifier, 5); // DEX +2, Alert +5, exhaustion −2.
  assert.equal((await clickRoll(skill("Athletics"), [13, 7])).mode, "adv");
  assert.equal((await clickRoll(skill("Acrobatics"), [12])).mode, "normal");
  assert.equal((await clickRoll(weapon("Unarmed Strike"), [18])).criticalHit, true);
  assert.equal((await clickRoll(weapon("Longsword"), [17])).criticalHit, undefined);
  console.log("PASS: signed-in revised initiative/Athletics advantage, Alert/exhaustion, Superior Critical on unarmed");

  await open(spent);
  const discarded = await clickRoll(weapon("Longsword"), [20, 17]);
  assert.equal(discarded.mode, "dis");
  assert.deepEqual(discarded.rolls.map(d => d.kept), [false, true]);
  assert.equal(discarded.nat20, false);
  assert.equal(discarded.criticalHit, undefined);
  assert.equal(await toast.getByRole("button", { name: /Kritischen Schaden/ }).count(), 0);
  console.log("PASS: a discarded natural 20 produces neither critical nor damage action");
} finally {
  await browser.close();
}
