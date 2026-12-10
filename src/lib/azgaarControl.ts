// What Tavern Tool's world-map panel offers, and how each control drives the embedded Azgaar generator
// (same-origin iframe, window.FMG – see public/azgaar/TAVERN_TOOL.md). Structure follows what a DM does:
// Erstellen → Ebenen → Bearbeiten → Stil → Kampagne. Labels are German; ids are upstream's.
// `btn:` values are element ids of Azgaar's own (hidden) menu buttons; scripts/azgaar-apply-patches.mjs
// checks after an update that every one of them still exists in the vendored build.
import { waitForMap, type AzgaarOptions, type FmgWindow } from "./azgaarStore";

export type SectionId = "create" | "layers" | "edit" | "style" | "campaign";
export const SECTIONS: { id: SectionId; label: string; icon: string }[] = [
  { id: "create", label: "Erstellen", icon: "✦" },
  { id: "layers", label: "Ebenen", icon: "◧" },
  { id: "edit", label: "Bearbeiten", icon: "✎" },
  { id: "style", label: "Stil", icon: "◐" },
  { id: "campaign", label: "Kampagne", icon: "⚑" },
];

/* Ebenen */

export interface LayerItem { layer: string; label: string }
export const LAYER_GROUPS: { id: string; label: string; layers: LayerItem[] }[] = [
  { id: "terrain", label: "Gelände", layers: [
    { layer: "heightmap", label: "Höhenkarte" }, { layer: "biomes", label: "Biome" }, { layer: "relief", label: "Relief" },
    { layer: "rivers", label: "Flüsse" }, { layer: "lakes", label: "Seen" }, { layer: "ice", label: "Eis" },
  ] },
  { id: "politics", label: "Politik", layers: [
    { layer: "states", label: "Staaten" }, { layer: "provinces", label: "Provinzen" }, { layer: "borders", label: "Grenzen" },
    { layer: "burgIcons", label: "Städte" }, { layer: "routes", label: "Routen" }, { layer: "emblems", label: "Wappen" },
  ] },
  { id: "culture", label: "Kultur & Religion", layers: [
    { layer: "cultures", label: "Kulturen" }, { layer: "religions", label: "Religionen" },
  ] },
  { id: "labels", label: "Beschriftungen", layers: [
    { layer: "labels", label: "Beschriftungen" },
  ] },
  { id: "markers", label: "Marker", layers: [
    { layer: "markers", label: "Marker" }, { layer: "zones", label: "Zonen" },
  ] },
  { id: "grid", label: "Raster", layers: [
    { layer: "grid", label: "Raster" }, { layer: "coordinates", label: "Koordinaten" },
    { layer: "compass", label: "Windrose" }, { layer: "scaleBar", label: "Maßstab" },
  ] },
];
/** Rarely needed layers, behind "Erweitert". */
export const ADVANCED_LAYERS: LayerItem[] = [
  { layer: "texture", label: "Textur" }, { layer: "vignette", label: "Vignette" }, { layer: "cells", label: "Zellen" },
  { layer: "temperature", label: "Temperatur" }, { layer: "precipitation", label: "Niederschlag" },
  { layer: "population", label: "Bevölkerung" }, { layer: "military", label: "Militär" }, { layer: "goods", label: "Waren" },
  { layer: "markets", label: "Märkte" }, { layer: "trade", label: "Handel" }, { layer: "journeys", label: "Reisen" },
  { layer: "rulers", label: "Lineale" },
];

export const LAYER_PRESETS: { id: string; label: string; hint: string; layers: string[] }[] = [
  { id: "player", label: "Spielerkarte", hint: "Reiche, Städte und Wege – ohne Marker und Geheimnisse",
    layers: ["lakes", "rivers", "relief", "ice", "states", "borders", "burgIcons", "routes", "labels", "scaleBar", "vignette"] },
  { id: "dm", label: "DM-Karte", hint: "Alles für die Vorbereitung: zusätzlich Provinzen, Marker und Zonen",
    layers: ["lakes", "rivers", "relief", "ice", "states", "provinces", "borders", "burgIcons", "routes", "labels", "markers", "zones", "scaleBar", "vignette"] },
  { id: "physical", label: "Physisch", hint: "Nur die Landschaft: Höhen, Gewässer, Eis",
    layers: ["heightmap", "relief", "lakes", "rivers", "ice", "coordinates", "scaleBar", "vignette"] },
];

/* Bearbeiten */

