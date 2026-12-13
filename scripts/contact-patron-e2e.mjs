// Signed-in demo-tavern sessions only. Pass the screenshot directory as argv[2].
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { account, b, base, browser, errors, request, shot } from "./spell-test-session.mjs";

const spell = "Contact Other Plane";
const patron = "Contact Patron";
const source = page => page.getByLabel("Zauberklasse");
const row = page => page.locator(".sh-spell").filter({ hasText: spell });
const count = (map, key) => Number(map?.mapValue.fields?.[key]?.integerValue ?? 0);

async function seed(owner, id, level, mixed = false, legacy = false) {
  const path = "users/" + owner.localId + "/characters/" + id;
  const warlock = {
    subclass: legacy ? "The Fiend" : "Fiend Patron", features: ["Pact Magic"],
    // Primary sheets already know the spell; the secondary track must receive it automatically.
    spells: ["Eldritch Blast", "Invisibility", ...(mixed ? [] : [spell])],
  };
  // Only the progressed fixture uses emulator admin; reads and play use the owner.
  const initial = await request(path, { idToken: "owner" }, {
    ownerId: owner.localId, name: id, level: level + (mixed ? 9 : 0), ruleset: legacy ? "5e-2014" : "5e-2024",
    species: "Elf", background: "Sage", equipment: [], notes: "",
    abilities: { str: 10, dex: 14, con: 14, int: 18, wis: 12, cha: 18 },
    maxHp: 80, currentHp: 60, tempHp: 0, ac: 12, speed: 30, skillProficiencies: [],
    concentration: "Invisibility", usesUsed: { custom: 2 },
    ...(mixed ? {
      className: "Wizard", subclass: "Evoker", features: ["Spellcasting"], savingThrows: ["int", "wis"],
      spells: ["Light", spell], preparedSpells: [spell], slotsUsed: { 5: 1, pact: 2 },
      progression: {
        order: ["Wizard", "Warlock"], levels: { Wizard: 9, Warlock: level }, last: "Warlock",
        secondary: { Warlock: warlock },
      },
    } : { ...warlock, className: "Warlock", savingThrows: ["wis", "cha"], slotsUsed: { pact: 2 } }),
  });
  return { path, owner, initial, id };
}

async function persisted(sheet, casts, used, pact, ordinary) {
  const expected = [casts, used, pact, ordinary];
  let actual;
  for (let i = 0; i < 50; i++) {
    const saved = await request(sheet.path, sheet.owner);
    actual = [count(saved.spellCasts, spell), count(saved.usesUsed, patron),
      count(saved.slotsUsed, "pact"), count(saved.slotsUsed, "5")];
    if (actual.every((n, k) => n === expected[k])) {
      assert.equal(count(saved.usesUsed, "custom"), 2);
      for (const key of ["progression", "spells", "preparedSpells"]) assert.deepEqual(saved[key], sheet.initial[key]);
      if (casts) assert.deepEqual(saved.concentration, sheet.initial.concentration);
      return;
    }
    await delay(120);
  }
  assert.deepEqual(actual, expected, sheet.id + ": casts, Contact Patron, Pact and ordinary slots used");
}

async function open(page, sheet) {
  await page.goto(base + "/sheet/" + sheet.id + "?tab=spells");
  await page.getByRole("heading", { name: sheet.id, exact: true }).waitFor();
}

