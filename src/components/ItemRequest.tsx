import { tr } from "../i18n/locale";
import { useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useUser } from "../lib/useUser";
import { submitFeedback } from "../lib/feedback";
import { requestInput } from "../lib/itemRequest";
import type { Ruleset } from "../rules/types";
import "./ItemRequest.css";

export default function ItemRequest({ edition, query }: { edition: Ruleset; query: string }) {
  const user = useUser();
  return <RequestDialog key={user?.uid ?? "guest"} user={user} edition={edition} query={query} />;
}

function RequestDialog({ user, edition, query }: { user: ReturnType<typeof useUser>; edition: Ruleset; query: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [name, setName] = useState("");
  const [source, setSource] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState("");
  const sending = useRef(false);
  const target = "/rules?tab=items&edition=" + edition;
  const label = tr("Gegenstand anfragen", "Request an item");
  return <>
    <button className="item-request-link" type="button" onClick={() => {
      if (!sending.current && !sent && !error) {
        setName(query.trim().slice(0, 100)); setSource(""); setNotes("");
      }
      dialog.current?.showModal();
      dialog.current?.querySelector("input")?.focus();
    }}>{label}</button>
    <dialog ref={dialog} className="item-request" aria-labelledby={title}
      onKeyDown={e => e.stopPropagation()} onClose={() => { if (sent) setSent(""); }}>
      <header>
        <h2 id={title}>{sent ? tr("Anfrage gesendet", "Request sent") : label}</h2>
        <button type="button" aria-label={tr("Schließen", "Close")} onClick={() => dialog.current?.close()}>×</button>
      </header>
      {!user ? <>
        <p>{tr("Melde dich an, um einen Gegenstand für den gemeinsamen Katalog vorzuschlagen.", "Sign in to suggest an item for the shared catalog.")}</p>
        <Link className="btn primary" to={"/login?next=" + encodeURIComponent(target)}>{tr("Anmelden", "Sign in")}</Link>
      </> : sent ? <>
        <p role="status">{tr("Wir prüfen die Quelle und die Lizenz. Den Stand findest du unter „Mein Feedback“.", "We’ll check the source and license. Track progress under My feedback.")}</p>
        <Link className="btn primary" to={"/feedback?mine=1&id=" + sent}>{tr("Anfrage ansehen", "View request")}</Link>
      </> : <form onSubmit={async e => {
        e.preventDefault();
        if (sending.current || !name.trim()) return;
        sending.current = true; setBusy(true); setError(false);
        try {
          setSent(await submitFeedback(user, requestInput(name, edition, source, notes)));
        } catch { setError(true); }
        finally { sending.current = false; setBusy(false); }
      }}>
        <p className="muted">{tr("Gemeinsamer Katalog", "Shared catalog")} · {edition.slice(3)} · {tr("Nur mit offener Lizenz", "Open licenses only")}</p>
        <small className="muted">{tr("Versuche auch einen kürzeren Suchbegriff, bevor du den Gegenstand anfragst.", "Try searching for a shorter name before requesting an item.")}</small>
        <label>{tr("Name des Gegenstands", "Item name")}
          <input required autoFocus value={name} disabled={busy} maxLength={100} onChange={e => setName(e.target.value)} />
        </label>
        <label>{tr("Quelle oder Link (optional)", "Source or link (optional)")}
          <input value={source} disabled={busy} maxLength={500} onChange={e => setSource(e.target.value)} />
        </label>
        <label>{tr("Hinweis (optional)", "Note (optional)")}
          <textarea rows={3} value={notes} disabled={busy} maxLength={1000} onChange={e => setNotes(e.target.value)}
            placeholder={tr("Bitte keine Buchtexte kopieren.", "Please don’t copy book text.")} />
        </label>
        <small className="muted">{tr("Nur du und die Verwaltung sehen deine Anfrage. Dein Inventar bleibt unverändert.", "Only you and the admin can see your request. Your inventory stays unchanged.")}</small>
        {busy && <small role="status">{tr("Du kannst das Fenster schließen. Die Anfrage wartet auf die Bestätigung des Servers.", "You can close this window while waiting for the server to confirm your request.")}</small>}
        {error && <p role="alert">{tr("Senden fehlgeschlagen. Bitte erneut versuchen.", "Couldn’t send your request. Please try again.")}</p>}
        <footer>
          <button type="button" onClick={() => dialog.current?.close()}>{busy ? tr("Schließen", "Close") : tr("Abbrechen", "Cancel")}</button>
          <button className="primary" type="submit" disabled={busy || !name.trim()}>{busy ? tr("Sende …", "Sending…") : tr("Anfrage senden", "Send request")}</button>
        </footer>
      </form>}
    </dialog>
  </>;
}
