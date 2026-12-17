import { useConfirm } from "../components/useConfirm";
// Full-screen world map: self-hosted Azgaar's Fantasy Map Generator (MIT, public/azgaar/) in a same-origin
// iframe. Azgaar's own tab menu is hidden (public/azgaar/tavern/, see AZGAAR-PATCHES.md); Tavern Tool shows
// its controls instead, ordered by what a DM does: Erstellen → Ebenen → Bearbeiten → Stil → Kampagne.
// Desktop: slim top bar + docked, collapsible side panel. Phone: full-screen map, the sections open as a
// bottom sheet from a tab row. What each control does to the generator lives in src/lib/azgaarControl.ts;
// save / load per campaign or "Meine Karten" in src/lib/azgaarStore.ts.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useUser } from "../lib/useUser";
import { setMapVisible, watchMyCampaigns, type CampaignDoc } from "../lib/campaigns";
import {
  getMapText, listAzgaarPresets, listLoadableMaps, loadAzgaarMap, loadMapText, mapStats,
  renderPreview, saveAzgaarMap, saveAzgaarPreset, waitForFmg, writeAzgaarOptions,
  type AzgaarMapMeta, type AzgaarPreset, type AzgaarTarget, type FmgWindow,
} from "../lib/azgaarStore";
import { BUILTIN_PRESETS, DEFAULT_PRESET_ID, ORIGINAL_PRESET } from "../lib/azgaarPresets";
import {
  ADVANCED_EDIT_GROUPS, ADVANCED_LAYERS, CREATE_ADVANCED_TOOLS, CULTURE_SETS, DETAIL_LEVELS, EDIT_GROUPS, EXPORT_DIALOG,
  IMPORT_FILE, LAYER_GROUPS, LAYER_ORDER, LAYER_PRESETS, MAP_SIZES, NUMBER_PINS, SECTIONS, STYLE_DETAIL_TOOLS, STYLE_PRESETS,
  TEMPLATES, applyLayers, applyStyle, currentStyle, exportMap, generateMap, layerStates, matchingLayerPreset, presetPins,
  pressTool, storedSize, stylePreview, toggleLayer,
  type ExportKind, type LayerItem, type SectionId, type ToolItem,
} from "../lib/azgaarControl";
import "./AzgaarMap.css";

const SRC = "/azgaar/index.html";
/** Vendored upstream version (public/azgaar/TAVERN_TOOL.md); marks its release notes as seen. */
const AZGAAR_VERSION = "1.161.0";
const DEFAULTS_KEY = "tavern.azgaarDefaults";
const ME = "__me__";
const DESKTOP = "(min-width: 900px)";

// Before the iframe boots: release notes count as seen, the generator speaks German without its help bubble
// and file-save reminders, and a device's very first map uses our default preset.
function prepareStorage() {
  try {
    if (localStorage.getItem("version") !== AZGAAR_VERSION) localStorage.setItem("version", AZGAAR_VERSION);
    let stored: { app?: { ui?: object; autosave?: object } & Record<string, unknown> } = {};
    try { stored = JSON.parse(localStorage.getItem("fmg-options") ?? "{}") ?? {}; } catch { /* rewritten below */ }
    stored.app = {
      ...(stored.app ?? {}), language: "de",
      ui: { ...(stored.app?.ui ?? {}), assistant: "hide" },
      autosave: { ...(stored.app?.autosave ?? {}), remind: false },
    };
    localStorage.setItem("fmg-options", JSON.stringify(stored));
    if (!localStorage.getItem(DEFAULTS_KEY)) {
      const p = BUILTIN_PRESETS.find((x) => x.id === DEFAULT_PRESET_ID);
      if (p?.options && !localStorage.getItem("fmg-locks")) writeAzgaarOptions(window, p.options);
      localStorage.setItem(DEFAULTS_KEY, "1");
    }
  } catch { /* storage blocked */ }
}

type Status = { kind: "info" | "ok" | "error"; text: string } | null;
type Pins = Record<string, unknown>;

const targetOf = (sel: string, uid: string): AzgaarTarget =>
  sel === ME ? { kind: "user", uid } : { kind: "campaign", campaignId: sel };
