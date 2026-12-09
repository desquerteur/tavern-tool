// Class progression from the System Reference Document 5.2 by Wizards of the Coast LLC, licensed under
// CC-BY-4.0 (https://creativecommons.org/licenses/by/4.0/legalcode). Feature names are SRD terms; the
// one-line summaries are our own German wording and do not replace the full rules text.

export const SUBCLASS_LEVEL = 3;

export interface Feature { level: number; name: string; summary: string; subclass?: boolean }

type Row = [level: number, name: string, summary: string];

const rows = (list: Row[], subclass = false): Feature[] =>
  list.map(([level, name, summary]) => ({ level, name, summary, subclass }));

const asi = (...levels: number[]): Row[] =>
  levels.map((l) => [l, "Ability Score Improvement", "Attribute erhöhen oder ein Feat wählen."]);
const boon: Row = [19, "Epic Boon", "Ein Epic-Boon-Feat oder ein anderes passendes Feat."];
const extraAttack: Row = [5, "Extra Attack", "Zwei Angriffe pro Attack Action."];

const CLASS_ROWS: Record<string, Row[]> = {
  Barbarian: [
    [1, "Rage", "Kampfrausch: mehr Schaden mit Strength und Resistance gegen Waffenschaden."],
    [1, "Unarmored Defense", "Ohne Rüstung ist AC 10 + Dex + Con."],
    [1, "Weapon Mastery", "Nutzt die Mastery-Eigenschaft ausgewählter Waffen."],
    [2, "Danger Sense", "Advantage auf Dexterity Saves."],
    [2, "Reckless Attack", "Advantage auf Strength-Angriffe, Gegner haben dafür Advantage gegen dich."],
    [3, "Primal Knowledge", "Ein weiterer Skill; im Rage einige Checks mit Strength."],
    extraAttack,
    [5, "Fast Movement", "+10 ft Speed ohne schwere Rüstung."],
    [7, "Feral Instinct", "Advantage auf Initiative."],
    [7, "Instinctive Pounce", "Beim Aktivieren von Rage direkt ein Stück bewegen."],
    [9, "Brutal Strike", "Verzichte auf Reckless-Advantage für Zusatzschaden und einen Effekt."],
    [11, "Relentless Rage", "Im Rage bei 0 HP mit einem Con Save stehen bleiben."],
    [13, "Improved Brutal Strike", "Neue Effekte für Brutal Strike."],
    [15, "Persistent Rage", "Rage hält länger und kann bei Initiative aufgefrischt werden."],
    [17, "Improved Brutal Strike", "Mehr Schaden und zwei Effekte gleichzeitig."],
    [18, "Indomitable Might", "Strength Checks und Saves zählen mindestens deinen Strength-Wert."],
    [20, "Primal Champion", "Strength und Constitution +4 (Maximum 25)."],
    ...asi(4, 8, 12, 16), boon,
  ],
  Bard: [
    [1, "Bardic Inspiration", "Bonus-Würfel für Verbündete."],
    [1, "Spellcasting", "Zauber mit Charisma."],
    [2, "Expertise", "Doppelter Proficiency Bonus für zwei Skills."],
    [2, "Jack of All Trades", "Halber Proficiency Bonus auf Skills ohne Proficiency."],
    [5, "Font of Inspiration", "Bardic Inspiration auch bei Short Rest zurück."],
    [7, "Countercharm", "Hilft gegen Charmed und Frightened."],
    [9, "Expertise", "Zwei weitere Skills mit Expertise."],
    [10, "Magical Secrets", "Zauber auch aus Cleric-, Druid- und Wizard-Liste."],
    [18, "Superior Inspiration", "Bei Initiative mindestens zwei Inspirationen."],
    [20, "Words of Creation", "Power Word Heal und Power Word Kill stets vorbereitet."],
    ...asi(4, 8, 12, 16), boon,
  ],
  Cleric: [
    [1, "Spellcasting", "Zauber mit Wisdom."],
    [1, "Divine Order", "Wahl zwischen Protector und Thaumaturge."],
    [2, "Channel Divinity", "Göttliche Kraft zum Heilen, Schaden oder Untote vertreiben."],
    [5, "Sear Undead", "Turn Undead fügt zusätzlich Radiant-Schaden zu."],
    [7, "Blessed Strikes", "Zusatzschaden für Waffenangriffe oder Cantrips."],
    [10, "Divine Intervention", "Wirke einen Cleric-Zauber bis Level 5 ohne Slot."],
    [14, "Improved Blessed Strikes", "Blessed Strikes wird stärker."],
    [20, "Greater Divine Intervention", "Divine Intervention kann auch Wish wirken."],
    ...asi(4, 8, 12, 16), boon,
  ],
  Druid: [
    [1, "Spellcasting", "Zauber mit Wisdom."],
    [1, "Druidic", "Geheime Sprache der Druiden."],
    [1, "Primal Order", "Wahl zwischen Magician und Warden."],
    [2, "Wild Shape", "In Tiergestalt verwandeln."],
    [2, "Wild Companion", "Einen Familiar mit Wild Shape oder Slot rufen."],
    [5, "Wild Resurgence", "Spell Slots und Wild Shape ineinander umwandeln."],
    [7, "Elemental Fury", "Stärkere Cantrips oder Waffenangriffe."],
    [15, "Improved Elemental Fury", "Elemental Fury wird stärker."],
    [18, "Beast Spells", "Zaubern in Tiergestalt."],
    [20, "Archdruid", "Wild Shape wird nahezu unerschöpflich."],
    ...asi(4, 8, 12, 16), boon,
  ],
  Fighter: [
    [1, "Fighting Style", "Ein Kampfstil-Feat."],
    [1, "Second Wind", "Als Bonus Action selbst heilen."],
    [1, "Weapon Mastery", "Nutzt die Mastery-Eigenschaft ausgewählter Waffen."],
    [2, "Action Surge", "Eine zusätzliche Action."],
    [2, "Tactical Mind", "Second Wind kann einen misslungenen Check verbessern."],
    extraAttack,
    [5, "Tactical Shift", "Second Wind erlaubt Bewegung ohne Opportunity Attacks."],
    [9, "Indomitable", "Einen misslungenen Save neu würfeln."],
    [9, "Tactical Master", "Mastery-Eigenschaft beim Angriff austauschen."],
    [11, "Two Extra Attacks", "Drei Angriffe pro Attack Action."],
    [13, "Indomitable (2x)", "Indomitable zweimal pro Long Rest."],
    [13, "Studied Attacks", "Nach einem Fehlschlag Advantage gegen dasselbe Ziel."],
    [17, "Action Surge (2x)", "Action Surge zweimal pro Rest."],
    [17, "Indomitable (3x)", "Indomitable dreimal pro Long Rest."],
    [20, "Three Extra Attacks", "Vier Angriffe pro Attack Action."],
    ...asi(4, 6, 8, 12, 14, 16), boon,
  ],
  Monk: [
    [1, "Martial Arts", "Starke unbewaffnete Angriffe mit Dexterity."],
    [1, "Unarmored Defense", "Ohne Rüstung und Shield ist AC 10 + Dex + Wis."],
    [2, "Monk's Focus", "Focus Points für Spezialmanöver."],
    [2, "Unarmored Movement", "Mehr Speed ohne Rüstung."],
    [2, "Uncanny Metabolism", "Bei Initiative Focus Points zurückholen und heilen."],
    [3, "Deflect Attacks", "Eingehenden Waffenschaden verringern und zurückwerfen."],
    [4, "Slow Fall", "Fallschaden stark verringern."],
    extraAttack,
    [5, "Stunning Strike", "Ziele mit einem Treffer betäuben."],
    [6, "Empowered Strikes", "Unbewaffnete Treffer können Force-Schaden machen."],
    [7, "Evasion", "Dex Saves für halben Schaden: Erfolg 0, Misserfolg halb."],
    [9, "Acrobatic Movement", "Wände und Wasser überqueren."],
    [10, "Heightened Focus", "Focus-Manöver werden stärker."],
    [10, "Self-Restoration", "Bestimmte Conditions selbst beenden."],
    [13, "Deflect Energy", "Deflect Attacks wirkt gegen alle Schadensarten."],
    [14, "Disciplined Survivor", "Proficiency auf alle Saves."],
    [15, "Perfect Focus", "Bei Initiative Focus Points auffüllen."],
    [18, "Superior Defense", "Kurzzeitig Resistance gegen fast alles."],
    [20, "Body and Mind", "Dexterity und Wisdom +4 (Maximum 25)."],
    ...asi(4, 8, 12, 16), boon,
  ],
  Paladin: [
    [1, "Lay On Hands", "Heilvorrat, per Berührung verteilbar."],
    [1, "Spellcasting", "Zauber mit Charisma."],
    [1, "Weapon Mastery", "Nutzt die Mastery-Eigenschaft ausgewählter Waffen."],
    [2, "Fighting Style", "Ein Kampfstil-Feat oder Blessed Warrior."],
    [2, "Paladin's Smite", "Divine Smite stets vorbereitet, einmal ohne Slot."],
    [3, "Channel Divinity", "Göttliche Kraft für besondere Effekte."],
    extraAttack,
    [5, "Faithful Steed", "Find Steed stets vorbereitet."],
    [6, "Aura of Protection", "Du und Verbündete nahe bei dir addieren deinen Cha-Mod auf Saves."],
    [9, "Abjure Foes", "Gegner verängstigen."],
    [10, "Aura of Courage", "Immunität gegen Frightened in der Aura."],
    [11, "Radiant Strikes", "Zusätzlicher Radiant-Schaden im Nahkampf."],
    [14, "Restoring Touch", "Lay On Hands entfernt auch Conditions."],
    [18, "Aura Expansion", "Die Auren werden größer."],
    ...asi(4, 8, 12, 16), boon,
  ],
  Ranger: [
    [1, "Spellcasting", "Zauber mit Wisdom."],
    [1, "Favored Enemy", "Hunter's Mark stets vorbereitet und gratis nutzbar."],
    [1, "Weapon Mastery", "Nutzt die Mastery-Eigenschaft ausgewählter Waffen."],
    [2, "Deft Explorer", "Expertise für einen Skill und neue Sprachen."],
    [2, "Fighting Style", "Ein Kampfstil-Feat oder Druidic Warrior."],
    extraAttack,
    [6, "Roving", "Mehr Speed, dazu Climb und Swim Speed."],
    [9, "Expertise", "Zwei weitere Skills mit Expertise."],
    [10, "Tireless", "Temporary HP und weniger Exhaustion."],
    [13, "Relentless Hunter", "Schaden bricht die Concentration auf Hunter's Mark nicht."],
    [14, "Nature's Veil", "Kurzzeitig unsichtbar werden."],
    [17, "Precise Hunter", "Advantage gegen das markierte Ziel."],
    [18, "Feral Senses", "Blindsight."],
    [20, "Foe Slayer", "Größerer Schadenswürfel für Hunter's Mark."],
    ...asi(4, 8, 12, 16), boon,
  ],
  Rogue: [
    [1, "Expertise", "Doppelter Proficiency Bonus für zwei Skills."],
    [1, "Sneak Attack", "Zusatzschaden bei günstiger Position."],
    [1, "Thieves' Cant", "Geheimsprache der Diebe."],
    [1, "Weapon Mastery", "Nutzt die Mastery-Eigenschaft ausgewählter Waffen."],
    [2, "Cunning Action", "Dash, Disengage oder Hide als Bonus Action."],
    [3, "Steady Aim", "Advantage, wenn du dich nicht bewegst."],
    [5, "Cunning Strike", "Sneak-Attack-Würfel gegen Zusatzeffekte tauschen."],
    [5, "Uncanny Dodge", "Reaction: Schaden eines Angriffs halbieren."],
    [6, "Expertise", "Zwei weitere Skills mit Expertise."],
    [7, "Evasion", "Dex Saves für halben Schaden: Erfolg 0, Misserfolg halb."],
    [7, "Reliable Talent", "Bei proficienten Checks zählt der d20 mindestens 10."],
    [11, "Improved Cunning Strike", "Zwei Effekte gleichzeitig."],
    [14, "Devious Strikes", "Stärkere Cunning-Strike-Effekte."],
    [15, "Slippery Mind", "Proficiency auf Wisdom und Charisma Saves."],
    [18, "Elusive", "Niemand hat Advantage gegen dich."],
    [20, "Stroke of Luck", "Einen misslungenen Wurf zur 20 machen."],
    ...asi(4, 8, 10, 12, 16), boon,
  ],
  Sorcerer: [
    [1, "Spellcasting", "Zauber mit Charisma."],
    [1, "Innate Sorcery", "Kurzzeitig stärkere Zauber."],
    [2, "Font of Magic", "Sorcery Points, wandelbar in Spell Slots."],
    [2, "Metamagic", "Zauber verändern."],
    [5, "Sorcerous Restoration", "Sorcery Points bei Short Rest zurückholen."],
    [7, "Sorcery Incarnate", "Innate Sorcery wird stärker."],
    [10, "Metamagic", "Zwei weitere Metamagic-Optionen."],
    [17, "Metamagic", "Zwei weitere Metamagic-Optionen."],
    [20, "Arcane Apotheosis", "Gratis-Metamagic während Innate Sorcery."],
    ...asi(4, 8, 12, 16), boon,
  ],
  Warlock: [
    [1, "Eldritch Invocations", "Dauerhafte Pakt-Fähigkeiten."],
    [1, "Pact Magic", "Wenige Slots, die schon bei Short Rest zurückkommen."],
    [2, "Magical Cunning", "Einen Teil der Pact Slots durch ein Ritual zurückholen."],
    [9, "Contact Patron", "Deinen Patron direkt befragen."],
    [11, "Mystic Arcanum (6)", "Ein Level-6-Zauber, einmal pro Long Rest."],
    [13, "Mystic Arcanum (7)", "Ein Level-7-Zauber, einmal pro Long Rest."],
    [15, "Mystic Arcanum (8)", "Ein Level-8-Zauber, einmal pro Long Rest."],
    [17, "Mystic Arcanum (9)", "Ein Level-9-Zauber, einmal pro Long Rest."],
    [20, "Eldritch Master", "Magical Cunning holt alle Pact Slots zurück."],
    ...asi(4, 8, 12, 16), boon,
  ],
  Wizard: [
    [1, "Spellcasting", "Zauber mit Intelligence aus dem Spellbook."],
    [1, "Ritual Adept", "Rituale direkt aus dem Spellbook wirken."],
    [1, "Arcane Recovery", "Bei Short Rest einige Slots zurückholen."],
    [2, "Scholar", "Expertise für einen Wissens-Skill."],
    [5, "Memorize Spell", "Bei Short Rest einen vorbereiteten Zauber tauschen."],
    [18, "Spell Mastery", "Je ein Level-1- und Level-2-Zauber ohne Slot."],
    [20, "Signature Spells", "Zwei Level-3-Zauber je einmal gratis."],
    ...asi(4, 8, 12, 16), boon,
  ],
};

