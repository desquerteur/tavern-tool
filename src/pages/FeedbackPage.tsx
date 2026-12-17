import { outcomes, resultLabel } from "../lib/itemRequest";
// /feedback: the admin inbox (all reports, filters, status) or tr("Mein Feedback", "My feedback") for everyone else.
import { formatLocale, tr } from "../i18n/locale";
import { useEffect, useMemo, useState } from "react";
import { NavLink, useSearchParams } from "react-router-dom";
import { useUser } from "../lib/useUser";
import {
  isFeedbackAdmin, loadShot, setFeedbackStatus, setItemDecision, STATUS_LABELS, TYPE_LABELS, watchFeedback,
  type Feedback, type FeedbackStatus, type FeedbackType,
} from "../lib/feedback";
import { openFeedback } from "../components/Feedback";
import "../components/Feedback.css";

const statusLabel = (f: Feedback) => f.type === "item" && f.outcome
  ? f.outcome === "added" ? tr("Hinzugefügt", "Added") : f.outcome === "available" ? tr("Bereits vorhanden", "Already available") : tr("Abgelehnt", "Declined")
  : STATUS_LABELS[f.status] ?? f.status;

const when = (f: Feedback) => {
  const ms = f.createdAt?.toMillis?.();
  return ms ? new Date(ms).toLocaleString(formatLocale(), { dateStyle: "short", timeStyle: "short" }) : tr("gerade eben", "just now");
};

