// Signed-in demo-tavern only. Pass ../shots/metabolism-healing as argv[2].
// Campaign switch "healing" (automation area) for the 2024 Monk's Uncanny Metabolism.
// On (default, solo and demo included): the Martial Arts die is rolled and HP and death saves change as before.
// Off, or a campaign the sheet cannot read: the choice still restores every spent Focus Point and marks the
// once-per-Long-Rest use, but rolls no die, emits no roll event and leaves HP and death saves alone; the dialog and
// the toast tell the player to roll separately and record the healing in the Change Hit Points dialog.
// Perfect Focus, the 2014 Perfect Self and a mixed Barbarian/Monk initiative (Persistent Rage) behave the same in
// both modes. The DM flips the switch while the Monk initiative dialog is open.
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const admin = { idToken: "owner" };
const MET = "Uncanny Metabolism";
const FOCUS = "Perfect Focus";
const SELF = "Perfect Self";
const PERSISTENT = "Persistent Rage";
const ACTION = "Monk initiative";
const POLICY = {
  auto: { defaultOn: true, overrides: {} },
  manual: { defaultOn: true, overrides: { healing: false } },
  allOff: { defaultOn: false, overrides: {} },
  onlyHealing: { defaultOn: false, overrides: { healing: true } },
};
// Fields no Monk initiative path may touch. Uses, HP and death saves are checked separately.
const KEEP = ["progression", "features", "subclass", "spells", "tempHp", "maxHp", "exhaustion", "conditions",
  "concentration", "notes", "abilities", "level", "campaignId", "ruleset", "className"];

const dialog = (page, name = ACTION) => page.getByRole("dialog", { name, exact: true });
const note = scope => scope.getByTestId("metabolism-manual-note");
const hpButton = page => page.getByRole("button", { name: /^Hit Points \d+ of \d+/ });
const num = v => v === undefined ? undefined : Number(v.integerValue ?? v.doubleValue);
const counts = v => Object.fromEntries(Object.entries(v?.mapValue?.fields ?? {}).map(([k, x]) => [k, num(x)]));
const tag = (owner, id) => id + "-" + owner.localId.slice(0, 5);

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

/**
 * Seeds a Monk, optionally multiclassed. monk = Monk level, other = { className, level, ... } for the first class.
 * uses holds the seeded counters; the custom counter proves unrelated uses survive.
 */
async function seed(owner, id, { campaignId = null, legacy = false, monk, other, uses, hp, maxHp = 52,
  saves = { success: 0, fail: 0 } }) {
  const ruleset = legacy ? "5e-2014" : "5e-2024";
  const path = "users/" + owner.localId + "/characters/" + id;
  const monkBuild = { features: ["Martial Arts"], spells: [],
    ...(monk >= 3 && { subclass: legacy ? "Way of the Open Hand" : "Warrior of the Open Hand" }) };
  const build = other ? {
    className: other.className, savingThrows: other.savingThrows, features: other.features, spells: [],
    ...(other.subclass && { subclass: other.subclass }),
    progression: { order: [other.className, "Monk"], levels: { [other.className]: other.level, Monk: monk },
      last: "Monk", secondary: { Monk: monkBuild } },
  } : { ...monkBuild, className: "Monk", savingThrows: ["str", "dex"] };
  const initial = await request(path, admin, {
    ownerId: owner.localId, name: id, ruleset, ...(campaignId ? { campaignId } : {}), ...build,
    level: monk + (other?.level ?? 0), species: "Elf", background: "Soldier", equipment: [], notes: "Keep these notes.",
    skillProficiencies: [], abilities: { str: 16, dex: 16, con: 14, int: 10, wis: 16, cha: 10 },
    maxHp, currentHp: hp, tempHp: 0, ac: 16, speed: 30, exhaustion: 0, deathSaves: saves,
    usesUsed: { custom: 2, ...uses },
  });
  return { id, path, owner, initial, uses: counts(initial.usesUsed), hp, saves, legacy, monk };
}

