import { tr } from "../i18n/locale";
import { withRequirements, type ManualRestItem, type ManualRestItemId } from "../lib/manualRest";

interface Props {
  items: readonly ManualRestItem[];
  chosen: readonly ManualRestItemId[];
  onChange: (next: ManualRestItemId[]) => void;
  disabled: boolean;
  /** Policy known: false while campaign settings are still loading or failed. */
  loaded: boolean;
  counterName: (key: string) => string;
}

const counterList = (item: ManualRestItem, name: (key: string) => string) =>
  (item.counters ?? []).map(c => `${name(c.key)} ${c.from} → ${c.to}`).join(", ");

function itemLabel(item: ManualRestItem, name: (key: string) => string): string {
  switch (item.id) {
    case "hp": return tr(`Trefferpunkte ${item.from} → ${item.to}`, `Hit points ${item.from} → ${item.to}`);
    case "tempHp": return tr(`Temporäre Trefferpunkte enden (${item.from} → 0)`, `Temporary hit points end (${item.from} → 0)`);
    case "deathSaves": return tr("Todesrettungswürfe zurücksetzen", "Reset death saving throws");
    case "hitDice": return item.patch.pendingHitDiceRecovery
      ? tr(`Trefferwürfel zurückgewinnen (danach wählst du ${item.patch.pendingHitDiceRecovery} Würfel aus)`,
        `Regain Hit Dice (then choose ${item.patch.pendingHitDiceRecovery} dice)`)
      : tr(`Trefferwürfel zurückgewinnen (verbraucht ${item.from} → ${item.to})`, `Regain Hit Dice (expended ${item.from} → ${item.to})`);
    case "slots": return item.patch.slotsUsed && Object.keys(item.patch.slotsUsed).length
      ? tr(`Paktplätze zurückgewinnen (verbraucht ${item.from} → ${item.to})`, `Regain Pact Slots (expended ${item.from} → ${item.to})`)
      : tr(`Alle Zauberplätze zurückgewinnen (verbraucht ${item.from} → 0)`, `Regain all spell slots (expended ${item.from} → 0)`);
    case "casts": return tr(`Gezählte Zauberwirkungen zurücksetzen (${item.from})`, `Reset tracked spell casts (${item.from})`);
    case "concentration": return tr(`Konzentration endet (${item.from})`, `Concentration ends (${item.from})`);
    case "features": return tr("Fähigkeiten erneuern: ", "Refresh features: ") + counterList(item, name);
    case "spellGrants": return tr("Zauber aus Talenten erneuern: ", "Refresh feat spells: ") + counterList(item, name);
    case "exhaustion": return tr(`Erschöpfung ${item.from} → ${item.to}`, `Exhaustion ${item.from} → ${item.to}`);
    case "inspiration": return tr("Heldische Inspiration (Heroic Inspiration) erhalten · Einfallsreich (Resourceful)",
      "Gain Heroic Inspiration · Resourceful");
  }
}

// Only items that force others into the same write need a short name.
const shortName = (id: ManualRestItemId) => id === "hp" ? tr("Trefferpunkte", "Hit points")
  : id === "hitDice" ? tr("Trefferwürfel", "Hit Dice") : tr("Zauber aus Talenten", "Feat spells");

/** Checklist for rests while the campaign's automatic recovery is off. Nothing is preselected. */
export function ManualRestChecklist({ items, chosen, onChange, disabled, loaded, counterName }: Props) {
  const effective = withRequirements(items, chosen);
  const forcedBy = (id: ManualRestItemId) => items.filter(i => i.id !== id && effective.has(i.id) && i.requires.includes(id));
  const toggle = (id: ManualRestItemId, on: boolean) =>
    onChange(on ? [...chosen.filter(x => x !== id), id] : chosen.filter(x => x !== id));
  return <fieldset className="sh-recovery sh-manual-rest" disabled={disabled}>
    <legend>{tr("Manuelle Erholung", "Manual recovery")}</legend>
    <small className="muted">{loaded
      ? tr("Automatische Erholung ist in dieser Kampagne aus. Die Rast ändert nichts von selbst: Hake an, was du übernehmen willst. Alles andere passt du selbst im Bogen an.",
        "Automatic recovery is off in this campaign. The rest changes nothing by itself: tick what you want to apply. Adjust everything else yourself on the sheet.")
      : tr("Die Kampagneneinstellungen sind noch nicht geladen. Bis dahin bleibt die Erholung manuell.",
        "The campaign settings haven’t loaded yet. Until then, recovery stays manual.")}</small>
    {items.length === 0 ? <small className="muted">{tr("Nichts zu erholen.", "Nothing to recover.")}</small> : <>
      {items.map(item => {
        const forced = forcedBy(item.id);
        const locked = forced.length > 0 && !chosen.includes(item.id);
        return <label key={item.id}>
          <input type="checkbox" data-testid={`manual-rest-${item.id}`} checked={effective.has(item.id)} disabled={locked}
            onChange={e => toggle(item.id, e.target.checked)} />
          {" "}{itemLabel(item, counterName)}
          {item.requires.includes("deathSaves") && <small className="muted"> · {tr("Heilung bei 0 Trefferpunkten setzt auch die Todesrettungswürfe zurück.",
            "Healing at 0 hit points also resets death saving throws.")}</small>}
          {item.requires.some(id => id !== "deathSaves") && <small className="muted"> · {tr("Laut Regeln nur zusammen mit: ", "By the rules only together with: ")}
            {item.requires.filter(id => id !== "deathSaves").map(id => id === "slots" ? tr("Zauberplätze", "spell slots")
              : id === "casts" ? tr("gezählte Zauberwirkungen", "tracked casts") : tr("Ende der Konzentration", "ending concentration")).join(", ")}.</small>}
          {locked && <small className="muted"> · {tr("Wird gemeinsam gespeichert mit: ", "Saved together with: ")}{forced.map(i => shortName(i.id)).join(", ")}</small>}
        </label>;
      })}
      <div>
        <button type="button" onClick={() => onChange(items.map(i => i.id))}>{tr("Alle auswählen", "Select all")}</button>
        {" "}<button type="button" disabled={!chosen.length} onClick={() => onChange([])}>{tr("Auswahl leeren", "Clear selection")}</button>
      </div>
    </>}
  </fieldset>;
}