/** The one subclass per class that SRD 5.2 contains. */
const SUBCLASSES: Record<string, { name: string; features: Row[] }> = {
  Barbarian: { name: "Path of the Berserker", features: [
    [3, "Frenzy", "Zusatzschaden bei Reckless Attack im Rage."],
    [6, "Mindless Rage", "Im Rage immun gegen Charmed und Frightened."],
    [10, "Retaliation", "Reaction: Nahkampfangriff, wenn dich ein naher Gegner verletzt."],
    [14, "Intimidating Presence", "Gegner im Umkreis verängstigen."],
  ] },
  Bard: { name: "College of Lore", features: [
    [3, "Bonus Proficiencies", "Drei weitere Skills."],
    [3, "Cutting Words", "Bardic Inspiration zieht von gegnerischen Würfen ab."],
    [6, "Magical Discoveries", "Zwei Zauber aus anderen Listen."],
    [14, "Peerless Skill", "Inspiration auf eigene misslungene Würfe."],
  ] },
  Cleric: { name: "Life Domain", features: [
    [3, "Disciple of Life", "Heilzauber heilen mehr."],
    [3, "Life Domain Spells", "Zusätzliche, stets vorbereitete Zauber."],
    [3, "Preserve Life", "Channel Divinity: Heilung auf mehrere Verletzte verteilen."],
    [6, "Blessed Healer", "Wer andere heilt, heilt sich mit."],
    [17, "Supreme Healing", "Heilwürfel zählen immer maximal."],
  ] },
  Druid: { name: "Circle of the Land", features: [
    [3, "Circle of the Land Spells", "Zusätzliche Zauber je nach gewähltem Gelände."],
    [3, "Land's Aid", "Wild Shape: Fläche mit Schaden und Heilung."],
    [6, "Natural Recovery", "Slots bei Short Rest zurückholen, ein Circle-Zauber gratis."],
    [10, "Nature's Ward", "Immun gegen Poisoned, Resistance je nach Gelände."],
    [14, "Nature's Sanctuary", "Schützender Hain für Verbündete."],
  ] },
  Fighter: { name: "Champion", features: [
    [3, "Improved Critical", "Critical Hit bei 19–20."],
    [3, "Remarkable Athlete", "Advantage auf Initiative und Athletics."],
    [7, "Additional Fighting Style", "Ein zweiter Kampfstil."],
    [10, "Heroic Warrior", "Im Kampf Heroic Inspiration zurückgewinnen."],
    [15, "Superior Critical", "Critical Hit bei 18–20."],
    [18, "Survivor", "Bessere Death Saves und Regeneration."],
  ] },
  Monk: { name: "Warrior of the Open Hand", features: [
    [3, "Open Hand Technique", "Flurry of Blows kann umwerfen, schieben oder Reactions verhindern."],
    [6, "Wholeness of Body", "Als Bonus Action selbst heilen."],
    [11, "Fleet Step", "Step of the Wind nach anderen Bonus Actions."],
    [17, "Quivering Palm", "Tödliche Vibrationen nach einem Treffer."],
  ] },
  Paladin: { name: "Oath of Devotion", features: [
    [3, "Oath of Devotion Spells", "Zusätzliche, stets vorbereitete Zauber."],
    [3, "Sacred Weapon", "Channel Divinity: Waffe trifft besser und leuchtet."],
    [7, "Aura of Devotion", "Immunität gegen Charmed in der Aura."],
    [15, "Smite of Protection", "Divine Smite gibt Verbündeten Cover."],
    [20, "Holy Nimbus", "Strahlende Aura gegen Unholde und Untote."],
  ] },
  Ranger: { name: "Hunter", features: [
    [3, "Hunter's Lore", "Solange Hunter's Mark auf einer Kreatur liegt, kennst du ihre Immunities, Resistances und Vulnerabilities."],
    [3, "Hunter's Prey", "Wähle Colossus Slayer oder Horde Breaker. Nach einer kurzen oder langen Rast kannst du wechseln."],
    [7, "Defensive Tactics", "Wähle Escape the Horde oder Multiattack Defense. Nach einer kurzen oder langen Rast kannst du wechseln."],
    [11, "Superior Hunter's Prey", "Einmal pro Zug, wenn du dem markierten Ziel Schaden zufügst, kannst du den Zusatzschaden von Hunter's Mark auch einer anderen sichtbaren Kreatur innerhalb von 30 ft. um das Ziel zufügen."],
    [15, "Superior Hunter's Defense", "Wenn du Schaden erleidest, kannst du als Reaction Resistance gegen diesen und weiteren Schaden desselben Typs bis zum Ende des aktuellen Zugs erhalten."],
  ] },
  Rogue: { name: "Thief", features: [
    [3, "Fast Hands", "Taschendiebstahl, Schlösser und Gegenstände als Bonus Action."],
    [3, "Second-Story Work", "Climb Speed und weitere Sprünge."],
    [9, "Supreme Sneak", "Cunning Strike, ohne die Tarnung zu verlieren."],
    [13, "Use Magic Device", "Magische Gegenstände flexibler nutzen."],
    [17, "Thief's Reflexes", "Zwei Züge in der ersten Kampfrunde."],
  ] },
  Sorcerer: { name: "Draconic Sorcery", features: [
    [3, "Draconic Resilience", "Mehr Hit Points; ohne Rüstung ist AC 10 + Dex + Cha."],
    [3, "Draconic Spells", "Zusätzliche, stets vorbereitete Zauber."],
    [6, "Elemental Affinity", "Resistance und mehr Schaden für ein Element."],
    [14, "Dragon Wings", "Drachenflügel: fliegen."],
    [18, "Dragon Companion", "Summon Dragon gratis wirken."],
  ] },
  Warlock: { name: "Fiend Patron", features: [
    [3, "Dark One's Blessing", "Temporary HP, wenn ein Gegner fällt."],
    [3, "Fiend Spells", "Zusätzliche, stets vorbereitete Zauber."],
    [6, "Dark One's Own Luck", "1d10 zu einem Check oder Save addieren."],
    [10, "Fiendish Resilience", "Nach einem Rest eine Resistance wählen."],
    [14, "Hurl Through Hell", "Ein getroffenes Ziel kurz durch die Hölle schleudern."],
  ] },
  Wizard: { name: "Evoker", features: [
    [3, "Evocation Savant", "Zusätzliche Evocation-Zauber im Spellbook."],
    [3, "Potent Cantrip", "Cantrips wirken auch bei Fehlschlag teilweise."],
    [6, "Sculpt Spells", "Verbündete aus Flächenzaubern aussparen."],
    [10, "Empowered Evocation", "Int-Mod zum Evocation-Schaden addieren."],
    [14, "Overchannel", "Maximaler Schaden, bei Wiederholung auf eigene Kosten."],
  ] },
};

