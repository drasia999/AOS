/* Visual-only exact Hyeopseon sail alternate and bounded cloth/batten/mast flex. No gameplay state writes. */
import './jv_ship_rig_catalog.js?v=5';
import {shapeTriangle} from './jv_ship_triangle.js?v=5';
import {dropLoose} from './jv_ship_scraps.js?v=5';
const ID='hyeopseon';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),smooth=(lo,hi,x)=>{const t=clamp((x-lo)/(hi-lo),0,1);return t*t*(3-2*t);};
export function sailRequest(s,selected=0,id){const record=s?.fleet?.[selected]||s?.fleet?.[0]||{id:s?.ship};const ship=id||record.id||s?.ship||'',legend=globalThis.JVLEGENDSHIPS?.rig(ship),known=globalThis.JVSHIPRIGCATALOG?.[ship]||legend,native=known?.native||null,rig=legend?.native||globalThis.JVSHIPRIGOF(record.id===ship?record:{id:ship}),alternate=known?.alternates?.[rig]||null,supported=native===rig||!!alternate;return {id:ship,rig,native,alternate,supported,key:ship+':'+rig};}
export function sailFile(request,meta){const a=request.alternate;return a&&!a.made&&meta?.file===a.base?a.file:meta?.file;}
export function sailRendered(request,meta,file){return request.alternate&&file===request.alternate.file&&file!==meta.file?request.rig:request.native||'original';}
/** 원화 파일이 따로 없는 삼각돛은 읽은 모형의 돛을 좁혀 만든다. 만들었으면 true. 모형 파일은 그대로다. */
export function shapeSail(T,g,request,meta){const made=makeTriangle(T,g,request,meta);
 // 돛 원화가 따로 있는 배는 다른 모형을 읽었을 수 있어 건너뛴다.
 if(!request.alternate||request.alternate.made)try{dropLoose(T,g,request.id,made);}catch(e){console.warn('Loose rigging kept.',request.id,e);}return made;}
function makeTriangle(T,g,request,meta){const a=request.alternate;if(!a?.made||request.rig!=='triangle')return false;try{return !!shapeTriangle(T,g,request.id,meta?.yawDegrees);}catch(e){console.warn('Triangle sail shape unavailable; keeping square sail.',request.id,e);return false;}}
export function sailStatus(request,rendered,reason=''){return {id:request.id,requested:request.rig,native:request.native,rendered,supported:request.supported,fallback:request.rig!==rendered,reason};}
const rigName=r=>r==='triangle'?'삼각돛':r==='square'?'사각돛':r==='mixed'?'혼합돛':'기존 돛';
export function sailCaption(s){if(!s)return '';if(!s.fallback)return ' · '+rigName(s.rendered);if(s.reason)return ' · '+rigName(s.requested)+' 원화 불러오기 실패 ('+rigName(s.rendered)+')';return ' · '+rigName(s.requested)+' 성능 적용 · 원화 준비 중 ('+rigName(s.rendered)+')';}
export function stableSailBounds(T,request,rendered,box){const a=request.alternate;if(!a||a.made||rendered!==request.rig)return box;
 const ok=a.boundAxes.every(i=>Math.abs(box.min.getComponent(i)-a.refMin[i])<.001&&Math.abs(box.max.getComponent(i)-a.refMax[i])<.001);if(!ok)throw Error('Alternate sail model bounds mismatch');return new T.Box3(new T.Vector3(...a.refMin),new T.Vector3(...a.refMax));}
