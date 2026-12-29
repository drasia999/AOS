import * as T from './vendor/three/build/three.module.js';
import {GLTFLoader} from './vendor/three/examples/jsm/loaders/GLTFLoader.js';
import {buildCoastalScene,buildCoastalSceneSteps,chooseCoastalView} from './jv_sailing_landscape.js?v=mingcoast102a';
import {visualDem} from './jv_visual_dem.js?v=relief099a';
const demEnabled=!new URLSearchParams(location.search).has('coastLegacyRelief');let demRefreshPending=null;
import {loadCoastalBiome,peekCoastalBiome} from './jv_coastal_biome.js?v=relief099a';
import {polarLayer} from './jv_polar_3d.js?v=2';
import {LANDMARKS} from './jv_sailing_landmarks.js?v=3';
import {MeshoptDecoder} from './vendor/three/examples/jsm/libs/meshopt_decoder.module.js';
import {createSailingHUD,swellTarget,visualWave} from './jv_sailing_nav_hud.js?v=1';
import {sailRequest,sailFile,sailRendered,sailStatus,sailCaption,stableSailBounds,attachSailMotion} from './jv_ship_sailrig.js?v=legend-data1';
import {oarRig} from './jv_sailing_oars.js?v=yeoldu18';
import {createSailingTraffic} from './jv_sailing_traffic.js?v=1';
import {createLegendFx,legendSpec} from './jv_sailing_legend_fx.js?v=1';
let sailingOars=null,traffic=null,legendFx=null;
const lab={frame:0,position:null,motion:0,wake:0,landCells:0,waterCells:0,coastInvalid:0,active:false,model:null};
// One navigation scene, with a replaceable visual layer below the existing HUD.
const shell=document.createElement('section');shell.id='sailing-depth-lab';shell.style.cssText='display:none;position:fixed;inset:0;z-index:1;background:#312b22;color:#fff;font:14px system-ui;touch-action:none';
const labels=document.createElement('div');labels.id='sail-depth-ports';labels.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:3';
const host=document.createElement('div');host.style.cssText='position:absolute;inset:0;touch-action:none';shell.append(host,labels);document.getElementById('c').after(shell);
const tools=document.createElement('div');tools.id='sail-depth-tools';tools.style.cssText='display:none;position:fixed;top:calc(max(5px,env(safe-area-inset-top)) + 118px);left:max(8px,env(safe-area-inset-left));z-index:12;gap:4px;align-items:center;flex-wrap:wrap;max-width:calc(100vw - 16px);pointer-events:auto;color:#fff;font:12px system-ui';
tools.innerHTML='<select aria-label="보는 함선" id="sail-depth-ship" style="max-width:130px;min-height:36px;background:#f7edd4;color:#382817;border:1px solid #a98d5f;border-radius:6px"></select><button class="btn sm" type="button" data-cam="out" aria-label="축소">−</button><button class="btn sm" type="button" data-cam="in" aria-label="확대">+</button><button class="btn sm" type="button" data-cam="reset">시점 복원</button><small id="sail-depth-caption" style="width:100%;text-shadow:0 1px 3px #000">드래그 회전 · 두 손가락 확대</small>';document.body.append(tools);
const layerCss=document.createElement('style');layerCss.textContent='body.jv-sail3d-active #jv-sea-atmosphere{display:none!important}body.jv-sail3d-active #hudTL{flex-wrap:wrap!important;max-width:calc(100vw - 14px)!important;flex-basis:auto!important}body.jv-sail3d-active #sail-depth-tools .btn{margin:0;min-width:36px;min-height:36px;padding:0 7px;font:700 12px system-ui;background:#f7edd4;color:#382817;border:1px solid #a98d5f;border-radius:6px}body.jv-sail3d-active #jv-notice-fly{top:var(--jv-sail-tools-bottom,200px)}body.jv-sail3d-active #ver{display:none}body.jv-sail3d-active #seaZoomTools{display:none!important}#sail-depth-tools button[hidden]{display:none!important}';document.head.append(layerCss);
function layoutTools(){if(!lab.active)return;navHUD.layout();const h=document.getElementById('hud').getBoundingClientRect();tools.style.top=Math.max(8,Math.ceil(h.bottom)+6)+'px';document.body.style.setProperty('--jv-sail-tools-bottom',Math.ceil(tools.getBoundingClientRect().bottom)+5+'px')}new ResizeObserver(layoutTools).observe(document.getElementById('hud'));
const select=tools.querySelector('select'),toggle=document.getElementById('bSailDepth');
const legendButton=document.createElement('button');legendButton.type='button';legendButton.className='btn sm';legendButton.hidden=true;legendButton.title='입체 항해 연출만 · 전투나 능력치 변화 없음';tools.insertBefore(legendButton,tools.querySelector('small'));
function legendUi(){const ready=!!(lab.active&&legendFx&&!loading&&state()&&desiredSail(state()).key===lastModelKey);const spec=ready?legendSpec(lastModel):null;legendButton.hidden=!spec;legendButton.disabled=!!legendFx?.status().active;if(spec&&legendButton.textContent!==spec.label)legendButton.textContent=spec.label;}
legendButton.onclick=()=>{if(lab.active&&legendFx&&!loading&&state()&&desiredSail(state()).key===lastModelKey&&legendFx.trigger(performance.now()))legendUi();};
const navHUD=createSailingHUD({waterAt:(lo,la)=>(coastView?.proof?.water||window.JVPLANET?.water)?.(lo,la),revealed:(lo,la)=>!!state()?.adminChartAll||(typeof worldFogAt==='function'&&worldFogAt(lo,la)),ports:s=>(window.JV?.PORTS||[]).filter(q=>q.kind!=='find'&&window.JV?.knownP?.(q)&&window.JV?.fogVisiblePort?.(q))});
let coastMarkers=[],lastLabelUpdate=0,zoomLock=0,coastView=null,manualOrbit=false,cameraChoice=null,lastAutoView=0,azTarget=null,elevTarget=null,coastTextures=null,texturePromise=null;
let coastJob=null;let warmCoast=null,warmClosedAt=-Infinity,warmTimer=null,warmReleaseEpoch=0,warmCamera=null;let lastVectorCheck=-Infinity,lastVectorPrefetch=-Infinity,lastVectorMode=null,lastVectorLocation=null,vectorNavKey=null;let navTransition=null;let polar=null;let renderer,world,camera,water,boat=new T.Group(),terrain=new T.Group(),manifest,raf,prev,origin,modelFit,loading=false,lastTime=0,lastModel,coastBuiltAt,lastMoved=0,owner=null,opening=false,epoch=0,desired=false,blocked=false,selected=0,fleetSig='',visualHeading=null,az=0,elev=.32,radius=27,fitHeight=2.55,offsetX=0,offsetZ=0;
const scale=66,lonDelta=(a,b)=>((a-b+540)%360+360)%360-180;
let focusId=null,focusFitPending=false;const landmarkSelect=document.createElement('select');landmarkSelect.id='sail-depth-landmark';landmarkSelect.setAttribute('aria-label','명소 관찰');landmarkSelect.style.cssText='display:none;max-width:150px;min-height:36px;background:#f7edd4;color:#382817;border:1px solid #a98d5f;border-radius:6px';tools.insertBefore(landmarkSelect,tools.querySelector('small'));landmarkSelect.onchange=()=>{focusId=landmarkSelect.value||null;if(focusId){manualOrbit=true;azTarget=elevTarget=null;elev=.52;if(focusId==='gwanghwamun')az=0;else if(focusId==='dolmen')az=Math.PI/2;const site=(coastView?.landmarkSites||[]).find(x=>x.id===focusId);if(Number.isFinite(site?.inspectAz))az=site.inspectAz;if(Number.isFinite(site?.inspectElev))elev=site.inspectElev;const holder=landmarkLayer.children.find(x=>x.userData.id===focusId);focusFitPending=!holder?.userData.dims;if(site)radius=fitLandmarkRadius(site,holder?.userData.dims);else radius=24;}else resetCamera();};const landmarkLayer=new T.Group(),landmarkCache=new Map(),landmarkErrors=new Map();let landmarkGen=0,lastLandmarkFrame=0;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
try{desired=localStorage.getItem('jv-sailing-view')==='3d'}catch(_){}
function state(){return window.JV?.S}
function shipId(s){return s.fleet?.[selected]?.id||s.fleet?.[0]?.id||s.ship}
let lastModelKey=null,modelJob=null,sailMotion=null;
function desiredSail(s){return sailRequest(s,selected,shipId(s));}
function permitted(){const j=window.JV,s=state();return !!(j&&s&&j.scene==='sea'&&s.inPort==null&&!j.evWait?.()&&!window.JVNAV?.B&&!document.querySelector('.scr.on,#story.on,dialog[open]:not(#mobileSeaDialog.sea-speed-dialog),.encw,.shipv,.smenu,.svw,.voy-ask,.chart-port-pick,.goask,.quest-contact,.jv-hamlet,.admportmap,.game-update-ask,.awask')&&!document.hidden)}
function headingView(){const h=(visualHeading??((Number(state()?.head)||0)*Math.PI/180)),fx=Math.sin(h),fz=-Math.cos(h);return Math.atan2(-fx*19+fz*16,-fz*19-fx*16)}
function autoView(force=false){const s=state();if(!s||!origin||!coastView||manualOrbit)return;
 const now=performance.now();if(!force&&now-lastAutoView<1250)return;
 const [x,z]=xy(s.lon,s.lat),geo=(dx,dz)=>[origin[0]+(x+dx)/(scale*Math.max(.15,Math.cos(origin[1]*Math.PI/180))),origin[1]-(z+dz)/scale],waterAt=(dx,dz)=>(coastView?.proof?.water||JVPLANET.water)(...geo(dx,dz))===true,heightAt=(dx,dz)=>coastView.visualHeight(...geo(dx,dz));
 const near=coastMarkers.map(m=>({m,d:Math.hypot(m.x-x,m.z-z)})).filter(q=>q.d<65).sort((a,b)=>a.d-b.d)[0],away=near?Math.atan2(x-near.m.x,z-near.m.z):null;
 const choice=chooseCoastalView({preferred:force?headingView():az,elev,radius,fitHeight,waterAt,heightAt,portAway:away});lastAutoView=now;
 // Confirm actual rendered ground line of sight once, not on every frame.
 const ground=coastView.group.children[0],test=q=>{const r=radius*Math.cos(q.elev),eye=new T.Vector3(x+r*Math.sin(q.az),fitHeight+radius*Math.sin(q.elev),z+r*Math.cos(q.az)),target=new T.Vector3(x,fitHeight,z),ray=new T.Raycaster(eye,target.clone().sub(eye).normalize(),0,eye.distanceTo(target)-.5);terrain.updateMatrixWorld(true);return ray.intersectObject(ground,false).length>0};
 if(!force&&!choice.current.blocked&&!test(choice.current)){cameraChoice={...choice.current,rayBlocked:false,near:near?.m.port.ko||null};return;}let picked={...choice,rayBlocked:test(choice)};
 if(picked.rayBlocked){for(const add of [.14,.28,.42]){const q={...picked,elev:Math.min(1.35,picked.elev+add)};if(!test(q)){picked={...q,rayBlocked:false};break}}}
 cameraChoice={...picked,near:near?.m.port.ko||null};if(force){az=picked.az;elev=picked.elev;azTarget=elevTarget=null;}else{azTarget=picked.az;elevTarget=picked.elev;}
}
function resetCamera(){focusId=null;focusFitPending=false;landmarkSelect.value='';manualOrbit=false;az=headingView();elev=.36;radius=innerWidth<600?31:27;azTarget=elevTarget=null;autoView(true);}

