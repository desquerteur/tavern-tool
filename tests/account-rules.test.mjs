// Account deletion, portraits and avatars: Firestore rules plus the real deletion code (src/lib/accountDeletion.ts)
// against the emulator. Runs in its own emulator project so it never races tests/rules.test.mjs.
// Run with `npm run test:rules` (needs Java and the Firebase CLI).
import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import { readFileSync } from "node:fs";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { Bytes, collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, setLogLevel, updateDoc } from "firebase/firestore";

const { deleteAccountData, deleteCampaignTree, handOverCampaign, scrubFormerMembers, scrubInventory } = await import("../src/lib/accountDeletion.ts");

setLogLevel("silent");

const PROJECT = "demo-tavern-account";
// Distinctive uids, so "no document mentions the uid" is a plain substring check.
const ALICE = "uidAlicePlayer01";   // player in cA, DM of cB
const BOB = "uidBobDungeonM02";     // DM of cA
const CARA = "uidCaraPlayer003";    // player in cA and cB
const DAVE = "uidDaveOutside04";    // unrelated user
const TOKEN_A = "tokA_abcdefghijklmnop";
const TOKEN_B = "tokB_abcdefghijklmnop";
const A = "campaigns/cA";
const B = "campaigns/cB";
const ALICE_CH = `users/${ALICE}/characters/aliceCh`;
const CARA_CH = `users/${CARA}/characters/caraCh`;
const CARA_CH_B = `users/${CARA}/characters/caraChB`;

let env;
const db = (uid) => env.authenticatedContext(uid).firestore();
const at = (uid, path) => doc(db(uid), path);
const read = (uid, path) => getDoc(at(uid, path));
const set = (uid, path, data) => setDoc(at(uid, path), data);
const update = (uid, path, data) => updateDoc(at(uid, path), data);
const remove = (uid, path) => deleteDoc(at(uid, path));
const ok = (name, op) => test(`ALLOW ${name}`, () => assertSucceeds(op()));
const no = (name, op) => test(`DENY  ${name}`, () => assertFails(op()));
const admin = async (fn) => {
  let result;
  await env.withSecurityRulesDisabled(async (ctx) => { result = await fn(ctx.firestore()); });
  return result;
};
const markDeleting = (uid) => set(uid, `users/${uid}/profile/main`, { deletingAt: serverTimestamp() });

const character = (ownerId, extra = {}) => ({ ownerId, name: "Held", currentHp: 10, maxHp: 10, level: 3, ac: 15, ...extra });
const img = (i = 0, extra = {}) => ({ i, rev: 1, type: "image/webp", data: Bytes.fromUint8Array(new Uint8Array([82, 73, 70, 70])), ...extra });

