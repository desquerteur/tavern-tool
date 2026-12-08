// UI end-to-end for /login + /profile against a preview build and the LIVE auth project.
// Registers a throwaway phone account through the UI, screenshots login/profile on a phone viewport,
// checks horizontal overflow, then deletes the account.
// Usage: node scripts/login-e2e.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { initializeApp } from "firebase/app";
import { deleteUser, getAuth, signInWithEmailAndPassword } from "firebase/auth";

const base = process.argv[2] ?? "http://localhost:4181";
const out = process.argv[3] ?? "shots-login";
mkdirSync(out, { recursive: true });

const digits = String(Math.floor(Math.random() * 1e7)).padStart(7, "0");
const phoneInput = `0660 ${digits}`;
const internal = `+43660${digits}@phone.tavern-tool.local`;
const pw = "E2e-" + Math.random().toString(36).slice(2, 10);

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const ov = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
let fails = 0;
const ok = (n, c, x = "") => { console.log(`${c ? "PASS" : "FAIL"} ${n}${x ? " – " + x : ""}`); if (!c) fails++; };

try {
  await page.goto(base + "/login?next=/profile", { waitUntil: "load" });
  await page.getByRole("tab", { name: "Telefon" }).click();
  await page.getByRole("button", { name: "Registrieren" }).last().click(); // switch to register mode
  await page.getByLabel("Telefonnummer").fill(phoneInput);
  await page.getByLabel("Anzeigename").fill("E2E Held");
  await page.locator('input[autocomplete="new-password"]').nth(0).fill(pw);
  await page.locator('input[autocomplete="new-password"]').nth(1).fill(pw);
  await page.waitForTimeout(300);
  ok("login overflowX", (await ov()) === 0, `${await ov()}px`);
  await page.screenshot({ path: `${out}/phone_login_register.png`, fullPage: true });
  await page.getByRole("button", { name: "Registrieren" }).first().click();
  await page.waitForURL("**/profile", { timeout: 15000 });
  await page.getByText("Telefon + Passwort").waitFor({ timeout: 10000 });
  ok("redirected to /profile after register", page.url().endsWith("/profile"));
  ok("profile shows masked phone method", await page.getByText("+43 660 " + digits).isVisible());
  ok("profile shows display name", await page.getByText("E2E Held").first().isVisible());
  await page.waitForTimeout(300);
  ok("profile overflowX", (await ov()) === 0, `${await ov()}px`);
  await page.screenshot({ path: `${out}/phone_profile.png`, fullPage: true });
  // sign out, then sign in again through the UI
  await page.getByRole("button", { name: "Abmelden" }).last().click();
  await page.goto(base + "/login", { waitUntil: "load" });
  await page.getByRole("tab", { name: "Telefon" }).click();
  await page.getByLabel("Telefonnummer").fill("+43 660 " + digits);
  await page.locator('input[autocomplete="current-password"]').fill(pw);
  await page.locator("form").getByRole("button", { name: "Anmelden" }).click();
  await page.waitForURL("**/characters", { timeout: 15000 });
  ok("UI login again with +43 format", true);
  // wrong password message
  await page.goto(base + "/profile", { waitUntil: "load" });
  await page.getByRole("button", { name: "Abmelden" }).last().click();
  await page.goto(base + "/login", { waitUntil: "load" });
  await page.getByRole("tab", { name: "Telefon" }).click();
  await page.getByLabel("Telefonnummer").fill(phoneInput);
  await page.locator('input[autocomplete="current-password"]').fill("falsches-passwort");
  await page.locator("form").getByRole("button", { name: "Anmelden" }).click();
  const err = await page.getByRole("alert").textContent({ timeout: 10000 });
  ok("German error on wrong password", /falsch/.test(err ?? ""), err ?? "");
} catch (e) {
  ok("e2e flow", false, e.message.split("\n")[0]);
  await page.screenshot({ path: `${out}/failure.png`, fullPage: true }).catch(() => {});
} finally {
  await browser.close();
  // cleanup the throwaway account
  const src = readFileSync(new URL("../src/firebaseConfig.ts", import.meta.url), "utf8");
  const auth = getAuth(initializeApp(JSON.parse(src.slice(src.indexOf("{"), src.lastIndexOf("}") + 1))));
  try { const c = await signInWithEmailAndPassword(auth, internal, pw); await deleteUser(c.user); ok("cleanup: test account deleted", true); }
  catch (e) { ok("cleanup", e.code === "auth/invalid-credential", "no account to delete: " + e.code); }
}
console.log(fails ? `${fails} FAILED` : "ALL PASSED");
process.exit(fails ? 1 : 0);
