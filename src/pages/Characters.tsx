import { useConfirm } from "../components/useConfirm";
import { formatLocale, tr } from "../i18n/locale";
import { characterText } from "../i18n/characterText";
import { getRuleset, useRules } from "../rules";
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
  const { rules, ready } = useRules(getRuleset(c));
  const label = (field: "species" | "className" | "subclass") => ready ? characterText(rules, field, c[field] ?? "", c.className) : c[field];
  const sheet = `/sheet/${c.id}`;
  return (
    <article className="mc-card" style={{ ["--cls" as string]: classMeta(c.className).color }}>
      <Link to={sheet} className="mc-card-body">
        <Portrait className={c.className} c={demo ? undefined : c} />
        <div className="mc-card-text">
          <h3>{c.name || tr("Unbenannt", "Unnamed")}</h3>
          <div className="mc-line">{tr("Stufe", "Level")} {c.level} · {label("species")} · {label("className")}</div>
          {c.subclass && <div className="mc-sub">{c.sporesPackId ? c.subclass : label("subclass")}</div>}
          {demo && <span className="mc-badge">{tr("Demo", "Demo")}</span>}
          {!demo && c.campaignId && <span className="mc-badge" style={{ background: "var(--accent)", color: "#fff" }}>{tr("In Kampagne", "In a campaign")}</span>}
        </div>
      </Link>
      <div className="mc-card-stats">
        <span><small>{tr("TP", "HP")}</small>{c.currentHp}/{c.maxHp}</span>
        <span><small>{tr("RK", "AC")}</small>{c.ac}</span>
        <span><small>{tr("Tempo", "Speed")}</small>{c.speed} {tr("Fuß", "ft")}</span>
      </div>
      <div className="mc-actions">
        <button className="ghost" onClick={() => navigate(sheet)}>{tr("Ansehen", "View")}</button>
        {demo ? (
          <button className="ghost" onClick={() => navigate("/builder")}>{tr("Eigenen bauen", "Create your own")}</button>
        ) : (<>
          <button className="ghost" onClick={() => navigate(`/builder/${c.id}`)}>{tr("Bearbeiten", "Edit")}</button>
          {c.campaignId
            ? <button className="ghost" title={tr("Zur Kampagne", "Open campaign")} onClick={() => navigate(`/campaigns/${c.campaignId}`)}>{tr("Kampagne", "Campaign")}</button>
            : <button className="ghost" title={tr("Zu Kampagne hinzufügen", "Add to campaign")} aria-label={tr("Zu Kampagne hinzufügen", "Add to campaign")}
                onClick={() => navigate(`/join?character=${encodeURIComponent(c.id ?? "")}`)}>{tr("+ Kampagne", "+ Campaign")}</button>}
          <button className="ghost mc-del" onClick={onDelete}>{tr("Löschen", "Delete")}</button>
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
  const [error, setError] = useState<"load" | "delete" | null>(null);

  useEffect(() => {
    if (!user) return;
    return onSnapshot(
      charactersRef(user.uid),
      (snap) => setList(
        snap.docs.map((d) => ({ ...(d.data() as Character), id: d.id }))
          .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0)),
      ),
      () => setError("load"),
    );
  }, [user]);

  async function remove(c: Character) {
    if (!user || !c.id) return;
    if (!await ask(tr("Charakter löschen", "Delete character"), tr(`„${c.name}“ wirklich löschen? Das kann nicht rückgängig gemacht werden.`, `Delete “${c.name}”? This cannot be undone.`), true)) return;
    try { await removeCharacter(user.uid, c.id); } catch { setError("delete"); }
  }

  if (user === undefined) return <div className="mc-page muted">{tr("Lädt…", "Loading…")}</div>;

  if (user === null) {
    return (
      <div className="mc-page">
        <section className="mc-hero">
          <div className="mc-hero-text">
            <span className="mc-kicker">{tr("Kostenlos · Open Source · SRD 5.2", "Free · Open source · SRD 5.2")}</span>
            <h1>{tr("Deine Helden. Dein Tisch.", "Your heroes. Your table.")}</h1>
            <p>{tr("Erstelle Charaktere in wenigen Minuten, spiele mit digitalem Charakterbogen und leite Kampagnen – am Handy wie am PC.", "Create characters in minutes, play with a digital character sheet and run campaigns on your phone or computer.")}</p>
            <ul className="mc-features">
              <li><span>🧙</span><div><strong>{tr("Charakter-Builder", "Character builder")}</strong><small>{tr("Klasse, Spezies, Attribute und Ausrüstung Schritt für Schritt.", "Choose a class, species, abilities and equipment step by step.")}</small></div></li>
              <li><span>📜</span><div><strong>{tr("Interaktiver Bogen", "Interactive sheet")}</strong><small>{tr("Würfeln per Tipp, Trefferpunkte, Zauberplätze und Inventar.", "Roll with a tap and track hit points, spell slots and inventory.")}</small></div></li>
              <li><span>🏰</span><div><strong>{tr("Kampagnen", "Campaigns")}</strong><small>{tr("Gruppe einladen, Initiative, Karten und gemeinsames Inventar.", "Invite your party, track initiative and share maps and inventory.")}</small></div></li>
            </ul>
            <button className="primary mc-google" onClick={login}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
                <circle cx="12" cy="12" r="11" fill="#fff" />
                <text x="12" y="16.5" textAnchor="middle" fontSize="13" fontWeight="700" fontFamily="Roboto, sans-serif" fill="var(--accent)">G</text>
              </svg>
              {tr("Mit Google anmelden", "Sign in with Google")}
            </button>
          </div>
          <div className="mc-hero-demo">
            <div className="mc-label">{tr("Ausprobieren ohne Anmeldung", "Try it without signing in")}</div>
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
          <h1>{tr("Meine Charaktere", "My characters")}</h1>
          <div className="mc-count">{list ? `${list.length.toLocaleString(formatLocale())} ${list.length === 1 ? tr("Charakter", "character") : tr("Charaktere", "characters")}` : "…"}</div>
        </div>
        <button className="primary" onClick={() => navigate("/builder")}>{tr("Charakter erstellen", "Create character")}</button>
      </header>
      {error && <p className="chr-error">{error === "load" ? tr("Charaktere konnten nicht geladen werden.", "Could not load characters.") : tr("Charakter konnte nicht gelöscht werden.", "Could not delete the character.")}</p>}
      {!list && !error && <p className="muted">{tr("Lädt…", "Loading…")}</p>}
      {list?.length === 0 && (
        <div className="mc-empty card">
          <Portrait className="Fighter" size={72} />
          <h2>{tr("Noch keine Charaktere", "No characters yet")}</h2>
          <p className="muted">{tr("Starte mit dem Builder oder sieh dir zuerst den Demo-Charakter an.", "Start with the builder or try the demo character first.")}</p>
          <div className="row mc-empty-actions">
            <button className="primary" onClick={() => navigate("/builder")}>{tr("Ersten Charakter erstellen", "Create your first character")}</button>
            <button onClick={() => navigate("/sheet/demo")}>{tr("Demo ansehen", "View demo")}</button>
          </div>
        </div>
      )}
      <div className="mc-grid">
        {list?.map((c) => <CharacterCard key={c.id} c={c} onDelete={() => remove(c)} />)}
      </div>
    </div>
  );
}
