import ItemRequest from "../components/ItemRequest";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import chapters from "../data/officialSrd/chapters.json";
import sources from "../data/officialSrd/sources.json";
import { loadItemCatalog } from "../lib/itemCatalog";
import { statLine } from "../lib/itemStats";
import { ITEM_CATEGORIES, type ItemCatalog } from "../rules/items";
import type { Ruleset } from "../rules";

const batch = 25;
const normalize = (text: string) => text.toLowerCase().replace(/[’‘]/g, "'").replace(/[‐‑–]/g, "-");

async function loadPages(edition: Ruleset) {
  const { default: data } = edition === "5e-2014"
    ? await import("../data/officialSrd/pages-5e-2014.json")
    : await import("../data/officialSrd/pages-5e-2024.json");
  if (data.sha256 !== sources[edition].pdfSha256 || data.version !== sources[edition].version) {
    throw new Error("SRD version mismatch");
  }
  return data.pages;
}

// Parents key the reference by edition. Ignore late responses after a tab/edition switch.
function useSnapshot<T>(edition: Ruleset, load: (edition: Ruleset) => Promise<T>, enabled = true) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!enabled || data || error) return;
    let live = true;
    load(edition).then(value => { if (live) setData(value); }, () => { if (live) setError(true); });
    return () => { live = false; };
  }, [edition, enabled, load, data, error]);
  return { data, error };
}

function Source({ edition }: { edition: Ruleset }) {
  return <p className="muted small">SRD {sources[edition].version} · Wizards of the Coast · <Link to="/about">CC BY 4.0 und Quellen</Link></p>;
}

export function BookSearch({ edition }: { edition: Ruleset }) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(batch);
  const needle = normalize(query.trim().replace(/\s+/g, " "));
  const { data, error } = useSnapshot(edition, loadPages, needle.length > 0);
  const source = sources[edition];
  const sections = Object.entries(chapters[edition]).map(([page, name]) => ({ page: Number(page), name }));
  const first = sections[0].page;
  const pages = useMemo(() => data?.map(text => ({ text, search: normalize(text) })), [data]);
  const hits = useMemo(() => !needle ? [] : pages?.flatMap(({ text, search }, i) => {
    const at = search.indexOf(needle);
    return at < 0 ? [] : [{ page: first + i, text, at }];
  }) ?? [], [pages, needle, first]);
  return <section aria-label="SRD-Volltext">
    <div className="rules-bar">
      <input type="search" aria-label="SRD-Volltext durchsuchen" placeholder="Englischer Regeltext, z. B. Short Rest"
        value={query} onChange={e => { setQuery(e.target.value); setLimit(batch); }} />
      <span className="muted" role="status">{!needle ? sections.length + " Kapitel" : error ? "Laden fehlgeschlagen. Bitte neu laden."
        : !pages ? "Lädt …" : hits.length === 0 ? "Keine Treffer." : hits.length === 1 ? "1 Seite" : hits.length + " Seiten"}</span>
    </div>
    <p className="muted small">{needle ? "Erster Treffer pro Seite. Für Tabellen und vollständigen Kontext die PDF-Seite öffnen." : "Kapitel öffnen die jeweilige Seite im offiziellen PDF. Die Suche findet Text im gesamten englischen Regelteil."}</p>
    <div className="rules-list">
      {!needle ? sections.map(({ page, name }) =>
        <a className="card rules-entry-head" key={page} href={source.pdf + "#page=" + page} target="_blank" rel="noreferrer">
          <strong>{name}</strong><span className="muted">Seite {page} ↗</span>
        </a>) : hits.slice(0, limit).map(({ page, text, at }) => {
          const start = Math.max(0, at - 90);
          const end = at + needle.length;
          const chapter = sections.findLast(s => s.page <= page)!;
          return <article className="card rules-entry" key={page}>
            <a className="rules-entry-head" href={source.pdf + "#page=" + page} target="_blank" rel="noreferrer">
              <strong>{chapter.name} · Seite {page} ↗</strong>
            </a>
            <div className="rules-entry-body"><p lang="en">{start > 0 && "…"}{text.slice(start, at)}<mark>{text.slice(at, end)}</mark>{text.slice(end, end + 155)}{text.length > end + 155 && "…"}</p></div>
          </article>;
        })}
    </div>
    {hits.length > limit && <button onClick={() => setLimit(limit + batch)}>Mehr anzeigen</button>}
    <Source edition={edition} />
  </section>;
}

export function CatalogSearch({ edition }: { edition: Ruleset }) {
  const { data, error } = useSnapshot<ItemCatalog>(edition, loadItemCatalog);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [limit, setLimit] = useState(batch);
  const rows = useMemo(() => data?.items.map(item => {
    const label = ITEM_CATEGORIES.find(c => c.id === item.category)?.label;
    const meta = [label, item.magic?.type, statLine(item, edition)].filter(Boolean).join(" · ");
    return { item, meta, search: normalize(item.name + " " + meta) };
  }), [data, edition]);
  const needle = normalize(query.trim());
  const found = rows?.filter(({ item, search }) => (!category || category === item.category) && search.includes(needle)) ?? [];
  return <section aria-label="SRD-Gegenstände">
    <div className="rules-bar rules-filter">
      <input type="search" aria-label="Gegenstände durchsuchen" placeholder="Name, Seltenheit oder Eigenschaft"
        value={query} onChange={e => { setQuery(e.target.value); setLimit(batch); }} />
      <select aria-label="Kategorie" value={category} onChange={e => { setCategory(e.target.value); setLimit(batch); }}>
        <option value="">Alle Kategorien</option>
        {ITEM_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
      </select>
      <span role="status" className="muted">{error ? "Laden fehlgeschlagen. Bitte neu laden." : !rows ? "Lädt …" : (found.length === 1 ? "1 Eintrag" : found.length + " Einträge") + " · SRD " + sources[edition].version}</span>
    </div>
    <ItemRequest edition={edition} query={query} />
    <div className="rules-list">
      {found.slice(0, limit).map(({ item, meta }) => <details className="card rules-entry" key={item.id}>
        <summary className="rules-entry-head"><strong>{item.name}</strong><span className="muted">{meta}</span></summary>
        <div className="rules-entry-body"><p lang={item.text ? "en" : "de"}>{item.text || "Keine zusätzliche Beschreibung im Katalog."}</p></div>
      </details>)}
    </div>
    {found.length > limit && <button onClick={() => setLimit(limit + batch)}>Mehr anzeigen</button>}
    <Source edition={edition} />
  </section>;
}
