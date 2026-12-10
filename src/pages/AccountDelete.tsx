// Profile › "Konto löschen": lists what goes, asks for a typed confirmation and a fresh sign-in, then deletes
// all data (src/lib/accountDeletion.ts) and finally the Firebase Auth user. Interrupted runs can be restarted.
import { useEffect, useState } from "react";
import {
  deleteUser, EmailAuthProvider, GoogleAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup, type User,
} from "firebase/auth";
import { authError, db, loginMethods } from "../lib/firebase";
import {
  deleteAccountData, PERSONAL_STORAGE_KEYS, summarizeAccount, type AccountSummary, type DmCampaignChoices,
} from "../lib/accountDeletion";

const CONFIRM_WORD = "LÖSCHEN";
const confirmed = (typed: string, user: User) => {
  const t = typed.trim().toLocaleUpperCase("de");
  return t === CONFIRM_WORD || t === "LOESCHEN" || (!!user.displayName && typed.trim() === user.displayName.trim());
};

export default function AccountDelete({ user, onDeleting, onDeleted }: { user: User; onDeleting: () => void; onDeleted: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <p className="muted small">
        Löscht dein Konto mit allen Charakteren, Porträts, Würfen, Karten und Meldungen endgültig. Kampagnen, die du
        leitest, löschst du mit oder übergibst sie an ein Mitglied.
      </p>
      <button className="danger" onClick={() => setOpen(true)}>Konto löschen …</button>
      {open && <DeleteDialog user={user} onClose={() => setOpen(false)} onDeleting={onDeleting} onDeleted={onDeleted} />}
    </>
  );
}

