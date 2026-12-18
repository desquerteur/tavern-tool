// Use one consumable from the inventory (style.md › Item use). Standalone: the sheet decides where
// it sits (e.g. inside an inventory item's detail panel) and how the outcome is saved.
import { useState } from "react";
import { tr } from "../i18n/locale";
import { roll, type RollResult } from "../lib/dice";
import type { InventoryItem } from "../rules/items";
import { healingRange, itemUseRule, type UseOutcome } from "../rules/itemUse";
import type { Ruleset } from "../rules/types";
import "./ItemUse.css";

interface Props {
  item: InventoryItem;
  edition: Ruleset;
  /** Campaign policy for the "items" area (solo: true). Off keeps only the manual path. */
  enabled: boolean;
  /** Campaign settings are still loading or belong to another campaign: no automatic effect yet. */
  pending?: boolean;
  canEdit: boolean;
  /** Saves the outcome (demo: local itemUsePatch; live: claimItemUse) and returns HP gained. */
  onUse: (outcome: UseOutcome) => Promise<{ gained: number }>;
  /** Shares the healing roll (dice overlay, campaign log); the sheet passes its announce with kind "hp". */
  announce?: (result: RollResult, label: string) => void;
}

export default function ItemUse({ item, edition, enabled, pending = false, canEdit, onUse, announce }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [own, setOwn] = useState("");
  if (!canEdit || !(item.qty >= 1)) return null;
  const rule = itemUseRule(edition, item);
  const effect = rule?.effect;
  const auto = !!rule && enabled && !pending;
  const range = effect?.kind === "heal" ? healingRange(effect.dice) : undefined;
  const actionLabel = rule?.action === "bonus" ? tr("Bonusaktion", "Bonus Action") : tr("Aktion", "Action");

  const run = async (outcome: UseOutcome, rolled?: RollResult) => {
    setBusy(true); setError(""); setNotice("");
    try {
      const { gained } = await onUse(outcome);
      if (rolled && announce) announce(rolled, `${item.name}`);
      setOwn("");
      setNotice(outcome.kind === "consume" ? tr("Ein Stück verbraucht. Wirkung bitte selbst eintragen.", "One used. Enter any effect yourself.")
        : effect?.kind === "temp"
          ? gained ? tr(`${gained} temporäre TP dazu.`, `Gained ${gained} temporary HP.`) : tr("Deine temporären TP sind bereits höher – sie bleiben.", "Your temporary HP are already higher and stay.")
          : tr(`+${gained} TP${rolled ? ` (Wurf ${rolled.total})` : ""}.`, `+${gained} HP${rolled ? ` (roll ${rolled.total})` : ""}.`));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const drink = () => {
    if (effect?.kind !== "heal") return run({ kind: "auto" });
    const result = roll(effect.dice);
    return run({ kind: "auto", rolled: result.total }, result);
  };
  const ownRoll = Number(own);
  const ownValid = !!range && own !== "" && Number.isSafeInteger(ownRoll) && ownRoll >= range.min && ownRoll <= range.max;

  return <fieldset className="item-use" disabled={busy}>
    <legend>{tr("Benutzen", "Use")}</legend>
    {rule && <p className="item-use-effect">
      {effect?.kind === "heal" ? tr(`Heilt ${effect.dice} TP`, `Regain ${effect.dice} HP`) : tr(`${effect?.amount} temporäre TP`, `${effect?.amount} temporary HP`)}
      {" · "}{actionLabel}
    </p>}
    {rule && auto && <div className="item-use-row">
      <button type="button" className="primary" onClick={drink}>
        {effect?.kind === "heal" ? tr("Trinken & würfeln", "Drink & roll") : tr("Trinken", "Drink")}
      </button>
      {range && <label className="item-use-own">{tr("Eigener Wurf", "Own roll")}
        <input type="number" inputMode="numeric" min={range.min} max={range.max} value={own}
          placeholder={`${range.min}–${range.max}`} onChange={e => setOwn(e.target.value)} />
      </label>}
      {range && <button type="button" disabled={!ownValid} onClick={() => run({ kind: "auto", rolled: ownRoll })}>
        {tr("Anwenden", "Apply")}
      </button>}
    </div>}
    {rule && pending && <p className="item-use-hint">{tr("Kampagnen-Einstellungen werden geladen – die automatische Wirkung ist gleich verfügbar.", "Loading campaign settings – the automatic effect will be available shortly.")}</p>}
    {rule && !enabled && !pending && <p className="item-use-hint">{tr("Die Spielleitung hat die Gegenstands-Automatik für diese Kampagne ausgeschaltet. Verbrauche den Gegenstand und trage die TP selbst ein.", "The DM turned off item automation for this campaign. Use the item and enter the HP yourself.")}</p>}
    {rule?.manual && <p className="item-use-hint">{rule.manual}</p>}
    <div className="item-use-row">
      <button type="button" onClick={() => run({ kind: "consume" })}>
        {auto ? tr("Nur verbrauchen (an andere verabreicht)", "Only use up (given to someone else)") : tr("Einen verbrauchen", "Use up one")}
      </button>
    </div>
    <p className="item-use-status" role="status" aria-live="polite">{notice}</p>
    {error && <p className="inv-error" role="alert">{error}</p>}
  </fieldset>;
}
