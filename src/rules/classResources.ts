/** Single-class resource counters adapted from the CC-BY-4.0 SRDs 5.1 and 5.2.1.
 * Existing labels double as keys; new keys omit typographic apostrophes; keep them stable across releases. */
import { mod, type Character } from "../lib/types";
import { profBonus } from "../data/srd";
import { getRuleset } from "./index";
import { classLevels } from "./multiclass";
import { isLargeFormEligible, LARGE_ACTIVE, LARGE_FORM } from "./largeForm";
import { pointKey } from "./metamagic";
import { ARCANE_RECOVERY, LAND_RECOVERY, LAND_SLOT_RECOVERY } from "./druidLand";
import { INITIATE_LISTS, HUMAN_INITIATE, MAGIC_INITIATE } from "./magicInitiate";

type ResourceSheet = Pick<Character, "className" | "subclass" | "progression" | "species" | "ruleset" | "level" | "abilities"> & {
  usesUsed?: Record<string, number>;
};

export const SORCEROUS_RESTORATION = "Sorcerous Restoration";

/** SRD 5.2.1: only expended points on the actual Sorcerer track can be restored. */
export function sorcerousRestoration(c: Pick<Character, "className" | "level" | "ruleset" | "progression"> & {
  usesUsed?: Record<string, number>;
}) {
  if (getRuleset(c) !== "5e-2024") return;
  let level: number;
  try {
    level = classLevels(c).find(row => row.className === "Sorcerer")?.level ?? 0;
  } catch {
    return; // Never fall back to total level on an incomplete progression.
  }
  if (level < 5) return;
  const spent = c.usesUsed?.[pointKey] ?? 0;
  if (!Number.isInteger(spent) || spent < 0 || spent > level) return;
  const used = (c.usesUsed?.[SORCEROUS_RESTORATION] ?? 0) !== 0;
  return { max: used ? 0 : Math.min(spent, Math.floor(level / 2)), spent, used };
}

type Reset = "short" | "long" | "day" | number; // number = partial Short Rest recharge
export interface LimitedUse { key: string; name: string; max: number; reset: Reset; note: string }

