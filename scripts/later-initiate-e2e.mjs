// Signed-in demo-tavern only. Run: node scripts/later-initiate-e2e.mjs ../shots/later-initiate
import assert from "node:assert/strict";
process.argv[2] ??= "../shots/later-initiate";
const { account, b, base, browser, errors, out, request, shot, strings } = await import("./spell-test-session.mjs");

const lesson = "Lessons of the First Ones: Magic Initiate";
const grants = {
  Cleric: { ability: "int", cantrip1: "Guidance", cantrip2: "Sacred Flame", spell: "Healing Word" },
  Druid: { ability: "wis", cantrip1: "Guidance", cantrip2: "Druidcraft", spell: "Healing Word" },
  Wizard: { ability: "cha", cantrip1: "Fire Bolt", cantrip2: "Light", spell: "Shield" },
};
const map = (d, key) => d[key]?.mapValue?.fields ?? {};
const uses = (d, key) => Number(map(d, "usesUsed")[key]?.integerValue ?? 0);
const invocation = name => name + " (Eldritch Invocation)";

async function seed(path, user, cls) {
  const warlock = cls === "Warlock";
  const hp = warlock ? 10 : 24;
  const root = {
    ownerId: user.localId, name: "Rin", ruleset: "5e-2024", species: "Human",
    className: warlock ? "Warlock" : "Monk", level: warlock ? 1 : 3,
    ...(!warlock && { subclass: "Warrior of the Open Hand" }),
    abilities: { str: 10, dex: 16, con: 14, int: 14, wis: 14, cha: 16 },
    maxHp: hp, currentHp: hp, tempHp: 0, ac: 15, speed: 30, equipment: [], notes: "",
    skillProficiencies: ["Acrobatics", "Insight", "Perception"], savingThrows: warlock ? ["wis", "cha"] : ["str", "dex"],
    spells: warlock ? ["Eldritch Blast", "Mage Hand", "Charm Person", "Hellish Rebuke"] : [],
    ...(cls === "Monk" ? {
      background: "Acolyte", features: ["Magic Initiate (Cleric) (Feat)", "Skillful (Human)"],
      magicInitiate: grants.Cleric, humanOriginFeat: { feat: "Magic Initiate", list: "Wizard", picks: grants.Wizard },
    } : {
      background: "Criminal", humanOriginFeat: { feat: "Savage Attacker" },
      features: ["Alert (Feat)", "Skillful (Human)", ...(warlock ? ["Pact Magic", invocation("Armor of Shadows")] : [])],
    }),
  };
  const initial = await request(path, user, root);
  if (cls !== "Fighter") return initial;
  // Build one level per write. The ASI is at Fighter 4, not character 4.
  for (let level = 1; level <= 3; level++) {
    const fighter = {
      features: ["Defense (Fighting Style)"], spells: [], weaponMasteries: ["greatsword", "flail", "javelin"],
      ...(level === 3 && { subclass: "Champion" }),
    };
    await request(path, user, { ...root, level: 3 + level, currentHp: hp + level * 8, maxHp: hp + level * 8,
      progression: { order: ["Monk", "Fighter"], last: "Fighter", levels: { Monk: 3, Fighter: level }, secondary: { Fighter: fighter } },
    });
  }
  return initial;
}

