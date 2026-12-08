// Presentation data for classes, species and backgrounds (colors from style.md, own short texts).
export interface ClassMeta { color: string; icon: string; blurb: string }

export const CLASS_META: Record<string, ClassMeta> = {
  Barbarian: { color: "#b5452f", icon: "🪓", blurb: "Wilder Krieger, der im Kampf in Rage verfällt und viel einsteckt." },
  Bard: { color: "#ab5aa8", icon: "🎻", blurb: "Inspirierende Magie aus Musik und Worten – Unterstützer und Allrounder." },
  Cleric: { color: "#8e9aa5", icon: "✨", blurb: "Göttliche Magie: heilt Verbündete, schützt sie und straft Feinde." },
  Druid: { color: "#6b8f3a", icon: "🌿", blurb: "Hüter der Natur, der Urkräfte beschwört und Tiergestalt annimmt." },
  Fighter: { color: "#7a5a3c", icon: "⚔️", blurb: "Meister der Waffen und Rüstungen, vielseitig und robust." },
  Monk: { color: "#4f8fb8", icon: "👊", blurb: "Schnelle Kampfkunst ohne Rüstung, angetrieben von innerer Energie." },
  Paladin: { color: "#c9a43a", icon: "🛡️", blurb: "Heiliger Streiter mit schwerer Rüstung, Eid und heilender Hand." },
  Ranger: { color: "#3f7a52", icon: "🏹", blurb: "Jäger und Fährtenleser der Wildnis, mit Fernkampf und Naturmagie." },
  Rogue: { color: "#555a64", icon: "🗡️", blurb: "Geschickter Schurke mit Sneak Attack und vielen Fertigkeiten." },
  Sorcerer: { color: "#c2414c", icon: "🔥", blurb: "Angeborene Magie im Blut, die Zauber formen und verstärken kann." },
  Warlock: { color: "#7a4fb0", icon: "👁️", blurb: "Magie aus einem Pakt mit einem mächtigen Wesen, Eldritch Invocations." },
  Wizard: { color: "#3a62b5", icon: "🔮", blurb: "Gelehrter Magier mit Spellbook und der größten Auswahl an Zaubern." },
};

export const classMeta = (name?: string): ClassMeta =>
  CLASS_META[name ?? ""] ?? { color: "#555a64", icon: "🎲", blurb: "" };

export const SPECIES_META: Record<string, { icon: string; blurb: string }> = {
  Dragonborn: { icon: "🐉", blurb: "Drachenblütig, mit Breath Weapon und Schadensresistenz." },
  Dwarf: { icon: "⛏️", blurb: "Zäh und standhaft, widerstandsfähig gegen Gift." },
  Elf: { icon: "🍃", blurb: "Anmutig und langlebig, mit Fey Ancestry und Trance statt Schlaf." },
  Gnome: { icon: "⚙️", blurb: "Klein, klug und magisch begabt." },
  Goliath: { icon: "🏔️", blurb: "Riesenblut: groß, stark und schnell (35 ft)." },
  Halfling: { icon: "🍀", blurb: "Klein, mutig und mit sprichwörtlichem Glück." },
  Human: { icon: "🧑", blurb: "Vielseitig: zusätzlicher Skill und Heroic Inspiration." },
  Orc: { icon: "💪", blurb: "Ausdauernd und kraftvoll, steht nach schweren Treffern wieder auf." },
  Tiefling: { icon: "😈", blurb: "Infernales Erbe mit angeborener Magie." },
};

export const BACKGROUND_META: Record<string, { icon: string; blurb: string }> = {
  Acolyte: { icon: "🕯️", blurb: "Diente in einem Tempel und kennt Riten und Glauben." },
  Criminal: { icon: "🎭", blurb: "Lebte von Diebstahl und Schmuggel im Schatten der Städte." },
  Sage: { icon: "📜", blurb: "Verbrachte Jahre mit Büchern und Studien." },
  Soldier: { icon: "🎖️", blurb: "Ausgebildet für den Krieg, diszipliniert und kampferprobt." },
};
