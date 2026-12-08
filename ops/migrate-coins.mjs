// One-off admin migration (Noriel, 2026-12-08 17:57): coin entries such as "15 GP" in character equipment and
// coin-named items in group inventories move into the new purse fields (`coins`, `coinLog`) and leave the item list.
// Sums onto any coins already in the purse; nothing else changes. Backs up every affected doc first.
// Uses the firebase CLI login (REST as project owner, bypasses rules).
// Usage: node ops/migrate-coins.mjs [--apply]
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const auth = require(join(process.env.APPDATA, "npm", "node_modules", "firebase-tools", "lib", "auth.js"));
const cfg = require(join(homedir(), ".config", "configstore", "firebase-tools.json"));
const PROJECT = "dnd-tavern-tool";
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

// Same parsing as src/lib/coins.ts parseCoinItem.
const KEYS = ["cp", "sp", "ep", "gp", "pp"];
const ALIAS = { km: "cp", sm: "sp", em: "ep", gm: "gp", pm: "pp" };
const COIN = /^\s*(\d+(?:[.,]\d+)?)\s*(cp|sp|ep|gp|pp|km|sm|em|gm|pm)\s*$/i;
const COIN_NAMED = /^\s*(cp|sp|ep|gp|pp|km|sm|em|gm|pm|kupfer\w*|silber\w*|elektrum\w*|gold\w*|platin\w*)\s*$/i;
const VALUE = { cp: 1, sp: 10, ep: 50, gp: 100, pp: 1000 };
/** "25,5 GP" -> { gp: 25, sp: 5 } (fractions as change in gp/sp/cp below the coin). */
const parse = (s) => {
  const m = COIN.exec(String(s ?? "")); if (!m) return null;
  const k = ALIAS[m[2].toLowerCase()] ?? m[2].toLowerCase();
  const n = Number(m[1].replace(",", ".")); const whole = Math.floor(n);
  const r = Object.fromEntries(KEYS.map((x) => [x, 0])); r[k] = whole;
  let cp = Math.round((n - whole) * VALUE[k]);
  for (const x of ["pp", "gp", "sp", "cp"]) { if (VALUE[x] >= VALUE[k]) continue; r[x] += Math.floor(cp / VALUE[x]); cp %= VALUE[x]; }
  return r;
};
const addTo = (acc, c, times = 1) => { for (const x of KEYS) acc[x] += c[x] * times; };
const norm = (c) => Object.fromEntries(KEYS.map((k) => [k, Math.max(0, Math.floor(Number(c?.[k]) || 0))]));
const fmt = (c) => KEYS.filter((k) => c[k]).map((k) => `${c[k]} ${k}`).join(" ") || "0";
const nameKey = (n) => {
  const s = String(n).trim().toLowerCase();
  if (ALIAS[s] || KEYS.includes(s)) return ALIAS[s] ?? s;
  if (s.startsWith("kupfer")) return "cp"; if (s.startsWith("silber")) return "sp"; if (s.startsWith("elektrum")) return "ep";
  if (s.startsWith("gold")) return "gp"; if (s.startsWith("platin")) return "pp";
  return null;
};

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const dir = join(process.cwd(), "ops", `backup-coins-${stamp}`);
mkdirSync(dir, { recursive: true });
const t = Date.now();
const report = [];

