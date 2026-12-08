import{B as e,a as t,g as n,i as r,o as i}from"./node-utils-DZOQ1SIg.js";import{t as a}from"./controllers-DGTxGFrH.js";import{Ct as o,F as s,xt as c}from"./options-model-Ddyd2UFR.js";import{t as l}from"./pack-generator-CjeUNDGn.js";import{dt as u,t as d}from"./layers-Bb0MXkkc.js";import{n as f,t as p}from"./diplomacy-8g8kjAPB.js";import{t as m}from"./csv-B3baV9oF.js";import{a as h,i as g,o as _,r as v,t as y}from"./dialog-CpcABgC1.js";import{C as b,f as x,o as S,s as C}from"./app-CdBUpbdM.js";import{t as w}from"./highlighting-C4S1jx9p.js";import{s as T,t as E}from"./tooltips-D6NWWMXO.js";import{r as D}from"./index-DQlhR4J-.js";var O=`diplomacyOverview`,k={my:`right top`,at:`right-10 top+10`,of:`svg`},A=[{key:`name`,label:D(`State`),width:`15em`,permanent:!0,sortBy:e=>e.fullName||e.name,sortType:`alpha`},{key:`relations`,label:D(`Relations`),width:`7.5em`,permanent:!0,sortBy:e=>e.diplomacy?.[M]??``,sortType:`alpha`}],j=g({dialogId:O,getData:()=>C(O,pack.states.filter(e=>e.i&&!e.removed&&e.i!==M),A),onUpdate:z}),M=0,N=()=>!!t(`diplomacyEditor`);function P(){options.app.mode||(pack.states.filter(e=>e.i&&!e.removed).length<2?T(D(`There should be at least 2 states to edit the diplomacy`),!1,`error`):(M&&pack.states[M]&&!pack.states[M].removed||(M=pack.states.find(e=>e.i&&!e.removed).i),y.closeAll(`#${O}, .stable`),d.show(`states`,`borders`),d.hide(`provinces`,`cultures`,`biomes`,`religions`),F(),I(),L(),y.open(O,{title:D(`Diplomacy Overview`),width:`fit-content`,onClose:Y,position:k})))}function F(){y.destroy(O);let e=`<div id="${O}" class="dialog stable editorDialog">
      ${h({dialogId:O,columns:A})}
      <div id="diplomacyBodySection" class="table"></div>
      <div id="diplomacyFooter" class="totalLine"><div>${D(`States`)}: <span id="diplomacyFooterStates">0</span></div></div>
      <div id="diplomacyBottom" class="editorToolbar">
        <button id="diplomacyOverviewRefresh" data-tip="${D(`Refresh`)}" class="icon-cw"></button>
        <button
          id="diplomacyEditRelations"
          data-tip="${D(`Change relations: click or drag over states on the map`)}"
          class="icon-brush"
        ></button>
        <button id="diplomacyRegenerate" data-tip="${D(`Regenerate diplomatical relations`)}" class="icon-retweet"></button>
        <button id="diplomacyHistory" data-tip="${D(`Chronicle`)}" class="icon-hourglass-1"></button>
        <button id="diplomacyShowMatrix" data-tip="${D(`Show relations matrix`)}" class="icon-list-bullet"></button>
        <button
          id="diplomacyExport"
          data-tip="${D(`Save data as a CSV file`)}"
          class="icon-download"
        ></button>
      </div>
  </div>`;r(`dialogs`).insertAdjacentHTML(`beforeend`,e),S(O,j.reset),w(O,({cellId:e})=>pack.cells.state[e]),v({dialogId:O,columns:A,onUpdate:()=>y.update(O,{width:`fit-content`,position:k})}),r(`diplomacyOverviewRefresh`).addEventListener(`click`,I),r(`diplomacyRegenerate`).addEventListener(`click`,W),r(`diplomacyShowMatrix`).addEventListener(`click`,G),r(`diplomacyHistory`).addEventListener(`click`,()=>void a.Chronicle.open()),r(`diplomacyEditRelations`).addEventListener(`click`,R),r(`diplomacyExport`).addEventListener(`click`,J),r(`diplomacyBodySection`).addEventListener(`click`,e=>{let t=e.target.closest(`.states`);t&&!t.classList.contains(`Self`)&&U(+t.dataset.id)})}function I(){j.reset(),d.show(`states`),f(M),t(`diplomacyMatrix`)&&G()}function L(){e(`#viewbox`).style(`cursor`,`crosshair`).on(`click`,H)}function R(){a.DiplomacyEditor.open(M,{onSelect:U,onClose:()=>{t(O)&&(L(),I())}})}function z(e){let t=r(`diplomacyBodySection`),n=pack.states,i=M,a=n[i].name;u.trigger(`stateCOA${i}`,n[i].coa);let s=`<div class="states Self" data-id=${i} data-tip="${D(`List below shows relations to {{state}}`,{state:a})}">
    <div data-col="name"><svg class="coaIcon" viewBox="0 0 200 200"><use href="#stateCOA${i}"></use></svg><span>${n[i].fullName}</span></div>
    <div data-col="relations"></div>
  </div>`;for(let t of e.rows){let e=t.diplomacy?.[i]??`x`,n=o(e)?e:`Invalid`,r=c[n],l=r?.color??`#a9a9a9`,d=r?.label??D(`Invalid`),f=r?r.describe(t.name,a):D(`{{subject}} has an invalid relation to {{object}}`,{subject:t.name,object:a}),p=D(`{{- relation}}. Click to see relations to {{state}}`,{relation:f,state:t.name}),m=t.fullName.length<23?t.fullName:t.name;u.trigger(`stateCOA${t.i}`,t.coa),s+=`<div class="states" data-id=${t.i} data-name="${m}" data-relations="${n}" style="cursor: pointer">
      <div data-col="name" data-tip="${p}"><svg class="coaIcon" viewBox="0 0 200 200"><use href="#stateCOA${t.i}"></use></svg><span>${m}</span></div>
      <div data-col="relations" data-tip="${f}">
        <fill-box fill="${l}" size=".9em"></fill-box>
        ${d}
      </div>
    </div>`}t.innerHTML=s,t.querySelectorAll(`div.states`).forEach(e=>{e.addEventListener(`mouseenter`,B)}),t.querySelectorAll(`div.states`).forEach(e=>{e.addEventListener(`mouseleave`,V)}),r(`diplomacyFooterStates`).textContent=String(e.all.length+1),_(r(`diplomacyFooter`),e,j.goto),y.update(O,{width:`fit-content`,position:k})}function B(t){if(!d.isOn(`states`))return;let r=+t.target.dataset.id;if(options.app.mode||!r)return;let i=e(d.get(`states`).find()).select(`#state${r}`).attr(`d`),a=e(d.get(`debug`).find()).append(`path`).attr(`class`,`highlight`).attr(`d`,i).attr(`fill`,`none`).attr(`stroke`,`red`).attr(`stroke-width`,1).attr(`opacity`,1).attr(`filter`,`url(#blur1)`),o=a.node().getTotalLength(),s=(o+5e3)/2,c=n(`0,${o}`,`${o},${o}`);a.transition().duration(s).attrTween(`stroke-dasharray`,()=>e=>c(e))}function V(){e(d.get(`debug`).find()).selectAll(`.highlight`).each(function(){e(this).transition().duration(1e3).attr(`opacity`,0).remove()})}function H(e){let[t,n]=i(e,this),r=l.findCell(t,n),a=r===void 0?0:pack.cells.state[r];pack.states[a]&&!pack.states[a].removed&&U(a)}function U(e){e&&e!==M&&(M=e,I(),N()&&a.DiplomacyEditor.open(e))}function W(){y.confirm({title:D(`Regenerate relations`),message:`${D(`Are you sure you want to regenerate relations of all states?`)}<br>${D(`This action cannot be reverted`)}`,confirm:D(`Regenerate`),onConfirm:async()=>{N()&&await a.DiplomacyEditor.close(),s.generateDiplomacy(),I(),b()}})}function G(){K();let e=pack.states.filter(e=>e.i&&!e.removed),t=r(`diplomacyMatrixBody`),n=`<table><thead><tr><th data-tip='&#8205;'></th>`;n+=`${e.map(e=>`<th data-tip="${D(`Relations to {{state}}`,{state:e.fullName})}">${e.name}</th>`).join(``)}</tr>`,n+=`<tbody>`,e.forEach(t=>{n+=`<tr data-id=${t.i}><th data-tip="${D(`Relations of {{state}}`,{state:t.fullName})}">${t.name}</th>${e.map(e=>{if(t.i===e.i)return`<td class="x">x</td>`;let n=t.diplomacy?.[e.i]??`x`;if(!o(n))return`<td data-tip="${D(`Invalid relation`)}" class="Unknown">${D(`Invalid`)}</td>`;let{describe:r,label:i}=c[n];return`<td data-tip="${r(t.fullName,e.fullName)}" class="${n}">${i}</td>`}).join(``)}</tr>`}),n+=`</tbody></table>`,t.innerHTML=n,y.open(`diplomacyMatrix`,{title:D(`Relations matrix`),position:{my:`center`,at:`center`,of:`svg`},onClose:q,buttons:[]})}function K(){y.destroy(`diplomacyMatrix`),r(`dialogs`).insertAdjacentHTML(`beforeend`,`<div id="diplomacyMatrix" class="dialog">
      <style>
        #diplomacyMatrixBody::-webkit-scrollbar { width: 6px; height: 6px; background-color: transparent }
        #diplomacyMatrixBody::-webkit-scrollbar-thumb { background-color: #aaa; border-radius: 6px }
        #diplomacyMatrixBody::-webkit-scrollbar-thumb:hover { background: #666 }
        #diplomacyMatrixBody > table { text-align: center; border-collapse: collapse; font-size: smaller }
        #diplomacyMatrixBody > table th,
        #diplomacyMatrixBody > table td { border: 1px solid var(--dark-solid); height: 2em; padding: 0.2em; position: relative }
        #diplomacyMatrixBody > table th { background-color: #302a2a; color: #ffffff }
        #diplomacyMatrixBody > table td:hover { outline: 2px solid var(--dark-solid); outline-offset: -1px; z-index: 1 }
        #diplomacyMatrixBody > table td.Ally { background-color: #73ec73; color: #000000 }
        #diplomacyMatrixBody > table td.Friendly { background-color: #d4f8aa }
        #diplomacyMatrixBody > table td.Neutral { background-color: #d8d9d3 }
        #diplomacyMatrixBody > table td.Suspicion { background-color: #eeafaa }
        #diplomacyMatrixBody > table td.Enemy { background-color: #ffa39c; color: #af0d23 }
        #diplomacyMatrixBody > table td.Unknown { background-color: #c1bfbf }
        #diplomacyMatrixBody > table td.Rival { background-color: #bd845c }
        #diplomacyMatrixBody > table td.Vassal { background-color: #87cefa }
        #diplomacyMatrixBody > table td.Suzerain { background-color: #8f8fe1 }
        #diplomacyMatrixBody > table td.x { background-color: #d4ca94 }
      </style>
      <div id="diplomacyMatrixBody" style="max-height: 80vh; max-width: 85vw; scrollbar-width: thin; overflow: auto"></div>
    </div>`)}function q(){y.destroy(`diplomacyMatrix`)}function J(){let e=pack.states.filter(e=>e.i&&!e.removed),t=e.map(e=>e.i),n=e.map(e=>[e.name,...e.diplomacy.filter((e,n)=>t.includes(n))]);m.download(`Relations`,[``,...e.map(e=>e.name)],n)}function Y(){N()&&a.DiplomacyEditor.close(),x(),E();let t=r(`diplomacyBodySection`).querySelector(`div.Self`);t&&t.classList.remove(`Self`),e(d.get(`debug`).find()).selectAll(`.highlight`).remove(),p(),d.draw(`states`),y.destroy(O)}var X={open:P,exportCsv:J};export{X as DiplomacyOverview};