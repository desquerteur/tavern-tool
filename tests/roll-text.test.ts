import assert from "node:assert/strict";
import test from "node:test";
import { localeStore } from "../src/i18n/locale";
import { DiceInputError, roll } from "../src/lib/dice";
import { rollLabel, SKILL_DE } from "../src/lib/labels";
import { rollLabelText, rollModeText } from "../src/lib/rollText";

test("the same locked builder and advancement labels render in both languages", () => {
  const cases = [
    ["Startgold (4d4 × 10 GP)", "Startgold (4d4 × 10 GM)", "Starting gold (4d4 × 10 GP)"],
    ["Attributswurf 2 (4d6, niedrigster fällt weg)", "Attributswurf 2 (4d6, niedrigster fällt weg)", "Ability roll 2 (4d6, drop lowest)"],
    ["Hit Points Level 3 (d6)", "Trefferpunkte Stufe 3 (d6)", "Level 3 hit points (d6)"],
    ["Stufenaufstieg 5 – Trefferpunkte (d10) · Fighter", "Stufenaufstieg 5 – Trefferpunkte (d10) · Kämpfer", "Level up 5 – Hit Points (d10) · Fighter"],
  ];
  for (const [stored, de, en] of cases) {
    localeStore.choose("en");
    assert.equal(rollLabelText(stored), en);
    localeStore.choose("de");
    assert.equal(rollLabelText(stored), de);
  }
});

test("skill, save and check labels are stable inputs, not translated writes", () => {
  for (const [en, de] of Object.entries(SKILL_DE)) {
    localeStore.choose("en");
    assert.equal(rollLabel.skill(en), de);
    assert.equal(rollLabelText(de, undefined, "skill"), en);
    localeStore.choose("de");
    assert.equal(rollLabelText(de, undefined, "skill"), de);
  }
  localeStore.choose("en");
  assert.equal(rollLabel.save("dex"), "Rettungswurf GES");
  assert.equal(rollLabelText(rollLabel.save("dex")), "DEX saving throw");
  assert.equal(rollLabelText(rollLabel.check("str")), "STR ability check");
  assert.equal(rollLabelText("Indomitable · Rettungswurf WEI"), "Indomitable · WIS saving throw");
  assert.equal(rollLabelText(rollLabel.deathSave()), "Death saving throw");
});

test("weapon and spell labels use the viewer’s locale and the campaign edition", () => {
  const weapon = rollLabel.damage("Longsword +1 (zweihändig)", "Slashing + Fire") + " · Kritisch";
  const spell = rollLabel.spellAttack("Eldritch Blast (Magic Initiate)") + " · Kritischer Treffer!";
  localeStore.choose("de");
  assert.equal(rollLabelText(weapon), "Langschwert +1 (zweihändig) – Schaden (Hieb + Feuer) · Kritisch");
  assert.equal(rollLabelText(spell, "5e-2014", "spell"), "Unheimlicher Strahl (Eingeweihter der Magie) – Zauberangriff · Kritischer Treffer!");
  assert.equal(rollLabelText(spell, "5e-2024", "spell"), "Schauriger Strahl (Eingeweihter der Magie) – Zauberangriff · Kritischer Treffer!");
  assert.equal(rollLabelText("Konzentration gehalten · SG 10 · Fly", "5e-2014", "save"), "Konzentration gehalten · SG 10 · Fliegen");
  localeStore.choose("en");
  assert.equal(rollLabelText(weapon), "Longsword +1 (two-handed) – Damage (Slashing + Fire) · Critical");
  assert.equal(rollLabelText(spell, "5e-2024", "spell"), "Eldritch Blast (Magic Initiate) – Spell attack · Critical hit!");
  assert.equal(rollLabelText("Konzentration verloren · SG 10 · Fly"), "Concentration lost · DC 10 · Fly");
});

