import assert from "node:assert/strict";
import test from "node:test";
import { characterText } from "../src/i18n/characterText";
import { localeStore } from "../src/i18n/locale";
import { itemText, loadReference, spellName, spellText } from "../src/i18n/reference";
import { loadRules } from "../src/rules";
import { loadItemCatalog } from "../src/lib/itemCatalog";

for (const edition of ["5e-2014", "5e-2024"] as const) {
  test(edition + ": custom names do not inherit unrelated glossary entries", async () => {
    const rules = await loadRules(edition);
    localeStore.choose("de");
    for (const kind of ["className", "species", "subclass", "feat"] as const) {
      assert.equal(characterText(rules, kind, "Fire", "Fighter"), "Fire");
    }
    assert.equal(characterText(rules, "species", "Human"), "Mensch");
    assert.equal(characterText(rules, "className", "Fighter"), "Kämpfer");
    assert.equal(characterText(rules, "subclass", "Champion", "Wizard"), "Champion");
    localeStore.choose("en");
    assert.equal(characterText(rules, "species", "Human"), "Human");
  });

  test(edition + ": German display copies never modify rule inputs", async () => {
    const rules = await loadRules(edition);
    const original = rules.spells.find(s => s.name === "Fireball")!;
    const before = structuredClone(original);
    localeStore.choose("en");
    assert.equal(spellText(original, edition), original);
    assert.deepEqual(rules.spells.filter(spell => !spell.description.trim()).map(spell => spell.name), []);
    await loadReference("spells", edition);
    localeStore.choose("de");
    const de = spellText(original, edition);
    assert.equal(de.name, "Feuerball");
    assert.equal(de.castingTime, edition === "5e-2014" ? "1 Aktion" : "Aktion");
    assert.match(de.components, /Schwefel/);
    assert.equal(de.material, undefined);
    assert.match(de.higherLevels!, /Zauberplatz/);
    assert.deepEqual(original, before);
    for (const spell of rules.spells) assert.equal(spellName(spell.name, edition), spellText(spell, edition).name);
    assert.equal(spellName("My private spell", edition), "My private spell");
    assert.equal(spellName("constructor", edition), "constructor");
    localeStore.choose("en");
    assert.equal(spellName(original.name, edition), "Fireball");
  });

  test(edition + ": item translations are display-only and retain stable IDs", async () => {
    const { items } = await loadItemCatalog(edition);
    await loadReference("items", edition);
    localeStore.choose("de");
    const original = items.find(i => i.id === "dagger")!;
    const before = structuredClone(original);
    const de = itemText(original, edition);
    assert.equal(de.name, "Dolch");
    assert.equal(de.id, original.id);
    assert.deepEqual(original, before);
    const custom = { id: "constructor", name: "My sword" };
    assert.equal(itemText(custom, edition), custom);
    localeStore.choose("en");
    assert.equal(itemText(original, edition), original);
  });
}
