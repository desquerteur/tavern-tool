// Firestore storage for Azgaar's Fantasy Map Generator (.map files) on the Spark plan (no Storage):
// the .map text is gzipped and split into Bytes chunks of <= 900 KB in maps/{mapId}/chunks/{i};
// maps/{mapId} holds the meta data. Chunks are written first, then the meta doc (firestore.rules
// lets members create chunks only while the meta doc does not exist; overwriting is DM-only).
import {
  Bytes, collection, deleteDoc, doc, getDoc, getDocs, orderBy, query, serverTimestamp, setDoc, updateDoc, where,
  type DocumentData,
} from "firebase/firestore";
import { tr } from "../i18n/locale";
import { db } from "./firebase";

export type AzgaarTarget = { kind: "campaign"; campaignId: string } | { kind: "user"; uid: string };

/** Generator settings worth reusing: Azgaar's pinned options plus the style preset. */
export interface AzgaarOptions {
  /** localStorage "fmg-locks": the values the user set by hand in the options panel. */
  pins: Record<string, unknown>;
  /** options.map.style.preset */
  stylePreset?: string;
  /** options.generation at save time (informational, the pins drive the next generation). */
  generation?: Record<string, unknown>;
}

export interface AzgaarMapMeta {
  id: string;
  kind: "azgaar";
  name: string;
  seed: string;
  options: AzgaarOptions | null;
  chunkCount: number;
  sizeBytes: number;
  textBytes: number;
  rev: string;
  previewDataUrl?: string;
  createdAt: number;
  updatedAt?: number;
  createdBy: string;
  visibleToPlayers?: boolean;
}

export interface AzgaarPreset {
  id: string;
  name: string;
  options: AzgaarOptions;
  createdAt: number;
  createdBy: string;
}

export const CHUNK_BYTES = 900_000;

const basePath = (t: AzgaarTarget) => (t.kind === "campaign" ? `campaigns/${t.campaignId}` : `users/${t.uid}`);
const mapsCol = (t: AzgaarTarget) => collection(db, `${basePath(t)}/maps`);
const mapRef = (t: AzgaarTarget, id: string) => doc(db, `${basePath(t)}/maps/${id}`);
const chunksCol = (t: AzgaarTarget, id: string) => collection(db, `${basePath(t)}/maps/${id}/chunks`);
const chunkRef = (t: AzgaarTarget, id: string, i: number) => doc(db, `${basePath(t)}/maps/${id}/chunks/${i}`);
const presetsCol = (t: AzgaarTarget) => collection(db, `${basePath(t)}/presets`);

// Firestore rejects undefined fields.
const clean = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

export async function gzipText(text: string): Promise<Uint8Array> {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function gunzipText(bytes: Uint8Array): Promise<string> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Response(stream).text();
}

export function splitBytes(bytes: Uint8Array, size = CHUNK_BYTES): Uint8Array[] {
  const out: Uint8Array[] = [];
  for (let i = 0; i < bytes.length; i += size) out.push(bytes.subarray(i, i + size));
  return out.length ? out : [new Uint8Array(0)];
}

