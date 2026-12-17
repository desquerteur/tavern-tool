import { useConfirm } from "../components/useConfirm";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { onSnapshot } from "firebase/firestore";
import { login } from "../lib/firebase";
import { useUser } from "../lib/useUser";
import { charactersRef, removeCharacter } from "../lib/characters";
import type { Character } from "../lib/types";
import { classMeta } from "../data/classMeta";
import { DEMO_CHARACTER } from "../data/demo";
import { PortraitImage } from "../components/PortraitImage";
import "./Character.css";

/** Portrait circle in the class color with the class icon. */
function Portrait({ className, size = 64, c }: { className?: string; size?: number; c?: Character }) {
  const meta = classMeta(className);
  return (
    <span className="mc-portrait" style={{ background: meta.color, width: size, height: size, fontSize: size * 0.45 }} aria-hidden>
      <PortraitImage uid={c?.ownerId} charId={c?.id} rev={c?.portraitRev ?? 0}>{meta.icon}</PortraitImage>
    </span>
  );
}

function CharacterCard({ c, demo, onDelete }: { c: Character; demo?: boolean; onDelete?: () => void }) {
  const navigate = useNavigate();
  const sheet = `/sheet/${c.id}`;
  return (
    <article className="mc-card" style={{ ["--cls" as string]: classMeta(c.className).color }}>
      <Link to={sheet} className="mc-card-body">
        <Portrait className={c.className} c={demo ? undefined : c} />
        <div className="mc-card-text">
          <h3>{c.name || "Unbenannt"}</h3>
          <div className="mc-line">Level {c.level} · {c.species} · {c.className}</div>
          {c.subclass && <div className="mc-sub">{c.subclass}</div>}
          {demo && <span className="mc-badge">Demo</span>}
          {!demo && c.campaignId && <span className="mc-badge" style={{ background: "var(--accent)", color: "#fff" }}>In Kampagne</span>}
        </div>
      </Link>
      <div className="mc-card-stats">
        <span><small>HP</small>{c.currentHp}/{c.maxHp}</span>
        <span><small>AC</small>{c.ac}</span>
        <span><small>Speed</small>{c.speed} ft</span>
      </div>
      <div className="mc-actions">
        <button className="ghost" onClick={() => navigate(sheet)}>Ansehen</button>
        {demo ? (
          <button className="ghost" onClick={() => navigate("/builder")}>Eigenen bauen</button>
        ) : (<>
          <button className="ghost" onClick={() => navigate(`/builder/${c.id}`)}>Bearbeiten</button>
          {c.campaignId
            ? <button className="ghost" title="Zur Kampagne" onClick={() => navigate(`/campaigns/${c.campaignId}`)}>Kampagne</button>
            : <button className="ghost" title="Zu Kampagne hinzufügen" aria-label="Zu Kampagne hinzufügen"
                onClick={() => navigate(`/join?character=${encodeURIComponent(c.id ?? "")}`)}>+ Kampagne</button>}
          <button className="ghost mc-del" onClick={onDelete}>Löschen</button>
        </>)}
      </div>
    </article>
  );
}

export default function Characters() {
  const user = useUser();
  const navigate = useNavigate();
  const [list, setList] = useState<Character[]>();
  const ask = useConfirm([user?.uid, list]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    return onSnapshot(
      charactersRef(user.uid),
      (snap) => setList(
        snap.docs.map((d) => ({ ...(d.data() as Character), id: d.id }))
          .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0)),
      ),
      (e) => setError(e.message),
    );
  }, [user]);

  async function remove(c: Character) {
    if (!user || !c.id) return;
    if (!await ask("Charakter löschen", `„${c.name}“ wirklich löschen? Das kann nicht rückgängig gemacht werden.`, true)) return;
    try { await removeCharacter(user.uid, c.id); } catch (e) { setError((e as Error).message); }
  }

  if (user === undefined) return <div className="mc-page muted">Lädt…</div>;

  if (user === null) {
    return (
      <div className="mc-page">
        <section className="mc-hero">
          <div className="mc-hero-text">
            <span className="mc-kicker">Kostenlos · Open Source · SRD 5.2</span>
            <h1>Deine Helden. Dein Tisch.</h1>
            <p>Erstelle Charaktere in wenigen Minuten, spiele mit digitalem Charakterbogen und leite Kampagnen – am Handy wie am PC.</p>
            <ul className="mc-features">
              <li><span>🧙</span><div><strong>Charakter-Builder</strong><small>Klasse, Spezies, Attribute und Ausrüstung Schritt für Schritt.</small></div></li>
              <li><span>📜</span><div><strong>Interaktiver Bogen</strong><small>Würfeln per Tipp, Hit Points, Spell Slots und Inventar.</small></div></li>
              <li><span>🏰</span><div><strong>Kampagnen</strong><small>Gruppe einladen, Initiative, Karten und gemeinsames Inventar.</small></div></li>
            </ul>
            <button className="primary mc-google" onClick={login}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
                <circle cx="12" cy="12" r="11" fill="#fff" />
                <text x="12" y="16.5" textAnchor="middle" fontSize="13" fontWeight="700" fontFamily="Roboto, sans-serif" fill="var(--accent)">G</text>
              </svg>
              Mit Google anmelden
            </button>
          </div>
          <div className="mc-hero-demo">
            <div className="mc-label">Ausprobieren ohne Anmeldung</div>
            <CharacterCard c={DEMO_CHARACTER} demo />
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="mc-page">
      <header className="mc-head">
        <div>
          <h1>Meine Charaktere</h1>
          <div className="mc-count">{list ? `${list.length} ${list.length === 1 ? "Charakter" : "Charaktere"}` : "…"}</div>
        </div>
        <button className="primary" onClick={() => navigate("/builder")}>Charakter erstellen</button>
      </header>
      {error && <p className="chr-error">Fehler: {error}</p>}
      {!list && !error && <p className="muted">Lädt…</p>}
      {list?.length === 0 && (
        <div className="mc-empty card">
          <Portrait className="Fighter" size={72} />
          <h2>Noch keine Charaktere</h2>
          <p className="muted">Starte mit dem Builder oder sieh dir zuerst den Demo-Charakter an.</p>
          <div className="row mc-empty-actions">
            <button className="primary" onClick={() => navigate("/builder")}>Ersten Charakter erstellen</button>
            <button onClick={() => navigate("/sheet/demo")}>Demo ansehen</button>
          </div>
        </div>
      )}
      <div className="mc-grid">
        {list?.map((c) => <CharacterCard key={c.id} c={c} onDelete={() => remove(c)} />)}
      </div>
    </div>
  );
}
