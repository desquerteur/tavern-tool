// German roll labels for toasts, the dice overlay and the campaign roll log.
// The sheet itself keeps the SRD's English rule terms; only roll labels are German.
import type { Ability } from "./types";

/** SRD 5.2 skill names (English, as used on the sheet) → German. */
export const SKILL_DE: Record<string, string> = {
  Acrobatics: "Akrobatik",
  "Animal Handling": "Mit Tieren umgehen",
  Arcana: "Arkane Kunde",
  Athletics: "Athletik",
  Deception: "Täuschen",
  History: "Geschichte",
  Insight: "Motiv erkennen",
  Intimidation: "Einschüchtern",
  Investigation: "Nachforschungen",
  Medicine: "Heilkunde",
  Nature: "Naturkunde",
  Perception: "Wahrnehmung",
  Performance: "Auftreten",
  Persuasion: "Überzeugen",
  Religion: "Religion",
  "Sleight of Hand": "Fingerfertigkeit",
  Stealth: "Heimlichkeit",
  Survival: "Überlebenskunst",
};

export const ABILITY_DE: Record<Ability, string> = {
  str: "STÄ", dex: "GES", con: "KON", int: "INT", wis: "WEI", cha: "CHA",
};

export const rollLabel = {
  skill: (skill: string) => SKILL_DE[skill] ?? skill,
  save: (a: Ability) => `Rettungswurf ${ABILITY_DE[a]}`,
  check: (a: Ability) => `Attributswurf ${ABILITY_DE[a]}`,
  initiative: () => "Initiative",
  deathSave: () => "Todesrettungswurf",
  attack: (weapon: string) => `${weapon} – Angriff`,
  damage: (weapon: string, type?: string) => `${weapon} – Schaden${type ? ` (${type})` : ""}`,
  spellAttack: (spell?: string) => (spell ? `${spell} – Zauberangriff` : "Zauberangriff"),
  spellDamage: (spell: string) => `${spell} – Schaden`,
  hitDie: (die: number) => `Trefferwürfel (d${die})`,
  levelUpHp: (level: number, die: number) => `Stufenaufstieg ${level} – Trefferpunkte (d${die})`,
};
