# Rulesets and guided advancement

Characters and campaigns carry an immutable edition: `5e-2014` (SRD 5.1) or
`5e-2024` (SRD 5.2). Missing fields mean 2024, matching existing data. This is not
a conversion tool: create a new character to switch editions. Campaign creation
and solo character creation choose the edition first; campaign builders inherit
it. Firestore rejects mismatched attachment and edition changes, including DM
changes. Legacy tagging is documented in ops/RULESET-MIGRATION.md.
The older stored tag `2014` keeps the original Hunter choices and does not
unlock revised Wizard rest exchanges or Human Versatile spell grants.
See `scripts/legacy-edition-e2e.mjs` for pre-migration sheets.

## Coverage matrix

The rows describe supported workflows, not exhaustive automation. Tests below
are named by feature; individual sections list the associated scripts.

| Area | Implemented | Regression coverage | Still manual or incomplete |
| --- | --- | --- | --- |
| Editions | Creation and campaign inheritance, immutable assignment, edition-aware rolls | ruleset, migration, Firestore and signed-in checks | Unclassified imports |
| Character creation | Keen Senses, Elven and Gnomish Lineage, Fiendish Legacy, Draconic Ancestry, Human Versatile, custom 2014 backgrounds, equipment packages, species bonuses, revised +2/+1 and +1/+1/+1 | background-allocation, custom-background, starting-equipment, builder flows | High-level grant choices |
| Combat | HP changes, stabilization, death saves, concentration on damage, attack rolls, class counters, Rage, Relentless Rage and Relentless Endurance, Adrenaline Rush, Breath Weapon, Draconic Flight, Stonecunning, Giant Ancestry, Large Form, Second Wind and tactics, Action Surge, Indomitable, Bardic Inspiration, Monk initiative recovery, Wholeness of Body, Ranger Tireless, Paladin Lay on Hands, revised Cleric Channel Divinity, individual and DM rest recovery, selected 2024 mastery effects | hit-point-change, champion-survival, concentration, barbarian-rage, relentless-rage, relentless-endurance, adrenaline-rush, dragonborn, draconic-flight, stonecunning, giant-ancestry, large-form, legacy-attacks, fighter-champion, weapon-mastery, class-resources, cleric-channel, channel-result, lay-on-hands, bardic-inspiration, monk-initiative, wholeness, tireless, second-wind, fighter-actions | Situational effects and some secondary-class rest choices |
| Advancement | Reviewed HP, class and subclass choices, expertise, repeatable Skilled grants, ASIs, revised Orders, Fighter and Champion styles, revised Paladin and Ranger styles, Savage Attacker damage | savage-attacker, advancement, pending-edits, feat-eligibility, class-order, fighter-styles, warrior-style, skilled | Some feat spells and conditional effects |
| Multiclass | Prerequisites, projected class paths, slots, Hit Dice and recovery | multiclass, class-step, class-advance, recovery, wizard-preparation, divine-preparation, persisted browser checks | No mixed builder rebuild; rest timing tracked manually |
| Spells | Elf, Gnome and Tiefling spells, fixed subclass grants, Land, Savant, Lore, Magical Secrets, Metamagic, Pacts, invocations, Mystic Arcanum, revised class and Fighting Style cantrip exchanges | elf, elf-casts, subclass-spells, bard-lore, bard-secrets, metamagic, invocations, arcanum, cantrip-swap, warrior-style, wizard-rest | Combined rest choices and conditional effects |

