import type { ItemArmor, ItemWeapon, SrdItem } from "../rules/items";
import type { Ruleset } from "../rules/types";

/** One-line key stats of a catalog entry or an inventory item. */
export function statLine(x: { weapon?: ItemWeapon; armor?: ItemArmor; magic?: SrdItem["magic"]; rarity?: string; attunement?: boolean;
  magicBonus?: number; cost?: string; weight?: number }, edition: Ruleset, withCost = true): string {
  const parts: string[] = [];
  if (x.weapon) {
    const w = x.weapon;
    parts.push(`${w.dmg || "—"} ${w.type}`.trim());
    const props = w.properties.map((p) => p === "Versatile" && w.versatile ? `Versatile (${w.versatile})`
      : (p === "Thrown" || p === "Ammunition") && w.range ? `${p} (${w.range})` : p);
    if (w.ranged && w.range && !w.properties.some((p) => p === "Ammunition" || p === "Thrown")) props.push(w.range);
    if (props.length) parts.push(props.join(", "));
    if (edition === "5e-2024" && w.mastery) parts.push(`Mastery: ${w.mastery}`);
  }
  if (x.armor) {
    const a = x.armor;
    parts.push(a.type === "shield" ? `AC +${a.ac}` : `AC ${a.ac}${a.type === "light" ? " + DEX" : a.type === "medium" ? ` + DEX (max ${a.dexMax ?? 2})` : ""}`);
    if (a.strength) parts.push(`Str ${a.strength}`);
    if (a.stealthDisadvantage) parts.push("Stealth: Disadvantage");
  }
  if (x.magicBonus) parts.push(`+${x.magicBonus}`);
  const rarity = x.magic?.rarity ?? x.rarity;
  if (rarity) parts.push(rarity);
  if (x.magic?.attunement || x.attunement) parts.push(typeof x.magic?.attunement === "string" ? `Attunement ${x.magic.attunement}` : "Attunement");
  if (withCost && x.cost) parts.push(x.cost);
  if (withCost && x.weight) parts.push(`${x.weight} lb.`);
  return parts.join(" · ");
}
