import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";

// SRD 5.1 pp. 56–58 and SRD 5.2.1 pp. 24–26 plus each class's multiclass entry.
// Keep class levels distinct from character level; no Firestore or React dependencies.
import type { Abilities, Character, ClassProgression, SecondaryClass } from "../lib/types";
import { FULL_CASTERS, FULL_SLOTS, HALF_CASTERS, MULTICLASS_REQ, meetsMulticlass, slotRows } from "./common";
import type { RulesEngine, Ruleset } from "./types";

export interface ClassLevel { className: string; level: number }
export interface AdvancementPolicy { multiclass: boolean; allowedClasses?: readonly string[] }

export function totalLevel(tracks: readonly ClassLevel[]): number {
  const seen = new Set<string>();
  let total = 0;
  for (const track of tracks) {
    if (!track || typeof track.className !== "string" || !Object.hasOwn(MULTICLASS_REQ, track.className)
      || seen.has(track.className) || !Number.isInteger(track.level) || track.level < 1) {
      throw new Error(tr("Ungültige Klassenverteilung.", "Invalid class progression."));
    }
    seen.add(track.className);
    total += track.level;
  }
  if (!total || total > 20) throw new Error(tr("Die Gesamtstufe muss zwischen 1 und 20 liegen.", "Total level must be between 1 and 20."));
  return total;
}

/** Never silently flatten a malformed or unknown progression into a single-class sheet. */
export function classLevels(sheet: Pick<Character, "className" | "level" | "progression">): ClassLevel[] {
  const p = sheet.progression;
  const invalid = () => new Error(tr("Klassen und Gesamtstufe stimmen nicht überein.", "Class levels do not add up to the total level."));
  if (p === undefined) {
    const rows = [{ className: sheet.className, level: sheet.level }];
    totalLevel(rows);
    return rows;
  }
  if (!p || !Array.isArray(p.order) || p.order.length < 2 || p.order.length > 12
    || p.order[0] !== sheet.className || !p.order.includes(p.last)
    || !p.levels || !p.secondary || Object.keys(p.levels).length !== p.order.length
    || Object.keys(p.secondary).length !== p.order.length - 1) throw invalid();
  const rows = p.order.map((className, i) => {
    if (typeof className !== "string" || !Object.hasOwn(p.levels, className)) throw invalid();
    if (i > 0) {
      const row = p.secondary[className];
      if (!row || !Array.isArray(row.features) || !Array.isArray(row.spells)) throw invalid();
    }
    return { className, level: p.levels[className] };
  });
  if (totalLevel(rows) !== sheet.level) throw invalid();
  return rows;
}

/** Project to one class for feature lookups only. Never save a projection as the character. */
export function projectClass(c: Character, name: string): Character {
  const level = classLevels(c).find(row => row.className === name)?.level;
  if (!level) throw new Error(tr("Klasse nicht vorhanden.", "Class not found."));
  const { progression, ...base } = c;
  if (name === c.className) return { ...base, level };
  const path = progression!.secondary[name];
  return { ...base, className: name, level, spells: path.spells, features: path.features,
    subclass: path.subclass, expertise: path.expertise, preparedSpells: path.preparedSpells,
    savantSpells: path.savantSpells, loreSpells: path.loreSpells, weaponMasteries: path.weaponMasteries,
    hunterChoices: path.hunterChoices, landTerrain: path.landTerrain, landBonusCantrip: path.landBonusCantrip,
    sporesPackId: undefined, magicInitiate: undefined, landRestAt: undefined, hunterRestAt: undefined,
    landRestCampaign: undefined };
}

export function nextProgression(c: Character, target: string, policy: AdvancementPolicy,
  selected?: SecondaryClass): ClassProgression {
  const next = advanceClass(classLevels(c), target, c.abilities, policy);
  const secondary = { ...c.progression?.secondary };
  if (next.length < 2 || (target === c.className && selected)) throw new Error(tr("Ungültige Klassenwahl.", "Invalid class selection."));
  if (target !== c.className) {
    if (!selected) throw new Error(tr("Auswahl für die weitere Klasse fehlt.", "Select the additional class options."));
    secondary[target] = selected;
  }
  const progression = { order: next.map(t => t.className), last: target, secondary,
    levels: Object.fromEntries(next.map(t => [t.className, t.level])) };
  classLevels({ className: c.className, level: c.level + 1, progression });
  return progression;
}

