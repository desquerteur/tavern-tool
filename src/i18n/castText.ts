import type { RulesEngine } from "../rules/types";
import { tr } from "./locale";
import { spellName, spellText } from "./reference";
import { term } from "./terms";

export interface CastLog {
  key: number;
  spell: string;
  level?: number;
  via?: string;
  companion?: boolean;
  pact?: boolean;
  recall?: number;
  saved?: boolean;
  /** The Spell Recall d4 was the player's own roll (manual slot spending), not an app roll. */
  entered?: boolean;
}

interface CastOptions {
  initiate?: boolean;
  patron?: boolean;
  ended?: string;
  adjustedRange?: string;
  custom?: { castingTime: string; range: string };
}

/** Keep only the rules engine and cast facts, never a character or Sheet render closure. */
export function castText(R: RulesEngine) {
  const rule = (name: string) => term(name, R.id);
  const spellLabel = (name: string) => R.getSpell(name) ? spellName(name, R.id) : name;
  const resourceName = (name: string) => name.split(": ").map(part => {
    const translated = rule(part);
    if (translated !== part) return translated;
    const tagged = /^(.+) \(([^()]+)\)$/.exec(part);
    if (!tagged) return part;
    const [, base, tag] = tagged;
    const label = ["Mystic Arcanum", "Blessed Warrior", "Druidic Warrior", "Tome Cantrip", "Tome Ritual"].includes(tag)
      ? spellLabel(base) : rule(base);
    return label + " (" + rule(tag) + ")";
  }).join(": ");
  const castSummary = (entry: CastLog) => {
    const level = entry.level === 0 ? tr("Zaubertrick", "Cantrip")
      : entry.level ? (entry.pact ? tr("Pakt · ", "Pact · ") : "") + tr("Grad ", "Level ") + entry.level
      : entry.via ? resourceName(entry.via) : tr("Ritual", "Ritual");
    const result = entry.recall === undefined ? "" : " · " + (entry.entered ? tr("Eigener 1d4: ", "Own 1d4: ") : "1d4: ") + entry.recall
      + (entry.saved ? tr(" · Platz behalten", " · Slot retained") : tr(" · Platz verbraucht", " · Slot expended"));
    return (entry.companion ? rule("Wild Companion") + " · " : "") + level + result;
  };

  function castNotice(entry: CastLog, options: CastOptions = {}) {
    const chain = entry.via === "Pact of the Chain";
    const name = () => options.custom ? entry.spell : spellLabel(entry.spell);
    const label = () => {
      if (entry.companion) return name() + tr(" · Feenwesen", " · Fey");
      if (chain) return tr("Vertrauten finden · Pakt der Kette (Magie-Aktion)", "Find Familiar · Pact of the Chain (Magic action)");
      const spell = name();
      const cost = entry.level === 0 ? tr("Zaubertrick", "Cantrip")
        : entry.level ? tr("Grad ", "Level ") + entry.level
        : entry.via ? resourceName(entry.via) : undefined;
      const title = cost ? tr(`${spell} gewirkt (${cost})`, `Cast ${spell} (${cost})`)
        : tr(`${spell} als Ritual gewirkt`, `Cast ${spell} as a ritual`);
      return options.initiate ? title + tr(" · Eingeweihter der Magie", " · Magic Initiate") : title;
    };
    const detail = () => {
      if (entry.companion) return castSummary(entry);
      if (options.patron) return tr("Schutzherrn kontaktiert · Rettungswurf automatisch bestanden", "Contacted patron · Automatically succeeded on the saving throw");
      const ended = options.ended && spellLabel(options.ended);
      const note = ended ? tr(` · Konzentration auf ${ended} endet`, ` · Concentration on ${ended} ends`) : "";
      if (entry.recall !== undefined) return name() + " · " + castSummary(entry) + note;
      // Only a render may suspend while the reference translation loads.
      const source = !options.custom && R.getSpell(entry.spell);
      const copy = source ? spellText(source, R.id) : options.custom;
      const time = chain ? tr("Magie-Aktion", "Magic action") : copy?.castingTime ?? "";
      const range = options.adjustedRange ?? copy?.range;
      return time + (range ? " · " + range : "") + note;
    };
    return { kind: "cast" as const, label, detail };
  }

  return { spellLabel, resourceName, castSummary, castNotice };
}
