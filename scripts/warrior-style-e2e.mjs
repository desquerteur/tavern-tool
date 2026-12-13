// Signed-in 2024 advancement on demo-tavern only. Pass a screenshot directory as argv[2].
import assert from "node:assert/strict";
import { account, b, base, browser, errors, out, request, shot, strings } from "./spell-test-session.mjs";

const warrior = '.sh-spell[data-spell-source="warrior-style"]';
const clericSpells = ["Guidance", "Sacred Flame", "Light", "Bless", "Command", "Healing Word", "Guiding Bolt"];
const rangerSpells = ["Alarm", "Goodberry"];
const paladinSpells = ["Bless", "Command"];
const sorted = names => [...names].sort();

async function open(p, cls) {
  await b(p, "Level Up").click();
  await p.locator(".lu-row").getByText(cls, { exact: true }).click();
  const d = p.getByRole("dialog", { name: "Stufenaufstieg" });
  await b(d, "Weiter").click(); // Fixed HP
  return d;
}

async function save(p, d, spells, summary) {
  const next = b(d, "Weiter");
  await next.click();
  await b(d, "Grad 1").click();
  assert(await next.isDisabled(), "style cantrips cannot fill prepared spell picks");
  for (const name of spells) await d.locator(".bld-spell-main").getByText(name, { exact: true }).click();
  await next.click();
  for (const name of summary) await d.locator(".lu-summary li").filter({ hasText: name }).first().waitFor();
  await b(d, "Aufsteigen").click();
  await d.waitFor({ state: "hidden" });
  await p.reload();
  await p.locator(".sh-spell-name").first().waitFor();
}

async function enterRanger(p) {
  const d = await open(p, "Ranger");
  await d.getByLabel("Fertigkeit").selectOption("Nature");
  const choices = d.getByTestId("weapon-mastery").locator("button");
  await choices.nth(0).click();
  await choices.nth(1).click();
  assert.equal(await d.getByText("Druidic Warrior", { exact: true }).count(), 0, "total level 2 is not Ranger 2");
  await save(p, d, rangerSpells, []);
}

async function choose(p, cls, style, cantrips) {
  const d = await open(p, cls);
  const next = b(d, "Weiter");
  const ranger = cls === "Ranger";
  if (ranger) await d.getByRole("button", { name: /^Nature / }).click();
  await d.locator(".lu-row").getByText(style, { exact: true }).click();
  const panel = d.locator(".warrior-cantrips");
  await panel.waitFor();
  assert.equal(await b(panel, ranger ? "Sacred Flame" : "Druidcraft").count(), 0, "wrong class list");
  assert(await next.isDisabled());
  await b(panel, cantrips[0]).click();
  assert(await next.isDisabled(), "one cantrip is not enough");
  await b(panel, cantrips[1]).click();
  assert(await next.isEnabled());
  assert(await b(panel, "Mending").isDisabled(), "cannot choose a third cantrip");
  await shot(p, cls + "-style", panel);
  await save(p, d, ["Cure Wounds"], cantrips);
}

async function replace(p) {
  const d = await open(p, "Paladin");
  const next = b(d, "Weiter");
  await d.locator(".bld-choice-head").getByText("Oath of Devotion", { exact: true }).click();
  await b(d, "Oath of Devotion wählen").click();
  await next.click();
  const panel = d.locator(".warrior-cantrips");
  await panel.waitFor();
  assert(await next.isEnabled(), "exchange is optional");
  await b(panel, "Sacred Flame").click();
  assert(await next.isDisabled(), "incomplete exchange");
  assert(await b(panel, "Guidance").isDisabled(), "cannot drop both originals");
  await b(panel, "Light").click();
  assert(await b(panel, "Guidance").isDisabled(), "cannot swap twice after refilling the slot");
  await b(panel, "Zurücksetzen").click();
  assert(await next.isEnabled());
  assert(await b(panel, "Guidance").isEnabled(), "reset restores the exchange");
  await b(panel, "Guidance").click();
  await b(panel, "Thaumaturgy").click();
  await shot(p, "Paladin-exchange", panel);
  await save(p, d, ["Heroism"], ["Guidance → Thaumaturgy"]);
}

