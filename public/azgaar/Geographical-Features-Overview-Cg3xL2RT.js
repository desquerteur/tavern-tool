var e=`_Geographical Features Overview_ lists every **geographical feature** on the map — every island, every lake and every ocean the heightmap produced — in one table. Use it to find an unnamed island, name it, reclassify a lake, or see how the landmasses compare by area.\r
\r
Open it from _Tools_ → _Features_, or press <kbd>Shift</kbd> + <kbd>F</kbd>.\r
\r
## What a feature is\r
\r
A feature is a continuous area enclosed by a coastline or the map border:\r
\r
* an **island** — any landmass, from a continent down to a single-cell isle\r
* a **lake** — a water body surrounded by land\r
* an **ocean** — water that reaches the map border\r
\r
Features come from the heightmap, so **they cannot be created or removed here**. To add an island, drown one, or split a landmass in two, use _Tools_ → _Heightmap_. This Overview changes only how a feature is named, classified and drawn.\r
\r
## Type, subtype and group\r
\r
Each feature carries three labels, and they mean different things:\r
\r
* **Type** — \`island\`, \`lake\` or \`ocean\`. Decided by the shape of the terrain, and not editable\r
* **Subtype** — the classification within the type. Generators read it, so it carries meaning: \`dry\`, \`frozen\` and \`lava\` lakes cannot be sailed and get no ports, \`isle\` affects how cultures and provinces form, and several subtypes affect where goods and markers appear\r
  * islands: \`continent\`, \`island\`, \`isle\`, \`lake_island\`\r
  * lakes: \`freshwater\`, \`salt\`, \`dry\`, \`sinkhole\`, \`frozen\`, \`lava\`\r
  * oceans: \`ocean\`, \`sea\`, \`gulf\` — by size, and the noun the generated name is built around\r
* **Group** — the SVG group the feature is drawn in, and nothing more. It decides appearance, never behaviour. Two lakes can share a subtype and be drawn differently, or share a group and behave differently\r
\r
The subtype list is fixed: you can pick a different one, but you cannot invent your own. Groups are the opposite — you can create as many as you like.\r
\r
## Columns\r
\r
* **Locate** (the target icon) — zoom to the feature. An ocean has no outline, so the zoom covers its cells\r
* **Feature** — the name. Islands use the culture of their first land cell, and lakes use a shore cell, with a one-in-ten chance of an English adjective instead. Oceans use an adjective or the side of the map they lie on (_Azure_, _Northern_) — the subtype (_Sea_, _Gulf_) is shown in its own column. Compatible older maps receive missing names on load. Click a name to change it in the Name Editor\r
* **Type** — the subtype, shown as _Freshwater lake_, _Isle_ or _Sea_. Editable for every feature; the type itself (island, lake, ocean) comes from the heightmap and cannot be changed. _Lake island_ is shown as plain text: an island is inside a lake or it is not, and that is decided by geography. Regenerating the world or the rivers classifies every feature again\r
* **Group** — editable for lakes only. Islands show their group as text, since \`sea_island\` and \`lake_island\` follow from where the island sits\r
* **Area** — the area in the selected units. A feature that reaches the map border (every ocean, and islands cut by the edge) continues beyond the map, so its area is an estimate marked with \`~\`: the feature is assumed to keep its share of the map over the whole globe. Hover the value to see the area inside the map\r
* **Coastline** (the polygon icon) — open the _Coastline Editor_ for this feature alone, see below. Islands and lakes only, oceans have no outline\r
* **Note** (the book icon) — edit free text notes (legend) for the feature\r
* **Edit** (the pencil) — open the _Lake Editor_. Lakes only; islands and oceans have no editor of their own\r
\r
Click a column header to sort by it, and use the sliders icon in the header to show or hide columns.\r
\r
## Coastline settings per feature\r
\r
The [Coastline Editor](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Coastline-Editor) (_Tools_ → _Coastlines_) shapes every coastline on the map at once. The selector at its top switches it to one island or lake: the first change you make there gives the feature its own settings, and from then on the map settings no longer touch it. Use it to give one continent fjords while the rest of the world keeps its gentle shores, or to calm a single lake. The polygon icon in this table opens the editor with the feature already selected.\r
\r
A feature with its own settings is marked with • in the selector, and the _Reset to map settings_ button next to it removes them, so the feature is outlined like every other one again. In the table, the polygon icon of such a feature is drawn solid, a dimmed one means the map settings apply. While a feature is selected, the preview shows its real shape — rough stretches in orange, calm ones in teal, a magnifier on the roughest one — and the roughness along its own shore; the reset arrows next to the sliders bring a value back to the map setting rather than to the default.\r
\r
Own settings are saved with the map.\r
\r
## Changing a subtype does not regenerate anything\r
\r
Turning a freshwater lake into a dry one relabels it. It does not remove the ports on its shore, move the goods around it, or recalculate anything else — exactly like the other editors. Regenerate burgs, routes or goods yourself if you want the world to catch up.\r
\r
## Highlighting\r
\r
Hover a row to trace the feature's outline on the map. Hover the map to highlight the row for the feature under the pointer. Oceans are not drawn as a shape, so an ocean row traces the edge of its cells instead — coastlines plus the map border it touches — which tells the oceans apart when a map has several.\r
\r
## Filters\r
\r
* **Search** — matches the name (_Unnamed_ included), the type and the subtype\r
* **Type** — narrow to islands, lakes or oceans\r
* **Subtype** — the options follow the selected type; with the type set to _all_, every subtype is offered\r
\r
The filters are remembered while the map is open, and the footer shows how many features are displayed out of the total, with their combined area.\r
\r
## Buttons\r
\r
* **Refresh** — rebuild the table, for instance after editing the heightmap\r
* **Heightmap** — open the _Heightmap Editor_, where features are actually added and removed\r
* **Export** — save the listed features as a \`.csv\` file\r
* **Upload** — update names, subtypes, lake groups and tags from an edited export, see [Data import](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Data-import)\r
\r
## Oceans\r
\r
Oceans have a subtype (_Ocean_, _Sea_ or _Gulf_ by size) but no group and no coastline settings of their own. You can name one and give it a note — useful when your world has a named sea — though the note will not pop up on map hover, since an ocean has no shape to hover over. Open it from the _Notes Editor_ or the search bar instead.\r
\r
## Lake groups\r
\r
New groups are created in the _Lake Editor_ (click a lake on the map, or use the pencil in this table): pick a lake, click the plus next to _Group_, and give the group a name. Once it exists, it appears in the Group column here for every lake, and in the _Style Editor_ under the _lakes_ element, where you can give it its own colours. The group is saved with the map.\r
\r
Removing a custom group in the Lake Editor moves its lakes back to _freshwater_ and drops its style. The six default groups cannot be removed.\r
`;export{e as default};