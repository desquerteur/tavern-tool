// Signed-in demo-tavern only. Pass ../shots/healing-benefits as argv[2].
// Campaign switch "healing" (automation area): Second Wind healing, Wholeness of Body and self Lay on Hands.
// On (default, solo and demo included): dice, HP and death saves resolve automatically as before.
// Off: the trigger only spends the use or points – no dice, no roll event, no HP or death save change – and the
// toast tells the player to record the healing in the Change Hit Points dialog. Tactical Mind, Lay on Hands on another
// creature and cures without healing behave the same in both modes. The DM flips the switch on a live sheet.
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const admin = { idToken: "owner" };
const WIND = "Second Wind";
const BODY = "Wholeness of Body";
const HANDS = "Lay on Hands";
const POLICY = {
  auto: { defaultOn: true, overrides: {} },
  manual: { defaultOn: true, overrides: { healing: false } },
  allOff: { defaultOn: false, overrides: {} },
  onlyHealing: { defaultOn: false, overrides: { healing: true } },
};
const EDITIONS = {
  "5e-2024": { tag: "r", legacy: false, wind: 3, body: 2, die: 8, mind: true },
  "5e-2014": { tag: "l", legacy: true, wind: 1, body: 1, die: 0, mind: false },
};
// Fields no healing path may touch. Uses and HP are checked separately.
const KEEP = ["progression", "features", "subclass", "spells", "slotsUsed", "spellCasts", "tempHp", "maxHp",
  "exhaustion", "conditions", "concentration", "notes", "abilities", "level", "campaignId", "ruleset"];

const windButton = page => b(page, "Heal with " + WIND).or(b(page, "Use " + WIND));
const bodyButton = page => b(page, "Heal with " + BODY).or(b(page, "Use " + BODY));
const handsButton = page => b(page, "Use " + HANDS);
const row = (page, button) => page.locator(".sh-use").filter({ has: button });
const note = scope => scope.getByTestId("healing-manual-note");
const hpButton = page => page.getByRole("button", { name: /^Hit Points \d+ of \d+/ });
const num = v => v === undefined ? undefined : Number(v.integerValue ?? v.doubleValue);
const counts = v => Object.fromEntries(Object.entries(v?.mapValue?.fields ?? {}).map(([k, x]) => [k, num(x)]));

async function campaign(owner, id, ruleset, automation) {
  // Only fixtures use admin access; the sheet reads the campaign as the signed-in member.
  await request("campaigns/" + id, admin, {
    ownerId: owner.localId, members: [owner.localId], memberNames: {}, name: id, level: 6,
    createdAt: Date.now(), settings: { ruleset, automation },
  });
  return id;
}

async function policy(id, automation) {
  // Another client (the DM) changes the switch while the sheet stays open.
  await request("campaigns/" + id + "?updateMask.fieldPaths=settings.automation", admin, { settings: { automation } });
}

async function seed(owner, id, ruleset, campaignId, kind, { hp, saves = { success: 0, fail: 0 } }) {
  const legacy = EDITIONS[ruleset].legacy;
  const path = "users/" + owner.localId + "/characters/" + id;
  const build = {
    wind: { className: "Fighter", level: 5, subclass: "Champion", features: [WIND], spells: [], savingThrows: ["str", "con"],
      usesUsed: { custom: 2 } },
    body: { className: "Monk", level: 6, subclass: legacy ? "Way of the Open Hand" : "Warrior of the Open Hand",
      features: ["Martial Arts", BODY], spells: [], savingThrows: ["str", "dex"],
      usesUsed: { custom: 2, [legacy ? "Ki Points" : "Focus Points"]: 1 } },
    hands: { className: "Paladin", level: 6, subclass: "Oath of Devotion", features: [HANDS, "Spellcasting"],
      spells: ["Bless"], savingThrows: ["wis", "cha"], usesUsed: { custom: 2 }, slotsUsed: { 1: 1 }, spellCasts: { Bless: 1 } },
  }[kind];
  const initial = await request(path, admin, {
    ownerId: owner.localId, name: id, ruleset, ...(campaignId ? { campaignId } : {}), ...build,
    species: "Human", background: "Soldier", equipment: [], notes: "Keep these notes.", skillProficiencies: [],
    abilities: { str: 16, dex: 16, con: 14, int: 10, wis: 14, cha: 16 },
    maxHp: 52, currentHp: hp, tempHp: 0, ac: 15, speed: 30, exhaustion: 0, deathSaves: saves,
  });
  return { id, path, owner, initial, uses: counts(initial.usesUsed), hp, saves, legacy, ruleset };
}

