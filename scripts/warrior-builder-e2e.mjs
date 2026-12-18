// Signed-in Warrior style creation and editing on the local demo-tavern emulators only.
import { chooseElf } from "./builder-elf.mjs";
import assert from "node:assert/strict";
import { completeEquipment } from "./builder-equipment.mjs";
import { account, b, base, browser, errors, out, request, shot, strings } from "./spell-test-session.mjs";

async function build(cls, width) {
  const paladin = cls === "Paladin";
  const style = paladin ? "Blessed Warrior" : "Druidic Warrior";
  const skills = paladin ? ["Insight", "Religion"] : ["Insight", "Nature", "Survival"];
  const cantrips = ["Guidance", paladin ? "Sacred Flame" : "Druidcraft"];
  const prepared = paladin ? ["Bless", "Command", "Cure Wounds"] : ["Alarm", "Goodberry", "Cure Wounds"];
  const expected = [style + " (Fighting Style)", ...cantrips.map(name => name + " (" + style + ")")];
  const [p, user] = await account("warrior-builder-" + cls, width);
  const next = b(p, "Weiter →");
  const styles = p.locator(".warrior-styles");
  const pool = p.locator(".warrior-cantrips");
  async function pick(label, action) {
    await p.locator(".bld-choice-head").filter({ has: p.getByText(label, { exact: true }) }).click();
    await b(p, action).click();
  }
  async function verify(id, name) {
    const saved = await request("users/" + user.localId + "/characters/" + id, user);
    assert.equal(saved.name.stringValue, name);
    assert.equal(saved.ruleset.stringValue, "5e-2024");
    assert.equal(saved.className.stringValue, cls);
    assert.equal(Number(saved.level.integerValue), 2);
    assert.deepEqual(strings(saved.spells).sort(), [...prepared].sort(), "style must not consume preparations");
    const tags = strings(saved.features).filter(f => /\((Fighting Style|Blessed Warrior|Druidic Warrior)\)$/.test(f));
    assert.deepEqual(tags.sort(), [...expected].sort());
  }

  try {
    await p.goto(base + "/builder?level=1");
    await p.getByRole("button", { name: /Regeln 2024/ }).click();
    await next.click();
    await pick(cls, "Klasse wählen");
    for (const skill of skills) await b(p, skill).click();
    assert.equal(await styles.count(), 0, "no Fighting Style at level 1");
    assert.equal(await pool.count(), 0);
    assert(await next.isEnabled());
    await p.locator(".bld-level select").selectOption("2");
    if (!paladin) await b(p.locator(".bld-options .bld-chips").last(), "Nature").click(); // Expertise
    const option = styles.locator("button").filter({ hasText: style });
    await option.waitFor();
    assert(await next.isDisabled(), "choose a style first");
    assert.equal(await styles.locator("button").filter({ hasText: paladin ? "Druidic Warrior" : "Blessed Warrior" }).count(), 0);
    await option.click();
    await b(pool, cantrips[0]).click();
    assert(await next.isDisabled(), "a single cantrip is insufficient");
    assert.equal(await b(pool, paladin ? "Druidcraft" : "Sacred Flame").count(), 0, "wrong spell list");
    await b(pool, cantrips[1]).click();
    assert(await next.isEnabled());
    await shot(p, "builder-" + cls, pool);
    await next.click();
    await pick("Elf", "Spezies wählen");
    await chooseElf(p, "Perception");
    await next.click();
    await next.click(); // Standard Array
    await pick("Soldier", "Hintergrund wählen");
    await b(p.locator(".bld-bonus-row").nth(0), "Strength").click();
    await b(p.locator(".bld-bonus-row").nth(1), "Constitution").click();
    await next.click();
    await completeEquipment(p);
    await next.click();
    assert.equal(await p.locator(".bld-spell-tab.active").count(), 1); // Prepared list opens without a second click.
    for (const name of prepared) await p.locator(".bld-spell-main").filter({ has: p.getByText(name, { exact: true }) }).click();
    await next.click();
    await p.locator("#bld-name").fill(style);
    await b(p, "Speichern").click();
    await p.waitForURL("**/sheet/*");
    const id = new URL(p.url()).pathname.split("/").at(-1);
    await verify(id, style);

    await p.goto(base + "/sheet/" + id + "?tab=spells");
    const granted = p.locator('[data-spell-source="warrior-style"] .sh-spell-name');
    await granted.first().waitFor();
    await p.reload();
    for (const name of cantrips) await granted.filter({ hasText: name }).waitFor();
    assert.equal(await granted.count(), 2);

    await p.goto(base + "/builder/" + id);
    await pool.waitFor();
    for (const name of cantrips) assert((await pool.innerText()).includes(name));
    assert.equal(await pool.locator("button").count(), 0, "rename cannot exchange cantrips");
    await p.locator(".bld-step").filter({ hasText: "Fertig" }).click();
    await p.locator("#bld-name").fill("Renamed " + cls);
    await b(p, "Speichern").click();
    await p.waitForURL(base + "/sheet/" + id);
    await verify(id, "Renamed " + cls);
    console.log("PASS", width, cls, "2024 style level gate, creation, sheet reload and rename");
  } catch (error) {
    console.error(p.url(), errors, (await p.locator("body").innerText()).slice(-1600));
    await p.screenshot({ path: out + "/failed-builder-" + cls + ".png" });
    throw error;
  } finally {
    await p.context().close();
  }
}

try {
  await build("Paladin", 390);
  await build("Ranger", 1440);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
