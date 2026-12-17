import { tr } from "./locale";
import { term } from "./terms";

export type BreathShape = "line" | "cone";
const colors: Record<string, string> = {
  Black: "Schwarz", Blue: "Blau", Brass: "Messing", Bronze: "Bronze", Copper: "Kupfer",
  Gold: "Gold", Green: "Grün", Red: "Rot", Silver: "Silber", White: "Weiß",
};

// Only use on canonical ancestry IDs, not matching words in character or item names.
export function dragonName(id: string) {
  return Object.hasOwn(colors, id) ? tr(colors[id], id) : id;
}

export function breathShape(shape: BreathShape) {
  return shape === "line" ? tr("Linie (30 × 5 Fuß)", "30 × 5 ft line") : tr("Kegel (15 Fuß)", "15 ft cone");
}

export function breathSave(save: "DEX" | "CON", dc: number) {
  return term(save) + tr("-Rettungswurf SG ", " save DC ") + dc;
}

export function breathResult(expression: string, shape: BreathShape, save: "DEX" | "CON", dc: number, total: number) {
  const half = Math.floor(total / 2);
  return () => [expression, breathShape(shape), breathSave(save, dc), tr("Bei Erfolg: ", "On success: ") + half].join(" · ");
}
