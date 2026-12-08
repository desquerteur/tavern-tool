import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { User } from "firebase/auth";
import { login } from "../lib/firebase";
import { useUser } from "../lib/useUser";
import {
  attachCharacter, createCampaign, detachCharacter, joinCampaign, myCharacters, removeMember, saveNotes,
  watchCampaign, watchMyCampaigns, type CampaignDoc,
} from "../lib/campaigns";
import type { Character } from "../lib/types";
import { InitiativeTracker } from "./Initiative";
import "./Play.css";

export default function Campaigns() {
  const { id } = useParams();
  const user = useUser();

  if (user === undefined) return <p className="muted">Lade…</p>;
  if (user === null) {
    return (
      <div className="page">
        <h1>Kampagnen</h1>
        <p>{id ? "Melde dich an, um dieser Kampagne beizutreten." : "Melde dich an, um Kampagnen zu verwalten."}</p>
        <button className="primary" onClick={login}>Mit Google anmelden</button>
      </div>
    );
  }
  return id ? <Detail key={id} id={id} user={user} /> : <List user={user} />;
}

function List({ user }: { user: User }) {
  const [list, setList] = useState<CampaignDoc[]>();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => watchMyCampaigns(user.uid, setList, (e) => setError(e.message)), [user.uid]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      navigate(`/campaigns/${await createCampaign(user, name.trim(), description.trim())}`);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="page play">
      <h1>Kampagnen</h1>
      {error && <p className="error">{error}</p>}
      <form className="card row" onSubmit={submit}>
        <input placeholder="Name der Kampagne" value={name} onChange={(e) => setName(e.target.value)} required />
        <input className="grow" placeholder="Beschreibung (optional)" value={description}
          onChange={(e) => setDescription(e.target.value)} />
        <button className="primary">Kampagne erstellen</button>
      </form>
      {!list && !error && <p className="muted">Lade…</p>}
      {list?.length === 0 && <p className="muted">Noch keine Kampagnen. Erstelle eine oder öffne einen Einladungslink.</p>}
      <div className="grid">
        {list?.map((c) => (
          <Link key={c.id} to={`/campaigns/${c.id}`} className="card campaign-link">
            <h3>{c.name}</h3>
            <p className="muted">{c.description}</p>
            <small className="muted">{c.ownerId === user.uid ? "Du bist DM" : "Spieler"} · {c.members.length} Mitglieder</small>
          </Link>
        ))}
      </div>
    </div>
  );
}

function Detail({ id, user }: { id: string; user: User }) {
  const [campaign, setCampaign] = useState<CampaignDoc | null>();
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  // Stays true until the server confirmed the join; member-only listeners would be rejected before that.
  const [joining, setJoining] = useState(false);

  useEffect(() => watchCampaign(id, setCampaign, (e) => setError(e.message)), [id]);

  const run = (p: Promise<unknown>) => {
    setError("");
    p.catch((e) => setError(e.message));
  };

  if (campaign === undefined) return <p className={error ? "error" : "muted"}>{error || "Lade…"}</p>;
  if (campaign === null) return <p>Kampagne nicht gefunden. <Link to="/campaigns">Zur Übersicht</Link></p>;

  const isMember = campaign.members.includes(user.uid);
  const isDm = campaign.ownerId === user.uid;
  const link = `${location.origin}/campaigns/${id}`;

  if (!isMember || joining) {
    return (
      <div className="page play">
        <div className="card">
          <h1>{campaign.name}</h1>
          <p className="muted">{campaign.description}</p>
          <p>Du wurdest zu dieser Kampagne eingeladen.</p>
          <button className="primary" disabled={joining} onClick={() => {
            setJoining(true);
            run(joinCampaign(id, user).finally(() => setJoining(false)));
          }}>
            {joining ? "Trete bei…" : "Beitreten"}
          </button>
          {error && <p className="error">{error}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="page play">
      <Link to="/campaigns">← Alle Kampagnen</Link>
      <h1>{campaign.name}</h1>
      <p className="muted">{campaign.description}</p>
      {error && <p className="error">{error}</p>}

      <div className="card row">
        <span>Einladungslink:</span>
        <input className="grow" readOnly value={link} onFocus={(e) => e.target.select()} />
        <button onClick={() => run(navigator.clipboard.writeText(link).then(() => setCopied(true)))}>
          {copied ? "Kopiert ✓" : "Kopieren"}
        </button>
      </div>

      <div className="columns">
        <div className="card">
          <h3>Mitglieder</h3>
          {campaign.members.map((uid) => (
            <div key={uid} className="member">
              <div className="row between">
                <span>{campaign.memberNames?.[uid] ?? "Unbekannt"} {uid === campaign.ownerId && <b className="dm">DM</b>}</span>
                {isDm && uid !== user.uid && (
                  <button onClick={() => confirm("Mitglied entfernen?") && run(removeMember(campaign, uid))}>Entfernen</button>
                )}
              </div>
              {campaign.characterRefs?.filter((r) => r.uid === uid).map((r) => (
                <div key={r.characterId} className="row character">
                  {uid === user.uid ? <Link to={`/sheet/${r.characterId}`}>{r.name}</Link> : <span>{r.name}</span>}
                  {(uid === user.uid || isDm) && (
                    <button className="chip" onClick={() => run(detachCharacter(id, r))} aria-label={`${r.name} lösen`}>×</button>
                  )}
                </div>
              ))}
            </div>
          ))}
          <AttachCharacter campaign={campaign} uid={user.uid} run={run} />
        </div>
        <Notes campaign={campaign} run={run} />
      </div>

      <h2>Initiative</h2>
      <InitiativeTracker campaignId={id} />
    </div>
  );
}

function AttachCharacter({ campaign, uid, run }: { campaign: CampaignDoc; uid: string; run: (p: Promise<unknown>) => void }) {
  const [characters, setCharacters] = useState<(Character & { id: string })[]>([]);

  useEffect(() => run(myCharacters(uid).then(setCharacters)), [uid]);

  const free = characters.filter((c) => !campaign.characterRefs?.some((r) => r.uid === uid && r.characterId === c.id));

  if (characters.length === 0) return <p className="muted">Noch keine eigenen Charaktere. <Link to="/builder">Erstellen</Link></p>;
  return (
    <select value="" onChange={(e) => {
      const c = free.find((x) => x.id === e.target.value);
      if (c) run(attachCharacter(campaign.id, { uid, characterId: c.id, name: c.name }));
    }}>
      <option value="">+ Charakter hinzufügen</option>
      {free.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
  );
}

function Notes({ campaign, run }: { campaign: CampaignDoc; run: (p: Promise<unknown>) => void }) {
  // null = no local edits, so remote changes show up live.
  const [draft, setDraft] = useState<string | null>(null);
  const save = () => {
    if (draft === null) return;
    run(saveNotes(campaign.id, draft));
    setDraft(null);
  };
  return (
    <div className="card notes">
      <h3>Gemeinsame Notizen</h3>
      <textarea rows={10} value={draft ?? campaign.notes ?? ""} onChange={(e) => setDraft(e.target.value)} onBlur={save}
        placeholder="Quests, NSCs, Loot …" />
      <small className="muted">{draft === null ? "Gespeichert" : "Wird beim Verlassen des Feldes gespeichert"}</small>
    </div>
  );
}
