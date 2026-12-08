import{B as e,a as t,i as n,o as r}from"./node-utils-DZOQ1SIg.js";import{t as i}from"./controllers-DGTxGFrH.js";import{Ft as a,b as o}from"./options-model-Ddyd2UFR.js";import{t as s}from"./pack-generator-CjeUNDGn.js";import{C as c,t as l,w as u}from"./layers-Bb0MXkkc.js";import{t as d}from"./dialog-CpcABgC1.js";import{t as f}from"./drag-DBsoJCzI.js";import{b as p,y as m}from"./app-CdBUpbdM.js";import{n as h,t as g}from"./control-points-B7RlrSee.js";import{s as _,t as v}from"./tooltips-D6NWWMXO.js";import{d as y}from"./notices-BpFJHwDz.js";import{D as b,n as x,r as S}from"./index-DQlhR4J-.js";var C,w=!1;function T(n){if(!options.app.mode&&!(t(`routeEditor`)&&n===C.attr(`id`))){d.closeAll(`.stable`),l.show(`routes`),w=!l.isOn(`cells`),l.show(`cells`),u(Number(n.slice(5))),C=e(`#${n}`).on(`click`,F),_(x(S(`Drag control points to change the route`),S(`Click on point to remove it`),S(`Click on the route to add additional control point`),S(`For major changes please create a new route instead`)),!0),g(),h(),E();{let e=O();k(e),j(e.points),M(e.points),Y()}d.open(`routeEditor`,{title:S(`Edit Route`),position:{my:`left top`,at:`left+10 top+10`,of:`#map`},onClose:Z})}}function E(){d.destroy(`routeEditor`);let e=`<div id="routeEditor" class="dialog">
    <style>
      #routeBody > div { padding: 0.1em; }
      #routeBody div.label { display: inline-block; width: 7em; line-height: 1.65em; }
      #routeBody input,
      #routeBody select { display: inline-block; width: 10em; }
    </style>
    <div id="routeBody" style="padding-bottom: 0.3em">
      <div>
        <div class="label">${S(`Name`)}:</div>
        <span id="routeName"></span>
        ${m(`routeNameEdit`)}
      </div>
      <div data-tip="${S(`Select route group`)}">
        <div class="label">${S(`Group`)}:</div>
        <select id="routeGroup"></select>
        <span id="routeGroupEdit" data-tip="${S(`Edit route groups`)}" class="icon-pencil pointer"></span>
        <span id="routeEditStyle" data-tip="${S(`Edit style`)}" class="icon-brush pointer"></span>
      </div>
      <div data-tip="${S(`Route tags (comma-separated)`)}">
        <div class="label">${S(`Tags`)}:</div>
        <input
          id="routeTags"
          placeholder="${S(`Tags`)}"
          autocorrect="off"
          spellcheck="false"
        />
      </div>
      <div data-tip="${S(`Route length in selected units`)}">
        <div class="label">${S(`Length`)}:</div>
        <span id="routeLength"></span>
      </div>
    </div>
    <div id="routeBottom">
      <button id="routeCreateSelectingCells" data-tip="${S(`Create a new route selecting route cells`)}" class="icon-map-pin"></button>
      <button id="routeJoin" data-tip="${S(`Click to join the route to another route that starts or ends at the same cell`)}" class="icon-link"></button>
      <button id="routeSplit" data-tip="${S(`Click on a control point to split the route there`)}" class="icon-unlink"></button>
      <button id="routeElevationProfile" data-tip="${S(`Elevation profile`)}" class="icon-chart-area"></button>
      ${p(`routeLegend`,S(`Edit free text notes (legend)`))}
      <button id="routeLock" class="icon-lock-open" data-lock-tip></button>
      <button id="routeRemove" data-tip="${S(`Remove`)}" data-shortcut="Delete" class="icon-trash fastDelete"></button>
    </div>
  </div>`;n(`dialogs`).insertAdjacentHTML(`beforeend`,e),n(`routeCreateSelectingCells`).addEventListener(`click`,z),n(`routeSplit`).addEventListener(`click`,B),n(`routeJoin`).addEventListener(`click`,L),n(`routeElevationProfile`).addEventListener(`click`,G),n(`routeLegend`).addEventListener(`click`,K),n(`routeLock`).addEventListener(`click`,J),n(`routeRemove`).addEventListener(`click`,X),n(`routeNameEdit`).addEventListener(`click`,H),n(`routeGroup`).addEventListener(`input`,U),n(`routeTags`).addEventListener(`change`,W),n(`routeGroupEdit`).addEventListener(`click`,D),n(`routeEditStyle`).addEventListener(`click`,q)}function D(){i.RouteGroupsEditor.open()}function O(){let e=+C.attr(`id`).slice(5);return pack.routes.find(t=>t.i===e)}function k(e){e.name=e.name||o.generateName(e)||`Unnamed route segment`,n(`routeName`).textContent=e.name,n(`routeTags`).value=a.format(e.tags);let t=n(`routeGroup`);t.options.length=0;for(let n of Object.keys(styles.routes.groups))t.options.add(new Option(n,n,!1,n===e.group));A(e);let r=e.points.some(([e,t,n])=>pack.cells.h[n]<20);n(`routeElevationProfile`).style.display=r?`none`:`inline-block`}function A(e){e.length=o.getLength(e.i),n(`routeLength`).textContent=`${b(e.length*options.map.units.distance.scale)} ${options.map.units.distance.unit}`}function j(t){e(`#controlPoints`).selectAll(`circle`).data(t).join(`circle`).attr(`cx`,e=>e[0]).attr(`cy`,e=>e[1]).call(f().on(`start`,N)).on(`click`,I)}function M(t){e(`#controlCells`).selectAll(`polygon`).data(t).join(`polygon`).attr(`points`,e=>String(s.getPolygon(e[2])))}function N(t){let n=O(),r=n.points.indexOf(t.subject);t.on(`drag`,function(t){this.setAttribute(`cx`,String(t.x)),this.setAttribute(`cy`,String(t.y));let i=b(t.x,2),a=b(t.y,2),o=s.findCell(i,a);n.points[r]=[i,a,o],e(this).datum(n.points[r]),P(n),M(n.points)}),t.on(`end`,V)}function P(e){c(e),A(e),t(`elevationProfile`)&&G(),l.draw(`labels`)}function F(e){let t=O(),[n,i]=r(e,this),a=s.findCell(n,i),o=[b(n,2),b(i,2),a],c=y(t.points,o,2);t.points.splice(c,0,o),M(t.points),j(t.points),P(t),V()}function I(){let t=e(this),r=t.datum(),i=O();if(i.points.length<3)return;let a=i.points.indexOf(r);n(`routeSplit`).classList.contains(`pressed`)?s():u(t);function s(){if(a<1||a>i.points.length-2)return void _(S(`A route cannot be split at its end point`),!1,`error`);let e=o.split(i.i,a);j(i.points),M(i.points),P(i),c(pack.routes.find(t=>t.i===e)),l.draw(`goods`,`trade`),n(`routeSplit`).classList.remove(`pressed`)}function u(e){e.remove(),i.points=i.points.filter(e=>e!==r),M(i.points),P(i),V()}}function L(){let e=O(),t=e.points.at(0)[2],n=e.points.at(-1)[2],r=pack.routes.filter(r=>r.i===e.i||r.group!==e.group?!1:r.points.at(0)[2]===n||r.points.at(-1)[2]===t||r.points.at(0)[2]===t||r.points.at(-1)[2]===n);if(r.length){let t=r.map(e=>{e.name=e.name||o.generateName(e)||`Unnamed route segment`,e.length=e.length||o.getLength(e.i);let t=`${b(e.length*options.map.units.distance.scale)} ${options.map.units.distance.unit}`;return`<option value="${e.i}">${e.name} (${t})</option>`}),n=d.message({message:`<div>${S(`Route to join with`)}:
        <select>${t.join(``)}</select>
      </div>`,title:S(`Join routes`),width:`fit-content`,position:{my:`left top`,at:`left+10 top+150`,of:`#map`},buttons:[{label:S(`Cancel`)},{label:S(`Join`),onClick:()=>{let t=+n.querySelector(`select`).value,r=pack.routes.find(e=>e.i===t);R(e,r),_(S(`Routes joined`),!1,`success`,5e3)}}]})}else _(S(`No routes to join with. Route must start or end at current route's start or end cell`),!1,`error`,4e3)}function R(e,n){o.join(e.i,n.i),l.draw(`routes`,`goods`,`trade`),t(`routesOverviewRefresh`)?.click(),j(e.points),P(e),M(e.points)}function z(){let e=O();i.RouteCreator.open(e.group)}function B(){this.classList.toggle(`pressed`)}function V(){o.relink(),l.draw(`goods`,`trade`)}function H(){let e=O();i.NameEditor.open({entity:`route:${e.i}`,owner:`routeEditor`,name:e.name??``,baseId:pack.cultures[pack.cells.culture[e.points[0][2]]]?.base,proper:()=>o.generateName(e)||`Unnamed route segment`,onApply:({name:t})=>{o.rename(e.i,t),n(`routeName`).textContent=t,l.draw(`labels`)}})}function U(){let t=O();o.setGroup(t.i,this.value),c(t),C=e(`#route${t.i}`).on(`click`,F),l.draw(`trade`)}function W(){let e=O();e&&(a.set(e,this.value),this.value=a.format(e.tags))}function G(){let e=O(),t=b(e.length*options.map.units.distance.scale);i.ElevationProfile.open(e.points.map(e=>e[2]),t,!1)}function K(){i.NotesEditor.open({type:`route`,id:O().i})}function q(){let{group:e}=O();i.StyleEditor.open(`routes`,e)}function J(){let e=O();o.setLocked(e.i,!e.lock),Y()}function Y(){O().lock?(n(`routeLock`).classList.remove(`icon-lock-open`),n(`routeLock`).classList.add(`icon-lock`)):(n(`routeLock`).classList.remove(`icon-lock`),n(`routeLock`).classList.add(`icon-lock-open`))}function X(){d.confirm({title:S(`Remove`),message:`${S(`Are you sure you want to remove the route?`)}<br>${S(`This action cannot be reverted`)}`,confirm:S(`Remove`),onConfirm:()=>{o.remove(O().i),d.close(`routeEditor`),l.draw(`routes`,`labels`,`goods`,`trade`),t(`routesOverviewRefresh`)?.click()}})}function Z(){e(`#controlPoints`).remove(),e(`#controlCells`).remove(),C.on(`click`,null),u(null),v(),w&&l.hide(`cells`),w=!1,d.destroy(`routeEditor`),C=null}var Q={open:T};export{Q as RouteEditor};