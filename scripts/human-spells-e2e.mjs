// Isolated demo-tavern only. The same spell can come from two separate grants.
import assert from "node:assert/strict";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

try {
  const [p, user] = await account("human-two", 1440);
  const path = "users/" + user.localId + "/characters/two";
  await request(path, user, {
    ownerId: user.localId, name: "Arin", className: "Monk", level: 1, ruleset: "5e-2024",
    species: "Human", background: "Acolyte", abilities: { str: 10, dex: 16, con: 14, int: 10, wis: 16, cha: 12 },
    maxHp: 10, currentHp: 7, tempHp: 0, ac: 16, speed: 30, skillProficiencies: ["Insight", "Religion", "Arcana"],
    savingThrows: ["str", "dex"], equipment: [], notes: "", spells: [], features: ["Magic Initiate (Cleric) (Feat)"],
    magicInitiate: { ability: "wis", cantrip1: "Guidance", cantrip2: "Sacred Flame", spell: "Healing Word" },
    humanOriginFeat: { feat: "Magic Initiate", list: "Druid", picks: { ability: "cha", cantrip1: "Guidance", cantrip2: "Druidcraft", spell: "Healing Word" } },
  });
  await p.goto(base + "/sheet/two?tab=spells");
  const bg = "Magic Initiate", human = "Versatile: Magic Initiate";
  const section = name => p.getByRole("region", { name, exact: true });
  const button = name => b(section(name), "Cast");
  async function spend(name) {
    await button(name).click();
    const modal = p.getByRole("dialog", { name: "Healing Word wirken" });
    await modal.getByRole("button", { name: /Magic Initiate.*ohne Slot/ }).click();
    await modal.waitFor({ state: "hidden" });
    await section(name).getByText(/Slot-freie Nutzung verbraucht/).waitFor();
    assert(await button(name).isDisabled());
  }
  assert.match(await section(bg).innerText(), /Save DC 13/);
  assert.match(await section(human).innerText(), /Save DC 11/);
  await spend(human);
  await p.reload();
  await section(human).getByText(/Slot-freie Nutzung verbraucht/).waitFor();
  assert(await button(bg).isEnabled());
  await shot(p, "two-grants", section(human));
  await spend(bg);
  const saved = await request(path, user);
  assert.equal(saved.spellCasts.mapValue.fields["Healing Word"].integerValue, "2");
  assert.deepEqual(Object.keys(saved.usesUsed.mapValue.fields).sort(), [bg, human]);
  await b(p, "☾ Kurze Rast").click();
  await b(p.getByRole("dialog", { name: "Kurze Rast" }), "Rast beenden").click();
  await p.reload();
  for (const name of [bg, human]) await section(name).getByText(/Slot-freie Nutzung verbraucht/).waitFor();
  await b(p, "☀ Lange Rast").click();
  for (const name of [bg, human]) await section(name).getByText(/1× ohne Slot verfügbar/).waitFor();
  await p.reload();
  for (const name of [bg, human]) assert(await button(name).isEnabled());
  assert.deepEqual(errors, []);
  console.log("PASS independent Cleric and Druid casts of the same spell, reload, Short and Long Rest");
} finally {
  await browser.close();
}