async function picker(page, state) {
  const contact = row(page);
  await contact.waitFor();
  assert.equal(await contact.count(), 1);
  const granted = state !== "ordinary";
  assert.equal(await contact.getByText("UP", { exact: true }).count(), Number(granted));
  if (granted) await contact.getByText(patron + " · " + (state === "ready" ? "1× ohne Slot" : "verbraucht"), { exact: true }).waitFor();
  else assert.doesNotMatch(await contact.innerText(), /Contact Patron/);
  await b(contact, "Cast").click();
  const dialog = page.getByRole("dialog", { name: spell + " wirken", exact: true });
  await dialog.waitFor();
  const free = b(dialog, "Contact Patron einsetzen");
  const ritual = dialog.getByRole("button", { name: /^Ritual/ });
  assert(await ritual.isEnabled());
  assert.equal(await free.count(), Number(state === "ready"));
  if (state === "ready") {
    assert(await free.isEnabled());
    assert.match(await free.innerText(), /Rettungswurf automatisch bestanden/);
  } else assert.doesNotMatch(await dialog.innerText(), /Rettungswurf automatisch bestanden/);
  return { dialog, free, ritual, close: () => b(dialog, "Schließen").click() };
}

try {
  const [mobile, owner] = await account("contact", 390);
  const mixed = await seed(owner, "wizard-warlock", 9, true);
  await open(mobile, mixed);
  await source(mobile).selectOption("Wizard");
  await (await picker(mobile, "ordinary")).close();
  await source(mobile).selectOption("Warlock");
  const first = await picker(mobile, "ready");
  for (const label of [/^Grad 5/, /^Pact · Grad 5/]) {
    assert(await first.dialog.getByRole("button", { name: label }).isDisabled());
  }
  await shot(mobile, "contact-no-slots", first.dialog);
  await first.ritual.click();
  await persisted(mixed, 1, 0, 2, 1);
  await (await picker(mobile, "ready")).free.click();
  await persisted(mixed, 2, 1, 2, 1);
  await mobile.reload();
  await source(mobile).selectOption("Warlock");
  await (await picker(mobile, "spent")).close();
  await b(mobile, "☾ Kurze Rast").click();
  const rest = mobile.getByRole("dialog", { name: "Kurze Rast", exact: true });
  await b(rest, "Rast beenden").click();
  await rest.waitFor({ state: "hidden" });
  await persisted(mixed, 2, 1, 0, 1);
  await source(mobile).selectOption("Warlock");
  const spent = await picker(mobile, "spent");
  await spent.dialog.getByRole("button", { name: /^Pact · Grad 5/ }).click();
  await persisted(mixed, 3, 1, 1, 1);
  await b(mobile, "☀ Lange Rast").click();
  const wizard = mobile.getByRole("dialog", { name: "Lange Rast · Wizard", exact: true });
  await b(wizard, "Lange Rast abschließen").click();
  await persisted(mixed, 0, 0, 0, 0);
  await mobile.reload();
  await source(mobile).selectOption("Warlock");
  await (await picker(mobile, "ready")).close();

  const [desktop, primary] = await account("contact-primary", 1440);
  const solo = await seed(primary, "primary-warlock", 10);
  await open(desktop, solo);
  const ready = await picker(desktop, "ready");
  await shot(desktop, "contact-primary", ready.dialog);
  await ready.close();
  const tracker = desktop.locator(".sh-use").filter({ hasText: patron });
  assert.equal(await tracker.locator(".sh-box").count(), 0, "no manual bypass of Contact Patron");
  await b(tracker, "Zum Zauber").click();
  await ready.free.click();
  await persisted(solo, 1, 1, 2, 0);
  await tracker.getByText("Verbraucht", { exact: true }).waitFor();
  assert(await b(tracker, "Zum Zauber").isDisabled());
  await open(desktop, await seed(primary, "legacy-warlock", 9, false, true));
  await (await picker(desktop, "ordinary")).close();
  await open(desktop, await seed(primary, "early-warlock", 8, true));
  await source(desktop).selectOption("Warlock");
  await desktop.locator(".sh-spell").filter({ hasText: "Eldritch Blast" }).waitFor();
  assert.equal(await row(desktop).count(), 0, "total level 17 does not grant Warlock 9 spells");
  assert.deepEqual(errors, []);
  console.log("Contact Patron passed: Wizard isolation, Warlock 9 grant, ritual, slots, both rests, overlap and edition gates.");
} finally {
  await browser.close();
}
