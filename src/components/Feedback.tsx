// Feedback dialog: bug / feature / other, dictation (Web Speech API), optional redacted screenshot.
// Opened from the desktop top bar (next to the avatar) and from the phone menu via openFeedback().
import { formatLocale, tr } from "../i18n/locale";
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
  { id: "bug", get label() { return tr("Bug melden", "Report a bug"); }, icon: "🐞" },
  { id: "feature", get label() { return tr("Feature anfragen", "Request a feature"); }, icon: "💡" },
  { id: "other", get label() { return tr("Sonstiges", "Other"); }, icon: "💬" },
];

const feedbackErrors = {
  microphone: () => tr("Mikrofon ist blockiert – erlaube es in den Browser-Einstellungen.", "Microphone access is blocked. Allow it in your browser settings."),
  dictation: () => tr("Diktieren ist gerade nicht möglich.", "Dictation is unavailable right now."),
  capture: () => tr("Screenshot ging nicht – du kannst stattdessen ein Bild hochladen.", "Could not take a screenshot. You can upload an image instead."),
  image: () => tr("Bild konnte nicht gelesen werden.", "Could not read the image."),
  empty: () => tr("Beschreib kurz, worum es geht.", "Briefly describe your feedback."),
  send: () => tr("Senden ging nicht. Versuch es gleich noch einmal.", "Could not send feedback. Please try again."),
};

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
    img.onerror = () => { URL.revokeObjectURL(img.src); rej(new Error(feedbackErrors.image())); };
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
  const [err, setErr] = useState<keyof typeof feedbackErrors | null>(null);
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
    r.lang = formatLocale();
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
      if (e.error === "not-allowed" || e.error === "service-not-allowed") setErr("microphone");
      else if (e.error !== "no-speech" && e.error !== "aborted") setErr("dictation");
    };
    r.onend = () => { setListening(false); setInterim(""); };
    rec.current = r;
    try { r.start(); setListening(true); setErr(null); } catch { setErr("dictation"); }
  };

  const capture = async () => {
    setErr(null);
    setPhase("capturing");
    // Two frames so the dialog is gone before the page is drawn.
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    try {
      setRaw(await captureViewport());
      setImageRevision((v) => v + 1);
      setPhase("editing");
    } catch (e) {
      console.warn("screenshot", e);
      setErr("capture");
      setPhase("form");
    }
  };

  const upload = async (f: File) => {
    try { setRaw(await fileToImage(f)); setImageRevision((v) => v + 1); setPhase("editing"); } catch { setErr("image"); }
  };

  const toggleShot = (on: boolean) => {
    setWithShot(on);
    if (on && !shot) capture();
    if (!on) setShot(null);
  };

  const send = async () => {
    if (!user) return;
    if (!text.trim() && !title.trim()) { setErr("empty"); return; }
    setBusy(true); setErr(null);
    rec.current?.stop();
    try {
      const bytes = withShot && shot ? await encodeShot(shot) : null;
      await submitFeedback(user, { type, title, text, context: collectContext(type === "bug"), shot: bytes });
      setSent(true);
    } catch (e) {
      console.warn("feedback", e);
      setErr("send");
    } finally { setBusy(false); }
  };

  if (phase === "capturing") return <div className="fb-root fb-capturing" aria-hidden />;

  if (phase === "editing" && raw) {
    return (
      <div className="fb-root fb-backdrop">
        <div className="fb-sheet fb-sheet-wide" role="dialog" aria-modal="true" aria-label={tr("Screenshot bearbeiten", "Edit screenshot")}>
          <header className="fb-head"><h2>{tr("Screenshot bearbeiten", "Edit screenshot")}</h2></header>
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
          <h2 id="fb-title">{tr("Feedback", "Feedback")}</h2>
          <button className="icon-btn" aria-label={tr("Schließen", "Close")} onClick={onClose}>✕</button>
        </header>

        {user === null ? (
          <div className="fb-body">
            <p>{tr("Melde dich an, damit wir dir antworten und den Status zeigen können.", "Sign in so we can reply and show you the status of your report.")}</p>
            <NavLink className="btn primary" to={"/login?next=" + encodeURIComponent(loc.pathname + loc.search)} onClick={onClose}>{tr("Anmelden", "Sign in")}</NavLink>
          </div>
        ) : sent ? (
          <div className="fb-body fb-sent">
            <div className="fb-sent-ico" aria-hidden>✓</div>
            <p><strong>{tr("Danke!", "Thank you!")}</strong> {tr("Deine Meldung ist angekommen. Den Status siehst du unter Profil → „Mein Feedback“.", "We received your report. Check its status under Profile → My feedback.")}</p>
            <div className="fb-actions">
              <NavLink className="btn" to="/feedback" onClick={onClose}>{tr("Mein Feedback", "My feedback")}</NavLink>
              <button className="primary" onClick={onClose}>{tr("Schließen", "Close")}</button>
            </div>
          </div>
        ) : (
          <div className="fb-body">
            <div className="fb-types" role="radiogroup" aria-label={tr("Art", "Type")}>
              {TYPES.map((t) => (
                <button key={t.id} type="button" role="radio" aria-checked={type === t.id}
                  className={type === t.id ? "on" : ""} onClick={() => setType(t.id)}>
                  <span aria-hidden>{t.icon}</span>{t.label}
                </button>
              ))}
            </div>
            <label className="fb-field">{tr("Titel", "Title")} <small>{tr("(optional)", "(optional)")}</small>
              <input value={title} maxLength={140} onChange={(e) => setTitle(e.target.value)}
                placeholder={type === "bug" ? tr("z. B. Würfel bleiben hängen", "e.g. Dice get stuck") : type === "feature" ? tr("z. B. Notizen pro Sitzung", "e.g. Notes for each session") : tr("Worum geht's?", "What is this about?")} />
            </label>
            <label className="fb-field">{tr("Beschreibung", "Description")}
              <textarea value={text} rows={5} maxLength={8000} onChange={(e) => setText(e.target.value)}
                placeholder={type === "bug" ? tr("Was hast du gemacht, was ist passiert, was hättest du erwartet?", "What did you do, what happened and what did you expect?") : tr("Beschreib deine Idee.", "Describe your idea.")} />
            </label>
            {interim && <p className="fb-interim" aria-live="polite">{interim}</p>}
            <div className="fb-row">
              {Speech ? (
                <button type="button" className={"fb-mic" + (listening ? " on" : "")} onClick={dictate} aria-pressed={listening}>
                  <span aria-hidden>🎤</span>{listening ? tr("Stopp", "Stop") : tr("Diktieren", "Dictate")}
                </button>
              ) : <span className="fb-note">{tr("Diktieren geht in diesem Browser nicht (Chrome oder Edge können es).", "This browser does not support dictation. Try Chrome or Edge.")}</span>}
            </div>

            <label className="fb-check">
              <input type="checkbox" checked={withShot} onChange={(e) => toggleShot(e.target.checked)} />
              {tr("Screenshot anhängen", "Attach screenshot")}
            </label>
            {withShot && shotUrl && (
              <div className="fb-shot">
                <img src={shotUrl} alt={tr("Angehängter Screenshot", "Attached screenshot")} />
                <div className="fb-shot-actions">
                  <button type="button" onClick={() => { setRaw(shot); setPhase("editing"); }}>{tr("Bearbeiten", "Edit")}</button>
                  <button type="button" onClick={capture}>{tr("Neu aufnehmen", "Retake")}</button>
                  <button type="button" className="ghost" onClick={() => toggleShot(false)}>{tr("Entfernen", "Remove")}</button>
                </div>
              </div>
            )}
            <p className="fb-note">
              {tr("Mitgeschickt werden: Seite, Browser, Bildschirmgröße und App-Version", "We also send the page, browser, screen size and app version")}{type === "bug" ? tr(", dazu die letzten Fehlermeldungen der App", ", plus recent app errors") : ""}.
            </p>
            {err && <p className="fb-err" role="alert">{feedbackErrors[err]()}</p>}
            <div className="fb-actions">
              <button type="button" className="ghost" onClick={onClose}>{tr("Abbrechen", "Cancel")}</button>
              <button type="button" className="primary" disabled={busy} onClick={send}>{busy ? tr("Sende…", "Sending…") : tr(`${TYPE_LABELS[type]} senden`, type === "bug" ? "Send bug report" : type === "feature" ? "Send request" : "Send feedback")}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
