import { useConfirm } from "../components/useConfirm";
import { useEffect, useMemo, useRef, useState } from "react";
import { addDoc, collection, deleteDoc, doc, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useUser } from "../lib/useUser";
import type { SavedMap } from "../lib/types";
import { useNavigate, useSearchParams } from "react-router-dom";
import { tr } from "../i18n/locale";
import { WALL, WATER, generateDungeon, normalizeOptions, type Dungeon, type DungeonOptions, type Theme } from "../lib/dungeon";
import "./Maps.css";

const CELL = 32;

const randomSeed = () => String(Math.floor(Math.random() * 1_000_000_000));

interface View { grid: boolean; numbers: boolean; secrets: boolean }

function draw(canvas: HTMLCanvasElement, d: Dungeon, view: View) {
  const c = canvas.getContext("2d");
  if (!c) return;
  const S = CELL;
  canvas.width = d.width * S;
  canvas.height = d.height * S;
  c.fillStyle = "#15120f";
  c.fillRect(0, 0, canvas.width, canvas.height);
  const open = (x: number, y: number) => (d.cells[y]?.[x] ?? WALL) !== WALL;
  // Deterministic speckle, so a map always looks the same.
  const noise = (x: number, y: number) => ((x * 73856093) ^ (y * 19349663)) >>> 0;

  for (let y = 0; y < d.height; y++) {
    for (let x = 0; x < d.width; x++) {
      const v = d.cells[y][x];
      const n = noise(x, y);
      const px = x * S;
      const py = y * S;
      if (v === WALL) {
        const nearFloor = [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => open(x + dx, y + dy)));
        if (nearFloor) {
          c.fillStyle = d.theme === "tavern" ? "#4a3222" : "#3a332b";
          c.fillRect(px, py, S, S);
          c.fillStyle = "rgba(0,0,0,.25)";
          c.fillRect(px + (n % (S - 8)), py + ((n >> 8) % (S - 8)), 7, 5);
        }
        continue;
      }
      const shade = n % 9;
      if (v === WATER) c.fillStyle = `rgb(${70 + shade},${112 + shade},${128 + shade})`;
      else if (d.theme === "tavern") c.fillStyle = `rgb(${178 + shade},${142 + shade},${98 + shade})`;
      else if (d.theme === "cave") c.fillStyle = `rgb(${172 + shade},${157 + shade},${130 + shade})`;
      else c.fillStyle = `rgb(${204 + shade},${189 + shade},${154 + shade})`;
      c.fillRect(px, py, S, S);
      if (view.grid) {
        c.strokeStyle = "rgba(40,30,15,.35)";
        c.lineWidth = 1;
        c.strokeRect(px + 0.5, py + 0.5, S - 1, S - 1);
      }
    }
  }

  // Wall outlines
  c.strokeStyle = "#0b0806";
  c.lineWidth = 4;
  c.beginPath();
  for (let y = 0; y < d.height; y++) {
    for (let x = 0; x < d.width; x++) {
      if (!open(x, y)) continue;
      const px = x * S;
      const py = y * S;
      if (!open(x, y - 1)) { c.moveTo(px, py); c.lineTo(px + S, py); }
      if (!open(x, y + 1)) { c.moveTo(px, py + S); c.lineTo(px + S, py + S); }
      if (!open(x - 1, y)) { c.moveTo(px, py); c.lineTo(px, py + S); }
      if (!open(x + 1, y)) { c.moveTo(px + S, py); c.lineTo(px + S, py + S); }
    }
  }
  c.stroke();

  for (const door of d.doors) {
    const px = door.x * S;
    const py = door.y * S;
    c.fillStyle = "#7a4a22";
    c.strokeStyle = "#1c1008";
    c.lineWidth = 2;
    const [rx, ry, w, h] = door.vertical ? [px + S * 0.35, py + 2, S * 0.3, S - 4] : [px + 2, py + S * 0.35, S - 4, S * 0.3];
    c.fillRect(rx, ry, w, h);
    c.strokeRect(rx, ry, w, h);
  }

  for (const f of d.features) {
    if (f.type === "trap" && !view.secrets) continue;
    const px = f.x * S;
    const py = f.y * S;
    const mx = px + S / 2;
    const my = py + S / 2;
    c.lineWidth = 2;
    c.strokeStyle = "#1c1008";
    if (f.type === "stairsUp" || f.type === "stairsDown") {
      c.beginPath();
      for (let i = 0; i < 5; i++) {
        const half = f.type === "stairsUp" ? 13 - i * 2 : 5 + i * 2;
        c.moveTo(mx - half, py + 5 + i * 5);
        c.lineTo(mx + half, py + 5 + i * 5);
      }
      c.stroke();
      c.fillStyle = "#8b1e1e";
      c.font = "bold 15px Georgia, serif";
      c.fillText(f.type === "stairsUp" ? "▲" : "▼", px + 8, py + S - 1);
    } else if (f.type === "trap") {
      c.strokeStyle = "#a31d1d";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(px + 8, py + 8); c.lineTo(px + S - 8, py + S - 8);
      c.moveTo(px + S - 8, py + 8); c.lineTo(px + 8, py + S - 8);
      c.stroke();
    } else if (f.type === "chest") {
      c.fillStyle = "#9a6a24";
      c.fillRect(px + 6, py + 9, S - 12, S - 16);
      c.strokeRect(px + 6, py + 9, S - 12, S - 16);
      c.fillStyle = "#f0cc5a";
      c.fillRect(mx - 2, my - 2, 5, 6);
    } else if (f.type === "pillar" || f.type === "table") {
      c.fillStyle = f.type === "pillar" ? "#5d554a" : "#6e4524";
      c.beginPath();
      c.arc(mx, my, S * (f.type === "pillar" ? 0.34 : 0.4), 0, Math.PI * 2);
      c.fill();
      c.stroke();
    } else {
      c.fillStyle = "#59361b";
      c.fillRect(px, py + 6, S, S - 12);
    }
  }

  if (view.numbers) {
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold 18px Georgia, serif";
    d.labels.forEach((l, i) => {
      const x = l.x * S + S / 2;
      const y = l.y * S + S / 2;
      c.fillStyle = "rgba(250,242,220,.9)";
      c.beginPath();
      c.arc(x, y, 14, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#6d1313";
      c.fillText(String(i + 1), x, y + 1);
    });
    c.textAlign = "start";
    c.textBaseline = "alphabetic";
  }
}

