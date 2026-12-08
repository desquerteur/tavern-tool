import{B as e,a as t,f as n,i as r,o as i}from"./node-utils-DZOQ1SIg.js";import{t as a}from"./controllers-DGTxGFrH.js";import{An as o,Ft as s,kn as c}from"./options-model-Ddyd2UFR.js";import{o as l,t as u}from"./pack-generator-CjeUNDGn.js";import{B as d,H as f,f as p,o as m,s as h,x as g}from"./app-CdBUpbdM.js";import{o as _,s as v}from"./units-Dzz0qx4y.js";import{t as ee}from"./drag-DBsoJCzI.js";import{jt as te,n as ne,t as y}from"./layers-Bb0MXkkc.js";import{t as b}from"./csv-B3baV9oF.js";import{a as re,i as ie,o as ae,r as oe,t as x}from"./dialog-CpcABgC1.js";import{t as se}from"./highlighting-C4S1jx9p.js";import{t as S}from"./state-B2hBYDzv.js";import{n as ce}from"./highlight-BzoqaLUR.js";import{s as C,t as le}from"./tooltips-D6NWWMXO.js";import{b as ue,s as w}from"./notices-BpFJHwDz.js";import{D as T,O as E,f as D,h as de,n as O,r as k}from"./index-DQlhR4J-.js";var A=`religionsEditor`,j=[`Id`,`Name`,`Color`,`Type`,`Form`,`Supreme Deity`,`Culture`,`Area`,`Cells`,`Believers`,`Origins`,`Potential`,`Expansionism`,`Tags`],fe=`Religions`,M={my:`right top`,at:`right-10 top+10`,of:`svg`},N,P=[{key:`color`,width:`1.2em`,permanent:!0},{key:`name`,label:k(`Religion`),width:`14em`,permanent:!0,sortBy:e=>e.name||``,sortType:`alpha`},{key:`type`,label:k(`Type`),width:`7.5em`,defaultSort:`asc`,sortBy:e=>e.type||``,sortType:`alpha`},{key:`form`,label:k(`Form`),width:`7em`,mobileHidden:!0,sortBy:e=>e.form||``,sortType:`alpha`},{key:`deity`,label:k(`Deity`),width:`14em`,mobileHidden:!0,sortBy:e=>e.deity||``,sortType:`alpha`},{key:`area`,label:k(`Area`),width:`7em`,mobileHidden:!0,sortBy:e=>e.area||0},{key:`population`,label:k(`Population`),width:`6em`,sortBy:e=>(e.rural||0)*options.map.units.population.scale+(e.urban||0)*options.map.units.population.scale*options.map.units.population.urbanization.rate},{key:`expansion`,label:k(`Expansion`),width:`5em`,hidden:!0,mobileHidden:!0,sortBy:e=>e.expansion||``,sortType:`alpha`},{key:`expansionism`,label:k(`Expansionism`),width:`5em`,hidden:!0,mobileHidden:!0,sortBy:e=>e.expansionism||0},{key:`tags`,label:k(`Tags`),width:`10em`,hidden:!0,sortBy:e=>s.format(e.tags),sortType:`alpha`},{key:`note`,width:`1.1em`},{key:`locate`,width:`1.1em`},{key:`lock`,width:`1.1em`},{key:`remove`,width:`1.4em`,permanent:!0}];function pe(){let e=N?.search?.toLowerCase().trim(),t=pack.religions.filter(e=>!e.removed&&!(e.i&&!e.cells&&!N.showExtinct));return e?t.filter(t=>s.matches(e,t.name,t.tags,[t.deity,t.form,t.type])):t}var F=ie({dialogId:A,getData:()=>h(A,pe(),P),onUpdate:me});function I(){options.app.mode||(N=S.get(A,`filters`,()=>({showExtinct:!1,search:``})),x.closeAll(`#${A}, .stable`),y.show(`religions`),y.hide(`states`,`biomes`),y.hide(`cultures`,`provinces`),R(),B(),G(),F.reset(),x.open(A,{title:k(`Religions Editor`),width:`fit-content`,onClose:Q,position:M}))}function L(){N.search=r(`religionsSearch`).value,S.set(A,`filters`,N),F.reset()}function R(){x.destroy(`religionsEditor`);let e=`<div id="religionsEditor" class="dialog stable editorDialog">
    <style>
      #religionsEditor .totalLine > div {
        margin-left: 12px;
      }

      #religionsEditor .states .icon-resize-full-alt {
        padding-right: 2px;
      }
    </style>
    <div id="religionsBody" class="table" data-type="absolute">${re({dialogId:A,columns:P})}</div>
    <div id="religionsFilters" data-tip="${k(`Apply a filter`)}" class="editorFilters">
      <label for="religionsSearch" data-tip="${k(`Filter by name, deity, form, type, or tag`)}">
        ${k(`Search`)}: <input id="religionsSearch" type="search" />
      </label>
    </div>

    <div id="religionsFooter" class="totalLine">
      <div data-tip="${k(`Total number of organized religions`)}">
        ${k(`Organized`,{context:`count`})}:&nbsp;<span id="religionsOrganized">0</span>
      </div>
      <div data-tip="${k(`Total number of heresies`)}">
        ${k(`Heresies`)}:&nbsp;<span id="religionsHeresies">0</span>
      </div>
      <div data-tip="${k(`Total number of cults`)}">
        ${k(`Cults`)}:&nbsp;<span id="religionsCults">0</span>
      </div>
      <div data-tip="${k(`Total number of folk religions`)}">
        ${k(`Folk`,{context:`count`})}:&nbsp;<span id="religionsFolk">0</span>
      </div>
      <div data-tip="${k(`Total land area`)}" data-col="area">
        ${k(`Land area`)}:&nbsp;<span id="religionsFooterArea">0</span>
      </div>
      <div data-tip="${k(`Total number of believers (population)`)}" data-col="population">
        ${k(`Believers`)}:&nbsp;<span id="religionsFooterPopulation">0</span>
      </div>
    </div>

    <div id="religionsBottom" class="editorToolbar">
      <button id="religionsEditorRefresh" data-tip="${k(`Refresh`)}" class="icon-cw"></button>
      <button id="religionsEditStyle" data-tip="${k(`Edit style in Style Editor`)}" class="icon-adjust"></button>
      <button id="religionsLegend" data-tip="${k(`Toggle Legend box`)}" class="icon-list-bullet"></button>
      <button id="religionsPercentage" data-tip="${k(`Toggle percentage / absolute values views`)}" class="icon-percent"></button>
      <button id="religionsHeirarchy" data-tip="${k(`Religions tree`)}" class="icon-sitemap"></button>
      <button id="religionsExtinct" data-tip="${k(`Show/hide extinct religions (religions without cells)`)}" class="icon-eye-off"></button>

      <button id="religionsManually" data-tip="${k(`Manually re-assign religions`)}" class="icon-brush"></button>
      <button id="religionsAdd" data-tip="${O(k(`Add`),k(`Hold Shift to add multiple`))}" class="icon-plus"></button>
      <button id="religionsExport" data-tip="${k(`Save data as a CSV file`)}" class="icon-download"></button>
      <button id="religionsImport" data-tip="${k(`Upload data from a CSV file`)}" class="icon-upload"></button>
      <button id="religionsRecalculate" data-tip="${k(`Recalculate religions based on current values of growth-related attributes`)}" class="icon-retweet"></button>
      <span
        data-tip="${k(`Allow religion center, extent, and expansionism changes to take an immediate effect`)}"
        class="editorToolbarPanel"
      >
        ${f(`religionsAutoChange`,`<i>${k(`auto-apply changes`)}</i>`)}
      </span>
    </div>
  </div>`;r(`dialogs`).insertAdjacentHTML(`beforeend`,e),J();let t=r(`religionsSearch`);t.value=N.search??``,t.addEventListener(`input`,L),m(A,F.reset),se(A,({cellId:e})=>pack.cells.religion[e]),r(`religionsEditorRefresh`).addEventListener(`click`,z),oe({dialogId:A,columns:P,onUpdate:()=>x.update(A,{width:`fit-content`,position:M})}),r(`religionsEditStyle`).addEventListener(`click`,()=>void a.StyleEditor.open(`religions`)),r(`religionsLegend`).addEventListener(`click`,Ae),r(`religionsPercentage`).addEventListener(`click`,K),r(`religionsHeirarchy`).addEventListener(`click`,q),r(`religionsExtinct`).addEventListener(`click`,je),r(`religionsManually`).addEventListener(`click`,Me),r(`religionsAdd`).addEventListener(`click`,Pe),r(`religionsExport`).addEventListener(`click`,Ie),r(`religionsImport`).addEventListener(`click`,()=>b.pick(Be)),r(`religionsRecalculate`).addEventListener(`click`,()=>Z(!0))}function z(){B(),F.refresh()}function B(){let{cells:e,religions:t,burgs:n}=pack;t.forEach(e=>{e.cells=e.area=e.rural=e.urban=0});for(let r of e.i){if(e.h[r]<20)continue;let i=e.religion[r];t[i].cells+=1,t[i].area+=e.area[r],t[i].rural+=e.pop[r];let a=e.burg[r];a&&(t[i].urban+=n[a].population)}}function me(e){let t=` ${v()}`,n=``,i=0,a=0;for(let t of e.all)i+=_(t.area??0),a+=T((t.rural??0)*options.map.units.population.scale+(t.urban??0)*options.map.units.population.scale*options.map.units.population.urbanization.rate);for(let r of e.rows){let e=_(r.area??0),i=(r.rural??0)*options.map.units.population.scale,a=(r.urban??0)*options.map.units.population.scale*options.map.units.population.urbanization.rate,o=T(i+a),c=O(k(`Believers: {{total}}; Rural areas: {{rural}}; Urban areas: {{urban}}`,{total:E(o),rural:E(i),urban:E(a)}),k(`Click to change`));r.i?n+=`<div
      class="states"
      data-id=${r.i}
      data-name="${r.name}"
      data-color="${r.color}"
      data-area=${e}
      data-population=${o}
      data-type="${r.type}"
      data-form="${r.form}"
      data-deity="${r.deity||``}"
      data-expansion="${r.expansion}"
      data-expansionism="${r.expansionism}"
    >
      <fill-box fill="${r.color}" data-col="color"></fill-box>
      <input data-tip="${O(k(`Name`),k(`Click and type to change`))}" class="religionName"
        value="${r.name}" autocorrect="off" spellcheck="false" data-col="name" />
      <select data-tip="${k(`Religion type`)}" class="religionType" data-col="type">
        ${V(r.type)}
      </select>
      <input data-tip="${k(`Religion form`)}" class="religionForm"
        value="${r.form}" autocorrect="off" spellcheck="false" data-col="form" />
      <div data-col="deity">
        <span data-tip="${k(`Click to re-generate supreme deity`)}" class="icon-arrows-cw pointer"></span>
        <input data-tip="${k(`Religion supreme deity`)}" class="religionDeity"
          value="${r.deity||``}" autocorrect="off" spellcheck="false" />
      </div>
      <div data-col="area">
        <span data-tip="${k(`Religion area`)}" style="padding-right: 4px" class="icon-map-o"></span>
        <div data-tip="${k(`Religion area`)}" class="religionArea">${E(e)+t}</div>
      </div>
      <div data-col="population">
        <span data-tip="${c}" class="icon-male"></span>
        <div data-tip="${c}" class="religionPopulation pointer">${E(o)}</div>
      </div>
      ${he(r)}
      <div data-col="tags">
        <input
          data-tip="${k(`Tags (comma-separated)`)}"
          class="religionTags"
          value="${s.format(r.tags)}"
          placeholder="${k(`Tags`)}"
          autocorrect="off"
          spellcheck="false"
        />
      </div>
      ${g(k(`Edit free text notes (legend)`))}
      <span data-col="locate" data-tip="${k(`Locate on map`)}" class="icon-target"></span>
      <span data-col="lock" data-tip="${k(`Lock`)}" class="icon-lock${r.lock?``:`-open`}"></span>
      <span data-col="remove" data-tip="${k(`Remove`)}" class="icon-trash-empty"></span>
    </div>`:n+=`<div
        class="states"
        data-id="${r.i}"
        data-name="${r.name}"
        data-color=""
        data-area="${e}"
        data-population="${o}"
        data-type=""
        data-form=""
        data-deity=""
        data-expansion=""
        data-expansionism=""
      >
        <svg width="9" height="9" class="placeholder" data-col="color"></svg>
        <input data-tip="${O(k(`Name`),k(`Click and type to change`))}" class="religionName italic"
          value="${r.name}" autocorrect="off" spellcheck="false" data-col="name" />
        <select data-tip="${k(`Religion type`)}" class="religionType placeholder" data-col="type">
          ${V(r.type)}
        </select>
        <input data-tip="${k(`Religion form`)}" class="religionForm placeholder" value="" autocorrect="off" spellcheck="false" data-col="form" />
        <div data-col="deity">
          <span class="icon-arrows-cw placeholder"></span>
          <input class="religionDeity placeholder" value="" autocorrect="off" spellcheck="false" />
        </div>
        <div data-col="area">
          <span data-tip="${k(`Religion area`)}" style="padding-right: 4px" class="icon-map-o"></span>
          <div data-tip="${k(`Religion area`)}" class="religionArea">${E(e)+t}</div>
        </div>
        <div data-col="population">
          <span data-tip="${c}" class="icon-male"></span>
          <div data-tip="${c}" class="religionPopulation pointer">${E(o)}</div>
        </div>
        <div data-col="expansion">
          <span class="icon-resize-full-alt placeholder"></span>
          <span class="religionExtent placeholder">n/a</span>
        </div>
        <div data-col="expansionism">
          <span class="icon-resize-full placeholder"></span>
          <input class="religionExpantion placeholder" disabled type="number" value="0" />
        </div>
        <div data-col="tags"></div>
        <div data-col="note"></div>
        <div data-col="locate"></div>
        <div data-col="lock"></div>
        <div data-col="remove"></div>
      </div>`}let o=r(`religionsBody`);o.querySelectorAll(`:scope > .states`).forEach(e=>{e.remove()}),o.insertAdjacentHTML(`beforeend`,n);let c=pack.religions.filter(e=>e.i&&!e.removed);r(`religionsOrganized`).innerHTML=String(c.filter(e=>e.type===`Organized`).length),r(`religionsHeresies`).innerHTML=String(c.filter(e=>e.type===`Heresy`).length),r(`religionsCults`).innerHTML=String(c.filter(e=>e.type===`Cult`).length),r(`religionsFolk`).innerHTML=String(c.filter(e=>e.type===`Folk`).length),r(`religionsFooterArea`).innerHTML=E(i)+t,r(`religionsFooterPopulation`).innerHTML=E(a),r(`religionsFooterArea`).dataset.area=String(i),r(`religionsFooterPopulation`).dataset.population=String(a),ae(r(`religionsFooter`),e,F.goto),r(`religionsBody`).querySelectorAll(`:scope > .states`).forEach(e=>{e.addEventListener(`mouseenter`,U),e.addEventListener(`mouseleave`,W)}),r(`religionsBody`).querySelectorAll(`fill-box`).forEach(e=>void e.addEventListener(`click`,_e)),r(`religionsBody`).querySelectorAll(`div > input.religionName`).forEach(e=>void e.addEventListener(`input`,ve)),r(`religionsBody`).querySelectorAll(`div > select.religionType`).forEach(e=>void e.addEventListener(`change`,ye)),r(`religionsBody`).querySelectorAll(`div > input.religionForm`).forEach(e=>void e.addEventListener(`input`,be)),r(`religionsBody`).querySelectorAll(`div > input.religionDeity`).forEach(e=>void e.addEventListener(`input`,xe)),r(`religionsBody`).querySelectorAll(`div > span.icon-arrows-cw`).forEach(e=>void e.addEventListener(`click`,Ce)),r(`religionsBody`).querySelectorAll(`div > div.religionPopulation`).forEach(e=>void e.addEventListener(`click`,we)),r(`religionsBody`).querySelectorAll(`div > select.religionExtent`).forEach(e=>void e.addEventListener(`change`,Te)),r(`religionsBody`).querySelectorAll(`div > input.religionExpantion`).forEach(e=>void e.addEventListener(`change`,Ee)),r(`religionsBody`).querySelectorAll(`div > input.religionTags`).forEach(e=>void e.addEventListener(`change`,Se)),r(`religionsBody`).querySelectorAll(`div > span.icon-trash-empty`).forEach(e=>void e.addEventListener(`click`,De)),r(`religionsBody`).querySelectorAll(`div > span.icon-book`).forEach(e=>void e.addEventListener(`click`,Le)),r(`religionsBody`).querySelectorAll(`div > span.icon-target`).forEach(e=>void e.addEventListener(`click`,Re)),r(`religionsBody`).querySelectorAll(`div > span.icon-lock`).forEach(e=>void e.addEventListener(`click`,X)),r(`religionsBody`).querySelectorAll(`div > span.icon-lock-open`).forEach(e=>void e.addEventListener(`click`,X)),r(`religionsBody`).dataset.type===`percentage`&&(r(`religionsBody`).dataset.type=`absolute`,K()),x.update(A,{width:`fit-content`,position:M})}function V(e){let t=``;return[`Folk`,`Organized`,`Cult`,`Heresy`].forEach(n=>{t+=`<option ${e===n?`selected`:``} value="${n}">${o[n]??n}</option>`}),t}function he(e){if(e.type===`Folk`){let e=k(`Folk religions are not competitive and do not expand. Initially they cover all cells of their parent culture, but get ousted by organized religions when they expand`);return`
      <div data-col="expansion">
        <span data-tip="${e}" class="icon-resize-full-alt"></span>
        <span data-tip="${e}" class="religionExtent">${k(`culture`)}</span>
      </div>
      <div data-col="expansionism">
        <span data-tip="${e}" class="icon-resize-full"></span>
        <input data-tip="${e}" class="religionExpantion" disabled type="number" value='0' />
      </div>`}return`
    <div data-col="expansion">
      <span data-tip="${k(`Potential religion extent`)}" class="icon-resize-full-alt"></span>
      <select data-tip="${k(`Potential religion extent`)}" class="religionExtent">
        ${ge(e.expansion)}
      </select>
    </div>
    <div data-col="expansionism">
      <span data-tip="${O(k(`Religion expansionism`),k(`Defines competitive size`))}" class="icon-resize-full"></span>
      <input
        data-tip="${O(k(`Religion expansionism`),k(`Defines competitive size`),k(`Click to change, then click Recalculate to apply`))}"
        class="religionExpantion"
        type="number"
        min="0"
        max="99"
        step=".1"
        value=${e.expansionism}
      />
    </div>`}function ge(e){let t=``;return[`global`,`state`,`culture`].forEach(n=>{t+=`<option ${e===n?`selected`:``} value="${n}">${c[n]??n}</option>`}),t}var H=e=>Number(`data`in e?e.id:e.target?.dataset.id),U=w(t=>{let i=H(t),a=r(`religionsBody`).querySelector(`div[data-id='${i}']`);if(a&&a.classList.add(`active`),!y.isOn(`religions`)||options.app.mode)return;let o=n().duration(2e3).ease(te);e(y.get(`religions`).find()).select(`#religion${i}`).raise().transition(o).attr(`stroke-width`,2.5).attr(`stroke`,`#d0240f`),e(y.get(`debug`).find()).select(`#religionsCenter${i}`).raise().transition(o).attr(`r`,`6em`).attr(`stroke`,`#d0240f`)},200);function W(t){let n=H(t),i=r(`religionsBody`).querySelector(`div[data-id='${n}']`);i&&i.classList.remove(`active`),e(y.get(`religions`).find()).select(`#religion${n}`).transition().attr(`stroke-width`,null).attr(`stroke`,null),e(y.get(`debug`).find()).select(`#religionsCenter${n}`).transition().attr(`r`,`4em`).attr(`stroke`,null)}function _e(){let t=this.getAttribute(`fill`)||`#ffffff`,n=+this.parentNode.dataset.id;a.ColorPicker.open(t,t=>{this.fill=t,pack.religions[n].color=t,e(y.get(`religions`).find()).select(`#religion${n}`).attr(`fill`,t),e(y.get(`debug`).find()).select(`#religionsCenter${n}`).attr(`fill`,t)})}function ve(){let e=+this.parentNode.dataset.id;this.parentNode.dataset.name=this.value,this.value.trim()&&d.rename(e,this.value)}function ye(){let e=+this.parentNode.dataset.id;this.parentNode.dataset.type=this.value,d.setType(e,this.value)}function be(){let e=+this.parentNode.dataset.id;this.parentNode.dataset.form=this.value,this.value.trim()&&d.setForm(e,this.value)}function xe(){let e=this.closest(`.states`),t=+e.dataset.id;e.dataset.deity=this.value,d.setDeity(t,this.value)}function Se(){let e=this.closest(`.states`),t=Number(e.dataset.id),n=pack.religions[t];n&&(s.set(n,this.value),this.value=s.format(n.tags),N.search&&F.refresh())}function Ce(){let e=this.closest(`.states`),t=+e.dataset.id,n=pack.religions[t].culture,r=d.getDeityName(n)??``;e.dataset.deity=r,pack.religions[t].deity=r,this.nextElementSibling.value=r}function we(){let e=+this.closest(`.states`).dataset.id,t=pack.religions[e];if(!t.cells){C(k(`No cells, cannot change population`),!1,`error`);return}let n=T((t.rural??0)*options.map.units.population.scale),i=T((t.urban??0)*options.map.units.population.scale*options.map.units.population.urbanization.rate),a=n+i,o=e=>Number(e).toLocaleString(),s=pack.burgs.filter(t=>!t.removed&&pack.cells.religion[t.cell]===e);x.message({message:`<div>
    <i>${k(`All population of religion territory is considered believers of this religion. It means believers number change will directly affect population`)}</i>
    <div style="margin: 0.5em 0">
      ${k(`Rural`)}: <input type="number" min="0" step="1" id="ruralPop" value=${n} style="width:6em" />
      ${k(`Urban`)}: <input type="number" min="0" step="1" id="urbanPop" value=${i} style="width:6em"
        ${s.length?``:`disabled`} />
    </div>
    <div>${k(`Total population`)}: ${o(a)} ⇒ <span id="totalPop">${o(a)}</span>
      (<span id="totalPopPerc">100</span>%)
    </div>
  </div>`,title:k(`Change believers number`),width:`24em`,buttons:[{label:k(`Apply`),onClick:()=>{m()}},{label:k(`Cancel`)}]});let c=r(`ruralPop`),l=r(`urbanPop`),u=r(`totalPop`),f=r(`totalPopPerc`),p=()=>{let e=c.valueAsNumber+l.valueAsNumber;Number.isNaN(e)||(u.innerHTML=o(e),f.innerHTML=String(T(e/a*100)))};c.oninput=()=>p(),l.oninput=()=>p();function m(){try{d.setPopulation(e,+c.value||0,+l.value||0)}catch(e){C(D(e),!1,`error`);return}y.draw(`population`),z()}}function Te(){let e=this.closest(`.states`),t=+e.dataset.id;e.dataset.expansion=this.value,d.setExpansion(t,this.value),Z()}function Ee(){let e=this.closest(`.states`),t=+e.dataset.id;e.dataset.expansionism=this.value,+this.value>=0&&+this.value<=99&&(d.setExpansionism(t,+this.value),Z())}function De(){if(options.app.mode)return;let e=+this.closest(`.states`).dataset.id;x.confirm({title:k(`Remove`),message:`${k(`Are you sure you want to remove the religion?`)}<br>${k(`This action cannot be reverted`)}`,confirm:k(`Remove`),onConfirm:()=>Oe(e)})}function Oe(t){e(y.get(`religions`).find()).select(`#religion${t}`).remove(),e(y.get(`religions`).find()).select(`#religion-gap${t}`).remove(),e(y.get(`debug`).find()).select(`#religionsCenter${t}`).remove(),d.remove(t),z()}function G(){let t=e(y.get(`debug`).find());t.select(`#religionCenters`).remove();let n=t.append(`g`).attr(`id`,`religionCenters`).attr(`stroke`,`#444444`).html(`<style>
    #religionCenters {
      font-size: var(--px);
      stroke-width: calc(1.5 * var(--px));
      cursor: move;
    }
    </style>`),r=pack.religions.filter(e=>e.i&&e.center&&!e.removed);N.showExtinct||(r=r.filter(e=>(e.cells??0)>0)),n.selectAll(`circle`).data(r).enter().append(`circle`).attr(`id`,e=>`religionsCenter${e.i}`).attr(`data-id`,e=>e.i).attr(`r`,`4em`).attr(`fill`,e=>e.color).attr(`cx`,e=>pack.cells.p[e.center][0]).attr(`cy`,e=>pack.cells.p[e.center][1]).on(`mouseenter`,(e,t)=>{C(k(`{{religion}}. Drag to move the religion center`,{religion:t.name}),!0),U(e)}).on(`mouseleave`,e=>{C(``,!0),W(e)}).call(ee().on(`start`,ke))}function ke(e){let t=Number(this.dataset.id),n=de(this.getAttribute(`transform`)),r=+n[0]-e.x,i=+n[1]-e.y;function a(e){let{x:n,y:a}=e;this.setAttribute(`transform`,`translate(${r+n},${i+a})`);let o=u.findCell(n,a);if(!(o==null||pack.cells.h[o]<20)){try{d.moveCenter(t,n,a)}catch(e){C(e instanceof Error?e.message:String(e),!1,`error`,2e3);return}Z()}}let o=w(a,50);e.on(`drag`,o)}function Ae(){ne.toggle(fe,()=>pack.religions.filter(e=>e.i&&!e.removed&&e.area).sort((e,t)=>(t.area??0)-(e.area??0)).map(e=>[e.i,e.color,e.name]),k(`No religions to show`))}function K(){if(r(`religionsBody`).dataset.type===`absolute`){r(`religionsBody`).dataset.type=`percentage`;let e=+r(`religionsFooterArea`).dataset.area,t=+r(`religionsFooterPopulation`).dataset.population;r(`religionsBody`).querySelectorAll(`:scope > .states`).forEach(n=>{let{area:r,population:i}=n.dataset;n.querySelector(`.religionArea`).textContent=`${T(+r/e*100)}%`,n.querySelector(`.religionPopulation`).textContent=`${T(+i/t*100)}%`})}else r(`religionsBody`).dataset.type=`absolute`,F.refresh()}async function q(){options.app.mode||a.HierarchyTree.open({type:`religions`,data:pack.religions,onNodeEnter:U,onNodeLeave:W,getDescription:e=>{let{name:t,type:n,form:r,rural:i,urban:a}=e,s=()=>t.includes(n)||r.includes(n)?``:n===`Folk`?k(`Folk religion`):n===`Organized`?k(`Organized religion`):o[n]??n,c=(i??0)*options.map.units.population.scale+(a??0)*options.map.units.population.scale*options.map.units.population.urbanization.rate,l=c>0?k(`{{- population}} people`,{population:E(T(c))}):k(`Extinct`);return O(...[t,s(),r===n?``:r,l].filter(Boolean))},getShape:({type:e})=>{if(e===`Folk`)return`circle`;if(e===`Organized`)return`square`;if(e===`Cult`)return`hexagon`;if(e===`Heresy`)return`diamond`}})}function je(){N.showExtinct=!N.showExtinct,S.set(A,`filters`,N),J(),F.reset(),G()}function J(){r(`religionsBody`).dataset.extinct=N.showExtinct?`show`:`hide`,r(`religionsExtinct`).classList.toggle(`active`,N.showExtinct)}function Me(){y.show(`religions`),a.PaintEditor.open({title:k(`Paint Religions`),parentDialogId:A,onClose:I,items:pack.religions.filter(e=>!e.removed).map(e=>({id:e.i,name:e.name,color:e.color||`#ffffff`})),dontOverrideControl:!0,getValue:e=>pack.cells.religion[e],filterCell:e=>l(e,pack),onApply:Ne})}function Ne(e){for(let[t,n]of ue(e))d.setCells(t,n);e.size&&(y.draw(`religions`),t(A)&&z(),G())}function Pe(){this.classList.contains(`pressed`)?Y():(options.app.mode=`addReligion`,this.classList.add(`pressed`),C(k(`Click on the map to add a new religion`),!0),e(`#viewbox`).style(`cursor`,`crosshair`).on(`click`,Fe),r(`religionsBody`).querySelectorAll(`div > input, select, span, svg`).forEach(e=>{e.style.pointerEvents=`none`}))}function Y(){options.app.mode=null,p(),le(),r(`religionsBody`).querySelectorAll(`div > input, select, span, svg`).forEach(e=>{e.style.removeProperty(`pointer-events`)});let e=r(`religionsAdd`);e.classList.contains(`pressed`)&&e.classList.remove(`pressed`)}function Fe(e){let[t,n]=i(e,this);try{d.add(t,n)}catch(e){C(D(e),!1,`error`);return}e.shiftKey===!1&&Y(),y.draw(`religions`),z(),G()}function Ie(){let{scale:e,urbanization:t}=options.map.units.population,n=j.map(e=>e===`Area`?`Area ${v(`2`)}`:e),r=F.view().all.map(n=>[n.i,n.name,n.color,n.type,n.form,n.deity,n.i?pack.cultures[n.culture]?.name:``,_(n.area??0),n.cells,T((n.rural??0)*e+(n.urban??0)*e*t.rate),$(n),n.expansion,n.i?n.expansionism:``,s.format(n.tags)]);b.download(`Religions`,n,r)}function Le(){let e=+this.closest(`.states`).dataset.id;a.NotesEditor.open({type:`religion`,id:e})}function Re(){let t=+this.closest(`.states`).dataset.id,n=e(y.get(`religions`).find()).select(`#religion${t}`).node();n&&ce(n,4)}function X(){if(options.app.mode)return;let e=+this.closest(`.states`).dataset.id,t=this.classList;d.setLocked(e,!pack.religions[e].lock),t.toggle(`icon-lock-open`),t.toggle(`icon-lock`)}function Z(e){(e||r(`religionsAutoChange`).checked)&&(d.recalculate(),y.draw(`religions`),z(),G())}function Q(){e(y.get(`debug`).find()).select(`#religionCenters`).remove(),options.app.mode===`addReligion`&&Y(),a.ColorPicker.close(),x.destroy(`religionsEditor`)}var $=e=>(e.origins??[]).filter(e=>!!e).map(e=>pack.religions[e].name).join(`, `),ze=e=>e.split(`,`).map(e=>e.trim()).filter(Boolean);async function Be(e){let{scale:t,urbanization:n}=options.map.units.population,r=e=>pack.religions[e]?.removed?void 0:pack.religions[e],i=[`Name`,`Type`,`Form`,`Supreme Deity`,`Potential`,`Tags`],o=pack.religions.filter(e=>!e.removed),c=new Map(o.map(e=>[e.i,$(e)])),l=new Map(o.map(e=>[e.name,e.i])),u=e=>l.get(e)??b.byName(pack.religions,e).i;await a.CsvUpload.update(e,j,{find:r,units:[`Area`],text:i},(e,i)=>{let a=r(e);i.apply(`Name`,t=>d.rename(e,t),a.name),i.apply(`Color`,t=>d.recolor(e,t),a.color),i.apply(`Type`,t=>d.setType(e,t),a.type),i.apply(`Form`,t=>d.setForm(e,t),a.form),i.apply(`Supreme Deity`,t=>d.setDeity(e,t),a.deity),i.apply(`Potential`,t=>d.setExpansion(e,t),a.expansion),i.apply(`Expansionism`,t=>d.setExpansionism(e,+t),a.expansionism),i.assign(`Origins`,t=>d.setOrigins(e,t?ze(t).map(u):[0]),c.get(e)),i.assign(`Tags`,e=>s.set(a,e),s.format(a.tags)),i.population([(a.rural??0)*t,(a.urban??0)*t*n.rate],(t,n)=>d.setPopulation(e,t,n),[`Believers`])})&&(y.draw(`religions`),z())}var Ve={open:I,showHierarchy:q};export{Ve as ReligionsEditor};