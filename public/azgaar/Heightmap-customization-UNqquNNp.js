var e=`The **heightmap editor** allows you to create and customize the heightmap manually, giving you more control over the world's terrain, unlike random generation.\r
\r
To access the Heightmap Editor, you can either:\r
1. Navigate to Tools > Heightmap in the menu. (Look at the image below)\r
2. Use the hotkey <kbd>Shift</kbd> + <kbd>H</kbd>.\r
\r
<details>\r
<summary>Show Image</summary>\r
\r
![Heightmap Editor Menu](https://github.com/ZZWILLIAMXXTrue/FMG-Console-Codes/blob/main/Image/Heightmap%20Selection.png)\r
\r
</details>\r
\r
### Contour display\r
\r
To show contour lines on a finished map, enable the **Heightmap** layer, then open **Style → Heightmap**.\r
Choose the **landHeights** or **oceanHeights** group and set **Contours** to **Over colors** or **Lines only**.\r
Ocean contours also require **Render ocean heights** to be enabled.\r
\r
Adjust **Spacing**, **color**, **width**, and **opacity** independently for each group. Spacing is a round\r
height in the map's height unit (Tools → Units), counted from sea level: land contours mark heights, ocean\r
contours mark depths. Every fifth contour is twice as thick. Contours follow the height unit and exponent, so\r
they crowd together on steep high ground as on a real map. The lines interpolate a gently smoothed surface\r
without changing the terrain. These settings are saved with maps and custom style presets; contours are off\r
by default.\r
\r
Set **Font size** above 0 to write the elevation along every fifth contour. As on a topographic map, a white\r
halo breaks the line under the number, and the top of the number faces uphill, so some labels read upside\r
down. Labels go on straight stretches of longer lines and keep clear of each other.\r
\r
### Hachures\r
\r
Hachures are the engraved alternative to contours: short tapered pen strokes combed down the fall\r
line, seeded along the elevation levels, packed and heavy where the ground is steep and thinning out\r
towards the foot of the slope. Flat ground and the tops of crests draw nothing, so mountain ranges\r
read as hatched masses with white crest lines. Open **Style → Heightmap**, choose the **landHeights**\r
or **oceanHeights** group and set **Hachures** to **Over colors** or **Strokes only**. Ocean hachures\r
also require **Render ocean heights** to be enabled.\r
\r
Adjust **Hachure density**, **length** and **width** (each relative to the default of 1), **color** and\r
**opacity** independently for each group. Strokes are placed deterministically from the map seed, so a map redraws the same way. Hachures\r
are saved with maps and custom style presets; the \`ink\` preset uses them in place of relief icons.\r
\r
The \`ink\` preset pairs land hachures with **Ocean embellishment** under **Style → Ocean**. Choose\r
**Waves** or **Straight strokes** with the **Type** selector. Both types thin away\r
from the coast, then resume in the distant sea. The clear band between them follows the continents.\r
\r
Tune **density**, **length**, **reach**, **stroke color**, **stroke width**, **opacity**, and the clear\r
**Coastal gap**, and an optional SVG **Dash pattern** such as \`3 2\`. Reach and gap use cell spacings; width uses map pixels. A simple mask keeps the marks\r
off land and lakes. The selected type and pattern are saved with maps and style presets; older styles\r
retain Waves.\r
\r
### Modes\r
The heightmap editor offers three different modes to choose from. Its recommended to save your map beforehand.\r
1. **Erase**:\r
   - This mode regenerates all data on your map, including cultures, states, biomes, and more.\r
   - It offers the most customization features, such as the image converter and template editor.\r
\r
2. **Keep**:\r
   - This mode allows you to retain most of the map's existing data.\r
   - However, it does not allow changes to the coastline.\r
\r
3. **Risk**:\r
   - This mode allows you to change the coastline and keeps the map's data: burgs, states, provinces, cultures, religions, routes, markers, regiments, zones, journeys and labels are carried over to the new coastline.\r
   - What was on land you sink is lost, but the land under a burg is never sunk: the burg keeps its cell as a small island.\r
   - With _Allow water erosion_ checked, rivers are generated again: each new river takes the name and notes of the old river it follows, and locked rivers keep their course. Unchecked, the rivers are kept, ending at the new coast where their land went under the sea.\r
   - Islands, lakes and oceans keep their names, notes and tags. Relief icons on land that went under the sea are removed, and land raised from the sea gets relief of its own.\r
\r
<details>\r
<summary>Show Image</summary>\r
\r
![Modes](https://github.com/ZZWILLIAMXXTrue/FMG-Console-Codes/blob/main/Image/Heightmap%20Selection%202.png)\r
\r
</details>\r
\r
### Heightmap Editor Features\r
\r
The Heightmap Editor includes tools to help you create and customize your map. Below is a detailed list of all available features:\r
\r
- **Paint Brushes**:\r
  - Automatically opens and allows you to edit the map.\r
  - Use different brushes to draw and modify the height.\r
\r
- **Template Editor**:\r
  - Edit, load, or create templates for your heightmap.\r
\r
- **Image Converter**:\r
  - Convert images into heightmaps.\r
\r
- **Preview**:\r
  - Displays a monochromatic image of the map in the bottom left corner.\r
  - You can click the image to download it.\r
\r
- **3D Scene**:\r
  - Opens the map in the app's 3D preview.\r
  - Allows for a more immersive view of the map's shape and features.\r
\r
- **Render Ocean Cells**:\r
  - Renders or hides ocean cells in the editor preview.\r
  - It does not enable or disable ocean cells in the map.\r
\r
- **Show Drainage**:\r
  - Overlays the water flow: an arrow on every land cell points to where its water goes, thicker where more cells drain through.\r
  - Depressions that water cannot leave are hatched in black: they get filled on finalization. Those deeper than the depression depth threshold are hatched in blue: with water erosion allowed they become lakes instead, and the hatching around them clears as the rest drains into them. Paint an outlet or raise the floor if you don't want either.\r
  - The overlay stays on while you paint and updates after every edit.\r
\r
- **Allow Water Erosion**:\r
  - Simulate water erosion effects on the terrain.\r
  - Adds realism to the map by shaping the landscape according to water flow.\r
\r
Once you are satisfied with the heightmap, click **Exit Customization** in the bottom right. The map must have at least 200 land cells. The button is hidden while the Image Converter is open.\r
\r
<details>\r
<summary>Show Image</summary>\r
\r
![Features](https://github.com/ZZWILLIAMXXTrue/FMG-Console-Codes/blob/main/Image/Heightmap%20Features.png)\r
\r
</details>\r
\r
## Paint brushes\r
\r
  - **Raise**: increases the height of cells in radius by the Power value; drag for continuous use.\r
  - **Elevate**: drag to gradually increase the height of cells in radius by the Power value.\r
  - **Lower**: drag to decrease the height of cells in radius by the Power value.\r
  - **Depress**: drag to gradually decrease the height of cells in radius.\r
  - **Align**: drag to set the height of cells in radius to the height of the cell under the cursor.\r
  - **Smooth**: drag to level the height of cells in radius towards the height of the adjacent cells.\r
  - **Disrupt**: drag to randomize the height of cells in radius based on the Power value.\r
  - **Fill**: click an enclosed water area or a same-height land area to create a cone-shaped blob.\r
  - **Line**: select two points to change the heights along a line — useful for ridges and trenches.\r
  - **Move**: cut terrain out and drag it elsewhere, like a selection in an image editor. It moves heights only: in _Risk_ mode burgs, rivers and labels stay where they are, and each burg keeps a land cell under it.\r
    - Drag to select a rectangle, or <kbd>Shift</kbd> + drag to draw a lasso. Click outside the selection to clear it.\r
    - Drag the selection to move it. Hold <kbd>Alt</kbd> to move a copy and leave the terrain in place.\r
    - The move snaps to whole cells, so the terrain keeps its exact heights. The area left behind is filled from the ground around it.\r
    - **Feather** (0–5) blends that many rings along the moved area's edge into the ground it lands on; 0 pastes a hard edge.\r
    - Drag again to nudge: the result is the same as one long drag. Each drag is one undo step.\r
    - <kbd>Escape</kbd> cancels a drag in progress, otherwise clears the selection.\r
\r
### Sliders\r
  - **Size**: brush radius (1–100). Shortcut: <kbd>+</kbd> / <kbd>-</kbd>, or <kbd>[</kbd> / <kbd>]</kbd>.\r
  - **Power**: brush intensity (1–10). Not used by the Align brush.\r
  - **Power** (Line tool): the height change along the line, from -100 to 100.\r
  - **Randomness** (Line tool): line jitter — zero makes the line as straight as possible.\r
\r
### Cells to change\r
A dropdown restricting which cells a brush may touch: _all cells_, _only land cells_ or _only water cells_. Restricting to land or water prevents the brush from moving the coastline.\r
\r
### Footer Buttons\r
  - **Undo** (<kbd>Ctrl</kbd> + <kbd>Z</kbd>): step back. Works only within heightmap customization.\r
  - **Redo** (<kbd>Ctrl</kbd> + <kbd>Y</kbd>): step forward.\r
  - **Rescaler**: a slider that shifts all heights up or down.\r
  - **Conditional rescaler**: applies an operation to heights within a given interval — "if height is between X and Y, then do Z with operand V".\r
  - **Smooth**: smooths all heights a bit.\r
  - **Disrupt**: randomizes all heights a bit.\r
  - **Clear**: sets all heights to 0 (erases the map).\r
\r
<details>\r
<summary>Show Image</summary>\r
\r
![Brushes](https://github.com/BroCrows/FMG-Console-Codes/blob/main/Image/paintbrushes.png)\r
\r
</details>\r
\r
## Template Editor\r
\r
Please see [Template Editor](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Heightmap-template-editor).\r
\r
\r
## Image Converter\r
\r
Once opened, you'll be asked to select an image from your files.\r
\r
After you pick an image, the _Place image_ window shows how it will cover the map:\r
\r
- _Fit_: _Whole image_ keeps the entire image with its proportions, _Fill map_ covers the map and crops the excess, _Stretch_ distorts the image to the map size.\r
- _Zoom_ resizes the image; drag the preview to move it, scroll over it to zoom, and click _Center_ to put it back in the middle.\r
- The black area not covered by the image becomes ocean.\r
- _Apply_ converts the placed image into colors to assign. _Cancel_ discards the upload; cancelling the first upload cancels the whole conversion.\r
\r
While the converter is open, the other heightmap tools and options are disabled and _Exit Customization_ is hidden. Complete or cancel the conversion to use them again.\r
\r
- **Upload Image**:\r
  - Here you can upload a different image you’d like to convert into a heightmap.\r
  - Recommended are monochromatic images with black representing the ocean.\r
\r
- **Auto-Assign Colors Based on Luminosity**:\r
  - This option assigns the colors to heights based on their luminosity.\r
  - Good for monochromatic images.\r
\r
- **Auto-Assign Colors Based on Hue**:\r
  - This option assigns the colors to heights based on their hue.\r
  - Suitable for maps with differing colors.\r
\r
- **Auto-Assign Colors Based on Generated Scheme**:\r
  - This option assigns the colors to heights based on Azgaar's bright color scheme.\r
  - Ideal for maps made with the generator.\r
\r
- **Set Maximum Amount of Colors**:\r
  - Allows you to set the number of colors to quantize the image to (100 by default).\r
  - The converter may produce fewer colors than the requested maximum, depending on the source image and palette.\r
\r
- **Overlay opacity**:\r
  - A slider that fades the source image over the heightmap being built, so you can trace it.\r
\r
- **Cancel the Conversion**:\r
  - Cancel the image conversion and revert back to the previous map.\r
\r
- **Complete the Conversion**:\r
  - Fully loads the map into the Fantasy Map Generator.\r
  - All unassigned colors will default to ocean.\r
\r
Colors are listed in two groups — _Assigned colors_ and _Unassigned colors_. To assign a color by hand, click the color you want to edit and then pick the height on the slider above. Click an already assigned color to re-assign it.\r
\r
\r
<details>\r
<summary>Show Image</summary>\r
\r
![Converter](https://github.com/BroCrows/FMG-Console-Codes/blob/main/Image/paintbrushes.png)\r
\r
</details>\r
`;export{e as default};