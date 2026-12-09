# Tavern Tool

A free, open-source companion for 5th-edition tabletop roleplaying games: character builder and sheet, dice roller, initiative tracker, campaigns with invite links, random world maps and dungeon/battle maps, and a rules reference.

**Live:** https://dnd-tavern-tool.web.app

## Built with and for the community
Tavern Tool is built with and for its community. Players and DMs bring ideas,
report bugs and may contribute improvements. Community feedback shapes development
around real play needs. Requests inform the roadmap, but not
every idea is guaranteed to be implemented.

Use the app's **Feedback** button (beside the profile on desktop, inside the menu
on mobile) as the main way to request features or report bugs. Reports and optional
redacted screenshots stay private to their author and the admin. See
[CONTRIBUTING.md](CONTRIBUTING.md) for code, documentation and testing contributions.

The existing MIT license remains unchanged. Third-party and SRD licenses and
attribution continue to apply.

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
- For **Circle of Spores**, see [the private TCE import requirements](RULESETS.md#circle-of-spores-private-import). An account or book purchase is not an export or permission to upload its contents here.
- World maps: [Azgaar's Fantasy Map Generator](https://github.com/Azgaar/Fantasy-Map-Generator) (MIT License, © Max Haniyeu (Azgaar)), self-hosted under `public/azgaar/` with its license.
- Tavern Tool is not affiliated with, endorsed or sponsored by Wizards of the Coast or D&D Beyond. "Dungeons & Dragons" and "D&D Beyond" are trademarks of their owners.

### Official monster compendium

**Regeln → Monster** is public, with no sign-in or writes. It loads only the selected edition’s snapshot, separately from
character/campaign rules and imported homebrew. Search matches English names or classifications. Each entry links to its
publisher page. The scope is **317** separate stat blocks from the 2014 SRD 5.1 monster section and **330** from the 2024
SRD 5.2.1 monster section, not all official books, equipment, prose-only variants, or stat blocks elsewhere in the PDF.
The English stat-block text is extracted and reformatted: the PDF is the authority for layout, glyphs, and context.

The [source registry](src/data/officialSrd/sources.json) includes the exact PDF, version, SHA-256, retrieval date,
license, attribution, and scope. The 5.1 and 5.2.1 attributions are also displayed under **Über / Lizenzen**. The generated
datasets are **CC BY 4.0**, not MIT. Open5e is a comparison source only: the API document identity, ruleset, license,
pagination and row schema are checked, but only text from the hash-pinned publisher PDFs is published.
The [audit](src/data/officialSrd/audit.json) records data digests and name/core-value differences. For example, the
Open5e entries for variant swarms and the 2024 Giant Fly do not imply standalone stat blocks in these monster sections.

**Scheduled refresh (review gate, no unattended release):** Autark routine `sch_0ax4tnr9` runs on lexivers every Tuesday
at 08:20 Europe/Berlin, starting 15 December 2026, against the intended release branch. It uses Python 3.13 with PyMuPDF
2.2 (ops-only, not an app dependency) to run
`python scripts/refresh-official-srd.py`. Do not track a separate copy of the PDFs; the check downloads them, confirms the
publisher's current release index and the exact PDF bytes, queries Open5e, and compares regenerated snapshots and the audit
to the checkout. The scheduled check is read-only. Any nonzero exit, including a new edition, changed PDF checksum, source mismatch
or comparison drift, triggers maintainer review. The routine never writes, commits or publishes unreviewed content; assets
stay in place until the reviewed release path below. The check does not rely on GitHub Actions or a write-capable hosting job.

To review a same-source refresh, run `python scripts/refresh-official-srd.py --output .scratch/srd-review` and compare
the staged files and audit with the live branch; confirm source and textual changes against the PDFs. For a publisher revision,
review scope, license, attribution, page layout and exact new PDF digest before changing the registry and re-running staging.
Apply approved bytes without a manual copy using
`python scripts/refresh-official-srd.py --apply-reviewed <sha256-of-reviewed-audit.json>`. It regenerates and verifies
the same audit digest (which binds both dataset digests) before writing any tracked snapshots. Then run
`node --test tests/official-srd.test.mjs`, `npm run build`, and the Playwright smoke with a local preview on port 4189:
`node scripts/official-srd-e2e.mjs`. Commit and publish through the normal reviewed release path only.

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
