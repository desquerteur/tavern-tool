// Signed-in demo-tavern only. Pass ../shots/temporary-hp as argv[2].
// Campaign switch "temporaryHp" (automation area): Orc Adrenaline Rush and Ranger Tireless (2024).
// On (default, solo included): Rush grants Proficiency Bonus temporary HP through its keep/replace dialog and Tireless
// rolls 1d8 + Wisdom as before. Off, or while the campaign is unavailable: the trigger only spends one use – no dialog,
// no dice, no roll event, existing temporary HP untouched – and the toast points to the Change Hit Points dialog.
// The DM flips the switch on a live sheet; a choice made under the old policy is rejected and a paid Tireless roll is
// not refunded. The "healing" area stays independent.
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const admin = { idToken: "owner" };
const RUSH = "Adrenaline Rush";
const TIRELESS = "Tireless";
const POLICY = {
  auto: { defaultOn: true, overrides: {} },
  manual: { defaultOn: true, overrides: { temporaryHp: false } },
  allOff: { defaultOn: false, overrides: {} },
  onlyTemporaryHp: { defaultOn: false, overrides: { temporaryHp: true } },
  healingOff: { defaultOn: true, overrides: { healing: false } },
};
// Fields no temporary HP path may touch. Uses, current HP and temporary HP are checked separately.
const KEEP = ["progression", "features", "subclass", "spells", "slotsUsed", "spellCasts", "maxHp", "exhaustion",
  "conditions", "concentration", "notes", "abilities", "level", "campaignId", "ruleset", "species", "speed"];
const BASE_USES = { custom: 2 };

const LABEL = {
  [RUSH]: { auto: "Use " + RUSH, manual: "Spend " + RUSH + " use" },
  [TIRELESS]: { auto: "Use " + TIRELESS, manual: "Spend " + TIRELESS + " use" },
};
const trigger = (page, feature) => b(page, LABEL[feature].auto).or(b(page, LABEL[feature].manual));
const row = (page, feature) => page.locator(".sh-use").filter({ has: trigger(page, feature) });
const note = scope => scope.getByTestId("temporary-hp-manual-note");
const dialog = (page, feature) => page.getByRole("dialog", { name: feature, exact: true });
const hpButton = page => page.getByRole("button", { name: /^Hit Points \d+ of \d+/ });
const num = v => v === undefined ? undefined : Number(v.integerValue ?? v.doubleValue);
const counts = v => Object.fromEntries(Object.entries(v?.mapValue?.fields ?? {}).map(([k, x]) => [k, num(x)]));

async function campaign(owner, id, automation) {
  // Only fixtures use admin access; the sheet reads the campaign as the signed-in member.
  await request("campaigns/" + id, admin, {
    ownerId: owner.localId, members: [owner.localId], memberNames: {}, name: id, level: 5,
    createdAt: Date.now(), settings: { ruleset: "5e-2024", automation },
  });
  return id;
}

async function policy(id, automation) {
  // Another client (the DM) changes the switch while the sheet stays open.
  await request("campaigns/" + id + "?updateMask.fieldPaths=settings.automation", admin, { settings: { automation } });
}

