// Self-hosted Azgaar's Fantasy Map Generator (MIT, public/azgaar/) in a same-origin iframe, with
// save / load per campaign or "Meine Karten" and reusable generator presets (src/lib/azgaarStore.ts).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useUser } from "../lib/useUser";
import { watchMyCampaigns, type CampaignDoc } from "../lib/campaigns";
import {
  getMapText, listAzgaarPresets, loadAzgaarMap, loadMapText, mapStats, readAzgaarOptions, renderPreview,
  saveAzgaarMap, saveAzgaarPreset, waitForFmg, writeAzgaarOptions,
  type AzgaarPreset, type AzgaarTarget, type FmgWindow,
} from "../lib/azgaarStore";
import "./AzgaarMap.css";

const SRC = "/azgaar/index.html";
/** Vendored upstream version (public/azgaar/TAVERN_TOOL.md); marks its release notes as seen. */
const AZGAAR_VERSION = "1.161.0";

// Azgaar opens a "what is new" window on the first visit of each version; in the embed it only covers the map.
function markReleaseNotesSeen() {
  try { if (localStorage.getItem("version") !== AZGAAR_VERSION) localStorage.setItem("version", AZGAAR_VERSION); } catch { /* storage blocked */ }
}
const ME = "__me__";

type Status = { kind: "info" | "ok" | "error"; text: string } | null;

const targetOf = (sel: string, uid: string): AzgaarTarget =>
  sel === ME ? { kind: "user", uid } : { kind: "campaign", campaignId: sel };

