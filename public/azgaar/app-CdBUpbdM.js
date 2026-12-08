import{i as e}from"./rolldown-runtime-COiEfhsA.js";import{$ as t,$t as n,At as r,Bn as i,C as a,F as o,Ft as s,Gr as c,Gt as l,Jr as u,Jt as d,K as f,Mt as p,Nt as m,O as h,Ot as g,Pt as _,Q as v,R as ee,Tt as y,Ur as te,W as ne,Wt as re,Xr as ie,Xt as ae,Yr as oe,Yt as se,Z as ce,Zt as le,_ as ue,a as de,ai as fe,b,bn as pe,cn as me,dr as he,en as ge,et as x,fr as _e,g as ve,i as ye,ii as be,in as xe,jn as Se,jt as S,k as Ce,ln as we,m as Te,n as C,ni as Ee,nn as w,o as De,oi as Oe,on as ke,ot as T,pr as Ae,qr as je,rn as E,rt as Me,s as D,sn as Ne,t as Pe,tn as O,v as Fe,w as Ie,wt as Le,y as Re}from"./options-model-Ddyd2UFR.js";import{t as k}from"./controllers-DGTxGFrH.js";import{D as A,E as ze,O as Be,T as Ve,a as He,f as Ue,g as We,n as j,p as M,r as N,s as Ge,t as Ke,u as qe,w as Je,y as Ye}from"./index-DQlhR4J-.js";import{J as Xe,M as Ze,P as Qe,Q as $e,X as et,Y as tt,bt as nt,c as rt,dt as it,h as at,i as ot,it as st,n as ct,nt as lt,q as ut,r as dt,t as P}from"./layers-Bb0MXkkc.js";import{f as ft,h as pt,i as mt,o as ht,p as F,s as gt,x as _t,y as vt}from"./notices-BpFJHwDz.js";import{B as I,O as L,a as R,c as yt,i as z,n as bt,o as xt,t as St}from"./node-utils-DZOQ1SIg.js";import{S as Ct,a as wt,c as Tt,d as Et,g as Dt,s as Ot,t as B,v as kt,x as At,y as jt}from"./pack-generator-CjeUNDGn.js";import{n as Mt,t as Nt}from"./map-history-CwZjv2Um.js";import{c as Pt,t as V}from"./dialog-CpcABgC1.js";import{i as Ft,o as It,s as H,t as Lt}from"./tooltips-D6NWWMXO.js";import{t as Rt}from"./drag-DBsoJCzI.js";import{i as zt,n as Bt,r as Vt,s as Ht,t as U}from"./services-Djm1_M2e.js";import{a as Ut,n as Wt,r as Gt,t as Kt}from"./canvas-CwMLdMwu.js";import{n as qt,t as Jt}from"./environment-BDBII_BV.js";import{t as Yt}from"./added-labels-CP8ct4aY.js";import{t as Xt}from"./measurers-generator-DazKvylb.js";import{i as Zt,t as Qt}from"./production-generator-Ca53zUlF.js";import{a as $t,c as en,i as tn,l as nn,n as rn,o as an,s as on}from"./prosperity-B_pbmCM1.js";import{t as sn}from"./graph-override-veqy5qUO.js";import{O as cn,c as ln,k as un,m as dn,n as fn,p as pn}from"./units-Dzz0qx4y.js";import{t as mn}from"./biomes-generator-CptuzOt_.js";import{t as hn}from"./heightmap-generator-DTIIU5SL.js";import{t as gn}from"./ice-generator-DoViOeHU.js";import{t as _n}from"./temperature-generator-DWm8leou.js";import{n as W,t as vn}from"./logger-mqc6L8RD.js";import{n as yn,t as bn}from"./military-generator-DqiUJ635.js";import{n as xn}from"./stability-BLmeEYYD.js";import{c as Sn,l as Cn,n as wn,r as Tn,s as En,t as Dn}from"./color-utils-FfZ2RT_a.js";import{t as On}from"./journeys-generator-x8JbK1en.js";import{t as kn}from"./notes-CnIDzei2.js";import{i as An,n as jn}from"./viewport-CfsP9UXS.js";import{i as Mn,o as Nn}from"./fonts-Bjup2F0R.js";import{i as Pn,s as Fn}from"./style-presets-4UpSP84t.js";import{t as In}from"./platform-Bo3QAtXM.js";import{c as Ln,d as Rn,f as zn,i as Bn,m as Vn,n as Hn,o as Un,r as Wn,t as Gn,u as G}from"./zoom-DkacNm9C.js";import{r as Kn}from"./development-overlay-CvoZz2hP.js";import{t as qn}from"./development-view-BFfCsb60.js";import{r as Jn}from"./highlight-BzoqaLUR.js";import{i as Yn,n as Xn}from"./local-db-TeeI9UQv.js";import{t as Zn}from"./state-B2hBYDzv.js";import{f as Qn,o as $n}from"./draw-heightmap-AyS467Gb.js";import{t as er}from"./map-restoration-B8PMH-Hm.js";import{t as tr}from"./styles-Bihoqjtr.js";import{t as nr}from"./style-writer-BdR0bwVD.js";import{n as rr}from"./file-name-B95gRTjS.js";globalThis.grid={},globalThis.pack={};function ir(e,t){this._basis=new Tt(e),this._beta=t}ir.prototype={lineStart:function(){this._x=[],this._y=[],this._basis.lineStart()},lineEnd:function(){var e=this._x,t=this._y,n=e.length-1;if(n>0)for(var r=e[0],i=t[0],a=e[n]-r,o=t[n]-i,s=-1,c;++s<=n;)c=s/n,this._basis.point(this._beta*e[s]+(1-this._beta)*(r+c*a),this._beta*t[s]+(1-this._beta)*(i+c*o));this._x=this._y=null,this._basis.lineEnd()},point:function(e,t){this._x.push(+e),this._y.push(+t)}};var ar=(function e(t){function n(e){return t===1?new Tt(e):new ir(e,t)}return n.beta=function(t){return e(+t)},n})(.85);globalThis.options=C.getDefaultOptions();var or=new Map([[`texture`,{label:N(`Texture`),shortcut:`KeyX`}],[`heightmap`,{label:N(`Heightmap`),shortcut:`KeyH`}],[`lakes`,{label:N(`Lakes`),shortcut:`KeyQ`}],[`biomes`,{label:N(`Biomes`),shortcut:`KeyB`}],[`cells`,{label:N(`Cells`),shortcut:`KeyE`}],[`grid`,{label:N(`Grid`),shortcut:`Semicolon`,hint:`; (${N(`semicolon`)})`}],[`coordinates`,{label:N(`Coordinates`),shortcut:`KeyO`}],[`compass`,{label:N(`Wind Rose`),shortcut:`KeyW`}],[`rivers`,{label:N(`Rivers`),shortcut:`KeyV`}],[`relief`,{label:N(`Relief`),shortcut:`KeyF`}],[`religions`,{label:N(`Religions`),shortcut:`KeyR`}],[`cultures`,{label:N(`Cultures`),shortcut:`KeyC`}],[`states`,{label:N(`States`),shortcut:`KeyS`}],[`provinces`,{label:N(`Provinces`),shortcut:`KeyP`}],[`zones`,{label:N(`Zones`),shortcut:`KeyZ`}],[`borders`,{label:N(`Borders`),shortcut:`KeyD`}],[`routes`,{label:N(`Routes`),shortcut:`KeyU`}],[`temperature`,{label:N(`Temperature`),shortcut:`KeyT`}],[`ice`,{label:N(`Ice`),shortcut:`KeyJ`}],[`goods`,{label:N(`Goods`),shortcut:`KeyG`}],[`markets`,{label:N(`Markets`)}],[`trade`,{label:N(`Trade`),shortcut:`Backquote`,hint:`\` (${N(`backtick`)})`}],[`precipitation`,{label:N(`Precipitation`),shortcut:`KeyA`}],[`population`,{label:N(`Population`),shortcut:`KeyN`}],[`emblems`,{label:N(`Emblems`),shortcut:`KeyY`}],[`burgIcons`,{label:N(`Icons`),shortcut:`KeyI`}],[`labels`,{label:N(`Labels`),shortcut:`KeyL`}],[`military`,{label:N(`Military`),shortcut:`KeyM`}],[`markers`,{label:N(`Markers`),shortcut:`KeyK`}],[`journeys`,{label:N(`Journeys`)}],[`rulers`,{label:N(`Rulers`),shortcut:`Equal`,hint:`= (${N(`equal sign`)})`}],[`scaleBar`,{label:N(`Scale Bar`),shortcut:`Slash`,hint:`/ (${N(`slash sign`)})`}],[`vignette`,{label:N(`Vignette`),shortcut:`BracketLeft`,hint:`[ (${N(`left square bracket`)})`}]]),sr={coastline:N(`Coastline`),fogging:N(`Fogging`),landmass:N(`Landmass`),legend:N(`Legend`),ocean:N(`Ocean`)};function cr(e){return e===`map`?N(`Map`):or.get(e)?.label??sr[e]??e.charAt(0).toUpperCase()+e.slice(1)}function lr({label:e,shortcut:t}){let n=t?.startsWith(`Key`)?t.slice(3).toLowerCase():``,r=n?e.toLowerCase().indexOf(n):-1;return r<0?e:`${e.slice(0,r)}<u>${e[r]}</u>${e.slice(r+1)}`}var ur={political:N(`Political map`),cultural:N(`Cultural map`),religions:N(`Religions map`),provinces:N(`Provinces map`),biomes:N(`Biomes map`),heightmap:N(`Heightmap`),physical:N(`Physical map`),poi:N(`Places of interest`),goods:N(`Goods and production`),trade:N(`Trade map`),military:N(`Military map`),emblems:N(`Emblems`),landmass:N(`Pure landmass`)},dr=e=>[...or].find(([,t])=>t.shortcut===e)?.[0],fr=`
  <div class="head">
    <p data-tip="${N(`Select a map layers preset`)}">${N(`Layers preset`)}:</p>
    <select data-tip="${N(`Select a map layers preset`)}" id="layersPreset">
      ${Object.entries(ur).map(([e,t])=>`<option value="${e}">${t}</option>`).join(``)}
      <option hidden value="custom">${N(`Custom (not saved)`)}</option>
    </select>
    <button
      id="savePresetButton"
      data-tip="${N(`Click to save displayed layers as a new preset`)}"
      class="icon-plus sideButton"
      style="display: none"
    ></button>
    <button
      id="removePresetButton"
      data-tip="${N(`Remove`)}"
      class="icon-minus sideButton"
      style="display: none"
    ></button>
    <button id="layersOrderButton" data-tip="${N(`Change the layer order`)}" class="icon-sort-alt-down sideButton"></button>
  </div>
  <div data-tip="${j(N(`Click to toggle the layer`),N(`Ctrl + click to edit layer style`))}" id="mapLayers"></div>
  <div class="tip">${N(`Click to toggle the layer`)}. ${N(`Ctrl + click to edit layer style`)}</div>
  <div id="viewMode" data-tip="${N(`Set view mode`)}">
    <p>${N(`View mode`)}:</p>
    <button data-tip="${N(`Standard view mode for editing the map`)}" id="viewStandard" class="pressed">
      ${N(`Standard`)}
    </button>
    <button
      data-tip="${j(N(`Map presentation in 3D scene`),N(`Works best for heightmap`),N(`Cannot be used for editing`))}"
      id="viewMesh"
    >
      ${N(`3D scene`)}
    </button>
    <button data-tip="${j(N(`Project map on globe`),N(`Cannot be used for editing`))}" id="viewGlobe">${N(`Globe`)}</button>
  </div>
`;z(`layersContent`).innerHTML=fr;function pr(){z(`mapLayers`).replaceChildren(...P.all.flatMap(e=>{let t=or.get(e.id);if(!t)return[];let n=document.createElement(`button`);return n.dataset.layerId=e.id,n.dataset.tip=j(N(`Toggle {{- layer}}`,{layer:t.label}),N(`Ctrl + click to edit layer style`)),t.shortcut&&(n.dataset.shortcut=t.hint??t.shortcut.replace(`Key`,``)),n.innerHTML=lr(t),n.classList.toggle(`buttonoff`,!P.isOn(e.id)),[n]}))}z(`mapLayers`).addEventListener(`click`,e=>{let t=e.target.closest(`button`)?.dataset.layerId;if(t&&P.has(t)){if(ft(e)&&!options.map.viewOnly)return void k.StyleEditor.open(t);P.toggle(t)}}),z(`layersOrderButton`).addEventListener(`click`,()=>void k.LayersOrder.open()),P.subscribe(pr),P.subscribe(()=>nt.renderNow());var mr;P.subscribe(()=>{R(`canvas3d`)&&(clearTimeout(mr),mr=window.setTimeout(()=>void k.View3d.update(),400))}),pr();var hr=`
  <div class="head">
    <p data-tip="${N(`Select a style preset. State labels may required regeneration if font is changed`)}">${N(`Preset`)}:</p>
    <button type="button" id="stylePreset" data-tip="${N(`Click to select a style preset`)}"></button>
    <button id="addStyleButton" data-tip="${N(`Click to save current style as a new preset`)}" class="icon-plus sideButton"></button>
  </div>
  <div class="head">
    <p data-tip="${N(`Select an element to edit its style`)}">${N(`Element`)}:</p>
    <select data-tip="${N(`Select an element to edit its style`)}" id="styleElementSelect"></select>
    <button id="styleElementTreeButton" data-tip="${N(`Browse all elements and their groups`)}" class="icon-sitemap sideButton"></button>
  </div>
  <div class="head group-row" style="display: none">
    <p data-tip="${N(`Select element group`)}">${N(`Group`)}:</p>
    <select data-tip="${N(`Select element group`)}" id="styleGroupSelect"></select>
  </div>
  <div id="styleForm"></div>
`,gr=`
  :root {
    --style-card-fill: rgba(255, 255, 255, .1);
    --style-card-head: rgba(255, 255, 255, .2);
    --style-group-line: rgba(0, 0, 0, .15);
  }
  #stylePreset { flex: 1 1 auto; min-width: 0; height: 1.6em; margin: 0; padding: 0 .3em; font-size: smaller; display: flex; align-items: center; gap: .4em; background: #fff; color: #000; border: .5px solid #dbdfe6; border-top-color: #abadb3; border-radius: .5px; text-transform: capitalize; cursor: pointer; }
  #stylePreset > span { flex: 1 1 auto; min-width: 0; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  #stylePreset::after { content: "▾"; opacity: .6; }
  #styleForm { margin-top: .4em; }
  #styleForm .banner { color: darkred; font-weight: 700; margin: .3em 0; }
  #styleForm .banner a { cursor: pointer; text-decoration: underline; }
  #styleForm .pick { margin: 0; flex: 1 1 0; display: flex; align-items: center; gap: .4em; padding: 0.1em .4em; background: #ffffff; font-size: smaller; }
  #styleForm .pick::after { content: "▾"; margin-left: auto; opacity: .6; }
  #styleForm .pick > svg { flex: none; width: 1.4em; height: 1.4em; overflow: visible; }
  #styleForm .reset { flex: none; visibility: hidden; border: 0; background: none; box-shadow: none; color: var(--dark-solid); padding: 0 .2em; margin: 0; cursor: pointer; }
  #styleForm .changed .reset { visibility: visible; }
  #styleForm .reset.blank { visibility: hidden; }
  #styleForm details[data-section] > summary:has(> .gate.changed) { box-shadow: inset 3px 0 0 var(--dark-solid); }
  #styleForm summary > .preview { display: flex; height: 1.6em; } /* reserved, so every header is the same height */
  #styleForm summary > .preview > .sample { font-size: 1.25em; line-height: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  #styleForm summary > .preview > .chip { flex: none; width: 3em; height: 1.6em; overflow: visible; }
  #styleForm summary > .preview > .ramp { flex: none; width: 2.6em; height: .9em; border: 1px solid #333; border-radius: 3px; }
  #styleForm summary > .preview > .tex { flex: none; width: 1.8em; height: 1.5em; border: 1px solid #333; border-radius: 3px; background-size: cover; background-position: center; }
  #styleForm summary > .preview > .icon { flex: none; display: flex; }
  #styleForm summary > .preview > .icon > svg { width: 1.5em; height: 1.5em; overflow: visible; }
  #styleForm summary > .preview > .off { opacity: .45; }
`;z(`styleContent`).innerHTML=hr;var _r=document.createElement(`style`);_r.textContent=gr,document.head.append(_r),St(`checkbox`,`
  input[type="checkbox"].native {
    accent-color: var(--header);
    cursor: pointer;
  }

  input[type="checkbox"]:not(.native) {
    display: none;
  }

  .checkbox,
  .checkbox-label {
    cursor: pointer;
  }

  .checkbox + .checkbox-label:before {
    content: "";
    display: inline-block;
    vertical-align: bottom;
    width: 0.6em;
    height: 0.6em;
    padding: 0.2em;
    margin-right: 0.2em;
    border: 1px solid darkgrey;
    border-radius: 15%;
    background: white;
    font-family: var(--monospace);
  }

  .checkbox:checked + .checkbox-label:before,
  .checkbox:indeterminate + .checkbox-label:before {
    line-height: 0.8em;
    font-weight: bold;
    content: "✓";
    color: #333333;
  }

  .checkbox:indeterminate + .checkbox-label:before {
    content: "–";
  }
`);function vr(e,t,n=``,r=``){return`<input id="${e}" class="checkbox" type="checkbox" ${n} /> <label for="${e}" class="checkbox-label" ${r}>${t}</label>`}var yr=`
  <p>${N(`Heightmap customization tools`)}:</p>
  <div id="customizeTools">
    <button data-tip="${N(`Display brushes panel`)}" id="paintBrushes">${N(`Paint Brushes`)}</button>
    <button data-tip="${N(`Template Editor`)}" id="applyTemplate" style="display: none">${N(`Template Editor`)}</button>
    <button data-tip="${N(`Image Converter`)}" id="convertImage" style="display: none">${N(`Image Converter`)}</button>
    <button data-tip="${N(`Render heightmap data as a small monochrome image`)}" id="heightmapPreview">${N(`Preview`)}</button>
    <button data-tip="${N(`Preview the heightmap in a 3D scene`)}" id="heightmap3DView">${N(`3D scene`)}</button>
  </div>
  <p>${N(`Options`)}:</p>
  <div id="customizeOptions">
    <div data-tip="${N(`Heightmap edit mode`)}">${N(`Edit mode`)}: <span id="heightmapEditMode"></span></div>
    <div data-tip="${N(`Render cells below sea level (with a height less than 20)`)}">
      ${vr(`renderOcean`,N(`Render ocean cells`))}
    </div>
    <div data-tip="${N(`Show where water flows: arrows point downhill, hatching marks depressions that get filled, blue hatching marks the ones deep enough to become lakes`)}">
      ${vr(`showDrainage`,N(`Show drainage`))}
    </div>
    <div
      id="allowErosionBox"
      data-tip="${N(`Regenerate rivers and allow water flow to change heights and form new lakes. Recommended`)}"
    >
      ${vr(`allowErosion`,N(`Allow water erosion`))}
    </div>
    <div
      data-tip="${N(`Maximum number of iterations to fill depressions. Increase if rivers end without reaching a lake or the sea`)}"
    >
      <div>${N(`Maximum depression filling iterations`)}:</div>
      <input
        id="resolveDepressionsStepsInput"
        data-option="resolveDepressionsSteps"
        type="range"
        min="0"
        max="500"
        value="250"
      />
      <input
        id="resolveDepressionsStepsOutput"
        data-option="resolveDepressionsSteps"
        type="number"
        min="0"
        max="1000"
        value="250"
      />
    </div>
    <div data-tip="${N(`Depression depth needed to form a new lake. Increase to reduce the number of generated lakes`)}">
      <div>${N(`Depression depth threshold`)}:</div>
      <input
        id="lakeElevationLimitInput"
        data-option="lakeElevationLimit"
        type="range"
        min="0"
        max="80"
        value="20"
      />
      <input
        id="lakeElevationLimitOutput"
        data-option="lakeElevationLimit"
        type="number"
        min="0"
        max="80"
        value="20"
      />
    </div>
  </div>
  <p>${N(`Statistics`)}:</p>
  <div>
    <span>${N(`Land cells`)}: </span><span id="landmassCounter">0</span>
    <span style="margin-left: 0.9em">${N(`Mean height`)}: </span><span id="landmassAverage">0</span>
  </div>
  <p>${N(`Cell info`)}:</p>
  <div>
    <span>${N(`Coord`)}: </span><span id="heightmapInfoX"></span>/<span id="heightmapInfoY"></span><br />
    <span>${N(`Cell`)}: </span><span id="heightmapInfoCell"></span><br />
    <span>${N(`Height`)}: </span><span id="heightmapInfoHeight"></span>
  </div>
`;z(`heightmapMenu`).innerHTML=yr;var br=(e,t,n)=>I(`#${e}`).transition().duration(n).style(`opacity`,String(t));function xr(){br(`loading`,1,200),br(`optionsContainer`,0,100),br(`tooltip`,0,200)}function Sr(){br(`loading`,0,3e3),br(`optionsContainer`,1,2e3),br(`tooltip`,1,3e3)}var Cr=e(kt());function wr(e){if(e)options.map.seed=e;else{let e=!Nt.length,t=new URL(window.location.href).searchParams.get(`seed`);if(e&&t){let e=new URL(window.location.href).searchParams.get(`from`)===`MFCG`&&t.length===13;options.map.seed=e?t.slice(0,-4):t}else options.map.seed=le()}Math.random=(0,Cr.default)(options.map.seed)}function Tr(){let e=z(`seedInput`).value;e===options.map.seed?H(N(`The current map already has this seed`),!1,`error`):lo({seed:e})}function Er(){let e=Nt.map((e,t)=>{let n=new Date(e.created).toLocaleTimeString(),r=`<i data-tip="${N(`Click to generate a map with this seed`)}" data-index="${t}" class="icon-history optionsSeedRestore"></i>`;return`<li>${N(`Seed: {{seed}} {{- restore}}. Size: {{width}}x{{height}}. Template: {{template}}. Created: {{created}}`,{seed:e.seed,restore:r,width:e.width,height:e.height,template:e.template,created:n})}</li>`}),t=V.message({title:N(`Seed history`),id:`seedHistory`,message:`<style>
        #seedHistory .optionsSeedRestore { font-size: 12px; cursor: pointer; margin-right: 2px; }
        #seedHistory .optionsSeedRestore:hover { color: blue; }
      </style>
      <ol style="margin: 0; padding-left: 1.5em">${e.join(``)}</ol>`});for(let e of t.querySelectorAll(`.optionsSeedRestore`))e.addEventListener(`click`,()=>Dr(Number(e.dataset.index)))}function Dr(e){let{seed:t,width:n,height:r,template:i,templatePinned:a}=Nt[e];C.set(e=>e.generation.template=i),a?D.set(`template`,i):D.has(`template`)&&D.clear(`template`),lo({seed:t,width:n,height:r})}function Or(){P.init(),Ar(),window.addEventListener(`resize`,jr),window.addEventListener(`vite:preloadError`,Nr),Pr(),Mr(),!qt()&&!Jt()&&(window.onbeforeunload=()=>N(`Are you sure you want to navigate away?`)),Jt()&&Ir()}var kr=[[`#optionsTrigger`,null,N(`Click to show the Menu`)],[`#regenerate`,N(`New Map!`),N(`Click to generate a new map`)],[`#options .drag-trigger`,null,N(`Drag to move the Menu`)],[`#optionsHide`,null,N(`Click to hide the Menu`)],[`#layersTab`,N(`Layers`),N(`Click to change map layers`)],[`#styleTab`,N(`Style`),N(`Click to open style editor`)],[`#optionsTab`,N(`Options`),N(`Click to change generation and UI options`)],[`#toolsTab`,N(`Tools`),N(`Click to open tools menu`)],[`#aboutTab`,N(`About`),N(`Click to see Generator info`)],[`#newMapButton`,N(`New Map`),N(`Generate a new map based on options`)],[`#exportButton`,N(`Export`),N(`Select format to download image or export map data`)],[`#saveButton`,N(`Save`),N(`Save fully-functional map file`)],[`#loadButton`,N(`Load`),N(`Load fully-functional map (.map or .gz formats)`)],[`#zoomReset`,N(`Zoom Out`,{context:`button`}),N(`Reset map zoom`)],[`#searchButton`,N(`Search`,{context:`button`}),N(`Search map and commands`)],[`#heightmapFinalize > div`,null,N(`Drag to move the pane`)],[`#finalizeHeightmap`,N(`Exit Customization`),N(`Finalize the heightmap and exit the edit mode`)],[`#assistantBubble`,null,N(`Azgaar Assistant`)]];function Ar(){for(let[e,t,n]of kr){let r=document.querySelector(e);r&&(t!==null&&(r.textContent=t),n!==null&&(r.dataset.tip=n))}R(`assistantBubble`)?.setAttribute(`aria-label`,N(`Azgaar Assistant`));let e=R(`tooltip`);e&&!localStorage.getItem(`fmg-disable-click-arrow-tooltip`)&&(e.dataset.main=N(`Click the arrow button for options. Zoom in to see the map in details`));let t=R(`loading-text`)?.firstChild;t&&(t.textContent=N(`Loading`).toUpperCase())}function jr(){C.set(e=>{D.rolls(`mapWidth`)&&window.innerWidth>0&&(e.generation.graph.width=window.innerWidth),D.rolls(`mapHeight`)&&window.innerHeight>0&&(e.generation.graph.height=window.innerHeight)}),Gt()}function Mr(){let e=R(`assistantBubble`);e&&(e.addEventListener(`click`,()=>k.Assistant.toggle()),e.addEventListener(`mouseover`,Ft))}function Nr(){navigator.onLine?V.confirm({title:N(`New version released`),message:`${N(`This part of the app failed to load because a new version was released while the page was open.`)}<br>${j(N(`Reload the page to get the new version`),N(`If you have unsaved changes, save the map first`))}`,confirm:N(`Reload`),cancel:N(`Not now`),onConfirm:()=>{window.onbeforeunload=null,location.reload()}}):V.message({title:N(`You are offline`),message:N(`This part of the app was not downloaded before the connection was lost. Reconnect and try again`)})}function Pr(){z(`tooltip`).insertAdjacentHTML(`afterend`,`<div
      id="mapOverlay"
      style="display: none; position: absolute; inset: 0; align-items: center; justify-content: center; z-index: 10; pointer-events: none; text-align: center; background: rgba(0, 0, 0, 0.5); font-size: 2.4em; color: #fff5da; text-shadow: 0px 1px 4px #4c3a35"
    >${N(`Drop a map file to open`)}</div>`);let e=()=>z(`mapOverlay`);document.addEventListener(`dragover`,t=>{t.stopPropagation(),t.preventDefault(),e().style.display=`flex`}),document.addEventListener(`dragleave`,()=>{e().style.display=`none`}),document.addEventListener(`drop`,t=>{t.stopPropagation(),t.preventDefault();let n=e();n.style.display=`none`;let r=t.dataTransfer?.items;if(r?.length!==1)return;let i=r[0].getAsFile();if(i){if(!i.name.endsWith(`.map`)&&!i.name.endsWith(`.gz`))return V.message({title:N(`Invalid file format`),message:N(`Please upload a map file (.map or .gz formats) you have previously downloaded`)});n.style.display=`flex`,n.innerHTML=`${N(`Uploading`)}<span>.</span><span>.</span><span>.</span>`,V.closeAll(),U.Load.uploadMap(i,()=>{n.style.display=`none`,n.innerHTML=N(`Drop a map file to open`)})}})}function Fr(){return!location.hostname&&(V.message({title:N(`Loading error`),width:`28em`,message:N(`Fantasy Map Generator cannot run serverless. Follow the {{- instructions}} on how you can easily run a local web-server`,{instructions:`<a href="https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Run-FMG-locally" target="_blank">${N(`instructions`)}</a>`})}),!0)}function Ir(){R(`getAppButton`)?.remove(),R(`saveToDropboxButton`)?.remove(),R(`loadFromDropbox`)?.remove()}var Lr=class{name;steps;constructor(e,t){this.name=e,this.steps=t}async run(e){W.group(this.name),W.time(this.name);let t=performance.now();mt();try{for(let t of this.steps){W.time(t.id);let n=performance.now();try{await t.run(e)}catch(e){let n=Ue(e);throw Error(`${this.name} failed at step "${t.id}": ${n}`,{cause:e})}finally{W.timeEnd(t.id),performance.measure(t.id,{start:n,detail:this.name})}}}finally{W.timeEnd(this.name),performance.measure(this.name,{start:t}),W.groupEnd()}}},Rr=new class{config;constructor(){this.config={invasion:{quantity:2,generate:e=>this.addInvasion(e)},rebels:{quantity:1.5,generate:e=>this.addRebels(e)},proselytism:{quantity:1.6,generate:e=>this.addProselytism(e)},crusade:{quantity:1.6,generate:e=>this.addCrusade(e)},disease:{quantity:1.4,generate:e=>this.addDisease(e)},disaster:{quantity:1,generate:e=>this.addDisaster(e)},eruption:{quantity:1,generate:e=>this.addEruption(e)},avalanche:{quantity:.8,generate:e=>this.addAvalanche(e)},fault:{quantity:1,generate:e=>this.addFault(e)},flood:{quantity:1,generate:e=>this.addFlood(e)},tsunami:{quantity:1,generate:e=>this.addTsunami(e)},famine:{quantity:1,generate:e=>this.addFamine(e)}}}rename(e,t){this.living(e).name=u(t)}recolor(e,t){this.living(e).color=Cn(t)}setType(e,t){this.living(e).type=u(t)}setHidden(e,t){let n=this.living(e);t?n.hidden=!0:delete n.hidden}add(e,t,n){let r=pack.zones.length?Math.max(...pack.zones.map(e=>e.i))+1:0,i={i:r,name:u(e),type:u(t),color:`url(#hatch${r%42})`,cells:[],tags:[]};return pack.zones.push(i),this.setCells(r,n),r}setCells(e,t){let n=pack.cells.i.length;if(!Array.isArray(t)||!t.length||t.some(e=>!Number.isInteger(e)||e<0||e>=n))throw Error(`The cells must be a non-empty list of cell ids from 0 to ${n-1}`);this.living(e).cells=[...new Set(t)]}setPopulation(e,t,n){let r=new Set(this.living(e).cells);v.setArea(v.landCells(e=>r.has(e)),v.burgIds(e=>r.has(e.cell)),t,n)}remove(e){this.living(e),pack.zones=pack.zones.filter(t=>t.i!==e)}living(e){let t=pack.zones.find(({i:t})=>t===e);if(!t)throw Error(`Zone ${e} does not exist`);return t}regenerate(e=1){this.generate(e),T.remapEntityMultipliers(`zone`,new Map)}generate(e=1){let t=new Uint8Array(pack.cells.i.length);pack.zones=[],Object.values(this.config).forEach(n=>{let r=n.quantity*e,i=ae(r,r/2,0,100);for(;i--;)n.generate(t)});for(let e of pack.zones)e&&(e.tags??=[],e.cells=[...new Set(e.cells)])}addInvasion(e){let{cells:t,states:r}=pack,i=g.list({type:`war`,ongoing:!0}).filter(e=>e.defenders.length);if(!i.length)return;let{attackers:a,defenders:o,name:s}=O(i),[c,l]=[a[0],o[0]],u=t.i.filter(n=>e[n]||t.state[n]!==l?!1:t.c[n].some(e=>t.state[e]===c)),f=n(u,u.map(e=>(t.prosperity?.[e]||0)**2));if(f===void 0)return;let p=[],m=[f],h=w(5,30);for(;m.length;){let n=d(.4)?m.shift():m.pop();if(p.push(n),p.length>=h)break;t.c[n].forEach(n=>{e[n]||t.state[n]===l&&(e[n]=1,m.push(n))})}let _=E({Invasion:5,Occupation:4,Conquest:3,Incursion:2,Intervention:2,Assault:1,Foray:1,Intrusion:1,Irruption:1,Offensive:1,Pillaging:1,Plunder:1,Raid:1,Skirmishes:1}),v=`${S(r[c].name)} ${_}`,ee=`Troops of ${r[c].name} have crossed into ${r[l].name} in the ${s}. They raid, besiege and hold the land here, the richest along the border, and its people flee before them.`;pack.zones.push({i:pack.zones.length,name:v,note:ee,type:`Invasion`,cells:p,color:`url(#hatch1)`})}addRebels(e){let{cells:t,states:r}=pack,i=(e=.5)=>(1-e)**2,a=r.filter(e=>e.i&&!e.removed&&e.neighbors?.some(Boolean)),o=n(a,a.map(e=>i(xn.get(e.i)?.stability)));if(!o)return;let s=O(o.neighbors.filter(e=>e&&!r[e].removed));if(!s)return;let c=xn.getProvinces(o.i).filter(e=>e.province.people),l=c.length?n(c,c.map(e=>i(e.stability))):void 0,u=l?.province,d=e=>t.state[e]===o.i&&(!u||en.ofCell(e)===u),f=e=>t.c[e].some(e=>t.state[e]===s),p=[],m=[],h=t.i.filter(e=>d(e)&&f(e)),g=h.length?O(h):void 0,_=u?.burg?.cell,v=g??(u&&(_!==void 0&&d(_)?_:t.i.find(d)));v!==void 0&&m.push(v);let ee=w(10,30);for(;m.length;){let n=m.shift();if(p.push(n),p.length>=ee)break;t.c[n].forEach(t=>{e[t]||d(t)&&(e[t]=1,(g===void 0||t%4==0||f(t))&&m.push(t))})}let y=l?.parts,te=!!y&&y.burden<=-.1&&Object.values(y).every(e=>e>=y.burden),ne=E(te?{"Tax Revolt":3,"Tax Rebels":2,"Tithe Riots":1,"Peasant Revolt":1}:{Rebels:5,Insurrection:2,Mutineers:1,Insurgents:1,Rebellion:1,Renegades:1,Revolters:1,Revolutionaries:1,Rioters:1,Separatists:1,Secessionists:1,Conspiracy:1}),re=u?.id?pack.provinces[u.id]:void 0,ie=te?re??o:g!==void 0||!re?r[s]:re,ae=`${S(ie.name)} ${ne}`,oe=re?.name??o.name,se=y&&this.getUnrestCause(y),ce=te?`Crushed by the taxes of ${o.name}, the people of ${oe} refuse to pay and have taken up arms against the tax collectors.`:g===void 0?`${oe} has risen against the rule of ${o.name}${se?`. ${se}`:``}.`:`People of ${o.name} along the border with ${r[s].name} have taken up arms against their rulers, backed by their neighbor${se?`. ${se}`:``}.`;pack.zones.push({i:pack.zones.length,name:ae,note:ce,type:`Rebels`,cells:p,color:`url(#hatch3)`})}addProselytism(e){let{cells:t,religions:n}=pack,r=n.filter(e=>e.i&&!e.removed&&e.type===`Organized`),i=O(r);if(!i)return;let a=t.i.filter(e=>t.h[e]>=20&&t.pop[e]&&t.religion[e]!==i.i&&t.c[e].some(e=>t.religion[e]===i.i)),o=O(a);if(o===void 0)return;let s=t.religion[o],c=[],l=[o],u=w(10,30);for(;l.length;){let n=l.shift();if(c.push(n),c.length>=u)break;t.c[n].forEach(n=>{e[n]||t.religion[n]===s&&(t.h[n]<20||!t.pop[n]||(e[n]=1,l.push(n)))})}let d=`${S(i.name.split(` `)[0])} Proselytism`,f=`Missionaries of ${i.name} preach among the followers of ${n[s]?.name||`other faiths`} here, winning converts village by village.`;pack.zones.push({i:pack.zones.length,name:d,note:f,type:`Proselytism`,cells:c,color:`url(#hatch6)`})}addCrusade(e){let{cells:t,religions:n}=pack,r=n.filter(e=>!e.removed&&e.type===`Heresy`);if(!r.length)return;let i=O(r),a=t.i.filter(n=>!e[n]&&t.religion[n]===i.i);if(!a.length)return;for(let t of a)e[t]=1;let o=`${S(i.name.split(` `)[0])} Crusade`,s=`${i.name} is condemned as heresy. Crusaders march against its followers wherever they live, burning their shrines.`;pack.zones.push({i:pack.zones.length,name:o,note:s,type:`Crusade`,cells:Array.from(a),color:`url(#hatch6)`})}addDisease(e){let{cells:t,burgs:r}=pack,i=r.filter(t=>!e[t.cell]&&t.i&&!t.removed),a=n(i,this.getBurgTrade(i).map((e,t)=>Math.sqrt(e)*(i[t].port?2:1)));if(!a)return;let o=[],s=[],c=w(20,40),l=new we;for(l.push({e:a.cell,p:0},0);l.length;){let n=l.pop();(t.burg[n.e]||t.pop[n.e])&&o.push(n.e),e[n.e]=1,t.c[n.e].forEach(e=>{let t=b.getRoute(n.e,e)?5:100,r=n.p+t;r>c||(!s[e]||r<s[e])&&(s[e]=r,l.push({e,p:r},r))})}let u=this.getDiseaseName(`color`),d=this.getDiseaseName(`animal`),f=this.getDiseaseName(`adjective`),p=E({color:2,animal:1,adjective:1}),m=`${p===`color`?u:p===`animal`?d:f} ${E({Fever:5,Plague:3,Cough:3,Flu:2,Pox:2,Cholera:2,Typhoid:2,Leprosy:1,Smallpox:1,Pestilence:1,Malaria:1,Dropsy:1})}`,h=a.port?`the port of ${a.name}, brought by ships`:`the market of ${a.name}`,g=`An outbreak of ${m.toLowerCase()} that began in ${h}. Merchants and travelers carry it along the roads.`;pack.zones.push({i:pack.zones.length,name:m,note:g,type:`Disease`,cells:o,color:`url(#hatch12)`})}getUnrestCause(e){let t={remoteness:`The capital is far away, and its rule is weak here`,diversity:`Its people are strangers to the ruling culture`,corruption:`Corrupt officials have turned the people against their rulers`,army:`The army goes unpaid and does not keep order`},[n,r]=Object.entries(e).filter(([e])=>e in t).reduce((e,t)=>t[1]<e[1]?t:e,[``,0]);return r<=-.05?t[n]:void 0}getBurgTrade(e){let t=[];for(let[e,,,n,r,i]of pack.deals)n!==ke.kept&&(t[e]=(t[e]||0)+r*i);return e.map(e=>t[e.i]||0)}addFamine(e){let{cells:t,states:r}=pack;if(!t.prosperity)return;let i=(n,r)=>!e[n]&&t.pop[n]>0&&t.prosperity[n]>0&&t.prosperity[n]<=r,a=t.i.filter(e=>i(e,20)),o=n(a,a.map(e=>(21-t.prosperity[e])**2));if(o===void 0)return;let s=[],c=[o];e[o]=1;let l=w(10,40);for(;c.length&&s.length<l;){let n=c.shift();s.push(n);for(let r of t.c[n])i(r,30)&&(e[r]=1,c.push(r))}if(s.length<3)return;let u=r[t.state[o]],d=u?.i?u.name:x.getCulture(t.culture[o]),f=E({Famine:5,Hunger:2,Dearth:1,Starvation:1});pack.zones.push({i:pack.zones.length,name:`${S(d)} ${f}`,note:`The poorest countryside of ${d}. The harvest has failed, and its people have no money to buy grain from the markets, so they go hungry.`,type:`Famine`,cells:s,color:`url(#hatch10)`})}getDiseaseName(e){return O(e===`color`?[`Amber`,`Azure`,`Black`,`Blue`,`Brown`,`Crimson`,`Emerald`,`Golden`,`Green`,`Grey`,`Orange`,`Pink`,`Purple`,`Red`,`Ruby`,`Scarlet`,`Silver`,`Violet`,`White`,`Yellow`]:e===`animal`?[`Ape`,`Bear`,`Bird`,`Boar`,`Cat`,`Cow`,`Deer`,`Dog`,`Fox`,`Goat`,`Horse`,`Lion`,`Pig`,`Rat`,`Raven`,`Sheep`,`Spider`,`Tiger`,`Viper`,`Wolf`,`Worm`,`Wyrm`]:[`Blind`,`Bloody`,`Brutal`,`Burning`,`Deadly`,`Fatal`,`Furious`,`Great`,`Grim`,`Horrible`,`Invisible`,`Lethal`,`Loud`,`Mortal`,`Savage`,`Severe`,`Silent`,`Unknown`,`Venomous`,`Vicious`])}addDisaster(e){let{cells:t,burgs:n}=pack,r=O(n.filter(t=>!e[t.cell]&&t.i&&!t.removed));if(!r)return;e[r.cell]=1;let i=[],a=[],o=w(5,25),s=new we;for(s.push({e:r.cell,p:0},0);s.length;){let n=s.pop();(t.burg[n.e]||t.pop[n.e])&&i.push(n.e),e[n.e]=1,t.c[n.e].forEach(e=>{let t=w(1,10),r=n.p+t;r>o||(!a[e]||r<a[e])&&(a[e]=r,s.push({e,p:r},r))})}let c=E({Drought:3,Earthquake:3,Tornadoes:1,Wildfires:1,Storms:1,Blight:1}),l=`${S(r.name)} ${c}`,u={Drought:`No rain has fallen around ${r.name} for months. Wells run dry and the crops wither in the fields.`,Earthquake:`An earthquake has struck ${r.name} and the land around, toppling houses and blocking roads.`,Tornadoes:`Tornadoes have torn through the land around ${r.name}, leaving a trail of wrecked farms.`,Wildfires:`Wildfires burn around ${r.name}, and smoke hangs over the burnt fields and woods.`,Storms:`Storms batter ${r.name} and the land around, flattening crops and tearing off roofs.`,Blight:`A blight rots the crops around ${r.name}, and the harvest is lost.`}[c];pack.zones.push({i:pack.zones.length,name:l,note:u,type:`Disaster`,cells:i,color:`url(#hatch5)`})}addEruption(e){let{cells:t,markers:n}=pack,r=O(n.filter(t=>t.type===`volcanoes`&&!e[t.cell]));if(!r)return;e[r.cell]=1,r.note&&=r.note.replace(/^(Dormant|Active) volcano/,`Erupting volcano`);let i=r.name?`${r.name.replace(` Volcano`,``)} Eruption`:`Volcano Eruption`,a=[],o=[r.cell],s=w(10,30);for(;o.length;){let n=d(.5)?o.shift():o.pop();if(a.push(n),a.length>=s)break;t.c[n].forEach(n=>{e[n]||t.h[n]<20||(e[n]=1,o.push(n))})}pack.zones.push({i:pack.zones.length,name:i,note:`${r.name||`The volcano`} is erupting. Ash and lava cover the land around it, and people flee its slopes.`,type:`Eruption`,cells:a,color:`url(#hatch7)`})}addAvalanche(e){let{cells:t}=pack,n=t.i.filter(n=>!e[n]&&b.isConnected(n)&&t.h[n]>=70);if(!n.length)return;let r=O(n);e[r]=1;let i=[],a=[r],o=w(3,15);for(;a.length;){let n=d(.3)?a.shift():a.pop();if(i.push(n),i.length>=o)break;t.c[n].forEach(n=>{e[n]||t.h[n]<65||(e[n]=1,a.push(n))})}let s=`${S(x.getCultureShort(t.culture[r]))} Avalanche`;pack.zones.push({i:pack.zones.length,name:s,note:`Avalanches have buried the mountain road here. The pass is closed until the snow is cleared.`,type:`Avalanche`,cells:i,color:`url(#hatch5)`})}addFault(e){let t=pack.cells,n=t.i.filter(n=>!e[n]&&t.h[n]>50&&t.h[n]<70);if(!n.length)return;let r=O(n);e[r]=1;let i=[],a=[r],o=w(3,15);for(;a.length;){let n=a.pop();if(t.h[n]>=20&&i.push(n),i.length>=o)break;t.c[n].forEach(n=>{e[n]||t.r[n]||(e[n]=1,a.push(n))})}let s=`${S(x.getCultureShort(t.culture[r]))} Fault`;pack.zones.push({i:pack.zones.length,name:s,note:`A fault line where the ground cracks and shakes with frequent tremors. Few dare to build here.`,type:`Fault`,cells:i,color:`url(#hatch2)`})}addFlood(e){let t=pack.cells,r=he(t.fl.filter(Boolean))??0,i=e=>t.r[e]&&t.fl[e]>=r,a=t.i.filter(n=>!e[n]&&t.h[n]<50&&t.burg[n]&&i(n)),o=n(a,a.map(e=>t.fl[e]));if(o===void 0)return;e[o]=1;let s=t.r[o],c=[],l=[o],u=w(5,30);for(;l.length&&c.length<u;){let n=l.shift();if(c.push(n),i(n))for(let r of t.c[n])e[r]||t.h[r]<20||t.h[r]>=50||!i(r)&&t.h[r]>t.h[n]+3||(e[r]=1,l.push(r))}let d=pack.burgs[t.burg[o]].name,f=`${S(d)} Flood`,p=pack.rivers.find(e=>e.i===s);pack.zones.push({i:pack.zones.length,name:f,note:`The ${p?`${p.name} ${p.type.toLowerCase()}`:`river`} has burst its banks at ${d}, flooding the streets and the fields along it.`,type:`Flood`,cells:c,color:`url(#hatch13)`})}addTsunami(e){let{cells:t,features:n}=pack,r=t.i.filter(r=>!e[r]&&t.t[r]===-1&&n[t.f[r]].type!==`lake`);if(!r.length)return;let i=O(r);e[i]=1;let a=[],o=[i],s=w(10,30);for(;o.length;){let n=o.shift();if(t.t[n]===1&&a.push(n),a.length>=s)break;t.c[n].forEach(n=>{e[n]||t.t[n]>2||pack.features[t.f[n]].type!==`lake`&&(e[n]=1,o.push(n))})}let c=`${S(x.getCultureShort(t.culture[i]))} Tsunami`;pack.zones.push({i:pack.zones.length,name:c,note:`A great wave from the sea has struck this coast, wrecking harbors and drowning the villages along the shore.`,type:`Tsunami`,cells:a,color:`url(#hatch13)`})}},zr=[`Folk`,`Organized`,`Cult`,`Heresy`],Br=[`global`,`state`,`culture`],Vr={Number:1,Being:3,Adjective:5,"Color + Animal":5,"Adjective + Animal":5,"Adjective + Being":5,"Adjective + Genitive":1,"Color + Being":3,"Color + Genitive":3,"Being + of + Genitive":2,"Being + of the + Genitive":1,"Animal + of + Genitive":1,"Adjective + Being + of + Genitive":2,"Adjective + Animal + of + Genitive":2},Hr=[];for(let e in Vr)for(let t=0;t<Vr[e];t++)Hr.push(e);var K={number:[`One`,`Two`,`Three`,`Four`,`Five`,`Six`,`Seven`,`Eight`,`Nine`,`Ten`,`Eleven`,`Twelve`],being:`Ancestor.Ancient.Avatar.Brother.Champion.Chief.Council.Creator.Deity.Divine One.Elder.Enlightened Being.Father.Forebear.Forefather.Giver.God.Goddess.Guardian.Guide.Hierarch.Lady.Lord.Maker.Master.Mother.Numen.Oracle.Overlord.Protector.Reaper.Ruler.Sage.Seer.Sister.Spirit.Supreme Being.Transcendent.Virgin`.split(`.`),animal:`Antelope.Ape.Badger.Basilisk.Bear.Beaver.Bison.Boar.Buffalo.Camel.Cat.Centaur.Cerberus.Chimera.Cobra.Cockatrice.Crane.Crocodile.Crow.Cyclope.Deer.Dog.Direwolf.Drake.Dragon.Eagle.Elephant.Elk.Falcon.Fox.Goat.Goose.Gorgon.Gryphon.Hare.Hawk.Heron.Hippogriff.Horse.Hound.Hyena.Ibis.Jackal.Jaguar.Kitsune.Kraken.Lark.Leopard.Lion.Manticore.Mantis.Marten.Minotaur.Moose.Mule.Narwhal.Owl.Ox.Panther.Pegasus.Phoenix.Python.Rat.Raven.Roc.Rook.Scorpion.Serpent.Shark.Sheep.Snake.Sphinx.Spider.Swan.Tiger.Turtle.Unicorn.Viper.Vulture.Walrus.Wolf.Wolverine.Worm.Wyvern.Yeti`.split(`.`),adjective:`Aggressive.Almighty.Ancient.Beautiful.Benevolent.Big.Blind.Blond.Bloody.Brave.Broken.Brutal.Burning.Calm.Celestial.Cheerful.Crazy.Cruel.Dead.Deadly.Devastating.Distant.Disturbing.Divine.Dying.Eternal.Ethernal.Empyreal.Enigmatic.Enlightened.Evil.Explicit.Fair.Far.Fat.Fatal.Favorable.Flying.Friendly.Frozen.Giant.Good.Grateful.Great.Happy.High.Holy.Honest.Huge.Hungry.Illustrious.Immutable.Ineffable.Infallible.Inherent.Last.Latter.Lost.Loud.Lucky.Mad.Magical.Main.Major.Marine.Mythical.Mystical.Naval.New.Noble.Old.Otherworldly.Patient.Peaceful.Pregnant.Prime.Proud.Pure.Radiant.Resplendent.Sacred.Sacrosanct.Sad.Scary.Secret.Selected.Serene.Severe.Silent.Sleeping.Slumbering.Sovereign.Strong.Sunny.Superior.Supernatural.Sustainable.Transcendent.Transcendental.Troubled.Unearthly.Unfathomable.Unhappy.Unknown.Unseen.Waking.Wild.Wise.Worried.Young`.split(`.`),genitive:`Cold.Day.Death.Doom.Fate.Fire.Fog.Frost.Gates.Heaven.Home.Ice.Justice.Life.Light.Lightning.Love.Nature.Night.Pain.Snow.Springs.Summer.Thunder.Time.Victory.War.Winter`.split(`.`),theGenitive:[`Abyss`,`Blood`,`Dawn`,`Earth`,`East`,`Eclipse`,`Fall`,`Harvest`,`Moon`,`North`,`Peak`,`Rainbow`,`Sea`,`Sky`,`South`,`Stars`,`Storm`,`Sun`,`Tree`,`Underworld`,`West`,`Wild`,`Word`,`World`],color:`Amber.Black.Blue.Bright.Bronze.Brown.Coral.Crimson.Dark.Emerald.Golden.Green.Grey.Indigo.Lavender.Light.Magenta.Maroon.Orange.Pink.Plum.Purple.Red.Ruby.Sapphire.Teal.Turquoise.White.Yellow`.split(`.`)},Ur={Folk:{Shamanism:4,Animism:4,Polytheism:4,"Ancestor Worship":2,"Nature Worship":1,Totemism:1},Organized:{Polytheism:7,Monotheism:7,Dualism:3,Syncretism:2,Pantheism:2,"Non-theism":2,Philosophical:1,Ethical:1,Deism:1,Henotheism:1},Cult:{Cult:5,"Dark Cult":5,Sect:1},Heresy:{Heresy:1}},Wr={Shamanism:{"Culture + type":1},Animism:{"Culture + type":1},Polytheism:{"Random + type":4,"Random + ism":1,"Place + ism":1,"Culture + ism":2,"Place + ian + type":6,"Culture + type":4,"Type + of the + meaning":2},"Ancestor Worship":{"Culture + type":1},"Nature Worship":{"Culture + type":1},Totemism:{"Culture + type":1},Monotheism:{"Random + type":2,"Random + ism":1,"Supreme + ism":6,"Faith of + Supreme":6,"Place + ism":1,"Culture + ism":1,"Place + ian + type":4,"Culture + type":3},Dualism:{"Random + type":3,"Random + ism":1,"Place + ism":1,"Culture + ism":2,"Place + ian + type":5,"Culture + type":4,"Type + of the + meaning":3},Syncretism:{"Random + type":3,"Random + ism":2,"Place + ism":1,"Culture + ism":2,"Place + ian + type":5,"Culture + type":4,"Type + of the + meaning":2},Pantheism:{"Random + type":3,"Random + ism":1,"Place + ism":1,"Culture + ism":2,"Place + ian + type":5,"Culture + type":4,"Type + of the + meaning":2},"Non-theism":{"Random + type":3,"Random + ism":2,"Place + ism":1,"Culture + ism":3,"Place + ian + type":4,"Culture + type":5},Philosophical:{"Random + type":3,"Random + ism":2,"Place + ism":1,"Culture + ism":3,"Place + ian + type":4,"Culture + type":5},Ethical:{"Random + type":3,"Random + ism":2,"Place + ism":1,"Culture + ism":3,"Place + ian + type":4,"Culture + type":5},Deism:{"Random + type":2,"Random + ism":1,"Supreme + ism":3,"Faith of + Supreme":3,"Place + ism":1,"Culture + ism":2,"Place + ian + type":5,"Culture + type":4},Henotheism:{"Random + type":2,"Random + ism":1,"Supreme + ism":2,"Faith of + Supreme":2,"Place + ism":1,"Culture + ism":2,"Place + ian + type":6,"Culture + type":4,"Type + of the + meaning":2},Cult:{"Burg + ian + type":2,"Random + ian + type":1,"Type + of the + meaning":2},"Dark Cult":{"Burg + ian + type":2,"Random + ian + type":1,"Type + of the + meaning":3},Sect:{"Burg + ian + type":2,"Random + ian + type":1,"Type + of the + meaning":2},Heresy:{"Burg + ian + type":3,"Random + ism":3,"Random + ian + type":2,"Type + of the + meaning":1}},Gr={Shamanism:{Beliefs:3,Shamanism:1,Druidism:1,Spirits:1},Animism:{Spirits:3,Beliefs:1},Polytheism:{Pantheon:3,Deities:2,Gods:1},"Ancestor Worship":{Beliefs:1,Forefathers:2,Ancestors:2},"Nature Worship":{Beliefs:3,Druids:1,Spirits:1},Totemism:{Beliefs:2,Totems:2,Idols:1},Monotheism:{Religion:2,Church:3,Faith:1,Creed:1,Commandments:1},Dualism:{Religion:3,Faith:1},Syncretism:{Faith:2,Religion:2,Beliefs:1},Pantheism:{Religion:1,Faith:1},"Non-theism":{Beliefs:3,Spirits:1},Philosophical:{Philosophy:3,Doctrine:2,School:1,Way:1},Ethical:{Ethics:2,Doctrine:2,Path:2,Way:2,Precepts:1},Deism:{Faith:2,Religion:1,Church:1,Creed:1},Henotheism:{Faith:2,Religion:1,Gods:1,Pantheon:1},Cult:{Cult:4,Sect:2,Arcanum:1,Order:1,Worship:1,Mysticism:1},"Dark Cult":{Cult:2,Blasphemy:1,Circle:1,Coven:1,Idols:1,Occultism:1},Sect:{Sect:4,Society:1,Brotherhood:1,Circle:1,Way:1},Heresy:{Heresy:3,Sect:2,Apostates:1,Brotherhood:1,Circle:1,Dissent:1,Dissenters:1,Iconoclasm:1,Schism:1,Society:1}},Kr={Folk:()=>0,Organized:()=>ae(5,3,.1,10,1),Cult:()=>ae(.5,.5,.1,5,1),Heresy:()=>ae(1,.5,.1,5,1)};function qr(e){let t=pack.cultures[e]?.ancestry?.trim();return t?new Set(pack.cultures.filter(e=>e.i&&!e.removed&&e.ancestry?.trim()===t).map(e=>e.i)):new Set([e])}var Jr=new class{regenerate(){let e=pack.religions?.filter(e=>e.i&&e.lock&&!e.removed)??[];this.generate(),T.remapEntityMultipliers(`religion`,new Map([[0,0],...e.map(e=>[e.i,e.i])]))}generate(){let e=pack.religions?.filter(e=>e.i&&e.lock&&!e.removed)||[],t=this.generateFolkReligions(),n=this.generateOrganizedReligions(options.generation.religions.limit,e),r=this.specifyReligions([...t,...n]),i=this.combineReligions(r,e),a=this.expandReligions(i),o=this.defineOrigins(a,i),s=this.generateHeresies(o,a),c=[...o,...s];for(let e of c)e&&(e.tags=e.tags??[]);this.expandHeresies(c,a,s),pack.religions=c,pack.cells.religion=a,this.checkCenters()}generateFolkReligions(){let e=pack.cultures.filter(e=>e.i&&!e.removed),t=[],n=new Map;for(let r of e){let e=r.ancestry?.trim();if(e){let t=n.get(e);t?t.push(r):n.set(e,[r])}else t.push({type:`Folk`,form:E(Ur.Folk),culture:r.i,center:r.center})}for(let e of n.values()){let n=e[0];t.push({type:`Folk`,form:E(Ur.Folk),culture:n.i,center:n.center})}return t}generateOrganizedReligions(e,t){let n=pack.cells,r=e-t.filter(({type:e})=>e===`Organized`||e===`Cult`).length;if(r<1)return[];let i=u(),a=l(),o=Math.floor(w(1,4)/10*a.length),s=a.length-o,c=e=>e<s?`Organized`:`Cult`;return a.map((e,t)=>{let r=c(t);return{type:r,form:E(Ur[r]),culture:n.culture[e],center:e}});function l(){let a=[],o=Dt();for(let{center:e}of t)o.add(n.p[e]);let s=(options.map.graph.width+options.map.graph.height)/2/e;for(let e of i){let[t,i]=n.p[e];if(o.find(t,i,s)===void 0&&(a.push(e),o.add([t,i]),a.length===r))return a}return W.warn(`Placed only ${a.length} of ${r} religions`),a}function u(){let e=pack.burgs.filter(e=>e.i&&!e.removed);return e.length>=r?e.sort((e,t)=>t.population-e.population).map(e=>e.cell):n.i.filter(e=>n.s[e]>2).sort((e,t)=>n.s[t]-n.s[e])}}specifyReligions(e){let{cells:t,cultures:n}=pack;return e.map(({type:e,form:i,culture:a,center:o})=>{let s=this.getDeityName(a),c=i===`Non-theism`||i===`Animism`?null:s??null,l=t.state[o],[u,d]=this.generateReligionName(e,i,s,o);d===`state`&&!l&&(d=`global`);let f=Kr[e](),p=r(n[a],e);return{name:u,type:e,form:i,culture:a,center:o,deity:c,expansion:d,expansionism:f,color:p}});function r(e,t){return e.i?t===`Folk`?e.color:t===`Heresy`?En(e.color,.35,.2):t===`Cult`?En(e.color,.5,0):En(e.color,.25,.4):Sn()}}combineReligions(e,t){let n=[{name:`No religion`,i:0}],{lockedReligionQueue:i,reservedOriginIds:a,highestReservedIndex:o,codes:s,numberLockedFolk:c}=u(),l=Math.max(o+1,e.length+t.length+a.size+1-c);for(let o=1,c=0;o<l;o=n.length)if(o===i[0]?.i){let e=i.shift();n.push(e)}else if(a.has(o))n.push({i:o,type:`Folk`,culture:0,name:`Removed religion`,removed:!0});else if(c<e.length){let i=e[c];if(c++,i.type===`Folk`&&t.some(({type:e,culture:t})=>{if(e!==`Folk`)return!1;if(t===i.culture)return!0;let n=pack.cultures[i.culture]?.ancestry?.trim(),r=pack.cultures[t]?.ancestry?.trim();return!!(n&&r&&n===r)}))continue;let a=d(i),l=r(a,s);s.push(l),n.push({...i,i:o,name:a,code:l})}else n.push({i:o,type:`Folk`,culture:0,name:`Removed religion`,removed:!0});return n;function u(){let e=t.map(e=>({...e})).sort((e,t)=>e.i-t.i),n=new Set(t.map(e=>e.i)),r=new Set(t.flatMap(e=>e.origins??[]).filter(e=>e>0&&!n.has(e)));return{lockedReligionQueue:e,reservedOriginIds:r,highestReservedIndex:Math.max(...n,...r,0),codes:t.length>0?t.map(e=>e.code):[],numberLockedFolk:t.filter(({type:e})=>e===`Folk`).length}}function d({name:n,type:r,culture:i}){if(r!==`Folk`)return n;let a=qr(i);return(e.some(({type:e,culture:t,expansion:n})=>a.has(t)&&e===`Organized`&&n===`culture`)||t.some(({type:e,culture:t,expansion:n})=>a.has(t)&&e===`Organized`&&n===`culture`))&&n.slice(0,3)!==`Old`?`Old ${n}`:n}}defineOrigins(e,t){let n={Organized:{clusterSize:100,maxReligions:2},Cult:{clusterSize:50,maxReligions:3}},r=[...t];for(let i of t){let{i:t,type:a,culture:o,expansion:s,center:c}=i;if(t===0){r[t]={...i,origins:null};continue}if(i.lock||a===`Heresy`)continue;if(a===`Folk`){r[t]={...i,origins:[0]};continue}let l=qr(o),u=r.find(({culture:e,type:t})=>t===`Folk`&&l.has(e));if(u&&o&&s===`culture`&&se(2)(c)){r[t]={...i,origins:[u.i]};continue}let{clusterSize:d,maxReligions:f}=n[a],p=u?.i||0,m=this.getReligionsInRadius(pack.cells.c,c,e,t,d,f,p,r);r[t]={...i,origins:m}}return r}generateHeresies(e,t){let n=e.filter(e=>e.type===`Organized`&&!e.lock&&!e.removed&&(e.expansionism??0)>=3);if(!n.length)return[];let r=new Set(n.map(e=>e.i)),i=new Map;for(let e of pack.cells.i){let n=t[e];if(!r.has(n)||!pack.cells.c[e].some(e=>t[e]!==n))continue;let a=i.get(n)??[];a.push(e),i.set(n,a)}let a=new Set(e.filter(e=>!e.removed).map(e=>e.center)),o=e.map(e=>e.code),s=[];for(let t of n){let n=(i.get(t.i)??[]).filter(e=>!a.has(e)),r=ae(0,1,0,3);for(let i=0;i<r&&n.length;i++){let r=w(0,n.length-1),i=n.splice(r,1)[0],c=this.createHeresy(t,i,e.length+s.length,o);a.add(i),o.push(c.code),s.push(c)}}return s}createHeresy(e,t,n,i){let[a,o]=this.generateReligionName(`Heresy`,`Heresy`,e.deity??``,t);return{i:n,name:a,color:En(e.color,.4,.2),culture:pack.cells.culture[t],type:`Heresy`,form:e.form,deity:e.deity,expansion:o,expansionism:Kr.Heresy(),center:t,cells:0,area:0,rural:0,urban:0,origins:[e.i],code:r(a,i),tags:[]}}getReligionsInRadius(e,t,n,r,i,a,o,s){let c=new Set,l=[t],u={};for(let t=0;l.length&&t<i;t++){let t=l.shift();u[t]=!0;for(let i of e[t]){if(u[i])continue;u[i]=!0;let e=n[i];if(e&&e<r&&!this.wouldCreateOriginCycle(r,e,s)&&c.add(e),c.size>=a)return[...c];l.push(i)}}return c.size?[...c]:this.wouldCreateOriginCycle(r,o,s)?[0]:[o]}wouldCreateOriginCycle(e,t,n){let r=[t],i=new Set;for(;r.length;){let t=r.shift();if(t===e)return!0;t&&!i.has(t)&&(i.add(t),r.push(...(n[t]?.origins??[]).filter(e=>e!==null)))}return!1}getMaxExpansionCost(){let e=Math.sqrt(1e4/options.map.graph.points);return pack.cells.i.length/20*e*options.generation.cultures.growthRate}expandReligions(e){let{cells:t}=pack,n=this.spreadFolkReligions(e),r=new we,i=[],a=this.getMaxExpansionCost();e.filter(e=>e.i&&!e.lock&&e.type!==`Folk`&&e.type!==`Heresy`&&!e.removed).forEach(e=>{n[e.center]=e.i,r.push({e:e.center,p:0,r:e.i,s:t.state[e.center]},0),i[e.center]=1});let o=new Map(e.map(e=>[e.i,e]));for(;r.length;){let{e,p:s,r:c,s:l}=r.pop(),{culture:u,expansion:d,expansionism:f}=o.get(c);t.c[e].forEach(p=>{if(d===`culture`&&u!==t.culture[p]||d===`state`&&l!==t.state[p]||o.get(n[p])?.lock)return;let m=u===t.culture[p]?0:10,h=l===t.state[p]?0:10,g=this.getPassageCost(e,p),_=m+h+g,v=s+10+_/Math.max(f,.1);v>a||(!i[p]||v<i[p])&&(t.culture[p]&&(n[p]=c),i[p]=v,r.push({e:p,p:v,r:c,s:l},v))})}return n}expandHeresies(e,t,n){if(!n.length)return;let{cells:r}=pack,i=new we,a=[],o=this.getMaxExpansionCost(),s=new Map(e.map(e=>[e.i,e]));for(let e of n){let n=e.origins?.[0];n&&s.get(n)?.type===`Organized`&&(s.get(t[e.center])?.lock||(t[e.center]=e.i,i.push({e:e.center,p:0,r:e.i,b:n},0),a[e.center]=1))}for(;i.length;){let{e,p:n,r:c,b:l}=i.pop(),u=s.get(c);for(let d of r.c[e]){if(s.get(t[d])?.lock)continue;let f=t[d]===l?0:2e3,p=this.getPassageCost(e,d),m=n+10+(f+p)/Math.max(u.expansionism,.1);m>o||(!a[d]||m<a[d])&&(r.culture[d]&&(t[d]=c),a[d]=m,i.push({e:d,p:m,r:c,b:l},m))}}}normalizeHeresiesForExpansion(e,t){let n=new Map(e.map(e=>[e.i,e])),r=e.filter(e=>e.type===`Organized`&&!e.lock&&!e.removed);return e.filter(e=>e.type===`Heresy`&&!e.lock&&!e.removed).flatMap(i=>{let a=n.get(t[i.center]),o=[...(i.origins??[]).map(e=>n.get(e)),a,...r],s=new Set,c=o.find(t=>!t||s.has(t.i)?!1:(s.add(t.i),t.type===`Organized`&&!t.lock&&!t.removed&&!this.wouldCreateOriginCycle(i.i,t.i,e)));if(!c){i.removed=!0,i.origins=[0],i.cells=0,i.area=0,i.rural=0,i.urban=0;for(let t of e){if(t.lock||!t.origins?.includes(i.i))continue;let e=t.origins.filter(e=>e!==i.i);t.origins=e.length?e:[0]}return[]}return i.origins=[c.i],i.form=c.form,i.deity=c.deity,[i]})}getPassageCost(e,t){let n=b.getRoute(e,t);if(Ot(e,pack))return n?50:500;let r=pack.biomes[pack.cells.biome[t]].cost;return n?n.group===`roads`?1:r/3:r}spreadFolkReligions(e){let t=pack.cells,n=t.religion&&!0,r=new Uint16Array(t.i.length),i=e.filter(e=>e.type===`Folk`&&!e.removed),a=new Map;for(let e of i)a.set(e.culture,e.i);for(let e of i){let t=pack.cultures[e.culture]?.ancestry?.trim();if(t)for(let n of pack.cultures)n.i&&!n.removed&&n.ancestry?.trim()===t&&(a.has(n.i)||a.set(n.i,e.i))}for(let i of t.i){let o=n&&t.religion[i]||0;if(o&&e[o]?.lock&&!e[o]?.removed){r[i]=o;continue}let s=t.culture[i];r[i]=a.get(s)||0}return r}checkCenters(){let e=pack.cells;pack.religions.forEach(t=>{if(!t.i||e.religion[t.center]===t.i)return;let n=e.i.find(n=>e.religion[n]===t.i),r=pack.cultures[t.culture]?.center;n===void 0?t.type===`Folk`&&r&&(t.center=r):t.center=n})}recalculate(){let e=this.expandReligions(pack.religions),t=this.normalizeHeresiesForExpansion(pack.religions,e);this.expandHeresies(pack.religions,e,t),pack.cells.religion=e,this.checkCenters()}rename(e,t){let n=pack.religions[e];if(!n||n.removed)throw Error(`Religion ${e} does not exist`);n.name=u(t),n.code=r(n.name,pack.religions.flatMap(e=>e!==n&&e.code?[e.code]:[]))}recolor(e,t){this.living(e).color=Cn(t)}setDeity(e,t){this.living(e).deity=String(t??``).trim()||null}setType(e,t){this.living(e).type=oe(t,zr,`The type`)}setForm(e,t){this.living(e).form=u(t)}setExpansion(e,t){this.living(e).expansion=oe(t,Br,`The expansion`)}setExpansionism(e,t){if(typeof t!=`number`||!(t>=0&&t<=99))throw Error(`The expansionism must be a number from 0 to 99`);this.living(e).expansionism=t}remove(e){let t=this.living(e);if(!e)throw Error(`No religion cannot be removed`);pack.cells.religion.forEach((t,n)=>{t===e&&(pack.cells.religion[n]=0)}),t.removed=!0;for(let t of pack.religions)t.i&&!t.removed&&t.origins&&(t.origins=t.origins.filter(t=>t!==e),t.origins.length||(t.origins=[0]))}setPopulation(e,t,n){this.living(e);let{cells:r}=pack;v.setArea(v.landCells(t=>r.religion[t]===e),v.burgIds(t=>r.religion[t.cell]===e),t,n)}setLocked(e,t){let n=this.living(e);t?n.lock=!0:delete n.lock}setOrigins(e,t){this.living(e).origins=ie(pack.religions,e,t)}setCode(e,t){this.living(e).code=je(t)}moveCenter(e,t,n){let r=this.living(e);if(!e)throw Error(`Lands without religion have no center`);let i=B.requireCell(t,n);if(pack.cells.h[i]<20)throw Error(`A religion center cannot be placed in the water`);let a=pack.religions.find(e=>e.i&&!e.removed&&e!==r&&e.center===i);if(a)throw Error(`Cell ${i} is already the center of religion ${a.i}`);r.center=i}setCells(e,t){this.living(e);let{cells:n}=pack;if(!Array.isArray(t)||!t.length)throw Error(`Name at least one cell`);for(let e of t){if(!Number.isInteger(e)||e<0||e>=n.i.length)throw Error(`Cell ${e} does not exist`);if(n.h[e]<20)throw Error(`Cell ${e} is water; religions hold land only`)}for(let r of t)n.religion[r]=e}living(e){let t=pack.religions[e];if(!t||t.removed)throw Error(`Religion ${e} does not exist`);return t}add(e,t){let{cells:n,cultures:i,religions:a}=pack,o=B.requireCell(e,t);if(n.h[o]<20)throw Error(`A religion center cannot be placed in the water`);if(a.some(e=>e.i&&!e.removed&&e.center===o))throw Error(`Cell ${o} is already a religion center`);let s=n.religion[o],c=a.length,l=n.culture[o],u=qr(l),d=l!==0&&!a.some(({type:e,culture:t,removed:n})=>e===`Folk`&&u.has(t)&&!n),f=a[s],p=d?`Folk`:a[s].type===`Organized`?E({Organized:4,Cult:1,Heresy:2}):E({Organized:5,Cult:2}),m=a.map(e=>e.code);if(p===`Heresy`)return a.push(this.createHeresy(f,o,c,m)),n.religion[o]=c,c;let h=d?i[l].color:En(f.color,.3,0),g=E(Ur[p]),_=g===`Non-theism`||g===`Animism`?null:this.getDeityName(l)??null,[v,ee]=this.generateReligionName(p,g,_??``,o),y=r(v,m),te=this.getReligionsInRadius(n.c,o,n.religion,c,25,3,0,a),ne=p===`Folk`?[0]:te;return a.push({i:c,name:v,color:h,culture:l,type:p,form:g,deity:_,expansion:ee,expansionism:Kr[p](),center:o,cells:0,area:0,rural:0,urban:0,origins:ne,code:y,tags:[]}),n.religion[o]=c,c}getDeityName(e){if(e===void 0){W.error(`Please define a culture`);return}let t=this.generateMeaning();return`${x.getCultureDeity(e)}, The ${t}`}generateReligionName(e,t,n,r){let{cells:i,cultures:a,burgs:o,states:s}=pack,c=()=>x.getCulturePerson(i.culture[r]),l=E(Gr[t]),u=n.split(/[ ,]+/)[0],d=a[i.culture[r]],f=d?.ancestry?.trim(),p=e===`Folk`&&f||d?.name,m=e=>{let t=i.burg[r],n=i.state[r],a=t?Ce.nameOf(o[t]):n?s[n].name:c(),l=_(a.split(/[ ,]+/)[0]).replace(/-$/,``);return e?S(l):l},h=E(Wr[t]||Wr[e]);return e===`Folk`&&f?h===`Culture + ism`?[`${_(f)}ism`,`culture`]:[`${f} ${l}`,`culture`]:h===`Random + type`?[`${c()} ${l}`,`global`]:h===`Random + ism`?[`${_(c())}ism`,`global`]:h===`Supreme + ism`&&n?[`${_(u)}ism`,`global`]:h===`Faith of + Supreme`&&n?[`${O([`Faith`,`Way`,`Path`,`Word`,`Witnesses`])} of ${u}`,`global`]:h===`Place + ism`?[`${m()}ism`,`state`]:h===`Culture + ism`?[`${_(p)}ism`,`culture`]:h===`Place + ian + type`?[`${m(!0)} ${l}`,`state`]:h===`Culture + type`?[`${p} ${l}`,`culture`]:h===`Burg + ian + type`?[`${m(!0)} ${l}`,`global`]:h===`Random + ian + type`?[`${S(c())} ${l}`,`global`]:h===`Type + of the + meaning`?[`${l} of the ${this.generateMeaning()}`,`global`]:[`${_(c())}ism`,`global`]}generateMeaning(){let e=O(Hr);return e===`Number`?O(K.number):e===`Being`?O(K.being):e===`Adjective`?O(K.adjective):e===`Color + Animal`?`${O(K.color)} ${O(K.animal)}`:e===`Adjective + Animal`?`${O(K.adjective)} ${O(K.animal)}`:e===`Adjective + Being`?`${O(K.adjective)} ${O(K.being)}`:e===`Adjective + Genitive`?`${O(K.adjective)} ${O(K.genitive)}`:e===`Color + Being`?`${O(K.color)} ${O(K.being)}`:e===`Color + Genitive`?`${O(K.color)} ${O(K.genitive)}`:e===`Being + of + Genitive`?`${O(K.being)} of ${O(K.genitive)}`:e===`Being + of the + Genitive`?`${O(K.being)} of the ${O(K.theGenitive)}`:e===`Animal + of + Genitive`?`${O(K.animal)} of ${O(K.genitive)}`:e===`Adjective + Being + of + Genitive`?`${O(K.adjective)} ${O(K.being)} of ${O(K.genitive)}`:e===`Adjective + Animal + of + Genitive`?`${O(K.adjective)} ${O(K.animal)} of ${O(K.genitive)}`:(W.error(`Unknown generation approach`),O(K.being))}},Yr=new class{generate(){xe(`${options.map.seed}|lore`,()=>{let[e,t]=[x.getEra(),Ce.mapName()];D.rolls(`era`)&&this.setEra(e),D.rolls(`mapName`)&&this.rename(t)})}rename(e){options.map.lore.name=u(e)}setYear(e){if(typeof e!=`number`||!Number.isFinite(e))throw Error(`The year must be a number`);let{calendar:t}=options.map.lore,n=Math.round(e)-t.year;t.year+=n,g.shiftYears(n)}setEra(e,t){let{calendar:n}=options.map.lore;n.era=u(e),n.eraShort=t===void 0?x.getEraShort(n.era):u(t)}setDescription(e){if(typeof e!=`string`)throw Error(`The description must be text`);options.map.lore.description=e}},Xr=[`bubble`,`pin`,`square`,`squarish`,`diamond`,`hex`,`hexy`,`shieldy`,`shield`,`pentagon`,`heptagon`,`circle`,`no`],Zr={1:[`Camels`,`Antelopes`,`Jackals`,`Hyenas`,`Scorpions`,`Locusts`],2:[`Camels`,`Goats`,`Wolves`,`Foxes`,`Eagles`,`Falcons`],3:[`Antelopes`,`Buffalo`,`Elephants`,`Lions`,`Hyenas`,`Cranes`,`Zebras`],4:[`Bisons`,`Horses`,`Deer`,`Hares`,`Geese`,`Larks`,`Wolves`],5:[`Apes`,`Elephants`,`Leopards`,`Tigers`,`Parrots`,`Mantises`],6:[`Deer`,`Boars`,`Badgers`,`Foxes`,`Crows`,`Rooks`,`Bears`,`Wolves`],7:[`Apes`,`Jaguars`,`Panthers`,`Snakes`,`Spiders`,`Parrots`],8:[`Elk`,`Deer`,`Bears`,`Beavers`,`Owls`,`Ravens`],9:[`Elk`,`Moose`,`Wolves`,`Wolverines`,`Martens`,`Bears`,`Ravens`],10:[`Reindeer`,`Musk oxen`,`Wolves`,`Foxes`,`Geese`,`Hares`,`Owls`],12:[`Herons`,`Cranes`,`Ibises`,`Geese`,`Crocodiles`,`Frogs`]},Qr={"Healing Spring":5,"Purifying Well":2,"Enchanted Reservoir":1,"Creek of Luck":1,"Fountain of Youth":1,"Wisdom Spring":1,"Spring of Life":1,"Spring of Youth":1,"Healing Stream":1},$r={stone:10,wooden:1,lengthy:2,formidable:2,rickety:1,beaten:1,weathered:1},ei=[`Dark`,`Light`,`Bright`,`Golden`,`White`,`Black`,`Red`,`Pink`,`Purple`,`Blue`,`Green`,`Yellow`,`Amber`,`Orange`,`Brown`,`Grey`],ti=`Antelope.Ape.Badger.Bear.Beaver.Bison.Boar.Buffalo.Cat.Crane.Crocodile.Crow.Deer.Dog.Eagle.Elk.Fox.Goat.Goose.Hare.Hawk.Heron.Horse.Hyena.Ibis.Jackal.Jaguar.Lark.Leopard.Lion.Mantis.Marten.Moose.Mule.Narwhal.Owl.Panther.Rat.Raven.Rook.Scorpion.Shark.Sheep.Snake.Spider.Swan.Tiger.Turtle.Wolf.Wolverine.Camel.Falcon.Hound.Ox`.split(`.`),ni=`New.Good.High.Old.Great.Big.Major.Happy.Main.Huge.Far.Beautiful.Fair.Prime.Ancient.Golden.Proud.Lucky.Fat.Honest.Giant.Distant.Friendly.Loud.Hungry.Magical.Superior.Peaceful.Frozen.Divine.Favorable.Brave.Sunny.Flying`.split(`.`),ri=[`Boiled`,`Grilled`,`Roasted`,`Spit-roasted`,`Stewed`,`Stuffed`,`Jugged`,`Mashed`,`Baked`,`Braised`,`Poached`,`Marinated`,`Pickled`,`Smoked`,`Dried`,`Dry-aged`,`Corned`,`Fried`,`Pan-fried`,`Deep-fried`,`Dressed`,`Steamed`,`Cured`,`Syrupped`,`Flame-Broiled`],ii={Cattle:[`beef`,`veal`],Sheep:[`lamb`,`mutton`],Game:[`hare`,`rabbit`,`hart`,`deer`,`antlers`,`bear`,`buffalo`,`badger`,`beaver`,`boar`,`pheasant`],Fish:[`carp`,`bass`,`pike`,`catfish`,`sturgeon`,`escallop`,`eel`],Whales:[`whale`,`seal`],Camels:[`camel`],Grain:[`bread`,`pie`,`cake`,`pottage`,`pudding`,`pasta`],Olives:[`olives`],Dates:[`dates`],Cheese:[`cheese`]},ai=[`pork`,`bacon`,`chicken`,`goose`,`duck`,`pigeon`,`chevon`,`eggs`,`onions`,`carrot`,`potato`,`beet`,`garlic`,`cabbage`,`spinach`,`peas`,`beans`,`pumpkin`,`apples`,`pears`,`rat tails`,`pig ears`],oi=[`rice`,`chickpea`,`eggplant`,`zucchini`,`pepper`,`tomatoes`,`melon`,`oranges`,`mango`],si=[`hot`,`cold`,`fire`,`ice`,`smoky`,`misty`,`shiny`,`sweet`,`bitter`,`salty`,`sour`,`sparkling`,`smelly`],ci={Wine:[`wine`,`brandy`],Beer:[`beer`,`ale`],Liquor:[`gin`,`whisky`,`rum`,`vodka`,`tequila`,`absinthe`,`liquor`,`spirits`],Grain:[`kvass`],Honey:[`mead`,`nectar`],Sugarcane:[`rum`],Tea:[`tea`],Cattle:[`milk`],Horses:[`kumis`]},li=[`water`,`cider`,`juice`,`sap`],ui=[`A gorgeous waterfall flows here.`,`The rapids of an exceptionally beautiful waterfall.`,`An impressive waterfall has cut through the land.`,`The cascades of a stunning waterfall.`,`A river drops down from a great height forming a wondrous waterfall.`,`A breathtaking waterfall cuts through the landscape.`],di=[`Locals`,`Elders`,`Inscriptions`,`Tipplers`,`Legends`,`Whispers`,`Rumors`,`Journeying folk`,`Tales`],fi=[`great`,`big`,`huge`,`prime`,`golden`,`proud`,`lucky`,`fat`,`giant`,`hungry`,`magical`,`superior`,`terrifying`,`horrifying`,`feared`],pi=[`Ogre`,`Troll`,`Cyclops`,`Giant`,`Monster`,`Beast`,`Dragon`,`Undead`,`Ghoul`,`Vampire`,`Hag`,`Banshee`,`Bearded Devil`,`Roc`,`Hydra`,`Warg`],mi=[`steals cattle at night`,`prefers eating children`,`doesn't mind human flesh`,`keeps the region at bay`,`eats kids whole`,`abducts young women`,`terrorizes the region`,`harasses travelers in the area`,`snatches people from homes`,`attacks anyone who dares to approach its lair`,`attacks unsuspecting victims`],hi=`Apes.Badgers.Bears.Beavers.Bisons.Boars.Cats.Crows.Dogs.Foxes.Hares.Hawks.Hyenas.Jackals.Jaguars.Leopards.Lions.Owls.Panthers.Rats.Ravens.Rooks.Scorpions.Sharks.Snakes.Spiders.Tigers.Wolfs.Wolverines.Falcons`.split(`.`),gi={brigands:4,bandits:3,robbers:1,highwaymen:1},_i=[`Statue`,`Obelisk`,`Monument`,`Column`,`Monolith`,`Pillar`,`Megalith`,`Stele`,`Runestone`,`Sculpture`,`Effigy`,`Idol`],vi={cypriot:`𐠁𐠂𐠃𐠄𐠅𐠈𐠊𐠋𐠌𐠍𐠎𐠏𐠐𐠑𐠒𐠓𐠔𐠕𐠖𐠗𐠘𐠙𐠚𐠛𐠜𐠝𐠞𐠟𐠠𐠡𐠢𐠣𐠤𐠥𐠦𐠧𐠨𐠩𐠪𐠫𐠬𐠭𐠮𐠯𐠰𐠱𐠲𐠳𐠴𐠵𐠷𐠸𐠼𐠿      `,geez:`ሀለሐመሠረሰቀበተኀነአከወዐዘየደገጠጰጸፀፈፐ   `,coptic:`ⲲⲴⲶⲸⲺⲼⲾⳀⳁⳂⳃⳄⳆⳈⳊⳌⳎⳐⳒⳔⳖⳘⳚⳜⳞⳠⳢⳤ⳥⳧⳩⳪ⳫⳬⳭⳲ⳹⳾   `,tibetan:`ༀ༁༂༃༄༅༆༇༈༉༊་༌༐༑༒༓༔༕༖༗༘༙༚༛༜༠༡༢༣༤༥༦༧༨༩༪༫༬༭༮༯༰༱༲༳༴༵༶༷༸༹༺༻༼༽༾༿`,mongolian:`᠀᠐᠑᠒ᠠᠡᠦᠧᠨᠩᠪᠭᠮᠯᠰᠱᠲᠳᠵᠻᠼᠽᠾᠿᡀᡁᡆᡍᡎᡏᡐᡑᡒᡓᡔᡕᡖᡗᡙᡜᡝᡞᡟᡠᡡᡭᡮᡯᡰᡱᡲᡳᡴᢀᢁᢂᢋᢏᢐᢑᢒᢓᢛᢜᢞᢟᢠᢡᢢᢤᢥᢦ`},yi=[`City`,`Town`,`Settlement`,`Pyramid`,`Fort`,`Stronghold`,`Temple`,`Sacred site`,`Mausoleum`,`Outpost`,`Fortification`,`Fortress`,`Castle`],bi={Library:3,Archive:1,Collection:1},xi=[`Fantastical`,`Wondrous`,`Incomprehensible`,`Magical`,`Extraordinary`,`Unmissable`,`World-famous`,`Breathtaking`],Si=[`Joust`,`Competition`,`Melee`,`Tournament`,`Contest`],Ci=[`cunning`,`might`,`speed`,`the greats`,`acumen`,`brutality`],wi=[`gala`,`dance`,`performance`,`ball`,`soiree`,`jamboree`,`exhibition`,`carnival`,`festival`,`jubilee`,`celebration`,`gathering`,`fete`],Ti=[`great and the good`,`nobility`,`local elders`,`foreign dignitaries`,`spiritual leaders`,`suspected revolutionaries`],Ei=[`Entrancing`,`Diaphanous`,`Illusory`,`Distant`,`Peculiar`],Di={Cave:10,Cavern:8,Chasm:6,Ravine:6,Fracture:5,Grotto:4,Pit:4,Sinkhole:2,Hole:2},Oi={"a good spot to hid treasure":5,"the home of strange monsters":5,"totally empty":4,"endlessly deep and unexplored":4,"completely flooded":2,"slowly filling with lava":1},ki=[`Demonic`,`Interdimensional`,`Abyssal`,`Cosmic`,`Cataclysmic`,`Subterranean`,`Ancient`],Ai=[`all known nearby beings to flee in terror`,`cracks in reality itself to form`,`swarms of foes to spill forth`,`nearby plants to wither and decay`,`an emmissary to step through with an all-powerful relic`],ji={Necropolis:5,Crypt:2,Tomb:2,Graveyard:1,Cemetery:2,Mausoleum:1,Sepulchre:1},Mi=[`A foreboding necropolis shrouded in perpetual darkness, where eerie whispers echo through the winding corridors and spectral guardians stand watch over the tombs of long-forgotten souls.`,`A towering necropolis adorned with macabre sculptures and guarded by formidable undead sentinels. Its ancient halls house the remains of fallen heroes, entombed alongside their cherished relics.`,`This ethereal necropolis seems suspended between the realms of the living and the dead. Wisps of mist dance around the tombstones, while haunting melodies linger in the air, commemorating the departed.`,`Rising from the desolate landscape, this sinister necropolis is a testament to necromantic power. Its skeletal spires cast ominous shadows, concealing forbidden knowledge and arcane secrets.`,`An eerie necropolis where nature intertwines with death. Overgrown tombstones are entwined by thorny vines, and mournful spirits wander among the fading petals of once-vibrant flowers.`,`A labyrinthine necropolis where each step echoes with haunting murmurs. The walls are adorned with ancient runes, and restless spirits guide or hinder those who dare to delve into its depths.`,`This cursed necropolis is veiled in perpetual twilight, perpetuating a sense of impending doom. Dark enchantments shroud the tombs, and the moans of anguished souls resound through its crumbling halls.`,`A sprawling necropolis built within a labyrinthine network of catacombs. Its halls are lined with countless alcoves, each housing the remains of the departed, while the distant sound of rattling bones fills the air.`,`A desolate necropolis where an eerie stillness reigns. Time seems frozen amidst the decaying mausoleums, and the silence is broken only by the whispers of the wind and the rustle of tattered banners.`,`A foreboding necropolis perched atop a jagged cliff, overlooking a desolate wasteland. Its towering walls harbor restless spirits, and the imposing gates bear the marks of countless battles and ancient curses.`],Ni=[{subject:`Bandits`,verb:`have set an ambush`},{subject:`Wild beasts`,verb:`have been sighted`},{subject:`A lone traveler`,verb:`was seen wandering`},{subject:`Cultists`,verb:`gather in secret`},{subject:`A pilgrim`,verb:`walks the road`},{subject:`Refugees`,verb:`have made camp`},{subject:`Smugglers`,verb:`move under cover of night`},{subject:`A hermit`,verb:`dwells alone`},{subject:`Mercenaries`,verb:`ride through`},{subject:`Poachers`,verb:`have been active`}];function Pi(e){return e?qe(e.replaceAll(`-`,` `)):`Marker`}var Fi=new Set([`volcanoes`,`hot-springs`,`battlefields`,`dungeons`,`hill-monsters`,`sacred-forests`,`sacred-pineries`,`sacred-palm-groves`,`statues`,`ruins`,`migration`,`mirage`,`caves`,`rifts`,`disturbed-burials`,`necropolises`,`encounters`]),Ii=(e,t)=>n=>{if(typeof n!=`number`||!(n>=e&&n<=t))throw Error(`Expected a number from ${e} to ${t}`);return n},Li={size:Ii(1,500),px:Ii(1,50),dx:Ii(0,100),dy:Ii(0,100),pin:e=>oe(e,Xr,`The pin`),fill:Cn,stroke:Cn,iconFill:Cn,iconStroke:Cn},Ri=new class{configuration;occupied=[];tradeIndex;tradeSource=null;get config(){return this.configuration??=this.getDefaultConfig(),this.configuration}set config(e){this.configuration=e}getConfig(){return this.config}setConfig(e){this.config=e}generate(){this.resetConfig(),pack.markers=[],this.occupied=[],this.generateTypes()}regenerate(){this.occupied=[],pack.markers=pack.markers.filter(({lock:e,cell:t})=>e?(this.occupied[t]=!0,!0):!1),this.generateTypes()}add(e){let t=this.config.find(t=>t.type===e.type);if(t){let{icon:n,type:r,dx:i,dy:a,px:o,size:s,pin:c,fill:l,stroke:u}=t;return e=this.addMarker({icon:n,type:r,dx:i,dy:a,px:o,size:s,pin:c,fill:l,stroke:u},e),t.add(e,e.cell),e}let n=_t(pack.markers)?.i+1||0,r={...e,i:n,name:e.name||Pi(e.type),tags:e.tags??[]};return pack.markers.push(r),this.occupied[e.cell]=!0,r}rename(e,t){let n=pack.markers.find(t=>t.i===e);if(!n)throw Error(`Marker ${e} does not exist`);n.name=u(t)}setIcon(e,t){this.living(e).icon=ve.reference(t)}setType(e,t){this.living(e).type=u(t)}setHidden(e,t){let n=this.living(e);t?n.hidden=!0:delete n.hidden}move(e,t,n){let r=this.living(e),i=B.requireCell(t,n);Object.assign(r,{x:A(t,1),y:A(n,1),cell:i})}setPinned(e,t){let n=this.living(e);t?n.pinned=!0:delete n.pinned}setLocked(e,t){let n=this.living(e);t?n.lock=!0:delete n.lock}setAppearance(e,t){let n=this.living(e);if(typeof t!=`object`||!t)throw Error(`The appearance must be an object`);let r={};for(let[e,n]of Object.entries(t)){if(!(e in Li))throw Error(`Unknown marker appearance ${e}; known: ${Object.keys(Li).join(`, `)}`);r[e]=n===null?null:Li[e](n)}for(let[e,t]of Object.entries(r))t===null?delete n[e]:Object.assign(n,{[e]:t})}living(e){let t=pack.markers.find(t=>t.i===e);if(!t)throw Error(`Marker ${e} does not exist`);return t}place(e,t,n,r={}){if(typeof r!=`object`||!r||Array.isArray(r))throw Error(`The marker details must be an object: { name, note, icon }`);let i=Object.keys(r).find(e=>![`name`,`note`,`icon`].includes(e));if(i)throw Error(`Unknown marker detail ${i}; known: name, note, icon`);let{name:a,note:o,icon:s}=r,c=B.requireCell(e,t),l={x:A(e,2),y:A(t,2),cell:c,type:u(n)},d=this.config.some(e=>e.type===l.type);if(!d&&!o)throw Error(`Marker type ${l.type} generates no legend; give the marker a note`);a!==void 0&&(l.name=u(a)),s===void 0?d||(l.icon=ve.glyph(`❓`)):l.icon=ve.reference(s);let f=this.add(l);return l.name&&(f.name=l.name),o&&kn.write(`marker:${f.i}`,o),f.i}remove(e){this.living(e),pack.markers=pack.markers.filter(t=>t.i!==e)}listParty({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.burg[t])}addParty(e,t){pack.markers.some(t=>t.type===`party`&&t.i!==e.i&&t.note)||(e.name=`The Party`,e.note=`Current location of the adventuring party.`)}getDefaultConfig(){let e=options.map.cultures.set.includes(`Fantasy`);return[{type:`volcanoes`,icon:`🌋`,dx:52,px:13,min:10,each:500,multiplier:1,list:this.listVolcanoes.bind(this),add:this.addVolcano.bind(this)},{type:`hot-springs`,icon:`♨️`,dy:52,min:30,each:1200,multiplier:1,list:this.listHotSprings.bind(this),add:this.addHotSpring.bind(this)},{type:`water-sources`,icon:`💧`,min:1,each:1e3,multiplier:1,list:this.listWaterSources.bind(this),add:this.addWaterSource.bind(this)},{type:`guild-halls`,icon:`🏛️`,min:1,each:1,multiplier:1,list:this.listGuildHalls.bind(this),add:this.addGuildHall.bind(this)},{type:`mines`,icon:`⛏️`,dx:48,px:13,min:1,each:6,multiplier:1,list:this.listMines.bind(this),weight:this.weighMines.bind(this),add:this.addMine.bind(this)},{type:`bridges`,icon:`🌉`,px:14,min:1,each:5,multiplier:1,list:this.listBridges.bind(this),weight:e=>Math.sqrt(this.trade.burgTrade[pack.cells.burg[e]]||0),add:this.addBridge.bind(this)},{type:`merchant-houses`,icon:`⚖️`,min:3,each:8,multiplier:1,list:this.listMerchantHouses.bind(this),weight:e=>Math.max(0,this.trade.margin[pack.cells.market?.[e]]||0),add:this.addMerchantHouse.bind(this)},{type:`inns`,icon:`🍻`,px:14,min:1,each:10,multiplier:1,list:this.listInns.bind(this),weight:this.weighInns.bind(this),add:this.addInn.bind(this)},{type:`lighthouses`,icon:`🚨`,px:14,min:1,each:2,multiplier:1,list:this.listLighthouses.bind(this),add:this.addLighthouse.bind(this)},{type:`waterfalls`,icon:`💦`,dy:54,px:16,min:1,each:5,multiplier:1,list:this.listWaterfalls.bind(this),add:this.addWaterfall.bind(this)},{type:`battlefields`,icon:`⚔️`,dy:52,min:50,each:700,multiplier:1,list:this.listBattlefields.bind(this),add:this.addBattlefield.bind(this)},{type:`dungeons`,icon:`🗝️`,dy:51,px:13,min:30,each:200,multiplier:1,list:this.listDungeons.bind(this),add:this.addDungeon.bind(this)},{type:`lake-monsters`,icon:`🐉`,dy:48,min:2,each:10,multiplier:1,list:this.listLakeMonsters.bind(this),add:this.addLakeMonster.bind(this)},{type:`sea-monsters`,icon:`🦑`,min:50,each:700,multiplier:1,list:this.listSeaMonsters.bind(this),add:this.addSeaMonster.bind(this)},{type:`hill-monsters`,icon:`👹`,dy:54,px:13,min:30,each:600,multiplier:1,list:this.listHillMonsters.bind(this),add:this.addHillMonster.bind(this)},{type:`sacred-mountains`,icon:`🗻`,dy:48,min:1,each:5,multiplier:1,list:this.listSacredMountains.bind(this),add:this.addSacredMountain.bind(this)},{type:`sacred-forests`,icon:`🌳`,min:30,each:1e3,multiplier:1,list:this.listSacredForests.bind(this),add:this.addSacredForest.bind(this)},{type:`sacred-pineries`,icon:`🌲`,px:13,min:30,each:800,multiplier:1,list:this.listSacredPineries.bind(this),add:this.addSacredPinery.bind(this)},{type:`sacred-palm-groves`,icon:`🌴`,px:13,min:1,each:100,multiplier:1,list:this.listSacredPalmGroves.bind(this),add:this.addSacredPalmGrove.bind(this)},{type:`brigands`,icon:`💰`,px:13,min:50,each:100,multiplier:1,list:this.listBrigands.bind(this),weight:this.weighBrigands.bind(this),add:this.addBrigands.bind(this)},{type:`pirates`,icon:`🏴‍☠️`,dx:51,min:40,each:400,multiplier:1,list:this.listPirates.bind(this),weight:this.weighPirates.bind(this),add:this.addPirates.bind(this)},{type:`statues`,icon:`🗿`,min:80,each:1200,multiplier:1,list:this.listStatues.bind(this),add:this.addStatue.bind(this)},{type:`ruins`,icon:`🏺`,min:80,each:1200,multiplier:1,list:this.listRuins.bind(this),add:this.addRuins.bind(this)},{type:`libraries`,icon:`📚`,min:10,each:1200,multiplier:1,list:this.listLibraries.bind(this),add:this.addLibrary.bind(this)},{type:`circuses`,icon:`🎪`,min:80,each:1e3,multiplier:1,list:this.listCircuses.bind(this),add:this.addCircus.bind(this)},{type:`jousts`,icon:`🤺`,dx:48,min:5,each:500,multiplier:1,list:this.listJousts.bind(this),add:this.addJoust.bind(this)},{type:`fairs`,icon:`🎠`,min:50,each:1e3,multiplier:1,list:this.listFairs.bind(this),weight:this.weighFairs.bind(this),add:this.addFair.bind(this)},{type:`customs-houses`,icon:`🛃`,min:1,each:3,multiplier:1,list:this.listCustomsHouses.bind(this),weight:this.weighCustomsHouses.bind(this),add:this.addCustomsHouse.bind(this)},{type:`canoes`,icon:`🛶`,min:500,each:2e3,multiplier:1,list:this.listCanoes.bind(this),add:this.addCanoe.bind(this)},{type:`migration`,icon:`🐗`,min:20,each:1e3,multiplier:1,list:this.listMigrations.bind(this),add:this.addMigration.bind(this)},{type:`dances`,icon:`💃🏽`,min:50,each:1e3,multiplier:1,list:this.listDances.bind(this),add:this.addDances.bind(this)},{type:`mirage`,icon:`꩜`,min:10,each:600,multiplier:1,list:this.listMirage.bind(this),add:this.addMirage.bind(this)},{type:`caves`,icon:`🦇`,min:60,each:1e3,multiplier:1,list:this.listCaves.bind(this),add:this.addCave.bind(this)},{type:`portals`,icon:`🌀`,px:14,min:16,each:8,multiplier:+e,list:this.listPortals.bind(this),add:this.addPortal.bind(this)},{type:`rifts`,icon:`🎆`,min:5,each:3e3,multiplier:+e,list:this.listRifts.bind(this),add:this.addRift.bind(this)},{type:`disturbed-burials`,icon:`💀`,min:20,each:3e3,multiplier:+e,list:this.listDisturbedBurial.bind(this),add:this.addDisturbedBurial.bind(this)},{type:`necropolises`,icon:`🪦`,min:20,each:1e3,multiplier:1,list:this.listNecropolis.bind(this),add:this.addNecropolis.bind(this)},{type:`encounters`,icon:`🧙`,min:10,each:600,multiplier:1,list:this.listEncounters.bind(this),add:this.addEncounter.bind(this)},{type:`party`,icon:`🚩`,size:46,pin:`pin`,fill:`#ffffff`,stroke:`#d4351c`,min:1,each:2**53-1,multiplier:1,list:this.listParty.bind(this),add:this.addParty.bind(this)}].map(e=>({...e,icon:ve.glyph(e.icon)}))}resetConfig(){this.config=this.getDefaultConfig()}generateTypes(){this.config.forEach(({type:e,icon:t,dx:n,dy:r,px:i,size:a,pin:o,fill:s,stroke:c,min:l,each:u,multiplier:d,list:f,weight:p,add:m})=>{if(d===0)return;let h=Array.from(f(pack)),g=p&&h.map(p),_=Fi.has(e)?options.map.graph.points/1e4:1,v=this.getQuantity(h,l,u*_,d);for(;v&&h.length;){let[l]=g?this.extractWeighted(h,g):this.extractAnyElement(h),u=this.addMarker({icon:t,type:e,dx:n,dy:r,px:i,size:a,pin:o,fill:s,stroke:c},{cell:l});u&&(m(u,l),v--)}}),this.occupied=[]}getQuantity(e,t,n,r){if(!e.length||e.length<t/r)return 0;let i=Math.ceil(e.length/n*r);return Math.min(e.length,i)}extractAnyElement(e){let t=Math.floor(Math.random()*e.length);return e.splice(t,1)}extractWeighted(e,t){let n=t.reduce((e,t)=>e+t,0),r=Math.random(),i=Math.floor(r*e.length);if(n){let e=r*n-t[0];for(i=0;e>=0&&i<t.length-1;)e-=t[++i]}return t.splice(i,1),e.splice(i,1)}get trade(){return this.tradeIndex&&this.tradeSource===pack.deals||(this.tradeIndex=this.indexTrade(),this.tradeSource=pack.deals),this.tradeIndex}indexTrade(){let{burgs:e,markets:t}=pack,n=[],r=[],i=[],a=[],o=new Map;for(let t of pack.deals??[]){let[s,c,l,u,d,f,,p]=t;if(u===ke.kept||(n[c]=(n[c]||0)+d*f,a[s]=(a[s]||0)+d*f,r[c]=(r[c]||0)+Ne.getMargin(t),i[s]??=new Set,i[s].add(l),!p))continue;let m=this.getStatePair(e[s]?.state||0,me.getState(me.get(c)));o.set(m,(o.get(m)||0)+p)}for(let{i:e,rural:i}of t??[])i&&(n[e]=(n[e]||0)+i.earned+i.spent,r[e]=(r[e]||0)+(i.margin||0));return{volume:n,margin:r,goods:i.map(e=>e.size),burgTrade:a,tariffs:o,guilds:this.indexGuilds()}}indexGuilds(){let e=[],t=[],n=new Map,r=[],i=[];for(let a of pack.burgs)if(a.i&&!a.removed)for(let[o,s]of a.production??[]){let c=T.get(o);if(!c?.recipes?.length)continue;let l=(a.state||0)*65536+o;e[o]=(e[o]||0)+s,t[o]=(t[o]||0)+1,n.set(l,(n.get(l)||0)+s),r[a.i]=(r[a.i]||0)+s*c.value,i.push({burg:a,good:c,units:s,stateKey:l})}let a=new Map;for(let{burg:o,good:s,units:c,stateKey:l}of i){let i=c*s.value;if(i<15||i/r[o.i]<.25)continue;let u=c/e[s.i]*Math.sqrt(t[s.i]*(c/n.get(l)));u<.75||u<=(a.get(o.i)?.renown??0)||a.set(o.i,{good:s,renown:u})}return a}getStatePair(e,t){return e<t?e*65536+t:t*65536+e}getMarketTrade(e){return Math.sqrt(this.trade.volume[pack.cells.market?.[e]]||0)}addMarker(e,t){let{cell:n}=t;if(n===void 0)return;let r=_t(pack.markers)?.i+1||0,[i,a]=this.getMarkerCoordinates(n),o=t.type??e.type,s={...e,x:i,y:a,...t,cell:n,i:r,name:t.name||Pi(o),tags:t.tags??[]};return pack.markers.push(s),this.occupied[n]=!0,s}getMarkerCoordinates(e){let{cells:t,burgs:n}=pack,r=t.burg[e];if(r){let{x:e,y:t}=n[r];return[e,t]}return t.p[e]}listVolcanoes({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.h[t]>=70)}addVolcano(e,t){let{cells:n}=pack,r=x.getCulture(n.culture[t]),i=d(.3)?`Mount ${r}`:d(.7)?`${r} Volcano`:r,a=d(.6)?`Dormant`:d(.4)?`Active`:`Erupting`;e.name=i,e.note=`${a} volcano. Height: ${pn(n.p[t],pack,grid)}.`}listHotSprings({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.h[t]>50&&e.culture[t])}addHotSpring(e,t){let{cells:n}=pack,r=x.getCulture(n.culture[t]),i=fn(ae(35,15,20,100)),a=d(.3)?`Hot Springs of ${r}`:d(.7)?`${r} Hot Springs`:r,o=`A geothermal springs with naturally heated water that provide relaxation and medicinal benefits. Average temperature is ${i}.`;e.name=a,e.note=o}listWaterSources({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.h[t]>30&&e.r[t])}addWaterSource(e,t){let{cells:n}=pack,r=E(Qr);e.name=`${x.getCulture(n.culture[t])} ${r}`,e.note=`This legendary water source is whispered about in ancient tales and believed to possess mystical properties. The spring emanates crystal-clear water, shimmering with an otherworldly iridescence that sparkles even in the dimmest light.`}getMinedGood(e){let t=T.get(pack.cells.good[e]);if(t?.tags.some(e=>e===`ore`||e===`mineral`))return pack.burgs[pack.cells.burg[e]]?.production?.some(([e])=>e===t.i)?t:void 0}getMarketGoods(e){let t=pack.cells.market?.[e],n=me.get(t);if(!n)return new Set;let r=Object.keys(n.goods).filter(e=>n.goods[+e].stock>0).map(Number);for(let[,e,n]of pack.deals??[])e===t&&r.push(n);return new Set(r.map(e=>T.get(e)?.name).filter(e=>e!==void 0))}getDeposit(e){let t=T.get(pack.cells.good[e]);if(pack.cells.burg[e]&&t?.tags.some(e=>e===`ore`||e===`mineral`))return t}listMines({cells:e}){return e.i.filter(e=>!this.occupied[e]&&this.getDeposit(e))}weighMines(e){let t=this.getDeposit(e);return t?t.value**2*(t.tags.includes(`luxury`)?4:1):0}addMine(e,t){let{cells:n}=pack,r=this.getMinedGood(t),i=(r??this.getDeposit(t))?.name.toLowerCase()??`ore`,a=pack.burgs[n.burg[t]];if(!a?.i)return;if(!r&&pack.deals?.length){e.name=`${a.name} — old ${i} mine`,e.note=`The ${i} mine by ${a.name} is played out. Its shafts stand empty, and the miners have long gone to work the fields.`;return}let o=A(a.population*options.map.units.population.scale*options.map.units.population.urbanization.rate);e.name=`${a.name} — ${i} mining town`,e.note=`${a.name} is a mining town of ${o} people just nearby the ${i} mine.`}listBridges({cells:e,burgs:t}){let n=he(e.fl.filter(e=>e));return e.i.filter(r=>!this.occupied[r]&&e.burg[r]&&e.t[r]!==1&&t[e.burg[r]].population>20&&e.r[r]&&e.fl[r]>n)}addBridge(e,t){let{cells:n}=pack,r=pack.burgs[n.burg[t]],i=pack.rivers.find(e=>e.i===pack.cells.r[t]),a=i?`${i.name} ${i.type}`:`river`,o=i&&d(.2)?`${i.name} Bridge`:`${r.name} Bridge`,s=`A ${E($r)} bridge spans over the ${a} at ${r.name}. Carts and pack trains cross it from dawn to dusk, bound for the market.`;e.name=o,e.note=s}listInns({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.pop[t]>5&&b.isCrossroad(t))}weighInns(e){return this.getMarketTrade(e)}addInn(e,t){let n=d(.3)?`inn`:`tavern`,r=d(.7),i=O(ti),a=r?d(.6)?`${O(ei)} ${i}`:`${O(ni)} ${i}`:`${O(ni)} ${qe(n)}`,o=this.getMarketGoods(t),s=e=>Object.entries(e).flatMap(([e,t])=>o.has(e)?t:[]),c=(e,t)=>e.length&&d(.7)?O(e):O(t),l=grid.cells.temp[pack.cells.g[t]]>=18?[...ai,...oi]:ai,u=s(ii),f=[...l,...u].includes(i.toLowerCase()),p=r&&f&&d(.5)?i:c(u,l),m=`A big and famous roadside ${n}. Delicious ${`${O(ri)} ${p}`.toLowerCase()} with ${`${d(.5)?O(si):O(ei)} ${c(s(ci),li)}`.toLowerCase()} is served here.`;e.name=`The ${a}`,e.note=m}listLighthouses({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.harbor[t]>6&&e.c[t].some(t=>e.h[t]<20&&b.isConnected(t)))}addLighthouse(e,t){let{cells:n}=pack,r=n.burg[t]?pack.burgs[n.burg[t]].name:x.getCulture(n.culture[t]);e.name=`${S(r)} Lighthouse`,e.note=`A lighthouse to serve as a beacon for ships in the open sea.`}listWaterfalls({cells:e}){return e.i.filter(t=>e.r[t]&&!this.occupied[t]&&e.h[t]>=50&&e.c[t].some(t=>e.h[t]<40&&e.r[t]))}addWaterfall(e,t){let{cells:n}=pack,r=n.burg[t]?pack.burgs[n.burg[t]].name:x.getCulture(n.culture[t]);e.name=`${S(r)} Waterfall`,e.note=O(ui)}listBattlefields({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.state[t]&&e.pop[t]>2&&e.h[t]<50&&e.h[t]>25)}addBattlefield(e,t){let{cells:n,states:r}=pack,i=options.map.lore.calendar.year,a=O(g.list({type:`war`,state:r[n.state[t]].i})),[o,s]=a?g.yearsOf(a):[i-100,i-1],c=w(1,12),l=re.format(re.write({year:w(o,s),month:c,day:w(1,28)}),`long`,`en`),u=`${x.getCulture(n.culture[t])} Battlefield`,d=`A historical battle${a?` of the ${a.name}`:``}. \r\nDate: ${l}.`;e.name=u,e.note=d}listDungeons({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.pop[t]&&e.pop[t]<3)}addDungeon(e,t){let n=`${options.map.seed}${t}`,r=`<div>Undiscovered dungeon. See <a href="https://watabou.github.io/one-page-dungeon/?seed=${n}" target="_blank">One page dungeon</a></div><iframe style="pointer-events: none;" src="https://watabou.github.io/one-page-dungeon/?seed=${n}" sandbox="allow-scripts allow-same-origin"></iframe>`;e.name=`Dungeon`,e.note=r}listLakeMonsters({features:e}){return e.filter(e=>e.type===`lake`&&e.subtype===`freshwater`&&!this.occupied[e.firstCell]).map(e=>e.firstCell)}addLakeMonster(e,t){let n=pack.features[pack.cells.f[t]];if(n.type!==`lake`)return;let r=`${n.name} Monster`,i=ae(10,5,5,100),a=`${O(di)} say a relic monster of ${i} ${options.map.units.height.unit} long inhabits ${n.name} Lake. Truth or lie, folks are afraid to fish in the lake.`;e.name=r,e.note=a}listSeaMonsters({cells:e,features:t}){return e.i.filter(n=>!this.occupied[n]&&e.h[n]<20&&b.isConnected(n)&&t[e.f[n]].type===`ocean`)}addSeaMonster(e,t){let n=`${x.getCultureShort(0)} Monster`,r=`Old sailors tell stories of a gigantic sea monster inhabiting these dangerous waters. Rumors say it can be ${ae(25,10,10,100)} ${options.map.units.height.unit} long.`;e.name=n,e.note=r}listHillMonsters({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.h[t]>=50&&e.pop[t])}addHillMonster(e,t){let{cells:n}=pack,r=O(pi),i=x.getCulture(n.culture[t]),a=`${i} ${r}`,o=`${O(di)} speak of a ${O(fi)} ${r} who inhabits ${i} hills and ${O(mi)}.`;e.name=a,e.note=o}listSacredMountains({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.h[t]>=70&&e.c[t].some(t=>e.culture[t])&&e.c[t].every(t=>e.h[t]<60))}addSacredMountain(e,t){let{cells:n,religions:r}=pack,i=n.c[t].map(e=>n.culture[e]).find(e=>e),a=n.religion[t]||n.c[t].map(e=>n.religion[e]).find(e=>e),o=`${x.getCulture(i)} Mountain`,s=pn(n.p[t],pack,grid),c=`A sacred mountain${a?` of ${r[a].name}`:``}. Height: ${s}.`;e.name=o,e.note=c}listSacredForests({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.culture[t]&&e.religion[t]&&[6,8].includes(e.biome[t]))}addSacredForest(e,t){let{cells:n,religions:r}=pack,i=n.culture[t],a=n.religion[t],o=`${x.getCulture(i)} Forest`,s=`A forest sacred to local ${r[a].name}.`;e.name=o,e.note=s}listSacredPineries({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.culture[t]&&e.religion[t]&&e.biome[t]===9)}addSacredPinery(e,t){let{cells:n,religions:r}=pack,i=n.culture[t],a=n.religion[t],o=`${x.getCulture(i)} Pinery`,s=`A pinery sacred to local ${r[a].name}.`;e.name=o,e.note=s}listSacredPalmGroves({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.culture[t]&&e.religion[t]&&e.biome[t]===1&&e.pop[t]>1&&b.isConnected(t))}addSacredPalmGrove(e,t){let{cells:n,religions:r}=pack,i=n.culture[t],a=n.religion[t],o=`${x.getCulture(i)} Palm Grove`,s=`A palm grove sacred to local ${r[a].name}.`;e.name=o,e.note=s}listBrigands({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.culture[t]&&b.hasRoad(t))}weighBrigands(e){return this.getMarketTrade(e)*(1.2-(pack.cells.prosperity?.[e]||0)/100)}addBrigands(e,t){let{cells:n}=pack,r=n.culture[t],i=n.biome[t],a=((e,t)=>e>=70?`highlander`:[1,2].includes(t)?`desert`:[3,4].includes(t)?`mounted`:[5,6,7,8,9].includes(t)?`forest`:t===12?`swamp`:`angry`)(n.h[t],i),o=`${x.getCulture(r)} ${O(hi)}`,s=`A gang of ${a} ${E(gi)}.`;e.name=o,e.note=s}listPirates({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.h[t]<20&&b.isConnected(t))}weighPirates(e){let{cells:t}=pack,n=0;for(let r of new Set(Object.values(t.routes[e]??{}))){let e=b.byId(r)?.points;e?.length&&(n=Math.max(n,this.getMarketTrade(e[0][2])+this.getMarketTrade(_t(e)[2])))}return n}addPirates(e,t){e.name=`Pirates`,e.note=`Pirate ships have been spotted in these waters.`}listStatues({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.h[t]>=20&&e.h[t]<40)}addStatue(e,t){let{cells:n}=pack,r=n.culture[t],i=O(_i),a=`${x.getCulture(r)} ${i}`,o=vi[O(Object.keys(vi))],s=Array(w(40,100)).fill(null).map(()=>O(o.split(``))).join(``),c=`An ancient ${i.toLowerCase()}. It has an inscription, but no one can translate it:
        <div style="font-size: 1.8em; line-break: anywhere;">${s}</div>`;e.name=a,e.note=c}listRuins({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.culture[t]&&e.h[t]>=20&&e.h[t]<60)}addRuins(e,t){let n=O(yi),r=`Ruined ${n}`,i=`Ruins of an ancient ${n.toLowerCase()}. Untold riches may lie within.`;e.name=r,e.note=i}listLibraries({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.culture[t]&&e.burg[t]&&e.pop[t]>10)}addLibrary(e,t){let{cells:n}=pack,r=E(bi);e.name=`${x.getCulture(n.culture[t])} ${r}`,e.note=`A vast collection of knowledge, including many rare and ancient tomes.`}listCircuses({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.culture[t]&&e.h[t]>=20&&b.isConnected(t))}addCircus(e,t){let n=O(xi),r=`Travelling ${n} Circus`,i=`Roll up, roll up, this ${n.toLowerCase()} circus is here for a limited time only.`;e.name=r,e.note=i}listJousts({cells:e,burgs:t}){return e.i.filter(n=>!this.occupied[n]&&e.burg[n]&&t[e.burg[n]].population>20)}addJoust(e,t){let{cells:n,burgs:r}=pack;if(!n.burg[t])return;let i=r[n.burg[t]].name,a=O(Si),o=O(Ci),s=`${i} ${a}`,c=`Warriors from around the land gather for a ${a.toLowerCase()} of ${o} in ${i}, with fame, fortune and favour on offer to the victor.`;e.name=s,e.note=c}listFairs({cells:e,burgs:t}){return e.i.filter(n=>!this.occupied[n]&&e.burg[n]&&t[e.burg[n]].population<20&&t[e.burg[n]].population>5)}weighFairs(e){return this.trade.goods[pack.cells.burg[e]]||0}addFair(e,t){let{cells:n,burgs:r}=pack;if(!n.burg[t])return;let i=r[n.burg[t]],a=i.name,o=(i.production??[]).toSorted((e,t)=>t[1]-e[1]).map(([e])=>T.get(e)?.name.toLowerCase()).filter(e=>e!==void 0),s=[...new Set(o)].slice(0,3),c=s.length?`offering local ${m(s)} alongside foreign goods and services`:`with all manner of local and foreign goods and services on offer`,l=`${a} Fair`,u=`A fair is being held in ${a}, ${c}.`;e.name=l,e.note=u}getCustomsBorder(e){let{cells:t}=pack,n=t.state[e],r;for(let[i,a]of Object.entries(t.routes[e]??{})){let e=t.state[+i];if(!n||!e||e===n||b.byId(a)?.group!==`roads`)continue;let o=this.trade.tariffs.get(this.getStatePair(n,e))||0;o>(r?.tariffs??0)&&(r={state:e,tariffs:o})}return r}listCustomsHouses({cells:e}){let t=new Map;for(let n of e.i){if(this.occupied[n]||!e.routes[n])continue;let r=this.getCustomsBorder(n),i=r&&this.getStatePair(e.state[n],r.state);i!==void 0&&!t.has(i)&&t.set(i,n)}return[...t.values()]}weighCustomsHouses(e){return this.getCustomsBorder(e)?.tariffs??0}addCustomsHouse(e,t){let{cells:n,states:r}=pack,i=r[n.state[t]],a=this.getCustomsBorder(t),o=a?` from ${r[a.state].name}`:``;e.name=`${n.burg[t]?pack.burgs[n.burg[t]].name:x.getCulture(n.culture[t])} Customs House`,e.note=`A customs house of ${i?.name||`the state`} on the road${o}. Carts queue at its barrier while the wardens weigh their loads and collect the tariffs.`}listGuildHalls({cells:e}){return e.i.filter(t=>!this.occupied[t]&&this.trade.guilds.has(e.burg[t]))}addGuildHall(e,t){let n=pack.burgs[pack.cells.burg[t]],r=n&&this.trade.guilds.get(n.i);if(!r){e.name=n?.i?`${n.name} Guild Hall`:`Guild Hall`,e.note=`The hall of a craft guild that keeps the secrets of its trade.`;return}let i=r.good.name.toLowerCase();e.name=`${n.name} ${qe(i)} Guild`;let a=this.getMinedGood(t),o=a&&r.good.recipes?.some(e=>a.i in e)?`, worked from the ${a.name.toLowerCase()} of its own mines`:``;e.note=`${n.name} is famed for its ${i}${o}. The guild hall of its makers keeps the secrets of the craft, and its masters set the price far beyond the town.`}listMerchantHouses({cells:e,burgs:t}){return(pack.markets??[]).map(e=>t[e.centerBurgId]?.cell).filter(t=>t!==void 0&&!this.occupied[t]&&e.burg[t]>0)}addMerchantHouse(e,t){let{cells:n,burgs:r}=pack,i=r[n.burg[t]],a=n.market?.[t],o=this.trade.margin[a]||0,s=(pack.markets??[]).filter(({i:e})=>(this.trade.margin[e]||0)>o).length?`one of the richest`:`the richest`;e.name=`House of ${x.getCulturePerson(n.culture[t])}`,e.note=`A merchant family of ${i?.name||`the town`}, ${s} in the land. Its factors buy and sell across the whole market, and a share of every deal ends in its coffers.`}listCanoes({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.r[t])}addCanoe(e,t){let n=pack.rivers.find(e=>e.i===pack.cells.r[t]),r=`A small location along the ${n?`${n.name} ${n.type}`:`river`} to launch boats from sits here, along with a weary looking owner, willing to sell passage along the river.`;e.name=`Minor Jetty`,e.note=r}listMigrations({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.h[t]>=20&&e.pop[t]<=2&&Zr[e.biome[t]])}addMigration(e,t){let n=O(Zr[pack.cells.biome[t]]??[`Birds`]),r=`${n} migration`,i=`A huge group of ${n.toLowerCase()} are migrating, whether part of their annual routine, or something more extraordinary.`;e.name=r,e.note=i}listDances({cells:e,burgs:t}){return e.i.filter(n=>!this.occupied[n]&&e.burg[n]&&t[e.burg[n]].population>15)}addDances(e,t){let{cells:n,burgs:r}=pack,i=r[n.burg[t]].name,a=O(wi),o=`${i} ${a}`,s=`A ${a} has been organised at ${i} as a chance to gather the ${O(Ti)} of the area together to be merry, make alliances and scheme around the crisis.`;e.name=o,e.note=s}listMirage({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.biome[t]===1)}addMirage(e,t){let n=O(Ei),r=`${n} mirage`,i=`This ${n.toLowerCase()} mirage has been luring travellers out of their way for eons.`;e.name=r,e.note=i}listCaves({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.h[t]>=50&&e.pop[t])}addCave(e,t){let{cells:n}=pack,r=E(Di),i=x.getCulture(n.culture[t]);n.biome[t]===11&&(r=`Glacial ${r}`);let a=`${i} ${r}`,o=`The ${a}. Locals claim that it is ${E(Oi)}.`;e.name=a,e.note=o}listPortals({burgs:e}){return e.slice(1,Math.ceil(e.length/10)+1).filter(({cell:e,removed:t})=>!t&&!this.occupied[e]).map(e=>e.cell)}addPortal(e,t){let{cells:n,burgs:r}=pack;n.burg[t]&&(e.name=`${r[n.burg[t]].name} Portal`,e.note=`An element of the magic portal system connecting major cities. The portals were installed centuries ago, but still work fine.`)}listRifts({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.pop[t]<=3&&pack.biomes[e.biome[t]].habitability)}addRift(e,t){let n=O(ki),r=`${n} Rift`,i=`A rumoured ${n.toLowerCase()} rift in this area is causing ${O(Ai)}.`;e.name=r,e.note=i}listDisturbedBurial({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.h[t]>=20&&e.pop[t]>2)}addDisturbedBurial(e,t){e.name=`Disturbed Burial`,e.note=`A burial site has been disturbed in this area, causing the dead to rise and attack the living.`}listNecropolis({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.h[t]>=20&&e.pop[t]<2)}addNecropolis(e,t){let{cells:n}=pack,r=`${x.getCulture(n.culture[t])} ${E(ji)}`,i=O(Mi);e.name=r,e.note=i}listEncounters({cells:e}){return e.i.filter(t=>!this.occupied[t]&&e.h[t]>=20&&e.pop[t]>1)}addEncounter(e,t){if(typeof navigator>`u`||navigator.onLine!==!1){let n=`<div>You have encountered a character.</div><iframe src="https://deorum.vercel.app/encounter/${t}" width="375" height="600" sandbox="allow-scripts allow-same-origin allow-popups"></iframe>`;e.name=`Random encounter`,e.note=n;return}let{cells:n}=pack,r=x.getCulture(n.culture[t]),i=(pack.biomes[n.biome[t]]?.name||`wilderness`).toLowerCase(),{subject:a,verb:o}=O(Ni),s=`${a} of ${r}`,c=`${a} ${o} in the ${i} of ${r} lands.`;e.name=s,e.note=c}},zi=new Lr(`Generation Pipeline`,[{id:`grid`,run:({graph:e})=>un.prepare(e)},{id:`heightmap`,run:()=>hn.generate()},{id:`markupGrid`,run:()=>Ie.markupGrid()},{id:`depressionLakes`,run:()=>un.addDeepDepressionLakes()},{id:`nearSeaLakes`,run:()=>un.openNearSeaLakes()},{id:`mapSize`,run:()=>De.generate()},{id:`temperatures`,run:()=>_n.generate()},{id:`precipitation`,run:()=>Ze.generate()},{id:`clearPack`,run:()=>B.clear()},{id:`clearGraphOverride`,run:()=>sn.clear()},{id:`regraph`,run:()=>B.generate()},{id:`markupPack`,run:()=>Ie.markupPack()},{id:`defaultRuler`,run:()=>Xt.createDefaultRuler()},{id:`rivers`,run:()=>a.generate()},{id:`biomes`,run:()=>mn.generate()},{id:`featureGroups`,run:()=>Ie.defineGroups()},{id:`ice`,run:()=>gn.generate()},{id:`goods`,run:()=>T.generate()},{id:`rankCells`,run:()=>v.rankCells()},{id:`cultures`,run:()=>ce.generate()},{id:`culturesExpand`,run:()=>ce.expand()},{id:`nameBases`,run:()=>l.loadUsed()},{id:`cultureNames`,run:()=>ce.defineNames()},{id:`lore`,run:()=>Yr.generate()},{id:`riversSpecify`,run:()=>a.specify()},{id:`featureNames`,run:()=>Ie.defineNames()},{id:`burgs`,run:()=>Fe.generate()},{id:`states`,run:()=>o.generate()},{id:`routes`,run:()=>b.generate()},{id:`development`,run:()=>t.generate()},{id:`religions`,run:()=>Jr.generate()},{id:`burgsSpecify`,run:()=>Fe.specify()},{id:`routeNames`,run:()=>b.defineNames()},{id:`stateStatistics`,run:()=>o.collectStatistics()},{id:`stateForms`,run:()=>o.defineStateForms()},{id:`provinces`,run:()=>ee.generate()},{id:`provincePoles`,run:()=>ee.getPoles()},{id:`markets`,run:()=>me.generate()},{id:`production`,run:()=>Qt.produce()},{id:`taxes`,run:()=>on.collect()},{id:`military`,run:()=>bn.generate()},{id:`markers`,run:()=>Ri.generate()},{id:`zones`,run:()=>Rr.generate()},{id:`addedLabels`,run:()=>Yt.initiate()},{id:`journeys`,run:()=>On.generate()},{id:`legends`,run:()=>dt.initiate()}]),Bi=new Lr(`Erase Heightmap`,[{id:`markupGrid`,run:()=>Ie.markupGrid()},{id:`depressionLakes`,run:({erosion:e})=>e&&un.addDeepDepressionLakes()},{id:`nearSeaLakes`,run:({erosion:e})=>e&&un.openNearSeaLakes()},{id:`temperatures`,run:()=>_n.generate()},{id:`precipitation`,run:()=>Ze.generate()},{id:`regraph`,run:()=>B.generate()},{id:`markupPack`,run:()=>Ie.markupPack()},{id:`rivers`,run:({erosion:e})=>a.generate(e)},{id:`biomes`,run:()=>mn.define()},{id:`featureGroups`,run:()=>Ie.defineGroups()},{id:`ice`,run:()=>gn.generate()},{id:`goods`,run:()=>T.generate()},{id:`rankCells`,run:()=>v.rankCells()},{id:`cultures`,run:()=>ce.generate()},{id:`culturesExpand`,run:()=>ce.expand()},{id:`nameBases`,run:()=>l.loadUsed()},{id:`cultureNames`,run:()=>ce.defineNames()},{id:`riversSpecify`,run:()=>a.specify()},{id:`featureNames`,run:()=>Ie.defineNames()},{id:`burgs`,run:()=>Fe.generate()},{id:`states`,run:()=>o.generate()},{id:`routes`,run:()=>b.generate()},{id:`development`,run:()=>t.generate()},{id:`religions`,run:()=>Jr.generate()},{id:`burgsSpecify`,run:()=>Fe.specify()},{id:`routeNames`,run:()=>b.defineNames()},{id:`stateStatistics`,run:()=>o.collectStatistics()},{id:`stateForms`,run:()=>o.defineStateForms()},{id:`provinces`,run:()=>ee.generate()},{id:`provincePoles`,run:()=>ee.getPoles()},{id:`markets`,run:()=>me.generate()},{id:`production`,run:()=>Qt.produce()},{id:`taxes`,run:()=>on.collect()},{id:`military`,run:()=>bn.generate()},{id:`markers`,run:()=>Ri.generate()},{id:`zones`,run:()=>Rr.generate()}]),Vi=/^hatch\d+$/,Hi=`#000000`,Ui=100,Wi=new class{fill(e,t,n=Ui){return`url(#${e}${t===Hi?``:`-${t.slice(1)}`}${n===Ui?``:`-s${n}`})`}bases(){return this.#e().filter(({id:e})=>Vi.test(e))}parse(e){let t=e.match(wn);return t?{hatch:t[1],color:t[2]?`#${t[2]}`:Hi,size:t[3]?+t[3]:Ui}:null}recolor(e,t,n,r=Ui){let i=e.cloneNode(!0);i.id=t;for(let e of i.querySelectorAll(`*`))e.style.stroke&&(e.style.stroke=n),e.style.fill&&(e.style.fill=n);if(r!==Ui){let e=i.getAttribute(`patternTransform`)??``;i.setAttribute(`patternTransform`,`${e} scale(${r/Ui})`.trim())}return i}ensure(e){let t=this.parse(e);if(!t)return;let n=e.slice(5,-1),r=R(t.hatch);r&&!R(n)&&r.parentElement.append(this.recolor(r,n,t.color,t.size))}sync(){let e=new Set(Gi());for(let t of e)this.ensure(t);for(let t of this.#e())!Vi.test(t.id)&&!e.has(`url(#${t.id})`)&&t.remove()}#e(){return Array.from(document.querySelectorAll(`#defs-hatching > pattern`))}};function Gi(){let{biomes:e,cultures:t,states:n,religions:r,provinces:i,zones:a,markets:o,legends:s}=pack;return[...[e,t,n,r,i,a,o].flat().map(e=>e?.color),...s.flatMap(({items:e})=>e.map(e=>e[1]))].filter(e=>typeof e==`string`)}function Ki(){P.eraseAll();for(let e of z(`deftemp`).querySelectorAll(`path, clipPath, svg`))e.remove();$e(),z(`coas`).innerHTML=``,rt(),et.releaseAll()}var qi=`standard`;function Ji(e){qi=e}var Yi=()=>qi!==`standard`,Xi=()=>qi===`globe`,Zi=`fmg-help-token`,Qi=`fmg-help-signin-pending`,$i=`#token=`,ea=()=>localStorage.getItem(Zi),ta=e=>localStorage.setItem(Zi,e),na=()=>localStorage.removeItem(Zi);function ra(){if(!location.hash.startsWith($i))return;let e=sessionStorage.getItem(Qi)===`1`;sessionStorage.removeItem(Qi),e&&ta(location.hash.slice(7)),history.replaceState(null,``,location.pathname+location.search)}function ia(e){sessionStorage.setItem(Qi,`1`),location.assign(e)}var aa=6e4;function oa(){let e=Date.now();async function t(){let t=options.app.autosave.interval;if(t&&!options.map.viewOnly&&!((Date.now()-e)/aa<t)){if(options.app.mode)return H(N(`Autosave: map cannot be saved in edit mode`),!1,`warn`,2e3);try{H(N(`Autosave: saving map...`),!1,`warn`,3e3),await U.Save.writeToStorage(await U.Save.prepareMapData(),`auto`),H(N(`Autosave: map is saved`),!1,`success`,2e3),e=Date.now()}catch(e){W.error(e),H(N(`Autosave failed: {{error}}`,{error:e?.message||N(`Unknown error`)}),!0,`error`,4e3)}}}setInterval(t,aa/2),la()}var sa,ca=!1;function la(){if(!options.app.autosave.remind)return;let e=[N(`Please don't forget to save the project to desktop from time to time`),N(`Please remember to save the map to your desktop`),N(`Saving will ensure your data won't be lost in case of issues`),N(`Safety is number one priority. Please save the map`),N(`Don't forget to save your map on a regular basis!`),N(`Just a gentle reminder for you to save the map`),N(`Please don't forget to save your progress (saving to desktop is the best option)`),N(`Don't want to get reminded about need to save? Press CTRL+Q`)];sa=setInterval(()=>{options.app.mode||H(O(e),!0,`warn`,2500)},15*aa),ca=!0}function ua(){ca?(H(N(`Save reminder is turned off. Press CTRL+Q again to re-initiate`),!0,`warn`,2e3),clearInterval(sa),C.set(e=>e.app.autosave.remind=!1),ca=!1):(H(N(`Save reminder is turned on. Press CTRL+Q to turn off`),!0,`warn`,2e3),C.set(e=>e.app.autosave.remind=!0),la())}function da(e){let t=t=>{let n=Number(e.get(t));return Number.isFinite(n)&&n>0?n:void 0};return{width:t(`width`),height:t(`height`)}}var fa={};function pa(e){Object.assign(fa,e)}St(`assistant-bubble`,`
  body.view-only #assistantBubble {
    display: none !important;
  }

  #assistantBubble {
    position: fixed;
    right: 16px;
    bottom: 64px; /* clear of the scale bar in the corner */
    width: 40px;
    height: 40px;
    padding: 0;
    align-items: center;
    justify-content: center;
    border: 0;
    border-radius: 50%;
    background: var(--light-solid);
    cursor: pointer;
    user-select: none;
    box-shadow:
      0 1px 1px -1px rgb(0 0 0 / 13%),
      0 2px 5px -2px rgb(0 0 0 / 18%);
    animation: assistantBubbleIn 0.3s cubic-bezier(0.14, 0, 0, 1) backwards;
    z-index: 99;
  }

  #assistantBubble:focus-visible {
    outline: 2px solid var(--dark-solid);
    outline-offset: 3px;
  }

  /* the badge alone squishes under the press, the circle stays put, as the launcher did */
  #assistantBubble > .assistantBubbleBadge {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 18px;
    border-radius: 7px;
    background: #0d0b0c; /* fallback for browsers without color-mix */
    background: color-mix(in srgb, var(--dark-solid) 40%, #000000);
    color: var(--light-solid); /* the glyphs read as holes cut in the badge */
    font-size: 13px;
    line-height: 1;
    transition: transform 0.25s cubic-bezier(0.14, 0, 0, 1);
  }

  #assistantBubble:active > .assistantBubbleBadge {
    transform: scale(0.75);
  }

  /* both glyphs sit on top of each other: the question mark morphs into the rounded square
     under the pointer, and stays there while the dialog is open */
  #assistantBubble .icon-help,
  #assistantBubble .assistantBubbleMinimize {
    position: absolute;
    transition:
      opacity 0.2s ease-out,
      transform 0.25s cubic-bezier(0.14, 0, 0, 1);
  }

  #assistantBubble .icon-help {
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  #assistantBubble .assistantBubbleMinimize {
    inset: 0;
    width: 9px;
    height: 8px;
    margin: auto;
    border: 2px solid currentcolor;
    border-radius: 3px;
    opacity: 0;
    transform: scale(0.6);
  }

  #assistantBubble:hover .icon-help,
  #assistantBubble.open .icon-help {
    opacity: 0;
    transform: scale(0.6);
  }

  #assistantBubble:hover .assistantBubbleMinimize,
  #assistantBubble.open .assistantBubbleMinimize {
    opacity: 1;
    transform: none;
  }

  @keyframes assistantBubbleIn {
    from {
      opacity: 0;
      transform: scale(0.85);
    }

    to {
      opacity: 1;
      transform: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    #assistantBubble,
    #assistantBubble > .assistantBubbleBadge,
    #assistantBubble .icon-help,
    #assistantBubble .assistantBubbleMinimize {
      animation: none;
      transition: none;
    }
  }
`);function ma(e=options.app.ui.assistant===`show`){let t=R(`assistantBubble`);t&&(t.style.display=e?`flex`:`none`)}function ha(e){let t=R(`assistantBubble`);t?.classList.toggle(`open`,e),t?.setAttribute(`aria-expanded`,String(e))}function ga(e,t){return`<button id="${e}" data-tip="${t}" class="icon-book"></button>`}function _a(e){return`<span data-col="note" data-tip="${e}" class="icon-book pointer"></span>`}function va(e){return`<span id="${e}" data-tip="${j(N(`Speak the name`),N(`You can change voice and language in options`))}" class="speaker" style="font-size: 0.9em; cursor: pointer">🔊</span>`}function ya(e){return`<span id="${e}" data-tip="${N(`Rename`)}" class="icon-pencil pointer"></span>`}var ba=`renameOffer`;function xa(e,t,n){V.confirm({id:ba,title:N(`Rename`),message:N(`Rename {{from}} to {{to}}?`,{from:e,to:t}),confirm:N(`Rename`),onConfirm:n})}function Sa(){let e=mt();e.length&&V.message({id:`generationReports`,message:e.join(`<br><br>`)})}var Ca=[`culturesEditorRefresh`,`biomesEditorRefresh`,`diplomacyOverviewRefresh`,`provincesEditorRefresh`,`religionsEditorRefresh`,`statesEditorRefresh`,`zonesEditorRefresh`,`goodsEditorRefresh`,`marketsOverviewRefresh`,`marketOverviewRefresh`,`marketDealsRefresh`,`marketsGoodCompareRefresh`,`burgsOverviewRefresh`,`routesOverviewRefresh`,`riversOverviewRefresh`,`featuresOverviewRefresh`,`militaryOverviewRefresh`,`developmentRefresh`,`regimentsOverviewRefresh`,`markersOverviewRefresh`,`journeysOverviewRefresh`,`chronicleRefresh`];function wa(){let e=document.querySelectorAll(`.burgEconomyDialog, .economyOverviewDialog, .stabilityDialog, [id^='stateEconomy'][id$='Table'], #marketOverview, #marketDeals, #tradeDetails, #stateBudgetEditor, #limitationPicker`);for(let{id:t}of e)V.close(t)}function Ta(){for(let e of Ca)R(e)?.click()}var Ea=/(ftp|http|https):\/\/(\w+:{0,1}\w*@)?(\S+)(:[0-9]+)?(\/|\/([\w#!:.?+=&%@!\-/]))?/,Da=()=>new URL(window.location.href).searchParams;async function Oa(){let e=Da(),t=da(e),n=e.get(`maplink`);if(n){if(W.warn(`Load map from URL`),Ea.test(n)){await U.Load.loadMapFromURL(n,!0);return}U.Load.showUploadErrorMessage(N(`Map link is not a valid URL`),n)}if(e.get(`seed`))W.warn(`Generate map for seed`,e.get(`seed`)),await ka(t);else{if(options.app.onLoad===`lastSaved`)try{let e=await U.BrowserSaves.latest(),t=e&&await U.BrowserSaves.read(e.id);if(t){W.warn(`Loading last stored map`),await U.Load.uploadMap(t);return}}catch(e){W.error(e)}W.warn(`Generate random map`),await ka(t)}}async function ka(e){await Pn.applyOnLoad();let t=await fa.generate(e);fa.applyLayersPreset(),await P.loadIcons(),P.drawAll(),t&&Mt(),Gt(),Aa(),ma(),t&&Sa()}function Aa(){let e=Da();if(fa.applyURLLayers(e),e.get(`from`)===`MFCG`&&document.referrer){let t=e.get(`seed`)??``;if(t.length===13)e.set(`burg`,t.slice(-4));else{ja(e);return}}let t=e.get(`scale`),n=e.get(`cell`),r=e.get(`burg`);if(!t&&!n&&!r)return;let i=+(t??0)||8;if(n){let[e,t]=pack.cells.p[+n];Vn(e,t,i,1600)}else if(r){let e=Number.isNaN(+r)?pack.burgs.find(e=>e.name===r):pack.burgs[+r];e&&Vn(e.x,e.y,i,1600)}else Vn(+(e.get(`x`)??0)||options.map.graph.width/2,+(e.get(`y`)??0)||options.map.graph.height/2,i,1600)}function ja(e){let{cells:t}=pack,n=pack.burgs;if(n.length<2)return void W.error(`Cannot select a burg for MFCG`);let r=+(e.get(`size`)??0),i=+(e.get(`coast`)??0),a=+(e.get(`port`)??0),o=+(e.get(`river`)??0),s=(e,r,i)=>r&&i?n.filter(e=>e.port&&t.r[e.cell]):!r&&e&&i?n.filter(e=>!e.port&&t.t[e.cell]===1&&t.r[e.cell]):!e&&!i?n.filter(e=>t.t[e.cell]!==1&&!t.r[e.cell]):!e&&i?n.filter(e=>t.t[e.cell]!==1&&t.r[e.cell]):e&&i?n.filter(e=>t.t[e.cell]===1&&t.r[e.cell]):[],c=s(i,a,o);c.length||(c=s(i,!a,!o)),c.length||(c=s(!i,0,!o)),c.length||(c=[n[1]]);let l=e=>Math.abs((e.population??0)-r),u=Qn(c,(e,t)=>l(e)-l(t)),d=u===void 0?0:c[u].i;if(!d)return void W.error(`Cannot select a burg for MFCG`);let f=n[d];for(let[e,t]of new URL(document.referrer).searchParams)e===`name`?f.name=t:e===`size`?f.population=+t:e===`seed`?f.MFCG=t:e===`shantytown`?f.shanty=+t:f[e]=+t;let p=e.get(`name`);p&&p!==`null`&&(f.name=p);let m=I(P.get(`labels`).find()).select(`[data-label-type='burg'][data-id='${d}']`);m.empty()||m.text(f.name??``).classed(`drag`,!0).on(`mouseover`,function(){I(this).classed(`drag`,!1),m.on(`mouseover`,null)}),Vn(f.x,f.y,8,1600),H(N(`Here stands the glorious city of {{burg}}`,{burg:f.name}),!0,`success`,15e3)}function Ma(){let e=!document.querySelectorAll(`i.icon-lock`).length,t=`?seed=${z(`seedInput`).value}&width=${options.map.graph.width}&height=${options.map.graph.height}${e?`&options=default`:``}`;navigator.clipboard.writeText(location.host+location.pathname+t).then(()=>H(N(`Map URL is copied to clipboard`),!1,`success`,3e3)).catch(e=>H(N(`Could not copy URL: {{error}}`,{error:String(e)}),!1,`error`,5e3))}var Na=[[`[data-layer=burgIcons], [data-layer=goods] > [data-group=goodsBurgs]`,`data-id`,`burg`],[`[data-layer=emblems] > [data-group=burgEmblems]`,`data-i`,`burg`],[`[data-layer=emblems] > [data-group=provinceEmblems]`,`data-i`,`province`],[`[data-layer=emblems] > [data-group=stateEmblems]`,`data-i`,`state`],[`[data-layer=goods] > [data-group=goodsIcons]`,`data-i`,`good`],[`[data-layer=ice]`,`data-id`,`ice`],[`[data-layer=relief]`,`data-id`,`relief`],[`[data-layer=lakes], [data-layer=coastline]`,`data-f`,`feature`]];function Pa(e){for(let t=e;t&&t.id!==`viewbox`&&t.id!==`map`;t=t.parentElement){let e=t.getAttribute(`data-label-type`),n=e===`added`?`addedLabel`:e,r=t.getAttribute(`data-id`);if(n&&r!==null&&Le.includes(n)){let e=y.parseKey(`${n}:${r}`);if(e)return e}for(let[e,n,r]of Na){let i=t.getAttribute(n),a=i!==null&&t.closest(e)?y.parseKey(`${r}:${i}`):void 0;if(a)return a}let i=t.parentElement?.dataset.layer===`rulers`?t.parentElement:null;if(i)return{type:`measurer`,id:Array.from(i.children).indexOf(t)};let a=y.resolveElement(t.id);if(a)return a}}St(`notes`,`
  #notes {
    display: none;
    position: fixed;
    width: 28vw;
    right: 1vw;
    top: 1vw;
    font-size: 1.2em;
    border: 1px solid #5e4fa2;
    background: rgba(255, 250, 228, 0.7);
    box-shadow: 2px 2px 5px -3px #3a2804;
  }

  @media screen and (max-width: 600px) {
    #notes {
      width: 50vw;
    }
  }

  #notesHeader {
    font-weight: bold;
    font-size: 1.3em;
    padding: 16px 0 4px 12px;
    border-bottom: 1px solid #5e4fa2;
  }

  #notesBody {
    padding: 14px 12px;
    max-height: 80vh;
    overflow: auto;
  }

  #notesBody > iframe {
    user-select: none;
  }

  #notesBody p {
    margin: 4px;
  }
`);var Fa=e=>{let{parentNode:t,host:n,defaultView:r}=e,i=t||n||r;return i?[e,...Fa(i)]:[e]};function Ia(e){let t=e.currentTarget;if(!t||!pack.cells?.p)return;let n=xt(e,t),r=B.findCell(n[0],n[1]);if(r===void 0)return;Ra(e);let i=un.findCell(n[0],n[1]);R(`tooltip`)?.dataset.main?It():Ba(n,e,r,i)}var La=null;function Ra(e){if(R(`notesEditor`))return;let t=Pa(e.target instanceof Element?e.target:null),n=t&&y.key(t),r=t&&kn.get(t);if(t&&r){if(La===n)return;La=n??null;let e=R(`notes`);e&&(e.style.display=`block`);let i=R(`notesHeader`);i&&(i.textContent=y.getName(t));let a=R(`notesBody`);a&&(a.innerHTML=r);return}if(options.app.notesPinned||R(`markerEditor`)||e.shiftKey)return;let i=R(`notes`);i&&(i.style.display=`none`);let a=R(`notesHeader`);a&&(a.innerHTML=``);let o=R(`notesBody`);o&&(o.innerHTML=``),La=null}function za(e){let[t,n]=ln(e,pack);return N(`Cell population: {{total}}; Rural: {{rural}}; Urban: {{urban}}`,{total:Be(t+n),rural:Be(t),urban:Be(n)})}function Ba(e,t,n,r){H(``);let i=t.target,a=t.composedPath?t.composedPath():Fa(i);if(!a[a.length-8])return;let o=a[a.length-7].dataset?.layer??``,s=pack.cells.h[n]>=20,c=Va({group:o,target:i,event:t,path:a,cellId:n});c===void 0?Ya(e,n,r,s):H(c)}function q(e,t=N(`Click to edit`)){return options.map.viewOnly?e||void 0:e?j(e,t):t}function Va({group:e,target:t,event:n,path:r,cellId:i}){let a=t.parentNode,o=t.closest(`[data-label-type='burg'][data-id], [data-layer=burgIcons] [data-id]`);if(o){let e=Number(o.dataset.id),t=pack.burgs[e];if(!t)return q();let n=Be((t.population||0)*options.map.units.population.scale*options.map.units.population.urbanization.rate),r={burg:t.name,group:t.group,population:n},i=t.port?N(`{{burg}} {{group}} port`,r):N(`{{burg}} {{group}}`,r);return q(j(i,`${N(`Population`)}: ${n}`))}let s=t.closest(`[data-layer=labels] [data-label-type]`);if(s)return q(M(Ha(s)));if(e===`military`)return q(M(t.closest(`[data-layer=military] > g > g`)?.dataset.name??``));if(e===`emblems`&&t.tagName===`use`)return Ua(t,a,n);if(e===`rivers`){let e=Pa(t);return q(M(e?y.getName(e):``))}if(e===`routes`){let e=Pa(t);if(e&&y.get(e)){let t=y.getName(e);return q(t?M(t):void 0)}}else{if(e===`relief`||e===`ice`)return q();if(e===`markers`)return q(void 0,N(`Click to edit the Marker. Hold Shift to not close the assosiated note`));if(e===`rulers`)return R(`measurersEditor`)?N(`Drag the measurer or its points to edit`):N(`Measurers Editor`);if(e===`markets`)return Wa(t)??``;if(e===`goods`)return Ja(t,i)??``;if(e===`lakes`&&pack.cells.h[i]<20){let e=pack.features[Number(t.dataset.f)],n=e?.name?[M(e.name)]:[],r=e?.subtype||`lake`;return q(j(...n,pe[r]??r))}if(e===`zones`){let e=Number(r[r.length-8].dataset.id);return pack.zones.find(t=>t.i===e)?.name}if(e===`journeys`){let e=t.id?.match(/^segment(\d+)_(\d+)$/);if(e){let t=pack.journeys?.find(t=>t.i===+e[1]),n=t?.segments?.find(t=>t.i===+e[2]);if(t&&n){let e=M(`${t.name}: ${n.name}`);return q(n.note?j(e,`“${M(n.note)}”`):e)}}return q()}}}function Ha(e){let t=e.querySelectorAll(`tspan`);return(t.length?Array.from(t,e=>e.textContent??``).join(` `):e.textContent??``).replaceAll(`|`,` `).trim()}function Ua(e,t,n){let[r,i]=t.dataset.group===`burgEmblems`?[pack.burgs,`burg`]:t.dataset.group===`provinceEmblems`?[pack.provinces,`province`]:[pack.states,`state`],a=r[Number(e.dataset.i)];n.shiftKey&&Jn(i,a),I(e).raise(),I(t).raise();let o=`fullName`in a&&a.fullName||a.name,s=N(i===`burg`?`{{name}} burg emblem`:i===`province`?`{{name}} province emblem`:`{{name}} state emblem`,{name:o});return q(j(s,N(`Hold Shift to show associated area or place`)))}function Wa(e){let t=e.closest(`[data-id]`);if(!t)return;let n=me.get(Number(t.dataset.id));if(n)return q(N(`{{burg}} market`,{burg:me.getName(n)}),N(`Click to view`))}function Ga(e,t=(e,t)=>`${t}`){return[...e].flatMap(([e,t])=>{let n=T.get(+e);return n&&t>0&&T.isDisplayed(n)?[{good:n,units:t,worth:t*n.value}]:[]}).sort((e,t)=>t.worth-e.worth).map(({good:e,units:n,worth:r})=>({good:e,worth:r,badge:Ka(e,t(e,n))}))}function Ka(e,t){return`<svg width="1.2em" height="1.2em" style="vertical-align: middle; margin: 0 0.1em 0 0.3em">${lt(e)}</svg>${t}`}function qa(e,t){let n=e.dataset.cells?.split(`,`).map(Number)??[],r=Math.min(Math.max(0,n.indexOf(t)),n.length-2),i=n.length>1?st.get(n[r],n[r+1]):void 0;if(!i)return;let a=Ga(i.goods,(e,t)=>{let n=A(t,+(t<10));return e.unit?n===1?`${n} ${e.unit}`:`${n} ${e.unit}s`:`${n}`}),o=a.slice(0,5).map(({badge:e})=>e);a.length>5&&o.push(`…`);let s=o.join(` `);return i.water?N(`By water a day: {{- goods}}`,{goods:s}):N(`By land a day: {{- goods}}`,{goods:s})}function Ja(e,n){if(e.closest(`[data-layer=goods] > [data-group=goodsTraffic]`))return qa(e,n);let r=e.closest(`[data-layer=goods] > [data-group=goodsIcons] [data-i]`);if(r){let e=T.get(Number(r.dataset.i));if(!e)return;let n=Number(r.dataset.cell),i=nn.ofCell(n)[e.i]||0,a=N(`Deposit production: {{- production}}`,{production:Ka(e,`${i}`)}),o=t.ofCell(n);return i||!e.development||o>=e.development?a:j(a,N(`Needs development {{required}}, here {{level}}`,{required:e.development,level:o}))}if(e.closest(`[data-layer=goods] > [data-group=goodsCells]`)){let e=Ga(Object.entries(nn.ofCell(n))).map(({badge:e})=>e).join(` `);return N(`Cell rural production: {{- production}}`,{production:e})}if(e.closest(`[data-layer=goods] > [data-group=goodsBurgs]`)){let t=e.closest(`[data-id]`),n=t&&pack.burgs[Number(t.dataset.id)];if(!n||n.removed)return;I(t).raise();let r=e.closest(`[data-goods]`)?.dataset.goods?.split(`,`).map(Number),i=Ga(Object.entries(Qt.getBurgProduction(n))),a=i.reduce((e,{worth:t})=>e+t,0)||1,o=i.filter(({good:e})=>!r||r.includes(e.i)).map(({badge:e,worth:t})=>{let n=t/a*100;return`${e} (${n<1?`<1`:A(n)}%)`}).join(` `);return q(N(`{{burg}} urban production: {{- production}}`,{burg:n.name,production:o}),N(`Click to view`))}}function Ya(e,t,n,r){let{cells:i}=pack;if(P.isOn(`precipitation`)&&r)return void H(N(`Annual Precipitation: {{value}}`,{value:dn(t,pack,grid)}));if(P.isOn(`population`))return void H(za(t));if(P.isOn(`temperature`))return void H(`${N(`Temperature`)}: ${fn(grid.cells.temp[n])}`);if(Kn()&&i.development?.[t])H(qn(i.development[t]));else if(P.isOn(`biomes`)&&i.biome[t]){let e=i.biome[t];H(`${N(`Biome`)}: ${M(pack.biomes[e].name)}`)}else if(P.isOn(`religions`)&&i.religion[t]){let e=i.religion[t],n=pack.religions[e],r=n.name;if(n.type===`Cult`)return void H(`${N(`Cult`)}: ${M(r)}`);if(n.type===`Heresy`)return void H(`${N(`Heresy`)}: ${M(r)}`);if(n.type===`Folk`)return void H(`${N(`Folk religion`)}: ${M(r)}`);H(`${N(`Organized religion`)}: ${M(r)}`)}else if(i.state[t]&&(P.isOn(`provinces`)||P.isOn(`states`))){let e=i.state[t],n=i.province[t],r=n?`${pack.provinces[n].fullName}, `:``;H(r+pack.states[e].fullName)}else if(P.isOn(`cultures`)&&i.culture[t]){let e=i.culture[t],n=pack.cultures[e],r=n?.ancestry?.trim(),a=r?`${n.name} (${r})`:n?.name||``;H(`${N(`Culture`)}: ${M(a)}`)}else{if(P.isOn(`cells`))return void H(`${N(`Cell`)}: ${t} (${N(`Grid`)}: ${n})`);if(P.isOn(`heightmap`))return void H(`${N(`Height`)}: ${pn(e,pack,grid)}`)}}var Xa=gt(Ia,100);function Za(){Gn(),I(`#viewbox`).style(`cursor`,`default`).on(`.drag`,null).on(`click`,io).on(`contextmenu`,ao).on(`touchmove mousemove`,Xa),I(P.get(`legend`).getEl()).on(`mousemove`,()=>H(j(N(`Drag to change the position`),N(`Click to hide the legend box`)))).on(`click`,Qa).call(Rt().on(`start`,ut)),I(P.get(`scaleBar`).find()).on(`mousemove`,()=>H(N(`Units Editor`))).on(`click`,()=>k.UnitsEditor.open())}function Qa(e){let t=tt(e)?.dataset.legend;t&&ct.hide(t)}var $a={ice:e=>k.IceEditor.open(e),relief:e=>k.ReliefEditor.open(e),goodsCells:()=>k.GoodsEditor.open(),goodsTraffic:()=>k.GoodsEditor.open()},eo={emblems:e=>k.EmblemsEditor.open(void 0,void 0,void 0,e),routes:e=>k.RouteEditor.open(e.id),rivers:e=>k.RiverEditor.open(e.id),journeys:(e,t)=>k.JourneyEditor.open(Number(t.id.replace(`journey`,``))),markers:e=>k.MarkersEditor.open(void 0,e),rulers:()=>k.MeasurersEditor.open(),goodsIcons:()=>k.GoodsEditor.open(),goodsBurgs:(e,t)=>k.BurgEconomyOverview.open(Number(t.dataset.id)),lakes:e=>k.LakesEditor.open(e),trade:(e,t)=>k.TradeDetails.open(I(t).datum()),markets:(e,t)=>{e.classList.contains(`pin`)&&k.MarketOverview.open(Number(t.dataset.id))}},to={burgIcons:e=>k.BurgEditor.open(Number(e.dataset.id)),markers:e=>k.MarkersEditor.open(void 0,e),rulers:()=>k.MeasurersEditor.open()};function no(e){if(e.dataset.layer)return e.dataset.layer;let t=e.parentElement?.dataset.layer,n=e.dataset.group;return t&&P.has(t)&&P.get(t).children.some(e=>e.id===n)&&n?n:``}function ro(e){let t=e,n=t.parentElement,r=n?.parentElement,i=r?.parentElement,a=i?.parentElement;if(!n||!r||!i||!a)return!1;let o=t.closest(`[data-layer=labels] text[data-label-type]`);if(o){let e=Number(o.dataset.id),t=o.dataset.labelType;return t===`burg`?R(`burgEditor`)?.dataset.burgId===String(e)?k.LabelsEditor.open(t,e):k.BurgEditor.open(e):k.LabelsEditor.open(t,e),!0}let s=t.closest(`[data-layer=military] > g > g`);if(s)return k.RegimentEditor.open(`#${s.id}`),!0;let c=$a[no(n)]||eo[no(r)]||to[no(i)];return c?.(t,n),!!c}function io(e){e?.target&&!options.map.viewOnly&&ro(e.target)}function ao(e){e.shiftKey||options.app.mode||options.map.viewOnly||(e.preventDefault(),k.ContextMenu.open(e))}async function oo(){if(ra(),In(),Or(),Mn(),C.restore(),await C.fromIndexedDB(),Fn(options.map.military.units),cs(),Rs(),jn(options.map.graph.width,options.map.graph.height),Za(),!Fr())try{await Oa()}finally{Sr()}oa()}async function so(e){try{let{seed:t,graph:n,width:r,height:i,points:a,jitter:o}=e||{};return C.setGraphSize(r,i),wr(t),C.randomize(),ve.syncCustom(),n&&(a!==void 0&&(options.map.graph.points=a),o!==void 0&&(options.map.graph.jitter=o),options.map.graph.sampling=n.sampling),Kt(),await zi.run({graph:n}),Wi.sync(),C.persist(),cs(),Bn(),!0}catch(e){return W.error(e),Lt(),V.message({message:`${N(`An error has occurred on map generation. Please retry.`)}<br>${N(`If error is critical, clear the stored data and try again.`)}
      <p id="errorBox">${pt(e)}</p>`,title:N(`Generation error`),width:`32em`,buttons:[{label:N(`Cleanup data`),onClick:()=>(zt(),!1)},{label:N(`Regenerate`),onClick:()=>{co(`generation error`)}},{label:N(`Ignore`)}]}),!1}}var co=gt(async e=>{let t=typeof e==`string`?e:`user request`;W.warn(`Generate new random map: ${t}`);let n=fe(options.generation.graph.density)>1e4;n&&xr(),V.closeAll(`#worldConfigurator, #options3d`,{minimized:!0}),options.app.mode=null,await l.loadAll(),Ln(1e3),Ki();let r=await so(typeof e==`string`?void 0:e);await P.loadIcons(),P.drawAll(),r&&Mt(),Yi()&&k.View3d.redraw(),R(`worldConfigurator`)?.offsetParent&&k.WorldConfigurator.open(),Gt(),n&&Sr(),Lt(),r&&Sa()},250);function lo(e){if(options.app.mode){H(N(`New map cannot be generated when edit mode is active, please exit the mode and retry`),!1,`error`);return}let t=Nt.at(-1);(t?(Date.now()-t.registeredAt)/6e4:0)<1?co(e):V.confirm({title:N(`Generate New Map`),message:`${N(`Are you sure you want to generate a new map?`)}<br>${N(`All unsaved changes made to the current map will be lost`)}`,confirm:N(`Generate`),onConfirm:()=>{V.closeAll(),co(e)}})}var uo=`advancedOptions`,fo={default:{label:N(`Default`),sampling:`square`,jitter:jt},organicHexes:{label:N(`Organic hexes`),sampling:`hexPointy`,jitter:.5},pointyHexBoard:{label:N(`Hex board (pointy)`),sampling:`hexPointy`,jitter:0},flatHexBoard:{label:N(`Hex board (flat)`),sampling:`hexFlat`,jitter:0},squareBoard:{label:N(`Square board`),sampling:`square`,jitter:0},isometricBoard:{label:N(`Isometric board`),sampling:`diamond`,jitter:0}};function po({sampling:e,jitter:t}){return Object.entries(fo).find(([,n])=>n.sampling===e&&n.jitter===t)?.[0]??`custom`}var J=({label:e,tip:t,control:n,icon:r=``})=>`
  <tr data-tip="${t}">
    <td>${r}</td>
    <td>${e}</td>
    <td>${n}</td>
  </tr>`,mo=(...e)=>`<div class="inline">${e.join(``)}</div>`,ho=e=>`<i data-locked="0" id="lock_${e}" class="icon-lock-open"></i>`,go=(e,t)=>`<slider-input id="${e}" data-option="${e}" ${t}></slider-input>`,_o=(e,t,n=!1)=>`<option value="${e}" ${n?`disabled`:``}>${t}</option>`,vo=()=>Object.entries(fo).map(([e,{label:t}])=>_o(e,t)).join(``)+_o(`custom`,N(`Custom`),!0),yo=()=>[J({label:N(`Map size`),tip:N(`Coordinate extent of the next map, fixed for its life. The Viewport size in Options is only how much of it you see. For full-globe maps use aspect ratio 2:1`),icon:`<i data-tip="${N(`Reset to default`)}" id="restoreDefaultMapSize" class="icon-ccw"></i>`,control:mo(`<input id="mapWidthInput" data-option="mapWidth" type="number" min="240" />`,`<span>x</span>`,`<input id="mapHeightInput" data-option="mapHeight" type="number" min="135" />`)}),J({label:N(`Lattice`),tip:N(`Ready-made sampling and jitter pairs. Regular boards need jitter 0`),control:`<select id="graphPreset" data-option="graphPreset">${vo()}</select>`}),J({label:N(`Sampling`),tip:N(`The lattice the map cells are built on. Square with high jitter is the classic natural look`),control:`<select id="sampling" data-option="sampling">${Ct.map(e=>_o(e,Se[e])).join(``)}</select>`}),J({label:N(`Jitter`),tip:N(`How far cell centers move off the lattice. 0 keeps perfectly regular cells, higher values look more natural`),control:go(`jitter`,`min="0" max="${At}" step="0.05"`)}),J({label:N(`Provinces ratio`),tip:N(`Set what share of eligible burgs in each state will become province centers. Higher values create more provinces`),icon:ho(`provincesRatio`),control:go(`provincesRatio`,`min="0" max="100"`)}),J({label:N(`Size variety`),tip:N(`Define how much states and cultures can vary in size. Defines expansionism value`),icon:ho(`sizeVariety`),control:go(`sizeVariety`,`min="0" max="10" step=".1"`)}),J({label:N(`Growth rate`),tip:N(`Set the growth rate of states and cultures. Determines how much land stays neutral`),icon:ho(`growthRate`),control:go(`growthRate`,`min=".1" max="2" step=".1"`)})].join(``),bo=()=>[J({label:N(`Autosave interval`),tip:N(`Set autosave interval in minutes. Set 0 to disable autosave. Map is saved to browser memory`),control:go(`autosaveInterval`,`min="0" max="60" step="1"`)}),J({label:N(`On load`),tip:N(`Set what Generator should do on load`),control:`
        <select id="onloadBehavior" data-option="onloadBehavior">
          ${_o(`random`,N(`Generate random map`))}
          ${_o(`lastSaved`,N(`Open last saved map`))}
        </select>`}),J({label:N(`Speaker voice`),tip:N(`Select speech synthesis voice to pronounce generated names`),control:mo(`<select id="speakerVoice" data-option="speakerVoice"></select>`,`<span id="speakerTest" data-tip="${N(`Click to test the voice`)}" style="cursor: pointer">🔊</span>`)}),J({label:N(`Emblem shape`),tip:N(`Select emblem shape. Can be changed individually in the Emblem Editor`),control:mo(`<select id="emblemShape" data-option="emblemShape">${wo()}</select>`,`<svg viewBox="0 0 200 210" style="width: 1.5em; height: 1.5em; margin: -0.4em 0.1em; fill: #fff; stroke: #000; stroke-width: 5px"><path id="emblemShapeImage" /></svg>`)})].join(``),xo={economy:{label:N(`Economy`),tip:N(`The Economy Overview shows every step of the burg's run: what it weighed before making each good, every market it could have bought from with the price at its door, and the goods that could cover each need. Recorded from the next production run, about three times slower`)},battle:{label:N(`Battles`),tip:N(`The battle plan shows what the simulation sees: the grid the troops move on and what each node is to them, the walls and gates, where every battalion is going and what it is at, and the state of the battle`)},temperature:{label:N(`Temperature`),tip:N(`Log sea temperatures by latitude to the console when the climate is generated`)},cloud:{label:N(`Cloud storage`),tip:N(`Log cloud storage responses to the console`)}},So=()=>vn.map(e=>J({label:xo[e].label,tip:xo[e].tip,control:vr(`debug_${e}`,``,`data-debug="${e}"`)})).join(``),Co=[[N(`Diversiform`),[[`culture`,N(`Culture-specific`)],[`random`,N(`Culture-random`)],[`state`,N(`State-specific`)]]],[N(`Basic`),[[`heater`,N(`Heater`)],[`spanish`,N(`Spanish`)],[`french`,N(`French`)]]],[N(`Regional`),[[`horsehead`,N(`Horsehead`)],[`horsehead2`,N(`Horsehead Edgy`)],[`polish`,N(`Polish`)],[`hessen`,N(`Hessen`)],[`swiss`,N(`Swiss`)]]],[N(`Historical`),[[`boeotian`,N(`Boeotian`)],[`roman`,N(`Roman`)],[`kite`,N(`Kite`)],[`oldFrench`,N(`Old French`)],[`renaissance`,N(`Renaissance`)],[`baroque`,N(`Baroque`)]]],[N(`Specific`),[[`targe`,N(`Targe`)],[`targe2`,`${N(`Targe`)} 2`],[`pavise`,N(`Pavise`)],[`wedged`,N(`Wedged`)],[`embowed`,N(`Embowed`)]]],[N(`Banner`),[[`flag`,N(`Flag`)],[`pennon`,N(`Pennon`)],[`guidon`,N(`Guidon`)],[`banner`,N(`Banner`)],[`dovetail`,N(`Dovetail`)],[`gonfalon`,N(`Gonfalon`)],[`pennant`,N(`Pennant`)]]],[N(`Simple`),[[`round`,N(`Round`)],[`oval`,N(`Oval`)],[`vesicaPiscis`,N(`Vesica Piscis`)],[`square`,N(`Square`)],[`diamond`,N(`Diamond`)],[`hexagon`,N(`Hexagon`)]]],[N(`Fantasy`),[1,2,3,4,5].map(e=>[`fantasy${e}`,`${N(`Fantasy`)} ${e}`])],[N(`Middle Earth`),[[`noldor`,N(`Noldor`)],[`gondor`,N(`Gondor`)],[`easterling`,N(`Easterling`)],[`erebor`,N(`Erebor`)],[`ironHills`,N(`Iron Hills`)],[`urukHai`,N(`UrukHai`)],[`moriaOrc`,N(`Moria Orc`)]]]];function wo(){return Co.map(([e,t])=>`<optgroup label="${e}">${t.map(([e,t])=>_o(e,t)).join(``)}</optgroup>`).join(``)}function To(){let e=uo;return`
    <div id="${e}" class="dialog" style="display: none">
      <style>
        #${e} table { border-collapse: collapse; }
        #${e} th { text-align: left; font-style: italic; padding-top: 0.5em; }
        #${e} td:last-child { width: 13em; }
        #${e} td:last-child > *, #${e} .inline > :is(select, input) { width: 100%; }
        #${e} .inline { display: flex; align-items: center; gap: 0.3em; }
        #${e} slider-input input[type="range"] { flex: 1; }
        #${e} slider-input input[type="number"] { width: 3.5em; }
        #${e} i { cursor: pointer; }
      </style>
      <table>
        <tr><th colspan="3">${N(`Map settings (apply to new maps)`)}</th></tr>
        ${yo()}
        <tr><th colspan="3">${N(`Interface settings`)}</th></tr>
        ${bo()}
        <tr data-tip="${N(`Diagnostics for checking how the generator works. They may change the view and record more, but never what is saved in the map file`)}"><th colspan="3">${N(`Debugging`)}</th></tr>
        ${So()}
      </table>
    </div>`}function Eo(){V.closeAll(`#${uo}, .stable`),V.open(uo,{title:N(`Advanced Options`),width:`auto`,position:{my:`right top`,at:`right-10 top+10`,of:`svg`},buttons:[{label:N(`New Map`),onClick:()=>lo()}],persistent:!0})}var Do={open:Eo},Oo={quality:{shapeRendering:`geometricPrecision`,stateHalos:!0,viewportRedraw:`continuous`},balance:{shapeRendering:`optimizeSpeed`,stateHalos:!1,viewportRedraw:`continuous`},speed:{shapeRendering:`optimizeSpeed`,stateHalos:!1,viewportRedraw:`settled`}};function ko(e){let t=Object.keys(e);for(let[n,r]of Object.entries(Oo))if(t.every(t=>r[t]===e[t]))return n;return`custom`}var Ao=new Set;function jo(e){return Ao.add(e),()=>Ao.delete(e)}function Mo(e){Object.hasOwn(Oo,e)&&Po(t=>t.app.performance={...Oo[e]})}function No(e,t){Po(n=>n.app.performance[e]=t)}function Po(e){C.set(e),Fo();for(let e of Ao)e()}function Fo(){let{shapeRendering:e,stateHalos:t}=options.app.performance;R(`viewbox`)?.setAttribute(`shape-rendering`,e);let n=P.get(`states`).find(document,`statesHalo`);n&&(n.style.display=t?``:`none`,t&&pack.cells&&!n.childElementCount&&P.draw(`states`))}var Y=`performanceSettings`,Io=Oo.balance,Lo=[{key:`shapeRendering`,label:N(`Shape rendering`),tip:N(`SVG shape-rendering hint for the map. Crisp edges drops anti-aliasing. Chromium-based browsers rasterize on the GPU and ignore the hint for speed purposes, so it makes no difference there`),choices:[{value:`geometricPrecision`,label:N(`Geometric precision`)},{value:`auto`,label:N(`Auto`)},{value:`optimizeSpeed`,label:N(`Optimize speed`)},{value:`crispEdges`,label:N(`Crisp edges`)}]},{key:`stateHalos`,label:N(`State halos`),tip:N(`Blurred glow along state borders. It is an SVG blur filter, which is costly on big maps`),choices:[{value:`true`,label:N(`Shown`)},{value:`false`,label:N(`Hidden`)}]},{key:`viewportRedraw`,label:N(`Redraw on zoom`),tip:N(`When labels, icons and relief are redrawn and text re-sized during a zoom or pan. 'After zoom' does it once per gesture: faster on big maps, but new content appears all at once`),choices:[{value:`continuous`,label:N(`While zooming`)},{value:`settled`,label:N(`After zoom`)}]}],Ro={quality:N(`Quality`),balance:N(`Balance`,{context:`preset`}),speed:N(`Speed`),custom:N(`Custom`)};function zo(){V.closeAll(`#${Y}, .stable`),Bo();let e=jo(Ho);V.open(Y,{title:N(`Performance Settings`),position:{my:`right top`,at:`right-10 top+10`,of:`svg`},onClose:()=>{e(),V.destroy(Y)}})}function Bo(){V.destroy(Y),z(`dialogs`).insertAdjacentHTML(`beforeend`,Wo());for(let{key:e}of Lo){let t=z(`${Y}_${e}`);t.addEventListener(`change`,()=>Vo(e,t.value)),z(`${Y}_${e}Reset`).addEventListener(`click`,()=>Vo(e,String(Io[e])))}}function Vo(e,t){e===`stateHalos`?No(e,t===`true`):No(e,t)}function Ho(){let e=options.app.performance;for(let{key:t}of Lo)z(`${Y}_${t}`).value=String(e[t]);z(`${Y}Preset`).textContent=Uo()}var Uo=()=>Ro[ko(options.app.performance)];function Wo(){let e=options.app.performance,t=Lo.map(({key:t,label:n,tip:r,choices:i})=>{let a=String(e[t]);return`
      <tr data-tip="${r}">
        <td>${n}</td>
        <td><select id="${Y}_${t}" style="width: 100%">${i.map(e=>`<option value="${e.value}" ${e.value===a?`selected`:``}>${e.label}</option>`).join(``)}</select></td>
        <td>
          <button id="${Y}_${t}Reset" data-tip="${N(`Reset to the Balance preset value`)}"
            style="font-size: .85em; padding: 1px 5px; margin-left: .3em">↺</button>
        </td>
      </tr>`}).join(``);return`
    <div id="${Y}" class="dialog" style="display: none">
      <p data-tip="${N(`The preset on the Options tab these settings amount to`)}" style="margin: 0 0 .5em">
        ${N(`Preset`)}: <b id="${Y}Preset">${Uo()}</b>
      </p>
      <table style="border-collapse: collapse; width: 100%">
        <tbody>${t}</tbody>
      </table>
    </div>`}var Go={open:zo},Ko={"africa-centric":{id:0,name:N(`Africa Centric`)},arabia:{id:1,name:N(`Arabia`)},atlantics:{id:2,name:N(`Atlantics`)},britain:{id:3,name:N(`Britain`)},caribbean:{id:4,name:N(`Caribbean`)},"east-asia":{id:5,name:N(`East Asia`)},eurasia:{id:6,name:N(`Eurasia`)},europe:{id:7,name:N(`Europe`)},"europe-accented":{id:8,name:N(`Europe Accented`)},"europe-and-central-asia":{id:9,name:N(`Europe and Central Asia`)},"europe-central":{id:10,name:N(`Europe Central`)},"europe-north":{id:11,name:N(`Europe North`)},greenland:{id:12,name:N(`Greenland`)},hellenica:{id:13,name:N(`Hellenica`)},iceland:{id:14,name:N(`Iceland`)},"indian-ocean":{id:15,name:N(`Indian Ocean`)},"mediterranean-sea":{id:16,name:N(`Mediterranean Sea`)},"middle-east":{id:17,name:N(`Middle East`)},"north-america":{id:18,name:N(`North America`)},"us-centric":{id:19,name:N(`US-centric`)},"us-mainland":{id:20,name:N(`US Mainland`)},world:{id:21,name:N(`World`,{context:`heightmap`})},"world-from-pacific":{id:22,name:N(`World from Pacific`)}},qo=N(`Click to lock the option and always use the current value on new map generation`),Jo=N(`Click to unlock the option and allow it to be randomized on new map generation`),Yo=e=>e.dataset.ids?e.dataset.ids.split(`,`):[e.id.slice(5)];function Xo(e,t){for(let n of e.querySelectorAll(`[data-locked]`)){let e=Yo(n);n.addEventListener(`mouseover`,e=>{e.stopPropagation(),H(n.className===`icon-lock`?Jo:qo)}),n.addEventListener(`click`,()=>{let r=n.className!==`icon-lock`;for(let n of e)r?D.set(n,t(n)):D.clear(n)})}Zo()}function Zo(){let e=D.all();for(let t of document.querySelectorAll(`[data-locked]`)){let n=Yo(t).some(t=>Object.hasOwn(e,t));t.dataset.locked=n?`1`:`0`,t.className=n?`icon-lock`:`icon-lock-open`}}D.subscribe(Zo);var Qo={mapWidth:{read:e=>e.generation.graph.width,update:gs,pin:`mapWidth`,event:`change`},mapHeight:{read:e=>e.generation.graph.height,update:gs,pin:`mapHeight`,event:`change`},seed:{read:e=>e.map.seed,update:Tr,event:`change`},graphPreset:{read:e=>po(e.generation.graph),update:vs},sampling:X({read:e=>e.generation.graph.sampling,write:(e,t)=>e.generation.graph.sampling=t,parse:e=>e,effect:()=>ss(`graphPreset`)}),jitter:X({read:e=>e.generation.graph.jitter,write:(e,t)=>e.generation.graph.jitter=t,parse:Number,effect:()=>ss(`graphPreset`)}),points:X({read:e=>e.generation.graph.density,write:(e,t)=>e.generation.graph.density=t,parse:Number,pin:`points`,effect:ds}),template:X({read:e=>e.generation.template,write:(e,t)=>e.generation.template=t,parse:String,pin:`template`}),resolveDepressionsSteps:X({read:e=>e.generation.resolveDepressionsSteps,write:(e,t)=>e.generation.resolveDepressionsSteps=t,parse:Number,pin:`resolveDepressionsSteps`}),lakeElevationLimit:X({read:e=>e.generation.lakeElevationLimit,write:(e,t)=>e.generation.lakeElevationLimit=t,parse:Number,pin:`lakeElevationLimit`,effect:()=>options.app.mode===`heightmap`&&k.HeightmapEditor.redrawDrainage()}),cultures:X({read:e=>e.generation.cultures.limit,write:(e,t)=>e.generation.cultures.limit=t,parse:Number,pin:`cultures`,effect:fs}),culturesSet:X({read:e=>e.generation.cultures.set,write:(e,t)=>{e.generation.cultures.set=t,C.capCultures()},parse:String,pin:`culturesSet`,effect:fs}),namesMode:X({read:e=>e.map.names.mode,write:(e,t)=>e.map.names.mode=t,parse:e=>e}),statesNumber:X({read:e=>e.generation.states.limit,write:(e,t)=>e.generation.states.limit=t,parse:Number,pin:`statesNumber`}),provincesRatio:X({read:e=>e.generation.provinces.ratio,write:(e,t)=>e.generation.provinces.ratio=t,parse:Number,pin:`provincesRatio`}),religionsNumber:X({read:e=>e.generation.religions.limit,write:(e,t)=>e.generation.religions.limit=t,parse:Number,pin:`religionsNumber`}),manors:X({read:e=>e.generation.burgs.limit,write:(e,t)=>e.generation.burgs.limit=t,parse:Number,pin:`manors`,effect:us}),sizeVariety:X({read:e=>e.generation.states.sizeVariety,write:(e,t)=>e.generation.states.sizeVariety=e.generation.cultures.sizeVariety=t,parse:Number,pin:`sizeVariety`}),growthRate:X({read:e=>e.generation.states.growthRate,write:(e,t)=>e.generation.states.growthRate=e.generation.cultures.growthRate=t,parse:Number,pin:`growthRate`}),uiSize:X({read:e=>e.app.ui.size,write:(e,t)=>e.app.ui.size=t,parse:Number,effect:xs,event:`change`}),tooltipSize:X({read:e=>e.app.ui.tooltipSize,write:(e,t)=>e.app.ui.tooltipSize=t,parse:Number,effect:Cs}),azgaarAssistant:X({read:e=>e.app.ui.assistant,write:(e,t)=>e.app.ui.assistant=t,parse:e=>e===`hide`?`hide`:`show`,effect:e=>ma(e===`show`)}),speakerVoice:X({read:e=>e.app.ui.speakerVoice||null,write:(e,t)=>e.app.ui.speakerVoice=t,parse:String}),emblemShape:X({read:e=>e.app.emblems.shape,write:(e,t)=>e.app.emblems.shape=t,parse:String,effect:bs}),performancePreset:{read:e=>ko(e.app.performance),update:Mo},onloadBehavior:X({read:e=>e.app.onLoad,write:(e,t)=>e.app.onLoad=t,parse:e=>e===`lastSaved`?`lastSaved`:`random`}),autosaveInterval:X({read:e=>e.app.autosave.interval,write:(e,t)=>e.app.autosave.interval=t,parse:Number}),viewportWidth:{read:()=>An.width,update:ks,event:`change`},viewportHeight:{read:()=>An.height,update:ks,event:`change`},zoomExtentMin:{read:e=>e.app.zoomExtent.min,update:Os,event:`change`},zoomExtentMax:{read:e=>e.app.zoomExtent.max,update:Os,event:`change`},themeHue:{read:e=>L(e.app.ui.themeColor).h,update:Es},themeColor:{read:e=>e.app.ui.themeColor,update:e=>ws(e,options.app.ui.transparency)},transparency:{read:e=>e.app.ui.transparency,update:e=>ws(options.app.ui.themeColor,+e)}};function X(e){let{read:t,write:n,parse:r,pin:i,effect:a,event:o}=e;return{read:t,pin:i,event:o,update(e){let t=r(e);C.set(e=>n(e,t)),i&&D.set(i,t),a?.(t)}}}var $o=new Intl.Collator,es=Object.entries(He).sort(([e,t],[n,r])=>e===`en`?-1:n===`en`?1:$o.compare(t,r)),ts=`
  <p data-tip="${N(`Settings for the next map. Generate a new map to apply them`)}">
    ${N(`Map settings (apply to new maps)`)}:
  </p>
  <table>
    <tr
      data-tip="${N(`Map seed number. Press 'Enter' to apply. A seed reproduces the same map only if the map size and the settings are the same`)}"
    >
      <td>
        <i
          data-tip="${N(`Show seed history to apply a previous seed`)}"
          id="optionsMapHistory"
          class="icon-hourglass-1"
        ></i>
      </td>
      <td>${N(`Map seed`)}</td>
      <td>
        <input id="seedInput" data-option="seed" class="long" type="number" min="1" max="999999999" step="1" />
      </td>
      <td>
        <i
          data-tip="${N(`Copy map seed as URL. It will produce the same map only if options are default or the same`)}"
          id="optionsCopySeed"
          class="icon-docs"
        ></i>
      </td>
    </tr>
    <tr
      data-tip="${N(`Set number of points to be used for graph generation. Highly affects performance. 10K is the only recommended value`)}"
    >
      <td>
        <i data-locked="0" id="lock_points" class="icon-lock-open"></i>
      </td>
      <td>${N(`Points number`)}</td>
      <td>
        <input
          id="pointsInput"
          data-option="points"
          type="range"
          min="1"
          max="13"
          value="4"
          data-cells="10000"
        />
      </td>
      <td>
        <output id="pointsOutputFormatted" data-option-output="points" style="color: #053305">10K</output>
      </td>
    </tr>
    <tr data-tip="${N(`Select template or precreated heightmap to be used on generation`)}">
      <td>
        <i data-locked="0" id="lock_template" class="icon-lock-open"></i>
      </td>
      <td>${N(`Heightmap`)}</td>
      <td id="templateInputContainer" class="pointer">
        <select id="templateInput" data-option="template" style="pointer-events: none"></select>
      </td>
      <td></td>
    </tr>
    <tr data-tip="${N(`Define how many Cultures should be generated`)}">
      <td>
        <i data-locked="0" id="lock_cultures" class="icon-lock-open"></i>
      </td>
      <td>${N(`Cultures number`)}</td>
      <td>
        <input id="culturesInput" data-option="cultures" type="range" min="1" />
      </td>
      <td>
        <input id="culturesOutput" data-option="cultures" type="number" min="1" />
      </td>
    </tr>
    <tr data-tip="${N(`Select a set of cultures to be used for names and cultures generation`)}">
      <td>
        <i data-locked="0" id="lock_culturesSet" class="icon-lock-open"></i>
      </td>
      <td>${N(`Cultures set`)}</td>
      <td>
        <select id="culturesSet" data-option="culturesSet">
          <option value="world" data-max="32" selected>${N(`All-world`)}</option>
          <option value="european" data-max="21">${N(`European`)}</option>
          <option value="oriental" data-max="17">${N(`Oriental`)}</option>
          <option value="english" data-max="10">${N(`English`)}</option>
          <option value="antique" data-max="10">${N(`Antique`)}</option>
          <option value="highFantasy" data-max="20">${N(`High Fantasy`)}</option>
          <option value="darkFantasy" data-max="18">${N(`Dark Fantasy`)}</option>
          <option value="random" data-max="100">${N(`Random`)}</option>
        </select>
      </td>
      <td></td>
    </tr>
    <tr data-tip="${N(`How places are named: with meanings, or plain names generated or picked from the name base lists`)}">
      <td></td>
      <td>${N(`Names`)}</td>
      <td>
        <select id="namesMode" data-option="namesMode">
          <option value="semantic">${N(`Semantic`)}</option>
          <option value="chain">${N(`Generated`)}</option>
          <option value="pick">${N(`Picked`)}</option>
        </select>
      </td>
      <td></td>
    </tr>
    <tr data-tip="${N(`Define how many states and capitals should be generated`)}">
      <td>
        <i data-locked="0" id="lock_statesNumber" class="icon-lock-open"></i>
      </td>
      <td>${N(`States number`)}</td>
      <td colspan="2">
        <slider-input id="statesNumber" data-option="statesNumber" min="0" max="100"></slider-input>
      </td>
    </tr>
    <tr data-tip="${N(`Define a number of non-capital settlements to be placed (if enough suitable land exists)`)}">
      <td>
        <i data-locked="0" id="lock_manors" class="icon-lock-open"></i>
      </td>
      <td>${N(`Number of burgs`)}</td>
      <td>
        <input id="manorsInput" data-option="manors" type="range" min="0" max="1000" step="1" value="1000" />
      </td>
      <td>
        <output id="manorsOutput" data-option-output="manors" value="auto"></output>
      </td>
    </tr>
    <tr
      data-tip="${N(`Define how many organized religions and cults should be generated. Cultures will have their own folk religions in any case`)}"
    >
      <td>
        <i data-locked="0" id="lock_religionsNumber" class="icon-lock-open"></i>
      </td>
      <td>${N(`Religions number`)}</td>
      <td colspan="2">
        <slider-input
          id="religionsNumber"
          data-option="religionsNumber"
          min="0"
          max="50"
          step="1"
        ></slider-input>
      </td>
    </tr>
  </table>
  <p data-tip="${N(`Interface preferences saved in this browser. Changes apply immediately`)}">
    ${N(`Interface settings`)}:
  </p>
  <table>
    <tr data-tip="${N(`Select the interface language. It applies after a reload`)}">
      <td></td>
      <td>${N(`Language`)}</td>
      <td>
        <select id="interfaceLanguage">
          ${es.map(([e,t])=>`<option value="${e}" ${e===Ke.language?`selected`:``}>${t}</option>`).join(``)}
        </select>
      </td>
      <td></td>
    </tr>
    <tr
      data-tip="${N(`Set user interface size. Please note browser zoom also affects interface size (Ctrl + or Ctrl - to change)`)}"
    >
      <td></td>
      <td>${N(`Interface size`)}</td>
      <td colspan="2">
        <slider-input id="uiSize" data-option="uiSize" min=".6" max="3" step=".1"></slider-input>
      </td>
    </tr>
    <tr data-tip="${N(`Set tooltip size`)}">
      <td></td>
      <td>${N(`Tooltip size`)}</td>
      <td colspan="2">
        <slider-input id="tooltipSize" data-option="tooltipSize" min="1" max="32" value="14"></slider-input>
      </td>
    </tr>
    <tr data-tip="${N(`Set theme hue for dialogs and tool windows`)}">
      <td>
        <i data-tip="${N(`Reset to default`)}" id="themeColorRestore" class="icon-ccw"></i>
      </td>
      <td>${N(`Theme color`)}</td>
      <td>
        <input id="themeHueInput" data-option="themeHue" type="range" min="0" max="359" />
      </td>
      <td>
        <input id="themeColorInput" data-option="themeColor" type="color" />
      </td>
    </tr>
    <tr data-tip="${N(`Set dialog and tool windows transparency`)}">
      <td></td>
      <td>${N(`Transparency`)}</td>
      <td colspan="2">
        <slider-input id="transparencyInput" data-option="transparency" min="0" max="100"></slider-input>
      </td>
    </tr>
    <tr data-tip="${N(`Rendering preset: visual quality traded for speed. Pick 'Speed' if the map feels slow`)}">
      <td></td>
      <td>${N(`Performance`)}</td>
      <td>
        <select id="performancePreset" data-option="performancePreset">
          <option value="quality">${N(`Quality`)}</option>
          <option value="balance" selected>${N(`Balance`,{context:`preset`})}</option>
          <option value="speed">${N(`Speed`)}</option>
          <option value="custom" disabled hidden>${N(`Custom`)}</option>
        </select>
      </td>
      <td>
        <i data-tip="${N(`Open the performance settings`)}" id="openPerformanceSettings" class="icon-cog"></i>
      </td>
    </tr>
    <tr data-tip="${N(`Toggle Azgaar Assistant (help bubble on the bottom right corner)`)}">
      <td></td>
      <td>${N(`Azgaar Assistant`)}</td>
      <td>
        <select id="azgaarAssistant" data-option="azgaarAssistant">
          <option value="show" selected>${N(`Show`)}</option>
          <option value="hide">${N(`Hide`)}</option>
        </select>
      </td>
    </tr>
    <tr
      data-tip="${N(`Size of the map window on screen. Independent of the map size: it is how much of the map you see at once. Set by hand it is remembered, until you fit it back to the window`)}"
    >
      <td>
        <i data-tip="${N(`Fit the viewport to the browser window`)}" id="viewportFit" class="icon-ccw"></i>
      </td>
      <td>${N(`Viewport size`)}</td>
      <td>
        <input id="viewportWidth" data-option="viewportWidth" class="paired" type="number" min="100" />
        <span>x</span>
        <input id="viewportHeight" data-option="viewportHeight" class="paired" type="number" min="100" />
        <span>px</span>
      </td>
      <td></td>
    </tr>
    <tr data-tip="${N(`Set minimum and maximum possible zoom level`)}">
      <td>
        <i data-tip="${N(`Reset to default`)}" id="zoomExtentDefault" class="icon-ccw"></i>
      </td>
      <td>${N(`Zoom extent`)}</td>
      <td>
        <span data-tip="${N(`Minimum possible zoom level (should be > 0)`)}">${N(`min`)}</span>
        <input
          data-tip="${N(`Minimum possible zoom level (should be > 0)`)}"
          id="zoomExtentMin" data-option="zoomExtentMin"
          class="paired"
          type="number"
          min=".2"
          step=".1"
          max="20"
          value="1"
        />
        <span data-tip="${N(`Maximum possible zoom level (should be > 1)`)}">${N(`max`)}</span>
        <input
          data-tip="${N(`Maximum possible zoom level (should be > 1)`)}"
          id="zoomExtentMax" data-option="zoomExtentMax"
          class="paired"
          type="number"
          min="1"
          max="50"
          value="20"
        />
      </td>
      <td>
        <i
          data-tip="${N(`Allow dragging the map beyond the canvas borders`)}"
          id="translateExtent"
          data-on="0"
          class="icon-hand-paper-o"
        ></i>
      </td>
    </tr>
  </table>
  <p data-tip="${N(`Open the map configurators or reset all options`)}">${N(`Configure`)}:</p>
  <div class="optionsActions">
    <button
      id="configureWorld"
      data-tip="${N(`Open the World Configurator to set the map position on the globe and the world climate`)}"
    >
      ${N(`Climate`)}
    </button>
    <button
      id="setupLore"
      data-tip="${N(`Click to name the map, date its calendar and describe the world`)}"
    >
      ${N(`Lore`)}
    </button>
    <button
      id="openAdvancedOptions"
      data-tip="${N(`Open advanced options: settings for experienced users`)}"
    >
      ${N(`Advanced`)}
    </button>
    <button
      id="optionsReset"
      data-tip="${N(`Click to restore default options and reload the page`)}"
    >
      ${N(`Reset`)}
    </button>
  </div>
`,ns=new WeakMap;z(`optionsContent`).innerHTML=ts,z(`dialogs`).insertAdjacentHTML(`beforeend`,To()),rs(),Ps(),jo(()=>ss(`performancePreset`));function rs(){for(let e of[z(`options`),z(uo)])e.addEventListener(`input`,hs),e.addEventListener(`change`,hs);z(`interfaceLanguage`).addEventListener(`change`,e=>Is(e.target));let e=e=>{let t=e.target;t.id===`restoreDefaultMapSize`?_s():t.id===`configureWorld`?k.WorldConfigurator.open():t.id===`setupLore`?k.LoreEditor.open():t.id===`optionsMapHistory`?Er():t.id===`optionsCopySeed`?Ma():t.id===`templateInputContainer`?k.HeightmapSelection.open():t.id===`viewportFit`?As():t.id===`zoomExtentDefault`?js():t.id===`translateExtent`?Ns(t):t.id===`openPerformanceSettings`?Go.open():t.id===`speakerTest`?Fs():t.id===`themeColorRestore`?Ts():t.id===`openAdvancedOptions`?Do.open():t.id===`optionsReset`&&Ht()};z(`optionsContent`).addEventListener(`click`,e),z(uo).addEventListener(`click`,e),z(uo).addEventListener(`change`,is)}function is(e){if(!e.target.dataset.debug)return;let t=vn.filter(e=>R(`debug_${e}`)?.checked);C.set(e=>e.app.debug=t),C.persist(),W.setDebug(t)}function as(){for(let e of vn){let t=R(`debug_${e}`);t&&(t.checked=options.app.debug.includes(e))}}function os(e){return document.querySelectorAll(`:is(#options, #${uo}) [data-option="${e}"]`)}function Z(e){let t=os(e)[0];if(!t)throw Error(`Missing option control: ${e}`);return t}function ss(e,t){let n=Qo[e].read(options);if(n!==null)for(let r of os(e))r!==t&&(r.value=String(n),ns.delete(r))}function cs(){let e=os(`template`)[0],t=options.generation.template;e&&t&&bt(e,t,Ee[t]?.name||Ko[t]?.name||t);for(let e of Object.keys(Qo))ss(e);us(),ds(),fs(),ps(),ls(),as()}function ls(){let e=!!options.map.viewOnly;document.body.classList.toggle(`view-only`,e),e&&R(`layersTab`)?.click();let t=R(`saveButton`);t&&(t.disabled=e,t.dataset.tip=N(e?`The map is in view-only mode and cannot be saved`:`Save fully-functional map file`))}function us(){let e=z(`options`).querySelector(`[data-option-output="manors"]`);e&&(e.value=Re()?N(`Auto`):String(options.generation.burgs.limit))}function ds(){let{density:e}=options.generation.graph,t=fe(e),n=os(`points`)[0];n&&(n.value=String(e),n.dataset.cells=String(t));let r=z(`options`).querySelector(`[data-option-output="points"]`);r&&(r.value=`${t/1e3}K`,r.style.color=be(t))}function fs(){let e=String(Oe[options.generation.cultures.set]?.max??0);for(let t of os(`cultures`))t.max=e,t.value=String(options.generation.cultures.limit)}function ps(){let e=z(`options`).querySelector(`[data-option="pngResolution"]`);e&&(e.value=String(options.app.export.pngResolution))}function ms(e){return Object.values(Qo).find(t=>t.pin===e)?.read(options)??void 0}function hs(e){let t=e.target,n=t.dataset.option;if(!n||!Object.hasOwn(Qo,n))return;let r=Qo[n];(r.event!==`change`||e.type===`change`)&&((e.type!==`change`||ns.get(t)!==t.value)&&(r.update(t.value),ss(n,t)),e.type===`input`?ns.set(t,t.value):(ns.delete(t),C.persist()))}function gs(){let e=e=>{let t=Z(e),n=Math.max(+t.value||0,+t.min||1);return t.value=String(n),n},t=e(`mapWidth`),n=e(`mapHeight`);if(C.set(e=>{e.generation.graph.width=t,e.generation.graph.height=n}),D.set(`mapWidth`,t),D.set(`mapHeight`,n),options.generation.graph.width>window.innerWidth||options.generation.graph.height>window.innerHeight){let e=`${window.innerWidth} x ${window.innerHeight}`;H(N(`Map size is larger than the window ({{size}}). It can affect performance`,{size:e}),!1,`warn`,4e3)}}function _s(){C.set(e=>{e.generation.graph.width=window.innerWidth,e.generation.graph.height=window.innerHeight}),D.clear(`mapWidth`),D.clear(`mapHeight`),cs()}function vs(e){let t=fo[e];t&&(C.set(e=>Object.assign(e.generation.graph,{sampling:t.sampling,jitter:t.jitter})),ss(`sampling`),ss(`jitter`))}function ys(e){C.set(t=>t.generation.graph.density=e),ds()}function bs(e){Me.setShape(e);let t=z(`emblemShapeImage`),{shieldPaths:n}=it,r=n[e];r?t.setAttribute(`d`,r):t.removeAttribute(`d`);let i=[`culture`,`state`,`random`].includes(e)?null:e;if(e===`random`)for(let e of pack.cultures)e.removed||(e.shield=ce.getRandomShield());for(let e of pack.states){if(!e.i||e.removed||!e.coa||`icon`in e.coa)continue;let t=i||Me.getShield(e.culture??0);t!==e.coa.shield&&(e.coa.shield=t,it.trigger(`stateCOA${e.i}`,e.coa))}for(let e of pack.provinces){if(!e.i||e.removed||!e.coa||`icon`in e.coa)continue;let t=i||Me.getShield(pack.cells.culture[e.center]??0,e.state);t!==e.coa.shield&&(e.coa.shield=t,it.trigger(`provinceCOA${e.i}`,e.coa))}for(let e of pack.burgs){if(!e.i||e.removed||!e.coa||`icon`in e.coa)continue;let t=i||Me.getShield(e.culture??0,e.state);t!==e.coa.shield&&(e.coa.shield=t,it.trigger(`burgCOA${e.i}`,e.coa))}}function xs(e){if(Number.isNaN(e)||e<.5)return;let t=Math.min(e,Ss());Z(`uiSize`).value=String(t),document.body.style.fontSize=`${A(t*10,2)}px`,z(`options`).style.width=`${t*300}px`}var Ss=()=>A(Math.min(window.innerHeight/465,window.innerWidth/302),1);function Cs(e){z(`tooltip`).style.fontSize=`calc(${e}px + 0.5vw)`}function ws(e,t){C.set(n=>{n.app.ui.themeColor=e,n.app.ui.transparency=t}),Ds(e,t)}function Ts(){ws(Pe,options.app.ui.transparency)}function Es(e){let{s:t,l:n}=L(options.app.ui.themeColor);ws(L(+e,t,n).hex(),options.app.ui.transparency)}function Ds(e,t){Z(`transparency`).value=String(t);let n=(100-t)/100,r=Math.min(n+.3,1),{h:i,s:a,l:o}=L(e);Z(`themeColor`).value=e,Z(`themeHue`).value=String(i);let s=[[`--bg-opacity`,String(n)],[`--bg-main`,L(i,a,o,n).toString()],[`--bg-lighter`,L(i,a,o+.02,n).toString()],[`--bg-light`,L(i,a-.02,o+.06,n).toString()],[`--light-solid`,L(i,a+.01,o+.05,1).toString()],[`--dark-solid`,L(i,a,o-.2,1).toString()],[`--header`,L(i,a,o-.03,r).toString()],[`--header-active`,L(i,a,o-.09,r).toString()],[`--bg-disabled`,L(i,a-.04,o+.09).toString()],[`--bg-dialogs`,L(0,0,.98,n).toString()]];for(let[e,t]of s)document.documentElement.style.setProperty(e,t)}function Os(e){let t=Z(`zoomExtentMin`),n=Z(`zoomExtentMax`);+t.value>+n.value&&([t.value,n.value]=[n.value,t.value]),Ms(Math.max(+t.value,.01),Math.min(+n.value,200)),G(Je(+e,.01,200))}function ks(){let e=+Z(`viewportWidth`).value,t=+Z(`viewportHeight`).value;e>0&&t>0&&(Ut(e,t),C.set(e=>e.app.viewport={width:An.width,height:An.height}))}function As(){C.set(e=>e.app.viewport=null),Gt()}function js(){C.set(e=>e.app.zoomExtent.max=C.getDefaultOptions().app.zoomExtent.max),Z(`zoomExtentMax`).value=String(options.app.zoomExtent.max),Wt(),G(options.app.zoomExtent.min)}function Ms(e,t){C.set(n=>n.app.zoomExtent={min:e,max:t}),Z(`zoomExtentMin`).value=String(e),Z(`zoomExtentMax`).value=String(t),zn(e,t),Wn()}function Ns(e){let t=!+(e.dataset.on??0);e.dataset.on=String(+t);let{width:n,height:r}=options.map.graph;t?Rn(-n/2,-r/2,n*1.5,r*1.5):Rn(0,0,n,r)}function Ps(){let e=0,t=Z(`speakerVoice`),n=setInterval(()=>{let r=speechSynthesis.getVoices();if(r.length){clearInterval(n);for(let[e,n]of r.entries())t.options.add(new Option(n.name,String(e)));t.value=options.app.ui.speakerVoice||String(r.findIndex(e=>e.lang===`en-US`))}else{if(++e<10)return;clearInterval(n),t.options.length||t.options.add(new Option(N(`No voices available`),``))}},1e3)}function Fs(){let e=new SpeechSynthesisUtterance(N(`The quick brown fox jumps over the lazy dog`)),t=speechSynthesis.getVoices();t.length&&(e.voice=t[Number(options.app.ui.speakerVoice)]??e.voice),speechSynthesis.speak(e)}function Is(e){let t=e.value;Ge(t)&&(C.set(e=>e.app.language=t),C.persist(),t!==Ke.language&&V.confirm({title:N(`Change language`),message:j(N(`The interface switches to {{language}} after a reload`,{language:He[t]}),N(`If you have unsaved changes, save the map first`)),confirm:N(`Reload`),cancel:N(`Not now`),onConfirm:()=>{window.onbeforeunload=null,location.reload()}}))}var Ls=()=>Je(A(window.innerWidth/1280,1),1,Ss());function Rs(){let e=options.generation.template;if(e){let t=Ee[e]?.name||Ko[e]?.name||e;bt(Z(`template`),e,t)}Xo(z(`options`),ms),Xo(z(uo),ms);let{ui:t,emblems:n}=options.app;Me.setShape(n.shape),Cs(t.tooltipSize),Z(`uiSize`).setAttribute(`max`,String(Ss())),xs(t.size??Ls()),Ds(t.themeColor,t.transparency),Fo(),Wt()}var zs={discord:F(`https://discordapp.com/invite/X7E84HU`,`Discord`),reddit:F(`https://www.reddit.com/r/FantasyMapGenerator`,`Reddit`),patreon:F(`https://www.patreon.com/azgaar`,`Patreon`)},Bs={armoria:F(`https://armoria.azgaarsfmg.com/`,`Armoria`),deorum:F(`https://deorum.vercel.app`,`Deorum`)},Vs=`https://github.com/Azgaar/Fantasy-Map-Generator/wiki`,Hs={quickStart:F(`${Vs}/Quick-Start-Tutorial`,N(`Quick start tutorial`)),qaa:F(`${Vs}/Q&A`,N(`Q&A page`)),video:F(`https://youtube.com/playlist?list=PLtgiuDC8iVR2gIG8zMTRn7T_L0arl9h1C`,N(`Video tutorial`))},Us=[F(`https://github.com/Azgaar/Fantasy-Map-Generator`,N(`GitHub repository`)),F(`https://github.com/Azgaar/Fantasy-Map-Generator/blob/master/LICENSE`,N(`License`)),F(`${Vs}/Changelog`,N(`Changelog`)),F(`${Vs}/Hotkeys`,N(`Hotkeys`)),F(`https://trello.com/b/7x832DG4/fantasy-map-generator`,N(`Devboard`)),`<a href="mailto:azgaar.fmg@yandex.by" target="_blank">${N(`Contact Azgaar`)}</a>`];function Ws(){return`${N(`Fantasy Map Generator (FMG) is a free open-source application. It means that you own all created maps and can use them as you wish.`)}

    <p>
      ${N(`The development is community-backed, you can donate on {{- patreon}}. You can also help creating overviews, tutorials and spreding the word about the Generator.`,{patreon:zs.patreon})}
    </p>

    <p>
      ${N(`The best way to get help is to contact the community on {{- discord}} and {{- reddit}}. Before asking questions, please check out the {{- quickStart}}, the {{- qaa}}, and {{- video}}.`,{...zs,...Hs})}
    </p>

    <ul style="columns:2">${Us.map(e=>`<li>${e}</li>`).join(``)}</ul>

    <p>${N(`Check out our other projects`)}:
      <ul>
        <li>${N(`{{- armoria}}: a tool for creating heraldic coats of arms`,{armoria:Bs.armoria})}</li>
        <li>${N(`{{- deorum}}: a vast gallery of customizable fantasy characters`,{deorum:Bs.deorum})}</li>
      </ul>
    </p>`}function Gs(){V.message({message:Ws(),title:document.title,width:`28em`})}var Ks=`
  <div id="exportMapData" style="display: none" class="dialog">
    <div style="margin-bottom: 0.3em; font-weight: bold">${N(`Download image`)}</div>
    <div>
      <button data-action="svg" data-tip="${N(`Download the map as vector image (open directly in browser or Inkscape)`)}">.svg</button>
      <button data-action="png" data-tip="${N(`Download visible part of the map as .png (lossless compressed)`)}">.png</button>
      <button data-action="jpeg" data-tip="${N(`Download visible part of the map as .jpeg (lossy compressed) image`)}">.jpeg</button>
      <button data-action="tiles" data-tip="${N(`Split map into smaller png tiles and download as zip archive`)}">${N(`tiles`)}</button>
      <span data-tip="${N(`Check to not allow system to automatically hide labels`)}">
        ${vr(`showLabels`,N(`Show all labels`))}
      </span>
    </div>
    <div
      data-tip="${N(`Define scale of a saved png/jpeg image (e.g. 5x). Saving big images is slow and may cause a browser crash!`)}"
      style="margin-bottom: 0.3em"
    >
      ${N(`PNG / JPEG scale`)}:
      <input id="pngResolutionInput" data-stored="pngResolution" type="range" min="1" max="8" value="1" style="width: 10em" />
      <input id="pngResolutionOutput" data-stored="pngResolution" type="number" min="1" max="8" value="1" />
    </div>
    <p>${N(`Generator uses pop-up window to download files. Please ensure your browser does not block popups.`)}</p>
    <div style="margin: 1em 0 0.3em; font-weight: bold">${N(`Export to GeoJSON`)}</div>
    <div>
      <button data-action="geojsonCells" data-tip="${N(`Export to GeoJSON`)}">${N(`Cells`)}</button>
      <button data-action="geojsonRoutes" data-tip="${N(`Export to GeoJSON`)}">${N(`Routes`)}</button>
      <button data-action="geojsonRivers" data-tip="${N(`Export to GeoJSON`)}">${N(`Rivers`)}</button>
      <button data-action="geojsonMarkers" data-tip="${N(`Export to GeoJSON`)}">${N(`Markers`)}</button>
      <button data-action="geojsonZones" data-tip="${N(`Export to GeoJSON`)}">${N(`Zones`)}</button>
    </div>
    <p>
      ${j(N(`GeoJSON format is used in GIS tools such as QGIS.`),N(`Check out {{- wiki}} for guidance.`,{wiki:F(`https://github.com/Azgaar/Fantasy-Map-Generator/wiki/GIS-data-export`,N(`wiki`))}))}
    </p>
    <div style="margin: 1em 0 0.3em; font-weight: bold">${N(`Export to JSON`)}</div>
    <div>
      <button data-action="jsonFull" data-tip="${N(`Download full data in JSON`)}">${N(`Full`)}</button>
      <button data-action="jsonMinimal" data-tip="${N(`Download minimal data in JSON`)}">${N(`Minimal`)}</button>
      <button data-action="jsonPackCells" data-tip="${N(`Download map metadata and pack cells data in JSON`)}">${N(`Pack cells`)}</button>
      <button data-action="jsonGridCells" data-tip="${N(`Download map metadata and grid cells data in JSON`)}">${N(`Grid cells`)}</button>
    </div>
    <p>${N(`Export in JSON format can be used as an API replacement.`)}</p>
  </div>

  <div id="saveMapData" style="display: none" class="dialog">
    <style>
      #saveToStorageButton:disabled { opacity: 0.5; cursor: default; }
    </style>
    <div style="margin-top: 0.3em">
      <strong>${N(`Save map to`)}</strong>
      <button
        data-action="saveToMachine"
        data-tip="${N(`Save to a new file; Shift-click to overwrite the last saved file`)}"
        data-shortcut="Ctrl + S"
        style="font-weight: 600"
      >
        ${N(`machine`)}
      </button>
      <button id="saveToDropboxButton" data-action="saveToDropbox" data-tip="${N(`Save Map to Dropbox`)}" data-shortcut="Ctrl + C">
        dropbox
      </button>
      <button id="saveToStorageButton" data-action="saveToStorage" data-tip="${N(`Save the project to browser storage only`)}" data-shortcut="F6">${N(`browser`)}</button>
    </div>
    <p>
      ${N(`Each save creates a new file, so earlier saves stay as backups. Where your browser supports it, Shift-click machine or press Ctrl + Shift + S to overwrite the last saved file.`)}
    </p>
    <p>
      ${N(`Maps are saved in .map format, that can be loaded back via the Load in menu. There is no way to restore the progress if file is lost. Please keep old save files on your machine or cloud storage as backups.`)}
    </p>
    <p>
      ${N(`Browser storage is only a backup: the browser can clear it at any time. It keeps one quick save and the latest autosaves, listed in the Load menu.`)}
    </p>
    <div data-tip="${N(`Saved map opens for browsing only, with editing disabled. Not a protection: the file itself can still be changed`)}">
      ${vr(`saveViewOnly`,N(`View-only mode`))}
    </div>
  </div>

  <div id="loadMapData" style="display: none" class="dialog">
    <div>
      <strong>${N(`Load map from`)}</strong>
      <button id="loadMapFromMachine" data-tip="${N(`Load map file (.map or .gz) from your local disk`)}">${N(`machine`)}</button>
      <button data-action="loadFromURL" data-tip="${N(`Load map file (.map or .gz) file from URL. Note that the server should allow CORS`)}">
        URL
      </button>
    </div>
    <p style="margin-bottom: 0.3em"><strong>${N(`Saved in the browser`)}</strong></p>
    <style>
  #browserSaves {
    display: grid;
    grid-template-columns: auto minmax(9em, 1fr) auto auto auto auto;
    row-gap: 0.2em;
    width: auto;
    max-height: 16em;
    overflow-y: auto;
    scrollbar-width: thin;
  }

  .browserSave {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
    column-gap: 0.9em;
    padding: 0.3em 0.5em;
    border: 1px solid #00000022;
    cursor: pointer;
  }

  .browserSave:hover {
    border-color: #00000055;
    background-color: #00000010;
  }

  #browserSaves > i {
    grid-column: 1 / -1;
    opacity: 0.7;
  }

  .browserSaveKind {
    padding: 0 0.5em;
    border-radius: 1em;
    font-size: 0.85em;
    text-align: center;
    background-color: #00000014;
  }

  .browserSaveKind.quick {
    background-color: var(--header);
    color: #fff;
  }

  .browserSaveName {
    overflow: hidden;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .browserSaveSize {
    text-align: right;
    opacity: 0.7;
  }
</style>
    <div id="browserSaves"></div>
    <div id="loadFromDropbox">
      <p style="margin-bottom: 0.3em">
        <b>${N(`Or load from your Dropbox account`)}</b>
        <button id="dropboxConnectButton" data-action="connectDropbox" data-tip="${N(`Connect your Dropbox account to be able to load maps from it`)}">
          ${N(`Connect`)}
        </button>
      </p>
      <select id="loadFromDropboxSelect" style="width: 22em"></select>
      <div id="loadFromDropboxButtons" style="margin-bottom: 0.6em">
        <button data-action="loadFromDropbox" data-tip="${N(`Load map file (.map or .gz) from your Dropbox`)}">${N(`Load`)}</button>
        <button data-action="shareDropboxLink" data-tip="${N(`Select file and create a link to share with your friends`)}">${N(`Share`)}</button>
      </div>
      <div style="margin-top: 0.3em">
        <div id="sharableLinkContainer" style="display: none">
          <a id="sharableLink" target="_blank"></a>
          <i data-action="copyLink" data-tip="${N(`Copy link to the clipboard`)}" class="icon-clone pointer"></i>
        </div>
      </div>
    </div>
  </div>

  <div id="exportToPngTilesScreen" style="display: none" class="dialog">
    <style>
      #exportToPngTilesScreen div.label { display: inline-block; width: 5em; }
    </style>
    <p>${N(`Map will be split into tiles and downloaded as a single zip file. Avoid saving too large images`)}</p>
    <div data-tip="${N(`Number of columns`)}" style="margin-bottom: 0.3em">
      <div class="label">${N(`Columns`)}:</div>
      <input id="tileColsInput" data-stored="tileCols" type="range" min="2" max="26" value="8" style="width: 10em" />
      <input id="tileColsOutput" data-stored="tileCols" type="number" min="2" value="8" />
    </div>
    <div data-tip="${N(`Number of rows`)}" style="margin-bottom: 0.3em">
      <div class="label">${N(`Rows`)}:</div>
      <input id="tileRowsInput" data-stored="tileRows" type="range" min="2" max="26" value="8" style="width: 10em" />
      <input id="tileRowsOutput" data-stored="tileRows" type="number" min="2" value="8" />
    </div>
    <div data-tip="${N(`Image scale relative to image size (e.g. 5x)`)}" style="margin-bottom: 0.3em">
      <div class="label">${N(`Scale`)}:</div>
      <input id="tileScaleInput" data-stored="tileScale" type="range" min="1" max="4" value="1" style="width: 10em" />
      <input id="tileScaleOutput" data-stored="tileScale" type="number" min="1" value="1" />
    </div>
    <div data-tip="${N(`Calculated size of image if combined`)}" style="margin-bottom: 0.3em">
      <div class="label">${N(`Total size`)}:</div>
      <div id="tileSize" style="display: inline-block">1000 x 1000 px</div>
    </div>
    <div id="tileStatus" style="font-style: italic"></div>
  </div>
`,qs={svg:()=>U.ExportMap.exportToSvg(),png:()=>U.ExportMap.exportToPng(),jpeg:()=>U.ExportMap.exportToJpeg(),tiles:()=>sc(),geojsonCells:()=>U.ExportMap.saveGeoJsonCells(),geojsonRoutes:()=>U.ExportMap.saveGeoJsonRoutes(),geojsonRivers:()=>U.ExportMap.saveGeoJsonRivers(),geojsonMarkers:()=>U.ExportMap.saveGeoJsonMarkers(),geojsonZones:()=>U.ExportMap.saveGeoJsonZones(),jsonFull:()=>U.ExportJson.exportToJson(`Full`),jsonMinimal:()=>U.ExportJson.exportToJson(`Minimal`),jsonPackCells:()=>U.ExportJson.exportToJson(`PackCells`),jsonGridCells:()=>U.ExportJson.exportToJson(`GridCells`),saveToMachine:e=>U.Save.toMachine(e.shiftKey,Js()),saveToDropbox:()=>U.Save.toDropbox(Js()),saveToStorage:()=>U.Save.toStorage(),loadFromURL:()=>oc(),loadBrowserSave:e=>U.Load.loadFromBrowser(tc(e)),downloadBrowserSave:e=>U.BrowserSaves.download(tc(e)),removeBrowserSave:e=>nc(tc(e)),connectDropbox:()=>rc(),loadFromDropbox:()=>U.Load.loadFromDropbox(),shareDropboxLink:()=>U.Load.createSharableDropboxLink(),copyLink:()=>ic()},Js=()=>z(`saveViewOnly`).checked;function Ys(){z(`saveToStorageButton`).disabled=Js()}var Xs=e=>[{label:N(`Close`),onClick:()=>V.close(e)}];function Zs(){z(`saveViewOnly`).checked=!1,Ys(),V.open(`saveMapData`,{title:N(`Save map`),width:`25em`,position:{my:`center`,at:`center`,of:`svg`},buttons:Xs(`saveMapData`),persistent:!0})}function Qs(){z(`showLabels`).checked=options.app.labels.showAll,V.open(`exportMapData`,{title:N(`Export map data`),width:`26em`,position:{my:`center`,at:`center`,of:`svg`},buttons:Xs(`exportMapData`),persistent:!0})}async function $s(){if(V.open(`loadMapData`,{title:N(`Load Map`),width:`auto`,position:{my:`center`,at:`center`,of:`svg`},buttons:Xs(`loadMapData`),onClose:()=>z(`browserSaves`).replaceChildren(),persistent:!0}),ec(),!R(`loadFromDropbox`))return;z(`sharableLinkContainer`).style.display=`none`;let e=z(`dropboxConnectButton`),t=z(`loadFromDropboxButtons`),n=z(`loadFromDropboxSelect`);if(!await U.Cloud.isConnected()){e.style.display=`inline-block`,t.style.display=`none`,n.style.display=`none`;return}e.style.display=`none`,n.style.display=`block`,n.innerHTML=`<option value="" disabled selected>${N(`Loading`)}…</option>`;let r=await U.Cloud.list();if(!r.length)t.style.display=`none`,n.innerHTML=`<option value="" disabled selected>${N(`Save files to Dropbox first`)}</option>`;else{t.style.display=`block`,n.innerHTML=``;for(let{name:e,updated:t,size:i,path:a}of r){let r=`${new Date(t).toLocaleDateString()}: ${e} [${A(i/1024/1024,2)} MB]`;n.options.add(new Option(r,a))}}}async function ec(){let e=(await U.BrowserSaves.list().catch(()=>[])).map(({id:e,kind:t,name:n,savedAt:r,size:i})=>{let a=r?new Date(r).toLocaleString(void 0,{dateStyle:`medium`,timeStyle:`short`}):``;return`<div data-id="${e}" data-action="loadBrowserSave" data-tip="${N(`Load`)}" class="browserSave">
      <span class="browserSaveKind ${t}">${N(t===`quick`?`Quick save`:`Autosave`)}</span>
      <span class="browserSaveName">${M(n)||`<i>${N(`Unnamed`)}</i>`}</span>
      <span>${a}</span>
      <span class="browserSaveSize">${A(i/1024/1024,1)} MB</span>
      <span data-action="downloadBrowserSave" data-tip="${N(`Download`)}" class="icon-download pointer"></span>
      <span data-action="removeBrowserSave" data-tip="${N(`Remove`)}" class="icon-trash-empty pointer"></span>
    </div>`});z(`browserSaves`).innerHTML=e.join(``)||`<i>${N(`No maps saved in the browser`)}</i>`}var tc=e=>e.target.closest(`[data-id]`)?.dataset.id??``;function nc(e){V.confirm({title:N(`Remove`),message:`${N(`Are you sure you want to remove this map from the browser storage?`)}<br>${N(`This action cannot be reverted`)}`,confirm:N(`Remove`),onConfirm:async()=>{await U.BrowserSaves.remove(e),V.isOpen(`loadMapData`)&&ec()}})}async function rc(){await U.Cloud.connect(),await U.Cloud.isConnected()&&$s()}function ic(){let e=z(`sharableLink`).getAttribute(`href`)??``;navigator.clipboard.writeText(e).then(()=>H(N(`Link is copied to the clipboard`),!0,`success`,8e3))}var ac=/(ftp|http|https):\/\/(\w+:{0,1}\w*@)?(\S+)(:[0-9]+)?(\/|\/([\w#!:.?+=&%@!\-/]))?/;function oc(){V.message({message:`${N(`Provide URL to map file`)}:
    <input id="mapURL" type="url" style="width: 24em" placeholder="https://e-cloud.com/test.map" />
    <br /><i>${N(`Please note server should allow CORS for file to be loaded. If CORS is not allowed, save file to Dropbox and provide a direct link`)}</i>`,title:N(`Load Map from URL`),width:`27em`,buttons:[{label:N(`Load`),onClick:()=>{let e=z(`mapURL`).value;if(!ac.test(e))return H(N(`Please provide a valid URL`),!1,`error`),!1;U.Load.loadMapFromURL(e)}},{label:N(`Cancel`)}]})}function sc(){z(`tileStatus`).innerHTML=``,V.closeAll(),fc();let e=Array.from(z(`exportToPngTilesScreen`).querySelectorAll(`input`));for(let t of e)t.addEventListener(`input`,cc);V.open(`exportToPngTilesScreen`,{title:N(`Download tiles`),width:`23em`,buttons:[{label:N(`Download`),onClick:()=>U.ExportMap.exportToPngTiles()},{label:N(`Cancel`),onClick:()=>{V.close(`exportToPngTilesScreen`)}}],onClose:()=>{for(let t of e)t.removeEventListener(`input`,cc);I(P.get(`debug`).find()).selectAll(`*`).remove()},persistent:!0})}function cc(){let{nextElementSibling:e,previousElementSibling:t}=this;e instanceof HTMLInputElement&&(e.value=this.value),t instanceof HTMLInputElement&&(t.value=this.value),lc(this),fc()}function lc(e){let t=+e.value;t>0&&C.set(n=>{let{tiles:r}=n.app.export;e.dataset.stored===`pngResolution`?n.app.export.pngResolution=t:e.dataset.stored===`tileCols`?r.cols=t:e.dataset.stored===`tileRows`?r.rows=t:e.dataset.stored===`tileScale`&&(r.scale=t)})}var uc=`ABCDEFGHIJKLMNOPQRSTUVWXYZ`,dc=e=>(e>=26?uc[Math.floor(e/26)-1]:``)+uc[e%26];function fc(){let{cols:e,rows:t,scale:n}=options.app.export.tiles,r=options.map.graph.width*n*e,i=options.map.graph.height*n*t,a=r*i,o=z(`tileSize`);o.innerHTML=`${r} x ${i} px`,o.style.color=a>1e9?`#d00b0b`:a>1e8?`#9e6409`:`#1a941a`;let s=options.map.graph.width/e|0,c=options.map.graph.height/t|0,l=[],u=[];for(let e=0,t=0;e+c<=options.map.graph.height;e+=c,t++)for(let n=0,r=1;n+s<=options.map.graph.width;n+=s,r++){l.push(`<rect x=${n} y=${e} width=${s} height=${c} />`);let i=`${dc(t)}${r}`;u.push(`<text x=${n+s/2} y=${e+c/2}>${i}</text>`)}I(P.get(`debug`).find()).html(`<g fill="none" stroke="#000">${l.join(``)}</g>
    <g fill="#000" stroke="none" text-anchor="middle" dominant-baseline="central" font-size="18px">${u.join(``)}</g>`)}var pc=Xn(`.map,.gz`);pc.id=`mapToLoad`,pc.onchange=()=>{let e=pc.files?.[0];pc.value=``,V.closeAll(),e&&U.Load.uploadMap(e)};function mc(){pc.click()}function hc(){z(`dialogs`).insertAdjacentHTML(`afterbegin`,Ks);for(let e of[`exportMapData`,`saveMapData`,`loadMapData`])z(e).addEventListener(`click`,e=>{let t=e.target.closest(`[data-action]`)?.dataset.action;t&&qs[t]?.(e)});for(let e of document.querySelectorAll(`[data-stored="pngResolution"]`))e.addEventListener(`input`,()=>{for(let t of document.querySelectorAll(`[data-stored="pngResolution"]`))t.value=e.value;lc(e)});z(`showLabels`).addEventListener(`change`,function(){C.set(e=>e.app.labels.showAll=this.checked),P.draw(`labels`)}),z(`saveViewOnly`).addEventListener(`change`,Ys),z(`loadMapFromMachine`).addEventListener(`click`,mc)}hc();var gc=`input, textarea, button, select, option`,_c=(e,t)=>{let n=e.target;return n.closest(gc)?null:n.closest(t)};function vc(e,t){getComputedStyle(e).position===`static`&&(e.style.position=`relative`),e.addEventListener(`mousedown`,e=>{_c(e,t)&&e.preventDefault()}),e.addEventListener(`pointerdown`,n=>{let r=_c(n,t);if(n.button!==0||!r)return;let i=r.getBoundingClientRect(),a=getComputedStyle(e),o={left:parseFloat(a.left)||0,top:parseFloat(a.top)||0};Pt(n,(t,n)=>{let r=o.left+Je(t,-i.left,window.innerWidth-i.right),a=o.top+Je(n,-i.top,window.innerHeight-i.bottom);Object.assign(e.style,{left:`${r}px`,top:`${a}px`,right:`auto`,bottom:`auto`})})})}function yc(e){let t=e.target;t.tagName===`BUTTON`&&(!t.classList.contains(`pressed`)&&t.id!==`viewStandard`?k.View3d.open(t.id):k.View3d.enterStandard())}St(`options-panel`,`
  #optionsContainer {
    user-select: none;
  }

  #collapsible {
    margin: 11px;
    border: 0;
    position: absolute;
    z-index: 2;
    display: grid;
    grid-template-columns: 2fr 7fr;
  }

  #optionsTrigger {
    padding: 0.6em 0.45em;
  }

  #optionsTrigger.glow {
    animation: glowing 3s infinite ease-in-out;
  }

  @keyframes glowing {
    0% { box-shadow: 0 0 1px #f44336; }
    50% { box-shadow: 0 0 10px #f44336; }
    100% { box-shadow: 0 0 1px #f44336; }
  }

  @media (max-width: 600px) {
    #optionsTrigger {
      font-size: 2em;
      padding: 0;
      width: 1.3em;
      height: 1.6em;
      border: solid 1px #5e4fa2;
    }
  }

  #options {
    position: absolute;
    font-family: var(--monospace);
    border: solid 1px #5e4fa2;
    margin: 10px;
    padding-bottom: 0.3em;
    background: var(--bg-light);
  }

  #options .drag-trigger {
    border-left: 1em solid transparent;
    border-right: 1em solid #000;
    border-top: 1em solid transparent;
    position: absolute;
    right: -1px;
    bottom: -1px;
    opacity: 0.3;
    touch-action: none; /* a drag, not a scroll */
  }

  #options .drag-trigger:hover {
    cursor: move;
    opacity: 0.6;
  }

  div.tab > button#optionsHide {
    width: auto;
    font-family: var(--sans-serif);
    padding: 0.6em 0.45em;
  }

  #options input,
  #options select,
  #options button {
    font-family: var(--monospace);
  }

  #options p {
    font-style: italic;
    font-weight: bold;
    margin: 0.8em 0 0 0;
  }

  #options .tip {
    color: #444;
    font-size: 0.9em;
    font-family: sans-serif;
    font-style: italic;
    margin-left: 0.5em;
  }

  #aboutContent {
    text-align: justify;
  }

  #aboutContent p {
    font-weight: normal;
    font-style: normal;
  }

  #aboutContent .aboutActions {
    display: flex;
    gap: 0.5em;
    margin: 0.8em 0 0.4em 0;
  }

  #aboutContent ul.share-buttons {
    margin: 4px 0 0 0;
    padding-left: 8%;
  }

  #aboutContent ul.share-buttons li {
    float: left;
    width: 16%;
    list-style-type: none;
    text-align: center;
  }

  #aboutContent ul.share-buttons img {
    width: 2em;
  }

  #aboutContent a {
    color: #1d1b1c;
    font-weight: bold;
    text-decoration: underline;
  }

  #optionsContent span {
    font-size: 0.9em;
  }

  #options i {
    color: #31272c;
    font-size: 0.85em;
    cursor: pointer;
  }

  #options input[type="color"] {
    width: 2em;
    height: 1em;
    border: 0;
    padding: 1px;
  }

  #options select {
    height: 1.5em;
    border: 0;
    cursor: pointer;
    font-size: smaller;
    width: 100%;
  }

  #options input[type="text"] {
    border: 0px;
    width: 62%;
    font-size: smaller;
  }

  #options output {
    text-align: right;
    font-size: smaller;
    white-space: nowrap;
  }

  #options input[type="number"] {
    font-size: 0.8em;
    border: 0;
    text-align: right;
    background-color: transparent;
    width: 3.3em;
    appearance: textfield;
    -moz-appearance: textfield;
  }

  #options input[type="number"]::-webkit-inner-spin-button,
  #options input[type="number"]::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }

  #options input[type="number"]:hover {
    outline: 1px solid var(--dark-solid);
  }

  #options input.paired {
    text-align: center;
    background-color: white;
  }

  #options input.long {
    width: 100%;
    background-color: white;
    text-align: left;
  }

  #options input[type="range"] {
    width: 100%;
    height: 8px;
    background: 0;
    appearance: none;
    margin-left: 0;
    border: 0;
    padding: 0;
  }

  #options input[type="range"]::-webkit-slider-thumb {
    -webkit-appearance: none;
    border-radius: 15%;
    width: 0.91em;
    height: 0.91em;
    background: var(--light-solid);
    border: 1px solid var(--dark-solid);
    cursor: pointer;
    margin-top: -0.4em;
    box-shadow: 0.5px 0.5px 0px var(--dark-solid);
  }

  #options input[type="range"]::-moz-range-thumb {
    -moz-appearance: none;
    border-radius: 15%;
    width: 0.73em;
    height: 0.73em;
    background: var(--light-solid);
    border: 1px solid var(--dark-solid);
    cursor: pointer;
    box-shadow: 0.5px 0.5px 0px var(--dark-solid);
  }

  #options input[type="range"]::-webkit-slider-runnable-track {
    height: 2px;
    background: #ffffff;
  }

  #options input[type="range"]::-moz-range-track {
    -moz-appearance: none;
    background-color: #ffffff;
    height: 2px;
  }

  #options .head {
    display: flex;
    align-items: center;
    gap: 0.4em;
    margin: 0.3em 0;
  }

  #options .head > p {
    flex: 0 0 8.5em;
    margin: 0;
  }

  #options .head > select {
    flex: 1 1 auto;
    min-width: 0;
  }

  #options .head > button.sideButton {
    flex: none;
    margin-block: 0;
  }

  /* .tabcontent rules stay unscoped: the tabs' own id rules (#stylePreset…) must keep beating them */
  .tabcontent {
    display: none;
    padding: 0 12px 2px 12px;
    opacity: 0.9;
  }

  .tabcontent button {
    background-color: var(--bg-lighter);
    border: none;
    padding: 0.45em 0.75em;
    margin: 0.35em 0;
    transition: 0.1s;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .tabcontent button.pressed {
    background-color: var(--header);
    font-style: italic;
  }

  .tabcontent button:hover {
    background-color: var(--header);
  }

  .tabcontent button.sideButton {
    border-radius: 15%;
    font-size: 0.8em;
    margin-block: -1em;
  }

  #styleContent button:active {
    transform: translate(0px, 1px);
  }

  #toolsContent button {
    padding: 0.35em 0;
    margin: 0.16em 0.12em;
    white-space: normal;
    hyphens: auto;
  }

  #toolsContent > .grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    margin: 0.2em 0;
  }

  #toolsContent .separator {
    display: flex;
    align-items: center;
    text-align: center;
    font-style: italic;
    font-weight: bold;
    color: #222;
    margin: 0.8em 0 0 0;
  }

  #toolsContent .separator::before,
  #toolsContent .separator::after {
    content: "";
    flex: 1;
    border-bottom: 1px solid #333;
  }

  #toolsContent .separator:not(:empty)::before {
    margin-right: 0.25em;
  }

  #toolsContent .separator:not(:empty)::after {
    margin-left: 0.25em;
  }

  #mapLayers {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.4em;
    margin: 0.4em 0;
    user-select: none;
  }

  #mapLayers > button {
    margin: 0;
    padding: 0.35em 0.15em;
    background-color: var(--bg-main);
  }

  #mapLayers > button.buttonoff {
    background-color: var(--bg-disabled);
    color: #444444aa;
  }

  #viewMode > button {
    padding: 0.35em;
    margin: 0.3em 0.3em 0.6em 0.3em;
    float: left;
    width: 30.7%;
  }

  #optionsContent table {
    border-spacing: 0;
    line-height: 1.2em;
  }

  #optionsContent table td:nth-of-type(1) {
    width: 3%;
  }

  #optionsContent table td:nth-of-type(2) {
    width: 40%;
  }

  #optionsContent table td:nth-of-type(4) {
    text-align: right;
    width: 6%;
  }

  #optionsContent .optionsActions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3em;
    margin: 0.3em 0.3em 0;
  }

  #optionsContent .optionsActions > button {
    flex: 1;
    min-width: max-content;
  }

  #sticked {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-evenly;
    width: 100%;
  }

  #sticked button {
    background-color: transparent;
    font-weight: bold;
    border: 0;
    padding: 1px 2px;
  }

  #sticked button:hover {
    color: white;
  }

  #saveButton:disabled {
    opacity: 0.5;
    cursor: default;
  }

  #heightmapFinalize {
    right: 10px;
    bottom: 10px;
    position: absolute;
    display: none;
  }

  #heightmapFinalize > div {
    width: 12em;
    background: var(--dark-solid);
    cursor: move;
    touch-action: none;
  }

  #finalizeHeightmap {
    width: 100%;
    border: none;
    padding: 0.45em 0.75em;
    margin: 0.4em 0;
    white-space: nowrap;
    font-family: var(--monospace);
    animation: glowing 2s infinite;
  }

  @media only screen and (max-width: 420px) {
    .tabcontent {
      max-width: 100%;
    }

    #options .drag-trigger {
      display: none;
    }
  }

  body.view-only #options :is(#styleTab, #optionsTab, #toolsTab) {
    display: none !important;
  }
`);var bc={layersTab:`layersContent`,styleTab:`styleContent`,optionsTab:`optionsContent`,toolsTab:`toolsContent`,aboutTab:`aboutContent`};function xc(e){localStorage.getItem(`fmg-disable-click-arrow-tooltip`)||(Lt(),localStorage.setItem(Bt,`true`),z(`optionsTrigger`).classList.remove(`glow`)),z(`regenerate`).style.display=`none`,z(`options`).style.display=`block`,z(`optionsTrigger`).style.display=`none`,e?.stopPropagation()}function Sc(e){z(`options`).style.display=`none`,z(`optionsTrigger`).style.display=`block`,e?.stopPropagation()}function Cc(e){z(`options`).style.display===`none`?xc(e):Sc(e)}function wc(e){xc(),Tc(e)}function Tc(e){let t=z(`options`).querySelector(`.tab > button.active`);if(t?.id===e)return;t?.id===`styleTab`&&k.StyleEditor.close(),t?.classList.remove(`active`),z(e).classList.add(`active`);for(let e of z(`options`).querySelectorAll(`.tabcontent`))e.style.display=`none`;let n=e===`toolsTab`&&options.app.mode===`heightmap`?`heightmapMenu`:bc[e];n&&(z(n).style.display=`block`),e===`styleTab`&&k.StyleEditor.open()}function Ec(e){let t=e.target;if(t.closest(`[data-option]`))return;let{id:n,value:r}=t;if(n.endsWith(`Input`)){let e=R(`${n.slice(0,-5)}Output`);e&&(e.value=r)}else if(n.endsWith(`Output`)){let e=R(`${n.slice(0,-6)}Input`);e&&(e.value=r)}}function Dc(){vc(z(`optionsContainer`),`.drag-trigger`),vc(z(`heightmapFinalize`),`div`),localStorage.getItem(`fmg-disable-click-arrow-tooltip`)&&(Lt(),z(`optionsTrigger`).classList.remove(`glow`));let e=z(`optionsTrigger`);e.addEventListener(`mouseenter`,()=>{e.classList.contains(`glow`)||z(`options`).style.display===`none`&&(z(`regenerate`).style.display=`block`)}),z(`collapsible`).addEventListener(`mouseleave`,()=>{z(`regenerate`).style.display=`none`}),z(`options`).querySelector(`div.tab`)?.addEventListener(`click`,e=>{let t=e.target;t.tagName===`BUTTON`&&Tc(t.id)});for(let e of[`options`,`dialogs`])z(e).addEventListener(`input`,Ec);z(`sticked`).addEventListener(`click`,e=>{let t=e.target.id;t===`newMapButton`?lo():t===`saveButton`?Zs():t===`exportButton`?Qs():t===`loadButton`?$s():t===`zoomReset`?Ln(1e3):t===`searchButton`&&k.Omnibar.open()}),z(`viewMode`).addEventListener(`click`,yc),z(`optionsTrigger`).addEventListener(`click`,xc),z(`regenerate`).addEventListener(`click`,()=>lo()),z(`optionsHide`).addEventListener(`click`,Sc)}Dc();var Oc={political:[`borders`,`burgIcons`,`ice`,`labels`,`lakes`,`rivers`,`routes`,`scaleBar`,`states`,`vignette`],cultural:[`borders`,`burgIcons`,`cultures`,`labels`,`lakes`,`rivers`,`routes`,`scaleBar`,`vignette`],religions:[`borders`,`burgIcons`,`labels`,`lakes`,`religions`,`rivers`,`routes`,`scaleBar`,`vignette`],provinces:[`borders`,`burgIcons`,`labels`,`lakes`,`provinces`,`rivers`,`scaleBar`,`vignette`],biomes:[`biomes`,`ice`,`lakes`,`rivers`,`scaleBar`,`vignette`],heightmap:[`heightmap`,`lakes`,`rivers`,`vignette`],physical:[`coordinates`,`heightmap`,`ice`,`lakes`,`rivers`,`scaleBar`,`vignette`],poi:[`borders`,`burgIcons`,`heightmap`,`ice`,`lakes`,`markers`,`rivers`,`routes`,`scaleBar`,`vignette`],goods:[`borders`,`goods`,`ice`,`lakes`,`rivers`,`scaleBar`,`vignette`],trade:[`borders`,`burgIcons`,`ice`,`lakes`,`markets`,`rivers`,`routes`,`scaleBar`,`trade`,`vignette`],military:[`borders`,`burgIcons`,`labels`,`lakes`,`military`,`rivers`,`routes`,`scaleBar`,`states`,`vignette`],emblems:[`borders`,`burgIcons`,`emblems`,`ice`,`lakes`,`rivers`,`routes`,`scaleBar`,`states`,`vignette`],landmass:[`scaleBar`]},Q={...Oc};kc();function kc(){let e=JSON.parse(localStorage.getItem(`presets`)||`null`);if(e)for(let t in e)e[t].every(e=>P.has(e))&&(Q[t]=e[t],Oc[t]||z(`layersPreset`).add(new Option(t,t)))}function Ac(){let e=localStorage.getItem(`preset`)||z(`layersPreset`).value,t=e in Q?e:`political`;Nc(t),P.restore({order:P.state.order,active:Q[t]})}function jc(e){let t=e.get(`layers`);if(t){let e=t.split(`,`).map(e=>e.trim()).filter(e=>P.has(e));e.length?P.set(e):W.error(`URL param layers="${t}" has no valid layer ids`);return}let n=e.get(`preset`),r=n&&Mc(n);r?(Nc(r),P.set(Q[r])):n&&W.error(`URL param preset="${n}" is invalid`)}function Mc(e){let t=e.toLowerCase().trim(),n=Object.keys(Q).find(e=>e.toLowerCase()===t);if(n)return n;let r=Array.from(z(`layersPreset`).options).find(e=>e.text.toLowerCase()===t);return r?.value&&r.value in Q?r.value:void 0}function Nc(e){z(`layersPreset`).value=e,localStorage.setItem(`preset`,e),z(`removePresetButton`).style.display=Oc[e]?`none`:`inline-block`,z(`savePresetButton`).style.display=`none`}function Pc(e){e in Q&&(Nc(e),P.set(Q[e]))}function Fc(){V.confirm({title:N(`Save Layers Preset`),message:`<label>${N(`Preset name`)}: <input id="layersPresetName" type="text" autocomplete="off" /></label>`,confirm:N(`Save`),onConfirm:()=>{let e=z(`layersPresetName`).value.trim();e&&(Q[e]=P.all.filter(e=>or.has(e.id)&&P.isOn(e.id)).map(e=>e.id),z(`layersPreset`).add(new Option(e,e,!1,!0)),localStorage.setItem(`presets`,JSON.stringify(Q)),localStorage.setItem(`preset`,e),z(`removePresetButton`).style.display=`inline-block`,z(`savePresetButton`).style.display=`none`)}}),z(`layersPresetName`).focus()}function Ic(){let e=z(`layersPreset`).value;delete Q[e],z(`layersPreset`).options.remove(Array.from(z(`layersPreset`).options).findIndex(t=>t.value===e)),z(`layersPreset`).value=`custom`,z(`removePresetButton`).style.display=`none`,z(`savePresetButton`).style.display=`inline-block`,localStorage.setItem(`presets`,JSON.stringify(Q)),localStorage.removeItem(`preset`)}function Lc(){let e=e=>[...e].sort().join(`,`),t=e(P.all.filter(e=>or.has(e.id)&&P.isOn(e.id)).map(e=>e.id)),n=Object.keys(Q).find(n=>e(Q[n])===t);z(`layersPreset`).value=n??`custom`,z(`removePresetButton`).style.display=n&&!Oc[n]?`inline-block`:`none`,z(`savePresetButton`).style.display=n?`none`:`inline-block`}z(`layersPreset`).addEventListener(`change`,e=>{Pc(e.target.value)}),z(`savePresetButton`).addEventListener(`click`,Fc),z(`removePresetButton`).addEventListener(`click`,Ic),P.subscribe(Lc);var Rc=e=>e.link===!0,zc=[{id:`assistant`,name:N(`Azgaar Assistant`),aliases:`help chat question ask faq support how why what ?`,matches:Bc,run:(e,t)=>t&&Bc(t)?k.Assistant.ask(t):k.Assistant.open()},{id:`startTour`,name:N(`Start Interactive Tour`),aliases:`help guide tutorial`,run:()=>U.UiTour.start()},{id:`newMap`,name:N(`Generate New Map`),aliases:`regenerate random create`,run:()=>lo()},{id:`saveToMachine`,name:N(`Save Map File`),aliases:`save .map disk`,run:()=>U.Save.toMachine()},{id:`overwriteMapFile`,name:N(`Overwrite Saved Map File`),aliases:`save same file update replace .map`,run:()=>U.Save.toMachine(!0)},{id:`loadFromFile`,name:N(`Load Map from File`),aliases:`open upload disk`,run:()=>mc()},{id:`quickLoad`,name:N(`Quick Load Map`),aliases:`browser storage restore`,run:()=>U.Load.quickLoad()},{id:`saveToStorage`,name:N(`Save Map to browser storage`),aliases:`browser storage`,run:()=>U.Save.toStorage()},{id:`saveToDropbox`,name:N(`Save Map to Dropbox`),aliases:`cloud`,run:()=>U.Save.toDropbox()},{id:`loadFromURL`,name:N(`Load Map from URL`),aliases:`open link`,run:()=>oc()},{id:`saveButton`,name:N(`Show Save Panel`),link:!0,aliases:`store dialog`,run:()=>Zs()},{id:`loadButton`,name:N(`Load Map`),aliases:`open dialog`,run:()=>$s()},{id:`exportButton`,name:N(`Show Export Panel`),link:!0,aliases:`map download image data`,run:()=>Qs()},{id:`copyMapURL`,name:N(`Copy Map URL`),aliases:`seed link share clipboard`,run:()=>Ma()},{id:`seedHistory`,name:N(`Show Seed History`),link:!0,aliases:`previous maps restore`,run:()=>Er()},{id:`editStatesButton`,name:N(`States Editor`),link:!0,aliases:`countries kingdoms nations`,run:()=>k.StatesEditor.open()},{id:`overviewBurgsButton`,name:N(`Burgs Overview`),link:!0,aliases:`settlements cities towns villages`,run:()=>k.BurgsOverview.open()},{id:`editCulturesButton`,name:N(`Cultures Editor`),link:!0,aliases:`people`,run:()=>k.CulturesEditor.open()},{id:`editReligions`,name:N(`Religions Editor`),link:!0,aliases:`faith beliefs`,run:()=>k.ReligionsEditor.open()},{id:`editProvincesButton`,name:N(`Provinces Editor`),link:!0,aliases:`territories counties`,run:()=>k.ProvincesEditor.open()},{id:`editHeightmapButton`,name:N(`Edit Heightmap`),link:!0,aliases:`terrain elevation`,run:()=>k.HeightmapEditor.open()},{id:`editBiomesButton`,name:N(`Biomes Editor`),link:!0,aliases:`environment terrain`,run:()=>k.BiomesEditor.open()},{id:`editReliefRules`,name:N(`Relief Rules`),link:!0,aliases:`terrain icons mountains hills trees biome rules`,run:()=>k.ReliefRulesEditor.open()},{id:`editDiplomacyButton`,name:N(`Diplomacy Overview`),link:!0,aliases:`relations allies wars`,run:()=>k.DiplomacyOverview.open()},{id:`overviewFeaturesButton`,name:N(`Geographical Features Overview`),link:!0,aliases:`islands lakes oceans landmasses water bodies continents`,run:()=>k.FeaturesOverview.open()},{id:`overviewRiversButton`,name:N(`Rivers Overview`),link:!0,aliases:`waterways`,run:()=>k.RiversOverview.open()},{id:`overviewRoutesButton`,name:N(`Routes Overview`),link:!0,aliases:`roads paths trails`,run:()=>k.RoutesOverview.open()},{id:`overviewMarkersButton`,name:N(`Markers Overview`),link:!0,aliases:`points of interest`,run:()=>k.MarkersOverview.open()},{id:`overviewLabelsButton`,name:N(`Labels Overview`),link:!0,aliases:`text typography`,run:()=>k.LabelsOverview.open()},{id:`editZonesButton`,name:N(`Zones Editor`),link:!0,aliases:`areas regions`,run:()=>k.ZonesEditor.open()},{id:`overviewMilitaryButton`,name:N(`Military Overview`),link:!0,aliases:`armies regiments`,run:()=>k.MilitaryOverview.open()},{id:`regiments`,name:N(`Regiments Overview`),link:!0,aliases:`military armies`,run:()=>k.RegimentsOverview.open()},{id:`editEmblemButton`,name:N(`Edit Emblem`),link:!0,aliases:`heraldry coat of arms`,run:()=>k.EmblemsEditor.openDefault()},{id:`openChronicleButton`,name:N(`Chronicle`),link:!0,aliases:`history events wars battles alliances relations timeline`,run:()=>k.Chronicle.open()},{id:`editNotesButton`,name:N(`Notes Editor`),link:!0,aliases:`lore descriptions legends`,run:()=>k.NotesEditor.open()},{id:`lore`,name:N(`Setup Lore`),link:!0,aliases:`description history story`,run:()=>k.LoreEditor.open()},{id:`editNamesBaseButton`,name:N(`Namesbases Overview`),link:!0,aliases:`names language`,run:()=>k.NamesbasesOverview.open()},{id:`editUnitsButton`,name:N(`Units Editor`),link:!0,aliases:`scale distance population`,run:()=>k.UnitsEditor.open()},{id:`editCoastlineSettings`,name:N(`Coastline Settings`),link:!0,aliases:`coast islands oceans`,run:()=>k.CoastlineEditor.open()},{id:`editMeasurersButton`,name:N(`Measurers Editor`),link:!0,aliases:`rulers distances`,run:()=>k.MeasurersEditor.open()},{id:`editGoods`,name:N(`Goods Editor`),link:!0,aliases:`resources products economy`,run:()=>k.GoodsEditor.open()},{id:`editDevelopmentButton`,name:N(`Development Editor`),link:!0,aliases:`technology tech level era civilization progress`,run:()=>k.DevelopmentEditor.open()},{id:`eras`,name:N(`Eras`),link:!0,aliases:`development technology rename`,run:()=>k.ErasEditor.open()},{id:`overviewMarketsButton`,name:N(`Markets Overview`),link:!0,aliases:`economy trade`,run:()=>k.MarketsOverview.open()},{id:`productionChains`,name:N(`Production Chains`),link:!0,aliases:`goods recipes economy`,run:()=>k.ProductionChains.open()},{id:`editTradeAnimationButton`,name:N(`Trade Animation Editor`),link:!0,aliases:`economy`,run:()=>k.TradeAnimationEditor.open()},{id:`overviewJourneysButton`,name:N(`Journeys Overview`),link:!0,aliases:`travel quests`,run:()=>k.JourneysOverview.open()},{id:`transports`,name:N(`Transport Types`),link:!0,aliases:`journeys travel speed`,run:()=>k.TransportEditor.open()},{id:`burgGroups`,name:N(`Configure burg groups`),link:!0,aliases:`settlements cities towns villages types`,run:()=>k.BurgGroupEditor.open()},{id:`labelGroups`,name:N(`Configure Label Groups`),link:!0,aliases:`labels text typography fonts`,run:()=>k.LabelGroupsConfigurator.open()},{id:`routeGroups`,name:N(`Edit route groups`),link:!0,aliases:`roads paths trails types`,run:()=>k.RouteGroupsEditor.open()},{id:`riverGroups`,name:N(`Edit river groups`),link:!0,aliases:`rivers streams frozen dry lava types`,run:()=>k.RiverGroupsEditor.open()},{id:`world`,name:N(`World Configurator`),link:!0,aliases:`climate size latitude temperature`,run:()=>k.WorldConfigurator.open()},{id:`overviewCellsButton`,name:N(`Cell Details`),link:!0,aliases:`cell information`,run:()=>k.CellInfo.open()},{id:`overviewChartsButton`,name:N(`Data Charts`),link:!0,aliases:`statistics graphs`,run:()=>k.ChartsOverview.open()},{id:`addBurgTool`,name:N(`Add Burg`),aliases:`add burgs settlement city town village`,run:()=>k.BurgCreator.toggle()},{id:`addLabel`,name:N(`Add Label`),aliases:`text`,run:()=>k.LabelCreator.toggle()},{id:`addMarker`,name:N(`Add Marker`),aliases:`point of interest`,run:()=>k.MarkerCreator.toggle()},{id:`addRiver`,name:N(`Add River`),aliases:`waterway`,run:()=>k.RiverAutoCreator.toggle()},{id:`drawRiver`,name:N(`Draw River`),aliases:`add waterway manually`,run:()=>k.RiverCreator.open()},{id:`addRoute`,name:N(`Add Route`),aliases:`road trail path`,run:()=>k.RouteCreator.open()},{id:`selectHeightmap`,name:N(`Select Heightmap Template`),aliases:`precreated generation options`,run:()=>k.HeightmapSelection.open()},{id:`openSubmapTool`,name:N(`Create Submap`),aliases:`generate region`,run:()=>k.SubmapTool.open()},{id:`openTransformTool`,name:N(`Transform Map`),aliases:`rotate resize`,run:()=>k.TransformTool.open()},{id:`openWrapTool`,name:N(`Wrap Tool`),link:!0,aliases:`reshape cells brush`,run:()=>k.WrapTool.open()},{id:`openMinimapButton`,name:N(`Minimap`),link:!0,aliases:`navigation`,run:()=>k.Minimap.open()},{id:`viewMesh`,name:N(`3D Preview`),link:!0,aliases:`view mode mesh`,run:()=>k.View3d.open(`viewMesh`)},{id:`viewGlobe`,name:N(`Open Globe View`),link:!0,aliases:`view mode planet`,run:()=>k.View3d.open(`viewGlobe`)},{id:`showStatesChart`,name:N(`States bubble chart`),link:!0,aliases:`countries kingdoms area population bubble`,run:()=>k.StatesEditor.showChart()},{id:`showProvincesChart`,name:N(`Provinces chart`),link:!0,aliases:`territories area population treemap`,run:()=>k.ProvincesEditor.showChart()},{id:`showBurgsChart`,name:N(`Burgs bubble chart`),link:!0,aliases:`settlements cities population bubble`,run:()=>k.BurgsOverview.showChart()},{id:`showCulturesHierarchy`,name:N(`Cultures tree`),link:!0,aliases:`people origins tree`,run:()=>k.CulturesEditor.showHierarchy()},{id:`showReligionsHierarchy`,name:N(`Religions tree`),link:!0,aliases:`faith beliefs origins tree`,run:()=>k.ReligionsEditor.showHierarchy()},{id:`regenerateStates`,name:`${N(`Regenerate`)}: ${N(`States`)}`,aliases:`generate countries kingdoms`,run:()=>$(`regenerateStates`,Zc)},{id:`regenerateProvinces`,name:`${N(`Regenerate`)}: ${N(`Provinces`)}`,link:!0,aliases:`generate counties`,run:()=>k.ProvincesRegeneration.open()},{id:`regenerateBurgs`,name:`${N(`Regenerate`)}: ${N(`Burgs`)}`,aliases:`generate settlements cities towns`,run:()=>$(`regenerateBurgs`,Qc)},{id:`regenerateCultures`,name:`${N(`Regenerate`)}: ${N(`Cultures`)}`,aliases:`generate people`,run:()=>$(`regenerateCultures`,nl)},{id:`regenerateReligions`,name:`${N(`Regenerate`)}: ${N(`Religions`)}`,aliases:`generate faith`,run:()=>$(`regenerateReligions`,tl)},{id:`regenerateRivers`,name:`${N(`Regenerate`)}: ${N(`Rivers`)}`,aliases:`generate waterways`,run:()=>$(`regenerateRivers`,Yc)},{id:`regenerateRoutes`,name:`${N(`Regenerate`)}: ${N(`Routes`)}`,aliases:`generate roads`,run:()=>$(`regenerateRoutes`,Jc)},{id:`regenerateStateLabels`,name:`${N(`Regenerate`)}: ${N(`State Labels`)}`,aliases:`generate text placement`,run:()=>$(`regenerateStateLabels`,Kc)},{id:`regenerateReliefIcons`,name:`${N(`Regenerate`)}: ${N(`Relief`)}`,aliases:`generate mountains forests`,run:()=>$(`regenerateReliefIcons`,qc)},{id:`regenerateEmblems`,name:`${N(`Regenerate`)}: ${N(`Emblems`)}`,aliases:`generate heraldry`,run:()=>$(`regenerateEmblems`,el)},{id:`regenerateMarkers`,name:`${N(`Regenerate`)}: ${N(`Markers`)}`,link:!0,aliases:`generate points of interest settings configure multiplier`,run:()=>k.MarkersSettings.open()},{id:`regenerateZones`,name:`${N(`Regenerate`)}: ${N(`Zones`)}`,aliases:`generate regions`,run:e=>$(`regenerateZones`,()=>il(e))},{id:`regenerateMilitary`,name:`${N(`Regenerate`)}: ${N(`Military`)}`,aliases:`generate armies regiments`,run:()=>Gc()},{id:`regeneratePopulation`,name:`${N(`Regenerate`)}: ${N(`Population`)}`,aliases:`generate people`,run:()=>$(`regeneratePopulation`,Xc)},{id:`regenerateEconomy`,name:`${N(`Regenerate`)}: ${N(`Economy`)}`,aliases:`generate goods resources deposits markets production trade`,run:()=>Wc([`production`])},{id:`regenerateIce`,name:`${N(`Regenerate`)}: ${N(`Ice`)}`,aliases:`generate glaciers icebergs`,run:()=>$(`regenerateIce`,rl)},{id:`zoomReset`,name:N(`Reset Zoom`),aliases:`fit view whole map`,run:()=>Ln(1e3)},{id:`zoomIn`,name:N(`Zoom In`),aliases:`view closer`,run:()=>Hn(1.2)},{id:`zoomOut`,name:N(`Zoom Out`),aliases:`view farther`,run:()=>Hn(.8)},{id:`toggleOptions`,name:N(`Toggle Menu`),aliases:`options panel show hide`,run:()=>Cc()},{id:`layersTab`,name:N(`Layers Tab`),link:!0,aliases:`menu panel`,run:()=>wc(`layersTab`)},{id:`styleTab`,name:N(`Style Tab`),link:!0,aliases:`menu panel editor`,run:()=>wc(`styleTab`)},{id:`optionsTab`,name:N(`Options Tab`),link:!0,aliases:`menu panel settings`,run:()=>wc(`optionsTab`)},{id:`toolsTab`,name:N(`Tools Tab`),link:!0,aliases:`menu panel`,run:()=>wc(`toolsTab`)},{id:`aboutTab`,name:N(`About Tab`),link:!0,aliases:`menu panel info credits`,run:()=>wc(`aboutTab`)},{id:`exportSvg`,name:N(`Export as SVG`),aliases:`download vector image`,run:()=>U.ExportMap.exportToSvg()},{id:`exportPng`,name:N(`Export as PNG`),aliases:`download image`,run:()=>U.ExportMap.exportToPng()},{id:`exportJpeg`,name:N(`Export as JPEG`),aliases:`download image`,run:()=>U.ExportMap.exportToJpeg()},{id:`exportTiles`,name:N(`Export as PNG Tiles`),aliases:`download zip`,run:()=>sc()},{id:`exportJsonFull`,name:`${N(`Export to JSON`)}: ${N(`Full`)}`,aliases:`download data`,run:()=>U.ExportJson.exportToJson(`Full`)},{id:`exportJsonMinimal`,name:`${N(`Export to JSON`)}: ${N(`Minimal`)}`,aliases:`download data`,run:()=>U.ExportJson.exportToJson(`Minimal`)},{id:`exportJsonPackCells`,name:`${N(`Export to JSON`)}: ${N(`Pack cells`)}`,aliases:`download data`,run:()=>U.ExportJson.exportToJson(`PackCells`)},{id:`exportJsonGridCells`,name:`${N(`Export to JSON`)}: ${N(`Grid cells`)}`,aliases:`download data`,run:()=>U.ExportJson.exportToJson(`GridCells`)},{id:`exportGeoJsonCells`,name:`${N(`Export to GeoJSON`)}: ${N(`Cells`)}`,aliases:`download gis`,run:()=>U.ExportMap.saveGeoJsonCells()},{id:`exportGeoJsonRoutes`,name:`${N(`Export to GeoJSON`)}: ${N(`Routes`)}`,aliases:`download gis`,run:()=>U.ExportMap.saveGeoJsonRoutes()},{id:`exportGeoJsonRivers`,name:`${N(`Export to GeoJSON`)}: ${N(`Rivers`)}`,aliases:`download gis`,run:()=>U.ExportMap.saveGeoJsonRivers()},{id:`exportGeoJsonMarkers`,name:`${N(`Export to GeoJSON`)}: ${N(`Markers`)}`,aliases:`download gis`,run:()=>U.ExportMap.saveGeoJsonMarkers()},{id:`exportGeoJsonZones`,name:`${N(`Export to GeoJSON`)}: ${N(`Zones`)}`,aliases:`download gis`,run:()=>U.ExportMap.saveGeoJsonZones()},{id:`exportCsvBurgs`,name:`${N(`Export to CSV`)}: ${N(`Burgs`)}`,aliases:`download table settlements cities towns`,run:()=>k.BurgsOverview.exportCsv()},{id:`exportCsvBiomes`,name:`${N(`Export to CSV`)}: ${N(`Biomes`)}`,aliases:`download table environment terrain`,run:()=>k.BiomesEditor.exportCsv()},{id:`exportCsvChronicle`,name:`${N(`Export to CSV`)}: ${N(`Chronicle`)}`,aliases:`download table history events wars battles`,run:()=>k.Chronicle.exportCsv()},{id:`exportCsvRelations`,name:`${N(`Export to CSV`)}: ${N(`Relations`)}`,aliases:`download table diplomacy matrix`,run:()=>k.DiplomacyOverview.exportCsv()},{id:`exportCsvGoods`,name:`${N(`Export to CSV`)}: ${N(`Goods`)}`,aliases:`download table resources economy`,run:()=>k.GoodsEditor.exportCsv()},{id:`exportCsvMarkers`,name:`${N(`Export to CSV`)}: ${N(`Markers`)}`,aliases:`download table points of interest`,run:()=>k.MarkersOverview.exportCsv()},{id:`exportCsvMarkets`,name:`${N(`Export to CSV`)}: ${N(`Markets`)}`,aliases:`download table economy trade`,run:()=>k.MarketsOverview.exportCsv()},{id:`exportCsvMilitary`,name:`${N(`Export to CSV`)}: ${N(`Military`)}`,aliases:`download table armies forces`,run:()=>k.MilitaryOverview.exportCsv()},{id:`exportCsvRegiments`,name:`${N(`Export to CSV`)}: ${N(`Regiments`)}`,aliases:`download table military armies`,run:()=>k.RegimentsOverview.exportCsv()},{id:`exportCsvNotes`,name:`${N(`Export to CSV`)}: ${N(`Notes`)}`,aliases:`download table lore legends descriptions`,run:()=>k.NotesEditor.exportCsv()},{id:`exportCsvZones`,name:`${N(`Export to CSV`)}: ${N(`Zones`)}`,aliases:`download table areas regions`,run:()=>k.ZonesEditor.exportCsv()},{id:`showInfo`,name:N(`Show App Info`),link:!0,aliases:`about version help`,run:()=>Gs()},{id:`getApp`,name:N(`Get Desktop App`),aliases:`install download electron`,run:()=>U.AppOffer.open()},{id:`toggleSaveReminder`,name:N(`Toggle Save Reminder`),aliases:`autosave notification`,run:()=>ua()},{id:`optionsReset`,name:N(`Reset Options`),aliases:`restore defaults clear cache reload`,run:()=>Ht()},{id:`savePresetButton`,name:N(`Save Layers Preset`),aliases:`displayed layers`,run:()=>Fc()},...Object.entries(ur).map(([e,t])=>({id:`preset:${e}`,name:N(`Apply Layers Preset: {{- preset}}`,{preset:t}),aliases:`layers preset show`,run:()=>Pc(e)})),...[...or].map(([e,t])=>({id:`layer:${e}`,name:N(`Toggle {{- layer}}`,{layer:t.label}),aliases:`layer visibility show hide`,layer:e,run:()=>P.toggle(e)}))];function Bc(e){let t=e.trim();return t.includes(`?`)||/^(how|what|why|where|when|which|who|can|could|should|is|are|do|does|did|will|would)\s+\S/i.test(t)}async function Vc(e){await e(),wa(),Ta()}var Hc=(e=``,t=``)=>`<div style="display: flex; flex-direction: column; gap: 0.6em;">
    <div>${N(`Regeneration will remove all the custom changes for the element.`)}</div>
    ${e}
    <div>${N(`Are you sure you want to proceed?`)}</div>
    ${t}
  </div>`;function $(e,t){let n=`regenerateDontAsk-${e}`;if(sessionStorage.getItem(n))return void Vc(t);let r=()=>{R(`regenerateDontAsk`)?.checked&&sessionStorage.setItem(n,`true`)};V.confirm({title:N(`Regenerate element`),message:Hc(``,`<div>
        ${vr(`regenerateDontAsk`,`<i>${N(`Do not ask again`)}</i>`)}
      </div>`),confirm:N(`Proceed`),onConfirm:()=>{r(),Vc(t)}})}var Uc=[`restore`,`deposits`,`markets`,`territories`,`production`];function Wc(e){let t={restore:N(`Restore default goods`),deposits:N(`Regenerate good deposits`),markets:N(`Regenerate markets`),territories:N(`Regenerate market areas`),production:N(`Regenerate production and trade deals`)},n=e=>z(`regeneratePart-${e}`);V.confirm({title:N(`Economy Regeneration`),message:Hc(`<div style="display: flex; flex-direction: column; gap: 0.3em;">${Uc.map(n=>`<div>
      ${vr(`regeneratePart-${n}`,t[n],e.includes(n)?`checked`:``)}
    </div>`).join(``)}</div>`),confirm:N(`Proceed`),onConfirm:()=>Vc(()=>$c(new Set(Uc.filter(e=>n(e).checked))))});for(let[t,r]of[[`restore`,`deposits`],[`markets`,`territories`]]){let i=n(t),a=n(r),o=()=>{a.checked=i.checked||e.includes(r),a.disabled=i.checked};i.addEventListener(`change`,o),o()}}function Gc({units:e,stateId:t}={}){let n=t?pack.states[t]:void 0,r=n?[n.i]:void 0,i=e=>()=>Vc(()=>{e(),R(`regimentEditor`)&&V.close(`regimentEditor`),P.draw(`military`)}),a=[{label:N(`Update`),tip:N(`Update troop numbers in existing regiments. New regiments form only where a state has none nearby`),onClick:i(()=>bn.raiseUnits(e??options.map.military.units.map(({name:e})=>e),r))},{label:N(`Regenerate`),tip:N(`Regenerate regiments from scratch. Manual changes to them will be lost`),onClick:i(()=>bn.regenerate(r))},e?{label:N(`Keep`),tip:N(`Change nothing now. The new settings apply at the next recalculation`)}:{label:N(`Cancel`),tip:``}],o=e?N(`Units are saved. Troops of changed units are not updated yet: {{units}}`,{units:e.join(`, `)}):n?N(`Recalculate military forces of {{state}}?`,{state:M(n.name)}):N(`Are you sure you want to recalculate military forces for all states?`);V.message({title:N(`Recalculate military`),message:[o,...a.filter(({tip:e})=>e).map(({label:e,tip:t})=>`<b>${e}</b>: ${t}`)].join(`<br><br>`),width:`32em`,buttons:a})}function Kc(){for(let e of pack.states)e.i&&!e.removed&&e.label&&delete e.label;P.draw(`labels`)}function qc(){i.generate(),P.draw(`relief`)}function Jc(){b.regenerate(),P.draw(`routes`,`goods`,`trade`)}function Yc(){a.regenerate(),Fe.syncPorts(),b.sync(),P.draw(`rivers`,`burgIcons`)}function Xc(){v.regenerate(),o.collectStatistics(),P.draw(`population`,`goods`)}function Zc(){let{warning:e,error:t}=o.regenerate();if(t)return void H(t,!1,`error`);e&&H(e,!1,`warn`),Qt.regenerate(),bn.regenerate(),rt(),P.draw(`states`,`borders`,`provinces`,`labels`,`burgIcons`,`military`,`markets`,`goods`,`trade`,`emblems`)}function Qc(){Fe.regenerate(),o.collectStatistics(),me.regenerate(),Qt.regenerate(),P.draw(`burgIcons`,`labels`,`routes`,`population`,`markets`,`goods`,`trade`,`emblems`)}function $c(e){let t=e.has(`restore`);if(t){let e=options.map.goods.map(e=>e.i);T.restoreDefaults(),C.save(),o.pruneTariffs({goods:e.filter(e=>!T.get(e))}),T.generate()}else e.has(`deposits`)&&T.regenerate();let n=e.has(`markets`);n?me.regenerate():e.has(`territories`)&&me.expand(),e.has(`production`)?Qt.regenerate():(t||n)&&Qt.clear(),P.draw(`markets`,`goods`,`trade`)}function el(){Me.regenerate(),P.draw(`emblems`)}function tl(){Jr.regenerate(),P.draw(`religions`,`goods`)}async function nl(){ce.regenerate(),await l.loadUsed(),ce.defineNames(),P.draw(`cultures`,`goods`)}function rl(){gn.regenerate(),P.draw(`ice`)}function il(e){function t(e){Rr.regenerate(e),Ta(),P.draw(`zones`,`goods`)}!e||!ft(e)?t(ae(1,.5,.6,5,2)):V.prompt(N(`Please provide zones number multiplier`),{default:1,step:.01,min:0,max:100},e=>t(e))}var al=`
  <div class="separator">${N(`Edit`)}</div>
  <div class="grid">
    <button id="editBiomesButton" data-tip="${N(`Biomes Editor`)}" data-shortcut="Shift + B">
      ${N(`Biomes`)}
    </button>
    <button id="overviewBurgsButton" data-tip="${N(`Burgs Overview`)}" data-shortcut="Shift + T">
      ${N(`Burgs`)}
    </button>
    <button
      id="editCoastlineSettings"
      data-tip="${N(`Coastline Settings`)}"
    >
      ${N(`Coastlines`)}
    </button>
    <button id="openChronicleButton" data-tip="${N(`Chronicle: events history`)}">
      ${N(`Chronicle`)}
    </button>
    <button id="editCulturesButton" data-tip="${N(`Cultures Editor`)}" data-shortcut="Shift + C">
      ${N(`Cultures`)}
    </button>
    <button id="editDevelopmentButton" data-tip="${N(`Development Editor`)}" data-shortcut="Shift + X">
      ${N(`Development`)}
    </button>
    <button
      id="editDiplomacyButton"
      data-tip="${N(`Diplomacy Overview`)}"
      data-shortcut="Shift + D"
    >
      ${N(`Diplomacy`)}
    </button>
    <button id="editEmblemButton" data-tip="${N(`Edit Emblem`)}" data-shortcut="Shift + Y">
      ${N(`Emblems`)}
    </button>
    <button id="overviewFeaturesButton" data-tip="${N(`Geographical Features Overview`)}" data-shortcut="Shift + F">
      ${N(`Features`)}
    </button>
    <button id="editGoods" data-tip="${N(`Goods Editor`)}" data-shortcut="Shift + G">${N(`Goods`)}</button>
    <button
      id="editHeightmapButton"
      data-tip="${N(`Click to open Heightmap customization menu`)}"
      data-shortcut="Shift + H"
    >
      ${N(`Heightmap`)}
    </button>
    <button id="overviewMarkersButton" data-tip="${N(`Markers Overview`)}" data-shortcut="Shift + K">
      ${N(`Markers`)}
    </button>
    <button id="overviewMarketsButton" data-tip="${N(`Markets Overview`)}">
      ${N(`Markets`)}
    </button>
    <button id="editMeasurersButton" data-tip="${N(`Measurers Editor`)}" data-shortcut="Shift + =">
      ${N(`Measurers`)}
    </button>
    <button id="overviewLabelsButton" data-tip="${N(`Labels Overview`)}" data-shortcut="Shift + L">
      ${N(`Labels`)}
    </button>
    <button
      id="overviewMilitaryButton"
      data-tip="${N(`Military Overview`)}"
      data-shortcut="Shift + M"
    >
      ${N(`Military`)}
    </button>
    <button id="editNamesBaseButton" data-tip="${N(`Namesbases Overview`)}" data-shortcut="Shift + N">
      ${N(`Namesbase`)}
    </button>
    <button id="editNotesButton" data-tip="${N(`Notes Editor`)}" data-shortcut="Shift + O">${N(`Notes`)}</button>
    <button id="editProvincesButton" data-tip="${N(`Provinces Editor`)}" data-shortcut="Shift + P">
      ${N(`Provinces`)}
    </button>
    <button id="editReligions" data-tip="${N(`Religions Editor`)}" data-shortcut="Shift + R">
      ${N(`Religions`)}
    </button>
    <button id="overviewRiversButton" data-tip="${N(`Rivers Overview`)}" data-shortcut="Shift + V">
      ${N(`Rivers`)}
    </button>
    <button id="overviewRoutesButton" data-tip="${N(`Routes Overview`)}" data-shortcut="Shift + U">
      ${N(`Routes`)}
    </button>
    <button id="overviewJourneysButton" data-tip="${N(`Journeys Overview`)}" data-shortcut="Shift + J">
      ${N(`Journeys`)}
    </button>
    <button id="editStatesButton" data-tip="${N(`States Editor`)}" data-shortcut="Shift + S">
      ${N(`States`)}
    </button>
    <button id="editTradeAnimationButton" data-tip="${N(`Trade Animation Editor`)}">
      ${N(`Trade`)}
    </button>
    <button id="editUnitsButton" data-tip="${N(`Units Editor`)}" data-shortcut="Shift + Q">${N(`Units`)}</button>
    <button id="editZonesButton" data-tip="${N(`Zones Editor`)}" data-shortcut="Shift + Z">${N(`Zones`)}</button>
  </div>
  <div class="separator">${N(`Regenerate`)}</div>
  <div id="regenerateFeature" class="grid">
    <button
      id="regenerateBurgs"
      data-tip="${j(N(`Click to regenerate all unlocked burgs and routes, then markets and production`),N(`States will remain as they are`),N(`Note: burgs are only generated in populated areas with culture assigned`))}"
    >
      ${N(`Burgs`)}
    </button>
    <button id="regenerateCultures" data-tip="${N(`Click to regenerate non-locked cultures`)}">${N(`Cultures`)}</button>
    <button
      id="regenerateEconomy"
      data-tip="${N(`Open regeneration dialog`)}"
    >
      ${N(`Economy`)}
    </button>
    <button id="regenerateEmblems" data-tip="${N(`Click to regenerate all emblems`)}">${N(`Emblems`)}</button>
    <button id="regenerateIce" data-tip="${N(`Click to regenerate icebergs and glaciers`)}">${N(`Ice`)}</button>
    <button
      id="regenerateStateLabels"
      data-tip="${N(`Click to update state labels placement based on current borders`)}"
    >
      ${N(`State Labels`)}
    </button>
    <button id="regenerateMarkers" data-tip="${N(`Click to configure markers generation and regenerate unlocked markers`)}">
      ${N(`Markers`)}
    </button>
    <button
      id="regenerateMilitary"
      data-tip="${N(`Recalculate military forces based on current options`)}"
    >
      ${N(`Military`)}
    </button>
    <button id="regeneratePopulation" data-tip="${N(`Click to recalculate rural and urban population`)}">
      ${N(`Population`)}
    </button>
    <button
      id="regenerateProvinces"
      data-tip="${j(N(`Click to select states and regenerate their non-locked provinces`),N(`States will remain as they are`))}"
    >
      ${N(`Provinces`)}
    </button>
    <button
      id="regenerateReliefIcons"
      data-tip="${N(`Click to regenerate all relief icons based on current cell biome and elevation`)}"
    >
      ${N(`Relief`)}
    </button>
    <button id="regenerateReligions" data-tip="${N(`Click to regenerate non-locked religions`)}">${N(`Religions`)}</button>
    <button id="regenerateRivers" data-tip="${N(`Click to regenerate all rivers (restore default state)`)}">
      ${N(`Rivers`)}
    </button>
    <button id="regenerateRoutes" data-tip="${N(`Click to regenerate all unlocked routes`)}">${N(`Routes`)}</button>
    <button
      id="regenerateStates"
      data-tip="${N(`Click to regenerate non-locked states. Emblems, military forces and production will be regenerated as well, burgs will remain as they are, but capitals will be different`)}"
    >
      ${N(`States`)}
    </button>
    <button
      id="regenerateZones"
      data-tip="${N(`Click to regenerate zones. Hold Ctrl and click to set zones number multiplier`)}"
    >
      ${N(`Zones`)}
    </button>
  </div>
  <div class="separator">${N(`Add`)}</div>
  <div id="addFeature" class="grid">
    <button
      id="addBurgTool"
      data-tip="${j(N(`Click on map to place a burg`),N(`Hold Shift to add multiple`))}"
      data-shortcut="Shift + 1"
    >
      ${N(`Burg`)}
    </button>
    <button
      id="addLabel"
      data-tip="${j(N(`Click on map to place label`),N(`Hold Shift to add multiple`))}"
      data-shortcut="Shift + 2"
    >
      ${N(`Label`)}
    </button>
    <button
      id="addMarker"
      data-tip="${j(N(`Click on map to place a marker`),N(`Hold Shift to add multiple`))}"
      data-shortcut="Shift + 3"
    >
      ${N(`Marker`)}
    </button>
    <input type="hidden" id="addedMarkerType" name="addedMarkerType" value="" />
    <button
      id="addRiver"
      data-tip="${j(N(`Click on map to place a river`),N(`Hold Shift to add multiple`))}"
      data-shortcut="Shift + 4"
    >
      ${N(`River`)}
    </button>
    <button id="addRoute" data-tip="${N(`Open route creation dialog`)}" data-shortcut="Shift + 5">${N(`Route`)}</button>
  </div>
  <div class="separator">${N(`Show`)}</div>
  <div class="grid">
    <button id="overviewCellsButton" data-tip="${N(`Cell Details`)}" data-shortcut="Shift + E">
      ${N(`Cells`)}
    </button>
    <button
      id="overviewChartsButton"
      data-tip="${N(`Data Charts`)}"
      data-shortcut="Shift + A"
    >
      ${N(`Charts`)}
    </button>
    <button id="openMinimapButton" data-tip="${N(`Click to open minimap overview. Click minimap to center view`)}">
      ${N(`Minimap`)}
    </button>
  </div>
  <div class="separator">${N(`Create`)}</div>
  <div class="grid">
    <button id="openSubmapTool" data-tip="${N(`Click to generate a submap from the current viewport`)}">${N(`Submap`)}</button>
    <button id="openTransformTool" data-tip="${N(`Click to transform the map`)}">${N(`Transform`)}</button>
    <button id="openWrapTool" data-tip="${N(`Adjust cell shapes with a brush`)}">${N(`Wrap`)}</button>
  </div>
`;z(`toolsContent`).innerHTML=al,z(`toolsContent`).addEventListener(`click`,e=>{if(options.app.mode)return H(N(`Exit customization mode first`),!1,`error`);if(!(e instanceof MouseEvent)||!(e.target instanceof HTMLElement)||e.target.tagName!==`BUTTON`)return;let t=zc.find(t=>t.id===e.target.id);t&&t.run(e)});var ol=`ken burgan
Sera's Nafitlaan
Richard Rogers
Hylobate
Colin deSousa
Aurelia De La Silla
Maciej Kontny
Ricky L Cain
Iggyflare
Garrett Renner
Michael Harris
Joshua Maly
Nigel Guest
Theo Hodges
BERTHEAS Frédéric
lilMoni
Δημήτρης Μάρκογιαννακης
Lee S.
Chris Dibbs
jarrad tait
Jacen Solo
Hannes Rotestam
Preston Hicks
Лонгин
Will Fink
ControlFreq
IllAngel
John Giardina
Thiago Prado
Zhang Dijon
NoBurny
thibault tersinet
scarletsky 
Nich Smith
Omegus
Karl Abrahamsson
Sara Fernandes
peetey897
Cooper Janse
G F
Glen Aultman-Bettridge
Nathan Rogers
Benjamin Mock
CadmiumMan 
Kirk Edwards
Leigh G
Thom Colyer
Frederik
C pstj
Zachary Pecora
Trevor D'Arcey
Ryan Gauvin
Shawn Moore
Jim Channon
Kyarou
Actual_Dio
Jim B Johnson
Robert Rinne
Zion 
Kenji Yamada
DerWolf 
RLKZ1022
Neyimadd
Aaron Blair
Mira Cyr
Bird Law Expert
S A Rudy
Sam Spoerle
angel carrillo
Alden Z
Holly Loveless
Sea Wolf
Atenfox 
Cyberate
E. Jason Davis
Caro Lyns
David Kaul
Charlotte Wiland
Kyle Barrett
Ian Grau-Fay
cameron cannon
RedSpaz
John Wick
Randy Ross
Rita
Ele
Johnathan Xavier Hutchinson
Andrew Stein
Ghettov Milan
Malke
TameMoon
Daniel Cooper
Markus Peham
The Next Level
Alexander Whittaker
Sidr Dim
William Markus
Jordan
Pleaseworkforonce 
Damon Gallaty
Trentin Bergeron
Emarandzeb
Laulajatar
Dale McBane
Chris Kohut
Preston Mitchell
Andrew Kircher
Frank Fewkes
Moist mongol
Joshua Xiong
Jan Bundesmann
www15o
Game Master Pro
jason baldrick
Exp1nt
w 
Shubham Jakhotiya
Braxton Istace
LesterThePossum
Rurikid
ojacid .
james 
A Patreon of the Ahts
BigE0021
Angelique Badger
Jonathan Williams
AntiBlock 
Redsauz
Florian Kelber
John Patrick Callahan Jr
Alexandra Vesey
Bas Kroot
Dzmitry Malyshau
PedanticSteve
Josh Wren
BLRageQuit
Dario Spadavecchia
Neutrix 
Markell
Rocky
Robert Landry
Skylar Mangum-Turner
Nick Mowry
Anjen Pai
Hope You're Well
Alexandre Boivin
Racussa
Mike Conley
Karen Blythe
Mark Sprietsma
Xavier privé
Tommy Mayfield
Václav Švec
Binks
Mackenzie 
Linn Browning
Writer's Consultant Page by George J.Lekkas
Andrew Hines
Wexxler 
Jason Matthew Wuerfel
Milo Cohen
Alan Buehne
Dominick Ormsby
Espen Sæverud
Rasmus Legêne
rbbalderama
Nobody679
Prince of Morgoth
Jaryd Armstrong
Gary Smith
ThyHolyDevil
良义 金
Andrew Pirkola
Dig
Chris Gray
Tyshaun Wise
Phoenix
Ethan Cook
Jordan Bellah
Petro Lombaard
Kass Frisson
Lazer Elf
Gavin Madrigal
Rox
PinkEvil
Martin Lorber
Emanuel Pietri
Alex Beard
Jeffrey Henning
Eric Alexander Cartaya
Dust Bunny
GameNight 
Beingus
Crys Cain
Lon Varnadore
Thomas Mortensen Hansen
Drinarius
Ed Wright
Adrian Wright
Zklaus 
Chris Bloom
PlayByMail.Net
Maxim Lowe
Aquelion
Tiber
Daydream1013
Page One Project
Clonetone
Egoensis 
Brad Wardell
Heaven N Lee
BarnabyJones
Paul Ingram
Lance Saba
Chad Riley
Austin
Rowland Kingman
Decimus Vitalis
Grayson McClead
Battleturtle1
Kristin Chernoff
Justin Mcclain
Patrick Jones
Esther Busch
Chance Mena
JimmyTheBob
Antiroo 
Dalton Clark
Guilherme Aguiar
Simon Drapeau
Akirsop
Radovan Zapletal
Vanessa Anjos
Rikard Wolff
Justa Badge
teco 47
Jake
Miguel Alejandro
Blargh Blarghmoomoo
Jakob Siegel
Grant A. Murray
Jarno Hallikainen
Jan Ka
Joshua Vaught
MaxOliver 
WarWizardGames
Evan-DiLeo 
Eric Moore
Kyle S
Alex Debus
Uniquenameosaurus 
Dean Dunakin
Jack 
Bryan Brake
McNeil Atticus Inksmudge
Char 
Tom Van Orden jr
Kendall Patterson
Akylos 
Barna Csíkos
Nicholas Grabstas
OldFarkas
Riley Seaman
Daniel Gill
Kyle Robertson
Natasha Taylor
Pierrick Bertrand
Jared.K
Dylan Devenny
logic_error
SashaTK
Steve Johnson
MontyBoosh 
Achillain 
Jaden 
Vito Martono
Thirty-OneR 
Eric Foley
ThatGuyGW 
Dee Chiu
James H. Anthony
Kevin Cossutta
MadNomadMedia
Darinius Dragonclaw Studios
Tsahyla (Triston Lightyear)
Christopher Whitney
María Martín López
Annie Rishor
Aram Sabatés
Jeppe Skov Jensen
Martin Seeger
Oneiris (Oni)
EternalDeiwos
Richard Keating
StroboWolf 
Rick Falkvinge
Zewen Senpai
Adam Butler
Kassidy 
Sadie Blackthorne
ErrorForever 
Seth Fusion
Gus 
Paul 
Lucid 
Allen Varney
Hannah May
Sankroh
Eliot Miller
Detocroix 
Meg Ziegler
rob bee
Anoplexian 
Marten F
Erin D. Smale
Johnpaul Morrow
Roekai 
Drunken_Legends 
Jesse Holmes
Maxwell Hill
Jan Dvořák
SirTobit 
G0atfather
Allen S. Rout
Pippa Mitchell
Austin Miller
Caner Oleas Pekgönenç
Alison Bull Bear
Bradley Edwards
Tertiary 
Daniel
Joshua E Goodwin
Shaun Alexander
Ryan Lege
Myrrhlin
Jesper Cockx
Noirbard 
Dice
Brian Drennen
Giant Monster Games
Reya C.
Krk
Endwords 
Jacob Harrington
RK
Michael Greiner
Steven Bennett
Brice Moss
Whakomatic x
Stephen Herron
kosmobius
ZizRenanim
Barished 
Maur Razimtheth
Aaron bateson
Diklyquill
Shawn Taylor
Brady R Rathbun
FlippantFeline 
Shadow
J 
Tamashi Toh
Huw Williams
Graves
ShadeByTheSea
The Dungeon Masters
Valerie Elise
Empi3
William Pucs
Michael Carmody
Marco Veldman
naikibens220
Jordon Phillips
_gfx_ 
F. Casanova
Jared McDaris
BlastWind 
Taldonix
Connor McMartin
Nexoness 
Guy 
Maggie 
AdvancedAzrielAngel
Alfred García
Norbert Žigmund
Jennifer
Titanium Tomes
John Ackley
Invad3r233
Jonathan Killstring
Jessica Thomas
Nikita Kondratjuks
Steve Hyatt
PoliticsBuff 
Ian arless
Karnat 
Hilton Williams
Kevin 
Katharina Haase
Hisham Bedri
Bird
JOSHUA QUALTIERI
Preston Brooks
Troy Schuler
DerGeisterbär 
L. V. Werneck
Marcus Hellyrr
yami
Daniel Eric Crosby
Augusto Chiarle
Doug Churchman
David Roza
Alexander Thomas
Ashley Wilson-Savoury
Nathan L Myers
Theresa Walsh
JP Roberts III
William Henry
OldbeanOldboy
Javasharp
Diagonath 
Gun Metal Games
Scott Marner
Alloyed Clavicle
Valerii Matskevych
Spencer Sherman
Nolan Moore
James Schellenger
Pat 
Dino Princip
Shawn Spencer
Timothée CALLET
KC138
Nylian 
Kate 
Markus Finster
CanadianGold 
AstralJacks 
Keith Marshall
Scott Davis
Joseph Miranda
Shaptarshi Joarder
Branndon
EP
Johan Fröberg
Sasquatch 
Chase Mayers
Sizz_TV 
Ryan Westcott
Nathan Mitchell
Curt Flood
Mikey 
E.M. White
Billy 
Vlad Tomash
Xariun
Luke Nelson
W Maxwell Cassity-Guilliom
Marty H
Aaron Meyer
Max Amillios
chris 
cyninge 
Omegavoid 
Fritjof Olsson
Crazypedia 
Duncan Thomson
William Merriott
Gold Tamarin
Lhoris 
Jonathan
Jon
Massimo Vella
Feuver 
aymeric 
Eric Schumann
Rei 
Fondue 
Paavi1
Wil Sisney
David Patterson
L
Justin Scheffers
Commieboo
Garrison Wood
Emsiron
Frosty
John Joseph Adams
The_Lone_Wanderer
Andrew Stein
Groonfish
soup
Bruno Haack Vilar
Ian Burke
Tentacle Shogun
Andrew Chandler
Fritz Wulfram
Doom Chupacabra
Zakharov
Dylan Fox
Alfred Piccioni
Avery Vreeland
Kennedy
Zack Wolf
Matjam
Jeff Johnston
Hunter Hawthorne
Sunsette 
Travis Love
Dakian Delomast
Kyle
Davis Walker
Naomi
Clément D
Jake Herr
ReV0LT
Jack Dawson
Queso y Libertad
RadioJay21H
NEO
Crecs
A AASD
Mikhail Ushakov
NoFun
AmbiguousCake
Madeline Naiman
2FingerzDown
Josiah Lulf
Vector Tragedy
yann
Blarghle Hargle
Jelke Boonstra
afistupmabum
Rob Frantz
Driver
Tr4v3l3r
Cooper Cantrell
Maximilien Bouillot
J.E. Ellis
Igor
John Todd
burning.rosary
Shane Roppel
Hank Agrippa
Noah Morris
Phil Karecki
Matthew Jarocki
Lucius Licinius Lucullus
Andrew Haney
Noah Morris
Phil Karecki
Matthew Jarocki
Lucius Licinius Lucullus
Andrew Haney
Jesse Luke
Lord_Luce
Neko no Maigo
Hossyboy 
Yasui Masatake
Jesse Roy
Remain
Douglas Rector
J Clark
Raine Logan
Matty Ice
DieMuetze
Dan Popoli
Marwyn
Kederalia
Whyse Wytch
Elliyevee
James Miller
Pirate Fish
David Leitner
Vyritecht
emre
Don't mail me
Isaac Wooten
MisterPete
Johanna Martin
Marmalade_MacGuffin
James Benware
FortunesFaded
breadsticks
Murderbits
Ben Jones
Marco Faltracco
L
silentArtifact
Keith Potter
Morgan Gilbert
Alengork Gamer
Don Johnson
Mish
effervescent
Trevor Sansom
Eric Christian Berg
Jamin
Aurelia De La Sella
morgan
Barry Gill
Wolf
Titan_650
Sebastian Tampu
dr_not_sam
Mie96
Riley
Amber Davis
tomtom1969vlbg
Eric Knight
Adeline Lefizelier
Jerry Palmer
Colin Lewis
ｌうｃｙ
Peyton
Silvershade
jim8333
Kevin
Jeffrey Brown
Tyler Riggs
Justin Warrington
Sovrynth Systems
Coffee
Justin
Paul Facknitz
William Fichou
Morphine
ussis6nad
Ælyndor
Patrick McEntee
y John
Sean O'Daniels
ShadowMole
FlightlessDutchman
Gawain Yeo
Tom Hollingworth
Scott Gunn
Gabe Hurd
Benjamin Sardinsky
Task_Failer
Gawain Yeo
Tom Hollingworth
Scott Gunn
Gabe Hurd
Benjamin Sardinsky
Task_Failer
Sable Crow
HaginZuria
Conor Pewterbaugh
Warren
f
YeOldeRaven`,sl=`https://github.com/Azgaar/Fantasy-Map-Generator`,cl=`${sl}/wiki`,ll=`
  <div class="aboutActions">
    <button
      id="startTourButton"
      data-tip="${N(`Take an interactive tour of the map generator`)}"
      style="flex: 1; border: 1px solid var(--header);"
    >
      ${N(`Interactive Tour`)}
    </button>
    <button
      id="getAppButton"
      data-tip="${N(`Install the Generator on your computer`)}"
      style="flex: 1; border: 1px solid var(--header);"
    >
      ${N(`Desktop App`)}
    </button>
  </div>
  <p>
    ${j(N(`{{- generator}} is an {{- openSource}} tool by Azgaar and Team.`,{generator:F(sl,N(`Fantasy Map Generator`)),openSource:F(`${sl}/blob/master/LICENSE`,N(`open source`))}),N(`You may use maps as they are, edit them or even create a new map from scratch.`),N(`Check out the {{- quickStart}}, {{- qaa}}, {{- video}} and {{- hotkeys}} for guidance.`,{quickStart:F(`${cl}/Quick-Start-Tutorial`,N(`Quick start tutorial`)),qaa:F(`${cl}/Q&A`,N(`Q&A page`)),video:F(`https://youtube.com/playlist?list=PLtgiuDC8iVR2gIG8zMTRn7T_L0arl9h1C`,N(`Video tutorial`)),hotkeys:F(`${cl}/Hotkeys`,N(`hotkeys`))}))}
  </p>
  <p>
    ${j(N(`Join our {{- discord}} and {{- reddit}} to ask questions, get help and share maps.`,{discord:F(`https://discordapp.com/invite/X7E84HU`,N(`Discord server`)),reddit:F(`https://www.reddit.com/r/FantasyMapGenerator/`,N(`Reddit community`))}),N(`The created maps can be used for free, even for commercial purposes.`))}
  </p>
  <p>
    ${j(N(`The project is under active development.`),N(`Creator and main maintainer: Azgaar.`),N(`To track the development progress see the {{- devboard}}.`,{devboard:F(`https://trello.com/b/7x832DG4/fantasy-map-generator`,N(`devboard`))}),N(`For older versions see the {{- changelog}}.`,{changelog:F(`${cl}/Changelog`,N(`changelog`))}),N(`Please report bugs {{- here}}.`,{here:F(`${sl}/issues`,N(`here`))}),N(`You can also contact me directly via {{- email}}.`,{email:`<a href="mailto:azgaar.fmg@yandex.by" target="_blank">${N(`email`)}</a>`}))}
  </p>
  <div
    style="
      background-color: #e85b46;
      padding: 0.4em;
      width: max-content;
      margin: 0.6em auto 0 auto;
      border: 1px solid #943838;
    "
  >
    <a
      href="https://www.patreon.com/azgaar"
      target="_blank"
      style="color: white; text-decoration: none; font-family: sans-serif"
    >
      <div>
        <div style="width: 0.8em; display: inline-block; padding: 0 0.2em; fill: white">
          <svg viewBox="0 0 569 546">
            <circle cx="362.589996" cy="204.589996" data-fill="1" id="Oval" r="204.589996" />
            <rect data-fill="2" height="545.799988" id="Rectangle" width="100" x="0" y="0" />
          </svg>
        </div>
        ${N(`SUPPORT ON PATREON`)}
      </div>
    </a>
  </div>
  <p>
    ${N(`Thanks for all supporters on {{- patreon}}!`,{patreon:`<a id="supportersLink" data-tip="${N(`Click to see list of supporters`)}">Patreon</a>`})}
  </p>
  <div style="display: flex; justify-content: center; padding: 0.4em; font-family: cursive">
    <a href="https://u24.gov.ua/" style="width: 80%" data-tip="${N(`Support Ukraine`)}" target="_blank">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 200">
        <rect width="100%" height="100%" fill="#005bbb"></rect>
        <rect y="50%" width="100%" height="50%" fill="#ffd500"></rect>
        <text x="50%" text-anchor="middle" font-size="5em" y="32%" fill="#f5f5f5">${N(`Support Ukraine`)}</text>
        <text x="50%" text-anchor="middle" font-size="4em" y="78%" fill="#005bdd">u24.gov.ua</text>
      </svg>
    </a>
  </div>
  <div style="text-align: left">
    <p>${N(`Check out our other projects`)}:</p>
    <div>• <a href="https://armoria.azgaarsfmg.com/" target="_blank">Armoria</a>: ${N(`a tool for creating coats of arms`)}</div>
    <div>• <a href="https://deorum.vercel.app" target="_blank">Deorum</a>: ${N(`gallery of fantasy characters`)}</div>
  </div>
  <ul class="share-buttons">
    <li>
      <a
        href="https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fazgaar.github.io%2FFantasy-Map-Generator%2F&quote="
        data-tip="${N(`Share on Facebook`)}"
        target="_blank"
        ><img alt="${N(`Share on Facebook`)}" src="images/Facebook.png" loading="lazy"
      /></a>
    </li>
    <li>
      <a
        href="https://twitter.com/intent/tweet?source=https%3A%2F%2Fazgaar.github.io%2FFantasy-Map-Generator&text=%23FantasyMapGenerator%0A%0Ahttps%3A//azgaar.github.io/Fantasy-Map-Generator"
        target="_blank"
        data-tip="${N(`Tweet`)}"
        ><img alt="${N(`Tweet`)}" src="images/Twitter.png" loading="lazy"
      /></a>
    </li>
    <li>
      <a
        href="http://pinterest.com/pin/create/button/?url=https%3A%2F%2Fazgaar.github.io%2FFantasy-Map-Generator"
        target="_blank"
        data-tip="${N(`Pin it`)}"
        ><img alt="${N(`Pin it`)}" src="images/Pinterest.png" loading="lazy"
      /></a>
    </li>
    <li>
      <a
        href="http://www.reddit.com/submit?url=https%3A%2F%2Fazgaar.github.io%2FFantasy-Map-Generator"
        target="_blank"
        data-tip="${N(`Submit to Reddit`)}"
        ><img alt="${N(`Submit to Reddit`)}" src="images/Reddit.png" loading="lazy"
      /></a>
    </li>
    <li>
      <a href="https://discord.gg/X7E84HU" target="_blank" data-tip="${N(`Join Discord server`)}"
        ><img alt="${N(`Join Discord server`)}" src="images/Discord.png" loading="lazy"
      /></a>
    </li>
  </ul>
`;z(`aboutContent`).innerHTML=ll;function ul(){let e=window.innerWidth<800?2:5,t=ol.split(`
`).sort();V.message({title:N(`Patreon supporters`),width:`min-width`,message:`<ul style="column-count: ${e}; column-gap: 2em">${t.map(e=>`<li>${e}</li>`).join(``)}</ul>`})}z(`startTourButton`).addEventListener(`click`,()=>U.UiTour.start()),z(`getAppButton`).addEventListener(`click`,()=>U.AppOffer.open()),z(`supportersLink`).addEventListener(`click`,ul),document.addEventListener(`keydown`,dl),document.addEventListener(`keyup`,fl);function dl(e){if(!_l())return;let{code:t,ctrlKey:n,metaKey:r,altKey:i,shiftKey:a}=e;(n||r)&&t===`KeyS`?(e.preventDefault(),e.repeat||U.Save.toMachine(a)):(i&&!n&&!a&&e.preventDefault(),n&&[`KeyS`,`KeyC`].includes(t)&&e.preventDefault(),[`F1`,`F2`,`F6`,`F9`,`Tab`].includes(t)&&e.preventDefault(),hl(e)&&e.preventDefault())}function fl(e){if(!_l()||(e.stopPropagation(),options.map.viewOnly&&!ml(e)))return;let{code:t,key:n,ctrlKey:r,metaKey:i,shiftKey:a,altKey:o}=e,s=r||i||n===`Control`;if(s&&t===`KeyS`)return;let c=(a||n===`Shift`)&&!o,l=o&&(a||n===`Shift`)&&!s,u=dr(t),d=vl();if(hl(e))R(`battleRun`)?.click();else if(t===`Space`)gl(e);else if(t===`F1`)U.ReleaseNotes.open();else if(t===`F2`)lo();else if(t===`F6`)U.Save.toStorage();else if(t===`F9`)U.Load.quickLoad();else if(t===`Tab`)Cc(e);else if(t===`Escape`)V.closeAll(void 0,{byEscape:!0}),Sc();else if(t===`Delete`)xl();else if(t===`KeyO`&&R(`canvas3d`))k.View3d.toggleOptions();else if(s&&t===`KeyQ`)ua();else if(s&&t===`KeyC`)U.Save.toDropbox();else if(s&&t===`KeyZ`)R(`undo`)?.click();else if(s&&t===`KeyY`)R(`redo`)?.click();else if((c||l)&&t===`KeyH`)k.HeightmapEditor.open();else if((c||l)&&t===`KeyB`)k.BiomesEditor.open();else if((c||l)&&t===`KeyS`)k.StatesEditor.open();else if((c||l)&&t===`KeyP`)k.ProvincesEditor.open();else if((c||l)&&t===`KeyD`)k.DiplomacyOverview.open();else if((c||l)&&t===`KeyL`)k.LabelsOverview.open();else if((c||l)&&t===`KeyC`)k.CulturesEditor.open();else if((c||l)&&t===`KeyN`)k.NamesbasesOverview.open();else if((c||l)&&t===`KeyZ`)k.ZonesEditor.open();else if((c||l)&&t===`KeyR`)k.ReligionsEditor.open();else if((c||l)&&t===`KeyY`)k.EmblemsEditor.openDefault();else if((c||l)&&t===`KeyQ`)k.UnitsEditor.open();else if((c||l)&&t===`KeyO`)k.NotesEditor.open();else if((c||l)&&t===`KeyA`)k.ChartsOverview.open();else if((c||l)&&t===`KeyT`)k.BurgsOverview.open();else if((c||l)&&t===`KeyU`)k.RoutesOverview.open();else if((c||l)&&t===`KeyF`)k.FeaturesOverview.open();else if((c||l)&&t===`KeyV`)k.RiversOverview.open();else if((c||l)&&t===`KeyM`)k.MilitaryOverview.open();else if((c||l)&&t===`KeyK`)k.MarkersOverview.open();else if((c||l)&&t===`KeyE`)k.CellInfo.open();else if((c||l)&&t===`KeyG`)k.GoodsEditor.open();else if((c||l)&&t===`KeyJ`)k.JourneysOverview.open();else if((c||l)&&t===`KeyW`)k.WrapTool.open();else if((c||l)&&t===`KeyX`)k.DevelopmentEditor.open();else if((c||l)&&t===`Equal`&&!d)k.MeasurersEditor.open();else if(n===`!`)k.BurgCreator.toggle();else if(n===`@`)k.LabelCreator.toggle();else if(n===`#`)k.MarkerCreator.toggle();else if(n===`$`)k.RiverAutoCreator.toggle();else if(n===`%`)k.RouteCreator.open();else if(t===`BracketRight`)bl(t);else if(t===`BracketLeft`&&bl(t))return;else u&&(t!==`Equal`||!options.app.mode&&!d)?P.toggle(u):t===`ArrowLeft`?Un(10,0):t===`ArrowRight`?Un(-10,0):t===`ArrowUp`?Un(0,10):t===`ArrowDown`?Un(0,-10):n===`+`||n===`-`||n===`=`?yl(n,d):n===`0`?Ln(1e3):n===`1`?G(1):n===`2`?G(2):n===`3`?G(3):n===`4`?G(4):n===`5`?G(5):n===`6`?G(6):n===`7`?G(7):n===`8`?G(8):n===`9`&&G(9)}var pl=[`Space`,`F1`,`F2`,`F9`,`Tab`,`Escape`,`KeyO`,`ArrowLeft`,`ArrowRight`,`ArrowUp`,`ArrowDown`];function ml({code:e,key:t,ctrlKey:n,metaKey:r,altKey:i,shiftKey:a}){return n||r||i?!1:pl.includes(e)?!0:/^[\d=+-]$/.test(t)?!(a&&e===`Equal`):!a&&!!dr(e)}function hl({code:e,ctrlKey:t,metaKey:n,altKey:r,shiftKey:i}){return e===`Space`&&!t&&!n&&!r&&!i&&V.isOpen(`battleScreen`)}function gl(e){if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||vl())return;let t=document.activeElement;t&&t!==document.body||k.Omnibar.open()}function _l(){let e=document.activeElement,t=e?.tagName,n=e?.contentEditable;return!([`INPUT`,`SELECT`,`TEXTAREA`].includes(t??``)||t===`DIV`&&n===`true`||document.getSelection()?.toString())}function vl(){return[...document.querySelectorAll(`[data-brush-size]`)].find(e=>e.offsetParent)??null}function yl(e,t=vl()){if(t){let n=Number(t.dataset.keyStep)||5,r=e===`-`?-n:n,i=Number(t.getAttribute(`min`))||5,a=Number(t.getAttribute(`max`))||100;t.value=String(Je(+t.value+r,i,a)),t.dispatchEvent(new Event(`input`,{bubbles:!0}))}else Hn(e===`+`?1.2:.8)}function bl(e){return!R(`brushesButtons`)?.querySelector(`button.pressed`)&&!vl()?!1:(yl(e===`BracketLeft`?`-`:`+`),!0)}function xl(){let e=Array.from(document.querySelectorAll(`[role='dialog'] .fastDelete`)).find(e=>e.style.display!==`none`);e&&e.click();let t=Array.from(document.querySelectorAll(`[role='dialog']`)).filter(e=>e.style.display!==`none`);t.length&&t.forEach(e=>{e.querySelectorAll(`button`).forEach(e=>{e.textContent===N(`Remove`)&&e.click()})})}var Sl=new WeakMap;function Cl(e,t=`${e}Header`){let n=R(t);if(!n)return;let r=Dl(n);kl(e,n),El(n);for(let t of Array.from(n.querySelectorAll(`.sortable`)))t.addEventListener(`click`,()=>Tl(e,t));Zn.onReset(e,`sorting`,()=>{Al(n,r),El(n)})}function wl(e,t){let n=t.classList.contains(`alphabetically`)?`name`:`number`,r=t.className.includes(`icon-sort`),i=t.className.includes(`-down`)?`-up`:`-down`;!r&&n===`name`&&(i=`-up`);let a=t.parentNode;for(let e of Array.from(a.querySelectorAll(`div.sortable`)))for(let t of Array.from(e.classList))t.includes(`icon-sort`)&&e.classList.remove(t);t.classList.add(`icon-sort-${n}${i}`),Ol(e,a)}function Tl(e,t){wl(e,t),El(t.parentNode)}function El(e){let t=e.querySelector(`div[class*='icon-sort']`);if(!t)return;let n=t.dataset.sortby,r=t.classList.contains(`alphabetically`),i=t.className.includes(`-down`)?-1:1,a=e.nextElementSibling;Array.from(a.children).sort((e,t)=>{let a=r?e.dataset[n]:Number(e.dataset[n]),o=r?t.dataset[n]:Number(t.dataset[n]);return a===void 0||o===void 0?0:(a>o?1:a<o?-1:0)*i}).forEach(e=>{a.appendChild(e)})}function Dl(e){let t=e.querySelector(`div[class*='icon-sort']`);return t?{sortBy:t.dataset.sortby,alphabetically:t.classList.contains(`alphabetically`),direction:t.className.includes(`-down`)?-1:1}:null}function Ol(e,t){let n=Dl(t);n&&Zn.set(e,`sorting`,n)}function kl(e,t){let n=Zn.get(e,`sorting`,()=>Dl(t));n&&(Array.from(t.querySelectorAll(`.sortable`)).find(e=>e.dataset.sortby===n.sortBy)?Al(t,n):Zn.remove(e,`sorting`))}function Al(e,t){for(let t of Array.from(e.querySelectorAll(`.sortable`)))for(let e of Array.from(t.classList))e.includes(`icon-sort`)&&t.classList.remove(e);if(!t)return;let n=Array.from(e.querySelectorAll(`.sortable`)).find(e=>e.dataset.sortby===t.sortBy);if(!n)return;let r=n.classList.contains(`alphabetically`)?`name`:`number`,i=t.direction===-1?`down`:`up`;n.classList.add(`icon-sort-${r}-${i}`)}function jl(e,t,n){let r=n[t.sortBy];if(!r)return e;let i=e.map(e=>({item:e,key:r(e)}));i.sort((e,n)=>{if(t.alphabetically){let r=String(e.key),i=String(n.key);return(r>i?1:r<i?-1:0)*t.direction}return(Number(e.key)-Number(n.key))*t.direction});for(let t=0;t<i.length;t++)e[t]=i[t].item;return e}function Ml(e,t){let n=z(`${e}Header`),r=Dl(n);kl(e,n);for(let r of Array.from(n.querySelectorAll(`.sortable`)))r.addEventListener(`click`,()=>{wl(e,r),t()});Zn.onReset(e,`sorting`,()=>{Sl.delete(n),Al(n,r),t()})}function Nl(e,t,n){let r=z(`${e}Header`),i=Dl(r);if(!i)return t;let a={};for(let e of n)e.sortBy&&(a[e.key]=e.sortBy);let o=[i,...(Sl.get(r)||[]).filter(e=>e.sortBy!==i.sortBy)];Sl.set(r,o);for(let e of o.toReversed())jl(t,e,a);return t}St(`fill-box`,`
  fill-box:not([disabled]) {
    cursor: pointer;
  }

  fill-box > svg {
    vertical-align: middle;
    pointer-events: none;
  }

  fill-box > svg > rect {
    stroke: #666666;
    stroke-width: 2;
  }
`);var Pl=document.createElement(`template`);Pl.innerHTML=`
  <svg>
    <rect x="0" y="0" width="100%" height="100%">
  </svg>
`;function Fl(){H(this.tip)}var Il=class extends HTMLElement{constructor(){super(),this.appendChild(Pl.content.cloneNode(!0)),this.querySelector(`rect`)?.setAttribute(`fill`,this.fill),this.querySelector(`svg`)?.setAttribute(`width`,this.size),this.querySelector(`svg`)?.setAttribute(`height`,this.size)}connectedCallback(){this.addEventListener(`mousemove`,Fl)}disconnectedCallback(){this.removeEventListener(`mousemove`,Fl)}get fill(){return this.getAttribute(`fill`)||`#333`}set fill(e){this.setAttribute(`fill`,e),this.querySelector(`rect`)?.setAttribute(`fill`,e)}get size(){return this.getAttribute(`size`)||`1em`}get tip(){return this.dataset.tip||j(N(`Fill style`),N(`Click to change`))}};customElements.define(`fill-box`,Il),St(`slider-input`,`
  slider-input {
    display: flex;
    align-items: center;
    gap: .4em;
  }
`);var Ll=document.createElement(`template`);Ll.innerHTML=`
  <input type="range" />
  <input type="number" />
`;var Rl=class extends HTMLElement{static observedAttributes=[`min`,`max`,`step`];constructor(){super(),this.appendChild(Ll.content.cloneNode(!0));let e=this.querySelector(`input[type=range]`),t=this.querySelector(`input[type=number]`);e.min=t.min=this.getAttribute(`min`)||`0`,e.max=t.max=this.getAttribute(`max`)||`100`,e.step=t.step=this.getAttribute(`step`)||`1`,e.value=t.value=this.value||this.getAttribute(`value`)||`50`,e.addEventListener(`input`,this.handleEvent.bind(this)),t.addEventListener(`input`,this.handleEvent.bind(this)),e.addEventListener(`change`,this.handleEvent.bind(this)),t.addEventListener(`change`,this.handleEvent.bind(this))}attributeChangedCallback(e,t,n){if(n!==null)for(let t of this.querySelectorAll(`input`))t.setAttribute(e,n)}handleEvent(e){let t=e.target.value;if(Number.isNaN(Number(t))||t===``)return e.stopPropagation();let n=this.querySelector(`input[type=range]`),r=this.querySelector(`input[type=number]`);this.value=n.value=r.value=t,this.dispatchEvent(new CustomEvent(e.type,{detail:{value:t},bubbles:!0,composed:!0}))}set value(e){let t=this.querySelector(`input[type=range]`),n=this.querySelector(`input[type=number]`);t.value=n.value=e}get value(){return this.querySelector(`input[type=number]`).value}get valueAsNumber(){return this.querySelector(`input[type=number]`).valueAsNumber}};customElements.define(`slider-input`,Rl);var zl=(e,t)=>{I(P.get(`debug`).find()).selectAll(`text`).remove(),I(P.get(`debug`).find()).selectAll(`text`).data(e).enter().append(`text`).attr(`x`,(e,n)=>t[n][0]).attr(`y`,(e,n)=>t[n][1]).text(e=>e)},Bl=(e,t)=>{let n=Ae(e),r=_e(e),i=$n.get(styles.heightmap.groups.landHeights.options.scheme);e=e.map(e=>1-Ve(e,r,n)),I(P.get(`debug`).find()).selectAll(`polygon`).remove(),I(P.get(`debug`).find()).selectAll(`polygon`).data(e).enter().append(`polygon`).attr(`points`,(e,n)=>String(un.getPolygon(n,t))).attr(`fill`,e=>i(e)).attr(`stroke`,e=>i(e))},Vl=e=>{I(P.get(`debug`).find()).select(`#connections`).remove();let t=I(P.get(`debug`).find()).append(`g`).attr(`id`,`connections`).attr(`stroke-width`,.8),n=e.cells.p,r=e.cells.routes;for(let e in r)for(let i in r[e]){let[a,o]=n[e],[s,c]=n[i],[l,u]=[(a+s)/2,(o+c)/2],d=r[e][i];t.append(`line`).attr(`x1`,a).attr(`y1`,o).attr(`x2`,l).attr(`y2`,u).attr(`data-id`,d).attr(`stroke`,Dn[d%12])}},Hl=([e,t],{color:n=`red`,radius:r=.5})=>{I(P.get(`debug`).find()).append(`circle`).attr(`cx`,e).attr(`cy`,t).attr(`r`,r).attr(`fill`,n)},Ul=(e,{color:t=`red`,width:n=.5})=>{let r=Et().curve(ar);I(P.get(`debug`).find()).append(`path`).attr(`d`,We(r(e))).attr(`stroke`,t).attr(`stroke-width`,n).attr(`fill`,`none`)},Wl=`river-cells.river-points.river-ownership.river-ends.river-parent.river-sea.river-unique.river-outlet.route-points.route-steps.route-links.route-cache.journey-points.journey-steps.marker-cells.burg-cells.burg-positions.burg-features.burg-routes.burg-markets.cell-burgs.state-centers.state-capitals.state-provinces.province-centers.province-capitals.culture-centers.religion-centers.regiment-cells.zone-cells.market-centers.cell-owners.lake-links.cell-arrays.cell-values.feature-data`.split(`.`),Gl=[`h`,`t`,`f`,`haven`,`harbor`,`biome`,`pop`,`s`,`culture`,`state`,`province`,`religion`,`burg`,`good`,`r`,`fl`,`conf`,`market`],Kl=new class{rules=Wl;check(){let e=new Map,t=(t,n)=>{let r=e.get(t)??[];r.push(String(n)),e.set(t,r)},{cells:n,features:r}=pack,i=n.i.length,a=e=>Number.isInteger(e)&&e>=0&&e<i,o=e=>a(e)&&!Ot(e,pack),s=(e,t)=>e===t||n.c[e]?.includes(t),c=e=>{let t=-1;for(let n=e.length-1;n>=0;n--){let[r,i,o]=e[n];if(!a(o))return!0;let c=B.findCell(r,i);if(!s(o,c)&&!(a(t)&&s(t,c)))return!0;e[n-1]?.[2]!==o&&(t=o)}return!1},l=(e=[])=>e.filter(e=>e.i&&!e.removed),u=(e,t)=>!(!e[t]?.i||e[t].removed),d=e=>a(e)&&r[n.f[e]]?.type===`ocean`,{width:f,height:p}=options.map.graph,m=(e,t)=>e>0&&e<f&&t>0&&t<p,h=new Set(pack.rivers.map(e=>e.i));for(let e of pack.rivers){if(!Array.isArray(e.cells)){t(`river-cells`,e.i);continue}(e.cells.some(e=>e!==-1&&!a(e))||e.points&&e.points.length!==e.cells.length)&&t(`river-cells`,e.i),e.points?.some((t,n)=>a(e.cells[n])&&B.findCell(...t)!==e.cells[n])&&t(`river-points`,e.i),e.cells.some(e=>o(e)&&!h.has(n.r[e]))&&t(`river-ownership`,e.i),a(e.source)&&(a(e.mouth)||e.mouth===-1)||t(`river-ends`,e.i),e.parent&&!h.has(e.parent)&&t(`river-parent`,e.i),e.cells.slice(0,-1).some(d)&&t(`river-sea`,e.i);let r=e.cells.filter((t,n)=>t!==-1&&t!==e.cells[n-1]);new Set(r).size!==r.length&&t(`river-unique`,e.i);let i=e.cells.indexOf(-1),s=e.points?.at(-1);i!==-1&&(i<e.cells.length-1||s&&m(...s))&&t(`river-outlet`,e.i)}let g=new Set(pack.routes.map(e=>e.i)),_=new Set;for(let e of pack.routes){c(e.points)&&t(`route-points`,e.i);for(let n=1;n<e.points.length;n++){let[r,i]=[e.points[n-1][2],e.points[n][2]];_.add(`${r}-${i}`).add(`${i}-${r}`),a(r)&&a(i)&&!s(r,i)&&t(`route-steps`,e.i)}}for(let[e,r]of Object.entries(n.routes??{}))for(let[n,i]of Object.entries(r))a(+e)&&a(+n)&&g.has(i)&&_.has(`${e}-${n}`)||t(`route-links`,e);for(let e of b.listConnections())_.has(e)||t(`route-cache`,e);for(let e of pack.journeys??[])for(let n of e.segments){let{points:r}=n;c(r)&&t(`journey-points`,e.i),de.getDomain(n.transport)!==`air`&&r.some(([,,e],t)=>t&&a(e)&&!s(r[t-1][2],e))&&t(`journey-steps`,e.i)}for(let e of pack.markers)a(e.cell)&&B.findCell(e.x,e.y)===e.cell||t(`marker-cells`,e.i);let v=new Set,ee=new Set((pack.markets??[]).map(e=>e.i));for(let e of l(pack.burgs)){(!o(e.cell)||n.burg[e.cell]!==e.i||v.has(e.cell))&&t(`burg-cells`,e.i),v.add(e.cell),a(e.cell)&&B.findCell(e.x,e.y)!==e.cell&&t(`burg-positions`,e.i);let i=e.port?r[e.port]:void 0;(e.feature!==n.f[e.cell]||e.port&&(!i||i.land))&&t(`burg-features`,e.i),a(e.cell)&&!Object.keys(n.routes?.[e.cell]??{}).length&&t(`burg-routes`,e.i),ee.has(n.market?.[e.cell]??0)||t(`burg-markets`,e.i)}for(let e=0;e<i;e++){let r=n.burg[e];r&&(!u(pack.burgs,r)||pack.burgs[r].cell!==e)&&t(`cell-burgs`,e)}for(let e of l(pack.states)){let r=pack.burgs[e.capital];!e.capital||!u(pack.burgs,e.capital)?t(`state-capitals`,e.i):e.center!==r.cell&&t(`state-centers`,e.i),!e.capital&&n.state[e.center]!==e.i&&t(`state-centers`,e.i),e.provinces?.some(e=>!u(pack.provinces,e))&&t(`state-provinces`,e.i);for(let n of e.military??[])a(n.cell)||t(`regiment-cells`,`${e.i}-${n.i}`)}for(let e of l(pack.provinces)){e.burg&&!u(pack.burgs,e.burg)&&t(`province-capitals`,e.i);let r=n.province[e.center]===e.i;(!a(e.center)||!r&&pack.burgs[e.burg]?.cell!==e.center)&&t(`province-centers`,e.i)}for(let e of l(pack.cultures))o(e.center)||t(`culture-centers`,e.i);for(let e of l(pack.religions))o(e.center)||t(`religion-centers`,e.i);for(let e of pack.zones)e.cells.some(e=>!a(e))&&t(`zone-cells`,e.i);for(let e of pack.markets??[])u(pack.burgs,e.centerBurgId)||t(`market-centers`,e.i);let y=[[n.state,pack.states],[n.culture,pack.cultures],[n.province,pack.provinces],[n.religion,pack.religions]];for(let[e,n]of y)for(let r=0;r<i;r++)e?.[r]&&!u(n,e[r])&&t(`cell-owners`,r);for(let e of r)e?.type===`lake`&&(e.outlet&&!h.has(e.outlet)||e.inlets?.some(e=>!h.has(e)))&&t(`lake-links`,e.i);for(let e of Gl)n[e]?.length!==i&&t(`cell-arrays`,e);for(let e=0;e<i;e++)(!Number.isFinite(n.pop?.[e])||o(e)&&!n.biome?.[e])&&t(`cell-values`,e);for(let e of r)e&&(!e.name||e.type!==`ocean`&&!e.group)&&t(`feature-data`,e.i);return Wl.flatMap(t=>{let n=e.get(t);return n?[{rule:t,count:n.length,examples:n.slice(0,5)}]:[]})}},ql=new class{smoothHeightmap(){grid.cells.h.forEach((e,t)=>{let n=[e,...grid.cells.c[t].map(e=>grid.cells.h[e])],r=he(n);grid.cells.h[t]=Ot(t,grid)?Math.min(r,19):Math.max(r,20)})}resamplePrimaryGridData(e,t,n,r,i){grid.cells.h=new Uint8Array(grid.points.length),grid.cells.temp=new Int8Array(grid.points.length),grid.cells.prec=new Uint8Array(grid.points.length);let a=t.cells.p.map(([e,t],n)=>[e,t,n]),o=Dt(a),s=Dt(a.filter(([,,n])=>Ot(t.cells.g[n],e))),{width:c,height:l}=i;grid.points.forEach(([r,i],a)=>{let[u,d]=n(r,i),f=o.find(u,d,1/0)?.[2];if(f===void 0)return;let p=t.cells.g[f],m=u<0||u>c||d<0||d>l,h=m?s.find(u,d,1/0)?.[2]:void 0,g=h===void 0?19:e.cells.h[t.cells.g[h]];grid.cells.h[a]=m?g:e.cells.h[p],grid.cells.temp[a]=e.cells.temp[p],grid.cells.prec[a]=e.cells.prec[p]}),r>=2&&this.smoothHeightmap()}process(e){let{projection:t,inverse:n,scale:r}=e,i=structuredClone(grid),a=er.snapshot(),{graph:o}=options.map,s={width:o.width,height:o.height};if(o.width=e.width??o.width,o.height=e.height??o.height,o.points=fe(options.generation.graph.density),grid=un.generate(options.map.seed),pack={},this.resamplePrimaryGridData(i,a.pack,n,r,s),Ie.markupGrid(),un.addDeepDepressionLakes(),un.openNearSeaLakes(),De.calculate(),_n.generate(),B.generate(),!pack.cells.i.length)throw Error(`The area holds no land`);Ie.markupPack(),gn.generate(),Xt.createDefaultRuler(),er.restore(a,{projection:t,inverse:n,scale:r,rivers:`restore`,relief:!1})}},Jl=e=>{let t=new SpeechSynthesisUtterance(e),n=speechSynthesis.getVoices();n.length&&(t.voice=n[Number(options.app.ui.speakerVoice)]??t.voice),speechSynthesis.speak(t)},Yl={get pack(){return pack},get grid(){return grid},get options(){return options},get styles(){return styles},...vt,...Tn,...ht,...Yn,...wt,...p,...yt,...ze,...ye,...f,...ge,...Ye,...cn,speak:Jl,getFileName:rr,VERSION:Vt,DEAL_KINDS:ke,mapHistory:Nt,log:W,fonts:Nn,heightmapTemplates:Ee,precreatedHeightmaps:Ko,Accounts:yn,AddedLabels:Yt,Biomes:mn,Burgs:Fe,Coastline:te,Coordinates:De,Cultures:ce,CustomIcons:Te,Deals:Ne,Development:t,EconomyDebug:Zt,Emblems:Me,ErasePipeline:Bi,Features:Ie,GenerationPipeline:zi,Goods:T,Corruption:en,GraphOverride:sn,Grid:un,HeightmapGenerator:hn,Ice:gn,IconSets:ue,Icons:ve,Journeys:On,Labels:c,Lakes:h,Legends:dt,Dates:re,Events:g,Lore:Yr,MapEntities:y,MapIntegrity:Kl,MapRestoration:er,Markers:Ri,Markets:me,Measurers:Xt,Military:bn,NameBases:l,Names:x,Notes:kn,Ocean:Qe,Options:C,Output:nn,Pack:B,Pins:D,Population:v,Precipitation:Ze,Production:Qt,Prosperity:rn,Provinces:ee,Relief:i,Religions:Jr,Resample:ql,Rivers:a,Routes:b,Stability:xn,StateOrders:tn,States:o,Styles:tr,Tags:s,Taxes:on,Temperature:_n,Trade:$t,TradeRoutes:an,TradeTraffic:st,Transports:de,Zones:Rr,Layers:P,StyleWriter:nr,ViewportLayers:nt,TradeAnimation:ot,EmblemRenderer:it,getLabelsData:at,fitLegendBox:Xe,Controllers:k,Services:U,tip:H,clearMainTip:Lt,Dialog:V,zoomTo:Vn,resetZoom:Ln,setMapZoom:G,setZoomExtent:zn,setTranslateExtent:Rn,invokeActiveZooming:Bn,regenerateMap:co,regeneratePrompt:lo,generateMapWithSeed:Tr,restoreSeed:Dr,showSeedHistoryDialog:Er,applyLayersPreset:Ac,applyURLLayers:jc,toggleOptions:Cc,hideOptions:Sc,changeCellsDensity:ys,initiateAutosave:oa,toggleSaveReminder:ua,copyMapURL:Ma,cleanupData:zt,drawCellsValue:(e,t=pack.cells.p)=>zl(e,t),drawPolygons:e=>Bl(e,grid),drawRouteConnections:()=>Vl(pack),drawPoint:Hl,drawPath:Ul,getVertexPath:e=>ne(e,pack)};Object.defineProperty(window,"FMG",{value:Yl}),pa({generate:so,regenerateMap:co,regeneratePrompt:lo,syncOptionInputs:cs,changeCellsDensity:ys,openTab:wc,pickMapFile:mc,showExportPane:Qs,applyLayersPreset:Ac,applyURLLayers:jc,mapCommands:zc,openEconomyRegeneration:Wc,openMilitaryRegeneration:Gc,isLinkable:Rc});export{ia as A,Jr as B,Ta as C,fa as D,ha as E,Wi as F,ar as G,vr as H,Bi as I,Ri as L,Xi as M,Ji as N,na as O,Ki as P,Pi as R,xa as S,va as T,or as U,Rr as V,cr as W,ba as _,Cl as a,ga as b,oo as boot,yc as c,Fo as d,Za as f,ka as g,Aa as h,El as i,Yi as j,ea as k,Xo as l,Pa as m,ql as n,Ml as o,ro as p,Kl as r,Nl as s,Jl as t,Ko as u,wa as v,Sa as w,_a as x,ya as y,Yr as z};