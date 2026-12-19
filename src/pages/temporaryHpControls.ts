import { tr } from "../i18n/locale";
import { copy, type Copy } from "../i18n/sheetNotices";
import { fmtMod } from "../lib/types";
import { DIALOG } from "./healingControls";

// Campaign "temporaryHp" area: on grants the temporary HP of Adrenaline Rush (keep/replace dialog)
// and Tireless (rolled, with a replacement offer); off only spends the use – no dice, roll event or
// temporary HP change – and the player records the temporary HP in the Change Hit Points dialog.
// The Dash of Adrenaline Rush is not temporary HP and stays in both modes. Display copy only.

type Feature = "rush" | "tireless";

/** Accessible name of the row button; the visible text ("Dash" / "Use") is the same in both modes. */
export function tempHpActionLabel(feature: Feature, auto: boolean) {
  if (feature === "rush") return auto ? tr("Adrenalinrausch einsetzen", "Use Adrenaline Rush")
    : tr("Nutzung von Adrenalinrausch verbrauchen", "Spend Adrenaline Rush use");
  return auto ? tr("Unermüdlichkeit einsetzen", "Use Tireless")
    : tr("Nutzung von Unermüdlichkeit verbrauchen", "Spend Tireless use");
}

export const tirelessFormula = (wis: number) => "1d8" + fmtMod(wis);

export const rushManualDetail = ({ dash, amount }: { dash: number; amount: number }): Copy => copy(
  `Spurt · +${dash} ft · 1 Nutzung verbraucht · ${amount} temporäre TP selbst im ${DIALOG.de} eintragen (nicht kumulativ)`,
  `Dash · +${dash} ft · 1 use expended · Record ${amount} temporary HP yourself in the ${DIALOG.en} (they don’t stack)`);

export const tirelessManualDetail = (wis: number): Copy => {
  const formula = tirelessFormula(wis);
  return copy(
    `1 Nutzung verbraucht · ${formula} selbst würfeln (mindestens 1) und die temporären TP im ${DIALOG.de} eintragen (nicht kumulativ)`,
    `1 use expended · Roll ${formula} yourself (minimum 1) and record the temporary HP in the ${DIALOG.en} (they don’t stack)`);
};

/** Hint beside the trigger (and in the Rush dialog) while the campaign switch is off. */
export const tempHpManualNote = (feature: Feature, amount: string): Copy => feature === "rush"
  ? copy(`Temporäre TP manuell: ${amount} temporäre TP selbst im ${DIALOG.de} eintragen.`,
    `Manual temporary HP: record ${amount} temporary HP yourself in the ${DIALOG.en}.`)
  : copy(`Temporäre TP manuell: ${amount} selbst würfeln (mindestens 1) und im ${DIALOG.de} eintragen.`,
    `Manual temporary HP: roll ${amount} yourself (minimum 1) and record it in the ${DIALOG.en}.`);

/** The Tireless use was spent by the roll; a rejected replacement never refunds it. */
export const staleReplacementDetail = (): Copy => copy(
  "Temporäre TP nicht ersetzt · Die Nutzung bleibt verbraucht",
  "Temporary HP not replaced · The use stays expended");

/** The replacement offer stays open when the switch turns off mid-offer; only the player can apply HP then. */
export const offerManualNote = (total: number): Copy => copy(
  `Temporäre TP werden jetzt manuell eingetragen. Die Nutzung bleibt verbraucht. Willst du ${total} temporäre TP statt der bisherigen, trage sie selbst im ${DIALOG.de} ein.`,
  `Temporary HP are now recorded manually. The use stays expended. To take ${total} temporary HP instead of your current ones, record them yourself in the ${DIALOG.en}.`);

/** A policy error from the transactions: the shown mode no longer matches the campaign; nothing was saved. */
export const isStalePolicy = (error: unknown) => (error as { stale?: unknown } | null | undefined)?.stale === true;
