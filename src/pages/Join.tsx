import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import type { User } from "firebase/auth";
import { useUser } from "../lib/useUser";
import * as api from "../lib/campaigns";
import {
  builderLink, checkCharacter, classColor, inviteExpired, refFromCharacter, settingsOf,
  type CampaignDoc, type InviteCard, type JoinRequest,
} from "../lib/campaigns";
import type { Character } from "../lib/types";
import { getRules, getRuleset } from "../rules";
import { rules2014 } from "../rules/2014";
import { Banner } from "./CampaignBanner";
import "./Campaigns.css";
import "./Join.css";

type Char = Character & { id: string; abilityMethod?: string };


/** Rules differences of a character against a campaign (empty = fits). */
export const diffsFor = (c: Char, campaign: CampaignDoc) =>
  checkCharacter(c, settingsOf(campaign), campaign.level ?? 1, (() => { const r = settingsOf(campaign).ruleset === "5e-2014" ? rules2014 : getRules("5e-2024"); return { species: r.species.map((x) => x.name), backgrounds: r.backgrounds.map((x) => x.name) }; })());

/* ---------- /join and /join/:token ---------- */

export default function Join() {
  const { token } = useParams();
  const [params] = useSearchParams();
  const user = useUser();
  const preselect = params.get("character") ?? undefined;
  if (!token) return <CodeEntry preselect={preselect} />;
  if (user === undefined) return <p className="muted">Lade…</p>;
  return <InviteFlow key={token} token={token} user={user} preselect={preselect} />;
}

/** Paste a link or code. */
export function CodeEntry({ preselect, title = "Einer Kampagne beitreten", hint }: { preselect?: string; title?: string; hint?: string }) {
  const navigate = useNavigate();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const go = () => {
    const t = api.parseInviteInput(value);
    if (!t) { setError("Das sieht nicht nach einem Einladungslink aus. Kopiere den ganzen Link deines DMs."); return; }
    navigate(`/join/${t}${preselect ? `?character=${encodeURIComponent(preselect)}` : ""}`);
  };
  return (
    <div className="page camp join">
      <section className="card join-code">
        <h1>{title}</h1>
        <p className="muted">{hint ?? "Füge den Einladungslink oder den Code ein, den dir dein DM geschickt hat."}</p>
        <form onSubmit={(e) => { e.preventDefault(); go(); }} className="join-code-form">
          <input value={value} onChange={(e) => { setValue(e.target.value); setError(""); }} placeholder="https://…/join/… oder Code"
            aria-label="Einladungslink oder Code" autoComplete="off" />
          <button className="primary" type="submit">Weiter</button>
        </form>
        {error && <p className="error">{error}</p>}
      </section>
    </div>
  );
}