before(async () => {
  env = await initializeTestEnvironment({
    projectId: PROJECT,
    firestore: { rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8") },
  });
});
after(() => env?.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await admin(async (fs) => {
    const seed = (path, data) => setDoc(doc(fs, path), data);
    // Campaign A: Bob leads, Alice and Cara play.
    await seed(A, {
      name: "Kampagne A", ownerId: BOB, members: [BOB, ALICE, CARA],
      memberNames: { [BOB]: "Bob", [ALICE]: "Alice", [CARA]: "Cara" },
      characterRefs: [{ uid: ALICE, characterId: "aliceCh", name: "Alva" }, { uid: CARA, characterId: "caraCh", name: "Cira" }],
      invite: { active: true, token: TOKEN_A }, createdAt: 1,
    });
    await seed(`invites/${TOKEN_A}`, { campaignId: "cA", name: "Kampagne A", dmName: "Bob", players: 2, active: true });
    await seed(`${A}/rolls/${ALICE}__ab0`, { uid: ALICE, key: "ab0", dice: [6, 5, 4, 1], total: 15, reset: false, resets: 0 });
    await seed(`${A}/rolls/${CARA}__ab0`, { uid: CARA, key: "ab0", dice: [3, 3, 3, 3], total: 9, reset: false, resets: 0 });
    await seed(`${A}/rollLog/e1`, { uid: ALICE, playerName: "Alice", label: "Stealth", total: 12, hidden: false });
    await seed(`${A}/rollLog/e2`, { uid: CARA, playerName: "Cara", label: "Athletics", total: 8, hidden: false });
    await seed(`${A}/rollLog/e3`, { uid: BOB, playerName: "Bob", label: "Hidden", total: 20, hidden: true });
    await seed(`${A}/requests/${ALICE}__aliceSolo`, { uid: ALICE, playerName: "Alice", characterId: "aliceSolo", status: "pending" });
    await seed(`${A}/maps/aliceMap`, { name: "Alices Karte", createdBy: ALICE, visibleToPlayers: false, createdAt: 1 });
    await seed(`${A}/maps/aliceMap/chunks/0`, { i: 0, d: "x" });
    await seed(`${A}/maps/bobMap`, { name: "Bobs Karte", createdBy: BOB, visibleToPlayers: true, createdAt: 2 });
    await seed(`${A}/maps/bobMap/chunks/0`, { i: 0, d: "y" });
    await seed(`${A}/presets/pre`, { name: "Vorlage", createdBy: BOB });
    await seed(`${A}/state/inventory`, {
      items: [{ id: "i1", name: "Seil", qty: 1, holder: ALICE }, { id: "i2", name: "Fackel", qty: 2, holder: "party" }],
      coins: { gp: 5 }, coinLog: [{ t: 1, delta: { gp: 5 }, by: ALICE, byName: "Alice" }, { t: 2, delta: { gp: 1 }, by: CARA, byName: "Cara" }],
    });
    await seed(`${A}/state/settings`, { x: 1 });
    await seed(`${A}/state/initiative`, { combatants: [], round: 1 });
    await seed(`${A}/dm/notes`, { text: "Geheim" });
    await seed(`${A}/dm/inventory`, { items: [{ id: "h1", name: "Gift", qty: 1, holder: ALICE }], coins: {} });

    // Campaign B: Alice leads, Cara plays.
    await seed(B, {
      name: "Kampagne B", ownerId: ALICE, members: [ALICE, CARA], memberNames: { [ALICE]: "Alice", [CARA]: "Cara" },
      characterRefs: [{ uid: CARA, characterId: "caraChB", name: "Cira B" }], invite: { active: true, token: TOKEN_B }, createdAt: 2,
    });
    await seed(`invites/${TOKEN_B}`, { campaignId: "cB", name: "Kampagne B", dmName: "Alice", players: 1, active: true });
    await seed(`${B}/rolls/${CARA}__ab0`, { uid: CARA, key: "ab0", dice: [2, 2, 2, 2], total: 6, reset: false, resets: 0 });
    await seed(`${B}/rollLog/b1`, { uid: CARA, playerName: "Cara", label: "Perception", total: 11, hidden: false });
    await seed(`${B}/requests/${CARA}__x`, { uid: CARA, status: "pending" });
    await seed(`${B}/maps/m/chunks/0`, { i: 0, d: "z" });
    await seed(`${B}/maps/m`, { name: "Welt", createdBy: ALICE, createdAt: 1 });
    await seed(`${B}/dm/notes`, { text: "B geheim" });
    await seed(`${B}/state/inventory`, { items: [], coins: {} });
    await seed(`${B}/presets/p`, { name: "Preset", createdBy: ALICE });

    // Alice's own data.
    await seed(ALICE_CH, character(ALICE, { name: "Alva", campaignId: "cA", portraitRev: 1, coinLog: [{ t: 1, delta: { gp: 3 }, by: BOB, byName: "Bob" }] }));
    await seed(`${ALICE_CH}/history/h1`, { by: ALICE, byName: "Alice", changes: ["name"], at: 1 });
    await seed(`${ALICE_CH}/history/h2`, { by: BOB, byName: "Bob", changes: ["maxHp"], at: 2 });
    await seed(`${ALICE_CH}/portrait/0`, img());
    await seed(`users/${ALICE}/characters/aliceSolo`, character(ALICE, { name: "Solo" }));
    await seed(`users/${ALICE}/rolls/solo__ab0`, { uid: ALICE, key: "ab0", dice: [1, 2, 3, 4], total: 9 });
    await seed(`users/${ALICE}/content/pack1`, { name: "Pack" });
    await seed(`users/${ALICE}/content/pack1/items/0`, { json: "[]" });
    await seed(`users/${ALICE}/maps/own1`, { name: "Eigene", createdBy: ALICE });
    await seed(`users/${ALICE}/maps/own1/chunks/0`, { i: 0, d: "q" });
    await seed(`users/${ALICE}/presets/pp`, { name: "P", createdBy: ALICE });
    await seed(`users/${ALICE}/avatar/0`, img());
    await seed(`users/${ALICE}/profile/main`, { loginType: "email", avatarRev: 1, phone: "+43000" });
    await seed("feedback/f1", { uid: ALICE, name: "Alice", type: "bug", title: "T", text: "x", status: "neu", shotChunks: 1 });
    await seed("feedback/f1/shot/0", { i: 0, uid: ALICE, data: Bytes.fromUint8Array(new Uint8Array([1])) });
    await seed("feedback/orphan/shot/0", { i: 0, uid: ALICE, data: Bytes.fromUint8Array(new Uint8Array([2])) });

    // Cara's characters: one in each campaign, with entries the DMs wrote.
    await seed(CARA_CH, character(CARA, { name: "Cira", campaignId: "cA", coinLog: [{ t: 1, delta: { gp: 1 }, by: BOB, byName: "Bob" }] }));
    await seed(`${CARA_CH}/history/c1`, { by: BOB, byName: "Bob", changes: ["level"], at: 1 });
    await seed(`${CARA_CH}/history/c2`, { by: CARA, byName: "Cara", changes: ["name"], at: 2 });
    await seed(CARA_CH_B, character(CARA, { name: "Cira B", campaignId: "cB", coinLog: [{ t: 1, delta: { gp: 2 }, by: ALICE, byName: "Alice" }] }));
    await seed(`${CARA_CH_B}/history/d1`, { by: ALICE, byName: "Alice", changes: ["maxHp"], at: 1 });
    await seed("feedback/f2", { uid: CARA, name: "Cara", type: "feature", title: "T", text: "y", status: "neu", shotChunks: 0 });

    // Someone unrelated.
    await seed(`users/${DAVE}/characters/d`, character(DAVE));
  });
});

