import { initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { connectFirestoreEmulator, doc, getFirestore, serverTimestamp, setDoc } from "firebase/firestore";
import { firebaseConfig } from "../firebaseConfig";

const useEmulator = import.meta.env.DEV && import.meta.env.VITE_USE_EMULATOR === "1";
export const app = initializeApp(useEmulator ? { ...firebaseConfig, projectId: "demo-tavern", apiKey: "demo-key" } : firebaseConfig);
export const auth = getAuth(app);
auth.languageCode = "de";
export const db = getFirestore(app);

// Local testing: VITE_USE_EMULATOR=1 npx vite  (emulators: auth 9099, firestore 8089; other ports via
// VITE_EMULATOR_AUTH_PORT / VITE_EMULATOR_FIRESTORE_PORT when two emulator sets run side by side)
if (useEmulator) {
  const authPort = Number(import.meta.env.VITE_EMULATOR_AUTH_PORT) || 9099;
  const fsPort = Number(import.meta.env.VITE_EMULATOR_FIRESTORE_PORT) || 8089;
  connectAuthEmulator(auth, `http://127.0.0.1:${authPort}`, { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", fsPort);
}

/** Google popup sign-in (kept for existing callers; the top bar links to /login instead). */
export const login = () => signInWithPopup(auth, new GoogleAuthProvider());
export const logout = () => signOut(auth);

export const MIN_PASSWORD = 8;

// ---------------------------------------------------------------------------
// Phone + password without SMS (Spark plan has no phone auth): the number is
// normalised to E.164 and mapped to an internal, never-mailed address that
// is used with the Email/Password provider.
// ---------------------------------------------------------------------------
export const PHONE_EMAIL_DOMAIN = "phone.tavern-tool.local";

/** Normalise a phone number to E.164, default country Austria (+43). Returns null if invalid. */
export function normalizePhone(input: string, defaultCc = "43"): string | null {
  let s = input.trim().replace(/[\s\-/().]/g, "");
  if (!s) return null;
  if (s.startsWith("00")) s = "+" + s.slice(2);
  else if (s.startsWith("0")) s = "+" + defaultCc + s.slice(1);
  else if (!s.startsWith("+")) s = "+" + defaultCc + s;
  // "+43 (0) 664 ..." -> drop the trunk zero after the country code
  s = s.replace(/^\+430/, "+43");
  return /^\+[1-9]\d{6,14}$/.test(s) ? s : null;
}

export const phoneToEmail = (e164: string) => `${e164}@${PHONE_EMAIL_DOMAIN}`;
export const isPhoneEmail = (email?: string | null) => !!email && email.toLowerCase().endsWith("@" + PHONE_EMAIL_DOMAIN);
export const phoneFromEmail = (email?: string | null) => (isPhoneEmail(email) ? email!.split("@")[0] : null);

/** Human-friendly display, e.g. +43 664 1234567. */
export function formatPhone(e164: string): string {
  const m = e164.match(/^\+43(\d{3})(\d+)$/);
  return m ? `+43 ${m[1]} ${m[2]}` : e164;
}

/** Login methods of a user, phone-as-email shown as phone. */
export function loginMethods(user: User) {
  return user.providerData.map(p => {
    if (p.providerId === "google.com") return { id: "google" as const, label: "Google", detail: p.email ?? "" };
    if (p.providerId === "password") {
      const phone = phoneFromEmail(p.email);
      return phone
        ? { id: "phone" as const, label: "Telefon + Passwort", detail: formatPhone(phone) }
        : { id: "email" as const, label: "E-Mail + Passwort", detail: p.email ?? "" };
    }
    return { id: "other" as const, label: p.providerId, detail: p.email ?? "" };
  });
}

/** True if the account's only email is the internal phone address. */
export const isPhoneAccount = (user: User) => isPhoneEmail(user.email);

async function saveProfile(user: User, data: Record<string, unknown>) {
  try {
    await setDoc(doc(db, "users", user.uid, "profile", "main"), { ...data, updatedAt: serverTimestamp() }, { merge: true });
  } catch {
    /* profile doc is optional – never block sign-up on it */
  }
}

export async function registerEmail(email: string, password: string, displayName?: string) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName?.trim()) await updateProfile(cred.user, { displayName: displayName.trim() });
  await sendEmailVerification(cred.user).catch(() => {});
  await saveProfile(cred.user, { loginType: "email" });
  return cred.user;
}

export const loginEmail = (email: string, password: string) => signInWithEmailAndPassword(auth, email.trim(), password);

export const resetPassword = (email: string) => {
  if (isPhoneEmail(email)) throw Object.assign(new Error("phone"), { code: "app/phone-no-reset" });
  return sendPasswordResetEmail(auth, email.trim());
};

export async function registerPhone(e164: string, password: string, displayName?: string) {
  const cred = await createUserWithEmailAndPassword(auth, phoneToEmail(e164), password);
  // Never send verification mail to the internal address.
  await updateProfile(cred.user, { displayName: displayName?.trim() || formatPhone(e164) });
  await saveProfile(cred.user, { loginType: "phone", phone: e164 });
  return cred.user;
}

export const loginPhone = (e164: string, password: string) => signInWithEmailAndPassword(auth, phoneToEmail(e164), password);

/** German message for Firebase auth error codes. */
export function authError(e: unknown, ctx: "email" | "phone" = "email"): string {
  const code = (e as { code?: string })?.code ?? "";
  const who = ctx === "phone" ? "Telefonnummer" : "E-Mail-Adresse";
  switch (code) {
    case "auth/invalid-email": return ctx === "phone" ? "Ungültige Telefonnummer." : "Ungültige E-Mail-Adresse.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
    case "auth/invalid-login-credentials": return `${who} oder Passwort ist falsch.`;
    case "auth/email-already-in-use": return `Diese ${who} ist bereits registriert. Melde dich an.`;
    case "auth/weak-password":
    case "auth/password-does-not-meet-requirements": return `Das Passwort ist zu schwach (mindestens ${MIN_PASSWORD} Zeichen).`;
    case "auth/missing-password": return "Bitte ein Passwort eingeben.";
    case "auth/too-many-requests": return "Zu viele Versuche. Bitte warte kurz und versuche es erneut.";
    case "auth/network-request-failed": return "Keine Verbindung. Prüfe deine Internetverbindung.";
    case "auth/user-disabled": return "Dieses Konto wurde deaktiviert.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request": return "Anmeldefenster wurde geschlossen.";
    case "auth/popup-blocked": return "Das Anmeldefenster wurde blockiert. Bitte Pop-ups erlauben.";
    case "auth/account-exists-with-different-credential": return "Zu dieser E-Mail gibt es schon ein Konto mit anderer Anmeldemethode. Melde dich damit an und verknüpfe Google im Profil.";
    case "auth/credential-already-in-use": return "Diese Anmeldung gehört bereits zu einem anderen Konto.";
    case "auth/provider-already-linked": return "Diese Anmeldemethode ist bereits verknüpft.";
    case "auth/requires-recent-login": return "Aus Sicherheitsgründen bitte ab- und wieder anmelden, dann erneut versuchen.";
    case "auth/operation-not-allowed": return "Diese Anmeldemethode ist derzeit nicht aktiviert.";
    case "app/phone-no-reset": return "Für Telefon-Konten gibt es keinen SMS-Reset. Verknüpfe Google im Profil, um dein Konto wiederherstellen zu können.";
    default: return "Das hat nicht geklappt" + (code ? ` (${code})` : "") + ".";
  }
}