export function limitedUses(c: ResourceSheet): LimitedUse[] {
  const old = getRuleset(c) === "5e-2014";
  const L = c.level;
  const cha = mod(c.abilities?.cha ?? 10);
  const wis = Math.max(1, mod(c.abilities?.wis ?? 10));
  const pb = profBonus(L);
  const out: LimitedUse[] = [];
  const add = (name: string, max: number, reset: Reset, note: string) => {
    if (max > 0) out.push({ key: name.replaceAll("’", ""), name, max, reset, note });
  };
  const by = (...levels: number[]) => levels.filter(from => L >= from).length;
  switch (c.className) {
    case "Barbarian":
      if (!old || L < 20) add("Rage", by(1, 1, 3, 6, 12, 17), old ? "long" : 1, "Bonus Action");
      if (!old && L >= 15) add("Persistent Rage", 1, "long", "Bei Initiative alle Rage-Nutzungen zurück");
      break;
    case "Bard":
      add("Bardic Inspiration", Math.max(1, cha), L >= 5 ? "short" : "long", `Bonus Action, d${6 + 2 * by(5, 10, 15)}`);
      break;
    case "Cleric":
      add("Channel Divinity", old ? by(2, 6, 18) : by(2, 2, 6, 18), old ? "short" : 1, "Göttliche Kraft");
      break;
    case "Druid":
      if (!old || L < 20) add("Wild Shape", old ? by(2, 2) : by(2, 2, 6, 17), old ? "short" : 1, old ? "Aktion" : "Bonus Action");
      break;
    case "Fighter":
      add("Second Wind", old ? 1 : by(1, 1, 4, 10), old ? "short" : 1, "Bonus Action, 1d10 + Level HP");
      add("Action Surge", by(2, 17), "short", "Zusätzliche Aktion im eigenen Zug · einmal pro Zug" + (old ? "" : " · keine Magic-Aktion"));
      add("Indomitable", by(9, 13, 17), "long", "Misslungenen Rettungswurf wiederholen" + (old ? "" : " · +" + L));
      break;
    case "Monk":
      if (L >= 2) {
        if (old) add("Ki Points", L, "short", "Mindestens 30 Minuten meditieren");
        else {
          add("Focus Points", L, "short", "Flurry of Blows, Patient Defense, Step of the Wind");
          add("Uncanny Metabolism", 1, "long", "Bei Initiative Focus Points und HP zurück");
        }
      }
      if (L >= 6 && c.subclass === (old ? "Way of the Open Hand" : "Warrior of the Open Hand")) {
        add("Wholeness of Body", old ? 1 : wis, "long", old ? "Aktion · Selbstheilung" : "Bonusaktion · Selbstheilung");
      }
      break;
    case "Paladin":
      add("Lay on Hands", L * 5, "long", "Heilvorrat in HP");
      if (old) {
        add("Divine Sense", 1 + cha, "long", "Aktion");
        if (L >= 14) add("Cleansing Touch", Math.max(1, cha), "long", "Zauber beenden");
      } else {
        if (L >= 2) add("Paladin’s Smite", 1, "long", "Divine Smite ohne Slot");
        if (L >= 5) add("Faithful Steed", 1, "long", "Find Steed ohne Slot");
      }
      add("Channel Divinity", old ? by(3) : by(3, 3, 11), old ? "short" : 1, "Göttliche Kraft");
      break;
    case "Ranger":
      if (!old) {
        add("Favored Enemy", by(1, 1, 5, 9, 13, 17), "long", "Hunter’s Mark ohne Slot");
        if (L >= 10) add("Tireless", wis, "long", "Temporäre HP");
        if (L >= 14) add("Nature’s Veil", wis, "long", "Unsichtbar als Bonus Action");
      }
      break;
    case "Rogue":
      if (L >= 20) add("Stroke of Luck", 1, "short", "Fehlschlag abwenden");
      break;
    case "Sorcerer":
      if (!old) add("Innate Sorcery", 2, "long", "Bonus Action, 1 Minute");
      if (L >= 2) add(pointKey, L, old && L >= 20 ? 4 : "long", "Metamagic, Slots erschaffen");
      if (!old && L >= 5) add(SORCEROUS_RESTORATION, 1, "long", `Bei einer kurzen Rast bis zu ${Math.floor(L / 2)} Sorcery Points zurückerhalten`);
      break;
    case "Warlock":
      if (old && L >= 20) add("Eldritch Master", 1, "long", "Pact Slots zurück");
      if (!old && L >= 2) add("Magical Cunning", 1, "long", L >= 20 ? "Alle Pact Slots zurück" : "Halbe Pact Slots zurück (aufrunden)");
      if (!old && L >= 9) add("Contact Patron", 1, "long", "Contact Other Plane ohne Slot");
      for (let grade = 6; grade <= 9 && L >= grade * 2 - 1; grade++) add(`Mystic Arcanum ${grade}`, 1, "long", `Grad ${grade} ohne Slot`);
      break;
    case "Wizard":
      add(ARCANE_RECOVERY, 1, old ? "day" : "long", "Verbrauchte Spell Slots bei einer kurzen Rast auswählen");
      break;
  }
  if (c.species === "Dragonborn") add("Breath Weapon", old ? 1 : pb, old ? "short" : "long", old ? "Aktion" : "Ersetzt einen Angriff");
  if (old && c.species === "Half-Orc") add("Relentless Endurance", 1, "long", "Auf 1 HP statt 0");
  if (!old && c.species === "Orc") {
    add("Adrenaline Rush", pb, "short", "Dash als Bonus Action");
    add("Relentless Endurance", 1, "long", "Auf 1 HP statt 0");
  }
  if (!old && c.species === "Goliath") add("Giant Ancestry", pb, "long", "Kraft deines Riesenerbes");
  if (isLargeFormEligible(c)) add(LARGE_FORM, 1, "long", "Bonusaktion · bis zu 10 Minuten");
  return out;
}

export const resetLabel = (reset: Reset) => reset === "day" ? "1× täglich (manuell)"
  : reset === "long" ? "Lange Rast" : reset === "short" ? "Kurze oder lange Rast"
  : `Kurze Rast: +${reset}, lange Rast: alle`;

export function spentCount(use: LimitedUse, used?: number) {
  return Number.isInteger(used) ? Math.min(use.max, Math.max(0, used!)) : 0;
}

/** Sparse changes for field-path writes. Keep long-rest-only and unrelated entries intact. */
export function shortRestUses(c: ResourceSheet, uses = limitedUses(c)) {
  const next: Record<string, number> = {};
  for (const use of uses) {
    const spent = c.usesUsed?.[use.key];
    // The ten-minute transformation expires before the rest finishes; the use stays spent.
    if (use.key === LARGE_FORM && spent === 1 && c.usesUsed?.[LARGE_ACTIVE] === 1) next[LARGE_ACTIVE] = 0;
    if (!spent || use.reset === "long" || use.reset === "day") continue;
    next[use.key] = use.reset === "short" ? 0 : Math.max(0, spentCount(use, spent) - use.reset);
  }
  return next;
}

/** Only clear counters owned by this sheet. Never discard unknown or daily counters. */
export function longRestUses(c: ResourceSheet, uses = limitedUses(c)) {
  const next = { ...c.usesUsed };
  for (const use of uses) {
    if (use.reset !== "day") delete next[use.key];
    if (use.key === LARGE_FORM) delete next[LARGE_ACTIVE];
  }
  delete next[LAND_SLOT_RECOVERY];
  if (getRuleset(c) === "5e-2024") {
    delete next[LAND_RECOVERY];
    delete next[MAGIC_INITIATE];
    delete next[HUMAN_INITIATE];
    for (const list of INITIATE_LISTS) delete next[MAGIC_INITIATE + ": " + list];
  }
  return next;
}
