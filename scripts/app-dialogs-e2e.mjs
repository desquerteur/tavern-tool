// Real signed-in sessions, isolated demo Firestore and Auth only.
import assert from "node:assert/strict";
import { account, base, browser, b, errors, request, shot } from "./spell-test-session.mjs";

try {
  for (const width of [390, 1440]) {
    const [page, user] = await account("dialog" + width, width);
    page.removeAllListeners("dialog");
    page.on("dialog", d => { errors.push(d.type()); void d.dismiss(); });
    page.setDefaultTimeout(15000);
    const dialog = page.locator("dialog.tt-confirm");
    const open = async button => {
      await button.click();
      await dialog.waitFor();
      assert.equal(await dialog.count(), 1);
      assert.equal(await page.evaluate(() => document.activeElement?.textContent), "Abbrechen");
    };
    const closed = () => dialog.waitFor({ state: "detached" });
    await page.goto(base + "/sheet/demo");
    const long = b(page, "☀ Lange Rast");
    await open(long);
    await shot(page, "long-rest", dialog);
    await page.keyboard.press("Escape");
    await closed();
    assert(await long.evaluate(el => document.activeElement === el));
    await open(long);
    await page.goBack();
    await closed();
    assert.equal(page.url(), base + "/sheet/demo");
    await open(long);
    await page.mouse.click(2, 2);
    await closed();
    await open(long);
    await b(dialog, "Lange Rast").click();
    await page.getByText("Lange Rast beendet", { exact: true }).first().waitFor();
    const id = "dialogs" + width;
    const path = `users/${user.localId}/characters/${id}`;
    const hero = {
      ownerId: user.localId, name: "Ardis", className: "Fighter", level: 5, ruleset: "5e-2014",
      species: "Human", background: "Soldier", abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 10, cha: 10 },
      maxHp: 40, currentHp: 15, tempHp: 0, ac: 14, speed: 30,
      skillProficiencies: [], savingThrows: ["str", "con"], spells: [], equipment: [], features: [], notes: "Keep",
    };
    await request(path, user, hero);
    await page.goto(base + "/sheet/" + id);
    await open(long);
    await request(path, user, { ...hero, name: "Ardis II", currentHp: 21 });
    await page.getByText("Ardis II", { exact: true }).first().waitFor({ state: "attached" });
    await b(dialog, "Lange Rast").click();
    await dialog.getByRole("alert").waitFor();
    await b(dialog, "Schließen").click();
    await closed();
    assert.equal(Number((await request(path, user)).currentHp.integerValue), 21);
    await open(long);
    await b(dialog, "Lange Rast").click();
    await page.getByText("Lange Rast beendet", { exact: true }).first().waitFor();
    assert.equal(Number((await request(path, user)).currentHp.integerValue), 40);
    await page.goto(base + "/characters");
    const del = page.locator(".mc-del").first();
    await open(del);
    await shot(page, "delete", dialog);
    await page.keyboard.press("Enter");
    await closed();
    assert.equal((await request(path, user)).name.stringValue, "Ardis II");
    await open(del);
    await b(dialog, "Charakter löschen").click();
    await del.waitFor({ state: "detached" });
    await page.close();
    console.log("Passed", width, "rest, keyboard, history, backdrop, stale snapshot, delete");
  }
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
