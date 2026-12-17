import { tr } from "../i18n/locale";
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
type PickerFailure = { action: "attach" | "copy" | "request"; error: unknown };

function pickerFailureText({ action, error }: PickerFailure) {
  const label = action === "attach" ? tr("Hinzufügen fehlgeschlagen", "Couldn’t add character")
    : action === "copy" ? tr("Kopieren fehlgeschlagen", "Couldn’t copy character")
    : tr("Anfrage fehlgeschlagen", "Request failed");
  const detail = api.campaignError(error);
  return detail ? `${label}: ${detail}` : `${label}.`;
}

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
  if (user === undefined) return <p className="muted">{tr("Lade…", "Loading…")}</p>;
  return <InviteFlow key={token} token={token} user={user} preselect={preselect} />;
}

/** Paste a link or code. */
export function CodeEntry({ preselect, title = tr("Einer Kampagne beitreten", "Join a campaign"), hint }: { preselect?: string; title?: string; hint?: string }) {
  const navigate = useNavigate();
  const [value, setValue] = useState("");
  const [invalid, setInvalid] = useState(false);
  const go = () => {
    const t = api.parseInviteInput(value);
    if (!t) { setInvalid(true); return; }
    navigate(`/join/${t}${preselect ? `?character=${encodeURIComponent(preselect)}` : ""}`);
  };
  return (
    <div className="page camp join">
      <section className="card join-code">
        <h1>{title}</h1>
        <p className="muted">{hint ?? tr("Füge den Einladungslink oder den Code ein, den dir dein DM geschickt hat.", "Paste the invite link or code your DM sent you.")}</p>
        <form onSubmit={(e) => { e.preventDefault(); go(); }} className="join-code-form">
          <input value={value} onChange={(e) => { setValue(e.target.value); setInvalid(false); }} placeholder={tr("https://…/join/… oder Code", "https://…/join/… or code")}
            aria-label={tr("Einladungslink oder Code", "Invite link or code")} autoComplete="off" />
          <button className="primary" type="submit">{tr("Weiter", "Next")}</button>
        </form>
        {invalid && <p className="error" role="alert">{tr("Das sieht nicht nach einem Einladungslink aus. Kopiere den ganzen Link deines DMs.", "That doesn’t look like an invite link. Copy the full link from your DM.")}</p>}
      </section>
    </div>
  );
}

