const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./view-3d-renderer-CNmDJKnh.js","./units-Dzz0qx4y.js","./rolldown-runtime-COiEfhsA.js","./pack-generator-CjeUNDGn.js","./logger-mqc6L8RD.js","./index-DQlhR4J-.js","./index-DzK-m6QN.css","./notices-BpFJHwDz.js","./node-utils-DZOQ1SIg.js","./options-model-Ddyd2UFR.js","./linear-asdZ4baB.js","./color-utils-FfZ2RT_a.js","./name-concepts-B6wqJbI6.js","./name-patterns-DkQyZUMm.js","./charges-XaoNl-VI.js","./line-weights-DMXPYRDE.js","./divisions-yddbEqou.js","./ordinaries-DXI0TOB4.js","./shields-QQIBRbRT.js","./tinctures-CsgIeV6I.js","./local-db-TeeI9UQv.js","./layers-Bb0MXkkc.js","./draw-heightmap-AyS467Gb.js","./military-generator-DqiUJ635.js","./prosperity-B_pbmCM1.js","./viewport-CfsP9UXS.js","./production-generator-Ca53zUlF.js","./state-B2hBYDzv.js","./app-CdBUpbdM.js","./controllers-DGTxGFrH.js","./tooltips-D6NWWMXO.js","./environment-BDBII_BV.js","./registry-CwrTqJ86.js","./map-history-CwZjv2Um.js","./dialog-CpcABgC1.js","./drag-DBsoJCzI.js","./services-Djm1_M2e.js","./graph-override-veqy5qUO.js","./notes-CnIDzei2.js","./fonts-Bjup2F0R.js","./file-name-B95gRTjS.js","./platform-Bo3QAtXM.js","./zoom-DkacNm9C.js","./canvas-CwMLdMwu.js","./added-labels-CP8ct4aY.js","./measurers-generator-DazKvylb.js","./biomes-generator-CptuzOt_.js","./heightmap-generator-DTIIU5SL.js","./ice-generator-DoViOeHU.js","./temperature-generator-DWm8leou.js","./stability-BLmeEYYD.js","./journeys-generator-x8JbK1en.js","./style-presets-4UpSP84t.js","./styles-Bihoqjtr.js","./style-writer-BdR0bwVD.js","./development-overlay-CvoZz2hP.js","./development-view-BFfCsb60.js","./highlight-BzoqaLUR.js","./map-restoration-B8PMH-Hm.js"])))=>i.map(i=>d[i]);
import{t as e}from"./controllers-DGTxGFrH.js";import{$r as t,Zr as n,ei as r,n as i}from"./options-model-Ddyd2UFR.js";import{H as a,j as ee}from"./app-CdBUpbdM.js";import{i as o}from"./viewport-CfsP9UXS.js";import{t as te}from"./services-Djm1_M2e.js";import{n as s}from"./file-name-B95gRTjS.js";import{n as ne}from"./platform-Bo3QAtXM.js";import{t as c}from"./dialog-CpcABgC1.js";import{r as re,s as l}from"./tooltips-D6NWWMXO.js";import{r as ie}from"./local-db-TeeI9UQv.js";import{i as ae,n as u,r as d}from"./index-DQlhR4J-.js";import{a as f,i as p}from"./node-utils-DZOQ1SIg.js";import{t as oe}from"./notices-BpFJHwDz.js";var m=null,h=()=>m?Promise.resolve(m):ae(()=>import(`./view-3d-renderer-CNmDJKnh.js`).then(e=>(e.setMapImageSource((e,t)=>te.ExportMap.getMapURL(e,t)),e.setBuildListener(e=>e?_():v()),m=e,e)),__vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58]),import.meta.url),se=(e,t=`viewMesh`)=>h().then(n=>n.create(e,t),()=>(v(),oe(d(`Cannot load 3d library`),`error`,4e3),!1)),g=null,_=()=>{g??=re(`${d(`Loading`)}…`)},v=()=>{g?.(),g=null},y=()=>h().then(e=>e.redraw()),b=()=>h().then(e=>e.update()),ce=()=>h().then(e=>e.stop()),le=e=>h().then(t=>t.setSunColor(e)),ue=e=>h().then(t=>t.setScale(e)),de=e=>h().then(t=>t.setResolutionScale(e)),fe=e=>h().then(t=>t.setLightness(e)),pe=(e,t,n)=>h().then(r=>r.setSun(e,t,n)),me=e=>h().then(t=>t.setRotation(e)),he=()=>h().then(e=>e.toggleLabels()),x=()=>h().then(e=>e.toggle3dSubdivision()),S=()=>h().then(e=>e.toggleErosion()),C=e=>h().then(t=>t.setErosionStrength(e)),w=e=>h().then(t=>t.setErosionRiverDepth(e)),T=e=>h().then(t=>t.setErosionDetail(e)),E=e=>h().then(t=>t.setErosionOctaves(e)),D=()=>h().then(e=>e.toggleSatellite()),O=()=>h().then(e=>e.toggleWireframe()),k=()=>h().then(e=>e.toggleSky()),A=e=>h().then(t=>t.setResolution(e)),j=(e,t)=>h().then(n=>n.setColors(e,t)),M=e=>h().then(t=>t.setTimeOfDay(e)),N=async()=>{let e=(await h()).screenshotUrl(),t=document.createElement(`a`);t.download=`${s()}.jpeg`,t.href=e,t.click(),l(ne(d(`Screenshot`)),!0,`success`,7e3)},P=async()=>ie(await(await h()).exportOBJ(),`${s()}.obj`,`text/plain;charset=UTF-8`),F=()=>ee(),I=e=>h().then(t=>t.isCached(e)),L=(e,t,n)=>h().then(r=>r.heightAt(e,t,n));function R(){f(`canvas3d`)&&(ce(),f(`canvas3d`)?.remove(),f(`options3d`)&&c.close(`options3d`),f(`preview3d`)&&c.close(`preview3d`))}function z(){p(`viewMode`).querySelectorAll(`.pressed`).forEach(e=>{e.classList.remove(`pressed`)}),p(`heightmap3DView`).classList.remove(`pressed`),p(`viewStandard`).classList.add(`pressed`),R()}async function B(e){z(),p(`viewStandard`).classList.remove(`pressed`),p(e).classList.add(`pressed`);let t=document.createElement(`canvas`);if(t.id=`canvas3d`,t.dataset.type=e,e===`heightmap3DView`?(t.width=parseFloat(f(`preview3d`)?.style.width??``)||options.map.graph.width/3,t.height=t.width/(options.map.graph.width/options.map.graph.height),t.style.display=`block`):(t.width=o.width,t.height=o.height,t.style.position=`absolute`,t.style.display=`none`),_(),!await se(t,e))return z();t.style.display=`block`,t.onmouseenter=()=>{let e=[d(`Drag to pan`),d(`Scroll to zoom`),d(`Right-click drag to rotate`),d(`O to toggle options`)].join(` • `);+t.dataset.hovered>2?l(``):l(e),t.dataset.hovered=String((t.dataset.hovered|0)+1)},e===`heightmap3DView`?(ge(),p(`preview3d`).appendChild(t),c.open(`preview3d`,{title:d(`3D Preview`),resizable:!0,position:{my:`left bottom`,at:`left+10 bottom-20`,of:`svg`},onResize:ve,onClose:_e})):document.body.insertBefore(t,p(`optionsContainer`)),V()}function ge(){f(`preview3d`)?.remove(),p(`dialogs`).insertAdjacentHTML(`beforeend`,`<div id="preview3d" class="dialog stable" style="padding: 0px"></div>`)}function _e(){c.destroy(`preview3d`),z()}function ve(){let e=f(`canvas3d`);if(!e)return;let t=p(`preview3d`);e.width=parseFloat(t.style.width),e.height=parseFloat(t.style.height)-2,y()}function V(){f(`options3d`)?c.close(`options3d`):(ye(),c.open(`options3d`,{title:d(`3D mode settings`),width:`fit-content`,position:{my:`right top`,at:`right-30 top+10`,of:`svg`},onClose:xe}),W())}function ye(){f(`options3d`)?.remove();let t=`<div id="options3d" class="dialog stable">
      <div id="options3dMesh" style="display: none">
        <div data-tip="${u(d(`Set map rotation speed`),d(`Set to 0 is you want to toggle off the rotation`))}">
          <div>${d(`Rotation`)}:</div>
          <input id="options3dMeshRotationRange" type="range" min="0" max="10" step=".1" />
          <input id="options3dMeshRotationNumber" type="number" min="0" max="10" step=".1" style="width: 4em" />
        </div>
        <div data-tip="${d(`Set height scale`)}">
          <div>${d(`Height scale`)}:</div>
          <input id="options3dScaleRange" type="range" min="0" max="100" />
          <input id="options3dScaleNumber" type="number" min="0" max="1000" style="width: 4em" />
        </div>
        <div data-tip="${d(`Set scene lightness`)}">
          <div>${d(`Lightness`)}:</div>
          <input id="options3dLightnessRange" type="range" min="0" max="100" />
          <input id="options3dLightnessNumber" type="number" min="0" max="500" style="width: 4em" />
        </div>
        <div data-tip="${d(`Set mesh texture resolution`)}">
          <div>${d(`Texture resolution`)}:</div>
          <select id="options3dMeshSkinResolution" style="width: 10em">
            <option value="512">512x512px</option>
            <option value="1024">1024x1024px</option>
            <option value="2048">2048x2048px</option>
            <option value="4096" selected>4096x4096px</option>
            <option value="8192">8192x8192px</option>
          </select>
        </div>
        <div data-tip="${d(`Quick preset lighting for different times of day`)}" style="margin-top: 0.4em">
          <label>${d(`Time of day`)}:</label>
          <select id="options3dTimeOfDay" style="width: 10em; margin-bottom: 0.3em">
            <option value="custom">${d(`Custom`)}</option>
            <option value="dawn">${d(`Dawn`)}</option>
            <option value="noon" selected>${d(`Noon`)}</option>
            <option value="evening">${d(`Evening`)}</option>
            <option value="night">${d(`Night`)}</option>
          </select>
        </div>
        <div data-tip="${d(`Set sun position (x, y) and color`)}" style="margin-top: 0.4em">
          <label>${d(`Sun position and color`)}:</label>
          <div style="display: flex; gap: 0.2em">
            <input id="options3dSunX" type="number" min="-2500" max="2500" step="100" style="width: 4.7em" />
            <input id="options3dSunY" type="number" min="0" max="5000" step="100" style="width: 4.7em" />
            <input id="options3dSunColor" type="color" style="padding: 0; height: 1.5em; border: none" />
          </div>
        </div>
        <div data-tip="${d(`Toggle 3d labels`)}" style="margin: 0.6em 0 0.3em -0.2em">
          ${a(`options3dMeshLabels3d`,`<i>${d(`Show labels as sprites`)}</i>`)}
        </div>
        <div data-tip="${d(`Toggle sky mode`)}" style="margin: 0.6em 0 0.3em -0.2em">
          ${a(`options3dMeshSkyMode`,`<i>${d(`Show sky and extend water`)}</i>`)}
        </div>
        <div
          data-tip="${d(`Increases the polygon count to smooth the sharp points. Please note that it can take some time to calculate`)}"
          style="margin: 0.6em 0 0.3em -0.2em"
        >
          ${a(`options3dSubdivide`,`<i>${d(`Smooth geometry`)} <small style="color: darkred">[${d(`slow`)}]</small></i>`)}
        </div>

        <div
          data-tip="${d(`Texture the terrain as a satellite image. Replaces the standard map texture`)}"
          style="margin: 0.6em 0 0.3em -0.2em"
        >
          ${a(`options3dSatellite`,`<i>${d(`Satellite texture`)}</i>`)}
        </div>

        <div
          data-tip="${d(`Bake procedural erosion detail into the 3D terrain. Visual only, the map data is not changed`)}"
          style="margin: 0.6em 0 0.3em -0.2em"
        >
          ${a(`options3dErosion`,`<i>${d(`Erode terrain`)}</i>`)}
        </div>

        <div id="options3dErosionSection" style="display: none">
          <div data-tip="${d(`Set eroded mesh detail level (vertices on the long side)`)}">
            <div>${d(`Mesh detail`)}:</div>
            <select id="options3dErosionDetail" style="width: 10em">
              <option value="256">256</option>
              <option value="512">512</option>
              <option value="1024" selected>1024</option>
              <option value="2048">2048 [${d(`slow`)}]</option>
            </select>
          </div>

          <div data-tip="${d(`Set the strength of erosion gullies and ridges`)}">
            <div>${d(`Gully strength`)}:</div>
            <input id="options3dErosionStrengthRange" type="range" min="0" max="100" />
            <input id="options3dErosionStrengthNumber" type="number" min="0" max="100" style="width: 4em" />
          </div>

          <div data-tip="${d(`Set how deep the valleys are carved along the rivers`)}">
            <div>${d(`River valleys`)}:</div>
            <input id="options3dErosionRiverDepthRange" type="range" min="0" max="100" />
            <input id="options3dErosionRiverDepthNumber" type="number" min="0" max="100" style="width: 4em" />
          </div>

          <div data-tip="${d(`Set the number of erosion detail layers. More octaves add finer gullies`)}">
            <div>${d(`Detail octaves`)}:</div>
            <select id="options3dErosionOctaves" style="width: 6em">
              <option value="1">1</option>
              <option value="2" selected>2</option>
              <option value="3">3</option>
              <option value="4">4</option>
            </select>
          </div>
        </div>

        <div data-tip="${d(`Toggle wireframe mode`)}" style="margin: 0.6em 0 0.3em -0.2em">
          ${a(`options3dMeshWireframeMode`,`<i>${d(`Show wireframe`)}</i>`)}
        </div>
        <div data-tip="${d(`Set sky and water color`)}" id="options3dColorSection" style="display: none">
          <span>${d(`Sky`)}:</span
          ><input
            id="options3dMeshSky"
            type="color"
            style="width: 4.4em; height: 1em; border: 0; padding: 0; margin: 0 0.2em"
          />
          <span>${d(`Water`)}:</span
          ><input
            id="options3dMeshWater"
            type="color"
            style="width: 4.4em; height: 1em; border: 0; padding: 0; margin: 0 0.2em"
          />
        </div>
      </div>
      <div id="options3dGlobe" style="display: none">
        <div data-tip="${u(d(`Set globe rotation speed`),d(`Set to 0 is you want to toggle off the rotation`))}">
          <div>${d(`Rotation`)}:</div>
          <input id="options3dGlobeRotationRange" type="range" min="0" max="10" step=".1" />
          <input id="options3dGlobeRotationNumber" type="number" min="0" max="10" step=".1" style="width: 4em" />
        </div>
        <div data-tip="${d(`Set globe texture resolution`)}">
          <div>${d(`Texture resolution`)}:</div>
          <select id="options3dGlobeResolution" style="width: 5em">
            <option value="0.5">0.5x</option>
            <option value="1">1x</option>
            <option value="2">2x</option>
            <option value="4">4x</option>
            <option value="8">8x</option>
          </select>
        </div>
        <div
          data-tip="${d(`Equirectangular projection is used: distortion is maximum on poles. Use map with aspect ratio 2:1 for best result`)}"
          style="font-style: italic; margin: 0.2em 0"
        >
          ${d(`Equirectangular projection is used`)}
        </div>
      </div>
      <div id="options3dBottom" style="margin-top: 0.2em">
        <button id="options3dUpdate" data-tip="${d(`Update the scene`)}" class="icon-cw"></button>
        <button
          id="options3dConfigureWorld"
          data-tip="${d(`Configure world and map size and climate settings`)}"
          class="icon-globe"
        ></button>
        <button id="options3dSave" data-tip="${d(`Save screenshot of the 3d scene`)}" class="icon-button-screenshot"></button>
        <button id="options3dOBJSave" data-tip="${d(`Save OBJ file of the 3d scene`)}" class="icon-download"></button>
        <button id="options3dReset" data-tip="${d(`Reset to default`)}" class="icon-ccw"></button>
      </div>
    </div>`;p(`dialogs`).insertAdjacentHTML(`beforeend`,t),p(`options3dUpdate`).addEventListener(`click`,()=>void b()),p(`options3dConfigureWorld`).addEventListener(`click`,()=>e.WorldConfigurator.open()),p(`options3dSave`).addEventListener(`click`,()=>void N()),p(`options3dOBJSave`).addEventListener(`click`,()=>void P()),p(`options3dReset`).addEventListener(`click`,be),p(`options3dScaleRange`).addEventListener(`input`,K),p(`options3dScaleNumber`).addEventListener(`change`,K),p(`options3dLightnessRange`).addEventListener(`input`,q),p(`options3dLightnessNumber`).addEventListener(`change`,q),p(`options3dSunX`).addEventListener(`change`,J),p(`options3dSunY`).addEventListener(`change`,J),p(`options3dMeshSkinResolution`).addEventListener(`change`,we),p(`options3dMeshRotationRange`).addEventListener(`input`,Y),p(`options3dMeshRotationNumber`).addEventListener(`change`,Y),p(`options3dGlobeRotationRange`).addEventListener(`input`,Y),p(`options3dGlobeRotationNumber`).addEventListener(`change`,Y),p(`options3dMeshLabels3d`).addEventListener(`change`,()=>void he()),p(`options3dMeshSkyMode`).addEventListener(`change`,ke),p(`options3dMeshSky`).addEventListener(`input`,$),p(`options3dMeshWater`).addEventListener(`input`,$),p(`options3dGlobeResolution`).addEventListener(`change`,Ae),p(`options3dMeshWireframeMode`).addEventListener(`change`,()=>void O()),p(`options3dSunColor`).addEventListener(`input`,Te),p(`options3dSubdivide`).addEventListener(`change`,()=>void x()),p(`options3dTimeOfDay`).addEventListener(`change`,Ce),p(`options3dErosion`).addEventListener(`change`,Ee),p(`options3dErosionDetail`).addEventListener(`change`,De),p(`options3dErosionStrengthRange`).addEventListener(`change`,X),p(`options3dErosionStrengthNumber`).addEventListener(`change`,X),p(`options3dErosionRiverDepthRange`).addEventListener(`change`,Z),p(`options3dErosionRiverDepthNumber`).addEventListener(`change`,Z),p(`options3dErosionOctaves`).addEventListener(`change`,Oe),p(`options3dSatellite`).addEventListener(`change`,Q)}function be(e){c.confirm({event:e,confirm:d(`Reset`),onConfirm:()=>{let e=f(`canvas3d`)?.dataset.type??`viewMesh`;i.set(e=>e.app.threeD=structuredClone(n)),B(e)}})}function xe(){c.destroy(`options3d`)}function H(e,t){p(e).value=String(t)}function U(e,t){p(e).checked=t}function W(){let e=options.app.threeD,n=f(`canvas3d`)?.dataset.type===`viewGlobe`;p(`options3dMesh`).style.display=n?`none`:`block`,p(`options3dGlobe`).style.display=n?`block`:`none`,p(`options3dOBJSave`).style.display=n?`none`:`inline-block`,H(`options3dScaleRange`,e.scale),H(`options3dScaleNumber`,e.scale),H(`options3dLightnessRange`,e.lightness*100),H(`options3dLightnessNumber`,e.lightness*100),H(`options3dSunX`,e.sun.x),H(`options3dSunY`,e.sun.y),H(`options3dMeshRotationRange`,e.rotateMesh),H(`options3dMeshRotationNumber`,e.rotateMesh),H(`options3dMeshSkinResolution`,e.resolutionScale),H(`options3dGlobeRotationRange`,e.rotateGlobe),H(`options3dGlobeRotationNumber`,e.rotateGlobe),U(`options3dMeshLabels3d`,!!e.labels3d),U(`options3dMeshSkyMode`,!!e.extendedWater),p(`options3dColorSection`).style.display=e.extendedWater?`block`:`none`,H(`options3dMeshSky`,e.skyColor),H(`options3dMeshWater`,e.waterColor),H(`options3dGlobeResolution`,t(e.resolutionScale)),H(`options3dSunColor`,e.sunColor),U(`options3dSubdivide`,!!e.subdivide),p(`options3dSubdivide`).disabled=!!e.erosion,U(`options3dErosion`,!!e.erosion),p(`options3dErosionSection`).style.display=e.erosion?`block`:`none`,H(`options3dErosionDetail`,e.erosionDetail),H(`options3dErosionStrengthRange`,e.erosionStrength),H(`options3dErosionStrengthNumber`,e.erosionStrength),H(`options3dErosionRiverDepthRange`,e.erosionRiverDepth),H(`options3dErosionRiverDepthNumber`,e.erosionRiverDepth),H(`options3dErosionOctaves`,e.erosionOctaves),U(`options3dSatellite`,!!e.satellite),U(`options3dMeshWireframeMode`,!!e.wireframe),Se()}function Se(){let e=p(`options3dTimeOfDay`),t=options.app.threeD,n=`custom`;for(let[e,i]of Object.entries(r))if(i.sun.x===t.sun.x&&i.sun.y===t.sun.y&&i.sun.z===t.sun.z&&i.sunColor===t.sunColor&&Math.abs(i.lightness-t.lightness)<.05){n=e;break}e.value=n}function G(){let e=p(`options3dTimeOfDay`);e.value!==`custom`&&(e.value=`custom`)}function Ce(){this.value!==`custom`&&(M(this.value),W())}function K(){H(`options3dScaleRange`,this.value),H(`options3dScaleNumber`,this.value),ue(+this.value)}function we(){H(`options3dMeshSkinResolution`,this.value),de(+this.value)}function q(){H(`options3dLightnessRange`,this.value),H(`options3dLightnessNumber`,this.value),fe(this.value/100),G()}function Te(){le(p(`options3dSunColor`).value),G()}function J(){pe(+p(`options3dSunX`).value,+p(`options3dSunY`).value),G()}function Y(){let e=this.nextElementSibling||this.previousElementSibling;e&&(e.value=this.value),me(+this.value)}function Ee(){let e=!options.app.threeD.erosion;p(`options3dErosionSection`).style.display=e?`block`:`none`,p(`options3dSubdivide`).disabled=e,e&&l(d(`Baking eroded terrain...`),!1,`warn`,4e3),S()}function De(){T(+this.value)}function X(){H(`options3dErosionStrengthRange`,this.value),H(`options3dErosionStrengthNumber`,this.value),C(+this.value)}function Z(){H(`options3dErosionRiverDepthRange`,this.value),H(`options3dErosionRiverDepthNumber`,this.value),w(+this.value)}function Q(){options.app.threeD.satellite||l(d(`Baking satellite texture...`),!1,`warn`,4e3),D()}function Oe(){E(+this.value)}function ke(){let e=options.app.threeD.extendedWater;p(`options3dColorSection`).style.display=e?`none`:`block`,k()}function $(){j(p(`options3dMeshSky`).value,p(`options3dMeshWater`).value)}function Ae(){A(+this.value)}var je={open:B,enterStandard:z,toggleOptions:V,redraw:y,update:b,isOn:F,isCached:I,heightAt:L};export{je as View3d};