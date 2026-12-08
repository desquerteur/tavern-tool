var e=`Welcome to the **_Fantasy Map Generator_** wiki!\r
\r
_These pages are maintained in [docs/wiki](https://github.com/Azgaar/Fantasy-Map-Generator/tree/master/docs/wiki) in the main repository and mirrored here automatically — please open a pull request instead of editing the wiki directly._\r
\r
## Introduction\r
\r
_**Fantasy Map Generator**_ (FMG) is a free tool that [procedurally generates](https://en.wikipedia.org/wiki/Procedural_generation) highly customizable fantasy maps. You can use auto-generated maps or create your own world from scratch.\r
\r
The project is under active development. Join our [Discord server](https://discordapp.com/invite/X7E84HU) and [Reddit forum](https://www.reddit.com/r/FantasyMapGenerator) for the latest updates and to get help from the community.\r
\r
[Q&A](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Q&A) |\r
[Quick Start Tutorial](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Quick-Start-Tutorial) |\r
[Current Generator version](https://azgaar.github.io/Fantasy-Map-Generator/) |\r
[Changelog](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Changelog) |\r
[Blog](https://azgaar.wordpress.com/) |\r
[Development board](https://github.com/users/Azgaar/projects/3)\r
\r
To report a problem or propose a feature, see [Reporting bugs and suggesting ideas](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Reporting-bugs-and-ideas), including GitHub forms, Discord reporting, and examples.\r
\r
## Wiki pages\r
\r
**Getting started**\r
[Quick Start Tutorial](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Quick-Start-Tutorial) ·\r
[User Interface](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/User-Interface) ·\r
[Omnibar](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Omnibar) ·\r
[Hotkeys](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Hotkeys) ·\r
[Q&A](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Q&A) ·\r
[Report a bug or suggest an idea](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Reporting-bugs-and-ideas)\r
\r
**Terrain**\r
[Heightmap customization](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Heightmap-customization) ·\r
[Heightmap template editor](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Heightmap-template-editor) ·\r
[Heightmap image overlay](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Heightmap-image-overlay) ·\r
[River Editor](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/River-Editor) ·\r
[Coastline Editor](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Coastline-Editor) ·\r
[Geographical Features overview](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Geographical-Features-Overview) ·\r
[Wrap Tool](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Wrap-Tool) ·\r
[Advanced options: hex and other cell grids](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Advanced-options)\r
\r
**Appearance and performance**\r
[Map embellishments](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Map-embellishments) ·\r
[Icons](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Icons) ·\r
[Emblems](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Emblems) ·\r
[Performance settings](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Performance-settings)\r
\r
**World building**\r
[Culture sets](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Culture-sets) ·\r
[Culture types](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Culture-types) ·\r
[Development](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Development) ·\r
[Names and name bases](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Names) ·\r
[Markers](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Markers) ·\r
[Journeys](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Journeys) ·\r
[Chronicle](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Chronicle) ·\r
[Economy](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Economy) ·\r
[Goods spread functions](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Goods-spread-functions) ·\r
[Military Forces](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Military-Forces) ·\r
[Battle Simulator](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Battle-Simulator) ·\r
[Scale and distance](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Scale-and-distance)\r
\r
**Running and integrating**\r
[Run FMG locally](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Run-FMG-locally) ·\r
[Install with Nix](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Install-with-Nix) ·\r
[Working offline](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Working-offline) ·\r
[URL parameters](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/URL-parameters) ·\r
[Data import](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Data-import) ·\r
[GIS data export](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/GIS-data-export) ·\r
[Ollama text generation](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Ollama-text-generation) ·\r
[Dependencies](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Dependencies) ·\r
[Policy](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Policy)\r
\r
## How can I use the tool?\r
\r
- _Exploration_ - click on the _New map!_ button to get a random map. Open the _Layers_ tab (press <kbd>Tab</kbd>) and select a desired layers preset. Zoom in and explore the generated world\r
\r
- _Tuning_ - go to _Options_, change the default settings like map template and states number and generate a new map to better fit your needs\r
\r
- _Customization_ - open the _Tools_ tab, select one of the available editors and change the map in any desired way\r
\r
- _Controlled generation_ - open the _Tools_ tab, then click on _Heightmap_ and select an _Erase_ mode. Click on _Template editor_ and create your own heightmap template. Apply the template to see the result. Don't forget to share good templates with the community\r
\r
- _Conversion_ - if you already have a map image and want to re-create it in a generator, open the _Image converter_ (the button next to _Template editor_), load the image and fine-tune the conversion into a heightmap. Then edit the map using the _Tools_ provided\r
\r
- _Drawing_ - use the _Paint brushes_ to draw a map from scratch. It may takes a lot of time, so I would recommend you to follow the _Controlled generation_ approach to get a basic landmass and then use _Paint brushes_ for a fine-tuning\r
`;export{e as default};