export function joinBytes(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

export interface SaveAzgaarInput {
  name: string;
  mapText: string;
  previewDataUrl?: string;
  seed: string;
  options?: AzgaarOptions | null;
  uid: string;
  /** Overwrite this map (DM or own "Meine Karten" only); otherwise a new map is created. */
  mapId?: string;
  /** Campaign maps: shown to players. Players can only create hidden maps. */
  visibleToPlayers?: boolean;
}

/** Save a .map text; returns the map id. */
export async function saveAzgaarMap(target: AzgaarTarget, input: SaveAzgaarInput): Promise<string> {
  const gz = await gzipText(input.mapText);
  const parts = splitBytes(gz);
  const id = input.mapId ?? doc(mapsCol(target)).id;
  const rev = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const previous = input.mapId ? await getDoc(mapRef(target, id)) : null;
  const oldCount = previous?.exists() ? Number(previous.data().chunkCount) || 0 : 0;

  // chunks first: the meta doc makes the map visible and locks chunk creation for non-DMs
  for (let i = 0; i < parts.length; i++) {
    await setDoc(chunkRef(target, id, i), { i, rev, data: Bytes.fromUint8Array(parts[i]) });
  }
  const now = Date.now();
  const meta: Omit<AzgaarMapMeta, "id"> & { serverTime?: unknown } = {
    kind: "azgaar",
    name: input.name.trim() || tr("Unbenannte Karte", "Untitled map"),
    seed: String(input.seed ?? ""),
    options: input.options ?? null,
    chunkCount: parts.length,
    sizeBytes: gz.length,
    textBytes: new TextEncoder().encode(input.mapText).length,
    rev,
    previewDataUrl: input.previewDataUrl,
    createdAt: previous?.exists() ? Number(previous.data().createdAt) || now : now,
    updatedAt: now,
    createdBy: previous?.exists() ? String(previous.data().createdBy ?? input.uid) : input.uid,
  };
  if (target.kind === "campaign") meta.visibleToPlayers = Boolean(input.visibleToPlayers);
  const data = { ...clean(meta), serverTime: serverTimestamp() };
  if (previous?.exists()) await updateDoc(mapRef(target, id), data);
  else await setDoc(mapRef(target, id), data);
  for (let i = parts.length; i < oldCount; i++) await deleteDoc(chunkRef(target, id, i)).catch(() => {});
  return id;
}

export async function getAzgaarMapMeta(target: AzgaarTarget, mapId: string): Promise<AzgaarMapMeta | null> {
  const snap = await getDoc(mapRef(target, mapId));
  if (!snap.exists()) return null;
  const d = snap.data() as DocumentData;
  if (d.kind !== "azgaar") return null;
  return { ...(d as Omit<AzgaarMapMeta, "id">), id: snap.id };
}

/** Reassemble, check and decompress a saved map; returns its meta and the .map text. */
export async function loadAzgaarMap(target: AzgaarTarget, mapId: string): Promise<{ meta: AzgaarMapMeta; mapText: string }> {
  const meta = await getAzgaarMapMeta(target, mapId);
  if (!meta) throw new Error(tr("Karte nicht gefunden oder keine Azgaar-Karte.", "Map not found or not an Azgaar map."));
  const snap = await getDocs(query(chunksCol(target, mapId), orderBy("i")));
  const chunks = snap.docs.map((d) => d.data()).filter((c) => c.i < meta.chunkCount);
  if (chunks.length !== meta.chunkCount) throw new Error(tr(`Karte unvollständig (${chunks.length}/${meta.chunkCount} Teile).`, `Incomplete map (${chunks.length}/${meta.chunkCount} parts).`));
  if (chunks.some((c) => c.rev !== meta.rev)) throw new Error(tr("Die Karte wird gerade gespeichert – bitte gleich erneut laden.", "The map is being saved. Try loading it again in a moment."));
  const bytes = joinBytes(chunks.map((c) => (c.data as Bytes).toUint8Array()));
  return { meta, mapText: await gunzipText(bytes) };
}

/** Delete a map with its chunks (DM / owner). */
export async function deleteAzgaarMap(target: AzgaarTarget, mapId: string) {
  const meta = await getAzgaarMapMeta(target, mapId);
  for (let i = 0; i < (meta?.chunkCount ?? 0); i++) await deleteDoc(chunkRef(target, mapId, i)).catch(() => {});
  await deleteDoc(mapRef(target, mapId));
}

export async function listAzgaarMaps(target: AzgaarTarget): Promise<AzgaarMapMeta[]> {
  const snap = await getDocs(mapsCol(target));
  return snap.docs
    .map((d) => ({ ...(d.data() as Omit<AzgaarMapMeta, "id">), id: d.id }))
    .filter((m) => m.kind === "azgaar")
    .sort((a, b) => (b.updatedAt ?? b.createdAt) - (a.updatedAt ?? a.createdAt));
}

/**
 * Maps this user may open: everything in "Meine Karten" or as campaign DM; as a player only maps the DM made
 * visible plus their own (firestore.rules only allows those two queries for players).
 */
export async function listLoadableMaps(target: AzgaarTarget, uid: string, isDm: boolean): Promise<AzgaarMapMeta[]> {
  if (target.kind === "user" || isDm) return listAzgaarMaps(target);
  const [vis, own] = await Promise.all([
    getDocs(query(mapsCol(target), where("visibleToPlayers", "==", true))),
    getDocs(query(mapsCol(target), where("createdBy", "==", uid))),
  ]);
  const seen = new Map<string, AzgaarMapMeta>();
  for (const d of [...vis.docs, ...own.docs]) seen.set(d.id, { ...(d.data() as Omit<AzgaarMapMeta, "id">), id: d.id });
  return [...seen.values()]
    .filter((m) => m.kind === "azgaar")
    .sort((a, b) => (b.updatedAt ?? b.createdAt) - (a.updatedAt ?? a.createdAt));
}

/* Presets */

export async function saveAzgaarPreset(target: AzgaarTarget, name: string, options: AzgaarOptions, uid: string) {
  const ref = doc(presetsCol(target));
  await setDoc(ref, clean({ name: name.trim() || tr("Vorlage", "Preset"), options, createdAt: Date.now(), createdBy: uid }));
  return ref.id;
}

export async function listAzgaarPresets(target: AzgaarTarget): Promise<AzgaarPreset[]> {
  const snap = await getDocs(presetsCol(target));
  return snap.docs
    .map((d) => ({ ...(d.data() as Omit<AzgaarPreset, "id">), id: d.id }))
    .sort((a, b) => b.createdAt - a.createdAt);
}

/* Bridge to the iframe (same origin): window.FMG is Azgaar's console surface, see public/azgaar/TAVERN_TOOL.md */

type AsyncFn = (...a: unknown[]) => Promise<unknown>;
/** Set by public/azgaar/tavern/tavern-bridge.js inside the iframe (see AZGAAR-PATCHES.md). */
export interface TavernBridge {
  /** Show one tab of Azgaar's own menu as a floating pane ("style" = style editor, "tools" = heightmap tools). */
  showPane(tab: "style" | "tools", title: string): void;
  hidePane(): void;
  pane(): string | null;
}
export interface FmgWindow extends Window {
  TavernBridge?: TavernBridge;
  FMG?: {
    options: { map: { seed: string; style: { preset: string }; lore: { name: string }; graph?: { width: number; height: number } }; generation: Record<string, unknown>; app: { mode: string | null } };
    pack: { burgs: unknown[]; states: unknown[]; cultures: unknown[]; religions: unknown[] };
    mapHistory: unknown[];
    regenerateMap: (config?: unknown) => void;
    Layers: { has(id: string): boolean; isOn(id: string): boolean; toggle(id: string): void; set(ids: string[]): void };
    Pins: { all(): Record<string, unknown>; set(key: string, value: unknown): void; clear(key: string): void; clearAll(): void };
    /** Lazy proxies: every call returns a promise. */
    Controllers: Record<string, Record<string, AsyncFn>>;
    Services: { Save: Record<string, AsyncFn>; Load: Record<string, AsyncFn>; ExportMap: Record<string, AsyncFn> };
  };
}

const PINS_KEY = "fmg-locks";
const OPTIONS_KEY = "fmg-options";
/** Pins that belong to one map, not to a reusable preset. */
const MAP_ONLY_PINS = ["mapName", "mapWidth", "mapHeight"];

export function readAzgaarOptions(win: FmgWindow): AzgaarOptions {
  let pins: Record<string, unknown> = {};
  try { pins = JSON.parse(win.localStorage.getItem(PINS_KEY) ?? "{}") ?? {}; } catch { /* broken storage */ }
  for (const k of MAP_ONLY_PINS) delete pins[k];
  const o = win.FMG?.options;
  return clean({ pins, stylePreset: o?.map.style.preset, generation: o?.generation });
}

/** Write a preset into Azgaar's storage before the iframe boots, so the very first map uses it. */
export function writeAzgaarOptions(win: Window, opt: AzgaarOptions) {
  let pins: Record<string, unknown> = {};
  try { pins = JSON.parse(win.localStorage.getItem(PINS_KEY) ?? "{}") ?? {}; } catch { /* broken storage */ }
  const keep = Object.fromEntries(Object.entries(pins).filter(([k]) => MAP_ONLY_PINS.includes(k) && k !== "mapName"));
  win.localStorage.setItem(PINS_KEY, JSON.stringify({ ...keep, ...opt.pins }));
  if (opt.stylePreset) {
    try {
      const stored = JSON.parse(win.localStorage.getItem(OPTIONS_KEY) ?? "{}") ?? {};
      stored.map = { ...(stored.map ?? {}), style: { ...(stored.map?.style ?? {}), preset: opt.stylePreset } };
      stored.app = { ...(stored.app ?? {}), onLoad: "random" };
      win.localStorage.setItem(OPTIONS_KEY, JSON.stringify(stored));
    } catch { /* broken storage: style stays */ }
  }
}

/** Resolves on Azgaar's "map:generated" event (fired after generation and after a load). */
export function waitForMap(win: Window, timeoutMs = 120_000): Promise<void> {
  return new Promise((resolve, reject) => {
    const t = win.setTimeout(() => reject(new Error(tr("Zeitüberschreitung beim Erzeugen der Karte.", "Map generation timed out."))), timeoutMs);
    win.addEventListener("map:generated", () => { win.clearTimeout(t); resolve(); }, { once: true });
  });
}

/** Resolves once the generator is booted and a first map is on screen. */
export async function waitForFmg(win: FmgWindow, timeoutMs = 120_000): Promise<NonNullable<FmgWindow["FMG"]>> {
  const start = Date.now();
  while (!(win.FMG && win.FMG.mapHistory.length > 0)) {
    if (Date.now() - start > timeoutMs) throw new Error(tr("Der Kartengenerator ist nicht gestartet.", "The map generator failed to start."));
    await new Promise((r) => setTimeout(r, 200));
  }
  return win.FMG;
}

export async function getMapText(win: FmgWindow): Promise<string> {
  const fmg = await waitForFmg(win);
  if (fmg.options.app.mode) throw new Error(tr("Bitte zuerst den Bearbeitungsmodus in der Karte beenden.", "Exit map editing mode first."));
  return String(await fmg.Services.Save.prepareMapData());
}

export async function loadMapText(win: FmgWindow, mapText: string): Promise<void> {
  const fmg = await waitForFmg(win);
  const done = waitForMap(win);
  await fmg.Services.Load.uploadMap(new Blob([mapText], { type: "text/plain" }));
  await done;
  // Upstream's loader leaves the "fog" mask (dims everything outside a highlighted state or province) at the
  // size of the map that was on screen before; a larger loaded map would stay undimmed at its right and bottom.
  const size = fmg.options.map.graph;
  const fog = win.document.querySelector("#fog > rect");
  if (fog && size?.width && size.height) {
    fog.setAttribute("width", String(size.width));
    fog.setAttribute("height", String(size.height));
  }
}

/** Small JPEG (about 320 px wide) of the whole map, rendered from Azgaar's SVG export. */
export async function renderPreview(win: FmgWindow, width = 320): Promise<string | undefined> {
  try {
    const fmg = await waitForFmg(win);
    const url = String(await fmg.Services.ExportMap.getMapURL("png", { fullMap: true, noScaleBar: true, noVignette: true }));
    const img = new Image();
    await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error("preview")); img.src = url; });
    const h = Math.max(1, Math.round((img.naturalHeight / Math.max(1, img.naturalWidth)) * width));
    const canvas = win.document.createElement("canvas");
    canvas.width = width;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#466eab";
    ctx.fillRect(0, 0, width, h);
    ctx.drawImage(img, 0, 0, width, h);
    let q = 0.75;
    let data = canvas.toDataURL("image/jpeg", q);
    while (data.length > 95_000 && q > 0.3) { q -= 0.15; data = canvas.toDataURL("image/jpeg", q); }
    URL.revokeObjectURL(url);
    return data;
  } catch {
    return undefined;
  }
}

export function mapStats(win: FmgWindow) {
  const p = win.FMG?.pack;
  return {
    seed: String(win.FMG?.options.map.seed ?? ""),
    burgs: (p?.burgs.length ?? 1) - 1,
    states: (p?.states.length ?? 1) - 1,
    cultures: (p?.cultures.length ?? 1) - 1,
    religions: (p?.religions.length ?? 1) - 1,
  };
}