function refreshFleet(s){const arr=s.fleet?.length?s.fleet:[{id:s.ship}],sig=arr.map(x=>x.id).join('|');if(sig===fleetSig)return;fleetSig=sig;selected=clamp(selected,0,arr.length-1);select.replaceChildren(...arr.map((f,i)=>{const o=document.createElement('option');o.value=i;o.textContent=(i+1)+'. '+(window.JV.SHIP?.[f.id]?.ko||f.id);return o}));select.value=selected;}
function modeUi(){lab.opening=opening;if(toggle){toggle.textContent=lab.active?'해도':opening?'입체 준비 · 취소':'입체 항해';toggle.setAttribute('aria-pressed',String(lab.active));toggle.setAttribute('aria-busy',String(opening));toggle.disabled=false;}tools.style.display=lab.active?'flex':'none';document.body.classList.toggle('jv-sail3d-active',lab.active);navHUD.setActive(lab.active);legendUi();layoutTools();}
function pref(value){desired=value;try{localStorage.setItem('jv-sailing-view',value?'3d':'map')}catch(_){}}
function close(keep=false){legendFx?.cancel();if(opening&&!keep&&!blocked)lab.error='cancelled';if(lab.active){warmCamera={owner,az,elev,radius,manual:manualOrbit,focus:!!focusId};warmClosedAt=performance.now();}traffic?.clear();if(traffic)lab.traffic=traffic.status();if(sailingOars){sailingOars.update(10,false);lab.oars=sailingOars.state;}cancelCoastJob();clearNavTransition();focusId=null;focusFitPending=false;landmarkSelect.value='';epoch++;opening=false;owner=null;lab.active=false;shell.style.display='none';cancelAnimationFrame(raf);prev=null;visualHeading=null;lab.motion=0;lab.wake=0;points.clear();if(!keep)pref(false);modeUi();scheduleWarmRelease();}
function fail(reason){lab.error=String(reason);blocked=true;close(false);window.JV?.toast?.('입체 항해를 사용할 수 없어 기존 해도로 돌아왔어요.',3500)}
function menuSync(){if(lab.active&&!permitted())close(true);if(desired&&!blocked&&!lab.active&&!opening&&permitted())void open();}
setInterval(menuSync,350);document.addEventListener('visibilitychange',menuSync);document.addEventListener('keydown',e=>{if(lab.active&&e.key==='Escape'&&!document.querySelector('dialog[open],.scr.on')){e.preventDefault();close()}});
select.onchange=()=>{selected=Number(select.value)||0;legendFx?.cancel();legendUi();const s=state();if(s)void model(shipId(s));};
function zoom(mult){focusFitPending=false;const next=radius*mult;if(mult>1&&next>102&&performance.now()>zoomLock){zoomLock=performance.now()+950;close(false);window.JVSAILChartReturn?.();return;}radius=clamp(next,focusId?Math.max(2.2,((coastView?.landmarkSites||[]).find(x=>x.id===focusId)?.size||3)*.44):9,102);if(!manualOrbit&&lab.active){autoView(false)}}
tools.addEventListener('click',e=>{const key=e.target.closest('[data-cam]')?.dataset.cam;if(key==='in')zoom(.81);if(key==='out')zoom(1.24);if(key==='reset')resetCamera()});
const points=new Map();
host.addEventListener('pointerdown',e=>{if(!lab.active)return;host.setPointerCapture(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY]);});
host.addEventListener('pointermove',e=>{const prev=points.get(e.pointerId);if(!prev)return;const dx=e.clientX-prev[0],dy=e.clientY-prev[1];if(points.size===2){const other=[...points].find(([id])=>id!==e.pointerId)[1];const old=Math.hypot(prev[0]-other[0],prev[1]-other[1]),next=Math.hypot(e.clientX-other[0],e.clientY-other[1]);if(next>5&&old>5)zoom(old/next)}else if(points.size===1){if(Math.abs(dx)+Math.abs(dy)>1){manualOrbit=true;azTarget=elevTarget=null;}az-=dx*.008;elev=clamp(elev+dy*.006,.10,1.38)}if(lab.active)points.set(e.pointerId,[e.clientX,e.clientY]);});
for(const event of ['pointerup','pointercancel','lostpointercapture'])host.addEventListener(event,e=>points.delete(e.pointerId));
host.addEventListener('wheel',e=>{if(!lab.active)return;e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-200,200)*.0025))},{passive:false});
host.addEventListener('dblclick',resetCamera);
const waterVert=`
varying vec3 wp;
uniform float tm;uniform vec2 phaseOffset;uniform vec2 windFlow;uniform float windPower;uniform float windDistance;uniform float seaSwell;
void main(){
vec3 p=position;vec2 a=p.xz+phaseOffset,side=vec2(-windFlow.y,windFlow.x);
vec2 w=vec2(dot(a,windFlow),dot(a,side));float h=seaSwell*(.24*sin(w.x*.16+w.y*.025-windDistance*.30)+.10*sin(w.x*.42-w.y*.08-windDistance*.52)+.04*sin(w.x*.66+w.y*.10-windDistance*.76));
p.y += h;
wp=(modelMatrix*vec4(p,1.)).xyz;
gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const waterFrag=`
uniform float tm;uniform vec2 phaseOffset;uniform vec2 ship;uniform vec2 forward;uniform float moving;uniform vec3 eye;
uniform vec2 windFlow;uniform float windPower;uniform float windDistance;uniform float seaSwell;
varying vec3 wp;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float wave(vec2 p){
vec2 side=vec2(-windFlow.y,windFlow.x),a=vec2(dot(p,windFlow),dot(p,side));
vec2 q=a+vec2(noise(a*.03+tm*.04),noise(-a*.04-tm*.04))*3.;
float d=windDistance,power=.35+.65*seaSwell;
return power*(.13*sin(q.x*.22+q.y*.035-d*.36)+.085*sin(q.x*.37-q.y*.10-d*.54)+.13*noise(q*vec2(.45,.70)-vec2(d*.22,0.))+.065*noise(q*vec2(.91,1.3)-vec2(d*.35,0.))+.029*noise(q*1.85-vec2(d*.52,0.))+.013*noise(q*3.6-vec2(d*.71,0.)));}
void main(){
vec2 p=wp.xz;
vec2 qphase=p+phaseOffset;float h=wave(qphase), k=.07;
vec3 N=normalize(vec3((h-wave(qphase+vec2(k,0.)))/k,1.,(h-wave(qphase+vec2(0.,k)))/k));
vec3 V=normalize(eye-wp),L=normalize(vec3(-.6,.52,-.48));
float fres=pow(1.-max(dot(N,V),0.),3.3);
float sp=pow(max(dot(N,normalize(V+L)),0.),90.)*.8+pow(max(dot(N,normalize(V+L)),0.),16.)*.08;
float glitter=.42+.58*noise((qphase-windFlow*windDistance*.38)*1.4);
vec3 col=mix(vec3(.045,.19,.22),vec3(.40,.62,.65),fres);
col+=vec3(.12,.22,.20)*max(dot(N,L),0.);
vec3 R=reflect(-V,N);float skyn=noise(R.xz/(.16+max(0.,R.y))*5.)*.7+noise(R.xz/(.19+max(0.,R.y))*11.)*.3;vec3 reflected=mix(vec3(.38,.57,.62),vec3(.77,.82,.77),smoothstep(.42,.73,skyn));col=mix(col,reflected,fres*.50);col+=sp*vec3(.98,.82,.57)*glitter;vec2 ws=vec2(-windFlow.y,windFlow.x);float crest=pow(max(0.,sin(dot(qphase,windFlow)*.22+dot(qphase,ws)*.035-windDistance*.36)),7.);col+=vec3(.055,.082,.080)*crest*glitter*windPower*(1.-fres)*smoothstep(.24,.74,noise(qphase*.20));
float swellCrest=pow(max(0.,sin(dot(qphase,windFlow)*.16+dot(qphase,ws)*.025-windDistance*.30)),10.);float whitecap=swellCrest*smoothstep(1.1,2.2,seaSwell)*smoothstep(.47,.78,noise(qphase*.70-windFlow*windDistance*.25));col=mix(col,vec3(.90,.95,.92),whitecap*.72);
vec2 q=p-ship;
float along=-dot(q,forward),cross=abs(dot(q,vec2(forward.y,-forward.x)));
float trail=clamp((along-2.3)/4.,0.,1.)*exp(-max(0.,along)/29.);
float rip=.23+.77*noise(vec2(along*1.20-tm*1.15,cross*3.3));
float foam=exp(-pow((cross-(1.2+along*.22+(noise(vec2(along*.25,tm*.22))-.5)*.35))/.38,2.))*trail*rip;
float center=exp(-pow(cross/(.78+max(along,0.)*.06),2.))*trail*(.14+.7*noise(vec2(along*1.5-tm*.7,cross*3.1)));
float edge=exp(-pow((cross-.95)/.17,2.)-pow((along+0.1)/3.3,2.));
float hullshadow=exp(-pow(cross/1.35,2.)-pow(along/3.9,2.));col=mix(col,vec3(.025,.093,.103),hullshadow*.53);float bow=exp(-pow((along+3.0)/.52,2.)-pow(cross/1.28,2.));col=mix(col,vec3(.87,.91,.79),clamp((foam+center+edge*.30+bow*.45)*moving,0.,.88));
float haze=1.-exp(-length(eye-wp)*.005);
col=mix(col,vec3(.66,.78,.75),haze);
gl_FragColor=vec4(col,1.);
}`;
/* Atmospheric wind is visual only. True-north +X east, -Z north; meteorological to is downwind. */
let windLayer=null,windKey='',windAngle=null,windTarget=0,windPower=.5,windTargetPower=.5,windDistance=0,windSource=null,seaSwell=.8;
function initWindLayer(){
 const pos=[],uvs=[],seeds=[],indices=[],count=48;for(let i=0;i<count;i++){const seed=[((i*37+11)%101)/101,((i*61+29)%103)/103,((i*71+17)%107)/107];for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){pos.push(0,0,0);uvs.push(u,v);seeds.push(...seed)}const k=i*4;indices.push(k,k+1,k+2,k,k+2,k+3)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setAttribute('windSeed',new T.Float32BufferAttribute(seeds,3));g.setIndex(indices);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{flow:{value:new T.Vector2(0,-1)},strength:{value:.5},travel:{value:0},center:{value:new T.Vector2()},originShift:{value:new T.Vector2()}},vertexShader:`attribute vec3 windSeed;uniform vec2 flow,center,originShift;uniform float strength,travel;varying vec2 ribbonUv;varying float fade;void main(){vec2 side=vec2(-flow.y,flow.x),absolute=center+originShift;float u=fract((windSeed.x*84.+travel-dot(absolute,flow))/84.),v=fract((windSeed.y*64.-dot(absolute,side))/64.);float a=(u-.5)*84.,b=(v-.5)*64.;float len=(2.8+windSeed.z*4.2)*(.65+.5*strength),width=.10+.13*windSeed.z;float y=2.+windSeed.z*9.+sin(u*6.28+windSeed.y*7.)*.25;vec2 p=center+flow*(a+(uv.x-.5)*len)+side*(b+sin(uv.x*3.14159)*.12);ribbonUv=uv;fade=smoothstep(0.,.09,u)*(1.-smoothstep(.91,1.,u))*smoothstep(0.,.09,v)*(1.-smoothstep(.91,1.,v))*(.45+.55*windSeed.z)*strength*smoothstep(9.,19.,distance(cameraPosition,vec3(p.x,y,p.y)));gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,y+(uv.y-.5)*width,p.y,1.);}`,fragmentShader:`varying vec2 ribbonUv;varying float fade;void main(){float feather=pow(max(0.,sin(ribbonUv.x*3.14159)),1.35)*exp(-pow((ribbonUv.y-.5)*3.4,2.));gl_FragColor=vec4(.86,.95,.94,feather*fade*.50);}`});
 windLayer=new T.Mesh(g,m);windLayer.frustumCulled=false;windLayer.renderOrder=4;world.add(windLayer);
}
function visualWind(s,dt,x,z){const key=s.sea+':'+s.day;if(key!==windKey||!windSource){windKey=key;windSource=window.JV.windAt(s.sea,s.day);windTarget=windSource.to*Math.PI/180;windTargetPower=Math.max(.12,Math.min(1.2,windSource.str));if(windAngle===null){windAngle=windTarget;windPower=windTargetPower;seaSwell=swellTarget(windSource)}}
 const diff=Math.atan2(Math.sin(windTarget-windAngle),Math.cos(windTarget-windAngle));const k=Math.min(1,dt*2.7);windAngle+=diff*k;windPower+=(windTargetPower-windPower)*k;seaSwell+=(swellTarget(windSource)-seaSwell)*k;windDistance+=dt*(2.4+4.8*windPower);const fx=Math.sin(windAngle),fz=-Math.cos(windAngle);const wu=water.material.uniforms;wu.windFlow.value.set(fx,fz);wu.windPower.value=windPower;wu.windDistance.value=windDistance;wu.seaSwell.value=seaSwell;
 const u=windLayer.material.uniforms;u.flow.value.set(fx,fz);u.strength.value=windSource.calm?windPower*.36:windPower;u.travel.value=windDistance*2.2;u.center.value.set(x,z);u.originShift.value.set(offsetX,offsetZ);windLayer.visible=!focusId;lab.wind={from:windSource.from,to:windSource.to,str:windSource.str,calm:windSource.calm,storm:windSource.storm,visualTo:(windAngle*180/Math.PI%360+360)%360,flow:[fx,fz],waveCrest:[-fz,fx],distance:windDistance,swell:seaSwell,ribbons:windLayer.visible?48:0};
}

function init(){
renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power',alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<600?1.25:1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;host.append(renderer.domElement);
renderer.domElement.style.cssText='display:block;width:100%;height:100%';renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();lab.contextLost=true;fail('WebGL context lost')});
world=new T.Scene();world.background=new T.Color(0xc0d4cf);world.fog=new T.FogExp2(0xb4cec9,.0062);camera=new T.PerspectiveCamera(43,innerWidth/innerHeight,.10,720);world.add(boat,terrain,landmarkLayer,new T.HemisphereLight(0xfff3d1,0x608997,2.0));const sun=new T.DirectionalLight(0xffe1ab,3.0);sun.position.set(-80,60,-50);world.add(sun);
const seg=innerWidth<600?128:180;const g=new T.PlaneGeometry(900,900,seg,seg);g.rotateX(-Math.PI/2);water=new T.Mesh(g,new T.ShaderMaterial({uniforms:{tm:{value:0},phaseOffset:{value:new T.Vector2()},ship:{value:new T.Vector2()},forward:{value:new T.Vector2(0,-1)},moving:{value:0},eye:{value:new T.Vector3()},windFlow:{value:new T.Vector2(0,-1)},windPower:{value:.5},windDistance:{value:0},seaSwell:{value:.8}},vertexShader:waterVert,fragmentShader:waterFrag}));world.add(water);const sky=new T.Mesh(new T.SphereGeometry(600,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 ray;float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rnd(i),rnd(i+vec2(1.,0.)),f.x),mix(rnd(i+vec2(0.,1.)),rnd(i+vec2(1.,1.)),f.x),f.y);}void main(){vec3 r=normalize(ray);float y=max(0.,r.y);vec3 col=mix(vec3(.72,.81,.79),vec3(.29,.53,.65),pow(y,.55));vec2 p=r.xz/(.12+y)*3.;float n=noise(p*.8)*.52+noise(p*1.6)*.26+noise(p*3.2)*.14+noise(p*6.4)*.08;float cloud=smoothstep(.50,.75,n)*smoothstep(.015,.20,y);col=mix(col,vec3(.94,.91,.84),cloud*.74);gl_FragColor=vec4(col,1.);}`}));sky.renderOrder=-2;world.add(sky);initWindLayer();polar=polarLayer(T,world);ensureTraffic();
resize();
}
function resize(){if(!renderer)return;renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
window.addEventListener('resize',()=>{resize();layoutTools()});
function xy(lon,lat){return [lonDelta(lon,origin[0])*Math.cos(origin[1]*Math.PI/180)*scale,(origin[1]-lat)*scale]}
async function loadCoastTextures(){if(coastTextures)return coastTextures;if(texturePromise)return texturePromise;const keys=['tree_broad','tree_pine','tree_palm','tree_broad_branch','tree_pine_branch','rock','ground_grass','ground_tropical','ground_sand','ground_road','ground_stone','ground_arid'];const loader=new T.TextureLoader();texturePromise=Promise.allSettled(keys.map(async k=>{const t=await loader.loadAsync((k.startsWith('harbor_')?'assets/harbor3d/':'assets/coastal3d/')+k+'.webp?v=1');t.colorSpace=T.SRGBColorSpace;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=Math.min(innerWidth<600?2:4,renderer.capabilities.getMaxAnisotropy());if(k.startsWith('ground_')||k.startsWith('harbor_')||k==='rock'){t.wrapS=T.RepeatWrapping;t.wrapT=T.RepeatWrapping;}t.needsUpdate=true;return [k,t]})).then(results=>{coastTextures=Object.fromEntries(results.filter(x=>x.status==='fulfilled').map(x=>x.value));lab.loadedCoastTextures=Object.keys(coastTextures);lab.missingCoastTextures=keys.filter(k=>!coastTextures[k]);return coastTextures});return texturePromise;}
function disposeCoastGroup(group){if(!group)return;group.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const mat of [].concat(o.material))mat.dispose();}});}
// Only one installed, read-only terrain is retained. No speculative 3D work in chart mode.
const warmPolicy=()=>trafficLowPower()?{ttl:15000,bytes:12*1024*1024}:{ttl:30000,bytes:36*1024*1024};
function coastGeometryBytes(group){const arrays=new Set();group?.traverse(o=>{const g=o.geometry;if(!g)return;for(const a of [g.index,...Object.values(g.attributes||{}),o.instanceMatrix,o.instanceColor]){const v=a?.array||a?.data?.array;if(v?.buffer)arrays.add(v.buffer);}});let bytes=0;for(const b of arrays)bytes+=b.byteLength;return bytes;}
function knownCoastPorts(){const j=window.JV;return (j.PORTS||[]).filter(p=>p.kind!=='find'&&j.knownP?.(p)&&j.fogVisiblePort?.(p)).map(p=>({...p,nat:j.natOf?.(p),visualDocks:(p.dock||[]).map(d=>{try{return j.fromGrid(d[0],d[1]+.5,d[2]+.5)}catch{return null}}).filter(q=>q&&Number.isFinite(q[0]+q[1]))}));}
function coastInputKey(s,known=knownCoastPorts(),demKey=demEnabled?visualDem.readyKey(s.lon,s.lat):null){
 // Exact current saved fog content, not object identity or an approximate hash. Includes legacy revision, port reveal and admin changes.
 try{return JSON.stringify([s.sea,!!s.oceanFree,!!s.oceanRun,!!s.adminChartAll,s.fog,s.fogSeaV1,s.fogDone,s.open,s.seenPorts,s.fknown,typeof seaFogRevision==='number'?seaFogRevision:null,known,LANDMARKS,trafficLowPower(),peekCoastalBiome()?.key||null,demKey]);}catch(_){return null;}
}
function warmValid(s,now=performance.now()){
 try{const w=warmCoast,v=window.JVCOASTVECTOR;
 if(!w||w.key==null||!coastView||!origin||!coastBuiltAt||!terrain.children.length||w.owner!==s||w.vector!==v||now-warmClosedAt>=warmPolicy().ttl||w.bytes>warmPolicy().bytes)return false;
 if(!Number.isFinite(s.lon+s.lat)||Math.hypot(lonDelta(s.lon,coastBuiltAt[0]),s.lat-coastBuiltAt[1])>.18)return false;
 if(v&&(!coastView.proof||v.navKey(s)!==coastView.proof.key||coastView.proof.water(s.lon,s.lat)!==true))return false;
 if(v?.enabled){const p=coastView.proof,st=v.status();if(p.canonicalOnly||!v.ready(...coastBuiltAt)||st.pending.length||JSON.stringify([...st.elev].sort())!==JSON.stringify([...(p.elevLoaded||[])].sort()))return false;}
 return w.key===coastInputKey(s);
 }catch(_){return false;}
}
function clearWarmTimer(){warmReleaseEpoch++;if(warmTimer!==null){clearTimeout(warmTimer);warmTimer=null;}}
function disposeLandmarkTree(g){const geometries=new Set(),materials=new Set(),textures=new Set();g?.traverse(o=>{if(!o.isMesh)return;geometries.add(o.geometry);for(const m of [].concat(o.material)){materials.add(m);for(const x of Object.values(m))if(x?.isTexture)textures.add(x);}});for(const x of textures)x.dispose();for(const x of materials)x.dispose();for(const x of geometries)x.dispose();}
function releaseWarmCoast(){if(lab.active||opening)return;demRefreshPending=null;clearWarmTimer();for(const g of [...terrain.children]){terrain.remove(g);disposeCoastGroup(g);}coastView=null;coastBuiltAt=null;origin=null;warmCoast=null;warmCamera=null;offsetX=offsetZ=0;coastMarkers=[];labels.replaceChildren();landmarkGen++;landmarkLayer.clear();landmarkSelect.replaceChildren(new Option('명소 관찰',''));landmarkSelect.style.display='none';lab.landmarkModels=[];lab.landmarkSites=[];lab.visiblePortLabels=0;lab.landCells=0;lab.waterCells=0;lab.coastInvalid=0;for(const e of landmarkCache.values())if(e.scene)disposeLandmarkTree(e.scene);landmarkCache.clear();landmarkErrors.clear();traffic?.dispose();traffic=null;lab.traffic=null;renderer?.renderLists?.dispose?.();lab.warmCoastBytes=0;lab.warmCoastReleased=(lab.warmCoastReleased||0)+1;}
function scheduleWarmRelease(){clearWarmTimer();if(lab.active||opening)return;if(warmCoast&&warmCoast.bytes>warmPolicy().bytes){releaseWarmCoast();return;}if(renderer){const token=warmReleaseEpoch;warmTimer=setTimeout(()=>{if(token!==warmReleaseEpoch)return;warmTimer=null;releaseWarmCoast();},warmPolicy().ttl);}}
function ensureTraffic(){if(!traffic)traffic=createSailingTraffic({T,world,labelParent:shell,loadModel:meta=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('assets/ships/models/'+meta.file)});}
function coastPlan(lon,lat){
 const s=state(),known=knownCoastPorts(),coarseDem=demEnabled?visualDem.snapshot(lon,lat):null,inputKey=coastInputKey(s,known,coarseDem?.key||null);
 const vector=window.JVCOASTVECTOR,copy={sea:s.sea,oceanFree:!!s.oceanFree,oceanRun:!!s.oceanRun},proof=vector?(vector.make(copy,[lon,lat])||vector.make(copy,[lon,lat],{canonicalOnly:true})):null;const args={lon,lat,project:(lo,la)=>[lonDelta(lo,lon)*Math.cos(lat*Math.PI/180)*scale,(lat-la)*scale],proof,water:proof?.water||((x,y)=>JVPLANET.water(x,y)),revealed:(x,y)=>!!s?.adminChartAll||(typeof worldFogAt==='function'&&worldFogAt(x,y)),ports:known,landmarks:LANDMARKS.filter(x=>x.enabled!==false),mobile:trafficLowPower(),textures:coastTextures,biome:peekCoastalBiome(),coarseDem};
 return {lon,lat,args,proof,inputKey,vector,owner:s,mode:String(s.sea)+"/"+!!(s.oceanFree||s.oceanRun),fog:s.fog,fogSea:s.fogSeaV1,admin:!!s.adminChartAll};
}
function installCoast(plan,coast){
 const {lon,lat,proof}=plan,vector=window.JVCOASTVECTOR;demRefreshPending=null;
 if(origin){const [x,z]=xy(lon,lat);offsetX+=x;offsetZ+=z;}
 origin=[lon,lat];coastBuiltAt=[lon,lat];lastVectorMode=String(state()?.sea)+"/"+!!(state()?.oceanFree||state()?.oceanRun);vectorNavKey=null;lastVectorCheck=-Infinity;
 for(const m of [...terrain.children]){terrain.remove(m);disposeCoastGroup(m);}
 coastView=coast;coastView.proof=proof;terrain.add(coast.group);warmCoast={owner:plan.owner,vector:plan.vector,key:plan.inputKey,bytes:coastGeometryBytes(coast.group)};lab.warmCoastBytes=warmCoast.bytes;landmarkGen++;landmarkLayer.clear();lastLandmarkFrame=0;lab.landmarkSites=coast.landmarkSites.map(({id,size,spread,footprint})=>({id,size,spread,footprint}));lab.landmarkModels=[];landmarkSelect.replaceChildren(new Option('명소 관찰',''),...coast.landmarkSites.map(x=>new Option(x.ko,x.id)));landmarkSelect.style.display=coast.landmarkSites.length?'inline-block':'none';if(focusId&&!coast.landmarkSites.some(x=>x.id===focusId)){focusId=null;manualOrbit=false;}landmarkSelect.value=focusId||'';Object.assign(lab,coast.checks);lab.coastPaint=proof?(proof.canonicalOnly?'canonical navigation mask, waiting vector data':'global Natural Earth vector coast and blended relief'):'anchored landscape, fine surface texture';lab.coastCache=vector?.status?.()||null;lab.demCache=demEnabled?visualDem.status():null;
 if(demEnabled&&!plan.args.coarseDem){const built=coast;visualDem.prepare(lon,lat).then(d=>{if(d&&coastView===built&&(lab.active||opening)&&state()===plan.owner)demRefreshPending=built;});}
 coastMarkers=coast.markers;labels.replaceChildren();for(const m of coastMarkers){
  const b=document.createElement('button');b.type='button';b.className='jv-sail-depth-port';b.textContent='⚓ '+m.port.ko;b.title=m.port.ko+' 항구 정보';b.setAttribute('aria-label',b.title);b.style.cssText='position:absolute;display:none;transform:translate(-50%,-100%);pointer-events:auto;white-space:nowrap;padding:5px 9px;border:1px solid #bd9c62;border-radius:7px;background:rgba(33,43,39,.90);color:#fff0c9;text-shadow:0 1px 2px #000;font:700 13px system-ui;box-shadow:0 2px 6px #0006;cursor:pointer';
  b.addEventListener('click',ev=>{ev.stopPropagation();const j=window.JV,p=j.PORTS.find(p=>p.i===m.port.i);if(!lab.active||!p||!j.knownP(p)||!j.fogVisiblePort(p))return;j.awAsk(p,{mode:j.canDockHere(p)?'dock':'auto'});});labels.append(b);m.button=b;
 }
 lastLabelUpdate=0;clearNavTransition();
}
function clearNavTransition(){navTransition=null;lab.coastTransitionPending=false;lab.coastTransitionRetained=null;if(terrain)terrain.visible=true;if(landmarkLayer)landmarkLayer.visible=true;labels.style.visibility='';landmarkSelect.disabled=false;lastLabelUpdate=0;}
function updateNavTransition(s,now){if(!navTransition)return;if(now-navTransition.checked<180)return;navTransition.checked=now;const old=coastView?.proof,next=coastJob?.plan?.proof,c=Math.max(.15,Math.cos(s.lat*Math.PI/180));let retain=!!old&&!!next&&old.water(s.lon,s.lat)===true&&next.water(s.lon,s.lat)===true;
 // The old landscape is read-only during a navigation proof change. Retain it only if the actual local water masks agree around the hull; otherwise show ship and sea while the new proof is built.
 if(retain)for(const r of [5,12,22])for(let i=0;i<8;i++){const a=i*Math.PI/4,lo=s.lon+Math.sin(a)*r/(scale*c),la=s.lat+Math.cos(a)*r/scale,x=old.water(lo,la),y=next.water(lo,la);if(typeof x!=='boolean'||x!==y){retain=false;break;}}
 terrain.visible=retain;landmarkLayer.visible=retain;lab.coastTransitionRetained=retain;labels.style.visibility='hidden';landmarkSelect.disabled=true;
}
function cancelCoastJob(){const j=coastJob;if(!j)return;coastJob=null;try{j.iter?.return()}catch(_){}disposeCoastGroup(j.group);lab.coastPending=false;if(j.transition){lastVectorCheck=-Infinity;if(navTransition){navTransition.checked=-Infinity;terrain.visible=false;landmarkLayer.visible=false;}}}
function coast(lon,lat){cancelCoastJob();clearNavTransition();const plan=coastPlan(lon,lat),t=performance.now(),coast=buildCoastalScene(T,plan.args);installCoast(plan,coast);lab.lastSyncCoastMs=performance.now()-t;}
function startCoastJob(lon,lat,transition=false){if(coastJob)return;const plan=coastPlan(lon,lat),j={plan,iter:null,group:null,started:performance.now(),cpu:0,slices:0,maxSlice:0,transition,demDone:!demEnabled||!!plan.args.coarseDem,demSnapshot:plan.args.coarseDem};coastJob=j;if(!j.demDone)visualDem.prepare(lon,lat).then(d=>{if(coastJob===j){j.demSnapshot=d;j.demDone=true;}});lab.coastPending=true;lab.coastJobCount=(lab.coastJobCount||0)+1;if(transition){navTransition={checked:-Infinity};lab.coastTransitionPending=true;lab.coastTransitionCount=(lab.coastTransitionCount||0)+1;updateNavTransition(state(),performance.now());}}
function advanceCoastJob(s){
 const j=coastJob;if(!j)return;
 const p=j.plan,mode=String(s.sea)+"/"+!!(s.oceanFree||s.oceanRun);
 // Same owner, navigation mode and fog store only. Revealed fog grows monotonically during a voyage.
 // On a reset or admin fog switch, discard partial geometry, never publish stale revealed land.
 if(s!==p.owner||mode!==p.mode||s.fog!==p.fog||s.fogSeaV1!==p.fogSea||!!s.adminChartAll!==p.admin){cancelCoastJob();return;}
 if(!j.iter){if(!j.demDone&&performance.now()-j.started<500)return;const d=j.demSnapshot||(demEnabled?visualDem.snapshot(p.lon,p.lat):null);p.args.coarseDem=d;p.inputKey=coastInputKey(s,p.args.ports,d?.key||null);j.iter=buildCoastalSceneSteps(T,{...p.args,onGroup:g=>{j.group=g}});}
 const start=performance.now(),deadline=start+4.0;let r;
 try{do{r=j.iter.next();if(r.done)break;}while(performance.now()<deadline);}catch(e){cancelCoastJob();console.warn('coast preparation aborted',e);return}
 const used=performance.now()-start;j.cpu+=used;j.slices++;j.maxSlice=Math.max(j.maxSlice,used);lab.coastMaxSliceMs=Math.max(lab.coastMaxSliceMs||0,used);if(window.__bench)window.__bench.slices?.push(used);
 if(!r?.done)return;
 // Verify current navigation key once more before the atomic scene swap.
 const vec=window.JVCOASTVECTOR;if(vec&&p.proof&&vec.navKey(s)!==p.proof.key){cancelCoastJob();return;}
 coastJob=null;lab.coastPending=false;const installAt=performance.now();installCoast(p,r.value);lab.lastCoastBuildMs=performance.now()-j.started;lab.lastCoastCpuMs=j.cpu;lab.lastCoastSlices=j.slices;lab.lastCoastInstallMs=performance.now()-installAt;lab.coastCommits=(lab.coastCommits||0)+1;
 if(!manualOrbit){lastAutoView=0;autoView(false);}
 if(window.__bench)window.__bench.coast.push(j.cpu);
}
const portPos=new T.Vector3();
function layoutPortLabels(now){
 if(navTransition){lab.visiblePortLabels=0;return;}if(now-lastLabelUpdate<75)return;lastLabelUpdate=now;
 camera.updateMatrixWorld();const used=[];let shown=0;
 for(const m of coastMarkers){
  portPos.set(m.x,m.y,m.z).project(camera);const x=(portPos.x+1)*innerWidth/2,rawY=(1-portPos.y)*innerHeight/2;
  const hudBottom=tools.getBoundingClientRect().bottom,b=m.button,y=clamp(rawY,Math.max(60,hudBottom+36),innerHeight-50),rect={x,y};const width=Math.max(66,m.port.ko.length*14+27);
  const ok=portPos.z>-1&&portPos.z<1&&x>width/2+5&&x<innerWidth-width/2-5&&rawY>=0&&rawY<=innerHeight&&y>Math.max(60,hudBottom+35)&&y<innerHeight-40&&shown<8&&!used.some(q=>Math.abs(q.x-x)<(q.w+width)/2+7&&Math.abs(q.y-y)<36);
  b.style.display=ok?'block':'none';if(ok){b.style.left=x+'px';b.style.top=y+'px';used.push({...rect,w:width});shown++}
 }lab.visiblePortLabels=shown;
}
// Same ship ID with a new sailRig is a different visual model. Never mutate S, helm, navigation or camera pose.
async function model(id){const s=state();if(!s)return;const request=sailRequest(s,selected,id);if(request.key===lastModelKey)return;if(loading)return modelJob;loading=true;const ownEpoch=epoch;const stillCurrent=()=>epoch===ownEpoch&&state()===s&&desiredSail(s).key===request.key;
 const dispose=g=>g?.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of [].concat(o.material)){for(const x of Object.values(m))if(x?.isTexture)x.dispose();m.dispose()}}});
 modelJob=(async()=>{let g=null;try{manifest??=await fetch('assets/ships/models/manifest.json?v=legend-data1').then(r=>r.json());const meta=manifest.models.find(x=>x.id===id);if(!meta)throw Error('ship unavailable');const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);let file=sailFile(request,meta),rendered=sailRendered(request,meta,file),alternate=file!==meta.file,reason='';
  try{g=(await loader.loadAsync('assets/ships/models/'+file)).scene;if(alternate)stableSailBounds(T,request,rendered,new T.Box3().setFromObject(g));}catch(e){if(!alternate)throw e;dispose(g);g=null;rendered=request.native||'original';reason='alternate asset unavailable';g=(await loader.loadAsync('assets/ships/models/'+meta.file)).scene;}
  if(!stillCurrent()){dispose(g);g=null;return}const actualBox=new T.Box3().setFromObject(g),b=stableSailBounds(T,request,rendered,actualBox),size=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3()),factor=8.7/Math.max(size.x,size.y,size.z);const motion=attachSailMotion(T,g,request,rendered);const fit=new T.Group();fit.add(g);fit.scale.setScalar(factor);fit.position.set(-c.x*factor,-b.min.y*factor-.62,-c.z*factor);legendFx?.dispose();legendFx=null;if(modelFit){boat.remove(modelFit);dispose(modelFit)}const pivot=new T.Group();pivot.add(fit);pivot.rotation.y=(size.z>size.x?Math.PI/2:0)+(Number(meta.yawDegrees)||0)*Math.PI/180;modelFit=pivot;boat.add(pivot);try{legendFx=createLegendFx(T,boat,pivot,fit,id);}catch(e){legendFx=null;console.warn('Optional legend visual unavailable',id,e);}sailingOars=null;try{sailingOars=oarRig(id);if(sailingOars)g.add(sailingOars.group);}catch(e){sailingOars=null;console.warn('Optional oar rig unavailable',id,e);}lab.oars=sailingOars?sailingOars.state:null;fitHeight=clamp(size.y*factor*.42,1.2,3.6);lastModel=id;lastModelKey=request.key;sailMotion=motion;lab.model=id;lab.originalMesh=true;lab.sail={...sailStatus(request,rendered,reason),animated:!!motion,activeVertices:motion?.activeVertices||0};g=null;
 }catch(e){dispose(g);if(stillCurrent())fail(e)}finally{loading=false;modelJob=null;legendUi()}})();return modelJob;}

