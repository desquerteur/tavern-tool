# Rulesets and guided advancement

Characters and campaigns carry an immutable edition: `5e-2014` (SRD 5.1) or
`5e-2024` (SRD 5.2). Missing fields mean 2024, matching existing data. This is not
a conversion tool: create a new character to switch editions. Campaign creation
and solo character creation choose the edition first; campaign builders inherit
it. Firestore rejects mismatched attachment and edition changes, including DM
changes. Legacy tagging is documented in ops/RULESET-MIGRATION.md.

Implemented edition-specific data and calculations:
- SRD classes, species/races, backgrounds (2014: Acolyte only), spells and class lists.
- Species versus background ability bonuses; racial skill picks.
- Subclass entry levels and SRD subclass progression; ASI and Epic Boon levels.
- Spell slots, cantrip and prepared/known counts, average HP, subclass AC.
- 2014 base weapon and unarmed rolls, class and SRD race weapon proficiency,
  finesse, versatile damage and optional Monk Martial Arts.
- Exhaustion roll effects/speed/HP maximum and solo long-rest Hit Dice recovery.
- Guided single-level advancement: locked HP die, subclass, ASI/feat, expertise,
  fighting style, Metamagic/invocation records, spell additions/swap and summary.
  One character patch plus append-only history; DM milestone releases the wizard.

## Deliberate limits

This is a guided single-class SRD workflow, not a complete automated VTT rules
implementation. Feature choices are records for adjudication, not executable
effects. Feat and invocation effects, subclass always-prepared/bonus spell lists,
all class-specific limited-use resources, weapon mastery choices, and every
class/subclass choice are not automatically enforced. Invocations are free-text
records; imported/homebrew requirements are not automatically validated.
Multiclass progression is not supported by this wizard. 2014 custom backgrounds
are not offered. The Rules page filters bundled and imported entries by active edition. Rules,
monsters and items link to the official SRD landing page rather than mixing
editions. The 2014 sheet leaves class resources, fighting style bonuses,
  situational weapon properties, special effects (such as Net restraint), and
  other conditional damage to the players. The attack panel uses the better
  ability for finesse, and does not infer a Monk's armor or shield from inventory. Campaign custom rest settings
override solo edition defaults.

Imported options are filtered by known edition source codes; unknown homebrew
sources fit either edition. Users remain responsible for their imported content.
Only SRD data is bundled, with attribution on the About page.

## Verification

- `npx tsc -b` / `npm run build`
- `node --import ./tests/ts-hooks.mjs --test tests/ruleset.test.ts`
- `npm run test:rules`
- `node --test tests/ruleset-migration.test.mjs`
- With isolated emulators: `firebase emulators:start --only auth,firestore --project demo-tavern`.
  Start Vite on port 8080 with `VITE_USE_EMULATOR=1`, then run
  `node scripts/ruleset-e2e.mjs <artifact-dir>`. Never point this script at production.
  Stop the emulators without exporting data to discard the test users and documents.

The 2014 catalog is currently also statically referenced by campaign joining,
so it is not split into a separate production chunk despite the lazy engine hook.
