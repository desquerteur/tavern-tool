import assert from "node:assert/strict";
import { account, b, base, browser, errors, out, request, shot, strings } from "./spell-test-session.mjs";
import { readFileSync } from "node:fs";

const catalog = JSON.parse(readFileSync(new URL("../src/data/spells.json", import.meta.url), "utf8"));
const cleric = {
  cls: "Cleric", saves: ["wis", "cha"], cantrips: ["Guidance", "Sacred Flame", "Light"],
  first: ["Bless", "Command", "Cure Wounds", "Guiding Bolt"], learn: ["Healing Word"],
  remove: "Light", add: "Thaumaturgy",
};
const druid = {
  cls: "Druid", saves: ["int", "wis"], cantrips: ["Druidcraft", "Guidance"],
  first: ["Entangle", "Goodberry", "Fog Cloud", "Faerie Fire"], learn: ["Thunderwave"],
  remove: "Guidance", add: "Starry Wisp",
};
const sorcerer = {
  cls: "Sorcerer", saves: ["con", "cha"], cantrips: ["Fire Bolt", "Light", "Mage Hand", "Ray of Frost"],
  first: ["Charm Person", "Magic Missile"], learn: ["Shield", "Sleep"],
  remove: "Ray of Frost", add: "Sorcerous Burst",
};
const warlock = {
  cls: "Warlock", saves: ["wis", "cha"], cantrips: ["Eldritch Blast", "Mage Hand"],
  first: ["Charm Person", "Hellish Rebuke"], learn: ["Hex"],
  remove: "Mage Hand", add: "Minor Illusion",
  features: ["Pact Magic", "Armor of Shadows (Eldritch Invocation)"],
};

async function pick(d, group, names) {
  await b(d, group).click();
  for (const name of names) await d.locator(".bld-spell-main").getByText(name, { exact: true }).click();
}

async function options(select) {
  await select.waitFor();
  return select.locator("option").evaluateAll(nodes => nodes.map(n => n.value).filter(Boolean).sort());
}

async function exchange(p, d, fixture, label) {
  const { cls, cantrips, remove, add } = fixture;
  const next = b(d, "Weiter");
  const old = d.getByLabel("Cantrip ersetzen", { exact: true });
  const replacement = d.getByLabel("Neuer Cantrip", { exact: true });
  assert.deepEqual(await options(old), [...cantrips].sort(), "only this track's existing cantrips");
  await old.selectOption(remove);
  assert(await next.isDisabled(), "an incomplete exchange must block advancement");
  const legal = catalog.filter(s => s.level === 0 && s.classes.includes(cls) && !cantrips.includes(s.name));
  assert.deepEqual(await options(replacement), legal.map(s => s.name).sort(), cls + " replacement list");
  await replacement.selectOption(add);
  assert(await next.isEnabled());
  await b(d, "Cantrips").click();
  assert.equal(await d.locator(".bld-spell-main").getByText(add, { exact: true }).count(), 0);
  await old.selectOption("");
  assert.equal(await replacement.count(), 0);
  assert(await next.isEnabled(), "cancelling must not consume any picks");
  await old.selectOption(remove);
  assert(await next.isDisabled(), "cancelled selection must not leak into a new exchange");
  await replacement.selectOption(add);
  await shot(p, label, d.locator(".card").filter({ has: p.getByLabel("Cantrip ersetzen", { exact: true }) }));
}

async function openWizard(p, cls) {
  await b(p, "Level Up").click();
  await p.locator(".lu-row").filter({ has: p.getByText(cls, { exact: true }) }).click();
  const d = p.getByRole("dialog", { name: "Stufenaufstieg" });
  await b(d, "Weiter").click(); // Fixed HP
  return d;
}

async function save(p, d) {
  await b(d, "Aufsteigen").click();
  await d.waitFor({ state: "hidden" });
  await p.reload();
  await p.locator(".sh-spell-name").first().waitFor();
}

async function sheet(p, expected) {
  const names = await p.locator(".sh-spell-name").evaluateAll(nodes => nodes.map(n => n.firstChild.textContent.trim()));
  assert.deepEqual(names.sort(), [...expected].sort(), "exact spell rows after reload");
}

