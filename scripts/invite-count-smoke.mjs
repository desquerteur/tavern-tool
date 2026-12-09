// Run with Node 22.18+ inside firebase emulators:exec --only auth,firestore --project demo-tavern.
// Uses the production campaign helpers and reads the committed card as an independent signed-in observer.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { registerHooks } from "node:module";
import { deleteApp } from "firebase/app";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { deleteDoc, doc, getDocFromServer } from "firebase/firestore";
import "../tests/ts-hooks.mjs";

const project = process.env.GCLOUD_PROJECT;
const firestore = process.env.FIRESTORE_EMULATOR_HOST;
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const local = /^127\.0\.0\.1:[0-9]{1,5}$/;
assert.equal(project, "demo-tavern");
assert.match(firestore ?? "", local);
assert.match(authHost ?? "", local);

// Route the application module to this test's emulator ports. No production config is changed.
const moduleUrl = new URL("../src/lib/firebase.ts", import.meta.url).href;
registerHooks({
  load(url, context, next) {
    const result = next(url, context);
    if (url !== moduleUrl) return result;
    let source = String(result.source);
    const replacements = [
      ['import.meta.env.DEV && import.meta.env.VITE_USE_EMULATOR === "1"', "true"],
      ['"http://127.0.0.1:9099"', JSON.stringify("http://" + authHost)],
      ['"127.0.0.1", 8089', `"127.0.0.1", ${Number(firestore.split(":")[1])}`],
    ];
    for (const [original, replacement] of replacements) {
      assert(source.includes(original), "Update invite smoke emulation wiring before running");
      source = source.replace(original, replacement);
    }
    return { ...result, source };
  },
});

const { app, auth, db } = await import("../src/lib/firebase.ts");
const { createCampaign, joinWithToken, leaveCampaign, readCampaign } = await import("../src/lib/campaigns.ts");

try {
  assert.equal(app.options.projectId, project);
  const suffix = randomUUID();
  const email = (role) => `${role}-${suffix}@example.test`;
  const password = "LocalOnly-E2E!";
  const dm = (await createUserWithEmailAndPassword(auth, email("dm"), password)).user;
  const cid = await createCampaign(dm, "Counter smoke", "");
  const campaign = await readCampaign(cid);
  const token = campaign.invite.token;

  const observer = await fetch(`http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email("observer"), password, returnSecureToken: true }),
  });
  assert.equal(observer.status, 200);
  const { idToken } = await observer.json();
  async function persistedCount() {
    const res = await fetch(`http://${firestore}/v1/projects/${project}/databases/(default)/documents/invites/${token}`, {
      headers: { Authorization: "Bearer " + idToken },
    });
    assert.equal(res.status, 200);
    return Number((await res.json()).fields.players.integerValue);
  }

  assert.equal(await persistedCount(), 0);
  const player = (await createUserWithEmailAndPassword(auth, email("player"), password)).user;
  assert.equal(await joinWithToken(token, player), cid);
  const joined = await readCampaign(cid);
  assert.deepEqual(joined.members, [dm.uid, player.uid]);
  assert.equal(await persistedCount(), 1);
  assert.equal(await joinWithToken(token, player), cid);
  assert.equal(await persistedCount(), 1);

  await leaveCampaign(joined, player.uid);
  assert.equal(await persistedCount(), 0);
  await assert.rejects(getDocFromServer(doc(db, "campaigns", cid)), { code: "permission-denied" });

  // Legacy campaign state: a disappeared card must not prevent self-removal.
  assert.equal(await joinWithToken(token, player), cid);
  const rejoined = await readCampaign(cid);
  await signInWithEmailAndPassword(auth, email("dm"), password);
  await deleteDoc(doc(db, "invites", token));
  await signInWithEmailAndPassword(auth, email("player"), password);
  await leaveCampaign(rejoined, player.uid);
  await signInWithEmailAndPassword(auth, email("dm"), password);
  assert.deepEqual((await readCampaign(cid)).members, [dm.uid]);

  console.log("Persisted invite counts (independent authenticated observer): 0 → 1 → 1 → 0; leave without card also passed.");
} finally {
  await deleteApp(app);
}
