import assert from "node:assert/strict";
import test from "node:test";
import { FEATS, STYLE_ALTERNATIVES } from "../src/data/feats";
import { localeStore } from "../src/i18n/locale";
import { summaryText } from "../src/i18n/summaries";
import { loadRules } from "../src/rules";
import { metaOptions } from "../src/rules/metamagic";

for (const edition of ["5e-2014", "5e-2024"] as const) {
  test(edition + ": every built-in summary has clean German and English display text", async t => {
    const initial = localeStore.get();
    t.after(() => localeStore.choose(initial));
    const rules = await loadRules(edition);
    const sources = new Set([rules.exhaustionText]);
    for (const option of [...rules.feats, ...rules.conditions, ...metaOptions(edition)]) sources.add(option.summary);
    for (const feat of rules.feats) if (feat.prerequisite) sources.add(feat.prerequisite);
    if (edition === "5e-2024") {
      for (const option of [...FEATS, ...Object.values(STYLE_ALTERNATIVES)]) sources.add(option.summary);
    }
    for (const c of rules.classes) {
      for (const sub of [undefined, rules.subclassOf(c.name)]) {
        for (let level = 1; level <= 20; level++) {
          for (const feature of rules.featuresFor(c.name, level, sub)) sources.add(feature.summary);
        }
      }
    }

    t.diagnostic(sources.size + " distinct inputs, including prerequisites and sheet hints");
    for (const source of sources) {
      localeStore.choose("en");
      const en = summaryText(source, edition);
      localeStore.choose("de");
      const de = summaryText(source, edition);
      assert.ok(de.trim() && en.trim(), source);
      assert.notEqual(de, en, "Missing translation: " + source);
      assert.doesNotMatch(de, /\b(?:Advantage|Disadvantage|Checks?|Saves?|Speed|Actions?|Spells?|Slots?|Skills?|Resistance|Proficiency|Initiative rolls|Cantrips?|Short Rest|Long Rest|HP|AC|ft)\b/i);
      assert.doesNotMatch(en, /[äöüß]|\b(?:auf|und|oder|mit|eine?|bei|gegen|Stufe|Wirkzeit|Zauber|Rast)\b/i);
    }
  });
}

test("summaryText switches language immediately and preserves unknown or edited text", t => {
  const initial = localeStore.get();
  t.after(() => localeStore.choose(initial));
  const source = "Zwei Angriffe pro Attack Action.";
  for (const language of ["de", "en", "de"] as const) {
    localeStore.choose(language);
    assert.match(summaryText(source), language === "de" ? /zweimal angreifen/ : /Attack twice/);
    for (const custom of ["", "constructor", "__proto__", "My custom rule", " " + source, source + " (Hausregel)"]) {
      assert.equal(summaryText(custom), custom);
    }
  }
});