Implemented edition-specific data and calculations:
- SRD classes, species/races, backgrounds (2014: Acolyte and custom backgrounds), spells and class lists.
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
  records the self-rest write, not proof of game-world time. Secondary 2024 Druids also
  choose at Druid 3 and use the same Long Rest paths. A missing secondary choice after
  that level waits for a permitted rest. The owner can keep the current terrain to
  consume a party release without resetting resources a second time. Spell previews
  use Druid level, not total level (see `scripts/secondary-land-e2e.mjs`). General play state and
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
- College of Lore level 6: [SRD 5.1 p. 13](https://media.dndbeyond.com/compendium-images/srd/5.1/SRD_CC_v5.1.pdf#page=13)
  grants two additional known Bard spells from any SRD class list.
  [SRD 5.2.1 p. 35](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page=35)
  instead grants two always-prepared spells from Cleric, Druid or Wizard and allows
  one of them to change at each subsequent Bard level. First choices are cantrips
  or spell levels 1–3 even on higher-level builds and on older sheets being completed;
  a revised replacement uses the new Bard level's slots. Both editions store
  the two choices separately from ordinary spell picks and preserve them on copies.
  Missing legacy choices can be filled from the sheet without changing the existing
  spell list. No automatic migration guesses which existing picks came from Lore.
- Evocation Savant: [SRD 5.2.1 p. 82](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page=82).
  A 2024 Evoker adds two Wizard Evocation spells of levels 1–2 on acquiring the subclass.
  An existing Evoker can add one more on Wizard levels 5, 7, 9, 11, 13, 15 and 17, when a new class slot tier opens.
  The chosen spell can be below the new tier; skipped picks are not banked. On fresh higher-level builds, the Builder presents
  the historical tier picks individually, each with its original grade limit. Late subclass selection grants the initial pair
  only. Existing Evokers are not backfilled: the app cannot determine which ordinary entries came from this feature.
  Savant entries are separate from regular spellbook additions, immutable while the character remains an Evoker, and use
  the normal preparation limit. This does not change ordinary Builder spell selection or automate the 2014 copying discount.
  If fewer than two eligible new spells remain on a late subclass selection, revise the ordinary book with the DM first.
- 2014 base weapon and unarmed rolls, class and SRD race weapon proficiency,
  finesse, versatile damage and optional Monk Martial Arts.
- Fighter Champion: [SRD 5.1 p. 25](https://media.dndbeyond.com/compendium-images/srd/5.1/SRD_CC_v5.1.pdf#page=25),
  [p. 95](https://media.dndbeyond.com/compendium-images/srd/5.1/SRD_CC_v5.1.pdf#page=95), and [SRD 5.2.1 p. 49](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page=49).
  Improved/Superior Critical checks the kept attack die (19–20 at Fighter 3,
  18–20 at Fighter 15). It applies to weapon and unarmed attacks in both editions:
  in 2014 an unarmed strike is a melee weapon attack, though not a weapon; 2024
  explicitly lists Unarmed Strike. Spell attacks retain their usual natural-20 critical.
  Critical hits are shown separately from natural 20s, including in the campaign log.
  The sheet offers an optional separate critical damage roll for the displayed weapon
  dice (including versatile dice), doubling dice only. Fixed damage stays fixed;
  other sources of damage dice and target effects remain table-adjudicated.
  Legacy Remarkable Athlete adds half the proficiency bonus, rounded up, to
  otherwise-unproficient Strength, Dexterity and Constitution checks (including
  initiative) from Fighter 7; revised Champion grants advantage on Initiative
  and Athletics from Fighter 3 (a campaign roll benefit, see Trait advantage). Use character-sheet initiative for these effects;
  the manual initiative tracker takes raw combatant values, not character sheets.
  Revised critical hits show the optional half-Speed movement without Opportunity
  Attacks. Long jumps, movement, conditional style effects and turn timing are manual.
  See Champion turn starts and death saves below.
- Exhaustion roll effects/speed/HP maximum and solo long-rest Hit Dice recovery.
- Guided single-level advancement: locked HP die, subclass, ASI/feat, expertise,
  fighting style, Metamagic/invocation records, spell additions/swap and summary.
  One character patch plus append-only history; DM milestone releases the wizard.

## Starting equipment (Builder)

New characters get their starting equipment as structured inventory items (`src/rules/startingEquipment.ts`,
step "Ausrüstung"), mapped to the edition's SRD item catalog. Armor with the best AC, one shield and every weapon
are equipped, so Armor Class and the attack rows work at once; coins go into the purse. Existing characters are
never changed: editing one keeps its inventory (add items on the sheet).

- **2024** ([SRD 5.2.1](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf), class pages 28–70,
  backgrounds p. 83): each class offers A (items + GP) or B (GP; Fighter: A, B or C), each background A or 50 GP.
  Choices inside a package are picks: Bard's Musical Instrument, Monk's Artisan's Tools or Musical Instrument,
  Soldier's Gaming Set. A campaign's start-gold rule (fixed amount or 5d4 × 10) replaces the class's gold option amount.
- **2014** ([SRD 5.1](https://media.wizards.com/2023/downloads/dnd/SRD_CC_v5.1.pdf), class pages 8–52, Acolyte p. 61):
  every (a)/(b)/(c) line of the class list, "any … weapon" and the forms of holy symbol, arcane and druidic focus
  as picks, plus the Acolyte's equipment and 15 gp. The gold alternative uses the average or one locked roll of the
  class dice; per SRD 5.1 p. 60 it also drops the background's equipment. SRD 5.1 itself has no starting-wealth
  table: the dice per class are the app's own data (`GOLD_2014`). "(if proficient)" options are labelled, not checked.
- Equipment packs stay one pack item; its catalog text lists the contents. Entries without a catalog item become
  free-text lines: 2024 Wizard's Spellbook (the 2024 catalog has no spellbook item), 2014 Acolyte's prayer wheel,
  5 sticks of incense and vestments.

## Weapon Mastery (2024)

[SRD 5.2.1](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page=29) Barbarian (p. 29),
Fighter (p. 48), Paladin (p. 54), Ranger (p. 58) and Rogue (p. 62); mastery properties p. 90. Stored as
`weaponMasteries` (2024 catalog weapon ids, `src/rules/weaponMastery.ts`). SRD 5.1 has no Weapon Mastery; 2014
characters show and store none.

- Counts: Fighter 3/4/5/6 at levels 1/4/10/16, Barbarian 2/3/4 at 1/4/10, Paladin, Ranger and Rogue 2. Barbarian
  chooses Simple or Martial Melee weapons; Rogue weapons it is proficient with (Simple; Martial with Finesse or
  Light); the others any Simple or Martial weapon.
- Chosen in the builder's equipment step (weapons of the package are marked) and in the guided level-up when the count
  grows; older sheets fill missing kinds on the sheet ("Fehlende wählen") without a rest, also in a DM campaign.
- Long Rest: a Weapon Mastery class's Long Rest opens a dialog that applies the rest and the changed kinds in one
  write. Barbarian and Fighter change one kind, Paladin, Ranger and Rogue all (the SRD text; Fighter is not the only
  class that may swap). The campaign's rest policy applies. A revised Hunter's Long Rest keeps the Hunter dialog;
  use "Lange Rast · Waffen tauschen" in the Weapon Mastery panel to swap kinds instead.
  The owner can change primary and secondary tracks together, even with no mastery on the starting class.
  Each keeps its own count and swap limit; new cross-class duplicates are blocked. Only the starting class
  offers missing picks outside a rest. Group rests preserve choices. Wizard, Hunter and terrain exchanges
  remain separate alternatives, not part of this dialog.
  Secondary Paladin, Ranger or Rogue exchanges also write a reserved timestamp-only `history/mastery`
  check in the same transaction. Firestore verifies these rows against both document versions separately
  to stay within its expression budget; no activity entry or reusable permission is created. See mastery-rest.test.ts and scripts/mastery-rest-e2e.mjs.
- Attacks with an equipped weapon of a chosen kind (including magic weapons on that base) show the mastery property
  with its SRD text. **Automated:** Graze damage on a miss (the attack's ability modifier, own button), Cleave damage
  for the second target (weapon dice plus magic bonus, no positive ability modifier), Topple save DC
  (8 + ability modifier + Proficiency Bonus). **Reminders only (adjudicated at the table):** Nick, Push, Sap, Slow, Vex,
  the Cleave extra attack roll, the Topple save and Prone, once-per-turn limits and target sizes. Custom weapons have no
  mastery. Unchosen kinds show the property only in the inventory.
- Firestore (`firestore.rules`): shape, class, count per level and allowed kinds are validated on create and on
  changes; `weaponMasteries` is a level-up key (locked campaigns: only with level + 1). Outside a level-up a locked
  player can only add missing kinds or change them in the same write as a permitted Long Rest reset. The allowlist is
  generated from the catalog: `node scripts/gen-mastery-rules.mjs` (`--check` in the unit tests).

## Guided advancement and concurrent changes

The wizard keeps the reviewed character snapshot until it closes. A Firestore
transaction compares the original mechanical state and fields being written
against the latest character, including Lore and Magic Initiate choices. Damage
or another level-up requires reopening the wizard. Unrelated notes and temporary
HP changes survive. The transaction also checks the current campaign HP method,
level release or XP threshold, and whether a new feat is still allowed.
These are client checks in addition to the existing Firestore edit restrictions;
the database does not adjudicate every character-building choice.

A signed-in player advancing with rolled HP must have a matching, unreset roll
for this character, target level and die. Reopening at the same table reuses
that result. New advancement rolls use the active campaign, not a prior party
or the creation draft. Prior tables' rolls remain private to those tables and
are not copied. Solo advancement retains the original solo scope where present.
Failure to store a roll is not permission to roll again locally. Demo rolls and
DM rolls on another player's sheet are not player locks.

Run `node scripts/advancement-e2e.mjs` with the isolated demo-tavern emulators
and Vite to exercise concurrent edits, transferred characters, DM roll resets
and a feat-policy change during review.

## Class counters and rest recovery

Actions → **Begrenzte Nutzungen** derives counters from the character's own edition,
level and ability scores. A checked box is spent; pools above eight have an editable
remaining amount. Second Wind's action rolls healing, while toggling its boxes only
corrects usage. Counters track uses, not targeting, costs, feature effects or spell casts.

Barbarian Rage (SRD 5.1 and 5.2.1): starting Rage spends a use and ends
concentration together. Legacy level 20 has an unlimited action instead.
Heavy armor suppresses legacy benefits and prevents revised activation.
Feral Instinct grants initiative advantage from Barbarian 7, without
stacking with other advantage (a campaign roll benefit, see Trait advantage). At revised Barbarian 15+, Persistent Rage
offers to restore all spent uses once per Long Rest after initiative
(after any Monk prompt), or via the resource row for an external roll.
The player confirms timing. Duration, conditions, resistance, damage,
Strength advantage, movement and the ongoing spell prohibition are table
rulings, not a persisted Rage mode. See tests/barbarian-rage.test.ts and
scripts/barbarian-rage-e2e.mjs.

- Both editions: Rage, Bardic Inspiration, Channel Divinity (Cleric and Paladin),
  Wild Shape, Second Wind, Action Surge, Indomitable, Lay on Hands, Stroke of Luck,
  Sorcery Points, Mystic Arcanum by spell level and Arcane Recovery. Unlimited 2014
  Rage and Wild Shape at level 20 have no finite counter.
- 2014: Ki Points, Divine Sense, Cleansing Touch and Eldritch Master. Arcane Recovery
  is once per day, not per Long Rest: reset its counter manually on a new game day. Level-20 Sorcerers automatically
  regain up to four spent points per Short Rest. Assume the required Ki meditation took place.
- 2024: Persistent Rage, Focus Points, Uncanny Metabolism, Paladin’s Smite, Faithful Steed,
  Favored Enemy, Tireless, Nature’s Veil, Innate Sorcery, Sorcerous Restoration,
  Magical Cunning and Contact Patron. From Sorcerer 5, individual Short Rests offer
  Sorcerous Restoration once per Long Rest. Recover up to half the Sorcerer level
  rounded down, capped at spent Sorcery Points. Zero keeps the use available.
  This can accompany Arcane and Natural Recovery, including on secondary tracks.
  Hunter changes are a separate alternative. Party rests do not choose points;
  conversions remain manual. See `scripts/sorcerous-restoration-e2e.mjs`.
- SRD 5.2.1: Paladin’s Smite (Paladin 2, Divine Smite) and Faithful Steed
  (Paladin 5, Find Steed) each provide one slot-free cast per Long Rest.
  Favored Enemy grants Hunter's Mark twice at Ranger 1, plus one use at
  Ranger levels 5, 9, 13 and 17. Only the granting class tab offers the
  free option. Paid casts remain separate. The Actions shortcut opens the
  same picker. Spell effects other than concentration remain manual.
  See `scripts/granted-casts-e2e.mjs`.
- Wild Resurgence (SRD 5.2.1, Druid 5): with no Wild Shape left, spend
  a spell slot (including Pact Magic) to regain one use. Players check
  the once-per-own-turn timing. In the other direction, spend one use
  once per Long Rest for an additional level 1 slot, even at full slots.
  The sheet records this temporary capacity in `slotsUsed.wildResurgence`,
  separate from expended slots. Short Rests retain it, Long Rests clear it.
  Neither exchange casts a spell. See `scripts/wild-resurgence-e2e.mjs`.
- Wild Companion (SRD 5.2.1, Druid 2): the separate Find Familiar action
  consumes one Wild Shape use or one available spell slot, including Pact
  Magic. Spell Recall applies to eligible slots. This is a Magic action
  without Material components, not a ritual, a preparation or a Chain cast.
  The Fey familiar's form, actions and dismissal at the end of a Long Rest
  are adjudicated at the table. See `scripts/wild-companion-e2e.mjs`.
- Contact Patron (SRD 5.2.1, Warlock 9): Contact Other Plane is always
  prepared outside the ordinary spell quota. The patron-only option on the
  Warlock spell tab uses the existing Contact Patron counter once per Long
  Rest, spends no slot and automatically succeeds on the save. Ordinary
  and ritual casts do not receive that benefit or spend the use. See
  `scripts/contact-patron-e2e.mjs`.
- Warlocks: under Actions, confirm the one-minute rite after performing it.
  In 2014, Eldritch Master restores all spent Pact slots at Warlock 20.
  In 2024, Magical Cunning restores up to half the maximum Pact slots (rounded
  up) from Warlock 2, and all at Warlock 20 using the same counter. Only a
  Long Rest renews the use. This is not a rest: it does not refresh shared
  slots, Mystic Arcanum or other counters, and the campaign's player-rest
  restriction does not prevent the rite. The checkboxes remain manual
  corrections. See `scripts/pact-recovery-e2e.mjs`.
- SRD sources: 5.1 pp. 8–9, 12–13, 16, 20–21, 24–27, 30–33, 40, 43–44, 48, 53;
  5.2.1 pp. 28–32, 36–37, 41–43, 47–48, 50–51, 53–55, 58–59, 63, 65–66, 71–72, 78.

Solo and DM party rests use the same recharge table, including the revised one-use
Short Rest return for Rage, Channel Divinity, Wild Shape and Second Wind. A Long Rest
also clears the relevant Natural Recovery and Magic Initiate claims. Other stored counters
survive. The special Firestore rest routes permit removal of reserved keys only; the
allowlist is checked against the revised catalog by the unit suite. General play state
remains table-adjudicated. Run `node scripts/class-resources-e2e.mjs <output-directory>`
with the isolated emulators and Vite below for signed-in player and DM checks.

## Multiclass progression

Sources: SRD 5.1 pp. 56–58; SRD 5.2.1 pp. 24–26 and each class's entry training.
On a solo sheet or when the campaign enables multiclassing, **Level Up** offers the current
class and eligible new classes. The first step in another class requires the pre-advance
ability scores of all involved classes, honors the campaign allowlist and uses the new die,
not maximum starting HP. Finish outstanding builder requests and a due starter subclass first.
A locked roll binds the target class as well as character, campaign, total level and die size.

| Scope | Basis | Regression checks |
| --- | --- | --- |
| Character | Total level (cap 20), proficiency, XP, cantrip scaling, retroactive Constitution | class-step, advancement |
| Class | Hit Die, feature, subclass, ASI, expertise, mastery, learning and training | class-advance, multiclass |
| Casting | Source-specific spell lists and ability; shared slots, separate Pact pool | multiclass, sheet-progression |
| Recovery | Class counters, species once, Hit Dice by size, shared 2014 Channel Divinity | multiclass-recovery, sheet-progression |
| Persistence | Reviewed transaction, campaign recheck, immutable other tracks, copy, rest | campaign-multiclass, multiclass-rules, multiclass-e2e |

No migration is required. The starting class retains its fields. A first secondary level adds
`progression` (acquisition order, levels, last advanced class and secondary choices).
`hitDiceSpent` groups spent dice by size. If a partial Long Rest allows a choice,
`pendingHitDiceRecovery` is resolved on the sheet before spending more dice.

Scope: SRD classes and subclasses only. Mixed sheets cannot be rebuilt in the single-class
builder. On a secondary Wizard tab,
**Zauber vorbereiten** records preparation separately without editing the spellbook,
consuming slots or triggering a rest. Both editions allow changing the list after
a Long Rest; revised Wizard 5+ can also replace a single spell after a Short Rest
(SRD 5.1 pp. 52–54, 58; SRD 5.2.1 pp. 25, 77–79, 82). The table tracks timing.
Only leveled SRD Wizard spells within that class's own grade limit are offered;
revised Evocation Savant additions use normal preparation capacity. Existing
unverified preparations are not silently dropped. The client applies effective
Intelligence in 2014; the server bounds the list by the maximum possible modifier
and enforces book membership.

Secondary Clerics and Druids (SRD 5.1 and 5.2.1, Spellcasting) can also record
a full preparation after a Long Rest using **Zauber vorbereiten**. Their class
level determines the highest available grade, not combined slots. The 2014
limit uses effective Wisdom; revised characters use their class table. Regular
cantrips and fixed Life Domain and Land grants stay outside this limit. A
revised terrain overlap already chosen as an ordinary spell may be kept or
released. An unsupported list is read-only. This is manual tracking, not a
rest trigger. The server verifies both edition lists, grades, retained entries
and the revised quota; as for Wizard it uses the absolute ceiling in 2014.
Regenerate the Firestore catalog with
`node --import ./tests/ts-hooks.mjs scripts/gen-divine-rules.mjs` after changing
class lists or grants. A unit check rejects stale generated data.

Secondary Paladins (SRD 5.1, Spellcasting) can replace their full list from
level 2, using half their Paladin level rounded down plus their effective
Charisma modifier (minimum one). Legacy Rangers exchange spells on advancement,
not after rests. Revised Paladins and Rangers (SRD 5.2.1, pp. 54–59) can
exchange **one** ordinary preparation per Long Rest. The dialog validates
one exchange per save; the group tracks rest timing. No spell slots are spent.
The level-up picker does not grant another exchange to rest-prepared classes.

Hunter's Mark (Ranger 1), Divine Smite (Paladin 2) and Find Steed (Paladin 5)
are automatic in the revised edition, separate from ordinary choices and oath
grants. Older secondary lists that used those places can fill just the newly
freed places before exchanging spells. No documents are migrated on load.
Slot-free uses are tracked separately under actions.

Natural Recovery applies to starting and secondary Circle of the Land Druids.
At Druid 2 (2014) or 6 (2024), an individual Short Rest can restore expended
shared slots of grades 1–5, up to half the Druid level rounded up, once per
Long Rest. Pact slots refresh independently. The 2024 free Circle Spell cast
uses a separate claim and is offered only on the Druid tab for leveled spells
granted by the current terrain. See `scripts/secondary-recovery-e2e.mjs`.

Arcane Recovery is available from Wizard 1 on an individual Short Rest in both
editions. Choose expended slots of grades 1–5 up to half the Wizard level rounded
up. The 2024 use refreshes on a Long Rest; the 2014 use is daily. Wizard and
Land Druid choices can be combined in one rest with separate budgets, without
recovering the same expended slot twice. An empty choice spends no use. Hunter
changes remain a separate alternative. Party Short Rests do not choose slots.
See `scripts/arcane-recovery-e2e.mjs`.

Other secondary preparation changes outside advancement are not automated.
The starting class retains its own special rests. AC formulas do not stack. Features that
modify one another and conditional benefits still require adjudication at the table.

Run the Firestore suites sequentially: `node --test --test-concurrency=1 tests/*-rules.test.mjs tests/rules.test.mjs`
inside the demo-tavern Firestore emulator. For signed-in checks use
`node scripts/multiclass-e2e.mjs` with local Auth, Firestore and Vite as below.

## Warlock choices

The class table, not character level, determines the number of Eldritch Invocations.
The builder asks after ordinary spells; level-up rechecks the final spell list, class,
previous choices and one optional exchange, including levels without a new slot.

| Edition | Guided choices | Sheet automation |
| --- | --- | --- |
| SRD 5.1 pp. 46–50 | 32 invocations; Pact Boon separately at Warlock 3; Book of Ancient Secrets needs Tome | Blast, Spear, Beguiling Influence skills, Tome cantrips, ritual-only book grants, Chain ritual |
| SRD 5.2.1 pp. 70–75, 87 | 28 invocations; pacts cost slots; four repeatable options require distinct eligible targets | Selected cantrip bonus/range, Alert, Skilled and Magic Initiate via Lessons, Tome prepared spells, Chain's slot-free Find Familiar |

The sheet rolls Eldritch Blast per beam. Each beam needs its own attack roll. Effects
belong to the selected spell source, not a similarly named spell of another class.
Old free-text tags remain readable without migration. A missing target grants no automatic
bonus. New choices use the existing class-local features array. Validation runs in the
builder, the advancement transaction and DM approval; Firestore controls who can change
features, not every rule in the catalog.

From Warlock 2 in 2024, Lessons of the First Ones can grant Skilled once.
Choose three new skill or tool proficiencies in the invocation panel. They
are distinct from any Human or level-up grants, including a Skilled feat
selected on the same step. Swapping the invocation removes only this training.
Undo restores the original choices. A swap cannot strand Expertise on any
class without the underlying proficiency. A legacy marker with no choices
can remain inactive or be completed on a Warlock advancement. The single-class
Builder also supports editing and reselecting the choices.

The sheet assumes the book is carried. Changing its contents after a rest, copying
extra rituals, familiars in combat, push distances, pact weapon effects,
Savage Attacker via Lessons and other conditional effects remain table-managed.
The 2014 selector treats duplicate invocations as one option rather than stacking them.
Run `tests/invocations.test.ts` and `tests/lessons.test.ts` with the TypeScript hooks,
then `scripts/invocations-e2e.mjs`, `scripts/invocations-builder-e2e.mjs`,
`scripts/lessons-e2e.mjs` and `scripts/lessons-builder-e2e.mjs` with the local
Auth/Firestore emulators and Vite.

## Sorcerer Metamagic

| Source | Known at Sorcerer levels | Exchange on a Sorcerer level |
| --- | --- | --- |
| SRD 5.1 pp. 42–44 | 2 at 3, 3 at 10, 4 at 17 (8 options) | None |
| SRD 5.2.1 pp. 65–67 | 2 at 2, 4 at 10, 6 at 17 (10 options) | Up to one, including at a milestone |

The builder and guided advancement store class-local `Name (Metamagic)` tags.
Rebuilds can retain incomplete legacy choices without silently assigning new ones.
The sheet spends Sorcery Points in a transaction against the current Sorcerer
track, even for a spell from another class. Enter the actual grade for 2014
Twinned Spell (minimum cost 1); the 2024 option costs 1. Spending does not cast
a spell. Eligibility, targets, rerolls, combinations and turn timing remain
table decisions. In particular, a spent Innate Sorcery use does not prove it
is active; for Arcane Apotheosis, skip the debit for the free option.
Tests: `tests/metamagic.test.ts` and `scripts/metamagic-e2e.mjs` with the same
isolated emulators as the Warlock tests.

## Bard Magical Secrets

| Source | New choices | Exchange on Bard level-up |
| --- | --- | --- |
| SRD 5.1 pp. 11–13 | Two at Bard 10/14/18, including cantrips, from any SRD class. They use spells known; grade caps 5/7/9. | One leveled spell back to the Bard list. |
| SRD 5.2.1 pp. 31–33, 35 | From Bard 10, prepared increases can use Bard, Cleric, Druid and Wizard lists. No bonus pair. | One prepared spell from those lists; independently, one Bard cantrip for another. |

The builder and free editor check whether off-list choices fit the historical
grade and count limits. They reconstruct a possible allocation, not an actual
acquisition history: ordinary Bard-list picks need no provenance tag. The
wizard also checks the current Bard step, not total multiclass slots. College
of Lore choices remain separate; no new persisted fields or migration.
Custom spells do not have a verified class history. See
`tests/bard-secrets.test.ts`, `scripts/bard-secrets-e2e.mjs` and
`scripts/bard-lore-e2e.mjs` (local emulators only).

## Editing advanced characters

For an unchanged build the editor retains the stored scores, including
level-up and boon points. Moving 2024 background bonuses with the same base
scores carries forward the existing gains. Changing class, level or base
scores is a rebuild, not guided advancement. The editor cannot reconstruct
an individual feat history from a legacy character's final scores alone.
Run `scripts/advanced-edit-e2e.mjs` against the local emulators.

## Feat eligibility and Spell Recall

The level-up picker checks prospective class features across all tracks, but
uses total level for Epic Boons. Styles acquired through feats and class choices
share ownership. SRD 5.1 pp. 24, 31, 36 define distinct Fighter, Paladin and
Ranger lists. Conditional effects are still adjudicated at the table.

Boon of Spell Recall (SRD 5.2.1 p. 88) needs the Spellcasting feature; Pact
Magic alone does not qualify. Roll once for each cast using a slot of grade
1–4, including upcasts. A matching d4 preserves the slot, not the cast count.
The die is rolled before retryable writes and shown only after a successful
cast. No roll is made for a ritual, a slot-free grant or a cantrip. Check
`tests/feat-eligibility.test.ts` and `scripts/epic-boon-e2e.mjs`.

## Blessed Strikes and Elemental Fury (2024)

SRD 5.2.1, Cleric and Druid. At class level 7, choose one permanent
option for that class in the Builder or during advancement. A Cleric/Druid
can make both choices independently. Older sheets without a choice keep
working and may fill the gap when editing that class or gaining a level in it.
The 2014 rules do not use these options.

- Divine Strike (Cleric) and Primal Strike (Druid) add separate typed damage
  rolls under Actions. Their 1d8 becomes 2d8 at Cleric 14 or Druid 15.
  Critical rolls double these dice. The player confirms a qualifying hit
  and observes the once-on-your-turn limit; the app does not infer a hit.
- Potent Spellcasting adds the current Wisdom modifier to supported damage
  rolls for that class's cantrips, not Magic Initiate or another class.
  At Cleric 14 the sheet displays the optional temporary HP amount; apply it
  manually to the chosen recipient after dealing damage. At Druid 15,
  cantrips with a range of at least 10 feet gain 300 feet. Self and Touch
  stay unchanged. Spare the Dying scales with total level before the bonus.

Choice checks run in the client on advancement retries and DM edit approval.
They are not new server-side restrictions on free-form feature strings.
Tests: `tests/class-power.test.ts`, `tests/power-effects.test.ts` and
`scripts/class-power-e2e.mjs`.

## Deliberate limits

This is a guided SRD workflow, not a complete automated VTT rules
implementation. Only the listed effects are automated. Counters automate recovery, not eligibility or action costs. Feats,
invocations and many class/subclass choices still require manual adjudication
(see above for Weapon Mastery and other supported features). Land's Aid, Nature's Ward and Nature's Sanctuary are not automated.
Elective additional spells outside the guided workflows and
most class/species/feat spell grants and free uses are not derived by this
workflow. The 2014 ordinary spell exchange does not currently exchange Lore
bonus spells. Imported/homebrew requirements are not automatically validated.
The Rules page filters bundled and imported entries by active edition. Rules,
monsters and items link to the official SRD landing page rather than mixing
editions. The 2014 sheet leaves fighting style bonuses,
  situational weapon properties, special effects (such as Net restraint), and
  other conditional damage to the players. The attack panel uses the better
  ability for finesse, and does not infer a Monk's armor or shield from inventory. Campaign custom rest settings
override solo edition defaults.

Imported options are filtered by known edition source codes; unknown homebrew
sources fit either edition. Users remain responsible for their imported content.
Only SRD data is bundled, with attribution on the About page.

## Circle of Spores private import

**Source:** Wizards of the Coast, [Tasha’s Cauldron of Everything (2020), Druid](https://www.dndbeyond.com/sources/dnd/tcoe).
Import via **Inhalte** only if you have permission to use the material in Tavern Tool. Private
storage does not grant rights, and the app does not download, export, or verify your D&D Beyond purchases.
No paid rule text or import file is shipped. The test fixture contains invented placeholder text.

The narrow 5etools-compatible import requires a `subclass` entry for `Circle of Spores` / `Spores`,
source `TCE`, parent `Druid` / `PHB`; the corresponding `subclassFeature` records in the same file;
and its fixed `additionalSpells` metadata. This is not a generic importer for arbitrary dependency
files, inline feature records, UA, or the `GGR` printing. Older packs must be reimported to obtain the
new metadata. The parser recognizes the declared source and schema; it cannot authenticate ownership.

Builder and guided level-up offer the same legacy subclass starting at Druid 2 (2014) or Druid 3
(2024), as described in the [official 2024 compatibility notes](https://www.dndbeyond.com/forums/d-d-beyond-general/release-issues-support/204813-players-handbook-issues-and-support-thread).
The sheet shows the private feature details at their effective unlock levels (entry features, then 6,
10 and 14). It adds the bonus cantrip and the always-prepared spells at Druid levels 3, 5, 7 and 9
without spending class picks, using the active edition’s SRD spell definitions and normal spell
slots. No unlicensed spell descriptions are fetched or copied.

Solo play or a campaign that allows imported content is required. The character stores only the
chosen pack reference, not its text. Other campaign members, including the DM, do not gain access to
that pack. A character can join an imports-disabled campaign, but retains only its saved subclass
reference there: its private features and automatic grants are inactive. Removing the pack or disabling
imports also suspends those grants without rewriting the sheet, including any overlapping ordinary
spell preparation. A same-named import does not replace the pack; existing characters are never
silently converted.

Halo reactions and saves, Symbiotic Entity and its Wild Shape cost, bonus damage and temporary HP,
Fungal Infestation uses and summoned creatures, Spreading Spores zones, and Fungal Body immunities
and critical-hit exceptions are adjudicated at the table. The app does not alter combat state for
these features.

## Magic Initiate (2024 Origin Feat)

The [SRD 5.2.1](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf)
(pp. 83, 87; Wizards of the Coast LLC, CC-BY-4.0) gives Acolyte the Cleric list and Sage the
Wizard list. In the background step choose Intelligence, Wisdom or Charisma, two distinct
cantrips, and one 1st-level spell from that list. Existing 2024 sheets can choose in the Spells
tab without losing regular spells or sending an edit request. No choices are made automatically.

The feat has a dedicated spell section even for characters with no spellcasting class. Its
1st-level spell is always prepared and can be cast once without a slot per long rest, or via
a spell slot when available. Short rests do not restore the use. Individual rests respect the
campaign's rest permissions; the DM's party long rest also restores it. A spell may appear
under both sources: each row uses that source's own attack modifier and save DC, and the feat
does not consume class spell picks, spellbook entries, or preparation slots. Guided level-up
can replace one feat spell with a different spell from its list of the same level.

### Human Resourceful (SRD 5.2.1)

A revised Human gains Heroic Inspiration on completing a Long Rest. The sheet
and DM party rest use the same eligibility check. Inspiration does not stack.
A Short Rest or a 2014 Human never gets this grant. With Rest recovery off,
the DM checklist writes nothing and the sheet starts with no effects selected.
Choosing only HP does not grant Inspiration. An explicitly confirmed full rest
includes the grant. Passing surplus Inspiration to another character and
choosing when to spend it remain player decisions, separate from Bardic Inspiration.

Tests: resourceful.test.ts, party-rest-manual.test.ts and scripts/resourceful-e2e.mjs.

### Human Versatile (SRD 5.2.1, pp. 83, 86–87)

New 2024 Humans choose an extra Origin feat in the background step. This grant
is separate from Skillful and the background. Existing single-class Humans can
add it when editing; unrelated edits do not force a migration. Campaign edit
restrictions apply. The 2014 rules are unchanged.

- Alert adds proficiency to initiative once. Initiative trading stays with the table.
- Savage Attacker offers two weapon damage rolls after a hit (see below).
- Skilled records three distinct skills or tools. Skills contribute to checks
  and Expertise eligibility. Keep track of variable tool training separately.
- Magic Initiate offers Cleric, Druid and Wizard, excluding the background list.
  Each grant uses its own ability and free cast even when both grant the same
  spell. Level Up offers one optional same-grade exchange per grant on each
  character level, including multiclass entry. This interprets Spell Change
  separately for each acquisition of the repeatable feat. The list, ability
  and spent free cast stay with the grant. Resetting one choice does not
  cancel the other. The summary identifies both sources before saving.

### Savage Attacker (SRD 5.2.1, p. 87)

A 2024 Soldier, Human with the Versatile selection, Warlock with the
corresponding Lessons of the First Ones invocation, or character with the
feat on an active class track can use this once per turn. Multiple grants
do not stack. It is not a 2014 option.

After a weapon hit, roll damage from the sheet. With roll benefits on,
the option starts enabled and the higher set is suggested. Either complete
set can be selected. With benefits off or on a solo sheet, opt in before
rolling and choose a set yourself. The weapon dice alone are rolled twice;
the modifier and extra damage count once. A critical hit compares two
sets of the doubled weapon dice. Graze, spells and unarmed strikes do not
trigger this feature. The separate Cleave damage shortcut remains manual.

Drawing consumes the use. Closing the choice keeps the selected set or, if
none is selected, the first set. It never offers a redraw. One damage event carries the discarded dice too.
The sheet does not infer a hit or the start of another turn. Select
**New turn** when the turn changes. This reminder is local to the current
session, not shared between devices or saved on the character.

Tests: `savage-attacker.test.ts`, `savage-attacker-play.test.ts`,
`scripts/savage-attacker-e2e.mjs`.

### Additional Magic Initiate grants (SRD 5.2.1, pp. 70–75, 87)

At a feat step in guided advancement, choose any unused list. A Warlock
can also take Magic Initiate once through Lessons of the First Ones from
Warlock level 2, including in the Builder. Each of Cleric, Druid and Wizard
can be taken only once across all sources. A later grant belongs to the
acquiring class and level or invocation, not the class currently advancing.
Replacing the invocation removes only its spells. Free uses for later grants
are keyed by list and are not refunded on a swap or rebuild. Legacy bare
feature names do not supply automatic spells. Retrofitting multiclass sheets
and assigning historical feats in high-level creation remain manual.

A structural edit with later grants writes a timestamp-only check to the
reserved `history/initiates` document in the same Firestore transaction. Its
rule validates the before/after grants separately from class progression,
keeping each evaluation within the expression budget. Neither write can
succeed independently. It has no activity timestamp (`at`), so history
queries omit it and the existing subcollection cleanup still removes it.
Casts and rests do not require this additional write.

Browser checks: `scripts/later-initiate-e2e.mjs`, `scripts/human-origin-e2e.mjs`,
`scripts/human-spells-e2e.mjs`, `scripts/human-swap-e2e.mjs` and `scripts/magic-initiate-e2e.mjs`.

## Skilled at level-up (2024)

SRD 5.2.1, p. 87. In place of a qualifying ability increase, choose Skilled
and three distinct proficiencies in any mix of skills and tools. Each repeat
has its own class-level record plus one ordinary feat marker, so campaign
feat restrictions still apply. The granting class owns the record. Changing
the draft back to an ability increase discards the feat from the review and
save. On multiclass sheets, the class level determines eligibility and total
level determines the proficiency bonus.

Trained skills count for checks, passive scores, later Expertise and further
multiclass training. Existing base proficiencies, fixed background choices,
Human Versatile, earlier recorded grants, secondary class picks and recorded
instruments are excluded from the available choices. Tool training is not
inventory. Variable choices not stored as proficiencies, such as a gaming
set, still require table review. The Builder retains earned grants on a
same-class edit and drops grants above a rebuilt level. DM approval rechecks
training conflicts and lost Expertise prerequisites.

Unqualified legacy markers do not grant any automatic picks. As for styles, Firestore controls the feature list
as a whole; the client validates the internal records. Covered by
`tests/skilled.test.ts`, `scripts/skilled-e2e.mjs` and
`scripts/advanced-edit-e2e.mjs` with demo accounts only.

## Verification

- `npx tsc -b` / `npm run build`
- `node --import ./tests/ts-hooks.mjs --test tests/*.test.ts`
- The SRD spell generators refresh the Firestore Lore, Savant and Magic Initiate catalogs. Check them with
  `node scripts/gen-lore-rules.mjs --check`, `node scripts/gen-savant-rules.mjs --check`, and
  `node scripts/gen-initiate-rules.mjs --check`; the Weapon Mastery allowlist with `node scripts/gen-mastery-rules.mjs --check`.
- `npm run test:rules`
- `node --test tests/ruleset-migration.test.mjs`
- With isolated emulators: `firebase emulators:start --only auth,firestore --project demo-tavern`.
  Start Vite on port 8080 with `VITE_USE_EMULATOR=1`, then run
  `node scripts/ruleset-e2e.mjs <artifact-dir>`, `node scripts/druid-spores-e2e.mjs <artifact-dir>`,
  `node scripts/druid-land-e2e.mjs <artifact-dir>`, `node scripts/bard-lore-e2e.mjs <artifact-dir>`, and
  `node scripts/evocation-savant-e2e.mjs <artifact-dir>`.
  Run `node scripts/fighter-champion-e2e.mjs` for signed-in attack, damage, check and initiative rolls;
  run `node scripts/magic-initiate-e2e.mjs <artifact-dir>` for 390px/1440px feat flows and
  `node scripts/equipment-mastery-e2e.mjs <artifact-dir>` for starting equipment (2024 Fighter A, 2014 Wizard (a)/(b))
  and Weapon Mastery (builder, attacks, level-up, Long Rest swap in a DM campaign). Builder flows in the e2e scripts
  complete the equipment step with `scripts/builder-equipment.mjs`.
  Never point these scripts at production.
  Stop the emulators without exporting data to discard the test users and documents.

Pages now load as separate route chunks. The 2014 catalog is a separate production
chunk and is not fetched by the dice page; edition references load it on demand.
Campaign joining still references it statically, so visiting that flow may fetch
the catalog even before choosing an edition.

### Ranger: Hunter

- [SRD 5.1, pp. 37–38](https://media.dndbeyond.com/compendium-images/srd/5.1/SRD_CC_v5.1.pdf#page=37): choose one option at each of levels 3, 7, 11 and 15. These selections are permanent; choices for tiers lost in a rebuild are dormant rather than cleared.
- [SRD 5.2.1, p. 61](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page=61): choose Hunter's Prey at level 3 and Defensive Tactics at level 7. Hunter's Lore and the level 11 and 15 features are fixed. Either or both choices can change when completing an individual Short or Long Rest on the character sheet. If self-rests are disabled, the DM can make the choices from the individual character's sheet. The bulk campaign rest does not make or unlock choices; use the individual rest instead when a Hunter wants to swap.
- Secondary 2024 Hunters use **Ranger level**, not total level. The same individual rest dialog saves choices on the Ranger track and preserves other classes. A changed secondary selection must cover all unlocked groups. The Land Druid's Natural Recovery and terrain swaps remain separate UI alternatives, as do Wizard cantrip and mastery exchanges. See `scripts/secondary-hunter-e2e.mjs`.
- The builder and guided level-up collect choices. Starting Hunters without them can fill the missing options without rerunning advancement. Combat triggers, targets, timing and damage application are adjudicated at the table; the Colossus Slayer buttons only roll the chosen damage dice.

## 2014 custom backgrounds

[SRD 5.1, pp. 58–61](https://media.wizards.com/2023/downloads/dnd/SRD_CC_v5.1.pdf#page=60)
(Wizards of the Coast LLC, CC BY 4.0) provides the customization rule and one sample,
Acolyte. **Eigener Hintergrund** requires a distinct name, two skills not already
granted by class or race, two languages or tools, two traits, an ideal, a bond and a flaw.
The SRD path uses standard languages and *Shelter of the Faithful*. The picker
excludes Common and the race's fixed language. Players must account for other
languages and tools they already know, including optional racial picks.

No additional sample backgrounds are bundled. For a tool from another sample,
a campaign language or a negotiated feature, supply your own short text and
confirm GM agreement. These notes grant no automatic effects. Campaigns with
Homebrew off only offer the SRD path; a background allowlist hides customization
entirely, as does 2024. The campaign join check recognizes a complete SRD
customization rather than treating its name alone as Homebrew.

Creation uses the Acolyte package and 15 gp alongside class equipment, or
class starting wealth **instead of both**. Edits never reissue gear. Renaming or switching backgrounds preserves earned
feature choices, final scores (including ASIs), HP and AC when the class,
level, subclass, race and score allocation stay unchanged. The sheet
displays the details under Hintergrund. Switching away removes both
`backgroundSkills` and `customBackground`. Firestore locks these fields
like the background name; in locked campaigns the player submits changes
for DM review. The builder and approval transaction validate choices; the
database rules enforce the edit lock, not the content of free text.

Regression: `node --import ./tests/ts-hooks.mjs --test tests/custom-background.test.ts`
and `node scripts/custom-background-e2e.mjs <output-directory>` with the isolated
demo-tavern emulators (Auth 9099, Firestore 8089) and emulator Vite on port 8080.

## Ordinary cantrips and Mystic Arcanum

SRD 5.2.1: on a further Bard, Cleric, Druid, Sorcerer or Warlock level,
the wizard offers one optional exchange for a cantrip from that class list.
Only the advancing track's ordinary picks are considered. Benefits such as
Tome, Lore and Magic Initiate are separate. Changing a cantrip does not spend
the leveled exchange. Invocation prerequisites apply to the final set.
The 2014 rules do not offer this exchange. A revised Wizard may instead
replace one ordinary Wizard cantrip during an individual Long Rest (SRD
5.2.1, Wizard, Spellcasting). The sheet locates the Wizard track independently
of the visible spell tab. The transaction rejects stale lists and preserves
prepared spells and grants. An owner with permission or a DM can make the
choice. Bulk party rests only reset resources. Where several special rest
actions apply, the sheet offers the Wizard exchange **or** the existing
class action, not both in one rest. Imported cantrips outside the SRD list
are retained but cannot be exchanged by this picker.

Both SRDs grant Mystic Arcanum at Warlock levels 11, 13, 15 and 17 (grades
6–9). Feature tags on the Warlock track hold the choices separately from
Pact Magic. Guided advancement keeps existing 2014 choices and permits one
same-grade replacement per revised Warlock level. A rebuild is distinct from
advancement and subject to campaign approval. A slot-free cast uses the existing
grade counter, not a new pool; swapping spells cannot refresh the counter.
A Long Rest restores it. No automatic backfill: older characters can complete
choices during advancement or, for a primary Warlock with edit permission,
on the spell panel. Locked single-class rebuilds go through the DM.

## Divine Order and Primal Order (2024 only)

SRD 5.2.1, Cleric and Druid, level 1. New characters and first multiclass
entries select one role. The choice lives in that class's feature list.
Existing sheets without a choice can defer it or fill it in on their next
class level or in the single-class builder. An existing role stays fixed.

- Protector and Warden grant Martial Weapon proficiency for revised rolls.
  Explicit custom-item overrides still win. Heavy (Protector) and Medium
  (Warden) Armor training appears on the sheet; restrictions for wearing
  armor without training remain table-adjudicated. Training adds no AC.
- Thaumaturge and Magician add one ordinary class cantrip, eligible for later
  exchanges. They add the effective Wisdom modifier (minimum +1 per role)
  to Intelligence checks for Arcana and Religion or Arcana and Nature,
  respectively. A character with both adds both bonuses to Arcana only.
- Regression checks: class-order.test.ts and signed-in druid-land,
  druid-spores and cantrip-swap E2Es. The SRD class tables stay unchanged;
  the relevant track's role augments its ordinary cantrip allowance.

## Background ability increases (2024)

SRD 5.2.1, Character Creation, Adjust Ability Scores. Each background lists
three eligible abilities. Choose +2 and +1 on distinct abilities, or +1 on
all three. The builder requires a complete allocation and rejects creation
scores above 20. A homebrew background with a wider pool still grants only
three points. The 2014 species allocation is separate.

The builder stores the three +1 choices in the existing abilityBonus map.
Editing an unchanged build keeps its scores; moving only the origin bonuses
keeps subsequent gains when they fit. If a move lowers an earned epic
score, abilityBonus.earnedCeiling remembers that score for that ability
only, so reversing the move can restore it. Rebuilding at a different
level clears this allowance. Old sheets may keep an incomplete
allocation. Sheets with only final scores use manual editing instead of
receiving background bonuses a second time.

## Blessed Warrior and Druidic Warrior (2024)

SRD 5.2.1, Paladin and Ranger, level 2 (pp. 54 and 59). A new build at or
above class level 2 or a guided step to 2 requires a Fighting Style choice.
Instead of a style feat, Blessed Warrior grants two distinct Cleric cantrips
as Paladin spells (Charisma); Druidic Warrior grants two distinct Druid
cantrips as Ranger spells (Wisdom). On a later level in the same class,
keep both or exchange one on the same list. This does not exchange the style.

The granting class owns its style and cantrip tags in its existing features
list. No migration or additional preparation slots are needed. Older sheets
can supply missing choices when editing or advancing the class; unrelated
edits can defer them. Cast from the corresponding class tab. These cantrips
are excluded from new Pact of the Tome choices. The guided client rechecks
changes during advancement and edit approval; Firestore restricts the feature
list as a whole, not individual tag semantics. No changes to SRD 5.1 styles.

Signed-in emulator coverage: `scripts/warrior-builder-e2e.mjs`,
`scripts/warrior-style-e2e.mjs` and `scripts/ranger-hunter-e2e.mjs`.

## Fighter and Champion styles

SRD 5.1 pp. 24–25 and 5.2.1 pp. 47, 49, 87–88. A new Fighter selects a
style at Fighter 1, including on multiclass entry. Champion adds a distinct
choice at Fighter 10 (2014) or Fighter 7 (2024). Guided advancement permits
replacing the initial 2024 Fighter choice on a further Fighter level, not on
another class's level. The Champion choice and styles taken as feats are
separate. A released style is eligible for the new Champion grant.

Style tags stay on the granting class. Older sheets without a recorded
choice can defer completion. A single unqualified style on an older
high-level Champion is not automatically considered exchangeable. A
rebuild below that threshold asks for a fresh first choice if its origin
was ambiguous. If all supported styles are already owned, a notice
replaces the impossible mandatory pick. Style descriptions are reminders, not automated bonuses.

## Cleric Channel Divinity (2024)

SRD 5.2.1, Cleric and Life Domain. Actions spend one Cleric use, independent
of a Paladin pool. Divine Spark rolls 1/2/3/4d8 at Cleric 2/7/13/18 plus
Wisdom; damage shows the rounded-down result for a successful Constitution
save. Life Domain 17 maximizes Spark healing only. Turn Undead offers an
optional single Sear Undead roll from Cleric 5 for all failed Wisdom saves.
Life Domain 3 adds the Preserve Life pool and per-target cap. Save DC uses
total proficiency and Wisdom. Targets, save outcomes, HP distribution and
conditions remain table decisions. No automatic self-healing. Counter boxes
remain available for corrections; 2014 retains its shared manual tracker.

Tests: `cleric-channel`, `channel-result` and `scripts/cleric-channel-e2e.mjs`.

## Paladin Lay on Hands

Both editions use the existing Long Rest pool (5 points per Paladin level,
including secondary Paladins). Self-healing updates HP with the spend and
clears death saves when healing from zero. Other targets record their own HP.
Conditions, diseases, poisons and target eligibility are adjudicated at the
table. Manual counter corrections remain available.

- SRD 5.1: Action. Heal OR cure diseases and neutralize poisons for 5 points
  each, including multiple cures. No effect on undead or constructs.
- SRD 5.2.1: Bonus Action. Healing can accompany removing Poisoned. Restoring
  Touch at Paladin 14 adds Blinded, Charmed, Deafened, Frightened, Paralyzed
  and Stunned. Removing each condition costs 5 additional points.

Tests: `lay-on-hands` and `scripts/lay-on-hands-e2e.mjs`.

## Bardic Inspiration

SRD 5.1 and SRD 5.2.1: the Actions picker spends a use without rolling
the recipient's die. The recipient tracks the die, its timing and its use.
Bard levels 1/5/10/15 grant d6/d8/d10/d12 respectively. Both editions
refresh on a Long Rest and also on a Short Rest from Bard 5.

- 2014: hearing required, 10 minutes, before the result is declared.
  Superior Inspiration at Bard 20 restores one use when empty.
- 2024: sight or hearing, one hour, after a failed D20 Test. From Bard 5,
  Font of Inspiration can spend one ordinary or Pact slot to regain one
  spent use without casting. Superior Inspiration at Bard 18 restores
  spent uses up to two available, never above the pool maximum.

Initiative recovery requires manual confirmation on the initiative roll.
Giving a die never edits another character. College of Lore actions use the same pool (below). Tests: `bardic-inspiration` and
`scripts/bardic-inspiration-e2e.mjs`.

## College of Lore rolls

SRD 5.1 and 5.2.1: Cutting Words (Bard 3) rolls a die to subtract from
another roll. The table checks reaction timing and target restrictions.
Peerless Skill (Bard 14) adds the die to an ability check in 2014, or a
failed ability check or attack roll in 2024. The player applies the modifier
to the original roll. Neither feature changes the recipient's sheet.

For revised Peerless Skill, enter the positive shortfall to retain the use
automatically if the bonus is insufficient. Leave it blank for a hidden DC;
the use is spent and can be restored manually on failure. A single die is
generated outside transaction retries and announced only after validation.
Tests: `bardic-inspiration` and `scripts/lore-inspiration-e2e.mjs`.

## Second Wind and Fighter tactics

SRD 5.1 and 5.2.1: the one-click Bonus Action rolls 1d10 plus Fighter
level, spending one use and updating HP together. The sheet respects
the current HP cap and clears death saves on recovery from zero. The
existing counter boxes are for manual corrections, not healing.

- 2014: one use per Short or Long Rest.
- 2024: recover one use on a Short Rest, all on a Long Rest. From Fighter
  2, Tactical Mind can instead add 1d10 to a failed ability check without
  healing. Enter the shortfall to retain the use on a continued failure.
  With a hidden DC, leave it blank and manually restore the use on failure.
  From Fighter 5, Tactical Shift displays half the sheet Speed for optional
  movement after the Bonus Action only. Movement stays with the table.

Tests: `second-wind`, `scripts/second-wind-e2e.mjs`, `scripts/class-resources-e2e.mjs`.

## Action Surge and Indomitable

Both editions use Fighter level, including on secondary tracks. Action Surge
grants an additional action on the Fighter's turn from level 2, twice per
Short or Long Rest from level 17 but still only once per turn. Only the
2024 edition excludes the Magic action. The sheet spends a use; players
handle turn timing and which action they take.

After a failed ability-based saving throw, choose the save under Indomitable.
The new roll must stand. It uses the regular sheet modifiers (including
equipment, total-level proficiency and exhaustion) plus Fighter level only
in 2024. The pool grants one, two or three uses per Long Rest at Fighter
9, 13 and 17. Players confirm the initial failure and apply situational
effects themselves; death saves are not part of this picker. Live sheets
validate the counter before announcing a result. Counter boxes still allow
manual corrections.

Sources: SRD 5.1 and 5.2.1, Fighter. Tests: `fighter-actions`,
`scripts/fighter-actions-e2e.mjs`, `scripts/class-resources-e2e.mjs`.

## Champion turn starts and death saves

SRD 5.1 and 5.2.1: Fighter (Champion), Death Saving Throws and Exhaustion.
Under Actions, click each benefit once at the start of the applicable turn.
The sheet does not infer a new turn from page loads or the initiative tracker.

- Both editions: Survivor at Champion 18 heals 5 + effective Constitution
  modifier at 1 HP through half the effective maximum, ignoring temporary HP.
- Revised: Heroic Warrior at Champion 10 grants missing Heroic Inspiration
  at the start of a combat turn. At Champion 18, Defy Death offers Advantage
  on death saves under the roll benefits policy below. The kept 18–20 still
  restores 1 HP even when the player declines Advantage. An 18 or 19 is not
  logged as a natural 20.
- Death saves use the kept die for natural effects and the modified total
  for DC 10. Generic active item save bonuses apply, not ability-specific
  bonuses. Legacy exhaustion 3–5 imposes disadvantage; revised exhaustion
  subtracts twice the level. Exhaustion 6 precludes a roll.
- Three successes mark Stable on existing sheets (three filled boxes,
  failures cleared); healing from zero clears the counters. See the HP dialog below for damage at zero and massive damage.
- Live sheets commit the result before announcing it. A campaign that marks
  death saves private receives no shared roll-log entry for that save. The
  roller still sees the result, and sheet readers still see HP and counters.
  This does not create a separate private log for the DM.

Tests: `champion-survival`, `survival-play`, `scripts/champion-survival-e2e.mjs`.

## Damage and stabilization

SRD 5.1 pp. 97–99 and 5.2.1 pp. 17–18. Tap the HP panel. Enter the final
damage for **one** source after applying reductions. Temporary HP absorb
damage before HP loss. Dropping from positive HP to zero does not itself
mark a failed save; remaining damage at least equal to the effective HP
maximum is fatal. At zero, a hit adds one failure (two on a critical hit)
and ends stability. Damage equal to or above the maximum at zero is fatal.
The sheet treats damage taken at zero as a trigger even when temporary HP
absorb the entire loss. Use corrections for a different table ruling.

After a successful check or other stabilizing effect, choose Stabilisieren.
The helper makes the Medicine check; the sheet does not roll it for them.
The three-success marker pauses further saves. Recovery after 1d4 hours
is timed by the table. Temporary HP replace the old value without healing.
HP setzen sets an absolute value and clears the save markers for corrections
or revival; it does not remove exhaustion. Regular healing in this dialog
does not revive a dead character. Changes use the opening HP snapshot and
reject stale submissions. Other effects such as death prevention, resistance,
and knockouts remain with the table.

Tests: `hit-point-change`, `scripts/hit-point-change-e2e.mjs`.

## Large Form

Revised Goliaths unlock Large Form at total character level 5, even without
a saved ancestry choice (SRD 5.2.1, p. 86). Confirm enough space for Large
before spending the Bonus Action. While active, the sheet adds 10 ft before
Exhaustion and grants Advantage on Strength checks, including Athletics
(a campaign roll benefit, see Trait advantage).
This does not stack with another source of Advantage, affect saves or attacks,
or rewrite base Speed. Map footprint and elapsed game time are manual.

End the form without an action after ten game minutes or earlier. The state
persists across reloads. A rest of at least ten minutes ends the effect;
for five-minute Epic Heroism rests, track the remaining time at the table.
Only a Long Rest renews the use. Manual counter corrections clear the active
effect. Rebuilding out of eligibility also ends the effect without a refund.

Tests: `large-form`, `class-resources`, `campaign-multiclass`, `pending-edits`,
`multiclass-rules`, `scripts/large-form-e2e.mjs`.

## Dragonborn: Draconic Ancestry and Breath Weapon

New Dragonborn choose one of ten ancestors in the builder. Both editions use
the same stable feature marker (for example, `Draconic Ancestry: Green (Dragonborn)`).
Older sheets with no choice keep the manual counter and can choose later. Changing
ancestry does not refund uses. The Traits tab shows the corresponding resistance;
apply it manually before entering incoming damage.

- **2014 (SRD 5.1, pp. 5–6):** an action, once per Short or Long Rest. The ancestor
  determines the area and save. Green, Silver and White require Constitution; all
  others require Dexterity. Damage is 2d6, rising to 3d6, 4d6 and 5d6 at levels 6, 11 and 16.
- **2024 (SRD 5.2.1, p. 84):** replace one attack of the Attack action on your turn.
  Choose a 15-foot cone or a 30-foot line (5 feet wide) each time. Dexterity save;
  1d10, rising to 2d10, 3d10 and 4d10 at levels 5, 11 and 17. Uses equal Proficiency
  Bonus and recover on a Long Rest.

The sheet uses total character level and effective Constitution for DC
(8 + Constitution modifier + Proficiency Bonus). Each use rolls damage once and
shows half damage rounded down on success. Players resolve targets, saving throws
and damage application. See `tests/dragonborn.test.ts`, `tests/pending-edits.test.ts`,
`tests/roll-text.test.ts` and `scripts/dragonborn-e2e.mjs`.

## Dwarves: Stonecunning and Dwarven Toughness

- **2014 Hill Dwarf (SRD 5.1, pp. 3–4):** The separate Stonecunning button
  under Skills rolls Intelligence (History) for the origin of stonework.
  Double the total Proficiency Bonus replaces ordinary proficiency, Expertise
  or Jack of All Trades. Equipment and Exhaustion still apply. This check
  has no use limit and does not change ordinary History.
- **2024 Dwarf (SRD 5.2.1, p. 84):** In Actions, confirm a Bonus Action to
  gain Tremorsense (60 ft, ten minutes). Uses equal total Proficiency Bonus
  and reset on a Long Rest. Track time and contact with natural or worked
  stone at the table. The DM adjudicates shared surfaces or liquids, not
  the map. Tremorsense is not sight and does not detect airborne targets.

Both receive one extra maximum HP per character level, including the first
and levels in other classes. A same-class, same-level rebuild adjusts the
stored maximum by the change in species and subclass bonuses and the change
in Constitution modifier times level. This preserves existing HP rolls and
table adjustments, subject to a minimum maximum of one HP. Existing records
are not recalculated on load.

Tests: `stonecunning`, `dwarven-toughness`, `roll-text`, `class-resources`,
`campaign-multiclass`, `multiclass-rules`, `scripts/stonecunning-e2e.mjs`,
`scripts/dwarven-toughness-e2e.mjs`.

## Halfling sheet rolls

SRD 5.1 Lightfoot Halfling and SRD 5.2.1 Halfling (p. 86): the Saving
Throws panel controls rerolls on attacks, checks, skills, initiative and
saving throws, including death saves. With campaign roll benefits on,
Luck starts enabled and the player can decline it. With benefits off,
the player can opt into a single roll. Solo sheets start with Luck off.

Replace one natural 1 at most, even if both dice show 1. Keep the replacement
even on another 1. With Advantage or Disadvantage, compare the replacement
with the other original die. The log retains the discarded die. Only the kept
die determines the total and the death save outcome. A retried write uses the
same dice. Private death saves stay out of the shared feed.

Brave is a one-save choice: select it before rolling to resist fear.
Other automatic saves, the dice tray, movement through other creatures
and the conditions for hiding remain manual for these traits.

Tests: `halfling.test.ts`, `halfling-death-save.test.ts`, `scripts/halfling-e2e.mjs`.

## Trait advantage as a campaign roll benefit

Revised Champion Remarkable Athlete (Initiative and Athletics, Fighter 3),
Feral Instinct (Initiative, Barbarian 7, both editions) and active Large
Form (Strength checks and Strength skills) follow the campaign "rolls"
area. Solo, demo and campaigns with roll benefits on apply the Advantage
automatically on sheet initiative, ability checks and skills. With roll
benefits off the advantage is not applied; eligible characters get one
unchecked local checkbox below saving throws that grants Advantage on the
next eligible roll only. An ineligible roll leaves it armed; it clears
after use and on any change of character, campaign, policy or eligibility
(for example Large Form ending). Nothing is written to Firestore.
Modifiers, legacy Remarkable Athlete half proficiency, Exhaustion,
Disadvantage cancelling and the Monk and Persistent Rage prompts after
initiative stay unchanged. Tests: `trait-advantage-play.test.ts`.

### Death and Concentration saves

Defy Death and Eldritch Mind follow **Roll benefits and rerolls**. With the
switch on, the sheet applies an eligible benefit automatically. Solo and
demo play keep this default. With it off, players can opt in separately for
a death save or for a damage-triggered Concentration save. Neither choice
arms the other, and neither uses the checkbox for checks and Initiative.
The setting controls Advantage, not the saving throw DC, bonuses, or the
effects of the result. It never changes an earlier roll.
A character who loses campaign access must resolve Concentration saves
manually. This includes the choice to use Eldritch Mind. No roll is logged. A network error blocks
the write instead of assuming the character was removed.
See `scripts/defy-death-e2e.mjs` and `scripts/eldritch-mind-e2e.mjs`.

## Tiefling legacies

- **2014 (SRD 5.1, Tiefling):** Medium, Fire resistance, Charisma and
  Thaumaturgy. Infernal Legacy unlocks Hellish Rebuke at character level 3
  (always a level 2 spell, 3d10) and Darkness at level 5. Each has one use
  per Long Rest. Class slots cannot pay for these racial castings. A class
  spell with the same name still follows its own casting rules.
- **2024 (SRD 5.2.1, p. 86):** Choose Small or Medium, Intelligence,
  Wisdom or Charisma, and Abyssal, Chthonic or Infernal. The choice sets
  a resistance, an extra cantrip alongside Thaumaturgy, and two spells
  always prepared at character levels 3 and 5. Each can be cast once per
  Long Rest for free or with suitable spell slots. Existing unchosen
  sheets can defer all choices; no legacy is assumed.
- Both editions show 60-foot Darkvision. Applying resistance, resolving
  saves and checking the trigger for a reaction remain table decisions.

Tests: `tiefling*.test.ts`, `elf.test.ts` (shared casting transaction),
`multiclass-rules.test.mjs`, and `scripts/tiefling-e2e.mjs`.

## Gnome choices and spellcasting

- **2014 Rock Gnome (SRD 5.1, Gnome):** Use the separate INT, WIS or CHA
  buttons for advantage against magic only, including Indomitable. Ordinary
  saves do not assume magic. Tinker and Artificer's Lore remain manual.
- **2024 Gnome (SRD 5.2.1, p. 85):** INT, WIS and CHA saves get advantage
  automatically, even on sheets without a lineage choice. Both editions
  have 60-foot Darkvision. Select Forest or Rock and Intelligence, Wisdom or
  Charisma for spellcasting. Existing unchosen Gnomes may defer both.
- **Forest:** Minor Illusion and always-prepared Speak with Animals. Free casts
  use the character's total Proficiency Bonus per Long Rest. Slot and ritual
  casts are separate from that pool. Class and feat spells stay independent.
- **Rock:** Mending and Prestidigitation. Track clockwork devices, their
  selected effects and duration manually. No spells are added to 2014 Tinker.

Tests: `gnome*.test.ts`, `elf.test.ts` (shared casting transaction),
`multiclass-rules.test.mjs`, and `scripts/gnome-e2e.mjs`.

## Elf choices and spellcasting

- **2014 High Elf (SRD 5.1, Elf):** Perception proficiency and one Wizard
  cantrip using Intelligence. Half-Elf is a separate race.
- **2024 Elf (SRD 5.2.1, pp. 84–85):** Choose Insight, Perception or
  Survival, a lineage and Intelligence, Wisdom or Charisma. Drow gain
  120-foot Darkvision; Wood Elves have a base Speed of 35 feet. High
  Elves start with Prestidigitation. Replacing it after a Long Rest is
  not yet guided.
- The Spells tab separates species spells from class and feat choices.
  At total levels 3 and 5, each additional lineage spell is always
  prepared and has one independent free cast per Long Rest. Appropriate
  standard and Pact Magic slots still work. Spell effects and targets
  remain table decisions.
- Older sheets can defer the choices. Opening a sheet never migrates it.
  Locked builder changes require approval. No marker means no inferred
  spellcasting ability, cantrip or free casts.

Tests: `elf*.test.ts`, `multiclass-rules.test.mjs`, `scripts/elf-e2e.mjs`
and `scripts/elf-casts-e2e.mjs`.

## Draconic Flight

Revised Dragonborn gain Draconic Flight at total level 5 (SRD 5.2.1, p. 84).
No ancestry selection is required. In Actions, **Fly** spends a Bonus Action
and the single use per Long Rest, independently of Breath Weapon. While the
wings are active, Fly Speed follows current Speed, including Exhaustion.
Reloading preserves the effect without changing base Speed.

**End** retracts the wings without an action or a refund. Use it after ten
in-game minutes or upon becoming Incapacitated. The sheet automatically ends
flight at zero HP, at Exhaustion 6, on losing eligibility, or on completing a
rest of at least ten minutes. Track other causes of Incapacitation, elapsed
time (including five-minute Short Rests), altitude and falls at the table.
Correcting the resource box also clears the active effect.

Tests: `draconic-flight`, `hit-point-change`, `class-resources`,
`campaign-multiclass`, `pending-edits`, `multiclass-rules` and
`scripts/draconic-flight-e2e.mjs`.

## Giant Ancestry

New 2024 Goliaths select one of six ancestries during the species step
(SRD 5.2.1, pp. 85–86). The selection is stored in features, e.g.
`Giant Ancestry: Cloud (Goliath)`. Existing sheets without a clear choice
keep manual tracking; no ancestry is inferred. The shared use limit is
the character's Proficiency Bonus and refreshes on a Long Rest.

Cloud and Hill display the effect and spend one use. Fire and Frost roll
additional damage, with an optional critical hit. Storm rolls Thunder
damage. Stone rolls damage reduction with effective Constitution (minimum
zero); subtract it before entering damage. The player confirms triggers
and handles targets, teleportation, conditions, speed changes and applying
damage. See tests/giant-ancestry.test.ts and scripts/giant-ancestry-e2e.mjs.

## Adrenaline Rush

The 2024 Orc (SRD 5.2.1) can Dash as a Bonus Action and gain temporary HP
equal to the Proficiency Bonus. Both that amount and the number of uses
depend on total level, including multiclass characters. Either rest restores
all uses. The preview shows additional movement using sheet Speed adjusted
for Exhaustion; actual movement and other situational effects stay manual.
Keeping existing temporary HP and replacing them both spend a use. They do
not stack. Canceling spends nothing. With **Temporary HP grants** off,
spend the use and resolve temporary HP manually; Dash is unchanged.
See tests/adrenaline-rush.test.ts and
scripts/adrenaline-rush-e2e.mjs.

## Relentless Endurance

A Half-Orc (SRD 5.1) or Orc (SRD 5.2.1) can choose to stay at 1 HP when
damage would reduce positive HP to zero without instant death. The action
row opens the damage dialog without spending the trait. Confirm the choice
for this hit before applying damage. Changing the amount clears the choice.
If Relentless Rage is also offered, the sheet resolves one option per hit;
it does not chain a second option after a failed roll. Other table rulings
can use manual HP and resource corrections.

Spending the trait and changing HP commit together. Since the character
never reached zero, the ordinary concentration rules for damage still
apply. Only a Long Rest restores this use. See tests/relentless-endurance.test.ts
and scripts/relentless-endurance-e2e.mjs.

## Relentless Rage

In both editions, a Barbarian of class level 11 or higher can opt into a
Constitution save when damage would reduce positive HP to zero without
instant death. Apply resistance before entering damage. Temporary HP are
deducted automatically. Confirm that Rage is active for this damage source;
changing the amount clears the confirmation. End any stale concentration
first. Revised Heavy armor prevents the attempt.

The DC starts at 10 and rises by 5 with each attempt, successful or not,
until a Short or Long Rest. Success leaves 1 HP (SRD 5.1) or twice the
Barbarian level (SRD 5.2.1), capped at the effective maximum. Failure leaves
zero. Save modifiers and situational overrides match ordinary CON saves;
concentration-only benefits do not apply. The sheet commits HP and attempt
count together before announcing the roll. See tests/relentless-rage.test.ts
and scripts/relentless-rage-e2e.mjs.

## Concentration after damage

In the HP dialog, **Damage** resolves one damage source against the active
spell (SRD 5.1, Spellcasting: Concentration; SRD 5.2.1, Rules Glossary:
Concentration). Enter damage after reductions but before temporary HP.
The sheet uses the higher of 10 and half the damage rounded down, capped
at 30 in 2024 only. Reaching zero HP ends concentration without a roll,
even with the 2024 Ranger's Relentless Hunter. Otherwise that feature
protects Hunter's Mark from damage at Ranger level 13 or higher.

The Constitution save includes effective Constitution, recorded save
proficiency at total character level, supported equipment bonuses and
exhaustion. The 2024 Warlock's Eldritch Mind follows the roll benefits
policy for Concentration saves described above. Add other
modifiers and sources of advantage or disadvantage in the dialog; opposing
sources cancel. Natural 1 and 20 do not override the total. HP and spell
loss commit together; only a committed roll goes to the normal save log.
A changed spell, recast count or save input requires reopening the dialog.

With **Concentration saves on damage** off, the sheet still shows the DC,
bonus and roll mode. Neither outcome is preselected. Changing damage,
modifiers or policy invalidates a pending choice. The manual result and
damage commit together. This does not add a save when none is required
or change Relentless Rage. See `scripts/concentration-policy-e2e.mjs`.

HP corrections, healing and setting temporary HP do not trigger checks.
Resolve other causes of incapacitation, spells ending outside this dialog,
damage prevention and special exceptions at the table. Use the spell
tracker to end concentration manually.

Tests: `concentration`, `hit-point-change`, `scripts/concentration-e2e.mjs`.

## Monk initiative recovery

Rolling Initiative on an editable sheet offers a choice when recovery is
available. If the roll happened elsewhere, use **Initiative** in the Actions
tab next to Uncanny Metabolism or Perfect Self. This reopens the picker
without rolling initiative. The player confirms the timing and chooses at
most one recovery per initiative roll; separate encounters are not tracked.

- 2014 (SRD 5.1, Monk): Perfect Self at Monk 20 restores four Ki Points
  only when no Ki remains.
- 2024 (SRD 5.2.1, Monk): Uncanny Metabolism at Monk 2 restores all
  spent Focus Points once per Long Rest. The sheet requires a spent point
  for this recovery. Healing is Monk level plus the Martial Arts die
  (d6, d8 at 5, d10 at 11, d12 at 17), limited by maximum HP. A Short Rest
  restores points but not this use. With **Class self-healing** off, the
  same choice restores Focus Points and spends the use without rolling,
  changing HP or touching death saves. Roll the Martial Arts die and add
  the Monk level, then enter the healing in Change Hit Points.
- At Monk 15 in 2024, Perfect Focus instead restores just enough to reach
  four Focus Points if below four. It does not heal or spend Uncanny
  Metabolism and is available even after that feature has been spent.

These thresholds use Monk level, not total level. The action commits the
selected resource changes and any healing together before announcing the
roll. A stale selection must be reopened. Manual counters remain available
for table corrections.

Tests: `monk-initiative`, `scripts/monk-initiative-e2e.mjs`, `scripts/metabolism-healing-e2e.mjs`.

## Wholeness of Body

Open Hand Monks unlock **Heilen** in the Actions tab at Monk level 6,
including on secondary Monk tracks. The action requires positive HP and
room to heal. It never uses Ki or Focus Points.

- 2014 Way of the Open Hand (SRD 5.1 pp. 28–29): one action restores three
  times Monk level in HP, once per Long Rest. No dice are rolled.
- 2024 Warrior of the Open Hand (SRD 5.2.1, Monk): a Bonus Action heals
  one Martial Arts die plus the effective Wisdom modifier, minimum 1 HP.
  Uses per Long Rest equal the Wisdom modifier, minimum one. At Monk levels
  6, 11 and 17 the die is d8, d10 and d12 respectively.

The result shows the healing amount and the HP actually restored after
applying the HP cap. The sheet commits HP and the spent use together.
Counter boxes remain available for corrections. A Short Rest preserves the
counter. Long Rests clear it, including group rests and mixed Hit Dice choices.

Tests: `wholeness`, `class-resources`, `multiclass-rules`,
`scripts/wholeness-e2e.mjs`.

## Tireless

At Ranger level 10 in 2024 (SRD 5.2.1, Ranger), **Tireless** in Actions
uses a Magic action to grant 1d8 + effective Wisdom modifier temporary HP,
minimum one. The modifier also sets the number of uses per Long Rest,
minimum one. Only Ranger levels count, including on secondary tracks.

With **Temporary HP grants** off, spend one use and roll at the table.
Record the chosen temporary HP in the HP dialog. No roll is logged.
Otherwise the roll spends one use. With no temporary HP the grant is immediate.
Otherwise **Behalten** keeps the existing value and **Ersetzen** replaces it;
the values never stack. Leaving the sheet without accepting keeps the old
value and the use remains spent. A conflicting change to health, equipment
or the counter can prevent replacement. Correct exceptional cases manually
using the HP dialog and resource boxes.

Finishing a Short Rest independently reduces Exhaustion by one (levels
1–5). This includes party rests, Hunter choices and individual spell or
Sorcery Point recovery. Spending a Hit Die alone is not finishing a rest.
The action does not spend a Hit Die, and a Short Rest does not recover
Tireless uses. Long Rests use the normal recovery rules, not a second
Tireless reduction. No 2014 Ranger receives either benefit.

Tests: `tireless`, `campaign-multiclass`, `sorcerous-restoration`,
`multiclass-rules`, `scripts/tireless-e2e.mjs`, `scripts/temporary-hp-e2e.mjs`.

## Campaign automation
A DM policy is shared through the campaign settings snapshot. A missing policy
defaults to all on. Pending snapshots never inherit a different campaign's
benefits. The rolls area currently governs automatic Gnomish Cunning on revised
mental saves, Halfling Luck on supported sheet rolls and Savage Attacker
weapon damage suggestions. With automation off,
the player may explicitly choose the Gnome save with advantage or opt into a
single upcoming Halfling reroll. Solo Luck remains opt-in. Only connected categories are shown; do not treat these controls as a complete manual mode.

| Switch | Automatic path | Manual work |
| --- | --- | --- |
| Damage and targeting | DM resolves Fire Bolt, Ray of Frost, Chill Touch, Shocking Grasp, Sacred Flame, Guiding Bolt or Inflict Wounds against one tracker target, then confirms HP damage. Burning Hands, Thunderwave, Fireball, Lightning Bolt and Cone of Cold share one damage roll across explicitly selected targets. | Supply level, bonuses and defenses, pay on sheet, handle riders and other spells. With the switch off use the dice and HP controls. |
| Conditions | A player falling to zero gains Unconscious and Prone. Healing removes Unconscious, not Prone. Derived conditions and reminders follow the edition. | Chips remain editable. Durations, immunities, source tracking, instant death and death saves are not resolved by the tracker. |
| Reactions | Shield adds 5 AC. Advancing to the next turn refreshes that combatant's reaction and ends Shield. | Check eligibility, spend the slot separately, record other reactions. In manual mode use explicit reset and end buttons. |
| Monster actions | DM searches SRD stat blocks and rolls initiative and attack lines against optional target AC. With damage enabled, confirm a hit and apply its rolled damage to one tracker target. | Manual dice and add form when off. Roll a d6 for a printed Recharge range on request. The DM tracks spent actions and handles saves, Multiattack and riders. See MONSTER-ACTIONS.md. |
| Item effects | Drinking a supported healing potion or Potion of Heroism updates the stack and HP or temporary HP together. | Manual consumption never changes HP. Bless, delivery to others, charges and other items are manual. |
| Rest recovery | Short and Long Rests use the campaign timing and recovery settings. Party rests update eligible sheets individually. | The DM gets a local checklist, not a bulk write. Players with permission select recovery effects on their own sheets. Required effects are linked and shown together. |
| Class self-healing | Second Wind, Wholeness of Body, self-targeted Lay on Hands and Uncanny Metabolism apply healing when spending the resource. | Spend the use or points and restore Focus for Metabolism. Roll any required dice separately and enter healing through Hit Points. HP and death saves stay unchanged until you record the healing. |
| Temporary HP grants | Tireless rolls and Adrenaline Rush offers the proficiency bonus. Keep or replace existing temporary HP; the amounts do not stack. | Spend a use without rolling or changing temporary HP. Record the chosen amount manually. Dash is unaffected. Potion of Heroism follows Item effects. |
| Concentration saves on damage | Sheet damage rolls the required Constitution save and ends the spell on failure. | Roll at the table and explicitly select success or failure before applying damage. No die is rolled or logged by the sheet. |
| Spell slot spending | A sheet spell with a single payment option can spend a slot directly. The app rolls eligible Spell Recall dice. | Select and confirm a slot, including for Wild Companion. Enter your own Spell Recall d4 where eligible. Cancel to leave the spell and resources untouched. |

Class self-healing does not change Tactical Mind, Lay on Hands on another
creature, or cure costs. It is independent of item effects and rest recovery.
See `scripts/healing-benefits-e2e.mjs`.

The manual checklist resets on reload or change of rest type. It does not issue
party-rest credits. Hunter choices can be recorded separately; a Wizard cantrip
swap, Circle of the Land terrain change or Weapon Mastery change that requires a whole rest still asks for explicit
confirmation of the full rest. Switching modes does not undo completed writes.
Movement and visibility are not yet switchable. Rest recovery does not control
resource spending outside rests or equipment bonuses.
Paid sheet spells recheck the campaign’s slot policy and remaining slots before
writing. Changes of mode cancel any pending payment choice. A confirmed manual
payment still counts the cast, charges the slot when required and updates
Concentration. This switch does not change rituals, free uses, cantrips,
class resource conversions or the tracker’s separate damage rolls. Using Shield
in the tracker changes AC and reaction availability only. Record its slot on
the character sheet separately; the tracker does not spend a sheet slot.
If the sheet still points to a campaign its owner cannot read, paid casts
stop rather than assuming solo rules. Only the owner can confirm detachment.
The app checks the campaign on the server first; a connection failure is
not proof of removal. Detaching clears the campaign link, pending edit and
level-up requests and the Land rest release. It does not change the campaign,
spell counts, Concentration or remaining slots.
See `tests/slot-payment.test.ts` and `scripts/slot-payment-e2e.mjs`.

Shared initiative writes require a connection. Each transaction rechecks the
current policy and applies its change to the latest encounter, not the last
local snapshot. Tracker HP and character-sheet HP remain separate.
When conditions are enabled, spell and monster attack panels suggest roll
modes. Confirm distance before counting close-range critical hits against
Paralyzed or Unconscious targets. Manually check sight ranges and any
untracked sources of advantage. A failed spell damage write can be retried
without rolling again. For spell attacks and monster hits, a change to the
target’s AC (including Shield) requires a fresh decision before applying damage.
The tracker checks AC again when saving. Saving throws do not depend on AC.
An applied spell attack keeps the AC and outcome it was confirmed against.
Moving back and forward does not restart a turn.
Area targets are selected by the DM, not inferred from tokens. Resolve each
Dexterity or Constitution save separately and review adjustments before applying damage.
Switching save abilities clears typed save bonuses and overrides. Thunderwave
marks failed saves for a 10-foot push; positioning, ignition and freezing remain manual.
The tracker writes the entire group together or none of it if a target is
missing. Spell slots, cover, friendly fire decisions and sheet HP remain manual.
Ambiguous healing potion variants require manual resolution.
Tests: automation.test.ts, initiative-sync.test.ts, item-use.test.ts,
area-damage.test.ts, group-damage.test.ts, monster-apply.test.ts, monster-recharge.test.ts,
manual-rest.test.ts, party-rest-manual.test.ts, rest-policy.test.ts,
rules.test.mjs and scripts/automation-e2e.mjs.

## Unlisted spells on standalone sheets

Only the owner can set a level and Concentration flag for an existing,
unresolved class spell on a solo sheet. No spell is learned by setting up
a card. Official spell data and permitted content packs take precedence.
Unconfigured names require manual resolution, not a default level-1 payment.
Cantrips do not cost a slot. Paid casts use the existing slot selection and
transaction checks. This is not a way to override campaign content settings,
gain a spell during advancement, or import sourcebook text.

Checks: `tests/private-spells.test.ts` and `scripts/private-spells-e2e.mjs`.
