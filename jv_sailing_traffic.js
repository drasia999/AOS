import {visualYawFix} from './jv_sailing_oars_plus.js?v=sea3d1';
// Read-only regional encounter presentation. No game, NPC, fleet, save or encounter mutation.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(...a)=>a.every(Number.isFinite);
const RAD=Math.PI/180;
export function trafficLimits(mobile){return mobile?{visible:3,cache:5,pending:1,range:100}:{visible:6,cache:8,pending:2,range:156};}
export function collectTraffic({state,npcs=[],fleets=[],visibleAt,regionAt,project,shipLength,ships={},cameraPoint,playerPoint,radius=27,mobile=false}){
 if(!state||state.inPort!=null||state.oceanFree||state.oceanRun||typeof visibleAt!=='function'||typeof regionAt!=='function')return [];
 const range=Math.min(trafficLimits(mobile).range,Math.max(68,radius*1.65+24)),out=[],seen=new Set();
 function add(ref,id,lon,lat,head,kind,nat,label){
  if(!ref||typeof ref!=='object'||seen.has(ref)||!ships[id]||!finite(lon,lat,head))return;
  if(!regionAt(lon,lat)||!visibleAt(lon,lat))return;
  const [x,z]=project(lon,lat),distance=Math.hypot(x-playerPoint[0],z-playerPoint[1]);
  if(!finite(x,z,distance)||distance>range)return;
  const length=clamp(Number(shipLength(id))||8.7,6.3,11.2);
  // Do not displace an overlapping contact just to make it visible.
  if(distance<Math.max(2.5,length*.30+2.0))return;
  const ndc=cameraPoint(x,z);if(!ndc||!finite(ndc.x,ndc.y,ndc.z)||ndc.z<-1||ndc.z>1||Math.abs(ndc.x)>1.32||Math.abs(ndc.y)>1.28)return;
  seen.add(ref);out.push({ref,id,lon,lat,x,z,head,kind,nat,label,length,distance,screen:ndc});
 }
 for(const n of npcs){
  if(!n||!['m','p','g'].includes(n.k))continue;
  const nat=String(n.nat||''),name=ships[n.id]?.ko||n.id,kind=n.qid?'quest':n.k==='p'?'pirate':n.k==='g'?'guard':'merchant';
  const label=n.qid?String(n.qname||nat+' '+name):kind==='guard'?nat+' '+String(n.home||'')+' 수비함':kind==='pirate'?(nat||'검은 닻')+' '+name:nat+' '+name;
  add(n,n.id,n.lon,n.lat,n.head,kind,nat,label.trim());
 }
 for(const v of fleets){
  if(!v?.f||!v.ll)continue;const id=v.f.sh?.[0]?.id;
  add(v.f,id,v.ll[0],v.ll[1],v.head,'delegated','우리 편대',String(v.f.n||'우리 편대'));
 }
 return out.sort((a,b)=>a.distance-b.distance);
}
// Same heading convention as the player: 0 degrees north (-Z), 90 east (+X).
export function trafficYaw(head){return Math.PI/2-head*RAD;}
export function footprintScale(c,wetAt,ratios={length:1,beam:.45},margin=0){
 if(!wetAt(c.x,c.z))return 0;
 const h=c.head*RAD,fx=Math.sin(h),fz=-Math.cos(h),sx=Math.cos(h),sz=Math.sin(h);
 // Test the true visual envelope without moving the center. Shrink a display hull
 // if it occupies both water and shore; if that is still unsafe, omit rather than clip land.
 for(const sc of [1,.84,.70]){
  const a=c.length*ratios.length*sc*.50+margin,b=c.length*ratios.beam*sc*.50+margin;
  let ok=true;
  for(const [u,v]of [[-1,0],[1,0],[0,-1],[0,1],[-.78,-1],[-.78,1],[.78,-1],[.78,1]]){
   if(!wetAt(c.x+fx*a*u+sx*b*v,c.z+fz*a*u+sz*b*v)){ok=false;break;}
  }
  if(ok)return sc;
 }
 return 0;
}
// Match the existing ship fit/axis/yaw convention, without moving model origin to the coastline.
export function fitTrafficModel(T,scene,meta){
 const box=new T.Box3().setFromObject(scene),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3()),max=Math.max(size.x,size.y,size.z);
 if(!finite(max,size.x,size.y,size.z)||max<=.0001)throw Error('empty traffic mesh');
 const factor=8.7/max;
 const fit=new T.Group();fit.add(scene);fit.scale.setScalar(factor);fit.position.set(-center.x*factor,-box.min.y*factor-.62,-center.z*factor);
 const pivot=new T.Group();pivot.add(fit);pivot.rotation.y=(size.z>size.x?Math.PI/2:0)+(Number(meta.yawDegrees)||0)*RAD+visualYawFix(meta.id);
 return {pivot,ratios:{length:Math.max(size.x,size.z)/max,beam:Math.min(size.x,size.z)/max},height:Math.max(1,size.y*factor)};
}
function disposeTree(root){
 const geo=new Set(),mats=new Set(),textures=new Set();
 root.traverse(o=>{if(o.isMesh){if(o.geometry)geo.add(o.geometry);for(const m of [].concat(o.material||[]))if(m){mats.add(m);for(const x of Object.values(m))if(x?.isTexture)textures.add(x);}}});
 for(const q of geo)q.dispose?.();for(const q of mats)q.dispose?.();for(const q of textures)q.dispose?.();
}
export function createSailingTraffic({T,world,labelParent,loadModel,loadManifest=()=>fetch('assets/ships/models/manifest.json').then(r=>{if(!r.ok)throw Error('traffic manifest '+r.status);return r.json();})}){
 const layer=new T.Group();layer.name='Authoritative regional sea traffic';world.add(layer);
 const labels=labelParent.ownerDocument.createElement('div');labels.className='jv-sailing-traffic-labels';labels.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:3';labelParent.append(labels);
 const cache=new Map(),entries=new Map();let manifest=null,manifestPending=null,manifestRetry=0,generation=0,pending=0,owner=null,lastRegion=null,footprints=new WeakMap();
 const stats={visible:0,contacts:0,pending:0,cached:0,ships:[],mode:'regional',source:'JV.npcs + JV.flVis (read-only)'};
 const color={merchant:'#5f452a',guard:'#17457b',pirate:'#631d1c',quest:'#80251e',delegated:'#205739'};
 function changeOwner(s){if(owner!==s||lastRegion!==s?.sea){clear();owner=s;lastRegion=s?.sea;}}
 function remove(ref,e){layer.remove(e.root);e.label.remove();entries.delete(ref);}
 function clear(){for(const [ref,e]of entries)remove(ref,e);generation++;footprints=new WeakMap();owner=null;lastRegion=null;stats.visible=stats.contacts=0;stats.ships=[];}
 function evict(limit){
  const used=new Set([...entries.values()].map(e=>e.id));
  for(const [id,v]of [...cache].sort((a,b)=>a[1].used-b[1].used)){
   if(cache.size<=limit)break;if(v.wait||used.has(id))continue;cache.delete(id);if(v.asset)disposeTree(v.asset.pivot);
  }
 }
 function manifestReady(now){
  if(manifest)return true;
  if(!manifestPending&&now>=manifestRetry){manifestPending=Promise.resolve().then(loadManifest).then(m=>{if(!Array.isArray(m?.models))throw Error('invalid traffic manifest');manifest=m.models;}).catch(()=>{manifestRetry=performance.now()+15000;}).finally(()=>manifestPending=null);}
  return false;
 }
 function getAsset(id,now,lim){
  let e=cache.get(id);if(e){e.used=now;if(e.asset)return e.asset;if(e.wait||now<(e.retry||0))return null;cache.delete(id);}
  if(!manifestReady(now)||pending>=lim.pending)return null;
  const meta=manifest.find(m=>m.id===id);if(!meta)return null;
  const token=generation;e={used:now,wait:true};cache.set(id,e);pending++;
  Promise.resolve().then(()=>loadModel(meta)).then(g=>{
   const scene=g?.scene||g;if(!scene)throw Error('missing model scene');
   const asset=fitTrafficModel(T,scene,meta);
   // All loading happens into cache, never directly into a live scene (old mission cannot pop in).
   if(cache.get(id)!==e){disposeTree(asset.pivot);return;}e.asset=asset;e.loadedGeneration=token;
  }).catch(()=>{e.retry=performance.now()+15000;}).finally(()=>{pending--;e.wait=false;evict(lim.cache);});
  return null;
 }
 function addEntry(c,asset){
  const root=new T.Group(),mesh=asset.pivot.clone(true);root.add(mesh);root.name='Sea contact '+c.id;layer.add(root);
  const label=labels.ownerDocument.createElement('div');label.style.cssText='position:absolute;display:none;pointer-events:none;transform:translate(-50%,-100%);white-space:nowrap;max-width:160px;overflow:hidden;text-overflow:ellipsis;padding:2px 5px;border-radius:4px;border:1px solid #d0b77b;color:#fff3d8;text-shadow:0 1px 2px #000;font:600 11px system-ui;box-shadow:0 1px 3px #0006';labels.append(label);
  const e={id:c.id,root,mesh,label,asset};entries.set(c.ref,e);return e;
 }
 function checkedFootprint(c,asset,opts){
  const {wetAt,now,wetToken}=opts;if(!wetAt(c.x,c.z))return 0;
  const prior=footprints.get(c.ref),rot=prior?Math.abs(((c.head-prior.head+540)%360)-180):360;
  if(prior&&prior.asset===asset&&prior.wetToken===wetToken&&now-prior.at<200&&rot<2&&Math.abs(c.length-prior.length)<.05&&Math.hypot(c.x-prior.x,c.z-prior.z)<.15)return prior.fit;
  const fit=footprintScale(c,wetAt,asset?.ratios||{length:1,beam:.45},.35);
  footprints.set(c.ref,{asset,wetToken,at:now,x:c.x,z:c.z,head:c.head,length:c.length,fit});return fit;
 }
 function update(opts){
  const {state:s,camera,now,mobile,wetAt,waveAt}=opts;changeOwner(s);
  const lim=trafficLimits(mobile);stats.pending=pending;stats.cached=cache.size;
  if(!s||s.inPort!=null||s.oceanFree||s.oceanRun||opts.hidden){clear();stats.mode='hidden';return stats;}
  stats.mode='regional';camera.updateMatrixWorld?.();const projected=(x,z)=>new T.Vector3(x,1.1,z).project(camera);
  let candidates=[];try{candidates=collectTraffic({...opts,cameraPoint:projected});}catch(_){clear();return stats;}
  stats.contacts=candidates.length;const selected=[];
  for(const c of candidates){
   if(selected.length>=lim.visible)break;
   // Nearby contacts that actually share the same visual footprint are not pushed apart.
   if(selected.some(q=>Math.hypot(c.x-q.x,c.z-q.z)<Math.max(2.5,(c.length+q.length)*.22)))continue;
   if(!wetAt(c.x,c.z))continue;const prior=entries.get(c.ref),asset=prior?.id===c.id?prior.asset:getAsset(c.id,now,lim);
   const fit=checkedFootprint(c,asset,opts);if(!fit)continue;
   selected.push({...c,fit,asset});
  }
  const keep=new Set(selected.filter(c=>c.asset).map(c=>c.ref));for(const [ref,e]of entries)if(!keep.has(ref)||selected.find(c=>c.ref===ref)?.id!==e.id)remove(ref,e);
  stats.ships=[];const usedLabel=[];
  for(const c of selected){
   if(!c.asset)continue;let e=entries.get(c.ref)||addEntry(c,c.asset);const sc=c.length/8.7*c.fit;
   e.root.position.set(c.x,.12+(Number(waveAt(c.x,c.z))||0),c.z);e.root.rotation.set(0,trafficYaw(c.head),0,'YXZ');e.root.scale.setScalar(sc);
   e.label.textContent=c.label;e.label.style.backgroundColor=color[c.kind]||color.merchant;
   const p=new T.Vector3(c.x,e.root.position.y+c.asset.height*sc+.6,c.z).project(camera);
   const lx=(p.x+1)*.5*labels.clientWidth,ly=(1-p.y)*.5*labels.clientHeight;
   const onScreen=finite(lx,ly,p.z)&&p.z>-1&&p.z<1&&Math.abs(p.x)<.91&&Math.abs(p.y)<.88&&!usedLabel.some(q=>Math.abs(lx-q[0])<105&&Math.abs(ly-q[1])<23);
   e.label.style.display=onScreen?'block':'none';if(onScreen){usedLabel.push([lx,ly]);e.label.style.left=lx+'px';e.label.style.top=ly+'px';}
   stats.ships.push({id:c.id,kind:c.kind,nat:c.nat,label:c.label,lon:c.lon,lat:c.lat,x:c.x,z:c.z,head:c.head,yaw:trafficYaw(c.head),length:c.length*c.fit});
  }
  stats.visible=entries.size;stats.pending=pending;stats.cached=cache.size;evict(lim.cache);return stats;
 }
 return {update,clear,dispose(){clear();for(const v of cache.values())if(v.asset)disposeTree(v.asset.pivot);cache.clear();labels.remove();world.remove(layer);},status:()=>({...stats,ships:stats.ships.slice()})};
}
