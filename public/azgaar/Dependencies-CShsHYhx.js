var e=`The unsorted list of used libraries. Many thanks to the authors.\r
\r
## Current npm dependencies\r
\r
The source build uses these runtime packages:\r
\r
- [D3.js v7](https://d3js.org) by Mike Bostock and contributors\r
- [Delaunator](https://github.com/mapbox/delaunator) by Vladimir Agafonkin\r
- [Polylabel](https://github.com/mapbox/polylabel) by Vladimir Agafonkin\r
- [Lineclip](https://github.com/mapbox/lineclip) by Vladimir Agafonkin\r
- [Three.js](https://github.com/mrdoob/three.js) by mrdoob and Three.js contributors — the 3D scene, loaded on demand\r
- [three-subdivide](https://github.com/stevinz/three-subdivide) by Stephens Nunnally — smooth geometry in the 3D view\r
- [Driver.js](https://driverjs.com) for the guided UI tour\r
- [Quill 2](https://quilljs.com) — the rich text editor in the Notes editor\r
- [Alea](https://github.com/coverslide/node-alea) for seeded random numbers\r
- [JSZip](https://github.com/Stuk/jszip) by Stuart Knightley, David Duponchel, Franz Buchinger and António Afonso — tile export and icon archives, loaded on demand\r
- [Dropbox SDK](https://github.com/dropbox/dropbox-sdk-js) — saving to and loading from Dropbox, loaded on demand\r
- [RgbQuant.js](https://github.com/leeoniya/RgbQuant.js) by Leon Sorokin — color quantization for the heightmap image converter\r
\r
Two small libraries are kept as typed source in \`src/utils/\` rather than as dependencies: [flatqueue](https://github.com/mourner/flatqueue) and [simplify.js](https://mourner.github.io/simplify-js/) by Volodymyr Agafonkin — the generators' priority queue and coastline simplification.\r
\r
Vite, TypeScript, Vitest, Playwright and Biome are used as development tools. Node.js 24 or newer is required to build.\r
\r
## Services\r
\r
- Azgaar server at [ask.azgaarsfmg.com](https://ask.azgaarsfmg.com) — answers Guest and Member questions in Azgaar Assistant; the app contacts it only on the official site\r
`;export{e as default};