async function advance(fixture, { legacy = false, secondary, width = 1440 } = {}) {
  const { cls, cantrips, first, learn, remove, add } = fixture;
  const starter = secondary?.from ?? fixture;
  const initial = [...starter.cantrips, ...starter.first];
  const id = (legacy ? "2014-" : "2024-") + (secondary ? starter.cls + "-" : "") + cls;
  const [p, user] = await account(id, width);
  const path = "users/" + user.localId + "/characters/" + id;
  try {
    await request(path, user, {
      ownerId: user.localId, name: "Rin", className: starter.cls, level: 1, ruleset: legacy ? "5e-2014" : "5e-2024",
      species: "Human", background: legacy ? "Acolyte" : "Soldier",
      abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 16, cha: 16 },
      maxHp: cls === "Sorcerer" ? (legacy ? 9 : 8) : 10, currentHp: 8, tempHp: 0, ac: 12, speed: 30,
      skillProficiencies: [], savingThrows: starter.saves, equipment: [], notes: "Keep",
      spells: initial, features: starter.features ?? [], ...(legacy && { subclass: "Draconic Bloodline" }),
    });
    await p.goto(base + "/sheet/" + id + "?tab=spells");
    if (secondary) {
      // Create the second track through the real advancement flow. Both tracks know Guidance.
      const entry = await openWizard(p, cls);
      assert(await b(entry, "Weiter").isDisabled(), "secondary class entry requires an order");
      await entry.getByRole("radio", { name: secondary.choice, exact: true }).check();
      await b(entry, "Weiter").click();
      await pick(entry, "Cantrips", cantrips);
      await pick(entry, "Grad 1", first);
      assert.equal(await entry.getByLabel("Cantrip ersetzen").count(), 0, "no exchange on entry");
      await b(entry, "Weiter").click();
      await save(p, entry);
      for (const skill of ["Arcana", secondary.skill]) {
        const row = p.locator(".sh-row").filter({ has: p.getByText(skill, { exact: true }) });
        assert.equal(await row.locator(".sh-row-val").textContent(), "+3", "secondary order bonus: " + skill);
      }
    }

    const d = await openWizard(p, cls);
    const next = b(d, "Weiter");
    if (cls === "Sorcerer" && !legacy) {
      const choice = d.getByTestId("metamagic-choice");
      for (const name of ["Quickened Spell", "Twinned Spell"]) await b(choice, name).click();
    }
    await next.click();
    assert(await next.isDisabled(), "new leveled spells are still required");
    await pick(d, "Grad 1", learn);
    assert(await next.isEnabled(), "the exchange must be optional");
    if (legacy) {
      assert.equal(await d.getByLabel("Cantrip ersetzen", { exact: true }).count(), 0);
      await shot(p, id, d.locator(".bld-spell-tabs"));
    } else {
      await exchange(p, d, fixture, id);
    }
    await next.click();
    if (cls === "Warlock") {
      const invocation = d.getByTestId("invocation-choice").getByLabel("Invocation hinzufügen");
      await invocation.selectOption("Agonizing Blast: Eldritch Blast");
      await invocation.selectOption("Eldritch Spear: Eldritch Blast");
      await next.click();
    }
    if (!legacy) await d.getByText("Cantrip getauscht: " + remove + " → " + add, { exact: true }).waitFor();
    await save(p, d);
    const saved = await request(path, user);
    assert.equal(Number(saved.level.integerValue), secondary ? 3 : 2);
    let track = saved;
    if (secondary) {
      const progression = saved.progression.mapValue.fields;
      assert.equal(Number(progression.levels.mapValue.fields[cls].integerValue), 2);
      track = progression.secondary.mapValue.fields[cls].mapValue.fields;
      assert(strings(track.features).includes(secondary.title + ": " + secondary.choice), "second level retained order");
      assert.deepEqual(strings(saved.features), [], "order belongs only to the new class");
      assert.deepEqual(strings(saved.spells), initial, "starter retained Guidance and all other picks");
      const source = p.getByLabel("Zauberklasse");
      await source.selectOption(starter.cls);
      await sheet(p, initial);
      await source.selectOption(cls);
    }
    const expected = [...cantrips.map(n => !legacy && n === remove ? add : n), ...first, ...learn];
    assert.deepEqual(strings(track.spells).sort(), [...expected].sort(), id + " saved spell list");
    await sheet(p, expected);
    assert.deepEqual(errors, []);
    console.log("PASS", id, "1→2:", legacy ? "no exchange" : remove + " → " + add, "and reload");
  } catch (error) {
    await p.screenshot({ path: out + "/" + id + "-failed.png" });
    console.error(id, errors, (await p.locator("body").innerText()).slice(-1200));
    throw error;
  } finally {
    await p.context().close();
  }
}

try {
  await advance(cleric, { width: 390 });
  await advance(druid);
  await advance(sorcerer);
  await advance(warlock, { width: 390 });
  await advance({ ...sorcerer, learn: ["Shield"] }, { legacy: true });
  // The extra cantrip is an ordinary pick and may be exchanged on the next level.
  await advance({ ...druid, cantrips: [...druid.cantrips, "Mending"] }, {
    secondary: { from: cleric, title: "Primal Order", choice: "Magician", skill: "Nature" },
  });
  await advance({ ...cleric, cantrips: [...cleric.cantrips, "Mending"], remove: "Mending" }, {
    secondary: { from: druid, title: "Divine Order", choice: "Thaumaturge", skill: "Religion" },
  });
} finally {
  await browser.close();
}
