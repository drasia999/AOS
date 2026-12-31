// Close 3D view of a naval broadside. Presentation only: it listens to the shot / impact signals that the
// existing battle code already sends, and never decides hits, damage, turns or timing.
import * as T from './vendor/three/build/three.module.js';
import {GLTFLoader} from './vendor/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/three/examples/jsm/libs/meshopt_decoder.module.js';
import {BROADSIDE_PORTS} from './jv_ship_broadside_ports.js?v=1';
import {oarRig} from './jv_sailing_oars.js?v=int7a';
import {stripFrozenOars,oarRigPlus,visualYawFix} from './jv_sailing_oars_plus.js?v=sea3d1';
import {sailRequest,sailFile,sailRendered,stableSailBounds,shapeSail} from './jv_ship_sailrig.js?v=rig10';
const LEN=8.7,KEEL=-.62,DEG=Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a+(b-a)*k;
const WAVES=[[.105,14,.35,1.15],[.075,8.3,-.55,1.55],[.045,5.1,1.25,1.95],[.024,3.05,-1.4,2.5]].map(([a,l,d,w])=>({a,kx:Math.cos(d)*2*Math.PI/l,kz:Math.sin(d)*2*Math.PI/l,w}));
// own number stream: the battle's Math.random order is never touched by visuals
let rs=0x2545f491;const rand=()=>{rs^=rs<<13;rs^=rs>>>17;rs^=rs<<5;return (rs>>>0)/4294967296;};
const height=(x,z,t)=>WAVES.reduce((s,q)=>s+q.a*Math.sin(q.kx*x+q.kz*z+q.w*t),0);
const f=v=>v.toFixed(5),WAVE_GLSL=`vec3 wave(vec2 p,float t){vec3 s=vec3(0.);float a;${WAVES.map(q=>`a=${f(q.kx)}*p.x+${f(q.kz)}*p.y+${f(q.w)}*t;s+=vec3(${f(q.a)}*sin(a),${f(q.a)}*cos(a)*vec2(${f(q.kx)},${f(q.kz)}));`).join('')}return s;}`;
const NOISE=`float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y*3.7);}
float vn(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.52+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.14+vn(p*8.3+1.9)*.07;}`;
const SKY=`const vec3 SUN=vec3(-.52,.36,-.775);vec3 sky(vec3 r){float y=max(0.,r.y);vec3 c=mix(vec3(.80,.80,.74),vec3(.30,.50,.62),pow(y,.52));float s=max(0.,dot(r,normalize(SUN)));c+=vec3(1.,.72,.40)*(pow(s,9.)*.20+pow(s,260.)*.9);vec2 p=r.xz/(.13+y)*1.5;float n=fbm(p);float cl=smoothstep(.46,.74,n)*smoothstep(.01,.17,y);return mix(c,vec3(.95,.92,.86)-.16*smoothstep(.6,.9,n),cl*.72);}`;
export const status={active:false,ready:false,shots:0,impacts:0,hits:0,frames:0,ports:null,error:null,quality:'full',fps:null};
let cur=null;
const css=`#jv-close{position:fixed;inset:0;z-index:10900;background:#8fa7a6;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;font-family:system-ui,sans-serif;color:#fff3d6;opacity:0;transition:opacity .28s}#jv-close.on{opacity:1}#jv-close canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#jv-close .top,#jv-close .bot{position:absolute;left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));display:flex;gap:8px;align-items:center;pointer-events:none}#jv-close .top{top:max(10px,env(safe-area-inset-top));padding-right:52px;justify-content:space-between}#jv-close .bot{bottom:max(14px,env(safe-area-inset-bottom));justify-content:center;flex-wrap:wrap}
#jv-close .cap{background:#1b1712c9;border:1px solid #b8935a;border-radius:9px;padding:8px 12px;font-size:15px;line-height:1.35;font-weight:700;max-width:62vw}#jv-close .cap small{display:block;font-weight:500;font-size:14px;color:#e4d6b6}
#jv-close button{white-space:nowrap;flex:none;pointer-events:auto;min-height:48px;min-width:84px;padding:0 16px;border-radius:9px;border:1px solid #d7b97d;background:#ead9ae;color:#322315;font:700 16px system-ui;cursor:pointer}#jv-close button.fire{background:#a5341f;color:#fff1d4;border-color:#ffcf8a;min-width:128px}#jv-close button:disabled{opacity:.55;cursor:default}#jv-close button:focus-visible{outline:3px solid #fff3aa;outline-offset:2px}#jv-close .logo{position:absolute;right:max(10px,env(safe-area-inset-right));bottom:3px;font-size:10px;opacity:.6;pointer-events:none}`;

function disposeTree(o){o.traverse(m=>{m.geometry?.dispose?.();for(const x of [].concat(m.material||[])){for(const v of Object.values(x))if(v?.isTexture)v.dispose();x.dispose?.();}m.dispose?.();});}

