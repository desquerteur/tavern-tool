import { chooseElf } from "./builder-elf.mjs";
import { keepStartingClass } from "./advance-starter.mjs";
// Start Firebase auth/firestore for demo-tavern and dev Vite with VITE_USE_EMULATOR=1.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { completeEquipment } from "./builder-equipment.mjs";
const base = "http://127.0.0.1:8080";
const store = "http://127.0.0.1:8089/v1/projects/demo-tavern/databases/(default)/documents";
const out = process.argv[2] ?? "shots-edition";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const run = Date.now(), password = "LocalOnly-E2E!";
const b = (p, name) => p.getByRole("button", { name, exact: true });
const shot = async (p, name) => {
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  await p.screenshot({path: out + "/" + name + ".png", fullPage:true});
};
async function read(path, a) {
  const r = await fetch(store + "/" + path, { headers:{ Authorization:"Bearer " + a.idToken } });
  assert.equal(r.status, 200, path);
  return r.json();
}
async function account(p, kind) {
  await p.context().route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  const email = "edition-" + kind + "-" + run + "@example.test";
  const r = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key", {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({email,password,returnSecureToken:true}),
  });
  assert.equal(r.status,200);
  const a = await r.json();
  await p.goto(base + "/login?next=/characters");
  await p.locator('input[type=email]').fill(email);
  await p.locator('input[type=password]').fill(password);
  await p.locator('button[type=submit]').click();
  await p.waitForURL("**/characters");
  await p.locator('a[href="/profile"]').first().waitFor({state:"attached"});
  return a;
}
async function build(p, name, edition, solo, cls = "Fighter") {
  const next = () => b(p,"Weiter →").click();
  if (solo) {
    await p.goto(base + "/builder");

    await p.getByRole("button", {name:new RegExp("Regeln " + edition)}).click().catch(async e=>{console.error(await p.locator("body").innerText());throw e});
    await next();
  } else {
    await p.getByText(/Kampagnenregeln aktiv/).waitFor();
    assert.equal(await p.getByRole("heading",{name:"Regelwerk wählen"}).count(),0);
  }
  const choose = async (title,label) => {
    await p.locator(".bld-choice-head").filter({has:p.getByText(title,{exact:true})}).click();
    await b(p,label).click();
  };
  await choose(cls,"Klasse wählen");
  if (cls === "Fighter") await p.getByLabel("Fighting Style", { exact: true }).selectOption("Defense");
  for (const skill of cls === "Cleric" ? ["History", "Medicine"] : ["Athletics", "Perception"]) await b(p,skill).click();
  if (cls === "Cleric") await b(p,"Life Domain").click();
  await next();
  await choose(edition === 2014 ? "Hill Dwarf" : "Elf","Spezies wählen");
  if (edition === 2024) await chooseElf(p);
  await next();
  await p.getByRole("tab",{name:"Point Buy"}).click();
  await next();
  await choose("Acolyte","Hintergrund wählen");
  if(edition === 2024) {
    await p.getByLabel("Zauberattribut").selectOption("wis");
    await p.getByLabel("Erster Cantrip").selectOption("Sacred Flame");
    await p.getByLabel("Zweiter Cantrip").selectOption("Thaumaturgy");
    await p.getByLabel("Zauber Grad 1").selectOption("Shield of Faith");
    await b(p.locator(".bld-bonus-row").nth(0),"Intelligence").click();
    await b(p.locator(".bld-bonus-row").nth(1),"Wisdom").click();
  }
  await next();
  await completeEquipment(p);
  await next();
  if (cls === "Cleric") {
    await p.getByText("Immer vorbereitet (zählt nicht zum Limit): Bless, Cure Wounds.").waitFor();
    for (const cantrip of ["Guidance", "Light", "Mending"]) await p.locator(".bld-spell-main").filter({ has: p.getByText(cantrip, { exact: true }) }).click();
    await p.getByRole("button", { name: /Vorbereitete Zauber/ }).click();
    assert.equal(await p.locator(".bld-spell-main").filter({ has: p.getByText("Bless", { exact: true }) }).count(), 0);
    await p.locator(".bld-spell-main").filter({ has: p.getByText("Healing Word", { exact: true }) }).click();
    await shot(p, "2014-life-domain-builder");
    await next();
  }
  await p.locator("#bld-name").fill(name);
  await b(p,"Speichern").click();
  await p.waitForURL("**/sheet/*");
  await p.getByRole("heading",{name}).waitFor();
  return p.url().split("/").at(-1);
}

