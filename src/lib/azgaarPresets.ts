// Built-in generator presets for Azgaar's Fantasy Map Generator. Each one is a set of Azgaar "pins"
// (FMG.Pins / localStorage "fmg-locks"; keys and value ranges from upstream's options model, see
// public/azgaar/TAVERN_TOOL.md) plus a style preset. Applying = set the pins and regenerate in place
// (src/lib/azgaarControl.ts › generateMap).
import type { AzgaarOptions } from "./azgaarStore";

export interface BuiltinPreset {
  id: string;
  name: string;
  nameEn: string;
  hint: string;
  hintEn: string;
  /** null = "Ursprüngliche Einstellungen": no pins, Azgaar's own defaults and randomness. */
  options: AzgaarOptions | null;
}

// points: Azgaar's cell density index 1..13 (1K, 2K, 5K, 10K, 20K, 30K … 100K cells).
// template: heightmap template id. culturesSet: world | european | oriental | english | antique | highFantasy | darkFantasy | random.
export const BUILTIN_PRESETS: BuiltinPreset[] = [
  {
    id: "tt-kontinent", name: "Kontinent", hint: "Mehrere Kontinente, mittelgroße Welt – unser Standard", nameEn: "Continent", hintEn: "A medium-sized world with several continents – our default",
    options: { pins: { template: "continents", points: 4, statesNumber: 14, cultures: 12, culturesSet: "european", religionsNumber: 6 }, stylePreset: "default" },
  },
  {
    id: "tt-inselreich", name: "Inselreich", hint: "Eine große Hauptinsel mit Nachbarinseln", nameEn: "Island kingdom", hintEn: "One large island surrounded by smaller islands",
    options: { pins: { template: "highIsland", points: 4, statesNumber: 7, cultures: 6, culturesSet: "english", religionsNumber: 4 }, stylePreset: "default" },
  },
  {
    id: "tt-region", name: "Kleine Region / Grafschaft", hint: "Wenige Reiche und Orte – für eine Stadt und ihr Umland", nameEn: "Small region / county", hintEn: "A few realms and settlements for a city and its surroundings",
    options: { pins: { template: "peninsula", points: 3, mapSize: 6, statesNumber: 3, manors: 40, cultures: 3, culturesSet: "european", religionsNumber: 2 }, stylePreset: "ancient" },
  },
  {
    id: "tt-pangaea", name: "Pangaea", hint: "Ein riesiger Superkontinent", nameEn: "Pangaea", hintEn: "One vast supercontinent",
    options: { pins: { template: "pangea", points: 5, statesNumber: 18, cultures: 14, culturesSet: "world", religionsNumber: 7 }, stylePreset: "default" },
  },
  {
    id: "tt-archipel", name: "Archipel", hint: "Viele kleine Inseln – Seefahrer-Kampagnen", nameEn: "Archipelago", hintEn: "Many small islands for seafaring campaigns",
    options: { pins: { template: "archipelago", points: 4, statesNumber: 10, cultures: 8, culturesSet: "oriental", religionsNumber: 5 }, stylePreset: "watercolor" },
  },
  {
    id: "tt-hohe-fantasy", name: "Hohe Fantasy", hint: "Große Welt voller Reiche, Völker und Glaubensrichtungen", nameEn: "High fantasy", hintEn: "A large world full of realms, peoples and faiths",
    options: { pins: { template: "oldWorld", points: 7, statesNumber: 30, cultures: 18, culturesSet: "highFantasy", religionsNumber: 12 }, stylePreset: "atlas" },
  },
];

/** Listed last, after the DM's own presets. */
export const ORIGINAL_PRESET: BuiltinPreset = {
  id: "tt-default", name: "Ursprüngliche Einstellungen", hint: "Azgaars eigene Vorgaben – alles wird zufällig gewählt", nameEn: "Original settings", hintEn: "Azgaar’s defaults – everything is randomized",
  options: null,
};

/** Preset applied the very first time a device opens the generator in Tavern Tool. */
export const DEFAULT_PRESET_ID = "tt-kontinent";
