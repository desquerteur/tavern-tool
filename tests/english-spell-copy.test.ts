// Regenerate: node --import ./tests/ts-hooks.mjs tests/english-spell-copy.test.ts --write
// SRD 5.2.1, Wizards of the Coast LLC, CC BY 4.0. Use the reviewed English
// snapshot, not an Open5e API request or a second copy of the complete PDF.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import test from "node:test";
import source from "../src/data/officialSrd/pages-5e-2024.json";
import sources from "../src/data/officialSrd/sources.json";
import data from "../src/data/spells.json";
import type { SpellDetail } from "../src/data/spellDetails";

const output = new URL("../src/data/englishSpellCorrections.json", import.meta.url);
type Copy = Partial<Pick<SpellDetail, "castingTime" | "description" | "higherLevels" | "material" | "duration">>;
assert.equal(source.sha256, sources["5e-2024"].pdfSha256);
const chapter = source.pages.slice(104 - 5, 176 - 5).join(" ").replaceAll("’", "'");
function between(text: string, start: string, end: string) {
  const from = text.indexOf(start);
  assert.notEqual(from, -1, start);
  const to = text.indexOf(end, from + start.length);
  assert.ok(to > from, end);
  return text.slice(from, to).trim();
}

// Match level and school as well as name (e.g. Shield vs. Fire Shield).
function castingTime(spell: SpellDetail) {
  const rank = spell.level ? "Level " + spell.level + " " + spell.school : spell.school + " Cantrip";
  const header = between(chapter, spell.name + " " + rank + " (", " Range:");
  const time = header.split(" Casting Time: ")[1];
  assert.ok(time && header.length < 300, spell.name);
  // Ritual has its own field and badge.
  assert.equal(time.endsWith(" or Ritual"), spell.ritual, spell.name);
  return time.replace(/ or Ritual$/, "");
}

// These blocks are not in the monster chapter. PDF column order can separate
// them from the spell, so slice by printed heading, not by spell boundaries.
const blocks: Record<string, [string, string]> = {
  "Animate Objects": ["Animated Object Huge", "Antilife Shell Level"], // p. 109
  "Find Steed": ["Otherworldly Steed Large", "Find the Path Level"], // p. 131
  "Giant Insect": ["Giant Insect Large", "Glibness Level"], // p. 136
  "Summon Dragon": ["Draconic Spirit Large", "Sunbeam Level"], // p. 166
};
function statBlock(start: string, end: string) {
  return between(chapter, start, end)
    .replace(/ (Huge|Large) /, "\n$1 ")
    .replace(/ (AC|HP|Speed(?= \d)|Immunities|Resistances|Senses|Languages|CR) /g, "\n$1 ")
    .replace(" MOD SAVE MOD SAVE MOD SAVE ", "\nAbility (MOD / SAVE)\n")
    .replace(/(\w{3} \d+) ([+−]\d+) ([+−]\d+)/g, "$1 ($2 / $3)")
    .replace(" Int ", "\nInt ")
    .replace(/ (Traits|Bonus Actions|Actions) /g, "\n\n$1\n")
    .replace(/ (Fey Step|Healing Touch|Poison Jab|Web Bolt|Rend\.|Breath Weapon\.(?= Dexterity))/g, "\n$1");
}