try {
  const p = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  p.setDefaultTimeout(8000);
  p.on("pageerror", e => console.error("pageerror", e));
  const a = await account(p,"player");
  const path = id => "users/" + a.localId + "/characters/" + id;
  const char = async id => (await read(path(id),a)).fields;
  const old = await build(p,"QA Hill Fighter",2014,true);
  let c = await char(old);
  assert(c.features.arrayValue.values.some(f => f.stringValue === "Defense (Fighting Style)"));
  assert.equal(c.ruleset.stringValue,"5e-2014");
  assert.equal(c.species.stringValue,"Hill Dwarf");
  assert.equal(+c.abilities.mapValue.fields.con.integerValue,+c.abilityBase.mapValue.fields.con.integerValue+2);
  assert(!c.features.arrayValue.values.some(f=>f.stringValue.includes("Magic Initiate")));
  await shot(p,"2014-sheet");
  console.log("PASS signed-in 2014 creation, racial bonus and no Origin Feat");
  const fresh = await build(p,"QA Revised Fighter",2024,true);
  c = await char(fresh);
  assert(c.features.arrayValue.values.some(f => f.stringValue === "Defense (Fighting Style)"));
  assert.equal(c.ruleset.stringValue,"5e-2024");
  assert(c.features.arrayValue.values.some(f=>f.stringValue.includes("Magic Initiate")));
  assert.equal(+c.abilities.mapValue.fields.int.integerValue,+c.abilityBase.mapValue.fields.int.integerValue+2);
  assert.equal(+c.abilities.mapValue.fields.wis.integerValue,+c.abilityBase.mapValue.fields.wis.integerValue+1);
  console.log("PASS signed-in 2024 creation, background ability bonuses and Origin Feat");
  const { ruleset: _edition, ...legacyFields } = c;
  const legacy = await fetch(store + "/users/" + a.localId + "/characters?documentId=legacy-" + run, {
    method:"POST", headers:{ Authorization:"Bearer " + a.idToken,"Content-Type":"application/json" },
    body:JSON.stringify({ fields:{ ...legacyFields, name:{ stringValue:"QA Legacy Default" } } }),
  });
  assert.equal(legacy.status,200);
  await p.goto(base + "/sheet/legacy-" + run);
  await p.getByRole("link",{name:"Regeln 2024 (SRD 5.2)"}).waitFor();
  assert.equal((await char("legacy-" + run)).ruleset,undefined);
  console.log("PASS signed-in legacy sheet uses 2024 without rewriting missing edition");

  const dm = await browser.newPage({viewport:{width:1440,height:900}});
  dm.setDefaultTimeout(8000);
  const dmAccount = await account(dm,"dm");
  await dm.goto(base+"/campaigns");
  await b(dm,"Kampagne erstellen").first().click().catch(async e=>{console.error(await dm.locator("body").innerText());throw e});
  await dm.getByLabel("Name der Kampagne").fill("QA SRD 5.1 Campaign");
  await dm.getByLabel(/Regelwerk/).selectOption("5e-2014");
  for(let i=0;i<5;i++) await b(dm,"Weiter").click();
  await b(dm,"Erstellen").click();
  const inv = await dm.locator(".wiz-body input[readonly]").inputValue();
  await p.goto(base + new URL(inv).pathname);
  await b(p,"Kampagne beitreten").click();
  await p.locator(".join-char").filter({hasText:"QA Revised Fighter"}).getByRole("button",{name:"Regelwerk passt nicht"}).click();
  await p.getByText(/Regelwerke stimmen nicht überein/).waitFor();
  assert.equal((await char(fresh)).campaignId,undefined);
  await shot(p,"mismatched-join");
  const cid = (await p.getByRole("link",{name:"Zur Kampagne",exact:true}).getAttribute("href")).split("/").at(-1);
  const mismatch = await fetch(store + "/" + path(fresh) + "?updateMask.fieldPaths=campaignId", {
    method:"PATCH", headers:{Authorization:"Bearer " + a.idToken,"Content-Type":"application/json"},
    body:JSON.stringify({fields:{campaignId:{stringValue:cid}}}),
  });
  assert.equal(mismatch.status,403);
  console.log("PASS mismatch shown and rejected by Firestore rules");
  await p.getByRole("link",{name:/Neuen Charakter erstellen/}).click();
  const linked = await build(p,"QA Campaign Fighter",2014,false);
  c = await char(linked);
  assert(c.features.arrayValue.values.some(f => f.stringValue === "Defense (Fighting Style)"));
  assert.equal(c.ruleset.stringValue,"5e-2014");
  assert.equal(c.campaignId.stringValue,cid);
  const camp = (await read("campaigns/"+cid,a)).fields;
  assert.equal(camp.settings.mapValue.fields.ruleset.stringValue,"5e-2014");
  assert(camp.characterRefs.arrayValue.values.some(r=>r.mapValue.fields.characterId.stringValue===linked));
  await shot(p,"campaign-sheet");
  console.log("PASS separate player inherited 2014 and persisted character + party ref");

  await p.getByRole("tab", { name: "Extras", exact: true }).click();
  for (let i = 0; i < 3; i++) await b(p, "Exhaustion erhöhen").click();
  await p.getByText("Exhaustion 3", { exact: true }).waitFor();
  await p.reload();
  await p.getByText("Exhaustion 3", { exact: true }).waitFor();
  assert.equal(+(await char(linked)).exhaustion.integerValue, 3);
  await p.getByRole("tab", { name: "Aktionen", exact: true }).click();
  const longsword = p.locator(".sh-attack").filter({ has: p.getByText("Longsword", { exact: true }) });
  const str = Math.floor((+c.abilities.mapValue.fields.str.integerValue - 10) / 2);
  assert.equal(await longsword.locator(".sh-roll").first().innerText(), (str + 2 >= 0 ? "+" : "") + (str + 2));
  await shot(p, "2014-exhausted-attacks-mobile");
  await longsword.locator(".sh-roll").first().click();
  // Dice animation is driven by the same event that is persisted to the campaign.
  const overlay = p.locator(".d3-overlay:not(.d3-ph-idle)");
  await overlay.waitFor({ state: "visible" });
  await overlay.waitFor({ state: "hidden", timeout: 12000 });
  await longsword.getByRole("button", { name: /Zweihändig/ }).click();
  await overlay.waitFor({ state: "visible" });
  await overlay.waitFor({ state: "hidden", timeout: 12000 });
  const unarmed = p.locator(".sh-attack").filter({ has: p.getByText("Unarmed Strike", { exact: true }) });
  await unarmed.locator(".sh-roll.dmg").click();
  await overlay.waitFor({ state: "visible" });
  await overlay.waitFor({ state: "hidden", timeout: 12000 });
  const logs = (await read("campaigns/" + cid + "/rollLog", dmAccount)).documents
    .map(d => d.fields).filter(d => d.characterId?.stringValue === linked);
  const swordHit = logs.find(d => d.kind.stringValue === "attack");
  assert.match(swordHit.expression.stringValue, /^2d20kl1/);
  const dice = swordHit.dice.arrayValue.values.map(d => d.mapValue.fields);
  assert.equal(dice.length, 2);
  assert.equal(+dice.find(d => d.kept.booleanValue).value.integerValue, Math.min(...dice.map(d => +d.value.integerValue)));
  assert.match(logs.find(d => d.label.stringValue.includes("zweihändig")).expression.stringValue, /^1d10/);
  assert.equal(+logs.find(d => d.label.stringValue.includes("Unarmed Strike")).total.integerValue, Math.max(0, 1 + str));
  console.log("PASS 2014 saved exhaustion, disadvantaged attack and 3D weapon rolls / campaign log");


  await p.goto(base + "/sheet/" + old);
  for (const level of [2,3,4]) {
    await b(p,"Level Up").click();
    await keepStartingClass(p);
    const modal = p.getByRole("dialog");
    const roll = modal.getByRole("button",{name:/würfeln \(einmalig\)/});
    if(await roll.count()) await roll.click();
    await b(modal,"Weiter").click();
    if(level===3) {
      await modal.getByRole("button",{name:/Champion/}).first().click();
      await b(modal,"Champion wählen").click();
      await b(modal,"Weiter").click();
    }
    if(level===4) {
      await modal.getByRole("button",{name:/\bSTR\b|Stärke/}).first().click();
      await b(modal,"Weiter").click();
    }
    await b(modal,"Weiter").click(); // Feature review
    if(level===4) await shot(p,"level-up-summary");
    await b(modal,"Aufsteigen").click();
    await modal.waitFor({state:"hidden"});
    assert.equal(+(await char(old)).level.integerValue,level);
  }
  c=await char(old);
  assert.equal(c.subclass.stringValue,"Champion");
  assert.equal(+c.abilities.mapValue.fields.str.integerValue, +c.abilityBase.mapValue.fields.str.integerValue+2);
  assert((await read(path(old)+"/history",a)).documents.length>=4);
  console.log("PASS levels 2–4, Champion, +2 STR and history persisted");

  const cleric = await build(p, "QA Life Cleric", 2014, true, "Cleric");
  assert.equal((await char(cleric)).subclass.stringValue, "Life Domain");
  const saved = (await char(cleric)).spells.arrayValue.values.map(v => v.stringValue);
  assert.deepEqual(saved, ["Guidance", "Light", "Mending", "Healing Word"]);
  await p.reload();
  await p.getByRole("tab", { name: "Zauber", exact: true }).click();
  const bless = p.locator(".sh-spell").filter({ has: p.locator(".sh-spell-name").filter({ hasText: /^Bless/ }) });
  await bless.getByTitle("Immer vorbereitet · zählt nicht zum Limit").waitFor();
  await p.getByText(/Vorbereitet 1\/1/).waitFor();
  assert.equal(await bless.count(), 1);
  await shot(p, "2014-life-domain-sheet");
  await b(p, "Zauber verwalten").click();
  await p.getByText("Immer vorbereitet (zählt nicht zum Limit): Bless, Cure Wounds.").waitFor();
  assert.equal(await p.getByRole("checkbox", { name: /^Bless/ }).count(), 0);
  await b(p.getByRole("dialog", { name: "Zauber verwalten" }), "Schließen").click();
  await b(bless, "Cast").click();
  let slotUsed;
  for (let i=0; i<20 && !slotUsed; i++) {
    slotUsed = +(await char(cleric)).slotsUsed?.mapValue.fields["1"]?.integerValue;
    if (!slotUsed) await new Promise(resolve => setTimeout(resolve, 200));
  }
  assert.equal(slotUsed, 1);
  console.log("PASS 2014 Life Domain builder, persisted selected spell count, derived sheet grants and guarded management");

  for (const level of [2,3]) {
    const before = await char(cleric);
    const ordinary = before.spells.arrayValue.values.filter(v => !["Guidance", "Light", "Mending"].includes(v.stringValue)).length;
    const wisMod = Math.floor((+before.abilities.mapValue.fields.wis.integerValue - 10) / 2);
    const need = Math.max(0, Math.max(1, level + wisMod) - ordinary);
    await b(p,"Level Up").click();
    await keepStartingClass(p);
    const modal = p.getByRole("dialog");
    const roll = modal.getByRole("button",{name:/würfeln \(einmalig\)/});
    if (await roll.count()) await roll.click();
    await b(modal,"Weiter").click(); // HP
    await b(modal,"Weiter").click(); // Features
    if (level === 3) {
      await modal.getByText(/Immer vorbereitet .*Lesser Restoration, Spiritual Weapon/).waitFor();
      assert.equal(await modal.locator(".bld-spell-main").filter({ hasText: "Spiritual Weapon" }).count(), 0);
    }
    for (let i=0; i<need; i++) await modal.locator(".bld-spell:not(.on) .bld-spell-main:enabled").first().click();
    await b(modal,"Weiter").click(); // Spells
    if (level === 3) await shot(p, "2014-life-domain-level-up");
    await b(modal,"Aufsteigen").click();
    await modal.waitFor({state:"hidden"});
    assert.equal(+(await char(cleric)).level.integerValue, level);
  }
  await p.reload();
  await p.getByRole("tab", { name: "Zauber", exact: true }).click();
  assert.equal(await p.getByTitle("Immer vorbereitet · zählt nicht zum Limit").count(), 4);
  const namesAtThree = (await char(cleric)).spells.arrayValue.values.map(v => v.stringValue);
  assert(!namesAtThree.includes("Spiritual Weapon") && !namesAtThree.includes("Lesser Restoration"));
  console.log("PASS 2014 level-up persists regular choices and unlocks both level-three Domain spells outside the limit");
  await dm.goto(base+"/rules?tab=species");
  await dm.getByText("Elf",{exact:true}).waitFor();
  await shot(dm,"2024-reference-desktop");
  await p.goto(base+"/rules?tab=species&edition=5e-2014");
  await p.getByText("Hill Dwarf",{exact:true}).waitFor();
  assert.equal(await p.getByText("Elf",{exact:true}).count(),0);
  await shot(p,"2014-reference-mobile");
  console.log("PASS edition reference and zero overflow on phone/desktop");
  const feat = (name, source) => ({name,source,entries:["Local QA fixture."]});
  await p.goto(base + "/content");
  await p.locator("input[type=file]").setInputFiles({
    name:"edition-fixtures.json",mimeType:"application/json",
    buffer:Buffer.from(JSON.stringify({feat:[feat("QA 2014 only","PHB"),feat("QA 2024 only","XPHB"),feat("QA Homebrew","QAHB")]})),
  });
  await p.getByText("3 Einträge importiert.",{exact:true}).waitFor();
  await p.goto(base + "/rules?view=mine&edition=5e-2014");
  await p.getByText("QA 2014 only",{exact:true}).waitFor();
  assert.equal(await p.getByText("QA 2024 only",{exact:true}).count(),0);
  await p.getByText("QA Homebrew",{exact:true}).waitFor();
  await p.getByLabel("Regelwerk").selectOption("5e-2024");
  await p.getByText("QA 2024 only",{exact:true}).waitFor();
  assert.equal(await p.getByText("QA 2014 only",{exact:true}).count(),0);
  await p.getByText("QA Homebrew",{exact:true}).waitFor();
  console.log("PASS signed-in imported packs filter edition; unknown homebrew appears in both");
} finally {
  await browser.close();
}
