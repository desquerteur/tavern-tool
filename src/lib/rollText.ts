import { WEAPONS } from "../pages/sheetData";
import { tr } from "../i18n/locale";
import { spellName } from "../i18n/reference";
import { term } from "../i18n/terms";
import type { Ruleset } from "../rules/types";
import type { RollMode } from "./dice";
import { ABILITY_DE, SKILL_DE } from "./labels";
import type { RollKind } from "./rollEvents";

export function rollModeText(mode: Exclude<RollMode, "normal">, short = false) {
  if (short) return mode === "adv" ? tr("VOR", "ADV") : tr("NACH", "DIS");
  return mode === "adv" ? tr("Vorteil", "Advantage") : tr("Nachteil", "Disadvantage");
}

const skills = new Map(Object.entries(SKILL_DE).map(([en, de]) => [de, en]));
const abilities = new Map(Object.entries(ABILITY_DE).map(([en, de]) => [de, en.toUpperCase()]));

function spellLabel(name: string, edition: Ruleset) {
  const feat = " (Magic Initiate)";
  return name.endsWith(feat)
    ? spellName(name.slice(0, -feat.length), edition) + " (" + term("Magic Initiate", edition) + ")"
    : spellName(name, edition);
}

function attackSource(name: string, edition: Ruleset) {
  const parts = /^(.+?)( \+\d+)?( \(zweihändig\))?(?: · (Kritisch|Graze|Cleave))?$/.exec(name);
  if (!parts) return name;
  const [, base, bonus, hands, extra] = parts;
  // An unrelated rule term (e.g. "Fire") may be a custom weapon name.
  const known = Object.hasOwn(WEAPONS, base.toLowerCase()) || ["Unarmed Strike", "Divine Strike", "Primal Strike"].includes(base);
  return (known ? term(base, edition) : base) + (bonus ?? "") + (hands ? tr(" (zweihändig)", " (two-handed)") : "")
    + (extra ? " · " + (extra === "Kritisch" ? tr("Kritisch", "Critical") : term(extra, edition)) : "");
}

/**
 * Read the stable label formats emitted by labels.ts, the builder, tray and sheet.
 * Never rewrite stored rolls, player names, expressions or arbitrary journal text.
 */