/** Polls the stored sheet as the player until uses, HP and death saves match; nothing else may change. */
async function settled(sheet, { uses, hp, saves = sheet.saves }) {
  const expected = { ...sheet.uses, ...uses };
  for (let i = 0; ; i++) {
    const saved = await request(sheet.path, sheet.owner);
    const ok = isDeepStrictEqual(counts(saved.usesUsed), expected) && num(saved.currentHp) === hp
      && (saves === null || isDeepStrictEqual(counts(saved.deathSaves), saves));
    if (!ok && i < 60) {
      await delay(100);
      continue;
    }
    assert.deepEqual(counts(saved.usesUsed), expected, sheet.id + ": uses");
    assert.equal(num(saved.currentHp), hp, sheet.id + ": HP");
    if (saves !== null) assert.deepEqual(counts(saved.deathSaves), saves, sheet.id + ": death saves");
    for (const key of KEEP) assert.deepEqual(saved[key], sheet.initial[key], sheet.id + ": " + key);
    sheet.uses = expected;
    sheet.hp = hp;
    // An unchecked step (the ordinary Change Hit Points dialog) sets the baseline for the next one.
    sheet.saves = saves ?? counts(saved.deathSaves);
    return;
  }
}

async function shownHp(page, hp) {
  await page.getByRole("button", { name: new RegExp("^Hit Points " + hp + " of \\d+") }).waitFor();
}

async function hooks(page) {
  await page.evaluate(async () => {
    if (window.healStop) return;
    const { onRoll } = await import("/src/lib/rollEvents.ts");
    window.healEvents = [];
    window.healQueue = [];
    window.healDraws = 0;
    const random = Math.random;
    // Count and steer only the app's dice; everything else keeps real randomness.
    Math.random = () => {
      if (!new Error().stack.includes("/src/lib/dice.ts")) return random();
      window.healDraws++;
      return window.healQueue.length ? window.healQueue.shift() : random();
    };
    window.healStop = onRoll(event => window.healEvents.push(event));
  });
}

/** Queues die faces as [face, sides] and clears the roll log before an action. */
async function arm(page, faces = []) {
  await page.evaluate(values => { window.healQueue = values; window.healEvents = []; window.healDraws = 0; },
    faces.map(([face, sides]) => (face - 0.5) / sides));
}

async function noDice(page, label) {
  await delay(400);
  const { events, draws } = await page.evaluate(() => ({ events: window.healEvents, draws: window.healDraws }));
  assert.deepEqual(events, [], label + ": manual healing emits no roll event");
  assert.equal(draws, 0, label + ": manual healing draws no die");
}

async function rolled(page, label, kind, faces) {
  await page.waitForFunction(() => window.healEvents.length > 0);
  await delay(100);
  const { events, draws, left } = await page.evaluate(() =>
    ({ events: window.healEvents, draws: window.healDraws, left: window.healQueue.length }));
  assert.equal(events.length, 1, label + ": one roll event");
  assert.equal(events[0].kind, kind, label);
  assert.deepEqual(events[0].result.rolls.map(r => [r.value, r.sides]), faces, label);
  assert.equal(draws, faces.length, label + ": no extra die");
  assert.equal(left, 0, label);
}

async function toast(page, label) {
  const t = page.locator(".sh-toast").filter({ hasText: label }).last();
  await t.waitFor();
  const text = await t.innerText();
  const totals = t.locator(".sh-toast-total");
  const total = await totals.count() ? Number(await totals.innerText()) : undefined;
  await b(t, "Close").click();
  return { text, total };
}

async function manualToast(page, label, ...patterns) {
  const { text, total } = await toast(page, label);
  assert.equal(total, undefined, label + ": manual toast shows no rolled total");
  assert.match(text, /Change Hit Points dialog/, label);
  for (const pattern of patterns) assert.match(text, pattern, label);
  return text;
}

