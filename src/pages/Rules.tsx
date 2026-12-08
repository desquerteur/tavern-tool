import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useUser } from "../lib/useUser";
import { CONTENT_TYPES, TYPE_LABELS, listPacks, loadEntries, type ContentEntry } from "../lib/contentPacks";
import "./Rules.css";

// The reference tabs only frame / link the live site; no data of it is copied or hosted here.
const SITE = "https://5e.tools";
const TABS = [
  { id: "rules", label: "Regeln", page: "quickreference.html" },
  { id: "spells", label: "Zauber", page: "spells.html" },
  { id: "monsters", label: "Monster", page: "bestiary.html" },
  { id: "items", label: "Gegenstände", page: "items.html" },
  { id: "classes", label: "Klassen", page: "classes.html" },
  { id: "species", label: "Spezies", page: "races.html" },
  { id: "backgrounds", label: "Hintergründe", page: "backgrounds.html" },
  { id: "feats", label: "Talente", page: "feats.html" },
  { id: "conditions", label: "Bedingungen", page: "conditionsdiseases.html" },
];

/** Deep link: /rules?tab=spells&hash=fireball_xphb ; imported content: /rules?view=mine */
export default function Rules() {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const mine = params.get("view") === "mine";
  const wanted = params.get("tab");
  const tab = TABS.find((t) => t.id === wanted || t.page === `${wanted}.html`) ?? TABS[0];
  const hash = params.get("hash")?.replace(/^#/, "");
  const src = `${SITE}/${tab.page}${hash ? `#${encodeURI(hash)}` : ""}`;

  function search(event: FormEvent) {
    event.preventDefault();
    const q = query.trim();
    if (q) window.open(`${SITE}/search.html?q=${encodeURIComponent(q)}`, "_blank", "noopener");
  }

  return (
    <div className="page rules-page">
      <div className="tabs rules-tabs">
        {TABS.map((t) => (
          <button key={t.id} className={!mine && t.id === tab.id ? "active" : ""} onClick={() => setParams({ tab: t.id })}>
            {t.label}
          </button>
        ))}
        <button className={mine ? "active" : ""} onClick={() => setParams({ view: "mine" })}>★ Meine Inhalte</button>
      </div>

      {mine ? (
        <MyContent />
      ) : (
        <>
          <div className="rules-bar">
            <form onSubmit={search}>
              <input type="search" placeholder="Auf 5e.tools suchen … (Enter)" value={query} onChange={(e) => setQuery(e.target.value)} />
            </form>
            <span className="muted">Externe Seite 5e.tools</span>
            <a className="rules-open" href={src} target="_blank" rel="noreferrer">In neuem Tab öffnen ↗</a>
          </div>
          <iframe key={src} className="rules-frame" src={src} title={`${tab.label} – 5e.tools`} />
        </>
      )}
    </div>
  );
}

function MyContent() {
  const user = useUser();
  const uid = user?.uid;
  const [entries, setEntries] = useState<ContentEntry[] | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [limit, setLimit] = useState(100);

  useEffect(() => {
    if (!uid) return;
    let alive = true;
    setEntries(null);
    (async () => {
      const packs = await listPacks(uid);
      const all = (await Promise.all(packs.map((p) => loadEntries(uid, p.id)))).flat();
      all.sort((a, b) => a.name.localeCompare(b.name));
      if (alive) setEntries(all);
    })().catch((e: unknown) => { if (alive) setError(e instanceof Error ? e.message : String(e)); });
    return () => { alive = false; };
  }, [uid]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (entries ?? []).filter((e) => (!type || e.type === type) && (!q || e.name.toLowerCase().includes(q)));
  }, [entries, search, type]);

  if (user === null) return <p className="card">Melde dich an, um deine importierten Inhalte zu sehen.</p>;
  if (error) return <p className="content-error">{error}</p>;
  if (!entries) return <p className="muted">Lädt …</p>;
  if (!entries.length) return <p className="card">Noch keine Inhalte. <Link to="/content">Inhalte importieren</Link></p>;

  const reset = () => { setOpen(null); setLimit(100); };

  return (
    <div>
      <div className="rules-bar rules-filter">
        <input type="search" placeholder="Name filtern …" value={search} onChange={(e) => { setSearch(e.target.value); reset(); }} />
        <select value={type} onChange={(e) => { setType(e.target.value); reset(); }}>
          <option value="">Alle Typen</option>
          {CONTENT_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
        </select>
        <span className="muted">{filtered.length} Einträge</span>
        <Link to="/content">Pakete verwalten</Link>
      </div>
      <div className="rules-list">
      {filtered.slice(0, limit).map((e, i) => (
        <div className="card rules-entry" key={`${e.type}-${e.name}-${e.source}-${i}`}>
          <button className="rules-entry-head" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
            <strong>{e.name}</strong>
            <span className="muted">
              {[
                TYPE_LABELS[e.type],
                e.level !== undefined ? (e.level === 0 ? "Cantrip" : `Level ${e.level}`) : "",
                e.school,
                e.cr !== undefined ? `CR ${e.cr}` : "",
                e.source,
              ].filter(Boolean).join(" · ")}
            </span>
          </button>
          {open === i && (
            <div className="rules-entry-body">
              {Object.entries(e.info).map(([k, v]) => <div key={k}><span className="muted">{k}:</span> {v}</div>)}
              <p>{e.entriesText || "Kein Beschreibungstext."}</p>
            </div>
          )}
        </div>
      ))}
      </div>
      {filtered.length > limit && <button onClick={() => setLimit(limit + 100)}>Mehr anzeigen</button>}
    </div>
  );
}
