import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { spellName } from "../i18n/reference";
import type { Character } from "../lib/types";
import { landSpells, type LandCantrip, type LandTerrain } from "../rules/druidLand";

export function TerrainChoice({ options, value, onChange, edition, level, disabled }: {
  options: readonly LandTerrain[];
  value?: LandTerrain;
  onChange: (value: LandTerrain | undefined) => void;
  edition: Character["ruleset"];
  level: number;
  disabled?: boolean;
}) {
  const spells = landSpells(edition, level, value);
  return (
    <div className="land-choice">
      <label>
        <strong>{edition === "5e-2014" ? tr("Heimatgelände", "Home terrain") : tr("Landtyp", "Land type")}</strong>
        <select value={value ?? ""} disabled={disabled}
          onChange={e => onChange(options.find(n => n === e.target.value))}>
          <option value="" disabled>{tr("Bitte wählen", "Please choose")}</option>
          {options.map(n => <option key={n} value={n}>{term(n, edition)}</option>)}
        </select>
      </label>
      <small className="muted">{edition === "5e-2014" ? tr("Dieses Gelände bleibt fest.", "This terrain is permanent.") : tr("Nach einer langen Rast darfst du den Landtyp wechseln.", "You can change your land type after a Long Rest.")}
        {spells.length > 0 && <> {tr("Zirkelzauber", "Circle Spells")}: {spells.map(name => spellName(name, edition ?? "5e-2024")).join(", ")}.</>}
      </small>
    </div>
  );
}

export function LandCantripChoice({ options, value, onChange, disabled }: {
  options: readonly LandCantrip[];
  value?: LandCantrip;
  onChange: (value: LandCantrip | undefined) => void;
  disabled?: boolean;
}) {
  return (
    <div className="land-choice">
      <label>
        <strong>{term("Bonus Cantrip", "5e-2014")} ({term("Circle of the Land", "5e-2014")})</strong>
        <select value={value ?? ""} disabled={disabled}
          onChange={e => onChange(options.find(n => n === e.target.value))}>
          <option value="" disabled>{tr("Bitte wählen", "Please choose")}</option>
          {options.map(n => <option key={n} value={n}>{spellName(n, "5e-2014")}</option>)}
        </select>
      </label>
      <small className="muted">{tr("Ein zusätzlicher Druidenzaubertrick, unabhängig von deiner üblichen Auswahl.", "One extra Druid cantrip, separate from your regular cantrip choices.")}</small>
    </div>
  );
}