async function currentWet(s){if(!await JVPLANET.ensureReady())return false;if(s.oceanFree||s.oceanRun)return JVPLANET.water(s.lon,s.lat)===true;let fine=window.JVCONT?.position(s);for(let i=0;fine==='pending'&&i<12;i++){await new Promise(r=>setTimeout(r,120));if(s!==state())return false;fine=window.JVCONT?.position(s)}if(typeof fine==='boolean')return fine;if(fine==='pending')return false;const [gx,gy]=window.JV.toGrid(s.sea,s.lon,s.lat);return window.JV.isSea(s.sea,gx,gy)||JVPLANET.water(s.lon,s.lat)===true}
async function open({fromChart=false}={}){
 const s=state();if(lab.active)return true;if(opening)return false;if(!permitted()||lab.contextLost){lab.error='sea only or unavailable';return false;}
 clearWarmTimer();pref(true);blocked=false;lab.error=null;opening=true;modeUi();const e=++epoch,t0=performance.now();lab.request=e;const current=()=>e===epoch&&s===state()&&permitted()&&!blocked;
 try{
  if(!await currentWet(s)){if(e===epoch&&s===state())fail('water not verified');return false;}if(!current())return false;
  renderer??=null;if(!renderer)init();else ensureTraffic();
  refreshFleet(s);
  // A valid retained scene avoids the forced prefetch and synchronous geometry rebuild. Otherwise overlap model load with data waits.
  let reuse=warmValid(s);const v=window.JVCOASTVECTOR,coastLoad=!reuse&&v?.enabled?v.prefetch(s.lon,s.lat,true):null;
  const biomeLoad=loadCoastalBiome(trafficLowPower()),demLoad=demEnabled&&!reuse?visualDem.prepare(s.lon,s.lat):null;const shipLoad=model(shipId(s));await loadCoastTextures();await Promise.race([Promise.allSettled([biomeLoad,demLoad]),new Promise(r=>setTimeout(r,650))]);if(coastLoad)await Promise.race([coastLoad,new Promise(r=>setTimeout(r,1700))]);await shipLoad;
  if(!current())return false;
  refreshFleet(s);if(lastModelKey!==desiredSail(s).key)await model(shipId(s));
  if(!current())return false;
  if(lastModelKey!==desiredSail(s).key){fail('ship model not ready');return false;}
  // Navigation continues on the chart during waits. Recheck the actual latest position before rendering.
  if(!await currentWet(s)){if(e===epoch&&s===state())fail('water not verified');return false;}if(!current())return false;
  reuse=reuse&&warmValid(s);lab.lastOpenCoastReuse=reuse;
  if(!reuse){origin=null;offsetX=offsetZ=0;coast(s.lon,s.lat);lab.coastOpenBuilds=(lab.coastOpenBuilds||0)+1;}else{lab.coastOpenReuses=(lab.coastOpenReuses||0)+1;lab.lastSyncCoastMs=0;clearNavTransition();}
  if(!current())return false;
  prev=[s.lon,s.lat];owner=s;windKey='';windAngle=null;windDistance=0;visualHeading=window.JV?.presentationHeading?.('true')??(Number(s.head)||0)*Math.PI/180;
  const keep=!!(reuse&&!fromChart&&warmCamera?.owner===s&&!warmCamera.focus);
  manualOrbit=keep&&warmCamera.manual;az=manualOrbit?warmCamera.az:headingView();elev=keep?warmCamera.elev:fromChart?.62:.36;radius=keep?warmCamera.radius:fromChart?82:(innerWidth<600?31:27);azTarget=elevTarget=null;
  lastMoved=0;lastTime=performance.now();autoView(true);
  // The current chart remains visible throughout awaits. Reveal the new layer only inside the same task as its first fresh render, before browser paint.
  lab.active=true;shell.style.display='block';modeUi();frame(performance.now());
  lab.lastOpenMs=performance.now()-t0;return lab.active;
 }catch(e2){if(e===epoch)fail(e2);return false;}finally{if(e===epoch){opening=false;modeUi();if(!lab.active)scheduleWarmRelease();}}
}
 // Model caches are visual-only; never set S or call arrival/discovery logic.
 async function landmarkAsset(site,lod){const file=site[lod];if(!file||performance.now()<(landmarkErrors.get(file)||0))return null;let e=landmarkCache.get(file);if(e){e.used=performance.now();return e.promise}e={used:performance.now(),scene:null};e.promise=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('assets/landmarks3d/'+file+'?v=1').then(gl=>{const g=gl.scene;if(landmarkCache.get(file)!==e){disposeLandmarkTree(g);return null;}g.traverse(o=>{if(o.isMesh&&(site.hide||[]).some(n=>[].concat(o.material).every(m=>m.name===n)))o.visible=false;});const b=new T.Box3();g.updateMatrixWorld(true);g.traverse(o=>{if(o.isMesh&&o.visible){o.geometry.computeBoundingBox();const box=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);b.union(box);}});if(b.isEmpty())throw Error('landmark mesh empty');e.scene=g;return {g,b};}).catch(()=>{if(landmarkCache.get(file)===e){landmarkCache.delete(file);landmarkErrors.set(file,performance.now()+15000);}return null});landmarkCache.set(file,e);return e.promise;}
 function fitLandmarkRadius(site,dims){const [w,h,l]=dims||site.ratio.map(q=>q*site.size),yaw=site.yaw||0,c=Math.cos(yaw),s=Math.sin(yaw),a=az,e=elev,tanV=Math.tan((camera?.fov||43)*Math.PI/360),tanH=tanV*Math.max(.2,innerWidth/innerHeight);let radius=0;for(const x of [-w/2,w/2])for(const y of [0,h])for(const z of [-l/2,l/2]){const X=x*c+z*s,Y=y-h*.5,Z=-x*s+z*c,rad=X*Math.sin(a)*Math.cos(e)+Y*Math.sin(e)+Z*Math.cos(a)*Math.cos(e),right=X*Math.cos(a)-Z*Math.sin(a),up=-X*Math.sin(a)*Math.sin(e)+Y*Math.cos(e)-Z*Math.cos(a)*Math.sin(e);radius=Math.max(radius,rad+Math.abs(right)/(tanH*.77),rad+Math.abs(up)/(tanV*.69));}return Math.max(3.2,radius*1.04)}
