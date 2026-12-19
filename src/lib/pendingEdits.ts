import { tr } from "../i18n/locale";
import { draconicFlight, FLIGHT_ACTIVE, LARGE_ACTIVE, largeForm } from "../rules/largeForm";
import { classTools, humanOriginProblem } from "../rules/humanOrigin";
import { checkSkilled, lessonInput, LESSON_SKILLED } from "../rules/skilled";
import { checkWarriorStyle } from "../rules/warriorStyle";
import { checkFighterStyles } from "../rules/fighterStyles";
import { checkOrders } from "../rules/classOrder";
import { checkPowers } from "../rules/classPower";
import { giantChoice, isGiantMarker } from "../rules/giantAncestry";
import { dragonChoice, isDragonMarker } from "../rules/dragonborn";
import { ELF_LINEAGES, elfChoice, isElfMarker } from "../rules/elf";
import { tieflingChoice, isTieflingMarker } from "../rules/tiefling";
import { gnomeChoice, isGnomeMarker } from "../rules/gnome";
import { getRuleset } from "../rules";
import { bardReviewGrade, bardSecrets } from "../rules/bardSecrets";
import { arcanumKnown, arcanumProblem } from "../rules/mysticArcanum";
import { metaKnown, metaProblem } from "../rules/metamagic";
import { invocationDraft, invocationProblem, otherPreparedForTome } from "../rules/invocations";
import { validCustomSheet } from "../rules/customBackground";
import { checkLaterInitiates, initiateList, validInitiateTransition } from "../rules/magicInitiate";
import { hasEvocationSavant, validSavantTransition } from "../rules/evocationSavant";
import { hasLoreSpells, LORE_LEVEL, loreSpellOptions, sameLoreSpells, validLoreSpells } from "../rules/bardLore";
import type { RulesEngine } from "../rules/types";
import { addHunterChoices, hunterGroups, HUNTER_KEYS, sameHunterChoices } from "../rules/rangerHunter";
import { LAND_CIRCLE, landTerrains, revisedLandTrack } from "../rules/druidLand";
import { isSporesPackId, SPORES_CIRCLE } from "../rules/druidSpores";
import { chosenMasteries, validMasteries } from "../rules/weaponMastery";
import { MECHANICAL_KEYS, type Character, type PendingEdit } from "./types";

/** The Builder's locked mechanics plus the dependent fields it writes on rebuild. */
export const PENDING_EDIT_KEYS: readonly string[] = [
  ...MECHANICAL_KEYS.filter(key => key !== "progression"), "currentHp", "slotsUsed", "landRestCampaign", "speed",
];

function isMap(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;
}

/** Builder payloads use JSON values. Map order is not meaningful in Firestore; array order is. */
export function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((value, i) => sameValue(value, b[i]));
  }
  return isMap(a) && isMap(b) && Object.keys(a).length === Object.keys(b).length
    && Object.keys(a).every(key => Object.hasOwn(b, key) && sameValue(a[key], b[key]));
}

const deletableKeys = ["humanOriginFeat", "backgroundSkills", "customBackground", "subclass", "sporesPackId", "abilitySlots", "abilityRolls", "rollScope", "landTerrain", "landBonusCantrip", "landRestCampaign", "loreSpells", "savantSpells", "magicInitiate", "weaponMasteries"];
const invalidEdit = () => new Error(tr("Der Änderungsantrag enthält ungültige Felder.", "The change request contains invalid fields."));

export function reviewedPendingEdit(current: Character | undefined, reviewed: PendingEdit): PendingEdit {
  const request = current?.pendingEdit;
  if (!request || !sameValue(request, reviewed)) {
    throw new Error(tr("Der Änderungsantrag ist nicht mehr aktuell.", "This change request is out of date."));
  }
  return request;
}

