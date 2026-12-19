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

## Campaign automation policy (18 December 2026)

Design decision, rollout in progress: automate every supported rule that can be
resolved from known information. Each campaign defaults to maximum automation.
The DM can choose all on, all off, or individual areas: roll benefits and rerolls, damage and targeting,
conditions, reactions, monster actions, item effects, rest recovery, spell slot spending, class self-healing,
temporary HP grants and Concentration saves on damage.
All off includes future areas unless the DM opts back in. Movement and visibility
are planned, not selectable yet.

With **Class self-healing** off, Second Wind, Wholeness of Body and Lay on
Hands on yourself spend only the use or points. Uncanny Metabolism still
restores spent Focus Points and marks its use. Roll any healing dice at the
table and record the result through Hit Points. Potions and rests have their
own switches.

With **Temporary HP grants** off, Tireless and Adrenaline Rush spend a use
without changing temporary HP. Roll Tireless yourself. Choose whether to keep
or replace existing temporary HP, never add the amounts together. Adrenaline
Rush still grants its Dash. Potions follow **Item effects** instead.

With **Concentration saves on damage** off, roll at the table using the DC
and modifiers in the Hit Points dialog. Choose success or failure before
applying damage. This records the HP change and whether the spell continues
together, without creating an app roll. **Roll benefits and rerolls** controls
Eldritch Mind separately.

Under **Rest & play**, turn off **Rest recovery** to replace group updates
with a temporary DM checklist. On a sheet, select the effects to apply;
none are checked by default. This does not grant permission to start rests.

Turn off **Spell slot spending** on a campaign to confirm the sheet spell, exact slot and any change
to Concentration before paying. This is separate from Rest recovery. The player
enters their own d4 for an eligible Boon of Spell Recall cast in this mode.

Store this policy in campaign settings, not on characters or devices. Existing
campaigns need no migration. Consult the current policy before applying effects;
do not replay past actions when settings change. Keep a manual path, player
choices, DM rulings, permissions and rule validation independent of these switches.
Every new automatic effect must use the shared policy. See RULESETS.md for actual
coverage; a setting does not imply that every effect is implemented yet.

## Stack
Vite + React + TypeScript, Firebase (Google sign-in, Firestore, Hosting – Spark plan).

```bash
npm install
npm run dev          # local
npm run build && firebase deploy --only hosting,firestore:rules,auth
```

Firestore layout and security rules: `src/lib/types.ts`, `firestore.rules`.

## Starting equipment and Weapon Mastery
New characters receive the SRD starting equipment of their class and background as real inventory items (equipped
armor, shield and weapons; coins in the purse): SRD 5.2.1 packages A/B(/C) with their inner choices, or SRD 5.1
(a)/(b)/(c) lines plus the Acolyte's equipment or the starting-wealth alternative. 2024 Barbarians, Fighters,
Paladins, Rangers and Rogues choose Weapon Mastery kinds in the builder and level-up; attacks show the mastery
property (Graze, Cleave and Topple numbers automated) and a Long Rest can swap kinds. Details, sources and what stays
manual: [RULESETS.md](RULESETS.md#starting-equipment-builder). Code: `src/rules/startingEquipment.ts`,
`src/rules/weaponMastery.ts`; tests: `tests/starting-equipment.test.ts`, `tests/weapon-mastery.test.ts`,
`scripts/equipment-mastery-e2e.mjs`.

## World maps (Azgaar)
Azgaar's Fantasy Map Generator (MIT) runs self-hosted from `public/azgaar/` (a static Vite build of upstream, pinned
version and update steps in `public/azgaar/TAVERN_TOOL.md`; `vite build` copies `public/` as-is to `dist/`, and
Firebase Hosting serves the real files before the SPA rewrite). `/world` (`src/pages/WorldMap.tsx`,
`src/components/AzgaarMap.tsx`) embeds `/azgaar/index.html` full screen as a same-origin iframe.