// rig: 조선소에서 고른 돛. 그 돛의 모형을 못 읽으면 원래 돛으로 보여 준다.
async function loadShip(id,loader,manifest,scale=1,rig=null){
 const meta=manifest.models.find(m=>m.id===id);if(!meta)throw Error('model '+id);const q=sailRequest({fleet:[{id,sailRig:rig}]},0,id),base='assets/ships/models/';let file=sailFile(q,meta),g=null,box=null,rendered=sailRendered(q,meta,file);
 if(file!==meta.file)try{g=(await loader.loadAsync(base+file)).scene;box=stableSailBounds(T,q,rendered,new T.Box3().setFromObject(g));}catch(e){if(g)disposeTree(g);g=box=null;rendered=q.native||'original';console.warn('chosen sail model unavailable; using the original sail.',id,e);}
 if(!g){g=(await loader.loadAsync(base+meta.file)).scene;box=new T.Box3().setFromObject(g);}
 const size=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3()),len=LEN*scale,k=len/Math.max(size.x,size.y,size.z),fit=new T.Group(),pivot=new T.Group(),boat=new T.Group();
 fit.add(g);fit.scale.setScalar(k);fit.position.set(-c.x*k,-box.min.y*k+KEEL,-c.z*k);pivot.add(fit);pivot.rotation.y=(size.z>size.x?Math.PI/2:0)+(Number(meta.yawDegrees)||0)*DEG;boat.add(pivot);boat.updateMatrixWorld(true);
 const meshes=[];g.traverse(o=>{if(o.isMesh){meshes.push(o);for(const m of [].concat(o.material)){m.metalness=0;m.side=T.DoubleSide;m.roughness=Math.max(.72,m.roughness??1);if(m.map)m.map.anisotropy=4;}}});
 // hull width at the waterline, measured on the real mesh
 const v=new T.Vector3(),zs=[],xs=[];for(const o of meshes){const p=o.geometry.attributes.position,st=Math.max(1,p.count/9000|0);for(let i=0;i<p.count;i+=st){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(v.y>-.35&&v.y<.15){xs.push(v.x);if(Math.abs(v.x)<2)zs.push(Math.abs(v.z));}}}
 xs.sort((a,b)=>a-b);zs.sort((a,b)=>a-b);const at=(a,q,d)=>a.length?a[Math.floor((a.length-1)*q)]:d;
 return {id,g,q,meta,rendered,scale,len,boat,meshes,top:size.y*k+KEEL,half:clamp((at(xs,.98,3.6)-at(xs,.02,-3.6))/2,2,4.3*scale),beam:clamp(at(zs,.75,1),.4,1.8*scale)};
}
// 항해 화면과 같은 노를 그대로 쓴다. 모델에 굳어 있는 노는 빼고 움직이는 노를 단다. 포 구멍을 찾은 뒤에 불러 포 자리는 바뀌지 않는다.
function addOars(ship){
 try{const id=ship.id;ship.boat.updateMatrixWorld(true);const own=new T.Matrix4().makeRotationY(visualYawFix(id)).multiply(new T.Matrix4().makeScale(1/ship.scale,1/ship.scale,1/ship.scale)),to=own.clone().multiply(ship.boat.matrixWorld.clone().invert());let cut=0;
  for(const o of ship.meshes)cut+=stripFrozenOars(o,to.clone().multiply(o.matrixWorld),id);
  if(cut){const rig=oarRigPlus(id);rig.group.applyMatrix4(own.invert());ship.boat.add(rig.group);ship.oars=rig;}
  else{const rig=oarRig(id);if(rig){ship.g.add(rig.group);rig.sea?.(ship.boat);ship.oars=rig;}}
 }catch(e){console.warn('close view oars unavailable',ship.id,e);}
}
// 세로 화면 구도: 배 한 척의 겉모습을 대표하는 점들(선체·노·돛대 끝). 배 자체 좌표로 한 번만 잰다.
function outline(ship){
 const v=new T.Vector3(),N=8,rows=Array.from({length:N},()=>[]),inv=(ship.boat.updateMatrixWorld(true),ship.boat.matrixWorld.clone().invert()),h=ship.top-KEEL;
 for(const o of ship.meshes){const p=o.geometry.attributes.position,m=inv.clone().multiply(o.matrixWorld),st=Math.max(1,p.count/12000|0);for(let i=0;i<p.count;i+=st){v.fromBufferAttribute(p,i).applyMatrix4(m);const e=rows[clamp(Math.floor((v.y-KEEL)/h*N),0,N-1)];
  for(let j=0;j<8;j++){const q=v.x*Math.cos(j*Math.PI/4)+v.z*Math.sin(j*Math.PI/4);if(!e[j]||q>e[j].q)(e[j]=v.clone()).q=q;}}}
 const all=rows.flat().filter(Boolean),deck=1.5*ship.scale,low=all.filter(p=>p.y<deck),high=all.filter(p=>p.y>=deck);
 if(ship.oars?.state.count)for(const x of [-.72,.72])for(const z of [-1,1])low.push(new T.Vector3(x*ship.half,-.3,z*(ship.beam+2.0*ship.scale)));
 return {low,high};
}
/** 정해진 방향에서 모든 점이 화면 안에 드는 가장 가까운 카메라 자리. pts=[점, 위 여백, 아래 여백] (화면 반높이 비율) */
function frameAll(yaw,pitch,fov,aspect,pts){
 const t=Math.tan(fov*DEG/2),tx=t*aspect*.92,c=Math.cos(pitch),f=new T.Vector3(-Math.cos(yaw)*c,-Math.sin(pitch),-Math.sin(yaw)*c),R=new T.Vector3().crossVectors(f,new T.Vector3(0,1,0)).normalize(),U=new T.Vector3().crossVectors(R,f);
 let r=-1e9,l=-1e9,u=-1e9,d=-1e9,n=1e9,far=-1e9,tu=t,td=t;for(const [p,top,bot] of pts){const x=p.dot(R),y=p.dot(U),z=p.dot(f);tu=t*(1-top);td=t*(1-bot);r=Math.max(r,x-tx*z);l=Math.max(l,-x-tx*z);u=Math.max(u,y-tu*z);d=Math.max(d,-y-td*z);n=Math.min(n,z);far=Math.max(far,z);}
 const top0=t*(1-pts[0][1]),bot0=t*(1-pts[0][2]),back=Math.max((r+l)/(2*tx),(u+d)/(top0+bot0),2-n),cx=(r-l)/2,lo=u-top0*back,hi=bot0*back-d,cy=(lo+hi)/2,at=(n+far)/2;
 return {r:at+back,focus:R.clone().multiplyScalar(cx).addScaledVector(U,cy).addScaledVector(f,at),eye:R.clone().multiplyScalar(cx).addScaledVector(U,cy).addScaledVector(f,-back),R,U,f};
}
const flat=(F,p)=>{const v=p.clone().sub(F.eye),z=v.dot(F.f);return [v.dot(F.R)/z,v.dot(F.U)/z];};
function wrap(P){const p=[...P].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),x=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=q=>{const h=[];for(const a of q){while(h.length>1&&x(h[h.length-2],h[h.length-1],a)<=0)h.pop();h.push(a);}h.pop();return h;};return half(p).concat(half(p.reverse()));}
const inside=(H,p)=>H.every((a,i)=>{const b=H[(i+1)%H.length];return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>=0;});
/** 두 배가 모두 들어오고 앞 배가 뒤 배의 선체를 덜 가리는 방향을 고른다. */
export function duoView(a,b,P,side,fov,w,h){
 const c=Math.cos(P.rel),s=Math.sin(P.rel),bx=Math.cos(P.th)*P.D,bz=Math.sin(P.th)*P.D,put=p=>new T.Vector3(bx+p.x*c-p.z*s,p.y,bz+p.x*s+p.z*c),lowB=b.low.map(put),highB=b.high.map(put),top=2*74/h,bot=2*92/h;
 const pts=[...a.low,...lowB,...a.high,...highB].map(p=>[p,top,bot]);let best=null;
 for(const off of [.15,.35,.55,.75,.95,1.15,1.35,-.35,-.65,-.95,-1.25])for(const pitch of [.40,.50,.60,.70]){const yaw=P.th+Math.PI-side*off,F=frameAll(yaw,pitch,fov,w/h,pts),H=wrap([...a.low,...a.high].map(p=>flat(F,p))),hid=lowB.filter(p=>inside(H,flat(F,p))).length/lowB.length,score=F.r*(1+hid*.9+(pitch-.4)*.35+(off<0?.06:0));if(!best||score<best.score)best={score,yaw,pitch,r:F.r,focus:F.focus,hid};}
 return best;
}
// The verified port list is stored in side-picture percentages. Rebuild that same picture camera and cast each
// point onto the hull, so smoke and shot leave the model exactly where its ports are.
function findPorts(ship,side){
 const list=BROADSIDE_PORTS[ship.id]?.[side]||[],s=side==='starboard'?1:-1,h=(ship.top-KEEL)/ship.len,target=h*.46,cam=new T.OrthographicCamera(-.84,.84,.84,-.84,.05,30);cam.position.set(0,target+.28,3.2*s);cam.lookAt(0,target,0);cam.updateMatrixWorld(true);cam.updateProjectionMatrix();
 ship.boat.updateMatrixWorld(true);const toN=new T.Matrix4().makeScale(1/ship.len,1/ship.len,1/ship.len).multiply(new T.Matrix4().makeTranslation(0,-KEEL,0)).multiply(ship.boat.matrixWorld.clone().invert()),v=new T.Vector3();let l=9,r=-9,t=-9,b=9;
 for(const o of ship.meshes){const p=o.geometry.attributes.position,m=toN.clone().multiply(o.matrixWorld);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m).project(cam);l=Math.min(l,v.x);r=Math.max(r,v.x);b=Math.min(b,v.y);t=Math.max(t,v.y);}}
 const pad=4/512;l-=pad;r+=pad;t+=pad;b-=pad;const ray=new T.Raycaster(),back=toN.clone().invert(),out=[],shoot=(px,py)=>{const o=new T.Vector3(l+(r-l)*px,t-(t-b)*py,-1).unproject(cam).applyMatrix4(back),e=new T.Vector3(l+(r-l)*px,t-(t-b)*py,1).unproject(cam).applyMatrix4(back);ray.set(o,e.sub(o).normalize());return ray.intersectObjects(ship.meshes,false)[0]?.point||null;};
 for(const [x,y] of list){const p=shoot(x/100,y/100);if(p&&p.z*s>.15)out.push(ship.boat.worldToLocal(p.clone()));}
 if(!out.length)for(const x of [-1.8,-.6,.6,1.8]){ray.set(new T.Vector3(x,.55,6*s),new T.Vector3(0,0,-s));const p=ray.intersectObjects(ship.meshes,false)[0]?.point;out.push(p?p.clone():new T.Vector3(x,.55,ship.beam*s));}
 return {verified:list.length>0,points:out};
}
const FX_V=`attribute vec4 a0,a1,a2;uniform float now;uniform vec3 drift;varying vec2 vP;varying vec4 vI;varying float vNear;void main(){float age=now-a0.w,q=age/a1.w;vI=vec4(q,a2.z,a2.w,0.);vP=position.xy*2.;if(q<0.||q>=1.){gl_Position=vec4(9.);return;}
 float ty=a2.z,sz=mix(a2.x,a2.y,ty<.5?1.-pow(1.-q,2.6):q);vec3 p=a0.xyz;
 if(ty<.5){float k=2.7;p+=a1.xyz*(1.-exp(-k*age))/k+drift*age*(.35+.8*fract(a2.w*7.))+vec3(0.,.16*age,0.);}else if(ty<1.5||ty>3.5&&ty<4.5)p+=a1.xyz*age;else{p+=a1.xyz*age;p.y-=1.9*age*age;}
 vec4 mv=viewMatrix*vec4(p,1.);vNear=smoothstep(.7,2.4,-mv.z);float an=a2.w*6.283+(ty<.5?q*(a2.w-.5)*1.6:ty>1.5&&ty<2.5?age*(8.+9.*a2.w):0.),c=cos(an),s=sin(an);vec2 o=position.xy;if(ty>1.5&&ty<2.5)o.y*=.20+.14*fract(a2.w*9.);if(ty>3.5&&ty<4.5){mv.xy+=vec2(o.x*.62,o.y+.42)*sz;}else mv.xy+=mat2(c,-s,s,c)*o*sz;gl_Position=projectionMatrix*mv;}`;
