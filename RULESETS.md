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
- Fixed always-prepared subclass spells from [SRD 5.1](https://media.wizards.com/2023/downloads/dnd/SRD_CC_v5.1.pdf)
  (Life Domain, Oath of Devotion) and [SRD 5.2](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.pdf)
  (Life Domain, Oath of Devotion, Draconic Sorcery, Fiend Patron). These are
  derived from edition, subclass and level, never stored as selected spells.
  The 2014 Fiend instead expands the list of counted choices.
- Circle of the Land: [SRD 5.1 pp. 21–22](https://media.dndbeyond.com/compendium-images/srd/5.1/SRD_CC_v5.1.pdf#page=22) grants a
  bonus Druid cantrip at Druid 2 and a permanent choice of seven SRD terrains at Druid 3.
  [SRD 5.2 p. 46](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.pdf#page=46) grants four land options
  at Druid 3, renewable after each long rest, and one slot-free leveled Circle Spell per
  long rest from Druid 6 (Natural Recovery). Circle grants are derived and shown once;
  previously selected ordinary spells overlapping a temporary grant are preserved for
  later land changes. Old sheets can select missing choices without a migration.
  A legacy choice does not change while the character remains a Land Druid except via
  the campaign DM. An eligible revised character can choose as part of a permitted
  self-rest or use a one-time choice released by a DM party rest. The server timestamp
  records the self-rest write, not proof of game-world time; general play state and
  casting remain client-adjudicated. Slot recovery unlocks at Druid 2 (2014) or
  Druid 6 (2024); choose expended slots of grades 1–5 in the individual Short Rest
  dialog. The combined grade cannot exceed half the Druid level, rounded up.
  Choosing no slots does not spend the use. It refreshes on individual or DM
  party long rests and is independent of the 2024 free Circle Spell cast.
  Individual rests display the campaign's configured duration and honor who can
  start a rest. Actual elapsed in-game time is adjudicated at the table.
  The DM party Short Rest action does not collect individual recovery choices:
  adjudicate and track those manually (mark recovered slots on the sheet), or
  use an individual Short Rest on the Druid's sheet instead. Do not mix manual
  and automated recovery between the same two long rests.
- 2014 base weapon and unarmed rolls, class and SRD race weapon proficiency,
  finesse, versatile damage and optional Monk Martial Arts.
- Exhaustion roll effects/speed/HP maximum and solo long-rest Hit Dice recovery.
- Guided single-level advancement: locked HP die, subclass, ASI/feat, expertise,
  fighting style, Metamagic/invocation records, spell additions/swap and summary.
  One character patch plus append-only history; DM milestone releases the wizard.

## Deliberate limits

This is a guided single-class SRD workflow, not a complete automated VTT rules
implementation. Feature choices are records for adjudication, not executable
effects. Feat and invocation effects, class-specific limited-use resources,
weapon mastery choices, and every class/subclass choice are not automatically
enforced. Land's Aid, Nature's Ward and Nature's Sanctuary are not automated.
Elective additional spells
(e.g. Lore and Evoker) and most class/species/feat spell grants and free uses are
not derived by this workflow. Invocations are free-text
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
- `node --import ./tests/ts-hooks.mjs --test tests/ruleset.test.ts tests/legacy-attacks.test.ts tests/subclass-spells.test.ts tests/land-recovery.test.ts`
- `npm run test:rules`
- `node --test tests/ruleset-migration.test.mjs`
- With isolated emulators: `firebase emulators:start --only auth,firestore --project demo-tavern`.
  Start Vite on port 8080 with `VITE_USE_EMULATOR=1`, then run
  `node scripts/ruleset-e2e.mjs <artifact-dir>` and
  `node scripts/druid-land-e2e.mjs <artifact-dir>`. Never point these scripts at production.
  Stop the emulators without exporting data to discard the test users and documents.

Pages now load as separate route chunks. The 2014 catalog is a separate production
chunk and is not fetched by the dice page; edition references load it on demand.
Campaign joining still references it statically, so visiting that flow may fetch
the catalog even before choosing an edition.