/** Every document of the emulator project (REST, rules bypassed), as { path, json }. */
async function allDocs() {
  const host = process.env.FIRESTORE_EMULATOR_HOST ?? "127.0.0.1:8089";
  const base = `http://${host}/v1/projects/${PROJECT}/databases/(default)/documents`;
  const headers = { Authorization: "Bearer owner", "Content-Type": "application/json" };
  const out = [];
  const collIds = async (docPath) => {
    const r = await fetch(`${base}${docPath ? "/" + docPath : ""}:listCollectionIds`, { method: "POST", headers, body: "{}" });
    return (await r.json()).collectionIds ?? [];
  };
  const walk = async (docPath) => {
    for (const id of await collIds(docPath)) {
      const coll = docPath ? `${docPath}/${id}` : id;
      let token = "";
      do {
        const r = await fetch(`${base}/${coll}?showMissing=true&pageSize=300${token ? "&pageToken=" + token : ""}`, { headers });
        const body = await r.json();
        for (const d of body.documents ?? []) {
          const path = d.name.split("/documents/")[1];
          if (d.fields) out.push({ path, json: JSON.stringify(d.fields) });
          await walk(path);
        }
        token = body.nextPageToken ?? "";
      } while (token);
    }
  };
  await walk("");
  return out;
}
const mentioning = async (uid) => (await allDocs()).filter((d) => d.path.includes(uid) || d.json.includes(uid)).map((d) => d.path);
const exists = async (path) => admin(async (fs) => (await getDoc(doc(fs, path))).exists());

