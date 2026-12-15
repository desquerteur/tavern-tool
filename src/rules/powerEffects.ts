type Path = { className: string; level: number };
type Spell = { name: string; range: string; level: number; homebrew?: boolean };

// SRD 5.2.1: gate by class level. The caller resolves the edition and
// permanent option on this class track before requesting either effect.
export function strikeEffect(path: Path, choice?: string) {
  const divine = path.className === "Cleric" && choice === "Divine Strike";
  const primal = path.className === "Druid" && choice === "Primal Strike";
  if (path.level < 7 || (!divine && !primal)) return;
  const count = path.level >= (divine ? 14 : 15) ? 2 : 1;
  return {
    name: divine ? "Divine Strike" : "Primal Strike", primal, dice: count + "d8", critical: count * 2 + "d8",
    types: divine ? ["Necrotic", "Radiant"] : ["Cold", "Fire", "Lightning", "Thunder"],
  };
}

export function potentEffect(path: Path, choice: string | undefined, spell: Spell, wisdom: number, total: number) {
  if (choice !== "Potent Spellcasting" || path.level < 7 || spell.level !== 0 || spell.homebrew) return;
  const druid = path.className === "Druid";
  if (!druid && path.className !== "Cleric") return;
  let range = spell.range;
  // Spare the Dying's printed range scales with character level, before
  // the flat increase from Improved Elemental Fury.
  if (spell.name === "Spare the Dying") range = (total >= 17 ? 120 : total >= 11 ? 60 : 30) + " feet";
  const feet = /^(\d+) feet$/.exec(range);
  if (druid && path.level >= 15 && feet && Number(feet[1]) >= 10) range = Number(feet[1]) + 300 + " feet";
  return { bonus: wisdom, range, tempHp: !druid && path.level >= 14 ? Math.max(0, 2 * wisdom) : 0 };
}
