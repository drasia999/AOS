/* Coarse ETOPO1 relief ONLY. Original water/fog/shore proof is authoritative.
 * NOAA citation and exact source/index SHA are in assets/visual-dem10/index.json.
 * No per-frame loading; caller requests a snapshot at a coast-region rebuild. */
export const DEM_RADIUS=4.125,DEM_VISIBLE_MAX=4,DEM_CACHE_MAX=8,DEM_RAW_BYTES=16+91*91*2;
const INDEX_SHA='b2ce7a14d1271e74e20382c8f74c92e892168fc1b9f88a36455f45c1d570e743',BASE='assets/visual-dem10/';
const mod=(x,n)=>((x%n)+n)%n,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function tileAt(lon,lat){
 if(!Number.isFinite(lon)||!Number.isFinite(lat)||lat<-90||lat>90)return null;
 lon=mod(lon+180,360)-180;
 return {i:Math.min(23,Math.floor((lon+180)/15)),j:Math.min(11,Math.floor((lat+90)/15)),lon,lat};
}
export function requiredTiles(lon,lat,radius=DEM_RADIUS){
 const p=tileAt(lon,lat);if(!p||!Number.isFinite(radius)||radius<0||radius>7.5)return [];
 const keys=[];for(let j=Math.max(0,Math.floor((lat-radius+90)/15));j<=Math.min(11,Math.floor((lat+radius+90)/15));j++)
  for(let i=Math.floor((p.lon-radius+180)/15);i<=Math.floor((p.lon+radius+180)/15);i++){const k=mod(i,24)+'_'+j;if(!keys.includes(k))keys.push(k);}
 return keys.length<=DEM_VISIBLE_MAX?keys:[];
}
export function decodeDem(raw,expectI,expectJ){
 const v=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
 if(v.byteLength!==DEM_RAW_BYTES||v.getUint32(0)!==0x44454d31||v.getUint16(4,true)!==expectI||v.getUint16(6,true)!==expectJ||v.getUint16(8,true)!==91||v.getUint16(10,true)!==91||v.getUint16(12,true)!==10||v.getUint16(14,true)!==7)throw Error('DEM malformed');
 return v;
}
export function sampleCached(cache,lon,lat){
 const q=tileAt(lon,lat);if(!q)return null;const v=cache.get(q.i+'_'+q.j);if(!v)return null;
 const u=(q.lon+180)*6-q.i*90,w=(q.lat+90)*6-q.j*90,x=clamp(Math.floor(u),0,89),y=clamp(Math.floor(w),0,89),a=clamp(u-x,0,1),b=clamp(w-y,0,1),read=(i,j)=>v.getInt16(16+2*(j*91+i),true);
 const h0=read(x,y),h1=read(x+1,y),h2=read(x,y+1),h3=read(x+1,y+1);if(h0===32767||h1===32767||h2===32767||h3===32767)return null;
 return (h0*(1-a)+h1*a)*(1-b)+(h2*(1-a)+h3*a)*b;
}
// Preserve the exact former detail mapping where weight is full or coarse
// unavailable. Coarse height is never passed into water/route classification.
// Apply damping from original dry-node distance to the shore, before blending
// residual coarse with the existing detailed ETOPO box. No hard time/height caps
// affect navigation; the 18-unit visual relief cap is inherited.
export function visualDryHeight(raw,shore,detail,coarse){
 const hasDetail=detail&&Number.isFinite(detail.value),mapped=v=>.035+Math.min(18,Math.max(0,v)/170),weight=hasDetail?clamp(detail.weight||0,0,1):0;
 if(!Number.isFinite(coarse)){const old=hasDetail?mapped(detail.value):raw;return raw+(old-raw)*(detail?.weight||0);}
 const t=clamp((shore-1)/3.5,0,1),fade=t*t*(3-2*t),coarseHeight=.09+(Math.max(.09,mapped(coarse))-.09)*fade;
 if(!hasDetail)return coarseHeight;if(weight===1)return mapped(detail.value);return coarseHeight+(mapped(detail.value)-coarseHeight)*weight;
}
const shaHex=async bytes=>Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
export function createVisualDemCache({fetcher=(...a)=>fetch(...a),now=()=>Date.now(),digest=shaHex,decompress=async b=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}={}){
 let index=null,indexPending=null,indexRetryAt=0,clock=0,requests=0,failures=0;
 const cache=new Map(),pending=new Map(),failed=new Map();
 async function boundedBytes(url,max){const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),4000);try{const r=await fetcher(url,{signal:ctl.signal});if(!r.ok)throw Error('DEM HTTP');const len=Number(r.headers?.get?.('content-length'));if(Number.isFinite(len)&&len>max)throw Error('DEM oversized');const bytes=await r.arrayBuffer();if(bytes.byteLength>max)throw Error('DEM oversized');return bytes;}finally{clearTimeout(timer);}}
 function indexGet(){
  if(index)return Promise.resolve(index);if(indexPending)return indexPending;if(now()<indexRetryAt)return Promise.resolve(null);
  indexPending=(async()=>{try{requests++;const b=await boundedBytes(BASE+'index.json',100000);if(await digest(b)!==INDEX_SHA)throw Error('DEM index SHA');const q=JSON.parse(new TextDecoder().decode(b));
   if(q.id!=='NOAA-ETOPO1-ice-surface-10arcmin-visual-v1'||q.nx!==24||q.ny!==12||q.node_width!==91||q.node_height!==91||q.tile_span_deg!==15||q.tiles.length!==288)throw Error('DEM index shape');
   const map=new Map();for(const x of q.tiles){const k=x.i+'_'+x.j;if(!Number.isInteger(x.i)||x.i<0||x.i>=24||!Number.isInteger(x.j)||x.j<0||x.j>=12||map.has(k)||x.file!==k+'.dem.gz'||!Number.isInteger(x.bytes)||x.bytes<=0||x.bytes>16000||x.rawBytes!==DEM_RAW_BYTES||!/^[0-9a-f]{64}$/.test(x.sha256))throw Error('DEM tile manifest');map.set(k,x);}
   index=map;return index;
  }catch(_){failures++;indexRetryAt=now()+30000;return null;}finally{indexPending=null;}})();return indexPending;
 }
 function trim(){while(cache.size>DEM_CACHE_MAX){let oldest=null;for(const [k,v] of cache)if(!oldest||v.used<oldest[1].used)oldest=[k,v];cache.delete(oldest[0]);}}
 async function loadTile(k,meta){
  if(cache.has(k)){const v=cache.get(k);v.used=++clock;return v.view;}
  if(pending.has(k))return pending.get(k);if(pending.size>=DEM_CACHE_MAX||now()<(failed.get(k)||0))return null;
  const x=meta.get(k);if(!x)return null;const job=(async()=>{try{requests++;const b=await boundedBytes(BASE+x.file,x.bytes);if(b.byteLength!==x.bytes||await digest(b)!==x.sha256)throw Error('DEM tile SHA');
   const view=decodeDem(await decompress(b),x.i,x.j);cache.set(k,{view,used:++clock});failed.delete(k);trim();return view;
  }catch(_){failures++;failed.set(k,now()+30000);while(failed.size>DEM_CACHE_MAX)failed.delete(failed.keys().next().value);return null;}finally{pending.delete(k);}})();
  pending.set(k,job);return job;
 }
 function readyKey(lon,lat){const keys=requiredTiles(lon,lat);return keys.length&&keys.every(k=>cache.has(k))?'dem10:'+keys.join(','):null;}
 function snapshot(lon,lat){
  const keys=requiredTiles(lon,lat),key=readyKey(lon,lat);if(!key)return null;
  const local=new Map();for(const k of keys){const v=cache.get(k);v.used=++clock;local.set(k,v.view);}
  return Object.freeze({key,keys:Object.freeze(keys),bytes:keys.length*DEM_RAW_BYTES,sample:(x,y)=>sampleCached(local,x,y)});
 }
 async function prepare(lon,lat){const keys=requiredTiles(lon,lat);if(!keys.length)return null;const old=snapshot(lon,lat);if(old)return old;const meta=await indexGet();if(!meta)return null;
  await Promise.all(keys.map(k=>loadTile(k,meta)));return snapshot(lon,lat);}
 return Object.freeze({prepare,snapshot,readyKey,status:()=>({cache:cache.size,pending:pending.size,bytes:cache.size*DEM_RAW_BYTES,requests,failures,visibleMax:DEM_VISIBLE_MAX,cacheMax:DEM_CACHE_MAX,radius:DEM_RADIUS})});
}
export const visualDem=createVisualDemCache();
