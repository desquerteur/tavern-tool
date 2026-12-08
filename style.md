# Tavern Tool – Style Guide

Single source of truth for the look. Any design change updates this file first. Own name, own icons, own art – never D&D Beyond logos, art or copied assets. The look is *in the spirit of* a dark, clean character-sheet app: charcoal UI, red accent, parchment panels.

## Principles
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
- **My Campaigns:** banner cards (gradient banner, name, DM, player count, “Ansehen / Einladen”). Campaign page: header banner, DM, player cards (portrait, name, level, class, species), invite link, notes, shared initiative.
- **Dice:** floating round red roll button (FAB, 58 px, `components/DiceFab`) bottom-right opening a dice tray bottom sheet (desktop: 400 px panel on the right). Tray: parchment result card (nat 20 gold, nat 1 red), 4-column die grid d4–d100 with red count badge and “−” strip, modifier stepper, ADV (green) / DIS (red) toggles, full-width ROLL, collapsed free expression, history. The dice page shows the same tray (desktop: history in a second column) and hides the FAB. A page with its own bottom bar lifts the FAB by setting `--fab-lift`.
- **Initiative:** one card per combatant – parchment initiative box, name, AC shield, HP bar (green, gold ≤ 50 %, red ≤ 25 %) with − / amount / + (empty = 1), condition chips; current turn has a red left border. Sticky turn bar (Zurück / Runde N / Nächster) above the tab bar. Add form is a collapsible card.
- **Maps:** `.tabs`, one primary action plus a collapsible “Optionen” card; the battlemap fits its frame by default (− / Anpassen / +).
- **Rules:** scrollable `.tabs`, full-width search, frame fills the viewport; imported entries as expandable cards.

## Class colors (portrait circles)
Barbarian `#b5452f`, Bard `#ab5aa8`, Cleric `#8e9aa5`, Druid `#6b8f3a`, Fighter `#7a5a3c`, Monk `#4f8fb8`, Paladin `#c9a43a`, Ranger `#3f7a52`, Rogue `#555a64`, Sorcerer `#c2414c`, Warlock `#7a4fb0`, Wizard `#3a62b5`.

## World map (Azgaar, `src/components/AzgaarMap.css`)
- Toolbar above the self-hosted generator iframe: name field (flexible) + red primary save button ("Speichern" / "In Kampagne speichern" – the long label only in wide containers) + "⋯".
- Container query at 720 px (not the viewport, so a narrow campaign column stays compact): wide = all actions in one wrapped row (Speichern in ▾, Für Spieler sichtbar (DM only), Als neue Karte, Neue Karte, Vorlagen, Vollbild), "⋯" hidden; narrow = only name + save + "⋯", the rest expands below.
- Status line: `--surface-2` with a 3 px left stripe (`--ok` saved/loaded, `--accent` error, `--gold` info). Presets panel = `--surface` card.
- Iframe fills the rest: `.azg` height `calc(100dvh - var(--topbar-h) - var(--tabbar-h) - safe-area - 24px)` on phone, `calc(100dvh - var(--topbar-h) - 48px)` on desktop; frame background `#466eab` (Azgaar ocean) while loading, dark overlay with red spinner during load/save.
- Vollbild: Fullscreen API on the wrapper, fallback fixed overlay (`.is-max`, iOS).
