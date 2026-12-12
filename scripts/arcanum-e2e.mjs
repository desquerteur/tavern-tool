import assert from "node:assert/strict";
import { account, b, base, browser, errors, out, request, shot, strings } from "./spell-test-session.mjs";

const cast = p => b(p, "Mystic Arcanum: True Seeing wirken");
async function run(legacy, width) {
  const id = legacy ? "legacy" : "revised";
  const [p, user] = await account(id, width);
  const path = "users/" + user.localId + "/characters/" + id;
  const invocations = ["Armor of Shadows", "Devil’s Sight", "Fiendish Vigor", "Mask of Many Faces", "Misty Visions",
    ...(legacy ? [] : ["Eldritch Mind", "Otherworldly Leap"])];
  const spells = ["Eldritch Blast", "Mage Hand", "Minor Illusion", "Chill Touch", "Charm Person", "Comprehend Languages",
    "Expeditious Retreat", "Hellish Rebuke", "Darkness", "Enthrall", "Hold Person", "Invisibility", "Misty Step", "Mirror Image"];
  const initial = {
    ownerId: user.localId, name: "Rin", className: "Warlock", level: 10, ruleset: legacy ? "5e-2014" : "5e-2024",
    subclass: legacy ? "The Fiend" : "Fiend Patron", species: "Elf", background: legacy ? "Acolyte" : "Soldier",
    abilities: { str: 10, dex: 14, con: 14, int: 14, wis: 10, cha: 16 },
    maxHp: 73, currentHp: 70, tempHp: 0, ac: 12, speed: 30,
    skillProficiencies: ["Arcana", "History"], savingThrows: ["wis", "cha"], equipment: [], notes: "Keep",
    spells, features: ["Pact Magic", ...invocations.map(n => n + " (Eldritch Invocation)"),
      ...(legacy ? ["Pact of the Blade (Pact Boon)"] : [])],
  };
  try {
    await request(path, user, initial);
    const url = base + "/sheet/" + id + "?tab=spells";
    await p.goto(url);
    await b(p, "Level Up").click();
    await p.locator(".lu-row").filter({ has: p.getByText("Warlock", { exact: true }) }).click();
    const d = p.getByRole("dialog", { name: "Stufenaufstieg" });
    const next = b(d, "Weiter");
    await next.click();
    await next.click();
    await b(d, "Grad 1").click();
    await d.locator(".bld-spell-main").getByText("Unseen Servant", { exact: true }).click();
    await next.click();
    const pick = d.getByTestId("arcanum-6");
    await pick.waitFor();
    assert(await next.isDisabled());
    assert.equal(await d.getByTestId("arcanum-7").count(), 0);
    assert.equal(await pick.locator("option[value='Mass Suggestion']").count(), Number(legacy));
    await pick.selectOption("True Seeing");
    await shot(p, "picker", d.getByTestId("mystic-arcanum"));
    await next.click();
    await b(d, "Aufsteigen").click();
    await d.waitFor({ state: "hidden" });
    await p.reload();
    await cast(p).waitFor();
    const before = await request(path, user);
    assert.equal(Number(before.level.integerValue), 11);
    assert(strings(before.features).includes("True Seeing (Mystic Arcanum)"));
    assert.deepEqual(strings(before.spells).sort(), [...spells, "Unseen Servant"].sort());
    await cast(p).click();
    await p.locator("[data-spell-source=mystic-arcanum]").getByText("Grad 6 · verbraucht").waitFor();
    await p.reload();
    await cast(p).waitFor();
    assert(await cast(p).isDisabled());
    const after = await request(path, user);
    assert.equal(Number(after.usesUsed.mapValue.fields["Mystic Arcanum 6"].integerValue), 1);
    assert.equal(Number(after.spellCasts.mapValue.fields["True Seeing"].integerValue), 1);
    assert.deepEqual(after.slotsUsed, before.slotsUsed);
    await shot(p, "spent", p.locator('section[aria-label="Mystic Arcanum"]'));
    await b(p, "☀ Lange Rast").click();
    await p.locator("[data-spell-source=mystic-arcanum] .sh-cast:enabled").waitFor();
    await p.reload();
    await cast(p).waitFor();
    assert(await cast(p).isEnabled());
    await p.goto(base + "/builder/" + id);
    await p.locator(".bld-step").filter({ hasText: "Zauber" }).click();
    assert.equal(await p.getByTestId("arcanum-6").inputValue(), "True Seeing");
    await p.getByTestId("arcanum-6").selectOption("Eyebite");
    await b(p, "Gespeicherte Arcana wiederherstellen").click();
    assert.equal(await p.getByTestId("arcanum-6").inputValue(), "True Seeing");
    const repair = path + "-repair";
    await request(repair, user, { ...initial, level: 11, spells: [...spells, "Unseen Servant"] });
    await p.goto(url.replace("?tab", "-repair?tab"));
    await b(p, "Mystic Arcanum ergänzen").click();
    await p.getByTestId("arcanum-6").selectOption("True Seeing");
    await b(p, "Auswahl speichern").click();
    await cast(p).waitFor();
    assert(strings((await request(repair, user)).features).includes("True Seeing (Mystic Arcanum)"));
    assert.deepEqual(errors, []);
    console.log("PASS", id, "Warlock 10→11, distinct quota, cast, Long Rest, builder undo and legacy completion");
  } catch (error) {
    await p.screenshot({ path: out + "/" + id + "-failed.png" });
    console.error(id, errors, (await p.locator("body").innerText()).slice(-1400));
    throw error;
  } finally { await p.context().close(); }
}
try {
  await run(true, 390);
  await run(false, 1440);
} finally { await browser.close(); }
