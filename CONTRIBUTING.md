# Contributing to Tavern Tool

Tavern Tool is built with and for its community. Ideas from players and DMs shape development;
there is no promise that every request will be built or accepted.

## Ideas and bug reports

Please use **Feedback** in the app first: beside the profile on desktop, or in the
menu on mobile. Choose a bug report or feature request. Include the rules edition,
what you expected, what happened and short reproduction steps where relevant.
You can dictate in a supported browser and attach a screenshot after redacting it.
Your own reports and their status are available under Profile → Mein Feedback.

Feedback is private to the submitting user and the admin, not a public GitHub
issue. Never include passwords, tokens or other people's private campaign data.
Review screenshots before sending; black out anything unrelated to the report.

## Code, documentation and tests

- Start with a focused change. For large changes, discuss the idea through feedback
  before investing substantial implementation time so the scope can be agreed.
- Follow `style.md`. Keep code, comments, commits and documentation in English;
  user-facing interface text is German, with appropriate English rule terms.
- Use openly licensed material only. Bundle only the permitted SRD 5.1 / SRD 5.2
  content, preserve CC-BY attribution, and retain third-party license notices.
  Do not submit copyrighted book text, proprietary assets or private content packs.
- Test the affected flows, including phone layouts and both editions where relevant.
  Run `npm run build` and the relevant unit tests. Changes to Firestore access need
  `npm run test:rules` and tests for both allowed and denied access. Use isolated
  emulator data, never another player's campaign.
- Keep secrets, credentials, feedback screenshots, backups and generated test data
  out of commits. Explain what changed and how it was verified in the pull request.

## Licensing

Please submit code contributions under the repository's existing MIT license and
keep applicable notices. SRD and third-party material keep their own licenses.
This contribution guidance does not change existing licenses.

## Bilingual changes

All visible changes ship together in German and English. Use `tr("Deutsch", "English")`
from `src/i18n/locale.ts` at render time for UI, accessible names, errors and empty states.
Translate full sentences, including plurals, not isolated words assembled in one language's order.
Use `formatLocale()` for dates and numbers. Include the active locale in memo dependencies.
Keep stable English rule keys in storage and logic. Translate official labels via `term`,
summaries via `summaryText` and spell names via `spellName`, passing the correct edition.
Only render `spellText` / `itemText` display copies; they lazily load German rule bodies and must
not be saved or used as selection values. Never translate player text or custom content.

To fix a translation, edit the corresponding pair or the edition-specific glossary entry;
correct PDF-derived data in the extractor or mapping, not by hand in generated JSON.
Run `npm run check:locales`: it catches untranslated JSX, obvious missing string pairs,
missing reference keys and source mismatches. It cannot judge prose, runtime labels or layout.
Exercise the changed route in both languages at phone and desktop widths and switch mid-form.
Preserve existing selections, keyboard navigation and user-entered values.

For a production preview, run `node scripts/bilingual-layout.mjs http://127.0.0.1:4173 <out>`
and `node scripts/official-srd-e2e.mjs http://127.0.0.1:4173 <out>` with a local preview listening there.
For authenticated switching, run `node scripts/bilingual-e2e.mjs <out>` with the isolated demo-tavern
Auth and Firestore emulators and Vite on loopback port 8080 with `VITE_USE_EMULATOR=1`.
