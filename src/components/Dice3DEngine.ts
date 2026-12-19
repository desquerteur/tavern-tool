// Lazy-loaded wrapper around @3d-dice/dice-box-threejs (MIT, (c) 2022 3D Dice, based on
// Major's 3D Dice / Teall Dice). Loaded only on the first roll that animates, as its own chunk.
// Display only: dice are thrown with predetermined outcomes ("2d20@13,7"), so the faces that come
// to rest are exactly the values the app already computed and stored. Nothing is re-rolled here.
import DiceBox from "@3d-dice/dice-box-threejs";
import type { DieRoll } from "../lib/dice";

/** Dice faces the 3D box can show. d100 is drawn as a tens die plus a d10. */
const NATIVE = new Set([4, 6, 8, 10, 12, 20]);

export function canAnimate(d: DieRoll) {
  return NATIVE.has(d.sides) || d.sides === 100;
}

/** Notation with forced results for the given dice, e.g. "1d20+1d20+1d100+1d10@13,7,40,2". */
export function toNotation(dice: DieRoll[]): string | null {
  const parts: string[] = [];
  const values: number[] = [];
  for (const d of dice) {
    if (NATIVE.has(d.sides)) {
      parts.push(`1d${d.sides}`);
      values.push(d.value);
    } else if (d.sides === 100) {
      // Tens die shows 00..90 (00 = 0 or 100), ones die 0..9 (0 shown as 10 on a d10).
      const v = d.value === 100 ? 0 : d.value;
      parts.push("1d100", "1d10");
      values.push(Math.floor(v / 10) * 10 || 100, v % 10 || 10);
    }
  }
  return parts.length ? `${parts.join("+")}@${values.join(",")}` : null;
}

interface Box {
  initialize(): Promise<void>;
  roll(notation: string): Promise<unknown>;
  clearDice(): void;
  sounds: boolean;
  loadSounds(): Promise<void>;
  sounds_table: Record<string, HTMLAudioElement[]>;
  sounds_dice: Record<string, HTMLAudioElement[]>;
}

let box: Box | null = null;
let boxKey = "";
let soundReady = false;

// DiceBox.initialize otherwise awaits each clip's canplaythrough event in sequence.
// Some mobile browsers defer that event indefinitely. Never delay a throw for audio,
// and never enable a partially loaded sound bank (the library swallows clip errors).
async function prepareSound(b: Box) {
  try {
    await b.loadSounds();
    const banks = [...Object.values(b.sounds_table), ...Object.values(b.sounds_dice)];
    if (box === b && banks.length && banks.every(bank => bank.length && bank.every(Boolean))) {
      soundReady = true;
    }
  } catch {
    // Sound is optional. This box can still show every roll.
  }
}

/** Creates (or reuses) the box inside #dice3d-scene; recreated when the viewport size or sound changes. */
export async function getBox(sound: boolean): Promise<Box> {
  const el = document.getElementById("dice3d-scene");
  if (!el) throw new Error("dice3d-scene missing");
  const key = `${el.clientWidth}x${el.clientHeight}:${sound}`;
  if (box && key === boxKey) {
    box.sounds = sound && soundReady;
    return box;
  }
  if (box) {
    box.clearDice();
    el.querySelectorAll("canvas").forEach((c) => c.remove());
  }
  // Smaller dice on phones so ten of them fit without stacking.
  const short = Math.min(el.clientWidth, el.clientHeight);
  const b = new DiceBox("#dice3d-scene", {
    assetPath: "/dice/",
    sounds: false,
    volume: 60,
    shadows: true,
    theme_surface: "default",
    theme_customColorset: {
      name: "tavern-red",
      foreground: "#f3d27a",
      background: "#9e1f1f",
      outline: "#3b0b0b",
      edge: "#7a1616",
      texture: "none",
      material: "plastic",
    },
    light_intensity: 0.9,
    gravity_multiplier: 400,
    baseScale: short < 500 ? 70 : 95,
    strength: 1.2,
  }) as unknown as Box;
  await b.initialize();
  box = b;
  boxKey = key;
  soundReady = false;
  if (sound) void prepareSound(b);
  return b;
}

export function clearBox() {
  box?.clearDice();
}