function corrections() {
  const result: Record<string, Copy> = {};
  for (const spell of data as SpellDetail[]) {
    const { name, description } = spell;
    const copy: Copy = {};
    const time = castingTime(spell);
    if (time !== spell.castingTime) copy.castingTime = time;
    const block = blocks[name];
    if (block) {
      const stats = statBlock(...block);
      assert.ok(!description.includes("Melee Attack Roll:"), name + ": review restored stat block");
      copy.description = description + "\n\n" + stats;
    }
    // Restore only the affected fields. Preserve Open5e's existing tables
    // and keep higher-level text separate from the base description.
    switch (name) {
      case "Antimagic Field":
        copy.description = between(chapter, "An aura of antimagic", "Antipathy/Sympathy Level");
        break;
      case "Chain Lightning":
      case "Dissonant Whispers": {
        const entry = between(chapter, name + " Level", name === "Chain Lightning" ? "Charm Monster Level" : "Divination Level");
        copy.higherLevels = entry.split("Using a Higher-Level Spell Slot. ")[1];
        assert.ok(copy.higherLevels);
        break;
      }
      case "Command":
        copy.description = between(chapter, "You speak a one-word command", "Using a Higher-Level Spell Slot.")
          .replace(/ (Approach|Drop|Flee|Grovel|Halt)\./g, "\n\n$1.");
        break;
      case "Conjure Celestial":
        copy.description = between(chapter, "You conjure a spirit from the Upper Planes", "Using a Higher-Level Spell Slot.")
          .replace(/ (Healing Light\.|Searing Light\.|Until the spell ends, Bright Light)/g, "\n\n$1");
        break;
      case "Greater Invisibility":
        copy.description = between(chapter, "A creature you touch has the Invisible condition", "Greater Restoration Level");
        break;
      case "Hallow":
        copy.description = between(chapter, "You touch a point and infuse", "Hallucinatory Terrain Level")
          .replace(/ (Hallowed Ward|Extra Effect|Courage|Darkness|Daylight|Peaceful Rest|Extradimensional Interference|Fear|Resistance|Silence|Tongues|Vulnerability)\. /g, "\n\n$1. ");
        break;
      case "Jump":
        copy.material = between(chapter, "a grasshopper's hind leg", ") Duration:");
        break;
      case "Knock":
        copy.description = between(chapter, "Choose an object that you can see within range. The object can be a door", "Legend Lore Level");
        break;
      case "Moonbeam":
        copy.description = between(chapter, "A silvery beam of pale light", "Using a Higher-Level Spell Slot.");
        break;
      case "Teleport": {
        const preface = between(chapter, "Familiarity. Here are the meanings", "•");
        assert.ok(description.includes('- "Permanent circle"'));
        copy.description = description.replace('- "Permanent circle"', preface + '\n\n- "Permanent circle"');
        break;
      }
      case "Tsunami":
        copy.description = between(chapter, "A wall of water springs into existence", "Unseen Servant Level");
        break;
      case "Etherealness":
      case "Prestidigitation":
      case "Thaumaturgy":
        copy.duration = "Up to " + spell.duration;
        assert.ok(between(chapter, name + " " + (spell.level ? "Level" : spell.school), " Duration: " + copy.duration).length < 300);
        break;
    }
    if (Object.keys(copy).length) result[name] = copy;
  }
  return result;
}

const expected = corrections();
if (process.argv.includes("--write")) {
  writeFileSync(output, JSON.stringify(expected, null, 2) + "\n");
} else {
  test("English display overlays match the pinned SRD 5.2.1 pages", () => {
    assert.deepEqual(JSON.parse(readFileSync(output, "utf8")), expected);
  });

  test("all revised spells keep IDs and mechanics; only copy and known roll fixes differ", async () => {
    const before = structuredClone(data);
    const { ALL_SPELLS, getSpell } = await import("../src/data/spellDetails");
    assert.deepEqual(data, before);
    assert.deepEqual(ALL_SPELLS.map(s => s.name), data.map(s => s.name));
    for (const raw of data as SpellDetail[]) {
      const spell = getSpell(raw.name)!;
      const revised = { ...raw, ...expected[raw.name] };
      if (["Bane", "Bless", "Protection from Evil and Good", "Sanctuary"].includes(raw.name)) revised.attack = undefined;
      if (["Bane", "Bless", "Guidance", "Resistance"].includes(raw.name)) revised.damage = undefined;
      assert.deepEqual(spell, revised, raw.name);
      assert.equal(spell.castingTime, castingTime(raw), raw.name);
    }
    assert.match(getSpell("Command")!.description, /Approach\. .*?within 5 feet of you\./);
    assert.match(getSpell("Conjure Celestial")!.description, /Healing Light\..*4d12.*Searing Light\..*6d12/s);
    assert.doesNotMatch(getSpell("Tsunami")!.description, /U-Z/);
    assert.match(getSpell("Knock")!.description, /^Choose an object/);
    assert.match(getSpell("Moonbeam")!.description, /^A silvery beam.*60 feet/);
    assert.match(getSpell("Hallow")!.description, /Resistance\. Creatures/);
    assert.match(getSpell("Antimagic Field")!.description, /Dispel Magic has no effect/);
    assert.match(getSpell("Teleport")!.description, /Familiarity\. Here are/);
    assert.match(getSpell("Jump")!.material!, /grasshopper/);
    assert.match(getSpell("Chain Lightning")!.higherLevels!, /One additional bolt/);
    assert.match(getSpell("Dissonant Whispers")!.higherLevels!, /1d6/);
    assert.deepEqual(ALL_SPELLS.filter(s => s.description.includes("Casting Time:")).map(s => s.name), []);
    for (const name of Object.keys(blocks)) {
      const text = getSpell(name)!.description;
      assert.match(text, /Ability \(MOD \/ SAVE\).*Cha \d+.*Melee Attack Roll:/s);
    }
  });
}
