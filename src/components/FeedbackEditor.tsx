// Screenshot editor for feedback: black boxes (baked into the pixels), a red pen, crop, remove,
// undo/redo. Works with mouse and touch (pointer events). Only the flattened result leaves this file.
import { tr } from "../i18n/locale";
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";

type Pt = { x: number; y: number };
type Op =
  | { kind: "box"; x: number; y: number; w: number; h: number }
  | { kind: "pen"; pts: Pt[] };
interface State { ops: Op[]; crop: { x: number; y: number; w: number; h: number } | null }
type Tool = "box" | "pen" | "crop" | "erase";

const TOOLS: { id: Tool; label: string; icon: string }[] = [
  { id: "box", get label() { return tr("Schwärzen", "Redact"); }, icon: "■" },
  { id: "pen", get label() { return tr("Stift", "Pen"); }, icon: "✎" },
  { id: "crop", get label() { return tr("Zuschneiden", "Crop"); }, icon: "⬚" },
  { id: "erase", get label() { return tr("Entfernen", "Remove"); }, icon: "⌫" },
];

const norm = (a: Pt, b: Pt) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });

function draw(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement | HTMLImageElement, ops: Op[], lineW: number) {
  ctx.drawImage(img, 0, 0);
  for (const o of ops) {
    if (o.kind === "box") {
      ctx.fillStyle = "#000";
      ctx.fillRect(o.x, o.y, o.w, o.h);
    } else if (o.pts.length > 1) {
      ctx.strokeStyle = "#e5322d";
      ctx.lineWidth = lineW;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(o.pts[0].x, o.pts[0].y);
      for (const p of o.pts.slice(1)) ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
  }
}

/** Flattened, cropped result. */
export function flatten(img: HTMLCanvasElement | HTMLImageElement, s: State): HTMLCanvasElement {
  const W = img.width, H = img.height;
  const full = document.createElement("canvas");
  full.width = W; full.height = H;
  draw(full.getContext("2d")!, img, s.ops, Math.max(3, W / 250));
  if (!s.crop || s.crop.w < 8 || s.crop.h < 8) return full;
  const out = document.createElement("canvas");
  out.width = Math.round(s.crop.w); out.height = Math.round(s.crop.h);
  out.getContext("2d")!.drawImage(full, s.crop.x, s.crop.y, s.crop.w, s.crop.h, 0, 0, out.width, out.height);
  return out;
}

export default function FeedbackEditor({ image, onDone, onRetake, onUpload, onCancel }: {
  image: HTMLCanvasElement | HTMLImageElement;
  onDone: (result: HTMLCanvasElement) => void;
  onRetake: () => void;
  onUpload: (file: File) => void;
  onCancel: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<Tool>("box");
  const [hist, setHist] = useState<State[]>([{ ops: [], crop: null }]);
  const [at, setAt] = useState(0);
  const [draft, setDraft] = useState<Op | { kind: "crop"; a: Pt; b: Pt } | null>(null);
  const start = useRef<Pt | null>(null);
  const cur = hist[at];
  const lineW = Math.max(3, image.width / 250);

  const commit = (next: State) => {
    setHist((h) => [...h.slice(0, at + 1), next]);
    setAt((i) => i + 1);
  };

  // Redraw on every change.
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    c.width = image.width; c.height = image.height;
    const ctx = c.getContext("2d")!;
    const ops = draft && draft.kind !== "crop" ? [...cur.ops, draft] : cur.ops;
    draw(ctx, image, ops, lineW);
    const crop = draft?.kind === "crop" ? norm(draft.a, draft.b) : cur.crop;
    if (crop && crop.w > 2 && crop.h > 2) {
      // Dim everything outside the crop.
      ctx.fillStyle = "rgba(0,0,0,.55)";
      ctx.fillRect(0, 0, c.width, crop.y);
      ctx.fillRect(0, crop.y + crop.h, c.width, c.height - crop.y - crop.h);
      ctx.fillRect(0, crop.y, crop.x, crop.h);
      ctx.fillRect(crop.x + crop.w, crop.y, c.width - crop.x - crop.w, crop.h);
      ctx.strokeStyle = "#e0b04a";
      ctx.lineWidth = lineW / 1.5;
      ctx.setLineDash([lineW * 2, lineW * 1.5]);
      ctx.strokeRect(crop.x, crop.y, crop.w, crop.h);
      ctx.setLineDash([]);
    }
  }, [image, cur, draft, lineW]);

  const toImg = (e: RPointerEvent<HTMLCanvasElement>): Pt => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * image.width, y: ((e.clientY - r.top) / r.height) * image.height };
  };

  const down = (e: RPointerEvent<HTMLCanvasElement>) => {
    const p = toImg(e);
    if (tool === "erase") {
      // Topmost box or stroke under the finger goes.
      const near = (o: Op) => o.kind === "box"
        ? p.x >= o.x && p.x <= o.x + o.w && p.y >= o.y && p.y <= o.y + o.h
        : o.pts.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < lineW * 4);
      const idx = [...cur.ops].reverse().findIndex(near);
      if (idx >= 0) commit({ ...cur, ops: cur.ops.filter((_, i) => i !== cur.ops.length - 1 - idx) });
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = p;
    setDraft(tool === "pen" ? { kind: "pen", pts: [p] } : tool === "crop" ? { kind: "crop", a: p, b: p } : { kind: "box", x: p.x, y: p.y, w: 0, h: 0 });
  };
  const move = (e: RPointerEvent<HTMLCanvasElement>) => {
    if (!start.current || !draft) return;
    const p = toImg(e);
    if (draft.kind === "pen") setDraft({ kind: "pen", pts: [...draft.pts, p] });
    else if (draft.kind === "crop") setDraft({ ...draft, b: p });
    else setDraft({ kind: "box", ...norm(start.current, p) });
  };
  const up = () => {
    if (!draft) return;
    if (draft.kind === "crop") {
      const c = norm(draft.a, draft.b);
      commit({ ...cur, crop: c.w > 8 && c.h > 8 ? c : null });
    } else if (draft.kind === "box" ? draft.w > 3 && draft.h > 3 : draft.pts.length > 1) {
      commit({ ...cur, ops: [...cur.ops, draft] });
    }
    setDraft(null);
    start.current = null;
  };

  return (
    <div className="fb-editor">
      <div className="fb-tools" role="toolbar" aria-label={tr("Werkzeuge", "Tools")}>
        {TOOLS.map((t) => (
          <button key={t.id} type="button" className={tool === t.id ? "on" : ""} aria-pressed={tool === t.id} onClick={() => setTool(t.id)}>
            <span aria-hidden>{t.icon}</span>{t.label}
          </button>
        ))}
        <span className="fb-tools-sep" />
        <button type="button" onClick={() => setAt((i) => Math.max(0, i - 1))} disabled={at === 0} aria-label={tr("Rückgängig", "Undo")}>↶</button>
        <button type="button" onClick={() => setAt((i) => Math.min(hist.length - 1, i + 1))} disabled={at >= hist.length - 1} aria-label={tr("Wiederholen", "Redo")}>↷</button>
      </div>
      <p className="fb-hint">
        {tool === "box" ? tr("Zieh ein Rechteck über alles, was niemand sehen soll – es wird fest geschwärzt.", "Drag a rectangle over anything private to black it out permanently.")
          : tool === "pen" ? tr("Markiere mit dem Stift, worum es geht.", "Use the pen to highlight what you mean.")
          : tool === "crop" ? tr("Zieh den Bereich auf, der bleiben soll.", "Drag to select the area to keep.")
          : tr("Tippe auf ein schwarzes Feld oder eine Markierung, um sie zu entfernen.", "Tap a black box or a mark to remove it.")}
      </p>
      <div className="fb-canvas-wrap">
        <canvas ref={canvas} className={`fb-canvas tool-${tool}`}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      </div>
      <div className="fb-editor-actions">
        <button type="button" className="ghost" onClick={onCancel}>{tr("Abbrechen", "Cancel")}</button>
        <button type="button" onClick={onRetake}>{tr("Neu aufnehmen", "Retake")}</button>
        <label className="btn fb-upload">
          {tr("Bild hochladen", "Upload image")}
          <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) onUpload(f); e.target.value = ""; }} />
        </label>
        <button type="button" className="primary" onClick={() => onDone(flatten(image, cur))}>{tr("Übernehmen", "Apply")}</button>
      </div>
    </div>
  );
}
