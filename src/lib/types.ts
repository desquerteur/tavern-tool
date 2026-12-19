import type { PrivateSpell } from "./privateSpells";
import type { HunterChoices } from "../rules/rangerHunter";
import type { HumanOrigin } from "../rules/humanOrigin";
import type { LaterInitiates, MagicInitiate } from "../rules/magicInitiate";
import type { Timestamp } from "firebase/firestore";
import type { InventoryItem } from "../rules/items";
import type { SavantSpells } from "../rules/evocationSavant";
import type { LandCantrip, LandTerrain } from "../rules/druidLand";

// Shared data model. Firestore paths:
//   users/{uid}/characters/{id}  -> Character
//   users/{uid}/content/{id}     -> ContentPack (user-imported, private)
//   campaigns/{id}               -> Campaign (members: uid[])
//   campaigns/{id}/maps/{mapId}  -> SavedMap
//   campaigns/{id}/state/initiative -> { combatants: Combatant[], round, turn }
export type Ability = "str" | "dex" | "con" | "int" | "wis" | "cha";
export type Abilities = Record<Ability, number>;

/** Only class-specific choices live on a secondary track. The starting class keeps
 * its existing fields, so single-class characters need no data migration. */
export type SecondaryClass = Pick<Character, "subclass" | "spells" | "features" | "expertise" |
  "preparedSpells" | "savantSpells" | "loreSpells" | "weaponMasteries" | "hunterChoices" |
  "landTerrain" | "landBonusCantrip"> & { skill?: string; instrument?: string };

export interface ClassProgression {
  order: string[];
  levels: Record<string, number>;
  last: string;
  secondary: Record<string, SecondaryClass>;
}

export interface Character {
  progression?: ClassProgression;
  hitDiceSpent?: Record<number, number>;
  pendingHitDiceRecovery?: number;
  id?: string;
  ownerId: string;
  name: string;
  /** Rules version: "5e-2014" (SRD 5.1) or "5e-2024" (SRD 5.2); missing = 2024 (src/rules getRuleset). */
  ruleset?: "5e-2014" | "5e-2024";
  className: string;      // e.g. "Fighter"
  subclass?: string;
  /** Revision (upload time) of the portrait in users/{uid}/characters/{id}/portrait (src/lib/images.ts); absent = none. */
  portraitRev?: number;
  /** Owner's private TCE import identifier; not its rule text. */
  sporesPackId?: string;
  /** SRD 5.1 permanent terrain or the currently prepared SRD 5.2 land. */
  landTerrain?: LandTerrain;
  /** Hunter picks remain stored if a rebuild makes their group dormant. */
  hunterChoices?: HunterChoices;
  /** Server commit time of the last individual revised Hunter rest. */
  hunterRestAt?: Timestamp;
  /** SRD 5.1 level 2 selection; derived onto the sheet, not stored a second time in spells. */
  landBonusCantrip?: LandCantrip;
  /** College of Lore level-6 choices, separate from ordinary known/prepared spells. */
  loreSpells?: [string, string];
  /** Revised Evoker bonuses, independent of ordinary spellbook entries and preparation. */
  savantSpells?: SavantSpells;
  /** Campaign ID authorizing one SRD 5.2 land choice after a DM-started long rest. */
  landRestCampaign?: string | null;
  /** Server commit time of the latest revised Land rest, including DM grant issuance. */
  landRestAt?: Timestamp;
  /** SRD 5.2 Weapon Mastery: catalog ids of the weapon kinds whose mastery property the character can use (src/rules/weaponMastery.ts). */
  weaponMasteries?: string[];
  /** Background-granted 2024 Magic Initiate picks, independent of class spells. */
  magicInitiate?: MagicInitiate;
  /** 2024 ASI and Lessons grants stay on the character even when earned on a secondary track. */
  laterInitiates?: LaterInitiates;
  humanOriginFeat?: HumanOrigin;
  species: string;        // SRD 5.2 "species" (race)
  background: string;
  backgroundSkills?: string[];
  customBackground?: import("../rules/customBackground").BackgroundDetails;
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
  /** Solo casting metadata only; never grants a spell or overrides a rules entry. */
  privateSpells?: PrivateSpell[];
  equipment: string[];
  features: string[];
  notes: string;
  expertise?: string[];   // skills with double proficiency
  slotsUsed?: Record<string, number>; // spent "1".."9" or "pact"; wildResurgence: 1 grants an extra level 1 slot until Long Rest
  campaignId?: string;
  updatedAt?: number;
  // How the ability scores came about (kept so an edit cannot re-roll or switch method).
  abilityMethod?: "array" | "pointbuy" | "roll" | "manual";
  abilityBase?: Abilities;                              // before background bonuses
  abilityBonus?: { plus2: Ability | ""; plus1: Ability | ""; triple?: Ability[]; choice?: Ability[]; earnedCeiling?: Partial<Abilities> };
  abilitySlots?: Record<Ability, number | null>;        // ability -> index into array / rolled totals
  abilityRolls?: { dice: number[]; drop: number }[];    // copy of the locked 4d6 sets
  rollScope?: string;                                   // rolls.ts scopeId()
  appearance?: string;
  backstory?: string;
  preparedSpells?: string[];
  /** The DM released a level-up ("Gruppe aufsteigen"); the sheet opens the level-up wizard. */
  pendingLevelUp?: boolean;
  /** Mechanical change waiting for the DM (campaign without "freies Bearbeiten"). */
  pendingEdit?: PendingEdit | null;
  /** Structured inventory (SRD presets and custom items) with equip/attunement state; see src/rules/items.ts. */
  items?: InventoryItem[];
  /** Coin purse (Geldbeutel); legacy characters carry coins as "15 GP" items in equipment instead. */
  coins?: { cp: number; sp: number; ep: number; gp: number; pp: number };
  coinLog?: { t: number; delta: Partial<Record<"cp" | "sp" | "ep" | "gp" | "pp", number>>; note?: string; by?: string; byName?: string }[];
}

export interface PendingEdit {
  changes: Partial<Character>;
  at: number;
  by: string;
  byName?: string;
}

export interface HistoryEntry {
  id?: string;
  by: string;
  byName?: string;
  at?: { toDate(): Date } | null;
  changes: string[];
  pending?: boolean;
  summary?: string;
}

/** Character fields that only change through the builder (firestore.rules lockedKeys + levelUpKeys). */
export const LOCKED_KEYS = ["ruleset", "humanOriginFeat", "className", "species", "background", "backgroundSkills", "customBackground", "savingThrows", "skillProficiencies",
  "abilityMethod", "abilityBase", "abilityBonus", "abilitySlots", "abilityRolls", "rollScope"] as const;
export const LEVEL_UP_KEYS = ["level", "subclass", "sporesPackId", "abilities", "spells", "savantSpells", "expertise", "features", "maxHp", "weaponMasteries", "laterInitiates"] as const;
export const MECHANICAL_KEYS: string[] = [...LOCKED_KEYS, ...LEVEL_UP_KEYS, "landTerrain", "landBonusCantrip", "loreSpells", "hunterChoices", "magicInitiate"];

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