async function mode(page, button, expected) {
  await button.and(page.locator(`[data-healing="${expected}"]`)).waitFor();
  const action = await button.getAttribute("aria-label");
  assert.match(action, expected === "manual" ? /^Use / : /^Heal with /);
  // The hint belongs to manual mode only and never lingers after a live switch.
  for (let i = 0; ; i++) {
    const shown = await note(row(page, button)).count();
    if (shown === (expected === "manual" ? 1 : 0)) break;
    assert(i < 40, "healing-manual-note for " + expected);
    await delay(50);
  }
}

async function open(page, sheet) {
  await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
  await page.goto(base + "/sheet/" + sheet.id + "?tab=actions");
  await page.getByRole("heading", { name: sheet.id, exact: true }).waitFor();
  await page.getByText("Actions in combat", { exact: true }).waitFor();
  await hooks(page);
}

/** The manual resolution the toast points to: the ordinary Change Hit Points dialog. */
async function recordHealing(page, amount) {
  await hpButton(page).click();
  const d = page.getByRole("dialog", { name: "Change Hit Points" });
  await d.getByPlaceholder("Amount").fill(String(amount));
  await b(d, "Heal").click();
  await d.waitFor({ state: "hidden" });
}

async function secondWind(page, owner, ruleset, party) {
  const ed = EDITIONS[ruleset];
  await policy(party, POLICY.manual);
  // Dying fighter: manual Second Wind must not revive or clear death saves.
  const sheet = await seed(owner, "Wind-" + ed.tag + "-" + owner.localId.slice(0, 5), ruleset, party, "wind",
    { hp: 0, saves: { success: 1, fail: 2 } });
  await open(page, sheet);
  const heal = windButton(page);
  await mode(page, heal, "manual");
  assert.equal((await heal.innerText()).trim(), "Use");
  await shot(page, "wind-manual-" + ed.tag, row(page, heal));

  await arm(page);
  await heal.click();
  await manualToast(page, WIND, /1 use expended/, /1d10\s*\+\s*5/);
  await noDice(page, WIND);
  await settled(sheet, { uses: { [WIND]: 1 }, hp: 0 });
  await shownHp(page, 0);

  // The player rolls at the table and records the result; the use is not spent twice.
  await recordHealing(page, 9);
  await settled(sheet, { uses: {}, hp: 9, saves: null });
  await shownHp(page, 9);

  if (ed.mind) {
    // Tactical Mind is not healing: it still rolls its d10 with the switch off.
    await b(page, "Tactical Mind").click();
    const d = page.getByRole("dialog", { name: "Tactical Mind", exact: true });
    await d.getByRole("spinbutton", { name: "Points needed", exact: true }).fill("3");
    await arm(page, [[7, 10]]);
    await b(d, "Roll Tactical Mind").click();
    await d.waitFor({ state: "hidden" });
    await rolled(page, "Tactical Mind", "other", [[7, 10]]);
    assert.equal((await toast(page, "Tactical Mind")).total, 7);
    await settled(sheet, { uses: { [WIND]: 2 }, hp: 9 });
  }

  // DM turns healing back on: the open sheet follows without a reload.
  await policy(party, POLICY.auto);
  await mode(page, heal, "auto");
  assert.match(await heal.innerText(), /1d10\s*\+\s*5/);
  if (ed.legacy) {
    // A counter correction stays a counter correction.
    await b(page, WIND + " 1 expended").click();
    await settled(sheet, { uses: { [WIND]: 0 }, hp: 9 });
  }
  await arm(page, [[4, 10]]);
  await heal.click();
  await rolled(page, WIND, "hp", [[4, 10]]);
  assert.equal((await toast(page, WIND)).total, 9);
  await settled(sheet, { uses: { [WIND]: ed.legacy ? 1 : 3 }, hp: 18 });
  await shownHp(page, 18);

  await policy(party, POLICY.manual);
  await mode(page, heal, "manual");
}

