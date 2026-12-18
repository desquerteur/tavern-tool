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

## Wiring into Initiative.tsx (not edited here)
`InitiativeTracker` today only receives `campaignId`. Proposed change:

```tsx
import MonsterActions from "../components/MonsterActions";
import { monsterAutomation } from "../lib/monsterActions";
import type { Automation } from "../lib/automation";
import type { Ruleset } from "../rules";

export function InitiativeTracker({ campaignId, edition = "5e-2024", loadedCampaignId, automation }: {
  campaignId?: string; edition?: Ruleset; loadedCampaignId?: string; automation?: Automation;
}) {
  // ... existing state ...
  // Below <AddForm …/>, DM only in campaigns (players should not see monster stat blocks):
  {showMonsters && (
    <MonsterActions edition={edition} campaignId={campaignId ?? null}
      automation={monsterAutomation(campaignId, loadedCampaignId, automation)}
      targets={state.combatants.filter((c) => c.isPlayer)}
      onAddCombatant={(c) => update((s) => withList(s, [...s.combatants, c]))} />
  )}
}
```

In `Campaigns.tsx` (line ~526) the campaign document already carries its settings, so the loaded id is the
same document's id: `<InitiativeTracker campaignId={data.demo ? undefined : campaign.id} loadedCampaignId={campaign.id}
edition={campaign.settings?.ruleset ?? "5e-2024"} automation={campaign.settings?.automation} />`, with
`showMonsters = isDm || !campaignId`. The solo `/initiative` page passes nothing → `"solo"` (automation on).
A demo campaign passes `campaignId={undefined}` → solo as well. While a campaign switch is pending
(`campaignId !== loadedCampaignId`), the panel shows "loading" and offers no automatic rolls.

## Behaviour and limits
- Data: only the repo's SRD 5.1 / SRD 5.2.1 monster datasets (English and German), CC-BY-4.0 attribution line
  links to /about. Coverage: every attack-roll line of all four datasets parses (test enforces ≥ 99.5 %).
- Rolled automatically on a hit (or with unknown AC): main damage and unconditional "plus" riders; the 2024
  "if the attack roll had Advantage" rider only with Advantage. Natural 20 = Critical Hit (dice doubled),
  natural 1 = miss. Alternatives ("or … if used with two hands") and conditional riders (saves, target type)
  are flagged in the result, never rolled.
- Off: no automatic rolls; the panel shows `1d20+bonus` and damage per attack and the full stat block, so the
  DM rolls with the dice tray (manual path stays independent of the switch).
- Not yet: saving-throw actions (DC/half damage), Multiattack sequencing, Recharge tracking, legendary action
  counts, applying damage to a target's HP (area "damage"), conditions on hit (area "conditions").
  No Firestore operations were added; combatants keep the existing `Combatant` shape.
