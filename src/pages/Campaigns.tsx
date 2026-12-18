import { useConfirm } from "../components/useConfirm";
import { formatLocale, tr } from "../i18n/locale";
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
  fmtDelta, negate, normalize as normalizeCoins, pay as payCoins, split as splitCoins, type CoinKey, type CoinNote,
} from "../lib/coins";
import "./Play.css";
import "./Campaigns.css";

/* ---------- shared bits ---------- */

const amountText = (value: number) => value.toLocaleString(formatLocale(), { maximumFractionDigits: 2 });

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
    toast(c.invite?.token ? tr("Der Einladungslink ist ausgeschaltet", "The invite link is disabled") : tr("Noch kein Einladungslink – der DM aktiviert ihn unter Gruppe", "No invite link yet – the DM can enable it in the Party tab"));
    return;
  }
  try {
    await navigator.clipboard.writeText(link);
    toast(tr("Einladungslink kopiert", "Invite link copied"));
  } catch {
    toast(tr("Kopieren nicht möglich – Link bitte manuell markieren", "Couldn’t copy the link. Select it manually."));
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
          <button className="ghost" onClick={onClose} aria-label={tr("Schließen", "Close")}>✕</button>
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
  if (user === undefined) return <p className="muted">{tr("Lade…", "Loading…")}</p>;
  if (user === null) return <SignedOut invited={!!id} />;
  return id ? <LiveDetail key={id} id={id} user={user} /> : <List user={user} />;
}

