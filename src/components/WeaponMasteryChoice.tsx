import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { itemText } from "../i18n/reference";
// Weapon Mastery choice (SRD 5.2.1): builder, guided level-up and the sheet's Long Rest dialog.
import { MASTERY_TEXT, masteryOptions, masteryWeapon } from "../rules/weaponMastery";
import "./StartingEquipment.css";

export function WeaponMasteryChoice({ className, count, value, onChange, fixed = [], original, swapLimit, highlight = [], disabled }: {
  className: string;
  /** Number of weapon kinds the class table gives at this level. */
  count: number;
  value: string[];
  onChange: (next: string[]) => void;
  /** Choices that stay (level-up adds to them). */
  fixed?: string[];
  /** Long Rest: the choices before the rest; at most swapLimit of them can be replaced. */
  original?: string[];
  swapLimit?: number;
  /** Weapons the character carries or gets from the starting package (marked, listed first). */
  highlight?: string[];
  disabled?: boolean;
}) {
  const options = masteryOptions(className);
  const replaced = original ? value.filter((id) => !original.includes(id)).length : 0;
  const sorted = [...options].sort((a, b) => Number(highlight.includes(b.id)) - Number(highlight.includes(a.id)));
  const groups = [
    { label: "Simple Weapons", list: sorted.filter((w) => !w.martial) },
    { label: "Martial Weapons", list: sorted.filter((w) => w.martial) },
  ].filter((g) => g.list.length);
  const toggle = (id: string) => {
    if (value.includes(id)) { if (!fixed.includes(id)) onChange(value.filter((x) => x !== id)); return; }
    if (value.length >= count) return;
    if (original && !original.includes(id) && swapLimit !== undefined && replaced >= swapLimit) return;
    onChange([...value, id]);
  };
  return (
    <div className="card bld-options wm-choice" data-testid="weapon-mastery">
      <h3>{term("Weapon Mastery")} <span className="bld-count">{value.length}/{count}</span></h3>
      <p className="bld-hint">
        {className === "Barbarian" ? tr("Wähle einfache Nahkampfwaffen oder Nahkampf-Kriegswaffen.", "Choose Simple or Martial Melee Weapons.") : className === "Rogue"
          ? tr("Wähle Waffen, mit denen du geübt bist (einfache Waffen oder Kriegswaffen mit Finesse oder Leicht).", "Choose weapons you’re proficient with (Simple Weapons or Martial Weapons with Finesse or Light).") : tr("Wähle Arten von einfachen Waffen oder Kriegswaffen.", "Choose types of Simple or Martial Weapons.")}
        {" "}{tr("Du nutzt deren Meisterschaftseigenschaft.", "You can use their mastery properties.")} {["Barbarian", "Fighter"].includes(className)
          ? tr("Nach einer langen Rast kannst du eine Wahl tauschen.", "You can replace one choice after a Long Rest.") : tr("Nach einer langen Rast kannst du alle Wahlen ändern.", "You can change all your choices after a Long Rest.")}
      </p>
      {original && swapLimit !== undefined && swapLimit < count && <p className="bld-hint">{tr("Getauscht", "Replaced")}: {replaced}/{swapLimit}</p>}
      {groups.map((g) => (
        <div key={g.label}>
          <div className="bld-label">{term(g.label)}</div>
          <div className="bld-chips">
            {g.list.map((w) => {
              const on = value.includes(w.id);
              const blocked = !on && (value.length >= count
                || (!!original && !original.includes(w.id) && swapLimit !== undefined && replaced >= swapLimit));
              return (
                <button key={w.id} type="button" className={`bld-chip ${on ? "on" : ""}`} aria-pressed={on}
                  disabled={disabled || blocked || (on && fixed.includes(w.id))} title={MASTERY_TEXT[w.mastery].srd} onClick={() => toggle(w.id)}>
                  {itemText(w, "5e-2024").name} <small className="muted">· {term(w.mastery)}</small>{highlight.includes(w.id) && <span className="wm-tag">{tr("dabei", "carried")}</span>}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      {value.length > 0 && (
        <ul className="wm-list">
          {value.map((id) => {
            const w = masteryWeapon(id);
            return w ? <li key={id}><strong>{itemText(w, "5e-2024").name} · {term(w.mastery)}</strong> <span className="muted">{MASTERY_TEXT[w.mastery].hint}</span></li> : null;
          })}
        </ul>
      )}
      <small className="muted">{tr("Texte zur Waffenbeherrschung: SRD 5.2.1, CC-BY-4.0.", "Weapon Mastery text: SRD 5.2.1, CC-BY-4.0.")}</small>
    </div>
  );
}
