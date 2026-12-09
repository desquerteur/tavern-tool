// Feedback dialog: bug / feature / other, dictation (Web Speech API), optional redacted screenshot.
// Opened from the desktop top bar (next to the avatar) and from the phone menu via openFeedback().
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useUser } from "../lib/useUser";
import {
  collectContext, encodeShot, submitFeedback, TYPE_LABELS, type FeedbackType,
} from "../lib/feedback";
import FeedbackEditor from "./FeedbackEditor";
import "./Feedback.css";

/* ---------- open/close store ---------- */
let open = false;
const listeners = new Set<() => void>();
const setOpen = (v: boolean) => { open = v; listeners.forEach((l) => l()); };
export const openFeedback = () => setOpen(true);
const useOpen = () => useSyncExternalStore((l) => { listeners.add(l); return () => void listeners.delete(l); }, () => open);

/* ---------- speech recognition (Chrome/Edge/Samsung Internet: webkitSpeechRecognition) ---------- */
interface SpeechRec {
  lang: string; continuous: boolean; interimResults: boolean;
  start(): void; stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type SpeechCtor = new () => SpeechRec;
const speechCtor = (): SpeechCtor | undefined =>
  (window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor }).SpeechRecognition
  ?? (window as unknown as { webkitSpeechRecognition?: SpeechCtor }).webkitSpeechRecognition;

const TYPES: { id: FeedbackType; label: string; icon: string }[] = [
  { id: "bug", label: "Bug melden", icon: "🐞" },
  { id: "feature", label: "Feature anfragen", icon: "💡" },
  { id: "other", label: "Sonstiges", icon: "💬" },
];

async function captureViewport(): Promise<HTMLCanvasElement> {
  const { domToCanvas } = await import("modern-screenshot");
  const y = window.scrollY;
  return domToCanvas(document.body, {
    width: window.innerWidth,
    height: window.innerHeight,
    scale: Math.min(2, window.devicePixelRatio || 1),
    backgroundColor: getComputedStyle(document.body).backgroundColor || "#1b1b1f",
    // The page scrolls inside the clone like it does on screen; fixed bars stay where they are.
    style: { marginTop: `${-y}px`, height: `${document.documentElement.scrollHeight}px`, overflow: "hidden" },
    filter: (n) => !(n instanceof HTMLElement && (n.classList.contains("fb-root") || n.classList.contains("d3-overlay"))),
  });
}

function fileToImage(f: File): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(img.src); res(img); };
    img.onerror = () => { URL.revokeObjectURL(img.src); rej(new Error("Bild konnte nicht gelesen werden.")); };
    img.src = URL.createObjectURL(f);
  });
}

export default function FeedbackHost() {
  const isOpen = useOpen();
  return isOpen ? <FeedbackDialog onClose={() => setOpen(false)} /> : null;
}

