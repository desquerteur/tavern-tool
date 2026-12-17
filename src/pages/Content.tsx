import { useConfirm } from "../components/useConfirm";
import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { login } from "../lib/firebase";
import { useUser } from "../lib/useUser";
import { CONTENT_TYPES, TYPE_LABELS, deletePack, listPacks, parsePack, savePack, type ContentPack } from "../lib/contentPacks";
import "./Rules.css";

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export default function Content() {
  const user = useUser();
  const uid = user?.uid;
  const [packs, setPacks] = useState<ContentPack[]>([]);
  const ask = useConfirm([uid, packs]);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!uid) return setPacks([]);
    try {
      setPacks(await listPacks(uid));
    } catch (e) {
      setError(message(e));
    }
  }, [uid]);

  useEffect(() => { void refresh(); }, [refresh]);

  async function run(task: () => Promise<string>) {
    setBusy(true);
    setError("");
    setStatus("Wird verarbeitet …");
    try {
      setStatus(await task());
      await refresh();
    } catch (e) {
      setStatus("");
      setError(message(e));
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
      return `${total} Einträge importiert.`;
    }).finally(() => { input.value = ""; });
  }

  function onUrl(event: FormEvent) {
    event.preventDefault();
    const address = url.trim();
    if (!address) return;
    void run(async () => {
      const res = await fetch(address).catch(() => {
        throw new Error("URL nicht erreichbar (evtl. blockiert die Seite den Browser-Zugriff). Lade die Datei herunter und importiere sie direkt.");
      });
      if (!res.ok) throw new Error(`Download fehlgeschlagen (HTTP ${res.status}).`);
      const name = decodeURIComponent(address.split(/[?#]/)[0].split("/").pop() ?? "").replace(/\.json$/i, "") || "Import";
      const total = await importText(name, await res.text());
      setUrl("");
      return `${total} Einträge importiert.`;
    });
  }

  async function onDelete(pack: ContentPack) {
    if (!await ask("Paket löschen", `Paket „${pack.name}“ wirklich löschen?`, true)) return;
    void run(async () => {
      await deletePack(uid!, pack.id);
      return `„${pack.name}“ gelöscht.`;
    });
  }

  return (
    <div className="page content-page">
      <h1>Inhalte importieren</h1>
      <p className="muted">Für Zirkel der Sporen (TCE) brauchst du eine kompatible private JSON-Datei mit den Unterklassen-, Merkmals- und Zauberdaten. Tavern Tool bietet weder eine Datei noch einen Export von D&amp;D Beyond an.</p>
      <p className="card content-note">
        🔒 Importierte Inhalte bleiben <strong>privat in deinem Konto</strong>. Importiere nur Material, das du hier verwenden darfst
        (z. B. dein eigenes Homebrew oder ausdrücklich dafür lizenzierte Inhalte). Unterstützt wird JSON im 5etools-Datenformat mit Listen wie {CONTENT_TYPES.join(", ")}.
      </p>

      {user === undefined && <p className="muted">Lädt …</p>}
      {user === null && (
        <div className="card content-login">
          <p>Zum Importieren musst du angemeldet sein.</p>
          <button className="primary" onClick={login}>Mit Google anmelden</button>
        </div>
      )}

      {user && (
        <>
          <div className="card content-import">
            <label>
              <strong>JSON-Datei(en)</strong>
              <input type="file" accept=".json,application/json" multiple disabled={busy} onChange={onFiles} />
            </label>
            <form onSubmit={onUrl}>
              <strong>Oder per URL</strong>
              <div className="content-row">
                <input type="url" placeholder="https://…/mein-homebrew.json" value={url} onChange={(e) => setUrl(e.target.value)} />
                <button className="primary" disabled={busy || !url.trim()}>Importieren</button>
              </div>
            </form>
          </div>
          {status && <p className="muted">{status}</p>}
          {error && <p className="content-error">{error}</p>}

          <h2>Meine Pakete</h2>
          {!packs.length && <p className="muted">Noch keine Pakete importiert.</p>}
          {packs.map((p) => (
            <div className="card content-pack" key={p.id}>
              <div>
                <strong>{p.name}</strong> <span className="muted">· {p.total} Einträge · {new Date(p.createdAt).toLocaleDateString("de-DE")}</span>
                <div className="muted">
                  {CONTENT_TYPES.filter((t) => p.counts[t]).map((t) => `${TYPE_LABELS[t]}: ${p.counts[t]}`).join(" · ")}
                </div>
              </div>
              <button disabled={busy} onClick={() => onDelete(p)}>Löschen</button>
            </div>
          ))}
          {packs.length > 0 && <p><Link to="/rules?view=mine">→ Meine Inhalte durchsuchen</Link></p>}
        </>
      )}
    </div>
  );
}
