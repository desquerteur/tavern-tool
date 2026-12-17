import { useState } from "react";
import { Link } from "react-router-dom";
import { getLocale, tr, type Locale } from "../i18n/locale";
import { srdSource, useSrdSnapshot } from "../lib/useSrdSnapshot";
import type { Ruleset } from "../rules";

interface Monster {
  id: string;
  name: string;
  classification: string;
  cr: string;
  page: number;
  statBlock: string;
}

const datasets = {
  de: {
    "5e-2014": () => import("../data/officialSrd/de/monsters-5e-2014.json"),
    "5e-2024": () => import("../data/officialSrd/de/monsters-5e-2024.json"),
  },
  en: {
    "5e-2014": () => import("../data/officialSrd/monsters-5e-2014.json"),
    "5e-2024": () => import("../data/officialSrd/monsters-5e-2024.json"),
  },
};

async function loadMonsters(edition: Ruleset, locale: Locale): Promise<Monster[]> {
  const { default: data } = await datasets[locale][edition]();
  if (data.edition !== edition || data.version !== srdSource(edition, locale).version || !data.monsters.length) {
    throw new Error("Monster dataset does not match the selected edition");
  }
  // The English SRD 5.1 puts a separate insect sidebar below the ravens on
  // p. 391. Keep it in page search, and leave the giant rat's own variant intact.
  if (edition === "5e-2014" && locale === "en") {
    return data.monsters.map(monster => monster.id === "swarmofravens"
      ? { ...monster, statBlock: monster.statBlock.split("\nVariant: Insect Swarms\n", 1)[0] }
      : monster);
  }
  return data.monsters;
}

const PAGE_SIZE = 25;
const SECTION_LABELS = new Set(["Traits", "Actions", "Bonus Actions", "Reactions",
  "Legendary Actions", "Lair Actions", "Regional Effects",
  "Merkmale", "Aktionen", "Bonusaktionen", "Reaktionen", "Legendäre Aktionen"]);

function MonsterStatBlock({ text }: { text: string }) {
  const sections: { title?: string; lines: string[] }[] = [{ lines: [] }];
  for (const line of text.split("\n")) {
    if (SECTION_LABELS.has(line)) sections.push({ title: line, lines: [] });
    else sections.at(-1)!.lines.push(line);
  }
  return <div lang={getLocale()} className="monster-stat-block">
    {sections.map(({ title, lines }, index) => (
      <div key={index}>
        {title && <h3>{title}</h3>}
        {lines.length > 0 && <p>{lines.join("\n")}</p>}
      </div>
    ))}
  </div>;
}

export default function MonsterReference({ edition }: { edition: Ruleset }) {
  const locale = getLocale();
  const source = srdSource(edition, locale);
  const { data: monsters, error } = useSrdSnapshot(edition, locale, loadMonsters);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const needle = query.trim().normalize().toLowerCase();
  const matches = monsters?.filter((monster) =>
    monster.name.toLowerCase().includes(needle) || monster.classification.toLowerCase().includes(needle));

  return (
    <section aria-label={tr("Offizielles Monster-Nachschlagewerk", "Official monster reference")}>
      <p className="muted small">
        {tr("Spielwerte aus dem SRD", "Stat blocks from SRD")} {source.version} ·{" "}
        <Link to="/about">{tr("CC BY 4.0 und Quellen", "CC BY 4.0 and sources")}</Link>
      </p>
      <div className="rules-bar">
        <input type="search" aria-label={tr("Monster nach Name oder Typ filtern", "Filter monsters by name or type")}
          placeholder={tr("Name oder Typ filtern …", "Filter by name or type …")}
          value={query} onChange={(event) => { setQuery(event.target.value); setLimit(PAGE_SIZE); }} />
        {matches && <span className="muted" role="status">{matches.length} {tr("Monster", matches.length === 1 ? "monster" : "monsters")} · SRD {source.version}</span>}
      </div>
      {error ? (
        <div className="card">
          <p role="alert">{tr("Das Monster-Nachschlagewerk konnte nicht geladen werden.", "Could not load the monster reference.")}</p>
          <button onClick={() => window.location.reload()}>{tr("Seite neu laden", "Reload page")}</button>
        </div>
      ) : !matches ? (
        <p className="muted" role="status">{tr("Monster werden geladen …", "Loading monsters …")}</p>
      ) : (
        <>
          {!matches.length && <p className="card">{tr("Keine Monster gefunden.", "No monsters found.")}</p>}
          <div className="rules-list">
            {matches.slice(0, limit).map((monster) => (
              <details className="card rules-entry" key={monster.id} open={expanded.has(monster.id)}
                onToggle={event => {
                  const open = event.currentTarget.open;
                  setExpanded(previous => {
                    if (open === previous.has(monster.id)) return previous;
                    const next = new Set(previous);
                    if (open) next.add(monster.id);
                    else next.delete(monster.id);
                    return next;
                  });
                }}>
                <summary className="rules-entry-head">
                  <strong>{monster.name}</strong>
                  <span className="muted">{monster.classification} · {tr("HG", "CR")} {monster.cr}</span>
                </summary>
                <div className="rules-entry-body">
                  <MonsterStatBlock text={monster.statBlock} />
                  <p className="small"><a href={source.pdf + "#page=" + monster.page} target="_blank" rel="noreferrer">
                    SRD {source.version} · {tr("Seite", "Page")} {monster.page} ↗
                  </a></p>
                </div>
              </details>
            ))}
          </div>
          {matches.length > limit && <button onClick={() => setLimit(limit + PAGE_SIZE)}>{tr("Mehr anzeigen", "Show more")}</button>}
        </>
      )}
    </section>
  );
}
