import{t as e}from"./controllers-DGTxGFrH.js";import{Ft as t,g as n}from"./options-model-Ddyd2UFR.js";import{L as r,f as i,o as a,s as o}from"./app-CdBUpbdM.js";import{K as s,t as c}from"./layers-Bb0MXkkc.js";import{t as l}from"./csv-B3baV9oF.js";import{a as u,i as d,o as f,r as p,t as m}from"./dialog-CpcABgC1.js";import{t as h}from"./state-B2hBYDzv.js";import{n as g,t as _}from"./highlight-BzoqaLUR.js";import{m as v}from"./zoom-DkacNm9C.js";import{t as y}from"./tooltips-D6NWWMXO.js";import{l as b,u as x}from"./notices-BpFJHwDz.js";import{n as S,p as C,r as w}from"./index-DQlhR4J-.js";import{a as T,i as E}from"./node-utils-DZOQ1SIg.js";var D=`markersOverview`,O=[`Id`,`Type`,`Icon`,`Name`,`Note`,`State`,`Culture`,`X`,`Y`,`Latitude`,`Longitude`,`Tags`],k={my:`right top`,at:`right-10 top+10`,of:`svg`},A,j=[{key:`name`,label:w(`Marker`),width:`18em`,permanent:!0,sortBy:e=>e.name||``,sortType:`alpha`},{key:`type`,label:w(`Type`),width:`10em`,sortBy:e=>e.type||``,sortType:`alpha`},{key:`tags`,label:w(`Tags`),width:`10em`,hidden:!0,sortBy:e=>t.format(e.tags),sortType:`alpha`},{key:`pin`,label:w(`Pin`),width:`1.4em`},{key:`lock`,label:w(`Lock`),width:`1.4em`},{key:`edit`,width:`1.4em`},{key:`locate`,width:`1.4em`},{key:`remove`,width:`1.4em`,permanent:!0}],M=d({dialogId:D,getData:B,onUpdate:H});function ee(){options.app.mode||(A=h.get(D,`filters`,()=>({search:``,state:``,culture:``,type:``})),m.closeAll(`#${D}, .stable`),c.show(`markers`),te(),M.reset(),m.open(D,{title:w(`Markers Overview`),onClose:F,position:k}))}function te(){m.destroy(D);let t=`
    <div id="${D}" class="dialog stable editorDialog">
      <style>
        #${D} #markerTypeSelectorWrapper { position: relative }
        #${D} #markerTypeSelectMenu { display: none }
        #${D} #markerTypeSelectMenu.visible {
          display: block;
          position: absolute;
          height: 250px;
          width: 170px;
          overflow-y: scroll;
          bottom: 100%;
          left: 0;
          background: white;
        }
        #${D} #markerTypeSelectMenu > button { display: block; width: 100%; border: 1px solid #ddd; margin-bottom: 1px }
        #${D} #markerTypeSelectMenu > button:hover { background: #ccc }
      </style>
      ${u({dialogId:D,columns:j})}
      <div id="markersBody" class="table"></div>
      <div id="markersFilters" style="width: 100%; display:flex; gap:.2em; padding:0.5em 0; flex-direction:column; font-size:smaller">
        <select id="markersFilterState" data-tip="${w(`Show only markers located in the selected state`)}"></select>
        <select id="markersFilterCulture" data-tip="${w(`Show only markers located in the selected culture`)}"></select>
        <select id="markersFilterType" data-tip="${w(`Show only markers of the selected type`)}"></select>
        <label for="markersSearch" data-tip="${w(`Filter by name, type, or tag`)}">${w(`Search`)}: <input id="markersSearch" type="search" /></label>
      </div>
      <div id="markersFooter" class="totalLine">
        <div data-tip="${w(`Markers number`)}">
          ${w(`Markers`)}: ${w(`{{- shown}} of {{- total}}`,{shown:`<span id="markersFooterNumber">0</span>`,total:`<span id="markersFooterTotal">0</span>`})}
        </div>
      </div>
      <div id="markersBottom">
        <button id="markersOverviewRefresh" data-tip="${w(`Refresh`)}" class="icon-cw"></button>
        <button id="markersRegenerate" data-tip="${w(`Regenerate unlocked markers`)}" class="icon-shuffle"></button>
        <span id="markerTypeSelectorWrapper">
          <button id="markerTypeSelector" data-tip="${w(`Select marker type for newly added markers.`)}" style="font-size: 0.7em">❓</button>
          <div id="markerTypeSelectMenu"></div>
        </span>
        <button
          id="markersAddFromOverview"
          data-tip="${S(w(`Add`),w(`Hold Shift to add multiple`))}"
          class="icon-plus"
        ></button>
        <button id="markersGenerationConfig" data-tip="${w(`Config markers generation options`)}" class="icon-cog"></button>
        <button id="markersRemoveAll" data-tip="${w(`Remove all unlocked markers`)}" class="icon-trash"></button>
        <button id="markersExport" data-tip="${w(`Save data as a CSV file`)}" class="icon-download"></button>
        <button id="markersImport" data-tip="${w(`Upload data from a CSV file`)}" class="icon-upload"></button>
      </div>
  </div>`;E(`dialogs`).insertAdjacentHTML(`beforeend`,t),E(`${D}Header`).querySelector(`[data-col="pin"]`).innerHTML=`<span id="markersInverPin" style="color:#6e5e66" data-tip="${w(`Click to invert pin state for all markers`)}" class="icon-pin pointer"></span>`,E(`${D}Header`).querySelector(`[data-col="lock"]`).innerHTML=`<span id="markersInverLock" style="color:#6e5e66" data-tip="${w(`Click to invert lock state for all markers`)}" class="icon-lock pointer"></span>`,a(D,M.reset),p({dialogId:D,columns:j,onUpdate:()=>m.update(D,{position:k})}),E(`markersBody`).addEventListener(`click`,z),E(`markersInverPin`).addEventListener(`click`,K),E(`markersInverLock`).addEventListener(`click`,q),E(`markersOverviewRefresh`).addEventListener(`click`,M.refresh),E(`markersRegenerate`).addEventListener(`click`,I),E(`markerTypeSelector`).addEventListener(`click`,Q),E(`markersAddFromOverview`).addEventListener(`click`,()=>void e.MarkerCreator.toggle()),E(`markersGenerationConfig`).addEventListener(`click`,()=>void e.MarkersSettings.open()),E(`markersRemoveAll`).addEventListener(`click`,oe),E(`markersExport`).addEventListener(`click`,$),E(`markersImport`).addEventListener(`click`,()=>l.pick(ce)),E(`markersSearch`).addEventListener(`input`,V),E(`markersFilterState`).addEventListener(`change`,V),E(`markersFilterCulture`).addEventListener(`change`,V),E(`markersFilterType`).addEventListener(`change`,V),L(),P()}function N(e,t,n,r=``){e.innerHTML=``,e.add(new Option(t,``));for(let{value:t,label:r}of n)e.add(new Option(r,t));let i=r&&n.some(e=>e.value===r)?r:``;return e.value=i,i}function P(){let e=pack.states.filter(e=>!e.removed).map(e=>({value:String(e.i),label:e.fullName||e.name}));A.state=N(E(`markersFilterState`),w(`All states`),e,A.state);let t=pack.cultures.filter(e=>!e.removed).map(e=>({value:String(e.i),label:e.name}));A.culture=N(E(`markersFilterCulture`),w(`All cultures`),t,A.culture);let n=[...new Set(pack.markers.map(e=>e.type))].sort().map(e=>({value:e,label:e}));A.type=N(E(`markersFilterType`),w(`All types`),n,A.type),E(`markersSearch`).value=A.search,h.set(D,`filters`,A)}function F(){T(`addMarker`)?.classList.remove(`pressed`),T(`markerAdd`)?.classList.remove(`pressed`),i(),y(),m.destroy(D)}function I(){r.regenerate(),c.draw(`markers`),P(),M.refresh()}function L(){let e=E(`markerTypeSelectMenu`);e.innerHTML=``,[{type:`empty`,icon:n.glyph(`❓`)},...r.getConfig()].forEach(({icon:t,type:n})=>{let r=document.createElement(`button`);r.innerHTML=`${R(t)} ${n}`,e.appendChild(r),r.addEventListener(`click`,()=>{E(`markerTypeSelector`).innerHTML=R(t),E(`addedMarkerType`).value=n,ie(),Q()})})}function R(e){return`<span style="display: inline-flex; font-size: 1.2em; vertical-align: middle">${n.html(e)}</span>`}function z(e){let t=e.target,n=+t.closest(`.states`).dataset.id;if(t.classList.contains(`icon-pencil`))return void J(n);if(t.classList.contains(`icon-target`))return void Y(n);if(t.classList.contains(`icon-pin`))return void X(t,n);if(t.classList.contains(`locks`))return void Z(t,n);if(t.classList.contains(`icon-trash-empty`))return void ne(n)}function B(){let e=[...pack.markers],n=A.search.toLowerCase().trim();if(n&&(e=e.filter(e=>t.matches(n,e.name,e.tags,[e.type]))),A.state!==``){let t=+A.state;e=e.filter(e=>pack.cells.state[e.cell]===t)}if(A.culture!==``){let t=+A.culture;e=e.filter(e=>pack.cells.culture[e.cell]===t)}A.type!==``&&(e=e.filter(e=>e.type===A.type));let r=!!n||A.state!==``||A.culture!==``||A.type!==``;return G(e,r),o(D,e,j)}function V(){A.search=E(`markersSearch`).value,A.state=E(`markersFilterState`).value,A.culture=E(`markersFilterCulture`).value,A.type=E(`markersFilterType`).value,h.set(D,`filters`,A),M.reset()}function H(e){let r=e.rows.map(({i:e,type:r,icon:i,iconFill:a,iconStroke:o,name:s,pinned:c,lock:l,tags:u})=>`
        <div class="states" data-id=${e} data-name="${C(s||``)}" data-type="${r}">
          <div data-col="name" data-tip="${w(`Marker name`)}">${C(s||``)}</div>
          <div data-col="type">
            <span data-tip="${w(`Marker icon`)}" style="display: inline-flex; width: 1.2em">${n.html(i,{fill:a,stroke:o})}</span>
            <span data-tip="${w(`Marker type`)}">${r}</span>
          </div>
          <div data-col="tags">
            <input
              data-tip="${w(`Tags (comma-separated)`)}"
              class="markerTags"
              value="${t.format(u)}"
              placeholder="${w(`Tags`)}"
              autocorrect="off"
              spellcheck="false"
            />
          </div>
          <span data-col="pin" data-tip="${w(`Pin marker (display only pinned markers)`)}" class="icon-pin ${c?``:`inactive`} pointer"></span>
          <span data-col="lock" class="locks pointer ${l?`icon-lock`:`icon-lock-open inactive`}" data-lock-tip></span>
          <span data-col="edit" data-tip="${w(`Edit Marker`)}" class="icon-pencil"></span>
          <span data-col="locate" data-tip="${w(`Locate on map`)}" class="icon-target"></span>
          <span data-col="remove" data-tip="${w(`Remove`)}" class="icon-trash-empty"></span>
        </div>`).join(``),i=E(`markersBody`);i.innerHTML=r,i.querySelectorAll(`input.markerTags`).forEach(e=>void e.addEventListener(`change`,U)),E(`markersFooterNumber`).textContent=String(e.all.length),E(`markersFooterTotal`).textContent=String(pack.markers.length),f(E(`markersFooter`),e,M.goto),m.update(D,{position:k})}function U(){let e=this.closest(`.states`),n=Number(e.dataset.id),r=pack.markers.find(e=>e.i===n);r&&(t.set(r,this.value),this.value=t.format(r.tags),A.search&&M.refresh())}var W=``;function G(e,t){let n=t?e.map(e=>e.i):null,r=n?n.join(`,`):``;r!==W&&(W=r,s(n),c.draw(`markers`))}function K(){for(let e of pack.markers)r.setPinned(e.i,!e.pinned);c.draw(`markers`),M.refresh()}function q(){for(let e of pack.markers)r.setLocked(e.i,!e.lock);M.refresh()}function J(t){let n=pack.markers.find(e=>e.i===t);if(!n)return;let{x:r,y:i}=n;v(r,i,8,2e3),e.MarkersEditor.open(t)}function Y(e){let t=pack.markers.find(t=>t.i===e);if(!t)return;let{x:n,y:r}=t;v(n,r,8,2e3);let i=T(`marker${e}`);i?g(i):_({x:n-15,y:r-15,width:30,height:30})}function X(e,t){let n=pack.markers.find(e=>e.i===t);n&&(r.setPinned(t,!n.pinned),e.classList.toggle(`inactive`),c.draw(`markers`))}function Z(e,t){let n=pack.markers.find(e=>e.i===t);n&&(r.setLocked(t,!n.lock),e.className=n.lock?`locks pointer icon-lock`:`locks pointer icon-lock-open inactive`)}function ne(e){m.confirm({title:w(`Remove`),message:S(w(`Are you sure you want to remove this marker?`),w(`This action cannot be reverted`)),confirm:w(`Remove`),onConfirm:()=>ae(e)})}function Q(){E(`markerTypeSelectMenu`).classList.toggle(`visible`)}function re(){e.MarkerCreator.toggle()}function ie(){E(`markersAddFromOverview`).classList.contains(`pressed`)||re()}function ae(e){pack.markers=pack.markers.filter(t=>t.i!==e),T(`marker${e}`)?.remove(),M.refresh()}function oe(){m.confirm({title:w(`Remove all markers`),message:S(w(`Are you sure you want to remove all non-locked markers?`),w(`This action cannot be reverted`)),confirm:w(`Remove all`),onConfirm:se})}function se(){pack.markers=pack.markers.filter(({i:e,lock:t})=>t?!0:(T(`marker${e}`)?.remove(),!1)),M.refresh()}function $(){let{coordinates:e}=options.map.geography,r=pack.markers.map(r=>{let{i,type:a,icon:o,x:s,y:c,cell:l}=r,u=pack.states[pack.cells.state[l]],d=pack.cultures[pack.cells.culture[l]];return[i,a,n.glyphText(o)??o,r.name,r.note,u?u.fullName||u.name:``,d?.name,s,c,b(c,e,options.map.graph.height,2),x(s,e,options.map.graph.width,2),t.format(r.tags)]});l.download(`Markers`,O,r)}async function ce(n){let i=e=>pack.markers.find(t=>t.i===e);await e.CsvUpload.update(n,O,{find:i,text:[`Type`,`Name`,`Tags`]},(e,n)=>{let a=i(e);n.apply(`Name`,e=>r.rename(a.i,e),a.name),n.apply(`Type`,e=>r.setType(a.i,e),a.type),n.assign(`Tags`,e=>t.set(a,e),t.format(a.tags))})&&(c.draw(`markers`),M.refresh())}var le={open:ee,exportCsv:$};export{le as MarkersOverview};