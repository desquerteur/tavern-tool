import { useConfirm } from "../components/useConfirm";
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

type Msg = { ok: boolean; text: string } | null;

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
          <h2>Konto gelöscht</h2>
          <p className="login-info" role="status">Dein Konto und alle zugehörigen Daten wurden gelöscht.</p>
          <Link className="btn" to="/characters">Zur Startseite</Link>
        </section>
      </div>
    );
  }
  if (!user) return <div className="page"><p className="muted">Lade…</p></div>;

  const methods = loginMethods(user);
  const hasGoogle = methods.some(m => m.id === "google");
  const hasPassword = methods.some(m => m.id === "email" || m.id === "phone");
  const phoneAcc = isPhoneAccount(user);

  return (
    <div className="page profile-page">
      <div className="page-head"><h1>Profil</h1></div>
      <div className="profile-grid">
        <Section title="Konto">
          <div className="profile-id">
            <div className="profile-avatar">
              <AvatarImage uid={user.uid} photoURL={user.photoURL}>{(user.displayName ?? "?")[0]}</AvatarImage>
            </div>
            <div className="profile-id-text">
              <strong>{user.displayName || "Ohne Namen"}</strong>
              {!phoneAcc && user.email && <span className="muted">{user.email}</span>}
            </div>
          </div>
          <AvatarForm user={user} />
          <NameForm user={user} onDone={refresh} />
        </Section>

        <Section title="Anmeldemethoden">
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
          <Section title="Wiederherstellung">
            <p className="login-note">
              Telefon-Konten haben keinen SMS-Reset. {hasGoogle
                ? "Dein Google-Konto ist verknüpft: Falls du dein Passwort vergisst, melde dich mit Google an und lege hier ein neues fest."
                : "Verknüpfe oben dein Google-Konto – dann kommst du auch ohne Passwort wieder hinein."}
            </p>
            <SwitchToEmail user={user} />
          </Section>
        )}

        {hasPassword && (
          <Section title="Passwort ändern">
            <PasswordForm user={user} />
          </Section>
        )}

        <Section title="Mein Feedback">
          <p className="muted">Deine Fehlermeldungen und Wünsche mit ihrem Status.</p>
          <div className="row">
            <Link className="btn" to={isFeedbackAdmin(user.uid) ? "/feedback?mine=1" : "/feedback"}>Mein Feedback</Link>
            {isFeedbackAdmin(user.uid) && <Link className="btn primary" to="/feedback">Feedback-Eingang</Link>}
          </div>
        </Section>

        <Section title="Abmelden">
          <button className="danger" onClick={async () => { await logout(); nav("/characters"); }}>Abmelden</button>
        </Section>

        <Section title="Konto löschen">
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
  return <p className={msg.ok ? "login-info" : "login-err"} role={msg.ok ? "status" : "alert"}>{msg.text}</p>;
}

/** Own profile picture: compressed to a 256 px WebP and stored in Firestore (src/lib/images.ts). */
function AvatarForm({ user }: { user: User }) {
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const [hasOwn, setHasOwn] = useState(false);
  useEffect(() => onSnapshot(doc(db, "users", user.uid, "profile", "main"),
    (d) => setHasOwn(!!d.data()?.avatarRev), () => setHasOwn(false)), [user.uid]);
  const act = async (fn: () => Promise<void>, ok: string) => {
    setBusy(true); setMsg(null);
    try { await fn(); setMsg({ ok: true, text: ok }); }
    catch (err) { setMsg({ ok: false, text: (err as Error).message || "Das hat nicht geklappt." }); }
    finally { setBusy(false); }
  };
  return (
    <div className="stack">
      <div className="row profile-avatar-actions">
        <label className={`btn${busy ? " disabled" : ""}`}>
          {hasOwn ? "Profilbild ändern" : "Profilbild hochladen"}
          <input type="file" accept="image/*" className="profile-file" disabled={busy}
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void act(() => saveAvatar(user.uid, f), "Profilbild gespeichert."); }} />
        </label>
        {hasOwn && <button type="button" className="ghost" disabled={busy} onClick={() => act(() => removeAvatar(user.uid), "Profilbild entfernt.")}>Entfernen</button>}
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
      setMsg({ ok: true, text: "Name gespeichert." });
      onDone();
    } catch (err) { setMsg({ ok: false, text: authError(err) }); } finally { setBusy(false); }
  };
  return (
    <form className="stack login-form" onSubmit={save}>
      <label>Anzeigename<input value={name} onChange={e => setName(e.target.value)} maxLength={40} autoComplete="nickname" /></label>
      <Feedback msg={msg} />
      <button type="submit" disabled={busy || name.trim() === (user.displayName ?? "")}>Speichern</button>
    </form>
  );
}

