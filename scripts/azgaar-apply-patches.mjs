// Re-applies and verifies Tavern Tool's patches to the vendored Azgaar build in public/azgaar/ (idempotent).
// Run from the repo root after replacing public/azgaar with a new upstream build:
//   node scripts/azgaar-apply-patches.mjs          apply + verify
//   node scripts/azgaar-apply-patches.mjs --check  verify only, change nothing (exit 1 on a problem)
// Every patch is listed in AZGAAR-PATCHES.md (numbers below refer to that table).
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";

const checkOnly = process.argv.includes("--check");
const dir = "public/azgaar";
const index = `${dir}/index.html`;
const problems = [];
const note = (msg) => console.log(`  ${msg}`);
const problem = (msg) => { problems.push(msg); console.log(`! ${msg}`); };

if (!existsSync(index)) throw new Error(`${index} not found – run from the repo root`);

// 1: index.html loads our stylesheet and bridge
const MARK = "<!-- tavern-tool -->";
const TAG = `${MARK}<link rel="stylesheet" href="./tavern/tavern.css" /><script src="./tavern/tavern-bridge.js" defer></script>`;
let html = readFileSync(index, "utf8");
if (html.includes(TAG)) {
  note("1 index.html: already patched");
} else if (checkOnly) {
  problem("1 index.html: the tavern-tool line is missing or outdated");
} else {
  // drop an older variant of our line, then add the current one
  html = html.split(/\r?\n/).filter((line) => !line.includes(MARK)).join("\n");
  if (!html.includes("</head>")) throw new Error("index.html has no </head>");
  html = html.replace("</head>", `    ${TAG}\n  </head>`);
  writeFileSync(index, html);
  note("1 index.html: stylesheet + bridge line added");
}

// 2, 3: our files are in place (they live in git; a replaced folder loses them)
for (const f of ["tavern/tavern-bridge.js", "tavern/tavern.css", "TAVERN_TOOL.md", "LICENSE"]) {
  if (existsSync(`${dir}/${f}`)) note(`2/3 ${f}: present`);
  else problem(`${dir}/${f} is missing – restore it with: git checkout -- ${dir}/${f}`);
}

// 4: the service worker is our self-unregistering stub
const SW_STUB = `// Tavern Tool: upstream's offline service worker is not shipped; this stub removes any registered copy.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', () => self.registration.unregister());
`;
const sw = existsSync(`${dir}/sw.js`) ? readFileSync(`${dir}/sw.js`, "utf8") : "";
if (sw.includes("registration.unregister()") && !sw.includes("caches.open")) note("4 sw.js: stub in place");
else if (checkOnly) problem("4 sw.js is not the self-unregistering stub");
else { writeFileSync(`${dir}/sw.js`, SW_STUB); note("4 sw.js: replaced by the self-unregistering stub"); }

// 5: no web app manifest
if (!existsSync(`${dir}/manifest.webmanifest`)) note("5 manifest.webmanifest: absent");
else if (checkOnly) problem("5 manifest.webmanifest is present");
else { rmSync(`${dir}/manifest.webmanifest`); note("5 manifest.webmanifest: removed"); }

// What the bridge and the panel rely on in upstream's markup and bundles
const bundles = readdirSync(dir).filter((f) => f.endsWith(".js")).map((f) => readFileSync(`${dir}/${f}`, "utf8"));
const inBuild = (needle) => html.includes(needle) || bundles.some((b) => b.includes(needle));
for (const id of ["optionsContainer", "options", "optionsTrigger", "optionsHide", "styleTab", "toolsTab", "dialogs", "sticked", "collapsible"]) {
  if (!html.includes(`id="${id}"`)) problem(`index.html no longer has #${id} (used by tavern-bridge.js / tavern.css)`);
}
for (const needle of ["dialog-window", "dialog-content", "dialog-titlebar", "map:generated", "fmg-locks", "fmg-options", "StylePresetsEditor", "exportToPng", "exportToSvg", "prepareMapData", "uploadMap"]) {
  if (!inBuild(needle)) problem(`the build no longer contains "${needle}" (see AZGAAR-PATCHES.md › What the panel uses)`);
}
const control = readFileSync("src/lib/azgaarControl.ts", "utf8");
const buttonIds = [...new Set([...control.matchAll(/btn:\s*"([^"]+)"/g)].map((m) => m[1]))];
const missing = buttonIds.filter((id) => !inBuild(`id="${id}"`));
if (missing.length) problem(`menu buttons missing in this build: ${missing.join(", ")} – update src/lib/azgaarControl.ts`);
else note(`${buttonIds.length} menu button ids of src/lib/azgaarControl.ts found in the build`);

// The pinned version string AzgaarMap.tsx writes to localStorage must match upstream.
const pinned = readFileSync(`${dir}/TAVERN_TOOL.md`, "utf8").match(/Upstream version \| ([\d.]+)/)?.[1];
const inApp = readFileSync("src/components/AzgaarMap.tsx", "utf8").match(/AZGAAR_VERSION = "([\d.]+)"/)?.[1];
if (pinned && !inBuild(`\`${pinned}\``) && !inBuild(`"${pinned}"`)) problem(`TAVERN_TOOL.md pins ${pinned}, but the build does not contain that version string`);
if (pinned !== inApp) problem(`TAVERN_TOOL.md pins ${pinned}, AZGAAR_VERSION in src/components/AzgaarMap.tsx is ${inApp}`);
else note(`version ${pinned} pinned in TAVERN_TOOL.md and AzgaarMap.tsx`);

console.log(problems.length ? `\n${problems.length} problem(s) – see above.` : "\nAll patches applied and verified.");
process.exit(problems.length ? 1 : 0);