export default function FeedbackPage() {
  const user = useUser();
  const [params, setParams] = useSearchParams();
  const [list, setList] = useState<Feedback[] | null>(null);
  const [err, setErr] = useState(false);
  const [type, setType] = useState<"" | FeedbackType>("");
  const [status, setStatus] = useState<"" | FeedbackStatus>("");
  const admin = isFeedbackAdmin(user?.uid);
  const mine = !admin || params.get("mine") === "1";
  const openId = params.get("id");

  useEffect(() => {
    if (!user) return;
    setList(null);
    setErr(false);
    return watchFeedback(user.uid, admin && !mine, setList, () => setErr(true));
  }, [user, admin, mine]);

  const shown = useMemo(() => (list ?? [])
    .filter((f) => !mine || f.uid === user?.uid)
    .filter((f) => !type || f.type === type)
    .filter((f) => !status || f.status === status), [list, type, status, mine, user]);

  if (user === undefined) return <div className="page"><p>{tr("Lädt…", "Loading…")}</p></div>;
  if (!user) {
    return (
      <div className="page">
        <h1>{tr("Feedback", "Feedback")}</h1>
        <p>{tr("Melde dich an, um deine Meldungen zu sehen.", "Sign in to see your reports.")}</p>
        <NavLink className="btn primary" to="/login?next=/feedback">{tr("Anmelden", "Sign in")}</NavLink>
      </div>
    );
  }

  const current = openId ? (list ?? []).find((f) => f.id === openId) : undefined;

  return (
    <div className="page">
      <div className="row" style={{ justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <h1 style={{ margin: 0 }}>{mine ? tr("Mein Feedback", "My feedback") : tr("Feedback-Eingang", "Feedback inbox")}</h1>
        <div className="row" style={{ gap: 8 }}>
          {admin && (
            <button onClick={() => setParams(mine ? {} : { mine: "1" })}>{mine ? tr("Alle Meldungen", "All reports") : tr("Nur meine", "Mine only")}</button>
          )}
          <button className="primary" onClick={openFeedback}>{tr("Neues Feedback", "New feedback")}</button>
        </div>
      </div>

      {current ? (
        <Detail f={current} admin={admin} onBack={() => setParams(mine && admin ? { mine: "1" } : {})} />
      ) : (
        <>
          <div className="fbp-filters">
            <select value={type} onChange={(e) => setType(e.target.value as "" | FeedbackType)} aria-label={tr("Art", "Type")}>
              <option value="">{tr("Alle Arten", "All types")}</option>
              {(Object.keys(TYPE_LABELS) as FeedbackType[]).map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
            </select>
            <select value={status} onChange={(e) => setStatus(e.target.value as "" | FeedbackStatus)} aria-label={tr("Status", "Status")}>
              <option value="">{tr("Alle Status", "All statuses")}</option>
              {(Object.keys(STATUS_LABELS) as FeedbackStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
            </select>
          </div>
          {err && <p className="fb-err">{tr("Feedback konnte nicht geladen werden.", "Could not load feedback.")}</p>}
          {err ? null : list === null ? <p>{tr("Lädt…", "Loading…")}</p> : shown.length === 0 ? (
            <p className="muted">{mine ? tr("Du hast noch kein Feedback geschickt.", "You have not sent any feedback yet.") : tr("Keine Meldungen für diesen Filter.", "No reports match this filter.")}</p>
          ) : (
            <div className="fbp-list">
              {shown.map((f) => (
                <button key={f.id} className="fbp-item" onClick={() => setParams({ ...(mine && admin ? { mine: "1" } : {}), id: f.id })}>
                  <div className="fbp-top">
                    <span className={`fbp-badge ${f.type}`}>{TYPE_LABELS[f.type] ?? f.type}</span>
                    <span className={`fbp-badge st-${f.status}`}>{statusLabel(f)}</span>
                    <span>{when(f)}</span>
                    {!mine && <span>· {f.name}</span>}
                    {f.shotChunks > 0 && <span aria-label={tr("mit Screenshot", "with screenshot")}>· 🖼</span>}
                  </div>
                  <p className="fbp-title">{f.title || f.text.split("\n")[0].slice(0, 80) || tr("(ohne Titel)", "(untitled)")}</p>
                  {f.title && <p className="fbp-text">{f.text}</p>}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Detail({ f, admin, onBack }: { f: Feedback; admin: boolean; onBack: () => void }) {
  const [shot, setShot] = useState<string | null>(null);
  const [zoom, setZoom] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let url: string | null = null;
    let live = true;
    loadShot(f).then((u) => { url = u; if (live) setShot(u); }).catch(() => {});
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [f.id, f.shotChunks]); // eslint-disable-line react-hooks/exhaustive-deps

  const c = f.context ?? ({} as Feedback["context"]);
  return (
    <div className="fbp-detail">
      <button className="ghost" style={{ alignSelf: "flex-start" }} onClick={onBack}>{tr("‹ Zurück", "‹ Back")}</button>
      <div className="fbp-top">
        <span className={`fbp-badge ${f.type}`}>{TYPE_LABELS[f.type] ?? f.type}</span>
        <span className={`fbp-badge st-${f.status}`}>{statusLabel(f)}</span>
        <span>{when(f)} · {f.name}</span>
      </div>
      {f.title && <h2 style={{ margin: 0 }}>{f.title}</h2>}
      {f.type === "item" && <>
        <strong>{tr("Gemeinsamer Katalog", "Shared catalog")} · {c.edition?.slice(3)}</strong>
        {f.outcome && <p role="status">{resultLabel(f.outcome)}</p>}
        {f.status === "abgelehnt" ? <p>{tr("Privat kannst du den Gegenstand im Charakterbogen unter Inventar → Eigener Gegenstand anlegen.", "For personal use, open Inventory → Custom item on your character sheet.")}</p>
          : <NavLink to={"/rules?tab=items&edition=" + c.edition}>{tr("Zum Katalog", "View catalog")}</NavLink>}
      </>}
      {f.text && <pre>{f.text}</pre>}
      {failed && <p role="alert">{tr("Status konnte nicht gespeichert werden.", "Could not save status.")}</p>}
      {admin && (
        <label className="fb-field" style={{ maxWidth: 260 }}>Status
          <select value={f.outcome ?? f.status} disabled={busy} onChange={async (e) => {
            setBusy(true); setFailed(false);
            try {
              if (f.type === "item") await setItemDecision(f.id, e.target.value);
              else await setFeedbackStatus(f.id, e.target.value as FeedbackStatus);
            } catch { setFailed(true); } finally { setBusy(false); }
          }}>
            {f.type === "item" ? <>
              <option value="neu">{STATUS_LABELS.neu}</option>
              <option value="in_arbeit">{STATUS_LABELS.in_arbeit}</option>
              {outcomes.map(code => <option key={code} value={code}>{resultLabel(code)}</option>)}
            </> : (Object.keys(STATUS_LABELS) as FeedbackStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </select>
        </label>
      )}
      {f.shotChunks > 0 && (
        <div className="fbp-shot">
          {shot ? <img src={shot} alt={tr("Screenshot", "Screenshot")} onClick={() => setZoom(true)} /> : <p className="muted">{tr("Screenshot lädt…", "Loading screenshot…")}</p>}
        </div>
      )}
      {f.type !== "item" && <dl className="fbp-ctx">
        <dt>{tr("Seite", "Page")}</dt><dd>{c.path}</dd>
        <dt>{tr("Version", "Version")}</dt><dd>{c.version}</dd>
        <dt>{tr("Browser", "Browser")}</dt><dd>{c.userAgent}</dd>
        <dt>{tr("Fenster", "Window")}</dt><dd>{c.viewport} · {tr("Bildschirm", "Screen")} {c.screen}</dd>
        {c.campaignId && <><dt>{tr("Kampagne", "Campaign")}</dt><dd><NavLink to={`/campaigns/${c.campaignId}`}>{c.campaignId}</NavLink></dd></>}
        {c.characterId && <><dt>{tr("Charakter", "Character")}</dt><dd>{c.characterName ?? c.characterId}</dd></>}
      </dl>}
      {c.errors && c.errors.length > 0 && (
        <>
          <strong>{tr("Letzte Fehlermeldungen", "Recent errors")}</strong>
          <div className="fbp-errors">{c.errors.join("\n")}</div>
        </>
      )}
      {zoom && shot && <div className="fbp-zoom" onClick={() => setZoom(false)}><img src={shot} alt={tr("Screenshot groß", "Enlarged screenshot")} /></div>}
    </div>
  );
}