function DeleteDialog({ user, onClose, onDeleting, onDeleted }: {
  user: User; onClose: () => void; onDeleting: () => void; onDeleted: () => void;
}) {
  const [summary, setSummary] = useState<AccountSummary | null>(null);
  const [loadError, setLoadError] = useState("");
  const [typed, setTyped] = useState("");
  const [pw, setPw] = useState("");
  const [choices, setChoices] = useState<DmCampaignChoices>({});
  const [steps, setSteps] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const methods = loginMethods(user);
  const hasPassword = methods.some((m) => m.id === "email" || m.id === "phone");
  const hasGoogle = methods.some((m) => m.id === "google");

  useEffect(() => {
    summarizeAccount(db, user.uid).then(setSummary).catch((e: Error) => setLoadError(e.message));
  }, [user.uid]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !busy) onClose(); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const reauth = async () => {
    if (hasPassword && pw) return reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email ?? "", pw));
    if (hasGoogle) return reauthenticateWithPopup(user, new GoogleAuthProvider());
    throw Object.assign(new Error("pw"), { code: "auth/missing-password" });
  };

  const run = async () => {
    setError("");
    setBusy(true);
    setSteps([]);
    try {
      // Sign-in first, so the last step (deleting the login) does not fail after the data is gone.
      await reauth();
    } catch (e) {
      setError(authError(e));
      setBusy(false);
      return;
    }
    try {
      await deleteAccountData(db, user.uid, (s) => setSteps((l) => [...l, s]), choices);
      setSteps((l) => [...l, "Anmeldung"]);
      onDeleting();
      await deleteUser(user);
      for (const k of PERSONAL_STORAGE_KEYS) { try { localStorage.removeItem(k); } catch { /* blocked */ } }
      try { sessionStorage.removeItem("tavern.rollContext"); } catch { /* blocked */ }
      onDeleted();
    } catch (e) {
      const code = (e as { code?: string }).code ?? "";
      setError(code.startsWith("auth/")
        ? `${authError(e)} Deine Daten sind bereits gelöscht – bestätige die Anmeldung und tippe erneut auf „Endgültig löschen“.`
        : `Das Löschen wurde unterbrochen (${(e as Error).message}). Tippe erneut auf „Endgültig löschen“ – es geht dort weiter.`);
    } finally {
      setBusy(false);
    }
  };

  const choicesDone = !!summary && summary.dmCampaigns.every((c) => !!choices[c.id]);
  const ready = confirmed(typed, user) && (!hasPassword || !!pw || hasGoogle) && choicesDone && !busy;

  return (
    <div className="acct-del-backdrop" onClick={() => !busy && onClose()}>
      <div className="acct-del" role="dialog" aria-modal="true" aria-labelledby="acct-del-title" onClick={(e) => e.stopPropagation()}>
        <div className="acct-del-head">
          <h2 id="acct-del-title">Konto endgültig löschen</h2>
          <button className="ghost acct-del-x" aria-label="Schließen" onClick={onClose} disabled={busy}>✕</button>
        </div>

        {loadError && <p className="login-err" role="alert">Übersicht konnte nicht geladen werden: {loadError}</p>}
        {!summary && !loadError && <p className="muted">Lade, was zu deinem Konto gehört …</p>}
        {summary && (
          <>
            <p>Das wird gelöscht und kann nicht wiederhergestellt werden:</p>
            <ul className="acct-del-list">
              <li><b>{summary.characters.length} Charakter{summary.characters.length === 1 ? "" : "e"}</b>
                {summary.characters.length > 0 && <span className="muted"> – {summary.characters.map((c) => c.name).join(", ")}</span>}
                <span className="muted"> · mit Porträts und Änderungsverlauf</span></li>
              <li>Profil, Profilbild, Inhaltspakete, eigene Karten und Kartenvorlagen</li>
              <li>Deine Würfe ohne Kampagne und deine Einträge im Würfelprotokoll der Kampagnen</li>
              <li>{summary.feedback} Feedback-Meldung{summary.feedback === 1 ? "" : "en"} mit Screenshots</li>
              <li>Deine Anmeldung ({methods.map((m) => m.label).join(", ")})</li>
            </ul>

            {summary.dmCampaigns.length > 0 && (
              <div className="acct-del-camps danger-box">
                <h3>Kampagnen, die du leitest – wähle für jede</h3>
                <ul className="acct-del-choices">{summary.dmCampaigns.map((c) => (
                  <li key={c.id}>
                    <label className="acct-del-field">
                      <span><b>{c.name}</b> <span className="muted">· {c.players} Spieler</span></span>
                      <select value={choices[c.id] ?? ""} disabled={busy} aria-label={`Was passiert mit „${c.name}“?`}
                        onChange={(e) => setChoices((m) => ({ ...m, [c.id]: e.target.value }))}>
                        <option value="" disabled>Bitte wählen …</option>
                        <option value="delete">Kampagne endgültig löschen</option>
                        {c.heirs.map((h) => <option key={h.uid} value={h.uid}>Leitung an {h.name} übergeben</option>)}
                      </select>
                    </label>
                  </li>
                ))}</ul>
                <p className="muted small">
                  Löschen entfernt alle Karten, Würfe, Notizen, DM-Notizen, Inventar und den Einladungslink; die Spieler
                  behalten ihre Charaktere. Bei einer Übergabe bleibt alles erhalten und das Mitglied wird Spielleitung –
                  deine Einträge in den Charakterbögen und deine Würfe werden entfernt.
                </p>
              </div>
            )}
            {summary.playerCampaigns.length > 0 && (
              <div className="acct-del-camps">
                <h3>Kampagnen, in denen du spielst – du verlässt sie</h3>
                <ul>{summary.playerCampaigns.map((c) => <li key={c.id}><b>{c.name}</b></li>)}</ul>
                <p className="muted small">Deine Charaktere, Würfe, Beitrittsanfragen und von dir hinzugefügte Karten werden dort entfernt.</p>
              </div>
            )}

            <label className="acct-del-field"><span>Tippe <b>{CONFIRM_WORD}</b> zur Bestätigung</span>
              <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="characters"
                disabled={busy} placeholder={CONFIRM_WORD} />
            </label>
            {hasPassword && (
              <label className="acct-del-field">Passwort
                <input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} disabled={busy} />
                {hasGoogle && <span className="hint">Oder leer lassen und mit Google bestätigen.</span>}
              </label>
            )}
            {!hasPassword && hasGoogle && <p className="muted small">Zum Schluss bestätigst du einmal mit Google.</p>}

            {steps.length > 0 && (
              <ol className="acct-del-steps" aria-live="polite">
                {steps.map((s, i) => <li key={i} className={i === steps.length - 1 && busy ? "now" : "done"}>{s}</li>)}
              </ol>
            )}
            {error && <p className="login-err" role="alert">{error}</p>}

            <div className="acct-del-actions">
              <button onClick={onClose} disabled={busy}>Abbrechen</button>
              <button className="danger" onClick={run} disabled={!ready}>{busy ? "Lösche …" : "Endgültig löschen"}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
