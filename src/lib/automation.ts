/** A campaign-wide baseline plus explicit exceptions. All off also covers future areas. */
export const AREAS = ["rolls", "damage", "conditions", "reactions", "monsters", "items", "resources", "slots", "healing", "temporaryHp", "concentration", "movement"] as const;
export type AutomationArea = typeof AREAS[number];
// Expose an area only after its automatic and manual paths are connected.
export const VISIBLE_AREAS: readonly AutomationArea[] = ["rolls", "damage", "conditions", "reactions", "monsters", "items", "resources", "slots", "healing", "temporaryHp", "concentration"];

export interface Automation {
  defaultOn: boolean;
  overrides: Partial<Record<AutomationArea, boolean>>;
}

export const setAll = (defaultOn: boolean): Automation => ({ defaultOn, overrides: {} });

export function automationOf(value: unknown): Automation {
  const raw = value as Partial<Automation> | null;
  const result = setAll(raw?.defaultOn !== false);
  for (const key of AREAS) {
    const choice = raw?.overrides?.[key];
    if (typeof choice === "boolean" && choice !== result.defaultOn) result.overrides[key] = choice;
  }
  return result;
}

export function enabled(policy: Partial<Automation> | undefined, area: AutomationArea): boolean {
  const choice = policy?.overrides?.[area];
  return typeof choice === "boolean" ? choice : policy?.defaultOn !== false;
}

export function setArea(policy: Automation | undefined, area: AutomationArea, on: boolean): Automation {
  const result = automationOf(policy);
  if (on === result.defaultOn) delete result.overrides[area];
  else result.overrides[area] = on;
  return result;
}

// A loaded legacy campaign has an id but no policy. While loading, never borrow another party's options.
export function activeArea(area: AutomationArea, campaignId: string | null | undefined,
  loadedId: string | undefined, policy: Automation | undefined): boolean {
  return !campaignId || (campaignId === loadedId && enabled(policy, area));
}
