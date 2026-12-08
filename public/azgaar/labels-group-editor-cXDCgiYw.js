import{t as e}from"./controllers-DGTxGFrH.js";import{Gr as t,Tn as n,Wr as r,n as i,wn as a}from"./options-model-Ddyd2UFR.js";import{H as o,U as s,W as c}from"./app-CdBUpbdM.js";import{_ as l,g as u,t as d}from"./layers-Bb0MXkkc.js";import{t as f}from"./dialog-CpcABgC1.js";import{s as p}from"./tooltips-D6NWWMXO.js";import{n as m,r as h}from"./index-DQlhR4J-.js";import{i as g}from"./node-utils-DZOQ1SIg.js";function _(){options.app.mode||(f.closeAll(`.stable`),v(),y(),f.open(`labelGroupsConfigurator`,{title:h(`Configure Label Groups`),maxHeight:Math.max(window.innerHeight-40,300),position:{my:`right top`,at:`right-10 top+10`,of:`svg`},onClose:j,buttons:[{label:h(`Apply`),onClick:()=>{g(`labelGroupsForm`).requestSubmit()}},{label:h(`Add`),onClick:()=>{g(`labelGroupsBody`).insertAdjacentHTML(`beforeend`,S({name:``,type:`state`,zoom:{min:null,max:null}},!0,0))}},{label:h(`Restore`),onClick:()=>{let e=t.getDefaultOptions();g(`labelsShowAll`).checked=e.showAll,y(e.groups)}},{label:h(`Cancel`),onClick:()=>{f.close(`labelGroupsConfigurator`)}}]}))}function v(){f.destroy(`labelGroupsConfigurator`);let t=`<div id="labelGroupsConfigurator" class="dialog stable">
    <form id="labelGroupsForm">
      <table class="table" style="white-space:nowrap; overflow-x:auto; max-width:100%">
        <colgroup>
          <col style="width:2.5em">
          <col style="width:8em">
          <col style="width:5.5em">
          <col style="width:4em">
          <col style="width:3.5em">
          <col style="width:3.5em">
          <col style="width:8.5em">
          <col style="width:3.5em">
          <col style="width:3.2em">
          <col style="width:3.2em">
        </colgroup>
        <thead>
          <tr>
            <th data-tip="${m(h(`Activate/deactivate group`),h(`Deactivated group labels are not visible`))}">${h(`Active`)}</th>
            <th data-tip="${m(h(`Group name`),h(`Must start with a letter or underscore, followed by letters, digits, underscores, or dashes`))}">${h(`Group`)}</th>
            <th data-tip="${h(`Label type, fixed after creation`)}">${h(`Type`)}</th>
            <th data-tip="${h(`Name display mode. Only applicable to States and Provinces`)}">${h(`Mode`)}</th>
            <th data-tip="${h(`Minimum zoom level to show the group`)}">${h(`Zoom min`)}</th>
            <th data-tip="${h(`Maximum zoom level to show the group`)}">${h(`Zoom max`)}</th>
            <th data-tip="${h(`Layer that must be toggled on for this group to be shown`)}">${h(`Layer dependency`)}</th>
            <th data-tip="${m(h(`Number of labels currently assigned to this group`),h(`Click the list icon to see them`))}">${h(`Labels`)}</th>
            <th data-tip="${h(`Rendering order: lower groups are rendered on top`)}">${h(`Order`)}</th>
            <th data-tip="${h(`Edit style or remove group`)}">${h(`Actions`)}</th>
          </tr>
        </thead>
        <tbody id="labelGroupsBody"></tbody>
      </table>
      <div id="labelGroupsMissingWrapper" style="display:none; gap:.4em; align-items:center; margin:.6em 0 0">
        <label data-tip="${h(`Groups referenced by labels but not defined here. Such labels are not rendered until they are reassigned to an existing group`)}"><strong>${h(`Missing groups`)}:</strong> <span id="labelGroupsMissing"></span></label>
      </div>
      <div style="display:flex; gap:1.2em; align-items:center; margin:.6em 0 0">
        ${o(`labelsShowAll`,`${h(`Show all labels`)} <small>[${h(`slow`)}]</small>`,options.app.labels.showAll?`checked`:``,`data-tip="${h(`Ignore zoom bounds and show all labels regardless of the current zoom level`)}"`)}
        <div style="padding: 0.5em 0; font-style: italic;">${h(`To change Burg Groups open {{- configurator}}.`,{configurator:`<a id="labelGroupsBurgGroupsLink" style="text-decoration: underline;">${h(`Burg Group Configurator`)}</a>`})}</div>
      </div>
    </form>
  </div>`;g(`dialogs`).insertAdjacentHTML(`beforeend`,t);let n=g(`labelGroupsForm`);n.addEventListener(`change`,O),n.addEventListener(`submit`,k),g(`labelGroupsBody`).addEventListener(`click`,T),g(`labelGroupsBody`).addEventListener(`change`,C),g(`labelGroupsBurgGroupsLink`).addEventListener(`click`,()=>e.BurgGroupEditor.open()),g(`labelGroupsMissing`).addEventListener(`click`,w)}function y(e=options.map.labels.groups){let t=x();g(`labelGroupsBody`).innerHTML=e.map(e=>S(e,!1,t.get(e.name)??0)).join(``),b(t,e)}function b(e,t){let n=new Set(t.map(({name:e})=>e)),r=[...e.entries()].filter(([e])=>!n.has(e)).sort();g(`labelGroupsMissingWrapper`).style.display=r.length?`flex`:`none`,g(`labelGroupsMissing`).innerHTML=r.map(([e,t])=>`${e} (${t})
        <button type="button" name="missing" data-group="${e}" class="icon-list-bullet"
          data-tip="${h(`Show labels of the {{group}} group in Labels Overview to reassign them`,{group:e})}"></button>`).join(`, `)}function x(){let e=new Map,t=t=>e.set(t,(e.get(t)??0)+1);return u().forEach(e=>void t(e.group)),e}function S(e,t=!1,i=0){let o=[`auto`,`short`,`full`],l=!!e.isDefault,u=l?h(`Default group for this type, can't be renamed`):m(h(`Group name`),h(`Must start with a letter or underscore, followed by letters, digits, underscores, or dashes`)),d=D(e.type),f=h(d?`Name display mode: auto picks the best fit, short/full force a specific name form`:`Name display mode. Only applicable to States and Provinces`),p=[...s.keys()].sort();return`<tr data-group="${t?``:e.name}" data-is-default="${l?`1`:``}">
      <td data-tip="${h(`Activate/deactivate group`)}"><input type="checkbox" name="active" class="native" ${e.active===!1?``:`checked`}></td>
      <td data-tip="${u}"><input type="text" name="name" value="${e.name}" ${l?`disabled`:`required`}></td>
      <td data-tip="${h(`Label type, fixed after creation`)}"><select name="type" ${t?``:`disabled`}>
        ${r.map(t=>`<option value="${t}" ${e.type===t?`selected`:``}>${n[t]}</option>`).join(``)}
      </select></td>
      <td data-tip="${f}"><select name="mode" ${d?``:`disabled`}>
        ${o.map(t=>`<option value="${t}" ${(e.mode||`auto`)===t?`selected`:``}>${a[t]??t}</option>`).join(``)}
      </select></td>
      <td data-tip="${h(`Minimum zoom to show the group, leave empty for no limit`)}"><input type="number" name="zoom-min" min="0.01" max="200" step=".01" value="${e.zoom.min??``}"></td>
      <td data-tip="${h(`Maximum zoom to show the group, leave empty for no limit`)}"><input type="number" name="zoom-max" min="0.01" max="200" step=".01" value="${e.zoom.max??``}"></td>
      <td data-tip="${h(`Layer that must be toggled on for this group to be shown`)}"><select name="dependency">
        <option value="">${h(`None`)}</option>
        ${p.map(t=>`<option value="${t}" ${e.layerDependency===t?`selected`:``}>${c(t)}</option>`).join(``)}
      </select></td>
      <td data-tip="${h(`Number of labels currently assigned to this group`)}" style="text-align:center">
        <div style="min-width:2em; display:inline-block">${i}</div>
        <button type="button" name="list" class="icon-list-bullet" data-tip="${h(`Show labels of this group in Labels Overview`)}"></button>
      </td>
      <td data-tip="${h(`Assignment order: move group up or down`)}"><button type="button" name="up" class="icon-up-open" data-tip="${h(`Move up`)}"></button><button type="button" name="down" class="icon-down-open" data-tip="${h(`Move down`)}"></button></td>
      <td><button type="button" name="style" class="icon-brush" data-tip="${h(`Edit style`)}"></button><span data-tip="${h(l?`Default groups can't be removed`:`Remove`)}"><button type="button" name="remove" class="icon-trash-empty" ${l?`disabled`:``}></button></span></td>
    </tr>`}function C(e){let t=e.target;if(!(t instanceof HTMLSelectElement)||t.name!==`type`)return;let n=t.closest(`tr`)?.querySelector(`[name="mode"]`);if(!n)return;let r=D(t.value);n.disabled=!r,r||(n.value=`auto`)}function w(t){let n=t.target.closest(`button[name='missing']`);n?.dataset.group&&e.LabelsOverview.open(n.dataset.group)}function T(t){let n=t.target.closest(`button[name]`);if(!n||n.disabled)return;let r=n.closest(`tr`);if(r){if(n.name===`up`){let e=r.previousElementSibling;e&&r.parentNode.insertBefore(r,e)}else if(n.name===`down`){let e=r.nextElementSibling;e&&r.parentNode.insertBefore(e,r)}else if(n.name===`style`){let t=r.querySelector(`[name="name"]`).value.trim();t&&e.StyleEditor.open(`labels`,t)}else if(n.name===`list`){let t=r.dataset.group;t&&e.LabelsOverview.open(t)}else n.name===`remove`&&E(r)}}function E(e){g(`labelGroupsBody`).children.length<2?p(h(`At least one group should be defined`),!1,`error`):f.confirm({title:h(`Remove`),message:h(`Remove the group? This won't affect labels unless the changes are applied.`),confirm:h(`Remove`),onConfirm:()=>{e.remove(),O()}})}function D(e){return[`state`,`province`].includes(e)}function O(){let e=g(`labelGroupsForm`),t=Array.from(e.querySelectorAll(`input[name="name"]`)),n=t.map(e=>e.value.trim());t.forEach(e=>{if(e.disabled){e.setCustomValidity(``);return}let t=``,r=e.value.trim(),i=/^[\p{L}_][\p{L}\p{N}_-]*$/u.test(r),a=n.filter(e=>e===r).length===1;i||(t=h(`Group name must start with a letter or underscore and not contain special characters`)),a||(t=h(`Group name should be unique`)),e.setCustomValidity(t)});let r=e.checkValidity();return r||e.reportValidity(),r}function k(e){if(e.preventDefault(),!O())return;let n=Array.from(g(`labelGroupsBody`).children);if(!n.length)return void p(h(`At least one group should be defined`),!1,`error`);let r=new Set;n.forEach(e=>{let n=e.dataset.group,i=A(e);r.add(i.name),i.name!==n&&(n?(t.regroup(n,i.name),styles.labels.groups[i.name]=styles.labels.groups[n],delete styles.labels.groups[n]):styles.labels.groups[i.name]=l(i))}),options.map.labels.groups.forEach(e=>{if(r.has(e.name))return;let n=t.getFallbackGroup(e.type);t.regroup(e.name,n.name),delete styles.labels.groups[e.name]}),options.map.labels.groups=n.map(A),i.set(e=>e.app.labels.showAll=g(`labelsShowAll`).checked);for(let e of options.map.labels.groups)styles.labels.groups[e.name]??=l(e);d.draw(`labels`),f.close(`labelGroupsConfigurator`)}function A(e){let t=e.querySelector(`[name="name"]`).value.trim(),n=e.querySelector(`[name="type"]`).value,r=e.querySelector(`[name="active"]`).checked,i=e.querySelector(`[name="mode"]`).value,a=e.querySelector(`[name="zoom-min"]`),o=e.querySelector(`[name="zoom-max"]`),s=e.querySelector(`[name="dependency"]`).value.trim(),c={name:t,type:n,zoom:{min:a.value===``?null:a.valueAsNumber,max:o.value===``?null:o.valueAsNumber}};return r||(c.active=!1),i!==`auto`&&(c.mode=i),d.has(s)&&(c.layerDependency=s),e.dataset.isDefault===`1`&&(c.isDefault=!0),c}function j(){f.destroy(`labelGroupsConfigurator`)}var M={open:_};export{M as LabelGroupsConfigurator};