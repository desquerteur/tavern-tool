import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import type { User } from "firebase/auth";
import { login } from "../lib/firebase";
import { useUser } from "../lib/useUser";
import * as api from "../lib/campaigns";
import {
  DEMO_CAMPAIGN, DEMO_DM, DEMO_ID, DEMO_INVENTORY, DEMO_MAPS, EMPTY_INVENTORY, builderLink, clampLevel, classColor,
  refFromCharacter, settingsOf, REST_VARIANTS,
  type CampaignDoc, type CampaignMap, type CharacterRef, type Coins, type PartyInventory, type PartyItem,
} from "../lib/campaigns";
import type { Character } from "../lib/types";
import { InitiativeTracker } from "./Initiative";
import { DungeonPreview, worldUrl } from "./CampaignMapView";
import AzgaarMap from "../components/AzgaarMap";
import { Banner } from "./CampaignBanner";
import CampaignWizard, { type WizardResult } from "./CampaignWizard";
import "./Play.css";
import "./Campaigns.css";

/* ---------- shared bits ---------- */

const inviteLink = (id: string) => `${location.origin}/campaigns/${id}`;

function useToast() {
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(""), 2200);
    return () => clearTimeout(t);
  }, [msg]);
  return { show: setMsg, node: msg ? <div className="camp-toast" role="status">{msg}</div> : null };
}

async function copyInvite(id: string, toast: (m: string) => void) {
  try {
    await navigator.clipboard.writeText(inviteLink(id));
    toast("Einladungslink kopiert");
  } catch {
    toast("Kopieren nicht möglich – Link bitte manuell markieren");
  }
}

function Portrait({ name, className }: { name: string; className?: string }) {
  return (
    <span className="camp-portrait" style={{ background: classColor(className) }} aria-hidden="true">
      {name.trim().charAt(0).toUpperCase() || "?"}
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
            <Link className="btn" to="/campaigns/demo">Beispiel ansehen</Link>
          </div>
        </div>
      )}
      <div className="camp-list">
        {list?.map((c) => <CampaignCard key={c.id} c={c} uid={user.uid} onInvite={() => copyInvite(c.id, toast.show)} />)}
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
}

interface DetailData {
  campaign: CampaignDoc;
  uid: string;
  inventory: PartyInventory;
  hidden: PartyInventory;
  dmNotes: string;
  maps: CampaignMap[];
  demo?: boolean;
}

function LiveDetail({ id, user }: { id: string; user: User }) {
  const [campaign, setCampaign] = useState<CampaignDoc | null>();
  const [inventory, setInventory] = useState<PartyInventory>(EMPTY_INVENTORY);
  const [hidden, setHidden] = useState<PartyInventory>(EMPTY_INVENTORY);
  const [dmNotes, setDmNotes] = useState("");
  const [maps, setMaps] = useState<CampaignMap[]>([]);
  const [error, setError] = useState("");
  // Stays true until the server confirmed the join; member-only listeners would be rejected before that.
  const [joining, setJoining] = useState(false);
  const navigate = useNavigate();

  useEffect(() => api.watchCampaign(id, setCampaign, (e) => setError(e.message)), [id]);
  const isMember = !!campaign?.members.includes(user.uid) && !joining;
  const isDm = campaign?.ownerId === user.uid;
  const onErr = (e: Error) => setError(e.message);
  useEffect(() => (isMember ? api.watchInventory(id, setInventory, onErr) : undefined), [id, isMember]);
  useEffect(() => (isMember ? api.watchCampaignMaps(id, user.uid, isDm, setMaps, onErr) : undefined), [id, isMember, isDm, user.uid]);
  useEffect(() => (isDm ? api.watchHiddenInventory(id, setHidden, onErr) : undefined), [id, isDm]);
  useEffect(() => (isDm ? api.watchDmNotes(id, setDmNotes, onErr) : undefined), [id, isDm]);

  if (campaign === undefined) return <p className={error ? "error" : "muted"}>{error || "Lade…"}</p>;
  if (campaign === null) {
    return <div className="card empty"><h3>Kampagne nicht gefunden</h3><Link to="/campaigns">Zur Übersicht</Link></div>;
  }

  if (!isMember) {
    return (
      <div className="page camp">
        <Banner seed={campaign.id} tall>
          <span className="camp-kicker">Einladung · Level {campaign.level ?? 1}</span>
          <h1>{campaign.name}</h1>
          {campaign.description && <p>{campaign.description}</p>}
          <p>DM: <b>{campaign.memberNames?.[campaign.ownerId] ?? "Unbekannt"}</b> · {campaign.members.length - 1} Spieler</p>
          <button className="primary" disabled={joining} onClick={() => {
            setJoining(true);
            setError("");
            api.joinCampaign(id, user).catch((e) => setError(e.message)).finally(() => setJoining(false));
          }}>
            {joining ? "Trete bei…" : "Kampagne beitreten"}
          </button>
          {error && <p className="error">{error}</p>}
        </Banner>
      </div>
    );
  }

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
  };
  return (
    <>
      {error && <p className="error">{error}</p>}
      <Detail data={{ campaign, uid: user.uid, inventory, hidden, dmNotes, maps }} actions={actions} />
    </>
  );
}

