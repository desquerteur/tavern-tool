// Use local demo-tavern only. Both Drow and High Elf spells must remain independent of class choices.
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

try {
  const [page, owner] = await account("elf-casts", 390);
  const group = page.locator(".sh-elf");
  const chooser = page.locator("select.locale-switch");
  const open = async (id, marker) => {
    const path = "users/" + owner.localId + "/characters/" + id;
    const initial = await request(path, { idToken: "owner" }, {
      ownerId: owner.localId, name: id, level: 5, ruleset: "5e-2024",
      species: "Elf", background: "Soldier", className: "Bard", skillProficiencies: ["Perception"],
      abilities: { str: 10, dex: 14, con: 12, int: 16, wis: 12, cha: 14 },
      maxHp: 34, currentHp: 32, tempHp: 0, ac: 14, speed: 30, savingThrows: ["dex", "cha"],
      features: ["Elven Lineage: " + marker + " (Elf)"], spells: ["Faerie Fire", "Detect Magic"],
      usesUsed: { custom: 2 }, equipment: [], notes: "", concentration: "Heroism",
      progression: { order: ["Bard", "Warlock"], levels: { Bard: 3, Warlock: 2 }, last: "Warlock",
        secondary: { Warlock: { features: ["Pact Magic"], spells: ["Hex"] } } },
    });
    await page.goto(base + "/sheet/" + id + "?tab=spells");
    await group.waitFor();
    return async () => {
      const current = await request(path, owner);
      for (const key of ["features", "progression", "spells"]) assert.deepEqual(current[key], initial[key]);
      assert.equal(Number(current.usesUsed.mapValue.fields.custom.integerValue), 2);
      return current;
    };
  };
  const dialog = page.getByRole("dialog");
  const cast = name => group.locator(".sh-spell").filter({ hasText: name }).locator(".sh-cast").click();
  const free = name => dialog.locator('[data-elf-free="' + name + '"]');
  const drow = await open("Drow", "Drow | int | Perception | Dancing Lights");
  await group.getByText(/Elfische Abstammung · Drow/).waitFor();
  await shot(page, "drow-de", group);
  await chooser.selectOption("en");
  await group.getByText(/Save DC 14/).waitFor();
  await cast("Faerie Fire");
  await free("Faerie Fire").click();
  await dialog.waitFor({ state: "hidden" });
  const first = await drow();
  assert.equal(first.concentration.stringValue, "Faerie Fire");
  assert.equal(Number(first.usesUsed.mapValue.fields["Elven Lineage 3"].integerValue), 1);
  assert.deepEqual(first.slotsUsed?.mapValue.fields ?? {}, {});
  await cast("Faerie Fire");
  await dialog.waitFor();
  assert.equal(await free("Faerie Fire").count(), 0);
  await dialog.getByRole("button", { name: /^Pact · Level 1/ }).click();
  await dialog.waitFor({ state: "hidden" });
  await cast("Darkness");
  assert(await free("Darkness").isEnabled());
  assert.equal(await dialog.getByRole("button", { name: /^Pact/ }).count(), 0);
  await dialog.getByRole("button", { name: /^Level 2/ }).click();
  await dialog.waitFor({ state: "hidden" });
  const paid = await drow();
  assert.equal(Number(paid.slotsUsed.mapValue.fields.pact.integerValue), 1);
  assert.equal(Number(paid.slotsUsed.mapValue.fields["2"].integerValue), 1);
  assert.equal(paid.usesUsed.mapValue.fields["Elven Lineage 5"], undefined);
  assert.equal(paid.concentration.stringValue, "Darkness");
  assert.equal(Number(paid.spellCasts.mapValue.fields["Faerie Fire"].integerValue), 2);

  const high = await open("HighElf", "High Elf | wis | Perception | Prestidigitation");
  await group.getByText(/Save DC 12/).waitFor();
  await cast("Detect Magic");
  assert(await free("Detect Magic").isEnabled());
  await b(dialog, "Ritual No slot, +10 min").click();
  await dialog.waitFor({ state: "hidden" });
  // Rituals close optimistically. Observe the actual emulator write before checking its effects.
  const count = doc => Number(doc.spellCasts?.mapValue.fields["Detect Magic"]?.integerValue ?? 0);
  let ritual = await high();
  for (let i = 0; i < 100 && count(ritual) === 0; i++) {
    await delay(100);
    ritual = await high();
  }
  assert.equal(count(ritual), 1);
  assert.equal(ritual.usesUsed.mapValue.fields["Elven Lineage 3"], undefined);
  assert.deepEqual(ritual.slotsUsed?.mapValue.fields ?? {}, {});
  assert.equal(ritual.concentration.stringValue, "Detect Magic");
  await cast("Misty Step");
  await free("Misty Step").click();
  await dialog.waitFor({ state: "hidden" });
  const last = await high();
  assert.equal(Number(last.usesUsed.mapValue.fields["Elven Lineage 5"].integerValue), 1);
  assert.equal(last.concentration.stringValue, "Detect Magic");
  assert.equal(count(last), 1);
  assert.deepEqual(errors, []);
  console.log("PASS mixed Drow / High Elf, ability, free, paid, Pact, ritual and concentration");
} finally {
  await browser.close();
}