function updateLandmarks(now){if(now-lastLandmarkFrame<450||!coastView)return;lastLandmarkFrame=now;const sites=coastView.landmarkSites||[],gen=landmarkGen,visible=[];for(const site of sites){const p=new T.Vector3(site.x,site.y,site.z),dist=camera.position.distanceTo(p),px=site.size*Math.max(1,site.ratio[1])*innerHeight/(Math.max(1,dist)*2*Math.tan(camera.fov*Math.PI/360)),lod=site.raw&&px>240&&innerWidth>=600?'raw':px>96?'near':'far';if(px<9&&site.id!==focusId)continue;visible.push(site.id);let holder=landmarkLayer.children.find(o=>o.userData.id===site.id);if(!holder){holder=new T.Group();holder.userData.id=site.id;holder.position.copy(p);holder.rotation.y=site.yaw||0;landmarkLayer.add(holder);}holder.userData.px=px;if(holder.userData.want===lod)continue;holder.userData.want=lod;const h=holder;void landmarkAsset(site,lod).then(out=>{if(!out||gen!==landmarkGen||!landmarkLayer.children.includes(h)||h.userData.want!==lod){if(!out&&h.userData.want===lod)h.userData.want=null;return}const g=out.g.clone(true),b=out.b,size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3()),factor=site.size/Math.max(size.x,size.z);const fit=new T.Group();fit.add(g);fit.scale.set(site.normalizeBounds?site.size*site.ratio[0]/size.x:factor,site.normalizeBounds||site.normalizeHeight?site.size*site.ratio[1]/size.y:factor,site.normalizeBounds?site.size*site.ratio[2]/size.z:factor);g.position.sub(new T.Vector3(center.x,b.min.y,center.z));h.clear();h.add(fit);h.userData.lod=lod;h.userData.file=site[lod];h.userData.dims=[size.x*fit.scale.x,size.y*fit.scale.y,size.z*fit.scale.z];if(focusFitPending&&focusId===site.id){radius=fitLandmarkRadius(site,h.userData.dims);focusFitPending=false;}});}for(const h of [...landmarkLayer.children])if(!visible.includes(h.userData.id))landmarkLayer.remove(h);lab.landmarkModels=landmarkLayer.children.filter(o=>o.children.length).map(o=>({id:o.userData.id,lod:o.userData.lod,file:o.userData.file,px:o.userData.px,position:o.position.toArray()}));const active=new Set(landmarkLayer.children.map(o=>o.userData.file));if(landmarkCache.size>8)for(const [key,e] of [...landmarkCache].sort((a,b)=>a[1].used-b[1].used)){if(landmarkCache.size<=8)break;if(active.has(key)||!e.scene||now-e.used<8000)continue;e.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of [].concat(o.material)){for(const k of ['map','normalMap','roughnessMap','metalnessMap','aoMap'])m[k]?.dispose();m.dispose();}}});landmarkCache.delete(key);}}
// Low-power contact budget covers both phone orientations, coarse pointers and small-memory devices.
function trafficLowPower(){return Math.min(innerWidth,innerHeight)<=600||innerWidth<=768||globalThis.matchMedia?.('(pointer: coarse)')?.matches===true||(Number(globalThis.navigator?.deviceMemory)||8)<=4;}
// Read-only traffic: the chart's authoritative fog/region rules and current real vessel coordinates.
function updateTraffic(s,now,x,z){if(!traffic)return;
 const j=window.JV,hidden=!!navTransition||!origin||!coastView||!!window.JVCONT?.status()?.cross;
 const regionAt=(lo,la)=>{try{return j.seaRegionContains?.(s.sea,lo,la,0)===true;}catch(_){return false;}};
 const visibleAt=(lo,la)=>{try{return j.seaFleetVisible?.(lo,la)===true;}catch(_){return false;}};
 const wetAt=(wx,wz)=>{try{const lo=((origin[0]+wx/(Math.cos(origin[1]*Math.PI/180)*scale)+540)%360+360)%360-180,la=origin[1]-wz/scale;
  if(!regionAt(lo,la))return false;const [gx,gy]=j.toGrid(s.sea,lo,la);
  if(!j.isSea(s.sea,gx,gy))return false;
  const water=coastView?.proof?.water;return (water?water(lo,la):window.JVPLANET?.water(lo,la))===true;
 }catch(_){return false;}};
 const shipLength=id=>{try{return typeof j.chartHullSize==='function'?8.7*j.chartHullSize(id,1,false,1.6)/j.chartHullSize(shipId(s),1,false,1.6):8.7;}catch(_){return 8.7;}};
 let npcs=[],fleets=[];try{if(!hidden&&!s.oceanFree&&!s.oceanRun){if(j.npcRegion===s.sea)npcs=j.npcs||[];fleets=j.flVis?.()||[];}}catch(_){}
 try{lab.traffic=traffic.update({state:s,npcs,fleets,visibleAt,regionAt,project:xy,shipLength,ships:j.SHIP||{},camera,playerPoint:[x,z],radius,mobile:trafficLowPower(),now,hidden,
  wetAt,wetToken:coastView?.proof||coastView,waveAt:(tx,tz)=>visualWave(tx+offsetX,tz+offsetZ,Math.sin(windAngle),-Math.cos(windAngle),windDistance,seaSwell)});}catch(_){traffic.clear();}
}

