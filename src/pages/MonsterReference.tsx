import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { Ruleset } from "../rules";
import sources from "../data/officialSrd/sources.json";

interface Monster {
  id: string;
  name: string;
  classification: string;
  cr: string;
  page: number;
  statBlock: string;
}

const datasets = {
  "5e-2014": () => import("../data/officialSrd/monsters-5e-2014.json"),
  "5e-2024": () => import("../data/officialSrd/monsters-5e-2024.json"),
} satisfies Record<Ruleset, () => Promise<{ default: {
  edition: string; version: string; monsters: Monster[];
} }>>;

const PAGE_SIZE = 25;
const SECTION_LABELS = new Set(["Traits", "Actions", "Bonus Actions", "Reactions",
  "Legendary Actions", "Lair Actions", "Regional Effects"]);

function MonsterStatBlock({ text }: { text: string }) {
  const sections: { title?: string; lines: string[] }[] = [{ lines: [] }];
  for (const line of text.split("\n")) {
    if (SECTION_LABELS.has(line)) sections.push({ title: line, lines: [] });
    else sections.at(-1)!.lines.push(line);
  }
  return <div lang="en" className="monster-stat-block">
    {sections.map(({ title, lines }, index) => (
      <div key={index}>
        {title && <h3>{title}</h3>}
        {lines.length > 0 && <p>{lines.join("\n")}</p>}
      </div>
    ))}
  </div>;
}

export default function MonsterReference({ edition }: { edition: Ruleset }) {
  const [monsters, setMonsters] = useState<Monster[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const source = sources[edition];

  useEffect(() => {
    let current = true;
    datasets[edition]().then(({ default: data }) => {
      if (data.edition !== edition || data.version !== sources[edition].version || !data.monsters.length) {
        throw new Error("Monster dataset does not match the selected edition");
      }
      if (current) setMonsters(data.monsters);
    }).catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [edition]);

  const needle = query.trim().toLowerCase();
  const matches = monsters?.filter((monster) =>
    monster.name.toLowerCase().includes(needle) || monster.classification.toLowerCase().includes(needle));

  return (
    <section aria-label="Offizielles Monster-Nachschlagewerk">
      <p className="muted small">
        Englische Statblocks aus dem SRD {source.version} ·{" "}<Link to="/about">CC BY 4.0 und Quellen</Link>
      </p>
      {failed ? (
        <div className="card">
          <p role="alert">Das Monster-Nachschlagewerk konnte nicht geladen werden.</p>
          <button onClick={() => window.location.reload()}>Seite neu laden</button>
        </div>
      ) : !matches ? (
        <p className="muted" role="status">Monster werden geladen …</p>
      ) : (
        <>
          <div className="rules-bar">
            <input type="search" aria-label="Monster nach Name oder Typ filtern" placeholder="Name oder Typ filtern …"
              value={query} onChange={(event) => { setQuery(event.target.value); setLimit(PAGE_SIZE); }} />
            <span className="muted" role="status">{matches.length} Monster · SRD {source.version}</span>
          </div>
          {!matches.length && <p className="card">Keine Monster gefunden.</p>}
          <div className="rules-list">
            {matches.slice(0, limit).map((monster) => (
              <details className="card rules-entry" key={monster.id}>
                <summary className="rules-entry-head">
                  <strong>{monster.name}</strong>
                  <span className="muted">{monster.classification} · CR {monster.cr}</span>
                </summary>
                <div className="rules-entry-body">
                  <MonsterStatBlock text={monster.statBlock} />
                  <p className="small"><a href={source.pdf + "#page=" + monster.page} target="_blank" rel="noreferrer">
                    SRD {source.version} · Seite {monster.page} ↗
                  </a></p>
                </div>
              </details>
            ))}
          </div>
          {matches.length > limit && <button onClick={() => setLimit(limit + PAGE_SIZE)}>Mehr anzeigen</button>}
        </>
      )}
    </section>
  );
}
