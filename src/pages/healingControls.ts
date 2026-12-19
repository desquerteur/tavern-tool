import { tr } from "../i18n/locale";
import { copy, type Copy } from "../i18n/sheetNotices";

// Campaign "healing" area: on rolls and applies self healing of Second Wind, Wholeness of Body
// and Lay on Hands; off only spends the use or points and the player records HP in the
// Change Hit Points dialog. Display copy only – no dice, sheet state or transactions here.

export const DIALOG = { de: "Dialog „Trefferpunkte ändern“", en: "Change Hit Points dialog" };
const isDice = (formula: string) => /^\d*d\d/.test(formula);

export function healingButtonLabel(feature: "wind" | "body", auto: boolean, level: number) {
  if (!auto) return tr("Einsetzen", "Use");
  return feature === "wind" ? "1d10+" + level : tr("Heilen", "Heal");
}

export const windManualDetail = (level: number): Copy => copy(
  `1 Nutzung verbraucht · 1d10+${level} selbst würfeln und die Heilung im ${DIALOG.de} eintragen`,
  `1 use expended · Roll 1d10+${level} yourself and record the healing in the ${DIALOG.en}`);

export function wholenessManualDetail({ old, formula, level, remaining, max }:
  { old: boolean; formula: string; level: number; remaining: number; max: number }): Copy {
  const left = `${remaining}/${max}`;
  return old ? copy(`1 Nutzung verbraucht · ${3 * level} TP im ${DIALOG.de} eintragen · ${left} übrig`,
    `1 use expended · Record ${3 * level} HP in the ${DIALOG.en} · ${left} remaining`)
    : copy(`1 Nutzung verbraucht · ${formula} selbst würfeln (mindestens 1) und die Heilung im ${DIALOG.de} eintragen · ${left} übrig`,
      `1 use expended · Roll ${formula} yourself (minimum 1) and record the healing in the ${DIALOG.en} · ${left} remaining`);
}

export const handsSelfEffect = (heal: number, auto: boolean): Copy => auto ? copy(`+${heal} TP`, `+${heal} HP`)
  : copy(`${heal} Punkte verbraucht · ${heal} TP im ${DIALOG.de} eintragen`,
    `${heal} points spent · Record ${heal} HP in the ${DIALOG.en}`);

/** Hint shown beside a healing trigger while the campaign switch is off. */
export const healingManualNote = (formula: string): Copy => isDice(formula)
  ? copy(`Heilung manuell: ${formula} selbst würfeln und im ${DIALOG.de} eintragen.`,
    `Manual healing: roll ${formula} yourself and record it in the ${DIALOG.en}.`)
  : copy(`Heilung manuell: ${formula} selbst im ${DIALOG.de} eintragen.`,
    `Manual healing: record ${formula} yourself in the ${DIALOG.en}.`);

export const handsManualNote = (): Copy => copy(
  `Heilung manuell: Es werden nur Punkte abgezogen. Die TP selbst im ${DIALOG.de} eintragen.`,
  `Manual healing: only points are spent. Record the HP yourself in the ${DIALOG.en}.`);

/** Until the campaign policy is known, self healing is neither applied nor spent blindly. */
export function handsSelfBlock(choice: { self: boolean; heal: number }, loaded: boolean) {
  return choice.self && choice.heal > 0 && !loaded ? tr("Kampagnen-Einstellungen werden geladen…", "Loading campaign settings…") : "";
}
