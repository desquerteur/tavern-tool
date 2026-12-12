import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useUser } from "../lib/useUser";
import { CONTENT_TYPES, TYPE_LABELS, listPacks, loadEntries, type ContentEntry } from "../lib/contentPacks";
import { RULESETS, fitsRuleset, normalizeRuleset, useRules, type RulesEngine, type Ruleset } from "../rules";
import sources from "../data/officialSrd/sources.json";
import MonsterReference from "./MonsterReference";
import { BookSearch, CatalogSearch } from "./SrdSearch";
import "./Rules.css";

const SRD = "https://dnd.wizards.com/resources/systems-reference-document";
const TABS = [
  ["rules", "Regeln"], ["spells", "Zauber"], ["monsters", "Monster"], ["items", "Gegenstände"],
  ["classes", "Klassen"], ["species", "Spezies"], ["backgrounds", "Hintergründe"],
  ["feats", "Talente"], ["conditions", "Bedingungen"],
];

export default function Rules() {
  const [params, setParams] = useSearchParams();
  const edition = normalizeRuleset(params.get("edition"));
  const mine = params.get("view") === "mine";
  const tab = TABS.find(([id]) => id === params.get("tab"))?.[0] ?? "rules";
  const tabsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    tabsRef.current?.querySelector("[aria-pressed='true']")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [tab, mine]);
  const bookSource = !mine && ["monsters", "rules", "items"].includes(tab) ? sources[edition] : undefined;
  const editionLabel = bookSource ? "SRD " + bookSource.version : RULESETS.find((r) => r.id === edition)!.srd;

  return (
    <div className="page rules-page">
      <div className="rules-bar">
        <label>Regelwerk{" "}
          <select aria-label="Regelwerk" value={edition} onChange={(e) => {
            const next = new URLSearchParams(params);
            next.set("edition", e.target.value);
            next.delete("hash");
            setParams(next);
          }}>
            {RULESETS.map((r) => <option key={r.id} value={r.id}>{bookSource ? "Regeln " + r.year + " (SRD " + sources[r.id].version + ")" : r.label}</option>)}
          </select>
        </label>
        <a className="rules-open" href={bookSource?.pdf ?? SRD} target="_blank" rel="noreferrer">Offizielles {editionLabel} öffnen ↗</a>
      </div>
      <div className="tabs rules-tabs" ref={tabsRef}>
        {TABS.map(([id, label]) => (
          <button key={id} className={!mine && id === tab ? "active" : ""} aria-pressed={!mine && id === tab}
            onClick={() => setParams({ edition, tab: id })}>
            {id === "species" && edition === "5e-2014" ? "Völker" : label}
          </button>
        ))}
        <button className={mine ? "active" : ""} aria-pressed={mine} onClick={() => setParams({ edition, view: "mine" })}>★ Meine Inhalte</button>
      </div>
      {mine ? <MyContent key={edition} edition={edition} /> : tab === "rules"
        ? <BookSearch key={edition} edition={edition} /> : tab === "items"
        ? <CatalogSearch key={edition} edition={edition} /> : tab === "monsters"
        ? <MonsterReference key={edition} edition={edition} /> : <EditionReference key={edition + tab} edition={edition} tab={tab} />}
    </div>
  );
}

function EditionReference({ edition, tab }: { edition: Ruleset; tab: string }) {
  const { rules, ready } = useRules(edition);
  return ready ? <Reference rules={rules} tab={tab} /> : <p className="muted" role="status">Lädt …</p>;
}

function Reference({ rules, tab }: { rules: RulesEngine; tab: string }) {
  const [query, setQuery] = useState("");
  const lists: Record<string, { name: string; summary: string; meta?: string }[]> = {
    spells: rules.spells.map((s) => ({
      name: s.name, meta: [s.level ? `Grad ${s.level}` : "Cantrip", s.school, s.castingTime, s.range, s.duration].join(" · "),
      summary: [s.components, s.material, s.description, s.higherLevels].filter(Boolean).join("\n\n"),
    })),
    classes: rules.classes.map((c) => ({ name: c.name, meta: `d${c.hitDie} · ${c.primary}`,
      summary: rules.featuresFor(c.name, 20, rules.subclassOf(c.name))
        .map((f) => `Level ${f.level} · ${f.name}${f.summary ? ` — ${f.summary}` : ""}`).join("\n\n") })),
    species: rules.species.map((s) => ({ name: s.name, meta: `${s.speed} ft`, summary: s.traits.join("\n") })),
    backgrounds: rules.backgrounds.map((b) => ({ name: b.name, summary: [...b.skills, ...b.abilities, b.feat].filter(Boolean).join(" · ") })),
    feats: rules.feats,
    conditions: rules.conditions,
  };
  const entries = lists[tab];
  if (!entries) return <p className="card">Dieses Kapitel ist nicht im lokalen Nachschlagewerk enthalten. Nutze das offizielle {rules.srd}.</p>;
  const filtered = entries.filter((e) => e.name.toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <div className="rules-bar">
      <input type="search" aria-label="SRD-Einträge filtern" placeholder="Name filtern …" value={query} onChange={(e) => setQuery(e.target.value)} />
      <span className="muted">{filtered.length} Einträge · {rules.srd}</span>
    </div>
    <div className="rules-list">
      {filtered.map((e) => <details className="card rules-entry" key={e.name}>
        <summary className="rules-entry-head"><strong>{e.name}</strong>{e.meta && <span className="muted">{e.meta}</span>}</summary>
        <div className="rules-entry-body"><p>{e.summary || "Details im offiziellen SRD."}</p></div>
      </details>)}
    </div>
  </>;
}

function MyContent({ edition }: { edition: Ruleset }) {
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
    return (entries ?? []).filter((e) => fitsRuleset(e.source, edition) && (!type || e.type === type) && (!q || e.name.toLowerCase().includes(q)));
  }, [entries, search, type, edition]);

  if (user === null) return <p className="card">Melde dich an, um deine importierten Inhalte zu sehen.</p>;
  if (error) return <p className="content-error">{error}</p>;
  if (!entries) return <p className="muted">Lädt …</p>;
  if (!entries.length) return <p className="card">Noch keine Inhalte. <Link to="/content">Inhalte importieren</Link></p>;

  const reset = () => { setOpen(null); setLimit(100); };

  return (
    <div>
      <div className="rules-bar rules-filter">
        <input type="search" aria-label="Importierte Einträge filtern" placeholder="Name filtern …" value={search} onChange={(e) => { setSearch(e.target.value); reset(); }} />
        <select aria-label="Inhaltstyp" value={type} onChange={(e) => { setType(e.target.value); reset(); }}>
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
