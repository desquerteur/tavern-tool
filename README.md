# Tavern Tool

A free, open-source companion for 5th-edition tabletop roleplaying games: character builder and sheet, dice roller, initiative tracker, campaigns with invite links, random world maps and dungeon/battle maps, and a rules reference.

**Live:** https://dnd-tavern-tool.web.app

## Built with and for the community
Tavern Tool is community-shaped and maintainer-led. Players and DMs bring ideas,
report bugs and may contribute improvements; the maintainers prioritize and build
with the community around real play needs. Requests inform the roadmap, but not
every idea is guaranteed to be implemented.

Use the app's **Feedback** button (beside the profile on desktop, inside the menu
on mobile) as the main way to request features or report bugs. Reports and optional
redacted screenshots stay private to their author and the admin. See
[CONTRIBUTING.md](CONTRIBUTING.md) for code, documentation and testing contributions.

Maintainers retain copyright in their own work and stewardship of the project and
its branding. Contributors retain copyright in their contributions. The existing
MIT license and the rights it grants remain unchanged; no copyright assignment is
required. Third-party and SRD licenses and attribution continue to apply.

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
- This work includes material from the System Reference Documents 5.1 and 5.2 ("SRD 5.1" / "SRD 5.2") by Wizards of the Coast LLC, available at https://dnd.wizards.com/resources/systems-reference-document. Both are licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode. Interface summaries and data formatting are adaptations.
- Only SRD content is shipped with this app. Users may import their own content packs (e.g. homebrew JSON); these are stored privately in the user's own Firestore documents and are never bundled or hosted publicly.
- The rules tab filters bundled and privately imported entries by edition and links to the official SRD for additional reference. No non-SRD book text is bundled.
- World maps: [Azgaar's Fantasy Map Generator](https://github.com/Azgaar/Fantasy-Map-Generator) (MIT License, © Max Haniyeu (Azgaar)), self-hosted under `public/azgaar/` with its license.
- Tavern Tool is not affiliated with, endorsed or sponsored by Wizards of the Coast or D&D Beyond. "Dungeons & Dragons" and "D&D Beyond" are trademarks of their owners.

## License
Code: MIT (see `LICENSE`).

## Private in-app feedback
Desktop entry is next to the profile; mobile entry is in the menu only. Reports are private
Firestore documents (`feedback/{id}`), readable by their author and the allowlisted admin.
Only the flattened, redacted/cropped WebP is uploaded, in Firestore Bytes chunks; no Storage,
public issues, or original screenshot upload. Dictation uses the browser Web Speech API (`de-AT`).
Browser support and microphone permission are required. Context drops credential query keys
and URL fragments; common credential-like errors are redacted. Review screenshots before sending.

Local polling uses `node ops/poll-feedback.mjs` with the existing Firebase CLI owner login and
the running local Autark app. Tokens are read in-process, never printed. Each report creates a
private agent task with stable `clientId: tavern-feedback-<id>`; only successful durable handoff
is acknowledged. Failures retry next poll. Screenshots and acknowledgement state live in ignored
`ops/feedback/` (private data; never commit). `pull-feedback.mjs --new-json` is non-destructive;
`--ack <id> [...]` records successful delivery; `--mark <id> <status>` triages Firestore status.

After review, from the final production checkout, run `ops/register-feedback-poll.ps1` to
register **Tavern Tool private feedback poll** every 10 minutes under the current Windows user,
without elevation. It does not start Autark or poll while the PC is off; pending data is picked
up when the PC/app returns. Register only once; remove with
`Unregister-ScheduledTask -TaskName 'Tavern Tool private feedback poll' -Confirm:$false`.
This registration is deliberately separate from deployment and is not run by the build.

Verification: `npm run build`, `npm run test:rules`, `node --test tests/feedback-poll.test.mjs`.
UI smoke with Vite on port4181: `node scripts/feedback-smoke.mjs`. It stubs a synthetic user,
blocks external requests, never submits live data, and checks 390/1440 layouts and redaction.
