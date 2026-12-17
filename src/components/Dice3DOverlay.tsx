// Full-screen dice overlay. Listens to every roll on the roll bus (src/lib/rollEvents.ts) and shows
// it: 3D dice that land on the already computed values (lazy-loaded dice-box-threejs), or a short 2D
// animation (setting "Kurz", reduced motion, no WebGL), then the result big. Display only.
import { formatLocale, tr } from "../i18n/locale";
import { rollLabelText, rollModeText } from "../lib/rollText";
import { useEffect, useRef, useState } from "react";
import { onRoll, rollShown, rollStarted, type RollEvent } from "../lib/rollEvents";
import type { DieRoll } from "../lib/dice";
import { DiceAnimSetting, getDiceSettings } from "./Dice3DSettings";
import "./Dice3D.css";

const MAX_3D = 10;
const SETTLE_TIMEOUT = 6000;
const RESULT_MS = { on: 2600, short: 1600 } as const;

type Phase = "idle" | "rolling" | "result";

let webgl: boolean | undefined;
function hasWebGL() {
  if (webgl === undefined) {
    try {
      const c = document.createElement("canvas");
      webgl = !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch { webgl = false; }
  }
  return webgl;
}

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

export default function Dice3DOverlay() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [ev, setEv] = useState<RollEvent | null>(null);
  const [mode3d, setMode3d] = useState(false);
  const token = useRef(0);
  const timer = useRef<number | undefined>(undefined);

  const close = () => {
    token.current++;
    window.clearTimeout(timer.current);
    import("./Dice3DEngine").then((m) => m.clearBox()).catch(() => {});
    rollShown();
    setPhase("idle");
  };

  const showResult = (t: number, anim: "on" | "short") => {
    if (t !== token.current) return;
    rollShown();
    setPhase("result");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { if (t === token.current) close(); }, RESULT_MS[anim]);
  };

  useEffect(() => onRoll(async (e) => {
    const s = getDiceSettings();
    if (e.silent || s.anim === "off") return;
    const t = ++token.current;
    rollStarted();
    window.clearTimeout(timer.current);
    setEv(e);
    const shown = e.result.rolls.filter((d) => d.sides >= 2).slice(0, MAX_3D);
    const use3d = s.anim === "on" && hasWebGL() && shown.length > 0;
    setMode3d(use3d);
    setPhase("rolling");
    if (!use3d) {
      timer.current = window.setTimeout(() => showResult(t, s.anim === "off" ? "short" : s.anim), s.anim === "short" ? 550 : 800);
      return;
    }
    try {
      const engine = await import("./Dice3DEngine");
      const notation = engine.toNotation(shown.filter(engine.canAnimate));
      if (!notation) { showResult(t, "on"); return; }
      // Wait one frame so the scene element is visible and measured.
      await new Promise((r) => requestAnimationFrame(r));
      if (t !== token.current) return;
      const box = await engine.getBox(s.sound);
      if (t !== token.current) return;
      await Promise.race([box.roll(notation), new Promise((r) => setTimeout(r, SETTLE_TIMEOUT))]);
      if (t !== token.current) return;
      // Let the dice rest a moment before the result card covers the middle.
      timer.current = window.setTimeout(() => showResult(t, "on"), 250);
    } catch (err) {
      console.warn("3D dice unavailable, using 2D", err);
      webgl = false;
      setMode3d(false);
      timer.current = window.setTimeout(() => showResult(t, "on"), 500);
    }
  }), []);

  // Tap: while rolling skip to the result, on the result close.
  const onTap = () => {
    if (phase === "rolling") showResult(token.current, getDiceSettings().anim === "short" ? "short" : "on");
    else close();
  };

  useEffect(() => {
    if (phase === "idle") return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [phase]);

  const r = ev?.result;
  return (
    <div className={`d3-overlay d3-ph-${phase}`} aria-hidden={phase === "idle"} onClick={phase === "idle" ? undefined : onTap}>
      <div id="dice3d-scene" className={"d3-scene" + (mode3d && phase !== "idle" ? " show" : "")} />
      {phase === "rolling" && !mode3d && r && <Dice2D dice={r.rolls.slice(0, MAX_3D)} />}
      {phase === "result" && r && ev && (
        <div className={"d3-result" + (r.nat20 ? " nat20" : r.nat1 ? " nat1" : "") + (r.criticalHit ? " critical" : "")} role="status" aria-live="assertive">
          {ev.label && <div className="d3-label">{ev.characterName ? `${ev.characterName} · ` : ""}{rollLabelText(ev.label, ev.edition, ev.kind)}</div>}
          <div className="d3-total">{r.total.toLocaleString(formatLocale())}</div>
          {r.criticalHit && <div className="d3-crit">{tr("Kritischer Treffer!", "Critical hit!")}</div>}
          {r.nat20 && <div className="d3-crit">{tr("Natürliche 20!", "Natural 20!")}</div>}
          {!r.nat20 && r.nat1 && <div className="d3-crit">{tr("Natürliche 1!", "Natural 1!")}</div>}
          <div className="d3-chips">
            {r.rolls.slice(0, 40).map((d, i) => (
              <span key={i} className={"d3-chip" + (d.kept ? "" : " dropped")} title={`d${d.sides}`}>
                <small>d{d.sides}</small>{d.value}
              </span>
            ))}
            {r.rolls.length > 40 && <span className="d3-chip more">+{r.rolls.length - 40}</span>}
            {r.modifier !== 0 && <span className="d3-mod">{signed(r.modifier)}</span>}
          </div>
          <div className="d3-meta">
            {r.mode !== "normal" && <span className="d3-badge">{rollModeText(r.mode)}</span>}
            {ev.locked && <span className="d3-badge">{tr("🔒 gespeichert", "🔒 saved")}</span>}
            {ev.hidden && <span className="d3-badge">{tr("verdeckt", "hidden")}</span>}
            <span className="d3-expr">{r.expression}</span>
          </div>
          <div className="d3-foot"><DiceAnimSetting compact /></div>
          <div className="d3-hint">{tr("Tippen zum Schließen", "Tap to close")}</div>
        </div>
      )}
    </div>
  );
}

/** 2D fallback: dice tiles tumble in and settle on their values. */
function Dice2D({ dice }: { dice: DieRoll[] }) {
  return (
    <div className="d3-2d">
      {dice.map((d, i) => (
        <span key={i} className={`d3-tile s${d.sides}` + (d.kept ? "" : " dropped")} style={{ animationDelay: `${i * 40}ms` }}>
          <small>d{d.sides}</small>{d.value}
        </span>
      ))}
    </div>
  );
}
