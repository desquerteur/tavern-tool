import { useConfirm } from "../components/useConfirm";
import { formatLocale, tr } from "../i18n/locale";
import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { login } from "../lib/firebase";
import { useUser } from "../lib/useUser";
import { CONTENT_TYPES, TYPE_LABELS, deletePack, listPacks, parsePack, savePack, type ContentPack } from "../lib/contentPacks";
import "./Rules.css";

const message = (e: unknown) => {
  if (e instanceof SyntaxError) return tr("Die Datei enthält kein gültiges JSON.", "This file does not contain valid JSON.");
  if (e instanceof URIError) return tr("Ungültige URL.", "Invalid URL.");
  if (e instanceof Error && !("code" in e)) return e.message;
  return tr("Inhaltspakete konnten nicht verarbeitet werden.", "Could not process content packs.");
};

function importStatus(status: number | string | null) {
  if (status === null) return tr("Wird verarbeitet …", "Processing…");
  if (typeof status === "string") return tr(`„${status}“ gelöscht.`, `Deleted “${status}”.`);
  if (status === 1) return tr("1 Eintrag importiert.", "Imported 1 entry.");
  const count = status.toLocaleString(formatLocale());
  return tr(`${count} Einträge importiert.`, `Imported ${count} entries.`);
}

export default function Content() {
  const user = useUser();
  const uid = user?.uid;
  const [packs, setPacks] = useState<ContentPack[]>([]);
  const ask = useConfirm([uid, packs]);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<number | string | null>();
  const [error, setError] = useState<unknown>(null);

  const refresh = useCallback(async () => {
    if (!uid) return setPacks([]);
    try {
      setPacks(await listPacks(uid));
    } catch (e) {
      setError(e);
    }
  }, [uid]);

  useEffect(() => { void refresh(); }, [refresh]);

  async function run(task: () => Promise<number | string>) {
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      setStatus(await task());
      await refresh();
    } catch (e) {
      setStatus(undefined);
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  async function importText(name: string, text: string): Promise<number> {
    const entries = parsePack(JSON.parse(text.replace(/^﻿/, "")));
    await savePack(uid!, name, entries);
    return entries.length;
  }

  function onFiles(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const files = Array.from(input.files ?? []);
    if (!files.length) return;
    void run(async () => {
      let total = 0;
      for (const file of files) total += await importText(file.name.replace(/\.json$/i, ""), await file.text());
      return total;
    }).finally(() => { input.value = ""; });
  }

  function onUrl(event: FormEvent) {
    event.preventDefault();
    const address = url.trim();
    if (!address) return;
    void run(async () => {
      const res = await fetch(address).catch(() => {
        throw new Error(tr("URL nicht erreichbar (evtl. blockiert die Seite den Browser-Zugriff). Lade die Datei herunter und importiere sie direkt.", "Cannot reach this URL. The site may block browser access. Download the file and import it directly."));
      });
      if (!res.ok) throw new Error(tr(`Download fehlgeschlagen (HTTP ${res.status}).`, `Download failed (HTTP ${res.status}).`));
      const name = decodeURIComponent(address.split(/[?#]/)[0].split("/").pop() ?? "").replace(/\.json$/i, "") || "Import";
      const total = await importText(name, await res.text());
      setUrl("");
      return total;
    });
  }

  async function onDelete(pack: ContentPack) {
    if (!await ask(tr("Paket löschen", "Delete pack"), tr(`Paket „${pack.name}“ wirklich löschen?`, `Delete the pack “${pack.name}”?`), true)) return;
    void run(async () => {
      await deletePack(uid!, pack.id);
      return pack.name;
    });
  }

  return (
    <div className="page content-page">
      <h1>{tr("Inhalte importieren", "Import content")}</h1>
      <p className="muted">{tr("Für Zirkel der Sporen (TCE) brauchst du eine kompatible private JSON-Datei mit den Unterklassen-, Merkmals- und Zauberdaten. Tavern Tool bietet weder eine Datei noch einen Export von D&D Beyond an.", "For Circle of Spores (TCE), you need a compatible private JSON file with subclass, feature and spell data. Tavern Tool does not provide a file or an export from D&D Beyond.")}</p>
      <p className="card content-note">
        🔒 {tr("Importierte Inhalte bleiben", "Imported content stays")} <strong>{tr("privat in deinem Konto", "private in your account")}</strong>.{" "}
        {tr("Importiere nur Material, das du hier verwenden darfst (z. B. dein eigenes Homebrew oder ausdrücklich dafür lizenzierte Inhalte). Unterstützt wird JSON im 5etools-Datenformat mit Listen wie", "Only import material you have permission to use here, such as your own homebrew or content explicitly licensed for this purpose. We support 5etools JSON with lists such as")} {CONTENT_TYPES.join(", ")}.
      </p>

      {user === undefined && <p className="muted">{tr("Lädt …", "Loading…")}</p>}
      {user === null && (
        <div className="card content-login">
          <p>{tr("Zum Importieren musst du angemeldet sein.", "Sign in to import content.")}</p>
          <button className="primary" onClick={login}>{tr("Mit Google anmelden", "Sign in with Google")}</button>
        </div>
      )}

      {user && (
        <>
          <div className="card content-import">
            <label>
              <strong>{tr("JSON-Datei(en)", "JSON files")}</strong>
              <input type="file" accept=".json,application/json" multiple disabled={busy} onChange={onFiles} />
            </label>
            <form onSubmit={onUrl}>
              <strong>{tr("Oder per URL", "Or use a URL")}</strong>
              <div className="content-row">
                <input type="url" placeholder={tr("https://…/mein-homebrew.json", "https://…/my-homebrew.json")} value={url} onChange={(e) => setUrl(e.target.value)} />
                <button className="primary" disabled={busy || !url.trim()}>{tr("Importieren", "Import")}</button>
              </div>
            </form>
          </div>
          {status !== undefined && <p className="muted">{importStatus(status)}</p>}
          {error != null && <p className="content-error">{message(error)}</p>}

          <h2>{tr("Meine Pakete", "My packs")}</h2>
          {!packs.length && <p className="muted">{tr("Noch keine Pakete importiert.", "No packs imported yet.")}</p>}
          {packs.map((p) => (
            <div className="card content-pack" key={p.id}>
              <div>
                <strong>{p.name}</strong> <span className="muted">· {p.total.toLocaleString(formatLocale())} {p.total === 1 ? tr("Eintrag", "entry") : tr("Einträge", "entries")} · {new Date(p.createdAt).toLocaleDateString(formatLocale())}</span>
                <div className="muted">
                  {CONTENT_TYPES.filter((t) => p.counts[t]).map((t) => `${TYPE_LABELS[t]}: ${p.counts[t]?.toLocaleString(formatLocale())}`).join(" · ")}
                </div>
              </div>
              <button disabled={busy} onClick={() => onDelete(p)}>{tr("Löschen", "Delete")}</button>
            </div>
          ))}
          {packs.length > 0 && <p><Link to="/rules?view=mine">{tr("→ Meine Inhalte durchsuchen", "→ Browse my content")}</Link></p>}
        </>
      )}
    </div>
  );
}
