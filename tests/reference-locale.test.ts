import assert from "node:assert/strict";
import test from "node:test";
import { castText } from "../src/i18n/castText";
import { characterText } from "../src/i18n/characterText";
import { localeStore } from "../src/i18n/locale";
import { itemText, loadReference, spellName, spellText } from "../src/i18n/reference";
import { loadRules } from "../src/rules";
import { loadItemCatalog } from "../src/lib/itemCatalog";

test("cast notices resolve reference text only when displayed and preserve the original outcome", async () => {
  const rules = await loadRules("5e-2024");
  const { castNotice } = castText(rules);
  localeStore.choose("de");
  // Creating a notice must not suspend an event handler, even before the German chunk loads.
  const entry = Object.freeze({ key: 1, spell: "Fireball", level: 4 });
  const cast = castNotice(entry);
  const adjusted = castNotice(entry, { adjustedRange: "300 ft" });
  const recall = castNotice({ ...entry, recall: 4, saved: true }, { ended: "Bless" });
  const entered = castNotice({ ...entry, recall: 2, saved: false, entered: true });
  const companion = castNotice({ key: 2, spell: "Find Familiar", companion: true, via: "Wild Shape" });
  const custom = castNotice({ key: 3, spell: "My spell", level: 0 }, { custom: { castingTime: "Sofort", range: "Hier" } });
  assert.equal(custom.detail(), "Sofort · Hier");
  await loadReference("spells", rules.id);
  const fireball = rules.getSpell(entry.spell)!;
  const de = spellText(fireball, rules.id);
  assert.equal(cast.label(), "Feuerball gewirkt (Grad 4)");
  assert.equal(cast.detail(), de.castingTime + " · " + de.range);
  assert.equal(adjusted.detail(), de.castingTime + " · 300 ft");
  assert.equal(recall.detail(), "Feuerball · Grad 4 · 1d4: 4 · Platz behalten · Konzentration auf Segnen endet");
  assert.equal(entered.detail(), "Feuerball · Grad 4 · Eigener 1d4: 2 · Platz verbraucht");
  assert.equal(companion.detail(), "Wilder Gefährte · Tiergestalt");
  assert.match(companion.label(), / · Feenwesen$/);
  localeStore.choose("en");
  assert.equal(cast.label(), "Cast Fireball (Level 4)");
  assert.equal(cast.detail(), fireball.castingTime + " · " + fireball.range);
  assert.equal(adjusted.detail(), fireball.castingTime + " · 300 ft");
  assert.equal(recall.detail(), "Fireball · Level 4 · 1d4: 4 · Slot retained · Concentration on Bless ends");
  assert.equal(entered.detail(), "Fireball · Level 4 · Own 1d4: 2 · Slot expended");
  assert.equal(companion.label(), "Find Familiar · Fey");
  assert.equal(companion.detail(), "Wild Companion · Wild Shape");
  assert.equal(custom.label(), "Cast My spell (Cantrip)");
  assert.equal(custom.detail(), "Sofort · Hier");
});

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
