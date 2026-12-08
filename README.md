# Tavern Tool

A free, open-source companion for 5th-edition tabletop roleplaying games: character builder and sheet, dice roller, initiative tracker, campaigns with invite links, random world maps and dungeon/battle maps, and a rules reference.

**Live:** https://dnd-tavern-tool.web.app

## Stack
Vite + React + TypeScript, Firebase (Google sign-in, Firestore, Hosting – Spark plan).

```bash
npm install
npm run dev          # local
npm run build && firebase deploy --only hosting,firestore:rules,auth
```

Firestore layout and security rules: `src/lib/types.ts`, `firestore.rules`.

## World maps (Azgaar)
Azgaar's Fantasy Map Generator runs self-hosted from `public/azgaar/` (a static Vite build of upstream, pinned
version and update steps in `public/azgaar/TAVERN_TOOL.md`; `vite build` copies `public/` as-is to `dist/`, and
Firebase Hosting serves the real files before the SPA rewrite). `src/components/AzgaarMap.tsx` embeds
`/azgaar/index.html` as a same-origin iframe and drives it through `iframe.contentWindow.FMG`.

- **Save** (`src/lib/azgaarStore.ts`): Azgaar's `.map` text → gzip (`CompressionStream`) → Firestore `Bytes`
  chunks of ≤ 900 KB in `…/maps/{mapId}/chunks/{i}`, written first; then the meta doc `…/maps/{mapId}`
  `{ kind: "azgaar", name, seed, options, chunkCount, sizeBytes, rev, previewDataUrl (≈320 px JPEG), createdAt, createdBy, visibleToPlayers }`.
  Targets: `campaigns/{cid}/maps` or `users/{uid}/maps` ("Meine Karten"). No Firebase Storage needed (Spark plan).
- **Load**: chunks are read in order, checked against the meta `rev`, gunzipped and passed to Azgaar's own loader.
  `<AzgaarMap campaignId mapId />` loads that map automatically.
- **Visibility**: players create campaign maps hidden (`visibleToPlayers: false`); the DM sees a "Für Spieler sichtbar"
  checkbox and may overwrite maps. Overwriting chunks is DM-only (`firestore.rules`).
- **Presets** ("Vorlagen"): Azgaar's pinned generator settings (`localStorage["fmg-locks"]`) plus the style preset,
  stored in `campaigns/{cid}/presets` (DM writes) or `users/{uid}/presets`; applying one reloads the generator,
  which generates a new map with them.

## Content and legal
- This work includes material from the System Reference Document 5.2 ("SRD 5.2") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.
- Only SRD content is shipped with this app. Users may import their own content packs (e.g. homebrew JSON); these are stored privately in the user's own Firestore documents and are never bundled or hosted publicly.
- The rules tab links to / embeds the external site https://5e.tools; no data from it is copied into this repository.
- World maps: [Azgaar's Fantasy Map Generator](https://github.com/Azgaar/Fantasy-Map-Generator) (MIT License, © Max Haniyeu (Azgaar)), self-hosted under `public/azgaar/` with its license.
- Tavern Tool is not affiliated with, endorsed or sponsored by Wizards of the Coast or D&D Beyond. "Dungeons & Dragons" and "D&D Beyond" are trademarks of their owners.

## License
Code: MIT (see `LICENSE`).
