var e=`_The current stable version is available [here](https://azgaar.github.io/Fantasy-Map-Generator)._\r
\r
Notable user-facing changes to the project should be documented in this file. The purpose of a changelog entry is to document only the noteworthy difference and communicate it clearly to end users. Keep the updates very short (oneliners) and simple.\r
\r
Compatible \`.gz\` and \`.map\` files from \`v0.70.0\` onward are checked and auto-updated when loaded. Maps older than \`v0.70.0\` are considered ancient and require the matching old Generator version. To use an old version click on a link to download an archive. Unzip all files and [run the Tool locally](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Run-FMG-locally).\r
\r
For older maps use the [old version](https://azgaar.github.io/Fantasy-Map-Generator-old).\r
\r
Check out [Dev board](https://github.com/users/Azgaar/projects/3/views/1?sumFields=&hideItemsCount=true) to see what is planned.\r
\r
# Current version\r
\r
Current version of the Fantasy Map Generator is the latest \`master\` branch. You can download it here: https://github.com/Azgaar/Fantasy-Map-Generator/archive/refs/heads/master.zip. Also see [the wiki](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Q&A#can-i-use-the-generator-offline).\r
\r
**[1.161.0](https://github.com/Azgaar/Fantasy-Map-Generator/releases/tag/v1.161.0) - 2026-12-03**:\r
\r
- Heightmap Editor: Move tool\r
- Transform Tool: ability to change map size\r
- River generator: depression fill performance improvement\r
- Generator: faster routes, icebergs and culture placement on big maps\r
- Burgs: towns keep their distance from each other, not only from capitals\r
- Precipitation: no wet stripe along the map edge\r
- Routes: roads prefer lowlands to low hills; fewer split routes\r
- Religions: every cult and organized religion spreads beyond its center\r
- Cultures: rare cultures stay rare when many are generated; kept cultures keep their origins on regeneration\r
- Rebels: rise anywhere along the border, not at its north-western end\r
- Generator: much faster lake placement on big maps\r
- Coastline: correct distance to the coast for all land cells\r
- Precipitation: the wettest cells no longer turn dry at high precipitation\r
- Routes: named after burgs along the way, not only at the ends\r
- Population: regeneration sizes burgs the same way as a new map\r
- Generator: faster rivers, lakes and provinces on big maps; faster adding and moving of burgs\r
- Burgs: an icebound island gets a port if it would have none\r
- Markers: the same seed gives the same markers within a session\r
- States: recalculation keeps the provinces of locked states; regenerated capitals stay apart\r
- Provinces: ratio 0 makes no provinces\r
- Religions: organized religions grow from the folk religion of kin cultures\r
- Cultures: an added culture does not repeat one already on the map\r
- Cultures: culture names generation fix\r
- Burgs: towns settle along rivers and coasts\r
\r
**[1.160.0](https://github.com/Azgaar/Fantasy-Map-Generator/releases/tag/v1.160.0) - 2026-11-30**:\r
\r
- Names: built of meaning, such as Blackwater or Raven's Rest\r
- Names: 37 new namesbases with cultures of their own\r
- Namesbases Overview: all namesbases and cultures that use them\r
- Editors: see what a name means and how other namesbases render it\r
- Namesbase Editor: edit names, lexicon, patterns and sound rules, with live examples\r
- Namesbase Editor: JSON download and upload; older TXT still loads\r
\r
**[1.159.0](https://github.com/Azgaar/Fantasy-Map-Generator/releases/tag/v1.159.0) - 2026-11-23**:\r
\r
- Battle Simulator: animated battles on the map's ground, fought by battalions led by generals\r
- Battle Simulator: tactics, field works, sieges, landings, weather, day and night\r
- Battle Simulator: orders to battalions or a whole side, before and during the battle\r
- Battle Simulator: export a battle as GIF, animated SVG or battle report\r
- Chronicle: the map's history of wars, battles, alliances and vassalages, replaces Relations history\r
- Chronicle: rewatch battles\r
- Military units: attack, defense, speed, range and morale parameters\r
- Military units editor: sortable table with optional columns\r
- Goods Editor: deposit distribution function UX improvement\r
- Goods Editor: control deposit by min/max population\r
- Goods Editor: control deposit clustering\r
\r
**[1.158.0](https://github.com/Azgaar/Fantasy-Map-Generator/releases/tag/v1.158.0) - 2026-11-12**:\r
\r
- Autosafe slots\r
- Style: zoom size option for labels, markers and burg icons\r
- Economy: tariffs and embargoes follow the burg's state\r
- Economy: optional deposit yield multiplier\r
- Economy: download the economy overview as CSV\r
- Military: recalculate forces of a single state\r
- Military: unit changes update troops without regenerating regiments\r
- Limitation Picker: sort items alphabetically\r
\r
**[1.157.0](https://github.com/Azgaar/Fantasy-Map-Generator/releases/tag/v1.157.0) - 2026-11-09**:\r
\r
- Development: technology level of every cell\r
- Zones and markers driven by the economy\r
- Economy: prices follow demand and supply\r
- Economy: most developed burgs trade first\r
- Economy: prosperity of burgs, provinces and states\r
- Economy: state budgets, corruption and stability\r
- Economy: state and province overview\r
- Economy: army strength depends on upkeep\r
- Goods: your goods carry over to new maps\r
- Trade: traffic sublayer\r
- Military: regiments moved to frontlines\r
- Rivers: tributaries bend gently into the downstream flow\r
- River style groups: regular, frozen, dry, lava and custom\r
- Emblems: Armoria pictures in older maps become COAs where possible\r
- The tour button on the map is removed: start the tour from the update window or the About tab\r
- Update window: the latest releases info; F1 opens it again\r
- Image Converter: fit, zoom and move the image before converting it\r
- Measurers, regiment controls and editing handles keep their size on zoom\r
- Heightmap: contours are spaced in round height units\r
- Heightmap: elevation labels\r
- Trade animation follows edited and custom routes\r
- Hovering a cut value shows its text in the tooltip\r
- Editors: cut too long column names\r
- Options: the interface size slider no longer jumps while dragged\r
- Military units: the limit picker stays on screen with long lists\r
\r
# Releases\r
\r
**[1.156.0](https://github.com/Azgaar/Fantasy-Map-Generator/releases/tag/v1.156.0) - 2026-10-25**:\r
\r
- Migration: folders are reworked\r
- Migration: libraries are loaded from NPM\r
- Migration: jQuery is no longer used\r
- Loading draws the map from its data; the stored SVG is read only to update older maps\r
- Legend boxes are saved as map data\r
\r
**[1.155.0](https://github.com/Azgaar/Fantasy-Map-Generator/releases/tag/v1.155.0) - 2026-10-23**:\r
\r
- Interface translation: 29 languages besides English\r
- The Google Translate widget removed\r
- Map context menu\r
- Options: Advanced options dialog\r
- Advanced options: configurable map lattice\r
- Trade tariffs and embargoes\r
- View-only mode for saved maps\r
- Free-text tags for states and other entities\r
- CSV upload for most entities\r
- Color picker rework\r
- Regenerate provinces for selected states\r
- Heightmap Risk mode: map restoration algorithm rework\r
- Rivers: lock a river to keep it through regeneration\r
- Submap and Transform fixes,\r
- Save to machine creates a new file each time\r
- Population layer: Shading land by population density by _[inviktos](https://github.com/inviktos)_\r
- Altitude legend: heightmap colors by _[Avengium](https://github.com/Avengium)_\r
- Rulers style: line and dash colors and a toggle to hide the measured values by _[Avengium](https://github.com/Avengium)_\r
- Confirmations: Enter to confirm; Shift+Click on the button to act immediately without the confirmation dialog\r
- Labels style: underlined parameter in label style editor\r
- Cells layer: optionally render cell indexes with their own style (color, halo, font, size, shift, clip), and show cell/grid IDs in map tooltip\r
- Travel Builder: directional arrow markers on journey paths and per-segment notes editable in Notes Editor\r
- Paint editor: lock elements from being painted over\r
- Military forces: hide/show individual regiments and toggle to show regiment names below units\r
- Population layer: adjustable 3D bar height multiplier\r
- Journey arrows and per-segment notes\r
- Enter or Shift+Click to delete\r
- Underlined labels\r
- Cell id display\r
\r
**[1.154.0](https://github.com/Azgaar/Fantasy-Map-Generator/releases/tag/v1.154.0) - 2026-10-05**:\r
\r
- Azgaar Assistant can read map data and propose changes when your own AI key is provided\r
- Icons: unified icon picker and uploader for goods, markers, regiments, burgs and emblems\r
- Style: the Style tab is reworked\r
- Atlas preset reworked\r
- Relief: any icon can be a relief icon\r
- Relief: new relief icons pack\r
- Biome editor: editable relief icon pools\r
- Emblems: live updates on edit in Armoria\r
- Saving: choose the map file destination by _[spencerpruitt](https://github.com/spencerpruitt)_\r
- States Editor: merged states can be kept as provinces by _[barrulus](https://github.com/barrulus)_\r
- Diplomacy Overview: set relations on map click by _[WebHead89](https://github.com/WebHead89)_\r
\r
**[1.153.0](https://github.com/Azgaar/Fantasy-Map-Generator/releases/tag/v1.153.0) - 2026-09-16**:\r
\r
- Omnibar: global map search, press Space to open [1.153.0]\r
- Style presets: Ink, Cinderwood and Frostbite [1.153.0]\r
- Heightmap: hachures alongside contour lines [1.153.0]\r
- Ocean: coastal waves and coastal bands [1.153.0]\r
- Lakes: shore ripples [1.153.0]\r
- Labels: font weight, font style and text transform settings [1.153.0]\r
- Burg icons: Illustrated set; port icons pick a symbol [1.153.0]\r
- Performance: a preset on the Options tab and a settings dialog [1.153.0]\r
- Geographical Features Overview [1.153.0]\r
- Coastline Editor: customizable per feature [1.153.0]\r
- Wrap Tool: reshape cells with a brush [1.153.0]\r
- Dialogs: titlebar button to restore the default position, columns and sorting [1.153.0]\r
- Coastlines: local roughness instead of global [1.153.0]\r
- Heightmap Editor: "Show drainage" overlay [1.153.0]\r
- Features: generated names for islands and oceans; lake subtype and rendering group are independent\r
- Relief icons: Illustrated set; new Cinzel, Iceberg and Snowburst One fonts\r
- Overview tables: cascading sorting keeps earlier column sorts as tie-breakers\r
- Production: manufacturing chains use available stock before budgeting workers for missing ingredients\r
- Burg icons and anchors: restore missing style groups so edited sizes survive saving and loading\r
- Diplomacy: regenerating relations no longer fails when a state has been removed\r
- Legends: empty legends no longer redraw as an "undefined" row\r
- Fog of war: the cover spans the full map, including areas outside the viewport\r
- Memory: closing editors releases their listeners, detached elements and retained map references\r
\r
**[1.152.1](https://github.com/Azgaar/Fantasy-Map-Generator/releases/tag/v1.152.1) - 2026-09-11**:\r
\r
- Legend boxes for States, Cultures, Religions, Biomes and Zones can be shown at the same time by _[esullivan9](https://github.com/esullivan9)_\r
- Diplomacy: click states on the map to select relation targets\r
- States and Provinces: state creation and province recolouring refresh\r
- Goods editor: Show all respects the tag filter across pages\r
\r
**[1.152.0](https://github.com/Azgaar/Fantasy-Map-Generator/archive/refs/tags/v1.152.0.zip)**:\r
\r
- Options full rework [1.152.0]\r
- Map name and era moved to the Set Lore dialog [1.152.0]\r
- Notes rework: notes as entities param [1.152.0]\r
- Preserve dialog positions between sessions [1.152.0]\r
- Ability to override a burg's treasury [1.152.0]\r
- Goods: moved to viewport renderer [1.152.0]\r
- Burg icons: moved to viewport renderer [1.152.0]\r
- Markers and markets: moved to viewport renderer [1.152.0]\r
- Rivers and Routes: moved to viewport renderer [1.152.0]\r
- Heightmap: option to render contour lines [1.152.0]\r
- Notes Editor: TinyMCE replaced with Quill 2 by _[barrulus](https://github.com/barrulus)_ [1.152.0]\r
- Help assistant: ask questions about FMG by _[barrulus](https://github.com/barrulus)_ [1.151.2]\r
- Annex states and provinces by clicking on the map by _[barrulus](https://github.com/barrulus)_ [1.151.2]\r
- Option to redraw labels, icons and relief only after a zoom by _[barrulus](https://github.com/barrulus)_ [1.151.2]\r
- Brushes stamp by distance travelled by _[barrulus](https://github.com/barrulus)_ [1.151.1]\r
\r
**[1.150.0](https://github.com/Azgaar/Fantasy-Map-Generator/archive/refs/tags/v1.150.0.zip) - 2026-09-05**:\r
\r
- Journey Editor and new Journeys layer [1.150.0]\r
- Styles migration from DOM to global store by _[barrulus](https://github.com/barrulus)_ [1.150.0]\r
- Desktop App fixes [1.150.0]\r
\r
**[1.149.0](https://github.com/Azgaar/Fantasy-Map-Generator/archive/refs/tags/v1.149.0.zip) - 2026-08-27**:\r
\r
- Desktop App support [1.149.0]\r
- SVG export fixes by _[barrulus](https://github.com/barrulus)_ [1.149.0]\r
- URL params to open specific layers or preset by _[AlistairHeus](https://github.com/AlistairHeus)_ [1.149.0]\r
- Generation Pipeline by _[StempunkDev](https://github.com/StempunkDev)_ [1.149.0]\r
- Emblems rendering optimization [1.148.0]\r
- Dialogs state preserved between sessions [1.148.0]\r
- Paint Area dialogs rework [1.147.0]\r
- Coastline Editor: manually moved vertices are preserved [1.146.0]\r
- Layers: unified registry, layer state saved with the map [1.144.0]\r
- Configurable table columns in the overview editors by _[barrulus](https://github.com/barrulus)_ [1.143.0]\r
- Relief icons: improved performance [1.142.0]\r
- Burg Editor: zoom and pan in the preview by _[barrulus](https://github.com/barrulus)_ [1.141.0]\r
\r
**[1.140](https://github.com/Azgaar/Fantasy-Map-Generator/archive/refs/tags/v1.140.zip) - 2026-06-12**:\r
\r
- Label update [1.140.0]\r
- Overview editors: pagination for large datasets by _[barrulus](https://github.com/barrulus)_ [1.139.12]\r
- Reload prompt when the Generator is updated mid-session by _[barrulus](https://github.com/barrulus)_ [1.139.10]\r
- Party location marker with travel range rings by _[msuyar](https://github.com/msuyar)_ [1.139.7]\r
- Markers Overview: filter by state, culture and type by _[msuyar](https://github.com/msuyar)_ [1.139.4]\r
- Measurers Editor [1.138.0]\r
- Economy charts [1.125.0]\r
\r
**[1.124](https://github.com/Azgaar/Fantasy-Map-Generator/archive/refs/tags/v1.124.zip) - 2026-06-17**:\r
\r
- Economy [1.124.0]\r
\r
**[1.123](https://github.com/Azgaar/Fantasy-Map-Generator/archive/refs/tags/v1.123.zip) - 2026-06-12**:\r
\r
- Eroded Terrain and Satellite Texture [1.123.0]\r
- Adding UI Tour feature by _[JoeMcMahon87](https://github.com/JoeMcMahon87)_ [1.122.0]\r
- Province merging in the Provinces Editor [1.122.9]\r
- Elevation profile improvement [1.119.0]\r
\r
**[1.119](https://github.com/Azgaar/Fantasy-Map-Generator/archive/refs/tags/v1.119.zip) - 2026-04-27**:\r
\r
- Jagged coastlines [1.118.0]\r
- Minimap [1.117.0]\r
- Heightmap “Fill” brush [1.116.0]\r
- Undo functionality to some Editors [1.116.0]\r
- Lakes layer: toggle and reorder lakes independently [1.114.6]\r
- Ice Layer Data Model by _[StempunkDev](https://github.com/StempunkDev)_\r
- Dropbox authentication fix\r
- Refactor: modules migrations by _[SheepFromHeaven](https://github.com/SheepFromHeaven)_\r
\r
**[1.110](https://github.com/Azgaar/Fantasy-Map-Generator/archive/refs/tags/v1.110.zip) - 2026-01-22**:\r
\r
- Overview dialogs search\r
- Codebase migration to Vite by _[SheepFromHeaven](https://github.com/SheepFromHeaven)_\r
\r
From now on the tool CANNOT be run without the build step and uses Typescript for some files.\r
\r
**[1.109](https://github.com/Azgaar/Fantasy-Map-Generator/archive/refs/tags/v1.109.zip) - 2026-01-09**:\r
\r
- Burg Groups configuration and related logic [1.109.0]\r
- Significantly reduce amount of ocean ice generated [1.108.3]\r
- Ability to set custom image as Marker or Regiment icon (started by _[Issac411](https://github.com/Issac411)_) [1.107.00]\r
- Submap and Transform tools rework [1.106.00]\r
- AI Assistant Bot [1.105.00]\r
- Layers rendering major refactoring [1.104.00]\r
- Cell info: Geozone by _[Avengium](https://github.com/Avengium)_ [1.103.00]\r
- Grid overlay: new types by _[Avengium](https://github.com/Avengium)_ [1.102.00]\r
- Style: ability to set letter spacing by _[oriolowsky](https://github.com/oriolowsky)_ [1.101.00]\r
- Zones refactoring and data collection [1.100.00]\r
- AI text generation for notes [1.99.06]\r
- \`slider-input\` web component [1.99.05]\r
- New style preset - Dark Seas by _[deuzeksmckinna](https://github.com/deuzeksmckinna)_ [1.99.03]\r
\r
**[1.99](https://github.com/Azgaar/Fantasy-Map-Generator/archive/refs/tags/v1.99.zip) - 2024-08-15**:\r
\r
- New routes generation algorithm [1.99.00]\r
- Routes overview tool [1.99.00]\r
- Configurable longitude [1.98.01]\r
- Auto-apply changes checkbox for World Configurator [1.98.00]\r
- Renamed windrose element [1.98.00]\r
- Village map preview [1.97.00]\r
- Ocean heightmap rendering [1.96.00]\r
- Scale bar styling [1.96.00]\r
- Vignette layer [1.95.00]\r
- Fit loaded maps to the current canvas size [1.94.00]\r
- Ability to define custom heightmap color scheme [1.93.12]\r
- Random encounter markers - integration with [Deorum](https://deorum.vercel.app) [1.93.04]\r
- Auto-load of the last saved map is back to optional [1.93.00]\r
- Save files compression (file extension is changed to \`.gz\`) by _[yldrefruz](https://github.com/yldrefruz)_ [1.93.00]\r
  <br>-> Rolled back in [1.93.02] due to the time the compression takes on big maps and limited browser support\r
- State Labels placement 'raycasting' algorithm [1.92.00]\r
- Emblems data model change and positioning fixes [1.91.00]\r
- Texture format change from base64 to url [1.90.02]\r
\r
**[1.9](https://github.com/Azgaar/Fantasy-Map-Generator/archive/refs/tags/v1.9.zip) - 2023-08-06**:\r
\r
- North and South Poles temperature can be set independently by _[StempunkDev](https://github.com/StempunkDev)_\r
- More than 70 new heraldic charges by _[Blipz](https://github.com/Blipz)_\r
- Multi-color heraldic charges support by _[Blipz](https://github.com/Blipz)_\r
- New 3D scene options and improvements by _[yldrefruz](https://github.com/yldrefruz)_\r
- Type selection for marker placement by _[elad-haviv](https://github.com/elad-haviv)_\r
- Autosave [1.89.29]\r
- Google translation support\r
- Religions can be edited and redrawn like cultures\r
- Lock states, provinces, cultures, and religions from regeneration by _[Minivera](https://github.com/Minivera)_ [1.89.00]\r
- Heightmap brushes: linear edit option [1.88.00]\r
- Simplify style on 'optimizeSpeed' rendering [1.87.15]\r
- Levantine names base and culture changes [1.87.14]\r
- Data charts screen [1.87.00]\r
- Hierarchy tree UX improvement [1.86.06]\r
- Multi-parental cultures and religions hierarchy trees [1.86.00]\r
- Load from cloud: change format and order in dropdown [1.85.00]\r
- Adjective generation rules improvement [1.84.12]\r
- Heightmap selection screen [1.84.0]\r
- Dialogs optimization for mobile [1.84.0]\r
- New heightmap template - Fractious [1.83.0]\r
- Template Editor - mask and invert steps [1.83.0]\r
- Cultures editor - load script dynamically [1.82.2]\r
- States editor - load script dynamically [1.82.0]\r
- PWA Installation [1.81.1]\r
- 14 new fonts [1.81.0]\r
- Caching [1.81.0]\r
\r
**[1.8](https://github.com/Azgaar/Fantasy-Map-Generator/archive/refs/tags/v1.8.zip) - 2022-04-26**:\r
\r
- Submap tool by _Goteguru_ [1.732]\r
- Resample tool by _Goteguru_ [1.732]\r
- Pre-defined heightmaps [1.732]\r
- Advanced notes editor [1.731]\r
- Zones editor: filter by type by _Avengium_ and _Azgaar_ [1.73]\r
- Color picker: new hatches by _Avengium_ and _evolvedexperiment_ [1.73]\r
- New style preset: Atlas by _LordGnome_ [1.722]\r
- New style preset: Cyberpunk by _Terraria Eyeball with Salt in it_ [1.721]\r
- Disallow local usage without server [1.721]\r
- Burg temperature graph by _Kerravitarr_ [1.72]\r
- 4 new textures [1.71]\r
- Province capture logic rework [1.71]\r
- Button to release all provinces [1.71]\r
- Limit military units by biome, state, culture and religion [1.71]\r
\r
**[1.7](https://github.com/Azgaar/Fantasy-Map-Generator/archive/refs/tags/v1.7.zip) - 2021-10-06**:\r
\r
- New marker types\r
- New markers editor\r
- Markers overview screen\r
- Markers regeneration menu\r
- Burg editor update\r
- Theme color option\r
- Add font dialog\r
- Save to Dropbox via SDK\r
\r
**[1.66](https://github.com/Azgaar/Fantasy-Map-Generator/archive/fe330ede3a27a2792766e7b53b0f5b72a8211b74.zip) - 2021-09-01**:\r
\r
- Save and load .map files to Dropbox\r
- Ability to add control points on river edit\r
- New heightmap template: Taklamakan\r
- Option to not scale labels on zoom\r
\r
**[1.65](https://github.com/Azgaar/Fantasy-Map-Generator/archive/ad1a8cf17edc89ffce45e7e8ff654520140edfb8.zip) - 2021-07-28**:\r
\r
- Refactoring river rendering\r
- River data is now stored in object, not svg\r
- Keep river course on edit\r
- Ability to add river selecting its cells\r
\r
**[1.64](https://github.com/Azgaar/Fantasy-Map-Generator/archive/6405b442a545fb47ca343772cf8bf1159781eb3d.zip) - 2021-07-10**:\r
\r
- 3d labels in 3d view\r
- Refactoring states rendering\r
- State halo styling\r
- New styles: Light and Watercolor\r
\r
**[1.63](https://github.com/Azgaar/Fantasy-Map-Generator/archive/05700cc338b43d575cdfa03dc368722918c7e89f.zip) - 2021-07-1**:\r
\r
- Ability to style label shadow\r
- Save map as tiles\r
\r
**[1.62](https://github.com/Azgaar/Fantasy-Map-Generator/archive/820cb22463b454882877f26a3b8a2a05eaac1aa5.zip) - 2021-06-09**:\r
\r
- Rivers generation refactoring\r
- Lake handling for river generation change\r
- Creating lakes in deep depression areas\r
- Options to control lakes generation in Heightmap Edit\r
\r
**[1.61](https://github.com/Azgaar/Fantasy-Map-Generator/archive/354830d4ec054122e262a13c0c8b5db59f0bffd7.zip) - 2021-03-06**:\r
\r
- Ability to lock burgs from regeneration\r
- Polyline ruler\r
- Route ruler\r
- New ocean pattern: Kiwiroo\r
\r
**[1.6](https://github.com/Azgaar/Fantasy-Map-Generator/archive/v1.6.zip) - 2021-03-02**:\r
\r
- River overview and River editor rework\r
- River generation code refactoring\r
- Rivers flux calculation\r
- Lake editor rework\r
- Lake type defined dynamically based on river system\r
- Lake flux, inlets and outlet tracked properly\r
- Lake evaporation calculated using simplified Penman formula: evaporation depends on surface, temperature and elevation\r
- Lake outlet rendered with starting width depending on flux\r
- Lake name generation\r
\r
**[1.5](https://github.com/Azgaar/Fantasy-Map-Generator/archive/v1.5.zip) - 2021-02-23**:\r
\r
- State, province and burg Emblems generation\r
- Emblem editor integrated with Armoria\r
- Burg editor screen update\r
- Speak name functionality\r
\r
**[1.4](https://github.com/Azgaar/Fantasy-Map-Generator/archive/v1.4.zip) - 2020-06-21**:\r
\r
- Battle simulation\r
- Ice layer and ice editor\r
- Route Elevation profile\r
- Image Converter enhancement\r
- Name generator improvement\r
- Fogging style change\r
- Improved integration with MFCG\r
- New lake style: Dry lake\r
- Bug fixes\r
\r
**[1.3](https://github.com/Azgaar/Fantasy-Map-Generator/archive/v1.3.zip) - 2020-04-01**:\r
\r
- Military Forces generation\r
- Military Forces Overview\r
- Military Units Editor\r
- Regiments Editor\r
- Bug fixes\r
\r
**[1.2](https://github.com/Azgaar/Fantasy-Map-Generator/archive/v1.2.zip) - 2019-10-23**:\r
\r
- 3d scene\r
- Globe view\r
- Save as JPEG\r
- Physical layer preset\r
- Diplomacy Editor enhancements\r
- Rivers Overview\r
- Bug fixes\r
\r
**[1.1](https://github.com/Azgaar/Fantasy-Map-Generator/archive/v1.1.zip) - 2019-09-28**:\r
\r
- Color picker enhancement\r
- Religions Editor enhancement\r
- Map loading from URL\r
- Map quick save and quick load\r
- Data export in geojson format\r
- Error handling\r
- Religions tree\r
- Provinces, states and burgs graphs\r
- Culture presets\r
- Lake Editor\r
- Coastline Editor\r
- New Lake groups (types)\r
\r
**[1.0](https://github.com/Azgaar/Fantasy-Map-Generator/archive/v1.0.zip) - 2019-08-31**:\r
\r
- Provinces and Provinces Editor\r
- Religions Layer and Religions Editor\r
- Full state names (state types)\r
- Multi-lined labels\r
- State relations (diplomacy)\r
- Custom layers (zones)\r
- Places of interest (auto-added markers)\r
- New color picker and hatching fill\r
- Legend boxes\r
- World Configurator presets\r
- Improved state labels placement\r
- Relief icons sets\r
- Fogging\r
- Custom layer presets\r
- Custom biomes\r
- State, province and burg COAs\r
\r
**[0.9b](https://github.com/Azgaar/Fantasy-Map-Generator/archive/v0.9b.zip) - 2019-06-09**:\r
\r
- Relief icons by Arzak Rubin\r
- Ability to re-generate Burgs\r
- Ability to re-generate States\r
\r
**[0.8b](https://github.com/Azgaar/Fantasy-Map-Generator/archive/v0.8b.zip) - 2019-04-21**:\r
\r
- 0.7a changes moved to production\r
- Bug fixes\r
- UI improvement\r
\r
**[0.7a](https://github.com/Azgaar/Fantasy-Map-Generator-alpha/archive/v0.7-alpha.zip) - 2019-04-14**:\r
\r
- World size and climate configuration\r
- Biomes layer and biomes editor\r
- Temperature and precipitation layers\r
- Reworked population model (now depends on biome)\r
- New states and cultures spread algorithm\r
- 15 new cultures\r
- Texture layer and ability to link a custom texture\r
- Seed history (to open previously generated maps)\r
- Optimization (faster generation and smoother edit experience)\r
- UI and usability changes\r
- Reworked hotkeys\r
\r
**[0.61b](https://github.com/Azgaar/Fantasy-Map-Generator/archive/707913f630a79a37e6f2a0c86cf311e929055bdb.zip) - 2018-11-18**:\r
\r
- New Relief Icons editor\r
- Updated Relief Icons\r
- UI controls for Relief icons density and size\r
- 2 new cultures\r
- Remove selected element on "Delete" key press\r
- Changed cultures editor behavior\r
- Bug fixes\r
\r
**[0.60b](https://github.com/Azgaar/Fantasy-Map-Generator/archive/v0.60-beta.zip) - 2018-09-23**:\r
\r
- Map Markers\r
- Legend Editor (text notes)\r
- Curved Labels\r
- User-friendly overlay size display (e.g. "50 mi", not just "10")\r
- Bug fixes\r
\r
**[0.59b](https://github.com/Azgaar/Fantasy-Map-Generator/archive/v0.59-beta.zip) - 2018-08-28**:\r
\r
- Random seed support\r
- New heightmap templates\r
- Integration with Medieval Fantasy City Generator\r
- Relocate Burg option\r
- Dialogs style changes, optional transparency\r
- Ability to toggle Label groups separately\r
- Bug fixes\r
\r
**[0.58b](https://github.com/Azgaar/Fantasy-Map-Generator/archive/v0.58-beta.zip) - 2018-07-28**:\r
\r
- Cultures editor\r
- Namesbase editor\r
- Reworked lakes\r
- Options preservation\r
- New filters\r
- Non-island maps (wip)\r
- Bug fixes\r
\r
**[0.57b](https://github.com/Azgaar/Fantasy-Map-Generator/archive/v0.57-beta.zip) - 2018-06-17**:\r
\r
- Unified burg editor\r
- Relief icons editor\r
- New Options\r
- Bug fixes\r
\r
**[0.56b](https://github.com/Azgaar/Fantasy-Map-Generator/archive/v0.56-beta.zip) - 2018-05-06**:\r
\r
- Performance improvement\r
- Route editor\r
- Countries and River editors fixes\r
- Map saving and loading fixes\r
- New loading screen\r
\r
**[0.55b](https://github.com/Azgaar/Fantasy-Map-Generator/archive/v0.55-beta.zip) - 2018-03-30**:\r
\r
- Demo version is moved to azgaar.github.io\r
- Default map resolution is set to full-screen\r
- 'About' tab in Options with project description and links\r
- 'Share' buttons in 'About' tab\r
- 'The version is obsolete' message to display on gist version\r
\r
**[0.54b](http://bl.ocks.org/Azgaar/b845ce22ea68090d43a4ecfb914f51bd/70ab7efaa966b91670d218cc3659c865ff900bbc) - 2018-03-30**:\r
\r
- Countries editor\r
- Burgs editor\r
- Scale editor\r
- Scale bar (depends on set scales, auto-rounded and auto-sized)\r
- Overlays: hex grid, square grid, wind rose\r
- Change population calculation logic\r
- Remember editors position\r
- River rendering method is simplified, now it works much faster\r
\r
**[0.53b](http://bl.ocks.org/Azgaar/b845ce22ea68090d43a4ecfb914f51bd/f217163cee6b662eddc20b7bab75296587008723) - 2018-03-07**:\r
\r
- 'Graph size' option is usable now\r
- 'Add River' button (click to auto-add a new River)\r
- 'Paint Brushes' window is re-worked, Undo-Redo buttons added\r
- 'Perspective view' for Heightmap (looks weak, should I try real 3D?)\r
- Heightmap Templates improvement\r
- River Editor improvement\r
- 'Print Map' button\r
- Active zooming (resclale labels on zooming)\r
- Options randomization\r
- New modal windows\r
- Web-safe fonts added to default fonts list\r
- Save/load buttons are moved to option footer\r
\r
**[0.52b](http://bl.ocks.org/Azgaar/b845ce22ea68090d43a4ecfb914f51bd/187961af7c4373567cbb726436281a2bf12393dd) - 2018-02-26**:\r
\r
- Image to Heightmap Converter\r
- Roll back to Heightmap option\r
- Rescale Dialog for Heightmap customization (draft)\r
- Edges connection bug fix (can still rarely occur)\r
- Version control for updates and save/load function\r
- Save/load function support for Firefox (direct Chrome dependency is removed)\r
- Downloaded .png resolution is increased from 960x540 to 1920x1080\r
\r
**[0.51b](http://bl.ocks.org/Azgaar/b845ce22ea68090d43a4ecfb914f51bd/77a6076e5a7c6788bc66b5b8f8d0e664a888b782) - 2018-02-10** ([offline version](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Working-offline) is [here](https://yadi.sk/d/utFHCBE33SJCzF)) - Style Editor update:\r
\r
- Stroke-width, stroke-dasharray, stroke-linecap for routes/borders\r
- Size for burgs/labels\r
- Color for cultures\r
- Color scheme for heightmap\r
- SVG filters\r
\r
**[0.50b](http://bl.ocks.org/Azgaar/b845ce22ea68090d43a4ecfb914f51bd/9ceb5b2d3adc820b02831bdb3e35b3231650e0aa) - 2018-02-06**:\r
\r
- Heightmap templates\r
- Template Editor\r
- New CSS filters\r
- UI improvements\r
- Polygonal rivers\r
- River Editor\r
\r
**[0.49b](http://bl.ocks.org/Azgaar/b845ce22ea68090d43a4ecfb914f51bd/be7a5f7647421256b302444b264ca618cc4c8b00) - 2018-01-10**:\r
\r
- Ocean layers selection\r
\r
**[0.43b](http://bl.ocks.org/Azgaar/b845ce22ea68090d43a4ecfb914f51bd/be7a5f7647421256b302444b264ca618cc4c8b00) - 2018-01-03**:\r
\r
- Save map\r
- Load map\r
- Graph size option\r
\r
**[0.1b](https://bl.ocks.org/Azgaar/b845ce22ea68090d43a4ecfb914f51bd/581c7172035ed41f0bcf2403943e6a1852683c6d) - 2017-03-20**:\r
\r
- First published version\r
`;export{e as default};