async function wholenessOfBody(page, owner, ruleset, party) {
  const ed = EDITIONS[ruleset];
  await policy(party, POLICY.manual);
  const sheet = await seed(owner, "Body-" + ed.tag + "-" + owner.localId.slice(0, 5), ruleset, party, "body", { hp: 10 });
  await open(page, sheet);
  const heal = bodyButton(page);
  await mode(page, heal, "manual");
  assert.equal((await heal.innerText()).trim(), "Use");
  await shot(page, "body-manual-" + ed.tag, row(page, heal));

  await arm(page);
  await heal.click();
  await manualToast(page, BODY, /1 use expended/,
    ed.legacy ? /Record 18 HP in the Change Hit Points dialog/ : /Roll 1d8\s*\+\s*2 yourself/);
  await noDice(page, BODY);
  // Focus/Ki Points stay as seeded: only the Wholeness counter moves.
  await settled(sheet, { uses: { [BODY]: 1 }, hp: 10 });
  await shownHp(page, 10);

  await policy(party, POLICY.auto);
  await mode(page, heal, "auto");
  assert.equal((await heal.innerText()).trim(), "Heal");
  if (ed.legacy) {
    await b(page, BODY + " 1 expended").click();
    await settled(sheet, { uses: { [BODY]: 0 }, hp: 10 });
  }
  await arm(page, ed.legacy ? [] : [[5, 8]]);
  await heal.click();
  if (ed.legacy) {
    // 2014: a fixed 3 × Monk level, no die even when automatic.
    assert.equal((await toast(page, BODY)).total, 18);
    await noDice(page, BODY + " 2014");
  } else {
    await rolled(page, BODY, "hp", [[5, 8]]);
    assert.equal((await toast(page, BODY)).total, 7);
  }
  await settled(sheet, { uses: { [BODY]: ed.legacy ? 1 : 2 }, hp: ed.legacy ? 28 : 17 });
  await shownHp(page, ed.legacy ? 28 : 17);
}

async function handsDialog(page, expected) {
  await handsButton(page).and(page.locator(`[data-healing="${expected}"]`)).click();
  const d = page.getByRole("dialog", { name: HANDS, exact: true });
  await d.and(page.locator(`[data-healing="${expected}"]`)).waitFor();
  assert(await d.getByRole("radio", { name: "Another creature", exact: true }).isChecked());
  return d;
}

async function confirmHands(page, d) {
  await b(d, "Confirm").click();
  await d.waitFor({ state: "hidden" });
}

async function layOnHands(page, owner, ruleset, party) {
  const ed = EDITIONS[ruleset];
  await policy(party, POLICY.manual);
  // 2014 at 0 HP with failed saves; 2024 wounded and stable.
  const hp = ed.legacy ? 0 : 11;
  const sheet = await seed(owner, "Hands-" + ed.tag + "-" + owner.localId.slice(0, 5), ruleset, party, "hands",
    { hp, saves: ed.legacy ? { success: 1, fail: 2 } : { success: 0, fail: 0 } });
  await open(page, sheet);

  // Self healing off: points only, the hint appears for Myself only.
  let d = await handsDialog(page, "manual");
  assert.equal(await note(d).count(), 0, "no hint while healing another creature");
  await d.getByRole("radio", { name: "Myself", exact: true }).check();
  await note(d).waitFor();
  await d.getByRole("spinbutton", { name: "HP to restore", exact: true }).fill("5");
  await shot(page, "hands-manual-" + ed.tag, d);
  await arm(page);
  await confirmHands(page, d);
  await manualToast(page, HANDS, /5 points spent/, /Record 5 HP in the Change Hit Points dialog/, /25 points remaining/);
  await noDice(page, HANDS);
  await settled(sheet, { uses: { [HANDS]: 5 }, hp });
  await shownHp(page, hp);

  // Another creature: unchanged in both modes – the player records the target's HP.
  d = await handsDialog(page, "manual");
  await d.getByRole("spinbutton", { name: "HP to restore", exact: true }).fill("4");
  await confirmHands(page, d);
  assert.match((await toast(page, HANDS)).text, /4 HP to record on the target/);
  await settled(sheet, { uses: { [HANDS]: 9 }, hp });

  // A cure on oneself without healing spends the same 5 points as before.
  d = await handsDialog(page, "manual");
  await d.getByRole("radio", { name: "Myself", exact: true }).check();
  if (ed.legacy) await d.getByRole("spinbutton", { name: "Diseases", exact: true }).fill("1");
  else await d.getByRole("checkbox", { name: "Poisoned", exact: true }).check();
  await confirmHands(page, d);
  await toast(page, HANDS);
  await noDice(page, HANDS + " cure");
  await settled(sheet, { uses: { [HANDS]: 14 }, hp });

  // Live switch on: self healing applies directly again and revives at 0 HP.
  await policy(party, POLICY.auto);
  d = await handsDialog(page, "auto");
  await d.getByRole("radio", { name: "Myself", exact: true }).check();
  assert.equal(await note(d).count(), 0, "no manual hint when automatic");
  await d.getByRole("spinbutton", { name: "HP to restore", exact: true }).fill("3");
  await confirmHands(page, d);
  assert.match((await toast(page, HANDS)).text, /\+3 HP/);
  await settled(sheet, { uses: { [HANDS]: 17 }, hp: hp + 3, saves: { success: 0, fail: 0 } });
  await shownHp(page, hp + 3);

  // And off again while the button is already on screen.
  await policy(party, POLICY.manual);
  await handsButton(page).and(page.locator('[data-healing="manual"]')).waitFor();
}

