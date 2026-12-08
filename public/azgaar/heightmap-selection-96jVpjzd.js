import{i as e}from"./rolldown-runtime-COiEfhsA.js";import{v as t}from"./pack-generator-CjeUNDGn.js";import{t as n}from"./controllers-DGTxGFrH.js";import{Sn as r,Zt as i,ai as a,n as o,ni as s,s as c}from"./options-model-Ddyd2UFR.js";import{D as l,H as u,u as d}from"./app-CdBUpbdM.js";import{k as f}from"./units-Dzz0qx4y.js";import{t as p}from"./heightmap-generator-DTIIU5SL.js";import{n as m,o as h}from"./draw-heightmap-AyS467Gb.js";import{t as g}from"./dialog-CpcABgC1.js";import{n as _,r as v}from"./index-DQlhR4J-.js";import{a as y,i as b}from"./node-utils-DZOQ1SIg.js";var x=e(t()),S=i(),C=null,w=null;function T(){g.closeAll(`.stable`),C=N(),w=P(),D(),O(),k(),j(options.generation.template),b(`heightmapSelection`).style.setProperty(`--preview-aspect-ratio`,`${C.width}/${C.height}`),R(),g.open(`heightmapSelection`,{title:v(`Select Heightmap`),position:{my:`center`,at:`center`,of:`svg`},onClose:E,buttons:[{label:v(`Cancel`),onClick:()=>{g.close(`heightmapSelection`)}},{label:v(`Select`),onClick:()=>{let e=A();e&&(o.set(t=>t.generation.template=e),l.syncOptionInputs(),c.set(`template`,options.generation.template),g.close(`heightmapSelection`))}},{label:v(`New Map`),onClick:()=>{let e=A();if(!e)return;o.set(t=>t.generation.template=e),l.syncOptionInputs(),c.set(`template`,options.generation.template);let t=M(),n=w,r=C;g.close(`heightmapSelection`),n&&r&&l.regeneratePrompt({seed:t,graph:n,...r})}}]})}function E(){g.destroy(`heightmapSelection`),y(`heightmapSelectionStyle`)?.remove(),w=null,C=null,p.clearData()}function D(){if(y(`heightmapSelectionStyle`))return;let e=document.createElement(`style`);e.id=`heightmapSelectionStyle`,e.textContent=`
    div.dialog > div.heightmap-selection {
      width: 70vw;
      height: 70vh;
    }

    .heightmap-selection_container {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
      grid-gap: 6px;
    }

    @media (max-width: 600px) {
      .heightmap-selection_container {
        grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
        grid-gap: 4px;
      }
    }

    @media (min-width: 2000px) {
      .heightmap-selection_container {
        grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
        grid-gap: 8px;
      }
    }

    .heightmap-selection_options {
      display: grid;
      grid-template-columns: 2fr 1fr;
    }

    .heightmap-selection_options > div:first-child {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      align-items: center;
      justify-self: start;
      justify-items: start;
    }

    @media (max-width: 600px) {
      .heightmap-selection_options {
        grid-template-columns: 3fr 1fr;
      }

      .heightmap-selection_options > div:first-child {
        display: block;
      }
    }

    .heightmap-selection_options > div:last-child {
      justify-self: end;
    }

    .heightmap-selection article {
      padding: 4px;
      border-radius: 8px;
      transition: all 0.1s ease-in-out;
      filter: drop-shadow(1px 1px 4px #999);
    }

    .heightmap-selection article:hover {
      background-color: #ddd;
      filter: drop-shadow(1px 1px 8px #999);
      cursor: pointer;
    }

    .heightmap-selection article.selected {
      background-color: #ccc;
      outline: 1px solid var(--dark-solid);
      filter: drop-shadow(1px 1px 8px #999);
    }

    .heightmap-selection article > div {
      display: flex;
      justify-content: space-between;
      padding: 2px 1px;
    }

    .heightmap-selection article > img {
      width: 100%;
      aspect-ratio: var(--preview-aspect-ratio);
      border-radius: 8px;
      object-fit: fill;
    }

    .heightmap-selection article .regeneratePreview {
      outline: 1px solid #bbb;
      padding: 1px 3px;
      border-radius: 4px;
      transition: all 0.1s ease-in-out;
    }

    .heightmap-selection article .regeneratePreview:hover {
      outline: 1px solid #666;
    }

    .heightmap-selection article .regeneratePreview:active {
      outline: 1px solid #333;
      color: #000;
      transform: rotate(45deg);
    }
  `,document.head.appendChild(e)}function O(){g.destroy(`heightmapSelection`);let e=w,t=C;if(!e||!t)return;let n=h.names().map(e=>`<option value="${e}">${r[e]??e}</option>`).join(``),i=`<div id="heightmapSelection" class="dialog stable">
    <div class="heightmap-selection">
      <section data-tip="${v(`Select heightmap template – template provides unique, but similar-looking maps on generation`)}">
        <header><h1>${v(`Heightmap templates`)}</h1></header>
        <div class="heightmap-selection_container"></div>
      </section>
      <section data-tip="${v(`Select precreated heightmap – it will be the same for each map`)}">
        <header><h1>${v(`Precreated heightmaps`)}</h1></header>
        <div class="heightmap-selection_container"></div>
      </section>
      <section>
        <header><h1>${v(`Options`)}</h1></header>
        <div class="heightmap-selection_options">
          <div>
            <label data-tip="${v(`Rerender all preview images`)}" class="checkbox-label" id="heightmapSelectionRedrawPreview">
              <i class="icon-cw"></i>
              ${v(`Redraw preview`)}
            </label>
            <div>
              ${u(`heightmapSelectionRenderOcean`,v(`Render ocean heights`),``,`data-tip="${v(`Draw heights of water cells`)}"`)}
            </div>
            <div data-tip="${v(`Color scheme used for heightmap preview`)}">
              ${v(`Color scheme`)}
              <select id="heightmapSelectionColorScheme">${n}</select>
            </div>
          </div>
          <div>
            <button data-tip="${v(`Template Editor`)}" data-tool="templateEditor" id="heightmapSelectionEditTemplates">${v(`Edit Templates`)}</button>
            <button data-tip="${v(`Image Converter`)}" data-tool="imageConverter" id="heightmapSelectionImportHeightmap">${v(`Import Heightmap`)}</button>
          </div>
        </div>
      </section>
    </div>
  </div>`;b(`dialogs`).insertAdjacentHTML(`beforeend`,i);let a=document.getElementsByClassName(`heightmap-selection_container`);a[0].innerHTML=Object.keys(s).map(n=>{let r=s[n].name;return Math.random=(0,x.default)(S),`<article data-id="${n}" data-seed="${S}">
        <img src="${B(p.fromTemplate(e,n,t))}" alt="${r}" />
        <div>
          ${r}
          <span data-tip="${v(`Regenerate preview`)}" class="icon-cw regeneratePreview"></span>
        </div>
      </article>`}).join(``),a[1].innerHTML=Object.keys(d).map(e=>{let t=d[e].name;return I(e),`<article data-id="${e}" data-seed="${S}">
        <img alt="${t}" />
        <div>${t}</div>
      </article>`}).join(``)}function k(){b(`heightmapSelection`).addEventListener(`click`,e=>{let t=e.target,n=t.closest(`#heightmapSelection article`);if(!n)return;let r=n.dataset.id;r&&(t.matches(`span.icon-cw`)&&L(n,r),j(r))}),b(`heightmapSelectionRenderOcean`).addEventListener(`change`,R),b(`heightmapSelectionColorScheme`).addEventListener(`change`,R),b(`heightmapSelectionRedrawPreview`).addEventListener(`click`,R),b(`heightmapSelectionEditTemplates`).addEventListener(`click`,e=>z(e.currentTarget)),b(`heightmapSelectionImportHeightmap`).addEventListener(`click`,e=>z(e.currentTarget))}function A(){return b(`heightmapSelection`).querySelector(`.selected`)?.dataset?.id}function j(e){let t=b(`heightmapSelection`);t.querySelector(`.selected`)?.classList?.remove(`selected`),t.querySelector(`[data-id="${e}"]`)?.classList?.add(`selected`)}function M(){return b(`heightmapSelection`).querySelector(`.selected`)?.dataset?.seed}function N(){let{width:e,height:t,density:n,sampling:r,jitter:i}=options.generation.graph;return{width:e,height:t,points:a(n),sampling:r,jitter:i}}function P(){let e=C??N(),t=options.map.graph;if([`width`,`height`,`points`,`sampling`,`jitter`].some(n=>t[n]!==e[n]))return f.generate(S,e);let n=structuredClone(grid);return f.resetHeights(n),n}function F(e){let t=w,n=C;if(!t||!n)return;let r=B(p.fromTemplate(t,e,n));b(`heightmapSelection`).querySelector(`[data-id="${e}"]`)?.querySelector(`img`)?.setAttribute(`src`,r)}async function I(e){let t=w,n=C;if(!t||!n)return;let r=await p.fromPrecreated(t,e,n);if(t!==w)return;let i=B(r);b(`heightmapSelection`).querySelector(`[data-id="${e}"]`)?.querySelector(`img`)?.setAttribute(`src`,i)}function L(e,t){if(!w)return;f.resetHeights(w);let n=i();e.dataset.seed=n,Math.random=(0,x.default)(n),F(t)}function R(){if(!w)return;f.resetHeights(w);let e=b(`heightmapSelection`).querySelectorAll(`article`);for(let t of e){let{id:e,seed:n}=t.dataset;e&&n&&(Math.random=(0,x.default)(n),e in s?F(e):I(e))}}function z(e){let t=e.dataset.tool;t&&g.confirm({title:e.dataset.tip??``,message:_(v(`Opening the tool will erase the current map`),v(`Are you sure you want to proceed?`)),confirm:v(`Continue`),onConfirm:()=>n.HeightmapEditor.open({mode:`erase`,tool:t})})}function B(e){if(!w||!C||!e?.length)return``;let t=h.get(b(`heightmapSelectionColorScheme`).value),n=b(`heightmapSelectionRenderOcean`).checked;return m({heights:e,raster:f.getRaster(w,C.width,C.height),scheme:t,renderOcean:n})}var V={open:T};export{V as HeightmapSelection};