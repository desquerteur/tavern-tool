// Profile › "Konto löschen": lists what goes, asks for a typed confirmation and a fresh sign-in, then deletes
// all data (src/lib/accountDeletion.ts) and finally the Firebase Auth user. Interrupted runs can be restarted.
import { formatLocale, tr } from "../i18n/locale";
import { useEffect, useState } from "react";
import {
  deleteUser, EmailAuthProvider, GoogleAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup, type User,
} from "firebase/auth";
import { authError, db, loginMethods } from "../lib/firebase";
import {
  deleteAccountData, PERSONAL_STORAGE_KEYS, summarizeAccount, type AccountSummary, type DmCampaignChoices,
} from "../lib/accountDeletion";

const confirmWord = () => tr("LÖSCHEN", "DELETE");
const confirmed = (typed: string, user: User) => {
  const t = typed.trim().toLocaleUpperCase("de");
  return t === confirmWord() || t === "LOESCHEN" || (!!user.displayName && typed.trim() === user.displayName.trim());
};

export default function AccountDelete({ user, onDeleting, onDeleted }: { user: User; onDeleting: () => void; onDeleted: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <p className="muted small">
        {tr("Löscht dein Konto mit allen Charakteren, Porträts, Würfen, Karten und Meldungen endgültig. Kampagnen, die du leitest, löschst du mit oder übergibst sie an ein Mitglied.", "Permanently deletes your account, characters, portraits, rolls, maps and reports. For campaigns you run, choose whether to delete them or transfer them to a member.")}
      </p>
      <button className="danger" onClick={() => setOpen(true)}>{tr("Konto löschen …", "Delete account…")}</button>
      {open && <DeleteDialog user={user} onClose={() => setOpen(false)} onDeleting={onDeleting} onDeleted={onDeleted} />}
    </>
  );
}