async function run(width, cls, list) {
  const id = "later-" + cls.toLowerCase();
  const [p, user] = await account(id, width);
  const path = "users/" + user.localId + "/characters/" + id;
  const sheet = base + "/sheet/" + id;
  const warlock = cls === "Warlock";
  const picks = grants[list];
  const key = "Magic Initiate: " + list;
  const d = p.getByRole("dialog", { name: "Stufenaufstieg" });
  const next = b(d, "Weiter");
  const choice = d.getByTestId("invocation-choice");
  const add = name => choice.getByLabel("Invocation hinzufügen").selectOption(name);
  const panel = d.locator(warlock ? '[data-initiate="lesson"]' : '[data-initiate="asi"]');
  const summary = d.locator(".lu-summary");
  const section = name => p.getByRole("region", { name, exact: true });
  const rows = p.locator('[data-spell-source="initiate-' + list + '"]');
  const region = section(key);
  const ready = () => p.getByRole("heading", { name: "Rin", exact: true }).waitFor();

  async function advance(replace = false) {
    await b(p, "Level Up").click();
    await p.getByRole("dialog", { name: "Klasse wählen" }).getByText(cls, { exact: true }).click();
    await next.click();
    if (!warlock) {
      if (replace) return;
      await b(d, "Feat").click();
      await d.locator(".lu-row").getByText("Magic Initiate", { exact: true }).click();
      return;
    }
    if (replace) {
      await d.locator(".bld-choice-head").filter({ hasText: "Fiend Patron" }).click();
      await b(d, "Fiend Patron wählen").click();
      await next.click();
    }
    await next.click();
    await b(d, "Grad 1").click();
    await d.locator(".bld-spell-main").getByText(replace ? "Unseen Servant" : "Expeditious Retreat", { exact: true }).click();
    await next.click();
    await choice.waitFor();
    if (!replace) {
      await add("Eldritch Mind");
      await add(lesson);
    }
  }

  async function save() {
    await b(d, "Aufsteigen").click();
    await d.waitFor({ state: "hidden" });
    await p.goto(sheet + "?tab=spells");
    await ready();
    return request(path, user);
  }

  try {
    const initial = await seed(path, user, cls);
    await p.goto(sheet + "?tab=features");
    await ready();
    await advance();
    await panel.waitFor();
    assert(await next.isDisabled());
    const lists = panel.getByLabel("Zauberliste");
    const available = await lists.evaluate(el => [...el.options].filter(o => o.value && !o.disabled).map(o => o.value));
    assert.deepEqual(available.sort(), cls === "Monk" ? ["Druid"] : Object.keys(grants).sort());
    await lists.selectOption(list);
    const form = panel.locator(".mi-choice");
    await form.getByLabel("Zauberattribut").selectOption(picks.ability);
    await form.getByLabel("Erster Cantrip").selectOption(picks.cantrip1);
    const second = form.getByLabel("Zweiter Cantrip");
    assert(await second.locator("option").filter({ hasText: picks.cantrip1 }).evaluate(option => option.disabled));
    await second.selectOption(picks.cantrip2);
    assert(await next.isDisabled(), "missing level-1 spell");
    await form.getByLabel("Zauber Grad 1").selectOption(picks.spell);
    assert(await next.isEnabled());
    await shot(p, id + "-picker", panel);
    await next.click();
    if (!warlock) {
      if (cls === "Fighter") await d.getByTestId("weapon-mastery").locator(".bld-chip").filter({ hasText: /^Longbow / }).click();
      await next.click();
    }
    const review = await summary.innerText();
    for (const name of ["Magic Initiate", list, picks.cantrip1, picks.cantrip2, picks.spell]) {
      assert(review.includes(name), "summary missing " + name);
    }
    await shot(p, id + "-summary", summary);
    const saved = await save();
    assert.equal(Number(saved.level.integerValue), warlock ? 2 : cls === "Fighter" ? 7 : 4);
    for (const field of ["abilities", "humanOriginFeat", "magicInitiate"]) assert.deepEqual(saved[field], initial[field], field);
    const later = map(saved, "laterInitiates");
    assert.deepEqual(Object.keys(later), [list]);
    const entry = map(later, list);
    assert.equal(entry.className.stringValue, cls);
    assert.equal(Number(entry.level.integerValue), warlock ? 0 : 4);
    assert.deepEqual(Object.fromEntries(Object.entries(map(entry, "picks")).map(([k, v]) => [k, v.stringValue])), picks);
    const classSpells = strings(saved.spells);
    for (const spell of [picks.cantrip1, picks.cantrip2, picks.spell]) assert(!classSpells.includes(spell));
    if (warlock) {
      assert(strings(saved.features).includes(invocation(lesson)));
      assert(classSpells.includes("Expeditious Retreat"));
    }
    if (cls === "Fighter") {
      const tracks = map(saved, "progression");
      assert.equal(map(tracks, "levels").Fighter.integerValue, "4");
      const fighter = map(map(tracks, "secondary"), "Fighter");
      assert.deepEqual(strings(fighter.spells), []);
      assert.equal(fighter.laterInitiates, undefined);
      assert.deepEqual(saved.features, initial.features);
    }
    await region.getByText(/1× ohne Slot verfügbar/).waitFor();
    assert.equal(await rows.count(), 3);
    for (const name of [picks.cantrip1, picks.cantrip2, picks.spell]) {
      assert.equal(await rows.locator(".sh-spell-name").filter({ hasText: name }).count(), 1);
    }
    if (warlock) assert.match(await region.innerText(), /Save DC 12/); // INT, not Warlock CHA
    await shot(p, id + "-sheet", region);
    await b(rows, "Cast").click();
    const cast = p.getByRole("dialog", { name: picks.spell + " wirken" });
    await cast.getByRole("button", { name: /Magic Initiate.*ohne Slot/ }).click();
    await cast.waitFor({ state: "hidden" });
    await region.getByText(/Slot-freie Nutzung verbraucht/).waitFor();
    await p.reload();
    await region.getByText(/Slot-freie Nutzung verbraucht/).waitFor();
    const spent = await request(path, user);
    assert.equal(uses(spent, key), 1);
    assert.equal(map(spent, "spellCasts")[picks.spell].integerValue, "1");
    assert.deepEqual(map(spent, "slotsUsed"), {});
    assert.equal(await b(rows, "Cast").isEnabled(), warlock, "only the Warlock can still spend a slot");
    if (cls === "Monk") {
      // The Acolyte and the ASI have the very same level-1 spell, but different charges.
      for (const other of ["Magic Initiate", "Versatile: Magic Initiate"]) {
        assert.equal(uses(spent, other), 0);
        await section(other).getByText(/1× ohne Slot verfügbar/).waitFor();
      }
      await advance(true);
      const swap = d.getByRole("group", { name: "Magic Initiate (Druid) · optionaler Tausch", exact: true });
      await swap.getByLabel("Zauber Grad 1").selectOption("Goodberry");
      assert(await swap.getByLabel("Erster Cantrip").isDisabled());
      await next.click();
      assert.match(await summary.innerText(), /Healing Word → Goodberry/);
      const changed = await save();
      assert.equal(changed.level.integerValue, "5");
      const druid = map(map(changed, "laterInitiates"), list);
      assert.equal(druid.level.integerValue, "4");
      assert.equal(map(druid, "picks").spell.stringValue, "Goodberry");
      assert.equal(uses(changed, key), 1);
      assert.deepEqual(changed.magicInitiate, initial.magicInitiate);
      assert.deepEqual(changed.humanOriginFeat, initial.humanOriginFeat);
      await region.getByText(/Slot-freie Nutzung verbraucht/).waitFor();
      assert(await b(rows, "Cast").isDisabled());
    }
    await b(p, "☀ Lange Rast").click();
    await region.getByText(/1× ohne Slot verfügbar/).waitFor();
    await p.reload();
    await region.getByText(/1× ohne Slot verfügbar/).waitFor();
    assert.equal(uses(await request(path, user), key), 0);
    if (warlock) {
      await advance(true);
      await b(choice, "Tauschen: " + lesson).click();
      await add("Misty Visions");
      await next.click();
      assert.match(await summary.innerText(), /Misty Visions/);
      const removed = await save();
      assert.equal(removed.level.integerValue, "3");
      assert.deepEqual(map(removed, "laterInitiates"), {});
      assert(!strings(removed.features).includes(invocation(lesson)));
      assert(strings(removed.features).includes(invocation("Misty Visions")));
      assert.equal(await rows.count(), 0);
      assert.equal(await region.count(), 0);
    }
    console.log("PASS", width, id, list, "choice, summary, reloaded grant, free cast, recharge", warlock ? "and removal" : "");
  } catch (error) {
    await p.screenshot({ path: out + "/" + id + "-failed.png" });
    console.error(id, errors, (await p.locator("body").innerText()).slice(-1400));
    throw error;
  } finally {
    await p.context().close();
  }
}

try {
  await run(390, "Monk", "Druid");
  await run(1440, "Fighter", "Wizard");
  await run(390, "Warlock", "Cleric");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
