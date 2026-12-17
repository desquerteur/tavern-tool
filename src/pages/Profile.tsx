import { useConfirm } from "../components/useConfirm";
import { tr } from "../i18n/locale";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { isFeedbackAdmin } from "../lib/feedback";
import {
  EmailAuthProvider, GoogleAuthProvider, linkWithCredential, linkWithPopup, reauthenticateWithCredential,
  sendEmailVerification, unlink, updatePassword, updateProfile, verifyBeforeUpdateEmail, type User,
} from "firebase/auth";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { AvatarImage } from "../components/PortraitImage";
import { removeAvatar, saveAvatar } from "../lib/images";
import AccountDelete from "./AccountDelete";
import {
  auth, authError, db, isPhoneAccount, isPhoneEmail, loginMethods, logout, MIN_PASSWORD, normalizePhone, phoneToEmail,
} from "../lib/firebase";
import { useUser } from "../lib/useUser";
import { GoogleIcon } from "./Login";
import "./Login.css";
import "./Profile.css";

type Msg = { ok: boolean; text: () => string } | null;

export default function Profile() {
  const user = useUser();
  const nav = useNavigate();
  const [, setTick] = useState(0);
  const [deleted, setDeleted] = useState(false);
  // Set right before the login is deleted, so the sign-out that follows does not redirect to /login.
  const deleting = useRef(false);
  const refresh = async () => { await auth.currentUser?.reload().catch(() => {}); setTick(t => t + 1); };

  useEffect(() => { if (user === null && !deleted && !deleting.current) nav("/login?next=/profile", { replace: true }); }, [user, nav, deleted]);
  if (deleted) {
    return (
      <div className="page profile-page">
        <section className="card stack profile-section">
          <h2>{tr("Konto gelöscht", "Account deleted")}</h2>
          <p className="login-info" role="status">{tr("Dein Konto und alle zugehörigen Daten wurden gelöscht.", "Your account and all associated data have been deleted.")}</p>
          <Link className="btn" to="/characters">{tr("Zur Startseite", "Back to home")}</Link>
        </section>
      </div>
    );
  }
  if (!user) return <div className="page"><p className="muted">{tr("Lade…", "Loading…")}</p></div>;

  const methods = loginMethods(user);
  const hasGoogle = methods.some(m => m.id === "google");
  const hasPassword = methods.some(m => m.id === "email" || m.id === "phone");
  const phoneAcc = isPhoneAccount(user);

  return (
    <div className="page profile-page">
      <div className="page-head"><h1>{tr("Profil", "Profile")}</h1></div>
      <div className="profile-grid">
        <Section title={tr("Konto", "Account")}>
          <div className="profile-id">
            <div className="profile-avatar">
              <AvatarImage uid={user.uid} photoURL={user.photoURL}>{(user.displayName ?? "?")[0]}</AvatarImage>
            </div>
            <div className="profile-id-text">
              <strong>{user.displayName || tr("Ohne Namen", "No name")}</strong>
              {!phoneAcc && user.email && <span className="muted">{user.email}</span>}
            </div>
          </div>
          <AvatarForm user={user} />
          <NameForm user={user} onDone={refresh} />
        </Section>

        <Section title={tr("Anmeldemethoden", "Sign-in methods")}>
          <ul className="method-list">
            {methods.map(m => (
              <li key={m.id + m.detail}>
                <span className="method-ico">{m.id === "google" ? <GoogleIcon /> : m.id === "phone" ? "📱" : "✉"}</span>
                <span className="method-text"><strong>{m.label}</strong><span className="muted">{m.detail}</span></span>
                {methods.length > 1 && m.id === "google" && (
                  <UnlinkButton user={user} providerId="google.com" onDone={refresh} />
                )}
              </li>
            ))}
          </ul>
          {!hasGoogle && <LinkGoogle user={user} onDone={refresh} />}
          {!hasPassword && <AddPassword user={user} onDone={refresh} />}
          {hasPassword && !phoneAcc && user.email && !user.emailVerified && <VerifyEmail user={user} />}
        </Section>

        {phoneAcc && (
          <Section title={tr("Wiederherstellung", "Account recovery")}>
            <p className="login-note">
              {tr("Telefon-Konten haben keinen SMS-Reset.", "Phone accounts do not support password resets by text.")} {hasGoogle
                ? tr("Dein Google-Konto ist verknüpft: Falls du dein Passwort vergisst, melde dich mit Google an und lege hier ein neues fest.", "Your Google account is linked. If you forget your password, sign in with Google and set a new one here.")
                : tr("Verknüpfe oben dein Google-Konto – dann kommst du auch ohne Passwort wieder hinein.", "Link your Google account above so you can sign in even if you forget your password.")}
            </p>
            <SwitchToEmail user={user} />
          </Section>
        )}

        {hasPassword && (
          <Section title={tr("Passwort ändern", "Change password")}>
            <PasswordForm user={user} />
          </Section>
        )}

        <Section title={tr("Mein Feedback", "My feedback")}>
          <p className="muted">{tr("Deine Fehlermeldungen und Wünsche mit ihrem Status.", "Check the status of your bug reports and feature requests.")}</p>
          <div className="row">
            <Link className="btn" to={isFeedbackAdmin(user.uid) ? "/feedback?mine=1" : "/feedback"}>{tr("Mein Feedback", "My feedback")}</Link>
            {isFeedbackAdmin(user.uid) && <Link className="btn primary" to="/feedback">{tr("Feedback-Eingang", "Feedback inbox")}</Link>}
          </div>
        </Section>

        <Section title={tr("Abmelden", "Sign out")}>
          <button className="danger" onClick={async () => { await logout(); nav("/characters"); }}>{tr("Abmelden", "Sign out")}</button>
        </Section>

        <Section title={tr("Konto löschen", "Delete account")}>
          <AccountDelete user={user} onDeleting={() => { deleting.current = true; }} onDeleted={() => setDeleted(true)} />
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="card stack profile-section"><h2>{title}</h2>{children}</section>;
}

function Feedback({ msg }: { msg: Msg }) {
  if (!msg) return null;
  return <p className={msg.ok ? "login-info" : "login-err"} role={msg.ok ? "status" : "alert"}>{msg.text()}</p>;
}

/** Own profile picture: compressed to a 256 px WebP and stored in Firestore (src/lib/images.ts). */
function AvatarForm({ user }: { user: User }) {
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const [hasOwn, setHasOwn] = useState(false);
  useEffect(() => onSnapshot(doc(db, "users", user.uid, "profile", "main"),
    (d) => setHasOwn(!!d.data()?.avatarRev), () => setHasOwn(false)), [user.uid]);
  const act = async (fn: () => Promise<void>, ok: () => string) => {
    setBusy(true); setMsg(null);
    try { await fn(); setMsg({ ok: true, text: ok }); }
    catch (err) { setMsg({ ok: false, text: () => err instanceof Error && !("code" in err) ? err.message : tr("Profilbild konnte nicht geändert werden.", "Could not update your profile picture.") }); }
    finally { setBusy(false); }
  };
  return (
    <div className="stack">
      <div className="row profile-avatar-actions">
        <label className={`btn${busy ? " disabled" : ""}`}>
          {hasOwn ? tr("Profilbild ändern", "Change profile picture") : tr("Profilbild hochladen", "Upload profile picture")}
          <input type="file" accept="image/*" className="profile-file" disabled={busy}
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void act(() => saveAvatar(user.uid, f), () => tr("Profilbild gespeichert.", "Profile picture saved.")); }} />
        </label>
        {hasOwn && <button type="button" className="ghost" disabled={busy} onClick={() => act(() => removeAvatar(user.uid), () => tr("Profilbild entfernt.", "Profile picture removed."))}>{tr("Entfernen", "Remove")}</button>}
      </div>
      <Feedback msg={msg} />
    </div>
  );
}