export interface ToolItem { btn: string; label: string; /** needs a click on the map afterwards */ onMap?: boolean }
export const EDIT_GROUPS: { id: string; label: string; tools: ToolItem[] }[] = [
  { id: "heightmap", label: "Höhenkarte", tools: [
    { btn: "editHeightmapButton", label: "Höhenkarte bearbeiten" },
  ] },
  { id: "states", label: "Staaten & Provinzen", tools: [
    { btn: "editStatesButton", label: "Staaten" }, { btn: "editProvincesButton", label: "Provinzen" },
    { btn: "editDiplomacyButton", label: "Diplomatie" },
  ] },
  { id: "burgs", label: "Städte", tools: [
    { btn: "overviewBurgsButton", label: "Alle Städte" }, { btn: "addBurgTool", label: "+ Stadt setzen", onMap: true },
  ] },
  { id: "cultures", label: "Kulturen", tools: [
    { btn: "editCulturesButton", label: "Kulturen" },
  ] },
  { id: "religions", label: "Religionen", tools: [
    { btn: "editReligions", label: "Religionen" },
  ] },
  { id: "rivers", label: "Flüsse & Routen", tools: [
    { btn: "overviewRiversButton", label: "Flüsse" }, { btn: "overviewRoutesButton", label: "Routen" },
    { btn: "addRiver", label: "+ Fluss setzen", onMap: true }, { btn: "addRoute", label: "+ Route anlegen" },
  ] },
  { id: "markers", label: "Marker & Notizen", tools: [
    { btn: "overviewMarkersButton", label: "Marker" }, { btn: "editNotesButton", label: "Notizen" },
    { btn: "addMarker", label: "+ Marker setzen", onMap: true }, { btn: "addLabel", label: "+ Beschriftung setzen", onMap: true },
  ] },
];
/** Everything else Azgaar can edit, behind "Erweitert". */
export const ADVANCED_EDIT_GROUPS: { id: string; label: string; tools: ToolItem[] }[] = [
  { id: "more", label: "Weitere Editoren", tools: [
    { btn: "editBiomesButton", label: "Biome" }, { btn: "editCoastlineSettings", label: "Küstenlinien" },
    { btn: "overviewFeaturesButton", label: "Geoobjekte" }, { btn: "overviewLabelsButton", label: "Beschriftungen" },
    { btn: "editEmblemButton", label: "Wappen" }, { btn: "editZonesButton", label: "Zonen" },
    { btn: "overviewMilitaryButton", label: "Militär" }, { btn: "editNamesBaseButton", label: "Namensbasis" },
    { btn: "openChronicleButton", label: "Annalen" }, { btn: "editDevelopmentButton", label: "Entwicklung" },
    { btn: "editGoods", label: "Waren" }, { btn: "overviewMarketsButton", label: "Märkte" },
    { btn: "editTradeAnimationButton", label: "Handel" }, { btn: "overviewJourneysButton", label: "Reisen" },
    { btn: "editUnitsButton", label: "Einheiten" }, { btn: "editMeasurersButton", label: "Messwerkzeuge" },
  ] },
  { id: "view", label: "Auswerten", tools: [
    { btn: "overviewCellsButton", label: "Zellendetails" }, { btn: "overviewChartsButton", label: "Diagramme" },
    { btn: "openMinimapButton", label: "Minikarte" },
  ] },
  { id: "regenerate", label: "Teile neu erzeugen", tools: [
    { btn: "regenerateStates", label: "Staaten" }, { btn: "regenerateProvinces", label: "Provinzen" },
    { btn: "regenerateBurgs", label: "Städte" }, { btn: "regenerateCultures", label: "Kulturen" },
    { btn: "regenerateReligions", label: "Religionen" }, { btn: "regenerateRivers", label: "Flüsse" },
    { btn: "regenerateRoutes", label: "Routen" }, { btn: "regenerateMarkers", label: "Marker" },
    { btn: "regenerateZones", label: "Zonen" }, { btn: "regenerateEmblems", label: "Wappen" },
    { btn: "regenerateReliefIcons", label: "Relief" }, { btn: "regenerateIce", label: "Eis" },
    { btn: "regeneratePopulation", label: "Bevölkerung" }, { btn: "regenerateMilitary", label: "Militär" },
    { btn: "regenerateEconomy", label: "Wirtschaft" },
  ] },
  { id: "rebuild", label: "Karte umbauen", tools: [
    { btn: "openSubmapTool", label: "Teilkarte" }, { btn: "openTransformTool", label: "Transformieren" },
    { btn: "openWrapTool", label: "Verformen" },
  ] },
];

