// Harbour architecture r2 (2027-01-01). 짱쌤 from DAOL ACADEMY
// East Asian port buildings of about 1430, composed from bevelled timber, plaster, tile, brick and dressed stone. Visual only.
// One physically based material draws every piece: a texture array (the project's own harbor_* paintings) gives colour and relief,
// each material has its own roughness, and paper windows and lanterns can glow at dusk. No outside models or images are used.
const TAU=Math.PI*2;
export const M={plaster:0,wood:1,tile:2,brick:3,ashlar:4,thatch:5,paper:6,lacquer:7,lamp:8,dark:9,coral:10,mud:11,etile:12,bark:13};
const FILES=['harbor_plaster','harbor_wood','harbor_tiles_east','harbor_brick','harbor_ashlar','harbor_thatch'];
// Paintings the project already owns for coasts outside East Asia. Fetched only when such a town is near; same texture array, same draw calls.
const FAR=['harbor_coralstone','harbor_mudbrick','harbor_tiles_europe','harbor_bark'],EXTRA={};
export const addArch=o=>Object.assign(EXTRA,o);
let shared=null,deck=null,job=null;
const env={day:{value:null},glow:{value:0}};
export const harborUniforms={glow:env.glow};
export function setHarborEnv(tex,intensity=1){for(const m of [shared,deck])if(m){if(m.envMap!==tex){const first=!m.envMap;m.envMap=tex;if(first)m.needsUpdate=true;}m.envMapIntensity=intensity;}}
export const harborMaterial=()=>shared,harborJetty=()=>deck;

// ── texture array ──
const NEW_COASTS=new Set(['venice','swahili','malabar']); // drawn in jv_harbor_far2
export function loadHarborArch(T,{low=false,aniso=2}={}){return job??=(async()=>{
 const N=low?256:512,layers=FILES.length,out={low,far:false,types:{},geometry:new Map()},data=new Uint8Array(N*N*4*layers),avg=[],cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d',{willReadFrequently:true});
 await Promise.all(FILES.map(async(f,i)=>{const im=new Image();im.src='assets/harbor3d/'+f+'.webp?v=1';await im.decode();return [im,i];})).then(list=>{for(const [im,i] of list)read(im,i,data);});
 function read(im,i,data){g.drawImage(im,0,0,N,N);const d=g.getImageData(0,0,N,N).data,o=i*N*N*4;let r=0,G=0,b=0;for(let k=0;k<d.length;k+=4){const l=Math.round(d[k]*.3+d[k+1]*.55+d[k+2]*.15);data[o+k]=d[k];data[o+k+1]=d[k+1];data[o+k+2]=d[k+2];data[o+k+3]=l;r+=(d[k]/255)**2.2;G+=(d[k+1]/255)**2.2;b+=(d[k+2]/255)**2.2;}const n=N*N;avg[i]=new T.Vector3(r/n,G/n,b/n);}
 for(let i=0;i<FAR.length;i++)avg.push(new T.Vector3(1,1,1));
 const pack=(data,layers)=>{const map=new T.DataArrayTexture(data,N,N,layers);map.format=T.RGBAFormat;map.wrapS=map.wrapT=T.RepeatWrapping;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.anisotropy=aniso;map.needsUpdate=true;return map;},uMap={value:pack(data,layers)};
 // Two bundles of distant towns. The second is fetched only for the coasts that need it and on its own, so that neither its failure nor its delay touches the first.
 let far=null,far2=null,held=0;out.ready=style=>!!(out.far&&out.kit?.SHORE[style]);
 out.loadFar=async(styles=[])=>{if(performance.now()<held)return out.far;const two=styles.some(s=>NEW_COASTS.has(s))?second():null,ok=await first();if(ok&&two&&await two)Object.assign(out.kit.SHORE,(await far2).SHORE2);return ok;};
 const second=()=>far2??=import('./jv_harbor_far2.js?v=2').catch(e=>{far2=null;held=performance.now()+15000;console.warn('Second harbour bundle unavailable; those ports are entered directly',e);return null;});
 const first=()=>far??=(async()=>{if(!out.kit){const a=await import('./jv_harbor_far.js?v=4');out.kit={...a,SHORE:{...a.SHORE}};}const more=new Uint8Array(N*N*4*(layers+FAR.length));more.set(data);const list=await Promise.all(FAR.map(async f=>{const im=new Image();im.src='assets/harbor3d/'+f+'.webp?v=1';await im.decode();return im;}));list.forEach((im,i)=>read(im,layers+i,more));const old=uMap.value;uMap.value=pack(more,layers+FAR.length);old.dispose();out.far=true;out.bytes=Math.round(more.length*1.33);return true;})().catch(e=>{far=null;held=performance.now()+15000;console.warn('Far harbour paintings unavailable; the earlier houses stay',e);return false;});
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0,vertexColors:true});m.userData.shared=true;m.name='harbor-arch';
 m.onBeforeCompile=sh=>{sh.uniforms.hMap=uMap;sh.uniforms.hAvg={value:avg};sh.uniforms.hGlow=env.glow;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 part;attribute vec2 surf;\n#ifdef USE_INSTANCING\nattribute float iseed;\n#endif\nvarying vec4 vPart;varying vec2 vSurf;varying float vLit;varying float vSeaY;').replace('#include <begin_vertex>','#include <begin_vertex>\nvPart=part;vSurf=surf;vLit=0.;\n#ifdef USE_INSTANCING\nvLit=fract(sin(iseed*91.7+part.z*37.31)*4375.85);vSeaY=(instanceMatrix*vec4(position,1.)).y;\n#endif');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
precision highp sampler2DArray;uniform sampler2DArray hMap;uniform vec3 hAvg[10];uniform float hGlow;varying vec4 vPart;varying vec2 vSurf;varying float vLit;varying float vSeaY;
const float hK[10]=float[10](.95,1.55,1.30,1.35,1.05,1.05,.80,.85,1.10,.90);const float hB[10]=float[10](.020,.022,.075,.034,.040,.070,.034,.030,.070,.060);const float hR[10]=float[10](.93,.70,.46,.86,.74,.98,.90,.96,.70,.92);
float hLattice(vec2 u){vec2 c=vec2(.072,.086),f=abs(fract(u/c)-.5)*c,w=max(fwidth(u),vec2(.0008));vec2 b=1.-smoothstep(vec2(.0070),vec2(.0070)+w*1.2,c*.5-f);float far=clamp(max(w.x/c.x,w.y/c.y)*1.6,0.,1.);return mix(max(b.x,b.y),.30,far);}
vec4 hSurf(int m,vec2 u){if(m<10)return texture(hMap,vec3(u*hK[m],float(m)));return vec4(.5);}
vec3 hBump(vec3 p,vec3 n,vec2 d){vec3 sx=normalize(dFdx(p)),sy=normalize(dFdy(p));float lx=length(dFdx(p)),ly=length(dFdy(p));sx=dFdx(p);sy=dFdy(p);vec3 a=cross(sy,n),b=cross(n,sx);float det=dot(sx,a);vec3 g=sign(det)*(d.x*a+d.y*b);return normalize(abs(det)*n-g);}`)
  .replace('#include <map_fragment>',`int hm=int(vPart.x+.5),hl=hm<6?hm:hm-4;bool ht=hm<6||hm>9;vec4 hs=ht?hSurf(hl,vSurf):vec4(.5);float hBar=0.,hRough=.9,hH=0.;
if(ht){vec3 lin=pow(hs.rgb,vec3(2.2))/hAvg[hl];float l=dot(lin,vec3(.3,.55,.15));diffuseColor.rgb*=clamp(mix(vec3(l),lin,.55),.12,1.9);hH=hs.a*hB[hl];hRough=clamp(hR[hl]+(.5-hs.a)*.34,.18,1.);}
else if(hm==6){hBar=hLattice(vSurf);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.050,.030),hBar);hH=hBar*.011;hRough=mix(.86,.58,hBar);}
else if(hm==7)hRough=.34;else if(hm==8)hRough=.7;else hRough=1.;
if(vSeaY<.30&&(hm==4||hm==10)){float wet=1.-smoothstep(.02,.30,vSeaY);diffuseColor.rgb*=mix(1.,.46,wet);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,1.,.78),wet);hRough=mix(hRough,.22,wet);}
diffuseColor.rgb*=vPart.y;`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=hRough;')
  .replace('#include <normal_fragment_maps>',low?'if(ht||hm==6)normal=hBump(-vViewPosition,normal,vec2(dFdx(hH),dFdy(hH))*.7);'
   :'if(ht){vec2 ux=dFdx(vSurf),uy=dFdy(vSurf);vec2 d=vec2(hSurf(hl,vSurf+ux).a-hs.a,hSurf(hl,vSurf+uy).a-hs.a)*hB[hl];normal=hBump(-vViewPosition,normal,d);}else if(hm==6)normal=hBump(-vViewPosition,normal,vec2(dFdx(hH),dFdy(hH)));')
  .replace('#include <emissivemap_fragment>',`if(hm==6)totalEmissiveRadiance+=vec3(1.,.50,.17)*hGlow*step(.38,vLit)*(.55+.75*vLit)*(1.-hBar)*1.25;
