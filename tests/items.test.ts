// Unit tests: structured inventory – AC, item effects, attacks with extra/critical damage, per edition,
// and the SRD item catalogs. Run: node --import ./tests/ts-hooks.mjs --test tests/items.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getRules, loadRules } from "../src/rules/index.ts";
import {
  armorClass, baseOptions, effectiveAbilities, isActive, itemAttacks, itemFromCatalog, rollBonuses, sum, withExtra,
  type InventoryItem, type ItemCatalog,
} from "../src/rules/items.ts";
import { magicRuleIds } from "../src/rules/magicItems.ts";
import { criticalDamageExpression } from "../src/rules/fighterChampion.ts";
import type { Abilities } from "../src/lib/types.ts";
import type { Ruleset } from "../src/rules/types.ts";

const EDITIONS: Ruleset[] = ["5e-2014", "5e-2024"];
const rules = { "5e-2024": getRules("5e-2024"), "5e-2014": await loadRules("5e-2014") };
const catalog = (e: Ruleset) => JSON.parse(readFileSync(new URL(`../src/data/items/srd-${e}.json`, import.meta.url), "utf8")) as ItemCatalog;
const CAT = { "5e-2014": catalog("5e-2014"), "5e-2024": catalog("5e-2024") };
const entry = (e: Ruleset, id: string) => {
  const found = CAT[e].items.find((i) => i.id === id);
  assert.ok(found, `${e} catalog has ${id}`);
  return found!;
};
const scores = (over: Partial<Abilities> = {}): Abilities => ({ str: 16, dex: 14, con: 14, int: 10, wis: 12, cha: 10, ...over });
const fighter = (abilities = scores()) => ({ className: "Fighter", species: "Human", level: 5, abilities, subclass: undefined as string | undefined });

function ac(edition: Ruleset, items: InventoryItem[], c = fighter(), equipment: string[] = []) {
  const R = rules[edition];
  const abilities = effectiveAbilities(edition, c.abilities, items).abilities;
  return armorClass({ edition, abilities, equipment, items,
    unarmored: (a, s) => R.armorClass(s ? ["Shield"] : [], a, c.className, c.level, c.subclass) - (s ? 2 : 0) + s });
}
const srd = (e: Ruleset, id: string, opts: Parameters<typeof itemFromCatalog>[2] = {}) => itemFromCatalog(e, entry(e, id), { equipped: true, ...opts });
const chainMail = (e: Ruleset) => e === "5e-2014" ? "chain-mail" : "chain-mail";

test("catalogs: complete SRD weapon and armor tables, edition-isolated fields, attribution", () => {
  for (const e of EDITIONS) {
    const c = CAT[e];
    assert.equal(c.edition, e);
    assert.match(c.attribution, e === "5e-2014" ? /SRD 5\.1/ : /SRD 5\.2\.1/);
    const weapons = c.items.filter((i) => i.category === "weapon");
    const armor = c.items.filter((i) => i.category === "armor");
    assert.ok(weapons.length >= 37, `${e}: ${weapons.length} weapons`);
    assert.equal(armor.length, 13, `${e}: armor table`);
    assert.ok(c.items.filter((i) => i.category === "magic").length > 150, `${e}: magic items`);
    assert.ok(c.items.filter((i) => i.category === "gear").length > 40, `${e}: gear`);
    assert.ok(c.items.filter((i) => i.category === "tool").length > 10, `${e}: tools`);
    assert.equal(new Set(c.items.map((i) => i.id)).size, c.items.length, `${e}: unique ids`);
    for (const w of weapons) assert.ok(w.weapon && w.weapon.type !== undefined && w.weapon.properties, `${e}: ${w.name}`);
    // Weapon Mastery is an SRD 5.2 property only.
    assert.equal(weapons.every((w) => !!w.weapon!.mastery), e === "5e-2024", `${e}: mastery`);
    const ls = entry(e, "longsword");
    assert.equal(ls.weapon!.dmg, "1d8");
    assert.equal(ls.weapon!.versatile, "1d10");
    const cm = entry(e, chainMail(e));
    assert.deepEqual([cm.armor!.ac, cm.armor!.strength, cm.armor!.stealthDisadvantage], [16, 13, true]);
    assert.equal(entry(e, "shield").armor!.ac, 2);
  }
  assert.equal(entry("5e-2024", "longsword").weapon!.mastery, "Sap");
});

