import { tr } from "../i18n/locale";
import { profBonus } from "../data/srd";
import { fmtMod, mod } from "../lib/types";
import type { SurvivalSheet } from "./championSurvival";
import { effectiveAbilities } from "./items";
import { classLevels } from "./multiclass";

export const GIANT_KEY = "Giant Ancestry";

// SRD 5.2.1, pp. 85–86. Timing, targets and damage resolution stay with the table.
export const GIANTS = [
  { id: "Cloud", name: "Cloud’s Jaunt",
    get detail() { return tr("Bonusaktion: Teleportiere dich magisch bis zu 30 Fuß an einen freien Platz, den du sehen kannst.",
      "As a bonus action, magically teleport up to 30 ft to an unoccupied space you can see."); } },
  { id: "Fire", name: "Fire’s Burn",
    get detail() { return tr("Wenn dein Angriffswurf trifft und Schaden verursacht, erleidet das Ziel zusätzlich 1W10 Feuerschaden.",
      "When your attack roll hits and deals damage, the target takes an extra 1d10 fire damage."); } },
  { id: "Frost", name: "Frost’s Chill",
    get detail() { return tr("Wenn dein Angriffswurf trifft und Schaden verursacht, erleidet das Ziel zusätzlich 1W6 Kälteschaden. Seine Bewegungsrate sinkt bis zum Beginn deines nächsten Zugs um 10 Fuß.",
      "When your attack roll hits and deals damage, the target takes an extra 1d6 cold damage and its speed drops by 10 ft until the start of your next turn."); } },
  { id: "Hill", name: "Hill’s Tumble",
    get detail() { return tr("Wenn du mit einem Angriffswurf eine Kreatur der Größenkategorie Groß oder kleiner triffst und ihr Schaden zufügst, kannst du sie zu Boden werfen (Zustand: Liegend).",
      "When your attack roll hits and damages a Large or smaller creature, you can knock it prone."); } },
  { id: "Stone", name: "Stone’s Endurance",
    get detail() { return tr("Reaktion, wenn du Schaden erleidest: Verringere den Schaden um 1W12 + Konstitutionsmodifikator.",
      "When you take damage, use your reaction to reduce it by 1d12 + your Constitution modifier."); } },
  { id: "Storm", name: "Storm’s Thunder",
    get detail() { return tr("Reaktion, wenn dir eine Kreatur in höchstens 60 Fuß Entfernung Schaden zufügt: Sie erleidet 1W8 Schallschaden.",
      "When a creature within 60 ft damages you, use your reaction to deal 1d8 thunder damage to it."); } },
] as const;

export function giantFeature(id: string) {
  return `${GIANT_KEY}: ${id} (Goliath)`;
}

// The generic species trait is not a selection. Count malformed markers too, so editors can repair them.
export function isGiantMarker(feature: string) {
  return /^\s*giant\s+ancestry\s*:/i.test(feature);
}

export function giantChoice(features?: readonly string[]) {
  if (!Array.isArray(features) || features.some(f => typeof f !== "string")) return;
  const markers = features.filter(isGiantMarker);
  if (markers.length === 1) return GIANTS.find(g => giantFeature(g.id) === markers[0]);
}

function valid(n: number, max = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(n) && n >= 0 && n <= max;
}

export function giantAncestry(c: SurvivalSheet) {
  const edition: unknown = c.ruleset;
  if (c.species !== "Goliath" || (edition !== undefined && edition !== "5e-2024" && edition !== "2024")) return;
  const choice = giantChoice(c.features);
  const { currentHp, maxHp, tempHp = 0, exhaustion = 0, deathSaves = { success: 0, fail: 0 },
    usesUsed = {}, items = [] } = c;
  if (!choice || !valid(maxHp) || !maxHp || !valid(currentHp, maxHp) || !valid(tempHp)
    || !valid(exhaustion, 6) || !deathSaves || !valid(deathSaves.success, 3) || !valid(deathSaves.fail, 3)
    || !usesUsed || typeof usesUsed !== "object" || Array.isArray(usesUsed) || !Array.isArray(items)) return;

  let expression: string | undefined;
  try {
    classLevels(c);
    switch (choice.id) {
      case "Fire": expression = "1d10"; break;
      case "Frost": expression = "1d6"; break;
      case "Storm": expression = "1d8"; break;
      case "Stone": {
        if (!valid(c.abilities?.con, 30) || !c.abilities.con) return;
        const { con } = effectiveAbilities("5e-2024", c.abilities, items).abilities;
        if (!valid(con, 30) || !con) return;
        expression = "1d12" + fmtMod(mod(con));
        break;
      }
    }
  } catch {
    return; // Malformed progression or inventory.
  }
  const max = profBonus(c.level);
  const { [GIANT_KEY]: used = 0 } = usesUsed;
  if (!valid(used, max)) return;
  const available = used < max && currentHp > 0 && exhaustion < 6 && deathSaves.fail < 3;
  return { choice, max, used, available, ...(expression ? { expression } : {}) };
}