describe("deleting own data needs the account-deletion marker", () => {
  no("player deletes another player's character", () => remove(ALICE, CARA_CH));
  no("player deletes another player's campaign roll, even while deleting", async () => {
    await markDeleting(ALICE);
    await remove(ALICE, `${A}/rolls/${CARA}__ab0`);
  });
  no("player deletes another player's roll-log entry, even while deleting", async () => {
    await markDeleting(ALICE);
    await remove(ALICE, `${A}/rollLog/e2`);
  });
  no("player deletes own campaign roll while still a member (would allow re-rolling)", async () => {
    await markDeleting(ALICE);
    await remove(ALICE, `${A}/rolls/${ALICE}__ab0`);
  });
  no("player deletes own roll-log entry while still a member", async () => {
    await markDeleting(ALICE);
    await remove(ALICE, `${A}/rollLog/e1`);
  });
  no("former member deletes own campaign roll without the marker", async () => {
    await admin((fs) => updateDoc(doc(fs, A), { members: [BOB, CARA] }));
    await remove(ALICE, `${A}/rolls/${ALICE}__ab0`);
  });
  ok("former member reads and deletes own campaign roll and roll-log entry while deleting", async () => {
    await admin((fs) => updateDoc(doc(fs, A), { members: [BOB, CARA] }));
    await markDeleting(ALICE);
    await read(ALICE, `${A}/rolls/${ALICE}__ab0`);
    await read(ALICE, `${A}/rollLog/e1`);
    await remove(ALICE, `${A}/rolls/${ALICE}__ab0`);
    await remove(ALICE, `${A}/rollLog/e1`);
  });
  no("owner deletes a solo roll without the marker", () => remove(ALICE, `users/${ALICE}/rolls/solo__ab0`));
  ok("owner deletes a solo roll while deleting", async () => {
    await markDeleting(ALICE);
    await remove(ALICE, `users/${ALICE}/rolls/solo__ab0`);
  });
  no("owner deletes history of an existing character without the marker", () => remove(ALICE, `${ALICE_CH}/history/h1`));
  ok("owner deletes history after deleting the character", async () => {
    await remove(ALICE, ALICE_CH);
    await remove(ALICE, `${ALICE_CH}/history/h1`);
  });
  no("DM deletes own history entry in a player's sheet without the marker", () => remove(BOB, `${CARA_CH}/history/c1`));
  ok("DM deletes own history entry in a player's sheet while deleting the account", async () => {
    await markDeleting(BOB);
    await remove(BOB, `${CARA_CH}/history/c1`);
  });
  no("DM deletes the player's own history entry while deleting", async () => {
    await markDeleting(BOB);
    await remove(BOB, `${CARA_CH}/history/c2`);
  });
  no("player deletes own feedback report without the marker", () => remove(ALICE, "feedback/f1"));
  ok("player deletes own feedback report and screenshot while deleting", async () => {
    await markDeleting(ALICE);
    await remove(ALICE, "feedback/f1/shot/0");
    await remove(ALICE, "feedback/f1");
  });
  no("player deletes someone else's feedback while deleting", async () => {
    await markDeleting(ALICE);
    await remove(ALICE, "feedback/f2");
  });
  no("player deletes the map they added without the marker", () => remove(ALICE, `${A}/maps/aliceMap`));
  ok("player deletes the map they added (and its chunks) while deleting", async () => {
    await markDeleting(ALICE);
    await remove(ALICE, `${A}/maps/aliceMap/chunks/0`);
    await remove(ALICE, `${A}/maps/aliceMap`);
  });
  no("player deletes the DM's map while deleting", async () => {
    await markDeleting(ALICE);
    await remove(ALICE, `${A}/maps/bobMap`);
  });
  no("player deletes a chunk of the DM's map while deleting", async () => {
    await markDeleting(ALICE);
    await remove(ALICE, `${A}/maps/bobMap/chunks/0`);
  });
});

