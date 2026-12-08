import{B as e,a as t,f as n,i as r,o as i}from"./node-utils-DZOQ1SIg.js";import{t as a}from"./controllers-DGTxGFrH.js";import{n as o}from"./named-places-D3deIRJp.js";import{$ as s,Ft as c,Gt as l,Mn as u,Rn as d,Z as f,et as p,gn as m,k as ee,rt as h,v as te}from"./options-model-Ddyd2UFR.js";import{o as ne,t as re}from"./pack-generator-CjeUNDGn.js";import{o as g,s as _}from"./units-Dzz0qx4y.js";import{t as ie}from"./drag-DBsoJCzI.js";import{dt as ae,jt as oe,n as se,t as v}from"./layers-Bb0MXkkc.js";import{t as y}from"./csv-B3baV9oF.js";import{n as b}from"./development-view-BFfCsb60.js";import{a as ce,i as le,o as ue,r as de,s as fe,t as x}from"./dialog-CpcABgC1.js";import{H as pe,f as me,o as he,s as ge,x as _e}from"./app-CdBUpbdM.js";import{t as ve}from"./highlighting-C4S1jx9p.js";import{t as S}from"./state-B2hBYDzv.js";import{n as ye}from"./highlight-BzoqaLUR.js";import{s as C,t as be}from"./tooltips-D6NWWMXO.js";import{b as xe,s as w}from"./notices-BpFJHwDz.js";import{D as T,O as E,f as D,h as Se,n as O,r as k}from"./index-DQlhR4J-.js";var A=`culturesEditor`;function j(e){let t=P[e.i],n=s.ofCulture(e),r=[k(`Heartland: {{level}}, {{era}}`,{level:T(n),era:b(n)}),t===void 0?``:k(`People's average: {{level}}, {{era}}`,{level:T(t),era:b(t)})];return e.i?`<div data-col="development">
    <input data-tip="${O(k(`Development at the culture's center, 1–100`),...r,k(`Regenerate development in the Development Editor to apply`))}" class="cultureDevelopment" type="number" min="1" max="100" step="1" value="${e.development??33}" />
  </div>`:t===void 0?`<div class="placeholder" data-col="development"></div>`:`<div data-tip="${O(...r)}" data-col="development">${T(t)}</div>`}var Ce=`Cultures`,M={my:`right top`,at:`right-10 top+10`,of:`svg`},N,P=[],F=[`Id`,`Name`,`Ancestry`,`Color`,`Cells`,`Expansionism`,`Development`,`Type`,`Area`,`Population`,`Namesbase`,`Emblems Shape`,`Origins`,`Tags`],I=[{key:`color`,width:`1.2em`,permanent:!0},{key:`name`,label:k(`Culture`),width:`10em`,permanent:!0,sortBy:e=>e.name||``,sortType:`alpha`},{key:`ancestry`,label:k(`Ancestry`),width:`7.5em`,mobileHidden:!0,sortBy:e=>e.ancestry||``,sortType:`alpha`},{key:`type`,label:k(`Type`),width:`7.5em`,mobileHidden:!0,sortBy:e=>e.type||``,sortType:`alpha`},{key:`base`,label:k(`Namesbase`),width:`9em`,mobileHidden:!0,sortBy:e=>l.all.find(({id:t})=>t===e.base)?.name??``,sortType:`alpha`},{key:`cells`,label:k(`Cells`),width:`5em`,hidden:!0,sortBy:e=>e.cells||0},{key:`expansionism`,label:k(`Expansion`),width:`5em`,hidden:!0,mobileHidden:!0,sortBy:e=>e.expansionism||0},{key:`area`,label:k(`Area`),width:`7em`,mobileHidden:!0,sortBy:e=>e.area||0},{key:`population`,label:k(`Population`),width:`6em`,defaultSort:`desc`,sortBy:e=>(e.rural||0)*options.map.units.population.scale+(e.urban||0)*options.map.units.population.scale*options.map.units.population.urbanization.rate},{key:`development`,label:k(`Development`),width:`7.5em`,hidden:!0,mobileHidden:!0,tip:k(`Development at the culture's center, 1–100; the heartland and the people's average in the tip`),sortBy:e=>e.i?e.development??33:P[0]??-1},{key:`emblems`,label:k(`Emblems`),width:`7em`,hidden:!0,mobileHidden:!0,sortBy:e=>e.shield||``,sortType:`alpha`},{key:`tags`,label:k(`Tags`),width:`9em`,hidden:!0,sortBy:e=>c.format(e.tags),sortType:`alpha`},{key:`note`,width:`1.1em`},{key:`locate`,width:`1.1em`},{key:`lock`,width:`1.1em`},{key:`remove`,width:`1.4em`,permanent:!0}];function we(){let e=N?.search?.toLowerCase().trim(),t=pack.cultures.filter(e=>!e.removed);return e?t.filter(t=>c.matches(e,t.name,t.tags,[t.ancestry,t.type])):t}var L=le({dialogId:A,getData:()=>(P=s.getAverages(pack.cells.culture),ge(A,we(),I)),onUpdate:De});function R(){options.app.mode||(N=S.get(A,`filters`,()=>({search:``})),x.closeAll(`#${A}, .stable`),v.show(`cultures`),v.hide(`states`,`biomes`),v.hide(`religions`,`provinces`),Ee(),B(),J(),L.reset(),x.open(A,{title:k(`Cultures Editor`),width:`fit-content`,onClose:Ze,position:M}))}function Te(){N.search=r(`culturesSearch`).value,S.set(A,`filters`,N),L.reset()}function Ee(){let e=pack.cultures.some(e=>e.i&&!e.removed&&!!e.ancestry?.trim()),t=I.find(e=>e.key===`ancestry`);t&&(t.hidden=!e),x.destroy(`culturesEditor`);let n=`<div id="culturesEditor" class="dialog stable editorDialog">
    <style>
      #culturesEditor .totalLine > div {
        margin-left: 12px;
      }
    </style>
    <div id="culturesBody" class="table" data-type="absolute">${ce({dialogId:A,columns:I})}</div>
    <div id="culturesFilters" data-tip="${k(`Apply a filter`)}" class="editorFilters">
      <label for="culturesSearch" data-tip="${k(`Filter by name, ancestry, type, or tag`)}">
        ${k(`Search`)}: <input id="culturesSearch" type="search" />
      </label>
    </div>

    <div id="culturesFooter" class="totalLine">
      <div data-tip="${k(`Cultures number`)}">${k(`Cultures`)}:&nbsp;<span id="culturesFooterCultures">0</span></div>
      <div data-tip="${k(`Number of land cells`)}" data-col="cells">${k(`Cells`)}:&nbsp;<span id="culturesFooterCells">0</span></div>
      <div data-tip="${k(`Total land area`)}" data-col="area">${k(`Land area`)}:&nbsp;<span id="culturesFooterArea">0</span></div>
      <div data-tip="${k(`Total population`)}" data-col="population">${k(`Population`)}:&nbsp;<span id="culturesFooterPopulation">0</span></div>
    </div>

    <div id="culturesBottom" class="editorToolbar">
      <button id="culturesEditorRefresh" data-tip="${k(`Refresh`)}" class="icon-cw"></button>
      <button id="culturesEditStyle" data-tip="${k(`Edit style in Style Editor`)}" class="icon-adjust"></button>
      <button id="culturesLegend" data-tip="${k(`Toggle Legend box`)}" class="icon-list-bullet"></button>
      <button id="culturesPercentage" data-tip="${k(`Toggle percentage / absolute values views`)}" class="icon-percent"></button>
      <button id="culturesHeirarchy" data-tip="${k(`Cultures tree`)}" class="icon-sitemap"></button>
      <button id="culturesManually" data-tip="${k(`Manually re-assign cultures`)}" class="icon-brush"></button>
      <button id="culturesEditNamesBase" data-tip="${k(`Edit a database used for names generation`)}" class="icon-font"></button>
      <button id="culturesAdd" data-tip="${O(k(`Add`),k(`Hold Shift to add multiple`))}" class="icon-plus"></button>
      <button id="culturesExport" data-tip="${k(`Save data as a CSV file`)}" class="icon-download"></button>
      <button id="culturesImport" data-tip="${k(`Upload data from a CSV file`)}" class="icon-upload"></button>
      <button id="culturesRecalculate" data-tip="${k(`Recalculate cultures based on current values of growth-related attributes`)}" class="icon-retweet"></button>
      <span
        data-tip="${k(`Allow culture centers, expansion and type changes to take an immediate effect`)}"
        class="editorToolbarPanel"
        style="display: inline-flex"
      >
        ${pe(`culturesAutoChange`,`<i>${k(`auto-apply changes`)}</i>`)}
      </span>
    </div>
  </div>`;r(`dialogs`).insertAdjacentHTML(`beforeend`,n),r(`culturesSearch`).value=N.search,r(`culturesSearch`).addEventListener(`input`,Te),he(A,L.reset),ve(A,({cellId:e})=>pack.cells.culture[e]),r(`culturesEditorRefresh`).addEventListener(`click`,z),de({dialogId:A,columns:I,onUpdate:()=>x.update(A,{width:`fit-content`,position:M})}),r(`culturesEditStyle`).addEventListener(`click`,()=>void a.StyleEditor.open(`cultures`)),r(`culturesLegend`).addEventListener(`click`,Ge),r(`culturesPercentage`).addEventListener(`click`,Y),r(`culturesHeirarchy`).addEventListener(`click`,X),r(`culturesRecalculate`).addEventListener(`click`,()=>Z(!0)),r(`culturesManually`).addEventListener(`click`,Ke),r(`culturesEditNamesBase`).addEventListener(`click`,()=>a.NamesbasesOverview.open()),r(`culturesAdd`).addEventListener(`click`,Je),r(`culturesExport`).addEventListener(`click`,Xe),r(`culturesImport`).addEventListener(`click`,()=>y.pick($e))}function z(){B(),L.refresh(),J()}function B(){let{cells:e,cultures:t,burgs:n}=pack;t.forEach(e=>{e.cells=e.area=e.rural=e.urban=0});for(let r of e.i){if(e.h[r]<20)continue;let i=e.culture[r];t[i].cells+=1,t[i].area+=e.area[r],t[i].rural+=e.pop[r];let a=e.burg[r];a&&(t[i].urban+=n[a].population)}}function De(e){let t=_(),n=``,i=0,a=0;for(let t of e.all)i+=g(t.area??0),a+=T((t.rural??0)*options.map.units.population.scale+(t.urban??0)*options.map.units.population.scale*options.map.units.population.urbanization.rate);for(let r of e.rows){let e=g(r.area??0),i=(r.rural??0)*options.map.units.population.scale,a=(r.urban??0)*options.map.units.population.scale*options.map.units.population.urbanization.rate,o=T(i+a),s=O(`${k(`Total population`)}: ${E(o)}`,`${k(`Rural population`)}: ${E(i)}`,`${k(`Urban population`)}: ${E(a)}`,k(`Click to edit`));r.i?n+=`<div
        class="states"
        data-id="${r.i}"
        data-name="${r.name}"
        data-ancestry="${r.ancestry||``}"
        data-color="${r.color}"
        data-cells="${r.cells}"
        data-area="${e}"
        data-population="${o}"
        data-base="${r.base}"
        data-type="${r.type}"
        data-expansionism="${r.expansionism}"
        data-emblems="${r.shield}"
      >
        <fill-box fill="${r.color}" data-col="color"></fill-box>
        <div data-col="name">
          <input data-tip="${O(k(`Name`),k(`Click and type to change`))}" class="cultureName"
            value="${r.name}" autocorrect="off" spellcheck="false" />
          <span data-tip="${k(`Regenerate culture name`)}" class="icon-cw hiddenIcon" style="visibility: hidden"></span>
        </div>
        <div data-col="ancestry">
          <input data-tip="${O(k(`Ancestry`),k(`Culture ancestry or race`),k(`Click and type to change`))}" class="cultureAncestry"
            value="${r.ancestry||``}" autocorrect="off" spellcheck="false" />
        </div>
        <select data-tip="${O(k(`Culture type`),k(`Defines growth model`),k(`Click to change`))}"
          class="cultureType" data-col="type">${V(r.type)}</select>
        <div data-col="base">
          <span data-tip="${k(`Click to re-generate names for burgs with this culture assigned`)}" class="icon-arrows-cw"></span>
          <select data-tip="${O(k(`Culture namesbase`),k(`Click to change`),k(`Click on arrows to re-generate names`))}"
            class="cultureBase">${H(r.base)}</select>
        </div>
        <div data-col="cells">
          <span data-tip="${k(`Number of cells`)}" class="icon-check-empty"></span>
          <div data-tip="${k(`Number of cells`)}" class="cultureCells">${r.cells}</div>
        </div>
        <div data-col="expansionism">
          <span data-tip="${O(k(`Culture expansionism`),k(`Defines competitive size`))}" class="icon-resize-full"></span>
          <input
            data-tip="${O(k(`Culture expansionism`),k(`Defines competitive size`),k(`Click to change, then click Recalculate to apply`))}"
            class="cultureExpan"
            type="number"
            min="0"
            max="99"
            step=".1"
            value=${r.expansionism}
          />
        </div>
        <div data-col="area">
          <span data-tip="${k(`Culture area`)}" class="icon-map-o"></span>
          <div data-tip="${k(`Culture area`)}" class="cultureArea">${E(e)} ${t}</div>
        </div>
        <div data-col="population">
          <span data-tip="${s}" class="icon-male"></span>
          <div data-tip="${s}" class="culturePopulation pointer">${E(o)}</div>
        </div>
        ${j(r)}
        <div data-col="emblems">${U(h.isDiversiform,r.shield)}</div>
        <div data-col="tags">
          <input data-tip="${O(k(`Culture tags`),k(`Click and type to change`))}" class="cultureTags"
            value="${c.format(r.tags)}" autocorrect="off" spellcheck="false" />
        </div>
        ${_e(k(`Edit free text notes (legend)`))}
        <span data-col="locate" data-tip="${k(`Locate on map`)}" class="icon-target"></span>
        <span data-col="lock" data-tip="${k(`Lock`)}" class="icon-lock${r.lock?``:`-open`}"></span>
        <span data-col="remove" data-tip="${k(`Remove`)}" class="icon-trash-empty"></span>
      </div>`:n+=`<div
          class="states"
          data-id="${r.i}"
          data-name="${r.name}"
          data-color=""
          data-cells="${r.cells}"
          data-area="${e}"
          data-population="${o}"
          data-base="${r.base}"
          data-type=""
          data-expansionism=""
          data-emblems="${r.shield}"
        >
          <svg width="11" height="11" class="placeholder" data-col="color"></svg>
          <div data-col="name">
            <input data-tip="${O(k(`Neutral culture name`),k(`Click and type to change`))}" class="cultureName italic"
              value="${r.name}" autocorrect="off" spellcheck="false" />
            <span class="icon-cw placeholder"></span>
          </div>
          <div data-col="ancestry"></div>
          <select class="cultureType placeholder" data-col="type">${V(r.type)}</select>
          <div data-col="base">
            <span data-tip="${k(`Click to re-generate names for burgs with this culture assigned`)}" class="icon-arrows-cw"></span>
            <select data-tip="${O(k(`Culture namesbase`),k(`Click to change`),k(`Click on arrows to re-generate names`))}"
              class="cultureBase">${H(r.base)}</select>
          </div>
          <div data-col="cells">
            <span data-tip="${k(`Number of cells`)}" class="icon-check-empty"></span>
            <div data-tip="${k(`Number of cells`)}" class="cultureCells">${r.cells}</div>
          </div>
          <div data-col="expansionism">
            <span class="icon-resize-full placeholder"></span>
            <input class="cultureExpan placeholder" type="number" />
          </div>
          <div data-col="area">
            <span data-tip="${k(`Culture area`)}" class="icon-map-o"></span>
            <div data-tip="${k(`Culture area`)}" class="cultureArea">${E(e)} ${t}</div>
          </div>
          <div data-col="population">
            <span data-tip="${s}" class="icon-male"></span>
            <div data-tip="${s}" class="culturePopulation pointer">${E(o)}</div>
          </div>
          ${j(r)}
          <div data-col="emblems">${U(h.isDiversiform,r.shield)}</div>
          <div data-col="tags"></div>
          <div data-col="note"></div>
          <div data-col="locate"></div>
          <div data-col="lock"></div>
          <div data-col="remove"></div>
        </div>`}let o=r(`culturesBody`);o.querySelectorAll(`:scope > .states`).forEach(e=>{e.remove()}),o.insertAdjacentHTML(`beforeend`,n),r(`culturesFooterCultures`).innerHTML=String(pack.cultures.filter(e=>e.i&&!e.removed).length),r(`culturesFooterCells`).innerHTML=String(pack.cells.h.filter(e=>e>=20).length),r(`culturesFooterArea`).innerHTML=`${E(i)} ${t}`,r(`culturesFooterPopulation`).innerHTML=E(a),r(`culturesFooterArea`).dataset.area=String(i),r(`culturesFooterPopulation`).dataset.population=String(a),ue(r(`culturesFooter`),e,L.goto),r(`culturesBody`).querySelectorAll(`:scope > div.states`).forEach(e=>{e.addEventListener(`mouseenter`,K),e.addEventListener(`mouseleave`,q)}),r(`culturesBody`).querySelectorAll(`fill-box`).forEach(e=>void e.addEventListener(`click`,Oe)),r(`culturesBody`).querySelectorAll(`div > input.cultureName`).forEach(e=>void e.addEventListener(`input`,ke)),r(`culturesBody`).querySelectorAll(`div > input.cultureAncestry`).forEach(e=>void e.addEventListener(`input`,Ae)),r(`culturesBody`).querySelectorAll(`div > input.cultureTags`).forEach(e=>void e.addEventListener(`change`,je)),r(`culturesBody`).querySelectorAll(`div > span.icon-cw`).forEach(e=>void e.addEventListener(`click`,Me)),r(`culturesBody`).querySelectorAll(`div > input.cultureExpan`).forEach(e=>void e.addEventListener(`change`,Ne)),r(`culturesBody`).querySelectorAll(`div > input.cultureDevelopment`).forEach(e=>void e.addEventListener(`change`,Pe)),r(`culturesBody`).querySelectorAll(`div > select.cultureType`).forEach(e=>void e.addEventListener(`change`,Fe)),r(`culturesBody`).querySelectorAll(`div > select.cultureBase`).forEach(e=>void e.addEventListener(`change`,Ie)),r(`culturesBody`).querySelectorAll(`div > select.cultureEmblems`).forEach(e=>void e.addEventListener(`change`,Le)),r(`culturesBody`).querySelectorAll(`div > div.culturePopulation`).forEach(e=>void e.addEventListener(`click`,Re)),r(`culturesBody`).querySelectorAll(`div > span.icon-arrows-cw`).forEach(e=>void e.addEventListener(`click`,ze)),r(`culturesBody`).querySelectorAll(`div > span.icon-book`).forEach(e=>void e.addEventListener(`click`,Ve)),r(`culturesBody`).querySelectorAll(`div > span.icon-target`).forEach(e=>void e.addEventListener(`click`,He)),r(`culturesBody`).querySelectorAll(`div > span.icon-trash-empty`).forEach(e=>void e.addEventListener(`click`,Ue)),r(`culturesBody`).querySelectorAll(`div > span.icon-lock`).forEach(e=>void e.addEventListener(`click`,$)),r(`culturesBody`).querySelectorAll(`div > span.icon-lock-open`).forEach(e=>void e.addEventListener(`click`,$)),fe(A,h.isDiversiform?[]:[`emblems`]),r(`culturesBody`).dataset.type===`percentage`&&(r(`culturesBody`).dataset.type=`absolute`,Y()),x.update(A,{width:`fit-content`,position:M})}function V(e){let t=``;return d.forEach(n=>{t+=`<option ${e===n?`selected`:``} value="${n}">${m[n]??n}</option>`}),t}function H(e){let t=``;for(let{id:n,name:r}of l.sorted(l.all))t+=`<option ${e===n?`selected`:``} value="${n}">${r}</option>`;return l.has(e)||(t+=`<option selected value="${e}">${k(`removed`)}</option>`),t}function U(e,t){if(!e)return``;let n=Object.keys(h.shields.types).flatMap(e=>Object.keys(h.shields[e])).map(e=>`<option ${e===t?`selected`:``} value="${e}">${u[e]??e}</option>`);return`<select data-tip="${O(k(`Emblem shape associated with culture`),k(`Click to change`))}" class="cultureEmblems">${n}</select>`}var W=e=>Number(`data`in e?e.id:e.target?.dataset.id),G=e=>`data`in e&&e.data.shadow?e.data.name:null,K=w(t=>{if(!v.isOn(`cultures`)||options.app.mode)return;let r=n().duration(2e3).ease(oe),i=G(t);if(i!==null){let t=pack.cultures.filter(e=>e.i&&!e.removed&&e.ancestry?.trim()===i);for(let n of t)e(v.get(`cultures`).find()).select(`#culture${n.i}`).raise().transition(r).attr(`stroke-width`,2.5).attr(`stroke`,`#d0240f`),e(v.get(`debug`).find()).select(`#cultureCenter${n.i}`).raise().transition(r).attr(`r`,`6em`).attr(`stroke`,`#d0240f`);return}let a=W(t);e(v.get(`cultures`).find()).select(`#culture${a}`).raise().transition(r).attr(`stroke-width`,2.5).attr(`stroke`,`#d0240f`),e(v.get(`debug`).find()).select(`#cultureCenter${a}`).raise().transition(r).attr(`r`,`6em`).attr(`stroke`,`#d0240f`)},200);function q(t){if(!v.isOn(`cultures`))return;let n=G(t);if(n!==null){let t=pack.cultures.filter(e=>e.i&&!e.removed&&e.ancestry?.trim()===n);for(let n of t)e(v.get(`cultures`).find()).select(`#culture${n.i}`).transition().attr(`stroke-width`,null).attr(`stroke`,null),e(v.get(`debug`).find()).select(`#cultureCenter${n.i}`).transition().attr(`r`,`4em`).attr(`stroke`,null);return}let r=W(t);e(v.get(`cultures`).find()).select(`#culture${r}`).transition().attr(`stroke-width`,null).attr(`stroke`,null),e(v.get(`debug`).find()).select(`#cultureCenter${r}`).transition().attr(`r`,`4em`).attr(`stroke`,null)}function Oe(){let t=this.getAttribute(`fill`)||`#ffffff`,n=+this.parentNode.dataset.id;a.ColorPicker.open(t,t=>{this.fill=t,pack.cultures[n].color=t,e(v.get(`cultures`).find()).select(`#culture${n}`).attr(`fill`,t),e(v.get(`debug`).find()).select(`#cultureCenter${n}`).attr(`fill`,t)})}function ke(){let e=this.closest(`.states`),t=+e.dataset.id;e.dataset.name=this.value,this.value.trim()&&f.rename(t,this.value)}function Ae(){let e=this.closest(`.states`),t=+e.dataset.id;e.dataset.ancestry=this.value.trim(),f.setAncestry(t,this.value)}function je(){let e=+this.closest(`.states`).dataset.id;c.set(pack.cultures[e],this.value),this.value=c.format(pack.cultures[e].tags),N.search&&L.refresh()}function Me(){let e=+this.closest(`.states`).dataset.id;if(!l.has(pack.cultures[e].base)){C(k(`Namesbase is not defined, please select a valid namesbase`),!1,`error`,5e3);return}let t=p.getPeople(pack.cultures[e].base);this.parentNode.querySelector(`input.cultureName`).value=t,f.rename(e,t)}function Ne(){let e=this.closest(`.states`),t=+e.dataset.id;e.dataset.expansionism=this.value,+this.value>=0&&+this.value<=99&&(f.setExpansionism(t,+this.value),Z())}function Pe(){let e=pack.cultures[+this.closest(`.states`).dataset.id],t=Math.round(+this.value);t>=1&&t<=100&&f.setDevelopment(e.i,t),this.value=String(e.development??33)}function Fe(){let e=+this.parentNode.dataset.id;this.parentNode.dataset.type=this.value;let t=this.value;pack.cultures[e].type=t,Z()}async function Ie(){let e=this.closest(`.states`),t=+e.dataset.id,n=e.dataset.base;f.setBase(t,this.value),await l.loadUsed(),e.dataset.base=this.value,o(ee.placesOf(t),n,()=>v.draw(`labels`))}function Le(){let e=this.closest(`.states`),n=+e.dataset.id;f.setEmblemShape(n,this.value),e.dataset.emblems=pack.cultures[n].shield;let r=(e,n)=>{let r=t(e);r&&n&&(r.remove(),ae.trigger(e,n))};for(let e of pack.states)e.i&&e.culture===n&&r(`stateCOA${e.i}`,e.coa);for(let e of pack.provinces)e.i&&pack.cells.culture[e.center]===n&&r(`provinceCOA${e.i}`,e.coa);for(let e of pack.burgs)e?.i&&e.culture===n&&r(`burgCOA${e.i}`,e.coa)}function Re(){let e=+this.closest(`.states`).dataset.id,t=pack.cultures[e];if(!t.cells){C(k(`No cells, cannot change population`),!1,`error`);return}let n=T((t.rural??0)*options.map.units.population.scale),i=T((t.urban??0)*options.map.units.population.scale*options.map.units.population.urbanization.rate),a=n+i,o=e=>Number(e).toLocaleString(),s=pack.burgs.filter(t=>!t.removed&&t.culture===e);x.message({message:`<div>
    <i>${k(`Change population of all cells assigned to the culture`)}</i>
    <div style="margin: 0.5em 0">
      ${k(`Rural`)}: <input type="number" min="0" step="1" id="ruralPop" value=${n} style="width:6em" />
      ${k(`Urban`)}: <input type="number" min="0" step="1" id="urbanPop" value=${i} style="width:6em"
        ${s.length?``:`disabled`} />
    </div>
    <div>${k(`Total population`)}: ${o(a)} ⇒ <span id="totalPop">${o(a)}</span>
      (<span id="totalPopPerc">100</span>%)
    </div>
  </div>`,title:k(`Change culture population`),width:`24em`,buttons:[{label:k(`Apply`),onClick:()=>{try{f.setPopulation(e,+c.value||0,+l.value||0)}catch(e){return C(D(e),!1,`error`),!1}v.draw(`population`),z()}},{label:k(`Cancel`)}]});let c=r(`ruralPop`),l=r(`urbanPop`),u=r(`totalPop`),d=r(`totalPopPerc`),p=()=>{let e=c.valueAsNumber+l.valueAsNumber;Number.isNaN(e)||(u.innerHTML=o(e),d.innerHTML=String(T(e/a*100)))};c.oninput=()=>p(),l.oninput=()=>p()}function ze(){let e=+this.closest(`.states`).dataset.id;if(!l.has(pack.cultures[e].base)){C(k(`Namesbase is not defined, please select a valid namesbase`),!1,`error`,5e3);return}let t=pack.burgs.filter(t=>t.i&&t.culture===e&&!t.removed&&!t.lock);te.regenerateNames(t),v.draw(`labels`),C(k(`Burg names regenerated: {{burgs}}`,{burgs:t.length}),!1,`success`)}function Be(t){e(v.get(`cultures`).find()).select(`#culture${t}`).remove(),e(v.get(`debug`).find()).select(`#cultureCenter${t}`).remove(),f.remove(t),z()}function Ve(){let e=+this.closest(`.states`).dataset.id;a.NotesEditor.open({type:`culture`,id:e})}function He(){let t=+this.closest(`.states`).dataset.id;ye(e(v.get(`cultures`).find()).select(`#culture${t}`).node(),4)}function Ue(){if(options.app.mode)return;let e=+this.closest(`.states`).dataset.id;x.confirm({title:k(`Remove`),message:`${k(`Are you sure you want to remove the culture?`)}<br>${k(`This action cannot be reverted`)}`,confirm:k(`Remove`),onConfirm:()=>Be(e)})}function J(){let t=k(`Drag to move the culture center (ancestral home)`),n=e(v.get(`debug`).find());n.select(`#cultureCenters`).remove();let i=n.append(`g`).attr(`id`,`cultureCenters`).attr(`stroke`,`#444444`).html(`<style>
    #cultureCenters {
      font-size: var(--px);
      stroke-width: calc(1.5 * var(--px));
      cursor: move;
    }
    </style>`),a=pack.cultures.filter(e=>e.i&&!e.removed);i.selectAll(`circle`).data(a).enter().append(`circle`).attr(`id`,e=>`cultureCenter${e.i}`).attr(`data-id`,e=>e.i).attr(`r`,`4em`).attr(`fill`,e=>e.color??null).attr(`cx`,e=>pack.cells.p[e.center][0]).attr(`cy`,e=>pack.cells.p[e.center][1]).on(`mouseenter`,(e,n)=>{C(t,!0),r(`culturesBody`).querySelector(`div[data-id='${n.i}']`)?.classList.add(`selected`),K(e)}).on(`mouseleave`,(e,t)=>{C(``,!0),r(`culturesBody`).querySelector(`div[data-id='${t.i}']`)?.classList.remove(`selected`),q(e)}).call(ie().on(`start`,We))}function We(e){let t=+this.id.slice(13),n=Se(this.getAttribute(`transform`)),r=+n[0]-e.x,i=+n[1]-e.y;function a(e){let{x:n,y:a}=e;this.setAttribute(`transform`,`translate(${r+n},${i+a})`);let o=re.findCell(n,a);if(!(o==null||pack.cells.h[o]<20)){try{f.moveCenter(t,n,a)}catch(e){C(e instanceof Error?e.message:String(e),!1,`error`,2e3);return}Z()}}let o=w(a,50);e.on(`drag`,o)}function Ge(){se.toggle(Ce,()=>pack.cultures.filter(e=>e.i&&!e.removed&&e.cells).sort((e,t)=>(t.area??0)-(e.area??0)).map(e=>[e.i,e.color??``,e.name]),k(`No cultures to show`))}function Y(){if(r(`culturesBody`).dataset.type===`absolute`){r(`culturesBody`).dataset.type=`percentage`;let e=+r(`culturesFooterCells`).textContent,t=+r(`culturesFooterArea`).dataset.area,n=+r(`culturesFooterPopulation`).dataset.population;r(`culturesBody`).querySelectorAll(`:scope > div.states`).forEach(r=>{let{cells:i,area:a,population:o}=r.dataset;r.querySelector(`.cultureCells`).textContent=`${T(+i/e*100)}%`,r.querySelector(`.cultureArea`).textContent=`${T(+a/t*100)}%`,r.querySelector(`.culturePopulation`).textContent=`${T(+o/n*100)}%`})}else r(`culturesBody`).dataset.type=`absolute`,L.refresh()}async function X(){options.app.mode||a.HierarchyTree.open({type:`cultures`,data:pack.cultures,onNodeEnter:K,onNodeLeave:q,getDescription:e=>{if(e.shadow)return k(`{{- ancestry}} ancestry`,{ancestry:e.name});let{name:t,type:n,rural:r,urban:i}=e,a=(r??0)*options.map.units.population.scale+(i??0)*options.map.units.population.scale*options.map.units.population.urbanization.rate,o=a>0?k(`{{- population}} people`,{population:E(T(a))}):k(`Extinct`);return O(k(`{{- culture}} culture`,{culture:t}),m[n]??n,o)},getShape:({type:e,shadow:t})=>{if(t||e===`Generic`)return`circle`;if(e===`River`)return`diamond`;if(e===`Lake`)return`hexagon`;if(e===`Naval`)return`square`;if(e===`Highland`)return`concave`;if(e===`Nomadic`)return`octagon`;if(e===`Hunting`)return`pentagon`}})}function Z(e){(e||r(`culturesAutoChange`).checked)&&(f.recalculate(),v.draw(`cultures`),z())}function Ke(){v.show(`cultures`),a.PaintEditor.open({title:k(`Paint Cultures`),parentDialogId:A,onClose:R,items:pack.cultures.filter(e=>!e.removed).map(e=>({id:e.i,name:e.name,color:e.color||`#ffffff`,lock:!!e.lock})),dontOverrideControl:!0,getValue:e=>pack.cells.culture[e],filterCell:e=>ne(e,pack),onApply:qe})}function qe(e){for(let[t,n]of xe(e))f.setCells(t,n);e.size&&(v.draw(`cultures`),t(A)&&z())}function Je(){this.classList.contains(`pressed`)?Q():(options.app.mode=`addCulture`,this.classList.add(`pressed`),C(k(`Click on the map to add a new culture`),!0),e(`#viewbox`).style(`cursor`,`crosshair`).on(`click`,Ye),r(`culturesBody`).querySelectorAll(`div > input, select, span, svg`).forEach(e=>{e.style.pointerEvents=`none`}))}function Q(){options.app.mode=null,me(),be(),r(`culturesBody`).querySelectorAll(`div > input, select, span, svg`).forEach(e=>{e.style.removeProperty(`pointer-events`)});let e=r(`culturesAdd`);e.classList.contains(`pressed`)&&e.classList.remove(`pressed`)}async function Ye(e){let[t,n]=i(e,this);try{f.add(t,n)}catch(e){C(D(e),!1,`error`);return}e.shiftKey===!1&&Q(),await l.loadUsed(),J(),L.refresh()}function Xe(){let e=_(`2`),t=F.map(t=>t===`Area`?`Area ${e}`:t),n=L.view().all.map(e=>{let t=g(e.area??0),n=T((e.rural??0)*options.map.units.population.scale+(e.urban??0)*options.map.units.population.scale*options.map.units.population.urbanization.rate),r=l.all.find(({id:t})=>t===e.base)?.name??``,i=(e.origins??[]).filter(e=>!!e).map(e=>pack.cultures[e].name);return[e.i,e.name,e.i&&e.ancestry||``,e.i&&e.color||``,e.cells||0,e.i?e.expansionism||0:``,e.i?e.development??33:``,e.i?e.type:``,t,n,r,e.shield,i.join(`, `),c.format(e.tags)]});y.download(`Cultures`,t,n)}function Ze(){e(v.get(`debug`).find()).select(`#cultureCenters`).remove(),options.app.mode===`addCulture`&&Q(),P=[],x.destroy(`culturesEditor`)}var Qe=e=>(e.origins??[]).filter(e=>!!e).map(e=>pack.cultures[e].name).join(`, `);async function $e(e){let{scale:t,urbanization:n}=options.map.units.population,r=e=>pack.cultures[e]?.removed?void 0:pack.cultures[e],i=pack.cultures.filter(e=>!e.removed),o=new Map(i.map(e=>[e.i,Qe(e)])),s=new Map(i.map(e=>[e.name,e.i])),u=e=>s.get(e)??y.byName(pack.cultures,e).i;await a.CsvUpload.update(e,F,{find:r,units:[`Area`],text:[`Name`,`Ancestry`,`Tags`]},(e,i)=>{let a=r(e);i.apply(`Name`,t=>f.rename(e,t),a.name),i.apply(`Ancestry`,t=>f.setAncestry(e,t),a.ancestry),i.apply(`Color`,t=>f.recolor(e,t),a.color),i.apply(`Expansionism`,t=>f.setExpansionism(e,+t),a.expansionism),i.apply(`Development`,t=>f.setDevelopment(e,+t),a.development),i.apply(`Type`,t=>f.setType(e,t),a.type),i.apply(`Namesbase`,t=>f.setBase(e,y.byName(l.all,t).id),l.all.find(({id:e})=>e===a.base)?.name),i.apply(`Emblems Shape`,t=>f.setEmblemShape(e,t),a.shield),i.assign(`Origins`,t=>f.setOrigins(e,t?t.split(`,`).map(e=>u(e.trim())):[0]),o.get(e)),i.assign(`Tags`,e=>c.set(a,e),c.format(a.tags)),i.population([(a.rural??0)*t,(a.urban??0)*t*n.rate],(t,n)=>f.setPopulation(e,t,n),[`Population`])})&&(await l.loadUsed(),v.draw(`cultures`,`emblems`),z())}function $(){if(options.app.mode)return;let e=+this.closest(`.states`).dataset.id,t=this.classList;f.setLocked(e,!pack.cultures[e].lock),t.toggle(`icon-lock-open`),t.toggle(`icon-lock`)}var et={open:R,showHierarchy:X};export{et as CulturesEditor};