async function seed(owner, id, campaignId, kind, { hp, temp }) {
  const path = "users/" + owner.localId + "/characters/" + id;
  const build = {
    // Orc Warlock 5: Proficiency Bonus 3 → 3 uses and 3 temporary HP per Adrenaline Rush.
    rush: { species: "Orc", className: "Warlock", level: 5, features: ["Pact Magic"], spells: ["Light", "Armor of Agathys"],
      savingThrows: ["wis", "cha"], abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 10, cha: 16 }, background: "Sage" },
    // Elf Ranger 10, Wisdom 16: 3 uses of 1d8+3.
    tireless: { species: "Elf", className: "Ranger", level: 10, subclass: "Hunter", features: ["Favored Enemy", TIRELESS],
      spells: ["Alarm"], savingThrows: ["str", "dex"], abilities: { str: 10, dex: 16, con: 14, int: 10, wis: 16, cha: 10 },
      background: "Soldier", slotsUsed: { 1: 1 } },
    // Orc Ranger 10 carries both triggers for the policy gates and the solo sheet.
    both: { species: "Orc", className: "Ranger", level: 10, subclass: "Hunter", features: ["Favored Enemy", TIRELESS],
      spells: ["Alarm"], savingThrows: ["str", "dex"], abilities: { str: 10, dex: 16, con: 14, int: 10, wis: 16, cha: 10 },
      background: "Soldier" },
  }[kind];
  const initial = await request(path, admin, {
    ownerId: owner.localId, name: id, ruleset: "5e-2024", ...(campaignId ? { campaignId } : {}), ...build,
    equipment: [], notes: "Keep these notes.", skillProficiencies: [],
    maxHp: 52, currentHp: hp, tempHp: temp, ac: 14, speed: 30, exhaustion: 0, usesUsed: BASE_USES,
  });
  return { id, path, owner, initial, uses: { ...BASE_USES }, hp, temp };
}

/** Polls the stored sheet as the player until uses and temporary HP match; current HP and the rest never change. */
async function settled(sheet, { uses = {}, temp = sheet.temp }) {
  const expected = { ...sheet.uses, ...uses };
  for (let i = 0; ; i++) {
    const saved = await request(sheet.path, sheet.owner);
    const ok = isDeepStrictEqual(counts(saved.usesUsed), expected) && num(saved.tempHp) === temp;
    if (!ok && i < 60) {
      await delay(100);
      continue;
    }
    assert.deepEqual(counts(saved.usesUsed), expected, sheet.id + ": uses");
    assert.equal(num(saved.tempHp), temp, sheet.id + ": temporary HP");
    assert.equal(num(saved.currentHp), sheet.hp, sheet.id + ": current HP");
    for (const key of KEEP) assert.deepEqual(saved[key], sheet.initial[key], sheet.id + ": " + key);
    sheet.uses = expected;
    sheet.temp = temp;
    return;
  }
}

async function shownTemp(page, temp) {
  await page.getByText("+" + temp + " temp", { exact: true }).waitFor();
}

async function hooks(page) {
  await page.evaluate(async () => {
    if (window.tempStop) return;
    const { onRoll } = await import("/src/lib/rollEvents.ts");
    window.tempEvents = [];
    window.tempQueue = [];
    window.tempDraws = 0;
    const random = Math.random;
    // Count and steer only the app's dice; everything else keeps real randomness.
    Math.random = () => {
      if (!new Error().stack.includes("/src/lib/dice.ts")) return random();
      window.tempDraws++;
      return window.tempQueue.length ? window.tempQueue.shift() : random();
    };
    window.tempStop = onRoll(event => window.tempEvents.push(event));
  });
}

/** Queues die faces as [face, sides] and clears the roll log before an action. */
async function arm(page, faces = []) {
  await page.evaluate(values => { window.tempQueue = values; window.tempEvents = []; window.tempDraws = 0; },
    faces.map(([face, sides]) => (face - 0.5) / sides));
}

async function noDice(page, label) {
  await delay(400);
  const { events, draws } = await page.evaluate(() => ({ events: window.tempEvents, draws: window.tempDraws }));
  assert.deepEqual(events, [], label + ": no roll event");
  assert.equal(draws, 0, label + ": no die drawn");
}

async function rolled(page, label, faces) {
  await page.waitForFunction(() => window.tempEvents.length > 0);
  await delay(100);
  const { events, draws, left } = await page.evaluate(() =>
    ({ events: window.tempEvents, draws: window.tempDraws, left: window.tempQueue.length }));
  assert.equal(events.length, 1, label + ": one roll event");
  assert.equal(events[0].kind, "hp", label);
  assert.deepEqual(events[0].result.rolls.map(r => [r.value, r.sides]), faces, label);
  assert.equal(draws, faces.length, label + ": no extra die");
  assert.equal(left, 0, label);
  return events[0].result.total;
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
  assert.match(text, /1 use expended/, label);
  assert.match(text, /Change Hit Points dialog/, label);
  for (const pattern of patterns) assert.match(text, pattern, label);
  return text;
}

