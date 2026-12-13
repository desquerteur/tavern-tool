// Signed-in demo-tavern only. Run: node scripts/mastery-rest-e2e.mjs ../shots/mastery-rest
import assert from "node:assert/strict";
process.argv[2] ??= "../shots/mastery-rest";
const { account, b, base, browser, errors, out, request, shot, strings } = await import("./spell-test-session.mjs");

const chip = (track, name) => track.getByRole("button", { name: new RegExp("^" + name + " ·") });
const fighter = progression => progression.mapValue.fields.secondary.mapValue.fields.Fighter.mapValue.fields;
const sorted = names => [...names].sort();

async function seed(path, user, starter, second = "Fighter") {
  const paladin = starter === "Paladin";
  const root = {
    ownerId: user.localId, name: "Rin", className: starter, level: 1, ruleset: "5e-2024",
    species: "Human", background: "Soldier", abilities: { str: 14, dex: 14, con: 14, int: 10, wis: 14, cha: 14 },
    maxHp: paladin ? 12 : 10, currentHp: 3, tempHp: 1, ac: 12, speed: 30, slotsUsed: { 1: 1 }, spellCasts: { Bless: 1 },
    skillProficiencies: [], savingThrows: ["wis", "cha"], equipment: [], notes: "Keep",
    ...(paladin ? { weaponMasteries: ["mace", "spear"], spells: ["Bless", "Command"], features: [] }
      : { spells: ["Guidance", "Sacred Flame", "Light", "Bless", "Command", "Cure Wounds", "Guiding Bolt"],
        features: ["Divine Order: Protector"] }),
  };
  await request(path, user, root);
  // Advance one class level under the player's normal write permissions.
  // The Cleric has an incomplete secondary list: a rest cannot grant the missing third choice.
  const weaponMasteries = paladin ? ["club", "dagger", "javelin"] : ["club", "javelin"];
  const row = second === "Paladin" ? { features: [], spells: ["Bless", "Command"], weaponMasteries }
    : { features: ["Defense (Fighting Style)"], spells: [], weaponMasteries };
  return request(path, user, {
    ...root, level: 2, maxHp: root.maxHp + 8, currentHp: root.currentHp + 8,
    progression: { order: [starter, second], levels: { [starter]: 1, [second]: 1 }, last: second, secondary: { [second]: row } },
  });
}

