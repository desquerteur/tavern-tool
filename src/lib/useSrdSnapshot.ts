import { useEffect, useState } from "react";
import sources from "../data/officialSrd/sources.json";
import germanSources from "../data/officialSrd/de/sources.json";
import { getLocale, type Locale } from "../i18n/locale";
import type { Ruleset } from "../rules";

export function srdSource(edition: Ruleset, locale = getLocale()) {
  return (locale === "de" ? germanSources : sources)[edition];
}

type Loader<T> = (edition: Ruleset, locale: Locale) => Promise<T>;
type Snapshot<T> = { edition: Ruleset; locale: Locale; data?: T; error?: boolean };

// Never pair old results (or errors) with a new language's PDF links.
// Each caller passes a stable, module-level loader.
export function useSrdSnapshot<T>(edition: Ruleset, locale: Locale, load: Loader<T>, enabled = true) {
  const [snapshot, setSnapshot] = useState<Snapshot<T>>();
  const current = snapshot?.edition === edition && snapshot.locale === locale ? snapshot : undefined;
  useEffect(() => {
    if (!enabled || current) return;
    let live = true;
    load(edition, locale).then(
      data => { if (live) setSnapshot({ edition, locale, data }); },
      () => { if (live) setSnapshot({ edition, locale, error: true }); },
    );
    return () => { live = false; };
  }, [edition, locale, enabled, load, current]);
  return { data: current?.data, error: current?.error };
}