export const subclassOf = (className: string): string | undefined => SUBCLASSES[className]?.name;

/** SRD subclass of a class with all its features (level-up wizard). */
export function srdSubclass(className: string): { name: string; features: Feature[] } | undefined {
  const sub = SUBCLASSES[className];
  return sub ? { name: sub.name, features: rows(sub.features, true) } : undefined;
}

/** Class (and SRD subclass) features gained exactly at `level`. */
export function featuresAt(className: string, level: number, subclass?: string): Feature[] {
  return featuresFor(className, level, subclass).filter((f) => f.level === level);
}

/** Levels at which the class gains Ability Score Improvement (19 = Epic Boon). */
export function asiLevels(className: string): number[] {
  return [...(CLASS_ROWS[className] ?? []).filter(([, n]) => n === "Ability Score Improvement").map(([l]) => l), 19];
}

/** All class and subclass features gained up to `level`, in level order. */
export function featuresFor(className: string, level: number, subclass?: string): Feature[] {
  const sub = SUBCLASSES[className];
  return [
    ...rows(CLASS_ROWS[className] ?? []),
    ...(sub && sub.name === subclass ? rows(sub.features, true) : []),
  ].filter((f) => f.level <= level).sort((a, b) => a.level - b.level);
}

export const isClassFeatureName = (className: string, name: string) =>
  (CLASS_ROWS[className] ?? []).some(([, n]) => n === name);