export function rollLabelText(label: string, edition: Ruleset = "5e-2024", kind?: RollKind): string {
  const rule = (name: string) => term(name, edition);
  // Initiative may be followed by a combatant's own name, including punctuation.
  if (kind === "initiative" || label.startsWith("Initiative ")) return label;
  if (kind === "other") return featureLabel(label, rule);
  if (label === "Verdeckter Wurf") return tr(label, "Hidden roll");
  const tray = /^Wurf ([+-]?(?:\d*d\d+(?:k[hl]\d+)?|\d+)(?:[+-](?:\d*d\d+(?:k[hl]\d+)?|\d+))*)(?: (adv|dis))?$/.exec(label);
  if (tray) return tr("Wurf ", "Roll ") + tray[1] + (tray[2] ? " " + rollModeText(tray[2] === "adv" ? "adv" : "dis") : "");

  const ability = /^Attributswurf (\d+) \(4d6, niedrigster fällt weg\)$/.exec(label);
  if (ability) return tr(label, "Ability roll " + ability[1] + " (4d6, drop lowest)");
  const gold = /^Startgold \((\d+d\d+ × \d+) GP\)$/.exec(label);
  if (gold) return tr("Startgold (" + gold[1] + " GM)", "Starting gold (" + gold[1] + " GP)");
  const hp = /^Hit Points Level (\d+) \((d\d+)\)$/.exec(label);
  if (hp) return tr("Trefferpunkte Stufe " + hp[1] + " (" + hp[2] + ")", "Level " + hp[1] + " hit points (" + hp[2] + ")");
  const level = /^Stufenaufstieg (\d+) – Trefferpunkte \((d\d+)\)(?: · (.+))?$/.exec(label);
  if (level) return tr("Stufenaufstieg ", "Level up ") + level[1] + " – " + rule("Hit Points")
    + " (" + level[2] + ")" + (level[3] ? " · " + rule(level[3]) : "");
  const die = /^Trefferwürfel \((d\d+)\)$/.exec(label);
  if (die) return tr(label, "Hit die (" + die[1] + ")");

  if ((!kind || kind === "skill") && edition === "5e-2014" && label === "Stonecunning · History") {
    return rule("Stonecunning") + " · " + rule("History");
  }
  const skill = skills.get(label);
  if (skill && (!kind || kind === "skill")) return rule(skill);
  if (kind === "skill" && Object.hasOwn(SKILL_DE, label)) return rule(label);
  const check = /^(Indomitable · )?(Rettungswurf|Attributswurf) (\S+)$/.exec(label);
  if (check && abilities.has(check[3])) {
    const stat = rule(abilities.get(check[3])!);
    return (check[1] ? rule("Indomitable") + " · " : "")
      + tr(check[2] + " " + stat, stat + (check[2] === "Rettungswurf" ? " saving throw" : " ability check"));
  }
  if (label === "Todesrettungswurf") return tr(label, "Death saving throw");
  if (label === "Zauberangriff") return tr(label, "Spell attack");
  const attack = /^(.+) – (Angriff|Zauberangriff|Schaden)(?: \((.+)\))?(?: · (Kritisch|Kritischer Treffer!))?$/.exec(label);
  if (attack) {
    const [, source, action, types, critical] = attack;
    const spell = kind === "spell" || action === "Zauberangriff" || (!kind && action === "Schaden" && !types);
    const name = spell ? spellLabel(source, edition) : attackSource(source, edition);
    const title = action === "Angriff" ? tr("Angriff", "Attack")
      : action === "Zauberangriff" ? tr("Zauberangriff", "Spell attack") : tr("Schaden", "Damage");
    const damage = types ? " (" + types.split(" + ").map(rule).join(" + ") + ")" : "";
    const suffix = critical === "Kritisch" ? tr(" · Kritisch", " · Critical")
      : critical ? tr(" · Kritischer Treffer!", " · Critical hit!") : "";
    return name + " – " + title + damage + suffix;
  }

  const concentration = /^Konzentration (gehalten|verloren) · SG (\d+) · (.+)$/.exec(label);
  if (concentration) return tr("Konzentration " + concentration[1] + " · SG ",
    concentration[1] === "gehalten" ? "Concentration maintained · DC " : "Concentration lost · DC ")
    + concentration[2] + " · " + spellName(concentration[3], edition);
  const rage = /^Relentless Rage · SG (\d+) · (\d+) HP$/.exec(label);
  if (rage) return rule("Relentless Rage") + tr(" · SG ", " · DC ") + rage[1] + " · " + rage[2] + tr(" TP", " HP");
  const recall = /^Boon of Spell Recall · (.+)$/.exec(label);
  if (recall) return rule("Boon of Spell Recall") + " · " + spellName(recall[1], edition);
  return featureLabel(label, rule);
}

function featureLabel(label: string, rule: (name: string) => string) {
  if (label === "Cutting Words · abziehen") return rule("Cutting Words") + tr(" · abziehen", " · subtract");
  if (label === "Peerless Skill · addieren") return rule("Peerless Skill") + tr(" · addieren", " · add");
  if (label === "Colossus Slayer (Critical Hit)") return rule("Colossus Slayer") + tr(" (Kritischer Treffer)", " (Critical Hit)");
  if (["Second Wind", "Tactical Mind", "Tireless", "Wholeness of Body", "Uncanny Metabolism", "Colossus Slayer"].includes(label)) return rule(label);
  const breath = /^Breath Weapon · (Acid|Lightning|Fire|Poison|Cold)$/.exec(label);
  if (breath) return rule("Breath Weapon") + " · " + rule(breath[1]);
  const effect = /^(Divine Spark|Sear Undead|Stone’s Endurance|Fire’s Burn|Frost’s Chill|Storm’s Thunder)( · Kritischer Treffer)? · (Fire|Cold|Thunder|Radiant|Necrotic|Heilung|Schadensreduktion)$/.exec(label);
  if (effect) {
    const what = effect[3] === "Heilung" ? tr("Heilung", "Healing")
      : effect[3] === "Schadensreduktion" ? tr("Schadensreduktion", "Damage reduction") : rule(effect[3]);
    return rule(effect[1]) + (effect[2] ? tr(" · Kritischer Treffer", " · Critical hit") : "") + " · " + what;
  }
  return label;
}