const fmtDate = (t?: number) => (t ? new Date(t).toLocaleDateString("de-AT", { day: "2-digit", month: "2-digit", year: "numeric" }) : "");
const isDesktop = () => window.matchMedia(DESKTOP).matches;

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="azg-group" role="group" aria-label={label}>
      <h4>{label}</h4>
      <div className="azg-chips">{children}</div>
    </div>
  );
}

export default function AzgaarMap({ campaignId, mapId, onBack }: { campaignId?: string; mapId?: string; onBack: () => void }) {
  const user = useUser();
  const frame = useRef<HTMLIFrameElement>(null);
  useState(prepareStorage); // once, before the iframe mounts
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState<string | null>("Kartengenerator lädt …");
  const [status, setStatus] = useState<Status>(null);
  const [section, setSection] = useState<SectionId>("create");
  const [open, setOpen] = useState(isDesktop);

  // Erstellen
  const [presetId, setPresetId] = useState<string>(DEFAULT_PRESET_ID);
  const [pins, setPins] = useState<Pins>(() => presetPins(BUILTIN_PRESETS.find((p) => p.id === DEFAULT_PRESET_ID)?.options ?? null));
  const [genStyle, setGenStyle] = useState<string | undefined>("default");
  const [customized, setCustomized] = useState(false);
  const [seed, setSeed] = useState("");
  const [sizeId, setSizeId] = useState(MAP_SIZES[0].id);
  const [ownPresets, setOwnPresets] = useState<AzgaarPreset[]>([]);
  const [presetName, setPresetName] = useState("");
  // What the generator shows right now
  const [layers, setLayers] = useState<Record<string, boolean>>({});
  const [style, setStyle] = useState("default");
  const [info, setInfo] = useState({ seed: "", world: "" });
  const mapSince = useRef(0);
  const ask = useConfirm([ready, busy, sizeId, seed, presetId, pins]);
  // Kampagne
  const [campaignList, setCampaigns] = useState<CampaignDoc[]>([]);
  const [sel, setSel] = useState<string>(campaignId ?? ME);
  const [name, setName] = useState("");
  const [visible, setVisible] = useState(false);
  const [asNew, setAsNew] = useState(false);
  const [loaded, setLoaded] = useState<{ sel: string; id: string } | null>(null);
  const [maps, setMaps] = useState<AzgaarMapMeta[] | null>(null);
  const autoLoaded = useRef<string>("");

  const win = () => frame.current?.contentWindow as FmgWindow | null | undefined;
  const uid = user?.uid;
  const campaigns = useMemo(() => (uid ? campaignList : []), [uid, campaignList]);
  const campaign = campaigns.find((c) => c.id === sel);
  const isDm = sel !== ME && campaign?.ownerId === uid;
  const canOverwrite = !!loaded && loaded.sel === sel && (sel === ME || isDm);
  const signedIn = !!uid;
  const canPreset = signedIn && (sel === ME || isDm);
  const targetLabel = sel === ME ? "Meine Karten" : campaign?.name ?? "Kampagne";
  const saveLabel = canOverwrite && !asNew ? "Speichern" : `In „${targetLabel}“ speichern`;

  useEffect(() => {
    if (!uid) return;
    return watchMyCampaigns(uid, setCampaigns, () => setCampaigns([]));
  }, [uid]);

  /** Read what the generator shows into the panel (after boot, generation, load, layer or style changes). */
  const sync = useCallback(() => {
    const w = win();
    if (!w?.FMG) return;
    setLayers(layerStates(w));
    setStyle(currentStyle(w));
    setInfo({ seed: String(w.FMG.options.map.seed ?? ""), world: w.FMG.options.map.lore?.name ?? "" });
  }, []);

  // The generator boots and draws a first map; only then are its functions usable.
  const onFrameLoad = useCallback(() => {
    const w = win();
    if (!w) return;
    setReady(false);
    setBusy("Kartengenerator lädt …");
    waitForFmg(w)
      .then(() => {
        w.addEventListener("map:generated", () => { mapSince.current = Date.now(); sync(); });
        mapSince.current = Date.now();
        setSizeId(storedSize(w).id);
        sync();
        setReady(true);
        setBusy(null);
      })
      .catch((e: Error) => { setBusy(null); setStatus({ kind: "error", text: e.message }); });
  }, [sync]);

  // Messages from the bridge inside the iframe: layers toggled (also by Azgaar's keyboard shortcuts), edit mode changed.
  useEffect(() => {
    const onBridge = (e: Event) => {
      const d = (e as CustomEvent<{ type: string; mode?: string | null }>).detail;
      if (d?.type === "layers" || d?.type === "style") sync();
      if (d?.type === "mode" && d.mode && !isDesktop()) setOpen(false);
    };
    window.addEventListener("tavern:azgaar", onBridge);
    return () => window.removeEventListener("tavern:azgaar", onBridge);
  }, [sync]);

  /** Run something against the generator; errors become a toast. */
  const act = useCallback(async (fn: (w: FmgWindow) => unknown | Promise<unknown>, busyText?: string) => {
    const w = win();
    if (!w?.FMG) return false;
    if (busyText) setBusy(busyText);
    try { await fn(w); return true; }
    catch (e) { setStatus({ kind: "error", text: (e as Error).message }); return false; }
    finally { if (busyText) setBusy(null); sync(); }
  }, [sync]);

  /* Erstellen */

  const presetTarget = useMemo(() => (uid ? targetOf(sel, uid) : null), [sel, uid]);
  const refreshPresets = useCallback(async () => {
    if (!presetTarget) { setOwnPresets([]); return; }
    setOwnPresets(await listAzgaarPresets(presetTarget).catch(() => []));
  }, [presetTarget]);
  useEffect(() => { void refreshPresets(); }, [refreshPresets]);

  const allPresets = useMemo(() => [
    ...BUILTIN_PRESETS.map((p) => ({ id: p.id, name: p.name, hint: p.hint, own: false, options: p.options })),
    ...ownPresets.map((p) => ({ id: p.id, name: p.name, hint: "Eigene Vorlage", own: true, options: p.options })),
    { id: ORIGINAL_PRESET.id, name: ORIGINAL_PRESET.name, hint: ORIGINAL_PRESET.hint, own: false, options: ORIGINAL_PRESET.options },
  ], [ownPresets]);

  const choosePreset = (id: string) => {
    const p = allPresets.find((x) => x.id === id);
    if (!p) return;
    setPresetId(id);
    setPins(presetPins(p.options));
    setGenStyle(p.options ? p.options.stylePreset : "default");
    setCustomized(false);
  };
  const setPin = (key: string, value: unknown) => {
    setPins((cur) => {
      const next = { ...cur };
      if (value === "" || value == null || Number.isNaN(value)) delete next[key]; else next[key] = value;
      return next;
    });
    setCustomized(true);
  };

  const generate = async () => {
    if (Date.now() - mapSince.current > 60_000
      && !await ask("Karte neu erzeugen", "Neue Karte erzeugen? Nicht gespeicherte Änderungen an der aktuellen Karte gehen verloren.", true)) return;
    const size = MAP_SIZES.find((s) => s.id === sizeId) ?? MAP_SIZES[0];
    if (!isDesktop()) setOpen(false);
    setStatus(null);
    const ok = await act((w) => generateMap(w, { pins, stylePreset: genStyle, seed, size }), "Neue Karte wird erzeugt …");
    if (!ok) return;
    // A new map is a new, unsaved one: no name yet and hidden from players until the DM says otherwise.
    setLoaded(null);
    setName("");
    setAsNew(false);
    setVisible(false);
    const s = win() ? mapStats(win()!) : null;
    setStatus({ kind: "ok", text: `Neue Karte erzeugt${s ? ` – Seed ${s.seed}, ${s.states} Staaten, ${s.burgs} Orte` : ""}.` });
  };

  const savePreset = async () => {
    if (!presetTarget || !uid || !canPreset) return;
    try {
      const id = await saveAzgaarPreset(presetTarget, presetName || name || "Eigene Vorlage", { pins, stylePreset: genStyle ?? style }, uid);
      setPresetName("");
      await refreshPresets();
      setPresetId(id);
      setCustomized(false);
      setStatus({ kind: "ok", text: "Einstellungen als eigene Vorlage gespeichert." });
    } catch (e) {
      setStatus({ kind: "error", text: `Vorlage nicht gespeichert: ${(e as Error).message}` });
    }
  };

  /* Ebenen, Bearbeiten, Stil */

  const tool = (t: ToolItem) => {
    const w = win();
    if (!w?.FMG) return;
    if (!pressTool(w, t)) { setStatus({ kind: "error", text: `„${t.label}“ gibt es in dieser Version des Kartengenerators nicht.` }); return; }
    if (!isDesktop()) setOpen(false);
    if (t.onMap) setStatus({ kind: "info", text: "Tippe auf die Karte, um zu platzieren." });
  };
  const layerButton = (l: LayerItem) => (
    <button key={l.layer} type="button" className="azg-chip" aria-pressed={!!layers[l.layer]} disabled={!ready}
      onClick={() => void act((w) => toggleLayer(w, l.layer))}>{l.label}</button>
  );
  const toolButton = (t: ToolItem) => (
    <button key={t.btn} type="button" className="azg-tool" disabled={!ready || !!busy} onClick={() => tool(t)}>{t.label}</button>
  );
  const activeLayerPreset = useMemo(() => matchingLayerPreset(layers), [layers]);
  const openStyleEditor = () => {
    const w = win();
    if (!w?.TavernBridge) return;
    w.TavernBridge.showPane("style", "Stil-Details");
    if (!isDesktop()) setOpen(false);
  };

  /* Kampagne */

  const loadMap = useCallback(async (s: string, id: string) => {
    if (!uid && s === ME) return;
    const target: AzgaarTarget = s === ME ? { kind: "user", uid: uid! } : { kind: "campaign", campaignId: s };
    setBusy("Karte wird geladen …");
    if (!isDesktop()) setOpen(false);
    try {
      const { meta, mapText } = await loadAzgaarMap(target, id);
      await loadMapText(win()!, mapText);
      setName(meta.name);
      setVisible(!!meta.visibleToPlayers);
      setSel(s);
      setLoaded({ sel: s, id });
      setAsNew(false);
      setStatus({ kind: "ok", text: `„${meta.name}“ geladen.` });
    } catch (e) {
      const denied = (e as { code?: string }).code === "permission-denied";
      setStatus({ kind: "error", text: denied ? "Diese Karte ist für dich nicht freigegeben." : (e as Error).message });
    } finally {
      setBusy(null);
      sync();
    }
  }, [uid, sync]);

  // Auto-load the map named in the URL, once per map.
  useEffect(() => {
    if (!ready || !mapId || user === undefined) return;
    if (!campaignId && !uid) return;
    const key = `${campaignId ?? `u:${uid}`}/${mapId}`;
    if (autoLoaded.current === key) return;
    autoLoaded.current = key;
    void loadMap(campaignId ?? ME, mapId);
  }, [ready, mapId, campaignId, uid, user, loadMap]);

  const save = useCallback(async () => {
    const w = win();
    if (!w || !ready || !uid) {
      if (!uid) setStatus({ kind: "error", text: "Zum Speichern bitte anmelden." });
      return;
    }
    setBusy("Karte wird gespeichert …");
    setStatus(null);
    try {
      const mapText = await getMapText(w);
      const previewDataUrl = await renderPreview(w);
      const stats = mapStats(w);
      const overwrite = canOverwrite && !asNew;
      const finalName = name || w.FMG?.options.map.lore.name || "Weltkarte";
      const id = await saveAzgaarMap(targetOf(sel, uid), {
        name: finalName, mapText, previewDataUrl, seed: stats.seed, options: { pins: w.FMG?.Pins.all() ?? {}, stylePreset: currentStyle(w) }, uid,
        mapId: overwrite ? loaded!.id : undefined,
        visibleToPlayers: isDm ? visible : false,
      });
      setLoaded({ sel, id });
      setAsNew(false);
      setName(finalName);
      setMaps(null);
      setStatus({ kind: "ok", text: `Gespeichert in „${targetLabel}“ (${Math.round(mapText.length / 1024)} KB, Seed ${stats.seed}).` });
    } catch (e) {
      setStatus({ kind: "error", text: `Speichern fehlgeschlagen: ${(e as Error).message}` });
    } finally {
      setBusy(null);
    }
  }, [ready, uid, canOverwrite, asNew, name, sel, loaded, isDm, visible, targetLabel]);

  const changeVisible = useCallback(async (v: boolean) => {
    setVisible(v);
    // A map that is already saved in the campaign changes at once; a new one gets it with its first save.
    if (isDm && loaded && loaded.sel === sel && sel !== ME) {
      try {
        await setMapVisible(sel, loaded.id, v);
        setMaps(null);
        setStatus({ kind: "ok", text: v ? "Die Karte ist jetzt für Spieler sichtbar." : "Die Karte ist jetzt vor Spielern verborgen." });
      } catch (e) {
        setVisible(!v);
        setStatus({ kind: "error", text: `Sichtbarkeit nicht geändert: ${(e as Error).message}` });
      }
    } else {
      setStatus({ kind: "info", text: v ? "Beim Speichern wird die Karte für Spieler sichtbar." : "Die Karte bleibt beim Speichern vor Spielern verborgen." });
    }
  }, [isDm, loaded, sel]);

  const fetchMaps = useCallback(async () => {
    if (!uid) return;
    setMaps(await listLoadableMaps(targetOf(sel, uid), uid, sel === ME || isDm));
  }, [uid, sel, isDm]);
  useEffect(() => { setMaps(null); }, [sel, isDm]);
  useEffect(() => {
    if (open && section === "campaign" && maps === null && uid) void fetchMaps().catch(() => setMaps([]));
  }, [open, section, maps, uid, fetchMaps]);

  const doExport = (kind: ExportKind) => {
    if (!isDesktop()) setOpen(false);
    void act((w) => exportMap(w, kind));
  };

  // Success and info messages fade after a few seconds; errors stay until tapped.
  useEffect(() => {
    if (!status || status.kind === "error") return;
    const t = window.setTimeout(() => setStatus(null), 6000);
    return () => window.clearTimeout(t);
  }, [status]);

  // Esc closes the sheet on a phone.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !isDesktop()) setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const pickSection = (id: SectionId) => {
    if (open && section === id && !isDesktop()) { setOpen(false); return; }
    setSection(id);
    setOpen(true);
  };
  /** Top bar "Vorlagen": the preset list is the first thing in "Erstellen". */
  const showPresets = () => { setSection("create"); setOpen(true); };
  const current = SECTIONS.find((s) => s.id === section)!;
  const chosen = allPresets.find((p) => p.id === presetId);
  const numPin = (key: string) => (typeof pins[key] === "number" ? String(pins[key]) : "");

  return (
    <div className={`azg-full${open ? " azg-open" : ""}`}>
      <header className="azg-top" role="toolbar" aria-label="Weltkarte">
        <button type="button" className="azg-icon" onClick={onBack} aria-label="Zurück">‹</button>
        <button type="button" className="azg-icon azg-menu" aria-expanded={open} aria-controls="azg-panel"
          aria-label={open ? "Seitenleiste einklappen" : "Seitenleiste ausklappen"} onClick={() => setOpen((o) => !o)}>☰</button>
        <input className="azg-name" value={name} placeholder={info.world ? `${info.world} – Name der Karte` : "Name der Karte"} aria-label="Name der Karte"
          onChange={(e) => setName(e.target.value)} />
        <button type="button" className="azg-bar-btn" aria-label="Vorlagen" title="Vorlagen für neue Karten" onClick={showPresets}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h10v14H4zM16 7h4v10h-4z" /></svg>
          <span>Vorlagen</span>
        </button>
        {isDm && (
          <button type="button" role="switch" aria-checked={visible} className="azg-bar-btn azg-vis"
            aria-label="Für Spieler sichtbar" title={visible ? "Spieler sehen diese Karte" : "Vor Spielern verborgen"}
            onClick={() => void changeVisible(!visible)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="2.8" />
              {!visible && <path d="M4 4l16 16" />}
            </svg>
            <span>{visible ? "Für Spieler sichtbar" : "Vor Spielern verborgen"}</span>
          </button>
        )}
        <button type="button" className="primary azg-save" disabled={!ready || !signedIn || !!busy} onClick={() => void save()}
          title={signedIn ? saveLabel : "Zum Speichern anmelden"}>Speichern</button>
      </header>

      <nav className="azg-tabs" role="tablist" aria-label="Bereiche der Weltkarte">
        {SECTIONS.map((s, i) => (
          <button key={s.id} type="button" role="tab" id={`azg-tab-${s.id}`} aria-selected={open && section === s.id} aria-controls="azg-panel"
            className={open && section === s.id ? "active" : ""} onClick={() => pickSection(s.id)}>
            <span className="azg-tab-ico" aria-hidden="true">{s.icon}</span>
            <span className="azg-tab-lbl"><span className="azg-tab-num">{i + 1}</span>{s.label}</span>
          </button>
        ))}
      </nav>

      <aside className="azg-panel" id="azg-panel" role="tabpanel" aria-labelledby={`azg-tab-${section}`} hidden={!open}>
        <div className="azg-panel-head">
          <h3>{current.label}</h3>
          <button type="button" className="azg-icon azg-close" aria-label="Bereich schließen" onClick={() => setOpen(false)}>✕</button>
        </div>

        {section === "create" && (
          <div className="azg-sec">
            <div className="azg-group" role="radiogroup" aria-label="Vorlage">
              <h4>Vorlage</h4>
              <div className="azg-presets">
                {allPresets.map((p) => (
                  <button key={p.id} type="button" role="radio" aria-checked={presetId === p.id}
                    className={`azg-preset${p.own ? " own" : ""}`} onClick={() => choosePreset(p.id)}>
                    <strong>{p.own ? "★ " : ""}{p.name}</strong><small>{p.hint}</small>
                  </button>
                ))}
              </div>
            </div>
            <div className="azg-fields">
              <label className="azg-field">
                <span>Seed <small>(leer = zufällig)</small></span>
                <input inputMode="numeric" value={seed} placeholder={info.seed ? `aktuell ${info.seed}` : "zufällig"}
                  onChange={(e) => setSeed(e.target.value.replace(/\D/g, "").slice(0, 9))} />
              </label>
              <label className="azg-field">
                <span>Kartengröße</span>
                <select value={sizeId} onChange={(e) => setSizeId(e.target.value)}>
                  {MAP_SIZES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </label>
            </div>
            <button type="button" className="primary azg-go" disabled={!ready || !!busy} onClick={() => void generate()}>Neu generieren</button>
            <p className="muted azg-hint">
              {chosen ? `Vorlage „${chosen.name}“${customized ? " (angepasst)" : ""}` : "Eigene Einstellungen"}
              {info.seed ? ` · aktuelle Karte: Seed ${info.seed}` : ""}
            </p>

            <details className="azg-more">
              <summary>Erweitert</summary>
              <div className="azg-fields">
                <label className="azg-field">
                  <span>Landform</span>
                  <select value={String(pins.template ?? "")} onChange={(e) => setPin("template", e.target.value)}>
                    {TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                  </select>
                </label>
                <label className="azg-field">
                  <span>Detailgrad</span>
                  <select value={String(pins.points ?? 4)} onChange={(e) => setPin("points", Number(e.target.value))}>
                    {DETAIL_LEVELS.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
                  </select>
                </label>
                <label className="azg-field">
                  <span>Kulturkreis der Namen</span>
                  <select value={String(pins.culturesSet ?? "")} onChange={(e) => setPin("culturesSet", e.target.value)}>
                    {CULTURE_SETS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                </label>
                {NUMBER_PINS.map((n) => (
                  <label key={n.key} className="azg-field azg-half">
                    <span>{n.label}</span>
                    <input type="number" inputMode="numeric" min={n.min} max={n.max} value={numPin(n.key)} placeholder="zufällig"
                      onChange={(e) => setPin(n.key, e.target.value === "" ? "" : Math.max(n.min, Math.min(n.max, Math.round(Number(e.target.value)))))} />
                  </label>
                ))}
                <label className="azg-field">
                  <span>Kartenstil der neuen Karte</span>
                  <select value={genStyle ?? ""} onChange={(e) => { setGenStyle(e.target.value || undefined); setCustomized(true); }}>
                    <option value="">Aktuellen Stil behalten</option>
                    {STYLE_PRESETS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </label>
              </div>
              <Group label="Welt einstellen">{CREATE_ADVANCED_TOOLS.map(toolButton)}</Group>
              {canPreset ? (
                <div className="azg-group">
                  <h4>Als eigene Vorlage sichern</h4>
                  <div className="azg-row">
                    <input value={presetName} placeholder="Name der Vorlage" aria-label="Name der Vorlage" onChange={(e) => setPresetName(e.target.value)} />
                    <button type="button" onClick={() => void savePreset()}>Sichern</button>
                  </div>
                </div>
              ) : signedIn ? <p className="muted azg-hint">Vorlagen einer Kampagne sichert nur der DM.</p>
                : <p className="muted azg-hint">Melde dich an, um eigene Vorlagen zu sichern.</p>}
            </details>
          </div>
        )}

        {section === "layers" && (
          <div className="azg-sec">
            <div className="azg-group" role="group" aria-label="Ansicht">
              <h4>Ansicht</h4>
              <div className="azg-views">
                {LAYER_PRESETS.map((p) => (
                  <button key={p.id} type="button" className="azg-view" aria-pressed={activeLayerPreset === p.id} disabled={!ready} title={p.hint}
                    onClick={() => void act((w) => applyLayers(w, p.layers))}>{p.label}</button>
                ))}
              </div>
            </div>
            {LAYER_GROUPS.map((g) => <Group key={g.id} label={g.label}>{g.layers.map(layerButton)}</Group>)}
            <details className="azg-more">
              <summary>Erweitert</summary>
              <Group label="Weitere Ebenen">{ADVANCED_LAYERS.map(layerButton)}</Group>
              <Group label="Anordnung">{toolButton(LAYER_ORDER)}</Group>
            </details>
          </div>
        )}

        {section === "edit" && (
          <div className="azg-sec">
            <p className="muted azg-hint">Jeder Knopf öffnet den passenden Editor auf der Karte.</p>
            {EDIT_GROUPS.map((g) => <Group key={g.id} label={g.label}>{g.tools.map(toolButton)}</Group>)}
            <details className="azg-more">
              <summary>Erweitert</summary>
              {ADVANCED_EDIT_GROUPS.map((g) => <Group key={g.id} label={g.label}>{g.tools.map(toolButton)}</Group>)}
            </details>
          </div>
        )}

        {section === "style" && (
          <div className="azg-sec">
            <div className="azg-group" role="radiogroup" aria-label="Kartenstil">
              <h4>Kartenstil</h4>
              <div className="azg-styles">
                {STYLE_PRESETS.map((s) => (
                  <button key={s.id} type="button" role="radio" aria-checked={style === s.id} className="azg-style" disabled={!ready || !!busy}
                    onClick={() => void act((w) => applyStyle(w, s.id), "Stil wird angewendet …")}>
                    <img src={stylePreview(s.id)} alt="" loading="lazy" />
                    <span>{s.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <details className="azg-more">
              <summary>Details</summary>
              <p className="muted azg-hint">Farben, Linien und Schriften jedes Kartenelements einzeln einstellen.</p>
              <div className="azg-chips">
                <button type="button" className="azg-tool" disabled={!ready} onClick={openStyleEditor}>Stil-Editor öffnen</button>
                {STYLE_DETAIL_TOOLS.map(toolButton)}
              </div>
            </details>
          </div>
        )}

        {section === "campaign" && (
          <div className="azg-sec">
            {!signedIn && user !== undefined && (
              <p className="azg-note">Zum Speichern und Laden <Link to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`}>anmelden</Link>. Export funktioniert auch ohne Konto.</p>
            )}
            <div className="azg-group">
              <h4>Speichern</h4>
              <div className="azg-fields">
                <label className="azg-field">
                  <span>Name der Karte</span>
                  <input value={name} placeholder={info.world || "Name der Karte"} onChange={(e) => setName(e.target.value)} />
                </label>
                <label className="azg-field">
                  <span>Speichern in</span>
                  <select value={sel} onChange={(e) => { setSel(e.target.value); setAsNew(false); }} disabled={!signedIn}>
                    <option value={ME}>Meine Karten</option>
                    {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}{c.ownerId === uid ? " (DM)" : ""}</option>)}
                  </select>
                </label>
              </div>
              {isDm && (
                <label className="azg-switch">
                  <input type="checkbox" checked={visible} onChange={(e) => void changeVisible(e.target.checked)} />
                  <span>Für Spieler sichtbar</span>
                </label>
              )}
              {sel !== ME && !isDm && signedIn && <p className="muted azg-hint">Deine Karte bleibt verborgen, bis der DM sie für alle freigibt.</p>}
              {canOverwrite && (
                <label className="azg-switch">
                  <input type="checkbox" checked={asNew} onChange={(e) => setAsNew(e.target.checked)} />
                  <span>Als neue Karte anlegen</span>
                </label>
              )}
              <button type="button" className="primary azg-go" disabled={!ready || !signedIn || !!busy} onClick={() => void save()}>{saveLabel}</button>
            </div>

            {signedIn && (
              <div className="azg-group">
                <h4>Laden aus „{targetLabel}“</h4>
                {maps === null ? <p className="muted azg-hint">Karten werden geladen …</p>
                  : maps.length === 0 ? <p className="muted azg-hint">Hier sind noch keine Weltkarten gespeichert.</p>
                  : (
                    <div className="azg-maps">
                      {maps.map((m) => (
                        <button key={m.id} type="button" className={`azg-map${loaded?.id === m.id ? " current" : ""}`} onClick={() => void loadMap(sel, m.id)} disabled={!!busy || !ready}>
                          {m.previewDataUrl ? <img src={m.previewDataUrl} alt="" /> : <span className="azg-map-ph" />}
                          <span><strong>{m.name}</strong><small>{fmtDate(m.updatedAt ?? m.createdAt)}{m.visibleToPlayers ? " · für Spieler sichtbar" : ""}</small></span>
                        </button>
                      ))}
                    </div>
                  )}
              </div>
            )}

            <div className="azg-group">
              <h4>Export</h4>
              <div className="azg-chips">
                <button type="button" className="azg-tool" disabled={!ready || !!busy} onClick={() => doExport("png")}>Bild (PNG)</button>
                <button type="button" className="azg-tool" disabled={!ready || !!busy} onClick={() => doExport("svg")}>Vektor (SVG)</button>
                <button type="button" className="azg-tool" disabled={!ready || !!busy} onClick={() => doExport("map")}>Kartendatei (.map)</button>
              </div>
              <details className="azg-more">
                <summary>Erweitert</summary>
                <div className="azg-chips">{toolButton(EXPORT_DIALOG)}{toolButton(IMPORT_FILE)}</div>
              </details>
            </div>
          </div>
        )}

        <p className="azg-credit">
          Kartengenerator: <a href="https://github.com/Azgaar/Fantasy-Map-Generator" target="_blank" rel="noreferrer">Azgaar's Fantasy Map Generator</a> {AZGAAR_VERSION} von Max Haniyeu (Azgaar)
          {" · "}<a href="/azgaar/LICENSE" target="_blank" rel="noreferrer">MIT-Lizenz</a>
        </p>
      </aside>

      <div className="azg-stage">
        <iframe ref={frame} className="azg-frame" src={SRC} title="Weltkarte (Azgaar's Fantasy Map Generator)"
          allow="fullscreen; clipboard-write" onLoad={onFrameLoad} />
        {busy && <div className="azg-busy" aria-live="polite"><span className="azg-spinner" />{busy}</div>}
        {status && !busy && (
          <p className={`azg-toast ${status.kind}`} role="status" onClick={() => setStatus(null)}>{status.text}</p>
        )}
      </div>
    </div>
  );
}