function LinkGoogle({ user, onDone }: { user: User; onDone: () => void }) {
  const [msg, setMsg] = useState<Msg>(null);
  const go = async () => {
    setMsg(null);
    try {
      await linkWithPopup(user, new GoogleAuthProvider());
      setMsg({ ok: true, text: "Google wurde verknüpft." });
      onDone();
    } catch (err) { setMsg({ ok: false, text: authError(err) }); }
  };
  return (
    <div className="stack">
      <button type="button" className="google-btn" onClick={go}><GoogleIcon /> Google verknüpfen</button>
      <Feedback msg={msg} />
    </div>
  );
}

function UnlinkButton({ user, providerId, onDone }: { user: User; providerId: string; onDone: () => void }) {
  const ask = useConfirm([user.uid, providerId, user.providerData]);
  const [unlinkError, setUnlinkError] = useState("");
  const go = async () => {
    if (!await ask("Methode entfernen", "Diese Anmeldemethode wirklich entfernen?", true)) return;
    try { await unlink(user, providerId); onDone(); } catch (err) { setUnlinkError(authError(err)); }
  };
  return <><button type="button" className="ghost method-remove" onClick={go}>Entfernen</button>
    {unlinkError && <span role="alert">{unlinkError}</span>}</>;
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
      if (!phone) return setMsg({ ok: false, text: "Bitte eine gültige Telefonnummer eingeben." });
      email = phoneToEmail(phone);
    } else if (!/^\S+@\S+\.\S+$/.test(email)) return setMsg({ ok: false, text: "Bitte eine gültige E-Mail-Adresse eingeben." });
    if (pw.length < MIN_PASSWORD) return setMsg({ ok: false, text: `Das Passwort braucht mindestens ${MIN_PASSWORD} Zeichen.` });
    if (pw !== pw2) return setMsg({ ok: false, text: "Die Passwörter stimmen nicht überein." });
    setBusy(true);
    try {
      const cred = await linkWithCredential(user, EmailAuthProvider.credential(email, pw));
      if (phone) {
        await setDoc(doc(db, "users", user.uid, "profile", "main"), { phone, updatedAt: serverTimestamp() }, { merge: true }).catch(() => {});
      } else if (!cred.user.emailVerified) {
        await sendEmailVerification(cred.user).catch(() => {});
      }
      setMsg({ ok: true, text: phone ? "Telefon-Login hinzugefügt." : "E-Mail-Login hinzugefügt." });
      setPw(""); setPw2("");
      onDone();
    } catch (err) { setMsg({ ok: false, text: authError(err, method) }); } finally { setBusy(false); }
  };

  return (
    <form className="stack login-form add-pw" onSubmit={submit} noValidate>
      <h3>Passwort-Login hinzufügen</h3>
      <div className="login-methods" role="tablist">
        <button type="button" role="tab" aria-selected={method === "email"} className={method === "email" ? "on" : ""} onClick={() => { setMethod("email"); setIdent(user.email ?? ""); }}>E-Mail</button>
        <button type="button" role="tab" aria-selected={method === "phone"} className={method === "phone" ? "on" : ""} onClick={() => { setMethod("phone"); setIdent(""); }}>Telefon</button>
      </div>
      <label>{method === "email" ? "E-Mail-Adresse" : "Telefonnummer"}
        <input type={method === "email" ? "email" : "tel"} value={ident} onChange={e => setIdent(e.target.value)}
          autoComplete={method === "email" ? "email" : "tel"} placeholder={method === "email" ? "name@beispiel.at" : "0664 1234567"} />
      </label>
      <label>Passwort<input type="password" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} /></label>
      <label>Passwort bestätigen<input type="password" autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} />
        <span className="hint">Mindestens {MIN_PASSWORD} Zeichen. Pro Konto ist ein Passwort-Login möglich (E-Mail oder Telefon).</span>
      </label>
      <Feedback msg={msg} />
      <button type="submit" className="primary" disabled={busy}>Hinzufügen</button>
    </form>
  );
}