function InviteFlow({ token, user, preselect }: { token: string; user: User | null; preselect?: string }) {
  const navigate = useNavigate();
  const [card, setCard] = useState<InviteCard | null>();
  const [campaign, setCampaign] = useState<CampaignDoc | null>();
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) { setCard(undefined); return; }
    api.getInviteCard(token).then(setCard).catch(() => setCard(null));
  }, [token, user]);

  // Already a member? Then the campaign doc is readable.
  useEffect(() => {
    if (!card || !user) return;
    api.readCampaign(card.campaignId).then(setCampaign);
  }, [card, user]);

  if (!user) {
    return (
      <div className="page camp join">
        <Banner seed="tavern-hero" tall>
          <span className="camp-kicker">Einladung</span>
          <h1>Du wurdest zu einer Kampagne eingeladen</h1>
          <p>Melde dich an, um die Einladung zu sehen und mit deinem Charakter beizutreten.</p>
          <div className="row"><button className="primary" onClick={() => navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`)}>Anmelden</button></div>
        </Banner>
      </div>
    );
  }
  if (card === undefined) return <p className="muted">Lade Einladung…</p>;
  if (card === null) {
    return <Closed title="Link ungültig" text="Diesen Einladungslink gibt es nicht (mehr). Vielleicht hat der DM einen neuen Link erzeugt – frag nach dem aktuellen." />;
  }
  const member = !!campaign;
  if (!member && !card.active) return <Closed card={card} title="Einladung pausiert" text="Der DM hat den Einladungslink gerade ausgeschaltet. Frag ihn, ob er ihn wieder aktiviert." />;
  if (!member && inviteExpired(card)) return <Closed card={card} title="Einladung abgelaufen" text="Dieser Einladungslink ist abgelaufen. Bitte den DM um einen neuen Link." />;

  const join = () => {
    setJoining(true);
    setError("");
    api.joinWithToken(token, user)
      .then((cid) => api.readCampaign(cid))
      .then((c) => { setCampaign(c); if (!c) setError("Beitritt nicht möglich."); })
      .catch((e: Error) => setError(e.message))
      .finally(() => setJoining(false));
  };

  return (
    <div className="page camp join">
      <Banner seed={card.campaignId} style={card.banner} tall>
        <span className="camp-kicker">{member ? "Du bist dabei" : "Einladung"} · Level {campaign?.level ?? card.level ?? 1}</span>
        <h1>{campaign?.name ?? card.name}</h1>
        {(campaign?.description ?? card.description) && <p className="camp-desc">{campaign?.description ?? card.description}</p>}
        <p>DM: <b>{card.dmName || "Unbekannt"}</b>{card.players !== undefined && <> · {campaign ? campaign.members.length - 1 : card.players} Spieler</>}</p>
        <div className="row">
          {member
            ? <Link className="btn" to={`/campaigns/${card.campaignId}`}>Zur Kampagne</Link>
            : <button className="primary" disabled={joining} onClick={join}>{joining ? "Trete bei…" : "Kampagne beitreten"}</button>}
        </div>
        {error && <p className="error">{error}</p>}
      </Banner>
      {member && campaign && (
        <section className="card">
          <h2>Mit welchem Charakter spielst du?</h2>
          <CharacterPicker campaign={campaign} user={user} preselect={preselect}
            onAttached={() => navigate(`/campaigns/${campaign.id}?tab=gruppe`)} />
        </section>
      )}
      {!member && <p className="muted join-note">Nach dem Beitritt wählst du einen deiner Charaktere oder erstellst einen neuen nach den Regeln der Kampagne.</p>}
    </div>
  );
}

function Closed({ card, title, text }: { card?: InviteCard; title: string; text: string }) {
  return (
    <div className="page camp join">
      {card && (
        <Banner seed={card.campaignId} style={card.banner}>
          <span className="camp-kicker">Einladung</span>
          <h1>{card.name}</h1>
        </Banner>
      )}
      <section className="card join-closed">
        <h2>{title}</h2>
        <p className="muted">{text}</p>
        <div className="row"><Link className="btn" to="/join">Anderen Link eingeben</Link><Link className="btn" to="/campaigns">Meine Kampagnen</Link></div>
      </section>
    </div>
  );
}

/* ---------- Character picker (Join page, campaign overview and Gruppe tab) ---------- */

function Portrait({ name, className }: { name: string; className?: string }) {
  return (
    <span className="camp-portrait" style={{ background: classColor(className) }} aria-hidden="true">
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

/**
 * Lists the player's own characters for a campaign the player already belongs to. A fitting character is attached
 * at once; otherwise the differences show with "Charakter anpassen" or "Anfrage an den DM senden". Characters in
 * another campaign can be added as a copy (one campaign per character).
 */
export function CharacterPicker({ campaign, user, preselect, onAttached, demo }: {
  campaign: CampaignDoc; user: User | { uid: string; displayName?: string | null }; preselect?: string;
  onAttached?: (c: Char) => void; demo?: boolean;
}) {
  const [chars, setChars] = useState<Char[]>();
  const [open, setOpen] = useState<string | undefined>(preselect);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [requests, setRequests] = useState<JoinRequest[]>([]);
  const [stale, setStale] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (demo) { setChars([]); return; }
    api.myCharacters(user.uid).then((l) => setChars(l as Char[])).catch(() => setChars([]));
  }, [user.uid, demo]);

  const inHere = new Set((campaign.characterRefs ?? []).map((r) => r.characterId));
  const list = useMemo(() => (chars ?? []).filter((c) => !inHere.has(c.id) && c.campaignId !== campaign.id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chars, campaign.characterRefs, campaign.id]);
  const ids = list.map((c) => c.id).join(",");

  useEffect(() => {
    if (demo || !ids) { setRequests([]); return; }
    return api.watchOwnRequests(campaign.id, user.uid, ids.split(","), setRequests);
  }, [campaign.id, user.uid, ids, demo]);

  // A character tagged with a campaign the player can no longer read (left, removed, deleted) may simply move.
  useEffect(() => {
    const others = [...new Set(list.map((c) => c.campaignId).filter((x): x is string => !!x))];
    others.forEach((cid) => api.readCampaign(cid).then((c) => setStale((s) => ({ ...s, [cid]: !c }))));
  }, [ids]); // eslint-disable-line react-hooks/exhaustive-deps

  const attach = async (c: Char) => {
    setBusy(c.id);
    setError("");
    try {
      if (c.campaignId && stale[c.campaignId]) await api.detachStale(user.uid, c.id);
      await api.attachCharacter(campaign.id, refFromCharacter(user.uid, c));
      const req = requests.find((r) => r.characterId === c.id);
      if (req) await api.deleteRequest(campaign.id, req.id).catch(() => {});
      setChars((l) => l?.map((x) => (x.id === c.id ? { ...x, campaignId: campaign.id } : x)));
      onAttached?.(c);
    } catch (e) {
      setError(`Hinzufügen fehlgeschlagen: ${(e as Error).message}`);
    } finally {
      setBusy("");
    }
  };

  const tryAttach = async (c: Char) => {
    if (diffsFor(c, campaign).length) { setOpen(c.id); return; }
    await attach(c);
  };

  const copyAndAttach = async (c: Char) => {
    setBusy(c.id);
    setError("");
    try {
      const copy = (await api.copyCharacter(user.uid, c)) as Char;
      setChars((l) => [...(l ?? []), copy]);
      setBusy("");
      if (diffsFor(copy, campaign).length) setOpen(copy.id); else await attach(copy);
    } catch (e) {
      setError(`Kopieren fehlgeschlagen: ${(e as Error).message}`);
      setBusy("");
    }
  };

  const sendRequest = async (c: Char) => {
    setBusy(c.id);
    setError("");
    try {
      await api.requestJoin(campaign.id, user as User, c, diffsFor(c, campaign));
    } catch (e) {
      setError(`Anfrage fehlgeschlagen: ${(e as Error).message}`);
    } finally {
      setBusy("");
    }
  };

  if (!chars) return <p className="muted">Lade deine Charaktere…</p>;
  return (
    <div className="join-picker">
      {list.length === 0 && <p className="muted">{chars.length ? "Alle deine Charaktere sind schon in dieser Kampagne." : "Du hast noch keinen Charakter."}</p>}
      {list.map((c) => {
        const diffs = diffsFor(c, campaign);
        const req = requests.find((r) => r.characterId === c.id);
        const editionMismatch = getRuleset(c) !== getRuleset(campaign.settings);
        const elsewhere = !!c.campaignId && !stale[c.campaignId];
        const expanded = open === c.id;
        return (
          <div key={c.id} className={`join-char${expanded ? " open" : ""}${preselect === c.id ? " pre" : ""}`}>
            <div className="join-char-head">
              <Portrait name={c.name} className={c.className} />
              <span className="camp-player-text">
                <b>{c.name}</b>
                <span className="camp-char-line">Level {c.level} {c.species} {c.className}</span>
                {elsewhere && <span className="muted join-tag">In einer anderen Kampagne</span>}
                {!elsewhere && diffs.length > 0 && !req && <span className="join-tag warn">{diffs.length} {diffs.length === 1 ? "Abweichung" : "Abweichungen"} von den Regeln</span>}
                {req?.status === "pending" && <span className="join-tag">Anfrage wartet auf den DM</span>}
                {req?.status === "approved" && <span className="join-tag ok">Vom DM freigegeben</span>}
                {req?.status === "rejected" && <span className="join-tag warn">Abgelehnt{req.note ? `: ${req.note}` : ""}</span>}
              </span>
              <div className="join-char-actions">
                {editionMismatch ? (
                  <button className="ghost" aria-expanded={expanded} onClick={() => setOpen(expanded ? undefined : c.id)}>Regelwerk passt nicht</button>
                ) : elsewhere ? (
                  <button disabled={!!busy} onClick={() => copyAndAttach(c)}>Als Kopie hinzufügen</button>
                ) : req?.status === "approved" ? (
                  <button className="primary" disabled={!!busy} onClick={() => attach(c)}>Freigegeben – jetzt hinzufügen</button>
                ) : (
                  <button className="primary" disabled={!!busy} onClick={() => tryAttach(c)}>{busy === c.id ? "…" : "Hinzufügen"}</button>
                )}
              </div>
            </div>
            {expanded && (editionMismatch || (!elsewhere && diffs.length > 0 && req?.status !== "approved")) && (
              <div className="join-diffs">
                <p>Passt noch nicht zu den Regeln dieser Kampagne:</p>
                <ul>{diffs.map((d) => <li key={d}>{d}</li>)}</ul>
                {!editionMismatch && <div className="row">
                  <Link className="btn" to={`/builder/${c.id}?campaign=${encodeURIComponent(campaign.id)}`}>Charakter anpassen</Link>
                  <button disabled={!!busy || req?.status === "pending"} onClick={() => sendRequest(c)}>
                    {req?.status === "pending" ? "Anfrage gesendet" : "Anfrage an den DM senden"}
                  </button>
                </div>}
              </div>
            )}
          </div>
        );
      })}
      {error && <p className="error">{error}</p>}
      <Link className="btn join-new" to={builderLink(campaign)}>+ Neuen Charakter erstellen (Level {campaign.level ?? 1})</Link>
    </div>
  );
}
