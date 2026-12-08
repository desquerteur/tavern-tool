import{B as e,a as t,i as n}from"./node-utils-DZOQ1SIg.js";import{t as r}from"./controllers-DGTxGFrH.js";import{Ft as i,g as a}from"./options-model-Ddyd2UFR.js";import{C as o,L as s,b as c}from"./app-CdBUpbdM.js";import{t as l}from"./drag-DBsoJCzI.js";import{G as u,W as d}from"./layers-Bb0MXkkc.js";import{t as f}from"./dialog-CpcABgC1.js";import{t as p}from"./map-placement-DLclTnTJ.js";import{s as m,t as h}from"./tooltips-D6NWWMXO.js";import{D as g,n as _,r as v,w as y}from"./index-DQlhR4J-.js";var b,x;function S(i,a){if(options.app.mode)return;f.closeAll(`.stable`);let o=w(i,a);o&&([b,x]=o,e(b).raise().call(l().on(`start`,E)).classed(`draggable`,!0),t(`notesEditor`)&&r.NotesEditor.open({type:`marker`,id:x.i}),C(),n(`markerEditor`).dataset.entity=`marker:${x.i}`,D(),f.open(`markerEditor`,{title:v(`Edit Marker`),position:{my:`left top`,at:`left+10 top+10`,of:`svg`},onClose:X}))}function C(){f.destroy(`markerEditor`);let e=`<div id="markerEditor" class="dialog">
    <style>
      #markerBody div.label { display: inline-block; width: 5.5em; padding: 0.3em 0; }
      #markerBody input:not([type]),
      #markerBody select { width: 10.3em; }
      #markerBody input[type="number"],
      #markerIconSelect { width: 5em; }
      #markerBody input[type="color"] { width: 5em; height: 1.6em; }
    </style>
    <div id="markerBody" style="padding-bottom: 0.3em">
      <div data-tip="${v(`Marker name, shown in the notes editor and overviews`)}">
        <div class="label">${v(`Name`)}:</div>
        <input id="markerName" />
      </div>
      <div data-tip="${_(v(`Marker type`),v(`Style changes will apply to all markers of the same type`),v(`Leave blank if the marker is unique`))}">
        <div class="label">${v(`Type`)}:</div>
        <input id="markerType" />
      </div>
      <div data-tip="${v(`Marker tags (comma-separated)`)}">
        <div class="label">${v(`Tags`)}:</div>
        <input
          id="markerTags"
          placeholder="${v(`Tags`)}"
          autocorrect="off"
          spellcheck="false"
        />
      </div>
      <div data-tip="${v(`Marker icon`)}" style="display: flex; align-items: center">
        <div class="label">${v(`Icon`)}:</div>
        <div id="markerIcon" style="font-size: 1.5em; width: 3.7em; display: flex"></div>
        <button id="markerIconSelect">${v(`Select`)}</button>
      </div>
      <div data-tip="${v(`Marker marker element and icon sizes in pixels`)}">
        <div class="label">${v(`Size`)}:</div>
        <input data-tip="${v(`Marker element size in pixels`)}" id="markerSize" type="number" min="1" max="500" />
        <input data-tip="${v(`Marker icon sizes in pixels`)}" id="markerIconSize" type="number" min="1" max="50" step="0.1" />
      </div>
      <div data-tip="${v(`Marker icon shift (by X and by Y axis), percent. Set to 50 to position icon in center`)}">
        <div class="label">${v(`Icon shift`)}:</div>
        <input id="markerIconShiftX" type="number" min="0" max="100" step="1" />
        <input id="markerIconShiftY" type="number" min="0" max="100" step="1" />
      </div>
      <div data-tip="${v(`Marker pin shape`)}">
        <div class="label">${v(`Pin shape`)}:</div>
        <select id="markerPin">
          <option value="bubble">${v(`Bubble`)}</option>
          <option value="pin">${v(`Pin`)}</option>
          <option value="square">${v(`Square`)}</option>
          <option value="squarish">${v(`Squarish`)}</option>
          <option value="diamond">${v(`Diamond`)}</option>
          <option value="hex">${v(`Hex`)}</option>
          <option value="hexy">${v(`Hexy`)}</option>
          <option value="shieldy">${v(`Shieldy`)}</option>
          <option value="shield">${v(`Shield`)}</option>
          <option value="pentagon">${v(`Pentagon`)}</option>
          <option value="heptagon">${v(`Heptagon`)}</option>
          <option value="circle">${v(`Circle`)}</option>
          <option value="no">${v(`No`)}</option>
        </select>
      </div>
      <div data-tip="${v(`Pin fill and stroke colors`)}">
        <div class="label">${v(`Pin colors`)}:</div>
        <input id="markerFill" type="color" />
        <input id="markerStroke" type="color" />
      </div>
      <div data-tip="${v(`Icon fill and stroke colors: they paint the parts the icon leaves uncolored. Emoji keep their own colors`)}">
        <div class="label">${v(`Icon colors`)}:</div>
        <input id="markerIconFill" type="color" />
        <input id="markerIconStroke" type="color" />
        <i id="markerIconPaintReset" data-tip="${v(`Reset to default`)}" class="icon-ccw pointer"></i>
      </div>
    </div>
    <div id="markerBottom">
      ${c(`markerNotes`,v(`Edit free text notes (legend)`))}
      <button id="markerRadius" data-tip="${v(`Show markers within a radius of this one`)}" class="icon-dot-circled"></button>
      <button id="markerLock" class="icon-lock-open" data-lock-tip></button>
      <button id="markerAdd" data-tip="${v(`Add additional marker of that type`)}" class="icon-plus"></button>
      <button id="markerRemove" data-tip="${v(`Remove`)}" data-shortcut="Delete" class="icon-trash fastDelete"></button>
    </div>
  </div>`;n(`dialogs`).insertAdjacentHTML(`beforeend`,e),n(`markerName`).addEventListener(`change`,k),n(`markerType`).addEventListener(`change`,A),n(`markerTags`).addEventListener(`change`,j),n(`markerIconSelect`).addEventListener(`click`,M),n(`markerIconSize`).addEventListener(`input`,N),n(`markerIconShiftX`).addEventListener(`input`,P),n(`markerIconShiftY`).addEventListener(`input`,F),n(`markerSize`).addEventListener(`input`,I),n(`markerPin`).addEventListener(`change`,L),n(`markerFill`).addEventListener(`input`,R),n(`markerStroke`).addEventListener(`input`,z),n(`markerIconFill`).addEventListener(`input`,B),n(`markerIconStroke`).addEventListener(`input`,V),n(`markerIconPaintReset`).addEventListener(`click`,H),n(`markerNotes`).addEventListener(`click`,W),n(`markerRadius`).addEventListener(`click`,G),n(`markerLock`).addEventListener(`click`,K),n(`markerAdd`).addEventListener(`click`,q),n(`markerRemove`).addEventListener(`click`,J)}function w(e,n){let r=n?Number(n.closest(`svg`)?.id.slice(6)):e,i=pack.markers.find(({i:e})=>e===r);if(!i)return null;u(i);let a=t(`marker${r}`);return a||u(null),a?[a,i]:null}function T(){let e=x.type;return e?pack.markers.filter(({type:t})=>t===e):[x]}function E(e){let t=+this.getAttribute(`x`)-e.x,n=+this.getAttribute(`y`)-e.y;e.on(`drag`,function(e){this.setAttribute(`x`,String(t+e.x)),this.setAttribute(`y`,String(n+e.y))}),e.on(`end`,function(e){let{width:r,height:i}=options.map.graph,a=y(e.x+t,0,r),o=y(e.y+n,0,i);this.setAttribute(`x`,String(g(a,2))),this.setAttribute(`y`,String(g(o,2))),s.move(x.i,a,o),d()})}function D(){let e=x;O(),n(`markerName`).value=e.name||``,n(`markerType`).value=e.type||``,n(`markerTags`).value=i.format(e.tags),n(`markerIconSize`).value=String(e.px||12),n(`markerIconShiftX`).value=String(e.dx||50),n(`markerIconShiftY`).value=String(e.dy||50),n(`markerSize`).value=String(e.size||30),n(`markerPin`).value=e.pin||`bubble`,n(`markerFill`).value=e.fill||`#ffffff`,n(`markerStroke`).value=e.stroke||`#000000`,n(`markerLock`).className=e.lock?`icon-lock`:`icon-lock-open`}function O(){let{icon:e,iconFill:t,iconStroke:r}=x,i=a.paint(e),o=e=>e&&/^#[\da-f]{6}$/i.test(e)?e:`#000000`;n(`markerIcon`).innerHTML=a.html(e,{fill:t,stroke:r}),n(`markerIconFill`).value=o(t??i.fill),n(`markerIconStroke`).value=o(r??i.stroke),n(`markerIconPaintReset`).style.visibility=t||r?`visible`:`hidden`}function k(){this.value.trim()&&s.rename(x.i,this.value),t(`notesEditor`)&&r.NotesEditor.open({type:`marker`,id:x.i})}function A(){this.value.trim()&&s.setType(x.i,this.value)}function j(){i.set(x,this.value),this.value=i.format(x.tags)}function M(){r.IconPicker.open({current:x.icon,live:!0,onPick:e=>{for(let t of T())t.icon=e;O(),d()}})}function N(){U({px:+this.value})}function P(){U({dx:+this.value})}function F(){U({dy:+this.value})}function I(){U({size:+this.value})}function L(){U({pin:this.value})}function R(){U({fill:this.value})}function z(){U({stroke:this.value})}function B(){U({iconFill:this.value}),O()}function V(){U({iconStroke:this.value}),O()}function H(){U({iconFill:null,iconStroke:null}),O()}function U(e){try{for(let t of T())s.setAppearance(t.i,e)}catch(e){m(e.message,!1,`error`)}d()}function W(){r.NotesEditor.open({type:`marker`,id:x.i})}function G(){r.MarkersInRadius.open(x)}function K(){s.setLocked(x.i,!x.lock);let e=n(`markerLock`);e.classList.toggle(`icon-lock-open`),e.classList.toggle(`icon-lock`)}function q(){r.MarkerCreator.toggle(x)}function J(){f.confirm({title:v(`Remove`),message:_(v(`Are you sure you want to remove this marker?`),v(`This action cannot be reverted`)),confirm:v(`Remove`),onConfirm:Y})}function Y(){s.remove(x.i),d(),f.close(`markerEditor`),o()}function X(){e(b).on(`.drag`,null).classed(`draggable`,!1),u(null),n(`addMarker`).classList.contains(`pressed`)&&p(),h(),f.destroy(`markerEditor`),b=null,x=null}var Z={open:S};export{Z as MarkersEditor};