async function check(p, saved, level, style, cantrips, spells) {
  const secondary = style === "Druidic Warrior";
  assert.equal(Number(saved.level.integerValue), level + (secondary ? 1 : 0));
  let track = saved;
  if (secondary) {
    const progression = saved.progression.mapValue.fields;
    assert.equal(Number(progression.levels.mapValue.fields.Ranger.integerValue), level);
    track = progression.secondary.mapValue.fields.Ranger.mapValue.fields;
    assert.deepEqual(strings(saved.features), ["Divine Order: Protector"]);
    assert.deepEqual(strings(saved.spells), clericSpells, "Cleric retains its own Guidance");
    const source = p.getByLabel("Zauberklasse");
    await source.selectOption("Cleric");
    assert.equal(await p.locator(warrior).count(), 0, "no Ranger cantrips on the Cleric tab");
    await source.selectOption("Ranger");
  }
  const expected = [style + " (Fighting Style)", ...cantrips.map(name => name + " (" + style + ")")];
  if (!secondary) expected.push("Alert (Feat)");
  assert.deepEqual(sorted(strings(track.features)), sorted(expected), "exact class-local tags");
  assert.deepEqual(sorted(strings(track.spells)), sorted(spells), "ordinary picks only");
  await p.locator(warrior).first().waitFor();
  const names = selector => p.locator(selector + " .sh-spell-name")
    .evaluateAll(nodes => nodes.map(n => n.firstChild.textContent.trim()).sort());
  assert.deepEqual(await names(warrior), sorted(cantrips), "style rows after reload");
  if (secondary) {
    const wisp = p.locator(warrior).filter({ hasText: "Starry Wisp" });
    assert(await b(wisp, "+5").isVisible(), "Ranger uses Wisdom for spell attacks");
  } else {
    const flame = p.locator(warrior).filter({ hasText: "Sacred Flame" });
    assert.match(await flame.locator(".sh-dc").textContent(), /^DC 12/, "Paladin uses Charisma, not Cleric Wisdom");
  }
  const grants = secondary ? ["Hunter's Mark"] : ["Divine Smite"];
  if (level === 3) grants.push("Protection from Evil and Good", "Shield of Faith");
  assert.deepEqual(await names(".sh-spell"), sorted([...spells, ...grants, ...cantrips]), "no stale or duplicate rows");
  assert.deepEqual(errors, []);
}

async function run(cls, width) {
  const id = "warrior-" + cls;
  const [p, user] = await account(id, width);
  const path = "users/" + user.localId + "/characters/" + id;
  const secondary = cls === "Ranger";
  const style = secondary ? "Druidic Warrior" : "Blessed Warrior";
  const cantrips = ["Guidance", secondary ? "Starry Wisp" : "Sacred Flame"];
  const spells = [...(secondary ? rangerSpells : paladinSpells), "Cure Wounds"];
  try {
    await request(path, user, {
      ownerId: user.localId, name: "Rin", level: 1, ruleset: "5e-2024", species: "Human", background: "Soldier",
      abilities: { str: 14, dex: 14, con: 14, int: 10, wis: 16, cha: 14 },
      maxHp: secondary ? 10 : 12, currentHp: 8, tempHp: 0, ac: 12, speed: 30, notes: "",
      skillProficiencies: [], savingThrows: ["wis", "cha"], equipment: [],
      ...(secondary ? { className: "Cleric", spells: clericSpells, features: ["Divine Order: Protector"] }
        : { className: cls, spells: paladinSpells, features: ["Alert (Feat)"], weaponMasteries: ["longsword", "javelin"] }),
    });
    await p.goto(base + "/sheet/" + id + "?tab=spells");
    if (secondary) await enterRanger(p);
    await choose(p, cls, style, cantrips);
    await check(p, await request(path, user), 2, style, cantrips, spells);
    if (!secondary) {
      await replace(p);
      await check(p, await request(path, user), 3, style, ["Sacred Flame", "Thaumaturgy"], [...spells, "Heroism"]);
    }
    console.log("PASS", id, width, secondary ? "secondary 1→2" : "primary 1→2→3", "tags, spells and reload");
  } catch (error) {
    await p.screenshot({ path: out + "/" + id + "-failed.png" });
    console.error(id, errors, (await p.locator("body").innerText()).slice(-1400));
    throw error;
  } finally {
    await p.context().close();
  }
}

try {
  await run("Paladin", 390);
  await run("Ranger", 1440);
} finally {
  await browser.close();
}