const FX_F=NOISE+`varying vec2 vP;varying vec4 vI;varying float vNear;void main(){float q=vI.x,ty=vI.y,sd=vI.z,r=length(vP);
 if(ty<.5){if(r>1.)discard;vec2 u=vP*1.15+sd*41.;float n=fbm(u+q*.7),e=fbm(u*2.1-q);float d=smoothstep(.10+.30*q,.66+.18*q,n*.78+.62*(1.-r))*(1.-smoothstep(.55,1.,r));float hot=(1.-smoothstep(0.,.055,q));vec3 c=mix(vec3(.50,.49,.47),vec3(.93,.90,.84),clamp(e*1.05+vP.y*.28,0.,1.));c=mix(c,vec3(1.,.62,.24),hot*.75);float a=d*(1.-smoothstep(.28,1.,q))*smoothstep(0.,.018,q)*.90*vNear;gl_FragColor=vec4(c*a,a);}
 else if(ty<1.5){float an=atan(vP.y,vP.x);float st=.55+.45*fbm(vec2(an*2.2+sd*20.,sd*9.));float k=max(0.,1.-r/(st*(1.15-.35*q)));float g=pow(k,1.25)*(1.-q);vec3 c=mix(vec3(1.,.36,.06),vec3(1.,.92,.66),smoothstep(.12,.62,k));gl_FragColor=vec4(c*g*1.5,g*.35);}
 else if(ty<2.5){if(abs(vP.x)>1.||abs(vP.y)>1.)discard;float a=1.-smoothstep(.75,1.,q);vec3 c=mix(vec3(.30,.18,.10),vec3(.72,.50,.30),fract(sd*13.));gl_FragColor=vec4(c*a,a);}
 else if(ty<3.5){float a=(1.-smoothstep(.2,1.,r))*(1.-q)*.85;gl_FragColor=vec4(vec3(.90,.96,.96)*a,a);}
 else if(ty<4.5){vec2 p=vP;float w=.34+.34*max(0.,p.y)+.10*sin(p.y*7.+sd*20.);float n=fbm(vec2(p.x*3.2,p.y*2.-q*3.4)+sd*30.);float top=smoothstep(1.,.15,p.y+.55*(1.-n)+(q*1.1-.35));float a=smoothstep(w,w*.35,abs(p.x))*smoothstep(-1.,-.86,p.y)*top*smoothstep(.22,.55,n+.25)*(1.-smoothstep(.62,1.,q))*.88;gl_FragColor=vec4(vec3(.88,.95,.95)*a,a);}
 else{float a=(1.-smoothstep(.1,1.,r))*(1.-q);gl_FragColor=vec4(vec3(1.,.62,.20)*a*1.3,a*.2);}}`;
