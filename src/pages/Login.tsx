import { tr } from "../i18n/locale";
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
type LoginNotice = "phone" | "email" | "password" | "mismatch" | "resetEmail" | "resetSent"
  | { code: string; method: Method };

function authNotice(error: unknown, method: Method): LoginNotice {
  const code = (error as { code?: unknown } | null)?.code;
  return { code: typeof code === "string" ? code : "", method };
}

function noticeText(notice: LoginNotice) {
  switch (notice) {
    case "phone": return tr("Bitte eine gültige Telefonnummer eingeben, z. B. 0664 1234567 oder +43 664 1234567.", "Enter a valid phone number, e.g. 0664 1234567 or +43 664 1234567.");
    case "email": return tr("Bitte eine gültige E-Mail-Adresse eingeben.", "Enter a valid email address.");
    case "password": return tr(`Das Passwort braucht mindestens ${MIN_PASSWORD} Zeichen.`, `Use at least ${MIN_PASSWORD} characters for your password.`);
    case "mismatch": return tr("Die Passwörter stimmen nicht überein.", "The passwords do not match.");
    case "resetEmail": return tr("Gib oben deine E-Mail-Adresse ein, dann schicken wir dir einen Link.", "Enter your email address above to get a reset link.");
    case "resetSent": return tr("Falls ein Konto existiert, haben wir dir einen Link zum Zurücksetzen geschickt. Schau auch im Spam-Ordner nach.", "If an account exists, we sent a password reset link. Check your spam folder too.");
    default: return authError(notice, notice.method);
  }
}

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
  const [notice, setNotice] = useState<LoginNotice>();

  // Already signed in: go back where we came from. During a submit we wait until
  // registration has also set the display name / profile doc, then navigate ourselves.
  const pending = useRef(false);
  useEffect(() => { if (user && !pending.current) nav(next, { replace: true }); }, [user, next, nav]);
  const run = async (fn: () => Promise<unknown>, ctx: Method = "email") => {
    setNotice(undefined); setBusy(true); pending.current = true;
    try { await fn(); nav(next, { replace: true }); }
    catch (e) { setNotice(authNotice(e, ctx)); }
    finally { pending.current = false; setBusy(false); }
  };

  const reset = () => { setNotice(undefined); setPw(""); setPw2(""); };
  const pick = (m: Method) => { setMethod(m); setIdent(""); reset(); };

  const google = () => run(login);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    let phone: string | null = null;
    if (method === "phone") {
      phone = normalizePhone(ident);
      if (!phone) return setNotice("phone");
    } else if (!/^\S+@\S+\.\S+$/.test(ident.trim())) {
      return setNotice("email");
    }
    if (pw.length < MIN_PASSWORD) return setNotice("password");
    if (mode === "register" && pw !== pw2) return setNotice("mismatch");
    await run(() =>
      method === "email"
        ? (mode === "register" ? registerEmail(ident, pw, name) : loginEmail(ident, pw))
        : (mode === "register" ? registerPhone(phone!, pw, name) : loginPhone(phone!, pw)),
      method);
  };

  const forgot = async () => {
    if (!/^\S+@\S+\.\S+$/.test(ident.trim())) return setNotice("resetEmail");
    setNotice(undefined);
    setBusy(true);
    try {
      await resetPassword(ident);
      setNotice("resetSent");
    } catch (e) { setNotice(authNotice(e, "email")); } finally { setBusy(false); }
  };

  return (
    <div className="page login-page">
      <div className="card login-card">
        <h1>{mode === "login" ? tr("Anmelden", "Sign in") : tr("Konto erstellen", "Create account")}</h1>
        <p className="muted login-sub">{tr("Speichere Charaktere und Kampagnen in deinem Konto und spiele auf allen Geräten.", "Save characters and campaigns to your account and play on any device.")}</p>

        <button type="button" className="google-btn" onClick={google} disabled={busy}>
          <GoogleIcon /> {tr("Mit Google anmelden", "Sign in with Google")}
        </button>

        <div className="login-or"><span>{tr("oder", "or")}</span></div>

        <div className="login-methods" role="tablist">
          <button type="button" role="tab" aria-selected={method === "email"} className={method === "email" ? "on" : ""} onClick={() => pick("email")}>{tr("E-Mail", "Email")}</button>
          <button type="button" role="tab" aria-selected={method === "phone"} className={method === "phone" ? "on" : ""} onClick={() => pick("phone")}>{tr("Telefon", "Phone")}</button>
        </div>

        <form className="stack login-form" onSubmit={submit} noValidate>
          <label>
            {method === "email" ? tr("E-Mail-Adresse", "Email address") : tr("Telefonnummer", "Phone number")}
            {method === "email"
              ? <input type="email" autoComplete="email" inputMode="email" value={ident} onChange={e => setIdent(e.target.value)} placeholder={tr("name@beispiel.at", "name@example.com")} />
              : <input type="tel" autoComplete="tel" inputMode="tel" value={ident} onChange={e => setIdent(e.target.value)} placeholder="0664 1234567" />}
          </label>
          {mode === "register" && (
            <label>
              <span>{tr("Anzeigename", "Display name")} <span className="opt">(optional)</span></span>
              <input autoComplete="nickname" value={name} onChange={e => setName(e.target.value)} placeholder={tr("z. B. Thorin", "e.g. Thorin")} maxLength={40} />
            </label>
          )}
          <label>
            {tr("Passwort", "Password")}
            <div className="pw-wrap">
              <input type={showPw ? "text" : "password"} autoComplete={mode === "register" ? "new-password" : "current-password"}
                value={pw} onChange={e => setPw(e.target.value)} minLength={MIN_PASSWORD} />
              <button type="button" className="ghost pw-toggle" onClick={() => setShowPw(s => !s)} aria-label={showPw ? tr("Passwort verbergen", "Hide password") : tr("Passwort anzeigen", "Show password")}>
                {showPw ? tr("Verbergen", "Hide") : tr("Zeigen", "Show")}
              </button>
            </div>
          </label>
          {mode === "register" && (
            <label>
              {tr("Passwort bestätigen", "Confirm password")}
              <input type={showPw ? "text" : "password"} autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} />
              <span className="hint">{tr("Mindestens", "At least")} {MIN_PASSWORD} {tr("Zeichen.", "characters.")}</span>
            </label>
          )}

          {method === "phone" && (
            <p className="login-note">
              {tr("Ohne SMS: Die Nummer dient nur als Benutzername. Ein vergessenes Passwort kann nicht per SMS zurückgesetzt werden – verknüpfe nach der Registrierung im Profil dein Google-Konto zur Wiederherstellung.", "No SMS: your phone number is only a username. You cannot reset your password by text. After registration, link Google in your profile for account recovery.")}
            </p>
          )}

          {notice === "resetSent"
            ? <p className="login-info" role="status">{noticeText(notice)}</p>
            : notice && <p className="login-err" role="alert">{noticeText(notice)}</p>}

          <button type="submit" className="primary" disabled={busy}>
            {busy ? tr("Bitte warten…", "Please wait…") : mode === "login" ? tr("Anmelden", "Sign in") : tr("Registrieren", "Register")}
          </button>

          {mode === "login" && method === "email" && (
            <button type="button" className="link-btn" onClick={forgot} disabled={busy}>{tr("Passwort vergessen?", "Forgot password?")}</button>
          )}
        </form>

        <p className="login-switch">
          {mode === "login" ? tr("Noch kein Konto?", "New here?") : tr("Schon registriert?", "Already registered?")}{" "}
          <button type="button" className="link-btn" onClick={() => { setMode(mode === "login" ? "register" : "login"); reset(); }}>
            {mode === "login" ? tr("Registrieren", "Register") : tr("Anmelden", "Sign in")}
          </button>
        </p>
        <p className="muted login-fine">
          {tr("Ohne Konto kannst du Regeln, Würfel und Karten trotzdem nutzen.", "You can use the rules, dice and maps without an account.")} <Link to="/rules">{tr("Zu den Regeln", "Browse rules")}</Link>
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
