import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useUser } from "../lib/useUser";
import { CONTENT_TYPES, TYPE_LABELS, entryText, listPacks, loadEntries, type ContentEntry } from "../lib/contentPacks";
import { RULESETS, fitsRuleset, normalizeRuleset, useRules, type RulesEngine, type Ruleset } from "../rules";
import { srdSource } from "../lib/useSrdSnapshot";
import { formatLocale, tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { summaryText } from "../i18n/summaries";
import { spellText } from "../i18n/reference";
import { ABILITY_NAMES } from "../data/srd";
import MonsterReference from "./MonsterReference";
import { BookSearch, CatalogSearch } from "./SrdSearch";
import "./Rules.css";

export default function Rules() {
  const TABS = [
    ["rules", tr("Regeln", "Rules")], ["spells", tr("Zauber", "Spells")], ["monsters", tr("Monster", "Monsters")],
    ["items", tr("Gegenstände", "Items")], ["classes", tr("Klassen", "Classes")], ["species", tr("Spezies", "Species")],
    ["backgrounds", tr("Hintergründe", "Backgrounds")], ["feats", tr("Talente", "Feats")], ["conditions", tr("Zustände", "Conditions")],
  ];
  const [params, setParams] = useSearchParams();
  const edition = normalizeRuleset(params.get("edition"));
  const mine = params.get("view") === "mine";
  const tab = TABS.find(([id]) => id === params.get("tab"))?.[0] ?? "rules";
  const tabsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    tabsRef.current?.querySelector("[aria-pressed='true']")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [tab, mine]);
  const bookSource = srdSource(edition);
  const editionLabel = "SRD " + bookSource.version;

  return (
    <div className="page rules-page">
      <div className="rules-bar">
        <label>{tr("Regelwerk", "Ruleset")}{" "}
          <select aria-label={tr("Regelwerk", "Ruleset")} value={edition} onChange={(e) => {
            const next = new URLSearchParams(params);
            next.set("edition", e.target.value);
            next.delete("hash");
            setParams(next);
          }}>
            {RULESETS.map((r) => <option key={r.id} value={r.id}>{tr("Regeln ", "Rules ") + r.year + " (SRD " + srdSource(r.id).version + ")"}</option>)}
          </select>
        </label>
        <a className="rules-open" href={bookSource.pdf} target="_blank" rel="noreferrer">{tr(`Offizielles ${editionLabel} öffnen ↗`, `Open official ${editionLabel} ↗`)}</a>
      </div>
      <div className="tabs rules-tabs" ref={tabsRef}>
        {TABS.map(([id, label]) => (
          <button key={id} className={!mine && id === tab ? "active" : ""} aria-pressed={!mine && id === tab}
            onClick={() => setParams({ edition, tab: id })}>
            {id === "species" && edition === "5e-2014" ? tr("Völker", "Races") : label}
          </button>
        ))}
        <button className={mine ? "active" : ""} aria-pressed={mine} onClick={() => setParams({ edition, view: "mine" })}>★ {tr("Meine Inhalte", "My content")}</button>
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
  return ready ? <Reference rules={rules} tab={tab} /> : <p className="muted" role="status">{tr("Lädt …", "Loading…")}</p>;
}

function entryCount(n: number) {
  return n === 1 ? tr("1 Eintrag", "1 entry") : n.toLocaleString(formatLocale()) + tr(" Einträge", " entries");
}

function Reference({ rules, tab }: { rules: RulesEngine; tab: string }) {
  const [query, setQuery] = useState("");
  const label = (name: string) => term(name, rules.id);
  const summary = (value: string) => summaryText(value, rules.id);
  type Entry = { key: string; name: string; summary: string; meta?: string; alias?: string };
  // Only materialize the selected tab. In particular, do not fetch spell text for the class list.
  const entries: Entry[] = tab === "spells" ? rules.spells.map(original => {
    const s = spellText(original, rules.id);
    return {
      key: original.name, name: s.name, alias: original.name === "Light" ? tr("Licht", "Light") : undefined,
      meta: [s.level ? tr("Grad ", "Level ") + s.level : tr("Zaubertrick", "Cantrip"), s.school, s.castingTime, s.range, s.duration].join(" · "),
      summary: [s.components, s.material, s.description, s.higherLevels].filter(Boolean).join("\n\n"),
    };
  }) : tab === "classes" ? rules.classes.map(c => ({
    key: c.name, name: label(c.name), meta: tr("W", "d") + c.hitDie + " · " + label(c.primary),
    summary: rules.featuresFor(c.name, 20, rules.subclassOf(c.name))
      .map(f => tr("Stufe ", "Level ") + f.level + " · " + label(f.name) + (f.summary ? " — " + summary(f.summary) : "")).join("\n\n"),
  })) : tab === "species" ? rules.species.map(s => ({
    key: s.name, name: label(s.name), meta: s.speed + tr(" Fuß", " ft"), summary: s.traits.map(label).join("\n"),
  })) : tab === "backgrounds" ? rules.backgrounds.map(b => ({
    key: b.name, name: label(b.name),
    summary: [...b.skills, ...b.abilities.map(a => ABILITY_NAMES[a]), b.feat].filter(Boolean).map(label).join(" · "),
  })) : (tab === "feats" ? rules.feats : rules.conditions).map(f => ({
    key: f.name, name: label(f.name), summary: summary(f.summary),
  }));
  const q = query.trim().toLocaleLowerCase(formatLocale());
  const filtered = entries.filter(e => [e.name, e.alias, e.key].some(v => v?.toLocaleLowerCase(formatLocale()).includes(q)))
    .sort((a, b) => a.name.localeCompare(b.name, formatLocale()));
  return <>
    <div className="rules-bar">
      <input type="search" aria-label={tr("SRD-Einträge filtern", "Filter SRD entries")} placeholder={tr("Name filtern …", "Filter by name…")} value={query} onChange={(e) => setQuery(e.target.value)} />
      <span className="muted">{entryCount(filtered.length)} · {rules.srd}</span>
    </div>
    <div className="rules-list">
      {filtered.map((e) => <details className="card rules-entry" key={e.key}>
        <summary className="rules-entry-head"><strong>{e.name}</strong>{e.meta && <span className="muted">{e.meta}</span>}</summary>
        <div className="rules-entry-body"><p>{e.summary || tr("Details im offiziellen SRD.", "See the official SRD for details.")}</p></div>
      </details>)}
    </div>
  </>;
}

// Imported values are player content; translate only known metadata field names.
const fieldNames: Record<string, [string, string]> = {
  Zeitaufwand: ["Zeitaufwand", "Casting time"], Reichweite: ["Reichweite", "Range"],
  Komponenten: ["Komponenten", "Components"], Dauer: ["Dauer", "Duration"], Größe: ["Größe", "Size"],
  Typ: ["Typ", "Type"], AC: ["RK", "AC"], HP: ["TP", "HP"], Speed: ["Bewegungsrate", "Speed"],
  Werte: ["Werte", "Ability scores"], Saves: ["Rettungswürfe", "Saves"], Skills: ["Fertigkeiten", "Skills"],
  Senses: ["Sinne", "Senses"], Languages: ["Sprachen", "Languages"], "Hit Die": ["Trefferwürfel", "Hit Die"],
  Klasse: ["Klasse", "Class"], "Unterart von": ["Unterart von", "Subrace of"], Seltenheit: ["Seltenheit", "Rarity"],
  Attunement: ["Einstimmung", "Attunement"], Gewicht: ["Gewicht", "Weight"], Wert: ["Wert", "Value"],
  Schaden: ["Schaden", "Damage"],
};

function MyContent({ edition }: { edition: Ruleset }) {
  const user = useUser();
  const uid = user?.uid;
  const [entries, setEntries] = useState<ContentEntry[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [limit, setLimit] = useState(100);

  useEffect(() => {
    if (!uid) return;
    let alive = true;
    setEntries(null);
    setLoadFailed(false);
    (async () => {
      const packs = await listPacks(uid);
      const all = (await Promise.all(packs.map((p) => loadEntries(uid, p.id)))).flat();
      all.sort((a, b) => a.name.localeCompare(b.name));
      if (alive) setEntries(all);
    })().catch(() => { if (alive) setLoadFailed(true); });
    return () => { alive = false; };
  }, [uid]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (entries ?? []).filter((e) => fitsRuleset(e.source, edition) && (!type || e.type === type) && (!q || e.name.toLowerCase().includes(q)));
  }, [entries, search, type, edition]);

  if (user === null) return <p className="card">{tr("Melde dich an, um deine importierten Inhalte zu sehen.", "Sign in to see your imported content.")}</p>;
  if (loadFailed) return <p className="content-error" role="alert">{tr("Deine importierten Inhalte konnten nicht geladen werden. Lade die Seite erneut.", "Could not load your imported content. Reload the page to try again.")}</p>;
  if (!entries) return <p className="muted">{tr("Lädt …", "Loading…")}</p>;
  if (!entries.length) return <p className="card">{tr("Noch keine Inhalte. ", "No content yet. ")}<Link to="/content">{tr("Inhalte importieren", "Import content")}</Link></p>;

  const reset = () => { setOpen(null); setLimit(100); };

  return (
    <div>
      <div className="rules-bar rules-filter">
        <input type="search" aria-label={tr("Importierte Einträge filtern", "Filter imported entries")} placeholder={tr("Name filtern …", "Filter by name…")} value={search} onChange={(e) => { setSearch(e.target.value); reset(); }} />
        <select aria-label={tr("Inhaltstyp", "Content type")} value={type} onChange={(e) => { setType(e.target.value); reset(); }}>
          <option value="">{tr("Alle Typen", "All types")}</option>
          {CONTENT_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
        </select>
        <span className="muted">{entryCount(filtered.length)}</span>
        <Link to="/content">{tr("Pakete verwalten", "Manage packs")}</Link>
      </div>
      <div className="rules-list">
      {filtered.slice(0, limit).map((e, i) => (
        <div className="card rules-entry" key={`${e.type}-${e.name}-${e.source}-${i}`}>
          <button className="rules-entry-head" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
            <strong>{e.name}</strong>
            <span className="muted">
              {[
                TYPE_LABELS[e.type],
                e.level !== undefined ? (e.level === 0 ? tr("Zaubertrick", "Cantrip") : tr("Grad ", "Level ") + e.level) : "",
                e.school,
                e.cr !== undefined ? tr("HG ", "CR ") + e.cr : "",
                e.source,
              ].filter(Boolean).join(" · ")}
            </span>
          </button>
          {open === i && (
            <div className="rules-entry-body">
              {Object.entries(e.info).map(([k, v]) => <div key={k}><span className="muted">{Object.hasOwn(fieldNames, k) ? tr(...fieldNames[k]) : k}:</span> {v}</div>)}
              <p>{entryText(e) || tr("Kein Beschreibungstext.", "No description.")}</p>
            </div>
          )}
        </div>
      ))}
      </div>
      {filtered.length > limit && <button onClick={() => setLimit(limit + 100)}>{tr("Mehr anzeigen", "Show more")}</button>}
    </div>
  );
}
