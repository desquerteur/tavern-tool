import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { localeStore } from "../src/i18n/locale.ts";
import test from "node:test";

const { addHunterChoices, hunterGroups, hunterOptionSummary, hunterPick, revisedHunter } = await import("../src/rules/rangerHunter.ts");
const { hunterChoiceResult } = await import("../src/lib/hunterPlay.ts");
const { rules2014 } = await import("../src/rules/2014/index.ts");
const legacy = { ruleset: "5e-2014", className: "Ranger", subclass: "Hunter", level: 15 } as const;
const revised = { ...legacy, ruleset: "5e-2024" } as const;

test("SRD 5.1 unlocks four permanent sets; SRD 5.2.1 unlocks only two revised sets", ctx => {
  for (const [level, count] of [[2, 0], [3, 1], [6, 1], [7, 2], [10, 2], [11, 3], [14, 3], [15, 4], [20, 4]]) {
    assert.equal(hunterGroups({ ...legacy, level }).length, count);
    assert.equal(hunterGroups({ ...revised, level }).length, Math.min(2, count));
  }
  assert.deepEqual(hunterGroups(legacy).map(g => g.options.length), [3, 3, 2, 3]);
  assert.deepEqual(hunterGroups(revised).map(g => g.options), [
    ["Colossus Slayer", "Horde Breaker"], ["Escape the Horde", "Multiattack Defense"],
  ]);
  assert.equal(hunterGroups({ ...legacy, className: "Fighter" }).length, 0);
  assert(!revisedHunter(legacy));
  assert(revisedHunter({ ...revised, ruleset: undefined }));
  assert.match(rules2014.featuresFor("Ranger", 15, "Hunter").find(f => f.name === "Multiattack")!.summary, /Whirlwind Attack/);
  const previous = localeStore.get();
  ctx.after(() => localeStore.choose(previous));
  for (const locale of ["de", "en", "de"] as const) {
    localeStore.choose(locale);
    assert.match(hunterOptionSummary("Multiattack Defense", legacy.ruleset), locale === "de" ? /[+]4 RK/ : /[+]4 AC/);
    assert.match(hunterOptionSummary("Multiattack Defense", revised.ruleset),
      locale === "de" ? /Nachteil auf weitere Angriffswürfe/ : /disadvantage on further attack rolls/);
  }
});

test("Progression fills gaps only; downgrade/rebuild keeps dormant choices", () => {
  const saved = { prey: "Giant Killer" } as const;
  const draft = { prey: "Colossus Slayer", defense: "Steel Will", multiattack: "Volley", superiorDefense: "Evasion" } as const;
  assert.deepEqual(addHunterChoices({ ...legacy, level: 11 }, saved, draft), { prey: "Giant Killer", defense: "Steel Will", multiattack: "Volley" });
  assert.deepEqual(addHunterChoices({ ...legacy, subclass: undefined }, saved, draft), saved);
  assert.equal(hunterPick(hunterGroups(revised)[0], saved), undefined);
});

test("Revised rest swaps both groups optionally; repair cannot alter a chosen option", () => {
  type Character = import("../src/lib/types").Character;
  const c = { ...revised, hunterChoices: { prey: "Horde Breaker" } } as Character;
  const draft = { prey: "Colossus Slayer", defense: "Escape the Horde" } as const;
  assert.deepEqual(hunterChoiceResult(c, draft, "short"), draft);
  assert.deepEqual(hunterChoiceResult(c, {}, "long"), c.hunterChoices);
  assert.deepEqual(hunterChoiceResult(c, draft, "repair"), { ...draft, prey: "Horde Breaker" });
  assert.throws(() => hunterChoiceResult(c, {}, "repair"));
  assert.throws(() => hunterChoiceResult({ ...legacy } as Character, draft, "long"));
});

test("an older 2014 ruleset tag retains all four Hunter choices and their original effects", () => {
  const alias = { ...legacy, ruleset: "2014" } as unknown as typeof legacy;
  assert.deepEqual(hunterGroups(alias), hunterGroups(legacy));
  assert.equal(revisedHunter(alias), false);
  for (const group of hunterGroups(legacy)) {
    for (const option of group.options) {
      assert.equal(hunterOptionSummary(option, alias.ruleset), hunterOptionSummary(option, legacy.ruleset));
    }
  }
});
