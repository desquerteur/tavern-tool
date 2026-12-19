// Local, per-session Savage Attacker turn state for the sheet (SRD 5.2.1 Origin Feat: once per turn).
// Nothing here is written to Firestore or shared: turns are never inferred, only the player's
// explicit "New turn" resets the use. A drawn but unconfirmed roll stays pending, so closing the
// sheet or the choice never grants a fresh pair of dice.

export interface SavagePending<D = unknown> {
  draw: D;
  /** Stable roll label of the damage button that drew it. */
  label: string;
  /** Minimum total of that button's ordinary roll. */
  min: number;
  /** Campaign and viewer at the draw; a draw never reaches another campaign's log or another account. */
  scope: string;
  /** An explicit pick of the player; without it, campaign roll benefits preselect the better set. */
  picked?: 0 | 1;
}

export interface SavageState {
  used: boolean;
  /** A local opt-in or opt-out, valid only under the policy key it was made with. */
  choice?: { policy: string; on: boolean };
  pending?: SavagePending;
}

const EMPTY: SavageState = { used: false };
const store = new Map<string, SavageState>();
const listeners = new Set<() => void>();

const put = (actor: string, next: SavageState) => {
  store.set(actor, next);
  listeners.forEach(l => l());
};

export const savageOf = (actor: string): SavageState => store.get(actor) ?? EMPTY;

export function subscribeSavage(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Offered by default only where the campaign turns roll benefits on; solo and manual play opt in. */
export const savageDefault = (o: { campaignId: string | null | undefined; demo: boolean; rollBenefits: boolean }) =>
  !!o.campaignId && !o.demo && o.rollBenefits;

/** Whether the next eligible weapon damage roll draws twice. */
export function savageArmed(s: SavageState, policy: string, byDefault: boolean) {
  if (s.used || s.pending) return false;
  return s.choice?.policy === policy ? s.choice.on : byDefault;
}

export function setSavageArmed(actor: string, policy: string, on: boolean) {
  const s = savageOf(actor);
  if (s.used || s.pending) return;
  put(actor, { ...s, choice: { policy, on } });
}

/** The dice are drawn: the use is consumed now. An existing pending draw is never replaced, a used turn never draws. */
export function setSavagePending<D>(actor: string, pending: SavagePending<D>) {
  const s = savageOf(actor);
  if (s.pending || s.used) return;
  put(actor, { used: true, pending });
}

/** Drops a draw made under another campaign or viewer: no roll event, and the use stays consumed. */
export function dropStaleSavage(actor: string, scope: string) {
  const s = savageOf(actor);
  if (s.pending && s.pending.scope !== scope) put(actor, { used: true });
}

export function pickSavage(actor: string, picked: 0 | 1) {
  const s = savageOf(actor);
  if (s.pending) put(actor, { ...s, pending: { ...s.pending, picked } });
}

/** The set the choice shows as selected: an explicit pick, else the better one when benefits are on. */
export const savageChoice = (p: SavagePending, better: 0 | 1, preselect: boolean): 0 | 1 | undefined =>
  p.picked ?? (preselect ? better : undefined);

/** Takes the pending draw for its single roll event; a second call or a stale scope returns nothing. */
export function takeSavagePending(actor: string, scope: string): SavagePending | undefined {
  const s = savageOf(actor);
  if (!s.pending) return;
  put(actor, { used: true });
  return s.pending.scope === scope ? s.pending : undefined;
}

/** The player's explicit new turn. A pending draw must be resolved first. */
export function newSavageTurn(actor: string) {
  const s = savageOf(actor);
  if (s.pending || (!s.used && !s.choice)) return;
  put(actor, EMPTY);
}

export function clearSavage(actor: string) {
  if (store.delete(actor)) listeners.forEach(l => l());
}
