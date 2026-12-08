import{B as e,a as t,i as n,n as r,o as i}from"./node-utils-DZOQ1SIg.js";import{t as a}from"./controllers-DGTxGFrH.js";import{n as o}from"./named-places-D3deIRJp.js";import{$ as s,A as c,F as l,Ft as u,P as d,gn as f,jt as p,pr as m,v as h,vt as g,yn as _}from"./options-model-Ddyd2UFR.js";import{n as v}from"./military-generator-DqiUJ635.js";import{c as y}from"./prosperity-B_pbmCM1.js";import{o as b,t as x}from"./pack-generator-CjeUNDGn.js";import{n as ee}from"./stability-BLmeEYYD.js";import{o as S,s as C}from"./units-Dzz0qx4y.js";import{t as te}from"./stratify-CGdiYggi.js";import{t as ne}from"./pack-CyBKcrr4.js";import{at as re,c as w,dt as ie,n as ae,s as oe,st as T,t as E}from"./layers-Bb0MXkkc.js";import{t as D}from"./csv-B3baV9oF.js";import{C as O,H as k,T as se,f as ce,o as le,s as ue,t as de,v as fe,x as pe,y as me}from"./app-CdBUpbdM.js";import{t as he}from"./development-view-BFfCsb60.js";import{a as ge,i as _e,o as ve,r as ye,t as A}from"./dialog-CpcABgC1.js";import{t as j}from"./highlighting-C4S1jx9p.js";import{t as M}from"./state-B2hBYDzv.js";import{F as N,M as be,c as xe,i as P,l as F,s as Se,x as Ce}from"./economy-view-BeAX6qjQ.js";import{t as we}from"./annex-mode-DaC5kn0Y.js";import{i as Te,n as Ee}from"./highlight-BzoqaLUR.js";import{m as De}from"./zoom-DkacNm9C.js";import{s as I,t as Oe}from"./tooltips-D6NWWMXO.js";import{b as ke}from"./notices-BpFJHwDz.js";import{D as L,O as R,f as Ae,n as z,p as je,r as B}from"./index-DQlhR4J-.js";var V=`statesEditor`,H={my:`right top`,at:`right-10 top+10`,of:`svg`},U,W=[],G=[{key:`color`,width:`1.2em`,permanent:!0},{key:`name`,label:B(`State`),width:`7em`,permanent:!0,sortBy:e=>e.name||``,sortType:`alpha`},{key:`emblem`,width:`1.4em`},{key:`form`,label:B(`Form`),width:`8em`,mobileHidden:!0,sortBy:e=>e.i&&e.formName||``,sortType:`alpha`},{key:`capital`,label:B(`Capital`),width:`10em`,sortBy:e=>e.i&&pack.burgs[e.capital]?.name||``,sortType:`alpha`},{key:`culture`,label:B(`Culture`),width:`6em`,mobileHidden:!0,sortBy:e=>e.i&&pack.cultures[e.culture]?.name||``,sortType:`alpha`},{key:`burgs`,label:B(`Burgs`),width:`5em`,mobileHidden:!0,sortBy:e=>e.burgs||0},{key:`cells`,label:B(`Cells`),width:`5em`,hidden:!0,mobileHidden:!0,sortBy:e=>e.cells||0},{key:`area`,label:B(`Area`),width:`7em`,mobileHidden:!0,defaultSort:`desc`,sortBy:e=>S(e.area||0)},{key:`population`,label:B(`Population`),width:`6em`,sortBy:e=>L((e.rural||0)*options.map.units.population.scale+(e.urban||0)*options.map.units.population.scale*options.map.units.population.urbanization.rate)},{key:`treasury`,label:B(`Balance`),width:`6em`,hidden:!0,mobileHidden:!0,tip:z(P.stateTreasury(),P.openValue()),sortBy:e=>e.economy.treasury||0},{key:`burden`,label:B(`Tax burden`),width:`6em`,hidden:!0,mobileHidden:!0,tip:z(B(`Tax burden: the taxes' share of the product`),P.openValue()),sortBy:e=>{let t=e.i?v.ofState(e.i):null;return t?.product?t.taxes/t.product*100:-1}},{key:`corruption`,label:B(`Corruption`),width:`6em`,hidden:!0,mobileHidden:!0,tip:z(P.corruption(),P.openValue()),sortBy:e=>e.i?y.ofState(e,e.economy.collected):0},...g.map(e=>({key:e,label:_[e],width:`6em`,hidden:!0,mobileHidden:!0,tip:z(P.expenseTip(e),P.openValue()),sortBy:t=>t.i?t.economy.budget[e]:-1})),{key:`prosperity`,label:B(`Prosperity`),width:`6em`,mobileHidden:!0,tip:z(P.prosperity(),P.openValue()),sortBy:e=>v.ofState(e.i)?.prosperity??-1},{key:`stability`,label:B(`Stability`),width:`6em`,mobileHidden:!0,tip:z(P.stability(),B(`Click a value to open the stability overview`)),sortBy:e=>ee.get(e.i)?.stability??-1},{key:`product`,label:B(`Product`),width:`6em`,hidden:!0,mobileHidden:!0,tip:z(P.stateProduct(),P.openValue()),sortBy:e=>v.ofState(e.i)?.product??0},{key:`wealth`,label:B(`Wealth`),width:`6em`,hidden:!0,mobileHidden:!0,tip:z(P.wealth(),P.openValue()),sortBy:e=>v.ofState(e.i)?.wealth??0},{key:`development`,label:B(`Development`),width:`7.5em`,hidden:!0,mobileHidden:!0,tip:B(`Development: the people's average technology, 0–100, and its era`),sortBy:e=>W[e.i]??-1},{key:`type`,label:B(`Type`),width:`5em`,hidden:!0,sortBy:e=>e.i&&e.type||``,sortType:`alpha`},{key:`expansionism`,label:B(`Expansion`),width:`5em`,hidden:!0,sortBy:e=>e.i&&e.expansionism||0},{key:`tags`,label:B(`Tags`),width:`10em`,hidden:!0,sortBy:e=>u.format(e.tags),sortType:`alpha`},{key:`note`,width:`1.1em`},{key:`locate`,width:`1.1em`},{key:`focus`,width:`1.1em`},{key:`lock`,width:`1.1em`},{key:`remove`,width:`1.4em`,permanent:!0}],Me=`Id.State.Meaning.Full Name.Form.Color.Capital.Culture.Type.Expansionism.Cells.Burgs.Area.Total Population.Rural Population.Urban Population.Provinces.Neighbors.Sales Tax.Poll Tax.Market License.Adjustments.Court.Administration.Infrastructure.Military.Corruption.Treasury.Tags`.split(`.`);function Ne(){let e=U?.search,t=pack.states.filter(e=>!e.removed);return e?t.filter(t=>t.i?u.matches(e,t.name,t.tags,[t.fullName]):u.matches(e,t.name)):t}var K=_e({dialogId:V,getData:()=>(W=s.getAverages(pack.cells.state),ue(V,Ne(),G)),onUpdate:ze});function Pe(){options.app.mode||(U=M.get(V,`filters`,()=>({search:``})),A.closeAll(`#${V}, .stable`),E.show(`states`,`borders`),E.hide(`cultures`,`biomes`,`religions`),Fe(),l.collectStatistics(),K.reset(),A.open(V,{title:B(`States Editor`),resizable:!1,position:H,onClose:Re}))}function Fe(){A.destroy(V);let t=`<div id="${V}" class="dialog stable editorDialog">
    <div id="statesBodySection" class="table" data-type="absolute">
      ${ge({dialogId:V,columns:G})}
    </div>

    <div id="statesFilters" class="editorFilters">
      <label for="statesSearch" data-tip="${B(`Filter by name or tag`)}">${B(`Search`)}: <input id="statesSearch" type="search" autocomplete="off" /></label>
    </div>

    <div id="statesFooter" class="totalLine">
      <div data-tip="${B(`States number`)}" style="margin-left: 5px">${B(`States`)}:&nbsp;<span id="statesFooterStates">0</span></div>
      <div data-tip="${B(`Number of burgs`)}" style="margin-left: 12px" data-col="burgs">${B(`Burgs`)}:&nbsp;<span id="statesFooterBurgs">0</span></div>
      <div data-tip="${B(`Total land area`)}" style="margin-left: 12px" data-col="area">${B(`Land area`)}:&nbsp;<span id="statesFooterArea">0</span></div>
      <div data-tip="${B(`Total population`)}" style="margin-left: 12px" data-col="population">${B(`Population`)}:&nbsp;<span id="statesFooterPopulation">0</span></div>
      <div data-tip="${P.stateTreasury()}" style="margin-left: 12px" data-col="treasury">${B(`Avg balance`)}:&nbsp;<span id="statesFooterTreasury">0</span></div>
      <div data-tip="${P.prosperity()}" style="margin-left: 12px" data-col="prosperity">${B(`Avg prosperity`)}:&nbsp;<span id="statesFooterProsperity">—</span></div>
    </div>

    <div id="statesBottom" class="editorToolbar">
      <button id="statesEditorRefresh" data-tip="${B(`Refresh`)}" class="icon-cw"></button>
      <button id="statesEditStyle" data-tip="${B(`Edit style in Style Editor`)}" class="icon-adjust"></button>
      <button id="statesLegend" data-tip="${B(`Toggle Legend box`)}" class="icon-list-bullet"></button>
      <button id="statesPercentage" data-tip="${B(`Toggle percentage / absolute values views`)}" class="icon-percent"></button>
      <button id="statesChart" data-tip="${B(`States bubble chart`)}" class="icon-chart-area"></button>

      <button id="statesRegenerate" data-tip="${B(`Show`)}" class="icon-cog-alt"></button>
      <div id="statesRegenerateButtons" style="display: none">
        <button id="statesRegenerateBack" data-tip="${B(`Hide`)}" class="icon-cog-alt"></button>
        <button id="statesRandomize" data-tip="${B(`Randomize states Expansion value and re-calculate states and provinces`)}" class="icon-shuffle"></button>
        <button id="statesRecalculate" data-tip="${B(`Recalculate states based on current values of growth-related attributes`)}" class="icon-retweet"></button>
        <div data-tip="${B(`Allow states neutral distance, expansion and type changes to take an immediate effect`)}" style="display: inline-block">
          ${k(`statesAutoChange`,`<i>${B(`auto-apply changes`)}</i>`)}
        </div>
        <div data-tip="${B(`Allow system to change state labels when states data is change`)}" style="display: inline-block">
          ${k(`adjustLabels`,`<i>${B(`auto-change labels`)}</i>`)}
        </div>
      </div>

      <button id="statesManually" data-tip="${B(`Manually re-assign states`)}" class="icon-brush"></button>

      <button id="statesAdd" data-tip="${z(B(`Add`),B(`Hold Shift to add multiple`))}" class="icon-plus"></button>
      <button id="statesMerge" data-tip="${B(`Merge several states into one`)}" class="icon-layer-group"></button>
      <button id="statesAnnex" data-tip="${z(B(`Annex states: click the annexing state, then the states it absorbs`),B(`Hold Shift to keep annexing`))}" class="icon-crown"></button>
      <button id="statesExport" data-tip="${B(`Save data as a CSV file`)}" class="icon-download"></button>
      <button id="statesImport" data-tip="${B(`Upload data from a CSV file`)}" class="icon-upload"></button>
    </div>
  </div>`;n(`dialogs`).insertAdjacentHTML(`beforeend`,t),n(`statesSearch`).value=U.search,le(V,K.reset),j(V,({cellId:e})=>pack.cells.h[e]<20?void 0:pack.cells.state[e]),ye({dialogId:V,columns:G,onUpdate:()=>A.update(V,{width:`fit-content`,position:H})}),n(`statesSearch`).addEventListener(`input`,Ie),n(`statesEditorRefresh`).addEventListener(`click`,q),n(`statesEditStyle`).addEventListener(`click`,()=>void a.StyleEditor.open(`states`)),n(`statesLegend`).addEventListener(`click`,tt),n(`statesPercentage`).addEventListener(`click`,nt),n(`statesChart`).addEventListener(`click`,rt),n(`statesRegenerate`).addEventListener(`click`,it),n(`statesRegenerateBack`).addEventListener(`click`,ot),n(`statesRecalculate`).addEventListener(`click`,()=>Y(!0)),n(`statesRandomize`).addEventListener(`click`,at),n(`statesManually`).addEventListener(`click`,st),n(`statesAdd`).addEventListener(`click`,lt),n(`statesMerge`).addEventListener(`click`,dt),n(`statesAnnex`).addEventListener(`click`,$.toggle),n(`statesExport`).addEventListener(`click`,pt),n(`statesImport`).addEventListener(`click`,()=>D.pick(mt)),n(`statesBodySection`).addEventListener(`click`,t=>{let n=t.target,r=n.classList,i=n.closest(`.states`);if(!i)return;let o=Number(i.dataset.id);n.tagName===`FILL-BOX`?Ue(n):r.contains(`stateForm`)?Ge(o):r.contains(`name`)?We(o):r.contains(`coaIcon`)?a.EmblemsEditor.open(`state`,`stateCOA${o}`,pack.states[o]):r.contains(`icon-star-empty`)?Je(o):r.contains(`icon-dot-circled`)?a.BurgsOverview.open({stateId:o}):r.contains(`statePopulation`)?qe(o):n.closest(`.stateEconomy`)?a.EconomyOverview.open(`state`,o):n.closest(`.stateStability`)?a.StabilityOverview.open(o):r.contains(`icon-book`)?a.NotesEditor.open({type:`state`,id:o}):r.contains(`icon-pin`)?Qe(o,r):r.contains(`icon-target`)?Ee(e(E.get(`states`).find()).select(`#state${o}`).node(),4):r.contains(`icon-trash-empty`)?$e(o):(r.contains(`icon-lock`)||r.contains(`icon-lock-open`))&&ht(o,r)}),n(`statesBodySection`).addEventListener(`change`,e=>{let t=e.target,n=t.classList,r=t.closest(`.states`);if(!r)return;let i=+r.dataset.id;n.contains(`stateCulture`)?Ye(i,r,t.value):n.contains(`cultureType`)?Xe(i,r,t.value):n.contains(`statePower`)?Ze(i,r,t.value):n.contains(`stateTags`)&&Le(i,r,t)})}function Ie(e){U.search=e.target.value,M.set(V,`filters`,U),K.reset()}function Le(e,t,n){let r=pack.states[e];r&&(u.set(r,n.value),n.value=u.format(r.tags),t.dataset.tags=u.format(r.tags),U.search&&K.refresh())}function Re(){options.app.mode===`addState`&&X(),$.exit(),a.ColorPicker.close(),e(E.get(`debug`).find()).selectAll(`.highlight`).remove(),W=[]}function q(){l.collectStatistics(),A.isOpen(V)&&K.refresh()}function ze(t){let r=C(),i=0,a=0,o=0;for(let e of t.all){i+=S(e.area||0);let t=(e.rural||0)*options.map.units.population.scale,n=(e.urban||0)*options.map.units.population.scale*options.map.units.population.urbanization.rate;a+=L(t+n),o+=e.burgs||0}let s=``;for(let n of t.rows){let t=S(n.area||0),i=(n.rural||0)*options.map.units.population.scale,a=(n.urban||0)*options.map.units.population.scale*options.map.units.population.urbanization.rate,o=L(i+a),c=z(`${B(`Total population`)}: ${R(o)}`,`${B(`Rural population`)}: ${R(i)}`,`${B(`Urban population`)}: ${R(a)}`,B(`Click to edit`)),l=e(`#deftemp`).select(`#fog #focusState${n.i}`).size(),d=z(P.stateTreasury(),B(`Sales tax: {{rate}}%`,{rate:L((n.economy.salesTax||0)*100,1)}),B(`Poll tax: {{rate}} a head`,{rate:L(n.economy.pollTax||0,2)}),B(`Market license: {{fee}}`,{fee:L(n.economy.marketFee||0,2)}),B(`Corruption: {{rate}}%`,{rate:L(y.ofState(n,n.economy.collected))}),P.open()),f=n.i?v.ofState(n.i):null,p=ee.get(n.i),m=n.economy.budget,h=n.i?null:v.ofState(0);if(!n.i){s+=`<div
        class="states"
        data-id=${n.i}
        data-name="${n.name}"
        data-cells=${n.cells}
        data-area=${t}
        data-population=${o}
        data-burgs=${n.burgs}
        data-treasury="0"
        data-prosperity="${h?.prosperity??``}"
        data-product="${h?.product??``}"
        data-wealth="${h?.wealth??``}"
        data-color=""
        data-form=""
        data-capital=""
        data-culture=""
        data-type=""
        data-expansionism=""
        data-tags=""
      >
        <svg width="1em" height="1em" class="placeholder" data-col="color"></svg>
        <input data-tip="${z(B(`Neutral lands name`),B(`Click to change`))}" class="stateName name pointer italic" value="${n.name}" readonly data-col="name" />
        <svg class="coaIcon placeholder" viewBox="0 0 200 200" data-col="emblem"></svg>
        <input class="stateForm placeholder" value="none" data-col="form" />
        <div data-col="capital">
          <span class="icon-star-empty placeholder"></span>
          <div class="stateCapital placeholder"></div>
        </div>
        <select class="stateCulture placeholder" data-col="culture">${Be(0)}</select>
        <div data-col="burgs">
          <span data-tip="${B(`Click to overview neutral burgs`)}" class="icon-dot-circled pointer" style="padding-right: 1px"></span>
          <div data-tip="${B(`Number of burgs`)}" class="stateBurgs">${n.burgs}</div>
        </div>
        <div data-col="cells">
          <span data-tip="${B(`Number of cells`)}" class="icon-check-empty"></span>
          <div data-tip="${B(`Number of cells`)}" class="stateCells">${n.cells}</div>
        </div>
        <div data-col="area">
          <span data-tip="${B(`Neutral lands area`)}" style="padding-right: 4px" class="icon-map-o"></span>
          <div data-tip="${B(`Neutral lands area`)}" class="stateArea">${R(t)} ${r}</div>
        </div>
        <div data-col="population">
          <span data-tip="${c}" class="icon-male"></span>
          <div data-tip="${c}" class="statePopulation pointer">${R(o)}</div>
        </div>
        <div data-tip="${B(`Neutrals collect no taxes`)}" class="stateTreasury placeholder" data-col="treasury"></div>
        <div data-tip="${B(`Neutrals collect no taxes`)}" class="placeholder" data-col="burden"></div>
        <div data-tip="${B(`Neutrals collect no taxes`)}" class="placeholder" data-col="corruption"></div>
        ${g.map(e=>`<div data-tip="${B(`Neutrals collect no taxes`)}" class="placeholder" data-col="${e}"></div>`).join(``)}
        ${n.cells||n.burgs?`<div data-tip="${z(P.prosperity(),P.open())}" class="stateEconomy stateProsperity pointer" data-col="prosperity">${h?.prosperity==null?`—`:N(h.prosperity)}</div>
        <div data-tip="${B(`Neutral lands have no government`)}" class="placeholder" data-col="stability"></div>
        <div data-tip="${z(P.stateProduct(),P.open())}" class="stateEconomy stateProduct pointer" data-col="product">🟡 ${R(h?.product??0)}</div>
        <div data-tip="${z(P.wealth(),P.open())}" class="stateEconomy stateWealth pointer" data-col="wealth">🟡 ${L(h?.wealth??0,2)}</div>`:`<div class="stateProsperity placeholder" data-col="prosperity"></div>
        <div class="placeholder" data-col="stability"></div>
        <div class="stateProduct placeholder" data-col="product"></div>
        <div class="stateWealth placeholder" data-col="wealth"></div>`}
        <div class=${W[0]?``:`placeholder`} data-tip="${he(W[0])}" data-col="development">${W[0]?L(W[0]):``}</div>
        <select class="cultureType placeholder" data-col="type">${Ve(0)}</select>
        <div data-col="expansionism">
          <span class="icon-resize-full placeholder"></span>
          <input class="statePower placeholder" type="number" value="0" />
        </div>
        <div data-col="tags" class="placeholder"></div>
        <div data-col="note"></div>
        <div data-col="locate"></div>
        <div data-col="focus"></div>
        <div data-col="lock"></div>
        <div data-col="remove"></div>
      </div>`;continue}let _=pack.burgs[n.capital].name;ie.trigger(`stateCOA${n.i}`,n.coa);let b=f?.product?f.taxes/f.product*100:null,x=W[n.i];s+=`<div
      class="states"
      data-id=${n.i}
      data-name="${n.name}"
      data-form="${n.formName||``}"
      data-capital="${_}"
      data-color="${n.color}"
      data-cells=${n.cells}
      data-area=${t}
      data-population=${o}
      data-burgs=${n.burgs}
      data-treasury="${n.economy.treasury}"
      data-prosperity="${f?.prosperity??``}"
      data-product="${f?.product??``}"
      data-wealth="${f?.wealth??``}"
      data-culture=${pack.cultures[n.culture].name}
      data-type=${n.type}
      data-expansionism=${n.expansionism}
      data-tags="${u.format(n.tags)}"
    >
      <fill-box fill="${n.color}" data-col="color"></fill-box>
      <input data-tip="${z(B(`Name`),B(`Click to change`))}" class="stateName name pointer" value="${n.name}" readonly data-col="name" />
      <svg data-tip="${B(`Edit Emblem`)}" class="coaIcon pointer" viewBox="0 0 200 200" data-col="emblem"><use href="#stateCOA${n.i}"></use></svg>
      <input data-tip="${z(B(`Form name`),B(`Click to change`))}" class="stateForm name pointer" value="${n.formName||``}" readonly data-col="form" />
      <div data-col="capital">
        <span data-tip="${z(B(`State capital`),B(`Click to zoom`))}" class="icon-star-empty pointer"></span>
        <div data-tip="${B(`Capital name`)}" class="stateCapital">${je(_??``)}</div>
      </div>
      <select data-tip="${z(B(`Dominant culture`),B(`Click to change`))}" class="stateCulture" data-col="culture">${Be(n.culture)}</select>
      <div data-col="burgs">
        <span data-tip="${B(`Click to overview state burgs`)}" style="padding-right: 1px" class="icon-dot-circled pointer"></span>
        <div data-tip="${B(`Number of burgs`)}" class="stateBurgs">${n.burgs}</div>
      </div>
      <div data-col="cells">
        <span data-tip="${B(`Number of cells`)}" class="icon-check-empty"></span>
        <div data-tip="${B(`Number of cells`)}" class="stateCells">${n.cells}</div>
      </div>
      <div data-col="area">
        <span data-tip="${B(`State area`)}" style="padding-right: 4px" class="icon-map-o"></span>
        <div data-tip="${B(`State area`)}" class="stateArea">${R(t)} ${r}</div>
      </div>
      <div data-col="population">
        <span data-tip="${c}" class="icon-male"></span>
        <div data-tip="${c}" class="statePopulation pointer">${R(o)}</div>
      </div>
      <div data-tip="${d}" class="stateTreasury stateEconomy pointer" data-col="treasury">🟡 ${R(n.economy.treasury)}</div>
      <div data-tip="${z(B(`Tax burden: the taxes' share of the product`),P.open())}" class="stateEconomy pointer" data-col="burden">${b===null?`—`:`${L(b,1)}%`}</div>
      <div data-tip="${z(P.corruption(),B(`Before administration: {{rate}}%`,{rate:L(y.getStateTendency(n))}),P.open())}" class="stateEconomy pointer" data-col="corruption">${L(y.ofState(n,n.economy.collected))}%</div>
      ${g.map(e=>`<div data-tip="${z(P.expenseTip(e),P.open())}" class="stateEconomy pointer" data-col="${e}">${m[e]}%</div>`).join(``)}
      <div data-tip="${f?.prosperity==null?P.noData():z(be(f.prosperity),P.open())}" class="stateEconomy stateProsperity pointer" data-col="prosperity">${f?.prosperity==null?`—`:N(f.prosperity)}</div>
      <div data-tip="${p?z(P.stability(),B(`Click to open the stability overview`)):P.noData()}" class="stateStability pointer" data-col="stability">${p?`${L(p.stability*100)}%`:`—`}</div>
      <div data-tip="${z(P.stateProduct(),P.open())}" class="stateEconomy stateProduct pointer" data-col="product">🟡 ${R(f?.product??0)}</div>
      <div data-tip="${z(P.wealth(),P.open())}" class="stateEconomy stateWealth pointer" data-col="wealth">🟡 ${L(f?.wealth??0,2)}</div>
      <div class=${x?``:`placeholder`} data-tip="${he(x??0)}" data-col="development">${x?L(x):``}</div>
      <select data-tip="${z(B(`State type`),B(`Defines growth model`),B(`Click to change`))}" class="cultureType" data-col="type">${Ve(n.type)}</select>
      <div data-col="expansionism">
        <span data-tip="${B(`State expansionism`)}" class="icon-resize-full"></span>
        <input data-tip="${B(`Expansionism (defines competitive size). Change to re-calculate states based on new value`)}"
          class="statePower" type="number" min="0" max="99" step=".1" value=${n.expansionism} />
      </div>
      <div data-col="tags">
        <input data-tip="${z(B(`State tags`),B(`Comma-separated list of tags`))}" class="stateTags" placeholder="${B(`none`)}" value="${u.format(n.tags)}" />
      </div>
      ${pe(B(`Edit free text notes (legend)`))}
      <span data-col="locate" data-tip="${B(`Locate on map`)}" class="icon-target"></span>
      <span data-col="focus" data-tip="${B(`Toggle state focus`)}" class="icon-pin ${l?``:` inactive`}"></span>
      <span data-col="lock" data-tip="${B(`Lock`)}" class="icon-lock${n.lock?``:`-open`}"></span>
      <span data-col="remove" data-tip="${B(`Remove`)}" class="icon-trash-empty"></span>
    </div>`}let c=n(`statesBodySection`);c.querySelectorAll(`:scope > .states`).forEach(e=>{e.remove()}),c.insertAdjacentHTML(`beforeend`,s);let l=pack.states.filter(e=>e.i&&!e.removed).length,d=t.all.filter(e=>e.i&&!e.removed).length;n(`statesFooterStates`).innerHTML=d===l?String(l):B(`{{shown}} of {{total}}`,{shown:d,total:l}),n(`statesFooterBurgs`).innerHTML=String(o),n(`statesFooterArea`).innerHTML=R(i)+r,n(`statesFooterArea`).dataset.area=String(i),n(`statesFooterPopulation`).innerHTML=R(a),n(`statesFooterPopulation`).dataset.population=String(a);let f=t.all.filter(e=>e.i&&!e.removed),p=f.reduce((e,t)=>e+(t.economy.treasury||0),0);n(`statesFooterTreasury`).innerHTML=`🟡 ${R(f.length?p/f.length:0)}`;let m=f.flatMap(e=>{let t=v.ofState(e.i);return t?.prosperity==null?[]:[{people:t.people,prosperity:t.prosperity}]}),h=m.reduce((e,t)=>e+t.people,0);n(`statesFooterProsperity`).innerHTML=h?N(m.reduce((e,t)=>e+t.people*t.prosperity,0)/h):`—`,ve(n(`statesFooter`),t,K.goto),n(`statesBodySection`).querySelectorAll(`:scope > .states`).forEach(e=>{e.addEventListener(`mouseenter`,He),e.addEventListener(`mouseleave`,J)}),n(`statesBodySection`).dataset.type===`percentage`&&(n(`statesBodySection`).dataset.type=`absolute`,nt()),A.update(V,{width:`fit-content`,position:H})}function Be(e){let t=``;return pack.cultures.forEach(n=>{n.removed||(t+=`<option ${n.i===e?`selected`:``} value="${n.i}">${n.name}</option>`)}),t}function Ve(e){let t=``;return[`Generic`,`River`,`Lake`,`Naval`,`Nomadic`,`Hunting`,`Highland`].forEach(n=>{t+=`<option ${e===n?`selected`:``} value="${n}">${f[n]??n}</option>`}),t}function He(t){if(!E.isOn(`states`)||e(`#deftemp`).select(`#fog path`).size())return;let n=Number(t.target.dataset.id);!options.app.mode&&n&&Te(e(E.get(`states`).find()).select(`#state${n}`).attr(`d`))}function J(){e(E.get(`debug`).find()).selectAll(`.highlight`).each(function(){e(this).transition().duration(1e3).attr(`opacity`,0).remove()})}function Ue(e){let t=e.getAttribute(`fill`)||`#ffffff`,n=+e.closest(`.states`).dataset.id;a.ColorPicker.open(t,t=>{e.fill=t,pack.states[n].color=t,E.draw(`states`),E.draw(`military`)})}function We(e){let t=pack.states[e];a.NameEditor.openPlace(`state`,e,{owner:V,full:e?{name:t.fullName??t.name,edit:()=>Ge(e)}:void 0,onApply:()=>{E.draw(`labels`),q()}})}function Ge(e){Ke();let t=pack.states[e],i=n(`stateFormEditorSelect`),a=n(`stateFormEditorCustom`),o=n(`stateFormEditorFull`);n(`stateFormEditor`).dataset.state=String(e),n(`stateFormEditorName`).textContent=t.name,r(i,t.formName||``),o.value=t.fullName||``,A.open(`stateFormEditor`,{resizable:!1,title:B(`Form and full name`),buttons:[{label:B(`Apply`),onClick:()=>{u(),A.close(`stateFormEditor`)}},{label:B(`Cancel`),onClick:()=>A.close(`stateFormEditor`)}],position:{my:`center`,at:`center`,of:`svg`}}),n(`stateFormEditorNameEdit`).addEventListener(`click`,()=>{u(),A.close(`stateFormEditor`),We(e)}),n(`stateFormEditorAdd`).addEventListener(`click`,s),a.addEventListener(`change`,s),n(`stateFormEditorFullRegenerate`).addEventListener(`click`,c),n(`stateFormEditorFullSpeak`).addEventListener(`click`,()=>de(o.value));function s(){let e=a.value,t=a.style.display===`inline-block`;a.style.display=t?`none`:`inline-block`,i.style.display=t?`inline-block`:`none`,e&&t&&r(i,e),a.value=``}function c(){let e=i.value,r=n(`stateFormEditorFullRegenerate`),a=+r.dataset.tick;r.dataset.tick=String(a+1),o.value=e?a%2?`${p(t.name)} ${e}`:`${e} of ${t.name}`:t.name}function u(){let e=i.value,r=o.value.trim(),a=e!==(t.formName??``)||r!==t.fullName;e!==(t.formName??``)&&l.setForm(t.i,e),r&&r!==t.fullName&&l.setFullName(t.i,r),a&&n(`stateFormEditorUpdateLabel`).checked&&(t.label?.text&&delete t.label.text,E.draw(`labels`)),q()}}function Ke(){A.destroy(`stateFormEditor`);let e=`<div id="stateFormEditor" class="dialog" data-state="0">
      <style>
        #stateFormEditor div.label { display: inline-block; width: 5.5em; padding: 0.3em 0; }
      </style>
      <div>
        <div class="label">${B(`Short name`)}:</div>
        <span id="stateFormEditorName"></span>
        ${me(`stateFormEditorNameEdit`)}
      </div>
      <div data-tip="${B(`Select form name`)}">
        <div data-tip="${B(`Form name`)}" class="label">${B(`Form name`)}:</div>
        <select id="stateFormEditorSelect" style="width: 11em">
          <option value="">${B(`blank`)}</option>
          ${Object.entries(d).map(([e,t])=>`<optgroup label="${e}">${t.map(e=>`<option value="${e}">${e}</option>`).join(``)}</optgroup>`).join(``)}
        </select>
        <input
          id="stateFormEditorCustom"
          placeholder="${B(`Enter custom form name`)}"
          data-tip="${B(`Enter custom form name`)}"
          style="display: none; width: 11em"
        />
        <span
          id="stateFormEditorAdd"
          data-tip="${B(`Click to add custom state form name to the list`)}"
          class="icon-plus pointer"
        ></span>
      </div>
      <div>
        <div data-tip="${B(`Full name`)}" class="label">${B(`Full name`)}:</div>
        <input
          id="stateFormEditorFull"
          data-tip="${B(`Type to change the full name`)}"
          autocorrect="off"
          spellcheck="false"
          style="width: 11em"
        />
        ${se(`stateFormEditorFullSpeak`)}
        <span
          id="stateFormEditorFullRegenerate"
          data-tip="${B(`Click to re-generate full name`)}"
          data-tick="0"
          class="icon-arrows-cw pointer"
        ></span>
      </div>
      <div data-tip="${B(`Uncheck to not update state label on name change`)}" style="padding-block: 0.2em">
        ${k(`stateFormEditorUpdateLabel`,`<i>${B(`Update label on Apply`)}</i>`,`checked`)}
      </div>
    </div>`;n(`dialogs`).insertAdjacentHTML(`beforeend`,e)}function qe(e){let t=pack.states[e];if(!t.cells){I(B(`No cells, cannot change population`),!1,`error`);return}let r=L((t.rural||0)*options.map.units.population.scale),i=L((t.urban||0)*options.map.units.population.scale*options.map.units.population.urbanization.rate),a=r+i,o=e=>Number(e).toLocaleString();A.message({message:`<div>
    <i>${B(`Change population of all cells assigned to the state`)}</i>
    <div style="margin: 0.5em 0">
      ${B(`Rural`)}: <input type="number" min="0" step="1" id="ruralPop" value=${r} style="width:6em" />
      ${B(`Urban`)}: <input type="number" min="0" step="1" id="urbanPop" value=${i} style="width:6em" />
    </div>
    <div>${B(`Total population`)}: ${o(a)} ⇒ <span id="totalPop">${o(a)}</span>
      (<span id="totalPopPerc">100</span>%)
    </div>
  </div>`,title:B(`Change state population`),width:`24em`,buttons:[{label:B(`Apply`),onClick:()=>{p()}},{label:B(`Cancel`)}]});let s=n(`ruralPop`),c=n(`urbanPop`),u=n(`totalPop`),d=n(`totalPopPerc`),f=()=>{let e=s.valueAsNumber+c.valueAsNumber;Number.isNaN(e)||(u.innerHTML=o(e),d.innerHTML=String(L(e/a*100)))};s.oninput=()=>f(),c.oninput=()=>f();function p(){try{l.setPopulation(e,+s.value||0,+c.value||0)}catch(e){I(Ae(e),!1,`error`);return}E.draw(`population`),q()}}function Je(e){let t=pack.states[e].capital,{x:n,y:r}=pack.burgs[t];De(n,r,8,2e3)}function Ye(e,t,n){let r=pack.states[e],{base:i}=pack.cultures[r.culture];l.setCulture(e,+n),t.dataset.base=String(+n),o([{type:`state`,id:e}],i,()=>{q(),E.draw(`labels`)})}function Xe(e,t,n){l.setType(e,n),t.dataset.type=n,Y()}function Ze(e,t,n){let r=Number(n);r>=0&&r<=99&&(l.setExpansionism(e,r),t.dataset.expansionism=n,Y())}function Qe(t,n){if(options.app.mode)return;let r=e(E.get(`states`).find(document,`statesBody`)).select(`#state${t}`).attr(`d`),i=`focusState${t}`;n.contains(`inactive`)?oe(i,r):w(i),n.toggle(`inactive`)}function $e(e){options.app.mode||A.confirm({title:B(`Remove`),message:`${B(`Are you sure you want to remove the state?`)}<br>${B(`This action cannot be reverted`)}`,confirm:B(`Remove`),onConfirm:()=>et(e)})}function et(t){w(`focusState${t}`),T(`state`,t);for(let e of pack.states[t].provinces||[])T(`province`,e);l.remove(t),fe(),e(E.get(`debug`).find()).selectAll(`.highlight`).remove(),E.draw(`burgIcons`,`labels`,`military`,`borders`,`provinces`,`states`),O()}function tt(){ae.toggle(`States`,()=>pack.states.filter(e=>e.i&&!e.removed&&e.cells).sort((e,t)=>(t.area??0)-(e.area??0)).map(e=>[e.i,e.color??``,e.name]),B(`No states to show`))}function nt(){if(n(`statesBodySection`).dataset.type===`absolute`){n(`statesBodySection`).dataset.type=`percentage`;let e=+n(`statesFooterBurgs`).textContent,t=+n(`statesFooterArea`).dataset.area,r=+n(`statesFooterPopulation`).dataset.population,i=pack.states.reduce((e,t)=>e+(t.i&&!t.removed?Math.abs(t.economy.treasury||0):0),0),a=v.getWorld(),o=pack.states.reduce((e,t)=>e+(t.i&&!t.removed&&t.cells||0),0);n(`statesBodySection`).querySelectorAll(`:scope > .states`).forEach(n=>{let{burgs:s,area:c,population:l,treasury:u,cells:d}=n.dataset;n.querySelector(`.stateBurgs`).textContent=`${L(+s/e*100)}%`,n.querySelector(`.stateCells`).textContent=`${L(+d/o*100)}%`,n.querySelector(`.stateArea`).textContent=`${L(+c/t*100)}%`,n.querySelector(`.statePopulation`).textContent=`${L(+l/r*100)}%`,n.querySelector(`.stateTreasury`).textContent=`${L(+u/(i||1)*100,2)}%`;let{prosperity:f,product:p,wealth:m}=n.dataset,h=(e,t)=>e&&t?`${L(+e/t*100,1)}%`:`—`,g=e=>n.querySelector(e);g(`.stateProduct`)&&(g(`.stateProduct`).textContent=h(p,a?.product)),g(`.stateWealth`)&&(g(`.stateWealth`).textContent=h(m,a?.wealth)),g(`.stateProsperity`)&&(g(`.stateProsperity`).textContent=h(f,a?.prosperity))})}else n(`statesBodySection`).dataset.type=`absolute`,K.refresh()}function rt(){let r=pack.states.filter(e=>!e.removed);if(r.length<2){I(B(`No states to show`),!1,`error`);return}let i=te().id(e=>String(e.i)).parentId(e=>e.i?`0`:null)(r).sum(e=>e.area??0).sort((e,t)=>t.value-e.value),a=150+200*n(`uiSize`).valueAsNumber,o={top:0,right:-50,bottom:0,left:-50},s=a-o.left-o.right,c=a-o.top-o.bottom,l=ne().size([s,c]).padding(3),u=document.createElement(`div`);u.innerHTML=`<style>
    #statesTree { font-family: "Almendra SC" }
    #statesTree text { pointer-events: none; user-select: none; stroke: none }
    #statesTree circle { filter: url(#dropShadow05); stroke: #666666; stroke-width: 1 }
    #statesTree circle.selected { stroke: #c13119; stroke-width: 2 }
  </style>
  <select id="statesTreeType" style="display:block; margin-left:13px; font-size:11px">
    <option value="area" selected>${B(`Area`)}</option>
    <option value="population">${B(`Total population`)}</option>
    <option value="rural">${B(`Rural population`)}</option>
    <option value="urban">${B(`Urban population`)}</option>
    <option value="burgs">${B(`Number of burgs`)}</option>
  </select><div id='statesInfo' style="text-align: center; font-family: var(--sans-serif); font-style: italic; font-size: 12px">&#8205;</div>`;let d=e(u).insert(`svg`,`#statesInfo`).attr(`id`,`statesTree`).attr(`width`,a).attr(`height`,a).attr(`text-anchor`,`middle`).attr(`dominant-baseline`,`central`).append(`g`).attr(`transform`,`translate(-50, 0)`);u.querySelector(`#statesTreeType`).addEventListener(`change`,v);let f=d.selectAll(`g`).data(l(i).leaves()).enter().append(`g`).attr(`transform`,e=>`translate(${e.x},${e.y})`).attr(`data-id`,e=>e.data.i).on(`mouseenter`,(e,t)=>g(e,t)).on(`mouseleave`,e=>_(e));f.append(`circle`).attr(`fill`,e=>e.data.color??null).attr(`r`,e=>e.r);let p=/(?=[A-Z][^A-Z])/g,h=e=>(m(e.split(p).map(e=>e.length))??0)+1;f.append(`text`).attr(`text-rendering`,`optimizeSpeed`).style(`font-size`,e=>`${L(e.r**.97*4/h(e.data.name),2)}px`).selectAll(`tspan`).data(e=>e.data.name.split(p)).join(`tspan`).attr(`x`,0).text(e=>e).attr(`dy`,(e,t,n)=>`${t?1:(n.length-1)/-2}em`);function g(t,r){e(t.target).select(`circle`).classed(`selected`,!0);let i=r.data.fullName,a=`${S(r.data.area)} ${C()}`,o=L(r.data.rural*options.map.units.population.scale),s=L(r.data.urban*options.map.units.population.scale*options.map.units.population.urbanization.rate),c=n(`statesTreeType`).value,l=c===`area`?`${B(`Area`)}: ${a}`:c===`rural`?`${B(`Rural population`)}: ${R(o)}`:c===`urban`?`${B(`Urban population`)}: ${R(s)}`:c===`burgs`?B(`Burgs number: {{burgs}}`,{burgs:r.data.burgs}):`${B(`Population`)}: ${R(o+s)}`;n(`statesInfo`).innerHTML=`${i}. ${l}`,He(t)}function _(r){J(),t(`statesInfo`)&&(n(`statesInfo`).innerHTML=`&#8205;`,e(r.target).select(`circle`).classed(`selected`,!1))}function v(){let e=this.value===`area`?e=>e.area??0:this.value===`rural`?e=>e.rural??0:this.value===`urban`?e=>e.urban??0:this.value===`burgs`?e=>e.burgs??0:e=>(e.rural??0)+(e.urban??0);i.sum(e),f.data(l(i).leaves()),f.transition().duration(1500).attr(`transform`,e=>`translate(${e.x},${e.y})`),f.select(`circle`).transition().duration(1500).attr(`r`,e=>e.r),f.select(`text`).transition().duration(1500).style(`font-size`,e=>`${L(e.r**.97*4/h(e.data.name),2)}px`)}A.message({message:u,title:B(`States bubble chart`),width:`fit-content`,position:{my:`left bottom`,at:`left+10 bottom-10`,of:`svg`},buttons:[]})}function it(){n(`statesBottom`).querySelectorAll(`:scope > button`).forEach(e=>{e.style.display=`none`}),n(`statesRegenerateButtons`).style.display=`block`}function Y(e){if(e||n(`statesAutoChange`).checked){if(l.recalculate(),E.draw(`states`,`borders`,`provinces`,`goods`,`emblems`),n(`adjustLabels`).checked){for(let e of pack.states)e.label&&(e.label.pathPoints=void 0);E.draw(`labels`)}q()}}function at(){pack.states.forEach(e=>{if(!e.i||e.removed)return;let t=L(Math.random()*4+1,1);e.expansionism=t;let r=n(`statesBodySection`).querySelector(`div.states[data-id='${e.i}'] input.statePower`);r&&(r.value=String(t))}),Y(!0)}function ot(){n(`statesBottom`).querySelectorAll(`:scope > button`).forEach(e=>{e.style.display=`inline-block`}),n(`statesRegenerateButtons`).style.display=`none`}function st(){E.show(`states`);let e=n(`adjustLabels`).checked;a.PaintEditor.open({title:B(`Paint States`),parentDialogId:V,onClose:Pe,items:pack.states.filter(e=>!e.removed).map(e=>({id:e.i,name:e.name,color:e.color||`#ffffff`,lock:!!e.lock})),dontOverrideControl:!0,getValue:e=>pack.cells.state[e],filterCell:(e,t)=>b(e,pack)&&e!==pack.states[t].center,onApply:t=>ct(t,e)})}function ct(e,n){if(!e.size)return;let r=new Set;for(let[t,n]of ke(e)){for(let e of n)r.add(pack.cells.state[e]).add(t);l.setCells(t,n)}if(E.draw(`states`,`borders`,`provinces`,`emblems`),n){for(let e of r)delete pack.states[e].label;E.draw(`labels`)}t(V)&&q()}function lt(){this.classList.contains(`pressed`)?X():(options.app.mode=`addState`,this.classList.add(`pressed`),I(B(`Click on the map to create a new capital or promote an existing burg`),!0),e(`#viewbox`).style(`cursor`,`crosshair`).on(`click`,ut),n(`statesBodySection`).querySelectorAll(`div > input, select, span, svg`).forEach(e=>{e.style.pointerEvents=`none`}))}function ut(e){let[t,n]=i(e,this),r=pack.cells.burg[x.findCell(t,n)],a;try{a=l.add(t,n)}catch(e){I(Ae(e),!1,`error`);return}e.shiftKey===!1&&X(),r||re(`burg`,pack.states[a].capital),re(`state`,a),E.hide(`provinces`),E.draw(`burgIcons`,`labels`,`routes`,`states`,`borders`),K.refresh()}function X(){options.app.mode=null,ce(),Oe(),n(`statesBodySection`).querySelectorAll(`div > input, select, span, svg`).forEach(e=>{e.style.removeProperty(`pointer-events`)});let e=n(`statesAdd`);e.classList.contains(`pressed`)&&e.classList.remove(`pressed`)}var Z=e=>`<svg class="coaIcon" viewBox="0 0 200 200"><use href="#stateCOA${e}"></use></svg>`;function dt(){let t=pack.states.filter(e=>e.i&&!e.removed).map(e=>`
      <div data-id="${e.i}" style="cursor:default">
        <input type="radio" name="rulingState" value="${e.i}" />
        ${k(`selectState${e.i}`,`<fill-box fill="${e.color}" disabled></fill-box>${Z(e.i)}${e.fullName}`,`name="statesToMerge" value="${e.i}"`)}
      </div>
    `).join(``);A.message({id:`mergeStates`,message:`
    <form id='mergeStatesForm' style="overflow: hidden; display: flex; flex-direction: column; gap: 1em;">
      <style>
        #mergeStatesForm div[data-id].hovered { background-image: linear-gradient(to right, #dedede 100%, #f2f2f2 50%, #fcfcfc 0%) }
      </style>
      <p style="margin:0">
        ${B(`Check the checkbox next to each state you want to merge. Use the radio button to pick the ruling state that will absorb all others (its name, color, and capital will be kept). Hover over a row to highlight the state on the map.`)}
      </p>
      <main style='display: grid; grid-template-columns: 1fr 1fr; gap: .3em;'>
        ${t}
      </main>
    </form>
  `,width:600,title:B(`Merge states`),onClose:J,buttons:[{label:B(`Merge`),onClick:()=>{let e=new FormData(n(`mergeStatesForm`)),t=Number(e.get(`rulingState`));if(!t)return I(B(`Please select a state to merge into`),!1,`error`),!1;let r=e.getAll(`statesToMerge`).map(Number).filter(e=>e!==t);return r.length?(Q(r,t,()=>A.close(`mergeStates`)),!1):(I(B(`Please select several states to merge`),!1,`error`),!1)}},{label:B(`Cancel`)}]}),n(`mergeStatesForm`).querySelectorAll(`div[data-id]`).forEach(e=>{e.addEventListener(`mouseenter`,r),e.addEventListener(`mouseleave`,J)}),j(`mergeStates`,({cellId:e})=>pack.cells.state[e]);function r(t){if(!E.isOn(`states`))return;let n=Number(t.currentTarget.dataset.id);if(!n)return;let r=e(E.get(`states`).find()).select(`#state${n}`).attr(`d`);r&&(J(),Te(r))}}function Q(e,t,r){let i=pack.states[t],a=`${Z(i.i)}${i.name}`;A.confirm({title:B(`Merge states`),message:`
      <p>${B(`The following states will be removed`)}: ${e.map(e=>`${Z(e)}${pack.states[e].name}`).join(`, `)}.</p>
      <p>${B(`Removed states data (burgs, provinces, regiments) will be assigned to {{- ruler}}.`,{ruler:a})}</p>
      <label style="display: flex; align-items: center"><input id="mergeStatesAsProvinces" class="checkbox native" type="checkbox"> ${B(`Keep each removed state as a province of {{- ruler}}, replacing its own provinces`,{ruler:a})}</label>
      <p>${z(B(`Are you sure you want to merge states?`),B(`This action cannot be reverted`))}</p>`,confirm:B(`Merge`),onConfirm:()=>{ft(e,t,n(`mergeStatesAsProvinces`).checked),r?.()}})}var $=we({buttonId:`statesAnnex`,bodySectionId:`statesBodySection`,tips:{start:z(B(`Click the state that annexes, then the states it absorbs`),B(`Hold Shift to keep annexing`)),pickLand:B(`Click on a land cell to pick a state`),nothingHere:B(`There is no state here`),annexing:e=>z(B(`Annexing into {{state}}`,{state:e}),B(`Click the states to annex`),B(`Hold Shift to keep annexing`)),isParent:e=>B(`{{state}} is the annexing state`,{state:e})},ownerOf:e=>pack.cells.state[e],colorOf:e=>pack.states[e].color??`#999999`,nameOf:e=>pack.states[e].name,commit:(e,t)=>Q(t,e)});function ft(t,n,r=!1){for(let e of t)T(`state`,e);l.merge(n,t,r),fe(),w(),e(E.get(`debug`).find()).selectAll(`.highlight`).remove(),E.draw(`states`,`borders`,`burgIcons`,`labels`,`provinces`,`military`,`emblems`),r&&E.show(`provinces`),O()}function pt(){let{scale:e,urbanization:t}=options.map.units.population,n=[...Me,...Se].map(e=>e===`Area`?`Area ${C(`2`)}`:e),r=K.view().all.map(n=>{let r=Math.round((n.rural||0)*e),i=Math.round((n.urban||0)*e*t.rate),a=(n.neighbors||[]).filter(e=>e&&!pack.states[e]?.removed);return[n.i,n.name,n.i&&n.meaning?c.write(n.meaning):``,n.i&&n.fullName||``,n.i&&n.formName||``,n.i&&n.color||``,n.i&&pack.burgs[n.capital].name||``,n.i?pack.cultures[n.culture].name:``,n.i?n.type:``,n.i?n.expansionism:``,n.cells||0,n.burgs||0,S(n.area||0),r+i,r,i,n.i?(n.provinces||[]).filter(e=>!pack.provinces[e]?.removed).length:``,n.i?a.map(e=>pack.states[e].name).join(`;`):``,n.i?n.economy.salesTax||0:``,n.i?n.economy.pollTax||0:``,n.i?n.economy.marketFee||0:``,n.i?F(n.economy.adjustments):``,...g.map(e=>n.i?n.economy.budget[e]:``),n.i?n.economy.budget.corruption||0:``,n.i?n.economy.treasury||0:``,n.i?(n.tags||[]).join(`;`):``,...Ce(n.i)]});D.download(`States`,n,r)}async function mt(e){let{scale:t,urbanization:n}=options.map.units.population,r=e=>pack.states[e]?.removed?void 0:pack.states[e];await a.CsvUpload.update(e,[...Me,...Se],{find:r,units:[`Area`],text:[`State`,`Meaning`,`Full Name`,`Form`,`Tags`]},(e,i)=>{let a=r(e),o=a.fullName;if(e){i.apply(`Culture`,t=>l.setCulture(e,D.byName(pack.cultures,t).i),pack.cultures[a.culture]?.name),i.named(`State`,`state`,a),i.apply(`Form`,t=>l.setForm(e,t),a.formName),i.apply(`Full Name`,t=>l.setFullName(e,t),o),i.apply(`Color`,t=>l.recolor(e,t),a.color),i.apply(`Capital`,t=>h.setCapital(D.byName(pack.burgs,t,t=>t.state===e).i),pack.burgs[a.capital]?.name),i.apply(`Type`,t=>l.setType(e,t),a.type),i.apply(`Expansionism`,t=>l.setExpansionism(e,+t),a.expansionism),i.apply(`Sales Tax`,t=>l.setTaxes(e,+t,a.economy.pollTax||0),a.economy.salesTax||0),i.apply(`Poll Tax`,t=>l.setTaxes(e,a.economy.salesTax||0,+t),a.economy.pollTax||0),i.apply(`Market License`,t=>l.setMarketFee(e,+t),a.economy.marketFee||0);let t=a.economy.budget,n={court:`Court`,administration:`Administration`,infrastructure:`Infrastructure`,military:`Military`};for(let r of g)i.apply(n[r],t=>l.setBudget(e,{[r]:+t}),t[r]);i.apply(`Corruption`,t=>l.setCorruption(e,+t),a.economy.budget.corruption||0),i.assign(`Adjustments`,t=>l.setAdjustments(e,xe(t)),F(a.economy.adjustments)),i.assign(`Tags`,t=>l.setTags(e,t),(a.tags??[]).join(`;`))}else{i.apply(`State`,t=>l.rename(e,t),a.name);for(let e of[`Meaning`,`Full Name`,`Form`,`Color`,`Capital`,`Culture`,`Type`,`Expansionism`,`Sales Tax`,`Poll Tax`,`Market License`,`Adjustments`,`Court`,`Administration`,`Infrastructure`,`Military`,`Corruption`,`Tags`])i.apply(e,()=>{throw Error(B(`Neutral lands have no government`))})}i.population([Math.round((a.rural||0)*t),Math.round((a.urban||0)*t*n.rate)],(t,n)=>l.setPopulation(e,t,n))})&&(E.draw(`states`,`borders`,`burgIcons`,`labels`,`provinces`,`military`,`emblems`,`population`),q())}function ht(e,t){l.setLocked(e,!pack.states[e].lock),t.toggle(`icon-lock-open`),t.toggle(`icon-lock`)}var gt={open:Pe,showChart:rt,refresh:q};export{gt as StatesEditor};