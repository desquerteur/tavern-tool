# Patches to the vendored Azgaar's Fantasy Map Generator

`public/azgaar/` is a static build of [Azgaar's Fantasy Map Generator](https://github.com/Azgaar/Fantasy-Map-Generator)
(MIT License – `public/azgaar/LICENSE` stays in place, credit is shown in the map panel, the footer and on
"Über / Lizenzen"). How the build is made and which version is pinned: `public/azgaar/TAVERN_TOOL.md`.

Tavern Tool embeds the generator full screen on `/world` and replaces its tab menu with its own panel
(`src/components/AzgaarMap.tsx`): **Erstellen → Ebenen → Bearbeiten → Stil → Kampagne**. Upstream's built,
hashed bundles are **not edited**. Everything Tavern Tool changes is listed here and re-applied by one script:

```powershell
node scripts/azgaar-apply-patches.mjs     # idempotent; run after replacing public/azgaar with a new build
```

## Patch list

| # | File | Change | Why |
|---|---|---|---|
| 1 | `public/azgaar/index.html` | One line before `</head>`, marked `<!-- tavern-tool -->`: loads `./tavern/tavern.css` and `./tavern/tavern-bridge.js` (`defer`). | Entry point for everything below. The only edit to an upstream file. |
| 2 | `public/azgaar/tavern/tavern-bridge.js` (added) | Runs only with a same-origin parent window (embedded in Tavern Tool). Adds `html.tt-embedded`. | Opened directly, `/azgaar/index.html` behaves exactly as upstream. |
| 2a | same | Replaces `Storage.prototype.clear` for `localStorage`: removes every key except `tavern.*` and `firebase:*`. | Upstream's "Reset options" / "Cleanup data" call `localStorage.clear()`; the generator shares Tavern Tool's origin. |
| 2b | same | Capture-phase click filter: links leave the page only to the same origin or `github.com/Azgaar/…`. | No Patreon / Discord / shop links inside Tavern Tool; source, licence and wiki stay reachable. |
| 2c | same | `MutationObserver` on `#dialogs`: every `.dialog-window` is moved back inside the viewport (8 px margin) when it opens, is dragged or the window resizes. | Upstream centres dialogs on the SVG and lets them be dragged off screen; the map area is smaller here. |
| 2d | same | `window.TavernBridge.showPane(tab, title)` / `hidePane()`: shows one tab of the original menu (`#options`) as a floating pane with a title bar (`#ttPaneHead`). Uses upstream's own `#optionsTrigger`, `#<tab>Tab`, `#optionsHide` buttons. | The style editor and the heightmap tools live in menu tabs, not in dialogs. |
| 2e | same | Polls `FMG.options.app.mode`: in `heightmap` mode the Tools tab (heightmap menu) is shown as pane, and hidden again when the mode ends. | Heightmap editing needs its tool menu. |
| 2f | same | Events to the parent window (`tavern:azgaar`, detail `{ type: "layers" \| "mode" \| "style" \| "pane" }`), from `FMG.Layers.subscribe` and the poll above. | The panel shows live layer / style state, also after Azgaar's keyboard shortcuts. |
| 3 | `public/azgaar/tavern/tavern.css` (added) | All rules are scoped to `html.tt-embedded`. Hides `#optionsContainer` (unless `html.tt-pane`), its tab row, `#sticked` and drag handle; hides `#assistantBubble`, outside links (`a[href^="http"]` except `github.com/Azgaar/`), `mailto:` links, Dropbox controls, `#styleSaverCA`, `#optionsReset`. | The original menu is replaced; no outside links or cloud accounts. |
| 3a | same | Overrides upstream's theme variables (`--header`, `--bg-dialogs`, `--bg-light`, `--dark-solid` …) with `!important`. | Dialogs follow `style.md`: parchment panels, ink text, red title bars. |
| 3b | same | `.dialog-window` max-width = viewport; `.dialog-content` max-height = viewport − 110 px, scrolls inside. | Dialogs never exceed the map area. |
| 3c | same | `@media (max-width: 700px)`: dialogs and the pane are docked to the top edge, full width, content max-height 44 vh (pane 52 vh), larger title-bar buttons. | Phone: no dragging tiny windows; the map and Tavern Tool's tab row stay reachable. |
| 4 | `public/azgaar/sw.js` | Stub that unregisters itself (see `TAVERN_TOOL.md`). | Upstream's offline service worker would pin an old generator under `/azgaar/`. |
| 5 | `public/azgaar/manifest.webmanifest` | Removed. | Not a separate installable app here. |

Not patched, set from the parent page before the iframe boots (`prepareStorage` in `AzgaarMap.tsx`):
`localStorage.version` (release notes count as seen), and in `localStorage["fmg-options"]`:
`app.language = "de"`, `app.ui.assistant = "hide"`, `app.autosave.remind = false`.

Also from the parent page, after a map is loaded (`loadMapText` in `src/lib/azgaarStore.ts`): the `#fog > rect` mask
is set to the loaded map's size. Upstream's loader leaves it at the size of the map shown before, so a larger loaded
map would not be dimmed completely when an editor highlights a state or province.

## What the panel uses from upstream (check after an update)

`src/lib/azgaarControl.ts` holds every id. The patch script verifies the `btn:` ids against the new build;
`scripts/azgaar-e2e.mjs` verifies buttons, layer ids and the API at runtime.

- `FMG.Layers.has / isOn / toggle / set / subscribe` – layer toggles and layer presets.
- `FMG.Pins.all / set / clearAll` + `FMG.regenerateMap({ seed, width, height })` – presets, seed, map size.
- `FMG.Controllers.StylePresetsEditor.change(name)` – style presets; previews from `images/style-presets/<name>.avif`.
- `FMG.Services.Save.prepareMapData / toMachine`, `FMG.Services.Load.uploadMap`, `FMG.Services.ExportMap.exportToPng / exportToSvg / getMapURL`.
- Hidden menu buttons pressed by id (editors, add tools, regenerate tools, dialogs): the `btn:` entries.
- Window event `map:generated`; `FMG.options.map.seed`, `.map.style.preset`, `.map.lore.name`, `.app.mode`.

## Updating the generator

1. Build the new upstream version and replace `public/azgaar/` as described in `public/azgaar/TAVERN_TOOL.md`
   (keep `tavern/`, `TAVERN_TOOL.md`, `LICENSE`, the stub `sw.js`).
2. `node scripts/azgaar-apply-patches.mjs` – re-adds patch 1, checks patches 2–5 and every button id.
3. Bump `AZGAAR_VERSION` in `src/components/AzgaarMap.tsx` and the table in `TAVERN_TOOL.md`.
4. Run the end-to-end test (`scripts/azgaar-e2e.mjs`, header explains how).