test("every modelled magic item exists in that edition's SRD catalog", () => {
  for (const e of EDITIONS) {
    const ids = new Set(CAT[e].items.filter((i) => i.category === "magic").map((i) => i.id));
    const missing = magicRuleIds(e).filter((id) => !ids.has(id));
    assert.deepEqual(missing, [], `${e} rules without SRD item`);
  }
});

test("AC: SRD chain mail + shield, medium Dex cap, light armor, per edition", () => {
  for (const e of EDITIONS) {
    assert.equal(ac(e, [srd(e, chainMail(e)), srd(e, "shield")]).total, 18);
    const parts = ac(e, [srd(e, chainMail(e)), srd(e, "shield")]).parts.map((p) => p.value);
    assert.deepEqual(parts, [16, 2]);
    // Medium armor caps Dex at +2; light armor adds all of it.
    const dex18 = fighter(scores({ dex: 18 }));
    const medium = CAT[e].items.find((i) => i.armor?.type === "medium" && i.armor.ac === 15)!;
    assert.equal(ac(e, [srd(e, medium.id)], dex18).total, 17);
    const studded = CAT[e].items.find((i) => i.armor?.type === "light" && i.armor.ac === 12)!;
    assert.equal(ac(e, [srd(e, studded.id)], dex18).total, 16);
    // Unequipped armor does not count; unarmored = 10 + Dex.
    assert.equal(ac(e, [{ ...srd(e, chainMail(e)), equipped: undefined }]).total, 12);
    // Strength requirement warning.
    assert.equal(ac(e, [srd(e, chainMail(e))], fighter(scores({ str: 10 }))).warnings.some((w) => /Strength 13/.test(w)), true);
  }
});

test("AC: unarmored class formula keeps a structured shield; legacy lines still count", () => {
  for (const e of EDITIONS) {
    const barb = { ...fighter(scores({ dex: 14, con: 16 })), className: "Barbarian" };
    assert.equal(ac(e, [srd(e, "shield")], barb).total, 10 + 2 + 3 + 2);
    const monk = { ...fighter(scores({ dex: 16, wis: 16 })), className: "Monk" };
    assert.equal(ac(e, [], monk).total, 16);
    assert.equal(ac(e, [srd(e, "shield")], monk).total, 10 + 3 + 2); // Unarmored Defense ends with a shield
    // Free-text "Chain Mail" from the builder and a structured shield combine.
    assert.equal(ac(e, [srd(e, "shield")], fighter(), ["Chain Mail"]).total, 18);
  }
});

test("magic armor: +N variant, attunement gating, Ring of Protection, Bracers of Defense", () => {
  for (const e of EDITIONS) {
    const armorFamily = entry(e, "armor-1-2-or-3");
    const bases = baseOptions(e, armorFamily, CAT[e].items);
    assert.ok(bases.some((b) => b.id === chainMail(e)), `${e}: chain mail is a valid base`);
    const plus2 = itemFromCatalog(e, armorFamily, { base: entry(e, chainMail(e)), variant: "+2", equipped: true });
    assert.equal(plus2.magicBonus, 2);
    assert.equal(ac(e, [plus2]).total, 18);
    const ring = srd(e, "ring-of-protection");
    assert.equal(ring.attunement, true);
    assert.equal(isActive(ring), false);
    assert.equal(ac(e, [plus2, ring]).total, 18, "not attuned: no effect");
    const attuned = { ...ring, attuned: true };
    assert.equal(ac(e, [plus2, attuned]).total, 19);
    assert.equal(sum(rollBonuses(e, [attuned]).save("dex")), 1);
    const bracers = { ...srd(e, "bracers-of-defense"), attuned: true };
    assert.equal(ac(e, [bracers]).total, 14, "10 + 2 Dex + 2 unarmored");
    assert.equal(ac(e, [bracers, srd(e, "shield")]).total, 14, "shield: bracers off");
  }
});