describe("DM campaign deletion", () => {
  no("DM deletes a player's locked roll without the deleting flag", () => remove(BOB, `${A}/rolls/${CARA}__ab0`));
  ok("DM deletes a player's locked roll once the campaign is marked deleting", async () => {
    await update(BOB, A, { deleting: true });
    await remove(BOB, `${A}/rolls/${CARA}__ab0`);
  });
  no("player marks the DM's campaign as deleting", () => update(CARA, A, { deleting: true }));
  no("player deletes the DM's campaign", () => remove(CARA, A));
  no("player deletes a roll while the campaign is being deleted", async () => {
    await admin((fs) => updateDoc(doc(fs, A), { deleting: true }));
    await remove(CARA, `${A}/rolls/${ALICE}__ab0`);
  });
  test("deleteCampaignTree removes the campaign with every subcollection and its invite card", async () => {
    await deleteCampaignTree(db(BOB), "cA", BOB);
    const left = (await allDocs()).filter((d) => d.path.startsWith(A + "/") || d.path === A || d.path === `invites/${TOKEN_A}`);
    assert.deepEqual(left.map((d) => d.path), []);
    assert.ok(await exists(CARA_CH), "players keep their characters");
    assert.ok(await exists(`${CARA_CH}/history/c1`), "a plain campaign deletion keeps the players' change history");
  });
  test("a player cannot run deleteCampaignTree", async () => {
    await assert.rejects(deleteCampaignTree(db(CARA), "cA", CARA));
    assert.ok(await exists(A));
  });
});

describe("DM hand-over", () => {
  ok("DM hands the campaign to a member", () => update(ALICE, B, { ownerId: CARA }));
  no("DM hands the campaign to a non-member", () => update(ALICE, B, { ownerId: DAVE }));
  no("DM hands over and changes something else in the same write", () => update(ALICE, B, { ownerId: CARA, name: "Neu" }));
  no("player makes themselves DM", () => update(CARA, B, { ownerId: CARA }));
  no("outsider makes themselves DM", () => update(DAVE, B, { ownerId: DAVE }));
  test("handOverCampaign: a player running it changes nothing", async () => {
    await handOverCampaign(db(CARA), "cB", CARA, CARA); // not the DM: treated as "already handed over"
    assert.equal((await admin((fs) => getDoc(doc(fs, B)))).data().ownerId, ALICE);
  });
  test("handOverCampaign refuses a non-member as new DM", async () => {
    await assert.rejects(handOverCampaign(db(ALICE), "cB", ALICE, DAVE));
    assert.equal((await admin((fs) => getDoc(doc(fs, B)))).data().ownerId, ALICE);
  });
});

