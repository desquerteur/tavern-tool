// Signed-in browser test of portraits, avatars and self-service account deletion on LOCAL emulators only
// (never production). Runs the whole flow once per viewport (390 px phone, 1440 px desktop) with fresh
// accounts: a DM with two campaigns, a player who deletes their account, and a player who takes over as DM.
//   1. npx firebase emulators:start --only auth,firestore --project demo-tavern
//   2. VITE_USE_EMULATOR=1 npx vite --port 5197 --strictPort
//   3. node scripts/account-e2e.mjs [shotsDir]
// Other ports: APP_URL, FIRESTORE_EMULATOR_HOST, FIREBASE_AUTH_EMULATOR_HOST here and
// VITE_EMULATOR_FIRESTORE_PORT / VITE_EMULATOR_AUTH_PORT for Vite (src/lib/firebase.ts).
// Seeding runs inside the page through the app's own modules (served by the Vite dev server), so every
// write goes through the real client code and firestore.rules.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";

const APP = process.env.APP_URL ?? "http://127.0.0.1:5197";
const FS = process.env.FIRESTORE_EMULATOR_HOST ?? "127.0.0.1:8089";
const AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? "127.0.0.1:9099";
const PROJECT = "demo-tavern";
const out = process.argv[2] ?? "shots-account";
mkdirSync(out, { recursive: true });
if (!/^(http:\/\/)?(127\.0\.0\.1|localhost)[:/]/.test(APP) || ![FS, AUTH].every((h) => /^(127\.0\.0\.1|localhost):\d+$/.test(h))) {
  throw new Error("emulators only");
}
const PW = "Testpasswort-123";

/** Every document of the emulator project (REST with the emulator's owner token, rules bypassed). */
async function allDocs() {
  const base = `http://${FS}/v1/projects/${PROJECT}/databases/(default)/documents`;
  const headers = { Authorization: "Bearer owner", "Content-Type": "application/json" };
  const docs = [];
  const walk = async (docPath) => {
    const r = await fetch(`${base}${docPath ? "/" + docPath : ""}:listCollectionIds`, { method: "POST", headers, body: "{}" });
    for (const id of (await r.json()).collectionIds ?? []) {
      const coll = docPath ? `${docPath}/${id}` : id;
      let token = "";
      do {
        const body = await (await fetch(`${base}/${coll}?showMissing=true&pageSize=300${token ? "&pageToken=" + token : ""}`, { headers })).json();
        for (const d of body.documents ?? []) {
          const path = d.name.split("/documents/")[1];
          if (d.fields) docs.push({ path, json: JSON.stringify(d.fields) });
          await walk(path);
        }
        token = body.nextPageToken ?? "";
      } while (token);
    }
  };
  await walk("");
  return docs;
}
const mentioning = async (uid) => (await allDocs()).filter((d) => d.path.includes(uid) || d.json.includes(uid)).map((d) => d.path);
const getDocJson = async (path) => (await allDocs()).find((d) => d.path === path)?.json ?? null;
const canSignIn = async (email) => (await fetch(
  `http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`,
  { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: PW, returnSecureToken: true }) },
)).ok;

const browser = await chromium.launch({ channel: "chrome" });
const errors = [];

/** A 900×600 test picture (not square, to exercise the crop). */
async function testImage(page) {
  const b64 = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 900; c.height = 600;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 900, 600);
    grad.addColorStop(0, "#7a1f1f"); grad.addColorStop(1, "#d6a742");
    g.fillStyle = grad; g.fillRect(0, 0, 900, 600);
    g.fillStyle = "#f6f1e7"; g.beginPath(); g.arc(450, 260, 140, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#2a2522"; g.font = "bold 120px serif"; g.textAlign = "center"; g.fillText("TT", 450, 300);
    return c.toDataURL("image/png").split(",")[1];
  });
  return { name: "portrait.png", mimeType: "image/png", buffer: Buffer.from(b64, "base64") };
}

const register = (page, who) => page.evaluate(async ({ email, name, pw }) => {
  const f = await import("/src/lib/firebase.ts");
  const u = await f.registerEmail(email, pw, name);
  await u.reload();
  return u.uid;
}, { email: who.email, name: who.name, pw: PW });