// ---- Spell slots --------------------------------------------------------

/** Full casters: index = level - 1, entry = slots for spell levels 1, 2, 3 ... */
const FULL_SLOTS = [
  [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1],
];

export interface SlotRow { key: string; label: string; spellLevel: number; total: number }

/** Spell slot rows of a class at a level; empty for non-casters. */
export function spellSlots(className: string, level: number): SlotRow[] {
  const lvl = Math.min(20, Math.max(1, level));
  if (className === "Warlock") {
    const total = lvl === 1 ? 1 : lvl < 11 ? 2 : lvl < 17 ? 3 : 4;
    const spellLevel = Math.min(5, Math.ceil(lvl / 2));
    return [{ key: "pact", label: `Pact Slots (Level ${spellLevel})`, spellLevel, total }];
  }
  const full = ["Bard", "Cleric", "Druid", "Sorcerer", "Wizard"].includes(className);
  const half = ["Paladin", "Ranger"].includes(className);
  if (!full && !half) return [];
  // The SRD 5.2 half-caster table equals the full-caster table at half the level, rounded up.
  return FULL_SLOTS[(full ? lvl : Math.ceil(lvl / 2)) - 1]
    .map((total, i) => ({ key: String(i + 1), label: `Level ${i + 1}`, spellLevel: i + 1, total }));
}

// ---- Expertise ----------------------------------------------------------

/** How many skills may have Expertise at this level. */
export function expertiseCount(className: string, level: number): number {
  if (className === "Rogue") return level >= 6 ? 4 : 2;
  if (className === "Bard") return level >= 9 ? 4 : level >= 2 ? 2 : 0;
  if (className === "Ranger") return level >= 9 ? 3 : level >= 2 ? 1 : 0;
  if (className === "Wizard") return level >= 2 ? 1 : 0;
  return 0;
}

export const SCHOLAR_SKILLS = ["Arcana", "History", "Investigation", "Medicine", "Nature", "Religion"];
