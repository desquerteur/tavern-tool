import{B as e,V as t,a as n,i as r}from"./node-utils-DZOQ1SIg.js";import{cn as i,dr as a,fr as o,gr as s,hr as c,lr as l,mr as u,ot as d,pr as f}from"./options-model-Ddyd2UFR.js";import{l as p}from"./prosperity-B_pbmCM1.js";import{t as m}from"./production-generator-Ca53zUlF.js";import{t as h}from"./map-history-CwZjv2Um.js";import{n as g,r as _}from"./axis-ChvWZg1j.js";import{S as v,h as y,i as b,n as x,o as S,s as C}from"./units-Dzz0qx4y.js";import{t as w}from"./csv-B3baV9oF.js";import{n as T}from"./file-name-B95gRTjS.js";import{t as E}from"./dialog-CpcABgC1.js";import{s as D}from"./tooltips-D6NWWMXO.js";import{r as O}from"./local-db-TeeI9UQv.js";import{m as k,p as A,s as ee}from"./pack-generator-CjeUNDGn.js";import{D as j,O as M,r as N}from"./index-DQlhR4J-.js";import{s as P,t as te}from"./linear-asdZ4baB.js";import{y as F}from"./color-utils-FfZ2RT_a.js";function ne(n){return e(t(n).call(document.documentElement))}var I=Symbol(`implicit`);function L(){var e=new c,t=[],n=[],r=I;function i(i){let a=e.get(i);if(a===void 0){if(r!==I)return r;e.set(i,a=t.push(i)-1)}return n[a%n.length]}return i.domain=function(n){if(!arguments.length)return t.slice();t=[],e=new c;for(let r of n)e.has(r)||e.set(r,t.push(r)-1);return i},i.range=function(e){return arguments.length?(n=Array.from(e),i):n.slice()},i.unknown=function(e){return arguments.length?(r=e,i):r},i.copy=function(){return L(t,n).unknown(r)},P.apply(i,arguments),i}function R(){var e=L().unknown(void 0),t=e.domain,n=e.range,r=0,i=1,a,o,s=!1,c=0,l=0,u=.5;delete e.unknown;function d(){var e=t().length,d=i<r,f=d?i:r,p=d?r:i;a=(p-f)/Math.max(1,e-c+l*2),s&&(a=Math.floor(a)),f+=(p-f-a*(e-c))*u,o=a*(1-c),s&&(f=Math.round(f),o=Math.round(o));var m=F(e).map(function(e){return f+a*e});return n(d?m.reverse():m)}return e.domain=function(e){return arguments.length?(t(e),d()):t()},e.range=function(e){return arguments.length?([r,i]=e,r=+r,i=+i,d()):[r,i]},e.rangeRound=function(e){return[r,i]=e,r=+r,i=+i,s=!0,d()},e.bandwidth=function(){return o},e.step=function(){return a},e.round=function(e){return arguments.length?(s=!!e,d()):s},e.padding=function(e){return arguments.length?(c=Math.min(1,l=+e),d()):c},e.paddingInner=function(e){return arguments.length?(c=Math.min(1,e),d()):c},e.paddingOuter=function(e){return arguments.length?(l=+e,d()):l},e.align=function(e){return arguments.length?(u=Math.max(0,Math.min(1,e)),d()):u},e.copy=function(){return R(t(),[r,i]).round(s).paddingInner(c).paddingOuter(l).align(u)},P.apply(d(),arguments)}function z(e,t){if((o=e.length)>1)for(var n=1,r,i,a=e[t[0]],o,s=a.length;n<o;++n)for(i=a,a=e[t[n]],r=0;r<s;++r)a[r][1]+=a[r][0]=isNaN(i[r][1])?i[r][0]:i[r][1]}function B(e){for(var t=e.length,n=Array(t);--t>=0;)n[t]=t;return n}function V(e,t){return e[t]}function re(e){let t=[];return t.key=e,t}function ie(){var e=k([]),t=B,n=z,r=V;function i(i){var a=Array.from(e.apply(this,arguments),re),o,s=a.length,c=-1,l;for(let e of i)for(o=0,++c;o<s;++o)(a[o][c]=[0,+r(e,a[o].key,c,i)]).data=e;for(o=0,l=A(t(a));o<s;++o)a[l[o]].index=o;return n(a,l),a}return i.keys=function(t){return arguments.length?(e=typeof t==`function`?t:k(Array.from(t)),i):e},i.value=function(e){return arguments.length?(r=typeof e==`function`?e:k(+e),i):r},i.order=function(e){return arguments.length?(t=e==null?B:typeof e==`function`?e:k(Array.from(e)),i):t},i.offset=function(e){return arguments.length?(n=e??z,i):n},i}function H(e,t){if((r=e.length)>0){for(var n,r,i=0,a=e[0].length,o;i<a;++i){for(o=n=0;n<r;++n)o+=e[n][i][1]||0;if(o)for(n=0;n<r;++n)e[n][i][1]/=o}z(e,t)}}function U(e,t){if((c=e.length)>0)for(var n,r=0,i,a,o,s,c,l=e[t[0]].length;r<l;++r)for(o=s=0,n=0;n<c;++n)(a=(i=e[t[n]][r])[1]-i[0])>0?(i[0]=o,i[1]=o+=a):a<0?(i[1]=s,i[0]=s+=a):(i[0]=0,i[1]=a)}var W={states:{label:N(`State`),getId:e=>pack.cells.state[e],getName:Q(`states`),getColors:$(`states`),landOnly:!0},cultures:{label:N(`Culture`),getId:e=>pack.cells.culture[e],getName:Q(`cultures`),getColors:$(`cultures`),landOnly:!0},religions:{label:N(`Religion`),getId:e=>pack.cells.religion[e],getName:Q(`religions`),getColors:$(`religions`),landOnly:!0},provinces:{label:N(`Province`),getId:e=>pack.cells.province[e],getName:Q(`provinces`),getColors:$(`provinces`),landOnly:!0},biomes:{label:N(`Biome`),getId:e=>pack.cells.biome[e],getName:be,getColors:xe,landOnly:!1},markets:{label:N(`Market`),getId:e=>pack.cells.market[e],getName:Se,getColors:Ce,landOnly:!1},goods:{label:N(`Good`),requires:`good`,getId:(e,t)=>t.good,getName:we,getColors:Te,landOnly:!1}},G={total_population:{label:N(`Total population`),quantize:e=>De(e)+Oe(e),aggregate:e=>j(l(e)),formatTicks:e=>M(e),stringify:e=>e.toLocaleString(),stackable:!0,landOnly:!0},urban_population:{label:N(`Urban population`),quantize:De,aggregate:e=>j(l(e)),formatTicks:e=>M(e),stringify:e=>e.toLocaleString(),stackable:!0,landOnly:!0},rural_population:{label:N(`Rural population`),quantize:Oe,aggregate:e=>j(l(e)),formatTicks:e=>M(e),stringify:e=>e.toLocaleString(),stackable:!0,landOnly:!0},area:{label:N(`Land area`),quantize:e=>S(pack.cells.area[e]),aggregate:e=>j(l(e)),formatTicks:e=>`${M(e)} ${C()}`,stringify:e=>`${e.toLocaleString()} ${C()}`,stackable:!0,landOnly:!0},cells:{label:N(`Cells`),hint:N(`Number of land cells`),quantize:()=>1,aggregate:e=>l(e),formatTicks:e=>e,stringify:e=>e.toLocaleString(),stackable:!0,landOnly:!0},burgs_number:{label:N(`Burgs`),hint:N(`Number of burgs`),quantize:e=>+!!pack.cells.burg[e],aggregate:e=>l(e),formatTicks:e=>e,stringify:e=>e.toLocaleString(),stackable:!0,landOnly:!0},average_elevation:{label:N(`Average elevation`),quantize:e=>pack.cells.h[e],aggregate:e=>a(e),formatTicks:e=>y(e),stringify:e=>y(e),stackable:!1,landOnly:!1},max_elevation:{label:N(`Maximum mean elevation`),quantize:e=>pack.cells.h[e],aggregate:e=>f(e),formatTicks:e=>y(e),stringify:e=>y(e),stackable:!1,landOnly:!1},min_elevation:{label:N(`Minimum mean elevation`),quantize:e=>pack.cells.h[e],aggregate:e=>o(e),formatTicks:e=>y(e),stringify:e=>y(e),stackable:!1,landOnly:!1},average_temperature:{label:N(`Annual mean temperature`),quantize:e=>grid.cells.temp[pack.cells.g[e]],aggregate:e=>a(e),formatTicks:e=>x(e),stringify:e=>x(e),stackable:!1,landOnly:!1},max_temperature:{label:N(`Annual max temperature`),hint:N(`Highest mean temperature of the year`),quantize:e=>grid.cells.temp[pack.cells.g[e]],aggregate:e=>f(e),formatTicks:e=>x(e),stringify:e=>x(e),stackable:!1,landOnly:!1},min_temperature:{label:N(`Annual min temperature`),hint:N(`Lowest mean temperature of the year`),quantize:e=>grid.cells.temp[pack.cells.g[e]],aggregate:e=>o(e),formatTicks:e=>x(e),stringify:e=>x(e),stackable:!1,landOnly:!1},average_precipitation:{label:N(`Annual mean precipitation`),quantize:e=>grid.cells.prec[pack.cells.g[e]],aggregate:e=>j(a(e)),formatTicks:e=>v(j(e)),stringify:e=>v(j(e)),stackable:!1,landOnly:!0},max_precipitation:{label:N(`Annual max precipitation`),hint:N(`Highest mean precipitation of the year`),quantize:e=>grid.cells.prec[pack.cells.g[e]],aggregate:e=>j(f(e)),formatTicks:e=>v(j(e)),stringify:e=>v(j(e)),stackable:!1,landOnly:!0},min_precipitation:{label:N(`Annual min precipitation`),hint:N(`Lowest mean precipitation of the year`),quantize:e=>grid.cells.prec[pack.cells.g[e]],aggregate:e=>j(o(e)),formatTicks:e=>v(j(e)),stringify:e=>v(j(e)),stackable:!1,landOnly:!0},coastal_cells:{label:N(`Number of coastal cells`),quantize:e=>+(pack.cells.t[e]===1),aggregate:e=>l(e),formatTicks:e=>e,stringify:e=>e.toLocaleString(),stackable:!0,landOnly:!0},river_cells:{label:N(`Number of river cells`),quantize:e=>+!!pack.cells.r[e],aggregate:e=>l(e),formatTicks:e=>e,stringify:e=>e.toLocaleString(),stackable:!0,landOnly:!0},production_value:{label:N(`Production value`),hint:N(`Worth of produced goods`),provides:[`good`],prepare:()=>({rural:p.getRural()}),getContributions:(e,{rural:t})=>{let n=Ee(e,t),r=[];for(let[e,t]of Object.entries(n)){let n=d.get(+e);n&&r.push({good:+e,value:t*n.value})}return r},aggregate:e=>j(l(e)),formatTicks:e=>M(e),stringify:e=>b(e),stackable:!0,landOnly:!0},production_units:{label:N(`Production volume`),hint:N(`Units of goods produced`),provides:[`good`],prepare:()=>({rural:p.getRural()}),getContributions:(e,{rural:t})=>{let n=Ee(e,t),r=[];for(let[e,t]of Object.entries(n))r.push({good:+e,value:t});return r},aggregate:e=>j(l(e)),formatTicks:e=>M(e),stringify:e=>`${e.toLocaleString()} units`,stackable:!0,landOnly:!0},burgs_profit:{label:N(`Burgs profit`),hint:N(`Burgs profit from trade and manufacturing`),quantize:e=>{let t=pack.cells.burg[e];return t&&pack.burgs[t].product||0},aggregate:e=>j(l(e)),formatTicks:e=>M(e),stringify:e=>b(e),stackable:!0,landOnly:!0}},ae={stackedBar:{offset:U},normalizedStackedBar:{offset:H,formatX:e=>`${j(e*100)}%`}},K=[],oe;function se(){if(options.app.mode)return;ce(),pe(),q(),E.closeAll(`#chartsOverview, .stable`);let e=h.at(-1)?.created;if(oe!==e&&(K=[],oe=e),!K.length)le();else for(let e of K)ue(e);E.open(`chartsOverview`,{resizable:!0,title:N(`Data Charts`),width:`60vw`,height:`auto`,position:{my:`center`,at:`center`,of:`svg`},onClose:me})}function ce(){E.destroy(`chartsOverview`);let e=Object.entries(W).map(([e,{label:t}])=>[e,t]),t=Object.entries(G).map(([e,{label:t}])=>[e,t]),i=([e,t])=>`<option value="${e}">${t}</option>`,a=e=>e.map(i).join(``),o=`<div id="chartsOverview" class="dialog stable">
    <form id="chartsOverview__form">
      <div>
        <button data-tip="${N(`Add`)}" type="submit">${N(`Plot`)}</button>

        <select data-tip="${N(`Select entity (y axis)`)}" id="chartsOverview__entitiesSelect">
          ${a(e)}
        </select>

        <label for="chartsOverview__plotBySelect" data-tip="${N(`Select metric to plot (x axis)`)}">
          <span>${N(`by`)}</span>
          <select id="chartsOverview__plotBySelect">
            ${a(t)}
          </select>
          <i id="chartsOverview__plotByInfo" class="icon-info-circled" style="display: none"></i>
        </label>

        <label for="chartsOverview__groupBySelect" data-tip="${N(`Select entity to group by. If you don't need grouping, set it the same as the entity`)}">
          <span>${N(`grouped by`)}</span>
          <select id="chartsOverview__groupBySelect">
            ${a(e)}
          </select>
        </label>

        <label data-tip="${N(`Sorting type`)}" for="chartsOverview__sortingSelect">
          <span>${N(`sorted`)}</span>
          <select id="chartsOverview__sortingSelect">
            <option value="value">${N(`by value`)}</option>
            <option value="name">${N(`by name`)}</option>
            <option value="natural">${N(`naturally`)}</option>
          </select>
        </label>
      </div>

      <div>
        <label data-tip="${N(`Select chart type`)}" for="chartsOverview__chartType">
          <span>${N(`Type`)}</span>
          <select id="chartsOverview__chartType">
            <option value="stackedBar" selected>${N(`Stacked Bar`)}</option>
            <option value="normalizedStackedBar">${N(`Normalized Bar`)}</option>
          </select>
        </label>

        <label data-tip="${N(`Show the charts in 1, 2, 3 or 4 columns`)}" for="chartsOverview__viewColumns">
          <span>${N(`Columns`)}</span>
          <select id="chartsOverview__viewColumns">
            <option value="1" selected>1</option>
            <option value="2">2</option>
            <option value="3">3</option>
            <option value="4">4</option>
          </select>
        </label>

        <label data-tip="${N(`Exclude zero element from the results (id 0, e.g. the neutral state)`)}" for="chartsOverview__excludeNeutral">
          <input id="chartsOverview__excludeNeutral" type="checkbox" class="native" />
          <span>${N(`Exclude neutral`)}</span>
        </label>
      </div>
    </form>

    <section id="chartsOverview__charts"></section>
  </div>`;r(`dialogs`).insertAdjacentHTML(`beforeend`,o),r(`chartsOverview__entitiesSelect`).value=`states`,r(`chartsOverview__plotBySelect`).value=`total_population`,r(`chartsOverview__groupBySelect`).value=`cultures`,r(`chartsOverview__form`).addEventListener(`submit`,le),r(`chartsOverview__viewColumns`).addEventListener(`change`,pe),r(`chartsOverview__plotBySelect`).addEventListener(`change`,q),n(`chartsOverviewStyle`)?.remove();let s=document.createElement(`style`);s.id=`chartsOverviewStyle`,s.textContent=`
    #chartsOverview {
      max-width: 90vw !important;
      max-height: 90vh !important;
      overflow: hidden;
      display: grid;
      grid-template-rows: auto 1fr;
    }

    #chartsOverview__form {
      display: grid;
      font-size: 1.1em;
      margin: 0.3em 0;
    }

    #chartsOverview__form > div:first-child {
      display: flex;
      align-items: center;
      gap: 0.2em;
    }

    #chartsOverview__form > div:nth-child(2) {
      display: flex;
      align-items: center;
      gap: 1em;
    }

    #chartsOverview__form label {
      display: inline-flex;
      align-items: center;
    }

    #chartsOverview__charts {
      overflow: auto;
      scroll-behavior: smooth;
      display: grid;
    }

    #chartsOverview__charts figure {
      margin: 0;
      padding: 0.6em 0 1em;
      border-top: 1px solid rgba(128, 128, 128, 0.4);
    }

    #chartsOverview__charts figcaption {
      font-size: 1.2em;
      margin: 0 1% 0.4em 4%;
      display: grid;
      align-items: center;
      grid-template-columns: 1fr auto;
    }

    #chartsOverview__plotByInfo {
      margin-left: 0.3em;
      cursor: help;
      opacity: 0.6;
    }
  `,document.head.appendChild(s)}function q(){let e=r(`chartsOverview__plotBySelect`).value,t=r(`chartsOverview__plotByInfo`),{hint:n}=G[e];n?(t.dataset.tip=n,t.style.display=``):t.style.display=`none`}function le(e){e&&e.preventDefault();let t=r(`chartsOverview__entitiesSelect`).value,n=r(`chartsOverview__plotBySelect`).value,i=r(`chartsOverview__groupBySelect`).value,a=r(`chartsOverview__sortingSelect`).value,o=r(`chartsOverview__chartType`).value,s=r(`chartsOverview__excludeNeutral`).checked,{label:c,stackable:l,provides:u=[]}=G[n],d=[t,i].find(e=>{let t=W[e].requires;return t?!u.includes(t):!1});if(d){D(N(`{{plot}} cannot be broken down by {{group}}`,{plot:c,group:W[d].label.toLowerCase()}),!1,`error`,4e3);return}!l&&i!==t&&(D(N(`Grouping is not supported for {{plot}}`,{plot:n}),!1,`warn`,4e3),i=t);let f={id:Date.now(),entity:t,plotBy:n,groupBy:i,sorting:a,type:o,excludeNeutral:s};K.push(f),ue(f),J()}function ue({id:e,entity:t,plotBy:n,groupBy:i,sorting:a,type:o,excludeNeutral:s}){let{label:c,stringify:l,quantize:u,getContributions:d,prepare:f,aggregate:p,formatTicks:m,landOnly:h}=G[n],g=i===t,{label:_,getName:v,getId:y,landOnly:b}=W[t],{label:x,getName:S,getId:C,getColors:w}=W[i],T=f?f():void 0,E=d?e=>d(e,T):e=>[{value:u(e)}],D=g?N(`{{- metric}} by {{- entity}}`,{metric:c,entity:_}):N(`{{- metric}} by {{- entity}}, grouped by {{- group}}`,{metric:c,entity:_,group:x}),O=(e,t,n,r)=>{let i=`${_}: ${e}`,a=g?``:`${x}: ${t}`,o=`${c}: ${l(n)}`;return g||(o+=` (${j(r*100)}%)`),[i,a,o].filter(Boolean)},k={},A=new Set;for(let e of pack.cells.i)if(!((b||h)&&ee(e,pack)))for(let t of E(e)){let n=y(e,t),r=C(e,t);if(s&&(n===0||r===0))continue;let{value:i}=t;k[n]?k[n][r]?k[n][r].push(i):k[n][r]=[i]:k[n]={[r]:[i]},A.add(r)}let M=ke(Object.entries(k).flatMap(([e,t])=>{let n=v(e);return Object.entries(t).map(([e,t])=>{let r=S(e),i=p(t);return{name:n,group:r,value:i}})}),a),P=w(),{offset:te,formatX:F=m}=ae[o];fe(e,M,de(M,{colors:P,tooltip:O,offset:te,formatX:F}),D),r(`chartsOverview__charts`).lastElementChild?.scrollIntoView()}function de(e,{colors:t,tooltip:n,offset:r,formatX:i}){let a=e.map(e=>e.value),o=e.map(e=>e.name),c=e.map(e=>e.group),d=new Set(o),f=new Set(c),p=F(a.length).filter(e=>d.has(o[e])&&f.has(c[e])),m=Array.from(d),h=Array.from(f),v=ve(m),y=ye(h,Z-v-15),b={top:30,right:15,bottom:y*20+10,left:v},x=[b.left,Z-b.right],S=d.size*25+b.top+b.bottom,C=[S-b.bottom,b.top],w=u(p,([e])=>e,e=>o[e],e=>c[e]),T=ie().keys(h).value(([,e],t)=>a[new Map(e).get(t)]).order(B).offset(r)(w).map(e=>{let t=e.filter(e=>!Number.isNaN(e[1])).map(t=>Object.assign(t,{i:new Map(t.data[1]).get(e.key)}));return{key:e.key,data:t}}),E=T.flatMap(e=>e.data.flatMap(e=>[e[0],e[1]])),O=s(E),k=te(O,x),A=R(m,C).paddingInner(he),ee=_(k).ticks(Z/80,null),j=g(A).tickSizeOuter(0),M=ne(`svg`).attr(`version`,`1.1`).attr(`xmlns`,`http://www.w3.org/2000/svg`).attr(`viewBox`,`0 0 ${Z} ${S}`).attr(`style`,`max-width: 100%; height: auto; height: intrinsic;`);M.append(`g`).attr(`transform`,`translate(0,${b.top})`).call(ee).call(e=>e.select(`.domain`).remove()).call(e=>e.selectAll(`text`).text(e=>i(e))).call(e=>e.selectAll(`.tick line`).clone().attr(`y2`,S-b.top-b.bottom).attr(`stroke-opacity`,.1));let N=M.append(`g`).attr(`stroke`,`#666`).attr(`stroke-width`,.5).selectAll(`g`).data(T).join(`g`).attr(`fill`,e=>t[e.key]).selectAll(`rect`).data(e=>e.data.filter(([e,t])=>e!==t)).join(`rect`).attr(`x`,([e,t])=>Math.min(k(e),k(t))).attr(`y`,({i:e})=>A(o[e])).attr(`width`,([e,t])=>Math.abs(k(e)-k(t))).attr(`height`,A.bandwidth()),P=Object.fromEntries(u(p,e=>l(e,e=>a[e]),e=>o[e])),I=({i:e})=>n(o[e],c[e],a[e],a[e]/P[o[e]]);N.append(`title`).text(e=>I(e).join(`\r
