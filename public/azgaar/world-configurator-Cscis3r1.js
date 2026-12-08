import{B as e,a as t,i as n}from"./node-utils-DZOQ1SIg.js";import{t as r}from"./controllers-DGTxGFrH.js";import{C as i,b as a,n as o,o as s,s as c,w as l}from"./options-model-Ddyd2UFR.js";import{d as u}from"./draw-heightmap-AyS467Gb.js";import{m as d,y as f}from"./color-utils-FfZ2RT_a.js";import{t as p}from"./biomes-generator-CptuzOt_.js";import{At as m,Ct as h,Dt as g,Et as _,M as v,Ot as y,St as b,Tt as x,kt as S,t as C,wt as w}from"./layers-Bb0MXkkc.js";import{t as ee}from"./temperature-generator-DWm8leou.js";import{_ as T,n as E}from"./units-Dzz0qx4y.js";import{t as D}from"./dialog-CpcABgC1.js";import{H as O,l as k}from"./app-CdBUpbdM.js";import{D as A,g as j,h as M,r as N}from"./index-DQlhR4J-.js";function P(e){return function(t,n){var r=m(t*t+n*n),i=e(r),a=S(i),o=g(i);return[_(t*a,r*o),x(r&&n*a/r)]}}function F(e,t){return[g(t)*S(e),S(t)]}F.invert=P(x);function I(){return b(F).scale(249.5).clipAngle(90+y)}var L=I().translate([100,100]).scale(100),R=h(L);function z(){options.app.mode||(B(),q(),X(),Y(),Z(),D.open(`worldConfigurator`,{title:N(`Configure World`),buttons:[{label:N(`Update world`),onClick:J,tip:N(`Apply current settings to the map`)}],footer:`<div data-tip="${N(`Automatically update world on input changes and button clicks`)}">
      ${O(`wcAutoChange`,`<i>${N(`auto-apply changes`)}</i>`,`checked`)}
    </div>`}))}function B(){D.destroy(`worldConfigurator`),n(`dialogs`).insertAdjacentHTML(`beforeend`,V()),H()}function V(){let e=(e,t,n)=>`<div>
    <i data-locked="0" id="lock_${e}" class="icon-lock-open"></i>
    <label data-tip="${n}">
      <i>${t}:</i>
      <input id="${e}Input" type="number" min="-50" max="50" />
      <span>°C<span id="${e}Converted"></span></span>
      <input id="${e}Output" type="range" min="-50" max="50" />
    </label>
  </div>`;return`<div id="worldConfigurator" class="dialog stable">
    <style>
      #worldControls > div { margin: 1px 0; padding: 2px 0; }
      #worldControls input[type="number"] { border: 1px solid #e5e5e5; padding: 0px; width: 4em; }
      #worldControls i[data-locked] { color: #626573; font-size: 0.8em; cursor: pointer; }
      #globeWindArrows path { stroke-width: 1.7px; fill: none; stroke: #6072a3; pointer-events: none; }
      #globeWindArrows circle { fill: #fff; fill-opacity: 0; stroke-opacity: 0.05; }
    </style>
    <div style="display: flex">
      <div id="worldControls" style="width: 18em; display: inline-block; vertical-align: top">
        ${e(`temperatureEquator`,N(`Equator`),N(`Set temperature at equator`))}
        ${e(`temperatureNorthPole`,N(`North Pole`),N(`Set the North Pole average yearly temperature`))}
        ${e(`temperatureSouthPole`,N(`South Pole`),N(`Set the South Pole average yearly temperature`))}
        <div>
          <i data-locked="0" id="lock_mapSize" class="icon-lock-open"></i>
          <label data-tip="${N(`Set map size relative to the world size`)}">
            <i>${N(`Map size`)}:</i>
            <input id="mapSizeInput" type="number" min="1" max="100" step="0.1" />%
            <input id="mapSizeOutput" type="range" min="1" max="100" step="0.1" />
          </label>
        </div>
        <div>
          <i data-locked="0" id="lock_latitude" class="icon-lock-open"></i>
          <label data-tip="${N(`Set a North-South map shift, set to 50 to make map center lie on Equator`)}">
            <i>${N(`Latitudes`)}:</i>
            <input id="latitudeInput" type="number" min="0" max="100" step="0.1" />
            <br /><i>N</i
            ><input
              id="latitudeOutput"
              type="range"
              min="0"
              max="100"
              step="0.1"
              style="width: 10.3em"
            /><i>S</i>
          </label>
        </div>
        <div>
          <i data-locked="0" id="lock_longitude" class="icon-lock-open"></i>
          <label data-tip="${N(`Set a West-East map shift, set to 50 to make map center lie on Prime meridian`)}">
            <i>${N(`Longitudes`)}:</i>
            <input id="longitudeInput" type="number" min="0" max="100" step="0.1" />
            <br /><i>W</i
            ><input
              id="longitudeOutput"
              type="range"
              min="0"
              max="100"
              step="0.1"
              style="width: 10.3em"
            /><i>E</i>
          </label>
        </div>
        <div>
          <label
            data-tip="${N(`Set precipitation - water amount clouds can bring. Defines rivers and biomes generation. Keep around 100% for default generation`)}"
          >
            <i data-locked="0" id="lock_prec" class="icon-lock-open"></i>
            <i>${N(`Precipitation`)}:</i>
            <input id="precInput" type="number" />%
            <input id="precOutput" type="range" min="0" max="500" />
          </label>
        </div>
        <div data-tip="${N(`The coordinate extent this map was generated on. The next map's is set in Options`)}">
          <i>${N(`Map size`)}:</i><br />
          <span id="mapSize"></span> px = <span id="mapSizeFriendly"></span>
        </div>
        <div>
          <i data-tip="${N(`Length of Meridian. Almost half of the equator length`)}">${N(`Meridian length`)}:</i><br />
          <span id="meridianLength" data-tip="${N(`Length of Meridian in pixels`)}"></span> px =
          <span
            id="meridianLengthFriendly"
            data-tip="${N(`Length of Meridian is friendly units (depends on user configuration)`)}"
          ></span>
          <span
            id="meridianLengthEarth"
            data-tip="${N(`Fantasy world Meridian length relative to real-world Earth (20k km)`)}"
          ></span>
        </div>
        <div data-tip="${N(`Map coordinates on globe`)}"><i>${N(`Coords`)}:</i> <span id="mapCoordinates"></span></div>
      </div>
      <div style="display: flex; flex-direction: column; align-items: flex-end">
        <svg id="globe" width="22em" viewBox="-20 -25 240 240" style="stroke: black; stroke-width: 1">
          <defs>
            <linearGradient id="temperatureGradient" x1="0" x2="0" y1="0" y2="1">
              <stop id="grad90" offset="0%" stop-color="blue" />
              <stop id="grad60" offset="16.6%" stop-color="green" />
              <stop id="grad30" offset="33.3%" stop-color="yellow" />
              <stop id="grad0" offset="50%" stop-color="red" />
              <stop id="grad-30" offset="66.6%" stop-color="yellow" />
              <stop id="grad-60" offset="83.3%" stop-color="green" />
              <stop id="grad-90" offset="100%" stop-color="blue" />
            </linearGradient>
          </defs>
          <g id="globeNoteLines" style="stroke-dasharray: 5; stroke: #bbb">
            <line x1="5" x2="220" y1="0" y2="0" />
            <line x1="5" x2="220" y1="13" y2="13" />
            <line x1="5" x2="220" y1="49.5" y2="49.5" />
            <line x1="-5" x2="220" y1="100" y2="100" />
            <line x1="5" x2="220" y1="150.5" y2="150.5" />
            <line x1="5" x2="220" y1="187" y2="187" />
            <line x1="5" x2="220" y1="200" y2="200" />
          </g>
          <g id="globeWindArrows" style="fill: none; stroke: #6072a3; cursor: pointer" data-tip="${N(`Click to change wind direction`)}" stroke-linejoin="round">
            <circle cx="210" cy="6" r="12" />
            <path data-tier="0" d="M210,11 v-10 l-3,3 m6,0 l-3,-3" transform="rotate(225 210 6)" />
            <circle cx="210" cy="30" r="12" />
            <path data-tier="1" d="M210,35 v-10 l-3,3 m6,0 l-3,-3" transform="rotate(45 210 30)" />
            <circle cx="210" cy="75" r="12" />
            <path data-tier="2" d="M210,80 v-10 l-3,3 m6,0 l-3,-3" transform="rotate(225 210 75)" />
            <circle cx="210" cy="130" r="12" />
            <path data-tier="3" d="M210,135 v-10 l-3,3 m6,0 l-3,-3" transform="rotate(315 210 130)" />
            <circle cx="210" cy="173" r="12" />
            <path data-tier="4" d="M210,178 v-10 l-3,3 m6,0 l-3,-3" transform="rotate(135 210 173)" />
            <circle cx="210" cy="194" r="12" />
            <path data-tier="5" d="M210,199 v-10 l-3,3 m6,0 l-3,-3" transform="rotate(315 210 194)" />
          </g>
          <g id="globaAxisLabels" style="font-style: italic; font-size: 9px; font-family: var(--monospace); stroke: none; fill: #001754">
            <text x="82%" y="-4%">${N(`wind`)}</text>
            <text x="-8%" y="-4%">${N(`Latitude`)}</text>
          </g>
          <g id="globeLatLabels" style="font-size: 9px; font-family: var(--monospace); stroke: none; fill: #001754">
            <text x="-15" y="5">90°</text>
            <text x="-15" y="18">60°</text>
            <text x="-15" y="53">30°</text>
            <text x="-15" y="103">0°</text>
            <text x="-15" y="153">30°</text>
            <text x="-15" y="190">60°</text>
            <text x="-15" y="204">90°</text>
          </g>
          <circle id="globeGradient" cx="100" cy="100" r="100" fill="url(#temperatureGradient)" stroke="none" />
          <line id="globePrimeMeridian" x1="100" x2="100" y1="0" y2="200" style="stroke: blue; stroke-width: 1.4" />
          <line id="globeEquator" x1="1" x2="200" y1="100" y2="100" style="stroke: red; stroke-width: 1.4" />
          <circle id="globeOutline" cx="100" cy="100" r="100" fill="none" />
          <path id="globeGraticule" style="fill: none; stroke-width: 0.2" />
          <path id="globeArea" style="fill: white; fill-opacity: 0.3" />
        </svg>
        <button id="restoreWinds" data-tip="${N(`Click to restore default (Earth-based) wind directions`)}">
          ${N(`Restore winds`)}
        </button>
      </div>
    </div>
    <div style="margin-top: 0.3em">
      <i>${N(`Presets`)}:</i>
      <button id="wcWholeWorld" data-tip="${N(`Click to set map size to cover the whole world`)}">${N(`Whole world`)}</button>
      <button id="wcNorthern" data-tip="${N(`Click to set map size to cover the Northern latitudes`)}">${N(`Northern`)}</button>
      <button id="wcTropical" data-tip="${N(`Click to set map size to cover the Tropical latitudes`)}">${N(`Tropical`)}</button>
      <button id="wcSouthern" data-tip="${N(`Click to set map size to cover the Southern latitudes`)}">${N(`Southern`)}</button>
    </div>
  </div>`}function H(){e(`#globe`).select(`#globeWindArrows`).on(`click`,Q),e(`#globe`).select(`#globeGraticule`).attr(`d`,j(R(w()())??``)),n(`worldConfigurator`).addEventListener(`input`,W),n(`restoreWinds`).addEventListener(`click`,te),n(`wcWholeWorld`).addEventListener(`click`,()=>$(100,50)),n(`wcNorthern`).addEventListener(`click`,()=>$(33,25)),n(`wcTropical`).addEventListener(`click`,()=>$(33,50)),n(`wcSouthern`).addEventListener(`click`,()=>$(33,75)),k(n(`worldConfigurator`),U)}function U(e){let{temperature:t}=options.map.climate;if(e===`temperatureEquator`)return t.equator;if(e===`temperatureNorthPole`)return t.northPole;if(e===`temperatureSouthPole`)return t.southPole;if(e===`prec`)return options.map.climate.precipitation;if(e===`mapSize`)return options.map.geography.mapSize;if(e===`latitude`)return options.map.geography.latitude;if(e===`longitude`)return options.map.geography.longitude}function W(e){let n=e.target,r=n.id.match(/^(\w+?)(Input|Output)$/);if(!r||!n.value)return;let[,i,a]=r,l=Number(n.value);if(Number.isNaN(l))return;let u=t(`${i}${a===`Input`?`Output`:`Input`}`);u&&(u.value=n.value);let{geography:d,climate:f}=options.map;if(i===`temperatureEquator`)f.temperature.equator=l;else if(i===`temperatureNorthPole`)f.temperature.northPole=l;else if(i===`temperatureSouthPole`)f.temperature.southPole=l;else if(i===`prec`)f.precipitation=l;else if(i===`mapSize`||i===`latitude`||i===`longitude`)d[i]=l,s.calculate();else return;c.set(i,l),o.save(),K(),t(`wcAutoChange`)?.checked&&J()}function G(e){return options.map.units.temperature.unit===`°C`?``:` = ${E(e)}`}function K(){let{equator:e,northPole:t,southPole:r}=options.map.climate.temperature;n(`temperatureEquatorConverted`).textContent=G(e),n(`temperatureNorthPoleConverted`).textContent=G(t),n(`temperatureSouthPoleConverted`).textContent=G(r)}function q(){let{temperature:e,precipitation:n}=options.map.climate,{mapSize:r,latitude:i,longitude:a}=options.map.geography;for(let[o,s]of Object.entries({temperatureEquator:e.equator,temperatureNorthPole:e.northPole,temperatureSouthPole:e.southPole,prec:n,mapSize:r,latitude:i,longitude:a}))for(let e of[`Input`,`Output`]){let n=t(`${o}${e}`);n&&(n.value=String(s))}K()}function J(){X(),Y(),ee.generate(),v.generate();let e=new Uint8Array(pack.cells.h);i.generate(!0,i.getLocked()),i.specify(),a.sync(),pack.cells.h=new Float32Array(e),p.define(),l.defineGroups(),l.defineNames(),C.draw(`temperature`,`precipitation`),C.draw(`biomes`,`coordinates`,`rivers`),t(`canvas3d`)&&setTimeout(()=>r.View3d.update(),500)}function Y(){let t=options.map.graph.height/2*100/options.map.geography.mapSize;s.calculate();let r=options.map.geography.coordinates,i=options.map.units.distance.unit,a=t*2*options.map.units.distance.scale*T();n(`mapSize`).innerHTML=`${options.map.graph.width}x${options.map.graph.height}`,n(`mapSizeFriendly`).innerHTML=`${A(options.map.graph.width*options.map.units.distance.scale)}x${A(options.map.graph.height*options.map.units.distance.scale)} ${i}`,n(`meridianLength`).innerHTML=String(A(t*2)),n(`meridianLengthFriendly`).innerHTML=`${A(t*2*options.map.units.distance.scale)} ${i}`,n(`meridianLengthEarth`).innerHTML=a?` = ${A(a/200)}%🌏`:``,n(`mapCoordinates`).innerHTML=`${o(r.latN)} ${Math.abs(A(r.lonW))}°W; ${o(r.latS)} ${A(r.lonE)}°E`;function o(e){return e>0?`${Math.abs(A(e))}°N`:`${Math.abs(A(e))}°S`}let c=w().extent([[r.lonW??0,r.latN??0],[r.lonE??0,r.latS??0]]);e(`#globe`).select(`#globeArea`).attr(`d`,j(R(c.outline())??``))}function X(){let t=options.map.climate.temperature.equator,n=options.map.climate.temperature.northPole,r=options.map.climate.temperature.southPole,i=d(u),a=e=>i(1-e),[o,s]=[-25,30],c=s-o;e(`#globe`).select(`#grad90`).attr(`stop-color`,a((n-o)/c)),e(`#globe`).select(`#grad60`).attr(`stop-color`,a((t-(t-n)*2/3-o)/c)),e(`#globe`).select(`#grad30`).attr(`stop-color`,a((t-(t-n)*1/4-o)/c)),e(`#globe`).select(`#grad0`).attr(`stop-color`,a((t-o)/c)),e(`#globe`).select(`#grad-30`).attr(`stop-color`,a((t-(t-r)*1/4-o)/c)),e(`#globe`).select(`#grad-60`).attr(`stop-color`,a((t-(t-r)*2/3-o)/c)),e(`#globe`).select(`#grad-90`).attr(`stop-color`,a((r-o)/c))}function Z(){e(`#globe`).select(`#globeWindArrows`).selectAll(`path`).each(function(e,t){let n=M(this.getAttribute(`transform`)??``);this.setAttribute(`transform`,`rotate(${options.map.climate.winds[t]} ${n[1]} ${n[2]})`)})}function Q(e){let t=e.target,r=t.tagName===`path`?t:t.nextElementSibling;if(!r?.dataset.tier)return;let i=+r.dataset.tier;options.map.climate.winds[i]=(options.map.climate.winds[i]+45)%360,o.save();let a=M(r.getAttribute(`transform`)??``);r.setAttribute(`transform`,`rotate(${options.map.climate.winds[i]} ${a[1]} ${a[2]})`);let s=f(options.map.geography.coordinates.latN,options.map.geography.coordinates.latS,-30).map(e=>(90-e)/30|0);n(`wcAutoChange`).checked&&s.includes(i)&&J()}function te(){let e=[225,45,225,315,135,315],t=f(options.map.geography.coordinates.latN,options.map.geography.coordinates.latS,-30).map(e=>(90-e)/30|0),r=n(`wcAutoChange`).checked&&t.some(t=>options.map.climate.winds[t]!==e[t]);options.map.climate.winds=e,o.save(),Z(),r&&J()}function $(e,n){options.map.geography.mapSize=e,options.map.geography.latitude=n,s.calculate(),o.save(),c.set(`mapSize`,e),c.set(`latitude`,n),q(),t(`wcAutoChange`)?.checked&&J()}var ne={open:z};export{ne as WorldConfigurator};