describe("portraits and avatars", () => {
  const P = `${ALICE_CH}/portrait/0`;
  ok("owner writes a portrait chunk", () => set(ALICE, `${ALICE_CH}/portrait/1`, img(1)));
  ok("owner writes a portrait before the character exists (builder)", () => set(ALICE, `users/${ALICE}/characters/draft/portrait/0`, img()));
  ok("owner sets portraitRev on the character in a locked campaign", () => update(ALICE, ALICE_CH, { portraitRev: 2, updatedAt: 1 }));
  no("someone else writes into a player's portrait", () => set(CARA, P, img()));
  no("the DM writes a player's portrait", () => set(BOB, P, img()));
  no("portrait chunk id outside 0-3", () => set(ALICE, `${ALICE_CH}/portrait/4`, img(4)));
  no("portrait chunk with a wrong index", () => set(ALICE, `${ALICE_CH}/portrait/1`, img(0)));
  no("portrait chunk with an extra field", () => set(ALICE, P, img(0, { uid: ALICE })));
  no("portrait chunk with a non-image type", () => set(ALICE, P, img(0, { type: "text/html" })));
  no("portrait chunk with string data", () => set(ALICE, P, img(0, { data: "AAAA" })));
  no("portrait chunk over 900 KB", () => set(ALICE, P, img(0, { data: Bytes.fromUint8Array(new Uint8Array(900_001)) })));
  ok("owner reads the portrait", () => read(ALICE, P));
  ok("party member reads the portrait", () => read(CARA, P));
  ok("DM reads the portrait", () => read(BOB, P));
  ok("party member lists the portrait chunks", () => getDocs(collection(db(CARA), `${ALICE_CH}/portrait`)));
  no("outsider reads the portrait", () => read(DAVE, P));
  no("signed-out user reads the portrait", () => getDoc(doc(env.unauthenticatedContext().firestore(), P)));
  no("former party reads the portrait after the owner left", async () => {
    await admin((fs) => updateDoc(doc(fs, A), { members: [BOB, CARA] }));
    await read(CARA, P);
  });
  no("outsider reads a solo character's portrait", async () => {
    await admin((fs) => setDoc(doc(fs, `users/${ALICE}/characters/aliceSolo/portrait/0`), img()));
    await read(BOB, `users/${ALICE}/characters/aliceSolo/portrait/0`);
  });
  ok("owner deletes the portrait", () => remove(ALICE, P));
  no("someone else deletes the portrait", () => remove(BOB, P));
  ok("owner writes and reads the avatar", async () => {
    await set(ALICE, `users/${ALICE}/avatar/0`, img());
    await read(ALICE, `users/${ALICE}/avatar/0`);
  });
  no("someone else reads the avatar", () => read(CARA, `users/${ALICE}/avatar/0`));
  no("someone else writes the avatar", () => set(CARA, `users/${ALICE}/avatar/0`, img()));
});