`)),N.on(`mouseover`,(e,t)=>D(I(t).join(`. `))),M.append(`g`).attr(`transform`,`translate(${k(0)},0)`).call(j);let L=Math.ceil(h.length/y),z=Z/(L+.5),V=(e,t)=>t%L*z,re=(e,t)=>V(e,t)+_e,H=(e,t)=>Math.floor(t/L)*20,U=M.append(`g`).attr(`stroke`,`#666`).attr(`stroke-width`,.5).attr(`dominant-baseline`,`central`).attr(`transform`,`translate(${b.left},${S-b.bottom+15})`);return U.selectAll(`circle`).data(h).join(`rect`).attr(`x`,V).attr(`y`,H).attr(`width`,10).attr(`height`,10).attr(`transform`,`translate(-5, -5)`).attr(`fill`,e=>t[e]),U.selectAll(`text`).data(h).join(`text`).attr(`x`,re).attr(`y`,H).text(e=>e),M.node()}function fe(e,t,n,i){let a=r(`chartsOverview__charts`),o=document.createElement(`figure`),s=document.createElement(`figcaption`),c=a.childElementCount+1;s.innerHTML=`
    <div>
      <strong>${N(`Figure {{number}}`,{number:c})}</strong>. ${i}
    </div>
    <div>
      <button data-tip="${N(`Download the chart data as a CSV file`)}" class="icon-download"></button>
      <button data-tip="${N(`Download the chart as a PNG image`)}" class="icon-export"></button>
      <button data-tip="${N(`Download the chart in SVG format (vector, opens in a browser or Inkscape)`)}" class="icon-chart-bar"></button>
      <button data-tip="${N(`Remove`)}" class="icon-trash"></button>
    </div>
  `,o.appendChild(s),o.appendChild(n),a.appendChild(o),o.querySelector(`button.icon-download`)?.addEventListener(`click`,()=>{let e=t.map(({name:e,group:t,value:n})=>[e,t,n]);w.download(i,[`Name`,`Group`,`Value`],e)}),o.querySelector(`button.icon-export`)?.addEventListener(`click`,()=>{let{width:e,height:t}=n.viewBox.baseVal,r=n.cloneNode(!0);r.setAttribute(`width`,String(e)),r.setAttribute(`height`,String(t));let a=new XMLSerializer().serializeToString(r),o=URL.createObjectURL(new Blob([a],{type:`image/svg+xml;charset=utf-8`})),s=new Image;s.onload=()=>{let n=document.createElement(`canvas`);n.width=e*2,n.height=t*2;let r=n.getContext(`2d`);r&&(r.fillStyle=`#fff`,r.fillRect(0,0,n.width,n.height),r.drawImage(s,0,0,n.width,n.height),n.toBlob(e=>e&&O(e,`${T(i)}.png`,`image/png`))),URL.revokeObjectURL(o)},s.src=o}),o.querySelector(`button.icon-chart-bar`)?.addEventListener(`click`,()=>{let e=`${T(i)}.svg`;O(n.outerHTML,e)}),o.querySelector(`button.icon-trash`)?.addEventListener(`click`,()=>{o.remove(),K=K.filter(t=>t.id!==e),J()})}function pe(){let e=r(`chartsOverview__viewColumns`).value,t=r(`chartsOverview__charts`);t.style.gridTemplateColumns=`repeat(${e}, 1fr)`,J()}function J(){E.update(`chartsOverview`,{position:{my:`center`,at:`center`,of:`svg`}})}function me(){E.destroy(`chartsOverview`),n(`chartsOverviewStyle`)?.remove()}var Y=`#ccc`,X=`no`,Z=800,he=.2,ge=7,_e=10;function ve(e){return f(e.map(e=>e.length))*ge}function ye(e,t){if(!e.length)return 0;let n=_e+ve(e),r=Math.max(1,Math.floor(t/n));return Math.ceil(e.length/r)}function Q(e){return t=>pack[e][+t]?.name||X}function $(e){return()=>Object.fromEntries(pack[e].map(e=>[e.name||X,e.color||Y]))}function be(e){return pack.biomes[+e]?.name||X}function xe(){return Object.fromEntries(pack.biomes.map(({name:e,color:t})=>[e,t]))}function Se(e){let t=i.get(+e);return t?t.name||pack.burgs[t.centerBurgId]?.name||`Market ${t.i}`:X}function Ce(){return Object.fromEntries((pack.markets||[]).map(e=>[Se(e.i),e.color||Y]))}function we(e){return d.get(+e)?.name||X}function Te(){return Object.fromEntries(options.map.goods.map(e=>[e.name||X,e.color||Y]))}function Ee(e,t){let n={...t[e]},r=pack.cells.burg[e];if(r){let e=m.getBurgProduction(pack.burgs[r]);for(let[t,r]of Object.entries(e))n[+t]=(n[+t]||0)+r}return n}function De(e){let t=pack.cells.burg[e];return t?(pack.burgs[t].population||0)*options.map.units.population.scale*options.map.units.population.urbanization.rate:0}function Oe(e){return pack.cells.pop[e]*options.map.units.population.scale}function ke(e,t){if(t===`natural`)return e;if(t===`name`)return e.sort((e,t)=>e.name===t.name?e.group.localeCompare(t.group):t.name.localeCompare(e.name));if(t===`value`){let t={},n={};for(let{name:r,group:i,value:a}of e)t[r]=(t[r]||0)+a,n[i]=(n[i]||0)+a;return e.sort((e,r)=>e.name===r.name?n[r.group]-n[e.group]:t[e.name]-t[r.name])}return e}var Ae={open:se};export{Ae as ChartsOverview};