function frame(now){if(!lab.active)return;const s=state();if(!permitted()||s!==owner){close(true);return}const dt=clamp((now-lastTime)/1000,.001,.1);lastTime=now;
const p=[s.lon,s.lat],dx=lonDelta(p[0],prev[0])*Math.cos(p[1]*Math.PI/180),dy=p[1]-prev[1],dist=Math.hypot(dx,dy),jump=dist>.20;
if(dist>1e-8&&!jump){lastMoved=now;visualHeading=window.JV?.presentationHeading?.('true')??Math.atan2(dx,dy)}else if(jump||now-lastMoved>180){visualHeading=window.JV?.presentationHeading?.('true')??(Number(s.head)||0)*Math.PI/180}
const actual=(!jump&&lastMoved>0&&now-lastMoved<180)?1:0;lab.motion=actual;lab.wake+=(actual-lab.wake)*Math.min(1,dt*(actual?7:3));if(jump){lab.wake=0;lastMoved=0;}prev=p;
const vector=window.JVCOASTVECTOR,travel=Math.hypot(lonDelta(p[0],coastBuiltAt[0]),p[1]-coastBuiltAt[1]);let navChanged=false,loaded=false;if(vector){const mode=String(s.sea)+"/"+!!(s.oceanFree||s.oceanRun);if(mode!==lastVectorMode||now-lastVectorCheck>500){lastVectorMode=mode;lastVectorCheck=now;const key=vector.navKey(s);navChanged=!!coastView?.proof&&coastView.proof.key!==key;vectorNavKey=key;}if(vector.enabled&&(now-lastVectorPrefetch>1700||(!lastVectorLocation||Math.hypot(lonDelta(p[0],lastVectorLocation[0]),p[1]-lastVectorLocation[1])>.18))){lastVectorPrefetch=now;lastVectorLocation=p;vector.prefetch(...p);}if(vector.enabled&&travel>.25)loaded=vector.ready(...p);}if(jump){cancelCoastJob();coast(...p);if(!manualOrbit){lastAutoView=0;autoView(false)}}else{if(navChanged&&(!coastJob?.transition||coastJob.plan.proof?.key!==vectorNavKey)){cancelCoastJob();startCoastJob(...p,true);}else if(!coastJob&&(demRefreshPending===coastView||travel>(vector?.enabled&&!loaded?1.05:.45)||(coastView?.proof?.canonicalOnly&&loaded&&travel>.25))){demRefreshPending=null;startCoastJob(...p);}if(navTransition&&!coastJob&&vectorNavKey===coastView?.proof?.key)clearNavTransition();if(navTransition)updateNavTransition(s,now);advanceCoastJob(s);}
 if(!manualOrbit&&azTarget!=null){const d=Math.atan2(Math.sin(azTarget-az),Math.cos(azTarget-az)),k=Math.min(1,dt*2.6);az+=d*k;elev+=(elevTarget-elev)*k;if(Math.abs(d)<.004&&Math.abs(elevTarget-elev)<.004)azTarget=elevTarget=null;}
const [x,z]=xy(...p),h=visualHeading??0,fx=Math.sin(h),fz=-Math.cos(h);
visualWind(s,dt,x,z);const swellHeight=visualWave(x+offsetX,z+offsetZ,Math.sin(windAngle),-Math.cos(windAngle),windDistance,seaSwell);
boat.position.set(x,.12+swellHeight,z);boat.rotation.set((.010+.018*seaSwell)*Math.sin(now/760),Math.PI/2-h,(.014+.024*seaSwell)*Math.sin(now/890),'YXZ');
sailMotion?.update(now,h,windAngle??h,windPower,!!windSource?.calm);if(sailingOars&&(actual||sailingOars.state.amount>0)){sailingOars.update(dt,!!actual);lab.oars=sailingOars.state;}navHUD.draw({s,az,heading:h,w:windSource,now});lab.waveVisual={height:swellHeight,swell:seaSwell};water.material.uniforms.tm.value=now/1000;water.material.uniforms.phaseOffset.value.set(offsetX,offsetZ);water.material.uniforms.ship.value.set(x,z);water.material.uniforms.forward.value.set(fx,fz);water.material.uniforms.moving.value=lab.wake;
const focus=(!navTransition||terrain.visible)?(coastView?.landmarkSites||[]).find(q=>q.id===focusId):null,cx=focus?focus.x:x,cz=focus?focus.z:z,cy=focus?focus.y+((landmarkLayer.children.find(q=>q.userData.id===focus.id)?.userData.dims?.[1]||focus.size*focus.ratio[1])*.50):fitHeight,r=radius*Math.cos(elev);camera.position.set(cx+r*Math.sin(az),cy+radius*Math.sin(elev),cz+r*Math.cos(az));camera.lookAt(cx,cy,cz);lab.focus=focus?.id||null;lab.focusFit=focus?{radius,dims:landmarkLayer.children.find(q=>q.userData.id===focus.id)?.userData.dims||null}:null;
updateTraffic(s,now,x,z);lab.polar=polar.update(s,origin,xy,(lo,la)=>coastView?.proof?.water?coastView.proof.water(lo,la)===true&&JVPLANET.water(lo,la)===true:JVPLANET.water(lo,la)===true,now,coastView?.proof);if(!navTransition)updateLandmarks(now);water.material.uniforms.eye.value.copy(camera.position);if(legendFx){if(desiredSail(s).key===lastModelKey)legendFx.update(now);else legendFx.cancel();lab.legendFx=legendFx.status();}else lab.legendFx=null;legendUi();renderer.render(world,camera);if(lab.centerFit?.checkPending&&modelFit&&!focusId){const box=new T.Box3().setFromObject(modelFit),bounds=[Infinity,Infinity,-Infinity,-Infinity];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const p=new T.Vector3(x,y,z).project(camera);bounds[0]=Math.min(bounds[0],p.x);bounds[1]=Math.min(bounds[1],p.y);bounds[2]=Math.max(bounds[2],p.x);bounds[3]=Math.max(bounds[3],p.y);}lab.centerFit.ndc=bounds;lab.centerFit.checkPending=false;}layoutPortLabels(now);lab.frame++;lab.position=p;lab.model=lastModel;lab.heading=h*180/Math.PI;lab.yaw=boat.rotation.y;lab.forward=[fx,fz];lab.camera={az,elev,radius,mode:manualOrbit?'manual':'auto',choice:cameraChoice};lab.gpu=renderer.getContext().getParameter(renderer.getContext().VERSION);lab.drawCalls=renderer.info.render.calls;lab.triangles=renderer.info.render.triangles;
refreshFleet(s);if(desiredSail(s).key!==lastModelKey)void model(shipId(s));landmarkSelect.title=focus?.note||'명소 관찰';document.getElementById('sail-depth-caption').textContent=focus?.note?focus.ko+' · '+focus.note:(window.JV?.SHIP?.[lastModel]?.ko||lastModel||'함선')+' · '+(lab.wake>.12?'항해 중':'정지')+sailCaption(lab.sail)+' · 드래그 회전 / 핀치 확대 · 축소하여 해도로';if(lab.polar?.pack||lab.polar?.bergs)document.getElementById('sail-depth-caption').textContent+=' · 해빙·빙산 (풍경)';raf=requestAnimationFrame(frame)}
window.JVSAILDEPTH={centerShip:()=>{if(!lab.active)return false;const hadFocus=!!focusId,oldRadius=radius;focusId=null;focusFitPending=false;landmarkSelect.value="";if(hadFocus&&modelFit&&camera){const box=new T.Box3().setFromObject(modelFit),tanV=Math.tan(camera.fov*Math.PI/360),tanH=tanV*Math.max(.2,innerWidth/innerHeight),ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(elev),se=Math.sin(elev);let fit=0;for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const X=x-boat.position.x,Y=y-fitHeight,Z=z-boat.position.z,rad=X*sa*ce+Y*se+Z*ca,right=X*ca-Z*sa,up=-X*sa*se+Y*ce-Z*ca;fit=Math.max(fit,rad+Math.abs(right)/(tanH*.84),rad+Math.abs(up)/(tanV*.79));}if(Number.isFinite(fit))radius=Math.max(radius,fit*1.035);lab.centerFit={oldRadius,minimum:fit,newRadius:radius,checkPending:true};}return true;},open,close,toggle:()=>lab.active?close():open(),available:()=>permitted()&&!lab.contextLost&&!opening&&!blocked,zoomBy:mult=>zoom(mult),canEnterFromChart:()=>!lab.active&&!opening&&!blocked&&performance.now()>zoomLock&&permitted(),status:()=>({...lab}),lose:()=>renderer?.getContext()?.getExtension('WEBGL_lose_context')?.loseContext()};
