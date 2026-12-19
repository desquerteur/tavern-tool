import { FieldPath, increment, runTransaction, type DocumentReference, type Transaction } from "firebase/firestore";
import { tr } from "../i18n/locale";
import type { SheetCharacter } from "../pages/sheetData";
import { getRulesIfLoaded, loadRules } from "../rules";
import { sameCastingSource } from "./advancement";
import type { Character } from "./types";

export type PrivateSpell = { name: string; level: number; concentration: boolean };

function validCard(card: PrivateSpell) {
  return typeof card?.name === "string" && card.name.length > 0 && card.name.length <= 120
    && card.name.trim() === card.name && !/\p{Cc}/u.test(card.name)
    && !Object.hasOwn(Object.prototype, card.name) && !/^__.*__$/.test(card.name)
    && Number.isInteger(card.level) && card.level >= 0 && card.level <= 9
    && typeof card.concentration === "boolean";
}

// This is a fallback for existing spell names only. The sheet resolves permitted imports first.
function eligible(c: Character, name: string) {
  if (c.ruleset !== undefined && !["2014", "5e-2014", "2024", "5e-2024"].includes(c.ruleset)) return false;
  const rules = getRulesIfLoaded(c.ruleset);
  if (!c.ownerId || c.campaignId != null || !rules || rules.getSpell(name)) return false;
  return (Array.isArray(c.spells) && c.spells.includes(name))
    || Object.values(c.progression?.secondary ?? {}).some(row => Array.isArray(row?.spells) && row.spells.includes(name));
}

export function privateSpell(c: Character, name: string): PrivateSpell | undefined {
  if (!Array.isArray(c.privateSpells) || !eligible(c, name)) return;
  const matches = c.privateSpells.filter(card => card?.name === name);
  if (matches.length !== 1 || !validCard(matches[0])) return;
  const { level, concentration } = matches[0];
  return { name, level, concentration };
}

const stale = () => new Error(tr("Charakter oder Zauber geändert. Bitte erneut versuchen.",
  "The character or spell has changed. Please try again."));

async function freshSpell(tx: Transaction, target: DocumentReference, expected: Character, name: string) {
  const current = (await tx.get(target)).data() as SheetCharacter | undefined;
  if (!current || current.ownerId !== expected.ownerId || target.path !== `users/${expected.ownerId}/characters/${target.id}`
    || (expected.id !== undefined && expected.id !== target.id) || !sameCastingSource(expected, current)
    || !eligible(current, name)) throw stale();

  // An unrelated card edit can merge, but never silently overwrite a change to this card.
  const before = privateSpell(expected, name);
  const card = privateSpell(current, name);
  if (before?.level !== card?.level || before?.concentration !== card?.concentration) throw stale();
  return { current, card };
}

export async function savePrivateSpell(target: DocumentReference, expected: Character, entry: PrivateSpell): Promise<void> {
  if (!validCard(entry)) throw new Error(tr("Ungültige Zauberkarte.", "Invalid spell card."));
  const { name, level, concentration } = entry;
  await loadRules(expected.ruleset);
  return runTransaction(target.firestore, async tx => {
    const { current, card } = await freshSpell(tx, target, expected, name);
    const cards = current.privateSpells === undefined ? [] : current.privateSpells;
    if (!Array.isArray(cards) || !cards.every(validCard) || new Set(cards.map(s => s.name)).size !== cards.length) {
      throw new Error(tr("Ungültige oder doppelte Zauberkarten.", "Invalid or duplicate spell cards."));
    }
    const next = { name, level, concentration };
    const privateSpells = card ? cards.map(s => s.name === name ? next : s) : [...cards, next];
    tx.update(target, { privateSpells, updatedAt: Date.now() });
  });
}

/** Recheck the grade before casting for free: another tab may have raised it. */
export async function claimPrivateCantrip(target: DocumentReference, expected: Character, name: string): Promise<string> {
  await loadRules(expected.ruleset);
  return runTransaction(target.firestore, async tx => {
    const { current, card } = await freshSpell(tx, target, expected, name);
    if (card?.level !== 0) throw stale();
    tx.update(target, new FieldPath("spellCasts", name), increment(1), "updatedAt", Date.now(),
      ...(card.concentration ? ["concentration", name] : []));
    return current.concentration ?? "";
  });
}
