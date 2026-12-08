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
- `sw.js` is a stub that unregisters itself: upstream's offline service worker would cache an old generator
  version under `/azgaar/` across our deploys.
- `manifest.webmanifest` removed (not a separate installable app here).
- No source changes.

## API Tavern Tool uses (from the parent window, same origin)
- `iframe.contentWindow.FMG` – upstream's console surface (`src/app/fmg.ts`). `FMG.mapHistory.length > 0` = a map is on screen.
- Save: `await FMG.Services.Save.prepareMapData()` → the `.map` text.
- Load: `await FMG.Services.Load.uploadMap(blob)`; done when the window fires `map:generated`.
- New map: `FMG.regenerateMap(reason)`. Preview: `FMG.Services.ExportMap.getMapURL("png", { fullMap: true })`.
- Generator settings: `localStorage["fmg-locks"]` (values pinned in the options panel) and
  `localStorage["fmg-options"].map.style.preset`; a reload of the iframe generates a map with them.

Same origin means Azgaar shares `localStorage` with Tavern Tool (keys `fmg-*`, `version`, …). Its
"Reset/cleanup data" action calls `localStorage.clear()`, which also clears Tavern Tool's local keys (auth lives
in IndexedDB and survives). `AzgaarMap.tsx` sets `localStorage.version` to `AZGAAR_VERSION` so the upstream
release-notes window does not cover the embedded map – bump that constant on every update.

After an update, check that these names still exist (`src/services/index.ts`, `src/services/io/save.ts`,
`src/services/io/load.ts`, `src/model/options/pins.ts`) and run the Azgaar test in `src/lib/azgaarStore.ts`'s
README section.