async function scenario(width, starter) {
  const both = starter === "Paladin";
  const id = "mastery-" + starter.toLowerCase();
  const [p, user] = await account(id, width);
  const path = "users/" + user.localId + "/characters/" + id;
  const before = await seed(path, user, starter);
  await p.goto(base + "/sheet/" + id + "?tab=actions");
  const panel = p.getByTestId("mastery-panel");
  await panel.waitFor();
  assert.equal(await b(panel, "Fehlende wählen").count(), 0, "no secondary fill outside a rest");
  const open = both ? p.getByRole("button", { name: /Lange Rast · Waffen tauschen/ }) : b(p, "☀ Lange Rast");
  const d = p.getByRole("dialog", { name: /Weapon Mastery/ });
  const primary = d.getByTestId("mastery-track-Paladin");
  const secondary = d.getByTestId("mastery-track-Fighter");
  const finish = b(d, "Lange Rast abschließen");
  await open.click();
  await secondary.waitFor();
  assert.equal(await d.getByTestId("weapon-mastery").count(), both ? 2 : 1);
  assert(await finish.isEnabled(), "resting without changing any picks is allowed");

  if (both) {
    // Paladin can change both choices; one conflicts with a retained Fighter pick.
    await chip(primary, "Mace").click();
    await chip(primary, "Dagger").click();
    await d.getByRole("alert").waitFor();
    assert(await finish.isDisabled(), "cannot duplicate a choice across classes");
    await chip(primary, "Dagger").click();
    await chip(primary, "Rapier").click();
    await chip(primary, "Spear").click();
    await chip(primary, "Shortbow").click();
    assert(await finish.isEnabled());
    await secondary.locator("summary").click();
  } else {
    await chip(secondary, "Club").click();
    await chip(secondary, "Handaxe").click();
    await b(d, "Schließen").click();
    await d.waitFor({ state: "hidden" });
    assert.deepEqual(await request(path, user), before, "cancel must not rest or save the draft");
    await open.click();
    assert.equal(await chip(secondary, "Club").getAttribute("aria-pressed"), "true");
  }

  await chip(secondary, "Club").click();
  assert(await finish.isDisabled(), "cannot drop a pick");
  if (both) {
    await chip(secondary, "Rapier").click();
    await d.getByRole("alert").waitFor();
    assert(await finish.isDisabled(), "also check duplicates against the unsaved primary draft");
    await chip(secondary, "Rapier").click();
  }
  await chip(secondary, "Handaxe").click();
  await chip(secondary, "Javelin").click();
  assert(await chip(secondary, "Greatclub").isDisabled(), "Fighter gets just one exchange, even with a vacant slot");
  await chip(secondary, "Javelin").click();
  assert(await finish.isEnabled());
  assert.deepEqual(await request(path, user), before, "no partial writes while editing");
  if (!both) {
    await d.evaluate(el => { el.scrollTop = 0; });
    await shot(p, "mastery-rest", d);
  }
  await finish.click();
  await d.waitFor({ state: "hidden" });

  const saved = await request(path, user);
  assert.equal(saved.currentHp.integerValue, before.maxHp.integerValue);
  assert.equal(saved.tempHp.integerValue, "0");
  assert.deepEqual(saved.slotsUsed.mapValue.fields ?? {}, {});
  assert.deepEqual(saved.spellCasts.mapValue.fields ?? {}, {});
  for (const key of ["notes", "features", "spells", "abilities", "className", "level"]) assert.deepEqual(saved[key], before[key]);
  if (both) assert.deepEqual(sorted(strings(saved.weaponMasteries)), ["rapier", "shortbow"]);
  else assert.equal(saved.weaponMasteries, undefined, "Cleric does not gain a primary mastery list");
  const picks = fighter(saved.progression).weaponMasteries;
  assert.deepEqual(sorted(strings(picks)), both ? ["dagger", "handaxe", "javelin"] : ["handaxe", "javelin"]);
  const expected = structuredClone(before.progression);
  fighter(expected).weaponMasteries = picks;
  assert.deepEqual(saved.progression, expected, "only the Fighter choices changed inside progression");

  await p.reload();
  await open.click();
  if (both) {
    assert.equal(await chip(primary, "Rapier").getAttribute("aria-pressed"), "true");
    await secondary.locator("summary").click();
  }
  assert.equal(await chip(secondary, "Handaxe").getAttribute("aria-pressed"), "true");
  assert.equal(await chip(secondary, "Club").getAttribute("aria-pressed"), "false");
  await b(d, "Schließen").click();
  console.log("PASS", width + "px", starter + "/Fighter: limits, one Long Rest, persistence and reload");
}

async function flexible() {
  const id = "mastery-flexible";
  const [p, user] = await account(id, 390);
  const path = "users/" + user.localId + "/characters/" + id;
  await seed(path, user, "Cleric", "Paladin");
  await p.goto(base + "/sheet/" + id + "?tab=actions");
  const d = p.getByRole("dialog", { name: /Weapon Mastery/ });
  await b(p, "☀ Lange Rast").click();
  const track = d.getByTestId("mastery-track-Paladin");
  for (const kind of ["Club", "Rapier", "Javelin", "Spear"]) await chip(track, kind).click();
  await b(d, "Lange Rast abschließen").click();
  await d.waitFor({ state: "hidden" });
  const saved = await request(path, user);
  const row = saved.progression.mapValue.fields.secondary.mapValue.fields.Paladin.mapValue.fields;
  assert.deepEqual(sorted(strings(row.weaponMasteries)), ["rapier", "spear"]);
  assert.deepEqual(strings(row.spells), ["Bless", "Command"]);
  assert.deepEqual(Object.keys(await request(path + "/history/mastery", user)), ["checkedAt"]);
  console.log("PASS 390px Cleric/Paladin: two exchanges with atomic validation");
}

try {
  await flexible();
  await scenario(390, "Cleric");
  await scenario(1440, "Paladin");
  assert.deepEqual(errors, []);
} catch (error) {
  for (const context of browser.contexts()) for (const p of context.pages()) {
    await p.screenshot({ path: out + "/" + p.viewportSize().width + "-mastery-rest-failed.png" });
    console.error(p.url(), errors, (await p.locator("body").innerText()).slice(-1000));
  }
  throw error;
} finally {
  await browser.close();
}
