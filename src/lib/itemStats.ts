import { equipmentLabel as label } from "../i18n/itemLabels";
import { formatLocale, tr } from "../i18n/locale";
import type { ItemArmor, ItemWeapon, SrdItem } from "../rules/items";
import type { Ruleset } from "../rules/types";

/** One-line key stats of a catalog entry or an inventory item. */
export function statLine(x: { weapon?: ItemWeapon; armor?: ItemArmor; magic?: SrdItem["magic"]; rarity?: string; attunement?: boolean;
  magicBonus?: number; cost?: string; weight?: number }, edition: Ruleset, withCost = true): string {
  const parts: string[] = [];
  if (x.weapon) {
    const w = x.weapon;
    parts.push(`${w.dmg || "—"} ${label(w.type)}`.trim());
    const props = w.properties.map((p) => p === "Versatile" && w.versatile ? `${label(p)} (${w.versatile})`
      : (p === "Thrown" || p === "Ammunition") && w.range ? `${label(p)} (${w.range} ${tr("Fuß", "ft")})` : label(p));
    if (w.ranged && w.range && !w.properties.some((p) => p === "Ammunition" || p === "Thrown")) props.push(w.range + tr(" Fuß", " ft"));
    if (props.length) parts.push(props.join(", "));
    if (edition === "5e-2024" && w.mastery) parts.push(`${tr("Meisterschaft", "Mastery")}: ${label(w.mastery)}`);
  }
  if (x.armor) {
    const a = x.armor;
    const ac = tr("RK", "AC");
    const dex = tr("GES", "DEX");
    parts.push(a.type === "shield" ? `${ac} +${a.ac}` : `${ac} ${a.ac}${a.type === "light" ? ` + ${dex}` : a.type === "medium" ? ` + ${dex} (max. ${a.dexMax ?? 2})` : ""}`);
    if (a.strength) parts.push(`${tr("Stä", "Str")} ${a.strength}`);
    if (a.stealthDisadvantage) parts.push(tr("Heimlichkeit: Nachteil", "Stealth: Disadvantage"));
  }
  if (x.magicBonus) parts.push(`+${x.magicBonus}`);
  const rarity = x.magic?.rarity ?? x.rarity;
  if (rarity) parts.push(label(rarity));
  if (x.magic?.attunement || x.attunement) parts.push(tr("Einstimmung", "Attunement") + (typeof x.magic?.attunement === "string" ? " " + label(x.magic.attunement) : ""));
  if (withCost && x.cost) parts.push(tr(x.cost.replace(/\b([cgsep])p\b/gi, (_, c: string) => (c.toUpperCase() === "C" ? "K" : c.toUpperCase()) + "M"), x.cost));
  if (withCost && x.weight) parts.push(`${x.weight.toLocaleString(formatLocale())} ${tr("Pfund", "lb.")}`);
  return parts.join(" · ");
}
