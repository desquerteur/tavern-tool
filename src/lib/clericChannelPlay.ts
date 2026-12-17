import { tr } from "../i18n/locale";
import { FieldPath, runTransaction, type DocumentReference } from "firebase/firestore";
import type { SheetCharacter } from "../pages/sheetData";
import { clericChannel, type ChannelAction } from "../rules/clericChannel";
import { sameCastingSource } from "./advancement";

function availableChannel(c: SheetCharacter, action: ChannelAction) {
  const power = clericChannel(c);
  if (!power || power.used >= power.max) throw new Error(tr("„Göttliche Macht fokussieren“ ist nicht verfügbar.", "Channel Divinity is unavailable."));
  if (!["heal", "radiant", "necrotic", "turn"].includes(action)
    && !(action === "sear" && power.searDice) && !(action === "preserve" && power.preserve)) {
    throw new Error(tr("Dieser Effekt ist nicht verfügbar.", "This effect is unavailable."));
  }
  return power;
}

export function channelPatch(c: SheetCharacter, action: ChannelAction) {
  const { key, used } = availableChannel(c, action);
  return { usesUsed: { ...c.usesUsed, [key]: used + 1 } };
}

export function claimChannel(target: DocumentReference, expected: SheetCharacter, action: ChannelAction): Promise<void> {
  return runTransaction(target.firestore, async tx => {
    const current = (await tx.get(target)).data() as SheetCharacter | undefined;
    if (!current?.ownerId || current.ownerId !== expected.ownerId || !sameCastingSource(expected, current)
      || current.abilities?.wis !== expected.abilities?.wis) {
      throw new Error(tr("Charakter geändert. Bitte erneut versuchen.", "The character has changed. Please try again."));
    }
    const shown = availableChannel(expected, action);
    const power = availableChannel(current, action);
    if (power.key !== shown.key || power.used !== shown.used || power.wisdom !== shown.wisdom) {
      throw new Error(tr("„Göttliche Macht fokussieren“ geändert. Bitte erneut versuchen.", "Channel Divinity has changed. Please try again."));
    }
    tx.update(target, new FieldPath("usesUsed", power.key), power.used + 1, "updatedAt", Date.now());
  });
}
