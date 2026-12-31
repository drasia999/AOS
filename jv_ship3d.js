/* Optional true-3D ship render layer for existing 2.5D tactical canvas. Rules stay in JVNAV. */
import * as THREE from './vendor/three/build/three.module.js';
import {GLTFLoader} from './vendor/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/three/examples/jsm/libs/meshopt_decoder.module.js';
import {BROADSIDE_PORTS} from './jv_ship_broadside_ports.js?v=1';
import {oarRig} from './jv_sailing_oars.js?v=yeoldu18';
import {sailRequest,sailFile,sailRendered,stableSailBounds,shapeSail} from './jv_ship_sailrig.js?v=rig10';
const failedVariants=new Set();
function visualModelKey(id,rig){const q=sailRequest({fleet:[{id,sailRig:rig}]},0,id),k=q.alternate?q.key:id;return failedVariants.has(k)?id:k;}
const A='assets/ships/models/',SIZE=256,STEP=15,MAX_FRAMES=128,MAX_MODELS=8;
const models=new Map(),frames=new Map(),rowFrames=new Map(),broadFrames=new Map(),hullFrames=new Map(),pending=new Map(),wanted=[];
const ROW_LOW_POWER=()=>globalThis.innerWidth<=768||globalThis.matchMedia?.('(pointer: coarse)').matches||(Number(globalThis.navigator?.deviceMemory)||8)<=4;
const rowBudget=()=> (ROW_LOW_POWER()?12:32)*1024*1024;
const rowQueueLimit=()=>ROW_LOW_POWER()?12:24;
function rowBytes(){const refs=new Set(hullFrames.values());let bytes=0;for(const v of rowFrames.values()){bytes+=v.width*v.height*4;if(v.hullRef)refs.add(v.hullRef)}for(const ref of refs)bytes+=ref.image.width*ref.image.height*4;return bytes;}
function trimRows(){while(rowBytes()>rowBudget()&&(rowFrames.size||hullFrames.size)){if(rowFrames.size)rowFrames.delete(rowFrames.keys().next().value);else hullFrames.delete(hullFrames.keys().next().value);}trim(hullFrames,ROW_LOW_POWER()?12:48);}
let lastRowBudget=rowBudget();
function cachedFrame(k){return frames.has(k)||rowFrames.has(k)}
function getFrame(k){return refresh(rowFrames,k)||refresh(frames,k)}
const OAR_PHASES=8;
let manifest=null,enabled=true,renderer,scene,camera,loader,root,busy=false,failed=false;
function disposeScene(s){s.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of [].concat(o.material||[])){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}}});}
function trim(map,n,onEvict){while(map.size>n){const k=map.keys().next().value,v=map.get(k);map.delete(k);onEvict?.(k,v);}}
function refresh(map,k){const v=map.get(k);if(v){map.delete(k);map.set(k,v);}return v}
function reset(reason){failed=true;enabled=false;console.warn('Ship 3D unavailable, keeping original naval art:',reason);}
async function manifestLoad(){try{const r=await fetch(A+'manifest.json',{cache:'no-cache'});if(!r.ok)throw Error(r.status);const v=await r.json();manifest=new Map(v.models.map(x=>[x.id,x]));}catch(e){manifest=new Map();reset(e);}}
manifestLoad();
function init(){if(renderer)return true;if(!enabled||failed)return false;
 try{
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
  renderer.setSize(SIZE,SIZE,false);renderer.setPixelRatio(1);renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();reset('WebGL context lost')});
  scene=new THREE.Scene();root=new THREE.Group();scene.add(root);const hemi=new THREE.HemisphereLight(0xfff4e5,0xb4c6d6,2.0);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xffefdb,2.2);sun.position.set(2,4,3);scene.add(sun);const fill=new THREE.DirectionalLight(0xdde9ff,.7);fill.position.set(-3,2,-2);scene.add(fill);
  camera=new THREE.OrthographicCamera(-.84,.84,.84,-.84,.05,30);camera.position.set(0,2.5,3.2);camera.lookAt(0,.46,0);
  loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);return true;
 }catch(e){reset(e);return false}
}
function load(id){const base=id.split(':')[0];if(!manifest?.has(base)||pending.has(id)||models.has(id)||!init())return;
 const meta=manifest.get(base),rig=id.includes(':')?id.split(':')[1]:globalThis.JVSHIPRIGCATALOG?.[base]?.native||'square',q=sailRequest({fleet:[{id:base,sailRig:rig}]},0,base);pending.set(id,true);loader.load(A+sailFile(q,meta),g=>{
  pending.delete(id);const s=g.scene;if(!enabled||failed){disposeScene(s);return}let box;try{box=stableSailBounds(THREE,q,sailRendered(q,meta,sailFile(q,meta)),new THREE.Box3().setFromObject(s));}catch(e){disposeScene(s);failedVariants.add(id);return;}shapeSail(THREE,s,q,meta);const size=box.getSize(new THREE.Vector3()),c=box.getCenter(new THREE.Vector3());let m=Math.max(size.x,size.y,size.z);
  if(!Number.isFinite(m)||m<1e-5){disposeScene(s);return}
  const fit=new THREE.Group();fit.add(s);fit.scale.setScalar(1/m);fit.position.set(-c.x/m,-box.min.y/m,-c.z/m);
  const pivot=new THREE.Group();pivot.add(fit);const axisYaw=size.z>size.x?Math.PI/2:0;
  let oars=null;try{oars=oarRig(base);if(oars)s.add(oars.group);}catch(e){oars=null;console.warn('Optional oar rig unavailable',id,e);}
  models.set(id,{pivot,oars,baseYaw:axisYaw+(Number(meta.yawDegrees)||0)*Math.PI/180,h:size.y/m});
  trim(models,MAX_MODELS,(k,v)=>{root.remove(v.pivot);disposeScene(v.pivot)});
 },undefined,e=>{pending.delete(id);if(id!==base)failedVariants.add(id);else manifest.delete(base);console.warn('Using existing ship fallback',id,e);});
}
function key(id,deg,phase=-1){return id+':'+((Math.round(deg/STEP)*STEP%360)+360)%360+(phase<0?'':':r'+phase)}
function render(id,deg,k,phase=-1){const v=refresh(models,id);if(!v||!init())return;
 root.clear();v.pivot.rotation.y=v.baseYaw-deg*Math.PI/180;root.add(v.pivot);
 const targetY=v.h*.46;camera.position.set(0,targetY+2.25,3.2);camera.lookAt(0,targetY,0);camera.updateMatrixWorld(true);
 const raw=document.createElement('canvas');raw.width=raw.height=SIZE;const rx=raw.getContext('2d',{willReadFrequently:true});
 function paint(){renderer.render(scene,camera);rx.clearRect(0,0,SIZE,SIZE);rx.drawImage(renderer.domElement,0,0);}
 if(v.oars){
  const hk=key(id,deg),q=new THREE.Vector3(0,v.h*.12,0).project(camera),ax=(q.x+1)*SIZE/2,ay=(1-q.y)*SIZE/2;
  let ref=refresh(hullFrames,hk);
  if(!ref){
   v.oars.group.visible=false;try{paint();}finally{v.oars.group.visible=true;}
   const a=rx.getImageData(0,0,SIZE,SIZE).data;let l=SIZE,r=-1,t=SIZE,b=-1;
   for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)if(a[(y*SIZE+x)*4+3]>8){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
   if(r<=l||b<=t)return;
   l=Math.max(0,l-2);t=Math.max(0,t-2);r=Math.min(SIZE-1,r+2);b=Math.min(SIZE-1,b+2);
   const image=document.createElement('canvas');image.width=r-l+1;image.height=b-t+1;image.getContext('2d').drawImage(raw,l,t,image.width,image.height,0,0,image.width,image.height);
   ref={image,l,t,w:image.width,h:image.height,ax:ax-l,ay:ay-t};hullFrames.set(hk,ref);trim(hullFrames,ROW_LOW_POWER()?12:48);
  }
  v.oars.pose(phase<0?0:phase/OAR_PHASES,phase<0?0:1);paint();
  raw.anchorX=ax/SIZE;raw.anchorY=ay/SIZE;raw.model3d=true;raw.ok=1;raw.hullRef=ref;raw.oarPhase=phase;
  rowFrames.set(k,raw);trimRows();return;
 }
 paint();
 const data=rx.getImageData(0,0,SIZE,SIZE).data;let l=SIZE,r=0,t=SIZE,b=0;
 for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)if(data[(y*SIZE+x)*4+3]>8){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
 if(r<=l||b<=t)return;
 l=Math.max(0,l-2);t=Math.max(0,t-2);r=Math.min(SIZE-1,r+2);b=Math.min(SIZE-1,b+2);
 const canvas=document.createElement('canvas');canvas.width=r-l+1;canvas.height=b-t+1;
 canvas.getContext('2d').drawImage(raw,l,t,canvas.width,canvas.height,0,0,canvas.width,canvas.height);
 const q=new THREE.Vector3(0,v.h*.12,0).project(camera);
 canvas.anchorX=((q.x+1)*SIZE/2-l)/canvas.width;canvas.anchorY=((1-q.y)*SIZE/2-t)/canvas.height;
 canvas.ok=1;canvas.model3d=true;frames.set(k,canvas);trim(frames,MAX_FRAMES);
}
function pump(){if(busy)return;busy=true;requestAnimationFrame(()=>{
 busy=false;if(!enabled||failed)return;const item=wanted.shift();if(!item)return;
 try{if(!cachedFrame(item.k))render(item.id,item.deg,item.k,item.phase)}catch(e){reset(e);return}
 if(wanted.length)pump();
})}
function frame(id,heading,visual=null){if(!enabled||failed||!manifest?.has(id))return null;
 const budget=rowBudget();if(budget!==lastRowBudget){lastRowBudget=budget;trimRows();}
 id=visualModelKey(id,visual?.sailRig);const deg=((Math.round(heading/STEP)*STEP%360)+360)%360,v=models.get(id);
 const phase=v?.oars&&visual?.moving?Math.floor((((Number(visual.time)||0)*.00078)%1+1)%1*OAR_PHASES):-1,k=key(id,deg,phase);
 const exact=getFrame(k);if(exact)return exact;
 if(!v){load(id)}else{const queue=(p)=>{const q=key(id,deg,p);if(!cachedFrame(q)&&!wanted.some(o=>o.k===q)){while(wanted.length>=(v.oars?rowQueueLimit():24))wanted.shift();wanted.push({id,deg,k:q,phase:p});pump();}};if(phase>=0)queue(-1);queue(phase);}
 if(phase>=0){for(const d of [-1,1,-2,2]){const n=getFrame(key(id,deg,(phase+d+OAR_PHASES)%OAR_PHASES));if(n)return n;}}
 for(const d of [0,STEP,-STEP,2*STEP,-2*STEP]){const n=getFrame(key(id,deg+d));if(n)return n}
 return null;
}
// The cinematic uses this same loaded model and renderer, separately cached. No gameplay waits or camera changes.
function broadside(id,side,needPorts=false,rig=null){
 if(!enabled||failed||!renderer)return null;const ports=BROADSIDE_PORTS[id]?.[side]||[];if(needPorts&&!ports.length)return null;if(side!=='port'&&side!=='starboard')return null;
 const modelKey=visualModelKey(id,rig),k=modelKey+':'+side,ready=refresh(broadFrames,k);if(ready)return needPorts&&!ready.anchors.length?null:ready;const v=refresh(models,modelKey);if(!v||!renderer||!enabled||failed)return null;
 const size=512,prior=root.children.slice(),oldRotation=v.pivot.rotation.clone(),oldPosition=camera.position.clone(),oldQuaternion=camera.quaternion.clone(),oldOars=v.oars?.group.visible;
 try{if(v.oars)v.oars.group.visible=false;root.clear();v.pivot.rotation.y=v.baseYaw-(side==='port'?Math.PI:0);root.add(v.pivot);renderer.setSize(size,size,false);
  const target=v.h*.46;camera.position.set(0,target+.28,3.2);camera.lookAt(0,target,0);camera.updateMatrixWorld(true);renderer.render(scene,camera);
  const raw=document.createElement('canvas');raw.width=raw.height=size;const rx=raw.getContext('2d',{willReadFrequently:true});rx.drawImage(renderer.domElement,0,0);
  const data=rx.getImageData(0,0,size,size).data;let l=size,r=-1,t=size,b=-1;for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(data[(y*size+x)*4+3]>8){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
  if(r<=l||b<=t)return null;l=Math.max(0,l-2);t=Math.max(0,t-2);r=Math.min(size-1,r+2);b=Math.min(size-1,b+2);
  const image=document.createElement('canvas');image.width=r-l+1;image.height=b-t+1;image.getContext('2d').drawImage(raw,l,t,image.width,image.height,0,0,image.width,image.height);
  const anchors=ports.map(([x,y])=>[x/100,y/100]).filter(([x,y])=>{const px=l+Math.round(x*(image.width-1)),py=t+Math.round(y*(image.height-1));if(data[(py*size+px)*4+3]>8)return true;let around=0;for(const [dx,dy] of [[-4,0],[4,0],[0,-4],[0,4],[-3,-3],[3,-3],[-3,3],[3,3]]){const xx=px+dx,yy=py+dy;if(xx>=0&&yy>=0&&xx<size&&yy<size&&data[(yy*size+xx)*4+3]>8)around++;}return around>=4;});if(needPorts&&!anchors.length)return null;
  const out={image,anchors,side,id,model3d:true};broadFrames.set(k,out);trim(broadFrames,12);return out;
 }catch(e){console.warn('Optional naval broadside image unavailable',id);return null;}
 finally{if(v.oars)v.oars.group.visible=oldOars;root.clear();v.pivot.rotation.copy(oldRotation);for(const child of prior)root.add(child);camera.position.copy(oldPosition);camera.quaternion.copy(oldQuaternion);camera.updateMatrixWorld(true);try{renderer.setSize(SIZE,SIZE,false)}catch(_){}}
}
function clear(){failedVariants.clear();wanted.length=0;frames.clear();rowFrames.clear();broadFrames.clear();hullFrames.clear();for(const v of models.values())disposeScene(v.pivot);models.clear();root?.clear();}
window.JVSHIP3D={frame,broadside,clear,get enabled(){return enabled&&!failed},setEnabled(v){enabled=!!v&&!failed;if(!enabled)clear()},status(){return {enabled:enabled&&!failed,models:models.size,frames:frames.size,rowFrames:rowFrames.size,rowBytes:rowBytes(),rowBudget:rowBudget(),queued:wanted.length}}};
