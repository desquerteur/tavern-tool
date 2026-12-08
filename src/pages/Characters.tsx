import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { onSnapshot } from "firebase/firestore";
import { login } from "../lib/firebase";
import { useUser } from "../lib/useUser";
import { charactersRef } from "../lib/characters";
import type { Character } from "../lib/types";
import "./Character.css";

export default function Characters() {
  const user = useUser();
  const [list, setList] = useState<Character[]>();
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

  if (user === undefined) return <div className="chr-page muted">Lädt…</div>;
  if (user === null) {
    return (
      <div className="chr-page">
        <div className="card chr-center">
          <h1>Deine Charaktere</h1>
          <p className="muted">Melde dich an, um Charaktere zu erstellen und zu speichern.</p>
          <button className="primary" onClick={login}>Mit Google anmelden</button>
        </div>
      </div>
    );
  }

  return (
    <div className="chr-page">
      <div className="chr-head">
        <h1>Charaktere</h1>
        <Link to="/builder"><button className="primary">+ Neuer Charakter</button></Link>
      </div>
      {error && <p className="chr-error">Fehler beim Laden: {error}</p>}
      {!list && !error && <p className="muted">Lädt…</p>}
      {list?.length === 0 && <p className="muted">Noch keine Charaktere. Erstelle deinen ersten!</p>}
      <div className="grid">
        {list?.map((c) => (
          <Link key={c.id} to={`/sheet/${c.id}`} className="card chr-card">
            <h3>{c.name}</h3>
            <div>{c.species} {c.className}</div>
            <div className="muted">Level {c.level} · HP {c.currentHp}/{c.maxHp} · AC {c.ac}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