function particles(n){const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));g.setIndex([0,1,2,0,2,3]);const A=[0,1,2].map(i=>{const a=new T.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(T.DynamicDrawUsage);g.setAttribute('a'+i,a);return a;});A[0].array.fill(-99);g.instanceCount=n;
 const m=new T.ShaderMaterial({uniforms:{now:{value:0},drift:{value:new T.Vector3()}},vertexShader:FX_V,fragmentShader:FX_F,transparent:true,depthWrite:false,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}),mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=5;let i=0;
 return {mesh,u:m.uniforms,emit(p,v,birth,life,s0,s1,type,seed=rand()){A[0].setXYZW(i,p.x,p.y,p.z,birth);A[1].setXYZW(i,v.x,v.y,v.z,life);A[2].setXYZW(i,s0,s1,type,seed);for(const a of A)a.needsUpdate=true;i=(i+1)%n;}};}
function waterMesh(low){const R=low?76:112,S=low?110:168,p=[],ix=[];for(let i=0;i<=R;i++){const r=.05+260*Math.pow(i/R,2.75);for(let j=0;j<S;j++){const a=j/S*2*Math.PI;p.push(Math.cos(a)*r,0,Math.sin(a)*r);if(i<R){const k=i*S+j,n=i*S+(j+1)%S;ix.push(k,n,k+S,n,n+S,k+S);}}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);
 const m=new T.ShaderMaterial({uniforms:{t:{value:0},eye:{value:new T.Vector3()},at:{value:new T.Vector2()},hullA:{value:new T.Vector4()},hullB:{value:new T.Vector4()},rotA:{value:new T.Vector2(1,0)},rotB:{value:new T.Vector2(1,0)},refl:{value:null},reflOn:{value:0},res:{value:new T.Vector2(1,1)},flash:{value:new T.Vector4()}},side:T.DoubleSide,
  vertexShader:`uniform float t;uniform vec2 at;varying vec3 vW;varying vec3 vS;${WAVE_GLSL}void main(){vec2 p=position.xz+at;vec3 w=wave(p,t);float k=1.-smoothstep(26.,85.,length(position.xz));vS=w*k;vW=vec3(p.x,w.x*k,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  fragmentShader:NOISE+SKY+`uniform float t,reflOn;uniform vec3 eye;uniform vec4 hullA,hullB,flash;uniform vec2 rotA,rotB,res;uniform sampler2D refl;varying vec3 vW,vS;
  float hull(vec2 p,vec4 h,vec2 r){vec2 d=p-h.xy;d=vec2(d.x*r.x+d.y*r.y,-d.x*r.y+d.y*r.x);vec2 q=d/vec2(h.z,h.w*(1.-.25*pow(abs(d.x)/h.z,2.)));return (length(q)-1.)*h.w;}
  void main(){vec3 E=eye-vW;float dist=length(E);vec3 V=E/dist;vec2 p=vW.xz;float fine=1.-smoothstep(8.,60.,dist);vec2 e=vec2(.05,0.);
   #define D(q) (vn((q)*1.7+vec2(t*.55,t*.35))*.070+vn((q)*3.9+vec2(-t*.8,t*.6))*.034*mix(.4,1.,fine)+vn((q)*9.1+vec2(t*1.3,-t*.9))*.011*fine)
   float d0=D(p);vec2 g=vec2(D(p+e.xy)-d0,D(p+e.yx)-d0)/e.x;float far=1.-.90*smoothstep(14.,95.,dist);vec3 N=normalize(vec3(-(vS.y+g.x*1.15)*far,1.,-(vS.z+g.y*1.15)*far));
   float c=max(.02,dot(N,V)),F=.025+.975*pow(1.-c,5.);vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 s=sky(R);
   if(reflOn>.5){vec2 uv=gl_FragCoord.xy/res+N.xz*vec2(.16,.10)*min(1.,9./dist);vec4 m=texture2D(refl,clamp(uv,.001,.999));vec3 mc=pow(m.rgb/(m.rgb*.6+.55),vec3(.4545));s=mix(s,mc*.92,m.a*.86);}
   float crest=clamp(vS.x*2.1+.42,0.,1.);vec3 body=mix(vec3(.022,.115,.145),vec3(.075,.295,.300),crest*crest)+vec3(.05,.13,.10)*pow(max(0.,dot(V,normalize(SUN*vec3(1.,0.,1.)))*-.5+.5),2.)*crest;
   vec3 col=mix(body,s,clamp(F*1.15,0.,1.));vec3 H=normalize(V+normalize(SUN));col+=vec3(1.,.82,.55)*pow(max(0.,dot(N,H)),260.)*1.6;
   float ha=hull(p,hullA,rotA),hb=hull(p,hullB,rotB),h=min(ha,hb),n=fbm(p*2.3+vec2(t*.22,-t*.15)),n2=fbm(p*5.7-vec2(t*.4,0.));float foam=smoothstep(.55,0.,h-.10+(n-.5)*.75)*smoothstep(.30,.62,n2+.18)*.80;foam+=smoothstep(.80,.98,crest+.24*(n-.4))*smoothstep(.46,.70,n2)*.55*fine;foam+=smoothstep(.10,0.,abs(h-.55-.35*sin(t*.7)))*smoothstep(.45,.7,n)*.22;
   float occ=1.-.50*smoothstep(.9,-.1,h);col=mix(col*occ,vec3(.86,.92,.90),clamp(foam,0.,.92));
   vec3 fl=flash.xyz-vW;float fd=length(fl);col+=vec3(1.,.55,.20)*flash.w*(.07+1.3*pow(max(0.,dot(N,normalize(V+fl/fd))),24.))/(1.+fd*fd*.55);
   col=mix(col,vec3(.745,.765,.72),1.-exp(-pow(dist*.0088,1.6)));gl_FragColor=vec4(col,1.);}`});const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;return mesh;}

export function active(){return !!cur;}
export async function open(api){
 if(cur)return false;const me=cur={api,events:[],dead:false};Object.assign(status,{active:true,ready:false,shots:0,impacts:0,hits:0,frames:0,ports:null,error:null,quality:'full',fps:null});
 const low=innerWidth<=768||innerHeight<=480||matchMedia('(pointer: coarse)').matches||(Number(navigator.deviceMemory)||8)<=4,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!document.getElementById('jv-close-css')){const s=document.createElement('style');s.id='jv-close-css';s.textContent=css;document.head.append(s);}
 const el=me.el=document.createElement('section');el.id='jv-close';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','해전 근접 보기');el.innerHTML='<div class="top"><div class="cap" aria-live="polite"><span></span><small></small></div><button type="button" data-c="back">전장으로</button></div><div class="bot"><button type="button" data-c="view">적선 옆</button><button type="button" class="fire" data-c="fire">포격</button></div><div class="logo">짱쌤 from DAOL ACADEMY</div>';
 const [capT,capS]=[el.querySelector('.cap span'),el.querySelector('.cap small')],bBack=el.querySelector('[data-c=back]'),bFire=el.querySelector('[data-c=fire]'),bView=el.querySelector('[data-c=view]');capT.textContent=api.a.ko+' 옆으로 다가가는 중';capS.textContent='잠시만 기다려 주세요';bFire.disabled=bView.disabled=true;document.body.append(el);me.focus=document.activeElement;requestAnimationFrame(()=>el.classList.add('on'));bBack.focus({preventScroll:true});
 let renderer,raf=0,rt=null;const scene=new T.Scene();
 function stop(reason='closed'){if(me.dead)return;me.dead=true;cancelAnimationFrame(raf);removeEventListener('resize',me.size);if(cur===me)cur=null;Object.assign(status,{active:false,ready:false,reason});disposeTree(scene);rt?.dispose();if(renderer){renderer.domElement.removeEventListener('webglcontextlost',lost);renderer.dispose();try{renderer.forceContextLoss();}catch{}}el.remove();try{me.focus?.isConnected&&me.focus!==document.body&&me.focus.focus({preventScroll:true});}catch{}api.closed?.(reason);}
 me.stop=stop;const lost=e=>{e.preventDefault();status.error='context lost';stop('context lost');};
 bBack.onclick=()=>stop('back');el.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();stop('back');}});
 try{
  renderer=new T.WebGLRenderer({antialias:!low,powerPreference:'low-power',alpha:false});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.10;renderer.localClippingEnabled=true;renderer.setPixelRatio(Math.min(devicePixelRatio,low?1.25:1.5));renderer.domElement.addEventListener('webglcontextlost',lost);el.prepend(renderer.domElement);
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),manifest=await fetch('assets/ships/models/manifest.json').then(r=>{if(!r.ok)throw Error('manifest '+r.status);return r.json();}),[A,B]=await Promise.all([loadShip(api.a.id,loader,manifest,1,api.a.sailRig),loadShip(api.b.id,loader,manifest,clamp(api.scale||1,.7,1.4),api.b.sailRig)]);if(me.dead){disposeTree(A.boat);disposeTree(B.boat);return false;}
  const cam=new T.PerspectiveCamera(46,1,.08,600),sun=new T.DirectionalLight(0xffdfae,3.3);sun.position.set(-52,36,-77.5);const fill=new T.DirectionalLight(0xbfd9e2,.85);fill.position.set(30,18,50);const hemi=new T.HemisphereLight(0xfff2d8,0x456f7a,2.0),blast=new T.PointLight(0xffa04a,0,9,1.6);scene.add(sun,fill,hemi,blast);
  const water=waterMesh(low),wu=water.material.uniforms,dome=new T.Mesh(new T.SphereGeometry(500,32,18),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 r;void main(){r=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:NOISE+SKY+'varying vec3 r;void main(){vec3 d=normalize(r);vec3 c=sky(d);c=mix(vec3(.745,.765,.72),c,smoothstep(-.005,.085,d.y));gl_FragColor=vec4(c,1.);}'}));dome.frustumCulled=false;dome.renderOrder=-5;const fx=particles(low?260:620);scene.add(dome,water,A.boat,B.boat,fx.mesh);
  // relation of the two ships comes from the live board: bearing, range and heading
  const pose=()=>{const p=api.pose(),th=((p.bearing-p.heading+540)%360-180)*DEG,D=clamp(9.5+4.2*(p.range-1),9.5,20)+Math.max(0,((api.scale||1)-1)*4);return {th,D,rel:(p.targetHeading-p.heading)*DEG};};let P=pose();const side=Math.sin(P.th)>=0?1:-1,sideKo=side>0?'starboard':'port';
  const portA=findPorts(A,sideKo);status.ports={ship:A.id,side:sideKo,verified:portA.verified,count:portA.points.length};const portsB={'1':findPorts(B,'starboard'),'-1':findPorts(B,'port')};for(const s of [A,B])if(shapeSail(T,s.g,s.q,s.meta))s.rendered=s.q.rig;status.sails=[A.rendered,B.rendered];addOars(A);addOars(B);status.oars=[A.oars?.state.count||0,B.oars?.state.count||0];let portB=null;const enemySide=()=>{const w=Math.cos(P.th),z=Math.sin(P.th),c=Math.cos(P.rel),s=Math.sin(P.rel);return (-(-w*s+z*c))>=0?1:-1;};
  // plain dark muzzle ends that only slide back and forth: a visual cue, not a weapon model
  const barrelG=new T.CylinderGeometry(.052,.060,.46,12,1),rimG=new T.TorusGeometry(.054,.014,6,14),iron=new T.MeshStandardMaterial({color:0x2a2724,roughness:.62,metalness:.25}),dark=new T.MeshBasicMaterial({color:0x060505}),boreG=new T.CircleGeometry(.036,12);
  const guns=portA.points.map((p,i)=>{const g=new T.Group(),b=new T.Mesh(barrelG,iron),r=new T.Mesh(rimG,iron),o=new T.Mesh(boreG,dark);b.rotation.x=Math.PI/2;b.position.z=-.02;r.position.z=.21;o.position.z=.215;g.add(b,r,o);g.position.set(p.x,p.y,p.z);g.rotation.y=side>0?0:Math.PI;A.boat.add(g);return {g,home:p.clone(),fired:-99};});
  const ballG=new T.SphereGeometry(.052,14,10),ballM=new T.MeshStandardMaterial({color:0x1d1b1a,roughness:.55,metalness:.3}),balls=[],
   // three.js draws a Math.random id for every new object, so all of them are made before any shot is resolved
   pool=Array.from({length:18},()=>{const m=new T.Mesh(ballG,ballM);m.visible=false;scene.add(m);return m;});
  const clock=()=>api.clock()/1000,tv=new T.Vector3(),tw=new T.Vector3(),vel=new T.Vector3(),rnd=(a,b)=>a+rand()*(b-a);const rock={A:{r:0,v:0},B:{r:0,v:0}};let shake=0,flashA=0;const muzzle=new T.Vector3();
  const view={auto:true,th:0,D:0,mode:'ours',yaw:0,pitch:0,r:0,focus:new T.Vector3()};
  function preset(mode){view.mode=mode;view.auto=true;view.th=P.th;view.D=P.D;const portrait=innerWidth<innerHeight;if(mode==='ours'){// stand just off the firing side, near the end that lets the gun row and the enemy share the picture
   if(portrait){// tall screens: look past our stern from above, so both hulls and the shots between them fit one above the other
    const V=duoView(A.outline??=outline(A),B.outline??=outline(B),P,side,62,Math.max(1,el.clientWidth),Math.max(1,el.clientHeight));view.focus.copy(V.focus);view.yaw=V.yaw;view.pitch=V.pitch;view.r=view.fit=V.r;status.frame=V;bView.textContent='적선 옆';view.ease=0;return;}
   const end=Math.cos(P.th)<-.25?-1:1,cx=-end*6.3,cz=side*(A.beam+1.70),ex=Math.cos(P.th)*P.D-cx,ez=Math.sin(P.th)*P.D-cz,e=Math.atan2(ez*side,ex*end),look=clamp(e-.46,.08,.36),R=4.6;
   view.focus.set(cx+end*Math.cos(look)*R,.80,cz+side*Math.sin(look)*R);view.yaw=Math.atan2(cz-view.focus.z,cx-view.focus.x);view.pitch=.13;view.r=R;}else{view.focus.set(Math.cos(P.th)*P.D,.75,Math.sin(P.th)*P.D);view.yaw=P.th+Math.PI-side*.62;view.pitch=.15;view.r=portrait?8.2:6.6;}bView.textContent=mode==='ours'?'적선 옆':'우리 배 옆';view.ease=0;}
  function placeCamera(k){const c=Math.cos(view.pitch),x=view.focus.x+Math.cos(view.yaw)*c*view.r,z=view.focus.z+Math.sin(view.yaw)*c*view.r,t=clock();tv.set(x,Math.max(view.focus.y+Math.sin(view.pitch)*view.r,height(x,z,t)+.42),z);cam.position.lerp(tv,k);tw.copy(view.focus);me.look??=tw.clone();me.look.lerp(tw,k);cam.lookAt(me.look);if(shake>.002&&!calm){cam.rotateZ((rand()-.5)*shake*.020);cam.rotateX((rand()-.5)*shake*.024);}cam.updateMatrixWorld();}
  function size(){if(!renderer||me.dead)return;const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?62:50;cam.updateProjectionMatrix();const b=renderer.getDrawingBufferSize(new T.Vector2());wu.res.value.copy(b);rt?.dispose();rt=null;if(reflect){rt=new T.WebGLRenderTarget(Math.max(64,b.x*(low?.35:.5)|0),Math.max(64,b.y*(low?.35:.5)|0),{type:T.HalfFloatType,depthBuffer:true});wu.refl.value=rt.texture;}wu.reflOn.value=reflect?1:0;
   // turning the phone or opening its address bar: frame both ships again, unless the player has moved the camera
   if(view.auto&&view.r&&(w<h||view.tall))preset(view.mode);view.tall=w<h;}
  let reflect=true;me.size=size;addEventListener('resize',size);
  function float(s,x,z,rot,rk,t,dt){const c=Math.cos(rot),n=Math.sin(rot),H=(a,b)=>height(x+a*c-b*n,z+a*n+b*c,t),bow=H(3,0),st=H(-3,0),p=H(0,-1.1),q=H(0,1.1);rk.v+=(-rk.r*16-rk.v*2.6)*dt;rk.r+=rk.v*dt;s.boat.position.set(x,(bow+st+p+q)/4*.85+.05-(s.sink||0)*1.9,z);s.boat.rotation.set(0,0,0);s.boat.rotation.order='YXZ';s.boat.rotation.y=-rot;s.boat.rotation.z=Math.atan2(bow-st,6)*.8+(s.sink||0)*.10;s.boat.rotation.x=-Math.atan2(q-p,2.2)*-.45*.6+rk.r+(s.sink||0)*.55;s.boat.updateMatrixWorld(true);}
  const keep=new T.Color(),mirror=new T.Group();mirror.scale.y=-1;const clipUp=[new T.Plane(new T.Vector3(0,-1,0),.06)];
  function reflection(){if(!rt)return;const vis=[water,dome,fx.mesh].map(o=>[o,o.visible]);for(const [o] of vis)o.visible=false;scene.add(mirror);mirror.add(A.boat,B.boat);const old=renderer.clippingPlanes;renderer.clippingPlanes=clipUp;const cc=renderer.getClearColor(keep),ca=renderer.getClearAlpha();renderer.setRenderTarget(rt);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.setClearColor(cc,ca);renderer.clippingPlanes=old;scene.add(A.boat,B.boat);scene.remove(mirror);for(const [o,v] of vis)o.visible=v;}
  // ---- signals from the battle
  function fireGun(from,point,dir,t,index,target,own){const n=low?9:17;tv.copy(point);for(let k=0;k<n;k++){const sp=rnd(1.2,5.6)*(k<n*.6?1:.45);vel.copy(dir).multiplyScalar(sp).add(tw.set(rnd(-.62,.62),rnd(-.25,.55),rnd(-.62,.62)));fx.emit(tv,vel,t+rnd(0,.05),rnd(2.2,4.6),rnd(.14,.26),rnd(1.1,2.25),0);}
   vel.copy(dir).multiplyScalar(2.6);fx.emit(tw.copy(tv).addScaledVector(dir,.22),vel,t,.15,.95,1.75,1);fx.emit(tw.copy(tv).addScaledVector(dir,.62),vel,t+.012,.12,.6,1.25,1);for(let k=0;k<(low?4:9);k++){vel.copy(dir).multiplyScalar(rnd(2,8)).add(tw.set(rnd(-1.4,1.4),rnd(-.3,1.8),rnd(-1.4,1.4)));fx.emit(tv,vel,t,rnd(.25,.6),.035,.02,5);}
   const m=pool.pop();if(m)balls.push({m,from:point.clone(),to:target,t0:t,dur:.38,index,own,trail:0});muzzle.copy(point);flashA=1;blast.position.copy(point).addScaledVector(dir,.45);}
  me.hook=(k,...x)=>{const t=clock();
   if(k==='begin'){const e=x[0],own=e.attacker===api.a&&e.target===api.b,back=e.attacker===api.b&&e.target===api.a;if(!own&&!back)return {skip:true};const tk={own,shots:e.shots,e,seen:0};if(back)portB=portsB[enemySide()>0?'1':'-1'];return tk;}
   if(k==='close'){setTimeout(()=>stop('battle'),420);return true;}
   const tk=x[0];if(!tk||tk.skip)return null;
   if(k==='shot'){status.shots++;const src=tk.own?A:B,dst=tk.own?B:A,all=tk.own?portA.points:portB.points,order=all.map((_,i)=>i).sort((a,b)=>all[b].x-all[a].x),n=Math.max(1,Math.min(5,tk.shots)),mine=order.filter((_,j)=>Math.min(n-1,Math.floor(j*n/order.length))===x[1]);src.boat.updateMatrixWorld(true);dst.boat.updateMatrixWorld(true);
    mine.forEach((i,j)=>{const p=src.boat.localToWorld(all[i].clone()),aim=dst.boat.localToWorld(tv.set(clamp(all[i].x*.55+rnd(-.5,.5),-2.7,2.7),rnd(.15,.75),0)).clone(),dir=aim.clone().sub(p);dir.y=Math.max(dir.y,.02);dir.normalize();const hull=aim.clone().addScaledVector(dir,-dst.beam*.95),at=t+j*.045;if(tk.own){guns[i].fired=at;p.addScaledVector(dir,.24);}me.events.push({at,run:()=>{fireGun(src,p,dir,at,x[1],hull,tk.own);(tk.own?rock.A:rock.B).v-=(tk.own?side:enemySide())*.085;shake=Math.max(shake,tk.own&&view.mode==='ours'?1:.45);}});});return true;}
   if(k==='impact'){status.impacts++;if(x[2])status.hits++;for(const b of balls.filter(b=>b.index===x[1]&&b.own===tk.own&&b.hit==null))b.hit=!!x[2];const late=me.events.filter(e=>e.at>t);if(late.length)me.pend={index:x[1],hit:!!x[2],own:tk.own};return true;}
   return true;};
  function land(b,t){const p=b.to,dir=tv.copy(b.to).sub(b.from).normalize().clone(),z=new T.Vector3();if(b.hit){const n=low?9:20;for(let k=0;k<n;k++){vel.copy(dir).multiplyScalar(-rnd(.4,3.2)).add(z.set(rnd(-2.2,2.2),rnd(.6,3.6),rnd(-2.2,2.2)));fx.emit(p,vel,t,rnd(.7,1.5),rnd(.06,.20),rnd(.05,.16),2);}for(let k=0;k<(low?4:8);k++){vel.copy(dir).multiplyScalar(-rnd(.2,1.3)).add(z.set(rnd(-.7,.7),rnd(.1,.9),rnd(-.7,.7)));fx.emit(p,vel,t,rnd(1.4,2.8),.16,rnd(.7,1.3),0);}fx.emit(p,z.set(0,0,0),t,.12,.5,.9,1);(b.own?rock.B:rock.A).v+=(b.own?-enemySide():-side)*-.07;if(!b.own)shake=1;}
   else{const w=z.set(p.x-dir.x*rnd(.8,2),0,p.z-dir.z*rnd(.8,2)).clone();w.x+=rnd(-1.6,1.6)*Math.abs(dir.z);w.y=height(w.x,w.z,t);fx.emit(w,z.set(0,0,0),t,1.25,1.5,2.5,4);fx.emit(tw.copy(w).setX(w.x+.2),z,t+.05,1.05,1.0,1.7,4);for(let k=0;k<(low?10:24);k++){vel.set(rnd(-1.3,1.3),rnd(1.6,4.2),rnd(-1.3,1.3));fx.emit(w,vel,t,rnd(.8,1.7),rnd(.06,.13),.05,3);}}}
  // ---- controls
  const touches=new Map();let pair=0;const cv=renderer.domElement,span=()=>{const a=[...touches.values()];return a.length===2?Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]):0;};let out=0;const maxR=()=>innerWidth<innerHeight&&view.mode==='ours'?Math.max(17+(P.D-9.5)*.8,(view.fit||0)*1.3):view.mode==='ours'?10.5:12,zoom=k=>{view.auto=false;const r=view.r*k;view.r=clamp(r,2.7,maxR());if(r>maxR()&&k>1){out+=Math.log(k);if(out>.42)stop('zoomed out');}else if(k<1)out=0;};
  cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId);}catch{}touches.set(e.pointerId,[e.clientX,e.clientY]);pair=span();});cv.addEventListener('pointermove',e=>{const o=touches.get(e.pointerId);if(!o)return;touches.set(e.pointerId,[e.clientX,e.clientY]);const n=span();if(n&&pair)zoom(pair/n);else if(touches.size===1){view.auto=false;view.yaw+=(e.clientX-o[0])*.0055;view.pitch=clamp(view.pitch+(e.clientY-o[1])*.0042,.02,1.15);}pair=n;});for(const k of ['pointerup','pointercancel'])cv.addEventListener(k,e=>{touches.delete(e.pointerId);pair=span();});cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp((e.deltaMode?e.deltaY*18:e.deltaY)*.0014));},{passive:false});
  bView.onclick=()=>preset(view.mode==='ours'?'enemy':'ours');bFire.onclick=async()=>{if(bFire.disabled)return;bFire.disabled=true;try{await api.fire();}catch(e){console.warn('close view fire',e);}};
  size();float(A,0,0,0,rock.A,clock(),0);preset('ours');placeCamera(1);let last=clock(),avg=0,slow=0,uiAt=-9;status.ready=true;bView.disabled=false;
  function tick(){if(me.dead)return;raf=requestAnimationFrame(tick);if(!api.valid()){stop('battle changed');return;}const t=clock(),dt=clamp(t-last,0,.1);last=t;status.frames++;
   const N=pose();P.D+=(N.D-P.D)*Math.min(1,dt*2);for(const k of ['th','rel'])P[k]+=Math.atan2(Math.sin(N[k]-P[k]),Math.cos(N[k]-P[k]))*Math.min(1,dt*2);
   // ships moved on the board: bring both back into the picture unless the player has turned the camera
   if(view.auto&&(Math.abs(Math.atan2(Math.sin(P.th-view.th),Math.cos(P.th-view.th)))>.22||Math.abs(P.D-view.D)>1.2))preset(view.mode);
   for(const e of me.events.filter(e=>e.at<=t))e.run();me.events=me.events.filter(e=>e.at>t);
   for(const [s,x] of [[A,api.a],[B,api.b]])if(x.gone==='sunk')s.sink=Math.min(1,(s.sink||0)+dt*.22);
   if(!calm){A.oars?.update(dt,!api.a.gone);B.oars?.update(dt,!api.b.gone);}
   float(A,0,0,0,rock.A,t,dt);const bx=Math.cos(P.th)*P.D,bz=Math.sin(P.th)*P.D;float(B,bx,bz,P.rel,rock.B,t,dt);
   for(const g of guns){const a=t-g.fired,k=a<0||a>1.3?0:a<.05?a/.05:1-Math.pow((a-.05)/1.25,1.6);g.g.position.z=g.home.z-side*.17*k;}
   for(let i=balls.length-1;i>=0;i--){const b=balls[i],k=(t-b.t0)/b.dur;if(k<0)continue;if(me.pend&&b.hit==null&&b.index===me.pend.index&&b.own===me.pend.own)b.hit=me.pend.hit;b.m.visible=k<1;b.m.position.lerpVectors(b.from,b.to,Math.min(1,k));b.m.position.y+=.34*Math.sin(Math.PI*Math.min(1,k));b.m.lookAt(b.to);b.m.scale.set(1,1,calm?1:2.1);if(k>b.trail&&k<.9){b.trail+=.13;fx.emit(b.m.position,vel.set(0,.05,0),t,.55,.07,.26,0);}if(k>=1){if(b.hit==null&&k<2.2)continue;land(b,t);b.m.visible=false;pool.push(b.m);balls.splice(i,1);}}
   flashA*=Math.exp(-dt*17);shake*=Math.exp(-dt*6.5);blast.intensity=flashA*26;wu.flash.value.set(muzzle.x,muzzle.y,muzzle.z,flashA*(calm?.5:1.1));
   placeCamera(status.frames<3?1:1-Math.exp(-dt*7));wu.t.value=t;wu.eye.value.copy(cam.position);wu.at.value.set(cam.position.x,cam.position.z);wu.hullA.value.set(0,0,A.half,A.beam);wu.hullB.value.set(bx,bz,B.half,B.beam);wu.rotB.value.set(Math.cos(P.rel),Math.sin(P.rel));fx.u.now.value=t;fx.u.drift.value.set(-.32,0,side*.20);dome.position.copy(cam.position);
   if(reflect&&(!low||status.frames%2))reflection();renderer.render(scene,cam);
   avg+=(dt*1000-avg)*.05;status.fps=avg?Math.round(1000/avg):null;if(status.frames>60&&avg>44){if(++slow===50){reflect=false;status.quality='no reflection';size();}else if(slow===140){renderer.setPixelRatio(Math.max(.75,renderer.getPixelRatio()*.7));status.quality='low resolution';size();}}
   if(t-uiAt>.2){uiAt=t;const u=api.ui();capT.textContent=u.title;capS.textContent=u.note;bFire.disabled=!u.can;}
  }
  raf=requestAnimationFrame(tick);return true;
 }catch(e){console.warn('Close naval view unavailable',e);status.error=String(e?.message||e);stop('unavailable');throw e;}
}
export const hook=(k,...a)=>{try{return cur?.hook?.(k,...a)??null;}catch(e){console.warn('close view signal',e);return null;}};
export const close=r=>cur?.stop(r);