function VerifyEmail({ user }: { user: User }) {
  const [msg, setMsg] = useState<Msg>(null);
  const send = async () => {
    try { await sendEmailVerification(user); setMsg({ ok: true, text: "Bestätigungs-E-Mail gesendet." }); }
    catch (err) { setMsg({ ok: false, text: authError(err) }); }
  };
  return (
    <div className="stack">
      <p className="login-note">Deine E-Mail-Adresse ist noch nicht bestätigt.</p>
      <button type="button" onClick={send}>Bestätigungs-E-Mail erneut senden</button>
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
    if (!/^\S+@\S+\.\S+$/.test(email.trim()) || isPhoneEmail(email)) return setMsg({ ok: false, text: "Bitte eine gültige E-Mail-Adresse eingeben." });
    setBusy(true);
    try {
      await verifyBeforeUpdateEmail(user, email.trim());
      setMsg({ ok: true, text: "Wir haben dir einen Bestätigungslink geschickt. Nach dem Klick meldest du dich mit dieser E-Mail und deinem Passwort an." });
    } catch (err) { setMsg({ ok: false, text: authError(err) }); } finally { setBusy(false); }
  };
  return (
    <form className="stack login-form" onSubmit={submit} noValidate>
      <h3>Wiederherstellungs-E-Mail hinzufügen</h3>
      <p className="muted small">
        Stellt deinen Passwort-Login auf eine echte E-Mail-Adresse um – dann kannst du dein Passwort per Mail zurücksetzen.
        Danach meldest du dich mit der E-Mail statt der Telefonnummer an.
      </p>
      <label>E-Mail-Adresse<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@beispiel.at" /></label>
      <Feedback msg={msg} />
      <button type="submit" disabled={busy}>Bestätigungslink senden</button>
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
    if (pw.length < MIN_PASSWORD) return setMsg({ ok: false, text: `Das neue Passwort braucht mindestens ${MIN_PASSWORD} Zeichen.` });
    if (pw !== pw2) return setMsg({ ok: false, text: "Die Passwörter stimmen nicht überein." });
    setBusy(true);
    try {
      // Current password re-authenticates; after a fresh Google sign-in it may stay empty.
      if (cur && user.email) await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, cur));
      await updatePassword(user, pw);
      setCur(""); setPw(""); setPw2("");
      setMsg({ ok: true, text: "Passwort geändert." });
    } catch (err) { setMsg({ ok: false, text: authError(err) }); } finally { setBusy(false); }
  };
  return (
    <form className="stack login-form" onSubmit={submit} noValidate>
      <label>Aktuelles Passwort<input type="password" autoComplete="current-password" value={cur} onChange={e => setCur(e.target.value)} />
        <span className="hint">Leer lassen, wenn du dich gerade mit Google angemeldet hast.</span>
      </label>
      <label>Neues Passwort<input type="password" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} /></label>
      <label>Neues Passwort bestätigen<input type="password" autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} /></label>
      <Feedback msg={msg} />
      <button type="submit" disabled={busy}>Passwort ändern</button>
    </form>
  );
}