/** Waits until the trigger reflects the policy: label, data attribute and the manual hint, without a reload. */
async function mode(page, feature, expected) {
  const button = b(page, LABEL[feature][expected]).and(page.locator(`[data-temporary-hp="${expected}"]`));
  await button.waitFor();
  const other = LABEL[feature][expected === "manual" ? "auto" : "manual"];
  assert.equal(await b(page, other).count(), 0, feature + ": only the " + expected + " trigger");
  // The hint belongs to manual mode only and never lingers after a live switch.
  for (let i = 0; ; i++) {
    const shown = await note(row(page, feature)).count();
    if (shown === (expected === "manual" ? 1 : 0)) break;
    assert(i < 40, "temporary-hp-manual-note for " + feature + " " + expected);
    await delay(50);
  }
  return button;
}

async function open(page, sheet) {
  await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
  await page.goto(base + "/sheet/" + sheet.id + "?tab=actions");
  await page.getByRole("heading", { name: sheet.id, exact: true }).waitFor();
  await page.getByText("Actions in combat", { exact: true }).waitFor();
  await hooks(page);
}

/** A manual spend: one write, no dialog, no dice. */
async function spendManually(page, feature) {
  const button = await mode(page, feature, "manual");
  await arm(page);
  await button.click();
  await delay(200);
  assert.equal(await dialog(page, feature).count(), 0, feature + ": manual spend opens no dialog");
}

/** The manual resolution the toast points to: the ordinary Change Hit Points dialog. */
async function recordTemp(page, amount) {
  await hpButton(page).click();
  const d = page.getByRole("dialog", { name: "Change Hit Points" });
  await d.getByRole("spinbutton", { name: "Temporary Hit Points" }).fill(String(amount));
  await b(d, "Set temporary HP").click();
  await d.waitFor({ state: "hidden" });
}

/**
 * The DM switches to manual while an automatic choice is still open – never an automatic grant. Two races:
 * the switch reaches the open dialog first (Rush turns into a manual dialog with the hint and a single spend button,
 * the Tireless Replace button is disabled), or the click reaches the transaction first (Rush keeps its dialog with a
 * status notice, the Tireless offer closes with "Temporary HP not replaced").
 */
async function staleChoice(page, party, d, choice, close) {
  await policy(party, POLICY.manual);
  // No wait for the snapshot: the click should usually reach the transaction under the old client state.
  await b(d, choice).click({ timeout: 1500 }).catch(error => {
    if (error.name !== "TimeoutError") throw error;
  });
  const refused = page.locator(".sh-toast").filter({ hasText: "Temporary HP not replaced" });
  for (let i = 0; ; i++) {
    if (await d.count() === 0 || await d.getByRole("status").count() || await d.getByRole("alert").count()
      || await d.getByTestId("temporary-hp-dialog-note").count() || await b(d, choice).isDisabled().catch(() => false)) break;
    assert(i < 60, "stale " + choice + " neither rejected nor switched");
    await delay(100);
  }
  // The stored sheet, checked by the caller, proves nothing was granted.
  if (await d.count()) await b(d, close).click();
  await d.waitFor({ state: "hidden" });
  if (await refused.count()) {
    assert.match(await refused.last().innerText(), /The use stays expended/);
    await b(refused.last(), "Close").click();
  }
}

