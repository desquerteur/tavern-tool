// Original display summaries based on Wizards of the Coast LLC's SRD 5.1 and 5.2
// (CC BY 4.0, https://creativecommons.org/licenses/by/4.0/). Not full rules text.
import type { Ruleset } from "../rules/types";
import { tr } from "./locale";

// Key by exact engine text, not by feature name: e.g. Extra Attack varies by
// level, and the Hunter options and condition effects differ across editions.
// Identical source summaries share one pair. No engine import or locale snapshot.
const summaries = new Map<string, [de: string, en: string]>([
  // 2014 · Fighting Styles (Two-Weapon Fighting shares its summary with 2024)
  ["+2 auf Angriffswürfe mit Fernkampfwaffen.", [
    "Du erhältst +2 auf Angriffswürfe mit Fernkampfwaffen.",
    "Gain +2 to attack rolls with ranged weapons.",
  ]],
  ["+1 AC in Rüstung.", [
    "Solange du Rüstung trägst, erhältst du +1 auf deine Rüstungsklasse.",
    "Gain +1 to AC while wearing armor.",
  ]],
  ["+2 Schaden mit einer einhändig geführten Nahkampfwaffe, wenn du keine weitere Waffe führst.", [
    "Führst du eine Nahkampfwaffe in einer Hand und keine weitere Waffe, erhältst du +2 auf ihre Schadenswürfe.",
    "Gain +2 to damage rolls with a melee weapon you wield in one hand while wielding no other weapon.",
  ]],
  ["Bei zweihändig geführter Nahkampfwaffe (Two-Handed oder Versatile) Schadenswürfel von 1 oder 2 einmal neu würfeln.", [
    "Führst du eine zweihändige oder vielseitige Nahkampfwaffe mit beiden Händen, darfst du jede 1 oder 2 auf einem Schadenswürfel einmal neu würfeln. Das neue Ergebnis gilt.",
    "When wielding a Two-Handed or Versatile melee weapon with both hands, you can reroll each damage die showing 1 or 2 once. Use the new roll.",
  ]],
  ["Mit Schild als Reaktion Nachteil auf einen sichtbaren Angriff gegen eine andere Kreatur innerhalb von 5 ft. geben.", [
    "Mit einem Schild kannst du als Reaktion einem Angreifer, den du siehst, Nachteil auf einen Angriff gegen eine andere Kreatur im Umkreis von 1,5 m um dich geben.",
    "While wielding a shield, use your reaction to impose disadvantage when an attacker you can see attacks another creature within 5 feet of you.",
  ]],
  // 2024 · Barbarian
  ["Kampfrausch: mehr Schaden mit Strength und Resistance gegen Waffenschaden.", [
    "Im Kampfrausch verursachst du mit Stärke mehr Schaden und bist gegen Wucht-, Stich- und Hiebschaden resistent.",
    "While raging, deal extra damage with Strength and resist bludgeoning, piercing and slashing damage.",
  ]],
  ["Ohne Rüstung ist AC 10 + Dex + Con.", [
    "Ohne Rüstung beträgt deine RK 10 + GE-Modifikator + KO-Modifikator.",
    "Without armor, your AC is 10 + your Dexterity and Constitution modifiers.",
  ]],
  ["Nutzt die Mastery-Eigenschaft ausgewählter Waffen.", [
    "Nutze die Meisterschaftseigenschaften ausgewählter Waffen.",
    "Use the mastery properties of selected weapons.",
  ]],
  ["Advantage auf Dexterity Saves.", [
    "Du hast Vorteil bei Geschicklichkeitsrettungswürfen, solange du nicht kampfunfähig bist.",
    "You have Advantage on Dexterity saving throws unless Incapacitated.",
  ]],
  ["Advantage auf Strength-Angriffe, Gegner haben dafür Advantage gegen dich.", [
    "Du erhältst Vorteil bei Angriffen mit Stärke. Dafür haben Angriffe gegen dich ebenfalls Vorteil.",
    "Gain Advantage on Strength attacks at the cost of giving attacks against you Advantage.",
  ]],
  ["Ein weiterer Skill; im Rage einige Checks mit Strength.", [
    "Du erhältst Übung in einer weiteren Fertigkeit. Im Kampfrausch kannst du für bestimmte Würfe Stärke nutzen.",
    "Gain proficiency in another skill. While raging, you can use Strength for certain checks.",
  ]],
  ["Zusatzschaden bei Reckless Attack im Rage.", [
    "Ein rücksichtsloser Angriff im Kampfrausch verursacht zusätzlichen Schaden.",
    "Deal extra damage when you use Reckless Attack during a Rage.",
  ]],
  ["Attribute erhöhen oder ein Feat wählen.", [
    "Erhöhe deine Attributswerte oder wähle ein Talent.",
    "Increase your ability scores or choose a feat.",
  ]],
  ["Zwei Angriffe pro Attack Action.", [
    "Mit der Angriffsaktion kannst du in deinem Zug zweimal angreifen.",
    "Attack twice when you take the Attack action on your turn.",
  ]],
  ["+10 ft Speed ohne schwere Rüstung.", [
    "Ohne schwere Rüstung steigt deine Bewegungsrate um 3 m.",
    "Your Speed increases by 10 feet while you aren’t wearing heavy armor.",
  ]],
  ["Im Rage immun gegen Charmed und Frightened.", [
    "Im Kampfrausch bist du immun gegen die Zustände Bezaubert und Verängstigt.",
    "While raging, you’re immune to the Charmed and Frightened conditions.",
  ]],
  ["Advantage auf Initiative.", [
    "Du hast Vorteil bei Initiativewürfen.",
    "You have Advantage on Initiative rolls.",
  ]],
  ["Beim Aktivieren von Rage direkt ein Stück bewegen.", [
    "Wenn du in Kampfrausch verfällst, kannst du dich bis zur Hälfte deiner Bewegungsrate bewegen.",
    "When you enter a Rage, move up to half your Speed.",
  ]],
  ["Verzichte auf Reckless-Advantage für Zusatzschaden und einen Effekt.", [
    "Verzichte bei einem rücksichtslosen Angriff auf Vorteil, um zusätzlichen Schaden zu verursachen und einen Effekt auszulösen.",
    "Give up Advantage from Reckless Attack to deal extra damage and apply an effect.",
  ]],
  ["Reaction: Nahkampfangriff, wenn dich ein naher Gegner verletzt.", [
    "Wenn dir eine Kreatur in deiner Nähe Schaden zufügt, kannst du sie als Reaktion im Nahkampf angreifen.",
    "When a nearby creature damages you, use your Reaction to make a melee attack against it.",
  ]],
  ["Im Rage bei 0 HP mit einem Con Save stehen bleiben.", [
    "Sinken deine Trefferpunkte im Kampfrausch auf 0, kannst du mit einem Konstitutionsrettungswurf bei Bewusstsein bleiben.",
    "If you drop to 0 Hit Points while raging, make a Constitution saving throw to stay conscious.",
  ]],
  ["Neue Effekte für Brutal Strike.", [
    "Für deinen brutalen Hieb stehen weitere Effekte zur Wahl.",
    "Choose from more effects for your Brutal Strike.",
  ]],
  ["Gegner im Umkreis verängstigen.", [
    "Du kannst Gegner in deiner Umgebung verängstigen.",
    "You can frighten enemies around you.",
  ]],
  ["Rage hält länger und kann bei Initiative aufgefrischt werden.", [
    "Dein Kampfrausch hält länger an. Beim Initiativewurf kannst du verbrauchte Anwendungen zurückerhalten.",
    "Your Rage lasts longer, and you can regain uses when you roll Initiative.",
  ]],
  ["Mehr Schaden und zwei Effekte gleichzeitig.", [
    "Dein brutaler Hieb verursacht mehr Schaden und kann zwei Effekte zugleich auslösen.",
    "Brutal Strike deals more damage and can apply two effects at once.",
  ]],
  ["Strength Checks und Saves zählen mindestens deinen Strength-Wert.", [
    "Bei Stärkewürfen und Stärkerettungswürfen kannst du ein niedrigeres Ergebnis durch deinen Stärkewert ersetzen.",
    "If a Strength check or saving throw is lower than your Strength score, use that score instead.",
  ]],
  ["Ein Epic-Boon-Feat oder ein anderes passendes Feat.", [
    "Wähle eine epische Gabe oder ein anderes Talent, dessen Voraussetzungen du erfüllst.",
    "Choose an Epic Boon feat or another feat you qualify for.",
  ]],
  ["Strength und Constitution +4 (Maximum 25).", [
    "Stärke und Konstitution steigen um je 4 auf höchstens 25.",
    "Increase Strength and Constitution by 4 each, to a maximum of 25.",
  ]],

  // 2024 · Bard
  ["Bonus-Würfel für Verbündete.", [
    "Gib einem Verbündeten einen Inspirationswürfel für einen späteren Wurf.",
    "Give an ally a Bardic Inspiration die to use on a later roll.",
  ]],
  ["Zauber mit Charisma.", [
    "Dein Attribut zum Zauberwirken ist Charisma.",
    "Charisma is your spellcasting ability.",
  ]],
  ["Doppelter Proficiency Bonus für zwei Skills.", [
    "Verdopple deinen Übungsbonus für zwei Fertigkeiten, in denen du geübt bist.",
    "Double your Proficiency Bonus for two skills you’re proficient in.",
  ]],
  ["Halber Proficiency Bonus auf Skills ohne Proficiency.", [
    "Bei Fertigkeiten, in denen du nicht geübt bist, addierst du den halben Übungsbonus.",
    "Add half your Proficiency Bonus to checks using skills you aren’t proficient in.",
  ]],
  ["Drei weitere Skills.", [
    "Du erhältst Übung in drei weiteren Fertigkeiten.",
    "Gain proficiency in three more skills.",
  ]],
  ["Bardic Inspiration zieht von gegnerischen Würfen ab.", [
    "Setze bardische Inspiration ein, um das Würfelergebnis eines Gegners zu senken.",
    "Spend Bardic Inspiration to reduce an enemy’s roll.",
  ]],
  ["Bardic Inspiration auch bei Short Rest zurück.", [
    "Nach einer kurzen Rast erhältst du alle Anwendungen deiner bardischen Inspiration zurück.",
    "Regain all uses of Bardic Inspiration on a Short Rest.",
  ]],
  ["Zwei Zauber aus anderen Listen.", [
    "Wähle zwei Zauber aus den Zauberlisten anderer Klassen.",
    "Choose two spells from other classes’ spell lists.",
  ]],
  ["Hilft gegen Charmed und Frightened.", [
    "Hilf Verbündeten, den Zuständen Bezaubert und Verängstigt zu widerstehen.",
    "Help allies resist being Charmed or Frightened.",
  ]],
  ["Zwei weitere Skills mit Expertise.", [
    "Du erhältst Expertise in zwei weiteren Fertigkeiten.",
    "Gain Expertise in two more skills.",
  ]],
  ["Zauber auch aus Cleric-, Druid- und Wizard-Liste.", [
    "Du kannst auch Zauber aus den Listen für Kleriker, Druiden und Magier wählen.",
    "You can also choose spells from the Cleric, Druid and Wizard lists.",
  ]],
  ["Inspiration auf eigene misslungene Würfe.", [
    "Mit bardischer Inspiration kannst du einen eigenen misslungenen Wurf verbessern.",
    "Use Bardic Inspiration to improve one of your own failed rolls.",
  ]],
  ["Bei Initiative mindestens zwei Inspirationen.", [
    "Beim Initiativewurf erhältst du so viele Anwendungen deiner bardischen Inspiration zurück, dass du mindestens zwei hast.",
    "When you roll Initiative, regain enough uses of Bardic Inspiration to have at least two.",
  ]],
  ["Power Word Heal und Power Word Kill stets vorbereitet.", [
    "Du hast Wort der Macht: Heilung und Wort der Macht: Tod stets vorbereitet.",
    "You always have Power Word Heal and Power Word Kill prepared.",
  ]],

  // 2024 · Cleric
  ["Zauber mit Wisdom.", [
    "Dein Attribut zum Zauberwirken ist Weisheit.",
    "Wisdom is your spellcasting ability.",
  ]],
  ["Wahl zwischen Protector und Thaumaturge.", [
    "Wähle deine Rolle: Beschützer oder Thaumaturg.",
    "Choose your role: Protector or Thaumaturge.",
  ]],
  ["Göttliche Kraft zum Heilen, Schaden oder Untote vertreiben.", [
    "Fokussiere göttliche Macht, um zu heilen, Schaden zu verursachen oder Untote zu vertreiben.",
    "Channel divine power to heal, deal damage or turn Undead.",
  ]],
  ["Heilzauber heilen mehr.", [
    "Deine Heilzauber stellen mehr Trefferpunkte wieder her.",
    "Your healing spells restore more Hit Points.",
  ]],
  ["Zusätzliche, stets vorbereitete Zauber.", [
    "Du hast zusätzliche Zauber stets vorbereitet.",
    "You always have additional spells prepared.",
  ]],
  ["Channel Divinity: Heilung auf mehrere Verletzte verteilen.", [
    "Fokussiere göttliche Macht und verteile die Heilung auf mehrere Verletzte.",
    "Use Channel Divinity to divide healing among injured creatures.",
  ]],
  ["Turn Undead fügt zusätzlich Radiant-Schaden zu.", [
    "Wenn du Untote vertreibst, fügst du ihnen zusätzlich gleißenden Schaden zu.",
    "Turn Undead also deals Radiant damage.",
  ]],
  ["Wer andere heilt, heilt sich mit.", [
    "Wenn du andere mit einem Zauber heilst, erhältst auch du Trefferpunkte zurück.",
    "When you heal others with a spell, you also regain Hit Points.",
  ]],
  ["Zusatzschaden für Waffenangriffe oder Cantrips.", [
    "Verursache mit Waffenangriffen oder Zaubertricks zusätzlichen Schaden.",
    "Deal extra damage with weapon attacks or cantrips.",
  ]],
  ["Wirke einen Cleric-Zauber bis Level 5 ohne Slot.", [
    "Wirke einen Klerikerzauber bis zum 5. Grad ohne Zauberplatz oder Materialkomponenten. Der Zauber darf keine Reaktion erfordern.",
    "Cast a Cleric spell of level 5 or lower without a spell slot or Material components. It can’t require a Reaction.",
  ]],
  ["Blessed Strikes wird stärker.", [
    "Dein göttlicher Schlag verursacht 2W8 Zusatzschaden oder du kannst mit schädigenden Klerikerzaubertricks temporäre Trefferpunkte gewähren.",
    "Divine Strike deals 2d8 extra damage, or your damaging Cleric cantrips can grant Temporary Hit Points.",
  ]],
  ["Heilwürfel zählen immer maximal.", [
    "Bei Heilung durch Zauber oder fokussierte göttliche Macht zählt für jeden Heilwürfel das höchste Ergebnis.",
    "Maximize healing dice when restoring Hit Points with spells or Channel Divinity.",
  ]],
  ["Divine Intervention kann auch Wish wirken.", [
    "Mit göttlicher Intervention kannst du auch Wunsch wirken.",
    "You can use Divine Intervention to cast Wish.",
  ]],

  // 2024 · Druid
  ["Geheime Sprache der Druiden.", [
    "Du beherrschst die Geheimsprache der Druiden.",
    "You know the secret language of druids.",
  ]],
  ["Wahl zwischen Magician und Warden.", [
    "Wähle deine Rolle: Magier oder Wächter.",
    "Choose your role: Magician or Warden.",
  ]],
  ["In Tiergestalt verwandeln.", [
    "Du kannst dich in ein Tier verwandeln.",
    "You can take the form of a Beast.",
  ]],
  ["Einen Familiar mit Wild Shape oder Slot rufen.", [
    "Rufe mit einer Anwendung von Tiergestalt oder einem Zauberplatz einen Vertrauten herbei.",
    "Spend a use of Wild Shape or a spell slot to summon a familiar.",
  ]],
  ["Zusätzliche Zauber je nach gewähltem Gelände.", [
    "Dein gewähltes Gelände bestimmt deine zusätzlichen Zauber.",
    "Your chosen terrain determines your additional spells.",
  ]],
  ["Wild Shape: Fläche mit Schaden und Heilung.", [
    "Verbrauche eine Anwendung von Tiergestalt, um in einem Bereich Schaden zu verursachen und eine Kreatur zu heilen.",
    "Spend a use of Wild Shape to deal damage in an area and heal one creature.",
  ]],
  ["Spell Slots und Wild Shape ineinander umwandeln.", [
    "Wandle Zauberplätze in Anwendungen von Tiergestalt um oder umgekehrt.",
    "Convert spell slots into uses of Wild Shape or vice versa.",
  ]],
  ["Slots bei Short Rest zurückholen, ein Circle-Zauber gratis.", [
    "Nach einer kurzen Rast kannst du Zauberplätze zurückerhalten. Einen Zirkelzauber kannst du ohne Zauberplatz wirken.",
    "Recover spell slots on a Short Rest and cast a Circle spell without a slot.",
  ]],
  ["Stärkere Cantrips oder Waffenangriffe.", [
    "Verstärke deine Zaubertricks oder Waffenangriffe.",
    "Enhance your cantrips or weapon attacks.",
  ]],
  ["Immun gegen Poisoned, Resistance je nach Gelände.", [
    "Du bist immun gegen den Zustand Vergiftet. Dein Gelände verleiht dir eine Schadensresistenz.",
    "You’re immune to the Poisoned condition and gain damage resistance based on your terrain.",
  ]],
  ["Schützender Hain für Verbündete.", [
    "Erschaffe einen Hain, der deine Verbündeten schützt.",
    "Create a grove that protects your allies.",
  ]],
  ["Elemental Fury wird stärker.", [
    "Die Reichweite geeigneter Druidenzaubertricks steigt um 90 m oder dein Urschlag verursacht 2W8 Zusatzschaden.",
    "Extend the range of eligible Druid cantrips by 300 feet or increase Primal Strike’s extra damage to 2d8.",
  ]],
  ["Zaubern in Tiergestalt.", [
    "Du kannst auch in Tiergestalt Zauber wirken.",
    "You can cast spells while in Wild Shape.",
  ]],
  ["Wild Shape wird nahezu unerschöpflich.", [
    "Hast du beim Initiativewurf keine Anwendungen von Tiergestalt mehr, erhältst du eine zurück.",
    "If you have no uses of Wild Shape left when you roll Initiative, regain one.",
  ]],

  // 2024 · Fighter
  ["Ein Kampfstil-Feat.", [
    "Wähle ein Kampfstil-Talent.",
    "Choose a Fighting Style feat.",
  ]],
  ["Als Bonus Action selbst heilen.", [
    "Als Bonusaktion kannst du eigene Trefferpunkte wiederherstellen.",
    "Regain Hit Points as a Bonus Action.",
  ]],
  ["Eine zusätzliche Action.", [
    "Du kannst in deinem Zug eine zusätzliche Aktion ausführen, aber keine magische Aktion.",
    "Take an additional action on your turn, except the Magic action.",
  ]],
  ["Second Wind kann einen misslungenen Check verbessern.", [
    "Nutze Durchschnaufen, um einen misslungenen Attributswurf zu verbessern.",
    "Spend a use of Second Wind to improve a failed ability check.",
  ]],
  ["Critical Hit bei 19–20.", [
    "Bei einer gewürfelten 19 oder 20 landest du einen kritischen Treffer.",
    "Score a Critical Hit on a roll of 19 or 20.",
  ]],
  ["Advantage auf Initiative und Athletics.", [
    "Du hast Vorteil bei Initiative- und Athletikwürfen.",
    "You have Advantage on Initiative and Athletics checks.",
  ]],
  ["Second Wind erlaubt Bewegung ohne Opportunity Attacks.", [
    "Nutzt du Durchschnaufen als Bonusaktion, kannst du dich bis zur Hälfte deiner Bewegungsrate bewegen, ohne Gelegenheitsangriffe zu provozieren.",
    "When you use Second Wind as a Bonus Action, move up to half your Speed without provoking Opportunity Attacks.",
  ]],
  ["Ein zweiter Kampfstil.", [
    "Wähle einen zweiten Kampfstil.",
    "Choose a second Fighting Style.",
  ]],
  ["Einen misslungenen Save neu würfeln.", [
    "Wiederhole einen misslungenen Rettungswurf und addiere deine Kämpferstufe zum neuen Ergebnis.",
    "Reroll a failed saving throw and add your Fighter level to the new result.",
  ]],
  ["Mastery-Eigenschaft beim Angriff austauschen.", [
    "Beim Angriff kannst du die Meisterschaftseigenschaft deiner Waffe ersetzen.",
    "Replace your weapon’s mastery property when you attack.",
  ]],
  ["Im Kampf Heroic Inspiration zurückgewinnen.", [
    "Im Kampf kannst du heroische Inspiration zurückerhalten.",
    "You can regain Heroic Inspiration in combat.",
  ]],
  ["Drei Angriffe pro Attack Action.", [
    "Mit der Angriffsaktion kannst du in deinem Zug dreimal angreifen.",
    "Attack three times when you take the Attack action on your turn.",
  ]],
  ["Indomitable zweimal pro Long Rest.", [
    "Du kannst Unbeugsamkeit zweimal pro langer Rast einsetzen.",
    "You can use Indomitable twice per Long Rest.",
  ]],
  ["Nach einem Fehlschlag Advantage gegen dasselbe Ziel.", [
    "Nach einem Fehlschlag hast du Vorteil beim nächsten Angriff auf dasselbe Ziel vor Ende deines nächsten Zugs.",
    "After a miss, you have Advantage on your next attack against the same target before the end of your next turn.",
  ]],
  ["Critical Hit bei 18–20.", [
    "Bei einer gewürfelten 18, 19 oder 20 landest du einen kritischen Treffer.",
    "Score a Critical Hit on a roll of 18–20.",
  ]],
  ["Action Surge zweimal pro Rest.", [
    "Du kannst Tatendrang zweimal pro kurzer oder langer Rast einsetzen, aber nur einmal pro Zug.",
    "Use Action Surge twice per Short or Long Rest, but only once per turn.",
  ]],
  ["Indomitable dreimal pro Long Rest.", [
    "Du kannst Unbeugsamkeit dreimal pro langer Rast einsetzen.",
    "You can use Indomitable three times per Long Rest.",
  ]],
  ["Bessere Death Saves und Regeneration.", [
    "Deine Todesrettungswürfe verbessern sich und du regenerierst Trefferpunkte.",
    "Your death saving throws improve, and you can regenerate Hit Points.",
  ]],
  ["Vier Angriffe pro Attack Action.", [
    "Mit der Angriffsaktion kannst du in deinem Zug viermal angreifen.",
    "Attack four times when you take the Attack action on your turn.",
  ]],

  // 2024 · Monk
  ["Starke unbewaffnete Angriffe mit Dexterity.", [
    "Deine waffenlosen Angriffe sind stärker und können Geschicklichkeit nutzen.",
    "Your Unarmed Strikes are stronger and can use Dexterity.",
  ]],
  ["Ohne Rüstung und Shield ist AC 10 + Dex + Wis.", [
    "Ohne Rüstung und Schild beträgt deine RK 10 + GE-Modifikator + WE-Modifikator.",
    "Without armor or a Shield, your AC is 10 + your Dexterity and Wisdom modifiers.",
  ]],
  ["Focus Points für Spezialmanöver.", [
    "Gib Fokuspunkte für besondere Kampfmanöver aus.",
    "Spend Focus Points on special combat maneuvers.",
  ]],
  ["Mehr Speed ohne Rüstung.", [
    "Ohne Rüstung und Schild steigt deine Bewegungsrate.",
    "Your Speed increases while you wear no armor and wield no Shield.",
  ]],
  ["Bei Initiative Focus Points zurückholen und heilen.", [
    "Beim Initiativewurf kannst du Fokuspunkte und Trefferpunkte zurückerhalten.",
    "When you roll Initiative, you can regain Focus Points and Hit Points.",
  ]],
  ["Eingehenden Waffenschaden verringern und zurückwerfen.", [
    "Verringere den Schaden eines Angriffs und lenke ihn auf eine andere Kreatur um.",
    "Reduce damage from an attack and redirect it at another creature.",
  ]],
  ["Flurry of Blows kann umwerfen, schieben oder Reactions verhindern.", [
    "Mit einem Schlaghagel kannst du Ziele umwerfen, wegstoßen oder an Reaktionen hindern.",
    "Use Flurry of Blows to knock targets Prone, push them away or prevent Reactions.",
  ]],
  ["Fallschaden stark verringern.", [
    "Als Reaktion kannst du deinen Fallschaden stark verringern.",
    "Use your Reaction to greatly reduce falling damage.",
  ]],
  ["Ziele mit einem Treffer betäuben.", [
    "Mit einem Treffer kannst du dein Ziel betäuben.",
    "You can stun a target when you hit it.",
  ]],
  ["Unbewaffnete Treffer können Force-Schaden machen.", [
    "Deine waffenlosen Angriffe können Energieschaden verursachen.",
    "Your Unarmed Strikes can deal Force damage.",
  ]],
  ["Dex Saves für halben Schaden: Erfolg 0, Misserfolg halb.", [
    "Bei Geschicklichkeitsrettungswürfen für halben Schaden erleidest du bei Erfolg keinen und bei Misserfolg nur halben Schaden.",
    "When a Dexterity save would halve damage, take no damage on a success and half on a failure.",
  ]],
  ["Wände und Wasser überqueren.", [
    "Du kannst dich an Wänden entlang und über Wasser bewegen.",
    "You can move along walls and across water.",
  ]],
  ["Focus-Manöver werden stärker.", [
    "Deine Kampfmanöver mit Fokuspunkten werden stärker.",
    "Your Focus Point maneuvers become more powerful.",
  ]],
  ["Bestimmte Conditions selbst beenden.", [
    "Du kannst bestimmte Zustände bei dir selbst beenden.",
    "You can end certain conditions affecting you.",
  ]],
  ["Step of the Wind nach anderen Bonus Actions.", [
    "Nach einer anderen Bonusaktion kannst du zusätzlich Windschritt einsetzen.",
    "You can use Step of the Wind after another Bonus Action.",
  ]],
  ["Deflect Attacks wirkt gegen alle Schadensarten.", [
    "Du kannst Angriffe jeder Schadensart umleiten.",
    "Deflect Attacks now works against every damage type.",
  ]],
  ["Proficiency auf alle Saves.", [
    "Du bist in allen Rettungswürfen geübt.",
    "You gain proficiency in all saving throws.",
  ]],
  ["Bei Initiative Focus Points auffüllen.", [
    "Beim Initiativewurf kannst du deine Fokuspunkte auf vier auffüllen, wenn du auf das Merkmal „Unglaublicher Stoffwechsel“ verzichtest.",
    "When you roll Initiative without using Uncanny Metabolism, you can replenish your Focus Points up to four.",
  ]],
  ["Tödliche Vibrationen nach einem Treffer.", [
    "Ein Treffer kann im Ziel tödliche Schwingungen auslösen.",
    "A hit can set up lethal vibrations in your target.",
  ]],
  ["Kurzzeitig Resistance gegen fast alles.", [
    "Du erhältst kurzzeitig Resistenz gegen fast alle Schadensarten.",
    "Briefly gain Resistance to nearly all damage types.",
  ]],
  ["Dexterity und Wisdom +4 (Maximum 25).", [
    "Geschicklichkeit und Weisheit steigen um je 4 auf höchstens 25.",
    "Increase Dexterity and Wisdom by 4 each, to a maximum of 25.",
  ]],

  // 2024 · Paladin
  ["Heilvorrat, per Berührung verteilbar.", [
    "Nutze deinen Heilvorrat, um durch Berührung Trefferpunkte wiederherzustellen.",
    "Draw on a pool of healing to restore Hit Points by touch.",
  ]],
  ["Ein Kampfstil-Feat oder Blessed Warrior.", [
    "Wähle ein Kampfstil-Talent oder die Option Gesegneter Krieger.",
    "Choose a Fighting Style feat or Blessed Warrior.",
  ]],
  ["Divine Smite stets vorbereitet, einmal ohne Slot.", [
    "Du hast Göttliches Niederstrecken stets vorbereitet und kannst es einmal pro langer Rast ohne Zauberplatz wirken.",
    "You always have Divine Smite prepared and can cast it once per Long Rest without a spell slot.",
  ]],
  ["Göttliche Kraft für besondere Effekte.", [
    "Fokussiere göttliche Macht, um besondere Effekte auszulösen.",
    "Channel divine power to produce special effects.",
  ]],
  ["Channel Divinity: Waffe trifft besser und leuchtet.", [
    "Fokussiere göttliche Macht, damit deine Waffe leuchtet und leichter trifft.",
    "Use Channel Divinity to make your weapon glow and improve its attack rolls.",
  ]],
  ["Find Steed stets vorbereitet.", [
    "Du hast Reittier finden stets vorbereitet.",
    "You always have Find Steed prepared.",
  ]],
  ["Du und Verbündete nahe bei dir addieren deinen Cha-Mod auf Saves.", [
    "Du und Verbündete in deiner Aura erhalten deinen Charismamodifikator als Bonus auf Rettungswürfe (mindestens +1).",
    "You and allies in your aura gain a bonus to saves equal to your Charisma modifier (minimum +1).",
  ]],
  ["Immunität gegen Charmed in der Aura.", [
    "Du und deine Verbündeten in der Aura seid immun gegen den Zustand Bezaubert.",
    "You and allies in your aura are immune to being Charmed.",
  ]],
  ["Gegner verängstigen.", [
    "Fokussiere göttliche Macht, um Gegner zu verängstigen.",
    "Use Channel Divinity to frighten enemies.",
  ]],
  ["Immunität gegen Frightened in der Aura.", [
    "Du und deine Verbündeten in der Aura seid immun gegen den Zustand Verängstigt.",
    "You and allies in your aura are immune to being Frightened.",
  ]],
  ["Zusätzlicher Radiant-Schaden im Nahkampf.", [
    "Deine Nahkampftreffer verursachen zusätzlichen gleißenden Schaden.",
    "Your melee hits deal extra Radiant damage.",
  ]],
  ["Lay On Hands entfernt auch Conditions.", [
    "Mit Handauflegen kannst du auch bestimmte Zustände beenden.",
    "Lay On Hands can also end certain conditions.",
  ]],
  ["Divine Smite gibt Verbündeten Cover.", [
    "Wenn du Göttliches Niederstrecken wirkst, erhalten Verbündete Deckung.",
    "Casting Divine Smite grants your allies Cover.",
  ]],
  ["Die Auren werden größer.", [
    "Die Reichweite deiner Auren steigt.",
    "The range of your auras increases.",
  ]],
  ["Strahlende Aura gegen Unholde und Untote.", [
    "Eine strahlende Aura schützt dich im Kampf gegen Unholde und Untote.",
    "Surround yourself with a radiant aura to fight Fiends and Undead.",
  ]],

  // 2024 · Ranger
  ["Hunter's Mark stets vorbereitet und gratis nutzbar.", [
    "Du hast Zeichen des Jägers stets vorbereitet und kannst den Zauber mehrmals ohne Zauberplatz wirken.",
    "You always have Hunter’s Mark prepared and can cast it several times without a spell slot.",
  ]],
  ["Expertise für einen Skill und neue Sprachen.", [
    "Du erhältst Expertise in einer Fertigkeit und lernst weitere Sprachen.",
    "Gain Expertise in one skill and learn additional languages.",
  ]],
  ["Ein Kampfstil-Feat oder Druidic Warrior.", [
    "Wähle ein Kampfstil-Talent oder die Option Druidischer Krieger.",
    "Choose a Fighting Style feat or Druidic Warrior.",
  ]],
  ["Solange Hunter's Mark auf einer Kreatur liegt, kennst du ihre Immunities, Resistances und Vulnerabilities.", [
    "Du kennst die Immunitäten, Resistenzen und Verwundbarkeiten des mit Zeichen des Jägers markierten Ziels.",
    "You know the Immunities, Resistances and Vulnerabilities of the target of your Hunter’s Mark.",
  ]],
  ["Wähle Colossus Slayer oder Horde Breaker. Nach einer kurzen oder langen Rast kannst du wechseln.", [
    "Wähle Kolossschlächter oder Hordenbrecher. Nach einer kurzen oder langen Rast kannst du wechseln.",
    "Choose Colossus Slayer or Horde Breaker. You can switch after a Short or Long Rest.",
  ]],
  ["Mehr Speed, dazu Climb und Swim Speed.", [
    "Du wirst schneller und erhältst eine Kletter- und eine Schwimmbewegungsrate.",
    "Your Speed increases, and you gain a Climb Speed and a Swim Speed.",
  ]],
  ["Wähle Escape the Horde oder Multiattack Defense. Nach einer kurzen oder langen Rast kannst du wechseln.", [
    "Wähle Der Horde entkommen oder Verteidigung gegen Mehrfachangriffe. Nach einer kurzen oder langen Rast kannst du wechseln.",
    "Choose Escape the Horde or Multiattack Defense. You can switch after a Short or Long Rest.",
  ]],
  ["Temporary HP und weniger Exhaustion.", [
    "Du kannst temporäre Trefferpunkte erhalten und Erschöpfung abbauen.",
    "You can gain Temporary Hit Points and reduce Exhaustion.",
  ]],
  ["Einmal pro Zug, wenn du dem markierten Ziel Schaden zufügst, kannst du den Zusatzschaden von Hunter's Mark auch einer anderen sichtbaren Kreatur innerhalb von 30 ft. um das Ziel zufügen.", [
    "Einmal pro Zug kannst du den Zusatzschaden von Zeichen des Jägers auch einer zweiten sichtbaren Kreatur im Umkreis von 9 m um das verletzte Ziel zufügen.",
    "Once per turn when you damage your marked target, you can also deal the extra damage from Hunter’s Mark to another creature you see within 30 feet of it.",
  ]],
  ["Schaden bricht die Concentration auf Hunter's Mark nicht.", [
    "Schaden unterbricht deine Konzentration auf Zeichen des Jägers nicht.",
    "Taking damage doesn’t break your Concentration on Hunter’s Mark.",
  ]],
  ["Kurzzeitig unsichtbar werden.", [
    "Du kannst kurzzeitig unsichtbar werden.",
    "You can briefly turn Invisible.",
  ]],
  ["Wenn du Schaden erleidest, kannst du als Reaction Resistance gegen diesen und weiteren Schaden desselben Typs bis zum Ende des aktuellen Zugs erhalten.", [
    "Als Reaktion auf erlittenen Schaden kannst du bis zum Ende des laufenden Zugs Resistenz gegen diesen und weiteren Schaden derselben Art erhalten.",
    "When you take damage, use your Reaction to gain Resistance to that damage and further damage of the same type until the end of the current turn.",
  ]],
  ["Advantage gegen das markierte Ziel.", [
    "Du hast Vorteil bei Angriffen auf dein markiertes Ziel.",
    "You have Advantage on attacks against your marked target.",
  ]],
  ["Blindsight.", [
    "Du erhältst Blindsicht auf 9 m.",
    "Gain Blindsight out to 30 feet.",
  ]],
  ["Größerer Schadenswürfel für Hunter's Mark.", [
    "Für den Schaden von Zeichen des Jägers verwendest du einen größeren Würfel.",
    "Use a larger damage die for Hunter’s Mark.",
  ]],

  // 2024 · Rogue
  ["Zusatzschaden bei günstiger Position.", [
    "Nutze eine günstige Gelegenheit, um zusätzlichen Schaden zu verursachen.",
    "Exploit an opening to deal extra damage.",
  ]],
  ["Geheimsprache der Diebe.", [
    "Du beherrschst die Geheimsprache der Diebe.",
    "You know the secret language of thieves.",
  ]],
  ["Dash, Disengage oder Hide als Bonus Action.", [
    "Du kannst Spurt, Rückzug oder Verstecken als Bonusaktion ausführen.",
    "Dash, Disengage or Hide as a Bonus Action.",
  ]],
  ["Advantage, wenn du dich nicht bewegst.", [
    "Verzichte auf Bewegung, um Vorteil beim nächsten Angriff zu erhalten.",
    "Give up movement to gain Advantage on your next attack.",
  ]],
  ["Taschendiebstahl, Schlösser und Gegenstände als Bonus Action.", [
    "Als Bonusaktion kannst du stehlen, Schlösser öffnen oder Gegenstände benutzen.",
    "Use a Bonus Action to pick pockets, open locks or use objects.",
  ]],
  ["Climb Speed und weitere Sprünge.", [
    "Du erhältst eine Kletterbewegungsrate und kannst weiter springen.",
    "Gain a Climb Speed and jump farther.",
  ]],
  ["Sneak-Attack-Würfel gegen Zusatzeffekte tauschen.", [
    "Verzichte auf Schadenswürfel des hinterhältigen Angriffs, um Zusatzeffekte auszulösen.",
    "Trade Sneak Attack dice for additional effects.",
  ]],
  ["Reaction: Schaden eines Angriffs halbieren.", [
    "Als Reaktion kannst du den Schaden eines Angriffs halbieren.",
    "Use your Reaction to halve the damage from an attack.",
  ]],
  ["Bei proficienten Checks zählt der d20 mindestens 10.", [
    "Bei Attributswürfen mit Übungsbonus zählt eine gewürfelte 9 oder weniger als 10.",
    "When you add your Proficiency Bonus to an ability check, treat a d20 roll of 9 or lower as a 10.",
  ]],
  ["Cunning Strike, ohne die Tarnung zu verlieren.", [
    "Mit einem raffinierten Schlag kannst du angreifen, ohne dein Versteck zu verraten.",
    "Use Cunning Strike to attack without revealing your hiding place.",
  ]],
  ["Zwei Effekte gleichzeitig.", [
    "Du kannst zwei Effekte deines raffinierten Schlags kombinieren.",
    "Apply two Cunning Strike effects at once.",
  ]],
  ["Magische Gegenstände flexibler nutzen.", [
    "Du kannst magische Gegenstände vielseitiger einsetzen.",
    "You have more ways to use magic items.",
  ]],
  ["Stärkere Cunning-Strike-Effekte.", [
    "Für deinen raffinierten Schlag stehen stärkere Effekte zur Wahl.",
    "Choose from more powerful Cunning Strike effects.",
  ]],
  ["Proficiency auf Wisdom und Charisma Saves.", [
    "Du erhältst Übung in Weisheits- und Charismarettungswürfen.",
    "Gain proficiency in Wisdom and Charisma saving throws.",
  ]],
  ["Zwei Züge in der ersten Kampfrunde.", [
    "In der ersten Kampfrunde kannst du zweimal zum Zug kommen.",
    "You can take two turns in the first round of combat.",
  ]],
  ["Niemand hat Advantage gegen dich.", [
    "Solange du nicht kampfunfähig bist, haben Angriffe gegen dich keinen Vorteil.",
    "Attacks against you can’t have Advantage unless you’re Incapacitated.",
  ]],
  ["Einen misslungenen Wurf zur 20 machen.", [
    "Bei einer misslungenen W20-Prüfung kannst du das Würfelergebnis auf 20 setzen.",
    "Turn the die roll for a failed D20 Test into a 20.",
  ]],

  // 2024 · Sorcerer
  ["Kurzzeitig stärkere Zauber.", [
    "Du kannst deine Zauber kurzzeitig verstärken.",
    "Temporarily increase the power of your spells.",
  ]],
  ["Sorcery Points, wandelbar in Spell Slots.", [
    "Du erhältst Zaubereipunkte und kannst sie in Zauberplätze umwandeln.",
    "Gain Sorcery Points and convert them into spell slots.",
  ]],
  ["Zauber verändern.", [
    "Verändere die Wirkung deiner Zauber mit Metamagie.",
    "Use Metamagic to modify your spells.",
  ]],
  ["Mehr Hit Points; ohne Rüstung ist AC 10 + Dex + Cha.", [
    "Du erhältst mehr Trefferpunkte. Ohne Rüstung beträgt deine RK 10 + GE-Modifikator + CH-Modifikator.",
    "Gain more Hit Points. Without armor, your AC is 10 + your Dexterity and Charisma modifiers.",
  ]],
  ["Sorcery Points bei Short Rest zurückholen.", [
    "Nach einer kurzen Rast kannst du Zaubereipunkte zurückerhalten.",
    "Recover Sorcery Points on a Short Rest.",
  ]],
  ["Resistance und mehr Schaden für ein Element.", [
    "Du erhältst Resistenz gegen eine Schadensart und verursachst mehr Schaden dieser Art.",
    "Gain Resistance to one damage type and deal more damage of that type.",
  ]],
  ["Innate Sorcery wird stärker.", [
    "Während deiner intuitiven Zauberei kannst du zwei Metamagie-Optionen pro Zauber kombinieren.",
    "While Innate Sorcery is active, you can combine two Metamagic options on each spell.",
  ]],
  ["Zwei weitere Metamagic-Optionen.", [
    "Wähle zwei weitere Metamagie-Optionen.",
    "Choose two more Metamagic options.",
  ]],
  ["Drachenflügel: fliegen.", [
    "Mit Drachenflügeln kannst du fliegen.",
    "Grow dragon wings to fly.",
  ]],
  ["Summon Dragon gratis wirken.", [
    "Du kannst Drachen herbeirufen einmal pro langer Rast ohne Zauberplatz wirken.",
    "Cast Summon Dragon once per Long Rest without a spell slot.",
  ]],
  ["Gratis-Metamagic während Innate Sorcery.", [
    "Solange deine intuitive Zauberei wirkt, kannst du in jedem deiner Züge eine Metamagie-Option ohne Zaubereipunkte nutzen.",
    "While Innate Sorcery is active, use one Metamagic option on each of your turns without spending Sorcery Points.",
  ]],

  // 2024 · Warlock
  ["Dauerhafte Pakt-Fähigkeiten.", [
    "Deine Anrufungen verleihen dir dauerhafte magische Fähigkeiten.",
    "Your invocations grant lasting magical abilities.",
  ]],
  ["Wenige Slots, die schon bei Short Rest zurückkommen.", [
    "Du hast wenige Zauberplätze, erhältst sie aber schon nach einer kurzen Rast zurück.",
    "You have few spell slots but regain them on a Short Rest.",
  ]],
  ["Einen Teil der Pact Slots durch ein Ritual zurückholen.", [
    "Mit einem Ritual erhältst du einen Teil deiner Paktmagie-Zauberplätze zurück.",
    "Perform a ritual to recover some Pact Magic spell slots.",
  ]],
  ["Temporary HP, wenn ein Gegner fällt.", [
    "Wenn ein Gegner fällt, kannst du temporäre Trefferpunkte erhalten.",
    "You can gain Temporary Hit Points when an enemy falls.",
  ]],
  ["1d10 zu einem Check oder Save addieren.", [
    "Addiere 1W10 zu einem Attributs- oder Rettungswurf.",
    "Add 1d10 to an ability check or saving throw.",
  ]],
  ["Deinen Patron direkt befragen.", [
    "Du kannst deinen Schutzherrn direkt befragen.",
    "You can question your patron directly.",
  ]],
  ["Nach einem Rest eine Resistance wählen.", [
    "Wähle nach einer Rast eine Schadensart, gegen die du resistent bist.",
    "After a rest, choose a damage type to resist.",
  ]],
  ["Ein Level-6-Zauber, einmal pro Long Rest.", [
    "Wirke einmal pro langer Rast einen Zauber des 6. Grades.",
    "Cast one 6th-level spell once per Long Rest.",
  ]],
  ["Ein Level-7-Zauber, einmal pro Long Rest.", [
    "Wirke einmal pro langer Rast einen Zauber des 7. Grades.",
    "Cast one 7th-level spell once per Long Rest.",
  ]],
  ["Ein getroffenes Ziel kurz durch die Hölle schleudern.", [
    "Schleudere ein getroffenes Ziel kurzzeitig durch die Hölle.",
    "Briefly send a target you hit hurtling through Hell.",
  ]],
  ["Ein Level-8-Zauber, einmal pro Long Rest.", [
    "Wirke einmal pro langer Rast einen Zauber des 8. Grades.",
    "Cast one 8th-level spell once per Long Rest.",
  ]],
  ["Ein Level-9-Zauber, einmal pro Long Rest.", [
    "Wirke einmal pro langer Rast einen Zauber des 9. Grades.",
    "Cast one 9th-level spell once per Long Rest.",
  ]],
  ["Magical Cunning holt alle Pact Slots zurück.", [
    "Mit magischer Raffinesse erhältst du alle Paktmagie-Zauberplätze zurück.",
    "Magical Cunning restores all your Pact Magic spell slots.",
  ]],

  // 2024 · Wizard
  ["Zauber mit Intelligence aus dem Spellbook.", [
    "Du wirkst Zauber aus deinem Zauberbuch mit Intelligenz.",
    "Use Intelligence to cast spells from your spellbook.",
  ]],
  ["Rituale direkt aus dem Spellbook wirken.", [
    "Du kannst Rituale direkt aus deinem Zauberbuch wirken.",
    "Cast rituals directly from your spellbook.",
  ]],
  ["Bei Short Rest einige Slots zurückholen.", [
    "Nach einer kurzen Rast kannst du einige Zauberplätze zurückerhalten.",
    "Recover some spell slots on a Short Rest.",
  ]],
  ["Expertise für einen Wissens-Skill.", [
    "Du erhältst Expertise in einer Wissensfertigkeit.",
    "Gain Expertise in one knowledge skill.",
  ]],
  ["Zusätzliche Evocation-Zauber im Spellbook.", [
    "Dein Zauberbuch erhält zusätzliche Hervorrufungszauber.",
    "Add more Evocation spells to your spellbook.",
  ]],
  ["Cantrips wirken auch bei Fehlschlag teilweise.", [
    "Deine Zaubertricks wirken bei einem Fehlschlag noch teilweise.",
    "Your cantrips can still have a partial effect on a miss or a successful save.",
  ]],
  ["Bei Short Rest einen vorbereiteten Zauber tauschen.", [
    "Nach einer kurzen Rast kannst du einen vorbereiteten Zauber austauschen.",
    "Swap one prepared spell on a Short Rest.",
  ]],
  ["Verbündete aus Flächenzaubern aussparen.", [
    "Spare Verbündete im Wirkungsbereich deiner Hervorrufungszauber aus.",
    "Protect allies within the area of your Evocation spells.",
  ]],
  ["Int-Mod zum Evocation-Schaden addieren.", [
    "Addiere deinen Intelligenzmodifikator zu einem Schadenswurf eines Hervorrufungszaubers.",
    "Add your Intelligence modifier to one damage roll of an Evocation spell.",
  ]],
  ["Maximaler Schaden, bei Wiederholung auf eigene Kosten.", [
    "Verursache maximalen Zauberschaden. Bei wiederholter Anwendung erleidest du selbst Schaden.",
    "Deal maximum spell damage. Repeated use damages you.",
  ]],
  ["Je ein Level-1- und Level-2-Zauber ohne Slot.", [
    "Wirke je einen Zauber des 1. und 2. Grades ohne Zauberplatz.",
    "Cast one 1st-level and one 2nd-level spell without spell slots.",
  ]],
  ["Zwei Level-3-Zauber je einmal gratis.", [
    "Wirke zwei Zauber des 3. Grades je einmal ohne Zauberplatz.",
    "Cast each of two 3rd-level spells once without a spell slot.",
  ]],

  // 2024 · Conditions
  ["Sieht nichts; Angriffe mit Disadvantage, Angriffe gegen dich mit Advantage.", [
    "Du siehst nichts. Du hast Nachteil bei Angriffen, Angriffe gegen dich haben Vorteil.",
    "You can’t see. You have Disadvantage on attacks, and attacks against you have Advantage.",
  ]],
  ["Greift den Bezauberer nicht an; er hat Advantage auf soziale Checks gegen dich.", [
    "Du kannst die bezaubernde Kreatur nicht angreifen. Sie hat Vorteil bei sozialen Interaktionen mit dir.",
    "You can’t attack the charmer, who has Advantage on checks to interact with you socially.",
  ]],
  ["Hört nichts; Checks, die Hören brauchen, scheitern.", [
    "Du hörst nichts. Würfe, die Gehör erfordern, scheitern automatisch.",
    "You can’t hear and automatically fail checks that require hearing.",
  ]],
  ["Stufen 1–6: −2 pro Stufe auf alle d20-Tests, −5 ft Speed pro Stufe; Stufe 6 = Tod.", [
    "Pro Stufe verlierst du 1,5 m Bewegungsrate und ziehst 2 von jeder W20-Prüfung ab. Auf Stufe 6 stirbst du.",
    "Each level reduces your Speed by 5 feet and imposes a −2 penalty on D20 Tests. At level 6, you die.",
  ]],
  ["Disadvantage auf Checks und Angriffe, solange die Quelle sichtbar ist; nicht näher heran.", [
    "Ist die Quelle deiner Angst in Sicht, hast du Nachteil bei Attributswürfen und Angriffen. Du kannst dich ihr nicht freiwillig nähern.",
    "You have Disadvantage on ability checks and attacks while the source of your fear is in sight. You can’t willingly move closer to it.",
  ]],
  ["Speed 0; Disadvantage auf Angriffe gegen andere als den Greifer; kann mitgezogen werden.", [
    "Deine Bewegungsrate ist 0. Du kannst mitgezogen werden und hast Nachteil bei Angriffen auf andere als die Kreatur, die dich festhält.",
    "Your Speed is 0. You can be dragged and have Disadvantage on attacks against anyone but the grappler.",
  ]],
  ["Keine Actions, Bonus Actions oder Reactions; Concentration endet; Disadvantage auf Initiative.", [
    "Du kannst keine Aktionen, Bonusaktionen oder Reaktionen ausführen. Deine Konzentration endet. Du hast Nachteil bei Initiativewürfen.",
    "You can’t take actions, Bonus Actions or Reactions. You lose Concentration and have Disadvantage on Initiative rolls.",
  ]],
  ["Unsichtbar: Advantage auf Initiative und Angriffe, Angriffe gegen dich mit Disadvantage.", [
    "Du hast Vorteil bei Initiativewürfen. Gegen Kreaturen, die dich nicht sehen, greifst du mit Vorteil an, sie mit Nachteil.",
    "You have Advantage on Initiative. You have Advantage on attacks against creatures that can’t see you, and they have Disadvantage against you.",
  ]],
  ["Incapacitated, Speed 0; Str/Dex Saves scheitern; Treffer aus 5 ft sind Critical Hits.", [
    "Du bist kampfunfähig, deine Bewegungsrate ist 0 und Rettungswürfe auf Stärke und Geschicklichkeit scheitern. Treffer aus höchstens 1,5 m sind kritisch.",
    "You’re Incapacitated with Speed 0 and fail Strength and Dexterity saves. Hits from within 5 feet are critical.",
  ]],
  ["Versteinert: Incapacitated, Resistance gegen allen Schaden, Immunität gegen Poisoned.", [
    "Du bist kampfunfähig, gegen alle Schadensarten resistent und gegen den Zustand Vergiftet immun.",
    "You’re Incapacitated, resistant to all damage and immune to the Poisoned condition.",
  ]],
  ["Disadvantage auf Attack Rolls und Ability Checks.", [
    "Du hast Nachteil bei Angriffs- und Attributswürfen.",
    "You have Disadvantage on attack rolls and ability checks.",
  ]],
  ["Liegend: Disadvantage auf Angriffe; Nahangriffe gegen dich mit Advantage, Fernangriffe mit Disadvantage.", [
    "Du greifst mit Nachteil an. Angriffe gegen dich haben aus höchstens 1,5 m Vorteil, sonst Nachteil.",
    "You have Disadvantage on attacks. Attacks against you have Advantage within 5 feet and Disadvantage beyond that.",
  ]],
  ["Speed 0; Disadvantage auf Angriffe und Dex Saves; Angriffe gegen dich mit Advantage.", [
    "Deine Bewegungsrate ist 0. Du hast Nachteil bei Angriffen und Geschicklichkeitsrettungswürfen. Angriffe gegen dich haben Vorteil.",
    "Your Speed is 0. You have Disadvantage on attacks and Dexterity saves. Attacks against you have Advantage.",
  ]],
  ["Incapacitated; Str/Dex Saves scheitern; Angriffe gegen dich mit Advantage.", [
    "Du bist kampfunfähig. Rettungswürfe auf Stärke und Geschicklichkeit scheitern. Angriffe gegen dich haben Vorteil.",
    "You’re Incapacitated and fail Strength and Dexterity saves. Attacks against you have Advantage.",
  ]],
  ["Bewusstlos und Prone; Str/Dex Saves scheitern; Treffer aus 5 ft sind Critical Hits.", [
    "Du bist bewusstlos und liegst am Boden. Rettungswürfe auf Stärke und Geschicklichkeit scheitern. Treffer aus höchstens 1,5 m sind kritisch.",
    "You’re Unconscious and Prone. You fail Strength and Dexterity saves. Hits from within 5 feet are critical.",
  ]],

  // 2024 · Feats
  ["Origin Feat: Proficiency Bonus auf Initiative, Initiative tauschen.", [
    "Herkunftstalent: Addiere deinen Übungsbonus zur Initiative und tausche bei Bedarf die Initiative mit einem Verbündeten.",
    "Origin feat: Add your Proficiency Bonus to Initiative and optionally swap Initiative with an ally.",
  ]],
  ["Origin Feat: zwei Cantrips und ein Level-1-Zauber einer Liste.", [
    "Herkunftstalent: Lerne zwei Zaubertricks und einen Zauber des 1. Grades aus derselben Liste.",
    "Origin feat: Learn two cantrips and one 1st-level spell from the same list.",
  ]],
  ["Origin Feat: Waffenschaden einmal pro Zug zweimal würfeln.", [
    "Herkunftstalent: Einmal pro Zug kannst du bei einem Treffer die Schadenswürfel der Waffe zweimal werfen und einen der beiden Würfe wählen.",
    "Origin feat: Once per turn when you hit, you can roll the weapon’s damage dice twice and use either result.",
  ]],
  ["Origin Feat: drei Skills oder Tools nach Wahl.", [
    "Herkunftstalent: Wähle drei Fertigkeiten oder Werkzeuge, in denen du Übung erhältst.",
    "Origin feat: Gain proficiency in three skills or tools of your choice.",
  ]],
  ["General Feat (ab Level 4): +1 Str/Dex, Vorteile beim Greifen.", [
    "Allgemeines Talent ab Stufe 4: Stärke oder Geschicklichkeit +1 und Vorteile beim Ringen.",
    "General feat (level 4+): Gain +1 Strength or Dexterity and benefits when grappling.",
  ]],

  // Feat choices and alternative fighting styles
  ["Proficiency Bonus auf Initiative; Initiative mit einem Verbündeten tauschen.", [
    "Addiere deinen Übungsbonus zur Initiative. Du kannst die Initiative mit einem Verbündeten tauschen.",
    "Add your Proficiency Bonus to Initiative. You can swap Initiative with an ally.",
  ]],
  ["Zwei Cantrips und ein Level-1-Zauber aus der Cleric-, Druid- oder Wizard-Liste.", [
    "Wähle zwei Zaubertricks und einen Zauber des 1. Grades aus der Zauberliste der Kleriker, Druiden oder Magier.",
    "Choose two cantrips and one 1st-level spell from the Cleric, Druid or Wizard spell list.",
  ]],
  ["Einmal pro Zug die Schadenswürfel der Waffe zweimal werfen und ein Ergebnis wählen.", [
    "Einmal pro Zug kannst du bei einem Treffer die Schadenswürfel der Waffe zweimal werfen und einen der beiden Würfe wählen.",
    "Once per turn when you hit, you can roll the weapon’s damage dice twice and use either result.",
  ]],
  ["Proficiency in drei Skills oder Werkzeugen deiner Wahl.", [
    "Du erhältst Übung in drei Fertigkeiten oder Werkzeugen deiner Wahl.",
    "Gain proficiency in three skills or tools of your choice.",
  ]],
  ["Schlag und Packen in einem; Advantage gegen gepackte Ziele; sie zu ziehen kostet keine Extra-Bewegung.", [
    "Du kannst zugleich zuschlagen und packen. Gegen gepackte Ziele hast du Vorteil und kannst sie ohne zusätzliche Bewegung ziehen, sofern sie nicht größer sind als du.",
    "Punch and grapple together. You have Advantage against creatures you grapple and can drag them without extra movement if they’re your size or smaller.",
  ]],
  ["+2 auf Angriffe mit Fernkampfwaffen.", [
    "Du erhältst +2 auf Angriffswürfe mit Fernkampfwaffen.",
    "Gain +2 to attack rolls with ranged weapons.",
  ]],
  ["+1 AC, solange du Rüstung trägst.", [
    "Solange du Rüstung trägst, erhältst du +1 auf deine RK.",
    "Gain +1 AC while wearing armor.",
  ]],
  ["Bei zweihändigen Nahkampfwaffen zählen 1 und 2 auf Schadenswürfeln als 3.", [
    "Führst du eine Nahkampfwaffe mit beiden Händen, zählen Einsen und Zweien auf den Schadenswürfeln als Dreien.",
    "When wielding a melee weapon with two hands, treat damage die rolls of 1 or 2 as 3.",
  ]],
  ["Attributsmodifikator auch auf den Schaden des Zusatzangriffs.", [
    "Addiere deinen Attributsmodifikator auch zum Schaden des Zusatzangriffs.",
    "Add your ability modifier to the damage of the extra attack, too.",
  ]],
  ["Einen Fehlschlag beim Angriff in einen Treffer verwandeln. Erneut ab Beginn deines nächsten Zuges.", [
    "Verwandle einen Fehlschlag beim Angriff in einen Treffer. Ab Beginn deines nächsten Zugs ist dies erneut möglich.",
    "Turn a missed attack into a hit. You can do so again at the start of your next turn.",
  ]],
  ["Nach einer Attack- oder Magic-Action bis zu 30 ft teleportieren.", [
    "Nach einer Angriffsaktion oder magischen Aktion kannst du dich bis zu 9 m weit teleportieren.",
    "Teleport up to 30 feet after taking the Attack or Magic action.",
  ]],
  ["Bei einem D20 Test innerhalb von 60 ft. 2d4 addieren oder abziehen. Erneut nach Initiative oder kurzer oder langer Rast.", [
    "Addiere 2W4 zu einer W20-Prüfung im Umkreis von 18 m oder ziehe sie davon ab. Nach einem Initiativewurf oder einer kurzen oder langen Rast ist dies erneut möglich.",
    "Add or subtract 2d4 from a D20 Test within 60 feet. Regain this use when you roll Initiative or finish a Short or Long Rest.",
  ]],
  ["Bludgeoning, Piercing und Slashing ignorieren Resistance. Bei einer natürlichen 20 zusätzlicher Schaden in Höhe des erhöhten Attributswerts.", [
    "Dein Wucht-, Stich- und Hiebschaden ignoriert Resistenz. Bei einer natürlichen 20 verursachst du Zusatzschaden in Höhe des erhöhten Attributswerts.",
    "Your bludgeoning, piercing and slashing damage ignores Resistance. On a natural 20, deal extra damage equal to the ability score you increased.",
  ]],
  ["Erfordert Spellcasting. Bei Slots der Grade 1–4: 1d4 würfeln. Entspricht der Wurf dem Slot-Grad, bleibt der Slot erhalten.", [
    "Erfordert Zauberwirken. Würfle bei einem Zauberplatz des 1. bis 4. Grades 1W4. Entspricht das Ergebnis dem Grad, behältst du den Zauberplatz.",
    "Requires Spellcasting. When using a level 1–4 spell slot, roll 1d4. If the result matches the slot level, keep the slot.",
  ]],
  ["In Dämmerlicht und Dunkelheit unsichtbar werden; Resistance gegen fast alle Schadensarten im Dunkeln.", [
    "In dämmrigem Licht und Dunkelheit kannst du unsichtbar werden und bist gegen fast alle Schadensarten resistent.",
    "In Dim Light or Darkness, you can turn Invisible and are resistant to nearly all damage types.",
  ]],
  ["Truesight auf 60 ft.", [
    "Du erhältst Wahren Blick auf 18 m.",
    "Gain Truesight out to 60 feet.",
  ]],
  ["Zwei Cleric-Cantrips, die als Paladin-Zauber zählen.", [
    "Lerne zwei Klerikerzaubertricks, die für dich als Paladinzauber zählen.",
    "Learn two Cleric cantrips that count as Paladin spells for you.",
  ]],
  ["Zwei Druid-Cantrips, die als Ranger-Zauber zählen.", [
    "Lerne zwei Druidenzaubertricks, die für dich als Waldläuferzauber zählen.",
    "Learn two Druid cantrips that count as Ranger spells for you.",
  ]],

  // 2024 · Metamagic
  ["Bis zu CHA-Mod. andere Kreaturen (mind. 1) bestehen den Save automatisch. Bei halbem Schaden durch Erfolg nehmen sie keinen Schaden.", [
    "Dein Charismamodifikator bestimmt, wie viele andere Kreaturen du schützen kannst (mindestens eine). Sie bestehen den Rettungswurf automatisch und erleiden statt halbem Schaden keinen.",
    "Choose up to your Charisma modifier in other creatures (minimum one). They automatically succeed on the save and take no damage instead of half.",
  ]],
  ["Reichweite ab 5 ft. verdoppeln oder Berührung auf 30 ft. erhöhen.", [
    "Verdopple eine Reichweite von mindestens 1,5 m oder erhöhe Berührung auf 9 m.",
    "Double a range of at least 5 feet or extend Touch to 30 feet.",
  ]],
  ["Bis zu CHA-Mod. Schadenswürfel (mind. 1) neu würfeln. Neue Ergebnisse gelten. Auch nach einer anderen Option.", [
    "Würfle eine Anzahl Schadenswürfel bis zur Höhe deines Charismamodifikators neu (mindestens einen). Die neuen Ergebnisse gelten. Auch nach einer anderen Option möglich.",
    "Reroll up to your Charisma modifier in damage dice (minimum one). Use the new results. You can do this even after using another option.",
  ]],
  ["Dauer ab 1 Minute verdoppeln (max. 24 Stunden). Vorteil auf Saves zum Aufrechterhalten der Konzentration.", [
    "Verdopple eine Wirkungsdauer von mindestens einer Minute auf höchstens 24 Stunden. Du hast Vorteil bei Rettungswürfen zum Aufrechterhalten der Konzentration.",
    "Double a duration of at least 1 minute, up to 24 hours. Gain Advantage on saves to maintain Concentration.",
  ]],
  ["Ein Ziel hat Nachteil auf alle Saves gegen den Zauber.", [
    "Ein Ziel hat Nachteil bei allen Rettungswürfen gegen den Zauber.",
    "One target has Disadvantage on all saving throws against the spell.",
  ]],
  ["Wirkzeit von einer Aktion auf eine Bonusaktion verkürzen. Im selben Zug weder davor noch danach Zauber ab Grad 1.", [
    "Verkürze die Wirkzeit von einer Aktion auf eine Bonusaktion. In diesem Zug darfst du keinen weiteren Zauber ab dem 1. Grad wirken, auch nicht vorher.",
    "Change the casting time from an action to a Bonus Action. You can’t cast another level 1+ spell before or after it on the same turn.",
  ]],
  ["Ohne Komponenten außer Material mit Preis oder Verbrauch.", [
    "Du brauchst nur Materialkomponenten, die einen angegebenen Preis haben oder verbraucht werden.",
    "Ignore all components except materials that have a stated cost or are consumed.",
  ]],
  ["Nur wenn ein höherer Slot eine zusätzliche Kreatur als Ziel erlaubt: effektiver Grad +1.", [
    "Erhöhe den Zaubergrad um 1, wenn ein höherer Zauberplatz eine zusätzliche Zielkreatur erlaubt.",
    "Increase the spell’s effective level by 1 if a higher slot would let you target another creature.",
  ]],
  ["Nach verfehltem Zauberangriff den d20 neu würfeln. Neuer Wurf gilt. Auch nach einer anderen Option.", [
    "Wiederhole nach einem verfehlten Zauberangriff den W20. Der neue Wurf gilt. Auch nach einer anderen Option möglich.",
    "Reroll the d20 after missing with a spell attack. Use the new result. You can do this even after using another option.",
  ]],
  ["Eine Schadensart unter Acid, Cold, Fire, Lightning, Poison und Thunder in eine andere dieser Liste ändern.", [
    "Ersetze eine dieser Schadensarten durch eine andere aus der Liste: Blitz, Donner, Feuer, Gift, Kälte oder Säure.",
    "Replace one damage type with another from this list: Acid, Cold, Fire, Lightning, Poison or Thunder.",
  ]],

  // 2024 · Sheet hints and prerequisites
  ["−2 auf d20-Tests, −5 ft Speed pro Stufe", [
    "Pro Stufe: −2 auf W20-Prüfungen und −1,5 m Bewegungsrate",
    "Per level: −2 to D20 Tests and −5 feet of Speed",
  ]],
  ["Level 4+, Str oder Dex 13+", [
    "Stufe 4 oder höher, Stärke oder Geschicklichkeit mindestens 13",
    "Level 4+, Strength or Dexterity 13+",
  ]],

  // 2014 · Barbarian
  ["In battle, you fight with primal ferocity. On your turn, you can enter a rage as a bonus action.", [
    "Verfalle als Bonusaktion in Kampfrausch, um im Nahkampf mehr Schaden zu verursachen und Schaden besser zu widerstehen.",
    "Enter a rage as a bonus action to increase melee damage and resist incoming damage.",
  ]],
  ["While you are not wearing any armor, your Armor Class equals 10 + your Dexterity modifier + your Constitution modifier. You can use a shield and still gain this benefit.", [
    "Ohne Rüstung beträgt deine RK 10 + GE-Modifikator + KO-Modifikator. Ein Schild ist erlaubt.",
    "Without armor, your AC is 10 + your Dexterity and Constitution modifiers. You can still use a shield.",
  ]],
  ["At 2nd level, you gain an uncanny sense of when things nearby aren’t as they should be, giving you an edge when you dodge away from danger.", [
    "Du hast Vorteil bei Geschicklichkeitsrettungswürfen gegen Gefahren, die du siehst.",
    "You have advantage on Dexterity saving throws against dangers you can see.",
  ]],
  ["Starting at 2nd level, you can throw aside all concern for defense to attack with fierce desperation. When you make your first attack on your turn, you can decide to attack recklessly.", [
    "Du erhältst Vorteil bei Nahkampfangriffen mit Stärke. Dafür haben Angriffe gegen dich ebenfalls Vorteil.",
    "Gain advantage on melee attacks using Strength at the cost of giving attacks against you advantage.",
  ]],
  ["At 3rd level, you choose a path that shapes the nature of your rage. Choose the Path of the Berserker or the Path of the Totem Warrior, both detailed at the end of the class description.", [
    "Wähle einen Pfad, der deinen Kampfrausch prägt.",
    "Choose a path that shapes your rage.",
  ]],
  ["Starting when you choose this path at 3rd level, you can go into a frenzy when you rage. If you do so, for the duration of your rage you can make a single melee weapon attack as a bonus action on each of your turns after this one.", [
    "Im Kampfrausch kannst du in Raserei verfallen und als Bonusaktion angreifen. Danach erleidest du eine Stufe Erschöpfung.",
    "Go into a frenzy during your rage to attack as a bonus action. When the rage ends, gain one level of exhaustion.",
  ]],
  ["Ein Attribut um 2 oder zwei Attribute um 1 erhöhen (max. 20) – oder ein Feat, falls erlaubt.", [
    "Erhöhe einen Attributswert um 2 oder zwei um je 1 auf höchstens 20. Falls erlaubt, kannst du stattdessen ein Talent wählen.",
    "Increase one ability score by 2 or two by 1 each, to a maximum of 20. If allowed, choose a feat instead.",
  ]],
  ["Beginning at 5th level, you can attack twice, instead of once, whenever you take the Attack action on your turn.", [
    "Mit der Angriffsaktion kannst du in deinem Zug zweimal angreifen.",
    "Attack twice when you take the Attack action on your turn.",
  ]],
  ["Starting at 5th level, your speed increases by 10 feet while you aren’t wearing heavy armor.", [
    "Ohne schwere Rüstung steigt deine Bewegungsrate um 3 m.",
    "Your Speed increases by 10 feet while you aren’t wearing heavy armor.",
  ]],
  ["Beginning at 6th level, you can't be charmed or frightened while raging. If you are charmed or frightened when you enter your rage, the effect is suspended for the duration of the rage.", [
    "Im Kampfrausch bist du immun gegen die Zustände Bezaubert und Verängstigt.",
    "While raging, you’re immune to the Charmed and Frightened conditions.",
  ]],
  ["By 7th level, your instincts are so honed that you have advantage on initiative rolls.", [
    "Du hast Vorteil bei Initiativewürfen.",
    "You have Advantage on Initiative rolls.",
  ]],
  ["Beginning at 9th level, you can roll one additional weapon damage die when determining the extra damage for a critical hit with a melee attack. This increases to two additional dice at 13th level and three additional dice at 17th level.", [
    "Bei einem kritischen Nahkampftreffer würfelst du zusätzliche Waffenschadenswürfel.",
    "Roll extra weapon damage dice on a critical hit in melee.",
  ]],
  ["Beginning at 10th level, you can use your action to frighten someone with your menacing presence. When you do so, choose one creature that you can see within 30 feet of you.", [
    "Als Aktion kannst du eine Kreatur in deiner Nähe verängstigen.",
    "Use your action to frighten a nearby creature.",
  ]],
  ["Starting at 11th level, your rage can keep you fighting despite grievous wounds. If you drop to 0 hit points while you’re raging and don’t die outright, you can make a DC 10 Constitution saving throw.", [
    "Sinken deine Trefferpunkte im Kampfrausch auf 0, kannst du mit einem Konstitutionsrettungswurf bei Bewusstsein bleiben.",
    "If you drop to 0 Hit Points while raging, make a Constitution saving throw to stay conscious.",
  ]],
  ["Starting at 14th level, when you take damage from a creature that is within 5 feet of you, you can use your reaction to make a melee weapon attack against that creature.", [
    "Wenn dir eine Kreatur in deiner Nähe Schaden zufügt, kannst du sie als Reaktion im Nahkampf angreifen.",
    "When a nearby creature damages you, use your Reaction to make a melee attack against it.",
  ]],
  ["Beginning at 15th level, your rage is so fierce that it ends early only if you fall unconscious or if you choose to end it.", [
    "Dein Kampfrausch endet nur vorzeitig, wenn du bewusstlos wirst oder ihn selbst beendest.",
    "Your rage ends early only if you fall unconscious or choose to end it.",
  ]],
  ["Beginning at 18th level, if your total for a Strength check is less than your Strength score, you can use that score in place of the total.", [
    "Bei einem Stärkewurf kannst du ein niedrigeres Ergebnis durch deinen Stärkewert ersetzen.",
    "If a Strength check is lower than your Strength score, use that score instead.",
  ]],
  ["At 20th level, you embody the power of the wilds. Your Strength and Constitution scores increase by 4. Your maximum for those scores is now 24.", [
    "Stärke und Konstitution steigen um je 4. Ihr Höchstwert steigt auf 24.",
    "Your Strength and Constitution each increase by 4, and their maximum becomes 24.",
  ]],

  // 2014 · Bard
  ["You can inspire others through stirring words or music. To do so, you use a bonus action on your turn to choose one creature other than yourself within 60 feet of you who can hear you. That creature gains one Bardic Inspiration die, a d6.", [
    "Gib einem Verbündeten einen Inspirationswürfel für einen späteren Wurf.",
    "Give an ally a Bardic Inspiration die to use on a later roll.",
  ]],
  ["You have learned to untangle and reshape the fabric of reality in harmony with your wishes and music. Your spells are part of your vast repertoire, magic that you can tune to different situations.", [
    "Dein Attribut zum Zauberwirken ist Charisma.",
    "Charisma is your spellcasting ability.",
  ]],
  ["Starting at 2nd level, you can add half your proficiency bonus, rounded down, to any ability check you make that doesn't already include your proficiency bonus.", [
    "Bei Attributswürfen ohne Übungsbonus addierst du den halben Übungsbonus, abgerundet.",
    "Add half your proficiency bonus, rounded down, to ability checks that don’t already include it.",
  ]],
  ["Beginning at 2nd level, you can use soothing music or oration to help revitalize your wounded allies during a short rest.", [
    "Mit Musik oder Worten hilfst du Verbündeten, bei einer kurzen Rast mehr Trefferpunkte zurückzuerhalten.",
    "Use music or words to help allies recover more hit points during a short rest.",
  ]],
  ["At 3rd level, you delve into the advanced techniques of a bard college of your choice: the College of Lore or the College of Valor, both detailed at the end of the class description.", [
    "Wähle eine Bardenschule für deine weitere Ausbildung.",
    "Choose a bard college to guide your advanced training.",
  ]],
  ["At 3rd level, choose two of your skill proficiencies. Your proficiency bonus is doubled for any ability check you make that uses either of the chosen proficiencies.", [
    "Verdopple deinen Übungsbonus für zwei Fertigkeiten, in denen du geübt bist.",
    "Double your Proficiency Bonus for two skills you’re proficient in.",
  ]],
  ["When you join the College of Lore at 3rd level, you gain proficiency with three skills of your choice.", [
    "Du erhältst Übung in drei weiteren Fertigkeiten.",
    "Gain proficiency in three more skills.",
  ]],
  ["Also at 3rd level, you learn how to use your wit to distract, confuse, and otherwise sap the confidence and competence of others.", [
    "Setze bardische Inspiration ein, um das Würfelergebnis eines Gegners zu senken.",
    "Spend Bardic Inspiration to reduce an enemy’s roll.",
  ]],
  ["Beginning when you reach 5th level, you regain all of your expended uses of Bardic Inspiration when you finish a short or long rest.", [
    "Nach einer kurzen Rast erhältst du alle Anwendungen deiner bardischen Inspiration zurück.",
    "Regain all uses of Bardic Inspiration on a Short Rest.",
  ]],
  ["At 6th level, you gain the ability to use musical notes or words of power to disrupt mind-influencing effects. As an action, you can start a performance that lasts until the end of your next turn.", [
    "Hilf Verbündeten, den Zuständen Bezaubert und Verängstigt zu widerstehen.",
    "Help allies resist being Charmed or Frightened.",
  ]],
  ["At 6th level, you learn two spells of your choice from any class. A spell you choose must be of a level you can cast, as shown on the Bard table, or a cantrip.", [
    "Lerne zwei zusätzliche Zauber beliebiger Klassen. Sie zählen nicht gegen die Zahl deiner bekannten Bardenzauber.",
    "Learn two additional spells from any class. They don’t count against your number of bard spells known.",
  ]],
  ["By 10th level, you have plundered magical knowledge from a wide spectrum of disciplines. Choose two spells from any class, including this one. A spell you choose must be of a level you can cast, as shown on the Bard table, or a cantrip.", [
    "Wähle zwei Zauber beliebiger Klassen, die für dich als Bardenzauber zählen.",
    "Choose two spells from any class to count as bard spells for you.",
  ]],
  ["Starting at 14th level, when you make an ability check, you can expend one use of Bardic Inspiration. Roll a Bardic Inspiration die and add the number rolled to your ability check.", [
    "Du kannst bardische Inspiration für eigene Attributswürfe nutzen.",
    "Use Bardic Inspiration on your own ability checks.",
  ]],
  ["At 20th level, when you roll initiative and have no uses of Bardic Inspiration left, you regain one use.", [
    "Hast du beim Initiativewurf keine bardische Inspiration mehr, erhältst du eine Anwendung zurück.",
    "If you have no uses of Bardic Inspiration left when you roll initiative, regain one.",
  ]],

  // 2014 · Cleric
  ["Choose one domain related to your deity, such as Life. Each domain is detailed at the end of the class description, and each one provides examples of gods associated with it.", [
    "Wähle eine Domäne deiner Gottheit. Sie verleiht dir Zauber und Merkmale.",
    "Choose a domain of your deity to gain spells and features.",
  ]],
  ["As a conduit for divine power, you can cast cleric spells. ###Cantrips At 1st level, you know three cantrips of your choice from the cleric spell list.", [
    "Dein Attribut zum Zauberwirken ist Weisheit.",
    "Wisdom is your spellcasting ability.",
  ]],
  ["When you choose this domain at 1st level, you gain proficiency with heavy armor.", [
    "Du erhältst Übung im Umgang mit schwerer Rüstung.",
    "Gain proficiency with heavy armor.",
  ]],
  ["Also starting at 1st level, your healing spells are more effective. Whenever you use a spell of 1st level or higher to restore hit points to a creature, the creature regains additional hit points equal to 2 + the spell's level.", [
    "Deine Heilzauber stellen mehr Trefferpunkte wieder her.",
    "Your healing spells restore more Hit Points.",
  ]],
  ["Cleric Level | Spells | |---|---| | 1st | bless, cure wounds | | 3rd | lesser restoration, spiritual weapon | | 5th | beacon of hope, revivify | | 7th | death ward, guardian of faith | | 9th | mass cure wounds, raise dead |", [
    "Je nach Klerikerstufe stets vorbereitet: 1 – Segnen, Wunden heilen; 3 – Schwache Genesung, Waffe des Glaubens; 5 – Leuchtfeuer der Hoffnung, Wiederbeleben; 7 – Todesschutz, Hüter des Glaubens; 9 – Massen-Wunden heilen, Tote erwecken.",
    "Always prepared by cleric level: 1 – Bless, Cure Wounds; 3 – Lesser Restoration, Spiritual Weapon; 5 – Beacon of Hope, Revivify; 7 – Death Ward, Guardian of Faith; 9 – Mass Cure Wounds, Raise Dead.",
  ]],
  ["At 2nd level, you gain the ability to channel divine energy directly from your deity, using that energy to fuel magical effects. You start with two such effects: Turn Undead and an effect determined by your domain.", [
    "Fokussiere göttliche Macht, um besondere Effekte auszulösen.",
    "Channel divine power to produce special effects.",
  ]],
  ["Starting at 2nd level, you can use your Channel Divinity to heal the badly injured. As an action, you present your holy symbol and evoke healing energy that can restore a number of hit points equal to five times your cleric level.", [
    "Fokussiere göttliche Macht und verteile die Heilung auf mehrere Verletzte.",
    "Use Channel Divinity to divide healing among injured creatures.",
  ]],
  ["Starting at 5th level, when an undead fails its saving throw against your Turn Undead feature, the creature is instantly destroyed if its challenge rating is at or below a certain threshold, as shown in the Destroy Undead table.", [
    "Untote bis zu einem bestimmten Herausforderungsgrad werden bei misslungenem Rettungswurf nicht nur vertrieben, sondern vernichtet.",
    "Undead up to a certain challenge rating are destroyed instead of turned on a failed save.",
  ]],
  ["Beginning at 6th level, the healing spells you cast on others heal you as well. When you cast a spell of 1st level or higher that restores hit points to a creature other than you, you regain hit points equal to 2 + the spell's level.", [
    "Wenn du andere mit einem Zauber heilst, erhältst auch du Trefferpunkte zurück.",
    "When you heal others with a spell, you also regain Hit Points.",
  ]],
  ["At 8th level, you gain the ability to infuse your weapon strikes with divine energy. Once on each of your turns when you hit a creature with a weapon attack, you can cause the attack to deal an extra 1d8 radiant damage to the target.", [
    "Einmal pro Zug kannst du mit einem Waffentreffer zusätzlichen gleißenden Schaden verursachen.",
    "Once per turn, deal extra radiant damage on a weapon hit.",
  ]],
  ["Beginning at 10th level, you can call on your deity to intervene on your behalf when your need is great. Imploring your deity's aid requires you to use your action. Describe the assistance you seek, and roll percentile dice.", [
    "Bitte deine Gottheit um Hilfe. Ein Prozentwurf entscheidet, ob sie eingreift.",
    "Call on your deity for help. A percentile roll determines whether your deity intervenes.",
  ]],
  ["Starting at 17th level, when you would normally roll one or more dice to restore hit points with a spell, you instead use the highest number possible for each die.", [
    "Bei Heilzaubern zählt für jeden Heilwürfel das höchste Ergebnis.",
    "Use the maximum result for each healing die of your healing spells.",
  ]],

  // 2014 · Druid
  ["You know Druidic, the secret language of druids. You can speak the language and use it to leave hidden messages. You and others who know this language automatically spot such a message.", [
    "Du beherrschst die Geheimsprache der Druiden.",
    "You know the secret language of druids.",
  ]],
  ["Drawing on the divine essence of nature itself, you can cast spells to shape that essence to your will. ###Cantrips At 1st level, you know two cantrips of your choice from the druid spell list.", [
    "Dein Attribut zum Zauberwirken ist Weisheit.",
    "Wisdom is your spellcasting ability.",
  ]],
  ["At 2nd level, you choose to identify with a circle of druids such as the Circle of the Land. Your choice grants you features at 2nd level and again at 6th, 10th, and 14th level.", [
    "Wähle einen Druidenzirkel, der deine Verbindung zur Natur prägt.",
    "Choose a druid circle that shapes your bond with nature.",
  ]],
  ["Starting at 2nd level, you can use your action to magically assume the shape of a beast that you have seen before. You can use this feature twice. You regain expended uses when you finish a short or long rest.", [
    "Verwandle dich als Aktion in ein Tier, das du schon gesehen hast.",
    "Use your action to take the form of a beast you’ve seen.",
  ]],
  ["When you choose this circle at 2nd level, you learn one additional druid cantrip of your choice.", [
    "Lerne einen weiteren Druidenzaubertrick.",
    "Learn an additional druid cantrip.",
  ]],
  ["Starting at 2nd level, you can regain some of your magical energy by sitting in meditation and communing with nature. During a short rest, you choose expended spell slots to recover.", [
    "Nach einer kurzen Rast kannst du einige Zauberplätze zurückerhalten.",
    "Recover some spell slots on a Short Rest.",
  ]],
  ["Your mystical connection to the land infuses you with the ability to cast certain spells. At 3rd, 5th, 7th, and 9th level you gain access to circle spells connected to the land where you became a druid.", [
    "Dein gewähltes Gelände bestimmt deine zusätzlichen Zauber.",
    "Your chosen terrain determines your additional spells.",
  ]],
  ["Starting at 6th level, moving through nonmagical difficult terrain costs you no extra movement.", [
    "Nichtmagisches schwieriges Gelände kostet dich keine zusätzliche Bewegung.",
    "Nonmagical difficult terrain costs you no extra movement.",
  ]],
  ["When you reach 10th level, you can't be charmed or frightened by elementals or fey, and you are immune to poison and disease.", [
    "Feenwesen und Elementare können dich weder bezaubern noch verängstigen. Du bist immun gegen Gift und Krankheiten.",
    "Fey and elementals can’t charm or frighten you. You’re immune to poison and disease.",
  ]],
  ["When you reach 14th level, creatures of the natural world sense your connection to nature and become hesitant to attack you.", [
    "Tiere und Pflanzen müssen einen Weisheitsrettungswurf bestehen, um dich anzugreifen.",
    "Beasts and plants must succeed on a Wisdom saving throw to attack you.",
  ]],
  ["Beginning at 18th level, you can cast many of your druid spells in any shape you assume using Wild Shape.", [
    "Du kannst viele Druidenzauber auch in Tiergestalt wirken.",
    "Cast many of your druid spells while in Wild Shape.",
  ]],
  ["At 20th level, you can use your Wild Shape an unlimited number of times. Additionally, you can ignore the verbal and somatic components of your druid spells, as well as any material components that lack a cost and aren't consumed by a spell…", [
    "Du kannst Tiergestalt beliebig oft einsetzen.",
    "Use Wild Shape an unlimited number of times.",
  ]],

  // 2014 · Fighter
  ["You adopt a particular style of fighting as your specialty. Choose one of the following options. You can't take a Fighting Style option more than once, even if you later get to choose again.", [
    "Wähle einen Kampfstil als Spezialisierung.",
    "Choose a fighting style to specialize in.",
  ]],
  ["You have a limited well of stamina that you can draw on to protect yourself from harm. On your turn, you can use a bonus action to regain hit points equal to 1d10 + your fighter level.", [
    "Als Bonusaktion kannst du eigene Trefferpunkte wiederherstellen.",
    "Regain Hit Points as a Bonus Action.",
  ]],
  ["Starting at 2nd level, you can push yourself beyond your normal limits for a moment. On your turn, you can take one additional action on top of your regular action and a possible bonus action.", [
    "Du kannst in deinem Zug eine zusätzliche Aktion ausführen.",
    "Take an additional action on your turn.",
  ]],
  ["At 3rd level, you choose an archetype that you strive to emulate in your combat styles and techniques, such as Champion. The archetype you choose grants you features at 3rd level and again at 7th, 10th, 15th, and 18th level.", [
    "Wähle einen Archetyp für deine weitere Kampfausbildung.",
    "Choose a martial archetype to guide your training.",
  ]],
  ["Beginning when you choose this archetype at 3rd level, your weapon attacks score a critical hit on a roll of 19 or 20.", [
    "Mit Waffen landest du bei einer gewürfelten 19 oder 20 einen kritischen Treffer.",
    "Your weapon attacks score a critical hit on a roll of 19 or 20.",
  ]],
  ["Starting at 7th level, you can add half your proficiency bonus (round up) to any Strength, Dexterity, or Constitution check you make that doesn't already use your proficiency bonus.", [
    "Bei Stärke-, Geschicklichkeits- und Konstitutionswürfen ohne Übungsbonus addierst du den halben Übungsbonus, aufgerundet.",
    "Add half your proficiency bonus, rounded up, to Strength, Dexterity and Constitution checks that don’t already include it.",
  ]],
  ["Beginning at 9th level, you can reroll a saving throw that you fail. If you do so, you must use the new roll, and you can't use this feature again until you finish a long rest.", [
    "Du kannst einen misslungenen Rettungswurf wiederholen.",
    "You can reroll a failed saving throw.",
  ]],
  ["At 10th level, you can choose a second option from the Fighting Style class feature.", [
    "Wähle einen zweiten Kampfstil.",
    "Choose a second Fighting Style.",
  ]],
  ["Starting at 15th level, your weapon attacks score a critical hit on a roll of 18-20.", [
    "Mit Waffen landest du bei einer gewürfelten 18, 19 oder 20 einen kritischen Treffer.",
    "Your weapon attacks score a critical hit on a roll of 18–20.",
  ]],
  ["At 18th level, you attain the pinnacle of resilience in battle. At the start of each of your turns, you regain hit points equal to 5 + your Constitution modifier if you have no more than half of your hit points left.", [
    "Zu Beginn deines Zugs regenerierst du Trefferpunkte, wenn du noch mindestens einen und höchstens die Hälfte deiner Trefferpunkte hast.",
    "At the start of your turn, regain hit points if you have at least 1 but no more than half your maximum.",
  ]],

  // 2014 · Monk
  ["At 1st level, your practice of martial arts gives you mastery of combat styles that use unarmed strikes and monk weapons, which are shortswords and any simple melee weapons that don't have the two- handed or heavy property.", [
    "Nutze Geschicklichkeit für waffenlose Angriffe und Mönchswaffen. Als Bonusaktion kannst du waffenlos zuschlagen.",
    "Use Dexterity for unarmed strikes and monk weapons, and make an unarmed strike as a bonus action.",
  ]],
  ["Beginning at 1st level, while you are wearing no armor and not wielding a shield, your AC equals 10 + your Dexterity modifier + your Wisdom modifier.", [
    "Ohne Rüstung und Schild beträgt deine RK 10 + GE-Modifikator + WE-Modifikator.",
    "Without armor or a Shield, your AC is 10 + your Dexterity and Wisdom modifiers.",
  ]],
  ["Starting at 2nd level, your training allows you to harness the mystic energy of ki. Your access to this energy is represented by a number of ki points.", [
    "Setze Ki-Punkte für besondere Kampfmanöver ein.",
    "Spend ki points on special combat maneuvers.",
  ]],
  ["Starting at 2nd level, your speed increases by 10 feet while you are not wearing armor or wielding a shield. This bonus increases when you reach certain monk levels, as shown in the Monk table.", [
    "Ohne Rüstung und Schild steigt deine Bewegungsrate.",
    "Your Speed increases while you wear no armor and wield no Shield.",
  ]],
  ["Starting at 3rd level, you can use your reaction to deflect or catch the missile when you are hit by a ranged weapon attack.", [
    "Als Reaktion kannst du den Schaden eines Geschosses verringern und es gegebenenfalls fangen und zurückwerfen.",
    "Use your reaction to reduce a missile’s damage and potentially catch and throw it back.",
  ]],
  ["When you reach 3rd level, you commit yourself to a monastic tradition such as the Way of the Open Hand. Your tradition grants you features at 3rd level and again at 6th, 11th, and 17th level.", [
    "Wähle eine klösterliche Tradition für deine weitere Ausbildung.",
    "Choose a monastic tradition to guide your training.",
  ]],
  ["Starting when you choose this tradition at 3rd level, you can manipulate your enemy's ki when you harness your own.", [
    "Mit einem Schlaghagel kannst du Ziele umwerfen, wegstoßen oder an Reaktionen hindern.",
    "Use Flurry of Blows to knock targets Prone, push them away or prevent Reactions.",
  ]],
  ["Beginning at 4th level, you can use your reaction when you fall to reduce any falling damage you take by an amount equal to five times your monk level.", [
    "Als Reaktion kannst du deinen Fallschaden stark verringern.",
    "Use your Reaction to greatly reduce falling damage.",
  ]],
  ["Starting at 5th level, you can interfere with the flow of ki in an opponent's body. When you hit another creature with a melee weapon attack, you can spend 1 ki point to attempt a stunning strike.", [
    "Mit einem Treffer kannst du dein Ziel betäuben.",
    "You can stun a target when you hit it.",
  ]],
  ["Starting at 6th level, your unarmed strikes count as magical for the purpose of overcoming resistance and immunity to nonmagical attacks and damage.", [
    "Deine waffenlosen Angriffe gelten beim Überwinden von Resistenzen und Immunitäten als magisch.",
    "Your unarmed strikes count as magical for overcoming resistance and immunity.",
  ]],
  ["At 6th level, you gain the ability to heal yourself. As an action, you can regain hit points equal to three times your monk level. You must finish a long rest before you can use this feature again.", [
    "Als Aktion kannst du Trefferpunkte in Höhe deiner dreifachen Mönchsstufe zurückerhalten.",
    "Use your action to regain hit points equal to three times your monk level.",
  ]],
  ["At 7th level, your instinctive agility lets you dodge out of the way of certain area effects, such as a blue dragon's lightning breath or a fireball spell.", [
    "Bei Geschicklichkeitsrettungswürfen für halben Schaden erleidest du bei Erfolg keinen und bei Misserfolg nur halben Schaden.",
    "When a Dexterity save would halve damage, take no damage on a success and half on a failure.",
  ]],
  ["Starting at 7th level, you can use your action to end one effect on yourself that is causing you to be charmed or frightened.", [
    "Als Aktion kannst du einen Effekt beenden, der dich bezaubert oder verängstigt.",
    "Use your action to end one effect that charms or frightens you.",
  ]],
  ["At 10th level, your mastery of the ki flowing through you makes you immune to disease and poison.", [
    "Du bist immun gegen Krankheiten und Gift.",
    "You’re immune to disease and poison.",
  ]],
  ["Beginning at 11th level, you can enter a special meditation that surrounds you with an aura of peace.", [
    "Nach einer langen Rast schützt dich die Wirkung des Zaubers Heiligtum.",
    "After a long rest, you gain the protection of the Sanctuary spell.",
  ]],
  ["Starting at 13th level, you learn to touch the ki of other minds so that you understand all spoken languages. Moreover, any creature that can understand a language can understand what you say.", [
    "Du verstehst alle gesprochenen Sprachen. Kreaturen, die eine Sprache verstehen, können dich verstehen.",
    "You understand all spoken languages, and any creature that knows a language can understand you.",
  ]],
  ["Beginning at 14th level, your mastery of ki grants you proficiency in all saving throws. Additionally, whenever you make a saving throw and fail, you can spend 1 ki point to reroll it and take the second result.", [
    "Du bist in allen Rettungswürfen geübt und kannst misslungene Rettungswürfe mit Ki wiederholen.",
    "Gain proficiency in all saving throws and spend ki to reroll failed saves.",
  ]],
  ["At 15th level, your ki sustains you so that you suffer none of the frailty of old age, and you can't be aged magically. You can still die of old age, however. In addition, you no longer need food or water.", [
    "Du leidest nicht mehr unter den Gebrechen des Alters und brauchst weder Nahrung noch Wasser.",
    "You no longer suffer the frailty of old age or need food or water.",
  ]],
  ["At 17th level, you gain the ability to set up lethal vibrations in someone's body.", [
    "Ein Treffer kann im Ziel tödliche Schwingungen auslösen.",
    "A hit can set up lethal vibrations in your target.",
  ]],
  ["Beginning at 18th level, you can use your action to spend 4 ki points to become invisible for 1 minute. During that time, you also have resistance to all damage but force damage.", [
    "Gib Ki aus, um unsichtbar und gegen fast alle Schadensarten resistent zu werden.",
    "Spend ki to turn invisible and resist nearly all damage types.",
  ]],
  ["At 20th level, when you roll for initiative and have no ki points remaining, you regain 4 ki points.", [
    "Hast du beim Initiativewurf keine Ki-Punkte mehr, erhältst du vier zurück.",
    "If you have no ki points left when you roll initiative, regain four.",
  ]],

  // 2014 · Paladin
  ["The presence of strong evil registers on your senses like a noxious odor, and powerful good rings like heavenly music in your ears. As an action, you can open your awareness to detect such forces.", [
    "Spüre himmlische Wesen, Unholde, Untote sowie geweihte oder entweihte Orte in deiner Nähe auf.",
    "Sense nearby celestials, fiends, undead and consecrated or desecrated places.",
  ]],
  ["Your blessed touch can heal wounds. You have a pool of healing power that replenishes when you take a long rest. With that pool, you can restore a total number of hit points equal to your paladin level × 5.", [
    "Nutze deinen Heilvorrat, um durch Berührung Trefferpunkte wiederherzustellen.",
    "Draw on a pool of healing to restore Hit Points by touch.",
  ]],
  ["Starting at 2nd level, when you hit a creature with a melee weapon attack, you can expend one spell slot to deal radiant damage to the target, in addition to the weapon's damage.", [
    "Verbrauche bei einem Nahkampfwaffentreffer einen Zauberplatz, um zusätzlichen gleißenden Schaden zu verursachen.",
    "Spend a spell slot on a melee weapon hit to deal extra radiant damage.",
  ]],
  ["At 2nd level, you adopt a style of fighting as your specialty. Choose one of the following options. You can't take a Fighting Style option more than once, even if you later get to choose again.", [
    "Wähle einen Kampfstil als Spezialisierung.",
    "Choose a fighting style to specialize in.",
  ]],
  ["By 2nd level, you have learned to draw on divine magic through meditation and prayer to cast spells as a cleric does. ### Preparing and Casting Spells The Paladin table shows how many spell slots you have to cast your spells.", [
    "Dein Attribut zum Zauberwirken ist Charisma.",
    "Charisma is your spellcasting ability.",
  ]],
  ["By 3rd level, the divine magic flowing through you makes you immune to disease.", [
    "Du bist immun gegen Krankheiten.",
    "You’re immune to disease.",
  ]],
  ["When you reach 3rd level, you swear the oath that binds you as a paladin forever. Up to this time you have been in a preparatory stage, committed to the path but not yet sworn to it.", [
    "Lege den heiligen Schwur ab, der deinen Weg als Paladin bestimmt.",
    "Swear the sacred oath that guides your path as a paladin.",
  ]],
  ["When you take this oath at 3rd level, you gain the following two Channel Divinity options. **Sacred Weapon.** As an action, you can imbue one weapon that you are holding with positive energy, using your Channel Divinity.", [
    "Fokussiere göttliche Macht, um besondere Effekte auszulösen.",
    "Channel divine power to produce special effects.",
  ]],
  ["You gain oath spells at the paladin levels listed. ### Oath of Devotion Spells | Paladin Level | Spells | | --- | --- | | 3rd | protection from evil and good, sanctuary | | 5th | lesser restoration, zone of truth | | 9th | beacon of hope, d…", [
    "Die Zauber deines Schwurs hast du stets vorbereitet.",
    "Your oath spells are always prepared.",
  ]],
  ["Though the exact words and strictures of the Oath of Devotion vary, paladins of this oath share these tenets. *Honesty.* Don't lie or cheat. Let your word be your promise. *Courage.* Never fear to act, though caution is wise.", [
    "Dein Schwur verpflichtet dich zu Ehrlichkeit, Mut, Mitgefühl, Ehre und Pflichtbewusstsein.",
    "Your oath binds you to honesty, courage, compassion, honor and duty.",
  ]],
  ["Starting at 6th level, whenever you or a friendly creature within 10 feet of you must make a saving throw, the creature gains a bonus to the saving throw equal to your Charisma modifier (with a minimum bonus of +1).", [
    "Du und Verbündete in deiner Aura erhalten deinen Charismamodifikator als Bonus auf Rettungswürfe (mindestens +1).",
    "You and allies in your aura gain a bonus to saves equal to your Charisma modifier (minimum +1).",
  ]],
  ["Starting at 7th level, you and friendly creatures within 10 feet of you can't be charmed while you are conscious. At 18th level, the range of this aura increases to 30 feet.", [
    "Du und deine Verbündeten in der Aura seid immun gegen den Zustand Bezaubert.",
    "You and allies in your aura are immune to being Charmed.",
  ]],
  ["Starting at 10th level, you and friendly creatures within 10 feet of you can't be frightened while you are conscious. At 18th level, the range of this aura increases to 30 feet.", [
    "Du und deine Verbündeten in der Aura seid immun gegen den Zustand Verängstigt.",
    "You and allies in your aura are immune to being Frightened.",
  ]],
  ["By 11th level, you are so suffused with righteous might that all your melee weapon strikes carry divine power with them. Whenever you hit a creature with a melee weapon, the creature takes an extra 1d8 radiant damage.", [
    "Deine Nahkampfwaffentreffer verursachen zusätzlich 1W8 gleißenden Schaden.",
    "Your melee weapon hits deal an extra 1d8 radiant damage.",
  ]],
  ["Beginning at 14th level, you can use your action to end one spell on yourself or on one willing creature that you touch. You can use this feature a number of times equal to your Charisma modifier (a minimum of once).", [
    "Durch Berührung kannst du einen Zauber beenden, der auf dir oder einer willigen Kreatur liegt.",
    "End one spell on yourself or a willing creature you touch.",
  ]],
  ["Beginning at 15th level, you are always under the effects of a *protection from evil and good* spell.", [
    "Du stehst dauerhaft unter der Wirkung von Schutz vor Gut und Böse.",
    "You’re always under the effect of Protection from Evil and Good.",
  ]],
  ["At 20th level, as an action, you can emanate an aura of sunlight. For 1 minute, bright light shines from you in a 30-foot radius, and dim light shines 30 feet beyond that.", [
    "Eine strahlende Aura schützt dich im Kampf gegen Unholde und Untote.",
    "Surround yourself with a radiant aura to fight Fiends and Undead.",
  ]],

  // 2014 · Ranger
  ["Beginning at 1st level, you have significant experience studying, tracking, hunting, and even talking to a certain type of enemy.", [
    "Wähle einen Erzfeind. Du kannst seine Spuren besser verfolgen und dich leichter an Wissen über ihn erinnern.",
    "Choose a favored enemy. You’re better at tracking these foes and recalling information about them.",
  ]],
  ["You are particularly familiar with one type of natural environment and are adept at traveling and surviving in such regions. Choose one type of favored terrain: arctic, coast, desert, forest, grassland, mountain, or swamp.", [
    "Wähle ein bevorzugtes Gelände, das dir beim Reisen und Erkunden Vorteile verschafft.",
    "Choose a favored terrain that grants benefits while traveling and exploring.",
  ]],
  ["At 2nd level, you adopt a particular style of fighting as your specialty. Choose one of the following options. You can't take a Fighting Style option more than once, even if you later get to choose again.", [
    "Wähle einen Kampfstil als Spezialisierung.",
    "Choose a fighting style to specialize in.",
  ]],
  ["By the time you reach 2nd level, you have learned to use the magical essence of nature to cast spells, much as a druid does. See chapter 10 for the general rules of spellcasting and chapter 11 for the ranger spell list.", [
    "Dein Attribut zum Zauberwirken ist Weisheit.",
    "Wisdom is your spellcasting ability.",
  ]],
  ["Beginning at 3rd level, you can use your action and expend one ranger spell slot to focus your awareness on the region around you.", [
    "Verbrauche einen Zauberplatz, um bestimmte Kreaturenarten in der Umgebung zu spüren.",
    "Spend a spell slot to sense certain types of creatures nearby.",
  ]],
  ["At 3rd level, you choose an archetype that you strive to emulate: Hunter or Beast Master, both detailed at the end of the class description. Your choice grants you features at 3rd level and again at 7th, 11th, and 15th level.", [
    "Wähle einen Archetyp für deine weitere Ausbildung als Waldläufer.",
    "Choose a ranger archetype to guide your training.",
  ]],
  ["Wähle dauerhaft: Colossus Slayer, Horde Breaker, Giant Killer.", [
    "Wähle dauerhaft: Kolossschlächter, Hordenbrecher oder Riesentöter.",
    "Choose permanently: Colossus Slayer, Horde Breaker or Giant Killer.",
  ]],
  ["Wähle dauerhaft: Escape the Horde, Multiattack Defense, Steel Will.", [
    "Wähle dauerhaft: Der Horde entkommen, Verteidigung gegen Mehrfachangriffe oder Eiserner Wille.",
    "Choose permanently: Escape the Horde, Multiattack Defense or Steel Will.",
  ]],
  ["Starting at 8th level, moving through nonmagical difficult terrain costs you no extra movement.", [
    "Nichtmagisches schwieriges Gelände kostet dich keine zusätzliche Bewegung.",
    "Nonmagical difficult terrain costs you no extra movement.",
  ]],
  ["Starting at 10th level, you can spend 1 minute creating camouflage for yourself. You must have access to fresh mud, dirt, plants, soot, and other naturally occurring materials with which to create your camouflage.", [
    "Tarne dich eine Minute lang mit natürlichen Materialien, um dich besser zu verstecken.",
    "Spend a minute using natural materials to camouflage yourself and hide more effectively.",
  ]],
  ["Wähle dauerhaft: Volley, Whirlwind Attack.", [
    "Wähle dauerhaft: Geschosshagel oder Wirbelwindangriff.",
    "Choose permanently: Volley or Whirlwind Attack.",
  ]],
  ["Starting at 14th level, you can use the Hide action as a bonus action on your turn. Also, you can't be tracked by nonmagical means, unless you choose to leave a trail.", [
    "Du kannst dich als Bonusaktion verstecken. Ohne Magie lässt sich deine Spur nur verfolgen, wenn du sie absichtlich hinterlässt.",
    "Hide as a bonus action. You can’t be tracked without magic unless you choose to leave a trail.",
  ]],
  ["Wähle dauerhaft: Evasion, Stand Against the Tide, Uncanny Dodge.", [
    "Wähle dauerhaft: Entrinnen, Gegen den Strom oder Unglaubliches Ausweichen.",
    "Choose permanently: Evasion, Stand Against the Tide or Uncanny Dodge.",
  ]],
  ["At 18th level, you gain preternatural senses that help you fight creatures you can't see. When you attack a creature you can't see, your inability to see it doesn't impose disadvantage on your attack rolls against it.", [
    "Du kannst unsichtbare Gegner in deiner Nähe wahrnehmen und greifst ungesehene Ziele ohne den üblichen Nachteil an.",
    "Sense nearby invisible foes and attack unseen targets without the usual disadvantage.",
  ]],
  ["At 20th level, you become an unparalleled hunter of your enemies. Once on each of your turns, you can add your Wisdom modifier to the attack roll or the damage roll of an attack you make against one of your favored enemies.", [
    "Einmal pro Zug kannst du deinen Weisheitsmodifikator zum Angriffs- oder Schadenswurf gegen einen Erzfeind addieren.",
    "Once per turn, add your Wisdom modifier to an attack or damage roll against a favored enemy.",
  ]],

  // 2014 · Rogue
  ["At 1st level, choose two of your skill proficiencies, or one of your skill proficiencies and your proficiency with thieves' tools.", [
    "Verdopple deinen Übungsbonus für zwei geübte Fertigkeiten oder für eine davon und Diebeswerkzeug.",
    "Double your proficiency bonus for two proficient skills or for one such skill and thieves’ tools.",
  ]],
  ["Beginning at 1st level, you know how to strike subtly and exploit a foe's distraction. Once per turn, you can deal an extra 1d6 damage to one creature you hit with an attack if you have advantage on the attack roll.", [
    "Nutze eine günstige Gelegenheit, um zusätzlichen Schaden zu verursachen.",
    "Exploit an opening to deal extra damage.",
  ]],
  ["During your rogue training you learned thieves' cant, a secret mix of dialect, jargon, and code that allows you to hide messages in seemingly normal conversation. Only another creature that knows thieves' cant understands such messages.", [
    "Du beherrschst die Geheimsprache der Diebe.",
    "You know the secret language of thieves.",
  ]],
  ["Starting at 2nd level, your quick thinking and agility allow you to move and act quickly. You can take a bonus action on each of your turns in combat. This action can be used only to take the Dash, Disengage, or Hide action.", [
    "Du kannst Spurt, Rückzug oder Verstecken als Bonusaktion ausführen.",
    "Dash, Disengage or Hide as a Bonus Action.",
  ]],
  ["At 3rd level, you choose an archetype that you emulate in the exercise of your rogue abilities: Thief, Assassin, or Arcane Trickster, all detailed at the end of the class description.", [
    "Wähle einen Archetyp für deine weitere Ausbildung als Schurke.",
    "Choose a roguish archetype to guide your training.",
  ]],
  ["Starting at 3rd level, you can use the bonus action granted by your Cunning Action to make a Dexterity (Sleight of Hand) check, use your thieves' tools to disarm a trap or open a lock, or take the Use an Object action.", [
    "Als Bonusaktion kannst du stehlen, Schlösser öffnen oder Gegenstände benutzen.",
    "Use a Bonus Action to pick pockets, open locks or use objects.",
  ]],
  ["When you choose this archetype at 3rd level, you gain the ability to climb faster than normal; climbing no longer costs you extra movement.", [
    "Klettern kostet dich keine zusätzliche Bewegung und du kannst mit Anlauf weiter springen.",
    "Climbing costs no extra movement, and you can jump farther with a running start.",
  ]],
  ["Starting at 5th level, when an attacker that you can see hits you with an attack, you can use your reaction to halve the attack's damage against you.", [
    "Als Reaktion kannst du den Schaden eines Angriffs halbieren.",
    "Use your Reaction to halve the damage from an attack.",
  ]],
  ["Beginning at 7th level, you can nimbly dodge out of the way of certain area effects, such as a red dragon's fiery breath or an ice storm spell.", [
    "Bei Geschicklichkeitsrettungswürfen für halben Schaden erleidest du bei Erfolg keinen und bei Misserfolg nur halben Schaden.",
    "When a Dexterity save would halve damage, take no damage on a success and half on a failure.",
  ]],
  ["Starting at 9th level, you have advantage on a Dexterity (Stealth) check if you move no more than half your speed on the same turn.", [
    "Wenn du dich höchstens mit halber Bewegungsrate bewegst, hast du Vorteil auf Heimlichkeitswürfe.",
    "You have advantage on Stealth checks if you move no more than half your speed.",
  ]],
  ["By 11th level, you have refined your chosen skills until they approach perfection. Whenever you make an ability check that lets you add your proficiency bonus, you can treat a d20 roll of 9 or lower as a 10.", [
    "Bei Attributswürfen mit Übungsbonus zählt eine gewürfelte 9 oder weniger als 10.",
    "When you add your Proficiency Bonus to an ability check, treat a d20 roll of 9 or lower as a 10.",
  ]],
  ["By 13th level, you have learned enough about the workings of magic that you can improvise the use of items even when they are not intended for you. You ignore all class, race, and level requirements on the use of magic items.", [
    "Bei magischen Gegenständen kannst du Voraussetzungen für Klasse, Volk und Stufe ignorieren.",
    "Ignore class, race and level requirements when using magic items.",
  ]],
  ["Starting at 14th level, if you are able to hear, you are aware of the location of any hidden or invisible creature within 10 feet of you.", [
    "Solange du hören kannst, kennst du den Standort versteckter oder unsichtbarer Kreaturen im Umkreis von 3 m.",
    "While you can hear, you know the location of hidden or invisible creatures within 10 feet.",
  ]],
  ["By 15th level, you have acquired greater mental strength. You gain proficiency in Wisdom saving throws.", [
    "Du erhältst Übung in Weisheitsrettungswürfen.",
    "Gain proficiency in Wisdom saving throws.",
  ]],
  ["When you reach 17th level, you have become adept at laying ambushes and quickly escaping danger. You can take two turns during the first round of any combat.", [
    "In der ersten Kampfrunde kannst du zweimal zum Zug kommen.",
    "You can take two turns in the first round of combat.",
  ]],
  ["Beginning at 18th level, you are so evasive that attackers rarely gain the upper hand against you. No attack roll has advantage against you while you aren't incapacitated.", [
    "Solange du nicht kampfunfähig bist, haben Angriffe gegen dich keinen Vorteil.",
    "Attacks against you can’t have Advantage unless you’re Incapacitated.",
  ]],
  ["At 20th level, you have an uncanny knack for succeeding when you need to. If your attack misses a target within range, you can turn the miss into a hit. Alternatively, if you fail an ability check, you can treat the d20 roll as a 20.", [
    "Verwandle einen verfehlten Angriff in einen Treffer oder setze bei einem misslungenen Attributswurf den W20 auf 20.",
    "Turn a missed attack into a hit or treat the d20 on a failed ability check as a 20.",
  ]],

  // 2014 · Sorcerer
  ["Choose a sorcerous origin, which describes the source of your innate magical power: Draconic Bloodline or Wild Magic, both detailed at the end of the class description.", [
    "Wähle den Ursprung deiner angeborenen Magie.",
    "Choose the source of your innate magic.",
  ]],
  ["An event in your past, or in the life of a parent or ancestor, left an indelible mark on you, infusing you with arcane magic. This font of magic, whatever its origin, fuels your spells.", [
    "Dein Attribut zum Zauberwirken ist Charisma.",
    "Charisma is your spellcasting ability.",
  ]],
  ["As magic flows through your body, it causes physical traits of your dragon ancestors to emerge. At 1st level, your hit point maximum increases by 1 and increases by 1 again whenever you gain a level in this class.", [
    "Dein Trefferpunktemaximum steigt pro Zaubererstufe um 1. Ohne Rüstung beträgt deine RK 13 + GE-Modifikator.",
    "Gain 1 extra hit point per sorcerer level. Without armor, your AC is 13 + your Dexterity modifier.",
  ]],
  ["At 1st level, you choose one type of dragon as your ancestor. The damage type associated with each dragon is used by features you gain later.", [
    "Wähle einen Drachen als Vorfahren. Seine Schadensart bestimmt spätere Merkmale.",
    "Choose a dragon ancestor whose damage type shapes later features.",
  ]],
  ["At 2nd level, you tap into a deep wellspring of magic within yourself. This wellspring is represented by sorcery points, which allow you to create a variety of magical effects.", [
    "Du erhältst Zaubereipunkte und kannst sie in Zauberplätze umwandeln.",
    "Gain Sorcery Points and convert them into spell slots.",
  ]],
  ["At 3rd level, you gain the ability to twist your spells to suit your needs. You gain two of the following Metamagic options of your choice. You gain another one at 10th and 17th level.", [
    "Verändere die Wirkung deiner Zauber mit Metamagie.",
    "Use Metamagic to modify your spells.",
  ]],
  ["Starting at 6th level, when you cast a spell that deals damage of the type associated with your draconic ancestry, you can add your Charisma modifier to one damage roll of that spell.", [
    "Addiere deinen Charismamodifikator zu einem Schadenswurf der Schadensart deines Drachenvorfahren. Mit einem Zaubereipunkt erhältst du Resistenz dagegen.",
    "Add your Charisma modifier to one damage roll of your ancestor’s damage type. Spend a sorcery point to gain resistance to it.",
  ]],
  ["At 14th level, you gain the ability to sprout a pair of dragon wings from your back, gaining a flying speed equal to your current speed. You can create these wings as a bonus action on your turn.", [
    "Mit Drachenflügeln kannst du fliegen.",
    "Grow dragon wings to fly.",
  ]],
  ["Beginning at 18th level, you can channel the dread presence of your dragon ancestor, causing those around you to become awestruck or frightened.", [
    "Du kannst Kreaturen in deiner Umgebung bezaubern oder verängstigen.",
    "You can charm or frighten creatures around you.",
  ]],
  ["At 20th level, you regain 4 expended sorcery points whenever you finish a short rest.", [
    "Nach einer kurzen Rast erhältst du vier Zaubereipunkte zurück.",
    "Regain four sorcery points when you finish a short rest.",
  ]],

  // 2014 · Warlock
  ["At 1st level, you have struck a bargain with an otherworldly being of your choice: the Archfey, the Fiend, or the Great Old One, each of which is detailed at the end of the class description.", [
    "Schließe einen Pakt mit einem außerweltlichen Schutzherrn.",
    "Make a pact with an otherworldly patron.",
  ]],
  ["Your arcane research and the magic bestowed on you by your patron have given you facility with spells. ### Cantrips You know two cantrips of your choice from the warlock spell list.", [
    "Du hast wenige Zauberplätze, erhältst sie aber schon nach einer kurzen Rast zurück.",
    "You have few spell slots but regain them on a Short Rest.",
  ]],
  ["Starting at 1st level, when you reduce a hostile creature to 0 hit points, you gain temporary hit points equal to your Charisma modifier + your warlock level (minimum of 1).", [
    "Bringst du eine feindliche Kreatur auf 0 Trefferpunkte, erhältst du temporäre Trefferpunkte.",
    "When you reduce a hostile creature to 0 hit points, gain temporary hit points.",
  ]],
  ["The Fiend lets you choose from an expanded list of spells when you learn a warlock spell. The following spells are added to the warlock spell list for you.", [
    "Dein Schutzherr erweitert die Liste der Hexenmeisterzauber, die du erlernen kannst.",
    "Your patron expands the list of warlock spells you can learn.",
  ]],
  ["In your study of occult lore, you have unearthed eldritch invocations, fragments of forbidden knowledge that imbue you with an abiding magical ability. At 2nd level, you gain two eldritch invocations of your choice.", [
    "Deine Anrufungen verleihen dir dauerhafte magische Fähigkeiten.",
    "Your invocations grant lasting magical abilities.",
  ]],
  ["At 3rd level, your otherworldly patron bestows a gift upon you for your loyal service. You gain one of the following features of your choice. ### Pact of the Chain You learn the find familiar spell and can cast it as a ritual.", [
    "Wähle als Gabe deines Schutzherrn den Pakt der Kette, der Klinge oder des Buches.",
    "Choose a gift from your patron: Pact of the Chain, Blade or Tome.",
  ]],
  ["Starting at 6th level, you can call on your patron to alter fate in your favor. When you make an ability check or a saving throw, you can use this feature to add a d10 to your roll.", [
    "Addiere 1W10 zu einem Attributs- oder Rettungswurf.",
    "Add 1d10 to an ability check or saving throw.",
  ]],
  ["Starting at 10th level, you can choose one damage type when you finish a short or long rest. You gain resistance to that damage type until you choose a different one with this feature.", [
    "Wähle nach einer Rast eine Schadensart, gegen die du resistent bist.",
    "After a rest, choose a damage type to resist.",
  ]],
  ["At 11th level, your patron bestows upon you a magical secret called an arcanum. Choose one 6th- level spell from the warlock spell list as this arcanum. You can cast your arcanum spell once without expending a spell slot.", [
    "Wähle einen Hexenmeisterzauber des 6. Grades, den du einmal pro langer Rast ohne Zauberplatz wirken kannst. Später kommen höhere Grade hinzu.",
    "Choose a 6th-level warlock spell to cast once per long rest without a slot. Higher-level spells follow later.",
  ]],
  ["Starting at 14th level, when you hit a creature with an attack, you can use this feature to instantly transport the target through the lower planes. The creature disappears and hurtles through a nightmare landscape.", [
    "Schleudere ein getroffenes Ziel kurzzeitig durch die Hölle.",
    "Briefly send a target you hit hurtling through Hell.",
  ]],
  ["At 20th level, you can draw on your inner reserve of mystical power while entreating your patron to regain expended spell slots.", [
    "Bitte deinen Schutzherrn um die Rückkehr deiner verbrauchten Paktmagie-Zauberplätze.",
    "Entreat your patron to restore your expended Pact Magic spell slots.",
  ]],

  // 2014 · Wizard
  ["You have learned to regain some of your magical energy by studying your spellbook. Once per day when you finish a short rest, you can choose expended spell slots to recover.", [
    "Nach einer kurzen Rast kannst du einige Zauberplätze zurückerhalten.",
    "Recover some spell slots on a Short Rest.",
  ]],
  ["As a student of arcane magic, you have a spellbook containing spells that show the first glimmerings of your true power. ### Cantrips At 1st level, you know three cantrips of your choice from the wizard spell list.", [
    "Du wirkst Zauber aus deinem Zauberbuch mit Intelligenz.",
    "Use Intelligence to cast spells from your spellbook.",
  ]],
  ["When you reach 2nd level, you choose an arcane tradition, shaping your practice of magic through one of eight schools: Abjuration, Conjuration, Divination, Enchantment, Evocation, Illusion, Necromancy, or Transmutation, all detailed at the…", [
    "Wähle eine arkane Tradition, die deine Zauberkunst prägt.",
    "Choose an arcane tradition to shape your practice of magic.",
  ]],
  ["Beginning when you select this school at 2nd level, the gold and time you must spend to copy an evocation spell into your spellbook is halved.", [
    "Hervorrufungszauber in dein Zauberbuch zu übertragen kostet dich halb so viel Zeit und Gold.",
    "Copy Evocation spells into your spellbook for half the usual time and gold.",
  ]],
  ["Beginning at 2nd level, you can create pockets of relative safety within the effects of your evocation spells.", [
    "Spare Verbündete im Wirkungsbereich deiner Hervorrufungszauber aus.",
    "Protect allies within the area of your Evocation spells.",
  ]],
  ["Starting at 6th level, your damaging cantrips affect even creatures that avoid the brunt of the effect.", [
    "Bei einem erfolgreichen Rettungswurf gegen deinen Zaubertrick erleidet das Ziel trotzdem den halben Schaden.",
    "A target that saves against your damaging cantrip still takes half damage.",
  ]],
  ["Beginning at 10th level, you can add your Intelligence modifier to one damage roll of any wizard evocation spell you cast.", [
    "Addiere deinen Intelligenzmodifikator zu einem Schadenswurf eines Hervorrufungszaubers.",
    "Add your Intelligence modifier to one damage roll of an Evocation spell.",
  ]],
  ["Starting at 14th level, you can increase the power of your simpler spells. When you cast a wizard spell of 1st through 5th level that deals damage, you can deal maximum damage with that spell.", [
    "Verursache maximalen Zauberschaden. Bei wiederholter Anwendung erleidest du selbst Schaden.",
    "Deal maximum spell damage. Repeated use damages you.",
  ]],
  ["At 18th level, you have achieved such mastery over certain spells that you can cast them at will. Choose a 1st-level wizard spell and a 2nd-level wizard spell that are in your spellbook.", [
    "Wirke je einen Zauber des 1. und 2. Grades ohne Zauberplatz.",
    "Cast one 1st-level and one 2nd-level spell without spell slots.",
  ]],
  ["When you reach 20th level, you gain mastery over two powerful spells and can cast them with little effort. Choose two 3rd-level wizard spells in your spellbook as your signature spells.", [
    "Wirke zwei Zauber des 3. Grades je einmal ohne Zauberplatz.",
    "Cast each of two 3rd-level spells once without a spell slot.",
  ]],

  // 2014 · Conditions
  ["1: Disadvantage auf Ability Checks · 2: Speed halbiert · 3: Disadvantage auf Angriffe und Saves · 4: HP-Maximum halbiert · 5: Speed 0 · 6: Tod.", [
    "1: Nachteil bei Attributswürfen · 2: halbe Bewegungsrate · 3: Nachteil bei Angriffen und Rettungswürfen · 4: halbes Trefferpunktemaximum · 5: Bewegungsrate 0 · 6: Tod.",
    "1: Disadvantage on ability checks · 2: Half speed · 3: Disadvantage on attacks and saves · 4: Hit point maximum halved · 5: Speed 0 · 6: Death.",
  ]],
  ["Disadvantage auf Checks und Angriffe, solange die Quelle sichtbar ist; nicht freiwillig näher heran.", [
    "Ist die Quelle deiner Angst in Sicht, hast du Nachteil bei Attributswürfen und Angriffen. Du kannst dich ihr nicht freiwillig nähern.",
    "You have Disadvantage on ability checks and attacks while the source of your fear is in sight. You can’t willingly move closer to it.",
  ]],
  ["Speed 0; endet, wenn der Greifer Incapacitated ist oder weggestoßen wird.", [
    "Deine Bewegungsrate ist 0. Der Griff endet, wenn die andere Kreatur kampfunfähig ist oder du außer Reichweite gerätst.",
    "Your speed is 0. The grapple ends if the grappler is incapacitated or you’re moved out of reach.",
  ]],
  ["Keine Actions und keine Reactions.", [
    "Du kannst keine Aktionen oder Reaktionen ausführen.",
    "You can’t take actions or reactions.",
  ]],
  ["Unsichtbar: eigene Angriffe mit Advantage, Angriffe gegen dich mit Disadvantage.", [
    "Du bist unsichtbar. Du hast Vorteil bei Angriffen, Angriffe gegen dich haben Nachteil.",
    "You’re invisible. You have advantage on attacks, and attacks against you have disadvantage.",
  ]],
  ["Incapacitated, kann sich nicht bewegen oder sprechen; Str/Dex Saves scheitern; Treffer aus 5 ft sind Critical Hits.", [
    "Du bist kampfunfähig und kannst dich weder bewegen noch sprechen. Rettungswürfe auf Stärke und Geschicklichkeit scheitern. Treffer aus höchstens 1,5 m sind kritisch.",
    "You’re incapacitated and can’t move or speak. You fail Strength and Dexterity saves. Hits from within 5 feet are critical.",
  ]],
  ["Versteinert: Incapacitated, Resistance gegen allen Schaden, immun gegen Gift und Krankheit.", [
    "Du bist kampfunfähig, gegen alle Schadensarten resistent und gegen Gift und Krankheiten immun.",
    "You’re incapacitated, resistant to all damage and immune to poison and disease.",
  ]],
  ["Incapacitated, kann sich nicht bewegen; Str/Dex Saves scheitern; Angriffe gegen dich mit Advantage.", [
    "Du bist kampfunfähig und kannst dich nicht bewegen. Rettungswürfe auf Stärke und Geschicklichkeit scheitern. Angriffe gegen dich haben Vorteil.",
    "You’re incapacitated and can’t move. You fail Strength and Dexterity saves. Attacks against you have advantage.",
  ]],

  // 2014 · Feats
  ["You've developed the skills necessary to hold your own in close-quarters grappling. You gain the following benefits:", [
    "Du hast Vorteil bei Angriffen auf Kreaturen, die du gepackt hast. Du kannst versuchen, sie festzuhalten, wodurch ihr beide festgesetzt seid.",
    "You have advantage on attacks against creatures you grapple. You can try to pin one, restraining both of you.",
  ]],

  // 2014 · Metamagic
  ["Bis zu CHA-Mod. andere Kreaturen (mind. 1) bestehen den Save automatisch.", [
    "Dein Charismamodifikator bestimmt, wie viele andere Kreaturen du schützen kannst (mindestens eine). Sie bestehen den Rettungswurf automatisch.",
    "Choose up to your Charisma modifier in other creatures (minimum one). They automatically succeed on the save.",
  ]],
  ["Dauer ab 1 Minute verdoppeln (max. 24 Stunden).", [
    "Verdopple eine Wirkungsdauer von mindestens einer Minute auf höchstens 24 Stunden.",
    "Double a duration of at least 1 minute, up to 24 hours.",
  ]],
  ["Ein Ziel hat Nachteil beim ersten Save gegen den Zauber.", [
    "Ein Ziel hat Nachteil beim ersten Rettungswurf gegen den Zauber.",
    "One target has disadvantage on its first saving throw against the spell.",
  ]],
  ["Wirkzeit von einer Aktion auf eine Bonusaktion verkürzen. Im selben Zug sonst nur Cantrips mit Wirkzeit einer Aktion.", [
    "Verkürze die Wirkzeit von einer Aktion auf eine Bonusaktion. Im selben Zug sind sonst nur Zaubertricks mit einer Aktion Wirkzeit erlaubt.",
    "Change the casting time from an action to a bonus action. Other spells on that turn must be cantrips with a casting time of one action.",
  ]],
  ["Ohne verbale und somatische Komponenten.", [
    "Wirke den Zauber ohne verbale oder gestische Komponenten.",
    "Cast the spell without verbal or somatic components.",
  ]],
  ["Nur für Zauber auf genau eine Kreatur, nicht Self, ohne Mehrzieloption auf diesem Grad. Zweite Kreatur in Reichweite. Kosten: Zaubergrad, mindestens 1.", [
    "Kann der Zauber auf diesem Grad nur eine Kreatur als Ziel haben und ist die Reichweite nicht Selbst, wähle eine zweite Kreatur in Reichweite. Kosten: Zaubergrad, mindestens 1 Punkt.",
    "If the spell can target only one creature at this level and doesn’t have a range of Self, choose a second creature in range. Cost: the spell’s level, minimum 1 point.",
  ]],

  // 2014 · Sheet hints and prerequisites
  ["1: Disadv. auf Checks · 2: Speed halb · 3: Disadv. auf Angriffe/Saves · 4: HP-Max halb · 5: Speed 0", [
    "1: Nachteil bei Attributswürfen · 2: halbe Bewegungsrate · 3: Nachteil bei Angriffen und Rettungswürfen · 4: halbes Trefferpunktemaximum · 5: Bewegungsrate 0",
    "1: Disadvantage on ability checks · 2: Half speed · 3: Disadvantage on attacks and saves · 4: Hit point maximum halved · 5: Speed 0",
  ]],
  ["Strength 13 or higher", [
    "Stärke mindestens 13",
    "Strength 13+",
  ]],
]);

/** For built-in rule summaries only. Unknown strings pass through unchanged. */
export function summaryText(value: string, _edition?: Ruleset): string {
  const pair = summaries.get(value);
  return pair ? tr(...pair) : value;
}
