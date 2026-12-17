// What Tavern Tool's world-map panel offers, and how each control drives the embedded Azgaar generator
// (same-origin iframe, window.FMG – see public/azgaar/TAVERN_TOOL.md). Structure follows what a DM does:
// Erstellen → Ebenen → Bearbeiten → Stil → Kampagne. Labels follow the current locale; ids are upstream's.
// `btn:` values are element ids of Azgaar's own (hidden) menu buttons; scripts/azgaar-apply-patches.mjs
// checks after an update that every one of them still exists in the vendored build.
import { tr } from "../i18n/locale";
import { waitForMap, type AzgaarOptions, type FmgWindow } from "./azgaarStore";

export type SectionId = "create" | "layers" | "edit" | "style" | "campaign";
export const SECTIONS: { id: SectionId; label: string; icon: string }[] = [
  { id: "create", get label() { return tr("Erstellen", "Create"); }, icon: "✦" },
  { id: "layers", get label() { return tr("Ebenen", "Layers"); }, icon: "◧" },
  { id: "edit", get label() { return tr("Bearbeiten", "Edit"); }, icon: "✎" },
  { id: "style", get label() { return tr("Stil", "Style"); }, icon: "◐" },
  { id: "campaign", get label() { return tr("Kampagne", "Campaign"); }, icon: "⚑" },
];

/* Ebenen */

export interface LayerItem { layer: string; label: string }
export const LAYER_GROUPS: { id: string; label: string; layers: LayerItem[] }[] = [
  { id: "terrain", get label() { return tr("Gelände", "Terrain"); }, layers: [
    { layer: "heightmap", get label() { return tr("Höhenkarte", "Heightmap"); } },
    { layer: "biomes", get label() { return tr("Biome", "Biomes"); } },
    { layer: "relief", get label() { return tr("Relief", "Relief"); } },
    { layer: "rivers", get label() { return tr("Flüsse", "Rivers"); } },
    { layer: "lakes", get label() { return tr("Seen", "Lakes"); } },
    { layer: "ice", get label() { return tr("Eis", "Ice"); } },
  ] },
  { id: "politics", get label() { return tr("Politik", "Politics"); }, layers: [
    { layer: "states", get label() { return tr("Staaten", "States"); } },
    { layer: "provinces", get label() { return tr("Provinzen", "Provinces"); } },
    { layer: "borders", get label() { return tr("Grenzen", "Borders"); } },
    { layer: "burgIcons", get label() { return tr("Städte", "Cities"); } },
    { layer: "routes", get label() { return tr("Routen", "Routes"); } },
    { layer: "emblems", get label() { return tr("Wappen", "Emblems"); } },
  ] },
  { id: "culture", get label() { return tr("Kultur & Religion", "Culture & religion"); }, layers: [
    { layer: "cultures", get label() { return tr("Kulturen", "Cultures"); } },
    { layer: "religions", get label() { return tr("Religionen", "Religions"); } },
  ] },
  { id: "labels", get label() { return tr("Beschriftungen", "Labels"); }, layers: [
    { layer: "labels", get label() { return tr("Beschriftungen", "Labels"); } },
  ] },
  { id: "markers", get label() { return tr("Marker", "Markers"); }, layers: [
    { layer: "markers", get label() { return tr("Marker", "Markers"); } },
    { layer: "zones", get label() { return tr("Zonen", "Zones"); } },
  ] },
  { id: "grid", get label() { return tr("Raster", "Grid"); }, layers: [
    { layer: "grid", get label() { return tr("Raster", "Grid"); } },
    { layer: "coordinates", get label() { return tr("Koordinaten", "Coordinates"); } },
    { layer: "compass", get label() { return tr("Windrose", "Compass rose"); } },
    { layer: "scaleBar", get label() { return tr("Maßstab", "Scale bar"); } },
  ] },
];
/** Rarely needed layers, behind "Erweitert". */
export const ADVANCED_LAYERS: LayerItem[] = [
  { layer: "texture", get label() { return tr("Textur", "Texture"); } },
  { layer: "vignette", get label() { return tr("Vignette", "Vignette"); } },
  { layer: "cells", get label() { return tr("Zellen", "Cells"); } },
  { layer: "temperature", get label() { return tr("Temperatur", "Temperature"); } },
  { layer: "precipitation", get label() { return tr("Niederschlag", "Precipitation"); } },
  { layer: "population", get label() { return tr("Bevölkerung", "Population"); } },
  { layer: "military", get label() { return tr("Militär", "Military"); } },
  { layer: "goods", get label() { return tr("Waren", "Goods"); } },
  { layer: "markets", get label() { return tr("Märkte", "Markets"); } },
  { layer: "trade", get label() { return tr("Handel", "Trade"); } },
  { layer: "journeys", get label() { return tr("Reisen", "Journeys"); } },
  { layer: "rulers", get label() { return tr("Lineale", "Rulers"); } },
];

