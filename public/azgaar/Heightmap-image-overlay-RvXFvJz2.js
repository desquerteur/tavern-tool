var e=`## Overview\r
The "Texture" layer can be used as an image overlay - an image that appears over the existing map.\r
\r
This can be enabled during heightmap editing to allow you to see both the heightmap and the image.  Possible uses are for tracing landmasses or adding features more accurately.\r
\r
## Caveats\r
For the texture to work, the image must be available on the web.\r
Due to browser security restrictions, only websites that have a relatively open Cross-Origin Resource Sharing (CORS) policy will work.  You can possibly use a CORS proxy for other sites.  [Imgur](https://www.imgur.com) is one site that works for this feature.\r
\r
\r
## Loading an image as an overlay\r
Go to Style, then click the "+" button next to Image.\r
\r
![Style texture dialog](https://evolvedexperiment.github.io/FMGImages/images/style_texture1.png)\r
\r
\r
Enter the URL of the image you want to use - when it is correct, the image will appear here - this does not mean that it will work - just that the URL is correct.  Click Apply.\r
\r
\r
![Image URL](https://evolvedexperiment.github.io/FMGImages/images/style_texture2.png)\r
\r
Still on the Texture style, change Clipping to "No Clipping".\r
\r
\r
Go to Layers, choose the Heightmap preset.\r
Enable the Texture layer, then open the layer order (the sort button at the end of the *Layers preset* row) and drag Texture below Heightmap (the list shows the topmost layer first).\r
\r
![Texture and Heightmap layers both enabled](https://evolvedexperiment.github.io/FMGImages/images/style_texture3.png)\r
\r
Lower the opacity of the texture under Style.  \r
![Map showing both heightmap and image overlay](https://evolvedexperiment.github.io/FMGImages/images/style_texture4.png)\r
Alternatively you can lower the opacity of the heightmap - it depends on what looks best to you.  \r
At this point you should be able to see both your map and the image.\r
You can play with it till everything looks clear.\r
\r
\r
Go to Tools, Heightmap, Erase.\r
Initially it will hide the Texture layer - go to Layers, then enable the Texture layer again, and it should show \r
both the heightmap and your image.\r
`;export{e as default};