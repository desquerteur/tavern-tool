var e=`# Configuration\r
\r
There is **one configuration object**. \`options\` holds everything the user can set, in three\r
sections with one storage location, one schema and one model:\r
\r
| Section              | Answers                                  | In the \`.map\`?                          |\r
| -------------------- | ---------------------------------------- | --------------------------------------- |\r
| \`options.map\`        | what is true about the map on screen     | yes — it _is_ the file's settings block |\r
| \`options.generation\` | what to ask the generators for next time | never                                   |\r
| \`options.app\`        | how this browser behaves                 | never                                   |\r
\r
The whole object lives in \`localStorage\` under \`fmg-options\`, except the sections that outgrow its few megabytes:\r
\`options.map.customIcons\` and \`options.map.nameBases\`, kept in IndexedDB under \`fmg-custom-icons\` and \`fmg-namebases\`.\r
\`Options.fromIndexedDB\` reads them at boot, after \`Options.restore\`, and neither is written before its read succeeds,\r
so a database that cannot open never loses what it holds. A full storage keeps what it last held and tells the user\r
once a session, as the \`.map\` file still holds the map's own; any other failure to save throws, naming what was not saved.\r
\`options.map\` is also, byte for\r
byte, what a \`.map\` file stores in its settings block: saving writes that object and loading\r
replaces it, so the two cannot drift apart. There is no second object and no conversion.\r
\r
\`options.map\` is [map config](./architecture.md#two-scopes-of-configuration) and is serialized to\r
\`map.facts\` beside \`meta\`, \`layers\`, \`style\` and \`data\` — see\r
[future-data-model.md](./future-data-model.md).\r
\r
The shape is \`options-schema.ts\` and the model is \`options-model.ts\`; this page is why they look\r
the way they do, not a copy of what they contain.\r
\r
---\r
\r
## Principles\r
\r
1. **Options are primary.** Every value the UI shows and every value the app reads is in\r
   \`options\`. A \`.map\` file is where one of its sections is written down, not a second store the\r
   app keeps in step.\r
2. **A section decides a lifetime, not a panel.** \`map\` is replaced by every load and\r
   re-established by every generation; \`generation\` and \`app\` outlive both.\r
3. **\`generation\` holds requests; \`map\` holds what happened.** Where a request and a result both\r
   exist they are different values in different sections with different names. Never two copies of\r
   one value, and never two forms of one — a density step and the cell count it stands for are the\r
   same request said twice, so only the step is stored.\r
4. **A value belongs in \`map\` if and only if the map cannot be operated correctly without it.**\r
5. **The model is the store.** \`options\` is the ambient object the model declares, written\r
   plainly — \`options.map.units.area.unit = …\` — because a value takes effect where it is written.\r
   What remembers it is \`Options.save()\` (debounced) or \`Options.persist()\` for the few places that\r
   must not wait: boot, reset, and the end of a generation or a load.\r
6. **Validate at the boundary and replace, never merge.** Anything arriving from \`localStorage\` or\r
   a \`.map\` is parsed against the schema before it is adopted, and adoption swaps the section\r
   wholesale. Merging lets one map inherit another's values.\r
7. **The panel is a view.** Reading or writing a configuration value never requires a panel to be\r
   open, and the DOM is never the source of truth.\r
\r
---\r
\r
## The test\r
\r
> Does anything other than a deliberate regeneration of that element need this value?\r
\r
If yes, it belongs in \`map\`. If the only reader is the generator that produces the element, and\r
that generator only runs when the user asks for it, it is a **request** and belongs in\r
\`generation\`. The distinction that matters is **regeneration** (the user asks for a new version of\r
something and accepts current settings) versus **recalculation and rendering** (the map must keep\r
behaving like itself).\r
\r
| Value                | Read by                                                | Section      |\r
| -------------------- | ------------------------------------------------------ | ------------ |\r
| \`states.growthRate\`  | only the states generator, whenever it is asked to run | \`generation\` |\r
| heightmap template   | the generators that raise the terrain, while they run  | \`generation\` |\r
| \`cultures.set\`       | marker generation branches on it long after generation | \`map\`        |\r
| \`names.mode\`         | every name given after generation, renames included    | \`map\`        |\r
| \`coastline\`          | building a feature path at render time                 | \`map\`        |\r
| \`relief.rules\`       | re-placing a pool's relief long after generation       | \`map\`        |\r
| \`graph.width/height\` | every latitude, longitude and full-map cover           | \`map\`        |\r
| 3D erosion detail    | the 3D renderer, this session only                     | \`app\`        |\r
\r
Counts, rates, ratios and varieties are spent when the generator runs, so they are rarely map\r
values. What survives is what **other** things read: \`cultures.set\` is in \`map\` and\r
\`cultures.growthRate\` is not, because marker and name generation still branch on the set long after\r
the cultures are drawn. And what produced something is not what describes it — the heightmap\r
template raised the terrain and is never consulted again.\r
\r
---\r
\r
## The three sections\r
\r
**\`options.map\`** is cell-independent map data: the seed, the graph extent, where the map sits on\r
the globe and the climate that produced its per-cell values, the culture set, lore, units, the\r
style preset, the definition sets, the coastline settings the renderer reads, the relief rules, and \`viewOnly\`\r
when the file opens for browsing only (written only by a view-only save). Everything keyed by cell lives in \`data\`\r
instead.\r
\r
Some of it is **derived** — \`geography.coordinates\` is computed from \`mapSize\`, \`latitude\`,\r
\`longitude\` and the aspect ratio. A derived value is re-derived **the moment any of its inputs\r
changes**, not when someone needs the result, which is what makes the stored value trustworthy. It\r
is serialized, and a load takes it as the file gives it; a file too old to carry it gets one\r
computed on load. A derived value must stay recomputable, so nothing is lost if the cache is\r
dropped.\r
\r
**\`options.generation\`** is the requests: the graph to build, entity counts, ratios, rates and\r
varieties, culture set and template for the next map. Note the deliberate pair —\r
\`generation.graph.{width,height,density}\` is the graph asked for and \`map.graph.{width,height,points}\`\r
is the one that was built. Changing the request does not touch the map on screen. World-position\r
requests are nullable: \`null\` means automatic, a number fixes that input, and the resolved numbers\r
land in \`map.geography\`, which keeps lock handling out of terrain generation.\r
\r
**\`options.app\`** is the preferences: they take effect immediately and generate nothing.\r
Two rules keep the boundary sharp. **"Show all regardless of zoom" is a preference** —\r
\`labels.showAll\` turns off zoom culling for this browser; the map's own typography lives in the\r
style record. And **a preference the user has not set\r
is \`null\`, not a guess** — interface size follows the screen and the viewport follows the window\r
until someone chooses otherwise, so a control's reset writes \`null\` rather than today's number.\r
One value lives here for the session only: \`app.mode\`, the edit mode the user is in (\`"heightmap"\`,\r
\`"paint"\`, \`"addState"\`…, or \`null\`). While it is set, other editors, saving, loading and regeneration\r
stay off. It is never written to localStorage, so a reload always starts outside any mode.\r
\r
**Debugging** is a preference too: \`app.debug\` lists the diagnostics this browser has on (\`DEBUG_MODES\`\r
in \`utils/logger.ts\`: \`economy\`, \`temperature\`, \`cloud\`), checked under Debugging in the Advanced options\r
and handed to \`log.setDebug\` on boot and on every change; code asks \`log.debug.<mode>\`. A diagnostic may\r
change the view and create data of its own (console output, an in-memory record such as \`EconomyDebug\`,\r
extra rows in a dialog), but it must **never** change the \`.map\` file: not a value, not a key, not its\r
structure. What it records lives outside \`pack\` and \`options.map\`, so a map saved with every diagnostic\r
on is the same file as one saved with none, which makes turning one on always safe. A new diagnostic\r
is a new entry in \`DEBUG_MODES\` with a label and tip in the Advanced options, under the same rule.\r
\r
The **viewport** is the clearest case of the last rule, and the one most often confused with the\r
extent: the extent is the coordinate space the map's geometry lives in, fixed for the life of its\r
graph and asked for before the map exists; the viewport is the screen window onto it.\r
\r
Neither bounds the other; the **zoom floor** is what reconciles them, and it is derived from the\r
two rather than configured: \`max(viewport.width / extent.width, viewport.height / extent.height)\`,\r
rounded up. A map opened on a screen bigger than the one it was made on is scaled up until it\r
covers the window; a map bigger than the window zooms out below 1 until it fits. Either way there\r
is never canvas beside the map, and a map opens at that floor - the fitted view - whatever window\r
size it was saved on.\r
\r
\`app.zoomExtent.min\` is therefore a derived value the canvas writes and the panel displays, not a\r
request the user makes: it is recomputed whenever the viewport or the extent changes. Typing a\r
value into the control still applies it, and it stands until the next fit re-derives it.\r
\r
### The definition sets\r
\r
Military unit types, transport types, development eras, burg groups, label groups, goods, name bases, the custom icons\r
and the coastline settings sit in \`options.map\` however much they look like user settings, because **entities\r
point at them by name or id**: a set that travels separately from its entities opens a map with unresolved\r
references. Eras are read by level rather than pointed at, and travel with the map so it shows the names it was\r
made with.\r
\r
They are also the set the **next** map starts from: they survive a refresh because they are in\r
\`options\`, and \`Options.randomize()\` carries them across explicitly while resetting everything else\r
in \`options.map\`. A set is never empty — the boundary repairs one that arrives empty from the\r
module that owns it, because a label type with no group draws no labels. The custom icons are the\r
exception: a map may carry none. So are the name bases.\r
\r
The next map keeps the goods whole, with one exception: \`Goods.clearEntityMultipliers\` drops multipliers keyed by\r
one map's culture, state, religion or zone ids. Goods feed population, so a changed catalogue changes what a seed generates.\r
They also keep old tuning across releases until the user restores the defaults. Files before v1.157.0 keep goods\r
in record 41, which \`load.ts\` moves to \`options.map.goods\`. Goods may be empty until \`Goods.generate\` restores the\r
defaults.\r
\r
\`nameBases\` holds only the bases the user added or edited, each in full. The built-in ones come with the app and are\r
never stored: they are large, and a stored copy would miss what later releases add to them. A base under the id of a\r
built-in one stands in its place; \`NameBases.all\` gives the whole list. Files before v1.160.0 keep bases in record 31,\r
which the migration moves here.\r
\r
### Locks\r
\r
A lock pins a value so a new map does not re-roll it. It stores **the value**, in a store of its\r
own: \`options.map\` is replaced wholesale by every load and every generation, so a pin that named\r
only a key would not survive one. Lock keys are a stable UI vocabulary independent of the object\r
paths — renaming one invalidates a user's pins — and each maps to the same schema node that\r
validates the option it pins.\r
\r
The options model resolves every pin; generators never read one. A dialog owns the icons it shows\r
and answers for the value each stands for. A lock is a boundary like any other: an unknown key is\r
never pinned, and a pinned value its schema rejects is ignored rather than written into the map. A\r
preference is never pinnable, because nothing re-rolls it.\r
\r
One predicate bypasses the whole store, for \`?options=default\`. It ignores the pins, not this\r
browser's stored requests, so it is not a reset: a request nothing re-rolls still stands at what the\r
user last set.\r
\r
---\r
\r
## Storage scopes\r
\r
| Scope         | Key                                     | In the \`.map\`? |\r
| ------------- | --------------------------------------- | -------------- |\r
| \`options\`     | \`fmg-options\`                           | \`map\` only     |\r
| Locks         | \`fmg-locks\`                             | no             |\r
| Dialog state  | \`fmg-dialog-state\`                      | no             |\r
| Layer presets | \`preset\`/\`presets\`                      | no             |\r
| Style presets | \`fmgStyle_*\`                            | no             |\r
| App flags     | \`version\`, \`debug\`, and other bare keys | no             |\r
| Credentials   | cloud, AI and Assistant tokens     | no             |\r
\r
**One key holds all three sections.** A preference does not get a \`localStorage\` key of its own,\r
however small it is: a key beside the object is a second source of truth for a control the object\r
already answers for, and the panel ends up showing one while the app reads the other.\r
\r
The exceptions are all things that are not preferences. The preset libraries and the dialog state\r
are lists keyed by something the user named, not fields a control answers for. The locks are values\r
keyed by a vocabulary of their own. The app flags are what the app records about itself, shown by\r
no control. The credentials are secrets with their own lifetime, revoked independently of anything\r
the user configured.\r
\r
---\r
\r
## Lifecycle\r
\r
**A load** establishes a new map without rewriting what this browser wants of the app. It parses\r
the file's settings against \`mapSchema\` and **replaces** \`options.map\` wholesale — a section the\r
file lacks becomes the schema default, never the previous map's value — re-derives what the file\r
did not carry, leaves \`options.app\` and \`options.generation\` alone, and refreshes the panels. The\r
extent is the one request a load updates, because generating from the opened map should keep its\r
shape; a pinned extent is never overridden. Adding anything else to that rule needs a reason stated\r
here, and the default answer is no.\r
\r
**A save** writes \`options.map\` as it stands, and nothing else. The file records what the map is; a\r
request that was never generated is not part of the map. Where a request and a result both exist,\r
only the result is saved.\r
\r
**A generation** is the commit point from requests to map values. \`Options.randomize()\` re-rolls\r
the unpinned requests, resolves the ones the map keeps into \`options.map\`, and re-rolls the map\r
values that have no request. Values needing terrain are resolved by their own pipeline step\r
instead, with no callback into the options model.\r
\r
- **A new map** starts \`options.map\` from the defaults and keeps the seed, the active style preset\r
  and the definition sets. Generation keeps the current style, so its preset must carry over too.\r
- **Regenerating one element** reads the current request for that element and writes afterwards the\r
  parameters the map needs, such as its culture set.\r
- **A recalculation is not a regeneration.** Re-deriving climate or rebuilding a coastline path\r
  reads \`options.map\`, never \`options.generation\`.\r
- **Editing a map value directly** is what the panels that own them do — world position and\r
  climate, units, lore, the definition sets. Such a panel writes \`options.map\` or pins the value,\r
  saves, and runs whatever derivation and redraw depend on it. It does not write requests.\r
\r
Consequently the panel that shows requests and the panel that edits map values are different\r
panels, each writing exactly one section, and **every value has exactly one writer**: a request is\r
written by its control, a map value by the generator, derivation or editor that produces it.\r
\r
---\r
\r
## Validation\r
\r
\`options\` is validated when read from \`localStorage\`, and the settings block when read from a\r
\`.map\`. Validation must **repair rather than reject** — one stale field cannot cost the user their\r
map or their settings. Each section is validated independently; a failing value is replaced with\r
its default and the section re-validated; a section that still fails falls back to its own default,\r
with a console warning at each step. Unknown keys are stripped, which is how values from an\r
abandoned schema stop travelling. A file is always repaired from the **defaults**, never from what\r
is on screen, so a section the file lacks cannot come back as the previous map's value.\r
\r
A leaf constrains **what would break the app**: a positive extent, a whole count, a step the table\r
has an entry for, one of a closed set of modes, a colour that is a colour. It constrains nothing\r
beyond that — a bound the UI merely happens to impose is not a claim about the value, and turning a\r
slider's \`max\` into validation lets a repair quietly rewrite a number the user set on purpose.\r
\r
The definition sets have no per-entry defaults, so an entry that cannot be repaired is dropped on\r
its own. Losing one unit type is a repair; losing the set is what makes every regiment that\r
referenced it stop resolving.\r
\r
### Migrations\r
\r
A migration describes a world that no longer exists, so it **carries its own copy of that world and\r
never leans on the live schema**: renaming a field today must not change what an old file means.\r
Migrations run at the boundary, before validation, and produce a current-shaped object.\r
\r
A \`.map\` file is a migration's job because the user cannot re-make it. This browser's stored\r
settings are not: they are one panel away. So the two are migrated to different depths — out of\r
per-control \`localStorage\` keys the migration adopts what the user would miss (preferences chosen\r
once, definition sets built by hand) and drops what they would re-set without noticing (the pins,\r
whose old keys carry neither the vocabulary nor the shape the current ones claim). It runs\r
_underneath_ the stored object rather than after it, so its values are validated like any other\r
untrusted store.\r
\r
---\r
\r
## Invariants\r
\r
These are the properties the design exists to guarantee, and the ones worth asserting in tests:\r
\r
- **Round trip.** Load a file, save it, load it again: the settings block is identical.\r
- **No cross-map inheritance.** Load map A, then map B: no value from A survives in \`options.map\`.\r
- **A file describes its map.** Every value in a saved file was written by something that actually\r
  ran. Changing a request without generating changes no file.\r
- **The app survives maps.** Loading any map leaves \`options.app\`, \`options.generation\` and the\r
  pins unchanged, save for the extent, which never overrides a pin.\r
- **Diagnostics leave no trace.** Saving with any \`app.debug\` mode on writes the same file as saving with\r
  none.\r
- **The map survives a reload.** Anything needed to render or operate the map is in the file, so a\r
  fresh browser opens it identically.\r
- **Derivation is idempotent.** Re-deriving a derived value from a saved file reproduces the saved\r
  value.\r
`;export{e as default};