// One-off admin action (Noriel, 2026-12-08 17:29): attach every existing character to the campaign "Kekse".
// Uses the firebase CLI login (Firestore + Identity Toolkit REST as project owner, bypasses security rules).
// Usage: node ops/attach-all-to-campaign.mjs "Kekse" [--apply]
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const ft = join(process.env.APPDATA, "npm", "node_modules", "firebase-tools", "lib");
const auth = require(join(ft, "auth.js"));
const cfg = require(join(homedir(), ".config", "configstore", "firebase-tools.json"));

const PROJECT = "dnd-tavern-tool";
const NAME = process.argv[2] ?? "Kekse";
const APPLY = process.argv.includes("--apply");
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;

const tok = await auth.getAccessToken(cfg.tokens.refresh_token, ["https://www.googleapis.com/auth/cloud-platform"]);
const H = { Authorization: `Bearer ${tok.access_token}`, "Content-Type": "application/json" };
const api = async (url, init = {}) => {
  const r = await fetch(url, { ...init, headers: H });
  const j = await r.json();
  if (!r.ok) throw new Error(`${r.status} ${JSON.stringify(j).slice(0, 400)}`);
  return j;
};

// Firestore REST value <-> JS
const toJs = (v) => {
  if (!v) return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("nullValue" in v) return null;
  if ("timestampValue" in v) return v.timestampValue;
  if ("arrayValue" in v) return (v.arrayValue.values ?? []).map(toJs);
  if ("mapValue" in v) return Object.fromEntries(Object.entries(v.mapValue.fields ?? {}).map(([k, x]) => [k, toJs(x)]));
  return null;
};
const toFs = (v) => {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === "string") return { stringValue: v };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toFs) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, toFs(x)])) } };
};
const docJs = (d) => Object.fromEntries(Object.entries(d.fields ?? {}).map(([k, v]) => [k, toJs(v)]));

// 1. Campaign
const camps = (await api(`${BASE}/campaigns?pageSize=100`)).documents ?? [];
const matches = camps.filter((d) => String(toJs(d.fields?.name)).trim().toLowerCase() === NAME.toLowerCase());
console.log(`campaigns: ${camps.length} (${camps.map((d) => toJs(d.fields?.name)).join(", ")})`);
if (matches.length !== 1) throw new Error(`expected exactly one campaign named ${NAME}, found ${matches.length}`);
const campDoc = matches[0];
const cid = campDoc.name.split("/").pop();
const camp = docJs(campDoc);

// 2. All characters (collection group)
const rows = await api(`${BASE}:runQuery`, {
  method: "POST",
  body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "characters", allDescendants: true }] } }),
});
const chars = rows.filter((r) => r.document).map((r) => {
  const parts = r.document.name.split("/documents/")[1].split("/");
  return { path: r.document.name, uid: parts[1], id: parts[3], data: docJs(r.document), raw: r.document };
}).filter((c) => c.uid && c.id && !c.id.startsWith("demo"));
console.log(`characters: ${chars.length}`);

// 3. Display names from Firebase Auth
const uids = [...new Set(chars.map((c) => c.uid))];
const lookup = await api(`https://identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:lookup`, {
  method: "POST", body: JSON.stringify({ localId: uids }),
}).catch(() => ({ users: [] }));
const names = Object.fromEntries((lookup.users ?? []).map((u) => [u.localId, u.displayName || (u.email ?? "").split("@")[0] || "Spieler"]));

// 4. Backup
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const dir = join(process.cwd(), "ops", `backup-${stamp}`);
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, "campaign.json"), JSON.stringify(campDoc, null, 2));
writeFileSync(join(dir, "characters.json"), JSON.stringify(chars.map((c) => c.raw), null, 2));
console.log(`backup: ${dir}`);

// 5. Plan
const members = [...(camp.members ?? [])];
const memberNames = { ...(camp.memberNames ?? {}) };
const refs = [...(camp.characterRefs ?? [])];
for (const c of chars) {
  if (!members.includes(c.uid)) members.push(c.uid);
  if (!memberNames[c.uid]) memberNames[c.uid] = names[c.uid] ?? "Spieler";
  const ref = { uid: c.uid, characterId: c.id, name: c.data.name ?? "?", level: c.data.level ?? 1,
    className: c.data.className ?? "", species: c.data.species ?? "" };
  const i = refs.findIndex((r) => r.characterId === c.id);
  if (i >= 0) refs[i] = ref; else refs.push(ref);
}
console.log("plan:", JSON.stringify({ cid, owner: camp.ownerId, members, memberNames,
  characters: chars.map((c) => `${c.data.name} (${c.data.className} ${c.data.level}) – ${memberNames[c.uid]} – was in ${c.data.campaignId ?? "none"}`) }, null, 2));
if (!APPLY) { console.log("dry run – add --apply"); process.exit(0); }

// 6. Apply
const mask = (fields) => fields.map((f) => `updateMask.fieldPaths=${encodeURIComponent(f)}`).join("&");
await api(`${BASE}/campaigns/${cid}?${mask(["members", "memberNames", "characterRefs"])}`, {
  method: "PATCH",
  body: JSON.stringify({ fields: { members: toFs(members), memberNames: toFs(memberNames), characterRefs: toFs(refs) } }),
});
for (const c of chars) {
  await api(`${BASE}/users/${c.uid}/characters/${c.id}?${mask(["campaignId"])}`, {
    method: "PATCH", body: JSON.stringify({ fields: { campaignId: toFs(cid) } }),
  });
}
console.log(`done: ${chars.length} characters attached to ${NAME} (${cid})`);
