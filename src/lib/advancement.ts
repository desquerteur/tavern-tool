import { localeStore, tr } from "../i18n/locale";
import { classLevels, nextProgression, type AdvancementPolicy } from "../rules/multiclass";
import { MECHANICAL_KEYS, type Character } from "./types";
import type { RollRecord, RollScope } from "./rolls";

// SRD 5.2 character advancement: XP needed for levels 1..20.
export const XP_TABLE = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];

/** Used by the sheet and again with fresh character/campaign snapshots on commit. */
export function levelReleased(c: Pick<Character, "level" | "pendingLevelUp"> & { xp?: number },
  progression: "xp" | "milestone" = "milestone", campaignLevel = 20) {
  return c.level < 20 && (c.pendingLevelUp === true ||
    (progression === "xp" ? (c.xp ?? 0) >= XP_TABLE[c.level] : c.level < campaignLevel));
}

// Keep the public string binding in sync for sheet and transaction callers.
const staleMessage = () => tr("Der Charakterbogen wurde geändert. Bitte öffne die Auswahl erneut.", "The character sheet has changed. Please reopen the selection.");
export let staleAdvancement = staleMessage();
localeStore.subscribe(() => { staleAdvancement = staleMessage(); });

// Firestore maps have no meaningful key order. Arrays, including spellbook and equipment, do.
function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((v, i) => sameValue(v, b[i]));
  if (Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(k => Object.hasOwn(b, k)
    && sameValue(Reflect.get(a, k), Reflect.get(b, k)));
}

/** Spell Recall may finish after another tab has changed preparation or grants. */
export function sameCastingSource(a: Character, b: Character) {
  return ["className", "level", "ruleset", "campaignId", "progression", "features", "background",
    "subclass", "spells", "preparedSpells", "magicInitiate", "humanOriginFeat", "laterInitiates", "loreSpells", "savantSpells",
    "landTerrain", "landBonusCantrip", "sporesPackId"].every(key => sameValue(Reflect.get(a, key), Reflect.get(b, key)));
}

/** Compare the wizard's original inputs and every field it writes, never the global updatedAt. */
export function checkAdvancement(current: Character, expected: Character, patch: Partial<Character>) {
  const keys = new Set(["ownerId", "campaignId", "ruleset", "className", "level", "subclass", "progression", ...Object.keys(patch)]);
  if (patch.level !== undefined || patch.subclass !== undefined) {
    for (const key of [...MECHANICAL_KEYS, "pendingLevelUp", "equipment", "items", "preparedSpells"]) keys.add(key);
  }
  if (patch.loreSpells || patch.landBonusCantrip) keys.add("spells");
  if (patch.magicInitiate) keys.add("background");
  if ("laterInitiates" in patch) {
    for (const key of ["background", "species", "humanOriginFeat", "features"]) keys.add(key);
  }
  for (const key of keys) {
    if (!sameValue(Reflect.get(current, key), Reflect.get(expected, key))) throw new Error(staleAdvancement);
  }
  if (patch.level !== undefined && (!Number.isInteger(patch.level) || patch.level !== current.level + 1
    || patch.level < 2 || patch.level > 20)) throw new Error(staleAdvancement);
  if (patch.subclass !== undefined && (current.subclass || !patch.subclass)) throw new Error(staleAdvancement);
}

/** Reject any redistribution or unrelated secondary edit even if a stale client sends one. */
export function checkClassStep(current: Character, patch: Partial<Character>, policy: AdvancementPolicy) {
  if (!patch.progression) {
    if (current.progression && patch.level !== undefined) throw new Error(staleAdvancement);
    if (patch.level && policy.allowedClasses?.length && !policy.allowedClasses.includes(current.className)) {
      throw new Error(tr("Diese Klasse ist nicht mehr erlaubt.", "This class is no longer allowed."));
    }
    return;
  }
  const target = patch.progression.last;
  if (patch.level !== current.level + 1) throw new Error(staleAdvancement);
  classLevels({ ...current, ...patch });
  const expected = nextProgression(current, target, policy, patch.progression.secondary[target]);
  if (!sameValue(expected, patch.progression)) throw new Error(staleAdvancement);
}

/** Rolls belong to the current table. Never read or duplicate another table's private history.
 * Keep the original solo scope for existing solo locks; a copy has a distinct character key. */
export function hpScope(c: Pick<Character, "ownerId" | "campaignId" | "rollScope">, characterId: string): RollScope {
  const uid = c.ownerId;
  if (c.campaignId) return { kind: "campaign", uid, campaignId: c.campaignId };
  const draft = c.rollScope?.startsWith("solo:") ? c.rollScope.slice(5) : "";
  return { kind: "solo", uid, scope: draft || characterId };
}

/** A level-up appends feat choices to features. Existing feats remain when the DM disables new picks. */
export function checkFeatPolicy(current: Character, patch: Partial<Character>, allowed: boolean) {
  if (allowed) return;
  const count = (list: string[]) => list.filter(f => f.endsWith(" (Feat)")).length;
  const track = patch.progression?.last;
  if ((patch.features && count(patch.features) > count(current.features ?? []))
    || (track && count(patch.progression?.secondary[track]?.features ?? []) > count(current.progression?.secondary[track]?.features ?? []))) {
    throw new Error(tr("Talente sind nicht mehr erlaubt. Bitte wähle eine Attributserhöhung.", "Feats are no longer allowed. Please choose an ability score improvement."));
  }
}

export interface HpLock {
  targetClass?: string;
  startingClass?: string;
  scope: RollScope;
  characterId: string;
  key: string;
  sides: number;
}

/** Never clamp another class's die, a reset record, or a malformed roll into a valid result. */
export function lockedHpValue(record: RollRecord | undefined, lock: HpLock) {
  const { scope, key, characterId, sides } = lock;
  if (record && lock.targetClass && (record.advancementClass ?? lock.startingClass) !== lock.targetClass) {
    throw new Error(tr("Der TP-Wurf gehört zu einer anderen Klasse. Wähle die ursprüngliche Klasse oder bitte den DM um eine Freigabe.", "This HP roll belongs to a different class. Choose the original class or ask the DM to unlock the roll."));
  }
  if (!record || record.reset || record.uid !== scope.uid || record.characterId !== characterId
    || (record.campaignId ?? null) !== (scope.kind === "campaign" ? scope.campaignId : null)
    || record.key !== key || record.sides !== sides || record.drop !== undefined
    || !Array.isArray(record.dice) || record.dice.length !== 1 || record.dice[0] !== record.total
    || !Number.isInteger(record.total) || record.total < 1 || record.total > sides) {
    throw new Error(tr(`Der gespeicherte TP-Wurf ist kein gültiger W${sides}-Wurf für diese Stufe. Bitte prüfe die Würfe mit dem DM.`, `The saved HP roll is not a valid d${sides} roll for this level. Please review the rolls with the DM.`));
  }
  return record.total;
}
