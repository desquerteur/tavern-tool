import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = path => JSON.parse(readFileSync(new URL("../" + path, import.meta.url), "utf8"));
const names = read("scripts/de-spells-names.json");
const notes = read("scripts/de-spells-notes.json");
const schools = {
  Abjuration: "Bann", Conjuration: "Beschwörung", Divination: "Erkenntnis",
  Enchantment: "Verzauberung", Evocation: "Hervorrufung", Illusion: "Illusion",
  Necromancy: "Nekromantie", Transmutation: "Verwandlung",
};

for (const [edition, count] of [["5e-2014", 319], ["5e-2024", 339]]) {
  const legacy = edition === "5e-2014";
  const en = read(legacy ? "src/data/srd51/spells.json" : "src/data/spells.json");
  const de = read("src/data/officialSrd/de/spells-" + edition + ".json");
  const mapping = { ...names.shared, ...names[edition] };
  const exceptions = notes.filter(n => n.edition === edition);

  test(edition + " includes every canonical key exactly once, without cross-edition aliases", () => {
    assert.equal(en.length, count);
    assert.deepEqual(Object.keys(de), en.map(s => s.name));
    assert.deepEqual(new Set(Object.keys(mapping)), new Set(Object.keys(de)));
    assert.equal(new Set(Object.values(de).map(s => s.name)).size, count);
    for (const [key, spell] of Object.entries(de)) assert.equal(spell.name, mapping[key], key);
    assert.equal(de["Eldritch Blast"].name, legacy ? "Unheimlicher Strahl" : "Schauriger Strahl");
    assert.equal(de.Light.name, legacy ? "Licht" : "Leicht"); // Printed heading on 5.2.1 p.156.
    assert.equal(de[legacy ? "Feeblemind" : "Befuddlement"].name, legacy ? "Schwachsinn" : "Wirrnis");
    assert.equal(de[legacy ? "Branding Smite" : "Shining Smite"].name,
      legacy ? "Brandmarkendes Niederstrecken" : "Strahlendes Niederstrecken");
    assert.equal(de[legacy ? "Shining Smite" : "Branding Smite"], undefined);
    assert.equal(de[legacy ? "Befuddlement" : "Feeblemind"], undefined);
  });

  test(edition + " metadata tracks the source, including documented disagreements", () => {
    for (const note of exceptions) assert.equal(de[note.key].page, note.page, note.key);
    for (const spell of en) {
      const key = spell.name;
      const s = de[key];
      const issue = exceptions.find(n => n.key === key)?.issue ?? "";
      assert.equal(s.school !== schools[spell.school], issue.includes("canonical school"), key);
      assert.equal(s.duration.startsWith("Konzentration"), spell.concentration, key);
      assert.match(s.components, /^[VGSM](?:, [VGSM])*(?: \(.*\))?$/, key);
      const components = s.components.split(" (")[0].replace("G", "S");
      assert.equal(components !== spell.components, issue.includes("canonical components"), key);
      const cast = s.castingTime.split(",")[0].replace(" oder Ritual", "")
        .replace(/^(1 )?Bonusaktion$/, "Bonus-action").replace(/^(1 )?Aktion$/, "Action")
        .replace(/^(1 )?Reaktion$/, "Reaction").replace(" Minuten", "minutes")
        .replace(" Minute", "minute").replace(" Stunden", "hours").replace(" Stunde", "hour");
      assert.equal(cast !== spell.castingTime, issue.includes("canonical castingTime"), key);
    }
  });

  test(edition + " has German prose and upgrades without footers, adjacent headers or stat-block leakage", () => {
    for (const spell of en) {
      const key = spell.name;
      const s = de[key];
      assert.ok(s.page >= (legacy ? 123 : 122) && s.page <= (legacy ? 213 : 202), key);
      for (const field of ["name", "school", "castingTime", "range", "components", "duration", "description"]) {
        assert.ok(s[field]?.trim(), key + ": " + field);
      }
      assert.notEqual(s.description, spell.description, key);
      assert.doesNotMatch(JSON.stringify(s), /Systemreferenzdokument|Wiederverkauf|Reference Document|\u00ad|\ufffd/i, key);
      assert.doesNotMatch(s.description, /^(Zeitaufwand|Reichweite|Komponenten|Wirkungsdauer|Auf höheren Graden|Zaubertrick-Aufwertung|Verwenden von Zauberplätzen höheren Grades):/m, key);
      if (spell.higherLevels) assert.ok(s.higherLevels, key);
      if (s.higherLevels) {
        assert.doesNotMatch(s.higherLevels, /\n|Explosive Runen:|Zauberglyphe:|Zeitaufwand:/, key);
        assert.match(s.higherLevels, legacy
          ? (spell.level ? /^Auf höheren Graden:/ : /5\. Stufe.*11\. Stufe.*17\. Stufe/)
          : (spell.level ? /^Verwenden von Zauberplätzen höheren Grades:/ : /^Zaubertrick-Aufwertung:/), key);
      }
    }
    assert.equal(Object.values(de).filter(s => s.higherLevels).length, legacy ? 102 : 124);
    assert.match(de["Glyph of Warding"].description, /Explosive Runen?:.*\nZauberglyphe:/);
    assert.match(de.Fireball.description, /8W6 Feuerschaden/);
    assert.match(de["Greater Invisibility"].description, /unsichtbar/i);
    assert.match(de.Compulsion.description, legacy ? /angegebene Richtung bewegt\.$/ : /der Zauber bei ihm\.$/);
    if (!legacy) {
      for (const key of ["Animate Objects", "Find Steed", "Giant Insect", "Summon Dragon"]) {
        assert.match(de[key].description, /\nRK .*?\nTP [\s\S]*\nAktionen\n/, key);
      }
      assert.match(de.Command.description, /\nAnhalten: .*Zug nicht .*?\nFliehen: /);
      assert.match(de.Confusion.description, /\n1W10 Verhalten im Zug\n1 /);
    }
  });
}
