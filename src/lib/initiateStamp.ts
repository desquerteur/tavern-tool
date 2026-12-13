import { doc, serverTimestamp, type Transaction, type DocumentReference } from "firebase/firestore";
import { sameValue } from "./pendingEdits";
import type { Character } from "./types";

// A separate timestamp-only write lets Firestore validate the *same* atomic
// level change without exhausting the character rule's expression budget.
// The reserved document is omitted from the activity feed (no "at" field).
export function stampInitiates(tx: Transaction, target: DocumentReference, current: Character, fields: Record<string, unknown>) {
  if (!current.laterInitiates && !fields.laterInitiates) return;
  const structural = ["level", "className", "features", "laterInitiates", "background", "humanOriginFeat"] as const;
  if (structural.some(k => Object.hasOwn(fields, k) && !sameValue(current[k], fields[k]))) {
    tx.set(doc(target, "history", "initiates"), { checkedAt: serverTimestamp() });
  }
}