describe("full account deletion leaves nothing that refers to the user", () => {
  test("player + DM: Alice leaves cA, deletes cB, nothing mentions her uid afterwards", async () => {
    assert.ok((await mentioning(ALICE)).length > 20, "the seed mentions Alice in many places");
    const steps = [];
    await deleteAccountData(db(ALICE), ALICE, (s) => steps.push(s));
    assert.ok(steps.length > 5, "reports progress");
    // Party inventory and hidden purse belong to the DM: they are anonymised when Bob next opens cA.
    assert.deepEqual((await mentioning(ALICE)).sort(), [`${A}/dm/inventory`, `${A}/state/inventory`]);
    assert.equal(await scrubFormerMembers(db(BOB), "cA"), 2);
    assert.deepEqual(await mentioning(ALICE), []);

    // Nobody else lost anything.
    assert.ok(await exists(A), "Bob's campaign stays");
    assert.ok(await exists(`${A}/rolls/${CARA}__ab0`) && await exists(`${A}/rollLog/e2`) && await exists(`${A}/maps/bobMap/chunks/0`));
    assert.ok(await exists(CARA_CH) && await exists(CARA_CH_B) && await exists(`${CARA_CH}/history/c1`) && await exists(`${CARA_CH}/history/c2`));
    assert.ok(await exists("feedback/f2") && await exists(`users/${DAVE}/characters/d`));
    assert.equal(await exists(B), false, "the campaign Alice led is gone");
    const camp = (await admin((fs) => getDoc(doc(fs, A)))).data();
    assert.deepEqual(camp.members, [BOB, CARA]);
    assert.deepEqual(camp.characterRefs.map((r) => r.uid), [CARA]);
    const inv = (await admin((fs) => getDoc(doc(fs, `${A}/state/inventory`)))).data();
    assert.equal(inv.items[0].holder, "party");
    assert.equal(inv.coinLog[0].byName, "Ehemaliges Mitglied");
    assert.equal((await admin((fs) => getDoc(doc(fs, `invites/${TOKEN_A}`)))).data().players, 1);
    // Cara keeps her cB character; Alice's DM entries in it are gone.
    const chB = (await admin((fs) => getDoc(doc(fs, CARA_CH_B)))).data();
    assert.equal(chB.coinLog[0].by, undefined);
    assert.equal(await exists(`${CARA_CH_B}/history/d1`), false);
  });

  test("DM: deleting Bob removes cA with everything, players keep their sheets", async () => {
    await deleteAccountData(db(BOB), BOB);
    assert.deepEqual(await mentioning(BOB), []);
    assert.equal(await exists(A), false);
    assert.ok(await exists(ALICE_CH) && await exists(CARA_CH) && await exists(`${CARA_CH}/history/c2`));
    assert.equal(await exists(`${CARA_CH}/history/c1`), false);
  });

  test("DM choice: Alice hands cB to Cara, the campaign and its content stay", async () => {
    await deleteAccountData(db(ALICE), ALICE, () => {}, { cB: CARA });
    await scrubFormerMembers(db(BOB), "cA");
    await scrubFormerMembers(db(CARA), "cB");
    assert.deepEqual(await mentioning(ALICE), []);
    const camp = (await admin((fs) => getDoc(doc(fs, B)))).data();
    assert.equal(camp.ownerId, CARA);
    assert.deepEqual(camp.members, [CARA]);
    assert.deepEqual(Object.keys(camp.memberNames), [CARA]);
    assert.deepEqual(camp.characterRefs.map((r) => r.uid), [CARA]);
    const card = (await admin((fs) => getDoc(doc(fs, `invites/${TOKEN_B}`)))).data();
    assert.equal(card.dmName, "Cara");
    assert.equal(card.players, 0);
    assert.ok(await exists(`${B}/dm/notes`) && await exists(`${B}/maps/m/chunks/0`) && await exists(`${B}/rolls/${CARA}__ab0`));
    assert.equal((await admin((fs) => getDoc(doc(fs, `${B}/maps/m`)))).data().createdBy, CARA);
    assert.equal((await admin((fs) => getDoc(doc(fs, `${B}/presets/p`)))).data().createdBy, CARA);
    // Alice's DM entries in Cara's cB sheet are gone, Cara's own data stays.
    assert.equal(await exists(`${CARA_CH_B}/history/d1`), false);
    assert.ok(await exists(CARA_CH_B) && await exists("feedback/f2"));
  });

  test("an interrupted run continues where it stopped", async () => {
    // Stops after leaving cA (membership gone), before the rolls there are removed.
    const stop = (step) => { if (step.startsWith("Deine Würfe")) throw new Error("tab closed"); };
    await assert.rejects(deleteAccountData(db(ALICE), ALICE, stop));
    assert.equal((await admin((fs) => getDoc(doc(fs, A)))).data().members.includes(ALICE), false);
    assert.ok(await exists(`${A}/rolls/${ALICE}__ab0`), "still there after the interruption");
    await deleteAccountData(db(ALICE), ALICE);
    await scrubFormerMembers(db(BOB), "cA");
    assert.deepEqual(await mentioning(ALICE), []);
  });

  test("an outsider cannot use the deletion to remove someone else's data", async () => {
    await assert.rejects(deleteAccountData(db(DAVE), ALICE));
    assert.ok(await exists(ALICE_CH));
  });
});

test("scrubInventory leaves current members and the group untouched", () => {
  const members = new Set([BOB, CARA]);
  assert.equal(scrubInventory({ items: [{ holder: "party" }, { holder: CARA }], coinLog: [{ by: BOB }] }, members), null);
  const p = scrubInventory({ items: [{ holder: ALICE }], coinLog: [{ by: ALICE, byName: "Alice", t: 1 }] }, members);
  assert.deepEqual(p, { items: [{ holder: "party" }], coinLog: [{ byName: "Ehemaliges Mitglied", t: 1 }] });
});
