// Local emulator only (demo-tavern). Pass the screenshot directory as argv[2].
// A DM switches "Spell slot spending" while a signed-in player pays ordinary sheet spells.
// On: one slot option stays one click. Off: every paid slot needs an explicit confirmation.
// Rules used: SRD 5.2.1 spell slots, Concentration, Wild Companion and Boon of Spell Recall (CC-BY-4.0).
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const counts = map => Object.fromEntries(Object.entries(map?.mapValue?.fields ?? {})
  .map(([key, value]) => [key, Number(value.integerValue)]));

try {
  const [page, player] = await account("slots-player", 1440);
  const [dmPage, dm] = await account("slots-dm", 390);
  for (const p of [page, dmPage]) await p.locator("select.locale-switch").selectOption("en");
  const a = "slots-a-" + player.localId;
  const other = "slots-b-" + player.localId;
  const path = id => "campaigns/" + id;
  const sheet = id => "users/" + player.localId + "/characters/" + id;
  const campaign = {
    ownerId: dm.localId, members: [dm.localId, player.localId], memberNames: {}, name: "Slot party",
    level: 1, characterRefs: [], settings: { ruleset: "5e-2024" },
  };
  const wizardSpells = ["Fire Bolt", "Magic Missile", "Fog Cloud", "Detect Magic"];
  // Level 2 Wizard: three level 1 slots and no higher slot, so a non-ritual spell has exactly one option.
  const seedWizard = (id, campaignId, extra = {}) => request(sheet(id), { idToken: "owner" }, {
    ownerId: player.localId, ...(campaignId && { campaignId }), name: id, ruleset: "5e-2024", species: "Human",
    className: "Wizard", level: 2, abilities: { str: 10, dex: 14, con: 14, int: 16, wis: 12, cha: 10 },
    background: "Sage", equipment: [], spells: wizardSpells, preparedSpells: wizardSpells.slice(1), features: [],
    skillProficiencies: [], savingThrows: ["int", "wis"], speed: 30, ac: 12, currentHp: 14, maxHp: 14, tempHp: 0,
    notes: "", slotsUsed: {}, spellCasts: {}, usesUsed: {}, concentration: "", ...extra,
  });
  const ids = { wiz: "wiz-" + a, other: "wiz-" + other, solo: "solo-" + player.localId,
    recall: "recall-" + a, druid: "druid-" + a };
  for (const id of [a, other]) {
    await request(path(id), dm, campaign);
    const refs = id === a ? [ids.wiz, ids.recall, ids.druid] : [ids.other];
    await request(path(id), { idToken: "owner" }, {
      ...campaign, characterRefs: refs.map(characterId => ({ uid: player.localId, characterId, name: characterId })),
    });
  }
  await seedWizard(ids.wiz, a);
  await seedWizard(ids.other, other);
  await seedWizard(ids.solo);
  await seedWizard(ids.recall, a, { level: 19, subclass: "Evoker", features: ["Boon of Spell Recall (Feat)"],
    currentHp: 96, maxHp: 96 });
  await request(sheet(ids.druid), { idToken: "owner" }, {
    ownerId: player.localId, campaignId: a, name: ids.druid, ruleset: "5e-2024", species: "Elf",
    className: "Druid", level: 2, abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 16, cha: 10 },
    background: "Soldier", equipment: [], spells: ["Guidance", "Healing Word", "Fog Cloud"], features: ["Spellcasting"],
    skillProficiencies: [], savingThrows: ["int", "wis"], speed: 30, ac: 14, currentHp: 17, maxHp: 17, tempHp: 0,
    notes: "", slotsUsed: {}, spellCasts: {}, usesUsed: {}, concentration: "",
  });

  const state = async id => {
    const saved = await request(sheet(id), player);
    return { slots: counts(saved.slotsUsed), casts: counts(saved.spellCasts), uses: counts(saved.usesUsed),
      concentration: saved.concentration?.stringValue ?? "" };
  };
  const persisted = async (id, expected) => {
    for (let i = 0; ; i++) {
      const actual = await state(id);
      if (isDeepStrictEqual(actual, expected)) break;
      if (i >= 50) assert.deepEqual(actual, expected, id);
      await delay(100);
    }
    // A late duplicate write must not slip in after the first matching read.
    await delay(600);
    assert.deepEqual(await state(id), expected, id + " after settling");
  };
  const unchanged = async (id, expected) => {
    await delay(600);
    assert.deepEqual(await state(id), expected, id + " must not change");
  };

  const wizard = dmPage.getByRole("dialog", { name: "Campaign settings" });
  const setSlots = async (id, on) => {
    await dmPage.goto(base + "/campaigns/" + id + "?setup=1&step=3");
    const area = wizard.getByRole("switch", { name: "Spell slot spending" });
    await area.waitFor();
    assert.equal(await area.isChecked(), !on);
    assert.equal(await wizard.getByRole("group", { name: "Automation", exact: true }).getByRole("switch").count(), 11);
    if (on) await area.check();
    else await area.uncheck();
    assert(await wizard.getByRole("switch", { name: "Rest recovery" }).isChecked(), "only slots may change");
    await wizard.locator(".wiz-steps button").nth(5).click();
    await wizard.getByRole("button", { name: "Save", exact: true }).click();
    await wizard.getByRole("button", { name: "Done", exact: true }).waitFor();
    const policy = (await request(path(id), player)).settings.mapValue.fields.automation.mapValue.fields;
    assert.equal(policy.defaultOn.booleanValue, true);
    assert.equal(policy.overrides.mapValue.fields?.slots?.booleanValue, on ? undefined : false);
  };

  const open = async (id, tab = "spells") => {
    await page.goto(base + "/sheet/" + id + "?tab=" + tab);
    await page.getByRole("heading", { name: id, exact: true }).waitFor();
  };
  const row = name => page.locator(".sh-spell").filter({ has: page.locator(".sh-spell-name", { hasText: name }) });
  const castButton = name => b(row(name), "Cast");
  const castDialog = name => page.getByRole("dialog", { name: "Cast " + name, exact: true });
  const level = (dialog, n) => dialog.locator(".sh-slotpick").getByRole("button", { name: new RegExp("^Level " + n + " ") });
  const selected = dialog => dialog.locator('.sh-slotpick button[aria-pressed="true"]');
  const mode = (dialog, value) => page.locator(`[role="dialog"][data-slot-mode="${value}"]`).and(dialog).waitFor();
  const oneClick = async (id, expected) => {
    await castButton("Magic Missile").click();
    await persisted(id, expected);
    assert.equal(await castDialog("Magic Missile").count(), 0, "one option on auto must not open a dialog");
  };

  // 1. Default on: one click pays the only slot option.
  await open(ids.wiz);
  const s = { slots: { 1: 1 }, casts: { "Magic Missile": 1 }, uses: {}, concentration: "" };
  await oneClick(ids.wiz, s);

  // 2. Stale auto → manual: a dialog opened on auto must not pay on the old mode after the DM switch.
  await castButton("Detect Magic").click();
  const detect = castDialog("Detect Magic");
  await mode(detect, "auto");
  await setSlots(a, false);
  await detect.getByTestId("slot-pay-stale").filter({ hasText: /Spell slot rules have changed/ }).waitFor();
  assert.equal(await detect.getByTestId("slot-pay-stale").getAttribute("role"), "alert");
  await mode(detect, "manual");
  await level(detect, 1).click();
  assert.equal(await selected(detect).count(), 1);
  await detect.getByTestId("slot-pay-panel").waitFor();
  await unchanged(ids.wiz, s);
  await detect.getByTestId("slot-pay-cancel").click();
  assert.equal(await selected(detect).count(), 0);
  await b(detect, "Close").click();
  await detect.waitFor({ state: "hidden" });
  await unchanged(ids.wiz, s);

  // 3. Manual: one option still asks; cancel and close write nothing; confirm writes exactly once.
  await castButton("Fog Cloud").click();
  const fog = castDialog("Fog Cloud");
  await mode(fog, "manual");
  const panel = fog.getByTestId("slot-pay-panel");
  const confirm = fog.getByTestId("slot-pay-confirm");
  assert.equal(await selected(fog).count(), 0, "nothing may be preselected");
  await level(fog, 1).click();
  assert.equal(await level(fog, 1).getAttribute("aria-pressed"), "true");
  const text = await panel.innerText();
  for (const part of ["Fog Cloud", "Level 1 slot", "Concentration"]) assert(text.includes(part), part);
  // The primary button is visually uppercased by CSS. Verify the actual localized label.
  assert(await confirm.isVisible());
  assert.equal(await confirm.textContent(), "Spend slot");
  await shot(page, "slot-confirm", fog);
  await unchanged(ids.wiz, s);
  await fog.getByTestId("slot-pay-cancel").click();
  assert.equal(await selected(fog).count(), 0);
  assert.equal(await confirm.count(), 0, "cancel must clear the pending payment");
  await unchanged(ids.wiz, s);
  await b(fog, "Close").click();
  await fog.waitFor({ state: "hidden" });
  await unchanged(ids.wiz, s);
  await castButton("Fog Cloud").click();
  await mode(fog, "manual");
  assert.equal(await selected(fog).count(), 0, "a closed dialog must not keep its old selection");
  await level(fog, 1).click();
  // Two synchronous clicks: a double submit must still spend one slot and count one cast.
  await confirm.evaluate(button => { button.click(); button.click(); });
  await fog.waitFor({ state: "hidden" });
  s.slots = { 1: 2 };
  s.casts = { ...s.casts, "Fog Cloud": 1 };
  s.concentration = "Fog Cloud";
  await persisted(ids.wiz, s);

  // 4. Stale manual → auto: the pending confirmation must not apply after the DM turns slots back on.
  await castButton("Magic Missile").click();
  const missile = castDialog("Magic Missile");
  await mode(missile, "manual");
  await level(missile, 1).click();
  await missile.getByTestId("slot-pay-confirm").waitFor();
  await setSlots(a, true);
  await missile.getByTestId("slot-pay-stale").waitFor();
  await shot(page, "slot-stale", missile);
  await mode(missile, "auto");
  assert.equal(await missile.getByTestId("slot-pay-confirm").count(), 0);
  assert.equal(await selected(missile).count(), 0);
  await unchanged(ids.wiz, s);
  // A fresh choice in the new mode pays at once.
  await level(missile, 1).click();
  await missile.waitFor({ state: "hidden" });
  s.slots = { 1: 3 };
  s.casts = { ...s.casts, "Magic Missile": 2 };
  await persisted(ids.wiz, s);
  await castButton("Magic Missile").waitFor();
  assert(await castButton("Magic Missile").isDisabled(), "no slot left and no ritual");

  // 5. Other campaign and solo sheet keep one-click while campaign A is manual.
  await setSlots(a, false);
  for (const id of [ids.other, ids.solo]) {
    await open(id);
    await oneClick(id, { slots: { 1: 1 }, casts: { "Magic Missile": 1 }, uses: {}, concentration: "" });
  }
  assert.equal((await request(path(other), player)).settings.mapValue.fields.automation, undefined);

  // 6. Manual Boon of Spell Recall: the player enters their own d4; no app roll.
  // Vite can serve more than the default 250 resources before the sheet is ready.
  await page.addInitScript(() => performance.setResourceTimingBufferSize(2000));
  await open(ids.recall);
  // Observe the app's own roll bus before any manual cast. The dynamic import must hit the exact
  // module URL the app loaded, otherwise Vite would hand out a second instance and the check is vacuous.
  assert(await page.evaluate(async () => {
    const loaded = performance.getEntriesByType("resource")
      .some(entry => { const url = new URL(entry.name); return url.pathname === "/src/lib/rollEvents.ts" && !url.search; });
    const { onRoll } = await import("/src/lib/rollEvents.ts");
    window.__appRolls = [];
    onRoll(event => { window.__appRolls.push({ label: event.label, kind: event.kind }); });
    return loaded;
  }), "the sheet must have loaded /src/lib/rollEvents.ts as the shared roll bus");
  const appRolls = () => page.evaluate(() => window.__appRolls);
  const recallText = page.getByTestId("spell-recall-result");
  const recall = { slots: {}, casts: {}, uses: {}, concentration: "" };
  for (const [face, debit] of [["1", 0], ["4", 1]]) {
    await castButton("Magic Missile").click();
    const dialog = castDialog("Magic Missile");
    await mode(dialog, "manual");
    await level(dialog, 5).click();
    assert.equal(await dialog.getByTestId("slot-pay-recall").count(), 0, "Spell Recall covers levels 1-4 only");
    await level(dialog, 1).click();
    assert.equal(await selected(dialog).count(), 1);
    const d4 = dialog.getByTestId("slot-pay-recall");
    const pay = dialog.getByTestId("slot-pay-confirm");
    assert(await pay.isDisabled(), "confirm waits for a d4 face");
    for (const invalid of ["0", "5"]) {
      await d4.fill(invalid);
      assert(await pay.isDisabled(), "d4 face " + invalid);
    }
    await d4.fill(face);
    assert(await pay.isEnabled());
    if (face === "4") await shot(page, "slot-recall", dialog);
    await unchanged(ids.recall, recall);
    await pay.click();
    await dialog.waitFor({ state: "hidden" });
    // A matching face saves the slot: slotsUsed is not written at all.
    if (debit) recall.slots = { 1: (recall.slots[1] ?? 0) + debit };
    recall.casts = { "Magic Missile": (recall.casts["Magic Missile"] ?? 0) + 1 };
    await persisted(ids.recall, recall);
    // The entered face is shown as the player's own d4, never as an app roll ("· 1d4: n").
    const outcome = debit ? "Slot expended" : "Slot retained";
    await recallText.filter({ hasText: "Level 1 · Own 1d4: " + face + " · " + outcome }).waitFor();
    const shown = await recallText.innerText();
    assert(!/(^|· )1d4: /.test(shown), "manual recall must not read as an app roll: " + shown);
    assert.deepEqual(await appRolls(), [], "manual recall must not broadcast an app roll");
    if (face === "1") {
      // Same cast fact rendered in German: translated at render time, still the player's own d4.
      await page.locator("select.locale-switch").selectOption("de");
      await recallText.filter({ hasText: "Grad 1 · Eigener 1d4: 1 · Platz behalten" }).waitFor();
      assert(!/(^|· )1d4: /.test(await recallText.innerText()), "German manual recall must not read as an app roll");
      await page.locator("select.locale-switch").selectOption("en");
      await recallText.filter({ hasText: "Own 1d4: 1 · Slot retained" }).waitFor();
    }
  }
  assert.deepEqual(await appRolls(), [], "no app roll after both manual recall casts");

  // 7. Manual Wild Companion: the ordinary slot payment also waits for confirmation.
  await open(ids.druid, "actions");
  await b(page.locator(".sh-use"), "Wild Companion").click();
  const companion = page.getByRole("dialog", { name: "Wild Companion", exact: true });
  await mode(companion, "manual");
  await companion.getByRole("button", { name: /^Level 1 / }).click();
  await companion.getByTestId("slot-pay-panel").waitFor();
  const druid = { slots: {}, casts: {}, uses: {}, concentration: "" };
  await unchanged(ids.druid, druid);
  await companion.getByTestId("slot-pay-cancel").click();
  await unchanged(ids.druid, druid);
  await companion.getByRole("button", { name: /^Level 1 / }).click();
  await companion.getByTestId("slot-pay-confirm").click();
  await companion.waitFor({ state: "hidden" });
  await persisted(ids.druid, { ...druid, slots: { 1: 1 }, casts: { "Find Familiar": 1 } });

  // 8. The DM removes the player from the campaign: the player's reads of it are really denied by
  // the emulator rules. The owner sees why, pays no slot, and only an explicit detach makes the sheet solo.
  const gone = "slots-c-" + player.localId;
  const orphan = "orphan-" + player.localId;
  await request(path(gone), dm, campaign);
  await request(path(gone), { idToken: "owner" }, { ...campaign,
    characterRefs: [{ uid: player.localId, characterId: orphan, name: orphan }] });
  await seedWizard(orphan, gone, { slotsUsed: { 1: 1 }, spellCasts: { "Magic Missile": 1 }, concentration: "Fog Cloud" });
  // Emulator admin write stands in for the DM's removal; only the player's own token is checked below.
  await request(path(gone), { idToken: "owner" }, { ...campaign, members: [dm.localId], characterRefs: [] });
  const denied = await fetch(base.replace(":8080", ":8089")
    + "/v1/projects/demo-tavern/databases/(default)/documents/" + path(gone),
    { headers: { Authorization: "Bearer " + player.idToken } });
  assert.equal(denied.status, 403, "the removed player must really be denied the campaign");
  const linked = async () => (await request(sheet(orphan), player)).campaignId?.stringValue;
  const kept = { slots: { 1: 1 }, casts: { "Magic Missile": 1 }, uses: {}, concentration: "Fog Cloud" };
  const stillLinked = async () => {
    await unchanged(orphan, kept);
    assert.equal(await linked(), gone, "the sheet must stay linked");
  };

  await open(orphan);
  const banner = page.getByTestId("campaign-unavailable");
  await banner.waitFor();
  assert.equal(await banner.getAttribute("role"), "status");
  assert((await banner.innerText()).startsWith("Campaign unavailable. Check your connection and reload the sheet."));
  const detach = banner.getByTestId("campaign-detach");
  assert.equal(await detach.textContent(), "Detach from campaign");
  await page.locator("select.locale-switch").selectOption("de");
  await banner.filter({ hasText: "Kampagne nicht verfügbar." }).waitFor();
  assert.equal(await detach.textContent(), "Von Kampagne lösen");
  await page.locator("select.locale-switch").selectOption("en");
  await banner.filter({ hasText: "Campaign unavailable." }).waitFor();
  await shot(page, "slot-campaign-unavailable", banner);

  // No slot can be paid against the unreadable campaign.
  await castButton("Magic Missile").click();
  const blocked = castDialog("Magic Missile");
  const why = blocked.getByTestId("slot-pay-unavailable");
  await why.waitFor();
  assert.equal(await why.getAttribute("role"), "alert");
  assert.match(await why.innerText(), /^This character['’]s campaign is unavailable\. No spell slot was spent\./);
  assert(await level(blocked, 1).isDisabled(), "paid slot buttons are disabled while the campaign is unavailable");
  assert.equal(await blocked.getByTestId("slot-pay-confirm").count(), 0);
  await stillLinked();
  await b(blocked, "Close").click();
  await blocked.waitFor({ state: "hidden" });
  await stillLinked();

  // Cancel the detach: nothing is written.
  const ask = page.locator("dialog.tt-confirm[open]");
  await detach.click();
  await ask.getByRole("heading", { name: "Detach from campaign" }).waitFor();
  await b(ask, "Cancel").click();
  await ask.waitFor({ state: "hidden" });
  await banner.waitFor();
  await stillLinked();

  // Confirm the detach: only the link goes, slots, casts and Concentration stay.
  await detach.click();
  await b(ask, "Detach from campaign").click();
  await ask.waitFor({ state: "hidden" });
  await page.getByText("Detached from campaign").first().waitFor();
  await banner.waitFor({ state: "hidden" });
  assert.equal(await page.getByTestId("campaign-detach-error").count(), 0);
  for (let i = 0; await linked() !== undefined; i++) { assert(i < 50, "campaignId must be removed"); await delay(100); }
  await persisted(orphan, kept);

  // Solo again: the only slot option is one click and pays at once.
  await open(orphan);
  assert.equal(await banner.count(), 0);
  await oneClick(orphan, { ...kept, slots: { 1: 2 }, casts: { "Magic Missile": 2 } });

  assert.deepEqual(errors, []);
  console.log("PASS slot spending: auto one click, manual confirm/cancel, stale switch both ways, isolation, Spell Recall, Wild Companion, removed member detach");
} finally {
  await browser.close();
}
