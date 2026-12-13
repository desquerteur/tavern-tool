// Signed-in demo-tavern only. Run: node scripts/skilled-e2e.mjs ../shots/skilled
import assert from "node:assert/strict";
import { account, b, base, browser, errors, out, request, shot, strings } from "./spell-test-session.mjs";

const first = ["Arcana", "History", "Lute"];
const repeat = ["Nature", "Lyre", "Religion"];
const tag = "Skilled (Feat)";
const record = (level, picks) => "Skilled " + level + ": " + picks.join(", ");
const origin = { feat: "Skilled", skills: ["Medicine"], tools: ["Flute", "Drum"] };
const background = ["Sleight of Hand", "Stealth"];
const starter = ["Alert (Feat)", "Skillful (Human)"];
const style = "Defense (Fighting Style)";

async function seed(path, user, secondary) {
  // The mobile sheet lacks copied background skills: the fixed grants still apply.
  const skills = ["Acrobatics", "Insight", "Perception", ...(secondary ? background : [])];
  const monk = {
    ownerId: user.localId, name: "Rin", ruleset: "5e-2024", className: "Monk", subclass: "Warrior of the Open Hand",
    level: 3, species: "Human", humanOriginFeat: origin, background: "Criminal", features: starter,
    abilities: { str: 10, dex: 16, con: 14, int: 10, wis: 14, cha: 13 }, savingThrows: ["str", "dex"],
    maxHp: 24, currentHp: 24, tempHp: 0, ac: 15, speed: 30, skillProficiencies: skills,
    expertise: [], spells: [], equipment: [], notes: "",
  };
  const initial = await request(path, user, monk);
  if (!secondary) return initial;

  // The emulator enforces one class step per owner write, including fixture setup.
  const bard = { spells: ["Mage Hand", "Vicious Mockery", "Bane", "Charm Person", "Cure Wounds", "Healing Word"],
    features: [], skill: "Performance", instrument: "Horn" };
  for (let level = 0; level <= 5; level++) {
    const fighter = {
      features: level >= 4 ? [style, tag, record(4, first)] : [style], spells: [],
      weaponMasteries: ["longbow", "longsword", "greatsword", "rapier"].slice(0, level >= 4 ? 4 : 3),
      ...(level >= 3 && { subclass: "Champion" }),
    };
    const hp = 31 + level * 8;
    await request(path, user, { ...monk, level: 4 + level, maxHp: hp, currentHp: hp, progression: {
      order: level ? ["Monk", "Bard", "Fighter"] : ["Monk", "Bard"], last: level ? "Fighter" : "Bard",
      levels: { Monk: 3, Bard: 1, ...(level && { Fighter: level }) },
      secondary: { Bard: bard, ...(level && { Fighter: fighter }) },
    } });
  }
  return initial;
}

