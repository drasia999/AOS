/* Visual-only exact Hyeopseon sail alternate and bounded cloth/batten/mast flex. No gameplay state writes. */
const ID='hyeopseon',FILE='hyeopseon-triangle-v2.glb?v=f63044fa7e87',BASE='hyeopseon.glb';
const refMin=[-.17625203728675842,-.44711416959762573,-.49987098574638367],refMax=[.17569255828857422,.44720572233200073,.499623566865921];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),smooth=(lo,hi,x)=>{const t=clamp((x-lo)/(hi-lo),0,1);return t*t*(3-2*t);};
export function sailRequest(s,selected=0,id){const record=s?.fleet?.[selected]||s?.fleet?.[0]||{id:s?.ship};const ship=id||record.id||s?.ship||'';const rig=record.id===ship&&record.sailRig==='triangle'?'triangle':'square',supported=ship===ID;return {id:ship,rig,supported,key:ship+':'+rig};}
export function sailFile(request,meta){return request.supported&&request.rig==='triangle'&&meta?.file===BASE?FILE:meta?.file;}
export function sailStatus(request,rendered,reason=''){return {id:request.id,requested:request.rig,rendered,supported:request.supported,fallback:request.rig==='triangle'&&rendered!=='triangle',reason};}
export function sailCaption(s){if(!s)return '';if(s.rendered==='triangle')return ' · 삼각돛';if(s.fallback)return s.supported?' · 삼각돛 원화 불러오기 실패 (기존 돛)':' · 이 함선의 삼각돛 원화 준비 중';return s.supported?' · 사각돛':'';}
export function stableSailBounds(T,request,rendered,box){if(!request.supported||rendered!=='triangle')return box;
 // The verified V2 GLB preserved exact longitudinal and vertical hull extents. Use original center, not the narrower triangular sail bbox.
 const ok=[1,2].every(i=>Math.abs(box.min.getComponent(i)-refMin[i])<.001&&Math.abs(box.max.getComponent(i)-refMax[i])<.001);if(!ok)throw Error('Triangle model bounds mismatch');return new T.Box3(new T.Vector3(...refMin),new T.Vector3(...refMax));}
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
export function attachSailMotion(T,g,request,rendered){if(!request.supported||!['square','triangle'].includes(rendered))return null;
 try{g.updateMatrixWorld(true);const meshes=[];g.traverse(o=>{if(o.isMesh)meshes.push(o)});if(meshes.length!==1)return null;const mesh=meshes[0],geometry=mesh.geometry,position=geometry.getAttribute('position');if(!position||geometry.index?.count!==44997||position.count!==(rendered==='triangle'?13664:13660))return null;
  const e=mesh.matrixWorld.elements,sc=[e[0],e[5],e[10]],off=[e[12],e[13],e[14]];if([e[1],e[2],e[4],e[6],e[8],e[9]].some(x=>Math.abs(x)>1e-5)||sc.some(x=>Math.abs(x-.4997472763)>.001)||off.some(x=>Math.abs(x)>.002))return null;
  const base=new Float32Array(position.count*3);for(let i=0;i<position.count;i++){base[i*3]=position.getX(i);base[i*3+1]=position.getY(i);base[i*3+2]=position.getZ(i);}
  const motion=buildSailMotion(base,sc,off,{rig:rendered});if(motion.activeVertices<1000)return null;const attr=new T.Float32BufferAttribute(motion.positions,3);attr.setUsage(T.DynamicDrawUsage);geometry.setAttribute('position',attr);mesh.frustumCulled=false;
  return {activeVertices:motion.activeVertices,update(now,h,w,p,calm){if(motion.update(now,h,w,p,calm)){attr.array.set(motion.positions);attr.needsUpdate=true;}}};
 }catch(e){console.warn('Localized sail motion unavailable; using exact static model.',e);return null;}}
