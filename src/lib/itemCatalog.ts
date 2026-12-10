// Lazily loaded SRD item catalogs (one chunk per edition, only fetched when the picker opens or an
// item needs its SRD text).
import { useEffect, useState } from "react";
import type { ItemCatalog } from "../rules/items";
import type { Ruleset } from "../rules/types";

const cache = new Map<Ruleset, Promise<ItemCatalog>>();

export function loadItemCatalog(edition: Ruleset): Promise<ItemCatalog> {
  let p = cache.get(edition);
  if (!p) {
    p = (edition === "5e-2014"
      ? import("../data/items/srd-5e-2014.json")
      : import("../data/items/srd-5e-2024.json")).then((m) => m.default as unknown as ItemCatalog);
    p.catch(() => cache.delete(edition));
    cache.set(edition, p);
  }
  return p;
}

/** The edition's catalog once `enabled` (undefined while loading). */
export function useItemCatalog(edition: Ruleset, enabled = true): ItemCatalog | undefined {
  const [state, setState] = useState<{ edition: Ruleset; catalog: ItemCatalog }>();
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    loadItemCatalog(edition).then((catalog) => { if (live) setState({ edition, catalog }); }).catch(() => {});
    return () => { live = false; };
  }, [edition, enabled]);
  return state?.edition === edition ? state.catalog : undefined;
}