/** Azgaar dialogs reachable from "Erstellen › Erweitert". */
export const CREATE_ADVANCED_TOOLS: ToolItem[] = [
  { btn: "configureWorld", label: "Klima & Lage auf dem Globus" },
  { btn: "setupLore", label: "Weltname & Kalender" },
  { btn: "openAdvancedOptions", label: "Alle Generator-Optionen" },
];
/** Azgaar dialogs reachable from "Stil › Details". */
export const STYLE_DETAIL_TOOLS: ToolItem[] = [
  { btn: "regenerateStateLabels", label: "Staatsnamen neu ausrichten" },
  { btn: "addStyleButton", label: "Aktuellen Stil als Datei sichern" },
];
export const EXPORT_DIALOG: ToolItem = { btn: "exportButton", label: "Weitere Formate …" };
export const IMPORT_FILE: ToolItem = { btn: "loadMapFromMachine", label: "Datei importieren (.map)" };
export const LAYER_ORDER: ToolItem = { btn: "layersOrderButton", label: "Reihenfolge der Ebenen" };

export const allTools = (): ToolItem[] => [
  ...EDIT_GROUPS.flatMap((g) => g.tools), ...ADVANCED_EDIT_GROUPS.flatMap((g) => g.tools),
  ...CREATE_ADVANCED_TOOLS, ...STYLE_DETAIL_TOOLS, EXPORT_DIALOG, IMPORT_FILE, LAYER_ORDER,
];
export const allLayerIds = (): string[] => [
  ...LAYER_GROUPS.flatMap((g) => g.layers.map((l) => l.layer)), ...ADVANCED_LAYERS.map((l) => l.layer),
];

/* Stil: upstream's system style presets (public/azgaar/styles/*.json, previews in images/style-presets/) */

export const STYLE_PRESETS: { id: string; label: string }[] = [
  { id: "default", label: "Standard" }, { id: "atlas", label: "Atlas" }, { id: "ancient", label: "Alte Karte" },
  { id: "ink", label: "Tinte" }, { id: "watercolor", label: "Aquarell" }, { id: "clean", label: "Schlicht" },
  { id: "light", label: "Hell" }, { id: "pale", label: "Blass" }, { id: "cinderwood", label: "Aschenholz" },
  { id: "gloom", label: "Düster" }, { id: "darkSeas", label: "Dunkle See" }, { id: "night", label: "Nacht" },
  { id: "frostbite", label: "Frost" }, { id: "monochrome", label: "Schwarzweiß" }, { id: "cyberpunk", label: "Cyberpunk" },
];
export const stylePreview = (id: string) => `/azgaar/images/style-presets/${id}.avif`;

/* Erstellen */

export const MAP_SIZES: { id: string; label: string; width?: number; height?: number }[] = [
  { id: "fit", label: "An den Bildschirm angepasst" },
  { id: "hd", label: "Querformat 16:9 (1920 × 1080)", width: 1920, height: 1080 },
  { id: "large", label: "Groß 16:9 (2560 × 1440)", width: 2560, height: 1440 },
  { id: "square", label: "Quadratisch (1600 × 1600)", width: 1600, height: 1600 },
  { id: "world", label: "Weltkarte 2:1 (2400 × 1200)", width: 2400, height: 1200 },
];

/** Heightmap templates of the generator ("" = random). */
export const TEMPLATES: { id: string; label: string }[] = [
  { id: "", label: "Zufällig" }, { id: "continents", label: "Kontinente" }, { id: "pangea", label: "Pangaea" },
  { id: "oldWorld", label: "Alte Welt" }, { id: "archipelago", label: "Archipel" }, { id: "highIsland", label: "Hohe Insel" },
  { id: "lowIsland", label: "Flache Insel" }, { id: "volcano", label: "Vulkaninsel" }, { id: "atoll", label: "Atoll" },
  { id: "peninsula", label: "Halbinsel" }, { id: "mediterranean", label: "Binnenmeer" }, { id: "isthmus", label: "Landenge" },
  { id: "shattered", label: "Zersplittert" }, { id: "fractious", label: "Zerklüftet" }, { id: "taklamakan", label: "Wüstenbecken" },
];
export const CULTURE_SETS: { id: string; label: string }[] = [
  { id: "", label: "Zufällig" }, { id: "european", label: "Europäisch" }, { id: "english", label: "Englisch" },
  { id: "oriental", label: "Orientalisch" }, { id: "antique", label: "Antik" }, { id: "world", label: "Ganze Welt" },
  { id: "highFantasy", label: "High Fantasy" }, { id: "darkFantasy", label: "Dark Fantasy" },
];
/** Cell density index → label (upstream: 1K, 2K, 5K, 10K, 20K … 100K cells). */
export const DETAIL_LEVELS: { id: number; label: string }[] = [
  { id: 2, label: "Grob (2K Zellen) – sehr schnell" }, { id: 3, label: "Einfach (5K)" }, { id: 4, label: "Normal (10K) – empfohlen" },
  { id: 5, label: "Fein (20K)" }, { id: 6, label: "Sehr fein (30K)" }, { id: 7, label: "Maximal (40K) – langsam" },
];
/** Numeric generator settings shown under "Erstellen › Erweitert" (empty = random). */
export const NUMBER_PINS: { key: string; label: string; min: number; max: number }[] = [
  { key: "statesNumber", label: "Staaten", min: 0, max: 100 },
  { key: "cultures", label: "Kulturen", min: 1, max: 32 },
  { key: "religionsNumber", label: "Religionen", min: 0, max: 50 },
  { key: "manors", label: "Städte & Dörfer", min: 0, max: 999 },
];

