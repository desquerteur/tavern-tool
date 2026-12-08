// Auth smoke test against the LIVE Firebase project: email + phone-as-email accounts.
// Registers throwaway accounts, signs out/in, sends a password reset, then deletes them.
// Usage: node scripts/auth-smoke.mjs
import { readFileSync } from "node:fs";
import { initializeApp } from "firebase/app";
import {
  createUserWithEmailAndPassword, getAuth, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, deleteUser,
} from "firebase/auth";

// Reuse the web config from src/firebaseConfig.ts without a TS loader.
const src = readFileSync(new URL("../src/firebaseConfig.ts", import.meta.url), "utf8");
const firebaseConfig = JSON.parse(src.slice(src.indexOf("{"), src.lastIndexOf("}") + 1));
const auth = getAuth(initializeApp(firebaseConfig));

// Same rules as normalizePhone() in src/lib/firebase.ts
function normalizePhone(input, cc = "43") {
  let s = input.trim().replace(/[\s\-/().]/g, "");
  if (!s) return null;
  if (s.startsWith("00")) s = "+" + s.slice(2);
  else if (s.startsWith("0")) s = "+" + cc + s.slice(1);
  else if (!s.startsWith("+")) s = "+" + cc + s;
  s = s.replace(/^\+430/, "+43");
  return /^\+[1-9]\d{6,14}$/.test(s) ? s : null;
}

let fails = 0;
const ok = (name, cond, extra = "") => { console.log(`${cond ? "PASS" : "FAIL"} ${name}${extra ? " – " + extra : ""}`); if (!cond) fails++; };

// Normalisation cases (fake numbers only)
const want = "+436600000000";
for (const v of ["0660 0000000", "+43 660 0000000", "0043 660 000 0000", "+43 (0) 660/0000000", "660-0000000"]) ok(`normalize "${v}"`, normalizePhone(v) === want, normalizePhone(v));
ok("normalize rejects junk", normalizePhone("abc") === null && normalizePhone("12") === null);

const rnd = Math.random().toString(36).slice(2, 8);
const pw = "Smoke-" + Math.random().toString(36).slice(2, 10);
const fakeDigits = String(Math.floor(Math.random() * 1e7)).padStart(7, "0");
const accounts = [
  { kind: "email", email: `tavern-test-${rnd}@example.com` },
  { kind: "phone", email: `${normalizePhone("0660 " + fakeDigits)}@phone.tavern-tool.local` },
];

for (const a of accounts) {
  try {
    const c = await createUserWithEmailAndPassword(auth, a.email, pw);
    ok(`${a.kind}: register`, !!c.user.uid);
    await signOut(auth);
    ok(`${a.kind}: signed out`, auth.currentUser === null);
    try { await signInWithEmailAndPassword(auth, a.email, "wrong-password-123"); ok(`${a.kind}: wrong pw rejected`, false); }
    catch (e) { ok(`${a.kind}: wrong pw rejected`, true, e.code); }
    const s = await signInWithEmailAndPassword(auth, a.email, pw);
    ok(`${a.kind}: login again`, s.user.uid === c.user.uid);
    if (a.kind === "email") {
      await sendPasswordResetEmail(auth, a.email);
      ok("email: sendPasswordResetEmail", true);
    }
    try { await createUserWithEmailAndPassword(auth, a.email, pw); ok(`${a.kind}: duplicate rejected`, false); }
    catch (e) { ok(`${a.kind}: duplicate rejected`, e.code === "auth/email-already-in-use", e.code); }
    await signInWithEmailAndPassword(auth, a.email, pw);
    await deleteUser(auth.currentUser);
    ok(`${a.kind}: deleted`, auth.currentUser === null);
  } catch (e) {
    ok(`${a.kind}: unexpected error`, false, e.code ?? e.message);
    if (auth.currentUser) await deleteUser(auth.currentUser).catch(() => {});
  }
}
console.log(fails ? `${fails} FAILED` : "ALL PASSED");
process.exit(fails ? 1 : 0);