export function advanceClass(
  tracks: readonly ClassLevel[], target: string, abilities: Abilities, policy: AdvancementPolicy,
) {
  if (totalLevel(tracks) >= 20) throw new Error(tr("Gesamtstufe 20 erreicht.", "Total level 20 reached."));
  if (!Object.hasOwn(MULTICLASS_REQ, target)) throw new Error(tr("Unbekannte Klasse.", "Unknown class."));
  const current = tracks.find(t => t.className === target);
  if (!policy.multiclass && (!current || tracks.length !== 1)) throw new Error(tr("Klassenkombinationen sind nicht erlaubt.", "Multiclassing is not allowed."));
  const names = tracks.map(t => t.className);
  if (!current) names.push(target);
  const blocked = names.find(name => policy.allowedClasses?.length && !policy.allowedClasses.includes(name));
  if (blocked) throw new Error(tr("Klasse nicht erlaubt: ", "Class not allowed: ") + term(blocked));
  if (!current) {
    const unmet = names.filter(name => !meetsMulticlass(name, abilities));
    if (unmet.length) throw new Error(tr("Attributvoraussetzungen fehlen: ", "Ability score requirements not met: ") + unmet.map(name => term(name)).join(", "));
  }
  return current
    ? tracks.map(t => ({ ...t, level: t.level + Number(t.className === target) }))
    : [...tracks.map(t => ({ ...t })), { className: target, level: 1 }];
}

/** Entry training only. Never award starting gear, saving throws or a second full set of skills. */
export function entryTraining(edition: Ruleset, name: string) {
  const legacy = edition === "5e-2014";
  const martial = legacy ? ["Simple Weapons", "Martial Weapons"] : ["Martial Weapons"];
  const medium = ["Light Armor", "Medium Armor", "Shields"];
  const training: Record<string, string[]> = {
    Barbarian: ["Shields", ...martial],
    Bard: ["Light Armor"],
    Cleric: medium,
    Druid: legacy ? medium : ["Light Armor", "Shields"],
    Fighter: [...medium, ...martial],
    Monk: legacy ? ["Simple Weapons", "Shortsword"] : [],
    Paladin: [...medium, ...martial],
    Ranger: [...medium, ...martial],
    Rogue: ["Light Armor", "Thieves’ Tools"],
    Sorcerer: [],
    Warlock: legacy ? ["Light Armor", "Simple Weapons"] : ["Light Armor"],
    Wizard: [],
  };
  if (!Object.hasOwn(training, name)) throw new Error(tr("Unbekannte Klasse.", "Unknown class."));
  return {
    proficiencies: training[name],
    skill: name === "Bard" ? "any" : name === "Ranger" || name === "Rogue" ? "class" : "none",
    instrument: name === "Bard",
  } as const;
}

export function hitDicePools(rules: RulesEngine, tracks: readonly ClassLevel[]) {
  totalLevel(tracks);
  const pools: Record<number, number> = {};
  for (const { className, level } of tracks) {
    const die = rules.getClass(className)!.hitDie;
    pools[die] = (pools[die] ?? 0) + level;
  }
  return pools;
}

/** Pact Magic is a separate pool, never a second source of the Spellcasting feature.
 * Combined slots can upcast a spell; they cannot unlock a higher-level preparation. */
export function spellPools(rules: RulesEngine, tracks: readonly ClassLevel[]) {
  totalLevel(tracks);
  const casting = tracks.filter(t => FULL_CASTERS.includes(t.className)
    || (HALF_CASTERS.includes(t.className) && (rules.id === "5e-2024" || t.level >= 2)));
  const pact = tracks.find(t => t.className === "Warlock");
  const extra = pact ? rules.spellSlots("Warlock", pact.level) : [];
  if (!casting.length) return extra;
  if (casting.length === 1) return [...rules.spellSlots(casting[0].className, casting[0].level), ...extra];
  const round = rules.id === "5e-2014" ? Math.floor : Math.ceil;
  const casterLevel = casting.reduce((sum, t) =>
    sum + (HALF_CASTERS.includes(t.className) ? round(t.level / 2) : t.level), 0);
  return [...slotRows(FULL_SLOTS[casterLevel - 1]), ...extra];
}

export function classCasting(rules: RulesEngine, tracks: readonly ClassLevel[], abilities: Abilities) {
  totalLevel(tracks);
  return tracks.flatMap(({ className, level }) => {
    const slots = rules.spellSlots(className, level);
    if (!slots.length) return [];
    return [{
      className, level, ability: rules.getClass(className)!.caster,
      maxSpellLevel: Math.max(...slots.map(s => s.spellLevel)),
      cantrips: rules.cantrips(className, level),
      spells: rules.spellCount(className, level, abilities),
    }];
  });
}
