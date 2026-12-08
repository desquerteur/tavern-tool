import{ii as e,n as t,ri as n}from"./options-model-Ddyd2UFR.js";import{n as r}from"./map-history-CwZjv2Um.js";import{t as i}from"./map-restoration-B8PMH-Hm.js";import{D as a,H as o,P as s,n as c}from"./app-CdBUpbdM.js";import{t as l}from"./layers-Bb0MXkkc.js";import{t as u}from"./services-Djm1_M2e.js";import{t as d}from"./dialog-CpcABgC1.js";import{i as f,r as p,t as m}from"./canvas-CwMLdMwu.js";import{c as h}from"./zoom-DkacNm9C.js";import{s as g}from"./tooltips-D6NWWMXO.js";import{D as _,n as v,r as y,w as b}from"./index-DQlhR4J-.js";import{n as x}from"./logger-mqc6L8RD.js";import{a as S,i as C}from"./node-utils-DZOQ1SIg.js";var w=!1,T=0,E=0;function D(){O(),k(),P(),d.open(`transformTool`,{title:y(`Transform Map`),position:{my:`center`,at:`center`,of:`svg`},onClose:A,buttons:[{label:y(`Transform`),onClick:()=>{V(),d.close(`transformTool`)}},{label:y(`Cancel`),onClick:()=>{d.close(`transformTool`)}}]})}function O(){d.destroy(`transformTool`);let t=String(options.generation.graph.density),r=n[+t],{width:i,height:a}=options.map.graph,s=`<div id="transformTool" class="dialog">
    <div style="padding-top: 0.5em; width: 40em; font-weight: bold">
      ${y(`This operation is destructive and irreversible. It will create a completely new map based on the current one. Don't forget to save the .map file to your machine first!`)}
    </div>
    <div
      id="transformToolBody"
      style="
        padding: 0.5em 0;
        width: 100%;
        display: grid;
        grid-template-columns: 1fr 1fr;
        grid-template-rows: repeat(6, 1fr);
        align-items: center;
      "
    >
      <div>${y(`Points number`)}</div>
      <div>
        <input id="transformPointsInput" type="range" min="1" max="13" value="${t}" />
        <output id="transformPointsFormatted" style="color: ${e(r)}">${r/1e3}K</output>
      </div>
      <div>${y(`Map size`)}</div>
      <div>
        <label>W: <input id="transformWidth" type="number" min="240" style="width: 5em" value="${i}" /></label>
        <label>H: <input id="transformHeight" type="number" min="135" style="width: 5em" value="${a}" /></label>
      </div>
      <div>${y(`Shift`)}</div>
      <div>
        <label>X: <input id="transformShiftX" type="number" size="4" value="0" /></label>
        <label>Y: <input id="transformShiftY" type="number" size="4" value="0" /></label>
      </div>
      <div>${y(`Rotate`)}</div>
      <div>
        <input id="transformAngleInput" type="range" min="0" max="359" value="0" />
        <output id="transformAngleOutput">0</output>°
      </div>
      <div>${y(`Scale`)}</div>
      <div>
        <input id="transformScaleInput" type="range" min="-25" max="25" value="0" />
        <output id="transformScaleResult">1</output>x
      </div>
      <div>${y(`Mirror`)}</div>
      <div style="display: flex; gap: 0.5em">
        ${o(`transformMirrorH`,y(`horizontally`))}
        ${o(`transformMirrorV`,y(`vertically`))}
      </div>
    </div>
    <div id="transformPreview" style="position: relative; overflow: hidden; outline: 1px solid #666">
      <canvas id="transformPreviewCanvas" style="position: absolute; transform-origin: center"></canvas>
    </div>
  </div>`;C(`dialogs`).insertAdjacentHTML(`beforeend`,s)}function k(){C(`transformToolBody`).addEventListener(`input`,I),C(`transformPointsInput`).oninput=F;let e=C(`transformPreview`);e.addEventListener(`mousedown`,L),e.addEventListener(`mouseup`,R),e.addEventListener(`mousemove`,z),e.addEventListener(`wheel`,B)}function A(){w=!1,d.destroy(`transformTool`)}function j(){let e=e=>{let t=C(e);return Math.max(Math.round(+t.value||0),+t.min)};return[e(`transformWidth`),e(`transformHeight`)]}function M(){let[e,t]=j();return Math.min(400,window.innerWidth*.5)/Math.max(e,t)}function N(){let[e,t]=j(),n=M(),r=C(`transformPreview`).style;r.width=`${e*n}px`,r.height=`${t*n}px`;let i=C(`transformPreviewCanvas`).style;i.width=`${options.map.graph.width*n}px`,i.height=`${options.map.graph.height*n}px`,i.left=`${(e-options.map.graph.width)*n/2}px`,i.top=`${(t-options.map.graph.height)*n/2}px`}async function P(){N();let e=Math.min(400,window.innerWidth*.5),t=options.map.graph.height*e/options.map.graph.width,n=await u.ExportMap.getMapURL(`png`,{noWater:!0,fullMap:!0,noLabels:!0,noScaleBar:!0,noVignette:!0,noIce:!0}),r=new Image;r.src=n,r.onload=()=>{let n=S(`transformPreviewCanvas`);n&&(n.width=e*4,n.height=t*4,n.getContext(`2d`)?.drawImage(r,0,0,e*4,t*4))}}function F(t){let r=n[+t.target.value],i=C(`transformPointsFormatted`);i.value=`${r/1e3}K`,i.style.color=e(r)}function I(){N();let e=M(),t=C(`transformAngleInput`).value;C(`transformAngleOutput`).value=t;let n=t/180*Math.PI,r=+C(`transformShiftX`).value,i=+C(`transformShiftY`).value,a=C(`transformMirrorH`).checked,o=C(`transformMirrorV`).checked,s=_(1.0965**C(`transformScaleInput`).value,2);C(`transformScaleResult`).value=String(s),C(`transformPreviewCanvas`).style.transform=`
    translate(${r*e}px, ${i*e}px)
    scale(${a?-s:s}, ${o?-s:s})
    rotate(${n}rad)
  `}function L(e){let t=M();w=!0;let n=+C(`transformShiftX`).value,r=+C(`transformShiftY`).value;T=n-e.clientX/t,E=r-e.clientY/t}function R(){w=!1}function z(e){if(!w)return;e.preventDefault();let t=M();C(`transformShiftX`).value=String(Math.round(T+e.clientX/t)),C(`transformShiftY`).value=String(Math.round(E+e.clientY/t)),I()}function B(e){let t=C(`transformScaleInput`);t.value=String(t.valueAsNumber-Math.sign(e.deltaY)),I()}function V(){x.group(`transformMap`);try{i.transaction(()=>{let e=C(`transformPointsInput`).value;e!==String(options.generation.graph.density)&&a.changeCellsDensity(+e);let[n,r]=j(),[i,o]=U(n,r);H(n,r),s(),c.process({projection:i,inverse:o,scale:1,width:n,height:r}),t.save(),m(),p(),h(0)})}catch(e){x.error(e),f();let t=y(`Failed to transform the map: {{error}}`,{error:e.message});g(v(t,y(`The map is unchanged`)),!1,`error`,6e3),x.groupEnd();return}l.drawAll(),r(),x.groupEnd()}function H(e,t){let{geography:n,graph:r}=options.map;if(e===r.width&&t===r.height)return;let{latT:i,latN:a,lonT:o,lonE:s}=n.coordinates,c=a-i/2,l=s-o/2;n.mapSize=_(Math.min(n.mapSize*t/r.height,100),2);let u=n.mapSize/100*180,d=Math.min(e/t*u,360),f=(e,t)=>e>0?_(b(t/e*100,0,100),2):50;n.latitude=f(180-u,90-c-u/2),n.longitude=f(360-d,180-l-d/2)}function U(e,t){let n=options.map.graph.width/2,r=options.map.graph.height/2,i=e/2,a=t/2,o=+C(`transformShiftX`).value,s=+C(`transformShiftY`).value,c=C(`transformAngleInput`).value/180*Math.PI,l=Math.cos(c),u=Math.sin(c),d=+C(`transformScaleResult`).value,f=C(`transformMirrorH`).checked,p=C(`transformMirrorV`).checked;function m(e,t){return e-=n,t-=r,d!==1&&(e*=d,t*=d),c&&([e,t]=[e*l-t*u,e*u+t*l]),f&&(e=-e),p&&(t=-t),[e+i+o,t+a+s]}function h(e,t){return e-=i+o,t-=a+s,p&&(t=-t),f&&(e=-e),c!==0&&([e,t]=[e*l+t*u,-e*u+t*l]),d!==1&&(e/=d,t/=d),[e+n,t+r]}return[m,h]}var W={open:D};export{W as TransformTool};