import{B as e,E as t,a as n,f as r,i,n as a,o}from"./node-utils-DZOQ1SIg.js";import{t as s}from"./controllers-DGTxGFrH.js";import{n as c}from"./military-generator-DqiUJ635.js";import{c as l}from"./prosperity-B_pbmCM1.js";import{l as u}from"./linear-asdZ4baB.js";import{$ as d,A as f,Ft as p,R as m}from"./options-model-Ddyd2UFR.js";import{n as h}from"./stability-BLmeEYYD.js";import{o as g,s as _}from"./units-Dzz0qx4y.js";import{at as v,c as y,dt as b,jt as x,ot as S,s as C,st as w,t as T}from"./layers-Bb0MXkkc.js";import{t as E}from"./csv-B3baV9oF.js";import{H as ee,T as te,f as ne,o as re,s as ie,t as ae,v as oe,x as se,y as ce}from"./app-CdBUpbdM.js";import{t as le}from"./development-view-BFfCsb60.js";import{a as ue,i as de,o as fe,r as pe,t as D}from"./dialog-CpcABgC1.js";import{t as me}from"./highlighting-C4S1jx9p.js";import{t as O}from"./state-B2hBYDzv.js";import{F as he,M as ge,a as k,b as _e,i as A}from"./economy-view-BeAX6qjQ.js";import{t as ve}from"./annex-mode-DaC5kn0Y.js";import{i as ye,n as be}from"./highlight-BzoqaLUR.js";import{m as xe}from"./zoom-DkacNm9C.js";import{s as j,t as Se}from"./tooltips-D6NWWMXO.js";import{S as Ce,b as we}from"./notices-BpFJHwDz.js";import{c as Te}from"./color-utils-FfZ2RT_a.js";import{o as Ee}from"./pack-generator-CjeUNDGn.js";import{D as M,O as N,f as P,n as F,r as I}from"./index-DQlhR4J-.js";import{r as De,t as Oe}from"./stratify-CGdiYggi.js";import{n as L,t as R}from"./constant-CUk6ox2a.js";function ke(e){e.x0=Math.round(e.x0),e.y0=Math.round(e.y0),e.x1=Math.round(e.x1),e.y1=Math.round(e.y1)}function Ae(e,t,n,r,i){for(var a=e.children,o,s=-1,c=a.length,l=e.value&&(r-t)/e.value;++s<c;)o=a[s],o.y0=n,o.y1=i,o.x0=t,o.x1=t+=o.value*l}function je(e,t,n,r,i){for(var a=e.children,o,s=-1,c=a.length,l=e.value&&(i-n)/e.value;++s<c;)o=a[s],o.x0=t,o.x1=r,o.y0=n,o.y1=n+=o.value*l}var Me=(1+Math.sqrt(5))/2;function Ne(e,t,n,r,i,a){for(var o=[],s=t.children,c,l,u=0,d=0,f=s.length,p,m,h=t.value,g,_,v,y,b,x,S;u<f;){p=i-n,m=a-r;do g=s[d++].value;while(!g&&d<f);for(_=v=g,x=Math.max(m/p,p/m)/(h*e),S=g*g*x,b=Math.max(v/S,S/_);d<f;++d){if(g+=l=s[d].value,l<_&&(_=l),l>v&&(v=l),S=g*g*x,y=Math.max(v/S,S/_),y>b){g-=l;break}b=y}o.push(c={value:g,dice:p<m,children:s.slice(u,d)}),c.dice?Ae(c,n,r,i,h?r+=m*g/h:a):je(c,n,r,h?n+=p*g/h:i,a),h-=g,u=d}return o}var Pe=(function e(t){function n(e,n,r,i,a){Ne(t,e,n,r,i,a)}return n.ratio=function(t){return e((t=+t)>1?t:1)},n})(Me);function Fe(){var e=Pe,t=!1,n=1,r=1,i=[0],a=R,o=R,s=R,c=R,l=R;function u(e){return e.x0=e.y0=0,e.x1=n,e.y1=r,e.eachBefore(d),i=[0],t&&e.eachBefore(ke),e}function d(t){var n=i[t.depth],r=t.x0+n,u=t.y0+n,d=t.x1-n,f=t.y1-n;d<r&&(r=d=(r+d)/2),f<u&&(u=f=(u+f)/2),t.x0=r,t.y0=u,t.x1=d,t.y1=f,t.children&&(n=i[t.depth+1]=a(t)/2,r+=l(t)-n,u+=o(t)-n,d-=s(t)-n,f-=c(t)-n,d<r&&(r=d=(r+d)/2),f<u&&(u=f=(u+f)/2),e(t,r,u,d,f))}return u.round=function(e){return arguments.length?(t=!!e,u):t},u.size=function(e){return arguments.length?(n=+e[0],r=+e[1],u):[n,r]},u.tile=function(t){return arguments.length?(e=De(t),u):e},u.padding=function(e){return arguments.length?u.paddingInner(e).paddingOuter(e):u.paddingInner()},u.paddingInner=function(e){return arguments.length?(a=typeof e==`function`?e:L(+e),u):a},u.paddingOuter=function(e){return arguments.length?u.paddingTop(e).paddingRight(e).paddingBottom(e).paddingLeft(e):u.paddingTop()},u.paddingTop=function(e){return arguments.length?(o=typeof e==`function`?e:L(+e),u):o},u.paddingRight=function(e){return arguments.length?(s=typeof e==`function`?e:L(+e),u):s},u.paddingBottom=function(e){return arguments.length?(c=typeof e==`function`?e:L(+e),u):c},u.paddingLeft=function(e){return arguments.length?(l=typeof e==`function`?e:L(+e),u):l},u}var z=`provincesEditor`,B={my:`right top`,at:`right-10 top+10`,of:`svg`},V,H=[],Ie=[`Id`,`Province`,`Meaning`,`Full Name`,`Form`,`State`,`Color`,`Capital`,`Area`,`Total Population`,`Rural Population`,`Urban Population`,`Burgs`,`Tags`],U=e=>g(e.area);function Le(e,t=h.getProvince(e.i)?.province){let n=pack.states[e.state];return t&&n?l.ofProvince(n,t,n.economy.collected):null}function Re(e){let t=c.ofProvince(e.i)?.prosperity,n=t==null?`<div data-tip="${A.noData()}" class="placeholder" data-col="prosperity"></div>`:`<div data-tip="${F(ge(t),I(`Click to open the province's economy`))}" class="provinceEconomy pointer" data-col="prosperity">${he(t)}</div>`,r=h.getProvince(e.i),i=r?Le(e,r.province):null;return!r||i===null?`${n}<div data-tip="${A.noData()}" class="placeholder" data-col="corruption"></div><div class="placeholder" data-col="stability"></div>`:`${n}
      <div data-tip="${F(A.corruption(),I(`Click to open the province's economy`))}" class="provinceEconomy pointer" data-col="corruption">${M(i)}%</div>
      <div data-tip="${F(A.stability(),I(`Click to open the stability overview`))}" class="provinceStability pointer" data-col="stability">${M(r.stability*100)}%</div>`}var W=e=>M(e.rural*options.map.units.population.scale+e.urban*options.map.units.population.scale*options.map.units.population.urbanization.rate),G=[{key:`color`,width:`1.2em`,permanent:!0},{key:`name`,label:I(`Province`),width:`7em`,permanent:!0,sortBy:e=>e.name||``,sortType:`alpha`},{key:`emblem`,width:`1.4em`},{key:`form`,label:I(`Form`),width:`7em`,mobileHidden:!0,sortBy:e=>e.formName||``,sortType:`alpha`},{key:`capital`,label:I(`Capital`),width:`7em`,sortBy:e=>e.burg&&pack.burgs[e.burg]?.name||``,sortType:`alpha`},{key:`state`,label:I(`State`),width:`7em`,permanent:!0,sortBy:e=>pack.states[e.state]?.name||``,sortType:`alpha`},{key:`burgs`,label:I(`Burgs`),width:`5em`,mobileHidden:!0,sortBy:e=>e.burgs?.length||0},{key:`area`,label:I(`Area`),width:`7em`,mobileHidden:!0,defaultSort:`desc`,sortBy:U},{key:`population`,label:I(`Population`),width:`6em`,sortBy:W},{key:`prosperity`,label:I(`Prosperity`),width:`6em`,mobileHidden:!0,tip:F(A.prosperity(),I(`Click a value to open the province's economy`)),sortBy:e=>c.ofProvince(e.i)?.prosperity??-1},{key:`corruption`,label:I(`Corruption`),width:`6em`,hidden:!0,tip:A.corruption(),sortBy:e=>Le(e)??-1},{key:`stability`,label:I(`Stability`),width:`6em`,mobileHidden:!0,tip:F(A.stability(),I(`Click a value to open the stability overview`)),sortBy:e=>h.getProvince(e.i)?.stability??-1},{key:`development`,label:I(`Development`),width:`7.5em`,hidden:!0,mobileHidden:!0,tip:I(`Development: the people's average technology, 0–100, and its era`),sortBy:e=>H[e.i]??-1},{key:`tags`,label:I(`Tags`),width:`10em`,hidden:!0,sortBy:e=>p.format(e.tags),sortType:`alpha`},{key:`note`,width:`1.1em`},{key:`independence`,width:`1.1em`},{key:`locate`,width:`1.1em`},{key:`focus`,width:`1.1em`},{key:`lock`,width:`1.1em`},{key:`remove`,width:`1.4em`,permanent:!0}],K=de({dialogId:z,getData:X,onUpdate:Ue});function q(){options.app.mode||(V=O.get(z,`filters`,()=>({stateId:1,search:``})),D.closeAll(`#provincesEditor, .stable`),T.show(`provinces`,`borders`),T.hide(`states`,`cultures`),Be(),J(),D.open(`provincesEditor`,{title:I(`Provinces Editor`),width:`fit-content`,onClose:vt,position:B}))}function ze(){V.search=i(`provincesSearch`).value,O.set(z,`filters`,V),K.reset()}function Be(){D.destroy(`provincesEditor`);let t=`<div id="provincesEditor" class="dialog stable editorDialog">
      <div id="provincesBodySection" class="table" data-type="absolute">
        ${ue({dialogId:z,columns:G})}
      </div>
      <div id="provincesFilters" data-tip="${I(`Apply a filter`)}" class="editorFilters">
        <label for="provincesSearch" data-tip="${I(`Filter by name, form, capital, state, or tag`)}">
          ${I(`Search`)}: <input id="provincesSearch" type="search" />
        </label>
      </div>
      <div id="provincesFooter" class="totalLine">
        <div data-tip="${I(`Provinces displayed`)}" style="margin-left: 4px">
          ${I(`Provinces`)}:&nbsp;<span id="provincesFooterNumber">0</span>
        </div>
        <div data-tip="${I(`Number of burgs`)}" style="margin-left: 12px" data-col="burgs">
          ${I(`Burgs`)}:&nbsp;<span id="provincesFooterBurgs">0</span>
        </div>
        <div data-tip="${I(`Average area`)}" style="margin-left: 14px" data-col="area">
          ${I(`Mean area`)}:&nbsp;<span id="provincesFooterArea">0</span>
        </div>
        <div data-tip="${I(`Average population`)}" style="margin-left: 14px" data-col="population">
          ${I(`Mean population`)}:&nbsp;<span id="provincesFooterPopulation">0</span>
        </div>
      </div>
      <div id="provincesBottom" class="editorToolbar">
        <button id="provincesEditorRefresh" data-tip="${I(`Refresh`)}" class="icon-cw"></button>
        <button id="provincesEditStyle" data-tip="${I(`Edit style in Style Editor`)}" class="icon-adjust"></button>
        <button
          id="provincesRecolor"
          data-tip="${I(`Recolor listed provinces based on state color`)}"
          class="icon-paint-roller"
        ></button>
        <button
          id="provincesPercentage"
          data-tip="${I(`Toggle percentage / absolute values views`)}"
          class="icon-percent"
        ></button>
        <button id="provincesChart" data-tip="${I(`Provinces chart`)}" class="icon-chart-area"></button>
        <button
          id="regenerateProvinceNames"
          data-tip="${I(`Regenerate province names based on assigned culture`)}"
          class="icon-retweet"
        ></button>
        <button
          id="provincesExport"
          data-tip="${I(`Save data as a CSV file`)}"
          class="icon-download"
        ></button>
        <button id="provincesImport" data-tip="${I(`Upload data from a CSV file`)}" class="icon-upload"></button>
        <button id="provincesManually" data-tip="${I(`Manually re-assign provinces`)}" class="icon-brush"></button>
        <button
          id="provincesRelease"
          data-tip="${I(`Release all provinces. It will make all provinces with burgs independent`)}"
          class="icon-flag"
        ></button>
        <button
          id="provincesAdd"
          data-tip="${F(I(`Add`),I(`Hold Shift to add multiple`))}"
          class="icon-plus"
        ></button>
        <button id="provincesMerge" data-tip="${I(`Merge several provinces into one`)}" class="icon-layer-group"></button>
        <button
          id="provincesAnnex"
          data-tip="${F(I(`Annex provinces: click the annexing province, then the provinces of the same state it absorbs`),I(`Hold Shift to keep annexing`))}"
          class="icon-crown"
        ></button>
        <button
          id="provincesRemoveAll"
          data-tip="${F(I(`Remove all provinces`),I(`States will remain as they are`))}"
          class="icon-trash"
        ></button>
        <span>${I(`State`)}: </span>
        <select id="provincesFilterState"></select>
      </div>
    </div>`;i(`dialogs`).insertAdjacentHTML(`beforeend`,t);let n=i(`provincesSearch`);n.value=V.search??``,n.addEventListener(`input`,ze),re(z,K.reset),pe({dialogId:z,columns:G,onUpdate:()=>D.update(z,{width:`fit-content`,position:B})}),me(`provincesEditor`,({cellId:e})=>pack.cells.province[e]),i(`provincesEditorRefresh`).addEventListener(`click`,J),i(`provincesEditStyle`).addEventListener(`click`,()=>void s.StyleEditor.open(`provinces`)),i(`provincesFilterState`).addEventListener(`change`,e=>{V.stateId=+e.target.value,O.set(z,`filters`,V),K.reset()}),i(`provincesPercentage`).addEventListener(`click`,ct),i(`provincesChart`).addEventListener(`click`,lt),i(`regenerateProvinceNames`).addEventListener(`click`,Ve),i(`provincesExport`).addEventListener(`click`,gt),i(`provincesImport`).addEventListener(`click`,()=>E.pick(Et)),i(`provincesRemoveAll`).addEventListener(`click`,_t),i(`provincesManually`).addEventListener(`click`,dt),i(`provincesRelease`).addEventListener(`click`,ut),i(`provincesAdd`).addEventListener(`click`,pt),i(`provincesMerge`).addEventListener(`click`,yt),i(`provincesAnnex`).addEventListener(`click`,xt.toggle),i(`provincesRecolor`).addEventListener(`click`,ht),i(`provincesBodySection`).addEventListener(`click`,t=>{if(options.app.mode)return;let n=t.target,r=n.classList,i=n.closest(`.states`);if(!i)return;let a=+i.dataset.id,o=pack.provinces[a].state;n.tagName===`FILL-BOX`?qe(n):n.dataset.col===`form`?nt(a):r.contains(`name`)?tt(a):r.contains(`coaIcon`)?s.EmblemsEditor.open(`province`,`provinceCOA${a}`,pack.provinces[a]):r.contains(`icon-star-empty`)?Je(a):r.contains(`icon-flag-empty`)?Ye(a):r.contains(`icon-dot-circled`)?s.BurgsOverview.open({stateId:o}):r.contains(`culturePopulation`)?Qe(a):r.contains(`provinceStability`)?s.StabilityOverview.open(o):r.contains(`provinceEconomy`)?s.EconomyOverview.open(`province`,a):r.contains(`icon-target`)?be(e(T.get(`provinces`).find()).select(`#province${a}`).node(),8):r.contains(`icon-pin`)?$e(a,r):r.contains(`icon-book`)?s.NotesEditor.open({type:`province`,id:a}):r.contains(`icon-trash-empty`)?et(a):(r.contains(`icon-lock`)||r.contains(`icon-lock-open`))&&Tt(a,r)}),i(`provincesBodySection`).addEventListener(`change`,e=>{let t=e.target,n=t.classList,r=t.closest(`.states`);if(!r)return;let i=+r.dataset.id;n.contains(`cultureBase`)&&st(i,r,t.value)})}function J(){Y(),He(),K.reset()}function Ve(){m.regenerateNames(X().filter(({lock:e})=>!e)),K.refresh(),T.draw(`labels`)}function Y(){let{cells:e,provinces:t,burgs:n}=pack;t.forEach(e=>{e.i&&!e.removed&&(e.area=e.rural=e.urban=0,e.burgs=[],(e.burg&&!n[e.burg]||n[e.burg]?.removed)&&(e.burg=0))});for(let r of e.i){let i=e.province[r];i&&(t[i].area+=e.area[r],t[i].rural+=e.pop[r],e.burg[r]&&(t[i].urban+=n[e.burg[r]].population??0,t[i].burgs.push(e.burg[r])))}t.forEach(e=>{e.i&&!e.removed&&!e.burg&&e.burgs.length&&(e.burg=e.burgs[0])})}function He(){let e=i(`provincesFilterState`);V.stateId!==-1&&!pack.states.some(e=>e.i===V.stateId&&!e.removed)&&(V.stateId=-1),e.options.length=0,e.options.add(new Option(I(`All`),`-1`,!1,V.stateId===-1)),pack.states.filter(e=>e.i&&!e.removed).sort((e,t)=>e.name>t.name?1:-1).forEach(t=>{e.options.add(new Option(t.name,String(t.i),!1,t.i===V.stateId))}),O.set(z,`filters`,V)}function X(){H=d.getAverages(pack.cells.province);let e=pack.provinces.filter(e=>e.i&&!e.removed),t=V.stateId===-1?e:e.filter(e=>e.state===V.stateId),n=V?.search?.toLowerCase().trim();return n&&(t=t.filter(e=>{let t=e.burg?pack.burgs[e.burg]?.name:``,r=pack.states[e.state]?.name;return p.matches(n,e.name,e.tags,[e.formName,t,r])})),ie(z,t,G)}function Ue(t){let n=i(`provincesBodySection`),r=` ${_()}`,a=t.all.reduce((e,t)=>({area:e.area+U(t),population:e.population+W(t),burgs:e.burgs+t.burgs.length}),{area:0,population:0,burgs:0}),o=n.dataset.type===`percentage`,s=t.rows.map(t=>{let n=U(t),i=t.rural*options.map.units.population.scale,s=t.urban*options.map.units.population.scale*options.map.units.population.urbanization.rate,c=W(t),l=F(`${I(`Total population`)}: ${N(c)}`,`${I(`Rural population`)}: ${N(i)}`,`${I(`Urban population`)}: ${N(s)}`),u=pack.states[t.state].name,d=t.burg&&t.burg!==pack.states[t.state].capital,f=e(`#deftemp`).select(`#fog #focusProvince${t.i}`).size();return b.trigger(`provinceCOA${t.i}`,t.coa),`<div class="states" data-id=${t.i}>
      <fill-box data-col="color" fill="${t.color}"></fill-box>
      <input data-col="name" data-tip="${F(I(`Name`),I(`Click to change`))}" class="name pointer" value="${t.name}" readonly />
      <svg data-col="emblem" data-tip="${I(`Edit Emblem`)}" class="coaIcon pointer" viewBox="0 0 200 200"><use href="#provinceCOA${t.i}"></use></svg>
      <input data-col="form" data-tip="${F(I(`Form name`),I(`Click to change`))}" class="name pointer" value="${t.formName}" readonly />
      <div data-col="capital">
        <span data-tip="${F(I(`Province capital`),I(`Click to zoom`))}" class="icon-star-empty pointer ${t.burg?``:`placeholder`}"></span>
        <select data-tip="${F(I(`Province capital`),I(`Click to select from burgs within the state`),I(`No capital means the province is governed from the state capital`))}" class="cultureBase ${t.burgs.length?``:`placeholder`}">${t.burgs.length?Ge(t.burgs,t.burg):``}</select>
      </div>
      <input data-col="state" data-tip="${I(`Province owner`)}" class="provinceOwner" value="${u}" disabled>
      <div data-col="burgs">
        <span data-tip="${I(`Click to overview province burgs`)}" class="icon-dot-circled pointer"></span>
        <span data-tip="${I(`Number of burgs`)}" class="provinceBurgs">${o?`${M(a.burgs?t.burgs.length/a.burgs*100:0)}%`:t.burgs.length}</span>
      </div>
      <div data-col="area">
        <span data-tip="${I(`Province area`)}" class="icon-map-o" style="padding-right: 4px"></span>
        <span data-tip="${I(`Province area`)}" class="biomeArea">${o?`${M(a.area?n/a.area*100:0)}%`:N(n)+r}</span>
      </div>
      <div data-col="population">
        <span data-tip="${l}" class="icon-male"></span>
        <span data-tip="${l}" class="culturePopulation">${o?`${M(a.population?c/a.population*100:0)}%`:N(c)}</span>
      </div>
      ${Re(t)}
      ${H[t.i]===void 0?`<div class="placeholder" data-col="development"></div>`:`<div data-tip="${le(H[t.i])}" data-col="development">${M(H[t.i])}</div>`}
      <div data-col="tags">
        <input
          data-tip="${I(`Tags (comma-separated)`)}"
          class="provinceTags"
          value="${p.format(t.tags)}"
          placeholder="${I(`Tags`)}"
          autocorrect="off"
          spellcheck="false"
        />
      </div>
      ${se(I(`Edit free text notes (legend)`))}
      <span data-col="independence" data-tip="${I(`Declare province independence (turn non-capital province with burgs into a new state)`)}" class="icon-flag-empty ${d?``:`placeholder`}"></span>
      <span data-col="locate" data-tip="${I(`Locate on map`)}" class="icon-target"></span>
      <span data-col="focus" data-tip="${I(`Toggle province focus`)}" class="icon-pin ${f?``:` inactive`}"></span>
      <span data-col="lock" data-tip="${I(`Lock`)}" class="icon-lock${t.lock?``:`-open`}"></span>
      <span data-col="remove" data-tip="${I(`Remove`)}" class="icon-trash-empty"></span>
    </div>`}).join(``);n.querySelectorAll(`:scope > .states`).forEach(e=>{e.remove()}),n.insertAdjacentHTML(`beforeend`,s),i(`provincesFooterNumber`).innerHTML=String(t.all.length),i(`provincesFooterBurgs`).innerHTML=String(a.burgs),i(`provincesFooterArea`).innerHTML=t.all.length?N(a.area/t.all.length)+r:`0${r}`,i(`provincesFooterPopulation`).innerHTML=t.all.length?N(a.population/t.all.length):`0`,i(`provincesFooterArea`).dataset.area=String(a.area),i(`provincesFooterPopulation`).dataset.population=String(a.population),fe(i(`provincesFooter`),t,K.goto),n.querySelectorAll(`div.states`).forEach(e=>{e.addEventListener(`mouseenter`,Ke),e.addEventListener(`mouseleave`,Z)}),n.querySelectorAll(`input.provinceTags`).forEach(e=>{e.addEventListener(`change`,We)}),D.update(z,{width:`fit-content`,position:B})}function We(){let e=this.closest(`.states`),t=Number(e.dataset.id),n=pack.provinces[t];n&&(p.set(n,this.value),this.value=p.format(n.tags),V.search&&K.refresh())}function Ge(e,t){let n=``;return e.forEach(e=>{n+=`<option ${e===t?`selected`:``} value="${e}">${pack.burgs[e].name}</option>`}),n}function Ke(t){let n=+t.target.dataset.id,a=i(`provincesBodySection`).querySelector(`div[data-id='${n}']`);if(a&&a.classList.add(`active`),!T.isOn(`provinces`)||options.app.mode)return;let o=r().duration(2e3).ease(x);e(T.get(`provinces`).find()).select(`#province${n}`).raise().transition(o).attr(`stroke-width`,2.5).attr(`stroke`,`#d0240f`)}function Z(t){let n=(t?.target)?.dataset?.id,r=n?+n:null;if(r){let e=i(`provincesBodySection`).querySelector(`div[data-id='${r}']`);e&&e.classList.remove(`active`)}!T.isOn(`provinces`)||!r||e(T.get(`provinces`).find()).select(`#province${r}`).transition().attr(`stroke-width`,null).attr(`stroke`,null),e(T.get(`debug`).find()).selectAll(`.highlight`).remove()}function qe(e){let t=e.getAttribute(`fill`),n=+e.closest(`.states`).dataset.id;s.ColorPicker.open(t,t=>{e.fill=t,pack.provinces[n].color=t,T.draw(`provinces`)})}function Je(e){let t=pack.provinces[e].burg,{x:n,y:r}=pack.burgs[t];xe(n,r,8,2e3)}function Ye(e){D.confirm({title:I(`Declare independence`),message:`${I(`Are you sure you want to declare province independence?`)}<br>${I(`It will turn province into a new state`)}`,confirm:I(`Declare`),onConfirm:()=>{let t=Xe(e);if(!t)return;let[n,r]=t;Ze([n],[r])}})}function Xe(e){let t=pack.provinces[e].state;try{let n=m.declareIndependence(e);return w(`province`,e),[t,n]}catch(e){j(P(e),!1,`error`)}}function Ze(e,t){let n=Ce([...e,...t]);T.hide(`provinces`),T.show(`states`,`borders`),T.draw(`burgIcons`,`labels`),S(n.map(e=>[`state`,e])),y(),D.closeAll(),s.StatesEditor.open()}function Qe(e){let t=pack.provinces[e];if(!pack.cells.i.filter(t=>pack.cells.province[t]===e).length){j(I(`No cells, cannot change population`),!1,`error`);return}let n=M(t.rural*options.map.units.population.scale),r=M(t.urban*options.map.units.population.scale*options.map.units.population.urbanization.rate),a=n+r,o=e=>Number(e).toLocaleString();D.message({message:` ${I(`Rural`)}: <input type="number" min="0" step="1" id="ruralPop" value=${n} style="width:6em" /> ${I(`Urban`)}:
    <input type="number" min="0" step="1" id="urbanPop" value=${r} style="width:6em" ${t.burgs.length?``:`disabled`} />
    <p>${I(`Total population`)}: ${o(a)} ⇒ <span id="totalPop">${o(a)}</span> (<span id="totalPopPerc">100</span>%)</p>`,title:I(`Change province population`),width:`24em`,buttons:[{label:I(`Apply`),onClick:()=>{u()}},{label:I(`Cancel`)}]});let s=i(`ruralPop`),c=i(`urbanPop`),l=()=>{let e=s.valueAsNumber+c.valueAsNumber;Number.isNaN(e)||(i(`totalPop`).innerHTML=o(e),i(`totalPopPerc`).innerHTML=String(M(e/a*100)))};s.oninput=()=>l(),c.oninput=()=>l();function u(){try{m.setPopulation(e,+s.value||0,+c.value||0)}catch(e){j(P(e),!1,`error`);return}T.draw(`population`),J()}}function $e(t,n){let r=e(T.get(`provinces`).find()).select(`#province${t}`).attr(`d`),i=`focusProvince${t}`;n.contains(`inactive`)?C(i,r):y(i),n.toggle(`inactive`)}function et(t){D.confirm({title:I(`Remove`),message:`${I(`Are you sure you want to remove the province?`)}<br>${I(`This action cannot be reverted`)}`,confirm:I(`Remove`),onConfirm:()=>{m.remove(t),oe(),y(`focusProvince${t}`),w(`province`,t);let n=e(T.get(`provinces`).find()).select(`#provincesBody`);n.select(`#province${t}`).remove(),n.select(`#province-gap${t}`).remove(),T.draw(`borders`),T.draw(`labels`),J()}})}function tt(e){let t=pack.provinces[e];s.NameEditor.openPlace(`province`,e,{owner:z,full:{name:t.fullName,edit:()=>nt(e)},onApply:()=>{T.draw(`provinces`),T.draw(`labels`),J()}})}function nt(e){rt();let t=pack.provinces[e];i(`provinceFormEditor`).dataset.province=String(e),i(`provinceFormEditorName`).textContent=t.name,i(`provinceFormEditorNameEdit`).addEventListener(`click`,()=>{ot(t),D.close(`provinceFormEditor`),tt(e)}),a(i(`provinceFormEditorSelect`),t.formName),i(`provinceFormEditorFull`).value=t.fullName,D.open(`provinceFormEditor`,{title:I(`Form and full name`),buttons:[{label:I(`Apply`),onClick:()=>{ot(t),D.close(`provinceFormEditor`)}},{label:I(`Cancel`),onClick:()=>D.close(`provinceFormEditor`)}],position:{my:`center`,at:`center`,of:`svg`}})}function rt(){D.destroy(`provinceFormEditor`);let e=`<div id="provinceFormEditor" class="dialog" data-province="0">
      <style>
        #provinceFormEditor div.label { display: inline-block; width: 5.5em; padding: 0.3em 0; }
      </style>
      <div>
        <div class="label">${I(`Short name`)}:</div>
        <span id="provinceFormEditorName"></span>
        ${ce(`provinceFormEditorNameEdit`)}
      </div>
      <div data-tip="${I(`Select form name`)}">
        <div data-tip="${I(`Form name`)}" class="label">${I(`Form name`)}:</div>
        <select id="provinceFormEditorSelect" style="display: inline-block; width: 11em; height: 1.645em">
          <option value="">${I(`blank`)}</option>
          <option value="Area">${I(`Area`)}</option>
          <option value="Autonomy">${I(`Autonomy`)}</option>
          <option value="Barony">${I(`Barony`)}</option>
          <option value="Canton">${I(`Canton`)}</option>
          <option value="Captaincy">${I(`Captaincy`)}</option>
          <option value="Chiefdom">${I(`Chiefdom`)}</option>
          <option value="Clan">${I(`Clan`)}</option>
          <option value="Colony">${I(`Colony`)}</option>
          <option value="Council">${I(`Council`)}</option>
          <option value="County">${I(`County`)}</option>
          <option value="Deanery">${I(`Deanery`)}</option>
          <option value="Department">${I(`Department`)}</option>
          <option value="Dependency">${I(`Dependency`)}</option>
          <option value="Diaconate">${I(`Diaconate`)}</option>
          <option value="District">${I(`District`)}</option>
          <option value="Earldom">${I(`Earldom`)}</option>
          <option value="Governorate">${I(`Governorate`)}</option>
          <option value="Island">${I(`Island`)}</option>
          <option value="Islands">${I(`Islands`)}</option>
          <option value="Land">${I(`Land`)}</option>
          <option value="Landgrave">${I(`Landgrave`)}</option>
          <option value="Mandate">${I(`Mandate`)}</option>
          <option value="Margrave">${I(`Margrave`)}</option>
          <option value="Municipality">${I(`Municipality`)}</option>
          <option value="Occupation zone">${I(`Occupation zone`)}</option>
          <option value="Parish">${I(`Parish`)}</option>
          <option value="Prefecture">${I(`Prefecture`)}</option>
          <option value="Province">${I(`Province`)}</option>
          <option value="Region">${I(`Region`)}</option>
          <option value="Republic">${I(`Republic`)}</option>
          <option value="Reservation">${I(`Reservation`)}</option>
          <option value="Seneschalty">${I(`Seneschalty`)}</option>
          <option value="Shire">${I(`Shire`)}</option>
          <option value="State">${I(`State`)}</option>
          <option value="Territory">${I(`Territory`)}</option>
          <option value="Tribe">${I(`Tribe`)}</option>
        </select>
        <input
          id="provinceFormEditorCustom"
          placeholder="${I(`Enter custom form name`)}"
          data-tip="${I(`Create custom province form name`)}"
          style="display: none; width: 11em"
        />
        <span
          id="provinceFormEditorAdd"
          data-tip="${I(`Click to add custom province form name to the list`)}"
          class="icon-plus pointer"
        ></span>
      </div>
      <div>
        <div data-tip="${I(`Full name`)}" class="label">${I(`Full name`)}:</div>
        <input
          id="provinceFormEditorFull"
          data-tip="${I(`Type to change the full name`)}"
          autocorrect="off"
          spellcheck="false"
          style="width: 11em"
        />
        ${te(`provinceFormEditorFullSpeak`)}
        <span
          id="provinceFormEditorFullRegenerate"
          data-tip="${I(`Click to re-generate full name`)}"
          class="icon-arrows-cw pointer"
        ></span>
      </div>
    </div>`;i(`dialogs`).insertAdjacentHTML(`beforeend`,e),i(`provinceFormEditorAdd`).addEventListener(`click`,it),i(`provinceFormEditorFullRegenerate`).addEventListener(`click`,at),i(`provinceFormEditorFullSpeak`).addEventListener(`click`,()=>ae(i(`provinceFormEditorFull`).value))}function it(){let e=i(`provinceFormEditorCustom`),t=i(`provinceFormEditorSelect`),n=e.value,r=e.style.display===`inline-block`;e.style.display=r?`none`:`inline-block`,t.style.display=r?`inline-block`:`none`,r&&a(t,n)}function at(){let{name:e}=pack.provinces[+i(`provinceFormEditor`).dataset.province],t=i(`provinceFormEditorSelect`).value;i(`provinceFormEditorFull`).value=t?`${e} ${t}`:e}function ot(e){let t=i(`provinceFormEditorSelect`).value,n=i(`provinceFormEditorFull`).value.trim();t!==(e.formName??``)&&m.setForm(e.i,t),n&&n!==e.fullName&&m.setFullName(e.i,n),T.draw(`provinces`),T.draw(`labels`),J()}function st(e,t,n){m.setCapital(e,+n),t.dataset.capital=pack.burgs[+n].name}function ct(){let e=i(`provincesBodySection`);e.dataset.type=e.dataset.type===`absolute`?`percentage`:`absolute`,K.refresh()}function lt(){Y();let r=e=>!e.i||e.removed||e.color?.[0]!==`#`?`#666`:String(t(e.color).darker()),a=pack.states.map(e=>({id:e.i,state:e.i?0:null,color:r(e)})),o=pack.provinces.filter(e=>e.i&&!e.removed).map(e=>({id:e.i+a.length-1,i:e.i,state:e.state,color:e.color,name:e.name,fullName:e.fullName,area:e.area,urban:e.urban,rural:e.rural})),s=[...a,...o],c=Oe().id(e=>String(e.id)).parentId(e=>e.state==null?null:String(e.state))(s).sum(e=>e.area??0),l=+i(`uiSize`).value,u=300+300*l,d=90+90*l,f={top:10,right:10,bottom:0,left:10},p=u-f.left-f.right,m=d-f.top-f.bottom,h=Fe().size([p,m]).padding(2),v=document.createElement(`div`);v.innerHTML=`<style>
    #provincesTree text { pointer-events: none; user-select: none; stroke: none; font-size: 11px }
    #provincesTree .selected { stroke: #c13119; stroke-width: 2 }
  </style>
  <select id="provincesTreeType" style="display:block; margin-left:13px; font-size:11px">
    <option value="area" selected>${I(`Area`)}</option>
    <option value="population">${I(`Total population`)}</option>
    <option value="rural">${I(`Rural population`)}</option>
    <option value="urban">${I(`Urban population`)}</option>
  </select><div id='provinceInfo' style="text-align: center; font-family: var(--sans-serif); font-style: italic; font-size: 12px">&#8205;</div>`;let y=e(v).insert(`svg`,`#provinceInfo`).attr(`id`,`provincesTree`).attr(`width`,u).attr(`height`,d).attr(`font-size`,`10px`).append(`g`).attr(`transform`,`translate(10, 0)`);v.querySelector(`#provincesTreeType`).addEventListener(`change`,w);let b=y.selectAll(`g`).data(h(c).leaves()).enter().append(`g`).attr(`data-id`,e=>e.data.i??null).on(`mouseenter`,(e,t)=>x(e,t)).on(`mouseleave`,e=>S(e));function x(t,n){e(t.currentTarget).select(`rect`).classed(`selected`,!0);let r=n.data.fullName,a=pack.states[n.data.state].fullName,o=`${g(n.data.area)} ${_()}`,s=M(n.data.rural*options.map.units.population.scale),c=M(n.data.urban*options.map.units.population.scale*options.map.units.population.urbanization.rate),l=i(`provincesTreeType`).value,u=l===`area`?`${I(`Area`)}: ${o}`:l===`rural`?`${I(`Rural population`)}: ${N(s)}`:l===`urban`?`${I(`Urban population`)}: ${N(c)}`:`${I(`Population`)}: ${N(s+c)}`;i(`provinceInfo`).innerHTML=`${r}. ${a}. ${u}`,Ke(t)}function S(t){Z(t),n(`provinceInfo`)&&(i(`provinceInfo`).innerHTML=`&#8205;`,e(t.currentTarget).select(`rect`).classed(`selected`,!1))}b.append(`rect`).attr(`stroke`,e=>e.parent.data.color??null).attr(`stroke-width`,1).attr(`fill`,e=>e.data.color??null).attr(`x`,e=>e.x0).attr(`y`,e=>e.y0).attr(`width`,e=>e.x1-e.x0).attr(`height`,e=>e.y1-e.y0),b.append(`text`).attr(`text-rendering`,`optimizeSpeed`).attr(`dx`,`.2em`).attr(`dy`,`1em`).attr(`x`,e=>e.x0).attr(`y`,e=>e.y0);function C(){b.select(`text`).each(function(e){this.innerHTML=e.data.name??``;let t=this.getBBox();t.y+t.height>e.y1+1&&(this.innerHTML=``);for(let n=0;n<15&&t.width>0&&t.x+t.width>e.x1;n++){if(this.innerHTML.length<3){this.innerHTML=``;break}this.innerHTML=`${this.innerHTML.slice(0,-2)}…`,t=this.getBBox()}})}function w(){let e=this.value===`area`?e=>e.area??0:this.value===`rural`?e=>e.rural??0:this.value===`urban`?e=>e.urban??0:e=>(e.rural??0)+(e.urban??0);c.sum(e),b.data(h(c).leaves()),b.select(`rect`).transition().duration(1500).attr(`x`,e=>e.x0).attr(`y`,e=>e.y0).attr(`width`,e=>e.x1-e.x0).attr(`height`,e=>e.y1-e.y0),b.select(`text`).transition().duration(1500).attr(`x`,e=>e.x0).attr(`y`,e=>e.y0),setTimeout(C,2e3)}D.message({message:v,title:I(`Provinces chart`),width:`fit-content`,position:{my:`left bottom`,at:`left+10 bottom-10`,of:`svg`},buttons:[]}),C()}function ut(){D.confirm({title:I(`Release provinces`),message:`${I(`Are you sure you want to release all provinces?`)}<br>${I(`It will turn all separable provinces into independent states.`)}<br>${I(`Capital province and provinces without any burgs will state as they are`)}`,confirm:I(`Release`),onConfirm:()=>{let e=[],t=[];X().forEach(n=>{if(!n.burg||n.burg===pack.states[n.state].capital||n.burgs.some(e=>pack.burgs[e].capital))return;let r=Xe(n.i);r&&(e.push(r[0]),t.push(r[1]))}),Ze(Ce(e),t)}})}function dt(){T.show(`provinces`,`borders`),s.PaintEditor.open({title:I(`Paint Provinces`),parentDialogId:z,onClose:q,items:X().map(e=>({id:e.i,name:e.name,color:e.color||`#ffffff`})),getValue:e=>pack.cells.province[e],filterCell:(e,t,n)=>!Ee(e,pack)||!pack.cells.state[e]||pack.cells.state[e]!==pack.provinces[n].state?!1:!t||e!==pack.provinces[t].center||(j(I(`Province center cannot be assigned to a different region. Please remove the province first`),!1,`error`),!1),dontOverrideControl:!0,onApply:ft})}function ft(e){for(let[t,n]of we(e))m.setCells(t,n);T.draw(`borders`,`provinces`),T.draw(`labels`),n(z)&&J()}function pt(){this.classList.contains(`pressed`)?Q():(options.app.mode=`addProvince`,this.classList.add(`pressed`),j(I(`Click on the map to place a new province center`),!0),e(`#viewbox`).style(`cursor`,`crosshair`).on(`click`,mt),i(`provincesBodySection`).querySelectorAll(`div > input, select, span, svg`).forEach(e=>{e.style.pointerEvents=`none`}))}function mt(e){let[t,n]=o(e,this),r;try{r=m.add(t,n)}catch(e){j(P(e),!1,`error`);return}e.shiftKey===!1&&Q(),v(`province`,r),T.draw(`borders`,`provinces`,`labels`),Y(),V.stateId=pack.provinces[r].state,O.set(z,`filters`,V),i(`provincesFilterState`).value=String(V.stateId),K.reset()}function Q(){options.app.mode=null,ne(),Se(),i(`provincesBodySection`).querySelectorAll(`div > input, select, span, svg`).forEach(e=>{e.style.removeProperty(`pointer-events`)});let e=i(`provincesAdd`);e.classList.contains(`pressed`)&&e.classList.remove(`pressed`)}function ht(){let e=V.stateId;pack.provinces.forEach(n=>{if(!n||n.removed||e!==-1&&n.state!==e)return;let r=pack.states[n.state].color,i=Te();n.color=r[0]===`#`?t(u(r,i)(.2)).hex():i}),T.draw(`provinces`),K.refresh()}function gt(){let e=options.map.units.area.unit===`square`?`${options.map.units.distance.unit}2`:options.map.units.area.unit,{scale:t,urbanization:n}=options.map.units.population,r=[...Ie,...k].map(t=>t===`Area`?`Area ${e}`:t),i=X().map(e=>[e.i,e.name,e.meaning?f.write(e.meaning):``,e.fullName,e.formName,pack.states[e.state].name,e.color,e.burg?pack.burgs[e.burg].name:``,U(e),W(e),Math.round(e.rural*t),Math.round(e.urban*t*n.rate),e.burgs.length,p.format(e.tags),..._e(e.i)]);E.download(`Provinces`,r,i)}function _t(){D.confirm({title:I(`Remove all provinces`),message:`${I(`Are you sure you want to remove all provinces?`)}<br>${I(`This action cannot be reverted`)}`,confirm:I(`Remove`),onConfirm:()=>{pack.provinces.forEach(e=>{e.i&&w(`province`,e.i)}),pack.provinces=[0],pack.cells.province=new Uint16Array(pack.cells.i.length),pack.states.forEach(e=>{e.provinces=[]}),y(),T.draw(`borders`),e(T.get(`provinces`).find()).select(`#provincesBody`).remove(),T.hide(`provinces`),T.draw(`labels`),K.reset()}})}function vt(){options.app.mode===`addProvince`&&Q(),xt.exit(),s.ColorPicker.close(),H=[],D.destroy(`provincesEditor`)}function yt(){let e=V.stateId;if(e===-1){D.message({message:I(`Please select a specific state from the filter to merge provinces within that state.`),title:I(`Merge Provinces`)});return}let t=pack.provinces.filter(t=>t.i&&!t.removed&&t.state===e);if(t.length<2){D.message({message:I(`Not enough provinces in the selected state to merge.`),title:I(`Merge Provinces`)});return}let n=t.map(e=>`
    <div data-id="${e.i}" data-tip="${e.fullName||e.name}" style="cursor:default">
      <input type="radio" name="rulingProvince" value="${e.i}" />
      ${ee(`selectProvince${e.i}`,`<fill-box fill="${e.color}" disabled></fill-box>${$(e.i)}${e.name}`,`name="provincesToMerge" value="${e.i}"`)}
    </div>
  `).join(``);D.message({id:`mergeProvinces`,message:`
    <form id='mergeProvincesForm' style="overflow: hidden; display: flex; flex-direction: column; gap: 1em;">
      <p style="margin:0">
        ${I(`Check the checkbox next to each province you want to merge. Use the radio button to pick the primary province that will absorb all others. Hover over a row to highlight the province on the map.`)}
      </p>
      <main style='display: grid; grid-template-columns: 1fr 1fr; gap: .3em;'>
        ${n}
      </main>
    </form>
  `,width:600,title:I(`Merge Provinces`),onClose:()=>Z(),buttons:[{label:I(`Merge`),onClick:()=>{let e=new FormData(i(`mergeProvincesForm`)),t=Number(e.get(`rulingProvince`));if(!t)return j(I(`Please select a province to merge into`),!1,`error`),!1;let n=e.getAll(`provincesToMerge`).map(Number).filter(e=>e!==t);return n.length?(bt(n,t,()=>D.close(`mergeProvinces`)),!1):(j(I(`Please select several provinces to merge`),!1,`error`),!1)}},{label:I(`Cancel`)}]}),i(`mergeProvincesForm`).querySelectorAll(`div[data-id]`).forEach(e=>{e.addEventListener(`mouseenter`,St),e.addEventListener(`mouseleave`,Z)})}var $=e=>`<svg class="coaIcon" viewBox="0 0 200 200"><use href="#provinceCOA${e}"></use></svg>`;function bt(e,t,n){D.confirm({title:I(`Merge Provinces`),message:`
      <p>${I(`The following provinces will be removed`)}: ${e.map(e=>`${$(e)}${pack.provinces[e].name}`).join(`, `)}.</p>
      <p>${I(`Removed provinces data (burgs and cells) will be assigned to {{- province}}.`,{province:`${$(t)}${pack.provinces[t].name}`})}</p>
      <p>${F(I(`Are you sure you want to merge provinces?`),I(`This action cannot be reverted`))}</p>`,confirm:I(`Merge`),onConfirm:()=>{wt(e,t),n?.()}})}var xt=ve({buttonId:`provincesAnnex`,bodySectionId:`provincesBodySection`,tips:{start:F(I(`Click the province that annexes, then the provinces it absorbs`),I(`Hold Shift to keep annexing`)),pickLand:I(`Click on a land cell to pick a province`),nothingHere:I(`There is no province here`),annexing:e=>F(I(`Annexing into {{province}}`,{province:e}),I(`Click the provinces to annex`),I(`Hold Shift to keep annexing`)),isParent:e=>I(`{{province}} is the annexing province`,{province:e})},ownerOf:e=>pack.cells.province[e],colorOf:e=>pack.provinces[e].color,nameOf:e=>pack.provinces[e].name,rejectReason:(e,t)=>pack.provinces[t].state===pack.provinces[e].state?void 0:I(`{{province}} belongs to another state. Merge states first, or pick a province of {{state}}`,{province:pack.provinces[t].name,state:pack.states[pack.provinces[e].state].name}),commit:(e,t)=>bt(t,e)});function St(t){if(!T.isOn(`provinces`))return;let n=+t.currentTarget.dataset.id;if(!n)return;let r=e(T.get(`provinces`).find()).select(`#province${n}`).attr(`d`);r&&(Z(t),ye(r))}function Ct(e){y(`focusProvince${e}`),w(`province`,e)}function wt(t,n){for(let e of t)e!==n&&Ct(e);m.merge(n,t),Y(),T.draw(`provinces`,`borders`,`labels`),y(),e(T.get(`debug`).find()).selectAll(`.highlight`).remove(),J()}function Tt(e,t){m.setLocked(e,!pack.provinces[e].lock),t.toggle(`icon-lock-open`),t.toggle(`icon-lock`)}async function Et(e){let{scale:t,urbanization:n}=options.map.units.population,r=e=>{let t=pack.provinces[e];return e&&t&&!t.removed?t:void 0},i=[`Province`,`Meaning`,`Full Name`,`Form`,`Tags`];await s.CsvUpload.update(e,[...Ie,...k],{find:r,units:[`Area`],text:i},(e,i)=>{let a=r(e),o=a.fullName;i.named(`Province`,`province`,a),i.apply(`Form`,t=>m.setForm(e,t),a.formName),i.apply(`Full Name`,t=>m.setFullName(e,t),o),i.apply(`Color`,t=>m.recolor(e,t),a.color),i.apply(`State`,t=>m.setState(e,E.byName(pack.states,t).i),pack.states[a.state].name);let s=t=>pack.cells.province[t.cell]===e;i.apply(`Capital`,t=>m.setCapital(e,E.byName(pack.burgs,t,s).i),pack.burgs[a.burg]?.name),i.assign(`Tags`,e=>p.set(a,e),p.format(a.tags)),i.population([(a.rural??0)*t,(a.urban??0)*t*n.rate],(t,n)=>m.setPopulation(e,t,n))})&&(T.draw(`states`,`provinces`,`borders`,`burgIcons`,`labels`,`emblems`,`population`),J())}var Dt={open:q,showChart:lt};export{Dt as ProvincesEditor};