export const LAYER_PRESETS: { id: string; label: string; hint: string; layers: string[] }[] = [
  { id: "player", get label() { return tr("Spielerkarte", "Player map"); }, get hint() { return tr("Reiche, Städte und Wege – ohne Marker und Geheimnisse", "Realms, cities and roads without markers or secrets"); },
    layers: ["lakes", "rivers", "relief", "ice", "states", "borders", "burgIcons", "routes", "labels", "scaleBar", "vignette"] },
  { id: "dm", get label() { return tr("DM-Karte", "DM map"); }, get hint() { return tr("Alles für die Vorbereitung: zusätzlich Provinzen, Marker und Zonen", "For session prep: adds provinces, markers and zones"); },
    layers: ["lakes", "rivers", "relief", "ice", "states", "provinces", "borders", "burgIcons", "routes", "labels", "markers", "zones", "scaleBar", "vignette"] },
  { id: "physical", get label() { return tr("Physisch", "Physical"); }, get hint() { return tr("Nur die Landschaft: Höhen, Gewässer, Eis", "Landscape only: elevation, water and ice"); },
    layers: ["heightmap", "relief", "lakes", "rivers", "ice", "coordinates", "scaleBar", "vignette"] },
];

/* Bearbeiten */

export interface ToolItem { btn: string; label: string; /** needs a click on the map afterwards */ onMap?: boolean }
export const EDIT_GROUPS: { id: string; label: string; tools: ToolItem[] }[] = [
  { id: "heightmap", get label() { return tr("Höhenkarte", "Heightmap"); }, tools: [
    { btn: "editHeightmapButton", get label() { return tr("Höhenkarte bearbeiten", "Edit heightmap"); } },
  ] },
  { id: "states", get label() { return tr("Staaten & Provinzen", "States & provinces"); }, tools: [
    { btn: "editStatesButton", get label() { return tr("Staaten", "States"); } },
    { btn: "editProvincesButton", get label() { return tr("Provinzen", "Provinces"); } },
    { btn: "editDiplomacyButton", get label() { return tr("Diplomatie", "Diplomacy"); } },
  ] },
  { id: "burgs", get label() { return tr("Städte", "Cities"); }, tools: [
    { btn: "overviewBurgsButton", get label() { return tr("Alle Städte", "All cities"); } },
    { btn: "addBurgTool", get label() { return tr("+ Stadt setzen", "+ Place city"); }, onMap: true },
  ] },
  { id: "cultures", get label() { return tr("Kulturen", "Cultures"); }, tools: [
    { btn: "editCulturesButton", get label() { return tr("Kulturen", "Cultures"); } },
  ] },
  { id: "religions", get label() { return tr("Religionen", "Religions"); }, tools: [
    { btn: "editReligions", get label() { return tr("Religionen", "Religions"); } },
  ] },
  { id: "rivers", get label() { return tr("Flüsse & Routen", "Rivers & routes"); }, tools: [
    { btn: "overviewRiversButton", get label() { return tr("Flüsse", "Rivers"); } },
    { btn: "overviewRoutesButton", get label() { return tr("Routen", "Routes"); } },
    { btn: "addRiver", get label() { return tr("+ Fluss setzen", "+ Place river"); }, onMap: true },
    { btn: "addRoute", get label() { return tr("+ Route anlegen", "+ Create route"); } },
  ] },
  { id: "markers", get label() { return tr("Marker & Notizen", "Markers & notes"); }, tools: [
    { btn: "overviewMarkersButton", get label() { return tr("Marker", "Markers"); } },
    { btn: "editNotesButton", get label() { return tr("Notizen", "Notes"); } },
    { btn: "addMarker", get label() { return tr("+ Marker setzen", "+ Place marker"); }, onMap: true },
    { btn: "addLabel", get label() { return tr("+ Beschriftung setzen", "+ Place label"); }, onMap: true },
  ] },
];
/** Everything else Azgaar can edit, behind "Erweitert". */
export const ADVANCED_EDIT_GROUPS: { id: string; label: string; tools: ToolItem[] }[] = [
  { id: "more", get label() { return tr("Weitere Editoren", "More editors"); }, tools: [
    { btn: "editBiomesButton", get label() { return tr("Biome", "Biomes"); } },
    { btn: "editCoastlineSettings", get label() { return tr("Küstenlinien", "Coastlines"); } },
    { btn: "overviewFeaturesButton", get label() { return tr("Geoobjekte", "Geographic features"); } },
    { btn: "overviewLabelsButton", get label() { return tr("Beschriftungen", "Labels"); } },
    { btn: "editEmblemButton", get label() { return tr("Wappen", "Emblems"); } },
    { btn: "editZonesButton", get label() { return tr("Zonen", "Zones"); } },
    { btn: "overviewMilitaryButton", get label() { return tr("Militär", "Military"); } },
    { btn: "editNamesBaseButton", get label() { return tr("Namensbasis", "Name bases"); } },
    { btn: "openChronicleButton", get label() { return tr("Annalen", "Chronicle"); } },
    { btn: "editDevelopmentButton", get label() { return tr("Entwicklung", "Development"); } },
    { btn: "editGoods", get label() { return tr("Waren", "Goods"); } },
    { btn: "overviewMarketsButton", get label() { return tr("Märkte", "Markets"); } },
    { btn: "editTradeAnimationButton", get label() { return tr("Handel", "Trade"); } },
    { btn: "overviewJourneysButton", get label() { return tr("Reisen", "Journeys"); } },
    { btn: "editUnitsButton", get label() { return tr("Einheiten", "Units"); } },
    { btn: "editMeasurersButton", get label() { return tr("Messwerkzeuge", "Measuring tools"); } },
  ] },
  { id: "view", get label() { return tr("Auswerten", "Analyze"); }, tools: [
    { btn: "overviewCellsButton", get label() { return tr("Zellendetails", "Cell details"); } },
    { btn: "overviewChartsButton", get label() { return tr("Diagramme", "Charts"); } },
    { btn: "openMinimapButton", get label() { return tr("Minikarte", "Minimap"); } },
  ] },
  { id: "regenerate", get label() { return tr("Teile neu erzeugen", "Regenerate features"); }, tools: [
    { btn: "regenerateStates", get label() { return tr("Staaten", "States"); } },
    { btn: "regenerateProvinces", get label() { return tr("Provinzen", "Provinces"); } },
    { btn: "regenerateBurgs", get label() { return tr("Städte", "Cities"); } },
    { btn: "regenerateCultures", get label() { return tr("Kulturen", "Cultures"); } },
    { btn: "regenerateReligions", get label() { return tr("Religionen", "Religions"); } },
    { btn: "regenerateRivers", get label() { return tr("Flüsse", "Rivers"); } },
    { btn: "regenerateRoutes", get label() { return tr("Routen", "Routes"); } },
    { btn: "regenerateMarkers", get label() { return tr("Marker", "Markers"); } },
    { btn: "regenerateZones", get label() { return tr("Zonen", "Zones"); } },
    { btn: "regenerateEmblems", get label() { return tr("Wappen", "Emblems"); } },
    { btn: "regenerateReliefIcons", get label() { return tr("Relief", "Relief"); } },
    { btn: "regenerateIce", get label() { return tr("Eis", "Ice"); } },
    { btn: "regeneratePopulation", get label() { return tr("Bevölkerung", "Population"); } },
    { btn: "regenerateMilitary", get label() { return tr("Militär", "Military"); } },
    { btn: "regenerateEconomy", get label() { return tr("Wirtschaft", "Economy"); } },
  ] },
  { id: "rebuild", get label() { return tr("Karte umbauen", "Reshape map"); }, tools: [
    { btn: "openSubmapTool", get label() { return tr("Teilkarte", "Submap"); } },
    { btn: "openTransformTool", get label() { return tr("Transformieren", "Transform"); } },
    { btn: "openWrapTool", get label() { return tr("Verformen", "Warp"); } },
  ] },
];

