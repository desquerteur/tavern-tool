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