function InviteFlow({ token, user, preselect }: { token: string; user: User | null; preselect?: string }) {
  const navigate = useNavigate();
  const [card, setCard] = useState<InviteCard | null>();
  const [campaign, setCampaign] = useState<CampaignDoc | null>();
  const [joining, setJoining] = useState(false);
  const [failure, setFailure] = useState<{ error?: unknown }>();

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
          <span className="camp-kicker">{tr("Einladung", "Invitation")}</span>
          <h1>{tr("Du wurdest zu einer Kampagne eingeladen", "You’ve been invited to a campaign")}</h1>
          <p>{tr("Melde dich an, um die Einladung zu sehen und mit deinem Charakter beizutreten.", "Sign in to view the invitation and join with your character.")}</p>
          <div className="row"><button className="primary" onClick={() => navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`)}>{tr("Anmelden", "Sign in")}</button></div>
        </Banner>
      </div>
    );
  }
  if (card === undefined) return <p className="muted">{tr("Lade Einladung…", "Loading invitation…")}</p>;
  if (card === null) {
    return <Closed title={tr("Link ungültig", "Invalid link")} text={tr("Diesen Einladungslink gibt es nicht (mehr). Vielleicht hat der DM einen neuen Link erzeugt – frag nach dem aktuellen.", "This invite link doesn’t exist anymore. Your DM may have replaced it. Ask for the latest link.")} />;
  }
  const member = !!campaign;
  const players = campaign ? campaign.members.length - 1 : card.players;
  if (!member && !card.active) return <Closed card={card} title={tr("Einladung pausiert", "Invitation paused")} text={tr("Der DM hat den Einladungslink gerade ausgeschaltet. Frag ihn, ob er ihn wieder aktiviert.", "The DM has disabled the invite link. Ask them to turn it back on.")} />;
  if (!member && inviteExpired(card)) return <Closed card={card} title={tr("Einladung abgelaufen", "Invitation expired")} text={tr("Dieser Einladungslink ist abgelaufen. Bitte den DM um einen neuen Link.", "This invite link has expired. Ask the DM for a new one.")} />;

  const join = () => {
    setJoining(true);
    setFailure(undefined);
    api.joinWithToken(token, user)
      .then((cid) => api.readCampaign(cid))
      .then((c) => { setCampaign(c); if (!c) setFailure({}); })
      .catch((error: unknown) => setFailure({ error }))
      .finally(() => setJoining(false));
  };

  return (
    <div className="page camp join">
      <Banner seed={card.campaignId} style={card.banner} tall>
        <span className="camp-kicker">{member ? tr("Du bist dabei", "You’re in") : tr("Einladung", "Invitation")} {tr("· Stufe", "· Level")} {campaign?.level ?? card.level ?? 1}</span>
        <h1>{campaign?.name ?? card.name}</h1>
        {(campaign?.description ?? card.description) && <p className="camp-desc">{campaign?.description ?? card.description}</p>}
        <p>{tr("DM:", "DM:")} <b>{card.dmName || tr("Unbekannt", "Unknown")}</b>{players !== undefined && <> · {players} {tr("Spieler", players === 1 ? "player" : "players")}</>}</p>
        <div className="row">
          {member
            ? <Link className="btn" to={`/campaigns/${card.campaignId}`}>{tr("Zur Kampagne", "Go to campaign")}</Link>
            : <button className="primary" disabled={joining} onClick={join}>{joining ? tr("Trete bei…", "Joining…") : tr("Kampagne beitreten", "Join campaign")}</button>}
        </div>
        {failure && <p className="error" role="alert">{api.campaignError(failure.error) ?? tr("Beitritt nicht möglich.", "Couldn’t join the campaign.")}</p>}
      </Banner>
      {member && campaign && (
        <section className="card">
          <h2>{tr("Mit welchem Charakter spielst du?", "Which character will you play?")}</h2>
          <CharacterPicker campaign={campaign} user={user} preselect={preselect}
            onAttached={() => navigate(`/campaigns/${campaign.id}?tab=gruppe`)} />
        </section>
      )}
      {!member && <p className="muted join-note">{tr("Nach dem Beitritt wählst du einen deiner Charaktere oder erstellst einen neuen nach den Regeln der Kampagne.", "After joining, choose one of your characters or create a new one using the campaign rules.")}</p>}
    </div>
  );
}

function Closed({ card, title, text }: { card?: InviteCard; title: string; text: string }) {
  return (
    <div className="page camp join">
      {card && (
        <Banner seed={card.campaignId} style={card.banner}>
          <span className="camp-kicker">{tr("Einladung", "Invitation")}</span>
          <h1>{card.name}</h1>
        </Banner>
      )}
      <section className="card join-closed">
        <h2>{title}</h2>
        <p className="muted">{text}</p>
        <div className="row"><Link className="btn" to="/join">{tr("Anderen Link eingeben", "Enter a different link")}</Link><Link className="btn" to="/campaigns">{tr("Meine Kampagnen", "My campaigns")}</Link></div>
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
  const [failure, setFailure] = useState<PickerFailure>();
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
    setFailure(undefined);
    try {
      if (c.campaignId && stale[c.campaignId]) await api.detachStale(user.uid, c.id);
      await api.attachCharacter(campaign.id, refFromCharacter(user.uid, c));
      const req = requests.find((r) => r.characterId === c.id);
      if (req) await api.deleteRequest(campaign.id, req.id).catch(() => {});
      setChars((l) => l?.map((x) => (x.id === c.id ? { ...x, campaignId: campaign.id } : x)));
      onAttached?.(c);
    } catch (error) {
      setFailure({ action: "attach", error });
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
    setFailure(undefined);
    try {
      const copy = (await api.copyCharacter(user.uid, c)) as Char;
      setChars((l) => [...(l ?? []), copy]);
      setBusy("");
      if (diffsFor(copy, campaign).length) setOpen(copy.id); else await attach(copy);
    } catch (error) {
      setFailure({ action: "copy", error });
      setBusy("");
    }
  };

  const sendRequest = async (c: Char) => {
    setBusy(c.id);
    setFailure(undefined);
    try {
      await api.requestJoin(campaign.id, user as User, c, diffsFor(c, campaign));
    } catch (error) {
      setFailure({ action: "request", error });
    } finally {
      setBusy("");
    }
  };

  if (!chars) return <p className="muted">{tr("Lade deine Charaktere…", "Loading your characters…")}</p>;
  return (
    <div className="join-picker">
      {list.length === 0 && <p className="muted">{chars.length ? tr("Alle deine Charaktere sind schon in dieser Kampagne.", "All your characters are already in this campaign.") : tr("Du hast noch keinen Charakter.", "You don’t have a character yet.")}</p>}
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
                <span className="camp-char-line">{tr("Stufe", "Level")} {c.level} {api.campaignOption("species", c.species, getRuleset(c))} {api.campaignOption("classes", c.className, getRuleset(c))}</span>
                {elsewhere && <span className="muted join-tag">{tr("In einer anderen Kampagne", "In another campaign")}</span>}
                {!elsewhere && diffs.length > 0 && !req && <span className="join-tag warn">{diffs.length} {diffs.length === 1 ? tr("Abweichung", "difference") : tr("Abweichungen", "differences")} {tr("von den Regeln", "from campaign rules")}</span>}
                {req?.status === "pending" && <span className="join-tag">{tr("Anfrage wartet auf den DM", "Waiting for the DM to review")}</span>}
                {req?.status === "approved" && <span className="join-tag ok">{tr("Vom DM freigegeben", "Approved by the DM")}</span>}
                {req?.status === "rejected" && <span className="join-tag warn">{tr("Abgelehnt", "Declined")}{req.note ? `: ${req.note}` : ""}</span>}
              </span>
              <div className="join-char-actions">
                {editionMismatch ? (
                  <button className="ghost" aria-expanded={expanded} onClick={() => setOpen(expanded ? undefined : c.id)}>{tr("Regelwerk passt nicht", "Ruleset mismatch")}</button>
                ) : elsewhere ? (
                  <button disabled={!!busy} onClick={() => copyAndAttach(c)}>{tr("Als Kopie hinzufügen", "Add a copy")}</button>
                ) : req?.status === "approved" ? (
                  <button className="primary" disabled={!!busy} onClick={() => attach(c)}>{tr("Freigegeben – jetzt hinzufügen", "Approved – add now")}</button>
                ) : (
                  <button className="primary" disabled={!!busy} onClick={() => tryAttach(c)}>{busy === c.id ? "…" : tr("Hinzufügen", "Add")}</button>
                )}
              </div>
            </div>
            {expanded && (editionMismatch || (!elsewhere && diffs.length > 0 && req?.status !== "approved")) && (
              <div className="join-diffs">
                <p>{tr("Passt noch nicht zu den Regeln dieser Kampagne:", "This character doesn’t meet these campaign rules yet:")}</p>
                <ul>{diffs.map((d) => <li key={d}>{api.campaignDifference(d, campaign.settings?.ruleset)}</li>)}</ul>
                {!editionMismatch && <div className="row">
                  <Link className="btn" to={`/builder/${c.id}?campaign=${encodeURIComponent(campaign.id)}`}>{tr("Charakter anpassen", "Edit character")}</Link>
                  <button disabled={!!busy || req?.status === "pending"} onClick={() => sendRequest(c)}>
                    {req?.status === "pending" ? tr("Anfrage gesendet", "Request sent") : tr("Anfrage an den DM senden", "Send request to DM")}
                  </button>
                </div>}
              </div>
            )}
          </div>
        );
      })}
      {failure && <p className="error" role="alert">{pickerFailureText(failure)}</p>}
      <Link className="btn join-new" to={builderLink(campaign)}>{tr("+ Neuen Charakter erstellen (Stufe", "+ Create a new character (level")} {campaign.level ?? 1})</Link>
    </div>
  );
}
