# Tavern Tool design system

Dark, clean character-sheet look with its own identity. **Every design change goes through this file:** update it in the same commit as the CSS.

No images or icon fonts are used. The brand mark is the `⚔` character; `public/favicon.svg` is the only graphic.

## Colors (CSS variables in `src/index.css`)

| Variable | Value | Use |
| --- | --- | --- |
| `--bg` | `#0f1115` | Page background |
| `--panel` | `#1a1d24` | Cards, sheet boxes, frames |
| `--panel2` | `#232733` | Buttons, toasts, active rows |
| `--line` | `#2f3443` | Borders and dividers |
| `--text` | `#e8e6e3` | Body text |
| `--muted` | `#9aa0ab` | Secondary text, box labels |
| `--accent` | `#c53131` | Red: primary buttons, nav underline, box top border, enemies |
| `--accent2` | `#e2b04a` | Gold: links, hover, selection, players, spell slot pips, natural 20 |
| `--ok` | `#3fa36b` | Success (reserved) |

Fixed values outside the variables:

| Value | Use |
| --- | --- |
| `#000` | Top nav background |
| `#fff` / `#cfd3da` | Nav text active / idle |
| `#0b0d11` | Inputs, selects, textareas |
| `#ff7b7b`, `#ff6b6b`, `#ff8080` | Error text and natural 1 |
| `#15120f` | Map canvas background |
| `#0008` | Toast shadow |

Use variables for anything new.

## Typography

- Body: `"Segoe UI", Roboto, system-ui, sans-serif`, browser default size (16px).
- Headings, brand, big totals: `Georgia, "Times New Roman", serif`, letter-spacing `.3px`.
- Nav links: 14px, uppercase, weight 600, letter-spacing `.8px`.
- Box labels: `.72rem` uppercase muted; box values `1.7rem` (Hit Points `1.8rem`, dice total 64px).
- Small buttons: `.75rem`. Legal footer: 12px.

## Spacing, radius, layout

- Gaps: 12px between cards and sections, 6–8px between controls, 24px in the top nav.
- Card padding 14px; page padding 20px (`main`), 16px (`.chr-page`).
- Radius: 6px controls, 10px cards/boxes/frames, 999px chips, 50% avatar and slot pips.
- Widths: `main` max 1280px, character pages max 1100px.
- Grids are fluid without media queries: `auto-fill`/`auto-fit` with min widths of 220px (`.grid`), 110px (ability boxes), 260px (sheet columns), 280px (`.columns`).

## Components

### Top nav (`.topnav`, `App.css`)
Sticky, 56px high, black, 3px red bottom border. Serif brand left, uppercase links (scroll horizontally on narrow screens), user box right with a 30px round avatar. Active or hovered link: 3px gold inset underline.

### Cards (`.card`)
`--panel` background, 1px `--line` border, radius 10px, padding 14px. Selectable cards (`.chr-choice`) are buttons with left-aligned content; `.selected` adds a gold border plus 1px gold inset ring. Link cards turn the border gold on hover.

### Buttons
- Default: `--panel2`, 1px `--line`, radius 6px, padding 6px 12px, gold border on hover.
- `.primary`: red fill, white, weight 600. One main action per area.
- `.selected`: gold border and inset ring (chips, toggles).
- Disabled (character pages): opacity .45.
- `.chr-small`: compact inline action. `.chr-row`: full-width list row with bottom divider only.

### Step bar (`.chr-steps`, Builder)
Wrapping row of numbered buttons ("1. Klasse" …), 6px gap. The current step is `.primary`. "← Zurück" and "Weiter →" sit at the bottom.

### Sheet boxes (`.chr-box`)
Centered stat tile: `--panel`, 1px border, **3px red top border**, radius 10px. Uppercase muted label, large value, small sub line. Used for abilities, Armor Class, Initiative, Speed, Proficiency, Passive Perception, Spell Attack. Clickable boxes roll a d20.

### Hit Points (`.chr-hp`)
Wrapping row inside a card: large current/max value, amount input, damage (primary) and heal buttons, Temp HP.

### Spell slots (`.chr-slots`, `.chr-pip`)
One row per slot level. 22px round pips with a 2px gold border: filled = available, hollow (`.used`) = spent.

### Skills and features
Skill markers: `○` none, `●` proficient, `◆` Expertise. Features are `<details>` rows (`.chr-feature`) with level, name and a muted one-line summary; subclass features carry a gold "Subclass" tag.

### Roll toast (`.chr-toast`)
Fixed bottom right, `--panel2`, gold border, last five rolls, newest enlarged.

### Initiative and dice (`Play.css`)
Combatant cards have a 4px left border (red enemy, gold player); the active one gets a 2px gold ring. Dice buttons are large (22px bold).

## Language
UI text is German; rule terms stay English as in the SRD (Armor Class, Saving Throws, Spell Slots, Long Rest).
