// One-off admin migration before deploying the invite-token rules: every campaign without `invite`
// gets invite {active: true, token, expiresAt: null} plus its public card at invites/{token}.
// Uses the firebase CLI login (REST as project owner, bypasses rules).
// Usage: node ops/migrate-invites.mjs [--apply]   → prints the new /join/<token> links.
import { createRequire } from "node:module";
import { randomBytes } from "node:crypto";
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
const val = (v) => v?.stringValue ?? (v?.integerValue !== undefined ? Number(v.integerValue) : undefined);
const abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const newToken = () => Array.from(randomBytes(24), (b) => abc[b & 63]).join("");

const camps = (await api(`${BASE}/campaigns?pageSize=300`)).documents ?? [];
for (const d of camps) {
  const cid = d.name.split("/").pop();
  const f = d.fields ?? {};
  if (f.invite?.mapValue?.fields?.token) { console.log(`${val(f.name)} (${cid}): has invite – skip`); continue; }
  const token = newToken();
  const owner = val(f.ownerId);
  const members = (f.members?.arrayValue?.values ?? []).map(val);
  const dmName = f.memberNames?.mapValue?.fields?.[owner]?.stringValue ?? "";
  console.log(`${val(f.name)} (${cid}): new link https://dnd-tavern-tool.web.app/join/${token}`);
  if (!APPLY) continue;
  await api(`${BASE}/campaigns/${cid}?updateMask.fieldPaths=invite`, {
    method: "PATCH",
    body: JSON.stringify({ fields: { invite: { mapValue: { fields: {
      active: { booleanValue: true }, token: { stringValue: token }, expiresAt: { nullValue: null },
    } } } } }),
  });
  await api(`${BASE}/invites/${token}`, {
    method: "PATCH",
    body: JSON.stringify({ fields: {
      campaignId: { stringValue: cid },
      name: { stringValue: val(f.name) ?? "" },
      description: { stringValue: val(f.description) ?? "" },
      level: { integerValue: String(val(f.level) ?? 1) },
      dmName: { stringValue: dmName },
      players: { integerValue: String(members.filter((m) => m !== owner).length) },
      createdAt: { integerValue: String(val(f.createdAt) ?? Date.now()) },
      active: { booleanValue: true },
      expiresAt: { nullValue: null },
    } }),
  });
}
console.log(APPLY ? "applied" : "dry run – add --apply");
