/** Display language only. Never persist translated labels as rule identifiers. */
export type Locale = "de" | "en";
type Preferences = Pick<Storage, "getItem" | "setItem">;

export function browserLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    const base = language.toLowerCase().split(/[-_]/)[0];
    if (base === "de" || base === "en") return base;
  }
  return languages.length ? "en" : "de";
}

export function createLocaleStore(storage: Preferences | undefined, fallback: Locale) {
  const guest = "tavern.locale";
  const memory = new Map<string, Locale>();
  const listeners = new Set<() => void>();
  let key = guest;
  function read(k: string) {
    if (memory.has(k)) return memory.get(k);
    try {
      const value = storage?.getItem(k);
      if (value === "de" || value === "en") return value;
    } catch { /* Storage can be blocked even in a first-party context. */ }
  }
  let current = read(key) ?? fallback;
  function update(value: Locale) {
    if (current === value) return;
    current = value;
    for (const listener of listeners) listener();
  }
  return {
    get: () => current,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    identify(uid: string | null) {
      key = uid ? guest + ":" + uid : guest;
      update(read(key) ?? read(guest) ?? fallback);
    },
    choose(value: Locale) {
      if (value !== "de" && value !== "en") return;
      memory.set(key, value);
      try { storage?.setItem(key, value); } catch { /* Keep the in-memory preference. */ }
      update(value);
    },
  };
}

function preferences() {
  try { if (typeof window !== "undefined") return window.localStorage; } catch { /* Private browsing. */ }
}
const languages = typeof window === "undefined" ? [] : window.navigator.languages?.length
  ? window.navigator.languages : [window.navigator.language];
export const localeStore = createLocaleStore(preferences(), browserLocale(languages));
export const getLocale = localeStore.get;
export const formatLocale = (locale = getLocale()) => locale === "de" ? "de-AT" : "en-US";
export const tr = (de: string, en: string, locale = getLocale()) => locale === "de" ? de : en;

if (typeof document !== "undefined") {
  const syncLanguage = () => { document.documentElement.lang = getLocale(); };
  syncLanguage();
  localeStore.subscribe(syncLanguage);
}
