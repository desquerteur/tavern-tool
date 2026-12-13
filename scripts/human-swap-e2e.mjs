// Signed-in demo-tavern only. Spend both grants before changing either one.
import assert from "node:assert/strict";
import { account, b, base, browser, errors, request, shot, strings } from "./spell-test-session.mjs";

const background = "Magic Initiate";
const human = "Versatile: Magic Initiate";
const cleric = "Magic Initiate (Cleric)";
const druid = "Versatile · Magic Initiate (Druid)";
const picks = { ability: "wis", cantrip1: "Guidance", cantrip2: "Sacred Flame", spell: "Healing Word" };
const versatile = { ability: "cha", cantrip1: "Guidance", cantrip2: "Druidcraft", spell: "Healing Word" };
const map = (d, key) => d[key].mapValue.fields;
const choices = d => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.stringValue]));

async function scenario(width, starter) {
  const [p, user] = await account("human-swap-" + width, width);
  const path = "users/" + user.localId + "/characters/swap";
  const mixed = starter === "Fighter";
  await request(path, user, {
    ownerId: user.localId, name: "Arin", className: starter, level: 1, ruleset: "5e-2024",
    species: "Human", background: "Acolyte", abilities: { str: 14, dex: 16, con: 14, int: 10, wis: 16, cha: 12 },
    maxHp: mixed ? 12 : 10, currentHp: 7, tempHp: 0, ac: 16, speed: 30,
    skillProficiencies: ["Insight", "Religion", "Arcana"], savingThrows: ["str", mixed ? "con" : "dex"],
    equipment: [], notes: "", spells: [], features: ["Magic Initiate (Cleric) (Feat)"],
    ...(mixed && { weaponMasteries: ["greatsword", "flail", "javelin"] }),
    magicInitiate: picks, humanOriginFeat: { feat: "Magic Initiate", list: "Druid", picks: versatile },
  });
  // account() waits for the signed-in Meine Charaktere heading before returning.
  await p.goto(base + "/sheet/swap?tab=spells");
  const section = name => p.getByRole("region", { name, exact: true });
  for (const grant of [background, human]) {
    await b(section(grant), "Cast").click();
    const modal = p.getByRole("dialog", { name: "Healing Word wirken" });
    await modal.getByRole("button", { name: /Magic Initiate.*ohne Slot/ }).click();
    await modal.waitFor({ state: "hidden" });
    await section(grant).getByText(/Slot-freie Nutzung verbraucht/).waitFor();
  }

  async function advance(level, reset) {
    await b(p, "Level Up").click();
    const chooser = p.getByRole("dialog", { name: "Klasse wählen" });
    await chooser.locator(".lu-row").filter({ has: p.getByText("Monk", { exact: true }) }).click();
    const dialog = p.getByRole("dialog", { name: "Stufenaufstieg" });
    await b(dialog, "Weiter").click();
    const group = name => dialog.getByRole("group", { name: name + " · optionaler Tausch", exact: true });
    const bg = group(cleric), extra = group(druid);
    const cantrip = bg.getByLabel("Erster Cantrip");
    const spell = extra.getByLabel("Zauber Grad 1");
    const before = level === 2 ? "Healing Word" : "Entangle";
    const next = level === 2 ? "Entangle" : "Goodberry";
    assert.equal(await spell.inputValue(), before);
    await cantrip.selectOption("Light");
    assert(await bg.getByLabel("Zauber Grad 1").isDisabled());
    assert(await spell.isEnabled());
    await spell.selectOption(next);
    assert(await extra.getByLabel("Zweiter Cantrip").isDisabled());
    if (reset) {
      await b(group(reset), "Tausch zurücksetzen").click();
      assert.equal(await bg.getByLabel("Zauber Grad 1").isEnabled(), reset === cleric);
      assert.equal(await extra.getByLabel("Zweiter Cantrip").isEnabled(), reset === druid);
    }
    const savedCantrip = reset === cleric ? picks.cantrip1 : "Light";
    const savedSpell = reset === druid ? before : next;
    assert.equal(await cantrip.inputValue(), savedCantrip);
    assert.equal(await spell.inputValue(), savedSpell);
    await shot(p, "human-swap-" + level, extra);
    await b(dialog, "Weiter").click();
    const review = dialog.locator(".lu-summary");
    await review.waitFor();
    const expected = [
      ...(reset === cleric ? [] : [cleric + ": Guidance → Light"]),
      ...(reset === druid ? [] : [druid + ": " + before + " → " + next]),
    ];
    assert.deepEqual((await review.locator("li").filter({ hasText: "Magic Initiate" }).allTextContents()).sort(), expected.sort());
    await shot(p, "human-review-" + level, review);
    await b(dialog, "Aufsteigen").click();
    await dialog.waitFor({ state: "hidden" });
    await p.reload();
    for (const [grant, replacement] of [[background, savedCantrip], [human, savedSpell]]) {
      const area = section(grant);
      await area.getByText(/Slot-freie Nutzung verbraucht/).waitFor();
      assert(await b(area, "Cast").isDisabled());
      assert.equal(await area.locator(".sh-spell-name").filter({ hasText: replacement }).count(), 1);
    }
    const saved = await request(path, user);
    assert.equal(Number(saved.level.integerValue), level);
    assert.equal(saved.className.stringValue, starter);
    assert.deepEqual(choices(map(saved, "magicInitiate")), { ...picks, cantrip1: savedCantrip });
    const origin = map(saved, "humanOriginFeat");
    assert.equal(origin.feat.stringValue, "Magic Initiate");
    assert.equal(origin.list.stringValue, "Druid");
    assert.deepEqual(choices(map(origin, "picks")), { ...versatile, spell: savedSpell });
    for (const grant of [background, human]) assert.equal(map(saved, "usesUsed")[grant].integerValue, "1");
    assert.equal(map(saved, "spellCasts")["Healing Word"].integerValue, "2");
    assert.deepEqual(strings(saved.spells), []);
    if (mixed) {
      const progression = map(saved, "progression");
      assert.equal(map(progression, "levels").Fighter.integerValue, "1");
      assert.equal(Number(map(progression, "levels").Monk.integerValue), level - 1);
      const monk = map(map(progression, "secondary"), "Monk");
      assert.deepEqual(strings(monk.spells), []);
      assert.equal(monk.magicInitiate, undefined);
      assert.equal(monk.humanOriginFeat, undefined);
    }
  }

  await advance(2, mixed ? cleric : undefined);
  if (mixed) await advance(3, druid);
  await p.context().close();
  console.log("PASS", width, starter, "→ Monk: independent Magic Initiate swaps, review, spent grants after reload");
}

try {
  await scenario(390, "Monk");
  await scenario(1440, "Fighter");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
