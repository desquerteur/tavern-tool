/** Single-class resource counters adapted from the CC-BY-4.0 SRDs 5.1 and 5.2.1.
 * Existing labels double as keys; new keys omit typographic apostrophes; keep them stable across releases. */
import { tr } from "../i18n/locale";
import { spellName } from "../i18n/reference";
import { term } from "../i18n/terms";
import { mod, type Character } from "../lib/types";
import { profBonus } from "../data/srd";
import { getRuleset } from "./index";
import { classLevels } from "./multiclass";
import { FLIGHT, FLIGHT_ACTIVE, isFlightEligible, isLargeFormEligible, LARGE_ACTIVE, LARGE_FORM } from "./largeForm";
import { isStonecunningEligible, STONE_KEY } from "./stonecunning";
import { gnomeChoice } from "./gnome";
import { elfResources } from "./elf";
import { tieflingResources } from "./tiefling";
import { pointKey } from "./metamagic";
import { ARCANE_RECOVERY, LAND_RECOVERY, LAND_SLOT_RECOVERY } from "./druidLand";
import { INITIATE_LISTS, HUMAN_INITIATE, MAGIC_INITIATE } from "./magicInitiate";

type ResourceSheet = Pick<Character, "className" | "subclass" | "progression" | "species" | "ruleset" | "level" | "abilities"> & {
  features?: string[];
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
  const freeCast = (spell: string) => spellName(spell, getRuleset(c)) + tr(" ohne Zauberplatz", " without a spell slot");
  const by = (...levels: number[]) => levels.filter(from => L >= from).length;
  switch (c.className) {
    case "Barbarian":
      if (!old || L < 20) add("Rage", by(1, 1, 3, 6, 12, 17), old ? "long" : 1, tr("Bonusaktion", "Bonus action"));
      if (!old && L >= 15) add("Persistent Rage", 1, "long", tr("Beim Initiativewurf alle Anwendungen von Kampfrausch zurückerhalten", "Regain all uses of Rage when you roll initiative"));
      break;
    case "Bard":
      add("Bardic Inspiration", Math.max(1, cha), L >= 5 ? "short" : "long", tr("Bonusaktion, W", "Bonus action, d") + (6 + 2 * by(5, 10, 15)));
      break;
    case "Cleric":
      add("Channel Divinity", old ? by(2, 6, 18) : by(2, 2, 6, 18), old ? "short" : 1, tr("Göttliche Kraft", "Divine power"));
      break;
    case "Druid":
      if (!old || L < 20) add("Wild Shape", old ? by(2, 2) : by(2, 2, 6, 17), old ? "short" : 1, old ? tr("Aktion", "Action") : tr("Bonusaktion", "Bonus action"));
      break;
    case "Fighter":
      add("Second Wind", old ? 1 : by(1, 1, 4, 10), old ? "short" : 1, tr("Bonusaktion, 1W10 + Kämpferstufe TP", "Bonus action, 1d10 + Fighter level HP"));
      add("Action Surge", by(2, 17), "short", tr(
        "Zusätzliche Aktion im eigenen Zug · einmal pro Zug", "Extra action on your turn · once per turn")
        + (old ? "" : tr(" · keine Magie-Aktion", " · no Magic action")));
      add("Indomitable", by(9, 13, 17), "long", tr("Misslungenen Rettungswurf wiederholen", "Reroll a failed saving throw") + (old ? "" : " · +" + L));
      break;
    case "Monk":
      if (L >= 2) {
        if (old) add("Ki Points", L, "short", tr("Mindestens 30 Minuten meditieren", "Meditate for at least 30 minutes"));
        else {
          add("Focus Points", L, "short", ["Flurry of Blows", "Patient Defense", "Step of the Wind"].map(name => term(name)).join(", "));
          add("Uncanny Metabolism", 1, "long", tr("Beim Initiativewurf Fokuspunkte und TP zurückerhalten", "Regain Focus Points and HP when you roll initiative"));
        }
      }
      if (L >= 6 && c.subclass === (old ? "Way of the Open Hand" : "Warrior of the Open Hand")) {
        add("Wholeness of Body", old ? 1 : wis, "long", old ? tr("Aktion · Selbstheilung", "Action · Heal yourself") : tr("Bonusaktion · Selbstheilung", "Bonus action · Heal yourself"));
      }
      break;
    case "Paladin":
      add("Lay on Hands", L * 5, "long", tr("Heilvorrat in TP", "Healing pool in HP"));
      if (old) {
        add("Divine Sense", 1 + cha, "long", tr("Aktion", "Action"));
        if (L >= 14) add("Cleansing Touch", Math.max(1, cha), "long", tr("Zauber beenden", "End a spell"));
      } else {
        if (L >= 2) add("Paladin’s Smite", 1, "long", freeCast("Divine Smite"));
        if (L >= 5) add("Faithful Steed", 1, "long", freeCast("Find Steed"));
      }
      add("Channel Divinity", old ? by(3) : by(3, 3, 11), old ? "short" : 1, tr("Göttliche Kraft", "Divine power"));
      break;
    case "Ranger":
      if (!old) {
        add("Favored Enemy", by(1, 1, 5, 9, 13, 17), "long", freeCast("Hunter's Mark"));
        if (L >= 10) add("Tireless", wis, "long", tr("Temporäre TP", "Temporary HP"));
        if (L >= 14) add("Nature’s Veil", wis, "long", tr("Als Bonusaktion unsichtbar werden", "Turn invisible as a bonus action"));
      }
      break;
    case "Rogue":
      if (L >= 20) add("Stroke of Luck", 1, "short", tr("Fehlschlag abwenden", "Prevent failure"));
      break;
    case "Sorcerer":
      if (!old) add("Innate Sorcery", 2, "long", tr("Bonusaktion, 1 Minute", "Bonus action, 1 minute"));
      if (L >= 2) add(pointKey, L, old && L >= 20 ? 4 : "long", tr("Metamagie, Zauberplätze erschaffen", "Metamagic, create spell slots"));
      if (!old && L >= 5) add(SORCEROUS_RESTORATION, 1, "long", tr(
        `Bei einer kurzen Rast bis zu ${Math.floor(L / 2)} Zaubereipunkte zurückerhalten`,
        `Regain up to ${Math.floor(L / 2)} Sorcery Points on a short rest`));
      break;
    case "Warlock":
      if (old && L >= 20) add("Eldritch Master", 1, "long", tr("Paktmagie-Zauberplätze zurückerhalten", "Regain Pact Magic slots"));
      if (!old && L >= 2) add("Magical Cunning", 1, "long", L >= 20
        ? tr("Alle Paktmagie-Zauberplätze zurückerhalten", "Regain all Pact Magic slots")
        : tr("Hälfte der Paktmagie-Zauberplätze zurückerhalten (aufrunden)", "Regain half your Pact Magic slots (round up)"));
      if (!old && L >= 9) add("Contact Patron", 1, "long", freeCast("Contact Other Plane"));
      for (let grade = 6; grade <= 9 && L >= grade * 2 - 1; grade++) {
        add(`Mystic Arcanum ${grade}`, 1, "long", tr(`Grad ${grade} ohne Zauberplatz`, `Level ${grade} without a spell slot`));
      }
      break;
    case "Wizard":
      add(ARCANE_RECOVERY, 1, old ? "day" : "long", tr("Verbrauchte Zauberplätze bei einer kurzen Rast auswählen", "Choose expended spell slots during a short rest"));
      break;
  }
  if (c.species === "Dragonborn") add("Breath Weapon", old ? 1 : pb, old ? "short" : "long", old ? tr("Aktion", "Action") : tr("Ersetzt einen Angriff", "Replaces one attack"));
  if (old && c.species === "Half-Orc") add("Relentless Endurance", 1, "long", tr("Auf 1 TP statt 0", "Drop to 1 HP instead of 0"));
  if (!old && c.species === "Orc") {
    add("Adrenaline Rush", pb, "short", tr("Spurt als Bonusaktion", "Dash as a bonus action"));
    add("Relentless Endurance", 1, "long", tr("Auf 1 TP statt 0", "Drop to 1 HP instead of 0"));
  }
  if (!old && c.species === "Goliath") add("Giant Ancestry", pb, "long", tr("Kraft deiner riesischen Abstammung", "Power of your giant ancestry"));
  if (gnomeChoice(c)?.lineage === "Forest Gnome") add("Gnomish Lineage", pb, "long", freeCast("Speak with Animals"));
  for (const { key, spell } of elfResources(c)) add(key, 1, "long", freeCast(spell));
  for (const { key, spell } of tieflingResources(c)) {
    const grade = old && spell === "Hellish Rebuke" ? tr(" (Grad 2)", " (level 2)") : "";
    add(key, 1, "long", freeCast(spell) + grade);
  }
  if (isStonecunningEligible(c)) add(STONE_KEY, pb, "long", tr("Bonusaktion · 60 ft · 10 Minuten", "Bonus action · 60 ft · 10 minutes"));
  if (isLargeFormEligible(c)) add(LARGE_FORM, 1, "long", tr("Bonusaktion · bis zu 10 Minuten", "Bonus action · Up to 10 minutes"));
  if (isFlightEligible(c)) add(FLIGHT, 1, "long", tr("Bonusaktion · bis zu 10 Minuten", "Bonus action · Up to 10 minutes"));
  return out;
}

