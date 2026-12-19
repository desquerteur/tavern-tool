import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { DocumentReference } from "firebase/firestore";

// Firestore stand-in: one sheet, the server's view of its campaign, and the session.
const hooks = registerHooks({
  load(url, context, next) {
    if (url === import.meta.resolve("firebase/firestore")) return {
      format: "module", shortCircuit: true,
      source: `
        export const deleteField = () => "<delete>";
        export const doc = (db, path, id) => ({ path, id, db });
        export const getDocFromServer = async ref => {
          ref.db.log.push("server:" + ref.path + "/" + ref.id);
          const answer = ref.db.server;
          if (typeof answer === "string") throw Object.assign(new Error("FirebaseError: raw " + answer), { code: answer });
          return { exists: () => !!answer };
        };
        export const runTransaction = (db, callback) => callback({
          get: async () => { db.log.push("tx:get"); db.onRead?.(); return { exists: () => !!db.current, data: () => db.current }; },
          update: (_, data) => db.writes.push(data),
        });
      `,
    };
    return next(url, context);
  },
});
const { detachOrphan, OrphanError, STALE_LINK_FIELDS } = await import("../src/lib/orphanDetach.ts");
hooks.deregister();

type Sheet = { ownerId?: string; campaignId?: string; landRestCampaign?: string; pendingLevelUp?: unknown; pendingEdit?: unknown; slotsUsed?: object };
const sheet: Sheet = { ownerId: "player", campaignId: "gone", landRestCampaign: "gone", pendingLevelUp: { level: 4 },
  pendingEdit: { changes: { name: "X" } }, slotsUsed: { "1": 2 } };

function world(server: unknown, current: Sheet | null = sheet, owner = "player") {
  const db = { server, current, log: [] as string[], writes: [] as object[], session: "player" as string | undefined, onRead: undefined as undefined | (() => void) };
  const target = { firestore: db, parent: { parent: { id: owner } } } as unknown as DocumentReference;
  return { db, run: (expected: Sheet = sheet, uid = "player") => detachOrphan(target, uid, expected, () => db.session) };
}

const code = (expected: string) => (error: unknown) => {
  assert.ok(error instanceof OrphanError);
  assert.equal(error.code, expected);
  assert.doesNotMatch(error.message, /FirebaseError|permission-denied/);
  return true;
};

test("detaching clears exactly the fields detachStale clears and nothing in the campaign", async () => {
  assert.deepEqual([...STALE_LINK_FIELDS], ["campaignId", "landRestCampaign", "pendingLevelUp", "pendingEdit"]);
  for (const server of ["permission-denied", null]) {
    const w = world(server);
    await w.run();
    assert.deepEqual(w.db.log, ["server:campaigns/gone", "tx:get"]);
    assert.deepEqual(w.db.writes, [{ campaignId: "<delete>", landRestCampaign: "<delete>", pendingLevelUp: "<delete>", pendingEdit: "<delete>" }]);
  }
});

test("a readable campaign, an offline or failing read never detaches", async () => {
  const readable = world({ members: ["player"] });
  await assert.rejects(readable.run(), code("available"));
  for (const server of ["unavailable", "failed-precondition", "internal"]) {
    const w = world(server);
    await assert.rejects(w.run(), code("unreachable"));
    assert.deepEqual(w.db.writes, []);
    assert.ok(!w.db.log.includes("tx:get"));
  }
  assert.deepEqual(readable.db.writes, []);
});

test("only the signed-in owner of exactly this sheet and campaign may detach", async () => {
  const cases: [Sheet | null, Sheet, string, string][] = [
    [sheet, { ...sheet, ownerId: "dm" }, "player", "player"],
    [sheet, sheet, "dm", "player"],
    [sheet, sheet, "player", "dm"],
    [sheet, { ...sheet, campaignId: undefined }, "player", "player"],
  ];
  for (const [current, expected, uid, owner] of cases) {
    const w = world("permission-denied", current, owner);
    await assert.rejects(w.run(expected, uid), code("changed"));
    assert.deepEqual(w.db.log, [], "rejected before any read");
  }
  const signedOut = world("permission-denied");
  signedOut.db.session = undefined;
  await assert.rejects(signedOut.run(), code("changed"));
  assert.deepEqual(signedOut.db.writes, []);
});

test("a session switch during the server check or a changed sheet aborts without a write", async () => {
  const switched = world("permission-denied");
  const realFetch = switched.db.log.push.bind(switched.db.log);
  switched.db.log.push = (...items: string[]) => { if (items[0].startsWith("server:")) switched.db.session = "other"; return realFetch(...items); };
  await assert.rejects(switched.run(), code("session"));
  assert.deepEqual(switched.db.writes, []);
  for (const current of [null, { ...sheet, ownerId: "other" }, { ...sheet, campaignId: "new" }, { ...sheet, pendingEdit: { changes: { name: "Y" } } },
    { ...sheet, pendingLevelUp: undefined }, { ...sheet, landRestCampaign: undefined }]) {
    const w = world("permission-denied", current);
    await assert.rejects(w.run(), code("changed"));
    assert.deepEqual(w.db.writes, []);
  }
  // Slots, casts and other play state are not part of the guard and stay untouched.
  const played = world(null, { ...sheet, slotsUsed: { "1": 3 } });
  await played.run();
  assert.equal(played.db.writes.length, 1);
  assert.ok(!("slotsUsed" in played.db.writes[0]));
});