function DeleteDialog({ user, onClose, onDeleting, onDeleted }: {
  user: User; onClose: () => void; onDeleting: () => void; onDeleted: () => void;
}) {
  const [summary, setSummary] = useState<AccountSummary | null>(null);
  const [loadError, setLoadError] = useState(false);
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
    summarizeAccount(db, user.uid).then(setSummary).catch(() => setLoadError(true));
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
      setSteps((l) => [...l, tr("Anmeldung", "Sign-in")]);
      onDeleting();
      await deleteUser(user);
      for (const k of PERSONAL_STORAGE_KEYS) { try { localStorage.removeItem(k); } catch { /* blocked */ } }
      try { sessionStorage.removeItem("tavern.rollContext"); } catch { /* blocked */ }
      onDeleted();
    } catch (e) {
      const code = (e as { code?: string }).code ?? "";
      setError(code.startsWith("auth/")
        ? `${authError(e)} ${tr("Deine Daten sind bereits gelöscht – bestätige die Anmeldung und tippe erneut auf „Endgültig löschen“.", "Your data has already been deleted. Confirm your sign-in and select “Delete permanently” again.")}`
        : tr(`Das Löschen wurde unterbrochen (${code || (e as Error).message}). Tippe erneut auf „Endgültig löschen“ – es geht dort weiter.`, `Deletion was interrupted (${code || (e as Error).message}). Select “Delete permanently” again to resume.`));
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
          <h2 id="acct-del-title">{tr("Konto endgültig löschen", "Permanently delete account")}</h2>
          <button className="ghost acct-del-x" aria-label={tr("Schließen", "Close")} onClick={onClose} disabled={busy}>✕</button>
        </div>

        {loadError && <p className="login-err" role="alert">{tr("Übersicht konnte nicht geladen werden.", "Could not load the account summary.")}</p>}
        {!summary && !loadError && <p className="muted">{tr("Lade, was zu deinem Konto gehört …", "Loading your account data…")}</p>}
        {summary && (
          <>
            <p>{tr("Das wird gelöscht und kann nicht wiederhergestellt werden:", "The following will be deleted and cannot be recovered:")}</p>
            <ul className="acct-del-list">
              <li><b>{summary.characters.length.toLocaleString(formatLocale())} {summary.characters.length === 1 ? tr("Charakter", "character") : tr("Charaktere", "characters")}</b>
                {summary.characters.length > 0 && <span className="muted"> – {summary.characters.map((c) => c.name).join(", ")}</span>}
                <span className="muted"> · {tr("mit Porträts und Änderungsverlauf", "including portraits and change history")}</span></li>
              <li>{tr("Profil, Profilbild, Inhaltspakete, eigene Karten und Kartenvorlagen", "Profile, profile picture, content packs, your maps and map presets")}</li>
              <li>{tr("Deine Würfe ohne Kampagne und deine Einträge im Würfelprotokoll der Kampagnen", "Your rolls outside campaigns and your entries in campaign roll logs")}</li>
              <li>{summary.feedback.toLocaleString(formatLocale())} {summary.feedback === 1 ? tr("Feedback-Meldung mit Screenshots", "feedback report with screenshots") : tr("Feedback-Meldungen mit Screenshots", "feedback reports with screenshots")}</li>
              <li>{tr("Deine Anmeldung", "Your sign-in methods")} ({methods.map((m) => m.label).join(", ")})</li>
            </ul>

            {summary.dmCampaigns.length > 0 && (
              <div className="acct-del-camps danger-box">
                <h3>{tr("Kampagnen, die du leitest – wähle für jede", "Choose what to do with each campaign you run")}</h3>
                <ul className="acct-del-choices">{summary.dmCampaigns.map((c) => (
                  <li key={c.id}>
                    <label className="acct-del-field">
                      <span><b>{c.name}</b> <span className="muted">· {c.players.toLocaleString(formatLocale())} {c.players === 1 ? tr("Spieler", "player") : tr("Spieler", "players")}</span></span>
                      <select value={choices[c.id] ?? ""} disabled={busy} aria-label={tr(`Was passiert mit „${c.name}“?`, `What should happen to “${c.name}”?`)}
                        onChange={(e) => setChoices((m) => ({ ...m, [c.id]: e.target.value }))}>
                        <option value="" disabled>{tr("Bitte wählen …", "Choose an option…")}</option>
                        <option value="delete">{tr("Kampagne endgültig löschen", "Permanently delete campaign")}</option>
                        {c.heirs.map((h) => <option key={h.uid} value={h.uid}>{tr(`Leitung an ${h.name} übergeben`, `Transfer ownership to ${h.name}`)}</option>)}
                      </select>
                    </label>
                  </li>
                ))}</ul>
                <p className="muted small">
                  {tr("Löschen entfernt alle Karten, Würfe, Notizen, DM-Notizen, Inventar und den Einladungslink; die Spieler behalten ihre Charaktere. Bei einer Übergabe bleibt alles erhalten und das Mitglied wird Spielleitung – deine Einträge in den Charakterbögen und deine Würfe werden entfernt.", "Deleting a campaign removes all maps, rolls, notes, DM notes, inventory and the invite link. Players keep their characters. Transferring a campaign makes the chosen member the DM and keeps everything except your rolls and your entries on character sheets.")}
                </p>
              </div>
            )}
            {summary.playerCampaigns.length > 0 && (
              <div className="acct-del-camps">
                <h3>{tr("Kampagnen, in denen du spielst – du verlässt sie", "You will leave these campaigns as a player")}</h3>
                <ul>{summary.playerCampaigns.map((c) => <li key={c.id}><b>{c.name}</b></li>)}</ul>
                <p className="muted small">{tr("Deine Charaktere, Würfe, Beitrittsanfragen und von dir hinzugefügte Karten werden dort entfernt.", "Your characters, rolls, join requests and any maps you added will be removed from these campaigns.")}</p>
              </div>
            )}

            <label className="acct-del-field"><span>{tr("Tippe", "Type")} <b>{confirmWord()}</b> {tr("zur Bestätigung", "to confirm")}</span>
              <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="characters"
                disabled={busy} placeholder={confirmWord()} />
            </label>
            {hasPassword && (
              <label className="acct-del-field">{tr("Passwort", "Password")}
                <input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} disabled={busy} />
                {hasGoogle && <span className="hint">{tr("Oder leer lassen und mit Google bestätigen.", "Or leave this blank to confirm with Google.")}</span>}
              </label>
            )}
            {!hasPassword && hasGoogle && <p className="muted small">{tr("Zum Schluss bestätigst du einmal mit Google.", "You will confirm with Google in the final step.")}</p>}

            {steps.length > 0 && (
              <ol className="acct-del-steps" aria-live="polite">
                {steps.map((s, i) => <li key={i} className={i === steps.length - 1 && busy ? "now" : "done"}>{s}</li>)}
              </ol>
            )}
            {error && <p className="login-err" role="alert">{error}</p>}

            <div className="acct-del-actions">
              <button onClick={onClose} disabled={busy}>{tr("Abbrechen", "Cancel")}</button>
              <button className="danger" onClick={run} disabled={!ready}>{busy ? tr("Lösche …", "Deleting…") : tr("Endgültig löschen", "Delete permanently")}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