// 1. Characters
const rows = await api(`${BASE}:runQuery`, {
  method: "POST",
  body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "characters", allDescendants: true }] } }),
});
for (const r of rows.filter((x) => x.document)) {
  const parts = r.document.name.split("/documents/")[1].split("/");
  const [uid, id] = [parts[1], parts[3]];
  const d = docJs(r.document);
  const equipment = Array.isArray(d.equipment) ? d.equipment : [];
  const found = norm({});
  const items = [];
  for (const s of equipment) { const p = parse(s); if (p) addTo(found, p); else items.push(s); }
  const before = norm(d.coins);
  const after = norm(Object.fromEntries(KEYS.map((k) => [k, before[k] + found[k]])));
  const moved = items.length !== equipment.length;
  report.push({ kind: "character", name: d.name, uid, id, campaignId: d.campaignId ?? null, coinItems: equipment.filter((s) => parse(s)), coinsBefore: fmt(before), coinsAfter: fmt(after), change: moved });
  if (!moved) continue;
  writeFileSync(join(dir, `char_${uid}_${id}.json`), JSON.stringify(r.document, null, 2));
  if (!APPLY) continue;
  const delta = Object.fromEntries(KEYS.filter((k) => found[k]).map((k) => [k, found[k]]));
  const log = [{ t, delta, note: "Aus dem Inventar übernommen" }, ...(Array.isArray(d.coinLog) ? d.coinLog : [])].slice(0, 20);
  await api(`${r.document.name.replace(/^projects/, "https://firestore.googleapis.com/v1/projects")}?updateMask.fieldPaths=equipment&updateMask.fieldPaths=coins&updateMask.fieldPaths=coinLog&currentDocument.updateTime=${encodeURIComponent(r.document.updateTime)}`, {
    method: "PATCH",
    body: JSON.stringify({ fields: { equipment: toFs(items), coins: toFs(after), coinLog: toFs(log) } }),
  });
}

// 2. Group inventories: items whose name is a coin ("Gold", "gp", "120 gp") move into coins.
const camps = (await api(`${BASE}/campaigns?pageSize=300`)).documents ?? [];
for (const c of camps) {
  const cid = c.name.split("/").pop();
  for (const sub of ["state/inventory", "dm/inventory"]) {
    const url = `${BASE}/campaigns/${cid}/${sub}`;
    const res = await fetch(url, { headers: H });
    if (res.status === 404) continue;
    const raw = await res.json();
    if (!res.ok) throw new Error(`${res.status} ${JSON.stringify(raw).slice(0, 200)}`);
    const d = docJs(raw);
    const list = Array.isArray(d.items) ? d.items : [];
    const found = norm({});
    const keep = [];
    for (const it of list) {
      const p = parse(it?.name);
      const k = p ? null : COIN_NAMED.test(String(it?.name ?? "")) ? nameKey(it.name) : null;
      if (p) addTo(found, p, Math.max(1, Number(it.qty) || 1));
      else if (k) found[k] += Math.max(0, Number(it.qty) || 0);
      else keep.push(it);
    }
    const before = norm(d.coins);
    const after = norm(Object.fromEntries(KEYS.map((k) => [k, before[k] + found[k]])));
    const moved = keep.length !== list.length;
    report.push({ kind: sub, campaign: toJs(c.fields?.name), cid, coinsBefore: fmt(before), coinsAfter: fmt(after), change: moved });
    if (!moved) continue;
    writeFileSync(join(dir, `camp_${cid}_${sub.replace("/", "_")}.json`), JSON.stringify(raw, null, 2));
    if (!APPLY) continue;
    const mask = ["items", "coins", ...(sub === "state/inventory" ? ["coinLog"] : [])];
    const fields = { items: toFs(keep), coins: toFs(after) };
    if (sub === "state/inventory") {
      const delta = Object.fromEntries(KEYS.filter((k) => found[k]).map((k) => [k, found[k]]));
      fields.coinLog = toFs([{ t, delta, note: "Aus dem Gruppeninventar übernommen" }, ...(Array.isArray(d.coinLog) ? d.coinLog : [])].slice(0, 20));
    }
    await api(`${url}?${mask.map((m) => `updateMask.fieldPaths=${m}`).join("&")}&currentDocument.updateTime=${encodeURIComponent(raw.updateTime)}`, {
      method: "PATCH", body: JSON.stringify({ fields }),
    });
  }
}

writeFileSync(join(dir, "report.json"), JSON.stringify(report, null, 2));
for (const r of report) {
  console.log(r.kind === "character"
    ? `${r.change ? "MOVE" : "ok  "} ${r.name} (${r.uid.slice(0, 4)}…/${r.id.slice(0, 6)}) ${r.campaignId ?? "-"}: items [${r.coinItems.join(", ")}] coins ${r.coinsBefore} -> ${r.coinsAfter}`
    : `${r.change ? "MOVE" : "ok  "} ${r.campaign} ${r.kind}: coins ${r.coinsBefore} -> ${r.coinsAfter}`);
}
console.log(`backup: ${dir}`);
console.log(APPLY ? "applied" : "dry run – add --apply");
