var e=`# Reporting bugs and suggesting ideas\r
\r
Use [GitHub Issues](https://github.com/Azgaar/Fantasy-Map-Generator/issues) for bugs, [Ideas discussions](https://github.com/Azgaar/Fantasy-Map-Generator/discussions/categories/ideas) for feature suggestions, and [Q&A discussions](https://github.com/Azgaar/Fantasy-Map-Generator/discussions/categories/q-a) for questions about using the generator. Development is tracked on the [FMG dev board](https://github.com/users/Azgaar/projects/3).\r
\r
You can also get help in the [FMG Discord server](https://discord.com/invite/X7E84HU): use \`#fmg-bugs\` for problems and \`#fmg-suggestions\` for ideas. If the FMG Assistant's reporting commands are available, \`/bug\` and \`/idea\` open a report form; a moderator reviews it before anything is submitted to GitHub. See [Reporting through Discord](#reporting-through-discord) below.\r
\r
## Report a bug\r
\r
Search [existing issues](https://github.com/Azgaar/Fantasy-Map-Generator/issues?q=is%3Aissue) first, including closed ones. If the same problem is already open, add your reproduction details there. If a closed problem happens again on a newer version, link the old issue and explain what still fails.\r
\r
Open the [bug report form](https://github.com/Azgaar/Fantasy-Map-Generator/issues/new?template=bug_report.yml). Include:\r
\r
- A specific title describing what fails.\r
- The steps you took, what you expected, and what actually happened. Say whether it happens every time or only sometimes.\r
- The FMG version shown in the page title/loading screen, your browser and version, your operating system, and whether you use the website or an installed app.\r
- The affected \`.map\` file in a ZIP archive when the problem depends on a saved map; a screenshot and the exact error text also help.\r
- The closest Theme, or **Not sure** if none fits.\r
\r
If practical, try a private/incognito window or another browser and include the result. Keep a copy of your map before troubleshooting; you do not need to erase browser storage or reproduce the problem in every browser to report it.\r
\r
Example wording (illustrative, not a claim about a current bug):\r
\r
\`\`\`text\r
Title: A burg name reverts after saving and loading the map\r
Version/system: [FMG version], [browser and version], [OS], website\r
Steps:\r
1. Load the attached map.\r
2. Rename the burg Northport to Southport in its editor.\r
3. Save to machine, reload the page, and load that saved file.\r
Expected: The burg is still called Southport.\r
Actual: It is called Northport again. This happens on each attempt.\r
Theme: Burgs & Population\r
Attachments: map.zip and a screenshot of the name before saving.\r
\`\`\`\r
\r
## Suggest an idea\r
\r
Search [Ideas discussions](https://github.com/Azgaar/Fantasy-Map-Generator/discussions/categories/ideas), [issues](https://github.com/Azgaar/Fantasy-Map-Generator/issues), and the [dev board](https://github.com/users/Azgaar/projects/3) before opening a new suggestion. Upvote an existing idea and add your use case if it covers the same need.\r
\r
Use the [new idea form](https://github.com/Azgaar/Fantasy-Map-Generator/discussions/new?category=ideas). Describe one proposal, the problem it solves, an example of how you would use it, and any current workaround. Choose the closest Theme or **Not sure**. You do not need to estimate its implementation size or set its priority.\r
\r
Example wording:\r
\r
\`\`\`text\r
The idea: Let me group journeys by campaign in the Journeys Overview.\r
Why: I run two campaigns on one map and want to see only the journeys\r
for the campaign I am preparing. I currently prefix every journey name.\r
Example: Select “Northern campaign” to show that group's journeys.\r
Theme: Routes & Roads\r
\`\`\`\r
\r
Votes help maintainers understand demand; they do not guarantee implementation or a release date. Maintainers decide which ideas become implementation issues. If an idea already links to an issue, follow that issue for development progress instead of submitting a duplicate.\r
\r
## Report a wrong translation\r
\r
Interface translations are written with AI and corrected from user reports. If a label, tooltip or message reads wrong in your language, open a [GitHub issue](https://github.com/Azgaar/Fantasy-Map-Generator/issues/new?template=bug_report.yml) or post in \`#fmg-bugs\` on Discord. Include:\r
\r
- The language and where the text appears (the tab, editor or dialog).\r
- The text as it is shown, and your correction.\r
- The English text: switch the _Language_ in Options to English and reload to see it (required!).\r
\r
Map content — generated names, legends and notes — is not translated, so English there is expected. Rename it in the editors.\r
\r
## Reporting through Discord\r
\r
- Use \`/bug\` to open a bug-report form or \`/idea\` to open an idea form, **when those FMG Assistant commands are available**.\r
- On an existing message, the message menu's **Apps** section may offer **Report this as a bug** or **Report this as an idea**. These open the same forms, prefilled with the message text; check the details before submitting.\r
- Reports wait for moderator review. A moderator can approve, edit, or reject them. An approved report may create a GitHub issue/discussion or add details to an existing item if it is a duplicate.\r
- A pending report is not yet a GitHub issue. Use the resulting GitHub link to follow progress. If you are unsure whether a report was submitted, ask a moderator before filing it again.\r
- If the commands are missing or reporting is unavailable, use the GitHub forms linked above. If you cannot use GitHub, post the same details in \`#fmg-bugs\` or \`#fmg-suggestions\` and ask a moderator for help.\r
\r
\`/ask\`, mentioning the assistant, using the in-app help assistant, or describing a problem in ordinary chat does **not** by itself submit a GitHub report. An assistant answer is advice, not confirmation that a bug has been filed, a fix has shipped, or a feature has been approved.\r
\r
## Ask for help\r
\r
If you are unsure whether something is a bug or an existing feature, ask in [Q&A](https://github.com/Azgaar/Fantasy-Map-Generator/discussions/new?category=q-a), use \`/ask\` in Discord, or ask the community. Include what you are trying to do and where you got stuck. You can turn a confirmed problem into a bug report afterward.\r
`;export{e as default};