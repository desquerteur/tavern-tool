# Tavern Tool – Style Guide

Single source of truth for the look. Any design change updates this file first. Own name, own icons, own art – never D&D Beyond logos, art or copied assets. The look is *in the spirit of* a dark, clean character-sheet app: charcoal UI, red accent, parchment panels.

## Principles
- The About page presents community participation in the existing card style, with a clear feedback action; license attribution remains separate and visible below it.
- Page modules load on demand. During loading, retain the app navigation and use an accessible muted status; failed page loads offer a reload button rather than a blank screen.
- The private DM inventory uses the standard coin-purse component, clearly labelled "nur DM"; private coin controls never appear in the player view.
- Feedback screenshot tools wrap onto additional rows on small screens; never hide editing or undo controls in a horizontal scrolling toolbar.
- **Mobile first.** Design at 390 px wide, then enhance at `min-width: 900px` (desktop). No horizontal scrolling at any width.
- Touch targets ≥ 44 px (`--tap`). Inputs use 16 px text (prevents iOS zoom).
- German UI, English SRD rule terms (Hit Points, Armor Class, Spell Slots …).
- Every screen is verified with `node scripts/shots.mjs <url> shots` at 390×844 and 1440×900 before deploy (`overflowX` must be 0).

## Colors (CSS variables in `src/index.css`)
| Token | Value | Use |
|---|---|---|
| `--bg` | `#1b1b1f` | page background (charcoal) |
| `--bg-deep` | `#121214` | top bar, tab bar, drawer |
| `--surface` | `#26262c` | dark cards |
| `--surface-2` | `#303038` | raised elements, default buttons |
| `--line` | `#3a3a44` | borders on dark |
| `--text` | `#f2efe9` | main text |
| `--muted` | `#a6a3ab` | secondary text, labels |
| `--accent` | `#c53131` | brand red: primary buttons, active tab underline, top bar border |
| `--accent-hover` | `#d94040` | primary hover |
| `--gold` | `#d6a742` | links, desktop active nav, highlights (nat 20, level badges) |
| `--ok` | `#3f9b62` | healing, success |
| `--parchment` | `#f6f1e7` | light panels: ability boxes, sheet stat boxes |
| `--parchment-line` | `#d9cdb6` | borders on parchment |
| `--ink` | `#2a2522` | text on parchment |

## Typography
- Headings / brand / big numbers: **Roboto Slab** 700–800 (`--font-head`), Google Fonts (OFL).
- Body / UI: **Roboto** 400/500/700 (`--font-body`).
- Sizes: body 16 px; labels 13 px; small caps labels 11–12 px uppercase with `letter-spacing: .6–1px`; h1 `clamp(22px,5vw,32px)`, h2 `clamp(18px,4vw,24px)`.

## Spacing & shape
- Base unit 4 px; common gaps 8 / 12 / 16 / 24 px.
- Radius `--radius` 8 px (controls), `--radius-lg` 12 px (cards).
- Shadow `--shadow: 0 2px 8px rgba(0,0,0,.35)`.
- Content max width 1280 px; padding 12 px phone, 24 px desktop.

## App shell (`src/App.tsx`, `src/App.css`)
- **Phone:** sticky top bar 56 px (`--bg-deep`, 3 px red bottom border) with hamburger, brand, avatar/“Anmelden”. Hamburger opens a left drawer with all sections. Fixed **bottom tab bar** 64 px: Charaktere / Kampagnen / Würfel / Karten / Regeln (icon + label, active = red top line). Content has bottom padding for the tab bar + safe area.
- **Desktop (≥900 px):** dark top nav with uppercase section links, active = gold underline; no tab bar.
- Fixed bottom elements on phone (builder Back/Next, dice FAB) sit **above** the tab bar: `bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom) + 12px)`.
- Dice FAB: 58 px at rest, shrinks to 44 px at 55 % opacity while the page scrolls; pages with the FAB get extra bottom padding (`--tabbar-h + 96px`) so the last item is never covered.