function FeedbackDialog({ onClose }: { onClose: () => void }) {
  const user = useUser();
  const loc = useLocation();
  const [type, setType] = useState<FeedbackType>("bug");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [interim, setInterim] = useState("");
  const [listening, setListening] = useState(false);
  const [withShot, setWithShot] = useState(false);
  const [phase, setPhase] = useState<"form" | "capturing" | "editing">("form");
  const [raw, setRaw] = useState<HTMLCanvasElement | HTMLImageElement | null>(null);
  const [imageRevision, setImageRevision] = useState(0);
  const [shot, setShot] = useState<HTMLCanvasElement | null>(null);
  const [shotUrl, setShotUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);
  const rec = useRef<SpeechRec | null>(null);
  const Speech = speechCtor();

  useEffect(() => () => { rec.current?.stop(); }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" && phase === "form") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [phase, onClose]);
  useEffect(() => { if (shot) setShotUrl(shot.toDataURL("image/jpeg", 0.6)); else setShotUrl(""); }, [shot]);

  const dictate = () => {
    if (!Speech) return;
    if (listening) { rec.current?.stop(); return; }
    const r = new Speech();
    r.lang = "de-AT";
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      let fin = "", tmp = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) fin += res[0].transcript; else tmp += res[0].transcript;
      }
      if (fin) setText((t) => (t && !/\s$/.test(t) ? t + " " : t) + fin.trim());
      setInterim(tmp);
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") setErr("Mikrofon ist blockiert – erlaube es in den Browser-Einstellungen.");
      else if (e.error !== "no-speech" && e.error !== "aborted") setErr("Diktieren ist gerade nicht möglich.");
    };
    r.onend = () => { setListening(false); setInterim(""); };
    rec.current = r;
    try { r.start(); setListening(true); setErr(""); } catch { setErr("Diktieren ist gerade nicht möglich."); }
  };

  const capture = async () => {
    setErr("");
    setPhase("capturing");
    // Two frames so the dialog is gone before the page is drawn.
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    try {
      setRaw(await captureViewport());
      setImageRevision((v) => v + 1);
      setPhase("editing");
    } catch (e) {
      console.warn("screenshot", e);
      setErr("Screenshot ging nicht – du kannst stattdessen ein Bild hochladen.");
      setPhase("form");
    }
  };

  const upload = async (f: File) => {
    try { setRaw(await fileToImage(f)); setImageRevision((v) => v + 1); setPhase("editing"); } catch (e) { setErr((e as Error).message); }
  };

  const toggleShot = (on: boolean) => {
    setWithShot(on);
    if (on && !shot) capture();
    if (!on) setShot(null);
  };

  const send = async () => {
    if (!user) return;
    if (!text.trim() && !title.trim()) { setErr("Beschreib kurz, worum es geht."); return; }
    setBusy(true); setErr("");
    rec.current?.stop();
    try {
      const bytes = withShot && shot ? await encodeShot(shot) : null;
      await submitFeedback(user, { type, title, text, context: collectContext(type === "bug"), shot: bytes });
      setSent(true);
    } catch (e) {
      console.warn("feedback", e);
      setErr("Senden ging nicht. Versuch es gleich noch einmal.");
    } finally { setBusy(false); }
  };

  if (phase === "capturing") return <div className="fb-root fb-capturing" aria-hidden />;

  if (phase === "editing" && raw) {
    return (
      <div className="fb-root fb-backdrop">
        <div className="fb-sheet fb-sheet-wide" role="dialog" aria-modal="true" aria-label="Screenshot bearbeiten">
          <header className="fb-head"><h2>Screenshot bearbeiten</h2></header>
          <FeedbackEditor key={imageRevision} image={raw} onCancel={() => { setPhase("form"); if (!shot) setWithShot(false); }}
            onRetake={capture} onUpload={upload}
            onDone={(c) => { setShot(c); setWithShot(true); setPhase("form"); }} />
        </div>
      </div>
    );
  }

  return (
    <div className="fb-root fb-backdrop" onClick={onClose}>
      <div className="fb-sheet" role="dialog" aria-modal="true" aria-labelledby="fb-title" onClick={(e) => e.stopPropagation()}>
        <header className="fb-head">
          <h2 id="fb-title">Feedback</h2>
          <button className="icon-btn" aria-label="Schließen" onClick={onClose}>✕</button>
        </header>

        {user === null ? (
          <div className="fb-body">
            <p>Melde dich an, damit wir dir antworten und den Status zeigen können.</p>
            <NavLink className="btn primary" to={"/login?next=" + encodeURIComponent(loc.pathname + loc.search)} onClick={onClose}>Anmelden</NavLink>
          </div>
        ) : sent ? (
          <div className="fb-body fb-sent">
            <div className="fb-sent-ico" aria-hidden>✓</div>
            <p><strong>Danke!</strong> Deine Meldung ist angekommen. Den Status siehst du unter Profil → „Mein Feedback“.</p>
            <div className="fb-actions">
              <NavLink className="btn" to="/feedback" onClick={onClose}>Mein Feedback</NavLink>
              <button className="primary" onClick={onClose}>Schließen</button>
            </div>
          </div>
        ) : (
          <div className="fb-body">
            <div className="fb-types" role="radiogroup" aria-label="Art">
              {TYPES.map((t) => (
                <button key={t.id} type="button" role="radio" aria-checked={type === t.id}
                  className={type === t.id ? "on" : ""} onClick={() => setType(t.id)}>
                  <span aria-hidden>{t.icon}</span>{t.label}
                </button>
              ))}
            </div>
            <label className="fb-field">Titel <small>(optional)</small>
              <input value={title} maxLength={140} onChange={(e) => setTitle(e.target.value)}
                placeholder={type === "bug" ? "z. B. Würfel bleiben hängen" : type === "feature" ? "z. B. Notizen pro Sitzung" : "Worum geht's?"} />
            </label>
            <label className="fb-field">Beschreibung
              <textarea value={text} rows={5} maxLength={8000} onChange={(e) => setText(e.target.value)}
                placeholder={type === "bug" ? "Was hast du gemacht, was ist passiert, was hättest du erwartet?" : "Beschreib deine Idee."} />
            </label>
            {interim && <p className="fb-interim" aria-live="polite">{interim}</p>}
            <div className="fb-row">
              {Speech ? (
                <button type="button" className={"fb-mic" + (listening ? " on" : "")} onClick={dictate} aria-pressed={listening}>
                  <span aria-hidden>🎤</span>{listening ? "Stopp" : "Diktieren"}
                </button>
              ) : <span className="fb-note">Diktieren geht in diesem Browser nicht (Chrome oder Edge können es).</span>}
            </div>

            <label className="fb-check">
              <input type="checkbox" checked={withShot} onChange={(e) => toggleShot(e.target.checked)} />
              Screenshot anhängen
            </label>
            {withShot && shotUrl && (
              <div className="fb-shot">
                <img src={shotUrl} alt="Angehängter Screenshot" />
                <div className="fb-shot-actions">
                  <button type="button" onClick={() => { setRaw(shot); setPhase("editing"); }}>Bearbeiten</button>
                  <button type="button" onClick={capture}>Neu aufnehmen</button>
                  <button type="button" className="ghost" onClick={() => toggleShot(false)}>Entfernen</button>
                </div>
              </div>
            )}
            <p className="fb-note">
              Mitgeschickt werden: Seite, Browser, Bildschirmgröße und App-Version{type === "bug" ? ", dazu die letzten Fehlermeldungen der App" : ""}.
            </p>
            {err && <p className="fb-err" role="alert">{err}</p>}
            <div className="fb-actions">
              <button type="button" className="ghost" onClick={onClose}>Abbrechen</button>
              <button type="button" className="primary" disabled={busy} onClick={send}>{busy ? "Sende…" : `${TYPE_LABELS[type]} senden`}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
