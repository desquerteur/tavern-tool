// Signed-in demo-tavern only. Run: node scripts/lessons-e2e.mjs ../shots/lessons
import assert from "node:assert/strict";
import { account, b, base, browser, errors, out, request, shot, strings } from "./spell-test-session.mjs";

const lessons = "Lessons of the First Ones: Skilled";
const tag = name => name + " (Eldritch Invocation)";
const picks = ["Arcana", "Lute", "History"];
const origin = { feat: "Skilled", skills: ["Medicine"], tools: ["Flute", "Drum"] };
const training = ["Deception", "Religion", "Perception"];
const other = ["Armor of Shadows", "Eldritch Mind"];

async function run() {
  const [p, user] = await account("lessons", 390);
  const path = "users/" + user.localId + "/characters/lessons";
  const d = p.getByRole("dialog", { name: "Stufenaufstieg" });
  const next = b(d, "Weiter");
  const choice = d.getByTestId("invocation-choice");
  const add = name => choice.getByLabel("Invocation hinzufügen").selectOption(name);
  const panel = choice.locator(".skilled-choice");
  const summary = d.locator(".lu-summary");

  async function advance(level) {
    await b(p, "Level Up").click();
    await p.getByRole("dialog", { name: "Klasse wählen" }).getByText("Warlock", { exact: true }).click();
    await next.click();
    if (level === 3) {
      await d.locator(".bld-choice-head").filter({ hasText: "Fiend Patron" }).click();
      await b(d, "Fiend Patron wählen").click();
      await next.click();
    }
    await next.click();
    await b(d, "Grad 1").click();
    const spell = level === 2 ? "Expeditious Retreat" : "Unseen Servant";
    await d.locator(".bld-spell-main").getByText(spell, { exact: true }).click();
    await next.click();
    await choice.waitFor();
  }

  async function saveAndCheck(level) {
    const trained = level === 2;
    await b(d, "Aufsteigen").click();
    await d.waitFor({ state: "hidden" });
    await p.reload();
    await p.getByRole("heading", { name: "Rin", exact: true }).waitFor();
    const saved = await request(path, user);
    assert.equal(Number(saved.level.integerValue), level);
    const features = strings(saved.features);
    assert.deepEqual(features.filter(f => f.endsWith(" (Lessons Skilled)")),
      trained ? picks.map(name => name + " (Lessons Skilled)") : []);
    assert.deepEqual(features.filter(f => f.endsWith(" (Eldritch Invocation)")).sort(),
      [...other, trained ? lessons : "Misty Visions"].map(tag).sort());
    assert(!features.includes("Skilled (Feat)"), "an invocation is not an ASI feat");
    assert.deepEqual(strings(saved.skillProficiencies), training);
    assert.deepEqual(saved.humanOriginFeat, initial.humanOriginFeat);

    await b(p, "Skills").click();
    for (const name of ["Arcana", "History"]) {
      const row = p.locator(".sh-row").filter({ has: p.getByText(name, { exact: true }) });
      await row.waitFor();
      assert.equal(await row.locator(".sh-dot.on").count(), Number(trained), name);
      assert.equal(await row.locator(".sh-row-val").innerText(), trained ? "+4" : "+2", name);
    }
  }

  let initial;
  try {
    initial = await request(path, user, {
      ownerId: user.localId, name: "Rin", className: "Warlock", level: 1, ruleset: "5e-2024",
      species: "Human", humanOriginFeat: origin, background: "Criminal",
      abilities: { str: 10, dex: 14, con: 14, int: 14, wis: 10, cha: 16 },
      maxHp: 10, currentHp: 10, tempHp: 0, ac: 12, speed: 30,
      skillProficiencies: training, savingThrows: ["wis", "cha"], equipment: [], notes: "",
      spells: ["Eldritch Blast", "Mage Hand", "Charm Person", "Hellish Rebuke"],
      features: ["Pact Magic", "Alert (Feat)", "Skillful (Human)", tag(other[0])],
    });
    await p.goto(base + "/sheet/lessons?tab=features");
    await advance(2);
    await add(other[1]);
    await add(lessons);
    await panel.waitFor();
    assert.equal(await panel.locator("select").count(), 3);
    // The background still grants fixed training even if not copied to the sheet.
    const blocked = [...training, "Sleight of Hand", "Stealth", "Thieves’ Tools", ...origin.skills, ...origin.tools];
    for (const [i, name] of picks.entries()) {
      assert(await next.isDisabled(), "cannot finish with " + i + " choices");
      const select = panel.getByLabel("Übung " + (i + 1), { exact: true });
      const options = await select.evaluate(el => [...el.options].filter(o => !o.matches(":disabled")).map(o => o.value));
      for (const item of blocked) assert(!options.includes(item), "duplicate option: " + item);
      await select.selectOption(name);
      blocked.push(name);
    }
    assert(await next.isEnabled());
    await shot(p, "lessons-picker", panel);
    await next.click();
    const text = await summary.innerText();
    for (const item of [lessons, ...picks]) assert(text.includes(item), "missing in summary: " + item);
    await shot(p, "lessons-summary", summary);
    await saveAndCheck(2);

    await advance(3);
    const fixed = choice.locator("p").filter({ hasText: picks.join(", ") });
    const swap = b(choice, "Tauschen: " + lessons);
    for (const undo of [true, false]) {
      await fixed.waitFor();
      assert.equal(await panel.locator("select:enabled").count(), 0);
      assert(await next.isEnabled());
      await swap.click();
      assert(await next.isDisabled());
      await add("Misty Visions");
      assert.equal(await fixed.count(), 0);
      assert(await next.isEnabled());
      if (undo) await b(choice, "Tausch zurücksetzen").click();
    }
    await next.click();
    const removed = await summary.innerText();
    assert.match(removed, /Misty Visions/);
    assert(removed.includes("Lessons · Skilled entfernt: " + picks.join(", ")));
    await saveAndCheck(3);
    assert.deepEqual(errors, []);
    console.log("PASS 390 Warlock Lessons: exclusions, summary, ordered grants, locked undo and removal");
  } catch (error) {
    await p.screenshot({ path: out + "/lessons-failed.png" });
    console.error(errors, (await p.locator("body").innerText()).slice(-1400));
    throw error;
  } finally {
    await p.context().close();
  }
}

try {
  await run();
} finally {
  await browser.close();
}