export const resetLabel = (reset: Reset) => reset === "day" ? tr("1× täglich (manuell)", "Once daily (manual)")
  : reset === "long" ? tr("Lange Rast", "Long rest") : reset === "short" ? tr("Kurze oder lange Rast", "Short or long rest")
  : tr(`Kurze Rast: +${reset}, lange Rast: alle`, `Short rest: +${reset}, long rest: all`);

export function spentCount(use: LimitedUse, used?: number) {
  return Number.isInteger(used) ? Math.min(use.max, Math.max(0, used!)) : 0;
}

function activeTraitKey(key: string) {
  if (key === LARGE_FORM) return LARGE_ACTIVE;
  if (key === FLIGHT) return FLIGHT_ACTIVE;
}

/** Sparse changes for field-path writes. Keep long-rest-only and unrelated entries intact. */
export function shortRestUses(c: ResourceSheet, uses = limitedUses(c)) {
  const next: Record<string, number> = {};
  for (const use of uses) {
    const spent = c.usesUsed?.[use.key];
    // A standard Short Rest ends ten-minute traits without refunding the use.
    const active = activeTraitKey(use.key);
    if (active && spent === 1 && c.usesUsed?.[active] === 1) next[active] = 0;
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
    const active = activeTraitKey(use.key);
    if (active) delete next[active];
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