if(hm==8)totalEmissiveRadiance+=vec3(1.,.46,.13)*(.05+hGlow*1.7);`)
  .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=vPart.y;reflectedLight.indirectSpecular*=vPart.y*vPart.y;');};
 m.customProgramCacheKey=()=>'harbor-arch-2-'+low;shared=m;
 // the same surface for jetties, which are lifted with the swell like every other pier of the game
 const lift={value:0};deck=m.clone();deck.name='harbor-arch-jetty';deck.userData={shared:true,jvPier:lift};deck.onBeforeCompile=sh=>{m.onBeforeCompile(sh);sh.uniforms.pierLift=lift;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float pierLift;').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=pierLift;');};deck.customProgramCacheKey=()=>'harbor-arch-2-jetty-'+low;
 return Object.assign(out,{mat:m,bytes:Math.round(data.length*1.33)});
})().catch(e=>{job=null;console.warn('Harbour buildings unavailable; the earlier shared houses are used',e);return null;});}

// ── geometry pen ──
function pen(){const P=[],Nn=[],C=[],S=[],A=[];const col=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255].map(v=>v**2.2);
 const v=(p,n,s,m,c,ao,id)=>{if(o.xf){const z=o.xf([0,0,0]);p=o.xf(p);n=o.xf(n).map((x,i)=>x-z[i]);}P.push(...p);Nn.push(...n);S.push(...s);C.push(...c);A.push(m,ao,id,0);};
 const cross=(a,b,c)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...n)||1;return n.map(x=>x/l);};
 const o={id:0,xf:null,
  quad(a,b,c,d,s,m,h,ao=[1,1,1,1],n=null){const k=typeof h==='number'?col(h):h,q=n||[0,0,0,0].fill(cross(a,b,c));for(const [i,p] of [[0,a],[1,b],[2,c],[0,a],[2,c],[3,d]])v(p,Array.isArray(q[0])?q[i]:q,s[i],m,k,ao[i],o.id);},
  tri(a,b,c,s,m,h,ao=[1,1,1],n=null){const k=typeof h==='number'?col(h):h,q=n||cross(a,b,c);[a,b,c].forEach((p,i)=>v(p,Array.isArray(q[0])?q[i]:q,s[i],m,k,ao[i],o.id));},
  // axis box with chamfered edges. ao=[bottom,top]; up=1 turns the grain upright; skip lists faces left out (x X y Y z Z)
  box(m,h,cx,cy,cz,sx,sy,sz,{b=0,ao=[1,1],up=0,skip='y',yaw=0,off=0}={}){const k=col(h),X=sx/2,Y=sy/2,Z=sz/2,ca=Math.cos(yaw),sa=Math.sin(yaw),at=(x,y,z)=>[cx+x*ca+z*sa,cy+y,cz-x*sa+z*ca],e=y=>ao[0]+(ao[1]-ao[0])*(y+Y)/(2*Y);b=Math.min(b,X*.7,Y*.7,Z*.7);
   const face=(id,f)=>{if(skip.includes(id))return;const pts=f.map(q=>at(...q)),s=f.map(([x,y,z])=>{const q=id==='x'||id==='X'?[z,y]:id==='y'||id==='Y'?[x,z]:[x,y];return up?[q[1]+off,q[0]]:[q[0]+off,q[1]];});o.quad(...pts,s,m,k,f.map(q=>e(q[1])));};
   const x=X-b,y=Y-b,z=Z-b;
   face('Z',[[-x,-y,Z],[x,-y,Z],[x,y,Z],[-x,y,Z]]);face('z',[[x,-y,-Z],[-x,-y,-Z],[-x,y,-Z],[x,y,-Z]]);face('X',[[X,-y,z],[X,-y,-z],[X,y,-z],[X,y,z]]);face('x',[[-X,-y,-z],[-X,-y,z],[-X,y,z],[-X,y,-z]]);face('Y',[[-x,Y,z],[x,Y,z],[x,Y,-z],[-x,Y,-z]]);face('y',[[-x,-Y,-z],[x,-Y,-z],[x,-Y,z],[-x,-Y,z]]);
   if(b>0){const E=(f)=>{const p=f.map(q=>at(...q));o.quad(...p,f.map(q=>up?[q[1],q[0]+q[2]]:[q[0]+q[2],q[1]]),m,k,f.map(q=>e(q[1])*1.06));};
    for(const g of [1,-1]){E(g>0?[[-x,y,Z],[x,y,Z],[x,Y,z],[-x,Y,z]]:[[x,y,-Z],[-x,y,-Z],[-x,Y,-z],[x,Y,-z]]);E(g>0?[[X,y,z],[X,y,-z],[x,Y,-z],[x,Y,z]]:[[-X,y,-z],[-X,y,z],[-x,Y,z],[-x,Y,-z]]);
     for(const q of [1,-1]){const f=[[g*x,-y,q*Z],[g*X,-y,q*z],[g*X,y,q*z],[g*x,y,q*Z]];E(g*q>0?f:[f[1],f[0],f[3],f[2]]);const t=[[g*x,y,q*Z],[g*X,y,q*z],[g*x,Y,q*z]];o.tri(...(g*q>0?t:[t[1],t[0],t[2]]).map(w=>at(...w)),[[0,0],[b,0],[0,b]],m,k,[1,1,1]);}}}},
  // round post or drum
  post(m,h,cx,cy,cz,r,H,{n=8,r2=r,ao=[.8,.8],cap=0}={}){const k=col(h);for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,p=(t,R,y)=>[cx+Math.sin(t)*R,y,cz+Math.cos(t)*R],na=[Math.sin(a),0,Math.cos(a)],nb=[Math.sin(b),0,Math.cos(b)];o.quad(p(a,r,cy-H/2),p(b,r,cy-H/2),p(b,r2,cy+H/2),p(a,r2,cy+H/2),[[0,a*r],[0,b*r],[H,b*r],[H,a*r]],m,k,[ao[0],ao[0],ao[1],ao[1]],[na,nb,nb,na]);if(cap)o.tri(p(a,r2,cy+H/2),p(b,r2,cy+H/2),[cx,cy+H/2,cz],[[0,0],[r2,0],[0,r2]],m,k);}},
  // slanted square timber or ridge between two points
  beam(m,h,p,q,w,t,ao=1){const k=col(h),d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],L=Math.hypot(...d)||1,u=d.map(x=>x/L);let r=[u[2],0,-u[0]],rl=Math.hypot(...r);r=rl<.01?[1,0,0]:r.map(x=>x/rl);const n=[r[1]*u[2]-r[2]*u[1],r[2]*u[0]-r[0]*u[2],r[0]*u[1]-r[1]*u[0]].map(x=>-x),up=n[1]<0?n.map(x=>-x):n,at=(e,a,b)=>e.map((x,i)=>x+r[i]*a*w/2+up[i]*b*t/2),f=(a,b,c,e)=>{const nn=cross(a,b,c);o.quad(a,b,c,e,[[0,0],[L,0],[L,w],[0,w]],m,k,[ao,ao,ao,ao],nn);};
   const F=(A,B)=>{const a=at(p,...A),b=at(q,...A),c=at(q,...B),e=at(p,...B),mid=[(a[0]+c[0])/2-(p[0]+q[0])/2,(a[1]+c[1])/2-(p[1]+q[1])/2,(a[2]+c[2])/2-(p[2]+q[2])/2],nn=cross(a,b,c);nn[0]*mid[0]+nn[1]*mid[1]+nn[2]*mid[2]>=0?f(a,b,c,e):f(e,c,b,a);};F([-1,1],[1,1]);F([1,1],[1,-1]);F([-1,-1],[-1,1]);F([1,-1],[-1,-1]);
   for(const [e,s] of [[p,-1],[q,1]]){const a=at(e,-1,-1),b=at(e,1,-1),c=at(e,1,1),g=at(e,-1,1),nn=cross(a,b,c);(nn[0]*u[0]+nn[1]*u[1]+nn[2]*u[2])*s>=0?f(a,b,c,g):f(g,c,b,a);}},
  build(T){const g=new T.BufferGeometry(),F=(a,n)=>new T.Float32BufferAttribute(a,n);g.setAttribute('position',F(P,3));g.setAttribute('normal',F(Nn,3));g.setAttribute('color',F(C,3));g.setAttribute('surf',F(S,2));g.setAttribute('part',F(A,4));g.computeBoundingSphere();g.computeBoundingBox();return g;},get tris(){return P.length/9;}};
 return o;}

// Swept roof. v0=0 plain gable, 1 full hip, between: hip-and-gable. W,D at the eaves, ridge length R.
function roof(o,{y,W,D,H,R,v0=.55,mat,tone,sag=1.22,lift=.10,ridge,gable=0xd8ccb2,gableMat=M.plaster,lod=0,thick=.055,ends=1,z=0}){
 const nu=lod?4:10,nv=lod?3:7,hw=t=>v0<=0?W/2:W/2-(W/2-R/2)*Math.min(1,t/v0),yy=(t,e)=>y+H*Math.pow(t,sag)+lift*Math.pow(Math.abs(e),5)*Math.pow(1-t,2),ln=Math.hypot(H,D/2);
 const A=(u,t,s)=>[u*hw(t),yy(t,u),z+s*D/2*(1-t)],B=(u,t,s)=>[s*hw(t),yy(t,u),z+u*D/2*(1-t)];
 const patch=(f,s,t0,t1,flip,side)=>{const nn=Math.max(2,side?Math.round(nu*.7):nu),q=[],N=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nn;i++){const t=t0+(t1-t0)*j/nv,u=i/nn*2-1,e=.004,p=f(u,t,s),a=f(Math.min(1,u+e),t,s),b=f(Math.max(-1,u-e),t,s),c=f(u,Math.min(1,t+e),s),d=f(u,Math.max(0,t-e),s),U=a.map((x,k)=>x-b[k]),V=c.map((x,k)=>x-d[k]);let n=[U[1]*V[2]-U[2]*V[1],U[2]*V[0]-U[0]*V[2],U[0]*V[1]-U[1]*V[0]],l=Math.hypot(...n);if(l<1e-9){const g=(s0=>{const q=.97*t,a=f(Math.min(1,u+e),q,s0),b=f(Math.max(-1,u-e),q,s0),c=f(u,q+e,s0),d=f(u,q-e,s0),U=a.map((x,k)=>x-b[k]),V=c.map((x,k)=>x-d[k]);return [U[1]*V[2]-U[2]*V[1],U[2]*V[0]-U[0]*V[2],U[0]*V[1]-U[1]*V[0]];})(s);n=g;l=Math.hypot(...n)||1;}/* the point where a full hip meets the ridge has no width of its own: take the slope just below it (it used to come out black) */n=n.map(x=>x/l);if(n[1]<0)n=n.map(x=>-x);q.push(p);N.push(n);}
  const S=(p,k)=>[side?p[2]:p[0],(k/nv*(t1-t0)+t0)*(side?Math.hypot(H*v0,(W-R)/2)/Math.max(.2,v0):ln)],w=nn+1;for(let j=0;j<nv;j++)for(let i=0;i<nn;i++){const a=j*w+i,L=[a,a+1,a+w+1,a+w],r=(flip?[L[1],L[0],L[3],L[2]]:L);o.quad(...r.map(k=>q[k]),r.map(k=>S(q[k],Math.floor(k/w))),mat,tone,r.map(k=>.94+.06*Math.floor(k/w)/nv),r.map(k=>N[k]));}
  // eave edge and dark soffit
  for(let i=0;i<nn;i++){const a=q[i],b=q[i+1],lo=p=>[p[0],p[1]-thick,p[2]],inn=p=>side?[p[0]-s*D*.16,p[1]-thick+.02,z+(p[2]-z)*.72]:[p[0]*(1-D*.30/W),p[1]-thick+.02,p[2]-s*D*.16],e=[lo(a),lo(b),b,a],r=flip?[e[1],e[0],e[3],e[2]]:e;o.quad(...r,r.map(p=>[side?p[2]:p[0],p[1]*.6]),mat===M.thatch?M.thatch:M.wood,mat===M.thatch?0x8a7146:0x4a3a2c,[.8,.8,.95,.95]);const f=[inn(a),inn(b),lo(b),lo(a)],g=flip?[f[1],f[0],f[3],f[2]]:f;o.quad(...g,g.map(p=>[p[0],p[2]]),M.wood,0x4a3626,[.32,.32,.62,.62]);}};
 patch(A,1,0,1,false,false);patch(A,-1,0,1,true,false);if(v0>0){patch(B,1,0,Math.min(1,v0),true,true);patch(B,-1,0,Math.min(1,v0),false,true);}
 // gable triangles above the hips
 if(v0<1)for(const s of [-1,1]){const x=s*(hw(1)-(v0>0?.015:.10)),a=[x,yy(v0,1)-.03,z+D/2*(1-v0)*.995],b=[x,yy(v0,1)-.03,z-D/2*(1-v0)*.995],c=[x,yy(1,0)-.03,z],r=s>0?[a,b,c]:[b,a,c];o.tri(...r,r.map(p=>gableMat===M.wood?[p[1],p[2]]:[p[2],p[1]]),gableMat,gable,[.62,.62,.5]);
  for(const e of [-1,1])o.beam(M.wood,0x5a4030,[s*hw(1),yy(v0,1)+.02,z+e*D/2*(1-v0)],[s*hw(1),yy(1,0)+.02,z],.035,.09,.9);}
 if(ridge!=null){const h=ridge.h||.10,w=ridge.w||.10,X=hw(1),top=yy(1,0);if(ridge.swallow){const n=lod?4:8,pt=i=>{const u=i/n*2-1;return [u*(X+.10),top+h*.35+.24*Math.pow(Math.abs(u),4),z];};for(let i=0;i<n;i++)o.beam(ridge.m,ridge.c,pt(i),pt(i+1),w,h);}else{o.box(ridge.m,ridge.c,0,top+h*.30,z,X*2+.02,h,w,{b:lod?0:.018});if(!lod&&ridge.m!==M.wood&&!ridge.plain)o.box(M.tile,0x5a5b5c,0,top+h*.86,z,X*2+.05,.030,w*1.25,{b:.010});if(ends)for(const s of [-1,1])o.box(ridge.m===M.wood||ridge.plain?ridge.m:M.tile,ridge.end||(ridge.plain?ridge.c:0x474d50),s*(X+.01),top+h*.62,z,.055,h*1.65,w*1.25,{b:.015});}
  if(v0>0&&!lod)for(const s of [-1,1])for(const e of [-1,1]){let p=null;for(let k=0;k<=4;k++){const t=v0*k/4,q=[s*hw(t),yy(t,1)+.030,z+e*D/2*(1-t)];if(p)o.beam(ridge.m,ridge.c,p,q,w*.72,h*.55);p=q;}if(v0<1)o.beam(ridge.m,ridge.c,p,[s*hw(1),top+.03,z],w*.72,h*.55);}}
}
// One timber-framed building. front/back/side strings name each bay: P plaster, W window, D lattice doors, S plank doors, O open shop, B brick or board
function frame(o,s,lod){const {W,D,H,base=.16,bays,wall,wallMat=M.plaster,post=0x6b4b35,postR=.030,stone=0x9d9686,porch=0,rail=0,steps=1,plinth=.16}=s,y0=base,zf=D/2,lamps=[];
 o.box(M.ashlar,stone,0,base/2-.10,porch/2,W+plinth*2,base+.20,D+plinth*2+porch,{b:lod?0:.022,ao:[.55,1]});if(!lod){o.box(M.ashlar,0xb8b1a2,0,base-.012,porch/2,W+plinth*2+.05,.036,D+plinth*2+porch+.05,{b:.012});o.box(M.dark,0x241f1a,0,base+.004,zf+porch+plinth*.62,W+plinth*1.3,.006,.030,{});}
 if(steps)for(let k=0;k<(lod?1:3);k++)o.box(M.ashlar,0xa8a192,s.stepX||0,base*(1-(k+.5)/3)-.03,zf+porch+plinth+.05+k*.075,.46,base*(1-k/3)*.9,.085,{b:lod?0:.012,ao:[.6,1]});
 // wall core in three heights so eaves and ground darken it softly
 const core=(m,c,x,z,w,d,h,yb)=>{const cuts=lod?[0,1]:[0,.18,.70,1],ao=lod?[.72,.62]:[.58,.95,.92,.42];for(let k=0;k+1<cuts.length;k++)o.box(m,c,x,yb+h*(cuts[k]+cuts[k+1])/2,z,w,h*(cuts[k+1]-cuts[k]),d,{skip:'yY',ao:[ao[k],ao[k+1]],off:0});};
 core(wallMat,wall,0,0,W,D,H,y0);
 const bay=W/bays.length,fz=(z,dz)=>z+dz,hTop=y0+H*.80;
 const put=(kind,x,z,dir,w)=>{o.id++;const f=dir,Z=z+f*.004,hd=H*.72,q=(m,c,cx,cy,sx,sy,d=.03,op={})=>o.box(m,c,cx,cy,z+f*d/2,sx,sy,d,{skip:f>0?'z':'Z',...op}),cut=lod?0:.006;
  if(kind==='P'||kind==='B')return;
  if(kind==='W'){const wh=H*.36,cy=y0+H*.50;q(M.wood,post,x,cy,w*.74,wh+.07,.030,{b:cut,ao:[.8,.7]});q(M.paper,0xe6d9b8,x,cy,w*.64,wh,.034,{ao:[.85,.65]});if(!lod)q(M.wood,post,x,cy-wh/2-.030,w*.82,.026,.055,{b:.006});}
  if(kind==='D'){q(M.wood,post,x,y0+hd/2,w*.92,hd+.05,.026,{b:cut,ao:[.7,.6]});for(const e of [-1,1]){o.id++;q(M.paper,0xe6d9b8,x+e*w*.215,y0+hd*.60,w*.385,hd*.72,.032,{ao:[.85,.6]});if(!lod){q(M.wood,post,x+e*w*.215,y0+hd*.12,w*.385,hd*.19,.036,{b:.006,ao:[.7,.8]});}}if(!lod)q(M.wood,0x4d3627,x,y0+hd/2,.022,hd,.044,{b:.004});}
  if(kind==='L'){o.id++;q(M.wood,post,x,y0+H*.44,w*.96,H*.80,.022,{ao:[.7,.55]});q(M.paper,0xd9c79e,x,y0+H*.44,w*.86,H*.70,.030,{ao:[.8,.55]});if(!lod)for(let k=0;k<7;k++)q(M.wood,0x4a3425,x+(k/6-.5)*w*.84,y0+H*.44,.016,H*.70,.052,{ao:[.75,.55]});}
  if(kind==='S'){const dw=Math.min(w*.94,.70);q(M.wood,0x4a3426,x,y0+hd/2+.02,dw+.09,hd+.09,.030,{b:cut,ao:[.65,.55]});for(const e of [-1,1]){q(M.wood,0x8a6444,x+e*dw*.25,y0+hd/2,dw*.485,hd,.044,{b:lod?0:.008,up:1,ao:[.75,.7]});if(!lod){for(const t of [.22,.78])q(M.dark,0x25201c,x+e*dw*.25,y0+hd*t,dw*.46,.026,.052,{});q(M.dark,0x35291f,x+e*.045,y0+hd*.50,.026,.055,.060,{});}}}
  if(kind==='O'){q(M.dark,0x1d1611,x,y0+hd/2,w*.92,hd,.012);if(!lod){q(M.wood,0x7a593d,x,y0+.13,w*.90,.20,.13,{b:.010,ao:[.6,1]});for(let k=0;k<3;k++)q(M.plaster,[0xb9874f,0xa9553c,0xcbb27a][k],x+(k-1)*w*.24,y0+.27,w*.17,.09,.11,{b:.012});}q(M.lacquer,s.cloth||0x31506e,x,y0+hd*.88,w*.90,hd*.26,.050,{ao:[1,.8]});}
 };
 [...bays].forEach((k,i)=>put(k,(i+.5)*bay-W/2,zf,1,bay));[...(s.back||'P'.repeat(bays.length))].forEach((k,i,a)=>put(k,(i+.5)*W/a.length-W/2,-zf,-1,W/a.length));
 // posts, sill, lintel and tie beams
 const n=bays.length,P=(x,z)=>o.post(M.wood,post,x,y0+H/2,z,postR,H,{n:lod?5:8,ao:[.75,.55]});for(let i=0;i<=n;i++){const x=i*bay-W/2;P(x,zf+.006);if(!lod||i===0||i===n)P(x,-zf-.006);}
 for(const z of [zf+.012,-zf-.012])for(const [t,h] of lod?[[.88,.05]]:[[.86,.045],[.97,.050],[.035,.050]])o.box(M.wood,post,0,y0+H*t,z,W+.02,h,.040,{b:lod?0:.006,ao:[.8,.6]});
 for(const e of [-1,1]){if(!lod){for(const t of [.45,.86,.97,.035])o.box(M.wood,post,e*(W/2+.012),y0+H*t,0,.036,.042,D,{b:.006,ao:[.8,.6]});o.post(M.wood,post,e*(W/2+.006),y0+H/2,0,postR,H,{ao:[.75,.55]});if(s.sideWin){o.id++;o.box(M.paper,0xe6d9b8,e*(W/2+.010),y0+H*.62,D*.25,.024,H*.26,D*.26,{skip:e>0?'x':'X'});}}}
 // porch deck, posts and railing
 if(porch){const zp=zf+porch;if(!lod){o.box(M.wood,0x9a7450,0,y0+.075,zf+porch/2,W*.98,.035,porch*.96,{b:.008,ao:[.8,.8]});for(let i=0;i<=n;i++)o.box(M.ashlar,0x9d9686,i*bay-W/2,y0+.03,zp-.03,.085,.06,.085,{b:.012});}for(let i=0;i<=n;i++)o.post(M.wood,post,i*bay-W/2,y0+H/2,zp-.03,postR*1.1,H,{n:lod?5:8,ao:[.85,.55]});o.box(M.wood,post,0,y0+H*.93,zp-.03,W+.04,.06,.045,{b:lod?0:.008,ao:[.75,.55]});
  if(rail&&!lod)for(let i=0;i<n;i++){if(i===(n>>1))continue;const x=(i+.5)*bay-W/2;for(const h of [.13,.22,.30])o.box(M.wood,post,x,y0+h,zp-.03,bay-.05,.018,.022,{b:.004});for(let k=0;k<4;k++)o.box(M.wood,post,x+(k/3-.5)*(bay-.10),y0+.20,zp-.03,.016,.20,.016,{});}}
 const R=s.roof,over=R.over??.24,rw=W+over*2,rd=D+over*2+porch*2*(R.porch??1);
 roof(o,{y:y0+H-(R.drop||.02),W:rw,D:R.d||rd,H:R.h,R:R.r??W*.72,v0:R.v0,mat:R.mat,tone:R.tone,sag:R.sag,lift:R.lift,ridge:R.ridge,gable:R.gable,lod,thick:R.thick});
 if(!lod&&R.rafters!==0){const k=Math.round(rw/.15);for(const e of [-1,1])for(let i=0;i<=k;i++){const x=(i/k-.5)*(rw-(R.v0>0?.34:.22));o.box(M.wood,0x6d4f38,x,y0+H-.055,e*(rd/2-.13),.030,.030,.22,{ao:[.5,.45]});}}
 if(R.stones&&!lod){for(const e of [-1,1])for(const t of [.22,.55])for(let k=0;k<5;k++)o.box(M.ashlar,[0x85827a,0x74726b][k%2],(k/4-.5)*rw*.86,y0+H+R.h*Math.pow(t,R.sag||1.22)+.022,e*rd/2*(1-t),.085,.055,.075,{b:.022,yaw:k*1.3+e});for(const e of [-1,1])for(const t of [.22,.55])o.box(M.wood,0x5f4a39,0,y0+H+R.h*Math.pow(t,R.sag||1.22)+.008,e*(rd/2*(1-t)+.055),rw*.97,.022,.030,{});}
 const lz=zf+porch+over*.55,lx=s.lampX??bay*(n>1?.5:.35);if(s.lamps!==0)for(const e of s.lamps===1?[1]:[-1,1]){const x=e*lx,y=y0+H*.70;o.id++;o.post(M.lamp,s.lampTone||0xe8a24a,x,y,lz,.048,.115,{n:lod?5:8,r2:.048,ao:[1,1],cap:1});if(!lod){for(const t of [-.062,.062])o.post(M.wood,0x2f241c,x,y+t,lz,.036,.016,{n:6,cap:1});o.box(M.dark,0x2a211a,x,y+.12,lz,.008,.12,.008,{});}lamps.push([x,y,lz]);}
 o.lamps=lamps;return y0+H+R.h;}
const RJ={m:M.plaster,c:0xcfc9ba,h:.11,w:.09},RT={m:M.tile,c:0x4b5254,h:.12,w:.11};
// Shapes. n: footprint margin beyond the walls is taken from the finished roof.
const PLAN={
 giwa:{W:1.62,D:.80,H:.56,bays:'WDDW',wall:0xe0d5bd,post:0x74523a,porch:.20,sideWin:1,lamps:1,roof:{over:.24,h:.52,r:1.18,v0:.52,mat:M.tile,tone:0x67696b,lift:.13,ridge:RJ}},
 choga:{W:1.38,D:.72,H:.50,base:.12,bays:'WDP',wall:0xc9ae84,post:0x80603f,stone:0x968c7a,porch:.14,lamps:0,roof:{over:.22,h:.44,r:.70,v0:.9,mat:M.thatch,tone:0xb99c62,sag:.80,lift:-.02,thick:.11,rafters:0},chimney:1},
 jstore:{W:2.10,D:.92,H:.64,bays:'SPSPS',wall:0xd9ccb0,post:0x65462f,lamps:1,roof:{over:.26,h:.56,r:1.72,v0:.45,mat:M.tile,tone:0x606264,lift:.12,ridge:RJ}},
 joffice:{W:2.20,D:1.02,H:.70,base:.26,bays:'WDDDW',wall:0xe3d8c0,post:0x8e3b2a,porch:.30,rail:1,sideWin:1,roof:{over:.32,h:.70,r:1.55,v0:.50,mat:M.tile,tone:0x5d6062,lift:.20,ridge:{...RJ,h:.15,w:.12}}},
 machiya:{W:1.36,D:1.00,H:.62,base:.08,bays:'LOL',wall:0x8d7152,wallMat:M.wood,post:0x4c3728,stone:0x8b8880,steps:0,lamps:1,cloth:0x2f4c66,roof:{over:.26,h:.42,v0:0,mat:M.wood,tone:0x9d8a70,sag:1,lift:0,stones:1,ridge:{m:M.wood,c:0x6e5a46,h:.06,w:.12},gable:0x8a6f52}},
 minka:{W:1.46,D:.90,H:.48,base:.08,bays:'PDW',wall:0xb79f78,post:0x5a4231,stone:0x8b8880,steps:0,lamps:0,roof:{over:.26,h:.92,r:.78,v0:.80,mat:M.thatch,tone:0x9c855a,sag:1.05,lift:0,thick:.10,rafters:0,gable:0x6e573d,ridge:{m:M.wood,c:0x6a543d,h:.09,w:.17}}},
 dozo:{W:1.66,D:1.00,H:.82,base:.16,bays:'PSP',wall:0xe9e3d3,post:0x57483b,postR:.018,stone:0x85827a,lamps:1,roof:{over:.18,h:.48,v0:0,mat:M.wood,tone:0x877761,sag:1,lift:0,stones:1,ridge:{m:M.wood,c:0x5d4c3d,h:.07,w:.13},gable:0xe4ddcb}},
 jhall:{W:2.00,D:1.30,H:.74,base:.26,bays:'WDDDW',wall:0xe8e0cd,post:0x9a3f2c,porch:.26,rail:1,stone:0x8b8880,roof:{over:.38,h:.98,r:1.10,v0:.55,mat:M.tile,tone:0x555759,sag:1.35,lift:.20,ridge:{...RT,h:.16,w:.13}}},
 brick:{W:1.50,D:.92,H:.72,base:.18,bays:'WDW',wall:0xb06a4e,wallMat:M.brick,post:0x6b3d2c,postR:.022,stone:0xaaa498,lamps:1,lampTone:0xd8452e,roof:{over:.15,h:.44,v0:0,mat:M.tile,tone:0x6a6660,sag:1.18,lift:.07,rafters:0,gable:0xa8644a,ridge:{m:M.plaster,c:0xb9b0a0,h:.10,w:.08,swallow:1}}},
 mshop:{W:1.42,D:.90,H:.72,base:.12,bays:'OOW',wall:0xd8ccb4,post:0x7d3527,stone:0xaaa498,lampTone:0xd8452e,cloth:0xa2402d,roof:{over:.22,h:.44,v0:0,mat:M.tile,tone:0x646464,sag:1.18,lift:.07,gable:0xcfc3ab,ridge:{m:M.plaster,c:0xb9b0a0,h:.09,w:.08,swallow:1}}},
 granary:{W:2.10,D:1.02,H:.86,base:.18,bays:'PSPSP',wall:0xa9674d,wallMat:M.brick,post:0x5f3a2a,postR:.020,stone:0xaaa498,lamps:1,lampTone:0xd8452e,roof:{over:.17,h:.50,v0:0,mat:M.tile,tone:0x626262,sag:1.18,lift:.06,rafters:0,gable:0xa2624a,ridge:{m:M.plaster,c:0xb9b0a0,h:.10,w:.09,swallow:1}}},
 mhall:{W:2.50,D:1.30,H:.80,base:.32,bays:'WDDDW',wall:0xcab995,post:0x9b3324,porch:.30,rail:1,stone:0xb3ad9f,lampTone:0xd8452e,upper:1,roof:{over:.36,h:.62,r:1.80,v0:.62,mat:M.tile,tone:0x4f6f66,sag:1.3,lift:.26,ridge:{m:M.tile,c:0x5c7469,h:.13,w:.12}}}
};
function compose(T,name,lod){const o=pen(),s=PLAN[name];let top=0;
 if(s){top=frame(o,s,lod);if(s.chimney&&!lod){o.box(M.plaster,0x9b8463,-s.W/2-.10,.42,-s.D/2-.02,.13,.84,.13,{b:.02,ao:[.6,1]});o.box(M.thatch,0x8d7748,-s.W/2-.10,.86,-s.D/2-.02,.19,.05,.19,{b:.015});}
  if(s.upper){const y=(s.base||.16)+s.H+s.roof.h*.50,W=s.W*.66,D=s.D*.62;o.box(M.lacquer,0x9b3324,0,y+.14,0,W,.44,D,{ao:[.6,.45]});for(let k=0;k<5;k++){o.id++;for(const e of [-1,1])o.box(M.paper,0xe6d9b8,(k-2)*W*.19,y+.18,e*D/2,W*.15,.22,.03,{ao:[.8,.55]});}roof(o,{y:y+.34,W:W+.62,D:D+.62,H:.56,R:W*.72,v0:.55,mat:M.tile,tone:0x4f6f66,sag:1.35,lift:.24,ridge:{m:M.tile,c:0x5c7469,h:.15,w:.12},lod});top=y+.9;}}
 if(name==='pagoda'){// Kaiyuan Temple, Quanzhou: octagonal granite towers of five storeys
  const n=8,oct=(m,c,y,r,h,r2,ao,cap)=>{for(let i=0;i<n;i++){const a=(i-.5)/n*TAU,b=(i+.5)/n*TAU,p=(t,R,Y)=>[Math.sin(t)*R,Y,Math.cos(t)*R],w=2*r*Math.sin(Math.PI/n);o.quad(p(a,r,y),p(b,r,y),p(b,r2,y+h),p(a,r2,y+h),[[-w/2,y],[w/2,y],[w/2,y+h],[-w/2,y+h]],m,c,[ao[0],ao[0],ao[1],ao[1]]);if(cap)o.tri(p(a,r2,y+h),p(b,r2,y+h),[0,y+h,0],[[0,0],[w,0],[w/2,w]],m,c);}};
  oct(M.ashlar,0xa39c8e,-.30,1.12,.52,1.08,[.55,1],1);oct(M.ashlar,0xb8b1a2,.22,.98,.10,.96,[.8,1],1);let y=.32,r=.74;
  for(let k=0;k<5;k++){const h=1.04-.07*k;oct(M.ashlar,0xc9c0ad,y,r,h,r*.985,[.62,.48]);for(let i=0;i<n;i++){const a=i/n*TAU,R=r*Math.cos(Math.PI/n),b=(i+.5)/n*TAU;const door=(i+k)%2===0;o.id++;if(!lod||i%2===0){const bx=(m,c,cy,w,hh,d,op={})=>o.box(m,c,Math.sin(a)*(R+d/2-.01),cy,Math.cos(a)*(R+d/2-.01),w,hh,d,{yaw:a,...op});if(door){bx(M.ashlar,0x9f9786,y+h*.38,r*.40,h*.62,.030,{b:lod?0:.008});bx(M.paper,0x7a6442,y+h*.36,r*.27,h*.52,.034,{ao:[.6,.5]});}else if(!lod)bx(M.ashlar,0xaea591,y+h*.42,r*.30,h*.50,.030,{b:.010,ao:[.8,.7]});}
     o.post(M.ashlar,0xb7ae9b,Math.sin(b)*r,y+h/2,Math.cos(b)*r,.048,h,{n:lod?4:7,ao:[.8,.5]});if(!lod)for(const e of [-1,1]){const q=a+e*.18;o.box(M.ashlar,0xa69e8c,Math.sin(q)*(r+.05),y+h-.06,Math.cos(q)*(r+.05),.075,.10,.16,{yaw:a,b:.010,ao:[.6,.5]});}}
   const e=r*1.50,yy=y+h;oct(M.dark,0x3a342b,yy-.012,r*.98,.012,e*.98,[.4,.6]);oct(M.ashlar,0x8f8778,yy,e,.045,e,[.7,.9]);oct(M.tile,0x77726a,yy+.045,e,.24,r*.90,[1,.8]);if(!lod)for(let i=0;i<n;i++){const b=(i+.5)/n*TAU,p=(R,Y)=>[Math.sin(b)*R,Y,Math.cos(b)*R];o.beam(M.ashlar,0x969080,p(e*1.05,yy+.12),p(r*.92,yy+.30),.055,.060);}
   if(k<4){oct(M.ashlar,0xb0a897,yy+.285,r*1.06,.05,r*1.06,[.8,1],1);if(!lod)for(let i=0;i<n;i++){const b=(i+.5)/n*TAU,c=(i+1.5)/n*TAU,p=(t,Y)=>[Math.sin(t)*r*1.04,Y,Math.cos(t)*r*1.04];o.beam(M.ashlar,0xb7ae9b,p(b,yy+.45),p(c,yy+.45),.030,.035);o.beam(M.ashlar,0xb7ae9b,p(b,yy+.39),p(c,yy+.39),.022,.022);}}
   y=yy+.33;r*=.895;}
  oct(M.tile,0x77726a,y-.05,r*1.35,.34,.10,[1,1]);o.post(M.dark,0x4c463c,0,y+.86,0,.035,1.25,{n:6,ao:[1,1]});for(let k=0;k<6;k++)o.post(M.dark,0x5b5345,0,y+.42+k*.13,0,.15-.018*k,.045,{n:lod?6:10,cap:1,ao:[.9,1]});o.post(M.lacquer,0x9b8a58,0,y+1.42,0,.07,.13,{n:8,r2:.02,cap:1});top=y+1.5;o.lamps=[];}
 if(name==='beacon'){o.box(M.ashlar,0xa79e8c,0,.10,0,3.7,.62,1.46,{b:lod?0:.035,ao:[.55,1]});if(!lod){o.box(M.ashlar,0xb8b0a0,0,.43,.66,3.66,.18,.10,{b:.02});o.box(M.ashlar,0xb8b0a0,0,.43,-.66,3.66,.18,.10,{b:.02});for(let k=0;k<3;k++)o.box(M.ashlar,0xa79e8c,0,.28-k*.12,.76+k*.09,.6,.12,.10,{b:.012});}
  for(let k=-2;k<=2;k++){o.post(M.ashlar,0xb3a994,k*.68,.80,0,.27,.80,{n:lod?6:12,r2:.17,ao:[.65,1]});o.post(M.ashlar,0x8d8474,k*.68,1.22,0,.19,.07,{n:lod?6:12,cap:1,ao:[.9,1]});o.post(M.dark,0x1d1814,k*.68,1.262,0,.11,.02,{n:lod?5:9,cap:1});if(!lod){o.box(M.ashlar,0x8d8474,k*.68,.55,.262,.20,.27,.05,{b:.01});o.box(M.dark,0x1d1814,k*.68,.53,.272,.12,.19,.05,{});}}o.lamps=[[-1.36,1.35,0]];top=1.3;}
 if(name==='torii'){const red=0xa8412c;for(const e of [-1,1]){o.box(M.ashlar,0x8f8b82,e*.62,-.02,0,.30,.28,.30,{b:lod?0:.03,ao:[.6,1]});o.post(M.lacquer,red,e*.61,.98,0,.062,1.80,{n:lod?6:12,r2:.050,ao:[.75,.7]});o.post(M.lacquer,0x26221f,e*.615,.20,0,.068,.18,{n:lod?6:12});}o.box(M.lacquer,red,0,1.50,0,1.62,.095,.070,{b:lod?0:.012,skip:''});o.box(M.lacquer,red,0,1.66,0,.13,.24,.060,{b:lod?0:.010});const n=lod?2:8,pt=(i,y)=>{const u=i/n*2-1;return [u*1.02,y+.09*u*u,0];};for(let i=0;i<n;i++){o.beam(M.lacquer,red,pt(i,1.84),pt(i+1,1.84),.12,.10);o.beam(M.lacquer,0x24211f,pt(i,1.92),pt(i+1,1.92),.17,.055);}o.lamps=[];top=1.95;}
 if(EXTRA[name])top=EXTRA[name](o,lod);
 const geo=o.build(T);return {geo,tris:o.tris,lamps:o.lamps||[],top};}
export const ARCH_NAMES=[...Object.keys(PLAN),'pagoda','beacon','torii'];
export function archType(T,arch,name){if(arch.types[name])return arch.types[name];const a=compose(T,name,0),b=compose(T,name,1),g=a.geo.boundingBox;for(const q of [a,b])q.geo.userData.shared=true;return arch.types[name]={name,geo:[a.geo,b.geo],tris:[a.tris,b.tris],lamps:a.lamps,half:[Math.max(g.max.x,-g.min.x),Math.max(g.max.z,-g.min.z)],height:a.top};}
export {pen as archPen,roof as archRoof};
