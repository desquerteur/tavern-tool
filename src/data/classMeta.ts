import { tr } from "../i18n/locale";

// Presentation data for classes, species and backgrounds (colors from style.md, own short texts).
export interface ClassMeta { color: string; icon: string; blurb: string }

// Resolve blurbs on access so changing the language preserves the active builder draft.
function describe(icon: string, de: string, en: string) {
  return { icon, get blurb() { return tr(de, en); } };
}

function describeClass(color: string, icon: string, de: string, en: string): ClassMeta {
  return { color, icon, get blurb() { return tr(de, en); } };
}

export const CLASS_META: Record<string, ClassMeta> = {
  Barbarian: describeClass("#b5452f", "🪓", "Wilder Krieger, der in Kampfrausch verfallen und viel einstecken kann.",
    "A fierce warrior who can enter a Rage and take a beating."),
  Bard: describeClass("#ab5aa8", "🎻", "Inspirierende Magie aus Musik und Worten – Unterstützer und Allrounder.",
    "A versatile ally who weaves inspiring magic through music and words."),
  Cleric: describeClass("#8e9aa5", "✨", "Göttliche Magie: heilt Verbündete, schützt sie und straft Feinde.",
    "Uses divine magic to heal allies, protect them, and punish enemies."),
  Druid: describeClass("#6b8f3a", "🌿", "Hüter der Natur, der Urkräfte beschwört und Tiergestalt annimmt.",
    "A guardian of nature who calls on primal forces and takes on animal forms."),
  Fighter: describeClass("#7a5a3c", "⚔️", "Meister der Waffen und Rüstungen, vielseitig und robust.",
    "A versatile, resilient master of weapons and armor."),
  Monk: describeClass("#4f8fb8", "👊", "Schnelle Kampfkunst ohne Rüstung, angetrieben von innerer Energie.",
    "An agile martial artist who draws on inner energy and fights without armor."),
  Paladin: describeClass("#c9a43a", "🛡️", "Heiliger Streiter mit schwerer Rüstung, Eid und heilender Hand.",
    "A holy warrior with heavy armor, a sacred oath, and a healing touch."),
  Ranger: describeClass("#3f7a52", "🏹", "Jäger und Fährtenleser der Wildnis, mit Fernkampf und Naturmagie.",
    "A wilderness hunter and tracker skilled in ranged combat and nature magic."),
  Rogue: describeClass("#555a64", "🗡️", "Geschickter Schurke mit hinterhältigem Angriff und vielen Fertigkeiten.",
    "A nimble expert with Sneak Attack and a wide range of skills."),
  Sorcerer: describeClass("#c2414c", "🔥", "Angeborene Magie im Blut, die Zauber formen und verstärken kann.",
    "Shapes and empowers spells through innate magic."),
  Warlock: describeClass("#7a4fb0", "👁️", "Ein Pakt mit einem mächtigen Wesen gewährt Magie und schauerliche Anrufungen.",
    "Gains magic and Eldritch Invocations through a pact with a powerful being."),
  Wizard: describeClass("#3a62b5", "🔮", "Gelehrter Magier mit Zauberbuch und der größten Auswahl an Zaubern.",
    "A scholar with a spellbook and the widest selection of spells."),
};

export const classMeta = (name?: string): ClassMeta =>
  CLASS_META[name ?? ""] ?? { color: "#555a64", icon: "🎲", blurb: "" };

export const SPECIES_META: Record<string, { icon: string; blurb: string }> = {
  Dragonborn: describe("🐉", "Drachenblütig, mit Odemwaffe und Schadensresistenz.",
    "Draconic heritage grants a breath weapon and damage resistance."),
  Dwarf: describe("⛏️", "Zäh und standhaft, widerstandsfähig gegen Gift.",
    "Tough, steadfast, and resistant to poison."),
  Elf: describe("🍃", "Anmutig und langlebig, mit Feenblut und Trance statt Schlaf.",
    "Graceful and long-lived, with Fey Ancestry and Trance instead of sleep."),
  Gnome: describe("⚙️", "Klein, klug und magisch begabt.",
    "Small, clever, and gifted with magic."),
  Goliath: describe("🏔️", "Riesenblut: groß, stark und schnell (35 Fuß).",
    "Giant ancestry makes you tall, strong, and fast (35 ft)."),
  Halfling: describe("🍀", "Klein, mutig und mit sprichwörtlichem Glück.",
    "Small, brave, and famously lucky."),
  Human: describe("🧑", "Vielseitig: zusätzliche Sprache (2014) oder zusätzliche Fertigkeit und heldische Inspiration (2024).",
    "Versatile: an extra language (2014) or an extra skill and Heroic Inspiration (2024)."),
  Orc: describe("💪", "Ausdauernd und kraftvoll, steht nach schweren Treffern wieder auf.",
    "Strong and resilient, able to stay on your feet after a devastating hit."),
  Tiefling: describe("😈", "Infernalisches Erbe mit angeborener Magie.",
    "Infernal heritage with innate magic."),
};

export const BACKGROUND_META: Record<string, { icon: string; blurb: string }> = {
  Acolyte: describe("🕯️", "Diente in einem Tempel und kennt Riten und Glauben.",
    "Served in a temple and knows its rites and beliefs."),
  Criminal: describe("🎭", "Lebte von Diebstahl und Schmuggel im Schatten der Städte.",
    "Made a living stealing and smuggling in the shadows of the city."),
  Sage: describe("📜", "Verbrachte Jahre mit Büchern und Studien.",
    "Spent years poring over books and studying."),
  Soldier: describe("🎖️", "Ausgebildet für den Krieg, diszipliniert und kampferprobt.",
    "Trained for war, disciplined, and battle-tested."),
};
