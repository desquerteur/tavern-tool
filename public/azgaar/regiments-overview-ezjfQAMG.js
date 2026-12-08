import{B as e,a as t,i as n,o as r}from"./node-utils-DZOQ1SIg.js";import{t as i}from"./controllers-DGTxGFrH.js";import{t as a}from"./pack-generator-CjeUNDGn.js";import{Ft as o,g as s,lr as c}from"./options-model-Ddyd2UFR.js";import{t as l}from"./military-generator-DqiUJ635.js";import{F as u,t as d}from"./layers-Bb0MXkkc.js";import{t as f}from"./csv-B3baV9oF.js";import{D as p,f as m,o as h,s as g}from"./app-CdBUpbdM.js";import{a as _,i as v,o as y,r as b,t as x}from"./dialog-CpcABgC1.js";import{t as S}from"./state-B2hBYDzv.js";import{s as C,t as w}from"./tooltips-D6NWWMXO.js";import{l as T,u as E,x as D}from"./notices-BpFJHwDz.js";import{O,n as k,r as A,u as j}from"./index-DQlhR4J-.js";var M=`regimentsOverview`,N={my:`right top`,at:`right-10 top+10`,of:`svg`},P,F=[],I=v({dialogId:M,getData:H,onUpdate:W});function L(e){options.app.mode||(P=S.get(M,`filters`,()=>({stateId:-1,search:``})),P.search??=``,P.stateId??=-1,x.closeAll(`.stable`),d.show(`military`),e!==void 0&&(P.stateId=e),R(),K(),I.reset(),x.open(`regimentsOverview`,{title:A(`Regiments Overview`),width:`fit-content`,onClose:z,position:N}))}function R(){F=V(),x.destroy(`regimentsOverview`);let e=`<div id="${M}" class="dialog stable editorDialog">
      <style>
        #regimentsBody div.states > div { width: 5em }
      </style>
      <div id="regimentsBody" class="table" data-type="absolute">
        ${_({dialogId:M,columns:F})}
      </div>
      <div id="regimentsFilters" class="editorFilters">
        <label for="regimentsSearch" data-tip="${A(`Filter by name, state, or tag`)}">
          ${A(`Search`)}: <input id="regimentsSearch" type="search" />
        </label>
        <label for="regimentsFilter" data-tip="${A(`Select state`)}">
          ${A(`State`)}: <select id="regimentsFilter"></select>
        </label>
      </div>
      <div id="regimentsFooter" class="totalLine"></div>
      <div id="regimentsBottom" class="editorToolbar">
        <button id="regimentsOverviewRefresh" data-tip="${A(`Refresh`)}" class="icon-cw"></button>
        <button
          id="regimentsPercentage"
          data-tip="${A(`Toggle percentage / absolute values views`)}"
          class="icon-percent"
        ></button>
        <button id="regimentsAddNew" data-tip="${A(`Add`)}" class="icon-user-plus"></button>
        <button
          id="regimentsRecalculate"
          data-tip="${A(`Recalculate military forces of the selected state, or of all states`)}"
          class="icon-retweet"
        ></button>
        <button
          id="regimentsExport"
          data-tip="${A(`Save data as a CSV file`)}"
          class="icon-download"
        ></button>
      </div>
    </div>`;n(`dialogs`).insertAdjacentHTML(`beforeend`,e),n(`regimentsSearch`).value=P.search,h(M,I.reset),b({dialogId:M,columns:F,onUpdate:()=>x.update(M,{width:`fit-content`,position:N})});let t=n(`regimentsBody`);n(`regimentsOverviewRefresh`).addEventListener(`click`,U),n(`regimentsPercentage`).addEventListener(`click`,Y),n(`regimentsAddNew`).addEventListener(`click`,X),n(`regimentsRecalculate`).addEventListener(`click`,Q),n(`regimentsExport`).addEventListener(`click`,$),n(`regimentsSearch`).addEventListener(`input`,e=>{P.search=e.target.value,S.set(M,`filters`,P),I.reset()}),n(`regimentsFilter`).addEventListener(`change`,e=>{P.stateId=+e.target.value,S.set(M,`filters`,P),I.reset()}),t.addEventListener(`click`,async e=>{let t=e.target.closest(`.regimentVisibility`);if(t){let e=t.closest(`.states`),n=+e.dataset.s,r=+e.dataset.id,i=pack.states[n]?.military?.find(e=>e.i===r);i&&(i.hidden=!i.hidden,t.className=`regimentVisibility pointer ${i.hidden?`icon-eye-off`:`icon-eye`}`,d.draw(`military`));return}let n=e.target.closest(`[data-edit-regiment]`);n&&i.RegimentEditor.open(`#${n.dataset.editRegiment}`)})}function z(){n(`regimentsAddNew`).classList.contains(`pressed`)&&X(),x.destroy(`regimentsOverview`)}var B=e=>`unit:${e}`;function V(){let e=options.map.military.units.map(e=>({key:B(e.name),label:j(e.name.replace(/_/g,` `)),width:`5em`,mobileHidden:!0,tip:k(A(`{{unit}} units number`,{unit:e.name}),A(`Click to sort`)),sortBy:t=>t.regiment.u[e.name]||0}));return[{key:`color`,width:`1.2em`,permanent:!0},{key:`state`,label:A(`State`),width:`7em`,permanent:!0,sortBy:e=>e.state.name||``,sortType:`alpha`},{key:`emblem`,width:`1.2em`},{key:`name`,label:A(`Name`),width:`15em`,permanent:!0,sortBy:e=>e.regiment.name||``,sortType:`alpha`},...e,{key:`total`,label:A(`Total`),width:`5em`,defaultSort:`desc`,sortBy:e=>e.regiment.a,tip:k(A(`Total military personnel (not considering crew)`),A(`Click to sort`))},{key:`power`,label:A(`Power`),width:`5em`,sortBy:e=>l.getRegimentPower(e.regiment),tip:k(A(`Military power as the forces fight: units number multiplied by unit power and by upkeep`),A(`Click to sort`))},{key:`tags`,label:A(`Tags`),width:`10em`,hidden:!0,sortBy:e=>o.format(e.regiment.tags),sortType:`alpha`},{key:`visibility`,width:`1.4em`,sortBy:e=>+!!e.regiment.hidden,tip:A(`Toggle visibility`)},{key:`edit`,width:`1.4em`,permanent:!0}]}function H(){let e=[],t=P.search.toLowerCase().trim();for(let n of pack.states)if(n.i&&!n.removed&&n.military?.length&&(P.stateId===-1||n.i===P.stateId))for(let r of n.military)(!t||o.matches(t,r.name,r.tags,[n.name||``]))&&e.push({state:n,regiment:r});return g(M,e,F)}function U(){K(),I.refresh()}function W(e){let t=n(`regimentsBody`),r=t.dataset.type===`percentage`,i=Object.fromEntries(options.map.military.units.map(t=>[t.name,c(e.all.map(e=>e.regiment.u[t.name]||0))])),a=c(e.all.map(e=>e.regiment.a)),u=c(e.all.map(e=>l.getRegimentPower(e.regiment))),d=(e,t)=>`${Math.round(t?e/t*100:0)}%`,f=e.rows.map(({state:e,regiment:t})=>{let n=options.map.military.units.map(e=>{let n=t.u[e.name]||0;return`<div data-col="${B(e.name)}" data-tip="${A(`{{unit}} units number`,{unit:j(e.name)})}">${r?d(n,i[e.name]):l.getTroops(n)}</div>`}).join(``),c=`<span data-col="emblem" data-tip="${A(`Regiment's emblem`)}">${s.html(t.icon??``)}</span>`;return`<div class="states" data-id="${t.i}" data-s="${e.i}">
        <fill-box data-col="color" data-tip="${e.fullName}" fill="${e.color}" disabled></fill-box>
        <input data-col="state" data-tip="${e.fullName}" value="${e.name}" readonly />
        ${c}
        <input data-col="name" data-tip="${A(`Name`)}" value="${t.name}" readonly />
        ${n}
        <div data-col="total" data-tip="${A(`Total military personnel (not considering crew)`)}" style="font-weight:bold">${r?d(t.a,a):l.getTroops(t.a)}</div>
        <div data-col="power" data-tip="${A(`Military power as the forces fight: units number multiplied by unit power and by upkeep`)}">${r?d(l.getRegimentPower(t),u):O(l.getTroops(l.getRegimentPower(t)))}</div>
        <div data-col="tags">
          <input
            data-tip="${A(`Regiment tags (comma-separated)`)}"
            class="regimentTags"
            value="${o.format(t.tags)}"
            placeholder="${A(`Tags`)}"
            autocorrect="off"
            spellcheck="false"
          />
        </div>
        <span data-col="visibility" data-tip="${A(`Toggle visibility`)}" class="regimentVisibility pointer ${t.hidden?`icon-eye-off`:`icon-eye`}"></span>
        <span data-col="edit" data-tip="${A(`Edit Regiment`)}" data-edit-regiment="regiment${e.i}-${t.i}" class="icon-pencil pointer"></span>
      </div>`}).join(``);t.querySelectorAll(`:scope > .states`).forEach(e=>{e.remove()}),t.insertAdjacentHTML(`beforeend`,f);let p=n(`regimentsFooter`);p.innerHTML=`<div style="margin-left:4px">${A(`Regiments`)}:&nbsp;${e.all.length}</div>
    ${options.map.military.units.map(e=>`<div data-col="${B(e.name)}" style="margin-left:12px">${j(e.name)}:&nbsp;${O(l.getTroops(i[e.name]))}</div>`).join(``)}
    <div data-col="total" style="margin-left:12px">${A(`Total`)}:&nbsp;${O(l.getTroops(a))}</div>
    <div data-col="power" style="margin-left:12px">${A(`Power`)}:&nbsp;${O(l.getTroops(u))}</div>`,y(p,e,I.goto),t.querySelectorAll(`:scope > .states`).forEach(e=>{e.addEventListener(`mouseenter`,q),e.addEventListener(`mouseleave`,J)}),t.querySelectorAll(`.regimentTags`).forEach(e=>{e.addEventListener(`change`,G)}),x.update(M,{width:`fit-content`,position:N})}function G(){let e=this.closest(`.states`),t=Number(e.dataset.s),n=Number(e.dataset.id),r=pack.states[t]?.military?.find(e=>e.i===n);r&&(o.set(r,this.value),this.value=o.format(r.tags),P.search&&I.refresh())}function K(){P.stateId!==-1&&!pack.states.some(e=>e.i===P.stateId&&!e.removed)&&(P.stateId=-1);let e=n(`regimentsFilter`);e.options.length=0,e.options.add(new Option(A(`All`),`-1`,!1,P.stateId===-1)),pack.states.filter(e=>e.i&&!e.removed).sort((e,t)=>e.name>t.name?1:-1).forEach(t=>{e.options.add(new Option(t.name,String(t.i),!1,t.i===P.stateId))}),S.set(M,`filters`,P)}function q(t){let n=t.target,r=+n.dataset.s,i=+n.dataset.id;!options.app.mode&&r&&e(d.get(`military`).find()).select(`:scope > g > g#regiment${r}-${i}`).transition().duration(2e3).style(`fill`,`#ff0000`)}function J(t){let n=t.target,r=+n.dataset.s,i=+n.dataset.id;e(d.get(`military`).find()).select(`:scope > g > g#regiment${r}-${i}`).transition().duration(1e3).style(`fill`,null)}function Y(){let e=n(`regimentsBody`);e.dataset.type=e.dataset.type===`absolute`?`percentage`:`absolute`,I.refresh()}function X(){let r=n(`regimentsAddNew`);r.classList.toggle(`pressed`),r.classList.contains(`pressed`)?(e(`#viewbox`).style(`cursor`,`crosshair`).on(`click`,Z),C(A(`Click on map to create new regiment or fleet`),!0),t(`regimentAdd`)?.classList.add(`pressed`)):(w(),m(),U(),t(`regimentAdd`)?.classList.remove(`pressed`))}function Z(e){let t=P.stateId;if(t===-1){C(A(`Please select state from the list`),!1,`error`);return}let n=r(e,this),i=a.findCell(n[0],n[1]);if(i===void 0)return;let o=pack.cells.p[i][0],c=pack.cells.p[i][1],d=pack.states[t].military,f={a:0,cell:i,i:d.length?D(d).i+1:0,n:+(pack.cells.h[i]<20),u:{},x:o,y:c,bx:o,by:c,state:t,icon:s.glyph(`🛡️`),name:``,tags:[],t:0,s:0,type:``};f.name=l.getName(f,d),d.push(f),l.generateNote(f,pack.states[t]),u(f,t),X()}function Q(){p.openMilitaryRegeneration({stateId:P.stateId===-1?void 0:P.stateId})}function $(){let e=options.map.military.units.map(e=>e.name),{coordinates:t}=options.map.geography,{width:n,height:r}=options.map.graph,i=[`State`,`Id`,`Icon`,`Name`,...e.map(e=>j(e)),`Total`,`Power`,`Tags`,`X`,`Y`,`Latitude`,`Longitude`,`Base X`,`Base Y`,`Base Latitude`,`Base Longitude`],a=pack.states.filter(e=>e.i&&!e.removed).flatMap(i=>(i.military??[]).map(a=>[i.name,a.i,s.glyphText(a.icon??``)??a.icon,a.name,...e.map(e=>l.getTroops(a.u[e])),l.getTroops(a.a),l.getTroops(l.getRegimentPower(a)),o.format(a.tags),a.x,a.y,T(a.y,t,r,2),E(a.x,t,n,2),a.bx,a.by,T(a.by,t,r,2),E(a.bx,t,n,2)]));f.download(`Regiments`,i,a)}var ee={open:L,exportCsv:$};export{ee as RegimentsOverview};