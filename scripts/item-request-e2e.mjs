// Demo emulator only. The session helper verifies VITE_USE_EMULATOR before login.
import assert from "node:assert/strict";
import { account, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const store = "http://127.0.0.1:8089/v1/projects/demo-tavern/databases/(default)/documents";
try {
  for (const width of [390, 1440]) {
    const [page, user] = await account("request" + width, width);
    const mobile = width === 390;
    await page.locator("select.locale-switch").selectOption(mobile ? "de" : "en");
    await page.getByRole("heading", { name: mobile ? "Meine Charaktere" : "My characters", exact: true }).waitFor();
    const edition = mobile ? "5e-2014" : "5e-2024";
    const name = mobile ? "Sternenlaterne" : "Reisekompass";
    const note = "Für unsere nächste Reise.";
    const requestLabel = mobile ? "Gegenstand anfragen" : "Request an item";
    const click = label => page.getByRole("button", { name: label, exact: true }).click();
    await page.goto(base + (mobile ? "/rules?tab=items&edition=" + edition : "/sheet/demo"));
    await page.locator(".avatar-btn").waitFor();
    if (!mobile) await click("+ From the rules");
    const search = page.getByRole("searchbox", { name: mobile ? "Gegenstände durchsuchen" : "Search items", exact: true });
    await search.fill(name);
    await click(requestLabel);
    const dialog = page.locator("dialog.item-request");
    const field = dialog.getByLabel(mobile ? "Name des Gegenstands" : "Item name", { exact: true });
    assert.equal(await field.inputValue(), name);
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await search.inputValue(), name);
    await click(requestLabel);
    await field.fill("   ");
    const send = dialog.getByRole("button", { name: mobile ? "Anfrage senden" : "Send request", exact: true });
    assert(await send.isDisabled());
    await field.fill(name);
    await dialog.getByLabel(mobile ? "Hinweis (optional)" : "Note (optional)", { exact: true }).fill(note);
    await shot(page, "item-request", dialog);
    if (mobile) {
      // Suspend only the demo Firestore transport, keeping the local page online.
      await page.evaluate(async () => {
        const { db } = await import("/src/lib/firebase.ts");
        const { disableNetwork, enableNetwork } = await import(performance.getEntriesByType("resource").find(r => r.name.includes("/firebase_firestore.js")).name);
        await disableNetwork(db);
        window.resumeStore = () => enableNetwork(db);
      });
      await send.click();
      await dialog.getByText(/Bestätigung des Servers/).waitFor();
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      await search.fill("Other search");
      await click(requestLabel);
      assert.equal(await field.inputValue(), name);
      assert(await dialog.locator("button[type=submit]").isDisabled());
      await dialog.locator("footer button[type=button]").click();
      await dialog.waitFor({ state: "hidden" });
      await click(requestLabel);
      await page.evaluate(() => window.resumeStore());
    } else await send.click();
    await dialog.getByRole("link", { name: mobile ? "Anfrage ansehen" : "View request", exact: true }).click();
    await page.locator(".fbp-detail").waitFor();
    const id = new URL(page.url()).searchParams.get("id");
    assert(id);
    const data = await request("feedback/" + id, user);
    assert.equal(data.uid.stringValue, user.localId);
    assert.equal(data.type.stringValue, "item");
    assert.equal(data.title.stringValue, name);
    assert.equal(data.text.stringValue, note);
    assert.equal(data.status.stringValue, "neu");
    assert.deepEqual(data.context.mapValue.fields, { edition: { stringValue: edition } });
    assert.equal(await page.locator(".fbp-detail select").count(), 0);
    const result = await fetch(store + "/feedback/" + id + "?updateMask.fieldPaths=status&updateMask.fieldPaths=outcome", {
      method: "PATCH", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
      body: JSON.stringify({ fields: { status: { stringValue: mobile ? "abgelehnt" : "erledigt" },
        outcome: { stringValue: mobile ? "license" : "added" } } }),
    });
    assert.equal(result.status, 200);
    const outcome = page.locator(".fbp-detail").getByRole("status").filter({
      hasText: mobile ? "Keine offene Lizenz für die Veröffentlichung." : "Added to the shared catalog.",
    });
    await outcome.waitFor();
    if (mobile) await page.getByText(/Eigener Gegenstand/).waitFor();
    await shot(page, "item-outcome", page.locator(".fbp-detail"));
    await page.reload();
    await outcome.waitFor();
    await page.close();
    console.log("Passed", width, edition);
  }
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
