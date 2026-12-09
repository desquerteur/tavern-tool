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
        <strong>{edition === "5e-2014" ? "Heimatgelände" : "Landtyp"}</strong>
        <select value={value ?? ""} disabled={disabled}
          onChange={e => onChange(options.find(n => n === e.target.value))}>
          <option value="" disabled>Bitte wählen</option>
          {options.map(n => <option key={n}>{n}</option>)}
        </select>
      </label>
      <small className="muted">{edition === "5e-2014" ? "Dieses Gelände bleibt fest." : "Nach einer langen Rast darfst du den Landtyp wechseln."}
        {spells.length > 0 && <> Circle Spells: {spells.join(", ")}.</>}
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
        <strong>Bonus-Cantrip (Circle of the Land)</strong>
        <select value={value ?? ""} disabled={disabled}
          onChange={e => onChange(options.find(n => n === e.target.value))}>
          <option value="" disabled>Bitte wählen</option>
          {options.map(n => <option key={n}>{n}</option>)}
        </select>
      </label>
      <small className="muted">Ein zusätzlicher Druid-Cantrip, unabhängig von den normalen Cantrip-Auswahlen.</small>
    </div>
  );
}