function NameForm({ user, onDone }: { user: User; onDone: () => void }) {
  const [name, setName] = useState(user.displayName ?? "");
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      await updateProfile(user, { displayName: name.trim() || null });
      setMsg({ ok: true, text: () => tr("Name gespeichert.", "Name saved.") });
      onDone();
    } catch (err) { setMsg({ ok: false, text: () => authError(err) }); } finally { setBusy(false); }
  };
  return (
    <form className="stack login-form" onSubmit={save}>
      <label>{tr("Anzeigename", "Display name")}<input value={name} onChange={e => setName(e.target.value)} maxLength={40} autoComplete="nickname" /></label>
      <Feedback msg={msg} />
      <button type="submit" disabled={busy || name.trim() === (user.displayName ?? "")}>{tr("Speichern", "Save")}</button>
    </form>
  );
}

function LinkGoogle({ user, onDone }: { user: User; onDone: () => void }) {
  const [msg, setMsg] = useState<Msg>(null);
  const go = async () => {
    setMsg(null);
    try {
      await linkWithPopup(user, new GoogleAuthProvider());
      setMsg({ ok: true, text: () => tr("Google wurde verknüpft.", "Google account linked.") });
      onDone();
    } catch (err) { setMsg({ ok: false, text: () => authError(err) }); }
  };
  return (
    <div className="stack">
      <button type="button" className="google-btn" onClick={go}><GoogleIcon /> {tr("Google verknüpfen", "Link Google")}</button>
      <Feedback msg={msg} />
    </div>
  );
}

