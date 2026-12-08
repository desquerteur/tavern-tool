import { useEffect, useMemo, useRef, useState } from "react";
import { addDoc, collection, deleteDoc, doc, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useUser } from "../lib/useUser";
import type { SavedMap } from "../lib/types";
import { WALL, WATER, generateDungeon, normalizeOptions, type Dungeon, type DungeonOptions, type Theme } from "../lib/dungeon";
import "./Maps.css";

const AZGAAR = "https://azgaar.github.io/Fantasy-Map-Generator/";
const CELL = 32;

const randomSeed = () => String(Math.floor(Math.random() * 1_000_000_000));
const worldUrl = (seed: string) => (seed ? `${AZGAAR}?seed=${encodeURIComponent(seed)}` : AZGAAR);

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

  // World map
  const [seedInput, setSeedInput] = useState("");
  const [worldSeed, setWorldSeed] = useState("");

  // Dungeon
  const [opts, setOpts] = useState<DungeonOptions>(() => normalizeOptions({ seed: randomSeed() }));
  const [form, setForm] = useState<DungeonOptions>(opts);
  const [view, setView] = useState<View>({ grid: true, numbers: true, secrets: true });
  const [zoom, setZoom] = useState(0.5);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dungeon = useMemo(() => generateDungeon(opts), [opts]);

  // Storage
  const [campaigns, setCampaigns] = useState<{ id: string; name: string }[]>([]);
  const [campaignId, setCampaignId] = useState("");
  const [saved, setSaved] = useState<SavedMap[]>([]);
  const [name, setName] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (canvasRef.current) draw(canvasRef.current, dungeon, view);
  }, [dungeon, view]);

  useEffect(() => {
    if (!user) { setCampaigns([]); setCampaignId(""); return; }
    return onSnapshot(
      query(collection(db, "campaigns"), where("members", "array-contains", user.uid)),
      (s) => setCampaigns(s.docs.map((x) => ({ id: x.id, name: String(x.data().name ?? x.id) }))),
      (e) => setStatus(`Kampagnen konnten nicht geladen werden: ${e.message}`),
    );
  }, [user]);

  const path = user ? (campaignId ? `campaigns/${campaignId}/maps` : `users/${user.uid}/maps`) : "";

  useEffect(() => {
    setSaved([]);
    if (!path) return;
    return onSnapshot(
      collection(db, path),
      (s) => setSaved(s.docs.map((x) => ({ ...(x.data() as SavedMap), id: x.id })).sort((a, b) => b.createdAt - a.createdAt)),
      (e) => setStatus(`Karten konnten nicht geladen werden: ${e.message}`),
    );
  }, [path]);

  const generate = (next: Partial<DungeonOptions>) => {
    const o = normalizeOptions({ ...form, ...next });
    setForm(o);
    setOpts(o);
  };

  const loadWorld = (seed: string) => {
    setSeedInput(seed);
    setWorldSeed(seed);
  };

  const save = async () => {
    if (!path) return;
    const world = tab === "world";
    const seed = world ? seedInput.trim() : opts.seed;
    if (world && !seed) { setStatus("Bitte zuerst einen Seed eingeben oder „Zufällige Welt“ wählen."); return; }
    if (world) setWorldSeed(seed);
    const map: SavedMap = {
      name: name.trim() || `${world ? "Welt" : "Karte"} ${seed}`,
      kind: world ? "world-link" : "dungeon",
      seed,
      data: world ? worldUrl(seed) : JSON.stringify(opts),
      createdAt: Date.now(),
    };
    try {
      setStatus("Speichere…");
      await addDoc(collection(db, path), map);
      setName("");
      setStatus(`„${map.name}“ gespeichert.`);
    } catch (e) {
      setStatus(`Speichern fehlgeschlagen: ${(e as Error).message}`);
    }
  };

  const open = (m: SavedMap) => {
    if (m.kind === "world-link") {
      setTab("world");
      loadWorld(m.seed);
      return;
    }
    let stored: Partial<DungeonOptions> = {};
    try { stored = JSON.parse(m.data ?? "{}"); } catch { /* fall back to the seed */ }
    setTab("dungeon");
    generate({ ...stored, seed: m.seed });
  };

  const remove = async (m: SavedMap) => {
    if (!m.id || !window.confirm(`Karte „${m.name}“ löschen?`)) return;
    try { await deleteDoc(doc(db, path, m.id)); }
    catch (e) { setStatus(`Löschen fehlgeschlagen: ${(e as Error).message}`); }
  };

  const download = () => {
    const a = document.createElement("a");
    a.href = canvasRef.current?.toDataURL("image/png") ?? "";
    a.download = `karte-${opts.theme}-${opts.seed}.png`;
    a.click();
  };

  const toggle = (key: keyof View, label: string) => (
    <label>
      <input type="checkbox" checked={view[key]} onChange={(e) => setView({ ...view, [key]: e.target.checked })} /> {label}
    </label>
  );

  return (
    <div className="page maps">
      <h1>Karten</h1>
      <div className="maps-row">
        <button className={tab === "world" ? "primary" : ""} onClick={() => setTab("world")}>Weltkarte</button>
        <button className={tab === "dungeon" ? "primary" : ""} onClick={() => setTab("dungeon")}>Dungeon / Battlemap</button>
      </div>

      {/* Both tabs stay mounted so switching does not reload the world map. */}
      <section hidden={tab !== "world"}>
        <form className="maps-row" onSubmit={(e) => { e.preventDefault(); loadWorld(seedInput.trim()); }}>
          <input value={seedInput} onChange={(e) => setSeedInput(e.target.value.replace(/\D/g, ""))} placeholder="Seed (Zahl)" inputMode="numeric" />
          <button type="submit">Laden</button>
          <button type="button" onClick={() => loadWorld(randomSeed())}>Zufällige Welt</button>
          <a href={worldUrl(worldSeed)} target="_blank" rel="noreferrer"><button type="button">In neuem Tab öffnen</button></a>
        </form>
        <iframe key={worldSeed} className="maps-world" src={worldUrl(worldSeed)} title="Weltkarte" allow="fullscreen" />
        <p className="muted maps-credit">
          <a href="https://github.com/Azgaar/Fantasy-Map-Generator" target="_blank" rel="noreferrer">Azgaar's Fantasy Map Generator – MIT License</a>
        </p>
      </section>

      <section hidden={tab !== "dungeon"}>
        <form className="maps-row" onSubmit={(e) => { e.preventDefault(); generate({}); }}>
          <label>Seed <input value={form.seed} onChange={(e) => setForm({ ...form, seed: e.target.value })} /></label>
          <label>Typ{" "}
            <select value={form.theme} onChange={(e) => generate({ theme: e.target.value as Theme })}>
              <option value="dungeon">Dungeon</option>
              <option value="cave">Höhle</option>
              <option value="tavern">Taverne / Gebäude</option>
            </select>
          </label>
          <label>Breite <input type="number" min={20} max={100} value={form.width || ""} onChange={(e) => setForm({ ...form, width: Number(e.target.value) })} /></label>
          <label>Höhe <input type="number" min={20} max={100} value={form.height || ""} onChange={(e) => setForm({ ...form, height: Number(e.target.value) })} /></label>
          <label>Räume <input type="number" min={2} max={40} value={form.rooms || ""} onChange={(e) => setForm({ ...form, rooms: Number(e.target.value) })} /></label>
          <button type="submit">Anwenden</button>
          <button type="button" className="primary" onClick={() => generate({ seed: randomSeed() })}>Neu generieren</button>
        </form>
        <div className="maps-row">
          {toggle("grid", "Raster")}
          {toggle("numbers", "Raumnummern")}
          {toggle("secrets", "Fallen zeigen (SL)")}
          <label>Zoom <input type="range" min={0.25} max={1.5} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} /></label>
          <button onClick={download}>PNG herunterladen</button>
          <span className="muted">1 Feld = 5 ft</span>
        </div>
        <div className="maps-canvas">
          <canvas ref={canvasRef} style={{ width: dungeon.width * CELL * zoom }} />
        </div>
        <p className="muted maps-credit">▲▼ Treppen · ✕ Falle · goldene Kiste = Schatz · brauner Balken = Tür · blau = flaches Wasser</p>
      </section>

      <div className="card">
        <h3>Gespeicherte Karten</h3>
        {!user ? (
          <p className="muted">Melde dich an, um Karten zu speichern.</p>
        ) : (
          <>
            <div className="maps-row">
              <select value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>
                <option value="">Meine Karten (privat)</option>
                {campaigns.map((c) => <option key={c.id} value={c.id}>Kampagne: {c.name}</option>)}
              </select>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name der Karte" />
              <button className="primary" onClick={save}>
                {tab === "world" ? "Weltkarte (Seed) speichern" : "Battlemap speichern"}
              </button>
            </div>
            {saved.length === 0 && <p className="muted">Noch keine Karten gespeichert.</p>}
            <ul className="maps-list">
              {saved.map((m) => (
                <li key={m.id}>
                  <span>{m.name} <span className="muted">· {m.kind === "world-link" ? "Welt" : "Battlemap"} · Seed {m.seed}</span></span>
                  <span className="maps-row">
                    <button onClick={() => open(m)}>Öffnen</button>
                    <button onClick={() => remove(m)}>Löschen</button>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
        {status && <p className="muted" role="status">{status}</p>}
      </div>
    </div>
  );
}
