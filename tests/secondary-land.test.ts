import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { localeStore } from "../src/i18n/locale.ts";
import test from "node:test";
import { Timestamp } from "firebase/firestore";
import type { Character } from "../src/lib/types";

const { landChoiceSnapshot, landTerrainPatch } = await import("../src/lib/landPlay.ts");
const { LAND_CIRCLE, revisedLandTrack } = await import("../src/rules/druidLand.ts");
const { pendingEditFields } = await import("../src/lib/pendingEdits.ts");

function secondary(level = 3) {
  return {
    id: "sheet", ownerId: "owner", campaignId: "party", ruleset: "5e-2024",
    className: "Fighter", subclass: "Champion", level: 10,
    progression: {
      order: ["Fighter", "Druid", "Wizard"], last: "Wizard", levels: { Fighter: 9 - level, Druid: level, Wizard: 1 },
      secondary: {
        Druid: { subclass: LAND_CIRCLE, spells: ["Guidance"], features: ["Magician"], landTerrain: "Arid" },
        Wizard: { spells: ["Light"], features: [] },
      },
    },
  } as Character;
}

function released() {
  return { ...secondary(), landRestAt: Timestamp.fromMillis(10), landRestCampaign: "party" };
}

test("terrain eligibility follows the Druid track, not character level or primary subclass", () => {
  const c = secondary();
  const track = revisedLandTrack(c);
  assert.equal(track?.className, "Druid");
  assert.equal(track?.level, 3);
  assert.equal(track?.landTerrain, "Arid");
  const other = secondary();
  other.progression!.secondary.Druid.subclass = "Other";
  for (const invalid of [secondary(2), other, { ...c, ruleset: "5e-2014" as const }]) {
    assert.equal(revisedLandTrack(invalid), undefined);
    assert.throws(() => landTerrainPatch(invalid, landChoiceSnapshot(invalid), "Polar", true));
  }
  assert.throws(() => landTerrainPatch(c, landChoiceSnapshot(c), "Forest", true));
  assert.equal(revisedLandTrack({ ...c, ruleset: undefined })?.level, 3);
});

test("long rest changes only current secondary terrain; no free secondary fill or change", () => {
  const c = secondary();
  const expected = landChoiceSnapshot(c);
  c.progression!.secondary.Wizard.spells.push("Shield");
  c.progression!.secondary.Druid.preparedSpells = ["Healing Word"];
  const before = structuredClone(c);
  const after = structuredClone(c);
  after.progression!.secondary.Druid.landTerrain = "Polar";
  assert.deepEqual(landTerrainPatch(c, expected, "Polar", true), { progression: after.progression });
  assert.deepEqual(landTerrainPatch(c, expected, "Arid", true), {});
  assert.deepEqual(c, before);
  assert.throws(() => landTerrainPatch(c, expected, "Polar", false), /Freigabe/);
  delete c.progression!.secondary.Druid.landTerrain;
  assert.throws(() => landTerrainPatch(c, landChoiceSnapshot(c), "Polar", false), /Freigabe/);
  assert.deepEqual(landTerrainPatch(c, landChoiceSnapshot(c), "Polar", true), { progression: after.progression });
});

test("one DM release can be consumed even when keeping the terrain; neither path can replay it", () => {
  const c = released();
  const expected = landChoiceSnapshot(c);
  for (const resting of [false, true]) {
    assert.deepEqual(landTerrainPatch(c, expected, "Arid", resting), { landRestCampaign: null });
    const patch = landTerrainPatch(c, expected, "Polar", resting);
    assert.equal(patch.landRestCampaign, null);
    assert.equal(patch.progression?.secondary.Druid.landTerrain, "Polar");
    assert.equal(Object.hasOwn(patch, "landTerrain"), false);
    const saved = { ...c, ...patch };
    assert.throws(() => landTerrainPatch(saved, expected, "Tropical", false), /nicht mehr aktuell/);
    assert.throws(() => landTerrainPatch(saved, landChoiceSnapshot(saved), "Tropical", false), /Freigabe/);
  }
  for (const invalid of [{ ...c, landRestAt: undefined }, { ...c, landRestCampaign: "other" }]) {
    assert.throws(() => landTerrainPatch(invalid, landChoiceSnapshot(invalid), "Polar", false), /Freigabe/);
  }
});

test("a dialog is bound to the target, class levels, terrain, and exact campaign release", () => {
  const c = released();
  const expected = landChoiceSnapshot({ ...c, id: undefined }, "sheet");
  const changed = released();
  changed.progression!.secondary.Druid.landTerrain = "Temperate";
  for (const stale of [changed, { ...c, id: "other" }, { ...c, ownerId: "other" }, { ...c, campaignId: "other" },
    { ...c, progression: secondary(4).progression }, { ...c, subclass: "Other" }, { ...c, level: 11 },
    { ...c, landRestCampaign: null }, { ...c, landRestAt: Timestamp.fromMillis(11) }]) {
    assert.throws(() => landTerrainPatch(stale, expected, "Polar", true), /nicht mehr aktuell/);
  }
});

test("primary multiclass retains root terrain and first-choice repair; legacy cannot swap", () => {
  const primary: Character = { ...secondary(), className: "Druid", subclass: LAND_CIRCLE,
    progression: { order: ["Druid", "Fighter"], levels: { Druid: 3, Fighter: 7 }, last: "Fighter",
      secondary: { Fighter: { features: [], spells: [] } } } };
  assert.equal(revisedLandTrack(primary)?.level, 3);
  assert.deepEqual(landTerrainPatch(primary, landChoiceSnapshot(primary), "Polar", false), { landTerrain: "Polar" });
  const legacy: Character = { ...primary, ruleset: "5e-2014" };
  assert.deepEqual(landTerrainPatch(legacy, landChoiceSnapshot(legacy), "Forest", false), { landTerrain: "Forest" });
  legacy.landTerrain = "Forest";
  for (const resting of [false, true]) {
    assert.throws(() => landTerrainPatch(legacy, landChoiceSnapshot(legacy), "Coast", resting));
  }
});

test("a queued Builder edit cannot consume a release after multiclassing", ctx => {
  const pendingEdit = { changes: { landRestCampaign: null }, at: 1, by: "owner", byName: "Owner" };
  const current = { ...released(), pendingEdit };
  const previous = localeStore.get();
  ctx.after(() => localeStore.choose(previous));
  for (const locale of ["de", "en", "de"] as const) {
    localeStore.choose(locale);
    assert.throws(() => pendingEditFields(current, pendingEdit, "owner"),
      locale === "de" ? /Stufenaufstieg mit Klassenkombination veraltet/ : /out of date after a multiclass level-up/);
  }
  assert.equal(current.landRestCampaign, "party");
});