- **Own controls instead of Azgaar's tab menu**: five sections in the order a DM works – *Erstellen* (preset, seed,
  map size, "Neu generieren"), *Ebenen* (grouped layer toggles, views Spielerkarte / DM-Karte / Physisch), *Bearbeiten*
  (Azgaar's editors grouped by subject), *Stil* (style presets, details collapsed), *Kampagne* (save, load, "Für Spieler
  sichtbar", export). Desktop: docked, collapsible side panel; phone: bottom sheet behind a tab row. Rare options are
  behind "Erweitert". What each control does to the generator: `src/lib/azgaarControl.ts` (through
  `iframe.contentWindow.FMG` and by pressing Azgaar's own hidden menu buttons, so every editor stays upstream's).
- **Patches to the vendored build** are few and documented: `AZGAAR-PATCHES.md`. Upstream bundles are not edited;
  one line in `public/azgaar/index.html` loads `public/azgaar/tavern/` (hides the menu, outside links and the help
  bubble when embedded, keeps dialogs inside the viewport). `node scripts/azgaar-apply-patches.mjs` re-applies and
  verifies everything after an upstream update.
- **Save** (`src/lib/azgaarStore.ts`): Azgaar's `.map` text → gzip (`CompressionStream`) → Firestore `Bytes`
  chunks of ≤ 900 KB in `…/maps/{mapId}/chunks/{i}`, written first; then the meta doc `…/maps/{mapId}`
  `{ kind: "azgaar", name, seed, options, chunkCount, sizeBytes, rev, previewDataUrl (≈320 px JPEG), createdAt, createdBy, visibleToPlayers }`.
  Targets: `campaigns/{cid}/maps` or `users/{uid}/maps` ("Meine Karten"). No Firebase Storage needed (Spark plan).
- **Load**: chunks are read in order, checked against the meta `rev`, gunzipped and passed to Azgaar's own loader.
  `/world?campaign=<id>&map=<id>` loads that map automatically.
- **Visibility**: players create campaign maps hidden (`visibleToPlayers: false`) and only list maps the DM marked
  "Für Spieler sichtbar" plus their own; the DM may overwrite maps. Overwriting chunks is DM-only (`firestore.rules`).
- **Presets** ("Vorlagen"): built-in ones in `src/lib/azgaarPresets.ts`; own ones = Azgaar's pinned generator settings
  plus the style preset, stored in `campaigns/{cid}/presets` (DM writes) or `users/{uid}/presets`. Applying one sets
  `FMG.Pins` and regenerates in place.
- **Export**: PNG, SVG and Azgaar's own `.map` file download; more formats and `.map` import behind "Erweitert".
- **Test**: `scripts/azgaar-e2e.mjs` (emulators only; its header lists the two commands to start first).

## Content and legal
- This work includes material from the System Reference Documents 5.1 and 5.2 ("SRD 5.1" / "SRD 5.2") by Wizards of the Coast LLC, available at https://dnd.wizards.com/resources/systems-reference-document. Both are licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode. Interface summaries and data formatting are adaptations.
- Only SRD content is shipped with this app. Users may import their own content packs (e.g. homebrew JSON); these are stored privately in the user's own Firestore documents and are never bundled or hosted publicly.
- The rules tab filters bundled and privately imported entries by edition and links to the official SRD for additional reference. No non-SRD book text is bundled.
- For **Circle of Spores**, see [the private TCE import requirements](RULESETS.md#circle-of-spores-private-import). An account or book purchase is not an export or permission to upload its contents here.
- World maps: [Azgaar's Fantasy Map Generator](https://github.com/Azgaar/Fantasy-Map-Generator) (MIT License, © Max Haniyeu (Azgaar)), self-hosted under `public/azgaar/` with its license.
- Tavern Tool is not affiliated with, endorsed or sponsored by Wizards of the Coast or D&D Beyond. "Dungeons & Dragons" and "D&D Beyond" are trademarks of their owners.

### Source and licence catalogue (reviewed 2026-12-12)

| Source | Use in Tavern Tool | Grant and limits |
| --- | --- | --- |
| Wizards of the Coast, [SRD 5.1 and 5.2.1](https://www.dndbeyond.com/srd) | Official, selectable by rules edition. 2014: 401 indexed pages, 431 catalog entries, 317 monster stat blocks. 2024: 360 indexed pages, 430 entries, 330 stat blocks. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): redistribute and adapt the released SRD material with credit, source, licence and change notices. Not a grant for the rest of the books or branding. |
| Earlier SRD 5.2 | Existing 2024 character data and summaries; see [rules coverage](RULESETS.md). | Same grant. Do not equate older data with a verified 5.2.1 transcription. Original legacy extraction digests are not known. |
| Other official books, including Tasha’s | Not shipped. Private imports require rights to use the content here, not just possession. | [Digital content terms §1.4](https://www.dndbeyond.com/en/terms-conditions) are not redistribution permission. The [publisher’s SRD and DMsGuild comparison](https://www.dndbeyond.com/srd) describes separate publishing routes; marketplace publication would not authorize distribution in this app. No general sourcebook integration grant was identified. Separate publisher clearance required. |
| Kobold Press, [Black Flag Reference Document 1.0](https://koboldpress.com/wp-content/uploads/2025/07/Black-Flag-Creative-Commons-FAQ-v2-2.pdf) | Third-party candidate, not installed. | CC BY 4.0 for the designated reference material, not the whole product line. Review compatibility and preserve its own notices before opt-in use. |
| EN Publishing, [A5ESRD](https://a5esrd.com/how-to-use-creative-commons) | Third-party candidate, not installed. | CC BY 4.0 reference material only. Separate progression and rules need their own mapping and attribution before opt-in use. |

**Regeln → Regeln** links chapters and searches the selected edition and language of the SRD locally, loading page data only after typing.
In English, the search covers PDF pages 3–403 and 5–364 respectively, excluding front matter.
In German, the corresponding indexes contain 448 and 408 pages. Snippets use normalized text,
not reconstructed tables. PDF columns, line breaks, hyphenation and page boundaries can affect matches; use the linked
page for context. Search does not imply character-sheet automation. **Gegenstände** uses the inventory’s
[edition-specific catalogues and provenance](src/data/items/sources.json), including the exact extraction scope.
[Source metadata](src/data/officialSrd/sources.json) contains the publisher credits, versions, dates, PDF hashes,
licence and activation policy. The search snapshots are regenerated and audited together with the monster data below.

This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC,
available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0
International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.
Search indexes, items and stat blocks are normalized adaptations, not MIT code.

### Official monster compendium

**Regeln → Monster** is public, with no sign-in or writes. It loads only the selected edition’s snapshot, separately from
character/campaign rules and imported homebrew. Search matches names or classifications in the selected language. Each entry links to its
publisher page. The scope is **317** separate stat blocks from the 2014 SRD 5.1 monster section and **330** from the 2024
SRD 5.2.1 monster section, not all official books, equipment, prose-only variants, or stat blocks elsewhere in the PDF.
The stat-block text in both languages is extracted and reformatted: the PDF is the authority for layout, glyphs, and context.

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
the same audit digest (which binds the monster and page-search dataset digests) before writing any tracked snapshots. Then run
`node --test tests/official-srd.test.mjs`, `npm run build`, and the Playwright smoke with a local preview on port 4189:
`node scripts/official-srd-e2e.mjs`. Commit and publish through the normal reviewed release path only.

## License
Code: MIT (see `LICENSE`).

## Portraits and avatars
Character portraits and profile pictures never leave Firebase (no Cloud Storage, no third-party image host):
the browser center-crops the picture, scales it to 512 px (avatar 256 px) and encodes WebP (JPEG fallback),
then stores it as Firestore `Bytes` chunks of < 900 KB (normally one) – `src/lib/images.ts`, `src/lib/chunks.ts`:
- `users/{uid}/characters/{charId}/portrait/{0..3}` `{ i, rev, type, data }`, plus `portraitRev` on the character
  (and on its campaign party ref). Readable by the owner and members of the character's campaign while the
  owner is in it; written by the owner only.
- `users/{uid}/avatar/{0..3}` plus `users/{uid}/profile/main.avatarRev`; owner only. Without one, the Google
  photo or the initial is shown.

## Konto löschen (self-service account deletion)
Profil › "Konto löschen" (`src/pages/AccountDelete.tsx`, `src/lib/accountDeletion.ts`) runs entirely in the
client (Spark plan, no Cloud Functions). It needs the typed word `LÖSCHEN`, a fresh sign-in (password or Google)
and, for every campaign the user leads, an explicit choice: **delete** it (maps + chunks, locked rolls, roll log,
join requests, DM notes, shared state, presets, invite card) or **hand it over** to a member, who becomes DM
(rule: the DM may change only `ownerId`, to a current member). Then it deletes:
- every document under `users/{uid}` (characters with history and portraits, solo rolls, content packs, maps,
  presets, avatar, profile);
- in campaigns they play in: their party refs, membership, join requests, maps they added, and – after
  leaving – their locked rolls and roll-log entries;
- as (former) DM: their change-history entries and coin-log authorship in the party's sheets;
- their feedback reports and screenshot chunks;
- finally the Firebase Auth user. Party inventory and the hidden DM purse are anonymised by the campaign's DM
  client the next time the DM opens the campaign.

`users/{uid}/profile/main.deletingAt` is set first; only while it is set do the rules let the owner delete their
otherwise append-only records (rolls, history, feedback). Each step lists what is still there, so an
interrupted run continues when started again.

Verification: `npm run test:rules` (includes `tests/account-rules.test.mjs`: owner-only deletions, nobody else's
data, nothing left that mentions the uid) and the emulator browser test `scripts/account-e2e.mjs` (390 / 1440 px,
setup in its header).

## Language and German reference data

Use **DE / EN** in the top bar. The first visit follows the browser's preferred supported
language; the device remembers the guest choice and each signed-in account separately.
The switch changes display labels, not names, notes, maps, private imports or saved rule
identifiers. On the sheet, active notices and previous session rolls switch languages
without repeating a roll, rest or cast. The totals and dice stay the same. Raw validation and service
errors retain their original wording. The embedded world editor takes the language at startup;
reopen it after saving to apply a new language to its built-in dialogs without losing work.
The product name is **Tavern Tool** in both languages.

The German search indexes, monsters, spell descriptions and item text come from the official
German SRD PDFs linked in [the German source registry](src/data/officialSrd/de/sources.json).
We normalize layout, map identifiers to the English engine, extract sections and adapt summaries.
Page numbers refer to the selected language's own PDF. The original German attribution notices are:

> Dieses Werk enthält Material aus dem Systemreferenzdokument 5.1 („SRD 5.1”) von Wizards of the Coast LLC, das unter https://dnd.wizards.com/de/resources/systems-reference-document verfügbar ist. Das SRD 5.1 ist lizenziert gemäß der Lizenz Creative Commons Namensnennung 4.0 International, die unter https://creativecommons.org/licenses/by/4.0/legalcode.de verfügbar ist.

> Dieses Werk enthält Material aus dem Systemreferenzdokument 5.2.1 („SRD 5.2.1“) von Wizards of the Coast LLC, verfügbar unter https://www.dndbeyond.com/srd. Das SRD 5.2.1 ist lizenziert gemäß Creative Commons Namensnennung 4.0 International Public License (verfügbar unter https://creativecommons.org/licenses/by/4.0/legalcode.de).

The scheduled source check above also downloads the two pinned German PDFs to temporary storage,
checks publisher links and hashes, and runs all four German extractors in comparison mode. The check
stops on drift; it does not accept a replacement PDF or publish automatically. To reproduce offline,
put each PDF under `<cache>/<version>/<original-filename>`, then run
`python scripts/extract-de-pages.py --cache <cache>` and the corresponding `monsters`, `spells`
and `items` scripts. Use `--write` only after reviewing source changes, mapping and attribution.
The same check verifies the [revised English spell display corrections](src/data/englishSpellCorrections.json)
against the pinned page text. Only a reviewed snapshot application regenerates them. This step requires Node
with the same TypeScript support as the unit tests. Run `npm run check:locales` before shipping. See [Contributing](CONTRIBUTING.md) for UI changes.

## Requests for the shared item catalog

From the rules catalog or inventory picker, choose **Gegenstand anfragen**. Sign in, enter the item
name and optionally a source and your own note. The request uses the selected edition. No automatic
publication, inventory edits, diagnostic context or screenshots. Only the author and feedback admin
can read it. Follow the receipt link or filter **Mein Feedback** by **Gegenstandsanfrage**.

The existing private poll routes these reports to the same reviewer. Check for duplicates and verify
the original source and open license independently before adding, crediting, testing and releasing an
entry. Record a decision in the admin inbox or use `node ops/pull-feedback.mjs --mark ID STATUS OUTCOME`.
Use `erledigt added` only after release, `erledigt available` for existing entries, or `abgelehnt`
with `license`, `source` or `scope`. Reopen with `in_arbeit` without an outcome. The player sees
the reason and instructions for private custom items when a request is declined.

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
without elevation. It runs headlessly on AC and battery power. It does not start Autark or poll while the PC is off; pending data is picked
up when the PC/app returns. Register only once; remove with
`Unregister-ScheduledTask -TaskName 'Tavern Tool private feedback poll' -Confirm:$false`.
This registration is deliberately separate from deployment and is not run by the build.

Verification: `npm run build`, `npm run test:rules`, `node --test tests/feedback-poll.test.mjs`.
UI smoke with Vite on port4181: `node scripts/feedback-smoke.mjs`. It stubs a synthetic user,
blocks external requests, never submits live data, and checks 390/1440 layouts and redaction.

### Solo spell cards

If a spell on a standalone sheet is missing from the catalog, use **Set up**
beside the name. Choose Cantrip or a level from 1 to 9, then indicate whether
it requires Concentration. Until then, handle the spell manually. Its name
alone is not enough to decide which slot to charge. The card does not provide
a spell description or automate damage.

The level and Concentration flag are part of the character, not a private
vault. If you share that sheet later, readers can see its data. Campaigns
ignore these cards and follow their permitted content instead.