/** Player: a character in the campaign behind `token`, plus rolls and (optionally) a feedback report. */
const joinWithCharacter = (page, cid, token, name, feedback) => page.evaluate(async ({ cid, token, name, feedback }) => {
  const { auth } = await import("/src/lib/firebase.ts");
  const { DEMO_CHARACTER } = await import("/src/data/demo.ts");
  const { saveCharacter } = await import("/src/lib/characters.ts");
  const api = await import("/src/lib/campaigns.ts");
  const { writeRoll } = await import("/src/lib/rollLog.ts");
  const { submitFeedback, collectContext } = await import("/src/lib/feedback.ts");
  const { lockRoll, scopeOf } = await import("/src/lib/rolls.ts");
  const u = auth.currentUser;
  const ch = { ...DEMO_CHARACTER, ownerId: u.uid, name, ruleset: "5e-2024" };
  delete ch.id;
  const id = await saveCharacter(u.uid, ch);
  await api.joinWithToken(token, u);
  await api.attachCharacter(cid, api.refFromCharacter(u.uid, { ...ch, id }));
  await lockRoll(scopeOf(u.uid, cid, id), "ab0", { label: "Stärke", sides: 6, count: 4, dropLowest: true, characterId: id, characterName: ch.name });
  await lockRoll(scopeOf(u.uid, null, id), "gold", { label: "Startgold", sides: 4, count: 5 });
  await writeRoll(cid, { result: { expression: "1d20+3", mode: "normal", total: 17, modifier: 3, rolls: [{ sides: 20, value: 14, kept: true }], nat20: false, nat1: false },
    label: "Stealth", kind: "skill", characterId: id, characterName: ch.name, campaignId: cid });
  if (feedback) await submitFeedback(u, { type: "feature", title: "E2E", text: "Test", context: collectContext(false), shot: new Uint8Array([1, 2, 3]) });
  return id;
}, { cid, token, name, feedback });

