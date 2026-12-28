/* Visual-only use of the game's existing RESOLVE Ecoregions 2017 raster (CC BY 4.0,
 * see BIOME_SOURCES.md). 0 is unknown, not land/water authority. Navigation and
 * geometry never consult this module. No texture allocation or per-frame sampling. */
export const LANDCOVER=Object.freeze([
 null,
 [.285,.55,.22,.85,.03,.22,.08], // tropical moist broadleaf
 [.205,.46,.30,.54,.03,.15,.15], // tropical dry broadleaf
 [.260,.44,.25,.60,.77,.03,.13], // tropical conifer
 [.267,.46,.27,.74,.13,0,.12], // temperate broadleaf
 [.245,.43,.24,.72,.83,0,.18], // temperate conifer
 [.248,.37,.22,.65,.91,0,.13], // boreal
 [.150,.46,.37,.22,.02,.09,.16], // savanna, scattered trees
 [.126,.35,.39,.08,.06,0,.18], // grassland / steppe
 [.205,.37,.32,.17,.03,.08,.09], // flooded grassland (not a water mask)
 [.125,.14,.42,.025,.82,0,.60], // montane / alpine grassland
 [.125,.13,.42,.003,.90,0,.48], // tundra
 [.170,.35,.34,.28,.42,0,.25], // Mediterranean woodland/scrub
 [.101,.37,.48,.002,0,.75,.32], // desert: exceptionally sparse palms, not forest
 [.273,.53,.20,.68,.02,.38,.05] // mangrove, no automatic water placement
].map(p=>p&&Object.freeze(p)));
export function makeCoastalBiome(mask,width,height){
 if(!(mask instanceof Uint8Array)||width!==height*2||![1440,2880].includes(width)||mask.length!==width*height)return null;
 return Object.freeze({mask,width,height,bytes:mask.byteLength,key:'eco2017-'+width});
}
export function downsampleBiome(source){
 if(!source||source.width===1440)return source;
 const w=1440,h=720,m=new Uint8Array(w*h),old=source.mask;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)m[j*w+i]=old[(2*j+1)*source.width+2*i+1];
 return makeCoastalBiome(m,w,h);
}
const mod=(n,d)=>((n%d)+d)%d;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function sampleCoastalBiome(source,lon,lat,out){
 if(!source||!Number.isFinite(lon+lat))return null;
 const {mask,width:w,height:h}=source,x=mod((lon+180)*w/360-.5,w),y=clamp((90-lat)*h/180-.5,0,h-1),ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy,j1=Math.min(h-1,iy+1),i1=(ix+1)%w;
 let hu=0,sa=0,li=0,de=0,pi=0,pa=0,ro=0,sum=0,peak=0,id=0;
 // Four nearest classes, interpolate numeric visual profiles only. Never
 // interpolate categorical IDs, never fabricate coast from unknown zeros.
 for(let k=0;k<4;k++){const a=k&1,b=k>>1,c=mask[(b?j1:iy)*w+(a?i1:ix)],p=LANDCOVER[c],f=(a?u:1-u)*(b?v:1-v);if(!p||f<=0)continue;
  hu+=p[0]*f;sa+=p[1]*f;li+=p[2]*f;de+=p[3]*f;pi+=p[4]*f;pa+=p[5]*f;ro+=p[6]*f;sum+=f;if(f>peak){peak=f;id=c;}
 }
 if(sum<.15)return null;const z=1/sum;
 out.id=id;out.hue=hu*z;out.saturation=sa*z;out.lightness=li*z;out.density=de*z;out.pine=pi*z;out.palm=pa*z;out.rock=ro*z;out.coverage=sum;
 return out;
}
let cache=null,pending=null,lowRequested=false;
export const peekCoastalBiome=()=>cache;
export function loadCoastalBiome(lowPower=false){
 lowRequested||=!!lowPower;
 if(cache){if(lowRequested&&cache.width!==1440)cache=downsampleBiome(cache);return Promise.resolve(cache);}
 if(pending)return pending;
 pending=new Promise(resolve=>{
  const im=new Image();im.decoding='async';im.onerror=()=>resolve(null);
  im.onload=()=>{try{
   if(im.naturalWidth!==2880||im.naturalHeight!==1440)return resolve(null);
   const width=lowRequested?1440:2880,height=width/2,canvas=document.createElement('canvas');
   canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return resolve(null);
   ctx.imageSmoothingEnabled=false;ctx.drawImage(im,0,0,width,height);const pixels=ctx.getImageData(0,0,width,height).data,mask=new Uint8Array(width*height);
   let invalid=0,valid=0;for(let k=0,i=0;k<mask.length;k++,i+=4){const v=pixels[i];if(v>14)invalid++;else{mask[k]=v;if(v)valid++;}}
   canvas.width=canvas.height=1;
   if(invalid!==0||valid<mask.length*.1||valid>mask.length*.7)return resolve(null);
   cache=makeCoastalBiome(mask,width,height);resolve(cache);
  }catch(_){resolve(null);}};
  im.src='assets/terrain_detail/jv_biome_ecoregions.webp';
 }).finally(()=>{pending=null;});
 return pending;
}