test("arbitrary labels, custom weapon names and combatant names stay intact", () => {
  for (const lang of ["en", "de"] as const) {
    localeStore.choose(lang);
    for (const name of ["My Wahrnehmung", "Wahrnehmung", "Mein Test – Angriff", "Initiative Anna · Kritisch", "Startgold (hausgemacht)", "constructor", "Fire"]) {
      assert.equal(rollLabelText(name, undefined, "other"), name);
    }
    const combatant = "Initiative Nyx – Angriff · Kritischer Treffer!";
    assert.equal(rollLabelText(combatant, undefined, "initiative"), combatant);
    assert.equal(rollLabelText(rollLabel.attack("Fire")), lang === "en" ? "Fire – Attack" : "Fire – Angriff");
  }
});

test("tray diagnostics switch languages without rolling again or changing notation", () => {
  localeStore.choose("de");
  const result = roll("W20 + 4 Vorteil");
  const before = structuredClone(result);
  assert.equal(rollModeText("adv"), "Vorteil");
  assert.throws(() => roll("bad input"), error => {
    assert.ok(error instanceof DiceInputError);
    assert.equal(error.message, "Ungültiger Ausdruck: bad input");
    localeStore.choose("en");
    assert.equal(error.describe(), "Invalid expression: bad input");
    return true;
  });
  assert.equal(rollModeText("adv"), "Advantage");
  assert.equal(rollLabelText("Verdeckter Wurf"), "Hidden roll");
  assert.equal(rollLabelText("Wurf 1d20+2 dis"), "Roll 1d20+2 Disadvantage");
  assert.equal(rollLabelText("Wurf 4d6kh3"), "Roll 4d6kh3");
  assert.equal(result.expression, "d20+4");
  assert.equal(result.mode, "adv");
  assert.equal(result.rolls.filter(die => die.kept).length, 1);
  assert.deepEqual(result, before);
  assert.throws(() => roll(""), /Enter a dice expression/);
  assert.throws(() => roll("101d6"), /1–100 dice/);
});

test("Breath Weapon damage and saved success amounts stay bilingual without rewriting custom labels", async () => {
  const { dragonName, breathShape, breathResult } = await import("../src/i18n/dragonborn");
  const detail = breathResult("2d6", "cone", "CON", 13, 9);
  const title = "Breath Weapon · Poison";
  localeStore.choose("en");
  assert.equal(rollLabelText(title, "5e-2014", "damage"), title);
  assert.equal(dragonName("Green"), "Green");
  assert.equal(detail(), "2d6 · 15 ft cone · CON save DC 13 · On success: 4");
  localeStore.choose("de");
  assert.equal(rollLabelText(title, "5e-2014", "damage"), "Odemwaffe · Gift");
  assert.equal(rollLabelText("Breath Weapon · Fire"), "Odemwaffe · Feuer");
  assert.equal(rollLabelText("Breath Weapon · My blade"), "Breath Weapon · My blade");
  assert.equal(dragonName("Green"), "Grün");
  assert.equal(breathShape("line"), "Linie (30 × 5 Fuß)");
  assert.equal(detail(), "2d6 · Kegel (15 Fuß) · KON-Rettungswurf SG 13 · Bei Erfolg: 4");
  localeStore.choose("en");
  assert.equal(detail(), "2d6 · 15 ft cone · CON save DC 13 · On success: 4");
});

test("Stonecunning labels only identify the legacy History check", () => {
  const label = "Stonecunning · History";
  localeStore.choose("de");
  assert.equal(rollLabelText(label, "5e-2014", "skill"), "Steingespür · Geschichte");
  assert.equal(rollLabelText(label, "5e-2014"), "Steingespür · Geschichte");
  assert.equal(rollLabelText(label, "5e-2024", "skill"), label);
  assert.equal(rollLabelText(label, "5e-2014", "other"), label);
  localeStore.choose("en");
  assert.equal(rollLabelText(label, "5e-2014", "skill"), label);
});
