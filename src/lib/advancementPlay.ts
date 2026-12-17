import { tr } from "../i18n/locale";
import { checkSkilled } from "../rules/skilled";
import { checkWarriorStyle } from "../rules/warriorStyle";
import { checkFighterStyles } from "../rules/fighterStyles";
import { checkOrders } from "../rules/classOrder";
import { checkPowers } from "../rules/classPower";
import { checkCantripAdvance } from "../rules/cantripExchange";
import { checkArcanumAdvance } from "../rules/mysticArcanum";
import { checkBardAdvance } from "../rules/bardSecrets";
import { checkMetaAdvance } from "../rules/metamagic";
import { doc, runTransaction, type DocumentReference } from "firebase/firestore";
import { checkClassStep, checkAdvancement, checkFeatPolicy, hpScope, levelReleased, lockedHpValue, staleAdvancement, type HpLock } from "./advancement";
import { checkInvocationAdvance } from "../rules/invocations";
import { checkLoreEdit } from "./lorePlay";
import { stampInitiates } from "./initiateStamp";
import { checkInitiateEdit } from "./magicInitiatePlay";
import { rollDoc, type RollRecord } from "./rolls";
import type { HpMethod } from "./levelup";
import type { Character } from "./types";
import type { RulesEngine } from "../rules/types";

export function hpLock(c: Character, characterId: string, sides: number, targetClass = c.className): HpLock {
  const scope = hpScope(c, characterId);
  return { scope, characterId, sides, targetClass, startingClass: c.className, key: `${characterId}_hp${c.level + 1}` };
}

/** A retry must compare against the original review, not a newer snapshot from the sheet listener. */
export function commitAdvancement(target: DocumentReference, expected: Character, patch: Partial<Character>,
  rules: RulesEngine, actor: string, method: HpMethod = "average", rolled?: number) {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as Character | undefined;
    if (!current) throw new Error(tr("Der Charakterbogen ist nicht mehr verfügbar.", "This character sheet is no longer available."));
    checkAdvancement(current, expected, patch);
    const nextPrimary = patch.progression?.levels[current.className];
    checkLoreEdit({ ...current, level: current.progression?.levels[current.className] ?? current.level },
      nextPrimary ? { ...patch, level: nextPrimary } : patch, rules);
    if (!current.campaignId) checkClassStep(current, patch, { multiclass: true });
    checkInitiateEdit(current, patch);
    checkSkilled(rules, current, { ...current, ...patch }, patch.level === undefined ? "subclass" : "advance");
    checkWarriorStyle(rules.id, current, { ...current, ...patch }, patch.level === undefined ? "subclass" : "advance");
    checkFighterStyles(rules.id, current, { ...current, ...patch }, patch.level === undefined ? "subclass" : "advance");
    const advancing = patch.level === undefined ? "none" : patch.progression?.last ?? current.className;
    checkOrders(rules, current, { ...current, ...patch }, advancing);
    checkPowers(rules.id, current, { ...current, ...patch }, advancing);
    checkCantripAdvance(rules, current, patch);
    checkArcanumAdvance(rules, current, patch);
    checkInvocationAdvance(rules, current, patch);
    checkMetaAdvance(rules.id, current, patch);
    checkBardAdvance(rules, current, patch);

    if (patch.level !== undefined && current.campaignId) {
      const campaign = (await tx.get(doc(target.firestore, "campaigns", current.campaignId))).data();
      if (!campaign || (campaign.settings?.hpMethod ?? "average") !== method) {
        throw new Error(tr("Die TP-Regel der Kampagne wurde geändert. Bitte öffne den Stufenaufstieg erneut.", "The campaign’s HP rule has changed. Please reopen the level-up dialog."));
      }
      checkClassStep(current, patch, { multiclass: campaign.settings?.multiclass === true,
        allowedClasses: campaign.settings?.allowedClasses });
      checkFeatPolicy(current, patch, campaign.settings?.feats !== false);
      if (campaign.ownerId !== actor && campaign.settings?.freeEdit !== true
        && !levelReleased(current, campaign.settings?.progression, campaign.level)) {
        throw new Error(tr("Der Stufenaufstieg ist nicht mehr freigegeben.", "Leveling up is no longer approved."));
      }
    }
    if (patch.level !== undefined && method === "roll" && actor === current.ownerId) {
      const cls = rules.getClass(patch.progression?.last ?? current.className);
      if (!cls) throw new Error(staleAdvancement);
      const lock = hpLock(current, target.id, cls.hitDie, cls.name);
      // Read the same record as rolls.ts inside this transaction: a DM reset invalidates the review.
      const { scope, key } = lock;
      const ref = rollDoc(scope, key);
      const record = (await tx.get(ref)).data() as RollRecord | undefined;
      if (lockedHpValue(record, lock) !== rolled) throw new Error(staleAdvancement);
    }
    stampInitiates(tx, target, current, patch);
    tx.update(target, { ...patch, updatedAt: Date.now() });
  });
}