export default function AzgaarMap({ campaignId, mapId }: { campaignId?: string; mapId?: string }) {
  const user = useUser();
  const frame = useRef<HTMLIFrameElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  useState(markReleaseNotesSeen); // once, before the iframe mounts
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState<string | null>("Kartengenerator lädt …");
  const [status, setStatus] = useState<Status>(null);
  const [campaignList, setCampaigns] = useState<CampaignDoc[]>([]);
  const [sel, setSel] = useState<string>(campaignId ?? ME);
  const [name, setName] = useState("");
  const [visible, setVisible] = useState(false);
  const [asNew, setAsNew] = useState(false);
  const [loaded, setLoaded] = useState<{ sel: string; id: string } | null>(null);
  const [open, setOpen] = useState(false); // phone: toolbar expanded
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [presets, setPresets] = useState<AzgaarPreset[]>([]);
  const [presetId, setPresetId] = useState("");
  const [presetName, setPresetName] = useState("");
  const [max, setMax] = useState(false);
  const autoLoaded = useRef<string>("");

  const win = () => frame.current?.contentWindow as FmgWindow | null | undefined;
  const uid = user?.uid;
  const campaigns = uid ? campaignList : [];
  const campaign = campaigns.find((c) => c.id === sel);
  const isDm = sel !== ME && campaign?.ownerId === uid;
  const canOverwrite = !!loaded && loaded.sel === sel && (sel === ME || isDm);

  useEffect(() => {
    if (!uid) return;
    return watchMyCampaigns(uid, setCampaigns, () => setCampaigns([]));
  }, [uid]);

  // A new campaignId prop selects that campaign as the save target.
  const [prevCampaignId, setPrevCampaignId] = useState(campaignId);
  if (campaignId !== prevCampaignId) {
    setPrevCampaignId(campaignId);
    if (campaignId) setSel(campaignId);
  }

  // The generator boots and draws a first random map; only then are its save/load functions usable.
  const onFrameLoad = useCallback(() => {
    const w = win();
    if (!w) return;
    setReady(false);
    setBusy("Kartengenerator lädt …");
    waitForFmg(w)
      .then(() => { setReady(true); setBusy(null); })
      .catch((e: Error) => { setBusy(null); setStatus({ kind: "error", text: e.message }); });
  }, []);

  // Auto-load the map named by the props, once per map.
  useEffect(() => {
    if (!ready || !mapId || user === undefined) return;
    if (!campaignId && !uid) return;
    const key = `${campaignId ?? `u:${uid}`}/${mapId}`;
    if (autoLoaded.current === key) return;
    autoLoaded.current = key;
    const s = campaignId ?? ME;
    const target: AzgaarTarget = campaignId ? { kind: "campaign", campaignId } : { kind: "user", uid: uid! };
    (async () => {
      setBusy("Karte wird geladen …");
      try {
        const { meta, mapText } = await loadAzgaarMap(target, mapId);
        await loadMapText(win()!, mapText);
        setName(meta.name);
        setVisible(!!meta.visibleToPlayers);
        setSel(s);
        setLoaded({ sel: s, id: mapId });
        setAsNew(false);
        setStatus({ kind: "ok", text: `„${meta.name}“ geladen.` });
      } catch (e) {
        setStatus({ kind: "error", text: (e as Error).message });
      } finally {
        setBusy(null);
      }
    })();
  }, [ready, mapId, campaignId, uid, user]);

  const presetTarget = useMemo(() => (uid ? targetOf(sel, uid) : null), [sel, uid]);
  useEffect(() => {
    if (!presetsOpen || !presetTarget) return;
    listAzgaarPresets(presetTarget).then(setPresets).catch(() => setPresets([]));
  }, [presetsOpen, presetTarget]);

  const save = async () => {
    const w = win();
    if (!w || !ready || !uid) return;
    setBusy("Karte wird gespeichert …");
    setStatus(null);
    try {
      const mapText = await getMapText(w);
      const previewDataUrl = await renderPreview(w);
      const stats = mapStats(w);
      const overwrite = canOverwrite && !asNew;
      const id = await saveAzgaarMap(targetOf(sel, uid), {
        name: name || w.FMG?.options.map.lore.name || "Weltkarte",
        mapText, previewDataUrl, seed: stats.seed, options: readAzgaarOptions(w), uid,
        mapId: overwrite ? loaded!.id : undefined,
        visibleToPlayers: isDm ? visible : false,
      });
      setLoaded({ sel, id });
      setAsNew(false);
      if (!name) setName(w.FMG?.options.map.lore.name || "Weltkarte");
      const where = sel === ME ? "Meine Karten" : campaign?.name ?? "Kampagne";
      setStatus({ kind: "ok", text: `Gespeichert in „${where}“ (${Math.round(mapText.length / 1024)} KB, Seed ${stats.seed}).` });
    } catch (e) {
      setStatus({ kind: "error", text: `Speichern fehlgeschlagen: ${(e as Error).message}` });
    } finally {
      setBusy(null);
    }
  };

  const newMap = () => {
    const w = win();
    if (!w?.FMG) return;
    setLoaded(null);
    setName("");
    setStatus(null);
    w.FMG.regenerateMap("Tavern Tool: Neue Karte");
  };

  const savePreset = async () => {
    const w = win();
    if (!w || !presetTarget || !uid) return;
    try {
      await saveAzgaarPreset(presetTarget, presetName || name || "Vorlage", readAzgaarOptions(w), uid);
      setPresetName("");
      setPresets(await listAzgaarPresets(presetTarget));
      setStatus({ kind: "ok", text: "Einstellungen als Vorlage gespeichert." });
    } catch (e) {
      setStatus({ kind: "error", text: `Vorlage nicht gespeichert: ${(e as Error).message}` });
    }
  };

  const applyPreset = () => {
    const p = presets.find((x) => x.id === presetId);
    const w = win();
    if (!p || !w) return;
    writeAzgaarOptions(w, p.options);
    setLoaded(null);
    setName("");
    setStatus({ kind: "info", text: `Vorlage „${p.name}“ angewendet – neue Karte wird erzeugt.` });
    // A fresh boot reads the pins and style preset and generates a map with them.
    w.location.reload();
  };

  const toggleMax = async () => {
    const el = wrap.current;
    if (!el) return;
    if (document.fullscreenElement) { await document.exitFullscreen().catch(() => {}); return; }
    if (max) { setMax(false); return; }
    if (el.requestFullscreen) {
      try { await el.requestFullscreen(); return; } catch { /* fall back to CSS */ }
    }
    setMax(true);
  };
  useEffect(() => {
    const on = () => setMax(document.fullscreenElement === wrap.current);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  const signedIn = !!uid;
  const canPreset = signedIn && (sel === ME || isDm);

  return (
    <div ref={wrap} className={`azg${max ? " is-max" : ""}${open ? " is-open" : ""}`}>
      <div className="azg-bar" role="toolbar" aria-label="Weltkarte">
        <div className="azg-row">
          <input className="azg-name" value={name} placeholder="Name der Karte" aria-label="Name der Karte"
            onChange={(e) => setName(e.target.value)} />
          <button className="primary azg-save" disabled={!ready || !signedIn || !!busy} onClick={save}
            title={signedIn ? undefined : "Zum Speichern anmelden"}>
            {sel === ME || (canOverwrite && !asNew) ? "Speichern" : <><span className="azg-long">In Kampagne </span>speichern</>}
          </button>
          <button className="azg-more" aria-expanded={open} aria-label="Weitere Aktionen" onClick={() => setOpen(!open)}>⋯</button>
        </div>
        <div className="azg-extra">
          <label className="azg-field">
            <span>Speichern in</span>
            <select value={sel} onChange={(e) => { setSel(e.target.value); setAsNew(false); }} disabled={!signedIn}>
              <option value={ME}>Meine Karten</option>
              {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}{c.ownerId === uid ? " (DM)" : ""}</option>)}
            </select>
          </label>
          {isDm && (
            <label className="azg-check"><input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} /> Für Spieler sichtbar</label>
          )}
          {canOverwrite && (
            <label className="azg-check"><input type="checkbox" checked={asNew} onChange={(e) => setAsNew(e.target.checked)} /> Als neue Karte</label>
          )}
          <button disabled={!ready || !!busy} onClick={newMap}>Neue Karte</button>
          <button disabled={!ready} aria-expanded={presetsOpen} onClick={() => setPresetsOpen(!presetsOpen)}>Vorlagen</button>
          <button onClick={toggleMax}>{max ? "Vollbild beenden" : "Vollbild"}</button>
        </div>
        {presetsOpen && (
          <div className="azg-presets">
            <div className="azg-row">
              <select value={presetId} onChange={(e) => setPresetId(e.target.value)} aria-label="Vorlage">
                <option value="">{presets.length ? "Vorlage wählen …" : "Keine Vorlagen"}</option>
                {presets.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <button disabled={!presetId || !ready} onClick={applyPreset}>Vorlage anwenden</button>
            </div>
            <div className="azg-row">
              <input value={presetName} placeholder="Name der Vorlage" aria-label="Name der Vorlage"
                onChange={(e) => setPresetName(e.target.value)} disabled={!canPreset} />
              <button disabled={!canPreset || !ready} onClick={savePreset}>Einstellungen als Vorlage speichern</button>
            </div>
            {!canPreset && signedIn && <p className="muted azg-hint">Vorlagen einer Kampagne speichert nur der DM.</p>}
          </div>
        )}
        {status && <p className={`azg-status ${status.kind}`} role="status">{status.text}</p>}
        {!signedIn && user !== undefined && <p className="muted azg-hint">Melde dich an, um Karten zu speichern.</p>}
      </div>
      <div className="azg-stage">
        <iframe ref={frame} className="azg-frame" src={SRC} title="Weltkarte (Azgaar's Fantasy Map Generator)"
          allow="fullscreen; clipboard-write" onLoad={onFrameLoad} />
        {busy && <div className="azg-busy" aria-live="polite"><span className="azg-spinner" />{busy}</div>}
      </div>
    </div>
  );
}