async function choose(p, secondary) {
  await b(p, "Level Up").click();
  const chooser = p.getByRole("dialog", { name: "Klasse wählen" });
  await chooser.getByText(secondary ? "Fighter" : "Monk", { exact: true }).click();
  const d = p.getByRole("dialog", { name: "Stufenaufstieg" });
  const next = b(d, "Weiter");
  await next.click();
  const intelligence = d.locator(".lu-ab").filter({ hasText: "Intelligence" });
  await intelligence.click();
  assert(await next.isEnabled());
  await b(d, "Feat").click();
  const skilled = d.locator(".lu-row").getByText("Skilled", { exact: true });
  await skilled.click();
  const panel = d.locator("fieldset.skilled-choice");
  await panel.waitFor();
  const pick = i => panel.getByLabel("Übung " + i, { exact: true });
  const picks = secondary ? repeat : first;
  const blocked = [...background, "Thieves’ Tools", "Acrobatics", ...origin.skills, ...origin.tools,
    ...(secondary ? ["Performance", "Horn", ...first] : [])];
  assert.equal(await panel.locator("select").count(), 3);
  for (const [i, name] of picks.entries()) {
    assert(await next.isDisabled(), "cannot finish Skilled with " + i + " choices");
    const select = pick(i + 1);
    const options = await select.evaluate(el => [...el.options].filter(o => !o.matches(":disabled")).map(o => o.value));
    for (const unavailable of blocked) assert(!options.includes(unavailable), "duplicate option: " + unavailable);
    await select.selectOption(name);
    blocked.push(name);
  }
  assert(await next.isEnabled());
  await shot(p, "skilled-choice", panel);

  const summary = d.locator(".lu-summary");
  if (!secondary) {
    await b(d, "Attribute").click();
    assert.equal(await panel.count(), 0);
    if (await next.isDisabled()) await intelligence.click();
    await next.click();
    await next.click();
    const asi = await summary.innerText();
    assert.match(asi, /Attribute: .*\+2/);
    assert.doesNotMatch(asi, /Skilled|Arcana|History|Lute/);
    await b(d, "Zurück").click();
    await b(d, "Zurück").click();
    await b(d, "Feat").click();
    if (!await panel.isVisible()) await skilled.click();
    for (const [i, name] of picks.entries()) await pick(i + 1).selectOption(name);
  }
  await next.click();
  await next.click();
  await summary.waitFor();
  const rows = await summary.locator("li").allTextContents();
  assert(rows.some(row => row.includes("Skilled")), "missing Skilled summary");
  for (const name of picks) assert(rows.some(row => row.includes(name)), "missing " + name);
  assert(!rows.some(row => row.includes("Attribute:")), "ASI leaked into feat summary");
  await shot(p, "skilled-summary", summary);
  await b(d, "Aufsteigen").click();
  await d.waitFor({ state: "hidden" });
}

async function run(width, secondary) {
  const id = secondary ? "skilled-fighter" : "skilled-monk";
  const [p, user] = await account(id, width);
  const path = "users/" + user.localId + "/characters/" + id;
  try {
    const initial = await seed(path, user, secondary);
    await p.goto(base + "/sheet/" + id + "?tab=features");
    await p.getByRole("heading", { name: "Rin", exact: true }).waitFor();
    await choose(p, secondary);
    await p.reload();
    await p.getByRole("heading", { name: "Rin", exact: true }).waitFor();
    const saved = await request(path, user);
    assert.equal(Number(saved.level.integerValue), secondary ? 10 : 4);
    for (const key of ["abilities", "skillProficiencies", "humanOriginFeat"]) {
      assert.deepEqual(saved[key], initial[key], "unexpected change: " + key);
    }
    if (secondary) {
      const progression = saved.progression.mapValue.fields;
      assert.equal(Number(progression.levels.mapValue.fields.Fighter.integerValue), 6);
      assert.deepEqual(strings(saved.features), starter);
      const fighter = progression.secondary.mapValue.fields.Fighter.mapValue.fields;
      assert.deepEqual(strings(fighter.features).sort(), [style, tag, record(4, first), tag, record(6, repeat)].sort());
    } else {
      assert.deepEqual(strings(saved.features).sort(), [...starter, tag, record(4, first)].sort());
      await b(p, "Skills").click();
    }
    const skill = name => p.locator(".sh-row").filter({ has: p.getByText(name, { exact: true }) });
    for (const name of secondary ? ["Arcana", "History", "Nature", "Religion"] : ["Arcana", "History"]) {
      await skill(name).locator(".sh-dot.on").waitFor();
      assert.equal(await skill(name).locator(".sh-row-val").innerText(), secondary ? "+4" : "+2", name);
    }
    await shot(p, "skilled-reload", skill(secondary ? "Nature" : "History"));
    console.log("PASS", width, id, "choices, summary, saved track and reloaded skill bonuses");
  } catch (error) {
    await p.screenshot({ path: out + "/" + id + "-failed.png" });
    console.error(id, errors, (await p.locator("body").innerText()).slice(-1200));
    throw error;
  } finally {
    await p.context().close();
  }
}

try {
  await run(390, false);
  await run(1440, true);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