function SignedOut({ invited }: { invited: boolean }) {
  return (
    <div className="page camp">
      <Banner seed="tavern-hero" tall>
        <span className="camp-kicker">{tr("Kampagnen", "Campaigns")}</span>
        <h1>{invited ? tr("Du wurdest zu einer Kampagne eingeladen", "You’ve been invited to a campaign") : tr("Spielt gemeinsam – am Tisch oder online", "Play together at the table or online")}</h1>
        <p>{invited
          ? tr("Melde dich an, um der Gruppe beizutreten.", "Sign in to join the party.")
          : tr("Lade deine Gruppe per Link ein, verwalte Charaktere, Inventar, Karten und Initiative an einem Ort.", "Invite your party with a link and manage characters, inventory, maps and initiative in one place.")}</p>
        <div className="row">
          <button className="primary" onClick={login}>{tr("Mit Google anmelden", "Sign in with Google")}</button>
          {!invited && <Link className="btn" to="/campaigns/demo">{tr("Beispielkampagne ansehen", "View sample campaign")}</Link>}
        </div>
      </Banner>
      <div className="camp-features">
        {[
          [tr("Gruppe", "Party"), tr("Charaktere mit Level, Klasse und Spezies – der DM sieht alle Bögen.", "Characters with level, class and species. The DM can see every sheet.")],
          [tr("Inventar", "Inventory"), tr("Gemeinsame Beute und Münzen, vom DM verwaltet.", "Shared loot and coins managed by the DM.")],
          [tr("Karten", "Maps"), tr("Gespeicherte Dungeon- und Weltkarten, eine aktive Karte für alle.", "Saved dungeon and world maps with one active map for everyone.")],
          [tr("Initiative", "Initiative"), tr("Geteilter Kampf-Tracker in Echtzeit.", "A shared combat tracker that updates in real time.")],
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
  const [error, setError] = useState(false);
  const [creating, setCreating] = useState(false);
  const toast = useToast();

  useEffect(() => api.watchMyCampaigns(user.uid, (campaigns) => {
    setList(campaigns);
    setError(false);
  }, () => setError(true)), [user.uid]);

  return (
    <div className="page camp">
      <div className="page-head">
        <h1>{tr("Meine Kampagnen", "My campaigns")}</h1>
        <button className="primary" onClick={() => setCreating(true)}>{tr("Kampagne erstellen", "Create campaign")}</button>
      </div>
      {error && <p className="error" role="alert">{tr("Deine Kampagnen konnten nicht geladen werden. Lade die Seite erneut.", "Could not load your campaigns. Reload the page to try again.")}</p>}
      {!list && !error && <p className="muted">{tr("Lade…", "Loading…")}</p>}
      {list?.length === 0 && (
        <div className="card empty">
          <h3>{tr("Noch keine Kampagnen", "No campaigns yet")}</h3>
          <p>{tr("Erstelle eine Kampagne als DM oder öffne einen Einladungslink deiner Gruppe.", "Create a campaign as DM or open an invite link from your party.")}</p>
          <div className="row camp-center">
            <button className="primary" onClick={() => setCreating(true)}>{tr("Kampagne erstellen", "Create campaign")}</button>
            <Link className="btn" to="/join">{tr("Einladung öffnen", "Open invitation")}</Link>
            <Link className="btn" to="/campaigns/demo">{tr("Beispiel ansehen", "View example")}</Link>
          </div>
        </div>
      )}
      <div className="camp-list">
        {list?.map((c) => <CampaignCard key={c.id} c={c} uid={user.uid} onInvite={() => copyInvite(c, toast.show)} />)}
      </div>
      {list && list.length > 0 && (
        <p className="muted camp-demo-hint">{tr("Neu hier?", "New here?")} <Link to="/campaigns/demo">{tr("Beispielkampagne ansehen", "View sample campaign")}</Link></p>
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
          <span className="camp-level">{tr("Stufe", "Level")} {c.level ?? 1}</span>
          <h2>{c.name}</h2>
        </Banner>
      </Link>
      <div className="camp-card-body">
        <div className="camp-card-meta">
          <span>{tr("DM:", "DM:")} <b>{c.memberNames?.[c.ownerId] ?? tr("Unbekannt", "Unknown")}</b></span>
          <span className="chip">{players} {players === 1 ? tr("Spieler", "player") : tr("Spieler:innen", "players")}</span>
          {c.ownerId === uid && <span className="chip camp-chip-dm">{tr("Du bist DM", "You’re the DM")}</span>}
        </div>
        {c.description && <p className="muted camp-card-desc">{c.description}</p>}
        <div className="camp-card-actions">
          <Link className="btn primary" to={`/campaigns/${c.id}`}>{tr("Ansehen", "View")}</Link>
          <button onClick={onInvite}>{tr("Einladen", "Invite")}</button>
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
  groupCoins(delta: Partial<Coins>, note?: CoinNote): Promise<unknown>;
  undoGroupCoins(): Promise<unknown>;
  hiddenCoins(delta: Partial<Coins>, note?: string): Promise<unknown>;
  undoHiddenCoins(): Promise<unknown>;
  /** DM: coins into a character's purse, optionally taken from the group funds. */
  giveCoins(r: CharacterRef, delta: Partial<Coins>, note: CoinNote, fundsDelta: Partial<Coins> | null): Promise<unknown>;
}

function transferNote(note: CoinNote, recipient: string): CoinNote {
  return typeof note === "string" ? `${note} → ${recipient}` : { kind: "to", text: recipient };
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
  const [error, setError] = useState(false);
  const [requests, setRequests] = useState<JoinRequest[]>([]);
  // Non-members cannot read the campaign doc any more (firestore.rules): they join through the invite link.
  const [denied, setDenied] = useState(false);
  const navigate = useNavigate();

  useEffect(() => api.watchCampaign(id, setCampaign, (e) => {
    if ((e as { code?: string }).code === "permission-denied") setDenied(true); else setError(true);
  }), [id]);
  const isMember = !!campaign?.members.includes(user.uid);
  const isDm = campaign?.ownerId === user.uid;
  const onErr = () => setError(true);
  const loadError = tr("Die Kampagnendaten konnten nicht vollständig geladen werden. Lade die Seite erneut.", "Could not load all campaign data. Reload the page to try again.");
  const me = { uid: user.uid, name: user.displayName ?? undefined };
  useEffect(() => (isMember ? api.watchInventory(id, setInventory, onErr) : undefined), [id, isMember]);
  useEffect(() => (isMember ? api.watchCampaignMaps(id, user.uid, isDm, setMaps, onErr) : undefined), [id, isMember, isDm, user.uid]);
  useEffect(() => (isDm ? api.watchHiddenInventory(id, setHidden, onErr) : undefined), [id, isDm]);
  useEffect(() => (isDm ? api.watchDmNotes(id, setDmNotes, onErr) : undefined), [id, isDm]);
  useEffect(() => (isDm ? api.watchRequests(id, setRequests, onErr) : undefined), [id, isDm]);

  if (denied || campaign === null || (campaign && !isMember)) {
    return (
      <CodeEntry title={campaign === null && !denied ? tr("Kampagne nicht gefunden", "Campaign not found") : tr("Du bist kein Mitglied dieser Kampagne", "You’re not a member of this campaign")}
        hint={tr("Öffne den Einladungslink deines DMs oder füge ihn hier ein.", "Open your DM’s invite link or paste it here.")} />
    );
  }
  if (campaign === undefined) return <p className={error ? "error" : "muted"}>{error ? loadError : tr("Lade…", "Loading…")}</p>;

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
      if (funds) await changeGroupCoins(id, funds, transferNote(note, r.name), me);
      try { await changeCharacterCoins(r.uid, r.characterId, delta, note, me); }
      catch (e) { if (funds) await changeGroupCoins(id, negate(funds), { kind: "refund", text: r.name }, me).catch(() => {}); throw e; }
    },
  };
  return (
    <>
      {error && <p className="error" role="alert">{loadError}</p>}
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
  // Keep the editable sample separate from its localized defaults.
  const [sample, setCampaign] = useState<CampaignDoc>({ ...DEMO_CAMPAIGN, invite: { active: true, token: "demo-invite-token-0001" } });
  const [edited, setEdited] = useState<Pick<Partial<CampaignDoc>, "name" | "description" | "notes">>({});
  const campaign = { ...sample, name: DEMO_CAMPAIGN.name, description: DEMO_CAMPAIGN.description, notes: DEMO_CAMPAIGN.notes, ...edited };
  const [requests, setRequests] = useState(DEMO_REQUESTS);
  const [maps, setMaps] = useState(DEMO_MAPS);
  const [inventory, setInventory] = useState(DEMO_INVENTORY);
  const [hidden, setHidden] = useState<PartyInventory>({
    items: [{ id: "h1", get name() { return tr("Drachenschuppe (verflucht)", "Dragon scale (cursed)"); }, qty: 1, weight: 2, get notes() { return tr("Erst nach dem Drachenkampf aufdecken", "Reveal only after the dragon fight"); }, holder: "party" }],
    coins: { ...EMPTY_INVENTORY.coins, gp: 500 },
  });
  const [editedDmNotes, setDmNotes] = useState<string>();
  const dmNotes = editedDmNotes ?? tr("Der Händler Aldric ist ein Spion des Drachenkults.\nFalle in Raum 3: SG 14 Wahrnehmung.", "Aldric the merchant is a spy for the dragon cult.\nTrap in room 3: DC 14 Perception.");
  const ok = <T,>(v?: T) => Promise.resolve(v);
  const actions: Actions = {
    saveNotes: (notes) => ok(setEdited((c) => ({ ...c, notes }))),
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
    setMapVisible: (mapId, v) => ok(setMaps((l) => l.map((m) => (m.id === mapId ? { ...m, get name() { return m.name; }, visibleToPlayers: v } : m)))),
    saveSetup: (r) => {
      setEdited((c) => ({
        ...c,
        ...(r.name !== campaign.name && { name: r.name }),
        ...(r.description !== campaign.description && { description: r.description }),
      }));
      return ok(setCampaign((c) => ({ ...c, settings: r.settings })));
    },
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
      if (COIN_KEYS.some((k) => coins[k] < 0)) throw new Error(tr("Nicht genug Münzen in der Gruppenkasse.", "Not enough coins in the party funds."));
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
      if (COIN_KEYS.some((key) => coins[key] < 0)) throw new Error(tr("Nicht genug Münzen im versteckten Geldbeutel.", "Not enough coins in the hidden purse."));
      setHidden((inv) => ({ ...inv, coins, coinLog: rest }));
    },
    giveCoins: async (r, _delta, note, funds) => {
      if (funds) {
        const res = applyDelta(normalizeCoins(inventory.coins), inventory.coinLog ?? [], funds, transferNote(note, r.name), { uid: DEMO_DM, name: "Mira" });
        if ("error" in res) throw new Error(tr("Nicht genug Münzen in der Gruppenkasse.", "Not enough coins in the party funds."));
        setInventory((inv) => ({ ...inv, coins: res.coins, coinLog: res.coinLog }));
      }
    },
  };
  return (
    <>
      <p className="camp-demo-bar">{tr("Beispielkampagne – du siehst sie als DM. Änderungen werden nicht gespeichert.", "Sample campaign – you’re viewing it as DM. Changes won’t be saved.")}</p>
      <Detail data={{ campaign, uid: DEMO_DM, inventory, hidden, dmNotes, maps, requests, demo: true }} actions={actions} />
    </>
  );
}

/* ---------- Campaign page: view ---------- */

const campaignTabs = () => [
  ["uebersicht", tr("Übersicht", "Overview")], ["gruppe", tr("Gruppe", "Party")], ["inventar", tr("Inventar", "Inventory")],
  ["karten", tr("Karten", "Maps")], ["initiative", tr("Initiative", "Initiative")], ["wuerfe", tr("Würfe", "Rolls")], ["notizen", tr("Notizen", "Notes")],
] as const;
type Tab = ReturnType<typeof campaignTabs>[number][0];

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
  const TABS = campaignTabs();
  const tab = (TABS.find(([k]) => k === params.get("tab"))?.[0] ?? "uebersicht") as Tab;
  const [failure, setFailure] = useState<{ error: unknown }>();
  const toast = useToast();
  const isDm = campaign.ownerId === uid;
  const run = (p: Promise<unknown>) => {
    setFailure(undefined);
    p.catch((error: unknown) => setFailure({ error }));
  };
  const holderName = (h?: string) => {
    if (!h || h === "party") return tr("Gruppe", "Party");
    const ch = campaign.characterRefs?.find((r) => r.uid === h);
    return ch?.name ?? campaign.memberNames?.[h] ?? tr("Unbekannt", "Unknown");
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
      <Link to="/campaigns" className="camp-back">{tr("‹ Meine Kampagnen", "‹ My campaigns")}</Link>
      <Banner seed={campaign.id} style={settingsOf(campaign).banner} tall>
        <div className="camp-badges">
          <span className="camp-level">{tr("Stufe", "Level")} {campaign.level ?? 1}</span>
          <span className="camp-dm-badge">{tr("DM ·", "DM ·")} {campaign.memberNames?.[campaign.ownerId] ?? tr("Unbekannt", "Unknown")}</span>
          {isDm && <span className="camp-dm-badge you">{tr("Du leitest", "You’re the DM")}</span>}
        </div>
        <h1>{campaign.name}</h1>
        {campaign.description && <p className="camp-desc">{campaign.description}</p>}
        <div className="camp-head-actions">
          <span className="chip">{players} {tr("Spieler", players === 1 ? "player" : "players")}</span>
          <button onClick={() => (data.demo ? toast.show(tr("Demo: Link nicht verfügbar", "Demo: link unavailable")) : copyInvite(campaign, toast.show))}>{tr("Einladen", "Invite")}</button>
          {isDm && <button onClick={() => setParams({ ...Object.fromEntries(params), setup: "1" })}>{tr("Einstellungen", "Settings")}</button>}
          {!isDm && !data.demo && (
            <button className="danger" onClick={async () => {
              const mine = (campaign.characterRefs ?? []).filter((r) => r.uid === uid).map((r) => r.name);
              const what = mine.length
                ? tr(`Deine Charaktere ${mine.join(", ")} werden aus der Gruppe entfernt (ihre Bögen bleiben erhalten).`, `Your characters (${mine.join(", ")}) will leave the party. You’ll keep their sheets.`)
                : tr("Du hast hier keinen Charakter.", "You have no characters here.");
              if (await ask(tr("Kampagne verlassen", "Leave campaign"), tr(`Kampagne „${campaign.name}“ verlassen?\n${what}\nZurück kommst du nur mit einem neuen Einladungslink.`, `Leave “${campaign.name}”?\n${what}\nYou’ll need a new invite link to return.`), true)) run(actions.leave());
            }}>{tr("Verlassen", "Leave")}</button>
          )}
        </div>
      </Banner>

      <nav className="tabs camp-tabs" aria-label={tr("Kampagnenbereiche", "Campaign sections")}>
        {TABS.map(([k, label]) => (
          <button key={k} className={tab === k ? "active" : ""} onClick={() => setTab(k)}>{label}</button>
        ))}
      </nav>
      {failure && <p className="error" role="alert">{api.campaignError(failure.error) ?? tr("Die Aktion konnte nicht abgeschlossen werden. Prüfe deine Verbindung und Berechtigungen.", "Could not complete the action. Check your connection and permissions.")}</p>}

      {tab === "uebersicht" && <Overview ctx={ctx} goto={setTab} />}
      {tab === "gruppe" && <Party ctx={ctx} />}
      {tab === "inventar" && <Inventory ctx={ctx} />}
      {tab === "karten" && <Maps ctx={ctx} />}
      {tab === "initiative" && (
        <section className="camp-section">
          <InitiativeTracker key={campaign.id} campaignId={data.demo ? undefined : campaign.id}
            isDm={isDm} automation={settingsOf(campaign).automation} ruleset={settingsOf(campaign).ruleset ?? "5e-2024"} />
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
          <div className="camp-sec-head"><h2>{tr("Gruppe", "Party")}</h2><button className="ghost" onClick={() => goto("gruppe")}>{tr("Alle ›", "View all ›")}</button></div>
          <PartyCards ctx={ctx} compact />
          {!d.demo && !(d.campaign.characterRefs ?? []).some((r) => r.uid === d.uid) && (
            <div className="camp-mt">
              <h3>{tr("Dein Charakter", "Your character")}</h3>
              <AttachCharacter ctx={ctx} />
            </div>
          )}
        </section>
        <section className="card">
          <div className="camp-sec-head"><h2>{tr("Aktive Karte", "Active map")}</h2><button className="ghost" onClick={() => goto("karten")}>{tr("Karten ›", "Maps ›")}</button></div>
          {active ? <MapView key={active.id} map={active} campaignId={d.demo ? undefined : d.campaign.id} /> :<p className="muted">{ctx.isDm ? tr("Wähle unter Karten eine aktive Karte für die Gruppe.", "Choose an active map for the party in the Maps tab.") : tr("Der DM hat noch keine Karte freigegeben.", "The DM hasn’t shared a map yet.")}</p>}
        </section>
      </div>
      <div className="stack">
        {ctx.isDm && <LevelCard ctx={ctx} />}
        <InviteCard ctx={ctx} />
        <section className="card">
          <div className="camp-sec-head"><h2>{tr("Gruppenkasse", "Party funds")}</h2><button className="ghost" onClick={() => goto("inventar")}>{tr("Inventar ›", "Inventory ›")}</button></div>
          <div className="camp-coins small">
            {(Object.keys(c) as (keyof Coins)[]).map((k) => <div key={k} className={`camp-coin ${k}`}><b>{amountText(c[k])}</b><span>{COIN_LABEL[k]}</span></div>)}
          </div>
          <p className="muted">{d.inventory.items.length} {d.inventory.items.length === 1
            ? tr("Gegenstand im Gruppeninventar", "item in the party inventory")
            : tr("Gegenstände im Gruppeninventar", "items in the party inventory")}</p>
        </section>
        <section className="card">
          <div className="camp-sec-head"><h2>{tr("Notizen", "Notes")}</h2><button className="ghost" onClick={() => goto("notizen")}>{tr("Öffnen ›", "Open ›")}</button></div>
          <p className="camp-notes-preview">{d.campaign.notes?.trim() || tr("Noch keine Notizen.", "No notes yet.")}</p>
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
      <h2>{tr("DM-Werkzeuge", "DM tools")}</h2>
      <h3>{tr("Kampagnenstufe", "Campaign level")}</h3>
      <div className="camp-stepper">
        <button aria-label={tr("Stufe senken", "Lower level")} disabled={level <= 1} onClick={() => run(a.setLevel(level - 1))}>−</button>
        <b>{level}</b>
        <button aria-label={tr("Stufe erhöhen", "Raise level")} disabled={level >= 20} onClick={() => run(a.setLevel(level + 1))}>+</button>
      </div>
      <p className="muted">{tr("Neue Charaktere starten auf dieser Stufe.", "New characters start at this level.")}</p>
      <button className="primary" disabled={level >= 20} onClick={async () => {
        if (!await ask(tr("Stufenaufstieg freigeben", "Allow level up"), tr(`Gruppe auf Stufe ${level + 1} heben? Jeder Spieler erhält auf seinem Bogen den Stufenaufstiegsassistenten (TP, Unterklasse, Attribute oder Talent, Zauber).`, `Advance the party to level ${level + 1}? Each player will get a level-up wizard on their sheet (HP, subclass, abilities or feat, spells).`))) return;
        run(a.levelUp().then((failed) => toast(failed.length
          ? tr(`Freigegeben – nicht erreicht: ${failed.join(", ")}`, `Approved – couldn’t reach: ${failed.join(", ")}`)
          : tr(`Aufstieg auf Stufe ${level + 1} freigegeben`, `Advancement to level ${level + 1} approved`))));
      }}>{tr("Gruppe aufsteigen", "Level up party")}</button>
      <RestControls ctx={ctx} />
    </section>
  );
}

function RestControls({ ctx }: { ctx: Ctx }) {
  const ask = useConfirm(ctx.d.campaign);
  const { d, a, run, toast } = ctx;
  const s = settingsOf(d.campaign);
  const v = REST_VARIANTS[s.rest.variant];
  if (!api.restAutomatic(d.campaign)) return <ManualRest ctx={ctx} />;
  const rest = async (kind: "short" | "long") => {
    const label = kind === "short" ? tr("Kurze Rast", "Short rest") : tr("Lange Rast", "Long rest");
    if (!await ask(label, tr(`${label} für die ganze Gruppe ausführen?`, `Start a ${label.toLowerCase()} for the whole party?`))) return;
    run(a.rest(kind).then((failed) => toast(failed.length
      ? tr(`${label} – nicht aktualisiert: ${failed.join(", ")}`, `${label} – couldn’t update: ${failed.join(", ")}`)
      : tr(`${label} für die Gruppe ausgeführt`, `${label} completed for the party`))));
  };
  return (
    <div className="camp-rest">
      <h3>{tr("Rast für Gruppe", "Party rest")}</h3>
      <p className="muted">{v.label}: {v.text}{s.rest.playersMayRest ? "" : tr(" · nur der DM löst Rasten aus", " · only the DM can start rests")}</p>
      <div className="camp-rest-buttons">
        <button onClick={() => rest("short")}>{tr("Kurze Rast", "Short rest")}</button>
        <button onClick={() => rest("long")}>{tr("Lange Rast", "Long rest")}</button>
      </div>
    </div>
  );
}

/** Resources automation off: the DM gets a checklist per rest kind; nothing is written to any sheet from here. */
function ManualRest({ ctx }: { ctx: Ctx }) {
  const { d } = ctx;
  const [kind, setKind] = useState<"short" | "long">("short");
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const s = settingsOf(d.campaign);
  const party = api.manualRestParty(d.campaign, d.uid);
  const pick = (k: "short" | "long") => { setKind(k); setChecked({}); };
  return (
    <div className="camp-rest camp-rest-manual">
      <h3>{tr("Rast für Gruppe", "Party rest")}</h3>
      <p className="muted">{tr("Automatische Rast-Erholung ist ausgeschaltet. Hier wird nichts auf die Bögen geschrieben – prüfe jeden Charakter selbst.",
        "Automatic rest recovery is turned off. Nothing is written to the sheets from here. Check each character yourself.")}</p>
      <div className="camp-rest-buttons" role="group" aria-label={tr("Art der Rast", "Rest type")}>
        <button aria-pressed={kind === "short"} className={kind === "short" ? "primary" : undefined} onClick={() => pick("short")}>{tr("Kurze Rast", "Short rest")}</button>
        <button aria-pressed={kind === "long"} className={kind === "long" ? "primary" : undefined} onClick={() => pick("long")}>{tr("Lange Rast", "Long rest")}</button>
      </div>
      <h4>{kind === "short" ? tr("Bei einer Kurzen Rast prüfen", "Check on a Short Rest") : tr("Bei einer Langen Rast prüfen", "Check on a Long Rest")}</h4>
      <ul>{api.manualRestSteps(s, kind).map((step) => <li key={step}>{step}</li>)}</ul>
      <h4>{tr("Gruppe", "Party")}</h4>
      {party.length ? (
        <ul className="camp-rest-party">
          {party.map((p) => (
            <li key={p.href} className="camp-rest-person">
              <label>
                <input type="checkbox" checked={!!checked[p.href]} onChange={(e) => setChecked((c) => ({ ...c, [p.href]: e.target.checked }))} />
                {" "}{p.name}
              </label>
              {!d.demo && <Link to={p.href}>{tr("Bogen öffnen", "Open sheet")}</Link>}
            </li>
          ))}
        </ul>
      ) : <p className="muted">{tr("Noch keine Charaktere in der Gruppe.", "No characters in the party yet.")}</p>}
      <p className="muted">{tr("Die Haken sind nur eine Merkhilfe in dieser Ansicht und werden nicht gespeichert.",
        "The ticks are only a reminder in this view and are not saved.")}</p>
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
      <h2>{tr("Spieler einladen", "Invite players")}</h2>
      {!inv?.token ? (
        <>
          <p className="muted">{isDm ? tr("Diese Kampagne hat noch keinen Einladungslink.", "This campaign doesn’t have an invite link yet.") : tr("Der DM hat noch keinen Einladungslink aktiviert.", "The DM hasn’t enabled an invite link yet.")}</p>
          {isDm && <button className="primary" onClick={() => run(a.setInviteActive(true).then(() => toast(tr("Einladungslink aktiviert", "Invite link enabled"))))}>{tr("Einladungslink aktivieren", "Enable invite link")}</button>}
        </>
      ) : !inv.active ? (
        <p className="inv-off">{tr("Der Einladungslink ist ausgeschaltet – niemand kann gerade beitreten.", "The invite link is disabled. Nobody can join right now.")}</p>
      ) : expired ? (
        <p className="inv-off">{tr("Der Einladungslink ist abgelaufen.", "The invite link has expired.")}</p>
      ) : (
        <>
          <p className="muted">{tr("Schick deiner Gruppe diesen Link. Wer ihn öffnet, tritt bei und wählt einen Charakter.", "Send this link to your party. Anyone who opens it can join and choose a character.")}</p>
          <input readOnly value={link} onFocus={(e) => e.target.select()} aria-label={tr("Einladungslink", "Invite link")} />
          <div className="row">
            <button className="primary" onClick={() => copyInvite(c, toast)}>{tr("Link kopieren", "Copy link")}</button>
            {canShare && (
              <button onClick={() => navigator.share({ title: c.name, text: tr(`Tritt meiner Kampagne „${c.name}“ bei`, `Join my campaign “${c.name}”`), url: link }).catch(() => {})}>
                {tr("Teilen", "Share")}
              </button>
            )}
          </div>
        </>
      )}
      {isDm && controls && inv?.token && (
        <div className="inv-controls">
          <label className="inv-switch">
            <span>{tr("Einladungslink aktiv", "Invite link active")}</span>
            <input type="checkbox" checked={inv.active} onChange={(e) => run(a.setInviteActive(e.target.checked))} />
          </label>
          <button onClick={async () => {
            if (!await ask(tr("Link erneuern", "Replace link"), tr("Neuen Link erzeugen? Der alte Link funktioniert danach nicht mehr.", "Create a new link? The old link will stop working."), true)) return;
            run(a.regenerateInvite().then(() => toast(tr("Neuer Einladungslink erzeugt", "New invite link created"))));
          }}>{tr("Neuen Link erzeugen", "Create new link")}</button>
          <label className="inv-expiry">
            <span>{tr("Läuft ab", "Expires")}</span>
            <input type="datetime-local" lang={formatLocale()} value={expiryValue}
              onChange={(e) => run(a.setInviteExpiry(e.target.value ? new Date(e.target.value) : null))} />
            {inv.expiresAt && <button className="ghost" onClick={() => run(a.setInviteExpiry(null))}>{tr("Kein Ablauf", "No expiry")}</button>}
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
  const [error, setError] = useState<"check" | "repair">();
  const check = () => {
    setBusy(true);
    setError(undefined);
    api.findOrphanCharacters(d.campaign).then(setMissing).catch(() => setError("check")).finally(() => setBusy(false));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(check, [d.campaign.id, d.campaign.characterRefs?.length]);
  if (!error && (!missing || missing.length === 0)) return null;
  return (
    <section className="card">
      <h2>{tr("Gruppenliste reparieren", "Repair party list")}</h2>
      {error ? <p className="error" role="alert">{error === "check" ? tr("Die Gruppenliste konnte nicht geprüft werden.", "Could not check the party list.") : tr("Die Gruppenliste konnte nicht repariert werden.", "Could not repair the party list.")}</p> : (
        <>
          <p className="muted">{tr("Diese Charaktere gehören zur Kampagne, fehlen aber in der Gruppenliste:", "These characters belong to this campaign but are missing from the party list:")}</p>
          <ul>{missing!.map((r) => <li key={r.characterId}><b>{r.name}</b> · {d.campaign.memberNames?.[r.uid] ?? tr("Spieler", "Player")}</li>)}</ul>
          <button className="primary" disabled={busy} onClick={() => {
            setBusy(true);
            api.repairRefs(d.campaign.id, missing!)
              .then(() => { toast(tr(`${missing!.length} Charakter(e) wieder in der Gruppe`, `Restored ${missing!.length} character(s) to the party`)); setMissing([]); })
              .catch(() => setError("repair")).finally(() => setBusy(false));
          }}>{tr("Reparieren", "Repair")}</button>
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
  const [error, setError] = useState(false);
  const name = d.campaign.name.trim();
  const go = async () => {
    setError(false);
    try {
      await deleteCampaignTree(db, d.campaign.id, d.uid, { onProgress: setStep });
      navigate("/campaigns", { replace: true });
    } catch {
      setError(true);
      setStep("");
    }
  };
  return (
    <section className="card camp-delete">
      <h2>{tr("Kampagne löschen", "Delete campaign")}</h2>
      {!open ? (
        <button className="danger" onClick={() => setOpen(true)}>{tr("Kampagne löschen …", "Delete campaign…")}</button>
      ) : (
        <div className="stack">
          <p className="muted">
            {tr("Löscht „", "Permanently delete “")}{name}{tr("“ endgültig: Karten, Würfelprotokoll, gesperrte Würfe, Inventar, Gruppenkasse, Notizen, DM-Notizen, Vorlagen, Beitrittsanfragen und den Einladungslink. Die Spieler behalten ihre Charaktere.", "” and its maps, roll log, locked rolls, inventory, party funds, notes, DM notes, templates, join requests and invite link. Players keep their characters.")}
          </p>
          <label className="camp-delete-label">{tr("Tippe den Namen der Kampagne zur Bestätigung", "Type the campaign name to confirm")}
            <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={name} autoComplete="off" disabled={!!step} />
          </label>
          {step && <p className="muted" role="status">{tr("Lösche …", "Deleting…")} {step}</p>}
          {error && <p className="error" role="alert">{tr("Löschen fehlgeschlagen. Du kannst es erneut versuchen. Bereits Gelöschtes bleibt gelöscht.", "Deletion failed. You can try again. Anything already deleted will stay deleted.")}</p>}
          <div className="row">
            <button onClick={() => { setOpen(false); setTyped(""); }} disabled={!!step}>{tr("Abbrechen", "Cancel")}</button>
            <button className="danger" disabled={!!step || typed.trim() !== name} onClick={go}>{tr("Endgültig löschen", "Delete permanently")}</button>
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
      <h2>{tr("Beitrittsanfragen", "Join requests")} {open.length > 0 && <span className="chip">{open.length}</span>}</h2>
      <div className="req-list">
        {open.map((r) => (
          <div key={r.id} className="req-item">
            <b>{r.characterName}</b> <span className="muted">{tr("· Stufe", "· Level")} {r.level} {r.species && api.campaignOption("species", r.species, d.campaign.settings?.ruleset)} {r.className && api.campaignOption("classes", r.className, d.campaign.settings?.ruleset)} · {r.playerName}</span>
            <ul>{r.diffs.map((x) => <li key={x}>{api.campaignDifference(x, d.campaign.settings?.ruleset)}</li>)}</ul>
            <div className="row">
              <button className="primary" onClick={() => run(a.decideRequest(r.id, "approved").then(() => toast(tr(`${r.characterName} freigegeben`, `Approved ${r.characterName}`))))}>{tr("Freigeben", "Approve")}</button>
              <button className="danger" onClick={() => run(a.decideRequest(r.id, "rejected"))}>{tr("Ablehnen", "Decline")}</button>
            </div>
          </div>
        ))}
        {decided.map((r) => (
          <div key={r.id} className="req-item">
            <b>{r.characterName}</b> <span className="req-status">· {r.status === "approved" ? tr("freigegeben – wartet aufs Hinzufügen", "approved – waiting to be added") : tr("abgelehnt", "declined")}</span>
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
  if (players.length === 0) return <p className="muted">{tr("Noch keine Spieler – lade deine Gruppe ein.", "No players yet – invite your party.")}</p>;
  return (
    <div className={compact ? "camp-party compact" : "camp-party"}>
      {players.map((m) => {
        const refs = campaign.characterRefs?.filter((r) => r.uid === m) ?? [];
        const player = campaign.memberNames?.[m] ?? tr("Unbekannt", "Unknown");
        const remove = isDm && !compact && (
          <button className="danger camp-remove" onClick={async () => {
            const names = refs.map((r) => r.name);
            if (await ask(tr("Spieler entfernen", "Remove player"), tr(`${player} aus der Kampagne entfernen?${names.length ? `\nIhre Charaktere ${names.join(", ")} verlassen die Gruppe (die Bögen bleiben erhalten).` : ""}`, `Remove ${player} from the campaign?${names.length ? `\nTheir characters (${names.join(", ")}) will leave the party. They’ll keep the sheets.` : ""}`), true)) run(a.removeMember(m));
          }}>{tr("Entfernen", "Remove")}</button>
        );
        if (refs.length === 0) {
          return (
            <div key={m} className="camp-player empty-char">
              <Portrait name={player} />
              <div className="camp-player-text">
                <b>{player}</b>
                <span className="muted">{tr("Noch kein Charakter", "No character yet")}</span>
              </div>
              {remove}
            </div>
          );
        }
        return refs.map((r) => {
          const line = [r.level ? tr(`Stufe ${r.level}`, `Level ${r.level}`) : null,
            r.species && api.campaignOption("species", r.species, campaign.settings?.ruleset), r.className && api.campaignOption("classes", r.className, campaign.settings?.ruleset)].filter(Boolean).join(" ");
          const href = r.uid === uid ? `/sheet/${r.characterId}` : `/sheet/${r.uid}/${r.characterId}`;
          return (
            <div key={r.characterId} className="camp-player">
              <Portrait name={r.name} className={r.className} charRef={d.demo ? undefined : r} />
              <div className="camp-player-text">
                {d.demo ? <b>{r.name}</b> : <Link to={href} className="camp-char-name">{r.name}</Link>}
                <span className="camp-char-line">{line || tr("Charakter", "Character")}</span>
                <span className="muted camp-player-name">{player}</span>
              </div>
              {!compact && (r.uid === uid || isDm) && (
                <button className="ghost camp-detach" aria-label={tr(`${r.name} lösen`, `Detach ${r.name}`)} title={tr("Charakter lösen", "Detach character")}
                  onClick={async () => await ask(tr("Charakter lösen", "Detach character"), tr(`Nur ${r.name} aus der Gruppe nehmen?\nDer Bogen bleibt erhalten${refs.length > 1 ? `, ${player}s andere Charaktere bleiben in der Gruppe` : ""}.`, `Remove only ${r.name} from the party?\nThe character sheet will be kept${refs.length > 1 ? `, and ${player}’s other characters will stay in the party` : ""}.`), true) && run(a.detach(r))}>✕</button>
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
  const dmName = d.campaign.memberNames?.[d.campaign.ownerId] ?? tr("Unbekannt", "Unknown");
  return (
    <div className="camp-cols">
      <section className="card">
        <h2>{tr("Spielleitung", "Game master")}</h2>
        <div className="camp-player">
          <Portrait name={dmName} />
          <div className="camp-player-text"><b>{dmName}</b><span className="camp-char-line">{tr("Dungeon Master", "Dungeon Master")}</span></div>
        </div>
        <h2 className="camp-mt">{tr("Spieler", "Players")}</h2>
        <PartyCards ctx={ctx} />
        {!d.demo && <AttachCharacter ctx={ctx} />}
        {isDm && <p className="muted camp-mt">{tr("Als DM kannst du über die Charakternamen die Bögen öffnen und TP, EP und Stufe anpassen.", "As DM, select a character’s name to open their sheet and adjust HP, XP and level.")}</p>}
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
        onAttached={(c) => ctx.toast(tr(`${c.name} ist jetzt in der Gruppe`, `${c.name} is now in the party`))} />
    </div>
  );
}

/* Inventory */

const newId = () => Math.random().toString(36).slice(2, 10);

function Inventory({ ctx }: { ctx: Ctx }) {
  const { d, a, isDm, run } = ctx;
  return (
    <div className="stack">
      <GroupFunds ctx={ctx} />
      <InventoryPanel ctx={ctx} title={tr("Gruppeninventar", "Party inventory")} inv={d.inventory} editable={isDm} noCoins
        save={(inv) => run(a.saveInventory(inv))} />
      {isDm && (
        <>
        <section className="card camp-funds">
          <CoinPurse title={tr("Versteckter Geldbeutel (nur DM)", "Hidden purse (DM only)")} coins={normalizeCoins(d.hidden.coins)} log={d.hidden.coinLog ?? []}
            onChange={(delta, note) => a.hiddenCoins(delta, note)} onUndo={() => a.undoHiddenCoins()}
            showWeight={settingsOf(d.campaign).encumbrance} />
        </section>
        <InventoryPanel ctx={ctx} title={tr("Versteckt (nur DM)", "Hidden (DM only)")} hidden inv={d.hidden} editable noCoins
          save={(inv) => run(a.saveHidden(inv))}
          reveal={(item) => {
            run(a.saveHidden({ ...d.hidden, items: d.hidden.items.filter((x) => x.id !== item.id) }));
            run(a.saveInventory({ ...d.inventory, items: [...d.inventory.items, item] }));
            ctx.toast(tr(`${item.name} aufgedeckt`, `Revealed ${item.name}`));
          }} />
        </>
      )}
      {!isDm && <p className="muted">{tr("Das Inventar verwaltet der DM.", "The DM manages the inventory.")}</p>}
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
  const [err, setErr] = useState<"" | "funds" | "transfer" | "split">("");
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
      if (!p) { setErr("funds"); return; }
      if (p.changed && !await ask(tr("Wechseln und bezahlen", "Make change and pay"), tr(`Nicht genug ${COIN_NAME[denom]}münzen in der Gruppenkasse – Wechselgeld machen?\n${fmtDelta(coinDiff(funds0, p.coins))}`, `Not enough ${COIN_NAME[denom].toLowerCase()} coins in the party funds. Make change?\n${fmtDelta(coinDiff(funds0, p.coins))}`))) return;
      funds = coinDiff(funds0, p.coins);
    }
    setBusy(true); setErr("");
    try { await a.giveCoins(r, delta, note.trim() || { kind: "dm" }, funds); toast(tr(`${amountText(n)} ${COIN_LABEL[denom]} an ${r.name}`, `${amountText(n)} ${COIN_LABEL[denom]} to ${r.name}`)); reset(); }
    catch { setErr("transfer"); } finally { setBusy(false); }
  };
  const doSplit = async () => {
    if (n <= 0 || !refs.length) return;
    const { each, rest } = splitCoins(n, denom, refs.length);
    if (!await ask(tr("Münzen aufteilen", "Split coins"), tr(`${amountText(n)} ${COIN_LABEL[denom]} aufteilen: je ${amountText(each[denom])} ${COIN_LABEL[denom]} an ${refs.length} Charaktere, ${amountText(rest[denom])} ${COIN_LABEL[denom]} in die Gruppenkasse?`, `Split ${amountText(n)} ${COIN_LABEL[denom]}? Give each of ${refs.length} characters ${amountText(each[denom])} ${COIN_LABEL[denom]} and put ${amountText(rest[denom])} ${COIN_LABEL[denom]} in party funds?`))) return;
    setBusy(true); setErr("");
    const label: CoinNote = note.trim() || { kind: "loot" };
    const failed: string[] = [];
    try {
      if (each[denom] > 0) for (const r of refs) await a.giveCoins(r, each, label, null).catch(() => failed.push(r.name));
      if (rest[denom] > 0) await a.groupCoins(rest, { kind: "remainder", text: note });
      toast(failed.length ? tr(`Nicht verteilt an: ${failed.join(", ")}`, `Couldn’t distribute to: ${failed.join(", ")}`) : tr(`Beute verteilt: je ${amountText(each[denom])} ${COIN_LABEL[denom]}`, `Loot shared: ${amountText(each[denom])} ${COIN_LABEL[denom]} each`));
      reset();
    } catch { setErr("split"); } finally { setBusy(false); }
  };

  return (
    <section className="card camp-funds">
      <CoinPurse title={tr("Gruppenkasse", "Party funds")} coins={normalizeCoins(d.inventory.coins)} log={d.inventory.coinLog ?? []}
        onChange={(delta, nt) => a.groupCoins(delta, nt)} onUndo={isDm ? () => a.undoGroupCoins() : undefined}
        canAdd={may} canSpend={may} showWeight={settings.encumbrance}
        readOnlyHint={tr("Die Gruppenkasse verwaltet der DM.", "The DM manages party funds.")}>
        {isDm && (
          <div className="camp-funds-dm">
            <div className="row">
              <button className={mode === "give" ? "primary" : ""} onClick={() => setMode(mode === "give" ? "" : "give")} disabled={!refs.length}>{tr("Gold an Spieler geben", "Give players gold")}</button>
              <button className={mode === "split" ? "primary" : ""} onClick={() => setMode(mode === "split" ? "" : "split")} disabled={!refs.length}>{tr("Beute aufteilen", "Split loot")}</button>
            </div>
            {mode && (
              <form className="stack camp-funds-form" onSubmit={(e) => { e.preventDefault(); if (mode === "give") give(); else doSplit(); }}>
                {mode === "give" && (
                  <select value={target} onChange={(e) => setTarget(e.target.value)} aria-label={tr("Charakter", "Character")} required>
                    <option value="">{tr("Charakter wählen…", "Choose a character…")}</option>
                    {refs.map((r) => <option key={r.characterId} value={r.characterId}>{r.name} ({ctx.holderName(r.uid)})</option>)}
                  </select>
                )}
                <div className="purse-row">
                  <input type="number" min={1} inputMode="numeric" placeholder={tr("Betrag", "Amount")} value={amount} onChange={(e) => setAmount(e.target.value)} aria-label={tr("Betrag", "Amount")} />
                  <select value={denom} onChange={(e) => setDenom(e.target.value as CoinKey)} aria-label={tr("Münzart", "Coin type")}>
                    {COIN_KEYS.map((k) => <option key={k} value={k}>{COIN_LABEL[k]}</option>)}
                  </select>
                </div>
                <input placeholder={mode === "split" ? tr("Notiz, z. B. Goblinbeute", "Note, e.g. goblin loot") : tr("Notiz (optional)", "Note (optional)")} maxLength={80} value={note} onChange={(e) => setNote(e.target.value)} aria-label={tr("Notiz", "Note")} />
                {mode === "give" && (
                  <label className="camp-check"><input type="checkbox" checked={fromFunds} onChange={(e) => setFromFunds(e.target.checked)} /> {tr("Aus der Gruppenkasse nehmen", "Take from party funds")}</label>
                )}
                {mode === "split" && n > 0 && (
                  <p className="muted">{tr("Je", "Give")} {amountText(Math.floor(n / refs.length))} {COIN_LABEL[denom]} {tr("an", "to each of")} {refs.length} {tr("Charaktere, Rest", "characters, put the remaining")} {amountText(n % refs.length)} {COIN_LABEL[denom]} {tr("in die Gruppenkasse.", "in party funds.")}</p>
                )}
                <button className="primary" disabled={busy || n <= 0 || (mode === "give" && !target)}>{mode === "give" ? tr("Geben", "Give") : tr("Aufteilen", "Split")}</button>
                {err && <p className="purse-err" role="alert">{err === "funds" ? tr("Nicht genug Münzen in der Gruppenkasse.", "Not enough coins in the party funds.")
                  : err === "split" ? tr("Die Verteilung ist unvollständig. Prüfe vor einem neuen Versuch die Buchungen.", "Distribution was incomplete. Check the transactions before trying again.")
                  : tr("Übertragung fehlgeschlagen. Prüfe die Buchungen und den Kontostand der Gruppenkasse.", "Transfer failed. Check the transactions and the party funds balance.")}</p>}
              </form>
            )}
            <p className="muted purse-hint">{tr("Spieler", "Players")} {playersUse ? tr("dürfen", "can") : tr("dürfen nicht", "can’t")} {tr("selbst Geld einzahlen oder entnehmen – änderbar in den Kampagnen-Einstellungen.", "deposit or withdraw money themselves. Change this in campaign settings.")}</p>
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
        {editable && <button className="primary" onClick={() => setEditing({ id: newId(), name: "", qty: 1, notes: "", holder: "party" })}>{tr("+ Gegenstand", "+ Item")}</button>}
      </div>
      {!noCoins && <div className="camp-coins">
        {(Object.keys(inv.coins) as (keyof Coins)[]).map((k) => (
          <label key={k} className={`camp-coin ${k}`} title={COIN_NAME[k]}>
            {editable
              ? <input type="number" min={0} inputMode="numeric" value={inv.coins[k]} onChange={(e) => setCoin(k, +e.target.value)} aria-label={COIN_NAME[k]} />
              : <b>{amountText(inv.coins[k])}</b>}
            <span>{COIN_LABEL[k]}</span>
          </label>
        ))}
      </div>}
      {!hidden && inv.items.length > 0 && (
        <div className="camp-filter tabs">
          <button className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>{tr("Alle", "All")}</button>
          {holders.map((h) => (
            <button key={h} className={filter === h ? "active" : ""} onClick={() => setFilter(h)}>{ctx.holderName(h)}</button>
          ))}
        </div>
      )}
      {items.length === 0 && <p className="muted">{inv.items.length ? tr("Nichts bei dieser Person.", "This person isn’t carrying anything.") : tr("Noch keine Gegenstände.", "No items yet.")}</p>}
      <ul className="camp-items">
        {items.map((i) => (
          <li key={i.id} className="camp-item">
            <span className="camp-qty">{amountText(i.qty)}×</span>
            <div className="camp-item-text">
              <b>{i.name}</b>
              <span className="muted">
                {ctx.holderName(i.holder)}{i.weight ? ` · ${amountText(i.weight * i.qty)} lb` : ""}{i.notes ? ` · ${i.notes}` : ""}
              </span>
            </div>
            {editable && (
              <div className="camp-item-actions">
                {reveal && <button onClick={() => reveal(i)}>{tr("Aufdecken", "Reveal")}</button>}
                <button className="ghost" onClick={() => setEditing(i)} aria-label={tr(`${i.name} bearbeiten`, `Edit ${i.name}`)}>✎</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="muted camp-weight">{tr("Gesamtgewicht:", "Total weight:")} {amountText(weight)} {tr("lb", "lb")}</p>
      {editing && (
        <ItemSheet item={editing} holders={holders} holderName={ctx.holderName} onSave={upsert} onClose={() => setEditing(null)}
          onDelete={editable && inv.items.some((i) => i.id === editing.id)
            ? async () => { if (!await ask(tr("Gegenstand löschen", "Delete item"), tr(`„${editing.name}“ löschen?`, `Delete “${editing.name}”?`), true)) return; save({ ...inv, items: inv.items.filter((i) => i.id !== editing.id) }); setEditing(null); }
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
    <Sheet title={onDelete ? tr("Gegenstand bearbeiten", "Edit item") : tr("Gegenstand hinzufügen", "Add item")} onClose={onClose}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); if (f.name.trim()) onSave({ ...f, name: f.name.trim() }); }}>
        <label>{tr("Name", "Name")}<input autoFocus required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={tr("z. B. Heiltrank", "e.g. Potion of Healing")} /></label>
        <div className="camp-form-row">
          <label>{tr("Anzahl", "Quantity")}<input type="number" min={1} value={f.qty} onChange={(e) => setF({ ...f, qty: Math.max(1, Math.floor(+e.target.value) || 1) })} /></label>
          <label>{tr("Gewicht (lb)", "Weight (lb)")}<input type="number" min={0} step="0.1" value={f.weight ?? ""} onChange={(e) => setF({ ...f, weight: e.target.value === "" ? undefined : Math.max(0, +e.target.value) })} /></label>
        </div>
        <label>{tr("Bei", "Held by")}
          <select value={f.holder ?? "party"} onChange={(e) => setF({ ...f, holder: e.target.value })}>
            {holders.map((h) => <option key={h} value={h}>{holderName(h)}</option>)}
          </select>
        </label>
        <label>{tr("Notizen", "Notes")}<textarea rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></label>
        <div className="row">
          <button className="primary">{tr("Speichern", "Save")}</button>
          {onDelete && <button type="button" className="danger" onClick={onDelete}>{tr("Löschen", "Delete")}</button>}
        </div>
      </form>
    </Sheet>
  );
}

/* Maps */

const kindLabel = (m: CampaignMap) => (m.kind === "dungeon" ? tr("Kampfkarte", "Battle map") : tr("Weltkarte", "World map"));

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
          ? <img className="camp-world-preview" src={map.previewDataUrl} alt={tr(`Vorschau ${map.name}`, `Preview of ${map.name}`)} />
          : <Banner seed={`world-${map.seed}`}><h3>{map.name}</h3><span>{tr("Weltkarte · Seed", "World map · Seed")} {map.seed}</span></Banner>}
        <Link className="btn primary" to={href}>{tr("Weltkarte öffnen", "Open world map")}</Link>
        <p className="muted camp-credit">
          <a href="https://github.com/Azgaar/Fantasy-Map-Generator" target="_blank" rel="noreferrer">Azgaar's Fantasy Map Generator</a> {tr("– MIT-Lizenz", "– MIT License")}
        </p>
      </div>
    );
  }
  if (map.kind === "world-link") {
    return (
      <div className="camp-world">
        <Banner seed={`world-${map.seed}`}>
          <h3>{map.name}</h3>
          <span>{tr("Weltkarte · Seed", "World map · Seed")} {map.seed}</span>
        </Banner>
        <a className="btn primary" href={worldUrl(map)} target="_blank" rel="noreferrer">{tr("In Azgaar öffnen", "Open in Azgaar")}</a>
        <p className="muted camp-credit">
          <a href="https://github.com/Azgaar/Fantasy-Map-Generator" target="_blank" rel="noreferrer">Azgaar's Fantasy Map Generator</a> {tr("– MIT-Lizenz", "– MIT License")}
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
          <h2>{shown ? shown.name : tr("Aktive Karte", "Active map")}</h2>
          {shown && shown.id === featured?.id && <span className="chip camp-chip-active">{tr("Hervorgehoben", "Featured")}</span>}
          {isDm && shown && !shown.visibleToPlayers && <span className="chip camp-chip-hidden">{tr("Versteckt", "Hidden")}</span>}
        </div>
        {shown
          ? <MapView key={shown.id} map={shown} campaignId={d.demo ? undefined : d.campaign.id} />
          : <p className="muted">{isDm ? tr("Wähle eine Karte aus der Liste und hebe sie für die Gruppe hervor.", "Select a map from the list and feature it for the party.") : tr("Der DM hat noch keine Karte freigegeben.", "The DM hasn’t shared a map yet.")}</p>}
        {isDm && shown && shown.id !== featured?.id && (
          <button className="primary camp-mt" onClick={() => feature(shown)}>{tr("Für Gruppe hervorheben", "Feature for party")}</button>
        )}
      </section>
      <section className="card">
        <div className="camp-sec-head">
          <h2>{tr("Kampagnenkarten", "Campaign maps")}</h2>
          <Link className="btn" to={d.demo ? "/maps" : `/maps?campaign=${d.campaign.id}`}>{tr("+ Neue Karte", "+ New map")}</Link>
        </div>
        {maps.length === 0 && (
          <p className="muted">{isDm
            ? tr("Noch keine Karten. Erstelle im Kartengenerator eine Karte und speichere sie für diese Kampagne.", "No maps yet. Create one in the map generator and save it to this campaign.")
            : tr("Noch keine Karten freigegeben.", "No maps shared yet.")}</p>
        )}
        <ul className="camp-maps">
          {maps.map((m) => (
            <li key={m.id} className={`${m.id === shown?.id ? "active" : ""}${isDm && !m.visibleToPlayers ? " hidden-map" : ""}`}>
              <button className="camp-map-open" onClick={() => setOpenId(m.id)} aria-label={tr(`${m.name} anzeigen`, `Show ${m.name}`)}>
                <MapThumb map={m} />
                <span className="camp-item-text">
                  <b>{m.name}</b>
                  <span className="muted">{kindLabel(m)}{m.id === featured?.id ? tr(" · hervorgehoben", " · featured") : ""}</span>
                </span>
              </button>
              {isDm && (
                <label className="camp-visible" title={tr("Für Spieler sichtbar", "Visible to players")}>
                  <input type="checkbox" role="switch" checked={!!m.visibleToPlayers}
                    onChange={(e) => {
                      run(a.setMapVisible(m.id, e.target.checked));
                      if (!e.target.checked && m.id === featured?.id) run(a.setActiveMap(null));
                    }} />
                  <span>{tr("Für Spieler sichtbar", "Visible to players")}</span>
                </label>
              )}
            </li>
          ))}
        </ul>
        {isDm && <p className="muted camp-mt">{tr("Versteckte Karten sehen Spieler nicht – auch nicht ihren Namen.", "Players can’t see hidden maps or even their names.")}</p>}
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
        placeholder={tr("Aufträge, NSC, Beute …", "Quests, NPCs, loot…")} />
      <small className="muted">{draft === null ? tr("Gespeichert", "Saved") : tr("Wird beim Verlassen des Feldes gespeichert", "Saved when you leave this field")}</small>
    </section>
  );
}

function NotesTab({ ctx }: { ctx: Ctx }) {
  const { d, a, isDm, run } = ctx;
  return (
    <div className="camp-cols">
      <NotesBox title={tr("Gemeinsame Notizen", "Shared notes")} hint={tr("Alle in der Gruppe können hier schreiben.", "Everyone in the party can write here.")} value={d.campaign.notes ?? ""} save={(t) => run(a.saveNotes(t))} />
      {isDm && <NotesBox title={tr("DM-Notizen", "DM notes")} hint={tr("Nur für dich sichtbar.", "Only you can see these.")} value={d.dmNotes} save={(t) => run(a.saveDmNotes(t))} />}
    </div>
  );
}