async function adrenalineRush(page, owner, party) {
  await policy(party, POLICY.manual);
  // Existing temporary HP (7) are above the PB grant (3) and must survive every manual spend.
  const sheet = await seed(owner, "Rush-" + owner.localId.slice(0, 5), party, "rush", { hp: 8, temp: 7 });
  await open(page, sheet);
  await mode(page, RUSH, "manual");
  await shot(page, "rush-manual", row(page, RUSH));

  await spendManually(page, RUSH);
  // The Dash is still taken; only the temporary HP are left to the player.
  await manualToast(page, RUSH, /^Dash · \+30 ft|\nDash · \+30 ft/, /\b3\b/);
  await noDice(page, RUSH);
  await settled(sheet, { uses: { [RUSH]: 1 }, temp: 7 });
  await shownTemp(page, 7);

  // DM turns temporary HP back on: the open sheet follows and the keep/replace dialog returns.
  await policy(party, POLICY.auto);
  let button = await mode(page, RUSH, "auto");
  await arm(page);
  await button.click();
  let d = dialog(page, RUSH);
  await d.waitFor();
  assert.equal(await d.getByTestId("temporary-hp-dialog-note").count(), 0, "no manual hint when automatic");
  await b(d, "Keep").click();
  await d.waitFor({ state: "hidden" });
  assert.match((await toast(page, RUSH)).text, /7 temp\. HP/);
  await noDice(page, RUSH + " keep");
  await settled(sheet, { uses: { [RUSH]: 2 }, temp: 7 });

  // A replacement chosen under the old policy is rejected and costs nothing.
  await button.click();
  d = dialog(page, RUSH);
  await d.waitFor();
  await staleChoice(page, party, d, "Replace", "Cancel");
  await mode(page, RUSH, "manual");
  await settled(sheet, { uses: { [RUSH]: 2 }, temp: 7 });
  await shownTemp(page, 7);

  // Back on: an explicit replacement is still the player's own choice.
  await policy(party, POLICY.auto);
  button = await mode(page, RUSH, "auto");
  await button.click();
  d = dialog(page, RUSH);
  await b(d, "Replace").click();
  await d.waitFor({ state: "hidden" });
  await toast(page, RUSH);
  await settled(sheet, { uses: { [RUSH]: 3 }, temp: 3 });
  await shownTemp(page, 3);
  assert(await button.isDisabled(), "Rush depleted");

  // Off again while the button is already on screen; depleted stays depleted.
  await policy(party, POLICY.manual);
  assert(await (await mode(page, RUSH, "manual")).isDisabled(), "manual Rush depleted");
}

async function tireless(page, owner, party) {
  await policy(party, POLICY.manual);
  const sheet = await seed(owner, "Tireless-" + owner.localId.slice(0, 5), party, "tireless", { hp: 42, temp: 6 });
  await open(page, sheet);
  await mode(page, TIRELESS, "manual");
  await shot(page, "tireless-manual", row(page, TIRELESS));

  await spendManually(page, TIRELESS);
  await manualToast(page, TIRELESS, /1d8\s*\+\s*3/);
  await noDice(page, TIRELESS);
  await settled(sheet, { uses: { [TIRELESS]: 1 }, temp: 6 });
  await shownTemp(page, 6);

  // The player rolled 11 at the table and records it; the use is not spent twice.
  await recordTemp(page, 11);
  await settled(sheet, { temp: 11 });
  await shownTemp(page, 11);

  // Live switch on: the roll is paid at once and a lower result may be declined.
  await policy(party, POLICY.auto);
  const button = await mode(page, TIRELESS, "auto");
  const offer = dialog(page, TIRELESS);
  await arm(page, [[2, 8]]);
  await button.click();
  assert.equal(await rolled(page, TIRELESS, [[2, 8]]), 5);
  await offer.waitFor();
  assert.equal(await offer.getByTestId("tireless-amount").innerText(), "5");
  await settled(sheet, { uses: { [TIRELESS]: 2 }, temp: 11 });
  await shot(page, "tireless-auto-offer", offer);
  await b(offer, "Keep").click();
  await offer.waitFor({ state: "hidden" });
  await settled(sheet, { temp: 11 });

  // A replacement offered under the old policy is rejected after the switch; the paid roll is not refunded.
  // Offer a different amount: keeping 11 must not look like accepting a stale roll.
  await arm(page, [[7, 8]]);
  await button.click();
  assert.equal(await rolled(page, TIRELESS + " stale", [[7, 8]]), 10);
  await offer.waitFor();
  await settled(sheet, { uses: { [TIRELESS]: 3 }, temp: 11 });
  await staleChoice(page, party, offer, "Replace", "Keep");
  const manual = await mode(page, TIRELESS, "manual");
  await settled(sheet, { uses: { [TIRELESS]: 3 }, temp: 11 });
  await shownTemp(page, 11);
  assert(await manual.isDisabled(), "Tireless depleted");
}