/** Polls the stored sheet as the player until uses, HP and death saves match; nothing else may change. */
async function settled(sheet, { uses = {}, hp = sheet.hp, saves = sheet.saves }) {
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

/** The Focus Point pips (Monk level 8 or lower) or the counter (above) show what is stored. */
async function shownFocus(page, sheet, spent) {
  if (sheet.monk > 8) {
    const input = page.getByRole("spinbutton", { name: "Focus Points remaining", exact: true });
    const left = String(sheet.monk - spent);
    for (let i = 0; i < 50 && await input.inputValue() !== left; i++) await delay(100);
    assert.equal(await input.inputValue(), left, sheet.id + ": Focus counter");
    return;
  }
  for (let n = 1; n <= sheet.monk; n++) {
    await b(page, "Focus Points " + n + (n <= spent ? " expended" : " available")).waitFor();
  }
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
  assert.deepEqual(events, [], label + ": no roll event");
  assert.equal(draws, 0, label + ": no die drawn");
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

async function toast(page, label, { dismiss = true } = {}) {
  const t = page.locator(".sh-toast").filter({ hasText: label }).last();
  await t.waitFor();
  const text = await t.innerText();
  const totals = t.locator(".sh-toast-total");
  const total = await totals.count() ? Number(await totals.innerText()) : undefined;
  if (dismiss) await b(t, "Close").click();
  return { text, total };
}

async function manualToast(page, formula, options) {
  const { text, total } = await toast(page, MET, options);
  assert.equal(total, undefined, "manual Metabolism toast shows no rolled total");
  assert.match(text, /Change Hit Points dialog/);
  assert.match(text, formula);
}

async function open(page, sheet) {
  await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
  await page.goto(base + "/sheet/" + sheet.id + "?tab=actions");
  await page.getByRole("heading", { name: sheet.id, exact: true }).waitFor();
  await page.getByText("Actions in combat", { exact: true }).waitFor();
  await hooks(page);
}

async function picker(page) {
  await b(page, ACTION).click();
  const d = dialog(page);
  await d.waitFor();
  return d;
}

async function choose(d, button) {
  await b(d, button).click();
  await d.waitFor({ state: "hidden" });
}

/** The Metabolism button carries the mode; the hint belongs to manual mode only and never lingers. */
async function mode(d, expected) {
  await b(d, MET).and(d.locator(`[data-healing="${expected}"]`)).waitFor();
  for (let i = 0; ; i++) {
    const shown = await note(d).count();
    if (shown === (expected === "manual" ? 1 : 0)) break;
    assert(i < 40, "metabolism-manual-note for " + expected);
    await delay(50);
  }
  if (expected === "manual") assert.match(await note(d).innerText(), /Change Hit Points dialog/);
}

/** The manual resolution the toast points to: the ordinary Change Hit Points dialog. */
async function recordHealing(page, amount) {
  await hpButton(page).click();
  const d = page.getByRole("dialog", { name: "Change Hit Points" });
  await d.getByPlaceholder("Amount").fill(String(amount));
  await b(d, "Heal").click();
  await d.waitFor({ state: "hidden" });
}

/** Dying Monk 2: DM turns healing off while the dialog is open; Focus returns, HP and saves stay. */
async function manual(page, owner, party, width) {
  await policy(party, POLICY.auto);
  const sheet = await seed(owner, tag(owner, "Met-manual"), { campaignId: party, monk: 2,
    uses: { "Focus Points": 2 }, hp: 0, saves: { success: 1, fail: 2 } });
  await open(page, sheet);
  const d = await picker(page);
  await mode(d, "auto");
  await policy(party, POLICY.manual);
  await mode(d, "manual");
  assert.match(await d.innerText(), /1d6\s*\+\s*2/);
  await shot(page, "metabolism-manual-" + width, d);

  await arm(page);
  await choose(d, MET);
  await manualToast(page, /1d6\s*\+\s*2/);
  await noDice(page, "manual " + MET);
  await settled(sheet, { uses: { "Focus Points": 0, [MET]: 1 }, hp: 0 });
  await shownHp(page, 0);
  await shownFocus(page, sheet, 0);

  // The player rolls at the table and records the result; nothing is spent or marked twice.
  await recordHealing(page, 5);
  await settled(sheet, { hp: 5, saves: null });
  await shownHp(page, 5);
  await b(page, "Focus Points 1 available").click();
  await settled(sheet, { uses: { "Focus Points": 1 } });
  const used = await picker(page);
  assert(await b(used, MET).isDisabled(), "once per Long Rest in manual mode too");
  await choose(used, "Close");
}

/** Dying Monk 2: DM turns healing on while the dialog is open; the roll heals and revives as before. */
async function automatic(page, owner, party) {
  await policy(party, POLICY.manual);
  const sheet = await seed(owner, tag(owner, "Met-auto"), { campaignId: party, monk: 2,
    uses: { "Focus Points": 1 }, hp: 0, saves: { success: 2, fail: 1 } });
  await open(page, sheet);
  const d = await picker(page);
  await mode(d, "manual");
  await policy(party, POLICY.auto);
  await mode(d, "auto");
  await arm(page, [[4, 6]]);
  await choose(d, MET);
  await rolled(page, MET, "hp", [[4, 6]]);
  assert.equal((await toast(page, MET)).total, 6);
  await settled(sheet, { uses: { "Focus Points": 0, [MET]: 1 }, hp: 6, saves: { success: 0, fail: 0 } });
  await shownHp(page, 6);

  await policy(party, POLICY.manual);
  const after = await picker(page);
  // A spent use still reflects the DM's mode, but no longer offers manual healing.
  const spent = b(after, MET).and(after.locator('[data-healing="manual"]'));
  await spent.waitFor();
  assert(await spent.isDisabled());
  assert.match(await spent.innerText(), /already used/i);
  assert.equal(await note(after).count(), 0, "no manual healing prompt for a spent use");
  await choose(after, "Close");
}

/** "All off" covers healing, an explicit exception wins, and a campaign the sheet cannot read is manual. */
async function gates(page, owner) {
  const party = await campaign(owner, "met-gates-" + owner.localId, "5e-2024", POLICY.allOff);
  const sheet = await seed(owner, tag(owner, "Met-gate"), { campaignId: party, monk: 2,
    uses: { "Focus Points": 1 }, hp: 30 });
  await open(page, sheet);
  const d = await picker(page);
  await mode(d, "manual");
  await policy(party, POLICY.onlyHealing);
  await mode(d, "auto");
  await policy(party, POLICY.manual);
  await mode(d, "manual");
  await choose(d, "Close");

  const missing = await seed(owner, tag(owner, "Met-missing"), { campaignId: "met-missing-" + owner.localId, monk: 2,
    uses: { "Focus Points": 2 }, hp: 30 });
  await open(page, missing);
  const m = await picker(page);
  await mode(m, "manual");
  await arm(page);
  await choose(m, MET);
  await manualToast(page, /1d6\s*\+\s*2/);
  await noDice(page, "inaccessible campaign");
  await settled(missing, { uses: { "Focus Points": 0, [MET]: 1 }, hp: 30 });
}

async function solo(page, owner) {
  const sheet = await seed(owner, tag(owner, "Met-solo"), { monk: 2, uses: { "Focus Points": 1 }, hp: 10 });
  await open(page, sheet);
  const d = await picker(page);
  await mode(d, "auto");
  await arm(page, [[3, 6]]);
  await choose(d, MET);
  await rolled(page, "solo " + MET, "hp", [[3, 6]]);
  assert.equal((await toast(page, MET)).total, 5);
  await settled(sheet, { uses: { "Focus Points": 0, [MET]: 1 }, hp: 15 });
  await shownHp(page, 15);
}

/** Monk 15 / Rogue 1 with healing off: Perfect Focus is unchanged, then Metabolism restores without healing. */
async function perfectFocus(page, owner, party) {
  await policy(party, POLICY.manual);
  const sheet = await seed(owner, tag(owner, "Met-focus"), { campaignId: party, monk: 15, hp: 51,
    other: { className: "Rogue", level: 1, savingThrows: ["dex", "int"], features: ["Sneak Attack"] },
    uses: { "Focus Points": 12 } });
  await open(page, sheet);
  const three = await picker(page);
  await mode(three, "manual");
  assert.equal(await b(three, SELF).count(), 0);
  assert.equal(await b(three, FOCUS).innerText(), "+1 Focus Point");
  await arm(page);
  await choose(three, FOCUS);
  await noDice(page, FOCUS);
  await settled(sheet, { uses: { "Focus Points": 11 } }); // Three to four, not three plus four.
  await shownFocus(page, sheet, 11);

  const four = await picker(page);
  assert(await b(four, FOCUS).isDisabled());
  await mode(four, "manual");
  await arm(page);
  await choose(four, MET);
  await manualToast(page, /1d10\s*\+\s*15/); // Monk 15, not total level 16.
  await noDice(page, "manual " + MET + " at Monk 15");
  await settled(sheet, { uses: { "Focus Points": 0, [MET]: 1 }, hp: 51 });
  await shownFocus(page, sheet, 0);
}

/** 2014 Monk 20: no Metabolism, no hint; Perfect Self still returns four Ki with healing off. */
async function perfectSelf(page, owner) {
  const party = await campaign(owner, "met-legacy-" + owner.localId, "5e-2014", POLICY.manual);
  const sheet = await seed(owner, tag(owner, "Met-self"), { campaignId: party, legacy: true, monk: 20,
    uses: { "Ki Points": 20 }, hp: 10 });
  await open(page, sheet);
  const d = await picker(page);
  assert.equal(await b(d, MET).count(), 0);
  assert.equal(await note(d).count(), 0);
  await arm(page);
  await choose(d, SELF);
  await noDice(page, SELF);
  await settled(sheet, { uses: { "Ki Points": 16 }, hp: 10 });
}

/** Monk 2 / Barbarian 15 with healing off: the initiative roll, manual Metabolism and Persistent Rage all work. */
async function mixedRage(page, owner, party) {
  await policy(party, POLICY.manual);
  const sheet = await seed(owner, tag(owner, "Met-rage"), { campaignId: party, monk: 2, hp: 40,
    other: { className: "Barbarian", level: 15, savingThrows: ["str", "con"], features: ["Rage"],
      subclass: "Path of the Berserker" },
    uses: { "Focus Points": 1, Rage: 5 } });
  await open(page, sheet);
  await arm(page);
  await page.locator("button.sh-stat").filter({ hasText: "Initiative" }).click();
  const monk = dialog(page);
  await monk.waitFor();
  const { events } = await page.evaluate(() => ({ events: window.healEvents }));
  assert.deepEqual(events.map(event => event.kind), ["initiative"], "the initiative roll itself is unchanged");
  assert.equal(await dialog(page, PERSISTENT).count(), 0, "one recovery dialog at a time");
  await mode(monk, "manual");
  await arm(page);
  await choose(monk, MET);
  // The next initiative dialog is already modal; do not click through its backdrop.
  await manualToast(page, /1d6\s*\+\s*2/, { dismiss: false });
  const rage = dialog(page, PERSISTENT);
  await rage.waitFor();
  await choose(rage, "Regain all uses");
  await noDice(page, "manual " + MET + " with Persistent Rage");
  await settled(sheet, { uses: { "Focus Points": 0, [MET]: 1, Rage: 0, [PERSISTENT]: 1 }, hp: 40 });
}

/** German UI: translated rule term on the button, the same mode attribute and a German hint. */
async function german(page, owner, party) {
  await policy(party, POLICY.manual);
  const sheet = await seed(owner, tag(owner, "Met-de"), { campaignId: party, monk: 2,
    uses: { "Focus Points": 1 }, hp: 20 });
  await page.locator("select.locale-switch").selectOption("de");
  await page.goto(base + "/sheet/" + sheet.id + "?tab=actions");
  await page.getByRole("heading", { name: sheet.id, exact: true }).waitFor();
  await b(page, "Mönch-Initiative").click();
  const d = dialog(page, "Initiative des Mönchs");
  await d.waitFor();
  await b(d, "Unglaublicher Stoffwechsel").and(d.locator('[data-healing="manual"]')).waitFor();
  assert.match(await note(d).innerText(), /Trefferpunkte ändern/);
  await shot(page, "metabolism-manual-de", d);
  await choose(d, "Schließen");
  await settled(sheet, {});
  await page.locator("select.locale-switch").selectOption("en");
}

try {
  for (const width of [1440, 390]) {
    const [page, owner] = await account("metabolism-" + width, width);
    await page.locator("select.locale-switch").selectOption("en");
    const party = await campaign(owner, "met-party-" + owner.localId, "5e-2024", POLICY.manual);
    await manual(page, owner, party, width);
    await automatic(page, owner, party);
    await gates(page, owner);
    await solo(page, owner);
    await perfectFocus(page, owner, party);
    await perfectSelf(page, owner);
    await mixedRage(page, owner, party);
    if (width === 390) await german(page, owner, party);
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log("Metabolism healing passed: manual and inaccessible-campaign Uncanny Metabolism restore Focus and mark "
    + "the use without dice, HP or death save changes; Change Hit Points dialog resolution; live campaign switches in "
    + "the open dialog; automatic solo and campaign healing; Perfect Focus, Perfect Self and Persistent Rage unchanged; "
    + "German labels; 390 and 1440.");
} finally {
  await browser.close();
}