/** Azgaar dialogs reachable from "Erstellen › Erweitert". */
export const CREATE_ADVANCED_TOOLS: ToolItem[] = [
  { btn: "configureWorld", get label() { return tr("Klima & Lage auf dem Globus", "Climate & position on the globe"); } },
  { btn: "setupLore", get label() { return tr("Weltname & Kalender", "World name & calendar"); } },
  { btn: "openAdvancedOptions", get label() { return tr("Alle Generator-Optionen", "All generator options"); } },
];
/** Azgaar dialogs reachable from "Stil › Details". */
export const STYLE_DETAIL_TOOLS: ToolItem[] = [
  { btn: "regenerateStateLabels", get label() { return tr("Staatsnamen neu ausrichten", "Realign state labels"); } },
  { btn: "addStyleButton", get label() { return tr("Aktuellen Stil als Datei sichern", "Save current style to file"); } },
];
export const EXPORT_DIALOG: ToolItem = { btn: "exportButton", get label() { return tr("Weitere Formate …", "More formats …"); } };
export const IMPORT_FILE: ToolItem = { btn: "loadMapFromMachine", get label() { return tr("Datei importieren (.map)", "Import file (.map)"); } };
export const LAYER_ORDER: ToolItem = { btn: "layersOrderButton", get label() { return tr("Reihenfolge der Ebenen", "Layer order"); } };

