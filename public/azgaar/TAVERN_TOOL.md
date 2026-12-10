# Azgaar's Fantasy Map Generator – vendored build

This folder is a static build of [Azgaar's Fantasy Map Generator](https://github.com/Azgaar/Fantasy-Map-Generator)
(MIT License, see `LICENSE` here – keep it). Tavern Tool serves it from its own domain at `/azgaar/index.html` and
embeds it as a same-origin iframe (`src/components/AzgaarMap.tsx`).

| | |
|---|---|
| Upstream version | 1.161.0 |
| Upstream commit | `2f7c7742e2bb2058bb58a3535bc195c5acc32412` (master, 2026-12-04) |
| Vendored | 2026-12-08 |
| Size | ~33 MB, ~500 files (largest file < 1 MB) |

## Why a build and not the sources
Since 2025 upstream is a Vite + TypeScript app (`src/`, `npm run build`); the repository root no longer runs
from static files. We vendor the built output only.

## How it was built (and how to update)
```powershell
git clone --depth 1 https://github.com/Azgaar/Fantasy-Map-Generator.git fmg   # or: --branch <tag>
cd fmg
$env:ELECTRON_SKIP_BINARY_DOWNLOAD = 1
npm ci --ignore-scripts
npx vite build --mode electron    # base "./" (works under /azgaar/), strips Google Analytics and the PWA manifest link
# output: dist-electron/renderer
```
Then replace this folder's content with `dist-electron/renderer/*`, copy upstream `LICENSE`, delete
`manifest.webmanifest`, put back the stub `sw.js` (below) and this file, and update the table above.
"electron" mode only changes the build (relative base, no analytics); `isElectron()` is a runtime check of
`window.electron`, so the web behaviour is unchanged.

## Local changes
All changes are listed in `AZGAAR-PATCHES.md` (repo root) and re-applied / verified by
`node scripts/azgaar-apply-patches.mjs`. In short:
- `index.html`: one added line before `</head>` that loads `tavern/tavern.css` and `tavern/tavern-bridge.js`.
- `tavern/` (added): only active when the generator runs inside Tavern Tool (same-origin parent window).
- `sw.js` is a stub that unregisters itself: upstream's offline service worker would cache an old generator
  version under `/azgaar/` across our deploys.
- `manifest.webmanifest` removed (not a separate installable app here).
- Upstream's built bundles are untouched.

## API Tavern Tool uses (from the parent window, same origin)
- `iframe.contentWindow.FMG` – upstream's console surface (`src/app/fmg.ts`). `FMG.mapHistory.length > 0` = a map is on screen.
- Save: `await FMG.Services.Save.prepareMapData()` → the `.map` text; `Save.toMachine()` = file download.
- Load: `await FMG.Services.Load.uploadMap(blob)`; done when the window fires `map:generated`.
- New map: `FMG.Pins.clearAll()` / `FMG.Pins.set(key, value)` (pinned generator settings, `localStorage["fmg-locks"]`),
  then `FMG.regenerateMap({ seed, width, height })`; done on `map:generated`.
- Layers: `FMG.Layers.has / isOn / toggle / set(ids) / subscribe(fn)`.
- Style presets: `await FMG.Controllers.StylePresetsEditor.change(name)`; current one in `FMG.options.map.style.preset`.
- Export / preview: `FMG.Services.ExportMap.exportToPng() / exportToSvg() / getMapURL("png", { fullMap: true })`.
- Editors and tools: Tavern Tool presses upstream's own (hidden) menu buttons by id – list in `src/lib/azgaarControl.ts`.
- `FMG.Controllers` and `FMG.Services` are lazy proxies: every call returns a promise.

Same origin means Azgaar shares `localStorage` with Tavern Tool (keys `fmg-*`, `preset`, `version`, …). Its
"Reset/cleanup data" actions call `localStorage.clear()`; embedded, `tavern-bridge.js` narrows that to Azgaar's own
keys (`tavern.*` and `firebase:*` survive; auth lives in IndexedDB anyway). `AzgaarMap.tsx` sets
`localStorage.version` to `AZGAAR_VERSION` so the upstream release-notes window does not cover the embedded map –
bump that constant on every update – and writes `app.language = "de"`, `app.ui.assistant = "hide"` and
`app.autosave.remind = false` into `localStorage["fmg-options"]` before the iframe boots.

After an update run `node scripts/azgaar-apply-patches.mjs` (checks ids and names in the new build) and the
end-to-end test `scripts/azgaar-e2e.mjs`.
