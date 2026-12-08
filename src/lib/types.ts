// Shared data model. Firestore paths:
//   users/{uid}/characters/{id}  -> Character
//   users/{uid}/content/{id}     -> ContentPack (user-imported, private)
//   campaigns/{id}               -> Campaign (members: uid[])
//   campaigns/{id}/maps/{mapId}  -> SavedMap
//   campaigns/{id}/state/initiative -> { combatants: Combatant[], round, turn }
export type Ability = "str" | "dex" | "con" | "int" | "wis" | "cha";
export type Abilities = Record<Ability, number>;

export interface Character {
  id?: string;
  ownerId: string;
  name: string;
  className: string;      // e.g. "Fighter"
  subclass?: string;
  species: string;        // SRD 5.2 "species" (race)
  background: string;
  level: number;
  abilities: Abilities;   // final scores incl. bonuses
  maxHp: number;
  currentHp: number;
  tempHp: number;
  ac: number;
  speed: number;
  skillProficiencies: string[];
  savingThrows: Ability[];
  spells: string[];
  equipment: string[];
  features: string[];
  notes: string;
  expertise?: string[];   // skills with double proficiency
  slotsUsed?: Record<string, number>; // used spell slots per slot level "1".."9" or "pact"
  campaignId?: string;
  updatedAt?: number;
}

export interface Campaign {
  id?: string;
  name: string;
  description?: string;
  ownerId: string;        // the DM
  members: string[];
  memberNames: Record<string, string>;
  characterRefs?: { uid: string; characterId: string; name: string }[];
  createdAt: number;
}

export interface Combatant {
  id: string;
  name: string;
  initiative: number;
  hp?: number;
  maxHp?: number;
  ac?: number;
  isPlayer: boolean;
  conditions: string[];
}

export interface SavedMap {
  id?: string;
  name: string;
  kind: "dungeon" | "world-link";
  seed: string;
  data?: string;          // JSON of generated dungeon, or Azgaar URL
  createdAt: number;
}

export const mod = (score: number) => Math.floor((score - 10) / 2);
export const fmtMod = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