export const allTools = (): ToolItem[] => [
  ...EDIT_GROUPS.flatMap((g) => g.tools), ...ADVANCED_EDIT_GROUPS.flatMap((g) => g.tools),
  ...CREATE_ADVANCED_TOOLS, ...STYLE_DETAIL_TOOLS, EXPORT_DIALOG, IMPORT_FILE, LAYER_ORDER,
];
export const allLayerIds = (): string[] => [
  ...LAYER_GROUPS.flatMap((g) => g.layers.map((l) => l.layer)), ...ADVANCED_LAYERS.map((l) => l.layer),
];

/* Stil: upstream's system style presets (public/azgaar/styles/*.json, previews in images/style-presets/) */

export const STYLE_PRESETS: { id: string; label: string }[] = [
  { id: "default", get label() { return tr("Standard", "Default"); } },
  { id: "atlas", get label() { return tr("Atlas", "Atlas"); } },
  { id: "ancient", get label() { return tr("Alte Karte", "Ancient"); } },
  { id: "ink", get label() { return tr("Tinte", "Ink"); } },
  { id: "watercolor", get label() { return tr("Aquarell", "Watercolor"); } },
  { id: "clean", get label() { return tr("Schlicht", "Clean"); } },
  { id: "light", get label() { return tr("Hell", "Light"); } },
  { id: "pale", get label() { return tr("Blass", "Pale"); } },
  { id: "cinderwood", get label() { return tr("Aschenholz", "Cinderwood"); } },
  { id: "gloom", get label() { return tr("Düster", "Gloom"); } },
  { id: "darkSeas", get label() { return tr("Dunkle See", "Dark seas"); } },
  { id: "night", get label() { return tr("Nacht", "Night"); } },
  { id: "frostbite", get label() { return tr("Frost", "Frostbite"); } },
  { id: "monochrome", get label() { return tr("Schwarzweiß", "Monochrome"); } },
  { id: "cyberpunk", get label() { return tr("Cyberpunk", "Cyberpunk"); } },
];
export const stylePreview = (id: string) => `/azgaar/images/style-presets/${id}.avif`;

/* Erstellen */

export const MAP_SIZES: { id: string; label: string; width?: number; height?: number }[] = [
  { id: "fit", get label() { return tr("An den Bildschirm angepasst", "Fit to screen"); } },
  { id: "hd", get label() { return tr("Querformat 16:9 (1920 × 1080)", "Landscape 16:9 (1920 × 1080)"); }, width: 1920, height: 1080 },
  { id: "large", get label() { return tr("Groß 16:9 (2560 × 1440)", "Large 16:9 (2560 × 1440)"); }, width: 2560, height: 1440 },
  { id: "square", get label() { return tr("Quadratisch (1600 × 1600)", "Square (1600 × 1600)"); }, width: 1600, height: 1600 },
  { id: "world", get label() { return tr("Weltkarte 2:1 (2400 × 1200)", "World map 2:1 (2400 × 1200)"); }, width: 2400, height: 1200 },
];

