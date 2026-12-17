import { useConfirm } from "../components/useConfirm";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import type { User } from "firebase/auth";
import { db, login } from "../lib/firebase";
import { deleteCampaignTree, scrubFormerMembers } from "../lib/accountDeletion";
import { PortraitImage } from "../components/PortraitImage";
import { useUser } from "../lib/useUser";
import * as api from "../lib/campaigns";
import {
  DEMO_CAMPAIGN, DEMO_DM, DEMO_ID, DEMO_INVENTORY, DEMO_MAPS, EMPTY_INVENTORY, clampLevel, classColor,
  inviteExpired, inviteUrl, settingsOf, REST_VARIANTS,
  type CampaignDoc, type CampaignMap, type CharacterRef, type Coins, type JoinRequest, type PartyInventory, type PartyItem,
} from "../lib/campaigns";
import { CharacterPicker, CodeEntry } from "./Join";
import "./Join.css";
import { InitiativeTracker } from "./Initiative";
import CampaignRolls from "./CampaignRolls";
import { setRollContext } from "../lib/rollLog";
import { DungeonPreview, worldUrl } from "./CampaignMapView";
import { Banner } from "./CampaignBanner";
import CampaignWizard, { type WizardResult } from "./CampaignWizard";
import { CoinPurse } from "../components/CoinPurse";
import {
  COIN_KEYS, COIN_LABEL, COIN_NAME, add as addCoins, applyDelta, changeCharacterCoins, changeGroupCoins, changeHiddenCoins, diff as coinDiff,
  fmtDelta, negate, normalize as normalizeCoins, pay as payCoins, split as splitCoins, type CoinKey,
} from "../lib/coins";
import "./Play.css";
import "./Campaigns.css";

/* ---------- shared bits ---------- */

/** The campaign's invite link, or "" when it has none yet / it is switched off. */
const inviteLinkOf = (c: CampaignDoc) => (c.invite?.token && c.invite.active ? inviteUrl(c.invite.token) : "");

function useToast() {
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(""), 2200);
    return () => clearTimeout(t);
  }, [msg]);
  return { show: setMsg, node: msg ? <div className="camp-toast" role="status">{msg}</div> : null };
}

async function copyInvite(c: CampaignDoc, toast: (m: string) => void) {
  const link = inviteLinkOf(c);
  if (!link) {
    toast(c.invite?.token ? "Der Einladungslink ist ausgeschaltet" : "Noch kein Einladungslink – der DM aktiviert ihn unter Gruppe");
    return;
  }
  try {
    await navigator.clipboard.writeText(link);
    toast("Einladungslink kopiert");
  } catch {
    toast("Kopieren nicht möglich – Link bitte manuell markieren");
  }
}