function UnlinkButton({ user, providerId, onDone }: { user: User; providerId: string; onDone: () => void }) {
  const ask = useConfirm([user.uid, providerId, user.providerData]);
  const [unlinkError, setUnlinkError] = useState("");
  const go = async () => {
    if (!await ask(tr("Methode entfernen", "Remove sign-in method"), tr("Diese Anmeldemethode wirklich entfernen?", "Remove this sign-in method?"), true)) return;
    try { await unlink(user, providerId); onDone(); } catch (err) { setUnlinkError(authError(err)); }
  };
  return <><button type="button" className="ghost method-remove" onClick={go}>{tr("Entfernen", "Remove")}</button>{unlinkError && <span role="alert">{unlinkError}</span>}</>;
}

/** Add an email+password or phone+password login to a Google-only account. */
function AddPassword({ user, onDone }: { user: User; onDone: () => void }) {
  const [method, setMethod] = useState<"email" | "phone">("email");
  const [ident, setIdent] = useState(user.email ?? "");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    let email = ident.trim();
    let phone: string | null = null;
    if (method === "phone") {
      phone = normalizePhone(ident);
      if (!phone) return setMsg({ ok: false, text: () => tr("Bitte eine gültige Telefonnummer eingeben.", "Enter a valid phone number.") });
      email = phoneToEmail(phone);
    } else if (!/^\S+@\S+\.\S+$/.test(email)) return setMsg({ ok: false, text: () => tr("Bitte eine gültige E-Mail-Adresse eingeben.", "Enter a valid email address.") });
    if (pw.length < MIN_PASSWORD) return setMsg({ ok: false, text: () => tr(`Das Passwort braucht mindestens ${MIN_PASSWORD} Zeichen.`, `Your password must be at least ${MIN_PASSWORD} characters long.`) });
    if (pw !== pw2) return setMsg({ ok: false, text: () => tr("Die Passwörter stimmen nicht überein.", "Passwords do not match.") });
    setBusy(true);
    try {
      const cred = await linkWithCredential(user, EmailAuthProvider.credential(email, pw));
      if (phone) {
        await setDoc(doc(db, "users", user.uid, "profile", "main"), { phone, updatedAt: serverTimestamp() }, { merge: true }).catch(() => {});
      } else if (!cred.user.emailVerified) {
        await sendEmailVerification(cred.user).catch(() => {});
      }
      setMsg({ ok: true, text: () => phone ? tr("Telefon-Login hinzugefügt.", "Phone sign-in added.") : tr("E-Mail-Login hinzugefügt.", "Email sign-in added.") });
      setPw(""); setPw2("");
      onDone();
    } catch (err) { setMsg({ ok: false, text: () => authError(err, method) }); } finally { setBusy(false); }
  };

  return (
    <form className="stack login-form add-pw" onSubmit={submit} noValidate>
      <h3>{tr("Passwort-Login hinzufügen", "Add password sign-in")}</h3>
      <div className="login-methods" role="tablist">
        <button type="button" role="tab" aria-selected={method === "email"} className={method === "email" ? "on" : ""} onClick={() => { setMethod("email"); setIdent(user.email ?? ""); }}>{tr("E-Mail", "Email")}</button>
        <button type="button" role="tab" aria-selected={method === "phone"} className={method === "phone" ? "on" : ""} onClick={() => { setMethod("phone"); setIdent(""); }}>{tr("Telefon", "Phone")}</button>
      </div>
      <label>{method === "email" ? tr("E-Mail-Adresse", "Email address") : tr("Telefonnummer", "Phone number")}
        <input type={method === "email" ? "email" : "tel"} value={ident} onChange={e => setIdent(e.target.value)}
          autoComplete={method === "email" ? "email" : "tel"} placeholder={method === "email" ? tr("name@beispiel.at", "name@example.com") : "0664 1234567"} />
      </label>
      <label>{tr("Passwort", "Password")}<input type="password" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} /></label>
      <label>{tr("Passwort bestätigen", "Confirm password")}<input type="password" autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} />
        <span className="hint">{tr(`Mindestens ${MIN_PASSWORD} Zeichen. Pro Konto ist ein Passwort-Login möglich (E-Mail oder Telefon).`, `At least ${MIN_PASSWORD} characters. Each account can have one password sign-in method (email or phone).`)}</span>
      </label>
      <Feedback msg={msg} />
      <button type="submit" className="primary" disabled={busy}>{tr("Hinzufügen", "Add")}</button>
    </form>
  );
}

