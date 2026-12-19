// Signed-in demo-tavern only. Pass ../shots/trait-advantage as argv[2].
// Campaign roll benefits ("rolls" automation area) control trait Advantage:
// Champion Remarkable Athlete (SRD 5.2.1: Initiative, Athletics), Barbarian 7 Feral Instinct
// (Initiative) and an active Goliath Large Form (Strength checks). With roll benefits off every
// roll uses one ordinary d20 and the player opts into the next eligible roll once.
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const admin = { idToken: "owner" };
const face = (d, sides = 20) => (d - 0.5) / sides;

async function campaign(owner, id, on, ruleset = "5e-2024") {
  // Only seed as admin; the sheet reads it as the signed-in member.
  await request("campaigns/" + id, admin, {
    ownerId: owner.localId, members: [owner.localId], memberNames: {}, name: id, level: 7,
    createdAt: Date.now(), settings: { ruleset, automation: { defaultOn: on, overrides: {} } },
  });
  return id;
}

async function benefits(id, on) {
  // Another client (the DM) flips the switch while the sheet stays open.
  await request("campaigns/" + id + "?updateMask.fieldPaths=settings.automation", admin,
    { settings: { automation: { defaultOn: on, overrides: {} } } });
}

async function character(owner, id, campaignId, data) {
  await request("users/" + owner.localId + "/characters/" + id, admin, {
    ownerId: owner.localId, name: id, ruleset: "5e-2024", campaignId, background: "Soldier",
    equipment: [], spells: [], notes: "", maxHp: 52, currentHp: 40, tempHp: 0, ac: 14, speed: 30,
    exhaustion: 0, skillProficiencies: [], ...data,
  });
  return id;
}

const champion = { className: "Fighter", subclass: "Champion", level: 3, species: "Elf",
  abilities: { str: 16, dex: 14, con: 12, int: 10, wis: 10, cha: 10 }, savingThrows: ["str", "con"],
  skillProficiencies: ["Athletics"], equipment: ["Longsword"], features: [] };
const barbarian = { className: "Barbarian", subclass: "Path of the Berserker", level: 7, species: "Elf",
  abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 14, cha: 10 }, savingThrows: ["str", "con"],
  features: ["Rage"], usesUsed: { custom: 2 } };
const goliath = (active) => ({ className: "Warlock", level: 5, species: "Goliath", speed: 35, ac: 12,
  abilities: { str: 12, dex: 14, con: 14, int: 10, wis: 10, cha: 16 }, savingThrows: ["wis", "cha"],
  features: ["Pact Magic", "Giant Ancestry (Goliath)", "Giant Ancestry: Cloud (Goliath)"],
  spells: ["Light", "Armor of Agathys"],
  usesUsed: active ? { custom: 2, "Large Form": 1, "Large Form:active": 1 } : { custom: 2 } });

function sheet(page) {
  const saves = page.locator("section.card").filter({ has: page.getByRole("heading", { name: "Saving Throws", exact: true }) });
  const skill = name => page.locator(".sh-collapse-body button.sh-row").filter({ has: page.getByText(name, { exact: true }) });
  return {
    saves,
    manual: saves.getByTestId("manual-trait-advantage"),
    initiative: page.locator("button.sh-stat").filter({ has: page.getByText("Initiative", { exact: true }) }),
    strength: page.locator("button.sh-ability").filter({ hasText: /Strength|STR/i }),
    dexterity: page.locator("button.sh-ability").filter({ hasText: /Dexterity|DEX/i }),
    strSave: saves.locator(".sh-saves button.sh-row").filter({ has: page.getByText("STR", { exact: true }) }),
    wisSave: saves.locator(".sh-saves button.sh-row").filter({ has: page.getByText("WIS", { exact: true }) }),
    skill,
  };
}

async function hooks(page) {
  await page.evaluate(async () => {
    if (window.traitStop) return;
    const { onRoll } = await import("/src/lib/rollEvents.ts");
    window.traitEvents = [];
    window.traitRandom = [];
    const random = Math.random;
    // Only dice.ts draws from the queue; everything else keeps real randomness.
    Math.random = () => window.traitRandom.length && new Error().stack.includes("/src/lib/dice.ts")
      ? window.traitRandom.shift() : random();
    window.traitStop = onRoll(event => window.traitEvents.push(event));
  });
}