async function flow(width) {
  const mobile = width < 900;
  const ctxOpts = mobile
    ? { viewport: { width, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }
    : { viewport: { width, height: 900 }, deviceScaleFactor: 1 };
  const shot = (page, name) => page.screenshot({ path: `${out}/${width}-${name}.png` });
  const noOverflow = async (page, where) =>
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `no horizontal scroll: ${where} @${width}`);
  const contexts = [];
  const newPage = async () => {
    const ctx = await browser.newContext(ctxOpts);
    contexts.push(ctx);
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(`${width}: ${e.message}`));
    await page.goto(`${APP}/characters`);
    return page;
  };
  const run = `${width}-${Date.now().toString(36)}`;
  const DM = { email: `dm-${run}@example.com`, name: "Mira" };
  const PLAYER = { email: `player-${run}@example.com`, name: "Jonas" };
  const HEIR = { email: `heir-${run}@example.com`, name: "Lena" };

  try {
    /* ---------- seed: DM with two campaigns, two players in the first ---------- */
    const dmPage = await newPage();
    const dmUid = await register(dmPage, DM);
    const { cid, token, cid2 } = await dmPage.evaluate(async () => {
      const { auth } = await import("/src/lib/firebase.ts");
      const api = await import("/src/lib/campaigns.ts");
      const cid = await api.createCampaign(auth.currentUser, "Die Ruinen (E2E)", "Testkampagne");
      const cid2 = await api.createCampaign(auth.currentUser, "Nebelküste (E2E)", "Zweite Kampagne");
      return { cid, cid2, token: (await api.readCampaign(cid)).invite.token };
    });
    const pPage = await newPage();
    const pUid = await register(pPage, PLAYER);
    const charId = await joinWithCharacter(pPage, cid, token, "Thorin Eisenfaust", true);
    const hPage = await newPage();
    const hUid = await register(hPage, HEIR);
    const heirChar = await joinWithCharacter(hPage, cid, token, "Lyra Sturmwind", false);

    // DM traces: gold for both players, an item in Jonas' hands, a DM roll in the campaign log.
    await dmPage.evaluate(async ({ cid, pUid, charId, hUid, heirChar }) => {
      const { auth } = await import("/src/lib/firebase.ts");
      const { changeCharacterCoins } = await import("/src/lib/coins.ts");
      const { writeRoll } = await import("/src/lib/rollLog.ts");
      const api = await import("/src/lib/campaigns.ts");
      const u = auth.currentUser;
      await changeCharacterCoins(pUid, charId, { gp: 10 }, "Belohnung", { uid: u.uid, name: u.displayName });
      await changeCharacterCoins(hUid, heirChar, { gp: 7 }, "Belohnung", { uid: u.uid, name: u.displayName });
      await api.saveInventory(cid, { items: [{ id: "i1", name: "Seil", qty: 1, notes: "", holder: pUid }], coins: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 } });
      await writeRoll(cid, { result: { expression: "1d20", mode: "normal", total: 11, modifier: 0, rolls: [{ sides: 20, value: 11, kept: true }], nat20: false, nat1: false },
        label: "Wahrnehmung", kind: "check", campaignId: cid });
    }, { cid, pUid, charId, hUid, heirChar });
    console.log(`[${width}] seeded`, { dmUid, pUid, hUid, cid, cid2 });

    /* ---------- player: portrait on the sheet and in the list, avatar ---------- */
    await pPage.goto(`${APP}/sheet/${charId}`);
    await pPage.locator(".sh-portrait-input").setInputFiles(await testImage(pPage));
    await pPage.locator(".sh-head .portrait-img").waitFor({ timeout: 15000 });
    await noOverflow(pPage, "sheet");
    await shot(pPage, "sheet-portrait");
    const portraitDocs = (await allDocs()).filter((d) => d.path.startsWith(`users/${pUid}/characters/${charId}/portrait/`));
    assert.equal(portraitDocs.length, 1, "one chunk");
    assert.match(portraitDocs[0].json, /image\/webp/);
    const bytes = Buffer.from(JSON.parse(portraitDocs[0].json).data.bytesValue, "base64");
    assert.equal(bytes.subarray(8, 12).toString(), "WEBP", "stored as WebP");
    assert.ok(bytes.length < 900_000, "below the chunk limit");

    await pPage.goto(`${APP}/characters`);
    await pPage.locator(".mc-card .portrait-img").first().waitFor({ timeout: 15000 });
    await shot(pPage, "characters");

    await pPage.goto(`${APP}/profile`);
    await pPage.locator(".profile-file").setInputFiles(await testImage(pPage));
    await pPage.locator(".profile-avatar .portrait-img").waitFor({ timeout: 15000 });
    await pPage.getByText("Profilbild gespeichert.").waitFor();
    await pPage.locator(".avatar-btn .portrait-img").waitFor({ state: "attached", timeout: 15000 });
    await noOverflow(pPage, "profile");
    await shot(pPage, "profile-avatar");

    /* ---------- the DM and the other player see the portrait in the party list ---------- */
    await dmPage.goto(`${APP}/campaigns/${cid}?tab=gruppe`);
    await dmPage.locator(".camp-player .portrait-img").first().waitFor({ timeout: 15000 });
    await noOverflow(dmPage, "party");
    await shot(dmPage, "party-portrait");
    await hPage.goto(`${APP}/campaigns/${cid}?tab=gruppe`);
    await hPage.locator(".camp-player .portrait-img").first().waitFor({ timeout: 15000 });
    await dmPage.locator(".camp-delete").scrollIntoViewIfNeeded();
    await dmPage.getByRole("button", { name: "Kampagne löschen …" }).click();
    await shot(dmPage, "campaign-delete-card");
    await dmPage.locator(".camp-delete").getByRole("button", { name: "Abbrechen" }).click();

    /* ---------- player deletes the account ---------- */
    assert.ok((await mentioning(pUid)).length >= 8, "player data exists before deletion");
    await pPage.goto(`${APP}/profile`);
    await pPage.getByRole("button", { name: "Konto löschen …" }).click();
    const dlg = pPage.getByRole("dialog", { name: "Konto endgültig löschen" });
    await dlg.getByText("Kampagnen, in denen du spielst").waitFor();
    await noOverflow(pPage, "delete dialog");
    await shot(pPage, "delete-dialog-player");
    const del = dlg.getByRole("button", { name: "Endgültig löschen" });
    assert.equal(await del.isDisabled(), true, "disabled until confirmed");
    await dlg.getByPlaceholder("LÖSCHEN").fill("löschen");
    await dlg.getByLabel("Passwort").fill(PW);
    await shot(pPage, "delete-dialog-player-filled");
    await del.click();
    await pPage.getByText("Dein Konto und alle zugehörigen Daten wurden gelöscht.").waitFor({ timeout: 60000 });
    await shot(pPage, "deleted");
    assert.equal(await canSignIn(PLAYER.email), false, "player login is gone");

    // The DM opens the campaign: items / coin-log entries of the former member are anonymised.
    await dmPage.goto(`${APP}/campaigns/${cid}?tab=gruppe`);
    await dmPage.locator(".camp-player").first().waitFor({ timeout: 15000 });
    await dmPage.waitForTimeout(1500);
    assert.deepEqual(await mentioning(pUid), [], "no document mentions the deleted player");
    await shot(dmPage, "party-after-player-deleted");
    console.log(`[${width}] player deletion PASS`);

    /* ---------- DM deletes the account: hands "Die Ruinen" to Lena, deletes "Nebelküste" ---------- */
    await dmPage.goto(`${APP}/profile`);
    await dmPage.getByRole("button", { name: "Konto löschen …" }).click();
    const dlg2 = dmPage.getByRole("dialog", { name: "Konto endgültig löschen" });
    await dlg2.getByText("Kampagnen, die du leitest").waitFor();
    await dlg2.getByPlaceholder("LÖSCHEN").fill("LÖSCHEN");
    await dlg2.getByLabel("Passwort").fill(PW);
    const del2 = dlg2.getByRole("button", { name: "Endgültig löschen" });
    assert.equal(await del2.isDisabled(), true, "disabled until every DM campaign has a choice");
    await noOverflow(dmPage, "delete dialog DM");
    await shot(dmPage, "delete-dialog-dm");
    await dlg2.getByLabel("Was passiert mit „Die Ruinen (E2E)“?").selectOption({ label: "Leitung an Lena übergeben" });
    assert.equal(await del2.isDisabled(), true, "still one campaign without a choice");
    await dlg2.getByLabel("Was passiert mit „Nebelküste (E2E)“?").selectOption({ label: "Kampagne endgültig löschen" });
    await shot(dmPage, "delete-dialog-dm-chosen");
    await del2.click();
    await dmPage.getByText("Dein Konto und alle zugehörigen Daten wurden gelöscht.").waitFor({ timeout: 60000 });
    assert.equal(await canSignIn(DM.email), false, "DM login is gone");
    assert.equal((await allDocs()).some((d) => d.path.startsWith(`campaigns/${cid2}`)), false, "deleted campaign gone");

    // Lena is the DM now: the campaign and her character stay; opening it scrubs the DM's last traces.
    const camp = JSON.parse(await getDocJson(`campaigns/${cid}`));
    assert.equal(camp.ownerId.stringValue, hUid, "Lena leads the campaign");
    assert.deepEqual(camp.members.arrayValue.values.map((v) => v.stringValue), [hUid]);
    await hPage.goto(`${APP}/campaigns/${cid}?tab=gruppe`);
    await hPage.locator(".camp-delete").waitFor({ timeout: 15000 }); // DM-only card
    await hPage.waitForTimeout(1500);
    assert.deepEqual(await mentioning(dmUid), [], "no document mentions the deleted DM");
    assert.ok(await getDocJson(`users/${hUid}/characters/${heirChar}`), "Lena keeps her character");
    assert.match(await getDocJson(`invites/${token}`), /Lena/, "invite card names the new DM");
    await noOverflow(hPage, "party new DM");
    await shot(hPage, "party-new-dm");
    console.log(`[${width}] DM deletion with hand-over PASS`);
  } finally {
    for (const c of contexts) await c.close().catch(() => {});
  }
}

try {
  for (const w of [390, 1440]) await flow(w);
  assert.deepEqual(errors, [], "no page errors");
  console.log("ALL PASS");
} finally {
  await browser.close();
}