/** Character portrait (stored image) or the initial in the class colour. Demo refs never load images. */
function Portrait({ name, className, charRef }: { name: string; className?: string; charRef?: CharacterRef }) {
  return (
    <span className="camp-portrait" style={{ background: classColor(className) }} aria-hidden="true">
      <PortraitImage uid={charRef?.uid} charId={charRef?.characterId} rev={charRef?.portraitRev}>
        {name.trim().charAt(0).toUpperCase() || "?"}
      </PortraitImage>
    </span>
  );
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="camp-sheet-backdrop" onClick={onClose}>
      <div className="camp-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="camp-sheet-head">
          <h2>{title}</h2>
          <button className="ghost" onClick={onClose} aria-label="Schließen">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---------- entry ---------- */

export default function Campaigns() {
  const { id } = useParams();
  const user = useUser();

  if (id === DEMO_ID) return <DemoDetail />;
  if (user === undefined) return <p className="muted">Lade…</p>;
  if (user === null) return <SignedOut invited={!!id} />;
  return id ? <LiveDetail key={id} id={id} user={user} /> : <List user={user} />;
}

function SignedOut({ invited }: { invited: boolean }) {
  return (
    <div className="page camp">
      <Banner seed="tavern-hero" tall>
        <span className="camp-kicker">Kampagnen</span>
        <h1>{invited ? "Du wurdest zu einer Kampagne eingeladen" : "Spielt gemeinsam – am Tisch oder online"}</h1>
        <p>{invited
          ? "Melde dich an, um der Gruppe beizutreten."
          : "Lade deine Gruppe per Link ein, verwalte Charaktere, Inventar, Karten und Initiative an einem Ort."}</p>
        <div className="row">
          <button className="primary" onClick={login}>Mit Google anmelden</button>
          {!invited && <Link className="btn" to="/campaigns/demo">Beispielkampagne ansehen</Link>}
        </div>
      </Banner>
      <div className="camp-features">
        {[
          ["Gruppe", "Charaktere mit Level, Klasse und Spezies – der DM sieht alle Bögen."],
          ["Inventar", "Gemeinsame Beute und Münzen, vom DM verwaltet."],
          ["Karten", "Gespeicherte Dungeon- und Weltkarten, eine aktive Karte für alle."],
          ["Initiative", "Geteilter Kampf-Tracker in Echtzeit."],
        ].map(([t, d]) => (
          <div key={t} className="card"><h3>{t}</h3><p className="muted">{d}</p></div>
        ))}
      </div>
    </div>
  );
}

/* ---------- My Campaigns ---------- */

function List({ user }: { user: User }) {
  const [list, setList] = useState<CampaignDoc[]>();
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const toast = useToast();

  useEffect(() => api.watchMyCampaigns(user.uid, setList, (e) => setError(e.message)), [user.uid]);

  return (
    <div className="page camp">
      <div className="page-head">
        <h1>Meine Kampagnen</h1>
        <button className="primary" onClick={() => setCreating(true)}>Kampagne erstellen</button>
      </div>
      {error && <p className="error">{error}</p>}
      {!list && !error && <p className="muted">Lade…</p>}
      {list?.length === 0 && (
        <div className="card empty">
          <h3>Noch keine Kampagnen</h3>
          <p>Erstelle eine Kampagne als DM oder öffne einen Einladungslink deiner Gruppe.</p>
          <div className="row camp-center">
            <button className="primary" onClick={() => setCreating(true)}>Kampagne erstellen</button>
            <Link className="btn" to="/join">Einladung öffnen</Link>
            <Link className="btn" to="/campaigns/demo">Beispiel ansehen</Link>
          </div>
        </div>
      )}
      <div className="camp-list">
        {list?.map((c) => <CampaignCard key={c.id} c={c} uid={user.uid} onInvite={() => copyInvite(c, toast.show)} />)}
      </div>
      {list && list.length > 0 && (
        <p className="muted camp-demo-hint">Neu hier? <Link to="/campaigns/demo">Beispielkampagne ansehen</Link></p>
      )}
      {creating && <CreateWizard user={user} onClose={() => setCreating(false)} />}
      {toast.node}
    </div>
  );
}

function CampaignCard({ c, uid, onInvite }: { c: CampaignDoc; uid: string; onInvite: () => void }) {
  const players = c.members.filter((m) => m !== c.ownerId).length;
  return (
    <article className="camp-card card">
      <Link to={`/campaigns/${c.id}`} className="camp-card-link">
        <Banner seed={c.id} style={c.settings?.banner}>
          <span className="camp-level">Level {c.level ?? 1}</span>
          <h2>{c.name}</h2>
        </Banner>
      </Link>
      <div className="camp-card-body">
        <div className="camp-card-meta">
          <span>DM: <b>{c.memberNames?.[c.ownerId] ?? "Unbekannt"}</b></span>
          <span className="chip">{players} {players === 1 ? "Spieler" : "Spieler:innen"}</span>
          {c.ownerId === uid && <span className="chip camp-chip-dm">Du bist DM</span>}
        </div>
        {c.description && <p className="muted camp-card-desc">{c.description}</p>}
        <div className="camp-card-actions">
          <Link className="btn primary" to={`/campaigns/${c.id}`}>Ansehen</Link>
          <button onClick={onInvite}>Einladen</button>
        </div>
      </div>
    </article>
  );
}

function CreateWizard({ user, onClose }: { user: User; onClose: () => void }) {
  const navigate = useNavigate();
  return (
    <CampaignWizard mode="create" uid={user.uid} onClose={onClose}
      onSubmit={(r) => api.createCampaign(user, r.name, r.description, r.settings)}
      onFinish={(id, r) => {
        if (!id) return onClose();
        navigate(r.settings.maps.generateWorld === "now" ? `/maps?campaign=${id}&new=world` : `/campaigns/${id}`);
      }} />
  );
}

/* ---------- Campaign page: data sources ---------- */

interface Actions {
  saveNotes(text: string): Promise<unknown>;
  saveDmNotes(text: string): Promise<unknown>;
  saveInventory(inv: PartyInventory): Promise<unknown>;
  saveHidden(inv: PartyInventory): Promise<unknown>;
  setLevel(level: number): Promise<unknown>;
  levelUp(): Promise<string[]>;
  setActiveMap(mapId: string | null): Promise<unknown>;
  removeMember(uid: string): Promise<unknown>;
  leave(): Promise<unknown>;
  attach(r: CharacterRef): Promise<unknown>;
  detach(r: CharacterRef): Promise<unknown>;
  rest(kind: "short" | "long"): Promise<string[]>;
  setMapVisible(mapId: string, visible: boolean): Promise<unknown>;
  saveSetup(r: WizardResult): Promise<unknown>;
  setInviteActive(on: boolean): Promise<unknown>;
  regenerateInvite(): Promise<unknown>;
  setInviteExpiry(date: Date | null): Promise<unknown>;
  decideRequest(id: string, status: "approved" | "rejected"): Promise<unknown>;
  /** Gruppenkasse: signed delta per denomination (transaction). */
  groupCoins(delta: Partial<Coins>, note?: string): Promise<unknown>;
  undoGroupCoins(): Promise<unknown>;
  hiddenCoins(delta: Partial<Coins>, note?: string): Promise<unknown>;
  undoHiddenCoins(): Promise<unknown>;
  /** DM: coins into a character's purse, optionally taken from the group funds. */
  giveCoins(r: CharacterRef, delta: Partial<Coins>, note: string | undefined, fundsDelta: Partial<Coins> | null): Promise<unknown>;
}

interface DetailData {
  campaign: CampaignDoc;
  uid: string;
  inventory: PartyInventory;
  hidden: PartyInventory;
  dmNotes: string;
  maps: CampaignMap[];
  /** DM only: join requests for characters that do not fit the rules. */
  requests: JoinRequest[];
  user?: User;
  demo?: boolean;
}

function LiveDetail({ id, user }: { id: string; user: User }) {
  const [campaign, setCampaign] = useState<CampaignDoc | null>();
  const [inventory, setInventory] = useState<PartyInventory>(EMPTY_INVENTORY);
  const [hidden, setHidden] = useState<PartyInventory>(EMPTY_INVENTORY);
  const [dmNotes, setDmNotes] = useState("");
  const [maps, setMaps] = useState<CampaignMap[]>([]);
  const [error, setError] = useState("");
  const [requests, setRequests] = useState<JoinRequest[]>([]);
  // Non-members cannot read the campaign doc any more (firestore.rules): they join through the invite link.
  const [denied, setDenied] = useState(false);
  const navigate = useNavigate();

  useEffect(() => api.watchCampaign(id, setCampaign, (e) => {
    if ((e as { code?: string }).code === "permission-denied") setDenied(true); else setError(e.message);
  }), [id]);
  const isMember = !!campaign?.members.includes(user.uid);
  const isDm = campaign?.ownerId === user.uid;
  const onErr = (e: Error) => setError(e.message);
  const me = { uid: user.uid, name: user.displayName ?? undefined };
  useEffect(() => (isMember ? api.watchInventory(id, setInventory, onErr) : undefined), [id, isMember]);
  useEffect(() => (isMember ? api.watchCampaignMaps(id, user.uid, isDm, setMaps, onErr) : undefined), [id, isMember, isDm, user.uid]);
  useEffect(() => (isDm ? api.watchHiddenInventory(id, setHidden, onErr) : undefined), [id, isDm]);
  useEffect(() => (isDm ? api.watchDmNotes(id, setDmNotes, onErr) : undefined), [id, isDm]);
  useEffect(() => (isDm ? api.watchRequests(id, setRequests, onErr) : undefined), [id, isDm]);

  if (denied || campaign === null || (campaign && !isMember)) {
    return (
      <CodeEntry title={campaign === null && !denied ? "Kampagne nicht gefunden" : "Du bist kein Mitglied dieser Kampagne"}
        hint="Öffne den Einladungslink deines DMs oder füge ihn hier ein." />
    );
  }
  if (campaign === undefined) return <p className={error ? "error" : "muted"}>{error || "Lade…"}</p>;

  const actions: Actions = {
    saveNotes: (t) => api.saveNotes(id, t),
    saveDmNotes: (t) => api.saveDmNotes(id, t),
    saveInventory: (inv) => api.saveInventory(id, inv),
    saveHidden: (inv) => api.saveHiddenInventory(id, inv),
    setLevel: (l) => api.setCampaignLevel(id, l),
    levelUp: () => api.levelUpParty(campaign),
    setActiveMap: (m) => api.setActiveMap(id, m),
    removeMember: (uid) => api.removeMember(campaign, uid),
    leave: () => api.leaveCampaign(campaign, user.uid).then(() => navigate("/campaigns")),
    attach: (r) => api.attachCharacter(id, r),
    detach: (r) => api.detachCharacter(id, r, user.uid),
    rest: (kind) => api.restParty(campaign, kind),
    setMapVisible: (m, v) => api.setMapVisible(id, m, v),
    saveSetup: (r) => api.saveCampaignSetup(id, r.name, r.description, r.settings),
    setInviteActive: (on) => api.setInviteActive(campaign, on),
    regenerateInvite: () => api.regenerateInvite(campaign),
    setInviteExpiry: (d) => api.setInviteExpiry(campaign, d),
    decideRequest: (rid, status) => api.decideRequest(id, rid, status),
    groupCoins: (delta, note) => changeGroupCoins(id, delta, note, me),
    undoGroupCoins: () => changeGroupCoins(id, {}, undefined, me, true),
    hiddenCoins: (delta, note) => changeHiddenCoins(id, delta, note, me),
    undoHiddenCoins: () => changeHiddenCoins(id, {}, undefined, me, true),
    giveCoins: async (r, delta, note, funds) => {
      // Funds first: if they can't cover it, nothing reaches the character; a failed gift is booked back.
      if (funds) await changeGroupCoins(id, funds, note ? `${note} → ${r.name}` : `an ${r.name}`, me);
      try { await changeCharacterCoins(r.uid, r.characterId, delta, note ?? "vom DM", me); }
      catch (e) { if (funds) await changeGroupCoins(id, negate(funds), `Rückbuchung (${r.name})`, me).catch(() => {}); throw e; }
    },
  };
  return (
    <>
      {error && <p className="error">{error}</p>}
      <Detail data={{ campaign, uid: user.uid, user, inventory, hidden, dmNotes, maps, requests }} actions={actions} />
    </>
  );
}

/** /campaigns/demo: local sample campaign, viewed as its DM; edits stay in memory. */
const DEMO_REQUESTS: JoinRequest[] = [{
  id: "demo-p5__x", uid: "demo-p5", playerName: "Tom", characterId: "x", characterName: "Vex Schattenhand",
  level: 3, className: "Rogue", species: "Tiefling", status: "pending", createdAt: Date.now() - 600_000,
  diffs: ["Level 3 statt Kampagnenlevel 5", "Attributwerte wurden von Hand eingetragen"],
}];

function DemoDetail() {
  const [campaign, setCampaign] = useState<CampaignDoc>({ ...DEMO_CAMPAIGN, invite: { active: true, token: "demo-invite-token-0001" } });
  const [requests, setRequests] = useState(DEMO_REQUESTS);
  const [maps, setMaps] = useState(DEMO_MAPS);
  const [inventory, setInventory] = useState(DEMO_INVENTORY);
  const [hidden, setHidden] = useState<PartyInventory>({
    items: [{ id: "h1", name: "Dragon Scale (verflucht)", qty: 1, weight: 2, notes: "Erst nach dem Drachenkampf aufdecken", holder: "party" }],
    coins: { ...EMPTY_INVENTORY.coins, gp: 500 },
  });
  const [dmNotes, setDmNotes] = useState("Der Händler Aldric ist ein Spion des Drachenkults.\nFalle in Raum 3: DC 14 Perception.");
  const ok = <T,>(v?: T) => Promise.resolve(v);
  const actions: Actions = {
    saveNotes: (notes) => ok(setCampaign((c) => ({ ...c, notes }))),
    saveDmNotes: (t) => ok(setDmNotes(t)),
    saveInventory: (inv) => ok(setInventory(inv)),
    saveHidden: (inv) => ok(setHidden((current) => ({ ...current, items: inv.items }))),
    setLevel: (level) => ok(setCampaign((c) => ({ ...c, level: clampLevel(level) }))),
    levelUp: async () => {
      setCampaign((c) => ({
        ...c, level: clampLevel((c.level ?? 1) + 1),
        characterRefs: c.characterRefs?.map((r) => ({ ...r, level: Math.min(20, (r.level ?? 1) + 1) })),
      }));
      return [];
    },
    setActiveMap: (m) => ok(setCampaign((c) => ({ ...c, activeMapId: m ?? undefined }))),
    removeMember: (uid) => ok(setCampaign((c) => ({
      ...c, members: c.members.filter((m) => m !== uid), characterRefs: c.characterRefs?.filter((r) => r.uid !== uid),
    }))),
    leave: () => ok(),
    attach: () => ok(),
    detach: (r) => ok(setCampaign((c) => ({ ...c, characterRefs: c.characterRefs?.filter((x) => x.characterId !== r.characterId) }))),
    rest: async () => [],
    setMapVisible: (mapId, v) => ok(setMaps((l) => l.map((m) => (m.id === mapId ? { ...m, visibleToPlayers: v } : m)))),
    saveSetup: (r) => ok(setCampaign((c) => ({ ...c, name: r.name, description: r.description, settings: r.settings }))),
    setInviteActive: (on) => ok(setCampaign((c) => ({ ...c, invite: { ...(c.invite ?? { token: "demo-invite-token-0001" }), active: on } }))),
    regenerateInvite: () => ok(setCampaign((c) => ({ ...c, invite: { active: c.invite?.active ?? true, token: api.newInviteToken() } }))),
    setInviteExpiry: () => ok(),
    decideRequest: (rid, status) => ok(setRequests((l) => l.map((r) => (r.id === rid ? { ...r, status } : r)))),
    groupCoins: async (delta, note) => {
      const r = applyDelta(normalizeCoins(inventory.coins), inventory.coinLog ?? [], delta, note, { uid: DEMO_DM, name: "Mira" });
      if ("error" in r) throw new Error(r.error);
      setInventory((inv) => ({ ...inv, coins: r.coins, coinLog: r.coinLog }));
    },
    undoGroupCoins: async () => {
      const [last, ...rest] = inventory.coinLog ?? [];
      if (!last) return;
      const coins = addCoins(inventory.coins, last.delta, -1);
      if (COIN_KEYS.some((k) => coins[k] < 0)) throw new Error("Nicht genug Münzen in der Gruppenkasse.");
      setInventory((inv) => ({ ...inv, coins, coinLog: rest }));
    },
    hiddenCoins: async (delta, note) => {
      const result = applyDelta(normalizeCoins(hidden.coins), hidden.coinLog ?? [], delta, note, { uid: DEMO_DM, name: "Mira" });
      if ("error" in result) throw new Error(result.error);
      setHidden((inv) => ({ ...inv, coins: result.coins, coinLog: result.coinLog }));
    },
    undoHiddenCoins: async () => {
      const [last, ...rest] = hidden.coinLog ?? [];
      if (!last) return;
      const coins = addCoins(hidden.coins, last.delta, -1);
      if (COIN_KEYS.some((key) => coins[key] < 0)) throw new Error("Nicht genug Münzen im versteckten Geldbeutel.");
      setHidden((inv) => ({ ...inv, coins, coinLog: rest }));
    },
    giveCoins: async (r, _delta, note, funds) => {
      if (funds) {
        const res = applyDelta(normalizeCoins(inventory.coins), inventory.coinLog ?? [], funds, note ? `${note} → ${r.name}` : `an ${r.name}`, { uid: DEMO_DM, name: "Mira" });
        if ("error" in res) throw new Error("Nicht genug Münzen in der Gruppenkasse.");
        setInventory((inv) => ({ ...inv, coins: res.coins, coinLog: res.coinLog }));
      }
    },
  };
  return (
    <>
      <p className="camp-demo-bar">Beispielkampagne – du siehst sie als DM. Änderungen werden nicht gespeichert.</p>
      <Detail data={{ campaign, uid: DEMO_DM, inventory, hidden, dmNotes, maps, requests, demo: true }} actions={actions} />
    </>
  );
}

/* ---------- Campaign page: view ---------- */

const TABS = [
  ["uebersicht", "Übersicht"], ["gruppe", "Gruppe"], ["inventar", "Inventar"],
  ["karten", "Karten"], ["initiative", "Initiative"], ["wuerfe", "Würfe"], ["notizen", "Notizen"],
] as const;
type Tab = (typeof TABS)[number][0];

interface Ctx {
  d: DetailData;
  a: Actions;
  isDm: boolean;
  run: (p: Promise<unknown>) => void;
  toast: (m: string) => void;
  holderName: (h?: string) => string;
}

function Detail({ data, actions }: { data: DetailData; actions: Actions }) {
  const ask = useConfirm([data.campaign, data.uid]);
  const { campaign, uid } = data;
  const [params, setParams] = useSearchParams();
  const tab = (TABS.find(([k]) => k === params.get("tab"))?.[0] ?? "uebersicht") as Tab;
  const [error, setError] = useState("");
  const toast = useToast();
  const isDm = campaign.ownerId === uid;
  const run = (p: Promise<unknown>) => {
    setError("");
    p.catch((e: Error) => setError(e.message));
  };
  const holderName = (h?: string) => {
    if (!h || h === "party") return "Gruppe";
    const ch = campaign.characterRefs?.find((r) => r.uid === h);
    return ch?.name ?? campaign.memberNames?.[h] ?? "Unbekannt";
  };
  const ctx: Ctx = { d: data, a: actions, isDm, run, toast: toast.show, holderName };
  const players = campaign.members.filter((m) => m !== campaign.ownerId).length;
  const setTab = (t: Tab) => setParams(t === "uebersicht" ? {} : { tab: t }, { replace: true });
  // DM housekeeping: inventory items / coin-log entries of former (left, removed or deleted) members are
  // handed back to the group and anonymised (src/lib/accountDeletion.ts scrubFormerMembers).
  const memberKey = campaign.members.join(",");
  useEffect(() => {
    if (!data.demo && isDm) scrubFormerMembers(db, campaign.id).catch(() => {});
  }, [data.demo, isDm, campaign.id, memberKey]);
  // Roll context: dice rolled from here (tray, initiative) go to this campaign's roll log.
  const ownChar = (campaign.characterRefs ?? []).find((r) => r.uid === uid);
  useEffect(() => {
    if (data.demo) return;
    setRollContext({ campaignId: campaign.id, isDm, ...(isDm || !ownChar ? {} : { characterId: ownChar.characterId, characterName: ownChar.name }) });
  }, [data.demo, campaign.id, isDm, ownChar?.characterId, ownChar?.name]);
  const closeSetup = () => {
    const next = Object.fromEntries(params);
    delete next.setup;
    setParams(next, { replace: true });
  };

  return (
    <div className="page camp camp-detail">
      <Link to="/campaigns" className="camp-back">‹ Meine Kampagnen</Link>
      <Banner seed={campaign.id} style={settingsOf(campaign).banner} tall>
        <div className="camp-badges">
          <span className="camp-level">Level {campaign.level ?? 1}</span>
          <span className="camp-dm-badge">DM · {campaign.memberNames?.[campaign.ownerId] ?? "Unbekannt"}</span>
          {isDm && <span className="camp-dm-badge you">Du leitest</span>}
        </div>
        <h1>{campaign.name}</h1>
        {campaign.description && <p className="camp-desc">{campaign.description}</p>}
        <div className="camp-head-actions">
          <span className="chip">{players} Spieler</span>
          <button onClick={() => (data.demo ? toast.show("Demo: Link nicht verfügbar") : copyInvite(campaign, toast.show))}>Einladen</button>
          {isDm && <button onClick={() => setParams({ ...Object.fromEntries(params), setup: "1" })}>Einstellungen</button>}
          {!isDm && !data.demo && (
            <button className="danger" onClick={async () => {
              const mine = (campaign.characterRefs ?? []).filter((r) => r.uid === uid).map((r) => r.name);
              const what = mine.length
                ? `Deine Charaktere ${mine.join(", ")} werden aus der Gruppe entfernt (ihre Bögen bleiben erhalten).`
                : "Du hast hier keinen Charakter.";
              if (await ask("Kampagne verlassen", `Kampagne „${campaign.name}“ verlassen?\n${what}\nZurück kommst du nur mit einem neuen Einladungslink.`, true)) run(actions.leave());
            }}>Verlassen</button>
          )}
        </div>
      </Banner>

      <nav className="tabs camp-tabs" aria-label="Kampagnenbereiche">
        {TABS.map(([k, label]) => (
          <button key={k} className={tab === k ? "active" : ""} onClick={() => setTab(k)}>{label}</button>
        ))}
      </nav>
      {error && <p className="error">{error}</p>}

      {tab === "uebersicht" && <Overview ctx={ctx} goto={setTab} />}
      {tab === "gruppe" && <Party ctx={ctx} />}
      {tab === "inventar" && <Inventory ctx={ctx} />}
      {tab === "karten" && <Maps ctx={ctx} />}
      {tab === "initiative" && (
        <section className="camp-section">
          <InitiativeTracker campaignId={data.demo ? undefined : campaign.id} />
        </section>
      )}
      {tab === "wuerfe" && <CampaignRolls campaign={campaign} uid={uid} demo={data.demo} />}
      {tab === "notizen" && <NotesTab ctx={ctx} />}
      {toast.node}
      {isDm && params.get("setup") && (
        <CampaignWizard mode="edit" uid={data.demo ? undefined : uid} initialStep={Number(params.get("step")) || 0}
          initial={{ name: campaign.name, description: campaign.description ?? "", settings: settingsOf(campaign) }}
          inviteLink={data.demo ? `${location.origin}/campaigns/demo` : inviteLinkOf(campaign)}
          onSubmit={(r) => actions.saveSetup(r).then(() => undefined)}
          onClose={closeSetup}
          onFinish={closeSetup} />
      )}
    </div>
  );
}

function Overview({ ctx, goto }: { ctx: Ctx; goto: (t: Tab) => void }) {
  const { d } = ctx;
  const active = d.maps.find((m) => m.id === d.campaign.activeMapId);
  const c = d.inventory.coins;
  return (
    <div className="camp-cols">
      <div className="stack">
        <section className="card">
          <div className="camp-sec-head"><h2>Gruppe</h2><button className="ghost" onClick={() => goto("gruppe")}>Alle ›</button></div>
          <PartyCards ctx={ctx} compact />
          {!d.demo && !(d.campaign.characterRefs ?? []).some((r) => r.uid === d.uid) && (
            <div className="camp-mt">
              <h3>Dein Charakter</h3>
              <AttachCharacter ctx={ctx} />
            </div>
          )}
        </section>
        <section className="card">
          <div className="camp-sec-head"><h2>Aktive Karte</h2><button className="ghost" onClick={() => goto("karten")}>Karten ›</button></div>
          {active ? <MapView key={active.id} map={active} campaignId={d.demo ? undefined : d.campaign.id} /> :<p className="muted">{ctx.isDm ? "Wähle unter Karten eine aktive Karte für die Gruppe." : "Der DM hat noch keine Karte freigegeben."}</p>}
        </section>
      </div>
      <div className="stack">
        {ctx.isDm && <LevelCard ctx={ctx} />}
        <InviteCard ctx={ctx} />
        <section className="card">
          <div className="camp-sec-head"><h2>Gruppenkasse</h2><button className="ghost" onClick={() => goto("inventar")}>Inventar ›</button></div>
          <div className="camp-coins small">
            {(Object.keys(c) as (keyof Coins)[]).map((k) => <div key={k} className={`camp-coin ${k}`}><b>{c[k]}</b><span>{k}</span></div>)}
          </div>
          <p className="muted">{d.inventory.items.length} Gegenstände im Gruppeninventar</p>
        </section>
        <section className="card">
          <div className="camp-sec-head"><h2>Notizen</h2><button className="ghost" onClick={() => goto("notizen")}>Öffnen ›</button></div>
          <p className="camp-notes-preview">{d.campaign.notes?.trim() || "Noch keine Notizen."}</p>
        </section>
      </div>
    </div>
  );
}

function LevelCard({ ctx }: { ctx: Ctx }) {
  const ask = useConfirm(ctx.d.campaign);
  const { d, a, run, toast } = ctx;
  const level = d.campaign.level ?? 1;
  return (
    <section className="card camp-level-card">
      <h2>DM-Werkzeuge</h2>
      <h3>Kampagnenlevel</h3>
      <div className="camp-stepper">
        <button aria-label="Level senken" disabled={level <= 1} onClick={() => run(a.setLevel(level - 1))}>−</button>
        <b>{level}</b>
        <button aria-label="Level erhöhen" disabled={level >= 20} onClick={() => run(a.setLevel(level + 1))}>+</button>
      </div>
      <p className="muted">Neue Charaktere starten auf diesem Level.</p>
      <button className="primary" disabled={level >= 20} onClick={async () => {
        if (!await ask("Stufenaufstieg freigeben", `Gruppe auf Level ${level + 1} heben? Jeder Spieler bekommt auf seinem Bogen den Stufenaufstieg-Assistenten (HP, Unterklasse, Attribute/Feat, Zauber).`)) return;
        run(a.levelUp().then((failed) => toast(failed.length
          ? `Freigegeben – nicht erreicht: ${failed.join(", ")}`
          : `Stufenaufstieg auf Level ${level + 1} freigegeben`)));
      }}>Gruppe aufsteigen</button>
      <RestControls ctx={ctx} />
    </section>
  );
}

function RestControls({ ctx }: { ctx: Ctx }) {
  const ask = useConfirm(ctx.d.campaign);
  const { d, a, run, toast } = ctx;
  const s = settingsOf(d.campaign);
  const v = REST_VARIANTS[s.rest.variant];
  const rest = async (kind: "short" | "long") => {
    const label = kind === "short" ? "Short Rest" : "Long Rest";
    if (!await ask(label, `${label} für die ganze Gruppe ausführen?`)) return;
    run(a.rest(kind).then((failed) => toast(failed.length
      ? `${label} – nicht aktualisiert: ${failed.join(", ")}`
      : `${label} für die Gruppe ausgeführt`)));
  };
  return (
    <div className="camp-rest">
      <h3>Rast für Gruppe</h3>
      <p className="muted">{v.label}: {v.text}{s.rest.playersMayRest ? "" : " · nur der DM löst Rasten aus"}</p>
      <div className="camp-rest-buttons">
        <button onClick={() => rest("short")}>Short Rest</button>
        <button onClick={() => rest("long")}>Long Rest</button>
      </div>
    </div>
  );
}

function InviteCard({ ctx, controls }: { ctx: Ctx; controls?: boolean }) {
  const ask = useConfirm(ctx.d.campaign);
  const { d, a, isDm, run, toast } = ctx;
  const c = d.campaign;
  const inv = c.invite;
  const link = inviteLinkOf(c);
  const expired = inviteExpired(inv ?? undefined);
  const canShare = typeof navigator.share === "function";
  const expiryValue = inv?.expiresAt ? toLocalInput(inv.expiresAt.toDate()) : "";
  return (
    <section className="card camp-invite">
      <h2>Spieler einladen</h2>
      {!inv?.token ? (
        <>
          <p className="muted">{isDm ? "Diese Kampagne hat noch keinen Einladungslink." : "Der DM hat noch keinen Einladungslink aktiviert."}</p>
          {isDm && <button className="primary" onClick={() => run(a.setInviteActive(true).then(() => toast("Einladungslink aktiviert")))}>Einladungslink aktivieren</button>}
        </>
      ) : !inv.active ? (
        <p className="inv-off">Der Einladungslink ist ausgeschaltet – niemand kann gerade beitreten.</p>
      ) : expired ? (
        <p className="inv-off">Der Einladungslink ist abgelaufen.</p>
      ) : (
        <>
          <p className="muted">Schick deiner Gruppe diesen Link. Wer ihn öffnet, tritt bei und wählt einen Charakter.</p>
          <input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Einladungslink" />
          <div className="row">
            <button className="primary" onClick={() => copyInvite(c, toast)}>Link kopieren</button>
            {canShare && (
              <button onClick={() => navigator.share({ title: c.name, text: `Tritt meiner Kampagne „${c.name}“ bei`, url: link }).catch(() => {})}>
                Teilen
              </button>
            )}
          </div>
        </>
      )}
      {isDm && controls && inv?.token && (
        <div className="inv-controls">
          <label className="inv-switch">
            <span>Einladungslink aktiv</span>
            <input type="checkbox" checked={inv.active} onChange={(e) => run(a.setInviteActive(e.target.checked))} />
          </label>
          <button onClick={async () => {
            if (!await ask("Link erneuern", "Neuen Link erzeugen? Der alte Link funktioniert danach nicht mehr.", true)) return;
            run(a.regenerateInvite().then(() => toast("Neuer Einladungslink erzeugt")));
          }}>Neuen Link erzeugen</button>
          <label className="inv-expiry">
            <span>Läuft ab</span>
            <input type="datetime-local" value={expiryValue}
              onChange={(e) => run(a.setInviteExpiry(e.target.value ? new Date(e.target.value) : null))} />
            {inv.expiresAt && <button className="ghost" onClick={() => run(a.setInviteExpiry(null))}>Kein Ablauf</button>}
          </label>
        </div>
      )}
    </section>
  );
}

const toLocalInput = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

/** DM: finds characters tagged with this campaign that are missing from the party list and puts them back. */
function RepairCard({ ctx }: { ctx: Ctx }) {
  const { d, toast } = ctx;
  const [missing, setMissing] = useState<CharacterRef[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const check = () => {
    setBusy(true);
    setError("");
    api.findOrphanCharacters(d.campaign).then(setMissing).catch((e: Error) => setError(e.message)).finally(() => setBusy(false));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(check, [d.campaign.id, d.campaign.characterRefs?.length]);
  if (!error && (!missing || missing.length === 0)) return null;
  return (
    <section className="card">
      <h2>Gruppenliste reparieren</h2>
      {error ? <p className="error">Prüfung fehlgeschlagen: {error}</p> : (
        <>
          <p className="muted">Diese Charaktere gehören zur Kampagne, fehlen aber in der Gruppenliste:</p>
          <ul>{missing!.map((r) => <li key={r.characterId}><b>{r.name}</b> · {d.campaign.memberNames?.[r.uid] ?? "Spieler"}</li>)}</ul>
          <button className="primary" disabled={busy} onClick={() => {
            setBusy(true);
            api.repairRefs(d.campaign.id, missing!)
              .then(() => { toast(`${missing!.length} Charakter(e) wieder in der Gruppe`); setMissing([]); })
              .catch((e: Error) => setError(e.message)).finally(() => setBusy(false));
          }}>Reparieren</button>
        </>
      )}
    </section>
  );
}

/** DM: delete the campaign with everything in it (typed confirmation with the campaign name). */
function DeleteCampaignCard({ ctx }: { ctx: Ctx }) {
  const { d } = ctx;
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [step, setStep] = useState("");
  const [error, setError] = useState("");
  const name = d.campaign.name.trim();
  const go = async () => {
    setError("");
    try {
      await deleteCampaignTree(db, d.campaign.id, d.uid, { onProgress: setStep });
      navigate("/campaigns", { replace: true });
    } catch (e) {
      setError(`${(e as Error).message} – du kannst es erneut versuchen, bereits Gelöschtes bleibt gelöscht.`);
      setStep("");
    }
  };
  return (
    <section className="card camp-delete">
      <h2>Kampagne löschen</h2>
      {!open ? (
        <button className="danger" onClick={() => setOpen(true)}>Kampagne löschen …</button>
      ) : (
        <div className="stack">
          <p className="muted">
            Löscht „{name}“ endgültig: Karten, Würfelprotokoll, gesperrte Würfe, Inventar, Gruppenkasse, Notizen,
            DM-Notizen, Vorlagen, Beitrittsanfragen und den Einladungslink. Die Spieler behalten ihre Charaktere.
          </p>
          <label className="camp-delete-label">Tippe den Namen der Kampagne zur Bestätigung
            <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={name} autoComplete="off" disabled={!!step} />
          </label>
          {step && <p className="muted" role="status">Lösche … {step}</p>}
          {error && <p className="error" role="alert">{error}</p>}
          <div className="row">
            <button onClick={() => { setOpen(false); setTyped(""); }} disabled={!!step}>Abbrechen</button>
            <button className="danger" disabled={!!step || typed.trim() !== name} onClick={go}>Endgültig löschen</button>
          </div>
        </div>
      )}
    </section>
  );
}

/** DM: join requests for characters that do not fit the campaign rules. */
function JoinRequests({ ctx }: { ctx: Ctx }) {
  const { d, a, run, toast } = ctx;
  const open = d.requests.filter((r) => r.status === "pending");
  const decided = d.requests.filter((r) => r.status !== "pending").slice(0, 5);
  if (!d.requests.length) return null;
  return (
    <section className="card">
      <h2>Beitrittsanfragen {open.length > 0 && <span className="chip">{open.length}</span>}</h2>
      <div className="req-list">
        {open.map((r) => (
          <div key={r.id} className="req-item">
            <b>{r.characterName}</b> <span className="muted">· Level {r.level} {r.species} {r.className} · {r.playerName}</span>
            <ul>{r.diffs.map((x) => <li key={x}>{x}</li>)}</ul>
            <div className="row">
              <button className="primary" onClick={() => run(a.decideRequest(r.id, "approved").then(() => toast(`${r.characterName} freigegeben`)))}>Freigeben</button>
              <button className="danger" onClick={() => run(a.decideRequest(r.id, "rejected"))}>Ablehnen</button>
            </div>
          </div>
        ))}
        {decided.map((r) => (
          <div key={r.id} className="req-item">
            <b>{r.characterName}</b> <span className="req-status">· {r.status === "approved" ? "freigegeben – wartet aufs Hinzufügen" : "abgelehnt"}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/* Party */

function PartyCards({ ctx, compact }: { ctx: Ctx; compact?: boolean }) {
  const ask = useConfirm(ctx.d.campaign);
  const { d, a, isDm, run } = ctx;
  const { campaign, uid } = d;
  // Players, plus the DM when they attached characters of their own (e.g. testing or an NPC party member).
  const players = campaign.members.filter((m) => m !== campaign.ownerId
    || (campaign.characterRefs ?? []).some((r) => r.uid === m));
  if (players.length === 0) return <p className="muted">Noch keine Spieler – lade deine Gruppe ein.</p>;
  return (
    <div className={compact ? "camp-party compact" : "camp-party"}>
      {players.map((m) => {
        const refs = campaign.characterRefs?.filter((r) => r.uid === m) ?? [];
        const player = campaign.memberNames?.[m] ?? "Unbekannt";
        const remove = isDm && !compact && (
          <button className="danger camp-remove" onClick={async () => {
            const names = refs.map((r) => r.name);
            await ask("Spieler entfernen", `${player} aus der Kampagne entfernen?${names.length ? `\nIhre Charaktere ${names.join(", ")} verlassen die Gruppe (die Bögen bleiben erhalten).` : ""}`, true)
              && run(a.removeMember(m));
          }}>Entfernen</button>
        );
        if (refs.length === 0) {
          return (
            <div key={m} className="camp-player empty-char">
              <Portrait name={player} />
              <div className="camp-player-text">
                <b>{player}</b>
                <span className="muted">Noch kein Charakter</span>
              </div>
              {remove}
            </div>
          );
        }
        return refs.map((r) => {
          const line = [r.level ? `Level ${r.level}` : null, r.species, r.className].filter(Boolean).join(" ");
          const href = r.uid === uid ? `/sheet/${r.characterId}` : `/sheet/${r.uid}/${r.characterId}`;
          return (
            <div key={r.characterId} className="camp-player">
              <Portrait name={r.name} className={r.className} charRef={d.demo ? undefined : r} />
              <div className="camp-player-text">
                {d.demo ? <b>{r.name}</b> : <Link to={href} className="camp-char-name">{r.name}</Link>}
                <span className="camp-char-line">{line || "Charakter"}</span>
                <span className="muted camp-player-name">{player}</span>
              </div>
              {!compact && (r.uid === uid || isDm) && (
                <button className="ghost camp-detach" aria-label={`${r.name} lösen`} title="Charakter lösen"
                  onClick={async () => await ask("Charakter lösen", `Nur ${r.name} aus der Gruppe nehmen?\nDer Bogen bleibt erhalten${refs.length > 1 ? `, ${player}s andere Charaktere bleiben in der Gruppe` : ""}.`, true) && run(a.detach(r))}>✕</button>
              )}
              {remove}
            </div>
          );
        });
      })}
    </div>
  );
}

function Party({ ctx }: { ctx: Ctx }) {
  const { d, isDm } = ctx;
  const dmName = d.campaign.memberNames?.[d.campaign.ownerId] ?? "Unbekannt";
  return (
    <div className="camp-cols">
      <section className="card">
        <h2>Spielleitung</h2>
        <div className="camp-player">
          <Portrait name={dmName} />
          <div className="camp-player-text"><b>{dmName}</b><span className="camp-char-line">Dungeon Master</span></div>
        </div>
        <h2 className="camp-mt">Spieler</h2>
        <PartyCards ctx={ctx} />
        {!d.demo && <AttachCharacter ctx={ctx} />}
        {isDm && <p className="muted camp-mt">Als DM öffnest du die Bögen der Spieler über ihren Namen und kannst HP, XP und Level anpassen.</p>}
      </section>
      <div className="stack">
        {isDm && <JoinRequests ctx={ctx} />}
        {isDm && !d.demo && <RepairCard ctx={ctx} />}
        <InviteCard ctx={ctx} controls />
        {isDm && <LevelCard ctx={ctx} />}
        {isDm && !d.demo && <DeleteCampaignCard ctx={ctx} />}
      </div>
    </div>
  );
}

function AttachCharacter({ ctx }: { ctx: Ctx }) {
  const { d } = ctx;
  return (
    <div className="camp-attach">
      <CharacterPicker campaign={d.campaign} user={d.user ?? { uid: d.uid }} demo={d.demo}
        onAttached={(c) => ctx.toast(`${c.name} ist jetzt in der Gruppe`)} />
    </div>
  );
}

/* Inventory */

const newId = () => Math.random().toString(36).slice(2, 10);
const COIN_NAMES: Record<keyof Coins, string> = { cp: "Kupfer", sp: "Silber", ep: "Elektrum", gp: "Gold", pp: "Platin" };

function Inventory({ ctx }: { ctx: Ctx }) {
  const { d, a, isDm, run } = ctx;
  return (
    <div className="stack">
      <GroupFunds ctx={ctx} />
      <InventoryPanel ctx={ctx} title="Gruppeninventar" inv={d.inventory} editable={isDm} noCoins
        save={(inv) => run(a.saveInventory(inv))} />
      {isDm && (
        <>
        <section className="card camp-funds">
          <CoinPurse title="Versteckter Geldbeutel (nur DM)" coins={normalizeCoins(d.hidden.coins)} log={d.hidden.coinLog ?? []}
            onChange={(delta, note) => a.hiddenCoins(delta, note)} onUndo={() => a.undoHiddenCoins()}
            showWeight={settingsOf(d.campaign).encumbrance} />
        </section>
        <InventoryPanel ctx={ctx} title="Versteckt (nur DM)" hidden inv={d.hidden} editable noCoins
          save={(inv) => run(a.saveHidden(inv))}
          reveal={(item) => {
            run(a.saveHidden({ ...d.hidden, items: d.hidden.items.filter((x) => x.id !== item.id) }));
            run(a.saveInventory({ ...d.inventory, items: [...d.inventory.items, item] }));
            ctx.toast(`${item.name} aufgedeckt`);
          }} />
        </>
      )}
      {!isDm && <p className="muted">Das Inventar verwaltet der DM.</p>}
    </div>
  );
}

/** Gruppenkasse: DM manages it, gives coins to players and splits loot; players use it only if the DM allows. */
function GroupFunds({ ctx }: { ctx: Ctx }) {
  const ask = useConfirm([ctx.d.campaign, ctx.d.inventory]);
  const { d, a, isDm, toast } = ctx;
  const settings = settingsOf(d.campaign);
  const playersUse = settings.playersUseFunds === true;
  const may = isDm || playersUse;
  const refs = d.campaign.characterRefs ?? [];
  const [mode, setMode] = useState<"" | "give" | "split">("");
  const [amount, setAmount] = useState("");
  const [denom, setDenom] = useState<CoinKey>("gp");
  const [target, setTarget] = useState("");
  const [fromFunds, setFromFunds] = useState(true);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  const reset = () => { setAmount(""); setNote(""); setErr(""); setMode(""); };

  const give = async () => {
    const r = refs.find((x) => x.characterId === target);
    if (!r || n <= 0) return;
    const delta: Partial<Coins> = { [denom]: n };
    let funds: Partial<Coins> | null = null;
    if (fromFunds) {
      // The player receives exactly n coins of the chosen kind; the funds pay it, making change if needed.
      const funds0 = normalizeCoins(d.inventory.coins);
      const p = payCoins(funds0, n, denom);
      if (!p) { setErr("Nicht genug Münzen in der Gruppenkasse."); return; }
      if (p.changed && !await ask("Wechseln und bezahlen", `Nicht genug ${COIN_NAME[denom]}münzen in der Gruppenkasse – Wechselgeld machen?\n${fmtDelta(coinDiff(funds0, p.coins))}`)) return;
      funds = coinDiff(funds0, p.coins);
    }
    setBusy(true); setErr("");
    try { await a.giveCoins(r, delta, note.trim() || undefined, funds); toast(`${n} ${COIN_LABEL[denom]} an ${r.name}`); reset(); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const doSplit = async () => {
    if (n <= 0 || !refs.length) return;
    const { each, rest } = splitCoins(n, denom, refs.length);
    if (!await ask("Münzen aufteilen", `${n} ${COIN_LABEL[denom]} aufteilen: je ${each[denom]} ${COIN_LABEL[denom]} an ${refs.length} Charaktere, ${rest[denom]} ${COIN_LABEL[denom]} in die Gruppenkasse?`)) return;
    setBusy(true); setErr("");
    const label = note.trim() || "Beute";
    const failed: string[] = [];
    try {
      if (each[denom] > 0) for (const r of refs) await a.giveCoins(r, each, label, null).catch(() => failed.push(r.name));
      if (rest[denom] > 0) await a.groupCoins(rest, `${label} (Rest)`);
      toast(failed.length ? `Nicht verteilt an: ${failed.join(", ")}` : `Beute verteilt: je ${each[denom]} ${COIN_LABEL[denom]}`);
      reset();
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <section className="card camp-funds">
      <CoinPurse title="Gruppenkasse" coins={normalizeCoins(d.inventory.coins)} log={d.inventory.coinLog ?? []}
        onChange={(delta, nt) => a.groupCoins(delta, nt)} onUndo={isDm ? () => a.undoGroupCoins() : undefined}
        canAdd={may} canSpend={may} showWeight={settings.encumbrance}
        readOnlyHint="Die Gruppenkasse verwaltet der DM.">
        {isDm && (
          <div className="camp-funds-dm">
            <div className="row">
              <button className={mode === "give" ? "primary" : ""} onClick={() => setMode(mode === "give" ? "" : "give")} disabled={!refs.length}>Gold an Spieler geben</button>
              <button className={mode === "split" ? "primary" : ""} onClick={() => setMode(mode === "split" ? "" : "split")} disabled={!refs.length}>Beute aufteilen</button>
            </div>
            {mode && (
              <form className="stack camp-funds-form" onSubmit={(e) => { e.preventDefault(); if (mode === "give") give(); else doSplit(); }}>
                {mode === "give" && (
                  <select value={target} onChange={(e) => setTarget(e.target.value)} aria-label="Charakter" required>
                    <option value="">Charakter wählen…</option>
                    {refs.map((r) => <option key={r.characterId} value={r.characterId}>{r.name} ({ctx.holderName(r.uid)})</option>)}
                  </select>
                )}
                <div className="purse-row">
                  <input type="number" min={1} inputMode="numeric" placeholder="Betrag" value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Betrag" />
                  <select value={denom} onChange={(e) => setDenom(e.target.value as CoinKey)} aria-label="Münzart">
                    {COIN_KEYS.map((k) => <option key={k} value={k}>{COIN_LABEL[k]}</option>)}
                  </select>
                </div>
                <input placeholder={mode === "split" ? "Notiz, z. B. Loot Goblins" : "Notiz (optional)"} maxLength={80} value={note} onChange={(e) => setNote(e.target.value)} aria-label="Notiz" />
                {mode === "give" && (
                  <label className="camp-check"><input type="checkbox" checked={fromFunds} onChange={(e) => setFromFunds(e.target.checked)} /> Aus der Gruppenkasse nehmen</label>
                )}
                {mode === "split" && n > 0 && (
                  <p className="muted">Je {Math.floor(n / refs.length)} {COIN_LABEL[denom]} an {refs.length} Charaktere, Rest {n % refs.length} {COIN_LABEL[denom]} in die Gruppenkasse.</p>
                )}
                <button className="primary" disabled={busy || n <= 0 || (mode === "give" && !target)}>{mode === "give" ? "Geben" : "Aufteilen"}</button>
                {err && <p className="purse-err">{err}</p>}
              </form>
            )}
            <p className="muted purse-hint">Spieler {playersUse ? "dürfen" : "dürfen nicht"} selbst Geld einzahlen oder entnehmen – änderbar in den Kampagnen-Einstellungen.</p>
          </div>
        )}
      </CoinPurse>
    </section>
  );
}

function InventoryPanel({ ctx, title, inv, editable, save, hidden, reveal, noCoins }: {
  ctx: Ctx; title: string; inv: PartyInventory; editable: boolean; save: (inv: PartyInventory) => void;
  hidden?: boolean; reveal?: (item: PartyItem) => void; noCoins?: boolean;
}) {
  const ask = useConfirm([inv, editable]);
  const [editing, setEditing] = useState<PartyItem | null>(null);
  const [filter, setFilter] = useState("all");
  const holders = useMemo(() => ["party", ...ctx.d.campaign.members.filter((m) => m !== ctx.d.campaign.ownerId)], [ctx.d.campaign]);
  const items = inv.items.filter((i) => filter === "all" || (i.holder ?? "party") === filter);
  const weight = inv.items.reduce((s, i) => s + (i.weight ?? 0) * i.qty, 0);
  const setCoin = (k: keyof Coins, v: number) => save({ ...inv, coins: { ...inv.coins, [k]: Math.max(0, Math.floor(v) || 0) } });
  const upsert = (item: PartyItem) => {
    const exists = inv.items.some((i) => i.id === item.id);
    save({ ...inv, items: exists ? inv.items.map((i) => (i.id === item.id ? item : i)) : [...inv.items, item] });
    setEditing(null);
  };

  return (
    <section className={`card camp-inv${hidden ? " hidden-inv" : ""}`}>
      <div className="camp-sec-head">
        <h2>{title}</h2>
        {editable && <button className="primary" onClick={() => setEditing({ id: newId(), name: "", qty: 1, notes: "", holder: "party" })}>+ Gegenstand</button>}
      </div>
      {!noCoins && <div className="camp-coins">
        {(Object.keys(inv.coins) as (keyof Coins)[]).map((k) => (
          <label key={k} className={`camp-coin ${k}`} title={COIN_NAMES[k]}>
            {editable
              ? <input type="number" min={0} inputMode="numeric" value={inv.coins[k]} onChange={(e) => setCoin(k, +e.target.value)} aria-label={COIN_NAMES[k]} />
              : <b>{inv.coins[k]}</b>}
            <span>{k}</span>
          </label>
        ))}
      </div>}
      {!hidden && inv.items.length > 0 && (
        <div className="camp-filter tabs">
          <button className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>Alle</button>
          {holders.map((h) => (
            <button key={h} className={filter === h ? "active" : ""} onClick={() => setFilter(h)}>{ctx.holderName(h)}</button>
          ))}
        </div>
      )}
      {items.length === 0 && <p className="muted">{inv.items.length ? "Nichts bei dieser Person." : "Noch keine Gegenstände."}</p>}
      <ul className="camp-items">
        {items.map((i) => (
          <li key={i.id} className="camp-item">
            <span className="camp-qty">{i.qty}×</span>
            <div className="camp-item-text">
              <b>{i.name}</b>
              <span className="muted">
                {ctx.holderName(i.holder)}{i.weight ? ` · ${+(i.weight * i.qty).toFixed(2)} lb` : ""}{i.notes ? ` · ${i.notes}` : ""}
              </span>
            </div>
            {editable && (
              <div className="camp-item-actions">
                {reveal && <button onClick={() => reveal(i)}>Aufdecken</button>}
                <button className="ghost" onClick={() => setEditing(i)} aria-label={`${i.name} bearbeiten`}>✎</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="muted camp-weight">Gesamtgewicht: {+weight.toFixed(2)} lb</p>
      {editing && (
        <ItemSheet item={editing} holders={holders} holderName={ctx.holderName} onSave={upsert} onClose={() => setEditing(null)}
          onDelete={editable && inv.items.some((i) => i.id === editing.id)
            ? async () => { if (!await ask("Gegenstand löschen", `„${editing.name}“ löschen?`, true)) return; save({ ...inv, items: inv.items.filter((i) => i.id !== editing.id) }); setEditing(null); }
            : undefined} />
      )}
    </section>
  );
}

function ItemSheet({ item, holders, holderName, onSave, onClose, onDelete }: {
  item: PartyItem; holders: string[]; holderName: (h?: string) => string;
  onSave: (i: PartyItem) => void; onClose: () => void; onDelete?: () => void;
}) {
  const [f, setF] = useState(item);
  return (
    <Sheet title={onDelete ? "Gegenstand bearbeiten" : "Gegenstand hinzufügen"} onClose={onClose}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); if (f.name.trim()) onSave({ ...f, name: f.name.trim() }); }}>
        <label>Name<input autoFocus required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="z. B. Potion of Healing" /></label>
        <div className="camp-form-row">
          <label>Anzahl<input type="number" min={1} value={f.qty} onChange={(e) => setF({ ...f, qty: Math.max(1, Math.floor(+e.target.value) || 1) })} /></label>
          <label>Gewicht (lb)<input type="number" min={0} step="0.1" value={f.weight ?? ""} onChange={(e) => setF({ ...f, weight: e.target.value === "" ? undefined : Math.max(0, +e.target.value) })} /></label>
        </div>
        <label>Bei
          <select value={f.holder ?? "party"} onChange={(e) => setF({ ...f, holder: e.target.value })}>
            {holders.map((h) => <option key={h} value={h}>{holderName(h)}</option>)}
          </select>
        </label>
        <label>Notizen<textarea rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></label>
        <div className="row">
          <button className="primary">Speichern</button>
          {onDelete && <button type="button" className="danger" onClick={onDelete}>Löschen</button>}
        </div>
      </form>
    </Sheet>
  );
}

/* Maps */

const kindLabel = (m: CampaignMap) => (m.kind === "dungeon" ? "Battlemap" : "Weltkarte");

function MapThumb({ map }: { map: CampaignMap }) {
  if (map.previewDataUrl) return <img className="camp-thumb" src={map.previewDataUrl} alt="" />;
  if (map.kind === "dungeon") return <span className="camp-thumb"><DungeonPreview map={map} /></span>;
  return <span className="camp-thumb"><Banner seed={`world-${map.seed}`} /></span>;
}

function MapView({ map, campaignId }: { map: CampaignMap; campaignId?: string }) {
  if (map.kind === "azgaar") {
    // The generator is heavy and needs the whole screen: it opens on /world (src/pages/WorldMap.tsx).
    const href = campaignId ? `/world?campaign=${encodeURIComponent(campaignId)}&map=${encodeURIComponent(map.id)}` : "/world";
    return (
      <div className="camp-world">
        {map.previewDataUrl
          ? <img className="camp-world-preview" src={map.previewDataUrl} alt={`Vorschau ${map.name}`} />
          : <Banner seed={`world-${map.seed}`}><h3>{map.name}</h3><span>Weltkarte · Seed {map.seed}</span></Banner>}
        <Link className="btn primary" to={href}>Weltkarte öffnen</Link>
        <p className="muted camp-credit">
          <a href="https://github.com/Azgaar/Fantasy-Map-Generator" target="_blank" rel="noreferrer">Azgaar's Fantasy Map Generator</a> – MIT License
        </p>
      </div>
    );
  }
  if (map.kind === "world-link") {
    return (
      <div className="camp-world">
        <Banner seed={`world-${map.seed}`}>
          <h3>{map.name}</h3>
          <span>Weltkarte · Seed {map.seed}</span>
        </Banner>
        <a className="btn primary" href={worldUrl(map)} target="_blank" rel="noreferrer">In Azgaar öffnen</a>
        <p className="muted camp-credit">
          <a href="https://github.com/Azgaar/Fantasy-Map-Generator" target="_blank" rel="noreferrer">Azgaar's Fantasy Map Generator</a> – MIT License
        </p>
      </div>
    );
  }
  return (
    <div className="camp-map-wrap">
      <DungeonPreview map={map} />
    </div>
  );
}

function Maps({ ctx }: { ctx: Ctx }) {
  const { d, a, isDm, run } = ctx;
  // Players only receive visible maps (or their own) from Firestore; filter again so the demo behaves the same.
  const maps = isDm ? d.maps : d.maps.filter((m) => m.visibleToPlayers || m.createdBy === d.uid);
  const featured = maps.find((m) => m.id === d.campaign.activeMapId);
  const [openId, setOpenId] = useState<string>();
  const shown = maps.find((m) => m.id === openId) ?? featured;
  const feature = (m: CampaignMap) => {
    run(a.setActiveMap(m.id));
    if (!m.visibleToPlayers) run(a.setMapVisible(m.id, true));
    setOpenId(undefined);
  };
  return (
    <div className="camp-cols wide-left">
      <section className="card">
        <div className="camp-sec-head">
          <h2>{shown ? shown.name : "Aktive Karte"}</h2>
          {shown && shown.id === featured?.id && <span className="chip camp-chip-active">Hervorgehoben</span>}
          {isDm && shown && !shown.visibleToPlayers && <span className="chip camp-chip-hidden">Versteckt</span>}
        </div>
        {shown
          ? <MapView key={shown.id} map={shown} campaignId={d.demo ? undefined : d.campaign.id} />
          : <p className="muted">{isDm ? "Wähle eine Karte aus der Liste und hebe sie für die Gruppe hervor." : "Der DM hat noch keine Karte freigegeben."}</p>}
        {isDm && shown && shown.id !== featured?.id && (
          <button className="primary camp-mt" onClick={() => feature(shown)}>Für Gruppe hervorheben</button>
        )}
      </section>
      <section className="card">
        <div className="camp-sec-head">
          <h2>Kampagnenkarten</h2>
          <Link className="btn" to={d.demo ? "/maps" : `/maps?campaign=${d.campaign.id}`}>+ Neue Karte</Link>
        </div>
        {maps.length === 0 && (
          <p className="muted">{isDm
            ? "Noch keine Karten. Erstelle im Kartengenerator eine Karte und speichere sie für diese Kampagne."
            : "Noch keine Karten freigegeben."}</p>
        )}
        <ul className="camp-maps">
          {maps.map((m) => (
            <li key={m.id} className={`${m.id === shown?.id ? "active" : ""}${isDm && !m.visibleToPlayers ? " hidden-map" : ""}`}>
              <button className="camp-map-open" onClick={() => setOpenId(m.id)} aria-label={`${m.name} anzeigen`}>
                <MapThumb map={m} />
                <span className="camp-item-text">
                  <b>{m.name}</b>
                  <span className="muted">{kindLabel(m)}{m.id === featured?.id ? " · hervorgehoben" : ""}</span>
                </span>
              </button>
              {isDm && (
                <label className="camp-visible" title="Für Spieler sichtbar">
                  <input type="checkbox" role="switch" checked={!!m.visibleToPlayers}
                    onChange={(e) => {
                      run(a.setMapVisible(m.id, e.target.checked));
                      if (!e.target.checked && m.id === featured?.id) run(a.setActiveMap(null));
                    }} />
                  <span>Für Spieler sichtbar</span>
                </label>
              )}
            </li>
          ))}
        </ul>
        {isDm && <p className="muted camp-mt">Versteckte Karten sehen Spieler nicht – auch nicht ihren Namen.</p>}
      </section>
    </div>
  );
}

/* Notes */

function NotesBox({ title, value, save, hint }: { title: string; value: string; save: (t: string) => void; hint?: string }) {
  // null = no local edits, so remote changes show up live.
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    save(draft);
    setDraft(null);
  };
  return (
    <section className="card camp-notes">
      <h2>{title}</h2>
      {hint && <p className="muted">{hint}</p>}
      <textarea rows={12} value={draft ?? value} onChange={(e) => setDraft(e.target.value)} onBlur={commit}
        placeholder="Quests, NSCs, Loot …" />
      <small className="muted">{draft === null ? "Gespeichert" : "Wird beim Verlassen des Feldes gespeichert"}</small>
    </section>
  );
}

function NotesTab({ ctx }: { ctx: Ctx }) {
  const { d, a, isDm, run } = ctx;
  return (
    <div className="camp-cols">
      <NotesBox title="Gemeinsame Notizen" hint="Alle in der Gruppe können hier schreiben." value={d.campaign.notes ?? ""} save={(t) => run(a.saveNotes(t))} />
      {isDm && <NotesBox title="DM-Notizen" hint="Nur für dich sichtbar." value={d.dmNotes} save={(t) => run(a.saveDmNotes(t))} />}
    </div>
  );
}