async function open(page, id) {
  await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
  await page.goto(base + "/sheet/" + id + "?tab=actions");
  await page.getByRole("heading", { name: id, exact: true }).waitFor();
  await hooks(page);
}

async function visit(page, id) {
  // In-app navigation keeps the mounted sheet, so local opt-ins could leak to another character.
  await page.evaluate(path => {
    history.pushState({}, "", path);
    dispatchEvent(new PopStateEvent("popstate"));
  }, "/sheet/" + id + "?tab=actions");
  await page.getByRole("heading", { name: id, exact: true }).waitFor();
}

async function roll(page, target, kind, faces) {
  if (kind === "skill" && !(await target.isVisible())) await b(page, "Skills").click();
  await page.evaluate(values => { window.traitRandom = values; window.traitEvents = []; }, faces.map(d => face(d)));
  await target.press("Enter");
  await page.waitForFunction(() => window.traitEvents.length > 0);
  await delay(50);
  const events = await page.evaluate(() => window.traitEvents);
  assert.equal(events.length, 1, kind + ": one press emits one roll");
  const { result } = events[0];
  assert.equal(events[0].kind, kind);
  assert.equal(result.mode, faces.length === 2 ? "adv" : "normal", kind + " " + JSON.stringify(faces));
  assert.deepEqual(result.rolls.map(d => [d.sides, d.value]), faces.map(d => [20, d]));
  const best = Math.max(...faces);
  assert.deepEqual(result.rolls.map(d => d.kept), faces.map((d, i) => d === best && faces.indexOf(best) === i));
  assert.equal(await page.evaluate(() => window.traitRandom.length), 0, "no extra die drawn");
}

const adv = (page, target, kind) => roll(page, target, kind, [4, 17]);
const plain = (page, target, kind, d = 11) => roll(page, target, kind, [d]);

async function offered(page, checked = false) {
  const { manual } = sheet(page);
  await manual.waitFor();
  assert.equal(await manual.getAttribute("type"), "checkbox");
  assert.equal(await page.getByRole("checkbox", { name: /Advantage on the next eligible roll/ }).getAttribute("data-testid"),
    "manual-trait-advantage");
  assert(await manual.isEnabled(), "eligible trait offers the opt-in");
  assert.equal(await page.getByTestId("manual-trait-advantage").count(), 1, "one opt-in, beside the saving throws");
  await manual.and(page.locator(checked ? ":checked" : ":not(:checked)")).waitFor();
}

async function optIn(page) {
  await sheet(page).manual.check();
  await offered(page, true);
}

async function automatic(page, id) {
  await benefits(id, true);
  // Off showed the opt-in; it disappears once the sheet has the new policy.
  await sheet(page).manual.waitFor({ state: "detached" });
}

async function manualAgain(page, id) {
  await benefits(id, false);
  await offered(page, false);
}

async function fighterAndBarbarian(page, owner) {
  const party = await campaign(owner, "trait-party-" + owner.localId, false);
  const fighter = await character(owner, "Champion-" + owner.localId.slice(0, 6), party, champion);
  const rager = await character(owner, "Barbarian-" + owner.localId.slice(0, 6), party, barbarian);
  const s = sheet(page);

  await open(page, fighter);
  await offered(page);
  await shot(page, "champion-manual", s.saves);
  await plain(page, s.initiative, "initiative");
  await plain(page, s.skill("Athletics"), "skill");

  await optIn(page);
  await plain(page, s.skill("Acrobatics"), "skill", 8);
  await plain(page, s.strSave, "save", 9);
  await offered(page, true); // Unrelated rolls keep the opt-in.
  await adv(page, s.skill("Athletics"), "skill");
  await offered(page, false); // Spent on exactly one eligible roll.
  await plain(page, s.skill("Athletics"), "skill", 14);
  await optIn(page);
  await adv(page, s.initiative, "initiative");
  await offered(page, false);
  await plain(page, s.initiative, "initiative", 6);

  // A pending opt-in must not survive a policy change in either direction.
  await optIn(page);
  await automatic(page, party);
  await adv(page, s.initiative, "initiative");
  await adv(page, s.skill("Athletics"), "skill");
  await adv(page, s.skill("Athletics"), "skill"); // Automatic Advantage is never consumed.
  await plain(page, s.skill("Acrobatics"), "skill");
  await manualAgain(page, party);
  await plain(page, s.skill("Athletics"), "skill");
  await plain(page, s.initiative, "initiative");

  // Navigation to another character starts without the first sheet's opt-in.
  await optIn(page);
  await visit(page, rager);
  await offered(page, false);
  await plain(page, s.initiative, "initiative");
  await optIn(page);
  await plain(page, s.skill("Perception"), "skill");
  await plain(page, s.wisSave, "save");
  await offered(page, true);
  await adv(page, s.initiative, "initiative");
  await offered(page, false);
  await plain(page, s.initiative, "initiative");

  await optIn(page);
  await automatic(page, party);
  await adv(page, s.initiative, "initiative");
  await adv(page, s.initiative, "initiative");
  await plain(page, s.skill("Athletics"), "skill"); // Feral Instinct is Initiative only.
  await manualAgain(page, party);
  await plain(page, s.initiative, "initiative");
  await optIn(page);
  await visit(page, fighter);
  await offered(page, false);
  await plain(page, s.skill("Athletics"), "skill");
  await plain(page, s.initiative, "initiative");
}

