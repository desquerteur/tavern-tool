import { useEffect, useMemo, useRef } from "react";
import { tr } from "../i18n/locale";
import { WALL, WATER, generateDungeon, normalizeOptions, type DungeonOptions } from "../lib/dungeon";
import type { CampaignMap } from "../lib/campaigns";

const AZGAAR = "https://azgaar.github.io/Fantasy-Map-Generator/";
export const worldUrl = (m: CampaignMap) =>
  m.data?.startsWith("http") ? m.data : `${AZGAAR}?seed=${encodeURIComponent(m.seed)}`;

const CELL = 16;

/** Re-renders a saved dungeon map from its seed + options (deterministic), read-only. */
export function DungeonPreview({ map }: { map: CampaignMap }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const dungeon = useMemo(() => {
    let opts: Partial<DungeonOptions> = { seed: map.seed };
    try { opts = { ...opts, ...JSON.parse(map.data ?? "{}") }; } catch { /* old map: seed only */ }
    return generateDungeon(normalizeOptions(opts));
  }, [map.seed, map.data]);

  useEffect(() => {
    const el = canvas.current;
    const c = el?.getContext("2d");
    if (!el || !c) return;
    const d = dungeon;
    const S = CELL;
    el.width = d.width * S;
    el.height = d.height * S;
    c.fillStyle = "#15120f";
    c.fillRect(0, 0, el.width, el.height);
    const open = (x: number, y: number) => (d.cells[y]?.[x] ?? WALL) !== WALL;
    const floor = d.theme === "tavern" ? "#b88e62" : d.theme === "cave" ? "#ac9d82" : "#ccbd9a";
    for (let y = 0; y < d.height; y++) {
      for (let x = 0; x < d.width; x++) {
        const v = d.cells[y][x];
        if (v === WALL) continue;
        c.fillStyle = v === WATER ? "#46707f" : floor;
        c.fillRect(x * S, y * S, S, S);
        c.strokeStyle = "rgba(40,30,15,.25)";
        c.lineWidth = 1;
        c.strokeRect(x * S + 0.5, y * S + 0.5, S - 1, S - 1);
      }
    }
    c.strokeStyle = "#0b0806";
    c.lineWidth = 3;
    c.beginPath();
    for (let y = 0; y < d.height; y++) {
      for (let x = 0; x < d.width; x++) {
        if (!open(x, y)) continue;
        const px = x * S, py = y * S;
        if (!open(x, y - 1)) { c.moveTo(px, py); c.lineTo(px + S, py); }
        if (!open(x, y + 1)) { c.moveTo(px, py + S); c.lineTo(px + S, py + S); }
        if (!open(x - 1, y)) { c.moveTo(px, py); c.lineTo(px, py + S); }
        if (!open(x + 1, y)) { c.moveTo(px + S, py); c.lineTo(px + S, py + S); }
      }
    }
    c.stroke();
    c.fillStyle = "#7a4a22";
    for (const door of d.doors) {
      const px = door.x * S, py = door.y * S;
      if (door.vertical) c.fillRect(px + S * 0.35, py + 1, S * 0.3, S - 2);
      else c.fillRect(px + 1, py + S * 0.35, S - 2, S * 0.3);
    }
    for (const f of d.features) {
      if (f.type !== "chest" && f.type !== "stairsUp" && f.type !== "stairsDown") continue;
      c.fillStyle = f.type === "chest" ? "#d6a742" : "#8b1e1e";
      c.fillRect(f.x * S + 4, f.y * S + 4, S - 8, S - 8);
    }
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold 11px Georgia, serif";
    d.labels.forEach((l, i) => {
      const x = l.x * S + S / 2, y = l.y * S + S / 2;
      c.fillStyle = "rgba(250,242,220,.92)";
      c.beginPath();
      c.arc(x, y, 8, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#6d1313";
      c.fillText(String(i + 1), x, y + 1);
    });
  }, [dungeon]);

  return <canvas ref={canvas} className="camp-map-canvas" aria-label={tr(`Karte ${map.name}`, `Map: ${map.name}`)} />;
}