test("ability effects: Gauntlets of Ogre Power set Strength 19 only if higher and attuned; Belt variants; Ioun cap", () => {
  for (const e of EDITIONS) {
    const g = { ...srd(e, "gauntlets-of-ogre-power"), attuned: true };
    assert.equal(effectiveAbilities(e, scores({ str: 12 }), [g]).abilities.str, 19);
    assert.deepEqual(effectiveAbilities(e, scores({ str: 12 }), [g]).sources.str, [`${g.name}: 19`]);
    assert.equal(effectiveAbilities(e, scores({ str: 20 }), [g]).abilities.str, 20);
    assert.equal(effectiveAbilities(e, scores({ str: 12 }), [{ ...g, attuned: undefined }]).abilities.str, 12);
    assert.equal(effectiveAbilities(e, scores({ str: 12 }), [{ ...g, equipped: undefined }]).abilities.str, 12);
    const belt = { ...srd(e, "belt-of-giant-strength", { variant: "fire" }), attuned: true };
    assert.equal(effectiveAbilities(e, scores(), [belt]).abilities.str, 25);
    // Custom +2 Dex item: raises the attack and AC with light armor.
    const amulet: InventoryItem = { id: "c", name: "Amulett", qty: 1, category: "magic", equipped: true,
      effects: [{ kind: "ability", ability: "dex", mode: "bonus", value: 2, max: 20 }] };
    assert.equal(effectiveAbilities(e, scores({ dex: 19 }), [amulet]).abilities.dex, 20);
    assert.equal(ac(e, [amulet]).total, 13);
  }
});

test("attacks: equipped SRD longsword uses the edition's attack engine; magic +1; unequipped hidden", () => {
  for (const e of EDITIONS) {
    const c = fighter();
    const [ls] = itemAttacks(e, c, [srd(e, "longsword")]);
    assert.equal(ls.hit, 3 + 3);
    assert.equal(ls.dmg, "1d8+3");
    assert.equal(ls.vers, "1d10+3");
    assert.equal(ls.mastery, e === "5e-2024" ? "Sap" : undefined);
    const fam = entry(e, "weapon-1-2-or-3");
    const plus1 = itemFromCatalog(e, fam, { base: entry(e, "longsword"), variant: "+1", equipped: true });
    const [m] = itemAttacks(e, c, [plus1]);
    assert.equal(m.hit, 7);
    assert.equal(m.dmg, "1d8+4");
    assert.deepEqual(itemAttacks(e, c, [{ ...srd(e, "longsword"), equipped: undefined }]), []);
    // A Wizard is not proficient with a longsword in either edition.
    assert.equal(itemAttacks(e, { ...c, className: "Wizard" }, [srd(e, "longsword")])[0].hit, 3);
  }
});

test("custom weapon: +1d6 fire extra damage, separate critical cold damage, magic bonus, proficiency flag", () => {
  for (const e of EDITIONS) {
    const blade: InventoryItem = { id: "x", name: "Glutklinge", qty: 1, category: "weapon", equipped: true, magicBonus: 1,
      weapon: { kind: "martial", ranged: false, dmg: "1d8", type: "Slashing", properties: [] },
      effects: [{ kind: "extraDamage", dice: "1d6", type: "Fire" }, { kind: "critDamage", dice: "1d8", type: "Cold" },
        { kind: "extraDamage", dice: "2d6", type: "Radiant", when: "gegen Undead" }] };
    const [a] = itemAttacks(e, fighter(), [blade]);
    assert.equal(a.hit, 3 + 3 + 1);
    assert.equal(a.dmg, "1d8+4");
    assert.deepEqual(a.extra.map((x) => [x.dice, x.type]), [["1d6", "Fire"]]);
    assert.deepEqual(a.conditional.map((x) => [x.dice, x.type, x.when]), [["2d6", "Radiant", "gegen Undead"]]);
    assert.deepEqual(a.crit.map((x) => [x.dice, x.type]), [["1d8", "Cold"]]);
    assert.equal(withExtra(a.dmg!, a.extra), "1d8+4+1d6");
    // Critical hit: weapon and extra dice doubled, the crit-only damage added once.
    assert.equal(criticalDamageExpression(a.dmg!), "2d8+4");
    assert.equal(criticalDamageExpression(a.extra[0].dice), "2d6");
    assert.equal(itemAttacks(e, fighter(), [{ ...blade, proficient: false }])[0].hit, 3 + 1);
    // Attunement required but missing: an ordinary weapon without magic.
    const [plain] = itemAttacks(e, fighter(), [{ ...blade, attunement: true }]);
    assert.equal(plain.hit, 6);
    assert.deepEqual([plain.extra, plain.crit], [[], []]);
  }
});

