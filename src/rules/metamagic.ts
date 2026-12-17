import { tr } from "../i18n/locale";

/** Sorcerer choices adapted from SRD 5.1 pp. 42–44 and 5.2.1 pp. 65–67 (CC BY 4.0).
 * Keep the original class-local feature tags, including on secondary tracks. */
import type { Character } from "../lib/types";
import { metamagicCount } from "../data/feats";

export function metaCount(id: string, level: number) {
  return id === "5e-2014" ? level < 3 ? 0 : level < 10 ? 2 : level < 17 ? 3 : 4 : metamagicCount(level);
}

export function metaOptions(id: string) {
  const old = id === "5e-2014";
  const list: { name: string; cost: number | "level"; summary: string }[] = [
    { name: "Careful Spell", cost: 1, summary: "Bis zu CHA-Mod. andere Kreaturen (mind. 1) bestehen den Save automatisch." +
      (old ? "" : " Bei halbem Schaden durch Erfolg nehmen sie keinen Schaden.") },
    { name: "Distant Spell", cost: 1, summary: "Reichweite ab 5 ft. verdoppeln oder Berührung auf 30 ft. erhöhen." },
    { name: "Empowered Spell", cost: 1, summary: "Bis zu CHA-Mod. Schadenswürfel (mind. 1) neu würfeln. Neue Ergebnisse gelten. Auch nach einer anderen Option." },
    { name: "Extended Spell", cost: 1, summary: "Dauer ab 1 Minute verdoppeln (max. 24 Stunden)." +
      (old ? "" : " Vorteil auf Saves zum Aufrechterhalten der Konzentration.") },
    { name: "Heightened Spell", cost: old ? 3 : 2, summary: old
      ? "Ein Ziel hat Nachteil beim ersten Save gegen den Zauber." : "Ein Ziel hat Nachteil auf alle Saves gegen den Zauber." },
    { name: "Quickened Spell", cost: 2, summary: "Wirkzeit von einer Aktion auf eine Bonusaktion verkürzen." +
      (old ? " Im selben Zug sonst nur Cantrips mit Wirkzeit einer Aktion." : " Im selben Zug weder davor noch danach Zauber ab Grad 1.") },
    { name: "Subtle Spell", cost: 1, summary: old ? "Ohne verbale und somatische Komponenten."
      : "Ohne Komponenten außer Material mit Preis oder Verbrauch." },
    { name: "Twinned Spell", cost: old ? "level" : 1, summary: old
      ? "Nur für Zauber auf genau eine Kreatur, nicht Self, ohne Mehrzieloption auf diesem Grad. Zweite Kreatur in Reichweite. Kosten: Zaubergrad, mindestens 1."
      : "Nur wenn ein höherer Slot eine zusätzliche Kreatur als Ziel erlaubt: effektiver Grad +1." },
  ];
  if (!old) list.push(
    { name: "Seeking Spell", cost: 1, summary: "Nach verfehltem Zauberangriff den d20 neu würfeln. Neuer Wurf gilt. Auch nach einer anderen Option." },
    { name: "Transmuted Spell", cost: 1, summary: "Eine Schadensart unter Acid, Cold, Fire, Lightning, Poison und Thunder in eine andere dieser Liste ändern." },
  );
  return list;
}

const tag = " (Metamagic)";
export const metaKnown = (features: string[] = []) => features.filter(f => f.endsWith(tag)).map(f => f.slice(0, -tag.length));
export const withMeta = (features: string[], picks: string[]) =>
  [...features.filter(f => !f.endsWith(tag)), ...picks.map(name => name + tag)];

export function metaProblem(id: string, level: number, picks: string[], previous: string[] = []) {
  const count = metaCount(id, level);
  const names = metaOptions(id).map(m => m.name);
  if (new Set(picks).size !== picks.length || picks.some(name => !names.includes(name))) return tr("Ungültige Metamagie-Auswahl.", "Invalid Metamagic selection.");
  if (picks.length !== count) return tr(`Wähle genau ${count} Metamagie-Optionen.`, `Choose exactly ${count} Metamagic options.`);
  const lost = new Set(previous.filter(name => names.includes(name) && !picks.includes(name)));
  if (lost.size > (id === "5e-2014" ? 0 : 1)) return id === "5e-2014"
    ? tr("Behalte alle bisherigen Metamagie-Optionen.", "Keep all your existing Metamagic options.")
    : tr("Ersetze höchstens eine bisherige Metamagie-Option.", "Replace at most one existing Metamagic option.");
}

export function sorcererTrack(c: Character) {
  const primary = c.className === "Sorcerer";
  return {
    level: c.progression?.levels.Sorcerer ?? (primary ? c.level : 0),
    picks: metaKnown(primary ? c.features : c.progression?.secondary.Sorcerer?.features),
  };
}

export function checkMetaAdvance(id: string, current: Character, patch: Partial<Character>) {
  if (patch.level === undefined || (patch.progression?.last ?? current.className) !== "Sorcerer") return;
  const after = sorcererTrack({ ...current, ...patch });
  const issue = metaProblem(id, after.level, after.picks, sorcererTrack(current).picks);
  if (issue) throw new Error(issue);
}

export const pointKey = "Sorcery Points";
export function metaSpend(id: string, c: Character & { usesUsed?: Record<string, number> }, name: string, grade: number) {
  const { level, picks } = sorcererTrack(c);
  const option = metaOptions(id).find(o => o.name === name);
  if (!option || !picks.includes(name) || !metaCount(id, level)) throw new Error(tr("Diese Option ist nicht verfügbar.", "This option is unavailable."));
  if (option.cost === "level" && (!Number.isInteger(grade) || grade < 0 || grade > 9)) throw new Error(tr("Ungültiger Zaubergrad.", "Invalid spell level."));
  const cost = option.cost === "level" ? Math.max(1, grade) : option.cost;
  const used = c.usesUsed?.[pointKey] ?? 0;
  if (!Number.isInteger(used) || used < 0 || used + cost > level) throw new Error(tr("Nicht genügend Zaubereipunkte.", "Not enough Sorcery Points."));
  return used + cost;
}
