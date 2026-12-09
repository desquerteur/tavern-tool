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
are not offered. The Rules reference page and some existing sheet action/resource
helpers remain shared 2024-oriented interfaces: use the edition's SRD text when
adjudicating an unsupported feature. Campaign custom rest settings override solo
edition defaults.

Imported options are filtered by known edition source codes; unknown homebrew
sources fit either edition. Users remain responsible for their imported content.
Only SRD data is bundled, with attribution on the About page.

## Verification

- `npx tsc -b` / `npm run build`
- `node --import ./tests/ts-hooks.mjs --test tests/ruleset.test.ts`
- `npm run test:rules`
- `node --test tests/ruleset-migration.test.mjs`

The 2014 catalog is currently also statically referenced by campaign joining,
so it is not split into a separate production chunk despite the lazy engine hook.
