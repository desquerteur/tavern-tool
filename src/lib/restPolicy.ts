import { tr } from "../i18n/locale";
import { enabled, type Automation } from "./automation";

/**
 * Whether a rest transaction may apply automated recovery (HP, Hit Dice, slots, rest uses,
 * Pact Magic, Tireless). `shown` is the mode the rest dialog displayed. A solo sheet has no DM
 * policy and keeps the shown mode; a campaign sheet must match the live "resources" area
 * (legacy campaigns without a policy count as on), so a stale dialog never commits.
 */
export function restRecovery(
  campaignId: string | null | undefined, settings: { automation?: Partial<Automation> } | undefined, shown: boolean,
): boolean {
  if (!campaignId) return shown;
  if (enabled(settings?.automation, "resources") !== shown) {
    throw new Error(tr("Die Rastregeln haben sich geändert. Öffne die Rast erneut.", "The rest rules have changed. Reopen the rest dialog."));
  }
  return shown;
}
