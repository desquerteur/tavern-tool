import ItemRequest from "../components/ItemRequest";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import chapters from "../data/officialSrd/chapters.json";
import germanChapters from "../data/officialSrd/de/chapters.json";
import { formatLocale, getLocale, tr, type Locale } from "../i18n/locale";
import { itemText } from "../i18n/reference";
import { srdSource, useSrdSnapshot } from "../lib/useSrdSnapshot";
import { loadItemCatalog } from "../lib/itemCatalog";
import { statLine } from "../lib/itemStats";
import { ITEM_CATEGORIES } from "../rules/items";
import type { Ruleset } from "../rules";

const batch = 25;
const normalize = (text: string) => text.normalize().toLowerCase().replace(/[’‘]/g, "'").replace(/[‐‑–]/g, "-");

const indexes = {
  de: {
    "5e-2014": () => import("../data/officialSrd/de/pages-5e-2014.json"),
    "5e-2024": () => import("../data/officialSrd/de/pages-5e-2024.json"),
  },
  en: {
    "5e-2014": () => import("../data/officialSrd/pages-5e-2014.json"),
    "5e-2024": () => import("../data/officialSrd/pages-5e-2024.json"),
  },
};

async function loadPages(edition: Ruleset, locale: Locale) {
  const { default: data } = await indexes[locale][edition]();
  const source = srdSource(edition, locale);
  if (data.sha256 !== source.pdfSha256 || data.version !== source.version) {
    throw new Error("SRD version mismatch");
  }
  return data.pages;
}

function Source({ edition }: { edition: Ruleset }) {
  return <p className="muted small">SRD {srdSource(edition).version} · Wizards of the Coast · <Link to="/about">{tr("CC BY 4.0 und Quellen", "CC BY 4.0 and sources")}</Link></p>;
}

export function BookSearch({ edition }: { edition: Ruleset }) {
  const locale = getLocale();
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(batch);
  const needle = normalize(query.trim().replace(/\s+/g, " "));
  const { data, error } = useSrdSnapshot(edition, locale, loadPages, needle.length > 0);
  const source = srdSource(edition);
  const titles = (locale === "de" ? germanChapters : chapters)[edition];
  const sections = useMemo(() => Object.entries(titles).map(([page, name]) => ({ page: Number(page), name })), [titles]);
  // The English source's firstPage is the first monster, not the first rule page.
  const first = sections[0].page;
  const pages = useMemo(() => data?.map(text => ({ text, search: normalize(text) })), [data]);
  const hits = useMemo(() => !needle ? [] : pages?.flatMap(({ text, search }, i) => {
    const at = search.indexOf(needle);
    return at < 0 ? [] : [{ page: first + i, text, at }];
  }) ?? [], [pages, needle, first]);
  return <section aria-label={tr("SRD-Volltext", "SRD full text")}>
    <div className="rules-bar">
      <input type="search" aria-label={tr("SRD-Volltext durchsuchen", "Search full SRD text")}
        placeholder={tr("Regeltext, z. B. Tiergestalt", "Rule text, e.g. Wild Shape")}
        value={query} onChange={e => { setQuery(e.target.value); setLimit(batch); }} />
      <span className="muted" role="status">{!needle ? sections.length + tr(" Kapitel", " chapters")
        : error ? tr("Laden fehlgeschlagen. Bitte neu laden.", "Could not load. Please reload the page.")
        : !pages ? tr("Lädt …", "Loading …") : hits.length === 0 ? tr("Keine Treffer.", "No results.")
        : hits.length === 1 ? tr("1 Seite", "1 page") : hits.length + tr(" Seiten", " pages")}</span>
    </div>
    <p className="muted small">{needle
      ? tr("Erster Treffer pro Seite. Für Tabellen und vollständigen Kontext die PDF-Seite öffnen.",
        "First match on each page. Open the PDF page for tables and full context.")
      : tr("Die Kapitel führen zur jeweiligen Seite im offiziellen PDF. Die Suche umfasst den gesamten deutschen Regeltext.",
        "Chapters link to the corresponding page in the official PDF. Search covers the full English rules text.")}</p>
    <div className="rules-list">
      {!needle ? sections.map(({ page, name }) =>
        <a className="card rules-entry-head" key={page} href={source.pdf + "#page=" + page} target="_blank" rel="noreferrer">
          <strong>{name}</strong><span className="muted">{tr("Seite", "Page")} {page} ↗</span>
        </a>) : hits.slice(0, limit).map(({ page, text, at }) => {
          const start = Math.max(0, at - 90);
          const end = at + needle.length;
          const chapter = sections.findLast(s => s.page <= page)!;
          return <article className="card rules-entry" key={page}>
            <a className="rules-entry-head" href={source.pdf + "#page=" + page} target="_blank" rel="noreferrer">
              <strong>{chapter.name} · {tr("Seite", "Page")} {page} ↗</strong>
            </a>
            <div className="rules-entry-body"><p lang={locale}>{start > 0 && "…"}{text.slice(start, at)}<mark>{text.slice(at, end)}</mark>{text.slice(end, end + 155)}{text.length > end + 155 && "…"}</p></div>
          </article>;
        })}
    </div>
    {hits.length > limit && <button onClick={() => setLimit(limit + batch)}>{tr("Mehr anzeigen", "Show more")}</button>}
    <Source edition={edition} />
  </section>;
}