type Pins = Record<string, unknown>;
/** Pins that describe the canvas, kept apart from a preset's own values. */
const SIZE_PINS = ["mapWidth", "mapHeight"];

const fmgOf = (win: FmgWindow) => {
  if (!win.FMG) throw new Error("Der Kartengenerator ist noch nicht bereit.");
  return win.FMG;
};

export function layerStates(win: FmgWindow): Record<string, boolean> {
  const L = win.FMG?.Layers;
  if (!L) return {};
  return Object.fromEntries(allLayerIds().map((id) => [id, L.has(id) && L.isOn(id)]));
}

export function toggleLayer(win: FmgWindow, id: string) {
  const L = fmgOf(win).Layers;
  if (L.has(id)) L.toggle(id);
}

export function applyLayers(win: FmgWindow, ids: string[]) {
  const L = fmgOf(win).Layers;
  L.set(ids.filter((id) => L.has(id)));
}

/** Which layer preset matches what is on screen right now (if any). */
export function matchingLayerPreset(states: Record<string, boolean>): string | null {
  const on = Object.keys(states).filter((k) => states[k]).sort().join(",");
  return LAYER_PRESETS.find((p) => [...p.layers].sort().join(",") === on)?.id ?? null;
}

/** Press one of Azgaar's own menu buttons; false when this build no longer has it. */
export function pressTool(win: FmgWindow, tool: ToolItem): boolean {
  const el = win.document.getElementById(tool.btn);
  if (!el) return false;
  el.click();
  return true;
}

export const currentStyle = (win: FmgWindow) => win.FMG?.options.map.style.preset || "default";

export async function applyStyle(win: FmgWindow, id: string) {
  await fmgOf(win).Controllers.StylePresetsEditor.change(id);
}

export interface GenerateInput {
  /** Generator pins (template, points, statesNumber …); missing keys are rolled at random. */
  pins: Pins;
  stylePreset?: string;
  /** Empty = a random seed. */
  seed?: string;
  size: (typeof MAP_SIZES)[number];
}

/** Generate a new map in place: write the pins, switch the style if needed, regenerate, wait until it is drawn. */
export async function generateMap(win: FmgWindow, input: GenerateInput) {
  const fmg = fmgOf(win);
  if (fmg.options.app.mode) throw new Error("Bitte zuerst den Bearbeitungsmodus in der Karte beenden.");
  fmg.Pins.clearAll();
  for (const [k, v] of Object.entries(input.pins)) {
    if (SIZE_PINS.includes(k) || k === "mapName" || v === "" || v == null) continue;
    fmg.Pins.set(k, v);
  }
  const width = input.size.width ?? win.innerWidth;
  const height = input.size.height ?? win.innerHeight;
  if (input.size.width) { fmg.Pins.set("mapWidth", width); fmg.Pins.set("mapHeight", height); }
  if (input.stylePreset && input.stylePreset !== currentStyle(win)) await applyStyle(win, input.stylePreset);
  const done = waitForMap(win, 180_000);
  const seed = input.seed?.trim();
  fmg.regenerateMap({ ...(seed ? { seed } : {}), width, height });
  await done;
}

/** The size option that matches the canvas pins currently stored (for the select's initial value). */
export function storedSize(win: FmgWindow) {
  const pins = win.FMG?.Pins.all() ?? {};
  return MAP_SIZES.find((s) => s.width === pins.mapWidth && s.height === pins.mapHeight) ?? MAP_SIZES[0];
}

export type ExportKind = "png" | "svg" | "map";
export async function exportMap(win: FmgWindow, kind: ExportKind) {
  const { Services } = fmgOf(win);
  if (kind === "png") await Services.ExportMap.exportToPng();
  else if (kind === "svg") await Services.ExportMap.exportToSvg();
  else await Services.Save.toMachine();
}

/** Pins of a stored preset without the canvas size (the size has its own control). */
export const presetPins = (o: AzgaarOptions | null): Pins =>
  Object.fromEntries(Object.entries(o?.pins ?? {}).filter(([k]) => !SIZE_PINS.includes(k) && k !== "mapName"));
