// Harbour light r2 (2027-01-01). 짱쌤 from DAOL ACADEMY
// Visual only: a slow cosmetic day, dusk and night near a finished harbour town, a sky-made environment map, one soft shadow map and warm lantern glow.
// Reads nothing from saves and writes nothing. Far from such a town the sea looks exactly as before.
import {harborUniforms,setHarborEnv,harborMaterial} from './jv_harbor_arch.js?v=6';
const mix=(a,b,k)=>a+(b-a)*k,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=x=>x*x*(3-2*x);
const PHASE={ // sky low, sky high, cloud, sun colour, sun power, hemi sky, hemi ground, hemi power, sea brightness, fog, lamps
 day:{lo:[.72,.81,.79],hi:[.29,.53,.65],cl:[.94,.91,.84],sun:[1,.752,.405],sp:3.0,hs:[1,.896,.638],hg:[.117,.314,.309],hp:2.0,sea:[1,1,1],fog:[.66,.78,.75],lamp:0},
 dusk:{lo:[.86,.58,.40],hi:[.27,.31,.46],cl:[.93,.62,.47],sun:[1,.42,.16],sp:2.15,hs:[.62,.47,.48],hg:[.10,.13,.17],hp:1.35,sea:[.66,.56,.60],fog:[.67,.53,.46],lamp:.80},
 night:{lo:[.17,.24,.33],hi:[.045,.075,.14],cl:[.24,.29,.37],sun:[.42,.56,.82],sp:.72,hs:[.24,.32,.46],hg:[.03,.05,.08],hp:.85,sea:[.27,.33,.42],fog:[.15,.21,.28],lamp:1}};
export const skyLight={skyLo:{value:null},skyHi:{value:null},skyCl:{value:null},seaLum:{value:null},seaFog:{value:null}};
// The town's shadows never move, so the wide 25-read filter of PCFSoft is not needed: a map with twice the texel and one bilinear step gives the same soft edge for 4 reads a pixel.
let slim=null;function slimShadow(T){if(slim!==null)return slim;const c=T.ShaderChunk,s=c.shadowmap_pars_fragment,a=s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'),b=s.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )',a);if(a<0||b<0)return slim=false;
 try{c.shadowmap_pars_fragment=s.slice(0,a)+`#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
 vec2 texelSize=vec2(1.)/shadowMapSize,uv=shadowCoord.xy,f=fract(uv*shadowMapSize+.5);uv-=f*texelSize;f=f*f*(3.-2.*f);
 shadow=mix(mix(texture2DCompare(shadowMap,uv,shadowCoord.z),texture2DCompare(shadowMap,uv+vec2(texelSize.x,0.),shadowCoord.z),f.x),mix(texture2DCompare(shadowMap,uv+vec2(0.,texelSize.y),shadowCoord.z),texture2DCompare(shadowMap,uv+texelSize,shadowCoord.z),f.x),f.y);
 `+s.slice(b);return slim=true;}catch(e){return slim=false;}}
