// Arrival files ahead of time r2 (2027-01-01). 짱쌤 from DAOL ACADEMY
// While the ship is still at sea near a port that has a 3D harbour, the files of that one coast are fetched into the browser cache, three at a time
// and only when the game is idle. Once they are in and the harbour is close, the 3D view is asked to rehearse that shore out of sight. Nothing is read into the save, and a failure is silent.
(()=>{
 const H='assets/harbor3d/',B=H+'boats/moored_',EAST=['jounseon','hyeopseon','kobaya','fuchuan'],FAR=['harbor_coralstone','harbor_mudbrick','harbor_tiles_europe','harbor_bark'];
 const COAST={'부산포':EAST,'히라도':EAST,'천주':EAST,'믈라카':['jong','prau'],'호르무즈':['sambuk','dhow'],'베르겐':['cog'],'베네치아':['galley','caravel'],'킬와':['dhow'],'캘리컷':['sambuk','dhow']};
 const BASE=['harbor_plaster','harbor_wood','harbor_tiles_east','harbor_brick','harbor_ashlar','harbor_thatch'].map(f=>H+f+'.webp?v=1');
 const LAND=['tree_broad','tree_pine','tree_palm','tree_broad_branch','tree_pine_branch','rock','ground_grass','ground_tropical','ground_sand','ground_road','ground_stone','ground_arid'].map(f=>'assets/coastal3d/'+f+'.webp?v=1');
 const done=new Set(),state={ports:[],files:0,bytes:0,failed:0,rest:0};let busy=false,kit=[],lost=0,rests=0;const tries=new Map(),miss=()=>{state.failed++;if(++lost>=5){lost=0;state.rest=Date.now()+Math.min(300000,15000*2**rests++);}}; // after five failures it rests for a while and then tries again
 const low=()=>Math.min(innerWidth,innerHeight)<=600||innerWidth<=768||matchMedia('(pointer: coarse)').matches; // a busy chart on a small device leaves no idle time at all, so the waits are bounded
 const idle=()=>new Promise(r=>window.requestIdleCallback?requestIdleCallback(r,{timeout:200}):setTimeout(r,120));
 const three=async next=>{let ok=true;await Promise.all([0,1,2].map(async()=>{while(ok){const job=next();if(!job)return;if(!free()){ok=false;return;}await idle();if(await job()===false)ok=false;}}));return ok;};
 const free=()=>{const j=window.JV,s=j?.S;return !!s&&s.inPort==null&&j.scene==='sea'&&!document.hidden&&!window.JVARRIVE?.busy;};
 // A line that stops answering for ten seconds is let go, so one silent file never holds the other harbours back. A slow line that keeps sending is left alone.
 const STALL=10000,stalled=url=>Object.assign(Error('no answer '+url),{stall:true});
 async function get(url,text){const c=new AbortController();let t,hush=false;const alive=()=>{clearTimeout(t);t=setTimeout(()=>{hush=true;c.abort();},STALL);};alive();
  try{const r=await fetch(url,{priority:'low',signal:c.signal});if(!r.ok)throw Error(url);const rd=r.body.getReader(),dec=text?new TextDecoder():null;let out='',n=0;for(;;){alive();const q=await rd.read();if(q.done)break;n+=q.value.byteLength;if(dec)out+=dec.decode(q.value,{stream:true});}state.files++;state.bytes+=n;return dec?out+dec.decode():null;}
  catch(e){throw hush?stalled(url):e;}finally{clearTimeout(t);}}
 const soon=p=>{let t;return Promise.race([p,new Promise((_,no)=>{t=setTimeout(()=>no(stalled('coast')),STALL);})]).finally(()=>clearTimeout(t));};
 const again=new Map(); // harbours given up with files missing: looked at once more later, less and less often
 // The scene's own modules, found by following their import lines, so the names never need a second list.
 async function modules(root){const seen=new Set([new URL(root,location.href).href]),todo=[...seen],map=JSON.parse(document.querySelector('script[type=importmap]')?.textContent||'{}').imports||{};while(todo.length){const wave=todo.splice(0);if(!await three(()=>{const u=wave.shift();return u&&(async()=>{const src=await get(u,true);if(/\/jv_coast_kit\.js/.test(u)){const v=src.match(/REV='([^']+)'/)?.[1];kit=v?['HY1430_atlas.webp',...[...src.matchAll(/file:'([^']+)'/g)].flatMap(m=>[m[1]+'_lod0.glb',m[1]+'_lod1.glb'])].map(f=>'assets/coast_kit/'+f+'?v='+v):[];}
  for(const m of src.matchAll(/(?:^|[;\n}])\s*(?:import|export)\s*(?:[\w$*{][^'"`;]*?from\s*)?['"]([^'"\n]+)['"]/g)){let n=m[1];if(!/^[./]/.test(n)){const k=Object.keys(map).find(k=>k===n||k.endsWith('/')&&n.startsWith(k));if(!k)continue;n=new URL(map[k]+n.slice(k.length),location.href).href;}else n=new URL(n,u).href;if(!seen.has(n)&&n.startsWith(location.origin)){seen.add(n);todo.push(n);}}});}))return false;}return true;}
 async function warm(port,root){const ko=port.ko;busy=true;try{if(!window.JVSAILDEPTH&&!done.has('@')){if(!await modules(root))return;done.add('@');}
   const far=!EAST.includes(COAST[ko][0]),list=[...BASE,...LAND,...(Math.abs(port.lat)<27?['assets/coastal3d/tree_mangrove.webp?v=1']:[]),...kit,...(far?['pc/jv_harbor_far.js?v=4','pc/jv_harbor_far2.js?v=2',...FAR.map(f=>H+f+'.webp?v=1')]:[]),...COAST[ko].map(b=>B+b+'.glb?v=1')];
   const left=list.filter(f=>!done.has(f));if(!await three(()=>{const f=left.shift();return f&&(async()=>{try{await get(f);done.add(f);}catch(e){miss();return !e?.stall&&Date.now()>=state.rest;}});}))return;
   await soon(Promise.resolve(window.JVCOASTVECTOR?.prefetch?.(port.lon,port.lat,true)));await ship();const n=(tries.get(ko)||0)+1;tries.set(ko,n);if(list.some(f=>!done.has(f))&&n<3)return; /* something is still missing: once more at the next look */const gone=list.some(f=>!done.has(f));if(!gone)rests=0;done.add(ko);if(!state.ports.includes(ko))state.ports.push(ko);if(gone){const k=again.get(ko)||0;again.set(ko,k+1);setTimeout(()=>{done.delete(ko);tries.delete(ko);},Math.min(600000,60000*2**k));}else again.delete(ko);}catch{miss();}finally{busy=false;}}
 // the model of the ship being sailed, as the 3D view asks for it
 async function ship(){const s=JV.S,id=s.fleet?.[0]?.id||s.ship,m=JSON.parse(await get('assets/ships/models/manifest.json?v=legend-data1',true)),f=m.models.find(q=>q.id===id)?.file;if(f&&free()&&!done.has(f)){await get('assets/ships/models/'+f);done.add(f);}}
 const turn=()=>new Promise(r=>window.requestIdleCallback?requestIdleCallback(r,{timeout:low()?14:30}):setTimeout(r,low()?14:24));
 const away=p=>{const s=JV.S,c=Math.max(.2,Math.cos(s.lat*Math.PI/180));return Math.hypot((((p.lon-s.lon+540)%360+360)%360-180)*c,p.lat-s.lat);};
 let trying=false;async function rehearse(){if(trying||navigator.deviceMemory<4)return;const near=JV.PORTS.filter(p=>done.has(p.ko)&&COAST[p.ko]).map(p=>[p,away(p)]).sort((a,b)=>a[1]-b[1])[0];if(!near||near[1]>2){window.JVSAILDEPTH?.dropRehearsal?.();return;}if(near[1]>1.2)return;
  trying=true;try{if(!window.JVSAILDEPTH)await import(window.JVARRIVE.module);if(free())await window.JVSAILDEPTH?.rehearse?.(near[0],turn);}catch{miss();}finally{trying=false;}}
 const letGo=()=>{const s=window.JV?.S;if(!trying&&s&&s.inPort==null&&!JV.PORTS.some(p=>COAST[p.ko]&&away(p)<=2))window.JVSAILDEPTH?.dropRehearsal?.();}; // far from every finished harbour nothing is kept, whatever the line is like
 function look(){letGo();if(busy||Date.now()<state.rest||!free())return;const n=navigator.connection;if(n?.saveData||/2g/.test(n?.effectiveType||''))return;
  void rehearse();const s=JV.S,c=Math.max(.2,Math.cos(s.lat*Math.PI/180));let best=null;for(const p of JV.PORTS){if(!COAST[p.ko]||done.has(p.ko))continue;const d=Math.hypot((((p.lon-s.lon+540)%360+360)%360-180)*c,p.lat-s.lat);if(d<4&&(!best||d<best[1]))best=[p,d];}
  if(best)void warm(best[0],window.JVARRIVE?.module);}
 setInterval(look,3000);window.JVARRIVALWARM={status:()=>({...state,busy})};
})();
