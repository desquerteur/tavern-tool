import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { itemText } from "../i18n/reference";
// Builder: choose a class or background starting-equipment package (SRD 5.2.1 A/B(/C), SRD 5.1 (a)/(b)/(c)).
import type { ReactNode } from "react";
import type { ItemCatalog } from "../rules/items";
import type { Ruleset } from "../rules/types";
import { slotLabel as ruleSlotLabel, chosenSlots, pickKey, pickOptions, type Slot, type EquipPackage, type EquipSelection } from "../rules/startingEquipment";
import "./StartingEquipment.css";

function packageLabel(label: string) {
  switch (label) {
    case "Startausrüstung": return tr(label, "Starting equipment");
    case "Startgold": return tr(label, "Starting gold");
    case "Ausrüstung des Hintergrunds": return tr(label, "Background equipment");
    default: return label;
  }
}

export function StartingEquipmentChoice({ edition, catalog, title, icon, packages, value, onChange, goldLabel, goldExtra, testId }: {
  edition: Ruleset;
  catalog?: ItemCatalog;
  title: string;
  icon: ReactNode;
  packages: EquipPackage[];
  value: EquipSelection;
  onChange: (next: EquipSelection) => void;
  /** Text of a gold package's amount (campaign start-gold rule, 2014 dice). */
  goldLabel?: (pkg: EquipPackage) => string;
  /** Extra controls inside the selected gold package (roll button). */
  goldExtra?: ReactNode;
  testId?: string;
}) {
  const current = packages.find((p) => p.key === value.pkg) ?? packages[0];
  const slotLabel = (slot: Slot) => ruleSlotLabel(slot, catalog, edition);
  const summary = (p: EquipPackage) => [
    ...p.choices.map((c) => c.options.length === 1 ? c.options[0].slots.map(slotLabel).join(", ")
      : c.options.map((o) => o.slots.map(slotLabel).join(" + ")).join(tr(" oder ", " or "))),
    ...(p.gp ? [`${p.gp} ${tr("GM", "GP")}`] : []),
  ].join(", ");
  return (
    <section className="stack se-block" data-testid={testId}>
      <h3 className="se-title">{icon} {title}</h3>
      <div className="bld-grid">
        {packages.map((p) => (
          // A div: the gold package can hold its own roll button.
          <div key={p.key} role="button" tabIndex={0} className={`bld-pack ${current?.key === p.key ? "selected" : ""}`} aria-pressed={current?.key === p.key}
            onClick={() => onChange({ ...value, pkg: p.key })}
            onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onChange({ ...value, pkg: p.key }); } }}>
            <strong>{packageLabel(p.label)}{p.gold ? `: ${goldLabel?.(p) ?? `${p.gp} ${tr("GM", "GP")}`}` : ""}</strong>
            <span className="muted">{p.gold ? (p.dropsBackground ? tr("Gold statt Ausrüstung – auch ohne die Ausrüstung des Hintergrunds.", "Take gold instead of both class and background equipment.") : tr("Gold statt Ausrüstung, selbst einkaufen.", "Take gold instead of equipment and buy your own gear.")) : summary(p)}</span>
            {p.gold && current?.key === p.key && goldExtra}
          </div>
        ))}
      </div>
      {current && !current.gold && (
        <div className="card bld-options se-options">
          {current.choices.map((choice) => {
            const index = Math.min(value.options[choice.key] ?? 0, choice.options.length - 1);
            const option = choice.options[index];
            return (
              <div key={choice.key} className="se-choice">
                {choice.options.length > 1 ? (
                  <div className="bld-chips" role="radiogroup">
                    {choice.options.map((o, i) => (
                      <button key={i} type="button" role="radio" aria-checked={i === index} className={`bld-chip ${i === index ? "on" : ""}`}
                        onClick={() => onChange({ ...value, options: { ...value.options, [choice.key]: i } })}>
                        ({String.fromCharCode(97 + i)}) {o.slots.map(slotLabel).join(" + ")}{o.note ? ` (${o.note === "falls geübt" ? tr(o.note, "if proficient") : o.note})` : ""}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="se-fixed">{option.slots.map(slotLabel).join(" · ")}</p>
                )}
                {option.slots.map((slot, i) => {
                  if (slot.kind !== "pick") return null;
                  const key = pickKey(choice.key, index, i);
                  return (
                    <label key={key} className="se-pick">
                      <span>{term(slot.label, edition)}</span>
                      <select value={value.picks[key] ?? ""} disabled={!catalog} aria-label={term(slot.label, edition)}
                        onChange={(e) => onChange({ ...value, picks: { ...value.picks, [key]: e.target.value } })}>
                        <option value="">{tr("Bitte wählen", "Choose an option")}</option>
                        {catalog && pickOptions(edition, catalog, slot).map((o) => <option key={o.id} value={o.id}>{itemText(o, edition).name}</option>)}
                      </select>
                    </label>
                  );
                })}
              </div>
            );
          })}
          {current.gp > 0 && <p className="se-fixed">+ {current.gp} {tr("GM", "GP")}</p>}
        </div>
      )}
    </section>
  );
}

/** Picks of the chosen options that are still empty. */
export function openPicks(pkg: EquipPackage | undefined, sel: EquipSelection): string[] {
  if (!pkg || pkg.gold) return [];
  return chosenSlots(pkg, sel).flatMap(({ slot, key }) => (slot.kind === "pick" && !sel.picks[key] ? [term(slot.label)] : []));
}