function VerifyEmail({ user }: { user: User }) {
  const [msg, setMsg] = useState<Msg>(null);
  const send = async () => {
    try { await sendEmailVerification(user); setMsg({ ok: true, text: () => tr("Bestätigungs-E-Mail gesendet.", "Verification email sent.") }); }
    catch (err) { setMsg({ ok: false, text: () => authError(err) }); }
  };
  return (
    <div className="stack">
      <p className="login-note">{tr("Deine E-Mail-Adresse ist noch nicht bestätigt.", "Your email address is not verified yet.")}</p>
      <button type="button" onClick={send}>{tr("Bestätigungs-E-Mail erneut senden", "Resend verification email")}</button>
      <Feedback msg={msg} />
    </div>
  );
}

/** Phone accounts: move the password login onto a real email so password reset by mail works. */
function SwitchToEmail({ user }: { user: User }) {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim()) || isPhoneEmail(email)) return setMsg({ ok: false, text: () => tr("Bitte eine gültige E-Mail-Adresse eingeben.", "Enter a valid email address.") });
    setBusy(true);
    try {
      await verifyBeforeUpdateEmail(user, email.trim());
      setMsg({ ok: true, text: () => tr("Wir haben dir einen Bestätigungslink geschickt. Nach dem Klick meldest du dich mit dieser E-Mail und deinem Passwort an.", "We sent you a verification link. After you click it, sign in with this email address and your password.") });
    } catch (err) { setMsg({ ok: false, text: () => authError(err) }); } finally { setBusy(false); }
  };
  return (
    <form className="stack login-form" onSubmit={submit} noValidate>
      <h3>{tr("Wiederherstellungs-E-Mail hinzufügen", "Add a recovery email")}</h3>
      <p className="muted small">
        {tr("Stellt deinen Passwort-Login auf eine echte E-Mail-Adresse um – dann kannst du dein Passwort per Mail zurücksetzen. Danach meldest du dich mit der E-Mail statt der Telefonnummer an.", "Switch to signing in with your email address instead of your phone number. You can then reset your password by email.")}
      </p>
      <label>{tr("E-Mail-Adresse", "Email address")}<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder={tr("name@beispiel.at", "name@example.com")} /></label>
      <Feedback msg={msg} />
      <button type="submit" disabled={busy}>{tr("Bestätigungslink senden", "Send verification link")}</button>
    </form>
  );
}

function PasswordForm({ user }: { user: User }) {
  const [cur, setCur] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (pw.length < MIN_PASSWORD) return setMsg({ ok: false, text: () => tr(`Das neue Passwort braucht mindestens ${MIN_PASSWORD} Zeichen.`, `Your new password must be at least ${MIN_PASSWORD} characters long.`) });
    if (pw !== pw2) return setMsg({ ok: false, text: () => tr("Die Passwörter stimmen nicht überein.", "Passwords do not match.") });
    setBusy(true);
    try {
      // Current password re-authenticates; after a fresh Google sign-in it may stay empty.
      if (cur && user.email) await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, cur));
      await updatePassword(user, pw);
      setCur(""); setPw(""); setPw2("");
      setMsg({ ok: true, text: () => tr("Passwort geändert.", "Password changed.") });
    } catch (err) { setMsg({ ok: false, text: () => authError(err) }); } finally { setBusy(false); }
  };
  return (
    <form className="stack login-form" onSubmit={submit} noValidate>
      <label>{tr("Aktuelles Passwort", "Current password")}<input type="password" autoComplete="current-password" value={cur} onChange={e => setCur(e.target.value)} />
        <span className="hint">{tr("Leer lassen, wenn du dich gerade mit Google angemeldet hast.", "Leave this blank if you just signed in with Google.")}</span>
      </label>
      <label>{tr("Neues Passwort", "New password")}<input type="password" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} /></label>
      <label>{tr("Neues Passwort bestätigen", "Confirm new password")}<input type="password" autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} /></label>
      <Feedback msg={msg} />
      <button type="submit" disabled={busy}>{tr("Passwort ändern", "Change password")}</button>
    </form>
  );
}
