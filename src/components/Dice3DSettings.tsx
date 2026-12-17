// User settings for the dice animation, kept in localStorage per device.
import { tr } from "../i18n/locale";
import { useSyncExternalStore } from "react";

export type DiceAnim = "on" | "short" | "off";
export interface DiceSettings { anim: DiceAnim; sound: boolean }

const KEY = "tavern.diceAnim";
const listeners = new Set<() => void>();

let cache: DiceSettings | undefined;

export function getDiceSettings(): DiceSettings {
  if (!cache) {
    let stored: Partial<DiceSettings> = {};
    try { stored = JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch { /* ignore */ }
    cache = {
      // 3D is the default everywhere (Noriel 8 Dec 2026). Many Android phones report reduced motion
      // in battery saver, so it no longer switches to 2D by itself; "Kurz"/"Aus" stay a user choice.
      anim: stored.anim === "on" || stored.anim === "short" || stored.anim === "off" ? stored.anim : "on",
      sound: stored.sound ?? true,
    };
  }
  return cache;
}

export function setDiceSettings(patch: Partial<DiceSettings>) {
  cache = { ...getDiceSettings(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* ignore */ }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => { listeners.add(l); return () => void listeners.delete(l); };
export const useDiceSettings = () => useSyncExternalStore(subscribe, getDiceSettings);

/** Compact control: "Würfelanimation: An / Kurz / Aus" plus sound toggle. Usable in the tray or profile. */
export function DiceAnimSetting({ compact = false }: { compact?: boolean }) {
  const s = useDiceSettings();
  const labels: Record<DiceAnim, string> = { on: tr("An", "On"), short: tr("Kurz", "Short"), off: tr("Aus", "Off") };
  const soundAction = s.sound ? tr("Ton aus", "Mute sound") : tr("Ton an", "Enable sound");
  return (
    <div className={"d3-setting" + (compact ? " compact" : "")} onClick={(e) => e.stopPropagation()}>
      <span className="d3-setting-label">{tr("Würfelanimation", "Dice animation")}</span>
      <div className="d3-seg" role="radiogroup" aria-label={tr("Würfelanimation", "Dice animation")}>
        {(Object.keys(labels) as DiceAnim[]).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={s.anim === k}
            className={s.anim === k ? "on" : ""} onClick={() => setDiceSettings({ anim: k })}>{labels[k]}</button>
        ))}
      </div>
      <button type="button" className={"d3-sound" + (s.sound ? " on" : "")} aria-pressed={s.sound}
        aria-label={soundAction} title={soundAction}
        onClick={() => setDiceSettings({ sound: !s.sound })}>{s.sound ? "🔊" : "🔇"}</button>
    </div>
  );
}