async function gates(page, owner) {
  // "All off" also covers temporary HP; an explicit exception wins; the healing area is independent.
  const party = await campaign(owner, "temp-gates-" + owner.localId, POLICY.allOff);
  const sheet = await seed(owner, "Gate-" + owner.localId.slice(0, 5), party, "both", { hp: 40, temp: 0 });
  await open(page, sheet);
  for (const [automation, expected] of [[null, "manual"], [POLICY.onlyTemporaryHp, "auto"],
    [POLICY.healingOff, "auto"], [POLICY.manual, "manual"], [POLICY.auto, "auto"]]) {
    if (automation) await policy(party, automation);
    await mode(page, RUSH, expected);
    await mode(page, TIRELESS, expected);
  }
  await settled(sheet, {});
}

async function unavailable(page, owner) {
  // A campaign the sheet cannot read never falls back to automatic grants.
  const sheet = await seed(owner, "Lost-" + owner.localId.slice(0, 5), "missing-" + owner.localId, "both", { hp: 40, temp: 4 });
  await open(page, sheet);
  await mode(page, RUSH, "manual");
  await mode(page, TIRELESS, "manual");
  await spendManually(page, TIRELESS);
  await manualToast(page, TIRELESS, /1d8\s*\+\s*3/);
  await noDice(page, "unavailable " + TIRELESS);
  await settled(sheet, { uses: { [TIRELESS]: 1 }, temp: 4 });
  await spendManually(page, RUSH);
  await manualToast(page, RUSH, /Dash · \+30 ft/, /\b4\b/);
  await noDice(page, "unavailable " + RUSH);
  await settled(sheet, { uses: { [RUSH]: 1 }, temp: 4 });
}

async function solo(page, owner) {
  // Orc Ranger 10: PB 4, Wisdom +3.
  const sheet = await seed(owner, "Solo-" + owner.localId.slice(0, 5), null, "both", { hp: 40, temp: 0 });
  await open(page, sheet);
  await mode(page, RUSH, "auto");
  const button = await mode(page, TIRELESS, "auto");
  await arm(page, [[6, 8]]);
  await button.click();
  assert.equal(await rolled(page, "solo " + TIRELESS, [[6, 8]]), 9);
  assert.equal((await toast(page, TIRELESS)).total, 9);
  await settled(sheet, { uses: { [TIRELESS]: 1 }, temp: 9 });
  await shownTemp(page, 9);
  await b(page, LABEL[RUSH].auto).click();
  const d = dialog(page, RUSH);
  await b(d, "Keep").click();
  await d.waitFor({ state: "hidden" });
  await toast(page, RUSH);
  await settled(sheet, { uses: { [RUSH]: 1 }, temp: 9 });
}

try {
  for (const width of [1440, 390]) {
    const [page, owner] = await account("temporary-hp-" + width, width);
    await page.locator("select.locale-switch").selectOption("en");
    const party = await campaign(owner, "temp-party-" + owner.localId, POLICY.manual);
    await adrenalineRush(page, owner, party);
    await tireless(page, owner, party);
    await gates(page, owner);
    await unavailable(page, owner);
    await solo(page, owner);
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log("Temporary HP grants passed: manual Adrenaline Rush and Tireless spend one use without dialog, dice, roll "
    + "event or temporary HP change; Change Hit Points dialog resolution; live campaign switches both ways; stale "
    + "choices rejected without refund; independent of the healing area; unavailable campaign manual; automatic solo "
    + "and campaign paths at 390 and 1440.");
} finally {
  await browser.close();
}
