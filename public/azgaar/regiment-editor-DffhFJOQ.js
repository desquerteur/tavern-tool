import{B as e,a as t,f as n,i as r,o as i}from"./node-utils-DZOQ1SIg.js";import{t as a}from"./controllers-DGTxGFrH.js";import{t as o}from"./pack-generator-CjeUNDGn.js";import{Ft as s,g as c}from"./options-model-Ddyd2UFR.js";import{t as l}from"./battle-site-ydKgerUT.js";import{t as u}from"./military-generator-DqiUJ635.js";import{t as d}from"./drag-DBsoJCzI.js";import{B as f,F as p,I as m,L as h,Mt as g,R as ee,V as te,t as _,z as ne}from"./layers-Bb0MXkkc.js";import{C as v,T as y,b,f as x,t as S}from"./app-CdBUpbdM.js";import{t as C}from"./dialog-CpcABgC1.js";import{s as w,t as T}from"./tooltips-D6NWWMXO.js";import{D as E,O as D,n as O,r as k,u as A}from"./index-DQlhR4J-.js";var j=null;function M(e){if(options.app.mode||(C.closeAll(`.stable`),_.show(`military`),N(),j=document.querySelector(e),!j)||!pack.states[+j.dataset.state])return;let t=F();t&&(P(),I(t),z(),B(),C.open(`regimentEditor`,{title:k(`Edit Regiment`),onClose:fe,position:{my:`left top`,at:`left+10 top+10`,of:`#map`}}))}function N(){let t=e(_.get(`military`).find());t.selectAll(`:scope > g`).classed(`draggable`,!0),t.selectAll(`:scope > g > g`).call(d().subject(function(){let e=Q(this);return{x:e?.x??0,y:e?.y??0}}).on(`drag`,ue))}function P(){C.destroy(`regimentEditor`);let e=`<div id="regimentEditor" class="dialog">
    <style>
      #regimentEditor div.label {
        display: inline-block;
        width: 5.5em;
        padding: 0.3em 0;
      }

      #regimentEditor input[type="number"] {
        width: 5em;
      }
    </style>
    <div id="regimentBody" style="padding-bottom: 0.3em">
      <div style="padding-bottom: 0.2em">
        <button id="regimentType" data-tip="${O(k(`Regiment type (land or naval)`),k(`Click to change`))}"></button>
        <input
          id="regimentName"
          data-tip="${k(`Type to rename`)}"
          autocorrect="off"
          spellcheck="false"
          style="width: 13em"
        />
        ${y(`regimentNameSpeak`)}
        <i id="regimentNameRestore" data-tip="${k(`Reset to default`)}" class="icon-ccw pointer"></i>
      </div>
      <div data-tip="${k(`Regiment icon`)}" style="display: flex; align-items: center">
        <div class="label">${k(`Icon`)}:</div>
        <div id="regimentIcon" translate="no" style="font-size: 1.5em; width: 3.7em; display: flex"></div>
        <button id="regimentIconChange" style="padding: 0; width: 4.5em">${k(`Change`)}</button>
      </div>
      <div data-tip="${k(`Regiment tags (comma-separated)`)}">
        <div class="label">${k(`Tags`)}:</div>
        <input
          id="regimentTags"
          placeholder="${k(`Tags`)}"
          autocorrect="off"
          spellcheck="false"
          style="width: 13em"
        />
      </div>
      <div id="regimentComposition" class="table"></div>
    </div>
    <div id="regimentBottom">
      <button id="regimentAttack" data-tip="${k(`Attack foreign regiment`)}" class="icon-button-melee"></button>
      <button id="regimentAdd" data-tip="${k(`Create a new regiment or fleet`)}" class="icon-user-plus"></button>
      <button id="regimentSplit" data-tip="${k(`Split regiment into 2 separate ones`)}" class="icon-half"></button>
      <button
        id="regimentAttach"
        data-tip="${k(`Attach regiment to another one (include this regiment to another one)`)}"
        class="icon-attach"
      ></button>
      <button id="regimentToggleVisibility" data-tip="${k(`Toggle regiment visibility on the map`)}" class="icon-eye"></button>
      <button id="regimentRegenerateLegend" data-tip="${k(`Regenerate legend for this regiment`)}" class="icon-retweet"></button>
      ${b(`regimentLegend`,k(`Edit free text notes (legend)`))}
      <button
        id="regimentRemove"
        data-tip="${k(`Remove`)}"
        data-shortcut="Delete"
        class="icon-trash fastDelete"
      ></button>
    </div>
  </div>`;r(`dialogs`).insertAdjacentHTML(`beforeend`,e),r(`regimentNameRestore`).addEventListener(`click`,K),r(`regimentNameSpeak`).addEventListener(`click`,()=>S(r(`regimentName`).value)),r(`regimentType`).addEventListener(`click`,U),r(`regimentName`).addEventListener(`change`,W),r(`regimentIconChange`).addEventListener(`click`,re),r(`regimentTags`).addEventListener(`change`,G),r(`regimentAttack`).addEventListener(`click`,ie),r(`regimentToggleVisibility`).addEventListener(`click`,R),r(`regimentRegenerateLegend`).addEventListener(`click`,ce),r(`regimentLegend`).addEventListener(`click`,le),r(`regimentSplit`).addEventListener(`click`,J),r(`regimentAdd`).addEventListener(`click`,Y),r(`regimentAttach`).addEventListener(`click`,oe),r(`regimentRemove`).addEventListener(`click`,Z)}function F(){if(j)return pack.states[+j.dataset.state]?.military?.find(e=>e.i===+j.dataset.id)}function I(e){r(`regimentType`).className=e.n?`icon-anchor`:`icon-users`,r(`regimentName`).value=e.name,r(`regimentIcon`).innerHTML=c.html(e.icon??``),r(`regimentTags`).value=s.format(e.tags),r(`regimentToggleVisibility`).className=e.hidden?`icon-eye-off`:`icon-eye`;let t=r(`regimentComposition`);t.innerHTML=options.map.military.units.map(t=>`<div data-tip="${k(`{{unit}} number. Input to change`,{unit:A(t.name)})}">
        <div class="label">${A(t.name)}:</div>
        <input data-u="${t.name}" type="number" min=0 step=1 value="${u.getTroops(e.u[t.name])}">
        <i>${t.type}</i></div>`).join(``),t.insertAdjacentHTML(`beforeend`,`<div data-tip="${k(`Military power as the forces fight: units number multiplied by unit power and by upkeep`)}">
      <div class="label">${k(`Power`)}:</div>
      <span id="regimentPower"></span></div>`),t.querySelectorAll(`input`).forEach(e=>{e.addEventListener(`change`,q)}),L(e)}function L(e){let t=E(u.getUpkeep(e.state)*100);r(`regimentPower`).textContent=`${D(u.getTroops(u.getRegimentPower(e)))} (${t}% ${k(`upkeep`)})`}function R(){let e=F();e&&(e.hidden=!e.hidden,r(`regimentToggleVisibility`).className=e.hidden?`icon-eye-off`:`icon-eye`,_.draw(`military`),N(),j=t(j.id)??j,B(),v())}function z(){let t=F();if(!t||!j)return;let n=pack.states[+j.dataset.state].color,r=e(`#viewbox`).insert(`g`,()=>_.get(`military`).getEl()).attr(`id`,`regimentBase`).attr(`stroke`,`#000`).attr(`cursor`,`move`).html(`<style>
    #regimentBase {
      stroke-width: var(--px);
    }

    #regimentBase circle {
      r: calc(5 * var(--px));
    }

    #regimentBase .regimentDragLine {
      marker-end: url(#end-arrow);
      stroke: #333333;
      stroke-dasharray: calc(5 * var(--px));
      stroke-dashoffset: calc(1000 * var(--px));
      animation: regimentDragDash 80s linear backwards;
    }

    #rotationControl {
      r: calc(4 * var(--px));
      stroke-width: var(--px);
      pointer-events: all;
    }

    @keyframes regimentDragDash {
      to {
        stroke-dashoffset: 0;
      }
    }
    </style>`).on(`mouseenter`,()=>w(k(`Regiment base. Drag to re-base the regiment`),!0)).on(`mouseleave`,()=>w(``,!0));r.append(`line`).attr(`x1`,t.bx).attr(`y1`,t.by).attr(`x2`,t.x).attr(`y2`,t.y).attr(`class`,`regimentDragLine`),r.append(`circle`).attr(`cx`,t.bx).attr(`cy`,t.by).attr(`fill`,n??null).call(d().on(`drag`,de))}function B(){let t=F();t&&j&&(e(`#rotationControl`).remove(),e(j).append(`circle`).attr(`id`,`rotationControl`).attr(`cx`,`${h(t)/200}em`).attr(`fill`,`yellow`).attr(`stroke`,`black`).attr(`cursor`,`alias`).on(`mouseenter`,()=>w(k(`Drag to rotate the regiment`),!0)).on(`mouseleave`,()=>w(``,!0)).call(d().container(()=>_.get(`military`).getEl()).subject(e=>({x:e.x,y:e.y})).on(`drag`,V)))}function V(e){let t=F();if(!t||!j)return;let n=E(Math.atan2(e.y-t.y,e.x-t.x)*(180/Math.PI),2);u.rotate(t.state,t.i,n),j.setAttribute(`transform`,f(t))}function H(e,t){t.innerHTML=ne(e),t===j&&B()}function U(){let e=F();e&&j&&(u.setNaval(e.state,e.i,!e.n),r(`regimentType`).className=e.n?`icon-anchor`:`icon-users`,H(e,j))}function W(){let e=F();e&&j&&this.value.trim()&&(u.rename(e.state,e.i,this.value),j.dataset.name=e.name,H(e,j))}function G(){let e=F();e&&(s.set(e,this.value),this.value=s.format(e.tags))}function K(){let e=F();if(!e||!j)return;let t=pack.states[+j.dataset.state].military;u.rename(e.state,e.i,u.getName(e,t)),j.dataset.name=r(`regimentName`).value=e.name,H(e,j)}function re(){let e=F();e&&j&&a.IconPicker.open({current:e.icon??``,live:!0,onPick:t=>{t?u.setIcon(e.state,e.i,t):e.icon=t,r(`regimentIcon`).innerHTML=c.html(t),te(j.querySelector(`.regimentIcon`),e)}})}function q(){let e=this.dataset.u,t=F();if(!t||!j)return;let n=Object.fromEntries(Object.entries(t.u).map(([e,t])=>[e,u.getTroops(t)]));u.setUnits(t.state,t.i,{...n,[e]:Math.max(0,Math.round(+this.value||0))}),H(t,j),L(t),v()}function J(){let e=F();if(!e||!j)return;let t=+j.dataset.state,n;try{n=u.split(t,e.i,m())}catch{w(k(`Not enough forces to split`),!1,`error`);return}r(`regimentComposition`).querySelectorAll(`input`).forEach(t=>{t.value=String(u.getTroops(e.u[t.dataset.u]))}),H(e,j),L(e),p(pack.states[t].military.find(e=>e.i===n),t),v()}function Y(){let t=r(`regimentAdd`);t.classList.toggle(`pressed`),t.classList.contains(`pressed`)?(e(`#viewbox`).style(`cursor`,`crosshair`).on(`click`,X),w(k(`Click on map to create new regiment or fleet`),!0)):(T(),x())}function X(e){if(!j)return;let[t,n]=i(e,this);if(o.findCell(t,n)===void 0)return;let r=+j.dataset.state,a=u.add(r,t,n);p(pack.states[r].military.find(e=>e.i===a),r),v(),Y()}function ie(){let t=r(`regimentAttack`);t.classList.toggle(`pressed`),t.classList.contains(`pressed`)?(e(`#viewbox`).style(`cursor`,`crosshair`).on(`click`,ae),w(k(`Click on another regiment to initiate battle`),!0),e(_.get(`military`).find()).selectAll(`:scope > g`).classed(`draggable`,!1)):(T(),e(_.get(`military`).find()).selectAll(`:scope > g`).classed(`draggable`,!0),x())}async function ae(t){if(!j)return;let r=t.target.closest(`[data-layer=military] > g > g`);if(!r){w(k(`Please click on a regiment to attack`),!1,`error`);return}let i=+j.dataset.state,s=+r.dataset.state;if(r===j){w(k(`Regiment cannot attack itself`),!1,`error`);return}if(i===s){w(k(`Cannot attack fraternal regiment`),!1,`error`);return}let c=F(),d=pack.states[+r.dataset.state].military.find(e=>e.i===+r.dataset.id);if(!c||!d||!c.a||!d.a){w(k(`Regiment has no troops to battle`),!1,`error`);return}let f=(pack.cells.h[o.findCell(d.x,d.y)??-1]??20)<20,p=u.getUnitTypes(c).some(e=>e===`naval`||e===`aviation`);if(f&&!c.n&&!p){w(k(`Land troops cannot reach a fleet on the open sea`),!1,`error`);return}if(c.n&&!d.n&&!l.getShore([d.x,d.y])){w(k(`A fleet cannot reach troops away from the shore`),!1,`error`);return}c.px=c.x,c.py=c.y,d.px=d.x,d.py=d.y,ee(c,d.x,E(d.y-m(),2));let h=n().delay(300).duration(700).ease(g);e(`#map`).append(`text`).attr(`text-rendering`,`optimizeSpeed`).attr(`x`,window.innerWidth/2).attr(`y`,window.innerHeight/2).text(`⚔️`).attr(`font-size`,0).attr(`opacity`,1).attr(`dominant-baseline`,`central`).attr(`text-anchor`,`middle`).transition(h).attr(`font-size`,1e3).attr(`opacity`,.2).on(`end`,()=>a.BattleScreen.open(c,d)).remove(),T(),C.close(`regimentEditor`)}function oe(){let t=r(`regimentAttach`);t.classList.toggle(`pressed`),t.classList.contains(`pressed`)?(e(`#viewbox`).style(`cursor`,`crosshair`).on(`click`,se),w(k(`Click on another regiment to unite both regiments. The current regiment will be removed`),!0),e(_.get(`military`).find()).selectAll(`:scope > g`).classed(`draggable`,!1)):(T(),e(_.get(`military`).find()).selectAll(`:scope > g`).classed(`draggable`,!0),x())}function se(e){if(!j)return;let t=e.target.closest(`[data-layer=military] > g > g`);if(!t){w(k(`Please click on a regiment`),!1,`error`);return}let n=+t.dataset.state;if(t===j){w(k(`Cannot attach regiment to itself. Please click on another regiment`),!1,`error`);return}let r=F();if(!r)return;let i=pack.states[n].military.find(e=>e.i===+t.dataset.id);i&&(u.attach(+j.dataset.state,r.i,n,i.i),t.querySelector(`text.regimentTotal`).textContent=String(u.getTotal(i)),j.remove(),v(),C.close(`regimentEditor`),a.RegimentEditor.open(`#${t.id}`))}function ce(){if(!j)return;let e=pack.states[+j.dataset.state],t=F();t&&u.generateNote(t,e)}function le(){let e=F();e&&j&&a.NotesEditor.open({type:`regiment`,id:e.state,sub:e.i})}function Z(){C.confirm({title:k(`Remove`),message:k(`Are you sure you want to remove the regiment?`),confirm:k(`Remove`),onConfirm:()=>{if(!j)return;let e=F();e&&(u.remove(+j.dataset.state,e.i),j.remove(),v(),C.close(`regimentEditor`))}})}function ue(t){e(this).raise(),e(this.parentNode).raise();let n=Q(this);if(!n)return;let r=j===this?e(`#viewbox`).select(`g#regimentBase > line`):null;t.on(`drag`,function(e){let{x:t,y:i}=e;$(t,i)&&(u.move(n.state,n.i,t,i),this.setAttribute(`transform`,f(n)),r?.attr(`x2`,t).attr(`y2`,i))})}function de(t){let n=e(`#viewbox`).select(`g#regimentBase > line`),r=F();r&&(t.on(`drag`,function(e){this.setAttribute(`cx`,String(e.x)),this.setAttribute(`cy`,String(e.y)),n.attr(`x1`,String(e.x)).attr(`y1`,String(e.y))}),t.on(`end`,e=>{$(e.x,e.y)&&u.setBase(r.state,r.i,e.x,e.y)}))}var Q=e=>pack.states[+e.dataset.state]?.military?.find(t=>t.i===+e.dataset.id),$=(e,t)=>e>=0&&t>=0&&e<=options.map.graph.width&&t<=options.map.graph.height;function fe(){e(_.get(`debug`).find()).selectAll(`*`).remove(),e(`#rotationControl`).remove(),e(`#viewbox`).selectAll(`g#regimentBase`).remove();let t=e(_.get(`military`).find());t.selectAll(`:scope > g`).classed(`draggable`,!1),t.selectAll(`g>g`).call(d().on(`drag`,null)),r(`regimentAdd`).classList.remove(`pressed`),r(`regimentAttack`).classList.remove(`pressed`),r(`regimentAttach`).classList.remove(`pressed`),x(),j=null,C.destroy(`regimentEditor`)}var pe={open:M};export{pe as RegimentEditor};