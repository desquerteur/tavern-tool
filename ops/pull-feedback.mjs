// Reads in-app feedback for the dev agent (firebase CLI login → REST as project owner, bypasses rules).
//   node ops/pull-feedback.mjs                 → list all reports with status "neu" (text, context, screenshot path)
//   node ops/pull-feedback.mjs --all           → every report, any status
//   node ops/pull-feedback.mjs --new-json      → only reports not seen before, as JSON (remembers ids in ops/feedback/seen.json)
//   node ops/pull-feedback.mjs --mark <id> <neu|in_arbeit|erledigt|abgelehnt>
// Screenshots are saved to ops/feedback/<id>.webp (gitignored – users' data never goes into git).
import { decision } from "../src/lib/itemRequest.ts";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const auth = require(join(process.env.APPDATA, "npm", "node_modules", "firebase-tools", "lib", "auth.js"));
const cfg = require(join(homedir(), ".config", "configstore", "firebase-tools.json"));
const PROJECT = "dnd-tavern-tool";
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const OUT = join(dirname(fileURLToPath(import.meta.url)), "feedback");
const SEEN = join(OUT, "seen.json");
const STATUSES = ["neu", "in_arbeit", "erledigt", "abgelehnt"];
const args = process.argv.slice(2);

// Acknowledge only after durable agent handoff. Unacknowledged reports are retried.
if (args[0] === "--ack") {
  mkdirSync(OUT, { recursive: true });
  const seen = new Set(existsSync(SEEN) ? JSON.parse(readFileSync(SEEN, "utf8")) : []);
  for (const id of args.slice(1)) {
    if (!/^[A-Za-z0-9_-]+$/.test(id)) throw new Error("Invalid report id");
    seen.add(id);
  }
  writeFileSync(SEEN + ".tmp", JSON.stringify([...seen]));
  renameSync(SEEN + ".tmp", SEEN);
  process.exit(0);
}

const tok = await auth.getAccessToken(cfg.tokens.refresh_token, ["https://www.googleapis.com/auth/cloud-platform"]);
const H = { Authorization: `Bearer ${tok.access_token}`, "Content-Type": "application/json" };
const api = async (url, init = {}) => {
  const r = await fetch(url, { ...init, headers: H });
  const j = await r.json();
  if (!r.ok) throw new Error(`${r.status} ${JSON.stringify(j).slice(0, 400)}`);
  return j;
};

// Firestore REST value → plain JS
const plain = (v) => {
  if (!v) return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("nullValue" in v) return null;
  if ("bytesValue" in v) return v.bytesValue;
  if ("arrayValue" in v) return (v.arrayValue.values ?? []).map(plain);
  if ("mapValue" in v) return Object.fromEntries(Object.entries(v.mapValue.fields ?? {}).map(([k, x]) => [k, plain(x)]));
  return null;
};
const toObj = (d) => ({ id: d.name.split("/").pop(), ...plain({ mapValue: { fields: d.fields ?? {} } }) });

if (args[0] === "--mark") {
  const [, id, status, code] = args;
  if (!/^[A-Za-z0-9_-]+$/.test(id ?? "") || !STATUSES.includes(status)) throw Error("Invalid report or status");
  const url = `${BASE}/feedback/${id}`;
  const current = await api(url);
  const item = toObj(current).type === "item";
  const fields = { status: { stringValue: status }, updatedAt: { timestampValue: new Date().toISOString() } };
  const query = new URLSearchParams({ "currentDocument.updateTime": current.updateTime });
  if (item) {
    const next = decision(code ?? status);
    if (next.status !== status) throw Error("Choose a matching item outcome");
    if (next.outcome) fields.outcome = { stringValue: next.outcome };
    query.append("updateMask.fieldPaths", "outcome");
  } else if (code) throw Error("Not an item request");
  for (const key of ["status", "updatedAt"]) query.append("updateMask.fieldPaths", key);
  await api(url + "?" + query, { method: "PATCH", body: JSON.stringify({ fields }) });
  console.log(`${id} → ${status}`);
  process.exit(0);
}

async function listAll() {
  const out = [];
  let page = "";
  do {
    const j = await api(`${BASE}/feedback?pageSize=300${page ? `&pageToken=${page}` : ""}`);
    out.push(...(j.documents ?? []).map(toObj));
    page = j.nextPageToken ?? "";
  } while (page);
  return out.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
}

async function saveShot(f) {
  if (!f.shotChunks) return null;
  const file = join(OUT, `${f.id}.webp`);
  if (existsSync(file)) return file;
  const j = await api(`${BASE}/feedback/${f.id}/shot?pageSize=10`);
  const parts = (j.documents ?? []).map(toObj).sort((a, b) => a.i - b.i).map((p) => Buffer.from(p.data, "base64"));
  if (!parts.length) return null;
  writeFileSync(file, Buffer.concat(parts));
  return file;
}

mkdirSync(OUT, { recursive: true });
const all = await listAll();

if (args.includes("--new-json")) {
  const seen = new Set(existsSync(SEEN) ? JSON.parse(readFileSync(SEEN, "utf8")) : []);
  const fresh = all.filter((f) => !seen.has(f.id));
  for (const f of fresh) f.screenshot = await saveShot(f);
  // --ack records delivery only after the receiving task has been persisted.
  console.log(JSON.stringify(fresh, null, 2));
  process.exit(0);
}

const list = args.includes("--all") ? all : all.filter((f) => f.status === "neu");
if (!list.length) { console.log("Keine Meldungen."); process.exit(0); }
for (const f of list) {
  const shot = await saveShot(f);
  const c = f.context ?? {};
  console.log("─".repeat(72));
  console.log(`[${f.type}] ${f.title || "(ohne Titel)"}  ·  ${f.status}  ·  ${f.createdAt}  ·  ${f.name} (${f.uid})`);
  console.log(`id ${f.id}`);
  console.log(f.text);
  console.log(`Seite ${c.path} · Version ${c.version} · ${c.viewport} · ${c.userAgent}`);
  if (c.campaignId || c.characterId) console.log(`Kampagne ${c.campaignId ?? "-"} · Charakter ${c.characterName ?? c.characterId ?? "-"}`);
  if (c.errors?.length) console.log("Fehler:\n  " + c.errors.join("\n  "));
  if (shot) console.log(`Screenshot: ${shot}`);
}