export default function Maps() {
  const user = useUser();
  const [tab, setTab] = useState<"world" | "dungeon">("world");

  // World map: opens full screen on /world (src/pages/WorldMap.tsx)
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const openWorld = (cid?: string, mapId?: string) => {
    const q = new URLSearchParams();
    if (cid) q.set("campaign", cid);
    if (mapId) q.set("map", mapId);
    navigate(`/world${q.size ? `?${q}` : ""}`);
  };
  // Old links (campaign wizard "Weltkarte jetzt erzeugen"): /maps?campaign=<id>&new=world
  useEffect(() => {
    if (params.get("new") === "world") navigate(`/world${params.get("campaign") ? `?campaign=${params.get("campaign")}` : ""}`, { replace: true });
  }, [params, navigate]);

  // Dungeon
  const [opts, setOpts] = useState<DungeonOptions>(() => normalizeOptions({ seed: randomSeed() }));
  const [form, setForm] = useState<DungeonOptions>(opts);
  const [view, setView] = useState<View>({ grid: true, numbers: true, secrets: true });
  // null = fit the whole map into the frame
  const [zoom, setZoom] = useState<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const zoomBy = (factor: number) => {
    const canvas = canvasRef.current;
    if (!canvas?.width) return;
    const current = zoom ?? canvas.clientWidth / canvas.width;
    setZoom(Math.max(0.1, Math.min(2, current * factor)));
  };
  const dungeon = useMemo(() => generateDungeon(opts), [opts]);

  // Storage
  const [campaigns, setCampaigns] = useState<{ id: string; name: string }[]>([]);
  const [campaignId, setCampaignId] = useState("");
  const [saved, setSaved] = useState<SavedMap[]>([]);
  const ask = useConfirm([user?.uid, campaignId, saved]);
  const [name, setName] = useState("");
  const [status, setStatus] = useState<[string, string] | null>(null);

  useEffect(() => {
    if (canvasRef.current) draw(canvasRef.current, dungeon, view);
  }, [dungeon, view]);

  useEffect(() => {
    if (!user) { setCampaigns([]); setCampaignId(""); return; }
    return onSnapshot(
      query(collection(db, "campaigns"), where("members", "array-contains", user.uid)),
      (s) => setCampaigns(s.docs.map((x) => ({ id: x.id, name: String(x.data().name ?? x.id) }))),
      (e) => setStatus([`Kampagnen konnten nicht geladen werden: ${e.message}`, `Could not load campaigns: ${e.message}`]),
    );
  }, [user]);

  const path = user ? (campaignId ? `campaigns/${campaignId}/maps` : `users/${user.uid}/maps`) : "";

  useEffect(() => {
    setSaved([]);
    if (!path) return;
    // In a campaign, rules only let players list maps they created or that the DM made visible;
    // here we list your own maps – the campaign's Karten tab shows the shared ones.
    const src = campaignId && user ? query(collection(db, path), where("createdBy", "==", user.uid)) : collection(db, path);
    return onSnapshot(
      src,
      (s) => setSaved(s.docs.map((x) => ({ ...(x.data() as SavedMap), id: x.id })).sort((a, b) => b.createdAt - a.createdAt)),
      (e) => setStatus([`Karten konnten nicht geladen werden: ${e.message}`, `Could not load maps: ${e.message}`]),
    );
  }, [path]);

  const generate = (next: Partial<DungeonOptions>) => {
    const o = normalizeOptions({ ...form, ...next });
    setForm(o);
    setOpts(o);
  };

  const save = async () => {
    if (!path) return;
    const map: SavedMap = {
      name: name.trim() || tr(`Karte ${opts.seed}`, `Map ${opts.seed}`),
      kind: "dungeon",
      seed: opts.seed,
      data: JSON.stringify(opts),
      createdAt: Date.now(),
      ...(campaignId && user ? { createdBy: user.uid, visibleToPlayers: false } : {}),
    } as SavedMap;
    try {
      setStatus(["Speichere…", "Saving…"]);
      await addDoc(collection(db, path), map);
      setName("");
      setStatus([`„${map.name}“ gespeichert.`, `Saved “${map.name}”.`]);
    } catch (e) {
      setStatus([`Speichern fehlgeschlagen: ${(e as Error).message}`, `Could not save map: ${(e as Error).message}`]);
    }
  };

  const open = (m: SavedMap) => {
    if ((m.kind as string) === "azgaar" || m.kind === "world-link") {
      openWorld(campaignId || undefined, m.id);
      return;
    }
    let stored: Partial<DungeonOptions> = {};
    try { stored = JSON.parse(m.data ?? "{}"); } catch { /* fall back to the seed */ }
    setTab("dungeon");
    generate({ ...stored, seed: m.seed });
  };

  const remove = async (m: SavedMap) => {
    if (!m.id || !await ask(tr("Karte löschen", "Delete map"), tr(`Karte „${m.name}“ löschen?`, `Delete map “${m.name}”?`), true)) return;
    try { await deleteDoc(doc(db, path, m.id)); }
    catch (e) { setStatus([`Löschen fehlgeschlagen: ${(e as Error).message}`, `Could not delete map: ${(e as Error).message}`]); }
  };

  const download = () => {
    const a = document.createElement("a");
    a.href = canvasRef.current?.toDataURL("image/png") ?? "";
    a.download = `${tr("karte", "map")}-${opts.theme}-${opts.seed}.png`;
    a.click();
  };

  const toggle = (key: keyof View, label: string) => (
    <label>
      <input type="checkbox" checked={view[key]} onChange={(e) => setView({ ...view, [key]: e.target.checked })} /> {label}
    </label>
  );

  return (
    <div className="page maps">
      <h1>{tr("Karten", "Maps")}</h1>
      <div className="tabs">
        <button className={tab === "world" ? "active" : ""} onClick={() => setTab("world")}>{tr("Weltkarte", "World map")}</button>
        <button className={tab === "dungeon" ? "active" : ""} onClick={() => setTab("dungeon")}>{tr("Dungeon / Battlemap", "Dungeon / Battle map")}</button>
      </div>

      <section hidden={tab !== "world"}>
        <div className="card maps-world">
          <h3>{tr("Weltkarte", "World map")}</h3>
          <p className="muted">{tr("Der Kartengenerator öffnet im Vollbild. Fünf Bereiche führen dich durch: Erstellen, Ebenen, Bearbeiten, Stil und Kampagne.", "The map generator opens in full screen. Five sections guide you through it: Create, Layers, Edit, Style and Campaign.")}</p>
          <button className="primary" onClick={() => openWorld(campaignId || undefined)}>{tr("Weltkarte öffnen", "Open world map")}</button>
        </div>
        <p className="muted maps-credit">
          <a href="https://github.com/Azgaar/Fantasy-Map-Generator" target="_blank" rel="noreferrer">{tr("Azgaar's Fantasy Map Generator – MIT-Lizenz", "Azgaar's Fantasy Map Generator – MIT License")}</a>
        </p>
      </section>

      <section hidden={tab !== "dungeon"}>
        <div className="maps-row">
          <select value={form.theme} aria-label={tr("Typ", "Type")} onChange={(e) => generate({ theme: e.target.value as Theme })}>
            <option value="dungeon">{tr("Dungeon", "Dungeon")}</option>
            <option value="cave">{tr("Höhle", "Cave")}</option>
            <option value="tavern">{tr("Taverne / Gebäude", "Tavern / Building")}</option>
          </select>
          <button type="button" className="primary" onClick={() => generate({ seed: randomSeed() })}>{tr("Neu generieren", "Regenerate")}</button>
        </div>
        <details className="maps-options">
          <summary>{tr("Optionen", "Options")}</summary>
          <div className="maps-options-body">
            <form className="maps-fields" onSubmit={(e) => { e.preventDefault(); generate({}); }}>
              <label>{tr("Seed", "Seed")} <input value={form.seed} onChange={(e) => setForm({ ...form, seed: e.target.value })} /></label>
              <label>{tr("Breite", "Width")} <input type="number" min={20} max={100} value={form.width || ""} onChange={(e) => setForm({ ...form, width: Number(e.target.value) })} /></label>
              <label>{tr("Höhe", "Height")} <input type="number" min={20} max={100} value={form.height || ""} onChange={(e) => setForm({ ...form, height: Number(e.target.value) })} /></label>
              <label>{tr("Räume", "Rooms")} <input type="number" min={2} max={40} value={form.rooms || ""} onChange={(e) => setForm({ ...form, rooms: Number(e.target.value) })} /></label>
              <button type="submit">{tr("Anwenden", "Apply")}</button>
            </form>
            <div className="maps-toggles">
              {toggle("grid", tr("Raster", "Grid"))}
              {toggle("numbers", tr("Raumnummern", "Room numbers"))}
              {toggle("secrets", tr("Fallen zeigen (SL)", "Show traps (DM)"))}
            </div>
            <button type="button" onClick={download}>{tr("PNG herunterladen", "Download PNG")}</button>
          </div>
        </details>
        <div className={"maps-canvas" + (zoom === null ? " fit" : "")}>
          <canvas aria-label={tr("Dungeon-Karte", "Dungeon map")} ref={canvasRef} style={zoom === null ? undefined : { width: dungeon.width * CELL * zoom }} />
        </div>
        <div className="maps-zoom">
          <button type="button" onClick={() => zoomBy(1 / 1.3)} aria-label={tr("Verkleinern", "Zoom out")}>−</button>
          <button type="button" aria-pressed={zoom === null} onClick={() => setZoom(null)}>{tr("Anpassen", "Fit to screen")}</button>
          <button type="button" onClick={() => zoomBy(1.3)} aria-label={tr("Vergrößern", "Zoom in")}>+</button>
          <span className="muted">{tr("1 Feld = 5 ft", "1 square = 5 ft")}</span>
        </div>
        <p className="muted maps-credit">{tr("▲▼ Treppen · ✕ Falle · goldene Kiste = Schatz · brauner Balken = Tür · blau = flaches Wasser", "▲▼ Stairs · ✕ Trap · Gold chest = treasure · Brown bar = door · Blue = shallow water")}</p>
      </section>

      <div className="card maps-saved">
        <h3>{tr("Gespeicherte Karten", "Saved maps")}</h3>
        {!user ? (
          <p className="muted">{tr("Melde dich an, um Karten zu speichern.", "Sign in to save maps.")}</p>
        ) : (
          <>
            <div className="maps-row">
              <select aria-label={tr("Kartensammlung", "Map collection")} value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>
                <option value="">{tr("Meine Karten (privat)", "My maps (private)")}</option>
                {campaigns.map((c) => <option key={c.id} value={c.id}>{tr("Kampagne:", "Campaign:")} {c.name}</option>)}
              </select>
              {tab === "dungeon" && (
                <>
                  <input aria-label={tr("Name der Karte", "Map name")} value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("Name der Karte", "Map name")} />
                  <button className="primary" onClick={save}>{tr("Battlemap speichern", "Save battle map")}</button>
                </>
              )}
            </div>
            {saved.length === 0 && <p className="muted">{tr("Noch keine Karten gespeichert.", "No maps saved yet.")}</p>}
            <ul className="maps-list">
              {saved.map((m) => (
                <li key={m.id}>
                  <span>{m.name} <span className="muted">· {m.kind === "dungeon" ? tr("Battlemap", "Battle map") : tr("Weltkarte", "World map")} · {tr("Seed", "Seed")} {m.seed}</span></span>
                  <span className="maps-row">
                    <button onClick={() => open(m)}>{tr("Öffnen", "Open")}</button>
                    <button onClick={() => remove(m)}>{tr("Löschen", "Delete")}</button>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
        {status && <p className="muted" role="status">{tr(...status)}</p>}
      </div>
    </div>
  );
}