test("SRD weapons with item effects: Frost Brand cold, Flame Tongue conditional fire, Vicious crit", () => {
  for (const e of EDITIONS) {
    const sword = entry(e, "longsword");
    const frost = { ...itemFromCatalog(e, entry(e, "frost-brand"), { base: sword, equipped: true }), attuned: true };
    assert.deepEqual(itemAttacks(e, fighter(), [frost])[0].extra.map((x) => x.type), ["Cold"]);
    const flame = { ...itemFromCatalog(e, entry(e, "flame-tongue"), { base: sword, equipped: true }), attuned: true };
    assert.deepEqual(itemAttacks(e, fighter(), [flame])[0].conditional.map((x) => [x.dice, x.type]), [["2d6", "Fire"]]);
    // Sun Blade: Radiant instead of Slashing, Finesse, +2.
    const sun = { ...itemFromCatalog(e, entry(e, "sun-blade"), { base: sword, equipped: true }), attuned: true };
    const [s] = itemAttacks(e, fighter(), [sun]);
    assert.deepEqual([s.weapon.type, s.weapon.finesse, s.hit, s.dmg], ["Radiant", true, 8, "1d8+5"]);
  }
  // Vicious Weapon: SRD 5.1 crit-only 2d6, SRD 5.2.1 every hit 2d6 (weapon's type).
  const vicious = (e: Ruleset) => itemAttacks(e, fighter(), [itemFromCatalog(e, entry(e, "vicious-weapon"), { base: entry(e, "longsword"), equipped: true })])[0];
  assert.deepEqual([vicious("5e-2014").crit.map((x) => [x.dice, x.type]), vicious("5e-2014").extra], [[["2d6", "Slashing"]], []]);
  assert.deepEqual([vicious("5e-2024").extra.map((x) => [x.dice, x.type]), vicious("5e-2024").crit], [[["2d6", "Slashing"]], []]);
  // Sword of Life Stealing: 3d6 (5.1) vs. flat 15 (5.2.1) Necrotic on a natural 20.
  const life = (e: Ruleset) => itemAttacks(e, fighter(), [{ ...itemFromCatalog(e, entry(e, "sword-of-life-stealing"), { base: entry(e, "longsword"), equipped: true }), attuned: true }])[0].crit[0].dice;
  assert.deepEqual([life("5e-2014"), life("5e-2024")], ["3d6", "15"]);
});

test("magic armor bases: fixed bases exist in the catalog; SRD 5.2.1 Elven Chain also on Chain Mail", () => {
  for (const e of EDITIONS) {
    for (const id of ["elven-chain", "dwarven-plate", "dragon-scale-mail", "glamoured-studded-leather", "sun-blade", "staff-of-power"]) {
      assert.ok(baseOptions(e, entry(e, id), CAT[e].items).length > 0, `${e}: ${id} has a base`);
    }
  }
  assert.deepEqual(baseOptions("5e-2014", entry("5e-2014", "elven-chain"), CAT["5e-2014"].items).map((b) => b.id), ["chain-shirt"]);
  assert.ok(baseOptions("5e-2024", entry("5e-2024", "elven-chain"), CAT["5e-2024"].items).some((b) => b.id === "chain-mail"));
  assert.ok(baseOptions("5e-2024", entry("5e-2024", "demon-armor"), CAT["5e-2024"].items).some((b) => b.armor!.type === "light"));
});