/** Plan an approval against the transaction's current sheet, not against stale sheet state. */
export function pendingEditFields(current: Character, reviewed: PendingEdit, ownerUid: string, rules?: RulesEngine): Record<string, unknown> {
  const request = reviewedPendingEdit(current, reviewed);
  // Only the guided level-up can change a multiclass build. Rejection must remain available.
  if (current.progression !== undefined) throw new Error(tr("Dieser Antrag ist nach dem Stufenaufstieg mit Klassenkombination veraltet. Bitte lehne ihn ab.", "This request is out of date after a multiclass level-up. Please reject it."));
  if (request.by !== ownerUid || !Number.isFinite(request.at) || !isMap(request.changes)) throw invalidEdit();
  const entries = Object.entries(request.changes);
  if (!entries.length || entries.some(([key, value]) => !PENDING_EDIT_KEYS.includes(key) || value === undefined
    || (value === null && !deletableKeys.includes(key))
    || (key === "currentHp" && !Object.hasOwn(request.changes, "maxHp"))
    || (key === "slotsUsed" && (!Object.hasOwn(request.changes, "className") || !isMap(value) || Object.keys(value).length !== 0))
    || (key === "landRestCampaign" && value !== null))) {
    throw invalidEdit();
  }

  const fields: Record<string, unknown> = Object.fromEntries(entries
    .filter(([key]) => key !== "landRestCampaign")
    .map(([key, value]) => [key, value === null ? undefined : value]));
  const after = { ...current, ...fields };
  // Only a private replacement species has no SRD base Speed to look up on approval.
  if ("speed" in fields && (!rules || typeof after.species !== "string" || !after.species.trim()
    || after.species === current.species || rules.getSpecies(after.species)
    || !Number.isSafeInteger(fields.speed) || Number(fields.speed) < 0)) throw invalidEdit();
  if ("features" in fields || "species" in fields || "ruleset" in fields) {
    if (!Array.isArray(after.features) || after.features.some(f => typeof f !== "string")) throw invalidEdit();
    const goliath = (sheet: Character) => sheet.species === "Goliath"
      && (sheet.ruleset === undefined || ["2024", "5e-2024"].includes(sheet.ruleset));
    if (after.features.some(isGiantMarker)) {
      if (!goliath(after) || !giantChoice(after.features)) throw invalidEdit();
    } else if (goliath(after) && (!goliath(current) || current.features.some(isGiantMarker))) {
      // Only a previously unchosen Goliath can defer this selection.
      throw invalidEdit();
    }
    const revisedTiefling = (sheet: Character) => sheet.species === "Tiefling" && getRuleset(sheet) === "5e-2024";
    if (after.features.some(isTieflingMarker)) {
      if (!revisedTiefling(after) || !tieflingChoice(after)) throw invalidEdit();
    } else if (revisedTiefling(after) && (!revisedTiefling(current) || current.features.some(isTieflingMarker))) {
      // Only a previously unchosen revised Tiefling may defer all three selections.
      throw invalidEdit();
    }
    const gnome = (sheet: Character) => sheet.species === "Gnome" && getRuleset(sheet) === "5e-2024";
    if (after.features.some(isGnomeMarker)) {
      if (!gnomeChoice(after)) throw invalidEdit();
    } else if (gnome(after) && (!gnome(current) || current.features.some(isGnomeMarker))) {
      // Only a previously unchosen Gnome may defer both selections.
      throw invalidEdit();
    }
    if (after.features.some(isDragonMarker)) {
      if (after.species !== "Dragonborn" || !dragonChoice(after.features)
        || (after.ruleset !== undefined && !["2014", "5e-2014", "2024", "5e-2024"].includes(after.ruleset))) throw invalidEdit();
    } else if (after.species === "Dragonborn" && (current.species !== "Dragonborn" || current.features.some(isDragonMarker))) {
      throw invalidEdit();
    }
  }
  if (["features", "species", "ruleset", "skillProficiencies", "background", "backgroundSkills"].some(k => k in fields)) {
    const isElf = (sheet: Character) => sheet.species === (getRuleset(sheet) === "5e-2014" ? "High Elf" : "Elf");
    const previous = elfChoice(current);
    const choice = elfChoice(after);
    if (after.features?.some(isElfMarker)) {
      if (!choice || !Array.isArray(after.skillProficiencies)
        || after.skillProficiencies.filter(s => s === choice.skill).length !== 1
        || rules?.getBackground(after.background)?.skills.includes(choice.skill)
        || after.backgroundSkills?.includes(choice.skill)) throw invalidEdit();
      // A revised High Elf can swap cantrips only on a Long Rest, never via a queued rebuild.
      if (after.species === "Elf" && choice.lineage === "High Elf") {
        const keep = current.species === "Elf" && previous?.lineage === choice.lineage;
        if (choice.cantrip !== (keep ? previous.cantrip : ELF_LINEAGES["High Elf"][0])) throw invalidEdit();
      }
    } else if (isElf(after) && (current.species !== after.species || !isElf(current) || current.features?.some(isElfMarker))) {
      throw invalidEdit();
    }
    // Speed is play state, not an arbitrary approval field. Apply the lineage change only on approval.
    if (choice?.lineage !== previous?.lineage) {
      if (choice) fields.speed = choice.lineage === "Wood Elf" ? 35 : 30;
      else {
        const species = rules?.getSpecies(after.species);
        if (species) fields.speed = species.speed;
      }
    }
  }
  if (current.laterInitiates || after.laterInitiates || "features" in fields) checkLaterInitiates(current, after, "review");
  if (after.humanOriginFeat !== undefined && (after.species !== "Human" || getRuleset(after) === "5e-2014"
    || humanOriginProblem(after.humanOriginFeat, after.background, after.features, after.skillProficiencies, classTools(after.className)))) throw invalidEdit();
  if (rules && ["features", "className", "level", "background", "skillProficiencies", "humanOriginFeat", "species", "expertise"].some(k => k in fields)) {
    checkSkilled(rules, current, after, "review");
  }
  if (rules && ("features" in fields || "className" in fields || "level" in fields || "subclass" in fields)) {
    checkFighterStyles(rules.id, current, after, "review");
    checkWarriorStyle(rules.id, current, after, "review");
  }
  if (rules && ("features" in fields || "className" in fields)) checkOrders(rules, current, after);
  if ("features" in fields || "className" in fields || "level" in fields || "ruleset" in fields) {
    checkPowers("ruleset" in fields ? getRuleset(after) : rules?.id ?? getRuleset(current), current, after);
  }
  if ((after.backgroundSkills !== undefined || after.customBackground !== undefined)
    && ["background", "customBackground", "backgroundSkills", "skillProficiencies", "species", "className"].some(k => Object.hasOwn(fields, k))
    && !validCustomSheet(after, true)) throw invalidEdit();
  if (after.className === "Bard" && (after.level >= 10 || (current.className === "Bard" && current.level >= 10))
    && (after.level !== current.level || current.className !== "Bard" || !sameValue(after.spells, current.spells))) {
    if (!rules || !Array.isArray(after.spells) || after.spells.some(n => typeof n !== "string")) throw invalidEdit();
    const grade = bardReviewGrade(rules, after);
    const secrets = bardSecrets(rules, "Bard", after.level, after.abilities, after.spells, grade);
    if (secrets?.problem || (!secrets && (after.spells.some(n => rules.getSpell(n) && !rules.getSpell(n)?.classes.includes("Bard"))
      || after.spells.filter(n => grade(n) === 0).length > rules.cantrips("Bard", after.level)
      || after.spells.filter(n => grade(n) > 0).length > rules.spellCount("Bard", after.level, after.abilities).count))) throw invalidEdit();
  }
  if (after.className === "Sorcerer" && ["features", "className", "level"].some(k => Object.hasOwn(fields, k))) {
    if (!rules || !Array.isArray(after.features) || after.features.some(s => typeof s !== "string")) throw invalidEdit();
    const picks = metaKnown(after.features);
    const unchanged = current.className === "Sorcerer" && current.level === after.level && sameValue(picks, metaKnown(current.features));
    if (!unchanged && metaProblem(rules.id, after.level, picks)) throw invalidEdit();
  }
  if (after.className === "Warlock" && ["features", "className", "level", "spells", "background", "laterInitiates", "magicInitiate", "humanOriginFeat"]
    .some(k => Object.hasOwn(fields, k))) {
    if (!rules || !Array.isArray(after.features) || !Array.isArray(after.spells)
      || [...after.features, ...after.spells].some(s => typeof s !== "string")) throw invalidEdit();
    const arcana = arcanumKnown(after.features);
    const sameArcana = current.className === "Warlock" && after.level === current.level
      && sameValue(arcana, arcanumKnown(current.features));
    if (!sameArcana && arcanumProblem(rules, after.level, arcana)) throw invalidEdit();
    const draft = invocationDraft(after.features);
    const feats = (c: Character) => (c.features ?? []).filter(f => f.endsWith(" (Feat)"));
    const untouched = sameValue(current.laterInitiates, after.laterInitiates) && sameValue(current.humanOriginFeat, after.humanOriginFeat) && sameValue(feats(current), feats(after)) && current.className === "Warlock" && after.level === current.level
      && sameValue(draft, invocationDraft(current.features ?? [])) && sameValue(current.spells, after.spells)
      && (rules.id === "5e-2014" || (after.background === current.background && sameValue(after.magicInitiate, current.magicInitiate)));
    const old = invocationDraft(current.className === "Warlock" ? current.features : []);
    if (!untouched && invocationProblem({ rules, level: after.level, spells: after.spells,
      trainingOptions: lessonInput(rules, after).trainingOptions,
      allowBareTraining: old.picks.includes(LESSON_SKILLED) && !old.training?.length,
      background: after.background, otherFeatures: after.humanOriginFeat ? [...after.features, after.humanOriginFeat.feat + " (Feat)"] : after.features, otherPrepared: otherPreparedForTome(rules, after) }, draft)) throw invalidEdit();
  }
  // Clear choices invalidated by a rebuild, even if they were selected after the request.
  if (current.landTerrain && !landTerrains(after.ruleset, after.className, after.level, after.subclass).length) {
    fields.landTerrain = undefined;
  }
  if (current.landBonusCantrip
    && !(getRuleset(after) === "5e-2014" && after.className === "Druid" && after.subclass === LAND_CIRCLE && after.level >= 2)) {
    fields.landBonusCantrip = undefined;
  }
  if (after.sporesPackId !== undefined && (!isSporesPackId(after.sporesPackId) || after.className !== "Druid"
    || after.subclass !== SPORES_CIRCLE || !Number.isInteger(after.level)
    || after.level < (getRuleset(after) === "5e-2014" ? 2 : 3) || after.level > 20)) {
    if (Object.hasOwn(request.changes, "sporesPackId")) throw invalidEdit();
    fields.sporesPackId = undefined;
  }
  // A queued rebuild cannot overwrite a choice made on the sheet after submission.
  if (!initiateList(after) && current.magicInitiate && !Object.hasOwn(fields, "magicInitiate")) {
    fields.magicInitiate = undefined;
    after.magicInitiate = undefined;
  }
  if (initiateList(current) !== initiateList(after) && !Object.hasOwn(fields, "magicInitiate") && current.magicInitiate) throw invalidEdit();
  if (!validInitiateTransition(current, after)) throw invalidEdit();
  // A queued rebuild must not overwrite a Lore pair since selected on the sheet.
  if (!hasLoreSpells(after.className, after.level, after.subclass)) {
    if (after.loreSpells && Object.hasOwn(fields, "loreSpells")) throw invalidEdit();
    if (current.loreSpells) fields.loreSpells = undefined;
  } else if (Object.hasOwn(fields, "loreSpells")) {
    if (!rules || !validLoreSpells(after.loreSpells, loreSpellOptions(rules, current.loreSpells ? after.level : LORE_LEVEL, after.spells))
      || (current.loreSpells && !sameLoreSpells(current.loreSpells, after.loreSpells))) throw invalidEdit();
  } else if (current.loreSpells && rules
    && !validLoreSpells(current.loreSpells, loreSpellOptions(rules, after.level, after.spells))) {
    throw invalidEdit();
  }
  if (!hasEvocationSavant(after)) {
    if (after.savantSpells !== undefined && Object.hasOwn(fields, "savantSpells")) throw invalidEdit();
    if (current.savantSpells !== undefined) fields.savantSpells = undefined;
  } else if (current.savantSpells !== undefined || after.savantSpells !== undefined || !hasEvocationSavant(current)) {
    // Guided level-up owns tier additions; a queued rebuild cannot overwrite or backfill them.
    if (!rules || !validSavantTransition(rules, current, after)
      || (hasEvocationSavant(current) && !sameValue(current.savantSpells, after.savantSpells))) throw invalidEdit();
  }
  if (Object.hasOwn(fields, "hunterChoices")) {
    if (!isMap(after.hunterChoices) || Object.keys(after.hunterChoices).some(key => !HUNTER_KEYS.some(k => k === key))
      || !sameHunterChoices(after.hunterChoices, addHunterChoices(after, current.hunterChoices, after.hunterChoices))) {
      throw invalidEdit();
    }
  }
  const previouslyUnlocked = new Set(hunterGroups(current).map(group => group.key));
  if (hunterGroups(after).some(group => !previouslyUnlocked.has(group.key) && !after.hunterChoices?.[group.key])) {
    throw invalidEdit();
  }
  // Weapon Mastery: a rebuild drops choices the new class/level no longer allows.
  if (after.weaponMasteries !== undefined && !validMasteries(after)) {
    if (Object.hasOwn(fields, "weaponMasteries")) throw invalidEdit();
    const kept = chosenMasteries(after);
    fields.weaponMasteries = kept.length ? kept : undefined;
  }
  // The pending request can never issue or consume a still-valid DM rest release.
  const remainsRevisedLand = revisedLandTrack(after);
  if (Object.hasOwn(request.changes, "landRestCampaign") && remainsRevisedLand) throw invalidEdit();
  if (current.landRestCampaign && !remainsRevisedLand) fields.landRestCampaign = undefined;
  return Object.fromEntries(Object.entries(fields)
    .filter(([key, value]) => !sameValue((current as unknown as Record<string, unknown>)[key], value)));
}

// Derive play-state cleanup from the live sheet, never from a queued player's payload.
export function formRebuildFields(current: Character, fields: Record<string, unknown>) {
  if (fields.currentHp !== 0 && !["species", "level", "ruleset"].some(key => Object.hasOwn(fields, key))) return {};
  if (largeForm(current)?.active && !largeForm({ ...current, ...fields })) {
    return { ["usesUsed." + LARGE_ACTIVE]: 0 };
  }
  // Unlike Large Form, Draconic Flight ends on Incapacitated, including a rebuild that drops HP to zero.
  if (draconicFlight(current)?.active && (fields.currentHp === 0 || !draconicFlight({ ...current, ...fields }))) {
    return { ["usesUsed." + FLIGHT_ACTIVE]: 0 };
  }
  return {};
}
