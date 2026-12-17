// Run with demo-tavern emulators and Vite: node scripts/roll-history-e2e.mjs ../shots/roll-history
import assert from "node:assert/strict";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

async function walkthrough(width, ruleset) {
  const [page, user] = await account("roll-history-" + width, width);
  const path = `users/${user.localId}/characters/hero`;
  await request(path, user, {
    ownerId: user.localId, name: "Ardis", className: "Fighter", level: 1, ruleset,
    species: "Human", background: "Soldier", abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 10, cha: 10 },
    maxHp: 12, currentHp: 6, tempHp: 0, ac: 12, speed: 30,
    skillProficiencies: [], savingThrows: ["str", "con"], spells: [], equipment: [], features: [], notes: "Keep",
    // Structured inventory uses rollParts, not the single-expression equipment path.
    // The custom name "Fire" must stay untouched even when the damage type translates.
    items: [{
      id: "blade", name: "Fire", qty: 1, category: "weapon", equipped: true,
      weapon: { kind: "martial", ranged: false, dmg: "1d8", type: "Slashing", properties: [] },
      effects: [{ kind: "extraDamage", dice: "1d6", type: "Fire" }],
    }],
  });
  await page.evaluate(() => localStorage.setItem("tavern.diceAnim", JSON.stringify({ anim: "off", sound: false })));
  await page.goto(base + "/sheet/hero");
  const longRest = b(page, "☀ Lange Rast");
  await longRest.waitFor();
  await page.evaluate(async () => {
    const { onRoll } = await import("/src/lib/rollEvents.ts");
    window.sheetEvents = [];
    onRoll(event => { window.sheetEvents.push(event); });
  });
  const events = () => page.evaluate(() => window.sheetEvents);
  const change = async locale => {
    await page.locator("select.locale-switch").selectOption(locale);
    await page.locator(`html[lang="${locale}"]`).waitFor();
  };
  const toast = page.locator(".sh-toast");
  const roundTripToast = async expected => {
    await toast.waitFor();
    for (const locale of ["de", "en", "de"]) {
      if (await page.locator("html").getAttribute("lang") !== locale) await change(locale);
      const actual = await toast.locator(".sh-toast-total, .sh-toast-ico, .sh-toast-label, .sh-toast-detail").allTextContents();
      const [total, title, detail] = expected[locale];
      assert.deepEqual(actual, [title, detail, total], "Active toast in " + locale);
    }
    await b(toast, "Schließen").click();
  };

  // The shared session accepts the ordinary rest confirmation.
  await longRest.click();
  const rest = {
    de: ["✦", "Lange Rast beendet", "8 Stunden · Trefferpunkte, Zauberplätze und Fähigkeiten wiederhergestellt"],
    en: ["✦", "Long rest complete", "8 hours · Hit points, spell slots and features restored"],
  };
  await toast.waitFor();
  const rested = await request(path, user);
  assert.equal(Number(rested.currentHp.integerValue), 12);
  await roundTripToast(rest);
  assert.deepEqual(await events(), []);

  // Desktop keeps Actions visible in a separate column.
  if (width === 390) await page.getByRole("tab", { name: "Aktionen", exact: true }).click();
  const blade = page.locator(".sh-attack").filter({ has: page.getByText("Fire", { exact: true }) });
  await blade.locator("button.sh-roll.dmg").click();
  await toast.waitFor();
  const emitted = await events();
  assert.equal(emitted.length, 1);
  assert.equal(emitted[0].kind, "damage");
  const { expression, total, rolls, modifier } = emitted[0].result;
  assert.equal(expression, "1d8+3+1d6");
  assert.deepEqual(rolls.map(d => d.sides), [8, 6]);
  assert.equal(modifier, 3);
  const slash = rolls[0].value + modifier, fire = rolls[1].value;
  assert.equal(total, slash + fire);
  const damage = {
    de: [String(total), "Fire – Schaden (Hieb + Feuer)", `${slash} Hieb + ${fire} Feuer · ${expression}`],
    en: [String(total), "Fire – Damage (Slashing + Fire)", `${slash} Slashing + ${fire} Fire · ${expression}`],
  };
  await roundTripToast(damage);

  await page.getByRole("tab", { name: "Extras", exact: true }).click();
  const rows = page.getByRole("tabpanel").locator(".sh-log");
  await rows.nth(1).waitFor();
  for (const [index, locale] of ["de", "en", "de"].entries()) {
    if (index) await change(locale);
    const history = await rows.evaluateAll(nodes => nodes.map(row => Array.from(row.children, cell => cell.textContent)));
    assert.deepEqual(history, [damage[locale], rest[locale]], "Existing entries in " + locale);
    assert(await rows.evaluateAll(nodes => nodes.every(row => [...row.children].every(
      cell => cell.scrollWidth <= cell.clientWidth + 1))), "No clipped roll details");
    assert.deepEqual(await events(), emitted, "Changing language must not emit or mutate a roll");
    assert.deepEqual(await request(path, user), rested, "No character edits after resting");
    if (index < 2) await shot(page, "roll-history-" + locale, rows.first());
  }
  await page.close();
  console.log("Sheet roll history passed", width, ruleset);
}

try {
  await walkthrough(390, "5e-2014");
  await walkthrough(1440, "5e-2024");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