## Login & profile (`src/pages/Login.tsx`, `Profile.tsx`, `Login.css`, `Profile.css`)
- **Entry points:** logged out, the top bar shows a red “Anmelden” link to `/login?next=<current path>` (hidden on /login itself); the drawer foot shows the same as a full-width red button. Logged in, the avatar circle links to `/profile`; the drawer foot shows “Profil” (drawer-link style) above “Abmelden”.
- **Login card:** single centred `.card`, max-width 420 px, 24/20 px padding, heading centred (Roboto Slab). Order like the familiar pattern: white **“Mit Google anmelden”** button (`.google-btn`: white background, #1f1f1f text, official 4-colour G icon, 48 px tall) → divider “ODER” (uppercase 13 px muted, 1 px `--line` rules each side) → segmented control **E-Mail | Telefon** (`.login-methods`: 2-column, 1 px `--line` border, active = `--surface-2` with a 3 px red inset bottom line) → form.
- **Form:** labels stacked above inputs (gap 6 px), full-width red submit 48 px, password field with an inline ghost “Zeigen/Verbergen” toggle on the right. Register mode adds optional “Anzeigename” and “Passwort bestätigen” (min. 8 chars hint, 12 px). Links (“Passwort vergessen?”, “Registrieren/Anmelden” switch) are `button.link-btn` in `--gold`, 44 px tap height.
- **Messages:** `.login-err` red tint (rgba(197,49,49,.14), border #6b2b2b, text #ffb3b3); `.login-info` green tint (rgba(63,155,98,.14), border #2f6b47, text #bfe8cd); `.login-note` gold tint (rgba(214,167,66,.08), border rgba(214,167,66,.35), muted text) – used for the “no SMS reset” notice on phone accounts.
- **Profile:** `.profile-grid` of `.card` sections (auto-fit, min 360 px → 1 column on phone, max page width 960 px): Konto (56 px avatar circle, red fallback with initial; display-name form), Anmeldemethoden (`.method-list` rows on #141417 with icon, label + muted detail, ellipsis on overflow), Wiederherstellung (phone accounts only), Passwort ändern, Abmelden (`.danger`), Konto löschen (see Destructive flows). Avatar upload: see Portraits & avatars.

## Components (global classes in `src/index.css`)
- `button` / `.btn` default (dark), `.primary` (red, uppercase, bold), `.ghost`, `.danger`.
- `.card` dark card; `.panel-light` parchment panel.
- `.grid` responsive card grid (min 260 px); `.stack`, `.row` layout helpers.
- `.tabs` horizontal swipe tabs (no wrapping, snap), active = red underline. On phone the right edge fades out (40 px mask) until the strip is scrolled to its end (`.at-end`); a tapped tab scrolls into view.
- `.chip` pill (conditions, tags); `.empty` empty state; `.page`, `.page-head` (title + actions).

## Screen patterns
- **My Characters:** grid of portrait cards – portrait/initial circle in class color, name (slab), “Level N · Species · Class”, actions View / Edit / Delete.
- **Character sheet** (`src/pages/Sheet.tsx`, classes `sh-*` in `src/pages/Sheet.css`, rule data in `src/pages/sheetData.ts`): phone order = header card (portrait circle in class color with white ring + red halo, slab name, "Species Class Level", gold subclass, flags for Concentration / Inspiration / Exhaustion; button row Kurze Rast · Lange Rast · LEVEL UP · ⋯ menu), optional XP bar (campaign progression xp), 6 parchment ability boxes 3×2 (abbr label, 34 px slab modifier, score in a white oval overlapping the bottom edge; tap rolls), Saving Throws (2 columns, red dot = proficient) + Senses card, collapsible Skills (gold dot = Expertise), HP card full width (tap opens a bottom sheet with HEAL green / DAMAGE red and Temp HP; HP bar green > 50 %, gold > 20 %, else red), then AC (dark CSS shield) / Initiative / Speed / Proficiency, then swipeable tabs Aktionen / Zauber / Inventar / Merkmale & Eigenschaften / Hintergrund / Notizen / Extras. Desktop ≥ 1100 px = abilities spanning the top, then 3 columns: saves+senses+skills | combat stats + Aktionen card | sticky tab card. Slots and limited uses are 22 px square tick boxes (ticked = spent, red with ✓). Spell rows: red CAST/WIRKEN button (greyed when no slot is left), name + C/R/HB badges, meta line, to-hit or DC, damage roll; tapping the name opens a detail sheet with the full SRD text. Rolls and casts show a toast above the tab bar (nat 20 gold glow, nat 1 red, heal green, cast blue). Popups are bottom sheets on phone and centered dialogs from 900 px.
- **Builder:** step bar on top (scrollable on phone, numbered pills: current = red fill, done = gold ✓), Back / Next fixed at the bottom on phone. Choices are cards with a 5 px class-color left stripe, icon circle, slab title, meta line and a blurb; tapping expands facts + red "… wählen". A made choice collapses to a gold-bordered "Gewählt" card with "Ändern". Ability scores: parchment boxes (code red, score 36 px slab, modifier pill); tap a value chip then a box (desktop also drag & drop); dashed gold = drop target. Dice in the roll method are parchment squares, the dropped die struck through in red. Spells: cards with level square, school · casting time, one-line description, Concentration/Ritual tags, red check circle when chosen. Classes `mc-*` (My Characters) and `bld-*` (Builder) live in `src/pages/Character.css`; class colors/icons in `src/data/classMeta.ts`.
- **Builder equipment step** (`src/components/StartingEquipmentChoice.tsx`, `src/components/StartingEquipment.css`, classes `se-*`): one section per source (class, then background) with a slab title and icon; packages are `bld-pack` cards in the `bld-grid` (selected = gold border; gold packages show the amount in the title and their roll button inside). Below the selected package a dark `.card` lists each SRD line: fixed lines as plain 14 px text joined by " · ", (a)/(b)/(c) alternatives as `bld-chip` radio pills (chosen = red fill), "nach Wahl" picks as full-width 44 px selects with a 13 px muted label. An "Ergebnis" card lists what lands in the inventory (✓ = equipped, "(Freitext)" for unmapped lines, coins last) with the resulting Armor Class.
- **Weapon Mastery choice** (`WeaponMasteryChoice`, classes `wm-*`; builder, level-up, sheet Long Rest dialog): `.card bld-options` with "Weapon Mastery n/N" count pill, groups "Simple Weapons" / "Martial Weapons" as small-caps labels, one `bld-chip` per weapon kind "Name · Property" (property 12 px muted); weapons the character carries get a gold outlined "dabei" tag (11 px uppercase) and sort first. Kept kinds in a level-up and blocked kinds are disabled chips. A bullet list under the chips repeats the chosen kinds with a one-line German reminder; the SRD text sits in the chip's title. On the sheet an attack of a chosen kind gets a gold outlined "Mastery: X" pill, gold-bordered small buttons for Graze/Cleave and a 12 px muted reminder line; the Aktionen panel lists the chosen kinds under "Weapon Mastery n/N" with "Fehlende wählen" / "☀ Lange Rast · Waffen tauschen".
- **Locked rolls & editing:** a rolled 4d6 set shows a small 🔒 instead of a reroll button; "Restliche würfeln" only rolls the unrolled sets. Sheet header has a visible "✎ Bearbeiten" button next to Level Up. A pending edit shows a gold-bordered banner "Wartet auf Freigabe durch den DM" (withdraw link). Locked controls (spells/expertise in a campaign) are disabled with a muted one-line hint. The DM view of a player's sheet adds a "DM" card: pending change as old → new rows with Freigeben (primary) / Ablehnen (ghost), roll list (dice squares, total, time, resets), reset buttons (danger), change history (newest first, muted meta line). Appearance and backstory are plain textareas on the builder's last step and paragraphs in the Hintergrund tab.
- **My Campaigns:** banner cards (gradient banner, name, DM, player count, “Ansehen / Einladen”). Campaign page: header banner, DM, player cards (portrait, name, level, class, species), invite link, notes, shared initiative.
- **Dice:** floating round red roll button (FAB, 58 px, `components/DiceFab`) bottom-right opening a dice tray bottom sheet (desktop: 400 px panel on the right). Tray: parchment result card (nat 20 gold, nat 1 red), 4-column die grid d4–d100 with red count badge and “−” strip, modifier stepper, ADV (green) / DIS (red) toggles, full-width ROLL, collapsed free expression, history. The dice page shows the same tray (desktop: history in a second column) and hides the FAB. A page with its own bottom bar lifts the FAB by setting `--fab-lift`.
- **Initiative:** one card per combatant – parchment initiative box, name, AC shield, HP bar (green, gold ≤ 50 %, red ≤ 25 %) with − / amount / + (empty = 1), condition chips; current turn has a red left border. Sticky turn bar (Zurück / Runde N / Nächster) above the tab bar. Add form is a collapsible card.
- **Maps:** `.tabs`, one primary action plus a collapsible “Optionen” card; the battlemap fits its frame by default (− / Anpassen / +).
- **Rules:** labeled ruleset select above scrollable `.tabs`, full-width search and expandable dark cards. Unsupported categories link to the matching official SRD instead of embedding an unfiltered reference.

## Class colors (portrait circles)
Barbarian `#b5452f`, Bard `#ab5aa8`, Cleric `#8e9aa5`, Druid `#6b8f3a`, Fighter `#7a5a3c`, Monk `#4f8fb8`, Paladin `#c9a43a`, Ranger `#3f7a52`, Rogue `#555a64`, Sorcerer `#c2414c`, Warlock `#7a4fb0`, Wizard `#3a62b5`.

## Portraits & avatars (`src/components/PortraitImage.tsx`, `.portrait-img` in `src/index.css`)
- An uploaded picture fills its existing circle (`object-fit: cover`, 50 % radius); without one the circle keeps its class colour with the initial / class icon. Same component on the sheet header, My Characters cards and campaign player cards; the top-bar and profile avatar show the own upload, else the Google photo, else the initial.
- Sheet header (owner only): the portrait circle itself is the upload button (`.sh-portrait-edit`), a 26 px round camera badge (📷, dark fill, gold 1 px border) sits on its bottom-right edge; focus = 2 px gold outline; busy = 60 % opacity. “Porträt entfernen” lives in the ⋯ menu.
- Profile › Konto: “Profilbild hochladen/ändern” button (file input visually hidden) + ghost “Entfernen”, status line below.

## Destructive flows
- **Konto löschen** (Profile, last section): muted explanation + `.danger` “Konto löschen …” opens `.acct-del` (bottom sheet on phone, centred 560 px dialog from 900 px, 3 px red top border). Content: bullet list of what goes; DM campaigns in a red-tinted box (`.danger-box`, border #6b2b2b) with one full-width select per campaign (“Bitte wählen …” / “Kampagne endgültig löschen” / “Leitung an … übergeben”); player campaigns in a plain box; typed confirmation “LÖSCHEN” and the password (or Google) field; live step list (done = green marker, current = gold); Abbrechen | red “Endgültig löschen” (48 px, disabled until every choice, the word and the sign-in are given).
- **Kampagne löschen** (DM, Gruppe tab): `.card.camp-delete` with red border; typing the campaign name enables “Endgültig löschen”.

## World map (Azgaar, `src/components/AzgaarMap.css`, `public/azgaar/tavern/tavern.css`) – 2026-12-10
- Full screen on `/world` (fixed overlay above the app shell, z-index 80). Azgaar's own tab menu is hidden; Tavern Tool shows its controls in **five sections in the order a DM works**: 1 Erstellen · 2 Ebenen · 3 Bearbeiten · 4 Stil · 5 Kampagne. All labels German; rare options sit behind a collapsed "Erweitert" (`details.azg-more`, in Stil: "Details").
- **Top bar** (52 px, `--bg-deep`, 2 px red bottom border): back "‹" (44 px), desktop only "☰" (collapses the side panel), name field (placeholder = generated world name), "Vorlagen" (opens the preset list in Erstellen), DM only: visibility switch (eye icon, `role="switch"`; on = gold border + text "Für Spieler sichtbar", off = muted, eye struck through, "Vor Spielern verborgen"), red primary "Speichern". Below 900 px "Vorlagen" and the switch are 44 px icon buttons without their label.
- **Phone (< 900 px):** the map fills the screen between top bar and a **bottom tab row** (5 equal tabs, 60 px, icon + 11 px label, active = 3 px red top line on `--surface`). A tab opens its section as a **bottom sheet** above the row (`--surface`, 12 px top radius, max 62 % of the map height, own scrolling, sticky title + "✕"); tapping the active tab or "✕" closes it. The sheet closes by itself when the map is needed (generate, load, editor, placing tools).
- **Desktop (≥ 900 px):** one docked side panel on the left (348 px, `--surface`, 1 px `--line` right border): tab strip on top (number in gold Roboto Slab above the label, active = red bottom line), section below, scrolls on its own. "☰" collapses it to 0; the map takes all remaining space.
- **Section building blocks:** group heading = 12 px uppercase gold (`.azg-group h4`); controls ≥ 44 px (`--tap`).
  - Presets (`.azg-preset`, radio list): name bold + 12 px muted hint, 4 px left stripe (`--line`, own presets `--gold` with ★), selected = red border + 14 % red fill.
  - Layer toggles (`.azg-chip`): button with a 10 px dot; on = red dot, red border, `--surface-2`; off = muted outline. Layer views (`.azg-view`, 3 equal buttons Spielerkarte / DM-Karte / Physisch): active = gold border + text.
  - Tool buttons (`.azg-tool`): two per row, left-aligned; each opens Azgaar's own dialog. "+ … setzen" tools show the toast "Tippe auf die Karte, um zu platzieren."
  - Style tiles (`.azg-style`, 3 per row): upstream's preview image 16:10 + label; active = red border with a 3 px inset bottom line.
  - Saved maps (`.azg-map`): 72×46 px preview, name bold, date · "für Spieler sichtbar" muted; current map = red border.
  - Fields (`.azg-field`): label above the control; number fields two per row; primary action (`.azg-go`) full width, 48 px.
- **Feedback:** dark overlay with a red spinner over the map while generating / loading / saving; toast at the bottom centre of the map, 48 px above its edge so the generator's own hint line stays readable (`--bg-deep`, 3 px left stripe: `--ok` done, `--accent` error, `--gold` info), fades after 6 s, errors stay until tapped.
- **Credit:** every section ends with "Kartengenerator: Azgaar's Fantasy Map Generator <version> … · MIT-Lizenz" (12 px muted, links to GitHub and `/azgaar/LICENSE`).
- **Azgaar's dialogs inside the map** (`tavern.css`, only when embedded): parchment panels (#f6f1e7 / #f2ebdb), ink text and borders (#2a2522), red title bars (#a82727, active #c53131) instead of upstream's mauve theme. Desktop: floating, kept inside the map area with an 8 px margin, content scrolls inside. Phone (≤ 700 px inside the frame): docked to the top edge, full width, content max 44 vh, title-bar buttons 40×36 px. The style editor and the heightmap tools open the same way as a single pane with a red title bar ("Stil-Details", "Höhenkarte bearbeiten").
- No Patreon / social / shop links, no help bubble, no Dropbox controls inside Tavern Tool.

## Coin purse (Geldbeutel / Gruppenkasse) – 2026-12-08
- Component `src/components/CoinPurse.tsx` + `.css`, used on the sheet tab "Geldbeutel" and in the campaign Inventar tab ("Gruppenkasse").
- One row per coin, largest first: PM / GM / EM / SM / KM. Round 38 px coin chip (PM #d9dde3, GM var(--gold), EM #b9c7a8, SM #a9adb3, KM #b8743f) with dark label, amount in Roboto Slab 20 px, then −10 / − / + / +10 buttons (44×44 px, no keyboard needed).
- Below: amount field + coin select, optional note (max 80 chars), "Hinzufügen" (var(--ok) green) and "Bezahlen" (var(--accent) red), both full-width halves, 44 px high.
- Total "≈ N GM" in var(--gold), right of the section title. Coin weight line only when the campaign has encumbrance on.
- "Letzte Buchungen": last 8 entries, +delta green #7fd49c / −delta red #ff9b9b, note, time; "↶ Rückgängig" undoes the newest.
- Sheet header: gold pill `.coin-chip` ("🪙 37 GM", border var(--gold), 12 % gold fill) opens the purse tab; the Inventar tab starts with a gold-bordered link row to the purse. Coin entries never show as items.
- Gruppenkasse (DM): "Gold an Spieler geben" and "Beute aufteilen" toggle an inline form under the purse.

**Attack criticals:** The sheet toast and dice overlay use the existing gold result frame with a separate “Kritischer Treffer!” label (never a substitute for “Natural 20!”). Optional critical-damage buttons stack inside the sheet toast: standard dark buttons, gold border, `--tap` minimum height, 4 px top spacing and 4 × 8 px padding. Each button shows the expression and, where applicable, the two-handed option. Campaign history shows the critical label without styling it as a natural 20.

## Roll log (Würfe tab, DM toasts) – 2026-12-08
- Files: `src/pages/CampaignRolls.tsx/.css`, `src/components/RollToasts.tsx/.css`, data in `src/lib/rollLog.ts`.
- Row: dark card (`--surface`, 1px `--line`, radius `--radius`) with a 4px left stripe: `--gold` for a natural 20, `--accent` for a natural 1, `--line` otherwise. Hidden DM rolls get a diagonal stripe background.
- Left: character name bold (player name muted), label with pill tags (ADV green `--ok`, DIS/Natural 1 red `--accent`, Natural 20 gold, 🔒 gesperrt / 🙈 verdeckt grey), dice as small parchment chips (dropped dice 45% opacity + line-through, nat 20 chip gold, nat 1 chip red). Right: total in Roboto Slab 26px, time below (12px muted).
- Filters: two full-width selects (player, roll type) side by side, 44px tall; 240px each on desktop.
- DM toast: fixed top right under the top bar, max 3, 7s, red left stripe (gold for nat 20), tap opens the Würfe tab; no animation with prefers-reduced-motion.
- Dice tray: DM-only "Verdeckt" toggle next to ADV/DIS (gold when on) and a 12px muted line when rolls are logged to a campaign.

## Dice animation (3D overlay) – 2026-12-08
- `src/components/Dice3DOverlay.tsx` + `Dice3D.css`, mounted once in `App.tsx`; listens to `onRoll` (src/lib/rollEvents.ts). Display only: dice land on the already computed values (forced results), never re-roll.
- 3D: `@3d-dice/dice-box-threejs` (MIT), lazy-loaded chunk via `Dice3DEngine.ts`. Dice: body #9e1f1f, numbers #f3d27a (gold), outline #3b0b0b, plastic. Max 10 dice animated; d% = tens die + d10. Sounds in `public/dice/` (wood tray + plastic hits), volume 60.
- Overlay: fixed full screen, z-index 200 (above FAB 60 and tray 110), dim rgba(10,10,12,.35) while rolling, .55 with the result. Tap or Esc: skip while rolling, close on the result. Result auto-closes after 2.6 s (Kurz 1.6 s).
- Result card: var(--surface), 4 px var(--accent) top border, radius 12, max 340 px wide; label 14 px muted; total Roboto Slab 64 px; die chips 40×44 red with gold value and tiny "dN"; dropped dice grey #2c2c33 / #77757d struck through; nat 20 = gold border/glow and gold total, nat 1 = "Natural 1!" in #ff8a8a; badges (Vorteil/Nachteil, 🔒 gespeichert, verdeckt) as small pills.
- 2D fallback (setting "Kurz", no WebGL, reduced motion): 58 px red tiles tumble in (d20 hexagon, d8 diamond, d4 triangle), then the result card.
- Setting "Würfelanimation An / Kurz / Aus" + 🔊/🔇 (`Dice3DSettings.tsx`, localStorage `tavern.diceAnim`): segmented control, active segment red; shown on the result card and on `/about`. Default "An", or "Kurz" with prefers-reduced-motion.
- `/about` (Über / Lizenzen): cards per licence; footer links to it and credits dice-box-threejs.

## Feedback (Bug melden / Feature anfragen) – 2026-12-08
- Entry points: desktop top bar ghost button "💬 Feedback" (SVG speech bubble, 38px tall, 1px `--line` border, left of the avatar); phone: only the hamburger menu entry "💬 Feedback" (drawer-item, same look as the drawer links). Never in the bottom tab bar.
- Dialog (`src/components/Feedback.tsx`, `Feedback.css`): phone = bottom sheet (full width, max 92dvh, radius 12 on top, `--bg-deep`, sticky header); desktop ≥900px = centred modal 560px (editor 980px). z-index 140 (under the dice overlay 200).
- Type picker: three equal tiles (🐞 Bug melden / 💡 Feature anfragen / 💬 Sonstiges), 56px tall, active tile red border + inset ring. Fields 44px, textarea ≥110px. Dictation button "🎤 Diktieren" turns red and pulses while listening (no pulse with reduced motion); interim text italic muted under the textarea.
- Screenshot: checkbox "Screenshot anhängen" (22px, red accent) → captures the page without the dialog → editor. Preview max 260px high on black, actions Bearbeiten / Neu aufnehmen / Entfernen.
- Editor (`FeedbackEditor.tsx`): toolbar of 44px chips (■ Schwärzen, ✎ Stift, ⬚ Zuschneiden, ⌫ Entfernen; active = gold border/text) + ↶ ↷; canvas on #0b0b0d, max 58dvh; black boxes #000 baked into the pixels, pen #e5322d, crop dims outside with rgba(0,0,0,.55) and a dashed gold frame. Actions: Abbrechen / Neu aufnehmen / Bild hochladen / Übernehmen (primary).
- `/feedback` page: admin inbox ("Feedback-Eingang") or "Mein Feedback": filter selects (Art, Status), cards with pills (Bug dark red, Feature dark gold, Neu red, In Arbeit blue, Erledigt green), detail card with context list, console errors in monospace on #0b0b0d, screenshot zoom overlay on black.

## Ruleset and guided advancement
- Builder and campaign setup put the ruleset choice on the first step, using existing dark cards, 44 px controls and the red selected state. Existing records default to 2024; campaign rulesets are immutable.
- 2014 attack rows retain the existing grid and roll button styling; versatile damage stacks a second button with a 4 px gap and the muted label Zweihändig. Monk Martial Arts is a native checkbox with a muted caption above the attack grid.
- Automatic subclass spells use the existing muted explanatory line in the builder and spell manager, and a standard UP badge on spell rows with the tooltip Immer vorbereitet. Level-up lists new grants in the standard summary.
- The sheet header links to its edition-specific SRD reference using the existing secondary text style.
- Level-up uses the existing builder step pills inside a full-screen mobile overlay and a centred desktop dialog. HP rolls show the locked die; summary precedes the single commit. ASI, subclass, spells and class choices use the same cards/chips as the builder. Layout: src/pages/LevelUp.css.
- This is a guided SRD single-class workflow, not an automatic implementation of every feature. Choice records and SRD feature descriptions remain visible for manual adjudication.

### Private Circle of Spores

Reuse existing Builder chips (`.bld-chip` / `.on`), Level-up choice cards
(`.bld-choice`) and Sheet feature accordions (`.sh-feature`). The inline muted
source/status hint uses the standard text and link colors and spacing. No new
colors, fonts, imagery, or responsive breakpoints.

### College of Lore spell choices

Builder, guided advancement and the sheet reuse a native fieldset with the
existing dark card, muted guidance and labeled full-width selects. The spell
rows use the existing badge style with a Lore label and edition-specific tooltip.

### Circle of the Land choices

The builder class step, guided advancement feature step, and character-sheet
rest/repair dialogs reuse the same labeled native select and muted spell preview.
Controls use the existing color/type tokens, a 44 px minimum target, and a
single-column layout with wrapping text on narrow screens. Sheet prompts reuse
the existing banner and bottom-sheet dialog styles.

The individual Short Rest dialog uses the existing scrollable sheet (88vh).
Natural Recovery uses a labeled fieldset with the theme border, an 8px radius,
8px row gaps and 8px/12px padding; slot labels and themed selects share a row
with a 12px gap and a 4rem minimum select width. The budget and availability use the muted text token.

### Official monster reference (Rules)

- Reuses the existing Rules edition selector, tab strip, fluid search bar, 8 px
  grid gap, and dark cards. No new palette, images, typefaces, or breakpoints.
- Source/attribution line uses the muted small text and regular link colors.
  Creature summaries reuse the 60 px minimum row, 10 × 14 px padding, 16 px
  heading font, 13 px muted classification/CR, and gold disclosure marker.
- Expanded cards use the existing red accent inset, divider and pre-wrapped,
  1.5-line-height body. Text wraps on narrow screens; page links use the
  standard inline style. Stat-block section headings use 16 px text with
  12/4 px top/bottom margins; text groups have 8 px bottom spacing. The list
  initially renders 25 cards.

### Evocation Savant

The Builder and guided level-up reuse the existing dark `.card` native fieldset, standard selects and muted help text. The
sheet uses the standard `.sh-badge` for a prepared Savant spell and the normal preparation button in the spell manager.
No new colors, images, fonts or spacing tokens.

- **Hunter options**: Builder, level-up and sheet use the same stacked labeled selects as Land (`.land-choice`: 0.4 rem gap, 0.65 rem vertical margin, 44 px minimum select height, 24 rem max width). Rest and repair dialogs group them inside a fieldset using the shared rest spacing (8 px gap, 8 × 12 px padding, 8 px radius, `--line` border) with a 0.35 rem inset legend. Uses existing fonts, palette, breakpoints and modal surfaces; no images or new color tokens.

### Magic Initiate (2024)

The background picker, signed-in sheet completion and level-up replacement use one
single-column native fieldset: theme line color, .65rem radius, .8rem padding,
.75rem gaps and outer margin, .25rem label-to-control gap, full-width selects and
44px minimum select height. The legend uses inherited type, weight 700 and .35rem
inline padding. Instructions use the existing muted text and wrap naturally. The
sheet uses a separate labeled section with standard spell rows, compact action
buttons, and the shared cast dialog. No new palette, images or fonts.

## Items & equipment (Inventar tab) – 2026-12-10
- Files: `src/components/Inventory.tsx` + `Inventory.css` (classes `inv-*`), rules in `src/rules/items.ts` / `magicItems.ts`, catalogs `src/data/items/srd-5e-2014.json` (SRD 5.1) and `srd-5e-2024.json` (SRD 5.2.1), loaded lazily with the Inventar tab.
- Top: gold purse link, then the AC summary `.inv-ac` (`--surface-2`, 3 px gold left stripe, slab total 18 px, muted breakdown "Chain Mail 16 + Shield 2", red ⚠ warnings for Strength requirement / Stealth Disadvantage).
- Two equal 44 px buttons: red primary "+ Aus Regelwerk" and dark "+ Eigener Gegenstand". Attunement counter "Eingestimmt n/3" as a gold pill right of the section title (red tint at 3/3).
- Item row: category icon (⚔ 🛡 • ⚒ ✦, gold when equipped), name + "×qty" + brown "Eigen" badge for custom items, muted stat line (damage/properties/Mastery, AC/Dex cap/Str/Stealth, rarity/Attunement); pill toggle "Anlegen" / "✓ Angelegt" (gold border, 16 % gold fill when on). Equipped rows get a 3 px gold left border. Attunement toggle "Einstimmen" / "✦ Eingestimmt" below. Effects as gold-bordered `.chip`s, 55 % opacity while inactive. Tapping the name expands SRD text, quantity, edit and remove.
- Picker and editor are standard bottom sheets (`.sh-sheet.tall`, 560 px; 640 px from 900 px): full-width search, category pills (active = red fill), 52 px result rows with name + muted stats and ›; detail with base weapon/armor and variant selects, quantity, effects, SRD text, then "Hinzufügen" / red "Hinzufügen & anlegen" (or "Anlegen & einstimmen"). Attribution line muted at the end.
- Custom editor: labelled 44 px fields in a 2-column grid (4 columns from 900 px), weapon/armor sub-forms on `--bg-deep`, property checkboxes 20 px with red accent, effects fieldset with one `--surface-2` card per effect (3 px gold stripe, × to remove) and a "+ Effekt hinzufügen" select.
- Sheet: an ability score raised by an item gets a gold ring around its score oval and a tooltip "Basis 16 · Gauntlets of Ogre Power: 19". Item weapons appear under Angriffe in the standard grid; conditional extra damage (e.g. Flame Tongue) adds gold-bordered 36 px chips below the row. Damage of several types rolls once and the toast lists each type ("7 Slashing + 4 Fire").

### Official reference search
Use the existing rules cards and wrapping search bar. Chapter names and publisher page links use the gold link treatment. Highlight the first match per page with bold gold text on the card surface; never render PDF text as HTML. Limit results to 25 per batch on all widths.

### Level-up conflicts
Keep transaction errors inside the scrollable wizard body above the active step
using the existing sheet error style and an accessible alert. If the campaign
disables a selected feat, show an inline card with a direct return to ability
selection. Reserve the lock indicator for persisted player rolls.

### Limited-use counters
On the Actions sheet, retain the existing accent checkboxes, muted 12px recharge notes and
line separators. Wrap desktop counters after four boxes. Through 540px the label spans a full
row above the controls, with 30px boxes and 36px-high actions. Large pools use a centered
68px-wide numeric field for remaining uses, followed by the maximum.

## Custom background (2014)

Use the existing gold parchment choice card, dark builder surface, inherited
font, muted help text and pressed skill chips. No new artwork or palette.
Stack labeled controls with 6 px label gaps and 10 px between groups.
Each knowledge pair uses two equal columns (180 px minimum) and wraps to
one on narrow phones. GM confirmation uses an 18 px checkbox and 10 px gap.
On the sheet, preserve line breaks and wrap long text inside the standard
definition list. At 540 px and below stack labels over values with 4 px gaps
and 8 px after each value.

## Multiclass progression

The class chooser reuses the level-up overlay, stacked 64px rows, gold class-level labels, and existing type scale.
Disabled choices retain full text opacity on the page background, with muted labels and a neutral left border.
The sheet lists each class and its own level in acquisition order. The spell source selector wraps with an 8px gap,
a 44px minimum control height and 12px bottom margin. Mixed Hit Dice use the recovery fieldset with 12px margins.

## Warlock choices

Use a gold legend with the selected count on a line-bordered fieldset. Inherit
the sheet fonts, dark surfaces and 44px native controls. Allow 12px padding,
10px between groups and 4px from labels to selects. Selected invocations wrap
beside their actions, separated by thin rules. Keep unmet prerequisites in a
collapsed disclosure. Book of Shadows fields flow into 12rem columns where
space permits and stack on phones. No additional artwork.

## Sorcerer Metamagic

The builder and level-up wizard share the same choice card. Use the existing
level-up grid (8px gaps, one column below 600px, two otherwise) and surface
buttons with 12px padding and a 64px minimum height. Show names in the 16px
heading face, costs in 11px gold labels, and descriptions in muted 13px text.
Pair the gold outline and accent edge with a visible check and pressed state.
Keep the count in the heading, with swap guidance above the grid and live
validation below it. No new fonts or artwork.

On the sheet, reuse the limited-use row, muted 12px description and compact
debit button. Below 540px the description spans both columns above the grade
selector and point cost. Keep the remaining balance visible in the heading.

## Bard Magical Secrets

Use the existing muted spell hint above two equal count cards (8px gap,
64px minimum height). Center the small uppercase label above the number,
using gold for completed counts. A separate stacked card below the prepared
spell exchange holds the optional 2024 Bard cantrip exchange.

## Spell Recall

Reuse the spell panel’s muted explanatory line and the existing cast result
overlay. The inline status shows the spell, actual slot grade, d4 face and
whether the slot was spent, so a player need not rely on the animation or color.

## Class cantrips and Mystic Arcanum

Reuse the separate Bard exchange card with the advancing class in its heading.
Keep Mystic Arcanum outside Pact Magic counts. Use the existing stacked picker,
one labeled select per grade, the count in the heading, and muted spell metadata.
On the sheet, group Arcana under their own heading. Show grade and availability
in text next to the standard cast control; do not rely on color alone.

## Divine and Primal Orders

Use the same stacked card in the builder and level-up wizard. Each option
has a native radio control with a full wrapping label, bold English role
name and muted German explanation. A saved role becomes read-only text.
Keep the extra cantrip in the ordinary class quota. Display the role and
its benefits under the corresponding class rather than a global badge.

## Background ability distribution

Use two wrapping, pressed-state chips above the bonus rows, labeled
+2 / +1 and +1 / +1 / +1. The equal split lists all three SRD abilities
beside a single +1 badge. Wider homebrew pools use three independent
selections. Keep incomplete and over-cap feedback beside the controls,
and repeat it on the final review step.

## Fighter and Champion styles

Use a stacked class card shared between creation and advancement. Distinguish
the current style, optional exchange and Champion grant with separate labels.
Native selects keep the 390 px view compact. Show a short muted description
below each new selection and list changes in the level-up summary.

## Wizard Long Rest

Reuse the character sheet dialog with the surface background, accent border
and 480 px width. Limit height to 90dvh with internal scrolling. Keep the
default “Alle behalten” visible and reveal the second native select only
after choosing an outgoing cantrip. Use 44 px minimum controls, 6 px label
gaps and a separate secondary button for alternative rest actions.

## Secondary Wizard preparation

Use the sheet dialog at up to 90dvh with a scrollable spell list, 6 px row
gaps and 44 px minimum controls. The selected state combines the existing
gold border with a check mark. Keep the grade and Savant source separate
from the name, and show the live count above the list.

## Secondary Cleric and Druid preparation

Reuse the Wizard preparation dialog and selected-row treatment. Show the
class and level beside the count. For lists over ten entries, put a spell
name search above the scrolling list; clear the filter after a selection.
Only Wizard displays the Short Rest hint. Cleric and Druid saves require
the full count, excluding automatic grants.

## Secondary Paladin and Ranger preparation

Use the same preparation sheet and live count. In revised single-exchange
mode, lock the other original rows after one is deselected; allow undo by
selecting it again. In fill-only mode keep all original choices checked
and disabled. Explain the current mode above the count, without new colors.

### Versatile (2024 Human)

Place the additional Origin feat below the selected background. Reuse the
Magic Initiate fieldset, stacked labels, muted help, 44px selects and inline
validation. Group Skilled options by skill/tool. Keep the two spell sources
in separate sheet sections with labeled save DCs and remaining free casts.

### Magic Initiate during level-up

Use one stacked replacement fieldset per grant in the Features step.
Prefix the Human legend with Versatile and show the spell list in both
legends. Keep the existing 44px selects and local reset button. Summaries
show only changed grants as source, old spell, arrow and new spell.

### Blessed Warrior and Druidic Warrior

In the Class and Features steps, use the same style card and responsive
choice rows (one column below 600px, two above). Show the list, 0/2 count,
casting ability and wrapping 40px selection chips below the chosen style.
Keep the unchanged pick visible but disabled during an exchange. Show the
old and new spell with an arrow and a local reset. Use BW and DW badges
with full titles on the corresponding class's spell rows.

### Skilled at level-up

Use the existing Origin fieldset below the feat rows. Keep three 44px
selects in a single column; group skills and tools within each. The legend
shows the count, and the review lists the choices in selection order.
In the sheet's Features tab, show the granting class level alongside Skilled.
Use the existing proficiency dot and modifier treatment in Skills.

### Lessons of the First Ones: Skilled

Nest the three existing training selects under the invocation list, separate
from the Book of Shadows. Keep the saved training visible as text during
advancement. If Expertise depends on it, show the locked skill beside the
invocation. Stale Builder selections remain visible with a reselect hint.

### Magic Initiate from a feat or Lessons

Use the existing single-column Magic Initiate fieldset and 44px selects.
Label the source above the list selector; follow with the spell controls.
Show each grant in its own sheet section with the ability, attack bonus,
save DC and free-cast status. Keep independent exchanges in the Features
step and repeat the list and selected spells in the review.

### Class-specific mastery exchanges
Use one native disclosure per class in the tall Long Rest sheet, first open. Gold (`--gold`) summary, inherited type at weight 700, 44px minimum height and 12px vertical padding. Reuse the mastery chips, selection count, validation message and single rest confirmation.

### Secondary Hunter rests
Reuse the primary Hunter fieldset and select styling in both rest sheets. Keep the alternative rest action above confirmation, with muted explanatory text and inline alerts for incomplete selections. On the features tab, label each unlocked selection using the existing bold body style.

### Secondary Circle of the Land
Show the Druid class level above the existing terrain selector in muted body text. Keep the same Circle Spell preview and confirmation layout for individual and party-rest choices. Use the existing sheet notice for an available party choice.

### Secondary Natural Recovery
Reuse the Short Rest slot fieldset and existing cast dialog. Keep the free-cast status inline with the terrain on the Druid tab only; other spell sources retain their own controls.

### Arcane Recovery
Stack Wizard and Land slot fieldsets in the scrollable Short Rest sheet. Reuse the existing 8 px gap, muted budget and reset text, and labeled slot counts. Show invalid combined choices inline with a reset button before confirmation.

### Sorcerous Restoration
Place the optional point selector below slot recovery in the same stacked Short Rest fieldset style. Show spent points and reset timing in muted text. Default to zero to preserve the use.

### Pact Magic recovery
Keep the one-minute rite in its existing Actions resource row. Show recoverable Pact slots or usage status in the muted 12 px note. Use the same compact action button and mobile two-column layout as other counters, with a confirmation before spending the use.

### Contact Patron
Show availability on the Warlock spell row using the existing small text. Keep the patron-only action inside the slot picker alongside the separate ritual and paid casts, with the automatic save described inside the button. The Actions row uses a read-only status and a compact shortcut to this same picker. The patron action spans the entire grid row. Slot buttons wrap long labels and the cast sheet scrolls above 88vh, including in landscape.

### Paladin and Ranger spell grants
Use the full-width Contact Patron picker layout for free class casts. Show remaining uses beside the spell and a read-only remaining/maximum count with the compact “Zum Zauber” shortcut in Actions. Keep ordinary slot choices visible and distinct even when exhausted.

### Wild Companion
Keep Find Familiar in its own Actions row. The compact Wild Companion button opens the tall casting sheet. Lead with the Fey duration and material waiver, then a full-width Wild Shape choice and the usual slot grid. Show depleted resources disabled with their remaining counts.

### Wild Resurgence
Place the exchange directly below Wild Companion. Use the same tall sheet and slot grid. Separate the full-width once-per-rest slot grant from the reverse exchange with a muted timing reminder. Keep both costs visible when unavailable and label Pact Magic separately.

## Level 7 class choices

Blessed Strikes and Elemental Fury reuse the class-order card and stack,
with native radio buttons, a bold option name and muted German explanation.
Saved choices use read-only text. No new fonts, artwork or colors.
On the sheet, use the existing uppercase section label and a wrapping
management row (8 px gap, 10 px top margin) per damage type. Keep normal
and critical dice separate with the existing compact buttons. Show Wisdom
and the optional temporary HP in the spell row and damage details, not as
a second damage button.

### Cleric Channel Divinity

Use the tall sheet and the existing action counter. Group Spark by outcome,
then Turn Undead with its optional rider. Preserve Life spans the full row.
Borderless fieldset; 15px bold headings, 16px between groups, 13px guidance
with 6/10px vertical margins. Wrap the 60px-minimum buttons with 6px padding in equal flex
columns starting at 88px with the existing 8px gap and muted secondary text.

### Lay on Hands
Use the existing tall action sheet and green confirmation button. Place the
target and condition labels in two columns (one below 356px), with 6px gaps,
44px minimum touch targets, deep surface fill and accent selection marks.
Pair each amount with a right-aligned 92px field. Show the remaining pool
before and after the action, with validation directly above confirmation.

### Bardic Inspiration
Keep the die and available count in the action sheet header summary. Use
full-width actions for giving a die and initiative recovery. Font of
Inspiration uses wrapping 96px slot buttons with a separate Pact label and
a secondary availability line. Keep the dialog scrollable on small screens.

### College of Lore
Keep both roll controls full width in the scrollable Inspiration sheet.
Use a 92px numeric field beside the revised Peerless Skill shortfall label.
Show the hidden-DC fallback or automatic retention hint before the roll.

### Fighter tactics
Keep the compact one-click healing button and show Tactical Shift beneath
the Second Wind counter description. Give Tactical Mind a separate row
with a 44px action button. Reuse the Inspiration sheet, shortfall input
and hidden-DC guidance without a second resource counter.

### Fighter saves
Indomitable uses the existing tall action sheet. Arrange the six saves
in two rows of three equal-width buttons, with 8px gaps, 60px minimum
height and an 18px bold signed modifier below each ability. Keep the
edition bonus and exhaustion notes above the grid. Action Surge uses
the standard compact action and result toast. No new colors or assets.

### Champion turn starts
Group Heroic Warrior and Survivor above limited uses under a single
turn-start heading. Reuse the two-column Tactical Mind row with a flexible
label, 12px muted guidance and a 44px minimum action target. Keep Defy Death,
exhaustion and terminal status inside the existing death-save panel. Show the
optional critical-hit move in the roll toast. No new fonts, colors or assets.

### Hit point changes
Use the existing scrollable tall HP sheet. Place the 14px gold damage
preview above the paired Heal and Damage actions. Show a 20px accent
checkbox in a 44px critical-hit row only at zero HP. Separate stabilization,
absolute correction and temporary HP with line-color borders, 10px top
padding, 12px grid gaps, muted 13px labels and 44px minimum buttons.

### Concentration in the HP dialog
Show the active spell and outcome preview between damage preview and actions.
Use the deep background, 10px corners, 10px vertical and 12px horizontal
padding, 6px row gaps and muted 13px guidance. Wrap long spell names and
the optional controls. Keep the bonus field at 16px with a 44px minimum
height and reuse the critical-hit checkbox targets for situational effects.

### Monk initiative recovery
Use the existing compact action row and tall Inspiration bottom sheet.
Show a rolled initiative total in the heading, then a 14px resource summary
and the timing reminder. Stack the two alternatives vertically with 15px
headings, 13px explanatory text and full-width 60px minimum action buttons.
Reuse existing disabled, error and healing states; no new assets or colors.

### Wholeness of Body
Use the existing limited-use row, muted action and recovery labels, and
compact Heilen button. Keep the amount and HP limits below the feature name
so the counter and button fit together on mobile. Show actual HP gained
and remaining uses in the standard healing toast.

### Tireless
Use the limited-use row for the Magic action and its formula. For existing
temporary HP, reuse the tall bottom sheet and 36px HP amount with a muted
label. Explain the previous amount and spent use above the paired keep and
replace buttons. Show the exhaustion change in a centered line beneath HP
during a Short Rest. No new colors, fonts or assets.

### Rage and initiative recovery
Use the existing compact resource row, including a counter-free row for
unlimited Rage. Show one tall bottom sheet at a time: Monk before Barbarian
on a shared initiative roll. Emphasize lost concentration and resource
changes in bold above the primary confirmation and neutral cancel action.
Use existing sheet typography, spacing and colors; no new assets.

### Relentless Rage
Reuse the HP sheet’s dark concentration panel and save controls. Place the
current DC above a 44px confirmation row and show the success and failure
HP preview above the panel. Keep Damage as the single commit button. No
new assets, type, colors or spacing tokens.

### Relentless Endurance
The compact resource action opens the HP sheet. Place the optional 1 HP
choice above any save panel, using the same dark surface and 44px checkbox
row. When both survival options appear, keep the selected option visible
and explain the single choice inline. Reuse existing colors and typography.

### Adrenaline Rush
Use the existing compact resource row and tall sheet. Lead with the Dash
distance and the large temporary HP amount. Put keep and replace side by
side, with a separate cancel action. Use existing button and error colors.

### Giant Ancestry
Use the species step’s native selector for the six ancestries. Show the
chosen boon below the resource name. Its tall sheet uses the existing
heading, effect text, 44px critical checkbox when applicable, bold roll
formula and paired cancel/confirm buttons. No new colors or assets.

### Large Form
Use the existing tall action sheet with a 44px room confirmation row,
bold Speed bonus and paired cancel/confirm controls. Keep the active state,
benefits and timing reminder in the resource row beside the end button.
Reuse sheet typography, spacing and colors; no separate timer or artwork.

### Language switch
The top bar uses a compact native DE/EN select before feedback and account
actions. Keep the 44px tap height, 58px width, surface fill, line border,
13px bold type and 6px trailing gap. Keep the hamburger at 44px. Below 416px omit the decorative brand
mark; up to 336px use a 14px wordmark and 4px side padding. From 900–1250px tighten the seven navigation links and show feedback
as its labeled icon. The language changes in place, without a route reset.

### Item requests
The catalog and inventory picker use the same secondary button and dark in-app dialog.
Center the 460px panel with 12px minimum side clearance, 18px padding and a 65% black backdrop.
Use the existing heading font, deep surface, border and shadow tokens, 14px field spacing,
16px inputs and 44px actions. Keep the primary action last and the private review notice visible.

### In-app confirmations
Use a centered, top-layer panel matching the HP dialog: 440px maximum, 12px minimum side clearance,
20px padding, deep background, standard large radius and heading font. Limit height to 88dvh.
Dim the page by 65%. Never place focus on destructive actions: focus Cancel and restore focus on close.
Wrap 44px actions with a 10px gap. Removal actions use #ffb3ad on #481e21 with a #a53b38 border.
Preserve line breaks and wrap long names; render user content only as text.

### Session history in Extras

Use the existing 13 px sheet log type, muted secondary text and row dividers. Reserve at
least 48 px for the total or time. Place the full breakdown below the title in the second
column with a 2 px row gap and an 8 px column gap. Wrap long expressions and names
instead of truncating them, including on mobile. Keep the DM change log separate.

### Dragonborn ancestry and Breath Weapon

Use the species options card and its full-width select for ancestry. Pair every
color name with its damage type in text, not a color swatch. On the sheet, use
the limited-use row and the standard 480 px sheet surface, 3 px accent edge,
60% black backdrop and 12 px vertical gap. The modal sits at the bottom on
phones and centers at 700 px. Revised area choices use 44 px radio rows in
a fieldset with an 8 px radius and line border. Keep the 14 px legend bold,
the save DC beside the damage dice and the remaining uses in muted text.

### Draconic Flight

Use the existing limited-use row, one counter box and a single Fly/End
button. Show active duration and ending conditions in the 12 px muted
note. Repeat the current Fly Speed below Speed on the same parchment
tile, using its centered 10 px label and 4 px gap. Keep stat labels within
their tiles with balanced wrapping. German stat labels use 0.2 px tracking and
soft hyphens at compound boundaries on narrow screens. No additional modal.

### Stonecunning

In the legacy Skills panel, use a separate 40 px check row with the
gold Expertise dot, INT abbreviation, signed modifier and a muted explanation
below. In revised Actions, reuse the limited-use boxes and in-app confirmation
dialog. Put range and duration before the stone-contact requirement. Do not
show a real-time countdown for game time.

### Elf choices and spells
Use the existing stacked species card with labeled native selects, muted
spell progression and a short text preview of Speed and Darkvision.
Keep lineage spells in their own section (`.sh-elf`) using the sheet’s
standard subheading, spell rows and localized attack/DC line. Show each
remaining free cast as text beside its spell. The slot chooser uses the
existing accent action for free casts; no new colors, images or fonts.

## Gnome choices and saves

Use the existing stacked species card with two labelled native selects and
muted spell previews. Reuse the lineage heading, spell rows and free-cast
counter. Cunning sits below ordinary saving throws. Legacy magic-only rolls
use three equal columns (8px gaps, 60px minimum button height, 18px modifiers)
in the sheet and Indomitable. Revised saves need no extra buttons. Keep
the existing typography, palette, contrast and focus styles in both locales.

## Tiefling choices and spellcasting

Reuse the stacked species card with three labelled selects, the muted
resistance and spell preview, and the same focus treatment as Gnome. Show
size and resistance under casting statistics in the lineage section.
Legacy spell rows label the cast grade instead of the unlock level.
Keep the existing sheet typography, spacing, colors and action targets.

## Halfling rolls

Keep both checkboxes directly below saving throws, inside the existing
deep-background helper panel with 10px corners, 10px/12px padding and a
6px gap. Use full wrapping labels and 13px muted help. No blocking prompts.
The result notice shows the replaced die and replacement, not a second roll.
Death saves use the same checkbox and include that detail in the existing
outcome notice, without opening a second dialog.

## Trait advantage one-shot

With campaign roll benefits off, characters with Remarkable Athlete, Feral
Instinct or active Large Form see one unchecked checkbox below saving throws
(after any Halfling panel) in the same `sh-focus-check` helper panel: deep
background, 10px corners, 10px/12px padding, 6px gap, wrapping label and
13px muted lines naming each feature with its eligible rolls, then the
one-roll note. Test id `manual-trait-advantage`. No new colors or assets;
solo, demo and enabled campaigns show nothing because advantage is automatic.

## Campaign automation
The rest and progression step groups the available automation switches in a single
wizard fieldset (8px gap). Two wrapping, equal-width preset buttons use the
existing choice row (6px gap, 120px basis). Each labelled switch uses the
standard wizard toggle. The live count conveys mixed states without color.

## Damage spell panel (initiative)

A collapsible card above the combatants that reuses `.add-card` and the six-column
`.add-form` grid (half/wide spans, native selects, primary roll button). The result
sits in a `--surface-2` panel (10px corners, 10px/12px padding, 6px gap, 14px text)
and lists d20, bonus, AC or DC and every damage die. Outcome choices are chips at
least 40px tall; the selected one gets the accent border, a 1px accent ring and bold
text, so the state does not rely on color alone. Slot and rider notes use 13px muted
text. The apply button names the amount and the target and becomes "✓ Applied".
No new colors, fonts or images.

Attack spells add an "Attack roll" native select (normal / Advantage / Disadvantage,
half span); the option suggested by conditions carries " · suggested". When the
distance changes the result (Prone, Paralyzed, Unconscious target), a full-width
"Distance to target" row shows three outcome-style chips (within 5 ft / farther /
not set, 40px, accent ring when selected); "not set" is the default, distance is
never assumed. Condition suggestions sit below as a full-width muted 13px bullet
list (18px indent, 1.4 line height), including a "chosen manually" line when the
DM overrides the suggested mode. In the result, Advantage/Disadvantage show both
d20s as "4 / 17 → 17"; a preselected resistance is explained by a 13px muted line
under the adjustment select. While the apply callback is pending the apply
button reads "Applying…" (aria-busy, progress cursor) and the roll button, spell
select, outcome chips and adjustment are disabled; a failed apply shows the
standard `.error` alert and the button turns into "Retry: apply …".

## Monster actions
The encounter's monster panel is one standard card (12px padding, 10px gap). Search
results are full-width 44px buttons; the head row wraps name and classification
(17px heading font, 13px muted line) beside AC, HP and initiative. Each attack is a
surface-2 row with 10px corners, its bonus and damage in 13px muted text, and a
primary Roll button of at least 88px. The result box carries a 4px left border:
ok for a hit or an unknown AC, gold for a Critical Hit, muted for a miss. When the
campaign turns monster actions off, a gold-bordered note replaces the Roll buttons
with the printed 1d20 bonus; the full stat block stays in a collapsed details row.
With condition automation on, the Roll select starts on "Automatic: <mode>" taken
from the target's conditions; Normal/Advantage/Disadvantage are manual overrides.
A "Distance to target" select (not given / within 5 ft / beyond 5 ft) joins the
option row only when a target condition depends on it (Prone, Paralyzed,
Unconscious); it resets on a new target or monster and is never assumed. Below
the option row a muted 13px bullet list (18px indent, 1.4 line height) names the
conditions behind Advantage or Disadvantage; the "hits are Critical Hits" line is
gold and bold. No new colors, fonts or images.

## Initiative conditions
Implied conditions (e.g. Incapacitated from Stunned) appear after the removable
chips as non-interactive 34px pills with a dashed line-color border and muted
13px text. Active rule effects follow the chip row as a muted 13px bullet list
(8px top margin, 18px indent, 1.4 line height). The automatic 0-HP notice is a
role=status line above the list: gold 1px border and text, deep background,
10px corners, 10px/12px padding, 14px. When the campaign turns condition
automation off, a single muted 13px line explains the manual mode instead.

## Combat reactions
Reaction controls sit in the tracker card above conditions as one wrapping row
(6px gap) of 34px pill buttons (13px). The state pill has an --ok border when the
reaction is ready and a muted --line border once used. An active Shield shows a
parchment pill with the effective AC. The Shield button is gold-outlined; its
inline prompt (never a blocking dialog) uses --bg-deep, a gold 1px border, 10px
corners and 10px/12px padding. The verdict line is bold: --ok for a miss,
--accent-hover for a hit; declining is always one tap.

## Item use
Consumables get a compact "Use" fieldset inside the inventory item's detail panel
(src/components/ItemUse.css): surface-2 background, 1px line border with a 3px
gold left edge, 8px/10px padding, 6px gap, gold 12px legend. Rows wrap with an
8px gap; every button keeps the tap height. The own-roll number field is 96px
wide with a 12px muted label. Hints are 13px muted text; the result line is
13px gold in a polite live region; errors reuse the inventory error box.
On the sheet the result of a use is shown as the ordinary sheet toast (heal
variant with the roll as total, after the dice land), because using the last
one removes the item and its fieldset; the local result line is only the
fallback when no sheet hosts it. The same muted hint style names each state
honestly: potency unclear (healing potion family without a clear variant,
manual only), settings loading (manual only until then), settings unreachable
(offline, deleted or no access) and automation turned off by the DM.

## Manual party rest
Reuse the campaign rest card and paired short/long buttons; the selected rest
uses the primary style and aria-pressed. Checklist entries wrap at 14px with
1.5 line spacing and a 20px indent. Each party member gets a wrapping row
separated by the existing line color. Both the label with a 20px checkbox
and the sheet link have 44px tap targets. Ticks are local, not saved.

## Manual sheet recovery
Use the existing tall sheet and recovery fieldset. Each 44px label has a 20px
checkbox, a 10px gap and a wrapping before/after description. Place muted
dependency hints beneath the text with 4px spacing. Bulk selection buttons
wrap with an 8px gap and keep 44px touch targets. No effects start selected.

## Combat damage confirmation
Keep the monster target and rolled hit together on a surface-2 panel with
10px corners, 10px × 12px padding and 8px spacing. Hit choices wrap with a
6px gap. Keep chips and the confirm button at least 44px tall. Show changed
AC in gold and replace the button with an explicit success message in the
existing ok color after the write. Never communicate hit/miss by color alone.

## Area spells
Use the tracker’s six-column add form, a full-width target list with 10px
corners, and 20px checkboxes in 40px labels. Selected rows use surface-2.
Wrap save inputs with 8px spacing. Display the shared damage roll once in
a 14px result panel with 10px × 12px padding, then separate each target
with a muted line. Use 40px choice chips with bold text and accent outline
for the selected result; keep HP changes and the confirm action explicit.
Long area and monster confirmation labels wrap within the card, with 44px minimum height and 1.25 line spacing.

## Human Resourceful
In manual recovery, use the same unselected, wrapping 44px checkbox row as
the other rest effects. Name Heroic Inspiration and its source together.
When a Long Rest grants it automatically, use the existing confirmation text
and the sheet’s Inspiration flag. Do not add a second counter or a new color.

### Tracker: area spells and monster recharge
Area shapes and Thunderwave push reminders use the existing muted text in the
spell summary and failed-save rows. Recharge uses the existing monster action
rows. The result names the action, die face and outcome in text. It wraps
anywhere on surface-2, with 8px 12px padding, 10px corners and a 4px left
border (ok for success, muted otherwise). The action and face use font-head
at 16px, weight 800. No change to the palette or imagery.

### Spell attack review
The attack result shows rolled and current AC separated by an arrow when they
differ. A gold (weight 700) status asks for a fresh outcome. The suggested
outcome is marked in words, not just color. Once confirmed, the note uses
muted text at weight 400. These reuse the tracker’s existing palette and chips.

### Manual spell slot payments
The active slot has an accent border and a 1px inset outline plus the
pressed state for assistive technology. The confirmation grid uses an 8px gap,
a 1px line divider and 10px top padding. The d4 field is at most 6em wide
with 4px label spacing. The existing dialog actions align right with an 8px gap.
The unavailable-campaign notice reuses the sheet banner and status role.
Its detach action uses the existing destructive confirmation dialog. Slot
errors stay inside the cast dialog as text alerts, not color-only signals.

### Savage Attacker
The turn control sits above weapon damage with an 8px bottom margin.
Armed damage buttons have a gold border and 1px inset outline plus a text
hint. The used state wraps at an 8px gap and keeps a 44px New turn target.
The native modal bottom sheet contains keyboard focus and scrolls at
95dvh. It is at most 480px wide, with 16px top
corners, a 3px gold edge, 16px padding and 20px plus the bottom safe area.
Use a 60% black backdrop. Stack two radio rows with an 8px gap; each row
pairs a 20px radio with the set name, muted 13px dice and 28px total.
The selected row repeats the gold outline. The accent confirmation button
is at least 44px high and uses half opacity while disabled.

## Saving throw Advantage choices

Keep Defy Death inside the dark red death-save card, with its recovery
threshold visible whether Advantage is on or off. Use the existing
`sh-focus-check` inset (deep background, 10px radius, 10px by 12px padding,
6px grid gap) and 13px muted helper text. Eldritch Mind belongs in the
damage dialog under the Concentration save preview. Both opt-ins use
`sh-hp-critical`: a label at least 44px tall with a 20px accent checkbox
and 10px gap. Explain the scope in words, not only through color.

## Class self-healing

Show Class self-healing as a standard switch after spell slot spending in
Rest & play. Reuse the sheet resource row and its secondary text for the
manual instructions. Keep the action label short and put the formula beside
the resource name. In Lay on Hands, show the manual reminder for self-healing
only. A manual spend has no rolled total; the confirmation explains how to
record healing in Hit Points.

## Dice tray animation setting

Show the existing animation and sound controls directly below the Roll button
in both the full-page tray and the campaign drawer. Reuse the wrapping control
row and selected accent state. Players can re-enable animation without needing
a result overlay to appear first.

## Temporary HP grants

Use the standard campaign switch immediately after Class self-healing. Keep
the label and control together on narrow screens. In manual mode use explicit
spend labels, not a dice icon or an automatic healing result. Keep the existing
sheet typography, spacing and accessible button sizing.

## Uncanny Metabolism

Keep the healing mode inside the Monk initiative dialog, next to the Focus
recovery choice. In manual mode, show the Martial Arts die and Monk level
as instructions, not a rolled result. Keep the alternative Perfect Focus
or Perfect Self action independent of the healing setting. Use the existing
sheet dialog typography and spacing; do not add another campaign switch.

## Concentration saves on damage

Use the existing campaign switch row. In the Hit Points dialog, keep the DC
and modifiers visible above the manual outcome. Group two unselected radio
buttons under an accessible label and reuse the critical-hit label spacing.
Show both the outcome and its effect on the spell in text, not color alone.

## Solo spell cards

Use the compact Set up or Edit button in the normal spell row. Keep the
spell name in its accessible label. In the existing sheet dialog, show a
level selector with an empty prompt, a Concentration checkbox, and one Save
action. Keep the choice explicit and show failures inline. Use the existing
sheet palette and focus styles, without another icon or color code.
