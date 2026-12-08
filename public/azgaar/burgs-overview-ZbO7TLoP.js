import{B as e,a as t,i as n}from"./node-utils-DZOQ1SIg.js";import{t as r}from"./controllers-DGTxGFrH.js";import{A as i,Ft as a,cn as o,v as s}from"./options-model-Ddyd2UFR.js";import{n as c}from"./prosperity-B_pbmCM1.js";import{h as l,n as u,w as d}from"./units-Dzz0qx4y.js";import{st as f,t as p}from"./layers-Bb0MXkkc.js";import{t as m}from"./stratify-CGdiYggi.js";import{t as h}from"./pack-CyBKcrr4.js";import{t as g}from"./csv-B3baV9oF.js";import{t as _}from"./development-view-BFfCsb60.js";import{a as v,i as y,o as b,r as ee,t as x}from"./dialog-CpcABgC1.js";import{o as te,s as ne,v as S}from"./app-CdBUpbdM.js";import{t as C}from"./highlighting-C4S1jx9p.js";import{t as w}from"./state-B2hBYDzv.js";import{F as T,M as re,_ as ie,c as ae,i as E,l as D,n as O,y as oe}from"./economy-view-BeAX6qjQ.js";import{m as k}from"./zoom-DkacNm9C.js";import{s as A}from"./tooltips-D6NWWMXO.js";import{l as se,u as ce}from"./notices-BpFJHwDz.js";import{D as j,O as M,n as N,r as P}from"./index-DQlhR4J-.js";var F=`burgsOverview`,I=`Id.Burg.Meaning.Province.Province Full Name.State.State Full Name.Culture.Religion.Group.Type.Population.Market.Product.Wealth.Prosperity.Balance.Adjustments.X.Y.Latitude.Longitude.Elevation.Temperature.Temperature likeness.Capital.Port.Citadel.Walls.Plaza.Temple.Shanty Town.Emblem.Preview link.Tags`.split(`.`),L={my:`right top`,at:`right-10 top+10`,of:`svg`},R,z=[{key:`locate`,width:`0.8em`,permanent:!0},{key:`name`,label:P(`Burg`),width:`8em`,permanent:!0,sortBy:e=>e.name||``,sortType:`alpha`},{key:`province`,label:P(`Province`),width:`8em`,hidden:!0,mobileHidden:!0,sortType:`alpha`,sortBy:e=>{let t=pack.cells.province[e.cell];return t&&pack.provinces[t]?.name||``}},{key:`state`,label:P(`State`),width:`7em`,sortBy:e=>pack.states[e.state]?.name||``,sortType:`alpha`},{key:`culture`,label:P(`Culture`),width:`7em`,mobileHidden:!0,sortBy:e=>pack.cultures[e.culture]?.name||``,sortType:`alpha`},{key:`group`,label:P(`Group`),width:`7em`,mobileHidden:!0,sortBy:e=>e.group||``,sortType:`alpha`},{key:`population`,label:P(`Population`),width:`7em`,defaultSort:`desc`,sortBy:e=>e.population*options.map.units.population.scale*options.map.units.population.urbanization.rate},{key:`grossproduct`,label:P(`Product`),width:`6.5em`,hidden:!0,mobileHidden:!0,sortBy:e=>j(e.product||0,2)},{key:`prosperity`,label:P(`Prosperity`),width:`6.5em`,mobileHidden:!0,tip:N(E.prosperity(),E.openValue()),sortBy:e=>c.getBurg(e.i)?.prosperity??-1},{key:`development`,label:P(`Development`),width:`7.5em`,hidden:!0,mobileHidden:!0,tip:P(`Development of the burg's land, 0–100, and its era`),sortBy:e=>pack.cells.development?.[e.cell]??-1},{key:`productpercapita`,label:P(`Wealth`),width:`6.5em`,mobileHidden:!0,tip:N(E.wealth(),E.openValue()),sortBy:e=>j(e.population>0?(e.product||0)/e.population:0,2)},{key:`treasury`,label:P(`Balance`),width:`6.5em`,hidden:!0,mobileHidden:!0,sortBy:e=>j(e.treasury||0,2)},{key:`capital`,label:P(`Capital`),icon:`icon-star-empty`,width:`2.2em`,mobileHidden:!0,sortBy:e=>+!!e.capital},{key:`port`,label:P(`Port`),icon:`icon-anchor`,width:`2.2em`,mobileHidden:!0,sortBy:e=>+!!e.port},{key:`market`,label:P(`Market`),icon:`icon-store`,width:`2.2em`,mobileHidden:!0,sortBy:e=>+!!J(e)},{key:`tags`,label:P(`Tags`),width:`10em`,hidden:!0,sortBy:e=>a.format(e.tags),sortType:`alpha`},{key:`edit`,width:`1.1em`},{key:`lock`,width:`1.1em`},{key:`remove`,width:`1.4em`,permanent:!0}],B=y({dialogId:F,getData:()=>ne(F,q(),z),onUpdate:le});function V(e={}){options.app.mode||(R=w.get(F,`filters`,()=>({search:``,stateId:-1,cultureId:-1})),x.closeAll(`#${F}, .stable`),p.show(`burgIcons`,`labels`),e.stateId!=null&&(R.stateId=e.stateId),e.cultureId!=null&&(R.cultureId=e.cultureId),H(),G(),ve(),B.reset(),x.open(F,{title:P(`Burgs Overview`),onClose:U,width:`fit-content`,position:L}))}function H(){x.destroy(`burgsOverview`);let e=`<div id="burgsOverview" class="dialog stable editorDialog">
      <div id="burgsBody" class="table">${v({dialogId:F,columns:z})}</div>
      <div id="burgsFilters" data-tip="${P(`Apply a filter`)}" class="editorFilters">
        <label for="burgsSearch" data-tip="${P(`Filter by name, province, state, culture, group, or tag`)}"
          >${P(`Search`)}: <input id="burgsSearch" type="search"
        /></label>
        <label for="burgsFilterState"
          >${P(`State`)}:
          <select id="burgsFilterState"></select
        ></label>
        <label for="burgsFilterCulture"
          >${P(`Culture`)}:
          <select id="burgsFilterCulture"></select
        ></label>
      </div>
      <div id="burgsFooter" class="totalLine">
        <div data-tip="${P(`Burgs displayed`)}" style="margin-left: 5px">
          ${P(`Burgs`)}:&nbsp;<span id="burgsFooterBurgs">${P(`{{shown}} of {{total}}`,{shown:0,total:0})}</span>
        </div>
        <div data-tip="${P(`Average population`)}" style="margin-left: 12px" data-col="population">
          ${P(`Avg population`)}:&nbsp;<span id="burgsFooterPopulation" style="line-height: 1.4em">0</span>
        </div>
        <div data-tip="${E.prosperity()}" style="margin-left: 12px" data-col="prosperity">
          ${P(`Avg prosperity`)}:&nbsp;<span id="burgsFooterProsperity">0</span>
        </div>
        <div data-tip="${E.product()}" style="margin-left: 12px" data-col="grossproduct">
          ${P(`Avg product`)}:&nbsp;<span id="burgsFooterGrossProduct">0</span> 🟡
        </div>
        <div data-tip="${E.wealth()}" style="margin-left: 12px" data-col="productpercapita">
          ${P(`Avg wealth`)}:&nbsp;<span id="burgsFooterProductPerCapita">0</span> 🟡
        </div>
        <div data-tip="${E.treasury()}" style="margin-left: 12px" data-col="treasury">
          ${P(`Avg balance`)}:&nbsp;<span id="burgsFooterTreasury">0</span> 🟡
        </div>
      </div>
      <div id="burgsBottom" class="editorToolbar">
        <button id="burgsOverviewRefresh" data-tip="${P(`Refresh`)}" class="icon-cw"></button>
        <button id="burgsGroupsEditorButton" data-tip="${P(`Edit burg groups`)}" class="icon-cog"></button>
        <button id="burgsChart" data-tip="${P(`Burgs bubble chart`)}" class="icon-chart-area"></button>
        <button
          id="regenerateBurgNames"
          data-tip="${P(`Regenerate burg names based on assigned culture`)}"
          class="icon-retweet"
        ></button>
        <button id="addNewBurg" data-tip="${N(P(`Add`),P(`Hold Shift to add multiple`))}" class="icon-plus"></button>
        <button
          id="burgsExport"
          data-tip="${P(`Save data as a CSV file`)}"
          class="icon-download"
        ></button>
        <button id="burgsImport" data-tip="${P(`Upload data from a CSV file`)}" class="icon-upload"></button>
        <button id="burgsLockAll" data-tip="${P(`Lock or unlock all burgs`)}" class="icon-lock"></button>
        <button
          id="burgsRemoveAll"
          data-tip="${P(`Remove all unlocked burgs except for capitals. To remove a capital remove its state first`)}"
          class="icon-trash"
        ></button>
      </div>
    </div>`;n(`dialogs`).insertAdjacentHTML(`beforeend`,e),n(`burgsSearch`).value=R.search,te(F,B.reset),C(F,({target:e,cellId:t})=>{let n=pack.cells.burg[t];if(n)return n;let r=e.closest(`[data-layer=labels] [data-label-type='burg'][data-id], [data-layer=burgIcons] [data-id]`);return r?Number(r.dataset.id):void 0}),ee({dialogId:F,columns:z,onUpdate:()=>x.update(F,{width:`fit-content`,position:L})}),n(`burgsOverviewRefresh`).addEventListener(`click`,W),n(`burgsGroupsEditorButton`).addEventListener(`click`,()=>r.BurgGroupEditor.open()),n(`burgsChart`).addEventListener(`click`,Q),n(`burgsFilterState`).addEventListener(`change`,K),n(`burgsFilterCulture`).addEventListener(`change`,K),n(`burgsSearch`).addEventListener(`input`,K),n(`regenerateBurgNames`).addEventListener(`click`,he),n(`addNewBurg`).addEventListener(`click`,()=>void r.BurgCreator.toggle()),n(`burgsExport`).addEventListener(`click`,$),n(`burgsImport`).addEventListener(`click`,()=>g.pick(be)),n(`burgsLockAll`).addEventListener(`click`,_e),n(`burgsRemoveAll`).addEventListener(`click`,ge)}function U(){t(`addBurgTool`)?.classList.contains(`pressed`)&&r.BurgCreator.stop(),x.destroy(`burgsOverview`)}function W(){G(),B.reset()}function G(){let e=n(`burgsFilterState`);new Set(pack.states.filter(e=>!e.removed).map(e=>e.i)).has(R.stateId)||(R.stateId=-1),e.options.length=0,e.options.add(new Option(P(`All`),`-1`,!1,R.stateId===-1)),e.options.add(new Option(pack.states[0].name,`0`,!1,R.stateId===0)),pack.states.filter(e=>e.i&&!e.removed).sort((e,t)=>e.name>t.name?1:-1).forEach(t=>void e.options.add(new Option(t.name,String(t.i),!1,t.i===R.stateId)));let t=n(`burgsFilterCulture`);new Set(pack.cultures.filter(e=>!e.removed).map(e=>e.i)).has(R.cultureId)||(R.cultureId=-1),t.options.length=0,t.options.add(new Option(P(`All`),`-1`,!1,R.cultureId===-1)),t.options.add(new Option(pack.cultures[0].name,`0`,!1,R.cultureId===0)),pack.cultures.filter(e=>e.i&&!e.removed).sort((e,t)=>e.name>t.name?1:-1).forEach(e=>void t.options.add(new Option(e.name,String(e.i),!1,e.i===R.cultureId))),w.set(F,`filters`,R)}function K(){R.search=n(`burgsSearch`).value,R.stateId=+n(`burgsFilterState`).value,R.cultureId=+n(`burgsFilterCulture`).value,w.set(F,`filters`,R),B.reset()}function q(){let e=R.search.toLowerCase().trim(),t=pack.burgs.filter(e=>e.i&&!e.removed);return e&&(t=t.filter(t=>{let n=pack.states[t.state]?.name||``,r=pack.cells.province[t.cell],i=r&&pack.provinces[r]?.name||``,o=pack.cultures[t.culture]?.name||``;return a.matches(e,t.name,t.tags,[n,i,o,t.group])})),R.stateId!==-1&&(t=t.filter(e=>e.state===R.stateId)),R.cultureId!==-1&&(t=t.filter(e=>e.culture===R.cultureId)),t}function le(e){let t=n(`burgsBody`),i=pack.burgs.filter(e=>e.i&&!e.removed).length;t.querySelectorAll(`:scope > .states`).forEach(e=>{e.remove()});let s=``,l=0,u=0,d=0,f=0,p=0,m=0;for(let t of e.all){let e=t.population*options.map.units.population.scale*options.map.units.population.urbanization.rate,n=j(t.product||0,2),r=j(t.population>0?(t.product||0)/t.population:0,2),i=j(t.treasury||0,2);l+=e,u+=n,d+=r,f+=i;let a=c.getBurg(t.i);a&&(p+=a.prosperity,m++)}let h=E.treasury(),g=E.open();for(let t of e.rows){let e=t.population*options.map.units.population.scale*options.map.units.population.urbanization.rate,n=j(t.product||0,2),r=j(t.population>0?(t.product||0)/t.population:0,2),i=j(t.treasury||0,2),l=c.getBurg(t.i),u=J(t),d=pack.states[t.state].name,f=pack.cells.province[t.cell],p=f?pack.provinces[f].name:``,m=pack.cultures[t.culture].name;s+=`<div
        class="states"
        data-id=${t.i}
        data-name="${t.name}"
        data-state="${d}"
        data-province="${p}"
        data-culture="${m}"
        data-group="${t.group}"
        data-population=${e}
        data-grossproduct=${n}
        data-productpercapita=${r}
        data-prosperity="${l?j(l.prosperity*100):``}"
        data-treasury=${i}
      >
        <span data-tip="${P(`Click to zoom`)}" class="icon-dot-circled pointer" data-col="locate"></span>
        <input data-tip="${P(`Name`)}" class="burgName" value="${t.name}" data-col="name" disabled />
        <input data-tip="${P(`Burg province`)}" value="${p}" data-col="province" disabled />
        <input data-tip="${P(`Burg state`)}" value="${d}" data-col="state" disabled />
        <input data-tip="${P(`Dominant culture`)}" value="${m}" data-col="culture" disabled />
        <input data-tip="${P(`Burg group`)}" value="${t.group}" data-col="group" disabled />
        <div data-col="population">
          <span data-tip="${P(`Burg population`)}" class="icon-male"></span>
          <input data-tip="${P(`Burg population`)}" value=${M(e)} disabled />
        </div>
        <div data-col="grossproduct" class="burgEconomy pointer" data-tip="${N(E.product(),g)}">
          <span>🟡</span>
          <input class="pointer" value=${n} readonly />
        </div>
        <div data-col="prosperity" class="burgEconomy pointer" data-tip="${l?N(re(l.prosperity),g):E.noData()}">
          ${l?T(l.prosperity):`—`}
        </div>
        ${pack.cells.development?`<div data-tip="${_(pack.cells.development[t.cell])}" data-col="development">${pack.cells.development[t.cell]}</div>`:`<div class="placeholder" data-col="development"></div>`}
        <div data-col="productpercapita" class="burgEconomy pointer" data-tip="${N(E.wealth(),g)}">
          <span>🟡</span>
          <input class="pointer" value=${r} readonly />
        </div>
        <div data-col="treasury" class="burgEconomy pointer" data-tip="${N(h,g)}">
          <span>🟡</span>
          <input class="pointer" value=${i} readonly />
        </div>
        <span data-col="capital"
          data-tip="${t.capital?P(`This burg is a state capital`):P(`This burg is NOT a state capital`)}"
          class="icon-star-empty${t.capital?``:` inactive`}"></span>
        <span data-col="port" data-tip="${t.port?P(`This burg is a port`):P(`This burg is NOT a port`)}"
          class="icon-anchor${t.port?``:` inactive`}"></span>
        <span data-col="market"
          data-tip="${u?P(`Center of the {{market}} market. Click to open`,{market:o.getName(u)}):P(`This burg is NOT a market center`)}"
          class="icon-store${u?` pointer`:` inactive`}" data-market="${u?.i??``}"></span>
        <div data-col="tags">
          <input
            data-tip="${P(`Tags (comma-separated)`)}"
            class="burgTags"
            value="${a.format(t.tags)}"
            placeholder="${P(`Tags`)}"
            autocorrect="off"
            spellcheck="false"
          />
        </div>
        <span data-col="edit" data-tip="${P(`Edit Burg`)}" class="icon-pencil"></span>
        <span data-col="lock" class="locks pointer ${t.lock?`icon-lock`:`icon-lock-open inactive`}" data-lock-tip></span>
        <span data-col="remove" data-tip="${P(`Remove`)}" class="icon-trash-empty"></span>
      </div>`}t.insertAdjacentHTML(`beforeend`,s),n(`burgsFooterBurgs`).innerHTML=P(`{{shown}} of {{total}}`,{shown:e.all.length,total:i}),n(`burgsFooterPopulation`).innerHTML=e.all.length?M(l/e.all.length):`0`,n(`burgsFooterGrossProduct`).innerHTML=e.all.length?String(j(u/e.all.length,2)):`0`,n(`burgsFooterProductPerCapita`).innerHTML=e.all.length?String(j(d/e.all.length,2)):`0`,n(`burgsFooterTreasury`).innerHTML=e.all.length?String(j(f/e.all.length,2)):`0`,n(`burgsFooterProsperity`).innerHTML=m?T(p/m):`—`,b(n(`burgsFooter`),e,B.goto),t.querySelectorAll(`div.states`).forEach(e=>void e.addEventListener(`mouseenter`,e=>Y(e))),t.querySelectorAll(`div.states`).forEach(e=>void e.addEventListener(`mouseleave`,()=>X())),t.querySelectorAll(`div > span.icon-dot-circled`).forEach(e=>void e.addEventListener(`click`,de)),t.querySelectorAll(`div > span.locks`).forEach(e=>void e.addEventListener(`click`,fe)),t.querySelectorAll(`div > span.icon-pencil`).forEach(e=>void e.addEventListener(`click`,pe)),t.querySelectorAll(`.burgEconomy`).forEach(e=>{e.addEventListener(`click`,()=>r.BurgEconomyOverview.open(+e.closest(`.states`).dataset.id))}),t.querySelectorAll(`span.icon-store[data-market]`).forEach(e=>{e.dataset.market&&e.addEventListener(`click`,()=>r.MarketOverview.open(+e.dataset.market))}),t.querySelectorAll(`div > input.burgTags`).forEach(e=>void e.addEventListener(`change`,ue)),t.querySelectorAll(`div > span.icon-trash-empty`).forEach(e=>void e.addEventListener(`click`,me))}function J(e){return pack.markets.find(t=>t.centerBurgId===e.i)}function ue(){let e=this.closest(`.states`),t=Number(e.dataset.id),n=pack.burgs[t];n&&(a.set(n,this.value),this.value=a.format(n.tags),R.search&&B.refresh())}function Y(t){let n=+t.target.dataset.id,r=e(p.get(`labels`).find()).select(`[data-label-type='burg'][data-id='${n}']`);r.size()&&r.classed(`drag`,!0)}function X(){e(p.get(`labels`).find()).selectAll(`text[data-label-type='burg'].drag`).classed(`drag`,!1)}function de(){let e=+this.closest(`.states`).dataset.id,{x:t,y:n}=pack.burgs[e];k(t,n,8,2e3)}function fe(){let e=+this.closest(`.states`).dataset.id;s.setLocked(e,!pack.burgs[e].lock),this.classList.contains(`icon-lock`)?(this.classList.remove(`icon-lock`),this.classList.add(`icon-lock-open`),this.classList.add(`inactive`)):(this.classList.remove(`icon-lock-open`),this.classList.add(`icon-lock`),this.classList.remove(`inactive`))}function pe(){let e=+this.closest(`.states`).dataset.id;r.BurgEditor.open(e)}function me(){let e=+this.closest(`.states`).dataset.id;pack.burgs[e].capital?A(N(P(`You cannot remove the capital`),P(`You must change the state capital first`)),!1,`error`):pack.markets?.some(t=>t.centerBurgId===e)?A(P(`You cannot remove a market center burg. Please remove the market first`),!1,`error`):x.confirm({title:P(`Remove`),message:`${P(`Are you sure you want to remove the burg?`)}<br>${P(`This action cannot be reverted`)}`,confirm:P(`Remove`),onConfirm:()=>{s.remove(e),S(),f(`burg`,e),B.refresh(),p.draw(`burgIcons`,`labels`,`goods`,`trade`)}})}function he(){s.regenerateNames(q().filter(({lock:e})=>!e)),B.refresh(),p.draw(`labels`)}var Z=(e,t)=>m().id(e=>String(e.id)).parentId(e=>{let n=t(e);return n==null?n:String(n)})(e).sum(e=>e.population??0).sort((e,t)=>t.value-e.value);function Q(){let t=pack.states.map(e=>{let t=e.color?e.color:`#ccc`,n=e.fullName?e.fullName:e.name;return{id:e.i,state:e.i?0:null,color:t,name:n}}),r=pack.burgs.filter(e=>e.i&&!e.removed).map(e=>{let n=e.i+t.length-1,r=e.population,i=e.capital,a=pack.cells.province[e.cell],o=a?a+t.length-1:e.state;return{id:n,i:e.i,state:e.state,culture:e.culture,province:a,parent:o,name:e.name,population:r,capital:i,x:e.x,y:e.y}}),i=[...t,...r];if(i.length<2){A(P(`No burgs to show`),!1,`error`);return}let a=Z(i,e=>e.state),o=n(`uiSize`).valueAsNumber,s=150+200*o,c=150+200*o,l={top:0,right:-50,bottom:-10,left:-50},u=s-l.left-l.right,d=c-l.top-l.bottom,f=h().size([u,d]).padding(3),p=document.createElement(`div`);p.innerHTML=`<select id="burgsTreeType" style="display:block; margin-left:13px; font-size:11px">
      <option value="states" selected>${P(`Group by state`)}</option>
      <option value="cultures">${P(`Group by culture`)}</option>
      <option value="parent">${P(`Group by province and state`)}</option>
      <option value="provinces">${P(`Group by province`)}</option>
    </select><div id='burgsInfo' style='text-align: center; font-family: var(--sans-serif); font-style: italic; font-size: 12px'>&#8205;</div>`;let m=e(p).insert(`svg`,`#burgsInfo`).attr(`id`,`burgsTree`).attr(`width`,s).attr(`height`,c-10).attr(`stroke-width`,2).append(`g`).attr(`transform`,`translate(-50, -10)`);p.querySelector(`#burgsTreeType`).addEventListener(`change`,y);let g=m.selectAll(`circle`).data(f(a).leaves()).join(`circle`).attr(`data-id`,e=>e.data.i??null).attr(`r`,e=>e.r).attr(`fill`,e=>e.parent.data.color).attr(`cx`,e=>e.x).attr(`cy`,e=>e.y).on(`mouseenter`,(e,t)=>_(e,t)).on(`mouseleave`,e=>v(e)).on(`click`,(e,t)=>k(t.data.x,t.data.y,8,2e3));function _(t,r){e(t.target).transition().duration(1500).attr(`stroke`,`#c13119`);let i=r.data.name,a=r.parent.data.name,o=M(r.value*options.map.units.population.scale*options.map.units.population.urbanization.rate);n(`burgsInfo`).innerHTML=`${i}. ${a}. ${`${P(`Population`)}: ${o}`}`,Y(t),A(P(`Click to zoom`))}function v(t){X(),n(`burgsInfo`)&&(n(`burgsInfo`).innerHTML=`&#8205;`,e(t.target).transition().attr(`stroke`,null),A(``))}function y(){let e=()=>pack.states.map(e=>{let t=e.color?e.color:`#ccc`,n=e.fullName?e.fullName:e.name;return{id:e.i,state:e.i?0:null,color:t,name:n}}),t=()=>pack.cultures.map(e=>{let t=e.color?e.color:`#ccc`;return{id:e.i,culture:e.i?0:null,color:t,name:e.name}}),n=()=>{let e=pack.states.map(e=>{let t=e.color?e.color:`#ccc`,n=e.fullName?e.fullName:e.name;return{id:e.i,parent:e.i?0:null,color:t,name:n}}),t=pack.provinces.filter(e=>e.i&&!e.removed).map(t=>({id:t.i+e.length-1,parent:t.state,color:t.color,name:t.fullName}));return[...e,...t]},i=()=>pack.provinces.map(e=>{let t=e.color?e.color:`#ccc`,n=e.fullName?e.fullName:e.name;return{id:e.i?e.i:0,province:e.i?0:null,color:t,name:n}}),a=e=>{if(this.value===`states`)return e.state;if(this.value===`cultures`)return e.culture;if(this.value===`parent`)return e.parent;if(this.value===`provinces`)return e.province},o={states:e,cultures:t,parent:n,provinces:i}[this.value]();r.forEach(e=>{e.id=e.i+o.length-1});let s=Z([...o,...r],a);g.data(f(s).leaves()).transition().duration(2e3).attr(`data-id`,e=>e.data.i??null).attr(`fill`,e=>e.parent.data.color).attr(`cx`,e=>e.x).attr(`cy`,e=>e.y).attr(`r`,e=>e.r)}x.message({message:p,title:P(`Burgs bubble chart`),width:`fit-content`,position:{my:`left bottom`,at:`left+10 bottom-10`,of:`svg`},buttons:[]})}function $(){let{coordinates:e}=options.map.geography,{scale:t,urbanization:n}=options.map.units.population,r=oe(),f=[...I,...O].map(e=>e===`Elevation`?`Elevation (${options.map.units.height.unit})`:e),p=pack.burgs.filter(e=>e.i&&!e.removed).map(f=>{let p=pack.provinces[pack.cells.province[f.cell]],m=grid.cells.temp[pack.cells.g[f.cell]],h=o.ofBurg(f);return[f.i,f.name,f.meaning?i.write(f.meaning):``,p?.i?p.name:``,p?.i?p.fullName:``,pack.states[f.state].name,pack.states[f.state].fullName,pack.cultures[f.culture].name,pack.religions[pack.cells.religion[f.cell]].name,f.group,f.type,j(f.population*t*n.rate),h?o.getName(h):``,j(f.product||0,2),j(f.population>0?(f.product||0)/f.population:0,2),c.getBurg(f.i)?j(c.getBurg(f.i).prosperity*100):``,j(f.treasury||0,2),D(f.adjustments),f.x,f.y,se(f.y,e,options.map.graph.height,2),ce(f.x,e,options.map.graph.width,2),parseInt(l(pack.cells.h[f.cell]),10),u(m),d(m),f.capital?`capital`:``,f.port?`port`:``,f.citadel?`citadel`:``,f.walls?`walls`:``,f.plaza?`plaza`:``,f.temple?`temple`:``,f.shanty?`shanty town`:``,f.coa?JSON.stringify(f.coa).replace(/"/g,``).replace(/,/g,`;`):``,s.getPreview(f).link,a.format(f.tags),...ie(f,r)]});g.download(`Burgs`,f,p)}function ge(){let e=()=>pack.burgs.filter(e=>e.i&&!e.removed&&!(e.capital||e.lock)&&!pack.markets?.some(t=>t.centerBurgId===e.i));x.confirm({title:P(`Remove burgs ({{burgs}})`,{burgs:e().length}),message:`${P(`Are you sure you want to remove all unlocked burgs except for capitals and market centers?`)}<br><i>${P(`To remove a capital you have to remove its state first`)}</i>`,confirm:P(`Remove`),onConfirm:()=>{for(let t of e())s.remove(t.i),f(`burg`,t.i);S(),B.refresh(),p.draw(`burgIcons`,`labels`,`goods`,`trade`)}})}function _e(){let e=pack.burgs.filter(e=>e.i&&!e.removed),t=e.every(e=>e.lock);for(let n of e)s.setLocked(n.i,!t);B.refresh(),n(`burgsLockAll`).className=t?`icon-lock`:`icon-lock-open`}function ve(){let e=pack.burgs.every(({lock:e,i:t,removed:n})=>e||!t||n);n(`burgsLockAll`).className=e?`icon-lock-open`:`icon-lock`}var ye=[[`Citadel`,`citadel`],[`Walls`,`walls`],[`Plaza`,`plaza`],[`Temple`,`temple`],[`Shanty Town`,`shanty`]];async function be(e){let{scale:t,urbanization:n}=options.map.units.population,i=e=>e&&pack.burgs[e]&&!pack.burgs[e].removed?pack.burgs[e]:void 0,o=pack.burgs.filter(e=>e?.i&&!e.removed),c=new Set(o.filter(e=>e.capital).map(e=>e.i)),l=new Map(o.map(e=>[e.i,s.getPreview(e).link]));await r.CsvUpload.update(e,[...I,...O],{find:i,units:[`Elevation`],text:[`Burg`,`Meaning`,`Tags`]},(e,r)=>{let o=i(e);r.apply(`Culture`,t=>s.setCulture(e,g.byName(pack.cultures,t).i),pack.cultures[o.culture]?.name),r.named(`Burg`,`burg`,o),r.apply(`Group`,t=>s.setGroup(e,t),o.group),r.apply(`Type`,t=>s.setType(e,t),o.type),r.apply(`Population`,t=>s.setPopulation(e,+t),j(o.population*t*n.rate)),r.assign(`Adjustments`,t=>s.setAdjustments(e,ae(t)),D(o.adjustments)),r.apply(`Capital`,()=>s.setCapital(e),c.has(e)?`capital`:``),r.assign(`Port`,t=>s.setPort(e,!!t),o.port?`port`:``);for(let[t,n]of ye)r.assign(t,t=>s.setBuilding(e,n,!!t),o[n]?t.toLowerCase():``);r.apply(`Preview link`,t=>s.setLink(e,t),l.get(e)),r.assign(`Tags`,e=>a.set(o,e),a.format(o.tags))})&&(p.draw(`burgIcons`,`labels`,`emblems`,`population`),W())}var xe={open:V,showChart:Q,exportCsv:$};export{xe as BurgsOverview};