async function legacyInitiative(page, owner) {
  const party = await campaign(owner, "legacy-traits-" + owner.localId, false, "5e-2014");
  const id = await character(owner, "Feral-" + owner.localId.slice(0, 6), party, { ...barbarian, ruleset: "5e-2014" });
  await open(page, id);
  const s = sheet(page);
  await offered(page, false);
  await plain(page, s.initiative, "initiative");
  await optIn(page);
  await adv(page, s.initiative, "initiative");
  await offered(page, false);
  await automatic(page, party);
  await adv(page, s.initiative, "initiative");
}

async function largeForm(page, owner) {
  const party = await campaign(owner, "trait-giants-" + owner.localId, false);
  const large = await character(owner, "Large-" + owner.localId.slice(0, 6), party, goliath(true));
  const small = await character(owner, "Medium-" + owner.localId.slice(0, 6), party, goliath(false));
  const s = sheet(page);

  await open(page, large);
  await offered(page);
  await shot(page, "large-form-manual", s.saves);
  await plain(page, s.strength, "ability");
  await plain(page, s.skill("Athletics"), "skill");

  await optIn(page);
  await plain(page, s.strSave, "save"); // A Strength save is not a Strength check.
  await plain(page, s.dexterity, "ability");
  await plain(page, s.skill("Acrobatics"), "skill");
  await plain(page, s.initiative, "initiative");
  await offered(page, true);
  await adv(page, s.strength, "ability");
  await offered(page, false);
  await plain(page, s.strength, "ability");
  await optIn(page);
  await adv(page, s.skill("Athletics"), "skill");
  await offered(page, false);
  await plain(page, s.skill("Athletics"), "skill");

  await optIn(page);
  await automatic(page, party);
  await adv(page, s.strength, "ability");
  await adv(page, s.strength, "ability");
  await adv(page, s.skill("Athletics"), "skill");
  await plain(page, s.strSave, "save");
  await plain(page, s.dexterity, "ability");
  await plain(page, s.initiative, "initiative");
  await visit(page, small);
  await plain(page, s.strength, "ability"); // Large Form is not active here.
  await plain(page, s.skill("Athletics"), "skill");
  await visit(page, large);
  await adv(page, s.strength, "ability");
  await manualAgain(page, party);
  await plain(page, s.strength, "ability");

  await optIn(page);
  await visit(page, small);
  for (let i = 0; i < 10; i++) {
    assert.equal(await page.getByTestId("manual-trait-advantage").count(), 0, "no eligible trait, no opt-in");
    await delay(100);
  }
  await plain(page, s.strength, "ability");
  await plain(page, s.skill("Athletics"), "skill");
  await visit(page, large);
  await offered(page, false);
  await plain(page, s.strength, "ability");
}

try {
  const [mobile, player] = await account("trait-mobile", 390);
  await mobile.locator("select.locale-switch").selectOption("en");
  await fighterAndBarbarian(mobile, player);
  await legacyInitiative(mobile, player);
  const [desktop, owner] = await account("trait-desktop", 1440);
  await desktop.locator("select.locale-switch").selectOption("en");
  await largeForm(desktop, owner);
  assert.deepEqual(errors, []);
  console.log("Trait Advantage passed: campaign roll benefits on/off, one-shot opt-in, unrelated rolls, live switches and navigation for Champion, Barbarian 7 and Large Form at 390 and 1440.");
} finally {
  await browser.close();
}