/** /campaigns/demo: local sample campaign, viewed as its DM; edits stay in memory. */
function DemoDetail() {
  const [campaign, setCampaign] = useState(DEMO_CAMPAIGN);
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
    saveHidden: (inv) => ok(setHidden(inv)),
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
  };
  return (
    <>
      <p className="camp-demo-bar">Beispielkampagne – du siehst sie als DM. Änderungen werden nicht gespeichert.</p>
      <Detail data={{ campaign, uid: DEMO_DM, inventory, hidden, dmNotes, maps, demo: true }} actions={actions} />
    </>
  );
}

/* ---------- Campaign page: view ---------- */

const TABS = [
  ["uebersicht", "Übersicht"], ["gruppe", "Gruppe"], ["inventar", "Inventar"],
  ["karten", "Karten"], ["initiative", "Initiative"], ["notizen", "Notizen"],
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
          <button onClick={() => (data.demo ? toast.show("Demo: Link nicht verfügbar") : copyInvite(campaign.id, toast.show))}>Einladen</button>
          {isDm && <button onClick={() => setParams({ ...Object.fromEntries(params), setup: "1" })}>Einstellungen</button>}
          {!isDm && !data.demo && (
            <button className="danger" onClick={() => confirm("Kampagne verlassen?") && run(actions.leave())}>Verlassen</button>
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
      {tab === "notizen" && <NotesTab ctx={ctx} />}
      {toast.node}
      {isDm && params.get("setup") && (
        <CampaignWizard mode="edit" uid={data.demo ? undefined : uid} initialStep={Number(params.get("step")) || 0}
          initial={{ name: campaign.name, description: campaign.description ?? "", settings: settingsOf(campaign) }}
          inviteLink={data.demo ? `${location.origin}/campaigns/demo` : inviteLink(campaign.id)}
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
      <button className="primary" disabled={level >= 20} onClick={() => {
        if (!confirm(`Alle Charaktere auf Level ${level + 1} heben? Max. HP steigen um den Durchschnitt.`)) return;
        run(a.levelUp().then((failed) => toast(failed.length
          ? `Aufgestiegen – nicht aktualisiert: ${failed.join(", ")}`
          : `Die Gruppe ist jetzt Level ${level + 1}`)));
      }}>Gruppe aufsteigen</button>
      <RestControls ctx={ctx} />
    </section>
  );
}

function RestControls({ ctx }: { ctx: Ctx }) {
  const { d, a, run, toast } = ctx;
  const s = settingsOf(d.campaign);
  const v = REST_VARIANTS[s.rest.variant];
  const rest = (kind: "short" | "long") => {
    const label = kind === "short" ? "Short Rest" : "Long Rest";
    if (!confirm(`${label} für die ganze Gruppe ausführen?`)) return;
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

function InviteCard({ ctx }: { ctx: Ctx }) {
  const { d, toast } = ctx;
  const link = d.demo ? `${location.origin}/campaigns/demo` : inviteLink(d.campaign.id);
  const canShare = typeof navigator.share === "function";
  return (
    <section className="card camp-invite">
      <h2>Spieler einladen</h2>
      <p className="muted">Schick deiner Gruppe diesen Link. Wer angemeldet ist, kann mit einem Klick beitreten.</p>
      <input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Einladungslink" />
      <div className="row">
        <button className="primary" onClick={() => (d.demo ? toast("Demo: Link nicht verfügbar") : copyInvite(d.campaign.id, toast))}>Link kopieren</button>
        {canShare && (
          <button onClick={() => navigator.share({ title: d.campaign.name, text: `Tritt meiner Kampagne „${d.campaign.name}“ bei`, url: link }).catch(() => {})}>
            Teilen
          </button>
        )}
      </div>
    </section>
  );
}

/* Party */

function PartyCards({ ctx, compact }: { ctx: Ctx; compact?: boolean }) {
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
          <button className="danger camp-remove" onClick={() => confirm(`${player} aus der Kampagne entfernen?`) && run(a.removeMember(m))}>Entfernen</button>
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
              <Portrait name={r.name} className={r.className} />
              <div className="camp-player-text">
                {d.demo ? <b>{r.name}</b> : <Link to={href} className="camp-char-name">{r.name}</Link>}
                <span className="camp-char-line">{line || "Charakter"}</span>
                <span className="muted camp-player-name">{player}</span>
              </div>
              {!compact && (r.uid === uid || isDm) && (
                <button className="ghost camp-detach" aria-label={`${r.name} lösen`} title="Charakter lösen"
                  onClick={() => confirm(`${r.name} von der Kampagne lösen?`) && run(a.detach(r))}>✕</button>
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
        {isDm && <LevelCard ctx={ctx} />}
        <InviteCard ctx={ctx} />
      </div>
    </div>
  );
}

function AttachCharacter({ ctx }: { ctx: Ctx }) {
  const { d, a, run } = ctx;
  const [characters, setCharacters] = useState<(Character & { id: string })[]>();
  useEffect(() => { api.myCharacters(d.uid).then(setCharacters).catch(() => setCharacters([])); }, [d.uid]);
  const free = (characters ?? []).filter((c) => !d.campaign.characterRefs?.some((r) => r.characterId === c.id));
  return (
    <div className="camp-attach">
      {characters && free.length > 0 && (
        <div className="camp-attach-list">
          {free.map((c) => (
            <button key={c.id} className="camp-attach-item" onClick={() => {
              if (c.campaignId && c.campaignId !== d.campaign.id
                && !confirm(`${c.name} ist schon in einer anderen Kampagne. Trotzdem hierher verschieben?`)) return;
              run(a.attach(refFromCharacter(d.uid, c)).then(() => ctx.toast(`${c.name} ist jetzt in der Gruppe`)));
              setCharacters((list) => list?.filter((x) => x.id !== c.id));
            }}>
              <Portrait name={c.name} className={c.className} />
              <span className="camp-player-text">
                <b>{c.name}</b>
                <span className="camp-char-line">Level {c.level} {c.species} {c.className}</span>
              </span>
              <span className="camp-attach-add">+ Hinzufügen</span>
            </button>
          ))}
        </div>
      )}
      {characters && characters.length === 0 && <p className="muted">Du hast noch keinen Charakter.</p>}
      <Link className="btn" to={builderLink(d.campaign)}>Neuen Charakter erstellen (Level {d.campaign.level ?? 1})</Link>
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
      <InventoryPanel ctx={ctx} title="Gruppeninventar" inv={d.inventory} editable={isDm}
        save={(inv) => run(a.saveInventory(inv))} />
      {isDm && (
        <InventoryPanel ctx={ctx} title="Versteckt (nur DM)" hidden inv={d.hidden} editable
          save={(inv) => run(a.saveHidden(inv))}
          reveal={(item) => {
            run(a.saveHidden({ ...d.hidden, items: d.hidden.items.filter((x) => x.id !== item.id) }));
            run(a.saveInventory({ ...d.inventory, items: [...d.inventory.items, item] }));
            ctx.toast(`${item.name} aufgedeckt`);
          }} />
      )}
      {!isDm && <p className="muted">Das Inventar verwaltet der DM.</p>}
    </div>
  );
}

function InventoryPanel({ ctx, title, inv, editable, save, hidden, reveal }: {
  ctx: Ctx; title: string; inv: PartyInventory; editable: boolean; save: (inv: PartyInventory) => void;
  hidden?: boolean; reveal?: (item: PartyItem) => void;
}) {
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
      <div className="camp-coins">
        {(Object.keys(inv.coins) as (keyof Coins)[]).map((k) => (
          <label key={k} className={`camp-coin ${k}`} title={COIN_NAMES[k]}>
            {editable
              ? <input type="number" min={0} inputMode="numeric" value={inv.coins[k]} onChange={(e) => setCoin(k, +e.target.value)} aria-label={COIN_NAMES[k]} />
              : <b>{inv.coins[k]}</b>}
            <span>{k}</span>
          </label>
        ))}
      </div>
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
          onDelete={inv.items.some((i) => i.id === editing.id)
            ? () => { save({ ...inv, items: inv.items.filter((i) => i.id !== editing.id) }); setEditing(null); }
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
          {onDelete && <button type="button" className="danger" onClick={() => confirm("Gegenstand löschen?") && onDelete()}>Löschen</button>}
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
  const [open, setOpen] = useState(false);
  if (map.kind === "azgaar") {
    // The embedded generator is heavy, so it only loads on demand.
    if (open) {
      return (
        <div className="camp-world">
          <AzgaarMap campaignId={campaignId} mapId={campaignId ? map.id : undefined} />
          <button onClick={() => setOpen(false)}>Karte schließen</button>
        </div>
      );
    }
    return (
      <div className="camp-world">
        {map.previewDataUrl
          ? <img className="camp-world-preview" src={map.previewDataUrl} alt={`Vorschau ${map.name}`} />
          : <Banner seed={`world-${map.seed}`}><h3>{map.name}</h3><span>Weltkarte · Seed {map.seed}</span></Banner>}
        <button className="primary" onClick={() => setOpen(true)}>Weltkarte öffnen</button>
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