/** Heightmap templates of the generator ("" = random). */
export const TEMPLATES: { id: string; label: string }[] = [
  { id: "", get label() { return tr("Zufällig", "Random"); } },
  { id: "continents", get label() { return tr("Kontinente", "Continents"); } },
  { id: "pangea", get label() { return tr("Pangaea", "Pangaea"); } },
  { id: "oldWorld", get label() { return tr("Alte Welt", "Old world"); } },
  { id: "archipelago", get label() { return tr("Archipel", "Archipelago"); } },
  { id: "highIsland", get label() { return tr("Hohe Insel", "High island"); } },
  { id: "lowIsland", get label() { return tr("Flache Insel", "Low island"); } },
  { id: "volcano", get label() { return tr("Vulkaninsel", "Volcanic island"); } },
  { id: "atoll", get label() { return tr("Atoll", "Atoll"); } },
  { id: "peninsula", get label() { return tr("Halbinsel", "Peninsula"); } },
  { id: "mediterranean", get label() { return tr("Binnenmeer", "Inland sea"); } },
  { id: "isthmus", get label() { return tr("Landenge", "Isthmus"); } },
  { id: "shattered", get label() { return tr("Zersplittert", "Shattered"); } },
  { id: "fractious", get label() { return tr("Zerklüftet", "Rugged"); } },
  { id: "taklamakan", get label() { return tr("Wüstenbecken", "Desert basin"); } },
];
export const CULTURE_SETS: { id: string; label: string }[] = [
  { id: "", get label() { return tr("Zufällig", "Random"); } },
  { id: "european", get label() { return tr("Europäisch", "European"); } },
  { id: "english", get label() { return tr("Englisch", "English"); } },
  { id: "oriental", get label() { return tr("Orientalisch", "Oriental"); } },
  { id: "antique", get label() { return tr("Antik", "Ancient"); } },
  { id: "world", get label() { return tr("Ganze Welt", "Worldwide"); } },
  { id: "highFantasy", get label() { return tr("High Fantasy", "High Fantasy"); } },
  { id: "darkFantasy", get label() { return tr("Dark Fantasy", "Dark Fantasy"); } },
];
/** Cell density index → label (upstream: 1K, 2K, 5K, 10K, 20K … 100K cells). */
export const DETAIL_LEVELS: { id: number; label: string }[] = [
  { id: 2, get label() { return tr("Grob (2K Zellen) – sehr schnell", "Coarse (2K cells) – very fast"); } },
  { id: 3, get label() { return tr("Einfach (5K)", "Basic (5K)"); } },
  { id: 4, get label() { return tr("Normal (10K) – empfohlen", "Normal (10K) – recommended"); } },
  { id: 5, get label() { return tr("Fein (20K)", "Fine (20K)"); } },
  { id: 6, get label() { return tr("Sehr fein (30K)", "Very fine (30K)"); } },
  { id: 7, get label() { return tr("Maximal (40K) – langsam", "Maximum (40K) – slow"); } },
];
/** Numeric generator settings shown under "Erstellen › Erweitert" (empty = random). */
export const NUMBER_PINS: { key: string; label: string; min: number; max: number }[] = [
  { key: "statesNumber", get label() { return tr("Staaten", "States"); }, min: 0, max: 100 },
  { key: "cultures", get label() { return tr("Kulturen", "Cultures"); }, min: 1, max: 32 },
  { key: "religionsNumber", get label() { return tr("Religionen", "Religions"); }, min: 0, max: 50 },
  { key: "manors", get label() { return tr("Städte & Dörfer", "Cities & villages"); }, min: 0, max: 999 },
];

type Pins = Record<string, unknown>;
/** Pins that describe the canvas, kept apart from a preset's own values. */
const SIZE_PINS = ["mapWidth", "mapHeight"];

const fmgOf = (win: FmgWindow) => {
  if (!win.FMG) throw new Error(tr("Der Kartengenerator ist noch nicht bereit.", "The map generator is not ready yet."));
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
  if (fmg.options.app.mode) throw new Error(tr("Bitte zuerst den Bearbeitungsmodus in der Karte beenden.", "Exit map editing mode first."));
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
