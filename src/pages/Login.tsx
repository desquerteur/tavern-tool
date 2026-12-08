import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  authError, login, loginEmail, loginPhone, MIN_PASSWORD, normalizePhone,
  registerEmail, registerPhone, resetPassword,
} from "../lib/firebase";
import { useUser } from "../lib/useUser";
import "./Login.css";

type Method = "email" | "phone";
type Mode = "login" | "register";

/** Only allow in-app redirect targets. */
function safeNext(raw: string | null) {
  return raw && raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/login") ? raw : "/characters";
}

export default function Login() {
  const user = useUser();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));

  const [method, setMethod] = useState<Method>("email");
  const [mode, setMode] = useState<Mode>("login");
  const [ident, setIdent] = useState("");
  const [name, setName] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");

  // Already signed in: go back where we came from. During a submit we wait until
  // registration has also set the display name / profile doc, then navigate ourselves.
  const pending = useRef(false);
  useEffect(() => { if (user && !pending.current) nav(next, { replace: true }); }, [user, next, nav]);
  const run = async (fn: () => Promise<unknown>, ctx: Method = "email") => {
    setErr(""); setInfo(""); setBusy(true); pending.current = true;
    try { await fn(); nav(next, { replace: true }); }
    catch (e) { setErr(authError(e, ctx)); }
    finally { pending.current = false; setBusy(false); }
  };

  const reset = () => { setErr(""); setInfo(""); setPw(""); setPw2(""); };
  const pick = (m: Method) => { setMethod(m); setIdent(""); reset(); };

  const google = () => run(login);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr(""); setInfo("");
    let phone: string | null = null;
    if (method === "phone") {
      phone = normalizePhone(ident);
      if (!phone) return setErr("Bitte eine gültige Telefonnummer eingeben, z. B. 0664 1234567 oder +43 664 1234567.");
    } else if (!/^\S+@\S+\.\S+$/.test(ident.trim())) {
      return setErr("Bitte eine gültige E-Mail-Adresse eingeben.");
    }
    if (pw.length < MIN_PASSWORD) return setErr(`Das Passwort braucht mindestens ${MIN_PASSWORD} Zeichen.`);
    if (mode === "register" && pw !== pw2) return setErr("Die Passwörter stimmen nicht überein.");
    await run(() =>
      method === "email"
        ? (mode === "register" ? registerEmail(ident, pw, name) : loginEmail(ident, pw))
        : (mode === "register" ? registerPhone(phone!, pw, name) : loginPhone(phone!, pw)),
      method);
  };

  const forgot = async () => {
    setErr(""); setInfo("");
    if (!/^\S+@\S+\.\S+$/.test(ident.trim())) return setErr("Gib oben deine E-Mail-Adresse ein, dann schicken wir dir einen Link.");
    setBusy(true);
    try {
      await resetPassword(ident);
      setInfo("Falls ein Konto existiert, haben wir dir einen Link zum Zurücksetzen geschickt. Schau auch im Spam-Ordner nach.");
    } catch (e) { setErr(authError(e)); } finally { setBusy(false); }
  };

  return (
    <div className="page login-page">
      <div className="card login-card">
        <h1>{mode === "login" ? "Anmelden" : "Konto erstellen"}</h1>
        <p className="muted login-sub">Speichere Charaktere und Kampagnen in deinem Konto und spiele auf allen Geräten.</p>

        <button type="button" className="google-btn" onClick={google} disabled={busy}>
          <GoogleIcon /> Mit Google anmelden
        </button>

        <div className="login-or"><span>oder</span></div>

        <div className="login-methods" role="tablist">
          <button type="button" role="tab" aria-selected={method === "email"} className={method === "email" ? "on" : ""} onClick={() => pick("email")}>E-Mail</button>
          <button type="button" role="tab" aria-selected={method === "phone"} className={method === "phone" ? "on" : ""} onClick={() => pick("phone")}>Telefon</button>
        </div>

        <form className="stack login-form" onSubmit={submit} noValidate>
          <label>
            {method === "email" ? "E-Mail-Adresse" : "Telefonnummer"}
            {method === "email"
              ? <input type="email" autoComplete="email" inputMode="email" value={ident} onChange={e => setIdent(e.target.value)} placeholder="name@beispiel.at" />
              : <input type="tel" autoComplete="tel" inputMode="tel" value={ident} onChange={e => setIdent(e.target.value)} placeholder="0664 1234567" />}
          </label>
          {mode === "register" && (
            <label>
              <span>Anzeigename <span className="opt">(optional)</span></span>
              <input autoComplete="nickname" value={name} onChange={e => setName(e.target.value)} placeholder="z. B. Thorin" maxLength={40} />
            </label>
          )}
          <label>
            Passwort
            <div className="pw-wrap">
              <input type={showPw ? "text" : "password"} autoComplete={mode === "register" ? "new-password" : "current-password"}
                value={pw} onChange={e => setPw(e.target.value)} minLength={MIN_PASSWORD} />
              <button type="button" className="ghost pw-toggle" onClick={() => setShowPw(s => !s)} aria-label={showPw ? "Passwort verbergen" : "Passwort anzeigen"}>
                {showPw ? "Verbergen" : "Zeigen"}
              </button>
            </div>
          </label>
          {mode === "register" && (
            <label>
              Passwort bestätigen
              <input type={showPw ? "text" : "password"} autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} />
              <span className="hint">Mindestens {MIN_PASSWORD} Zeichen.</span>
            </label>
          )}

          {method === "phone" && (
            <p className="login-note">
              Ohne SMS: Die Nummer dient nur als Benutzername. Ein vergessenes Passwort kann nicht per SMS zurückgesetzt werden –
              verknüpfe nach der Registrierung im Profil dein Google-Konto zur Wiederherstellung.
            </p>
          )}

          {err && <p className="login-err" role="alert">{err}</p>}
          {info && <p className="login-info" role="status">{info}</p>}

          <button type="submit" className="primary" disabled={busy}>
            {busy ? "Bitte warten…" : mode === "login" ? "Anmelden" : "Registrieren"}
          </button>

          {mode === "login" && method === "email" && (
            <button type="button" className="link-btn" onClick={forgot} disabled={busy}>Passwort vergessen?</button>
          )}
        </form>

        <p className="login-switch">
          {mode === "login" ? "Noch kein Konto?" : "Schon registriert?"}{" "}
          <button type="button" className="link-btn" onClick={() => { setMode(mode === "login" ? "register" : "login"); reset(); }}>
            {mode === "login" ? "Registrieren" : "Anmelden"}
          </button>
        </p>
        <p className="muted login-fine">
          Ohne Konto kannst du Regeln, Würfel und Karten trotzdem nutzen. <Link to="/rules">Zu den Regeln</Link>
        </p>
      </div>
    </div>
  );
}

export function GoogleIcon() {
  return (
    <svg className="g-icon" viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
