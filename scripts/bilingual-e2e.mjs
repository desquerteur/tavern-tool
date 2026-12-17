// Run with the isolated demo-tavern emulators and Vite: node scripts/bilingual-e2e.mjs ../shots/bilingual
import assert from "node:assert/strict";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

// These custom names deliberately collide with translatable rule terms.
const hero = "Shield";
const campaign = "Hunter";
const notes = "Strength · Stärke — leave this exactly as written.";
const heading = (page, name) => page.getByRole("heading", { name, exact: true });
const language = (page, locale) => page.getByRole("combobox", {
  name: locale === "de" ? "Sprache" : "Language", exact: true,
});

async function checkLocale(page, locale) {
  await language(page, locale).waitFor();
  assert.equal(await language(page, locale).inputValue(), locale);
  assert.equal(await page.locator("html").getAttribute("lang"), locale);
}

async function change(page, to) {
  const url = page.url();
  await language(page, to === "de" ? "en" : "de").selectOption(to);
  await checkLocale(page, to);
  assert.equal(page.url(), url, "Changing language should preserve the current route and query");
}

async function walkthrough(dm, width, ruleset) {
  const [page, player] = await account("bilingual-" + width, width);
  const uid = player.localId;
  const campaignId = "languages-" + uid;
  const campaignPath = "campaigns/" + campaignId;
  const characterPath = "users/" + uid + "/characters/hero";
  const identity = { name: hero, species: "Human", className: "Fighter", level: 1 };
  const party = await request(campaignPath, dm, {
    ownerId: dm.localId, members: [dm.localId, uid], name: campaign, level: 1,
    memberNames: { [dm.localId]: "Skye", [uid]: "River" }, settings: { ruleset },
    characterRefs: [{ uid, characterId: "hero", ...identity }], createdAt: Date.now(),
  });
  const character = await request(characterPath, player, {
    ...identity, ownerId: uid, campaignId, ruleset, background: "Soldier",
    abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 13, cha: 10 },
    maxHp: 12, currentHp: 9, tempHp: 0, ac: 14, speed: 30, savingThrows: ["str", "con"],
    skillProficiencies: ["Athletics", "Perception"], features: ["Second Wind"],
    equipment: [], spells: [], notes, backstory: "Soldier",
  });

  await checkLocale(page, "de");
  const card = page.getByRole("article").filter({ has: heading(page, hero) });
  await card.getByText("Stufe 1 · Mensch · Kämpfer", { exact: true }).waitFor();
  await card.getByText("In Kampagne", { exact: true }).waitFor();
  await change(page, "en");
  await heading(page, "My characters").waitFor();
  await card.getByText("Level 1 · Human · Fighter", { exact: true }).waitFor();
  await page.reload();
  await heading(page, "My characters").waitFor();
  await checkLocale(page, "en");
  await card.getByText("In a campaign", { exact: true }).waitFor();
  await b(card, "Campaign").click();
  await page.waitForURL(base + "/" + campaignPath);
  await b(page.getByRole("navigation", { name: "Campaign sections" }), "Party").click();

  const memberSheet = page.getByRole("link", { name: hero, exact: true });
  for (const locale of ["en", "de"]) {
    if (locale === "de") await change(page, locale);
    const de = locale === "de";
    await heading(page, campaign).waitFor();
    await heading(page, de ? "Spielleitung" : "Game master").waitFor();
    await b(page, de ? "Verlassen" : "Leave").waitFor();
    await page.getByText("River", { exact: true }).waitFor();
    await page.getByText(de ? "Stufe 1 Mensch Kämpfer" : "Level 1 Human Fighter", { exact: true }).waitFor();
    assert.equal(await memberSheet.getAttribute("href"), "/sheet/hero");
    await shot(page, "party-" + locale, heading(page, campaign));
  }

  await memberSheet.click();
  await page.waitForURL(base + "/sheet/hero");
  await page.getByRole("tab", { name: "Notizen" }).click();
  for (const locale of ["de", "en"]) {
    if (locale === "en") await change(page, locale);
    const de = locale === "de";
    const label = de ? "Notizen" : "Notes";
    await page.getByRole("tab", { name: label, selected: true }).waitFor();
    assert.equal(await page.getByRole("textbox", { name: label, exact: true }).inputValue(), notes);
    await page.getByText(de ? "Mensch Kämpfer 1" : "Human Fighter 1", { exact: true }).waitFor();
    await page.getByRole("button", { name: de ? /^Trefferpunkte 9 von 12/ : /^Hit Points 9 of 12/ }).waitFor();
    await shot(page, "sheet-" + locale, heading(page, hero));
  }

  // Changing language must not remount the edit wizard or save unfinished edits.
  await page.goto(base + "/builder/hero");
  await heading(page, "Edit character").waitFor();
  await page.getByRole("navigation", { name: "Steps" }).getByRole("button", { name: /Finish/ }).click();
  const name = page.getByRole("textbox", { name: "Name", exact: true });
  const story = locale => page.getByRole("textbox", { name: locale === "de" ? /^Hintergrundgeschichte/ : /^Backstory/ });
  assert.equal(await name.inputValue(), hero);
  assert.equal(await story("en").inputValue(), "Soldier");
  await name.fill("Schild / Shield");
  await story("en").fill(notes);
  for (const locale of ["de", "en"]) {
    await change(page, locale);
    await heading(page, locale === "de" ? "Charakter bearbeiten" : "Edit character").waitFor();
    assert.equal(await name.inputValue(), "Schild / Shield");
    assert.equal(await story(locale).inputValue(), notes);
    await shot(page, "editor-" + locale, story(locale));
  }

  await page.getByRole("link", { name: "Profile", exact: true }).click();
  await b(page, "Sign out").click();
  await heading(page, "Deine Helden. Dein Tisch.").waitFor();
  await checkLocale(page, "de");
  await change(page, "en");
  await heading(page, "Your heroes. Your table.").waitFor();
  await page.reload();
  await heading(page, "Your heroes. Your table.").waitFor();
  await checkLocale(page, "en");
  await change(page, "de");
  await heading(page, "Deine Helden. Dein Tisch.").waitFor();
  assert.deepEqual(await page.evaluate(id => [
    localStorage.getItem("tavern.locale"), localStorage.getItem("tavern.locale:" + id),
  ], uid), ["de", "en"], "Guest changes must not overwrite the signed-in preference");

  assert.deepEqual(await request(characterPath, player), character, "Character fields changed");
  assert.deepEqual(await request(campaignPath, player), party, "Campaign or membership changed");
  await page.close();
  console.log("Bilingual walkthrough passed", width, ruleset);
}

try {
  const [dmPage, dm] = await account("bilingual-dm", 1440);
  await dmPage.close();
  await walkthrough(dm, 1440, "5e-2024");
  await walkthrough(dm, 390, "5e-2014");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