export function sailWeights(x,y,z){if(y<=-.19)return [0,0];const mast=smooth(-.19,.42,y),cloth=smooth(-.19,-.15,y)*(1-smooth(.355,.40,y))*(1-smooth(.09,.21,Math.abs(z+.01)))*smooth(.015,.035,Math.abs(x));return [mast,cloth];}
export function buildSailMotion(base,scale,offset,{rig='square'}={}){
 // All deformation in original model coordinates; exact hull region below -.19 untouched.
 // Upper mast/standing rig flexes continuously from a fixed base; cloth and adjacent battens have small, smooth trim/billow.
 const out=new Float32Array(base),world=new Float32Array(base.length),active=[];
 for(let i=0;i<base.length;i+=3){const x=base[i]*scale[0]+offset[0],y=base[i+1]*scale[1]+offset[1],z=base[i+2]*scale[2]+offset[2];world[i]=x;world[i+1]=y;world[i+2]=z;const [mast,cloth]=sailWeights(x,y,z);if(mast||cloth)active.push([i,mast,cloth]);}
 let last=-Infinity,lastTrim=0,lastWind=0;
 function update(now,heading,windTo,windStrength,calm=false){if(!Number.isFinite(now)||!Number.isFinite(heading)||!Number.isFinite(windTo))return false;if(now-last<40&&now>=last)return false;const t=now/1000;const q=clamp(Number.isFinite(windStrength)?windStrength:0,0,1.2)*(calm?.18:1),side=Math.sin(windTo-heading),along=Math.cos(windTo-heading);const dt=last===-Infinity?1:clamp((now-last)/1000,.01,.15);last=now;lastTrim+=(side*q-lastTrim)*Math.min(1,dt*4);lastWind+=(along*q-lastWind)*Math.min(1,dt*4);const sway=.0032*lastTrim+.0011*q*Math.sin(t*2.2),fore=-.0028*lastWind+.0007*q*Math.cos(t*1.9);
  for(const [i,mast,cloth] of active){let x=world[i],y=world[i+1],z=world[i+2];const a=(rig==='triangle'?.10:.075)*lastTrim*cloth,dx=x-.001,dz=z+.026,co=Math.cos(a),si=Math.sin(a),flutter=.0023*q*cloth*Math.sin(t*5.2+y*21+x*17);x=.001+dx*co+dz*si+sway*mast;z=-.026-dx*si+dz*co+fore*mast-.007*lastWind*cloth+flutter;out[i]=(x-offset[0])/scale[0];out[i+2]=(z-offset[2])/scale[2];}
  return true;
 }
 return {positions:out,activeVertices:active.length,update};
}
export function attachSailMotion(T,g,request,rendered){if(request.id!==ID||!['square','triangle'].includes(rendered))return null;
 try{g.updateMatrixWorld(true);const meshes=[];g.traverse(o=>{if(o.isMesh)meshes.push(o)});if(meshes.length!==1)return null;const mesh=meshes[0],geometry=mesh.geometry,position=geometry.getAttribute('position');if(!position||geometry.index?.count!==44997||position.count!==(rendered==='triangle'?13664:13660))return null;
  const e=mesh.matrixWorld.elements,sc=[e[0],e[5],e[10]],off=[e[12],e[13],e[14]];if([e[1],e[2],e[4],e[6],e[8],e[9]].some(x=>Math.abs(x)>1e-5)||sc.some(x=>Math.abs(x-.4997472763)>.001)||off.some(x=>Math.abs(x)>.002))return null;
  const base=new Float32Array(position.count*3);for(let i=0;i<position.count;i++){base[i*3]=position.getX(i);base[i*3+1]=position.getY(i);base[i*3+2]=position.getZ(i);}
  const motion=buildSailMotion(base,sc,off,{rig:rendered});if(motion.activeVertices<1000)return null;const attr=new T.Float32BufferAttribute(motion.positions,3);attr.setUsage(T.DynamicDrawUsage);geometry.setAttribute('position',attr);mesh.frustumCulled=false;
  return {activeVertices:motion.activeVertices,update(now,h,w,p,calm){if(motion.update(now,h,w,p,calm)){attr.array.set(motion.positions);attr.needsUpdate=true;}}};
 }catch(e){console.warn('Localized sail motion unavailable; using exact static model.',e);return null;}}