export function CatalogSearch({ edition }: { edition: Ruleset }) {
  // The canonical English catalog stays mounted; itemText reads the localized display copy.
  const { data, error } = useSrdSnapshot(edition, "en", loadItemCatalog);
  const locale = getLocale();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [limit, setLimit] = useState(batch);
  const rows = useMemo(() => {
    if (!data) return;
    const collator = new Intl.Collator(formatLocale(locale));
    return data.items.map(original => {
      const item = itemText(original, edition);
      const label = ITEM_CATEGORIES.find(c => c.id === item.category)?.label;
      const meta = [label, item.magic?.type, statLine(item, edition)].filter(Boolean).join(" · ");
      return { item, meta, search: normalize(item.name + " " + meta) };
    }).sort((a, b) => collator.compare(a.item.name, b.item.name));
  }, [data, edition, locale]);
  const needle = normalize(query.trim());
  const found = rows?.filter(({ item, search }) => (!category || category === item.category) && search.includes(needle)) ?? [];
  return <section aria-label={tr("SRD-Gegenstände", "SRD items")}>
    <div className="rules-bar rules-filter">
      <input type="search" aria-label={tr("Gegenstände durchsuchen", "Search items")}
        placeholder={tr("Name, Seltenheit oder Eigenschaft", "Name, rarity or property")}
        value={query} onChange={e => { setQuery(e.target.value); setLimit(batch); }} />
      <select aria-label={tr("Kategorie", "Category")} value={category} onChange={e => { setCategory(e.target.value); setLimit(batch); }}>
        <option value="">{tr("Alle Kategorien", "All categories")}</option>
        {ITEM_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
      </select>
      <span role="status" className="muted">{error ? tr("Laden fehlgeschlagen. Bitte neu laden.", "Could not load. Please reload the page.")
        : !rows ? tr("Lädt …", "Loading …")
        : (found.length === 1 ? tr("1 Eintrag", "1 entry") : found.length + tr(" Einträge", " entries")) + " · SRD " + srdSource(edition).version}</span>
    </div>
    <ItemRequest edition={edition} query={query} />
    <div className="rules-list">
      {found.slice(0, limit).map(({ item, meta }) => <details className="card rules-entry" key={item.id}>
        <summary className="rules-entry-head"><strong>{item.name}</strong><span className="muted">{meta}</span></summary>
        <div className="rules-entry-body"><p lang={locale}>{item.text || tr("Keine zusätzliche Beschreibung im Katalog.", "No additional description in the catalog.")}</p></div>
      </details>)}
    </div>
    {found.length > limit && <button onClick={() => setLimit(limit + batch)}>{tr("Mehr anzeigen", "Show more")}</button>}
    <Source edition={edition} />
  </section>;
}