async function gates(page, owner, ruleset) {
  const ed = EDITIONS[ruleset];
  // "All off" also covers healing; an explicit healing exception wins over the baseline.
  const party = await campaign(owner, "heal-gates-" + ed.tag + "-" + owner.localId, ruleset, POLICY.allOff);
  const sheet = await seed(owner, "Gate-" + ed.tag + "-" + owner.localId.slice(0, 5), ruleset, party, "wind", { hp: 30 });
  await open(page, sheet);
  await mode(page, windButton(page), "manual");
  await policy(party, POLICY.onlyHealing);
  await mode(page, windButton(page), "auto");
  await policy(party, POLICY.manual);
  await mode(page, windButton(page), "manual");
}

async function solo(page, owner, ruleset) {
  const ed = EDITIONS[ruleset];
  const sheet = await seed(owner, "Solo-" + ed.tag + "-" + owner.localId.slice(0, 5), ruleset, null, "wind", { hp: 20 });
  await open(page, sheet);
  const heal = windButton(page);
  await mode(page, heal, "auto");
  await arm(page, [[6, 10]]);
  await heal.click();
  await rolled(page, "solo " + WIND, "hp", [[6, 10]]);
  assert.equal((await toast(page, WIND)).total, 11);
  await settled(sheet, { uses: { [WIND]: 1 }, hp: 31 });
}

async function demo(page) {
  await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
  await page.goto(base + "/sheet/demo?tab=actions");
  await page.getByRole("heading", { name: "Brann Eisenfaust", exact: true }).waitFor();
  await hooks(page);
  const heal = windButton(page);
  await mode(page, heal, "auto");
  await hpButton(page).click();
  const d = page.getByRole("dialog", { name: "Change Hit Points" });
  await d.getByPlaceholder("Amount").fill("20");
  await b(d, "Damage").click();
  await d.waitFor({ state: "hidden" });
  await shownHp(page, 29);
  await arm(page, [[3, 10]]);
  await heal.click();
  await rolled(page, "demo " + WIND, "hp", [[3, 10]]);
  assert.equal((await toast(page, WIND)).total, 8);
  await shownHp(page, 37);
}

try {
  for (const [width, ruleset] of [[1440, "5e-2024"], [390, "5e-2014"]]) {
    const [page, owner] = await account("healing-" + width, width);
    await page.locator("select.locale-switch").selectOption("en");
    const party = await campaign(owner, "heal-party-" + EDITIONS[ruleset].tag + "-" + owner.localId, ruleset, POLICY.manual);
    await secondWind(page, owner, ruleset, party);
    await wholenessOfBody(page, owner, ruleset, party);
    await layOnHands(page, owner, ruleset, party);
    await gates(page, owner, ruleset);
    await solo(page, owner, ruleset);
    if (width === 1440) await demo(page);
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log("Healing benefits passed: manual Second Wind, Wholeness of Body and self Lay on Hands spend only uses/points "
    + "without dice, HP or death save changes; Change Hit Points dialog resolution; live campaign switches; Tactical Mind, "
    + "other-target and cure choices unchanged; automatic solo, demo and campaign paths in 2014 and 2024 at 390 and 1440.");
} finally {
  await browser.close();
}
