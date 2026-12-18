# Monster actions – integration notes

First slice of campaign automation area `monsters` (README "Campaign automation policy").

## Files
- `src/lib/monsterActions.ts` – pure helpers: `monsterAttacks(monster)`, `monsterCombatStats(monster)`,
  `rollMonsterAttack(attack, { mode, targetAc, rng })`, `toCombatant(monster, id, rng)`,
  `monsterAutomation(campaignId, loadedCampaignId, policy)` → `"solo" | "loading" | "on" | "off"`.
- `src/components/MonsterActions.tsx` (+ `.css`) – standalone panel: search an SRD monster of the campaign
  edition, add it to initiative, roll an attack (Normal/Advantage/Disadvantage, optional target AC), emit
  attack and damage rolls through `emitRoll` (3D dice + campaign roll log), optional hidden roll in a campaign.
- `tests/monster-actions.test.ts` – `node --import ./tests/ts-hooks.mjs --test tests/monster-actions.test.ts`.

## Tracker integration
The tracker is keyed by campaign ID and receives settings directly from the
loaded campaign. The DM can search stat blocks and compare attacks against
current AC (including Shield). Solo play defaults to the revised rules.
With monster automation disabled, use the standard combatant form to enter
initiative manually. An initiative entry is shared even if rolls are hidden.

## Behaviour and limits
- Data: only the repo's SRD 5.1 / SRD 5.2.1 monster datasets (English and German), CC-BY-4.0 attribution line
  links to /about. Coverage: every attack-roll line of all four datasets parses (test enforces ≥ 99.5 %).
- Rolled automatically on a hit (or with unknown AC): main damage and unconditional "plus" riders; the 2024
  "if the attack roll had Advantage" rider only with Advantage. Natural 20 = Critical Hit (dice doubled),
  natural 1 = miss. Alternatives ("or … if used with two hands") and conditional riders (saves, target type)
  are flagged in the result, never rolled.
- Target conditions (props `targets[].conditions`, `conditionsEnabled` = the campaign's `conditions` area,
  default true): `targetAttackPlan({ choice, conditions, ruleset, distance, conditionsEnabled, seesInvisible })`
  gives the roll mode, its sources and `critOnHit`. Advantage against Blinded, Paralyzed, Petrified,
  Restrained, Stunned, Unconscious (plus implied conditions, e.g. 5.2.1 Unconscious → Prone); Prone needs the
  DM's explicit distance (within 5 ft Advantage, beyond Disadvantage); Invisible imposes Disadvantage unless
  the monster has Blindsight/Truesight (`monsterSeesInvisible`, range left to the DM). Advantage and
  Disadvantage cancel. A hit on a Paralyzed/Unconscious target is a Critical Hit only when the DM chose
  "within 5 ft" – distance is never assumed; a natural 1 still misses; with unknown AC the result says
  "critical if it hits" (`criticalIfHit`). A manual Normal/Advantage/Disadvantage choice overrides the
  automatic mode; with condition automation off only the manual choice counts.
- Off: no automatic rolls; the panel shows `1d20+bonus` and damage per attack and the full stat block, so the
  DM rolls with the dice tray (manual path stays independent of the switch).
- Not yet: saving-throw actions (DC/half damage), Multiattack sequencing, Recharge tracking, legendary action
  counts, applying damage to a target's HP (area "damage"), conditions on hit (area "conditions").
  No Firestore operations were added; combatants keep the existing `Combatant` shape.
