// Signed-in regression against demo-tavern only. Requires Vite at 8080 with VITE_USE_EMULATOR=1.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const base = "http://127.0.0.1:8080";
const store = "http://127.0.0.1:8089/v1/projects/demo-tavern/databases/(default)/documents";
const out = process.argv[2] ?? ("../shots/" + (process.argv[1].includes("arcanum") ? "arcanum" : "cantrip-swap"));
mkdirSync(out, { recursive: true });
assert.match(await (await fetch(base + "/src/lib/firebase.ts")).text(), /VITE_USE_EMULATOR["']?\s*:\s*["']1/);
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--mute-audio"] });
const run = Date.now();
const password = "LocalOnly-E2E!";
const b = (p, name) => p.getByRole("button", { name, exact: true });
const field = v => typeof v === "number" ? { integerValue: v } : typeof v === "boolean" ? { booleanValue: v }
  : typeof v === "string" ? { stringValue: v }
  : Array.isArray(v) ? { arrayValue: { values: v.map(field) } } : { mapValue: { fields: fields(v) } };
const fields = v => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, field(x)]));
const strings = v => v?.arrayValue?.values?.map(n => n.stringValue) ?? [];
async function request(path, a, data) {
  const r = await fetch(store + "/" + path, { method: data ? "PATCH" : "GET",
    headers: { Authorization: "Bearer " + a.idToken, "Content-Type": "application/json" },
    body: data ? JSON.stringify({ fields: fields(data) }) : undefined });
  assert.equal(r.status, 200, r.status === 200 ? path : await r.text());
  return (await r.json()).fields;
}
async function account(kind, width) {
  const email = `spells-${kind}-${run}@example.test`;
  const r = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  assert.equal(r.status, 200);
  const a = await r.json();
  const p = await login(email, width);
  return [p, a];
}

async function login(email, width) {
  const p = await browser.newPage({ locale: "de-AT", viewport: { width, height: width === 390 ? 844 : 900 }, serviceWorkers: "block", isMobile: width <= 390, hasTouch: width <= 390 });
  p.setDefaultTimeout(25000);
  await p.context().route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  // Older recovery tests automatically accepted native rest prompts. Keep that
  // convention only for simple rests. The dialog suite tests user choices explicitly.
  if (!process.argv[1].endsWith("app-dialogs-e2e.mjs")) {
    await p.addInitScript(() => {
      new MutationObserver(records => {
        for (const record of records) for (const panel of record.addedNodes) {
          if (!(panel instanceof HTMLDialogElement) || !panel.matches(".tt-confirm[open]")) continue;
          const action = panel.querySelector("button.primary");
          if (["Lange Rast", "Long Rest", "Short Rest", "Long rest", "Short rest"].includes(action?.textContent)) action.click();
        }
      }).observe(document, { childList: true, subtree: true });
    });
  }
  p.on("pageerror", e => errors.push(e.message));
  await p.goto(base + "/login?next=/characters");
  await p.locator("input[type=email]").fill(email);
  await p.locator("input[type=password]").fill(password);
  await p.locator("button[type=submit]").click();
  await p.waitForURL("**/characters");
  await p.getByRole("heading", { name: "Meine Charaktere" }).waitFor();
  return p;
}
const errors = [];
async function shot(p, label, anchor) {
  await anchor.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  assert(await anchor.evaluate(el => el.scrollWidth <= el.clientWidth + 1), label + ": panel overflow");
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), label + ": page overflow");
  await p.screenshot({ path: out + "/" + p.viewportSize().width + "-" + label + ".png" });
}

export { account, login, b, base, browser, errors, out, request, shot, strings };
