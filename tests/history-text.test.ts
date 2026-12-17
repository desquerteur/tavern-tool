import test from "node:test";
import assert from "node:assert/strict";
import { historyText, itemHistory, label, levelHistory, levelRow, rulePart, type HistoryPart } from "../src/i18n/history";
import { localeStore, tr } from "../src/i18n/locale";

const edition = "5e-2024";
const render = (summary: string) => historyText(summary, edition, item => {
  assert.equal(item.srd, "shield");
  return item.name === "Shield" ? tr("Schild", "Shield") : item.name;
});

test("one level record renders like the preview in both languages; raw names remain raw", () => {
  const rows: HistoryPart[][] = [
    [label("hp"), " +5 (", label("die"), "8: 3", label("locked"), ")"],
    [label("subclass"), ": ", "Wizard"],
    [rulePart("Wizard"), ": ", "2 → 3"],
    [label("spells"), ": ", { spell: "Fireball" }, ", Fireball"],
  ];
  localeStore.choose("en");
  const saved = levelHistory(3, rows);
  assert.equal(render(saved), "Leveled up to 3: Max HP +5 (d8: 3, locked); Subclass: Wizard; Wizard: 2 → 3; New spells: Fireball, Fireball");
  localeStore.choose("de");
  assert.equal(levelHistory(3, rows), saved);
  assert.equal(render(saved), "Stufenaufstieg auf 3: Max. TP +5 (W8: 3, gesperrt); Unterklasse: Wizard; Magier: 2 → 3; Neue Zauber: Feuerball, Fireball");
  assert.equal(render(levelHistory(null, [rows[1]])), "Unterklasse gewählt: " + levelRow(rows[1], edition));
});

test("inventory actions store no translated text and never send custom names to rule lookup", () => {
  const custom = { name: 'Shield · "Fireball" 🛡' };
  const names = [custom, { srd: "shield", name: "Shield" }, { srd: "shield", name: "My shield" }];
  localeStore.choose("de");
  const saved = itemHistory("convert", names);
  assert.equal(render(saved), "Ausrüstung übernommen: " + custom.name + ", Schild, My shield");
  localeStore.choose("en");
  assert.equal(itemHistory("convert", names), saved);
  assert.equal(render(saved), "Equipment converted: " + custom.name + ", Shield, My shield");
  for (const action of ["add", "edit", "wear", "custom", "equip", "unequip", "attune", "unattune", "remove"] as const) {
    const record = itemHistory(action, [custom]);
    localeStore.choose("de");
    const de = render(record);
    localeStore.choose("en");
    assert.ok(de?.includes(custom.name) && render(record)?.includes(custom.name));
    assert.notEqual(de, render(record));
  }
});

test("item records survive the sheet's 200-unit limit, escaping, and removed catalog items", () => {
  localeStore.choose("en");
  const ref = { name: "Weapon +2 (Axe)", srd: "weapon", variant: "+2", base: "axe", magicBonus: 2 };
  const saved = itemHistory("remove", [{ ...ref, ...{ notes: "private" } }]);
  assert.ok(!saved.includes("private"));
  assert.equal(historyText(saved, edition, item => { assert.deepEqual(item, ref); return item.name; }), "Removed " + ref.name);
  const batch = itemHistory("convert", Array.from({ length: 10 }, () => ref));
  assert.ok(batch.length <= 200);
  assert.equal(historyText(batch, edition, item => item.name), "Equipment converted: " + ref.name + ", +9");
  for (const name of ["🛡".repeat(150), '\n"\\'.repeat(100)]) {
    const record = itemHistory("custom", [{ name }]);
    assert.ok(record.length <= 200);
    const text = render(record.slice(0, 200));
    assert.ok(text?.endsWith("…") && text.isWellFormed() && name.startsWith(text.slice("Custom item: ".length, -1)));
  }
});

test("legacy and malformed summaries fall through without breaking the feed", () => {
  const prefix = "tt:h1:";
  for (const text of ["Abgelehnt", "Custom item: Shield", prefix + "{", prefix + "null",
    prefix + '{"level":4,"rows":[[{"rule":1}]]}', prefix + '{"level":2,"rows":[[{"label":"constructor"}]]}',
    prefix + '{"action":"equip","items":[{"name":5}],"more":0}']) {
    assert.equal(render(text), undefined);
  }
  assert.equal(render(prefix + '{"action":"bogus","items":[{"name":"Shield"}],"more":0}'), undefined);
});
