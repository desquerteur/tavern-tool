import{_n as e,cn as t,ct as n,g as r,on as i,ot as a,st as o,v as s}from"./options-model-Ddyd2UFR.js";import{i as c,n as l,r as u,t as d}from"./production-generator-Ca53zUlF.js";import{n as f}from"./prosperity-B_pbmCM1.js";import{i as p}from"./units-Dzz0qx4y.js";import{nt as m}from"./layers-Bb0MXkkc.js";import{t as h}from"./csv-B3baV9oF.js";import{t as g}from"./development-view-BFfCsb60.js";import{t as _}from"./dialog-CpcABgC1.js";import{B as v,C as y,D as b,H as x,L as S,M as ee,N as te,O as ne,P as re,R as C,U as ie,V as ae,f as oe,g as se,h as ce,i as w,p as T,t as le,u as ue,v as de,y as fe}from"./economy-view-BeAX6qjQ.js";import{m as pe}from"./zoom-DkacNm9C.js";import{s as E}from"./tooltips-D6NWWMXO.js";import{D,n as O,p as k,r as A}from"./index-DQlhR4J-.js";import{i as j}from"./node-utils-DZOQ1SIg.js";var M=0,N=`burgEconomyOverview`,P=`burgEconomyDialog`,F={my:`right top`,at:`right-10 top+10`,of:`svg`},I=e=>a.get(e.goodId)?.name??``,L=e=>{let n=t.get(e.marketId);return n?t.getName(n):``};function R(e){if(r.retry(`goods`),options.app.mode)return;let n=pack.burgs[e];!n||n.removed?E(A(`Invalid burg. The selected burg does not exist or was removed.`),!0,`error`,5e3):t.ofBurg(n)?n.production?(M=e,z(),q(),_.open(N,{title:A(`Burg Economy: {{- burg}}`,{burg:n.name}),width:`min(56em, calc(100vw - 20px))`,maxHeight:window.innerHeight-20,resizable:!0,onClose:()=>{M=0,_.destroy(N)},position:F})):E(A(`No production data for this burg.`),!0,`error`,5e3):E(O(A(`No market`),A(`This burg is not connected to any market`)),!0,`error`,5e3)}function z(){_.destroy(N);let e=`<div id="${N}" class="dialog stable ${P}">
      ${T(P)}
      <style>
        #${N} > div { width: auto }
        #${N}Stats { margin-bottom: 0.85em; line-height: 1.6em }
        #${N}Stats > div > span { margin-right: 0.6em }
        #${N}Stats .oneLine { white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
        #${N}Treasury { width: 7em; margin-left: 0.2em }
        #${N}Body { max-height: 35vh }
        #${N} .columns { margin-bottom: 0.6em }
        #${N} .columns h4 { margin-top: 0.3em }
        #${N} .row { line-height: 1.6 }
        #${N} .row.plain .right { font-variant-numeric: tabular-nums }
        #${N} .row.need { grid-template-columns: minmax(0, 8.5em) minmax(1em, 1fr) minmax(7.5em, max-content) 3em; white-space: nowrap }
        #${N} .adjustments .head { grid-template-columns: 1fr 6em; line-height: 1.6 }
        #${N} .adjustments .head > span:last-child { text-align: right; font-variant-numeric: tabular-nums }
        #${N} .productionGood { display: inline-flex; align-items: center; gap: 0.2em; vertical-align: middle }
        #${N} table { width: 100%; table-layout: fixed; border-collapse: collapse; line-height: 1 }
        #${N} thead th { position: sticky; top: 0; background: #eee }
        #${N} tbody tr { border-bottom: 1px solid #f0f0f0 }
        #${N} th, #${N} td { padding: 0.4em 0.5em; vertical-align: top; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
        #${N} .right { text-align: right }
        #${N} tr[data-expandable] { cursor: pointer }
        #${N} .historyDetails td { padding: 0.3em 0.5em 0.8em; line-height: 1.4; white-space: normal }
        #${N} .historyDetails ul { margin: 0.2em 0 0 1.1em; padding: 0 }
        #${N} .typeBadge { margin-left: 4px; border-radius: 3px; padding: 0 0.4em; font-size: 0.8em; font-weight: bold; line-height: 1.35 }
        ${Object.entries(le).map(([e,[t,n]])=>`#${N} .typeBadge.${e} { background: ${t}; color: ${n} }`).join(`
`)}
        #${N} .sources { border-collapse: collapse; margin: 0.3em 0; width: auto; table-layout: auto }
        #${N} .sources td, #${N} .sources th { padding: 0.1em 0.5em; border: 0 }
        #${N} .sources .chosen { font-weight: bold; background: #eef6ee }
      </style>
      <div id="${N}Stats"></div>
      <div id="${N}Body" class="table"></div>
      <div id="${N}Totals" class="totalLine"></div>
      <div id="${N}Bottom">
        <button id="${N}Refresh" data-tip="${A(`Refresh`)}" class="icon-cw"></button>
        <button id="${N}Export" data-tip="${A(`Save data as a CSV file`)}" class="icon-download"></button>
        ${ce(`${N}Wiki`)}
      </div>
  </div>`;j(`dialogs`).insertAdjacentHTML(`beforeend`,e),j(`${N}Refresh`).addEventListener(`click`,q),ue(`${N}Wiki`),j(`${N}Export`).addEventListener(`click`,ke),j(`${N}Body`).addEventListener(`click`,B)}function B(e){let n=e.target,r=n.closest(`[data-zoom-market]`);if(r){let e=pack.burgs[t.get(Number(r.dataset.zoomMarket))?.centerBurgId??0];e?.i&&pe(e.x,e.y,8,2e3);return}let i=n.closest(`tr[data-expandable]`),a=i?.nextElementSibling;i&&a&&(a.hidden=!a.hidden,i.querySelector(`.icon-right-open, .icon-down-open`).className=a.hidden?`icon-right-open`:`icon-down-open`)}function V(){let e=pack.burgs[M];return e?.production?c.get(e.i)?.map(he)??me(e):[]}function me(e){let t=e.production??[],n=pack.deals.filter(([t])=>t===e.i),r=t=>t===pack.cells.good[e.cell],o=([,,,,e,t])=>e*t,s=(e,t)=>o(t)-o(e),c=e=>n.filter(([,,,t])=>t===e).toSorted(s).map(([,t,n,,r,i,a,o,s])=>W(n,t,e,{units:r,price:i,tax:a,tariff:o,carriage:s})),l=new Set([...n.filter(([,,,e])=>e===i.input).map(([,,e])=>e),...t.map(([e])=>e)]),u=e=>{let t=a.get(e)?.recipes??[],n=t.filter(e=>Object.keys(e).every(e=>l.has(+e)));return(n.length?n:t).map(e=>Object.keys(e).map(e=>k(a.get(+e)?.name??``)).join(` ${A(`and`)} `)).join(` / `)};return[...t.filter(([e])=>r(e)).map(([e,t])=>H(e,t)),...c(i.input),...t.filter(([e])=>!r(e)).toSorted((e,t)=>t[1]-e[1]).map(([e,t])=>({...U(e,t),goodTip:A(`Manufacturing from {{- inputs}}`,{inputs:u(e)})})),...c(i.sale),...c(i.kept),...c(i.demand)]}function he(e){if(l(e))return _e(e);if(u(e)){let t=W(e.goodId,e.market,e.kind,e);return e.sources?{...t,details:ye(e.market,e.sources)}:t}let t=`${A(`Workers`)}: ${e.workers}. `;if(!e.recipe.length)return{...H(e.goodId,e.units),details:`${t}${G(e.candidates)}`};let n=e.recipe.map(e=>`${D(e.units,2)} ${K(e.goodId)}`).join(` ${A(`and`)} `),r=e.modifier??1,i=r===1?``:`. ${A(`Production multiplier`)}: x${D(r,2)}`,a=e.specialization?`. ${A(`Division of labor bonus`)}: x${e.specialization}`:``;return{...U(e.goodId,e.units),details:`${t}${A(`Manufacturing from {{- inputs}}`,{inputs:n})}${i}${a}${G(e.candidates)}`}}var H=(e,t)=>({type:`LOCAL`,goodId:e,units:t,tax:0,tariff:0,carriage:0,details:``}),U=(e,t)=>({type:`MFG`,goodId:e,units:t,tax:0,tariff:0,carriage:0,details:``});function W(e,t,n,r){if(n===i.kept)return ge(e,r.units,r.units*r.price);let a=n===i.sale,{units:o}=r,{goodsPrice:s,carriage:c,tax:l,tariff:u,value:d,formula:f}=S(r,a);return{type:a?`SELL`:`BUY`,goodId:e,units:o,kind:n,price:s,marketId:t,tax:l,tariff:u,carriage:c,income:a?d:-d,formula:f,details:``}}var ge=(e,t,n=0)=>({type:`KEEP`,goodId:e,units:t,kind:i.kept,tax:0,tariff:0,carriage:0,...n&&{income:-n},details:``});function G(e){if(!e.length)return``;let t=e=>`<b class="positive">${A(`score {{score}}`,{score:D(e,2)})}</b>`,n=e.toSorted((e,t)=>t.score-e.score).map(e=>{let n=a.get(e.goodId)?.name??``,r=e.ingredients.map(t=>`${D(t.amount*e.units,2)} ${K(t.goodId)}`).join(`, `),i=e.isPreparation?` (${A(`prep for {{- good}}`,{good:K(e.goalGoodId??-1)})})`:``,o=D(e.workersNeeded||1,2),s=e.isPreparation?`${A(`goal sell`)} ${p((e.gainPerWorker||0)*o)} ÷ ${A(`workers`)} ${o} × ${A(`units`)} ${D(e.units,2)}`:`${A(`sell`)} ${p(e.sellPrice)} - ${A(`cost`)} ${p(e.ingredientCost)}`,c=r?` ${A(`Ingredients`)}: ${r}`:` ${A(`Gathered from the deposit`)}`;return`<li><b>${k(n)}</b>${i}: ${s} = ${t(e.score)}.${c}</li>`}),r=A(`highest score among feasible options ({{options}})`,{options:e.length});return`<div><b>${A(`Decision basis`)}:</b> ${r}:</div><ul>${n.join(``)}</ul>`}function K(e){let t=a.get(e);return t?`<svg width="14" height="14" style="margin: -6px 2px -4px 0">${m(t)}</svg>`:``}function q(){let e=pack.burgs[M];if(!e||e.removed)return;Ee(e);let t=x(),n=V(),r=n.some(e=>e.details),i=n.map(e=>be(e,r));Ce(n),j(`${N}Body`).innerHTML=i.length?`<table>
        <colgroup>
          ${r?`<col style="width: 2%" />`:``}
          <col style="width: ${r?22:24}%" />
          <col style="width: 13%" />
          <col style="width: 13%" />
          <col style="width: 10%" />
          <col style="width: 9%" />
          <col style="width: 9%" />
          <col style="width: 8%" />
          <col style="width: 12%" />
        </colgroup>
        <thead>
          <tr>
            ${r?`<th></th>`:``}
            <th>${A(`Good`)}</th>
            <th>${A(`Market`)}</th>
            <th class="right" data-tip="${t.net}">${A(`Net`)}</th>
            <th class="right" data-tip="${t.carriage}">${A(`Carriage`)}</th>
            <th class="right" data-tip="${t.tax}">${A(`Tax`)}</th>
            <th class="right" data-tip="${t.tariff}">${A(`Tariff`)}</th>
            <th class="right" data-tip="${t.units}">${A(`Units`)}</th>
            <th class="right" data-tip="${t.income}">${A(`Revenue`)}</th>
          </tr>
        </thead>
        <tbody>${i.join(``)}</tbody>
      </table>`:`<i>${A(`No production actions recorded`)}</i>`}var _e=({category:t,shortage:r,options:i})=>{let a=n[t];return{type:`NEED`,goodId:-1,units:r,tax:0,tariff:0,carriage:0,label:`${o[a]} ${e[a]}`,details:ve(i)}},J=e=>{let n=t.get(e);return n?t.getName(n):`—`};function ve(e){if(!e.length)return`<i>${A(`No good that covers it is for sale anywhere`)}</i>`;let t=pack.cells.market[pack.burgs[M]?.cell],n=e.slice(0,10).map(({goodId:e,coverage:n,costPerCoverage:r,market:i,kept:o})=>{let s=o?A(`kept from its own sales`):i===t?A(`from its own market`):A(`from {{- market}}`,{market:J(i)}),c=n===1?``:` (${A(`{{coverage}} per unit`,{coverage:D(n,2)})})`;return`<li>${K(e)}${k(a.get(e)?.name??``)}: ${p(r)} ${A(`per covered need`)}${c}, ${s}</li>`}),r=e.length>10?`<li>${A(`and {{count}} more`,{count:e.length-10})}</li>`:``;return`<div>${A(`Goods that could cover the need`)}:</div><ul>${n.join(``)}${r}</ul>`}function ye(e,t){let n=pack.cells.market[pack.burgs[M]?.cell],r=A(e===n?`Bought at its own market`:`Bought from the cheapest other market`),i=t.filter(e=>!e.excluded),a=i.slice(0,6),o=i.find(t=>t.market===e);o&&!a.includes(o)&&a.push(o);let s=e=>{let t=k(J(e));return e===n?`${t} (${A(`own`)})`:t},c=a.map(t=>`<tr${t.market===e?` class="chosen"`:``}>
      <td>${s(t.market)}</td>
      <td class="right">${t.stock}</td>
      <td class="right">${p(t.price)}</td>
      <td class="right">${p(t.tax)}</td>
      <td class="right">${C(t.tariff,t.isImport)}</td>
      <td class="right">${p(t.carriage)}</td>
      <td class="right">${p(t.buyPrice)}</td>
    </tr>`),l=e=>t.filter(t=>t.excluded===e).length,[u,d,f]=[l(`stock`),l(`route`),l(`embargo`)],m=[u&&A(`{{count}} have none`,{count:u}),d&&A(`{{count}} have no route to the burg`,{count:d}),f&&A(`{{count}} are under embargo`,{count:f})].filter(Boolean);return`<div>${r}.</div>
    <table class="sources">
      <thead><tr><th>${A(`Market`)}</th><th class="right">${A(`Stock`)}</th><th class="right">${A(`Price`)}</th><th class="right">${A(`Tax`)}</th><th class="right">${A(`Tariff`)}</th><th class="right">${A(`Carriage`)}</th><th class="right">${A(`At the door`)}</th></tr></thead>
      <tbody>${c.join(``)}</tbody>
    </table>
    ${m.length?`<div>${A(`Other markets`)}: ${m.join(`, `)}</div>`:``}`}var Y={LOCAL:()=>A(`Local`).toUpperCase(),BUY:()=>A(`BUY`),MFG:()=>A(`MFG`),SELL:()=>A(`sell`).toUpperCase(),KEEP:()=>A(`Keep`).toUpperCase(),NEED:()=>A(`Need`).toUpperCase()};function be(e,t){if(e.label)return xe(e,t);let n=a.get(e.goodId);if(!n)return``;let r=[A(`Sale to local market`),A(`Purchase for production`),A(`Purchase for demand`),A(`Produced locally and kept to cover the burg's demand`)],o=e.kind===void 0?e.type===`MFG`?A(`Manufacturing step`):A(`Gathered from the burg's deposit by its workers`):r[e.kind],s=e.kind===i.demand||e.kind===i.kept?Se(n,e.units):``,c=s?O(o,A(`Covers demand: {{- demand}}`,{demand:s})):o,l=`<span class="typeBadge ${e.type.toLowerCase()}">${Y[e.type]()}</span>`,u=e.type===`SELL`,d=e.price!==void 0,f=e.income===void 0?``:p(e.income),m=d?X(e):void 0,h=m&&ae({...Te(e),good:n,...m}),g=(e,t)=>`<td class="right"${t?` data-tip="${t}"`:``}>${e}</td>`;return`<tr${e.details?` data-expandable`:``}>
      ${t?`<td>${e.details?`<span class="icon-right-open"></span>`:``}</td>`:``}
      <td data-tip="${e.goodTip??c}">${K(e.goodId)}${k(n.name)}${l}</td>
      <td>${we(e)}</td>
      ${g(d?b(e.price,u):``,h?.net)}
      ${g(d?b(e.carriage,!1)||p(0):``,h?.carriage)}
      ${g(b(e.tax,!1),h?.tax)}
      ${g(m?C(e.tariff,m.isImport):``,h?.tariff)}
      ${g(String(D(e.units,2)),h?.units)}
      <td class="right ${v(e.income??0)}" data-tip="${h?.income??``}">${f}</td>
    </tr>${e.details?`<tr class="historyDetails" hidden><td></td><td colspan="8">${e.details}</td></tr>`:``}`}function xe(e,t){let n=A(`A need the burg covered. Expand for options`),r=`<span class="typeBadge ${e.type.toLowerCase()}">${Y[e.type]()}</span>`;return`<tr${e.details?` data-expandable`:``}>
      ${t?`<td>${e.details?`<span class="icon-right-open"></span>`:``}</td>`:``}
      <td data-tip="${n}">${e.label}${r}</td>
      <td></td><td></td><td></td><td></td><td></td>
      <td class="right">${D(e.units,2)}</td>
      <td></td>
    </tr>${e.details?`<tr class="historyDetails" hidden><td></td><td colspan="8">${e.details}</td></tr>`:``}`}function Se(t,r){return n.flatMap(n=>{let i=t.demandCoverage?.[n]||0;return i?`${o[n]} ${e[n]} ${D(r*i,2)}`:[]}).join(`, `)}function Ce(e){let t=t=>e.reduce((e,n)=>e+t(n),0),n=-t(e=>e.type===`BUY`?e.income??0:0),r=t(e=>e.type===`SELL`||e.type===`KEEP`?e.income??0:0),i=r-n,a=(e,t,n)=>`<div style="margin-left: 12px" data-tip="${t}">${e}: ${n}</div>`;j(`${N}Totals`).innerHTML=[a(A(`Purchases`),A(`Paid for goods bought, carriage and taxes included`),b(n,!1)||p(0)),a(A(`Sales`),A(`Got for goods sold, carriage and sales tax taken off`),b(r,!0)||p(0)),a(A(`Carriage`),A(`Carriage paid in all`),p(D(t(e=>e.carriage*e.units),2))),a(A(`Tax`),A(`Sales tax paid in all`),p(D(t(e=>e.tax*e.units),2))),a(A(`Tariff`),A(`Import tariffs paid in all`),p(D(t(e=>e.tariff*e.units),2))),a(A(`Revenue`),x().income,`<span class="${v(i)}">${p(D(i,2))}</span>`)].join(``)}function we(e){let{marketId:n}=e,r=t.get(n);if(!r)return``;let i=t.getName(r),{decimas:a,isImport:o}=X(e),s=oe(a);return`<span class="pointer" data-zoom-market="${n}" data-tip="${o?O(A(`Import from {{market}}`,{market:i}),s,A(`Click to zoom`)):O(s,A(`Click to zoom`))}">${k(i)}</span>`}var X=({goodId:e,marketId:t=0,kind:n=i.sale,carriage:r,tariff:a})=>y(M,t,e,n,r,a),Te=({units:e,price:t,carriage:n,tax:r,tariff:i,formula:a})=>({units:e,net:t??0,carriage:n,tax:r,tariff:i,formula:a??``});function Ee(e){let n=e.population||0,r=d.getTurnOrder(pack.burgs.filter(e=>e.i&&!e.removed)),i=t.ofBurg(e),a=f.getConsumption(e.i),{covered:o,targets:l}=de(e),u=f.getBurg(e.i),m=Math.max(0,e.product||0),h=n>0?m/n:0,{scale:_,urbanization:v}=options.map.units.population,y=D(n*_*v.rate),b=pack.cells.development[e.cell];j(`${N}Stats`).innerHTML=`
    <div>
      <span><b>${A(`Population`)}:</b> ${y}</span>
      <span data-tip="${g(b)}"><b>${A(`Development`)}:</b> ${b}</span>
      ${c.get(e.i)?`<span><b>${A(`Order`)}:</b> ${A(`{{rank}} of {{total}}`,{rank:r.indexOf(e)+1,total:r.length})}</span>`:``}
      <span><b>${A(`Market`)}:</b> ${i?k(t.getName(i)):``}</span>
      <span data-tip="${w.product()}"><b>${A(`Product`)}:</b> <span class="positive">${p(m)}</span></span>
      <span data-tip="${w.wealth()}"><b>${A(`Wealth`)}:</b> <span class="positive">${p(h)}</span></span>
    </div>
    <div data-tip="${A(`Production: goods the burg made today, units a day`)}"><b>${A(`Production`)}:</b> ${$(e.production??[])||A(`None`)}</div>
    <div data-tip="${A(`Consumption: goods the people bought or kept`)}"><b>${A(`Consumption`)}:</b> ${$(a.flatMap((e,t)=>e?[[t,e]]:[]))||A(`None`)}</div>
    ${u?`<div class="oneLine" data-tip="${ee(u.prosperity)}"><b>${A(`Prosperity`)}:</b> ${te(u.prosperity)}, ${re(u)}</div>`:``}
    <div class="columns">
      <div>${De(e)}</div>
      ${Oe(o,l)}
    </div>`,ne(j(`${N}Adjustments`),e.adjustments??[],O(w.burgAdjustments(),A(`They take effect when production is regenerated`)),t=>s.setAdjustments(e.i,t),Z)}var Z=e=>{let t=D(e,2);return t>0?`+${t}`:t<0?`−${-t}`:`0`};function De(e){let n=t.ofBurg(e),r=n?.centerBurgId===e.i,{ingredients:i,sales:a,consumption:o,pollTax:s,license:c,margin:l}=se(e,fe()),u=e.treasury||0,d=(e,t,n,r=n!==0)=>r?`<div class="row plain" data-tip="${t}"><span class="name">${e}</span><span class="right ${n?v(n):``}">${Z(n)}</span></div>`:``,f=r?O(w.treasury(),A(`As its market's center, it also takes the market margin`)):w.treasury();return`<h4><span>${A(`Revenue and expenses`)}</span><span>🟡</span></h4>
    ${d(A(`Ingredients`),A(`Paid for goods bought to make others`),i)}
    ${d(A(`Sales`),A(`Got for goods sold, carriage and sales tax taken off`),a,!0)}
    ${d(A(`Consumption`),A(`Paid for goods the people bought`),o)}
    ${d(A(`Poll Tax`),A(`Poll tax: {{rate}} a head`,{rate:pack.states[e.state||0]?.economy.pollTax||0}),s)}
    ${d(A(`Market License`),A(`The license its state charges a market's center a day`),c)}
    ${r?d(A(`Market Margin`),A(`Market margin: {{rate}}% of every trade at its market`,{rate:D(t.getMarginRate(n)*100,1)}),l,!0):``}
    <div id="${N}Adjustments"></div>
    <div class="total">${d(A(`Day Balance`),f,u,!0)}</div>`}function Oe(t,r){let i=n.map((n,i)=>{let a=D(r[i]||0,2),s=D(Math.min(t[i]||0,a),2),c=D(Math.max(0,(t[i]||0)-a),2),l=a?s/a:1,u=`${e[n]}: ${A(`{{covered}} of {{target}} needed`,{covered:s,target:a})}${c?`, ${A(`{{wants}} more as wants`,{wants:c})}`:``}`,d=l>=1?`#6a9a3a`:`#d98a32`,f=`<div class="bar"><div style="width: ${l*100}%; background: ${d}"></div></div>`;return`<div class="row need" data-tip="${u}">
        <span class="name">${o[n]} ${e[n]}</span>
        ${f}
        <span class="right ${l<1?`negative`:``}">${s} / ${a}</span>
        <span class="right positive">${c?`+${c}`:``}</span>
      </div>`});return`<div>
      <h4 class="row need" data-tip="${A(`Demand: needs covered, plus wants`)}">
        <span>${A(`Demands`)}</span><span></span>
        <span class="right muted">${A(`covered / needed`)}</span>
        <span class="right muted" data-tip="${A(`Bought beyond the need: wants raise prosperity`)}">${A(`wants`)}</span>
      </h4>
      ${i.join(``)}
    </div>`}var Q=8;function $(e){let t=e.flatMap(([e,t])=>{let n=a.get(e);return n?[{good:n,amount:D(t,2)}]:[]}).sort((e,t)=>t.amount*t.good.value-e.amount*e.good.value),n=({good:e,amount:t})=>A(`{{good}}: {{amount}} {{unit}} per day`,{good:e.name,amount:t,unit:ie(t,e.unit)}),r=t.slice(0,Q).map(e=>`<span class="productionGood" data-tip="${n(e)}"><svg width="1.6em" height="1.6em">${m(e.good)}</svg>${e.amount}</span>`).join(` `),i=t.slice(Q);return i.length?`${r} +${A(`{{count}} more`,{count:i.length})}`:r}function ke(){let e=e=>D(e,2)?D(e,2):``,t=V().map(t=>[I(t),t.type,L(t),t.price===void 0?``:D(t.price,2),e(t.carriage),e(t.tax),e(t.tariff),D(t.units,2),t.income===void 0?``:D(t.income,2)]),n=pack.burgs[M]?.name??M;h.download(`Production_${n}`,[`Good`,`Type`,`Market`,`Net Unit Price`,`Carriage`,`Tax`,`Tariff`,`Units`,`Revenue`],t)}var Ae={open:R};export{Ae as BurgEconomyOverview};