let choice=null;try{choice=new URLSearchParams(location.search).get('harborlight');}catch{}
let forced=PHASE[choice]?choice:null;
export function createHarborLight(T,{renderer,world,sun,hemi,low=false}){
 for(const k of Object.keys(skyLight))skyLight[k].value??=new T.Vector3(1,1,1);
 const cur={k:0,q:'day'},now3={},st={quality:low?'light':'high',shadow:false,env:false,phase:'day',near:null};let t0=performance.now(),want='day',focus=null,scene=null,envs={},lastEnv='',shadowKey='';
 const sunDir=new T.Vector3(-80,60,-50).normalize(),v=new T.Vector3();
 if(!low){try{renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;const c=sun.shadow,k=slimShadow(T)?1024:2048;st.shadowMap=k;c.mapSize.set(k,k);c.camera.near=5;c.camera.far=170;c.bias=k<2000?-.0006:-.0004;c.normalBias=k<2000?.055:.035;c.radius=2.5;world.add(sun.target);}catch(e){console.warn('Soft shadows unavailable',e);}}
 // Sky-made environment: the same three colours as the visible dome, plus a sun disc and dark sea. No outside HDRI.
 function envFor(name){if(envs[name])return envs[name];const p=PHASE[name],pm=new T.PMREMGenerator(renderer),s=new T.Scene(),u={lo:{value:new T.Vector3(...p.lo)},hi:{value:new T.Vector3(...p.hi)},sunC:{value:new T.Vector3(...p.sun).multiplyScalar(p.sp*2.4)},d:{value:sunDir}};
  const m=new T.Mesh(new T.SphereGeometry(10,32,16),new T.ShaderMaterial({side:T.BackSide,uniforms:u,vertexShader:'varying vec3 r;void main(){r=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 lo,hi,sunC,d;varying vec3 r;void main(){vec3 n=normalize(r);vec3 c=n.y>0.?mix(lo,hi,pow(n.y,.55)):mix(lo*.45,vec3(.03,.10,.12)*(.4+lo.r),smoothstep(0.,-.25,n.y));c=pow(c,vec3(2.2))+sunC*pow(max(dot(n,d),0.),90.);gl_FragColor=vec4(c,1.);}'}));s.add(m);
  try{envs[name]=pm.fromScene(s,.02).texture;}catch(e){envs[name]=null;}m.geometry.dispose();m.material.dispose();pm.dispose();return envs[name];}
 const mats=[];
 function attach(group,town){ // a newly installed coast; town={x,z} or null
  scene=group;focus=town||null;mats.length=0;group?.traverse(o=>{if(o.name==='shore-wash'||o.name==='fogged-connected-inland')mats.push([o.material,o.material.color.clone()]);});
  if(focus&&harborMaterial()){const e=envFor('day');if(e){setHarborEnv(e,.55);lastEnv='day';st.env=true;}}
  if(!low&&renderer.shadowMap.enabled){const on=!!focus;if(sun.castShadow!==on)sun.castShadow=on;if(on){const c=sun.shadow.camera,R=21;c.left=c.bottom=-R;c.right=c.top=R;c.updateProjectionMatrix();sun.target.position.set(focus.x,0,focus.z);sun.position.copy(sun.target.position).addScaledVector(sunDir,85);sun.target.updateMatrixWorld();group.traverse(o=>{if(!o.isMesh||/shade|wash|glow|pool|streak|street|fogged/.test(o.name))return;const m=o.material;if(o.isInstancedMesh){o.receiveShadow=catches(o);o.castShadow=!!m&&!m.transparent;}else if(m?.isMeshStandardMaterial){o.receiveShadow=true;}});renderer.shadowMap.needsUpdate=true;}else{sun.position.copy(sunDir).multiplyScalar(110);sun.target.position.set(0,0,0);}st.shadow=on;}
 }
 // trees, reeds and loose rocks still cast; only ground, buildings, timber and boats are asked to show a shadow
 const catches=o=>/^(harbor|pier|shore)/.test(o.name)||/^coast-kit-(?!strata|cliff|reed|pine|broad|palm|mangrove|bush|tree|rock)/.test(o.name)||o.material?.userData?.jvPier!==undefined;
 const at=[0,0,0],lerp3=(a,b,k)=>{for(let i=0;i<3;i++)at[i]=mix(a[i],b[i],k);return at;};
 function frame({now,dt,x,z,rain=0}){
  const d=focus?Math.hypot(focus.x-x,focus.z-z):999,close=d<78;let goal='day';
  if(forced)goal=forced;else if(close){const m=((now-t0)/1000)%480;goal=m<285?'day':m<385?'dusk':m<435?'night':m<455?'dusk':'day';}
  if(goal!==want){want=goal;}
  // blend between neighbours only, about 14 seconds a step (at once when a check forces one phase)
  const order=['day','dusk','night'],pos=order.indexOf(want),step=forced?1:dt/14;cur.k+=clamp(pos-cur.k,-step,step);if(cur.k===0&&!st.on){return;}
  const i=Math.min(1,Math.floor(cur.k)),k=ease(clamp(cur.k-i)),a=PHASE[order[i]],b=PHASE[order[i+1]];st.on=cur.k>0;st.phase=order[Math.round(cur.k)];
  skyLight.skyLo.value.set(...lerp3(a.lo,b.lo,k));skyLight.skyHi.value.set(...lerp3(a.hi,b.hi,k));skyLight.skyCl.value.set(...lerp3(a.cl,b.cl,k));skyLight.seaLum.value.set(...lerp3(a.sea,b.sea,k));skyLight.seaFog.value.set(...lerp3(a.fog,b.fog,k));
  sun.color.setRGB(...lerp3(a.sun,b.sun,k));sun.intensity=mix(a.sp,b.sp,k);hemi.color.setRGB(...lerp3(a.hs,b.hs,k));hemi.groundColor.setRGB(...lerp3(a.hg,b.hg,k));hemi.intensity=mix(a.hp,b.hp,k);
  const f=skyLight.seaFog.value,w=clamp(cur.k);world.fog.color.lerp(v2.setRGB(f.x,f.y,f.z,T.SRGBColorSpace),w*(1-.4*rain));world.background.copy(world.fog.color);
  harborUniforms.glow.value=mix(a.lamp,b.lamp,k);const s=skyLight.seaLum.value;for(const [m,c] of mats)m.color.setRGB(c.r*s.x*s.x,c.g*s.y*s.y,c.b*s.z*s.z);
  const e=st.phase;if(focus&&e!==lastEnv&&harborMaterial()){const tex=envFor(e);if(tex)setHarborEnv(tex,e==='day'?.55:.7);lastEnv=e;}
 }
 const v2=new T.Color();
 skyLight.skyLo.value.set(...PHASE.day.lo);skyLight.skyHi.value.set(...PHASE.day.hi);skyLight.skyCl.value.set(...PHASE.day.cl);skyLight.seaLum.value.set(1,1,1);skyLight.seaFog.value.set(...PHASE.day.fog);
 // One extra shadow pass when a ship has come to rest, so she stands on the jetty's light too; and one to clear it.
 function ship(root,on){if(low||!st.shadow||!root)return;root.traverse(o=>{if(o.isMesh)o.castShadow=on;});renderer.shadowMap.needsUpdate=true;}
 return {attach,ship,town:()=>!!focus&&!low,frame,set(p){forced=PHASE[p]?p:null;},status:()=>({...st,glow:+harborUniforms.glow.value.toFixed(2),blend:+cur.k.toFixed(2)})};
}
// ── lantern halo, warm pool on the ground, trail on the water ── all follow one uniform and vanish by day
export function lampLayer(T,lamps,{ground,sea,low}){const group=new T.Group();if(!lamps.length)return group;const u=harborUniforms.glow;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(lamps.flatMap(l=>[l[0],l[1],l[2]]),3));
 const halo=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{k:u},vertexShader:'varying float f;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float d=-m.z;gl_Position=projectionMatrix*m;gl_PointSize=clamp(projectionMatrix[1][1]*620./max(d,1.),3.,120.);f=exp(-d*.012);}',fragmentShader:'uniform float k;varying float f;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.||k<.01)discard;float a=pow(1.-r,2.6)*.62+exp(-r*r*46.)*.75;gl_FragColor=vec4(vec3(1.,.52,.20),clamp(a*k*f,0.,1.));}'}));halo.name='harbor-lamp-glow';halo.renderOrder=6;halo.onBeforeRender=()=>{};group.add(halo);
 const vp=[],vc=[],pool=(x,z,rx,rz,a,c,h)=>{const N=6;for(let i=0;i<N;i++)for(let j=0;j<N;j++)for(const [p,q] of [[0,0],[0,1],[1,0],[1,0],[0,1],[1,1]]){const e=(i+p)/N*2-1,f=(j+q)/N*2-1,ca=Math.cos(a),sa=Math.sin(a),X=x+e*rx*ca+f*rz*sa,Z=z-e*rx*sa+f*rz*ca;const y=h(X,Z);vp.push(X,y,Z);vc.push(y<.26?0:c*Math.pow(Math.max(0,1-e*e-f*f),1.5));}};
 for(const l of lamps){pool(l[0],l[2],1.05,1.05,0,.42,(x,z)=>(ground(x,z)??-9)+.07);if(low&&l[3]){const s=l[3];pool(l[0]+Math.sin(s.a)*s.d,l[2]+Math.cos(s.a)*s.d,.28,1.7,s.a,.34,()=>.30);}}
 const p=new T.BufferGeometry();p.setAttribute('position',new T.Float32BufferAttribute(vp,3));p.setAttribute('w',new T.Float32BufferAttribute(vc,1));const m=new T.Mesh(p,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,uniforms:{k:u},vertexShader:'attribute float w;varying float a;void main(){a=w;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float k;varying float a;void main(){if(k*a<.004)discard;gl_FragColor=vec4(vec3(1.,.47,.16),a*k);}'}));m.name='harbor-lamp-pool';m.renderOrder=3;group.add(m);return group;}
