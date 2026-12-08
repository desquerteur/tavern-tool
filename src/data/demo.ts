// Demo character for signed-out visitors: a complete level-5 SRD 5.2 Fighter (Champion).
// Uses only SRD 5.2 content (CC-BY-4.0, Wizards of the Coast LLC).
import type { Character } from "../lib/types";

export const DEMO_CHARACTER: Character = {
  id: "demo",
  ownerId: "demo",
  name: "Brann Eisenfaust",
  className: "Fighter",
  subclass: "Champion",
  species: "Human",
  background: "Soldier",
  level: 5,
  abilities: { str: 18, dex: 13, con: 16, int: 8, wis: 12, cha: 10 },
  maxHp: 49,
  currentHp: 49,
  tempHp: 0,
  ac: 16,
  speed: 30,
  skillProficiencies: ["Athletics", "Intimidation", "Perception", "Survival", "Insight"],
  savingThrows: ["str", "con"],
  spells: [],
  equipment: ["Chain Mail", "Greatsword", "Flail", "8 Javelins", "Dungeoneer's Pack", "4 GP"],
  features: ["Fighting Style", "Second Wind", "Weapon Mastery", "Savage Attacker", "Resourceful", "Skillful"],
  notes: "Ehemaliger Grenzsoldat. Sucht seinen verschollenen Bruder in den Nordmarken.",
  expertise: [],
  slotsUsed: {},
};
