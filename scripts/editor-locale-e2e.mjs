// Isolated demo-tavern emulators + Vite: node scripts/editor-locale-e2e.mjs ../shots/editor-locale
import assert from "node:assert/strict";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const name = "Strength · Stärke — My maps";
const boot = { timeout: 180_000 };

// Check the actual upstream dialog, not just the host toolbar or the language preference.
async function checkEditor(page, locale) {
  const de = locale === "de";
  const frame = page.frameLocator("iframe.azg-frame");
  assert.equal(await frame.locator("html").getAttribute("lang"), locale);
  await page.getByRole("tab", { name: de ? /Bearbeiten/ : /Edit/ }).click();
  await b(page.getByRole("tabpanel"), de ? "Staaten" : "States").click();
  await frame.locator("#statesEditor").waitFor();
  await frame.locator(".dialog-title", { hasText: de ? "Staaten-Editor" : "States Editor" }).waitFor();
  await shot(page, "world-editor-" + locale, page.getByRole("toolbar"));
  return frame.locator("html").evaluate(() => {
    const { options, pack } = window.FMG;
    return {
      seed: String(options.map.seed),
      states: pack.states.map(state => state?.name),
      towns: pack.burgs.map(town => town?.name),
    };
  });
}

try {
  const [page, user] = await account("editor-locale", 1440);
  await page.goto(base + "/maps");
  await b(page, "Weltkarte öffnen").click();
  const toolbar = page.getByRole("toolbar");
  await toolbar.getByRole("textbox", { name: "Name der Karte" }).fill(name);
  await b(toolbar, "Speichern").click(boot);
  await page.locator(".azg-toast.ok", { hasText: "Gespeichert in „Meine Karten“" }).waitFor(boot);
  const original = await checkEditor(page, "de");

  // Change language outside the full-screen editor and reopen the same private save.
  let saved;
  for (const locale of ["en", "de"]) {
    const de = locale === "de";
    await b(toolbar, de ? "Back" : "Zurück").click();
    await page.waitForURL(base + "/maps");
    await page.getByRole("combobox", { name: de ? "Language" : "Sprache" }).selectOption(locale);
    const row = page.getByRole("listitem").filter({ hasText: name });
    await b(row, de ? "Öffnen" : "Open").click();
    await page.locator(".azg-toast.ok", { hasText: de ? `„${name}“ geladen.` : `Loaded “${name}”.` }).waitFor(boot);
    assert.equal(await toolbar.getByRole("textbox", { name: de ? "Name der Karte" : "Map name" }).inputValue(), name);
    assert.deepEqual(await checkEditor(page, locale), original, "Reopening changed the generated map");
    const id = new URL(page.url()).searchParams.get("map");
    assert.ok(id);
    const meta = await request(`users/${user.localId}/maps/${id}`, user);
    assert.equal(meta.name.stringValue, name);
    if (saved) assert.deepEqual(meta, saved, "Reopening rewrote the saved map");
    saved = meta;
  }
  assert.deepEqual(errors, []);
  console.log("World editor DE → EN → DE: localized dialogs, original map and custom name preserved");
} finally {
  await browser.close();
}
