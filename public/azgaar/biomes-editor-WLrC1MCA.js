import{B as e,a as t,f as n,i as r}from"./node-utils-DZOQ1SIg.js";import{t as i}from"./controllers-DGTxGFrH.js";import{t as a}from"./relief-pool-editor-DcSiXAAI.js";import{i as o,t as s}from"./relief-previews-BZ9ZMSjc.js";import{t as c}from"./biomes-generator-CptuzOt_.js";import{F as l,Q as u,lr as d}from"./options-model-Ddyd2UFR.js";import{o as f,s as p}from"./units-Dzz0qx4y.js";import{jt as m,n as h,t as g}from"./layers-Bb0MXkkc.js";import{t as _}from"./csv-B3baV9oF.js";import{a as ee,i as te,o as v,r as y,t as b}from"./dialog-CpcABgC1.js";import{o as x,s as S,x as C}from"./app-CdBUpbdM.js";import{t as w}from"./highlighting-C4S1jx9p.js";import{s as T}from"./tooltips-D6NWWMXO.js";import{b as E,m as D}from"./notices-BpFJHwDz.js";import{c as O}from"./color-utils-FfZ2RT_a.js";import{o as ne}from"./pack-generator-CjeUNDGn.js";import{D as k,O as A,n as j,r as M}from"./index-DQlhR4J-.js";var N=`biomesEditor`,P=[`Id`,`Biome`,`Color`,`Habitability`,`Development`,`Cells`,`Area`,`Population`],F=`Biomes`,I={my:`right top`,at:`right-10 top+10`,of:`svg`},L=[],R=[{key:`name`,label:M(`Biome`),width:`15em`,permanent:!0,sortBy:e=>e.name,sortType:`alpha`},{key:`habitability`,label:M(`Habitability`),width:`6.5em`,sortBy:e=>e.habitability},{key:`development`,label:M(`Development`),width:`7em`,hidden:!0,tip:M(`What the biome adds to its people's development, in points`),sortBy:e=>e.development??0},{key:`relief`,label:M(`Relief`),width:`6.5em`,sortBy:e=>e.iconsDensity},{key:`cells`,label:M(`Cells`),width:`5em`,sortBy:e=>L[e.i]?.cells??0,defaultSort:`desc`},{key:`area`,label:M(`Area`),width:`7em`,mobileHidden:!0,sortBy:e=>L[e.i]?.area??0},{key:`population`,label:M(`Population`),width:`6.2em`,mobileHidden:!0,sortBy:e=>{let t=L[e.i];return t?t.rural+t.urban:0}},{key:`note`,width:`1.1em`},{key:`wiki`,width:`1.1em`},{key:`remove`,width:`1.4em`,permanent:!0}],z=te({dialogId:N,getData:()=>S(N,pack.biomes.filter(e=>e.i&&!e.removed),R),onUpdate:e=>G(e,L)});function B(){options.app.mode||(b.closeAll(`#${N}, .stable`),g.show(`biomes`),g.hide(`states`,`cultures`),g.hide(`religions`,`provinces`),V(),L=W(),z.reset(),b.open(N,{title:M(`Biomes Editor`),onClose:pe,position:I}))}function V(){b.destroy(N);let e=`<div id="${N}" class="dialog stable editorDialog">
      <style>
        #${N} .biomeRelief { display: inline-flex; align-items: center; gap: 0.15em; font-size: 1.2em; }
        #${N} .biomeRelief svg { width: 1em; height: 1em; overflow: visible; pointer-events: none; }
        #${N} .biomeRelief small { font-size: 0.6em; opacity: 0.7; }
      </style>
      ${ee({dialogId:N,columns:R})}
      <div id="biomesBody" class="table" data-type="absolute"></div>
      <div id="biomesFooter" class="totalLine">
        <div data-tip="${M(`Number of land biomes`)}" style="margin-left: 12px">
          ${M(`Biomes`)}:&nbsp;<span id="biomesFooterBiomes">0</span>
        </div>
        <div data-col="cells" data-tip="${M(`Number of land cells`)}" style="margin-left: 12px">
          ${M(`Cells`)}:&nbsp;<span id="biomesFooterCells">0</span>
        </div>
        <div data-col="area" data-tip="${M(`Total land area`)}" style="margin-left: 12px">
          ${M(`Land area`)}:&nbsp;<span id="biomesFooterArea">0</span>
        </div>
        <div data-col="population" data-tip="${M(`Total population`)}" style="margin-left: 12px">
          ${M(`Population`)}:&nbsp;<span id="biomesFooterPopulation">0</span>
        </div>
      </div>
      <div id="biomesBottom">
        <button id="biomesEditorRefresh" data-tip="${M(`Refresh`)}" class="icon-cw"></button>
        <button id="biomesEditStyle" data-tip="${M(`Edit style in Style Editor`)}" class="icon-adjust"></button>
        <button id="biomesLegend" data-tip="${M(`Toggle Legend box`)}" class="icon-list-bullet"></button>
        <button
          id="biomesPercentage"
          data-tip="${M(`Toggle percentage / absolute values views`)}"
          class="icon-percent"
        ></button>
        <button
          id="biomesManually"
          data-tip="${M(`Manually re-assign biomes to not follow the default moisture/temperature pattern`)}"
          class="icon-brush"
        ></button>
        <button id="biomesReliefRules" data-tip="${M(`Edit the relief rules: hills, mountains and other relief placed by elevation`)}" class="icon-mountain"></button>
        <button id="biomesAdd" data-tip="${M(`Add`)}" class="icon-plus"></button>
        <button
          id="biomesRestore"
          data-tip="${M(`Restore the defaults and re-define biomes based on current moisture and temperature`)}"
          class="icon-history"
        ></button>
        <button
          id="biomesExport"
          data-tip="${M(`Save data as a CSV file`)}"
          class="icon-download"
        ></button>
        <button id="biomesImport" data-tip="${M(`Upload data from a CSV file`)}" class="icon-upload"></button>
      </div>
    </div>`;r(`dialogs`).insertAdjacentHTML(`beforeend`,e),y({dialogId:N,columns:R,onUpdate:()=>b.update(N,{width:`fit-content`,position:I})}),r(`biomesEditorRefresh`).addEventListener(`click`,H),r(`biomesEditStyle`).addEventListener(`click`,()=>void i.StyleEditor.open(`biomes`)),r(`biomesLegend`).addEventListener(`click`,se),r(`biomesPercentage`).addEventListener(`click`,Z),r(`biomesManually`).addEventListener(`click`,ue),r(`biomesRestore`).addEventListener(`click`,fe),r(`biomesReliefRules`).addEventListener(`click`,()=>void i.ReliefRulesEditor.open()),r(`biomesAdd`).addEventListener(`click`,ce),r(`biomesExport`).addEventListener(`click`,Q),r(`biomesImport`).addEventListener(`click`,()=>_.pick(he)),x(N,z.reset),w(N,({cellId:e})=>e&&pack.cells.biome[e]),r(`biomesBody`).addEventListener(`click`,e=>{let t=e.target,n=t.classList;t.tagName===`FILL-BOX`?re(t):n.contains(`icon-book`)?ae(t):n.contains(`icon-info-circled`)?oe(t):n.contains(`icon-trash-empty`)?le(t):t.closest(`.biomeRelief`)&&q(t)}),r(`biomesBody`).addEventListener(`change`,e=>{let t=e.target,n=t.classList;n.contains(`biomeName`)?X(t):n.contains(`biomeHabitability`)?ie(t):n.contains(`biomeDevelopment`)&&me(t)})}function H(){L=W(),z.refresh()}function U(e=pack){let{cells:t}=e,n=e.biomes.map(()=>({cells:0,area:0,rural:0,urban:0}));for(let r of t.i){if(t.h[r]<20)continue;let i=n[t.biome[r]];i.cells++,i.area+=t.area[r],i.rural+=t.pop[r];let a=t.burg[r]?e.burgs[t.burg[r]]:null;a&&(i.urban+=a.population??0)}return n}function W(){return U(pack)}function G(e,t){let n=` ${p()}`,i=``,a=0,o=0;for(let r of e.rows){let{i:e,name:a,color:o,habitability:s}=r,{cells:c,area:l,rural:u,urban:d}=t[e],p=f(l),m=u*options.map.units.population.scale,h=d*options.map.units.population.scale*options.map.units.population.urbanization.rate,g=k(m+h),_=j(`${M(`Total population`)}: ${A(g)}`,`${M(`Rural population`)}: ${A(m)}`,`${M(`Urban population`)}: ${A(h)}`);i+=`
      <div
        class="states biomes"
        data-id="${e}"
        data-name="${a}"
        data-habitability="${s}"
        data-cells=${c}
        data-area=${p}
        data-population=${g}
        data-color=${o}
      >
        <div data-col="name">
          <fill-box fill="${o}"></fill-box>
          <input data-tip="${j(M(`Name`),M(`Click and type to change`))}" class="biomeName" value="${a}" autocorrect="off" spellcheck="false" />
        </div>
        <div data-col="habitability" class="hide">
          <span data-tip="${M(`Biome habitability percent`)}">%</span>
          <input data-tip="${j(M(`Biome habitability percent`),M(`Click and type to change`))}" type="number" min="0" max="9999" class="biomeHabitability" value=${s} style="width: 4em; -moz-appearance: textfield" />
        </div>
        <div data-col="development" class="hide">
          <input data-tip="${j(M(`What the biome adds to its people's development, in points, negative for harsh lands`),M(`Regenerate development in the Development Editor to apply`))}" type="number" min="-50" max="50" step="1" class="biomeDevelopment" value=${r.development??0} />
        </div>
        <div data-col="relief" class="hide">${K(r)}</div>
        <div data-col="cells" class="hide"><span data-tip="${M(`Number of cells`)}" class="icon-check-empty"></span><span data-tip="${M(`Number of cells`)}" class="biomeCells">${c}</span></div>
        <div data-col="area" class="hide"><span data-tip="${M(`Biome area`)}" class="icon-map-o" style="padding-right: 2px"></span><span data-tip="${M(`Biome area`)}" class="biomeArea">${A(p)+n}</span></div>
        <div data-col="population" class="hide"><span data-tip="${_}" class="icon-male"></span><span data-tip="${_}" class="biomePopulation">${A(g)}</span></div>
        ${C(M(`Edit free text notes (legend)`))}
        <span data-col="wiki" data-tip="${M(`Open Wikipedia article about the biome`)}" class="icon-info-circled pointer"></span>
        <span data-col="remove" ${e>12&&!c?`data-tip="${M(`Remove`)}" class="icon-trash-empty"`:``}></span>
      </div>
    `}let c=r(`biomesBody`);c.innerHTML=i,s(c,styles.relief.options.set);for(let n of e.all){let e=t[n.i];a+=f(e.area),o+=k(e.rural*options.map.units.population.scale+e.urban*options.map.units.population.scale*options.map.units.population.urbanization.rate)}let l=f(d(pack.cells.area));r(`biomesFooterBiomes`).innerHTML=String(e.all.length),r(`biomesFooterCells`).innerHTML=String(pack.cells.h.filter(e=>e>=20).length);let u=r(`biomesFooterArea`);u.innerHTML=A(a)+n,r(`biomesFooterPopulation`).innerHTML=A(o),u.dataset.area=String(a),u.dataset.mapArea=String(l),r(`biomesFooterPopulation`).dataset.population=String(o),v(r(`biomesFooter`),e,z.goto),c.querySelectorAll(`div.biomes`).forEach(e=>{e.addEventListener(`mouseenter`,J)}),c.querySelectorAll(`div.biomes`).forEach(e=>{e.addEventListener(`mouseleave`,Y)}),c.dataset.type===`percentage`&&(c.dataset.type=`absolute`,Z()),b.update(N,{width:`fit-content`,position:I})}function K({icons:e,iconsDensity:t}){return o(e,t,`biomeRelief`)}function q(e){let t=Number(e.closest(`.biomes`).dataset.id);a.open({biome:t,onApply:H})}function J(t){let r=+t.target.dataset.id,i=n().duration(2e3).ease(m);e(g.get(`biomes`).find()).select(`:scope > #biome${r}`).raise().transition(i).attr(`stroke-width`,2).attr(`stroke`,`#cd4c11`)}function Y(t){let n=+t.target.dataset.id,r=pack.biomes[n].color;e(g.get(`biomes`).find()).select(`:scope > #biome${n}`).transition().attr(`stroke-width`,.7).attr(`stroke`,r)}function re(e){let t=e.getAttribute(`fill`),n=+e.closest(`.biomes`).dataset.id;i.ColorPicker.open(t,t=>{e.fill=t,pack.biomes[n].color=t,g.draw(`biomes`)})}function X(e){let t=e.closest(`.biomes`),n=+t.dataset.id;e.value.trim()?(c.rename(n,e.value),t.dataset.name=pack.biomes[n].name):e.value=pack.biomes[n].name}function ie(e){let t=e.closest(`.biomes`),n=+t.dataset.id;Number.isNaN(+e.value)||+e.value<0||+e.value>9999?(e.value=String(pack.biomes[n].habitability),T(M(`Please provide a valid number in range 0-9999`),!1,`error`)):(c.setHabitability(n,+e.value),t.dataset.habitability=e.value,$(),H())}function ae(e){let t=+(e.closest(`.biomes`)?.dataset.id||0);i.NotesEditor.open({type:`biome`,id:t})}function oe(e){let t=e.closest(`.biomes`)?.dataset.name;if(t===`Custom`||!t){T(M(`Please fill in the biome name`),!1,`error`);return}let n={"Hot desert":`Desert_climate#Hot_desert_climates`,"Cold desert":`Desert_climate#Cold_desert_climates`,Savanna:`Tropical_and_subtropical_grasslands,_savannas,_and_shrublands`,Grassland:`Temperate_grasslands,_savannas,_and_shrublands`,"Tropical seasonal forest":`Seasonal_tropical_forest`,"Temperate deciduous forest":`Temperate_deciduous_forest`,"Tropical rainforest":`Tropical_rainforest`,"Temperate rainforest":`Temperate_rainforest`,Taiga:`Taiga`,Tundra:`Tundra`,Glacier:`Glacier`,Wetland:`Wetland`},r=`https://en.wikipedia.org/w/index.php?search=${t}`,i=n[t]?`https://en.wikipedia.org/wiki/`+n[t]:r;D(i)}function se(){h.toggle(F,()=>{let e=W();return pack.biomes.filter(({i:t})=>e[t].cells).sort((t,n)=>e[n.i].area-e[t.i].area).map(({i:e,color:t,name:n})=>[e,t,n])},M(`No biomes to show`))}function Z(){let e=r(`biomesBody`);if(e.dataset.type===`absolute`){e.dataset.type=`percentage`;let t=+r(`biomesFooterCells`).innerHTML,n=r(`biomesFooterArea`),i=+n.dataset.area,a=+n.dataset.mapArea,o=+r(`biomesFooterPopulation`).dataset.population;e.querySelectorAll(`:scope > div`).forEach(e=>{e.querySelector(`.biomeCells`).innerHTML=`${k(+e.dataset.cells/t*100)}%`,e.querySelector(`.biomeArea`).innerHTML=`${k(+e.dataset.area/i*100)}%`,e.querySelector(`.biomePopulation`).innerHTML=`${k(+e.dataset.population/o*100)}%`}),n.innerHTML=`${k(i/a*100)}%`}else e.dataset.type=`absolute`,z.refresh()}function ce(){try{c.add(`Custom`,O(),50)}catch{T(M(`Maximum number of biomes reached (255), data cleansing is required`),!1,`error`);return}L=W(),z.refresh()}function le(e){let t=+e.closest(`.biomes`).dataset.id;try{c.remove(t)}catch{return}L=W(),z.refresh()}function Q(){let e=options.map.units.area.unit===`square`?`${options.map.units.distance.unit}2`:options.map.units.area.unit,{scale:t,urbanization:n}=options.map.units.population,r=W(),i=pack.biomes.filter(e=>e.i&&!e.removed).map(e=>{let{cells:i,area:a,rural:o,urban:s}=r[e.i],c=k(o*t+s*t*n.rate);return[e.i,e.name,e.color,`${e.habitability}%`,e.development??0,i,f(a),c]});_.download(`Biomes`,P.map(t=>t===`Area`?`Area ${e}`:t),i)}function ue(){g.show(`biomes`),i.PaintEditor.open({title:M(`Paint Biomes`),parentDialogId:N,onClose:B,items:pack.biomes.filter(e=>e.i&&!e.removed).map(e=>({id:e.i,name:e.name,color:e.color})),getValue:e=>pack.cells.biome[e],filterCell:e=>ne(e,pack),onApply:de})}function de(e){for(let[t,n]of E(e))c.setCells(t,n);e.size&&(g.draw(`biomes`),t(N)&&H())}function fe(){c.restore(),g.draw(`biomes`),$(),H()}function pe(){L=[],b.destroy(`biomesEditor`)}function $(){u.regenerate(),l.collectStatistics(),g.draw(`population`,`goods`)}function me(e){let t=pack.biomes[+e.closest(`.biomes`).dataset.id],n=Math.round(+e.value);n>=-50&&n<=50&&c.setDevelopment(t.i,n),e.value=String(t.development??0)}async function he(e){let t=e=>e&&pack.biomes[e]&&!pack.biomes[e].removed?pack.biomes[e]:void 0;await i.CsvUpload.update(e,P,{find:t,units:[`Area`],text:[`Biome`]},(e,n)=>{let r=t(e);n.apply(`Biome`,e=>c.rename(r.i,e),r.name),n.apply(`Color`,e=>c.recolor(r.i,e),r.color),n.apply(`Habitability`,e=>c.setHabitability(r.i,Number.parseFloat(e)),`${r.habitability}%`),n.apply(`Development`,e=>c.setDevelopment(r.i,+e),r.development??0)})&&(g.draw(`biomes`),H())}var ge={open:B,exportCsv:Q};export{ge as BiomesEditor};