// Visual-only liveliness layer for the existing 3D sailing scene: ship reflection, foam wake, spray, sail breathing,
// weathered timber and gentle camera motion. It reads presentation values and never touches S, routes, ports or saves.
// All textures here are generated in code. 짱쌤 from DAOL ACADEMY
import {skyLight} from './jv_harbor_light.js?v=6';
import * as T from '../vendor/three/build/three.module.js';
import {DRY_HEAD,DRY_CUT} from '../jv_coast_dry.js?v=int4a';
import {OAR_PLUS,stripFrozenOars,oarRigPlus,visualYawFix,WATERLINE} from '../jv_sailing_oars_plus.js?v=sea3d1';
export {visualYawFix};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// Own generator: spray must not consume the game's Math.random sequence.
let dice=0x2f6e2b1;const rand=()=>{dice^=dice<<13;dice^=dice>>>17;dice^=dice<<5;return (dice>>>0)/4294967296;};
const JOSEON=new Set(['hyeopseon','jounseon','byeongseon','maengseon','panokseon','geobukseon','yeoldu','cheolli','changhaeseong']),JAPAN=new Set(['kobaya','sekibune','atakebune','shuinsen']);
const SWELL=`float jvSwell(vec2 a){vec2 side=vec2(-windFlow.y,windFlow.x),w=vec2(dot(a,windFlow),dot(a,side));return seaSwell*(.24*sin(w.x*.16+w.y*.025-windDistance*.30)+.10*sin(w.x*.42-w.y*.08-windDistance*.52)+.04*sin(w.x*.66+w.y*.10-windDistance*.76));}`;
const NOISE=`float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float cells(vec2 p){vec2 i=floor(p),f=fract(p);float a=1.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=vec2(hash(i+g),hash(i+g+17.3))-f+g;a=min(a,dot(o,o));}return sqrt(a);}
// lace-like foam: thin bright walls between dark bubbles, thinning as coverage falls
float lace(vec2 p,float c){vec2 w=vec2(noise(p*.9+3.1),noise(p*.9+9.7))-.5;p+=w*1.1;float a=cells(p*2.3),b=cells(p*5.6+4.7),f=noise(p*9.);float v=smoothstep(.30,.92,a)*.50+smoothstep(.30,.95,b)*.32+f*.18;return smoothstep(.98-c*.86,1.30-c*.62,v+.30*noise(p*.8));}`;
// 배 안쪽 바닥이 수면보다 낮아 물이 비치는 배만: [길이 비율, 폭 비율]
const BILGE={hyeopseon:[.93,.90]};
// 옆날개(아우트리거)까지 선체로 재어 물거품 고리가 배에서 멀리 떨어지던 배: 선체만의 반폭
const OUTRIGGER={prau:.60,korakora:.85};
const waterFrag=`${DRY_HEAD}uniform vec3 seaDeep,seaCrest,seaLit;uniform vec4 seaShore;uniform sampler2D shoalMap;uniform float shoalHalf;uniform float tm;uniform vec2 phaseOffset;uniform vec2 ship;uniform vec2 forward;uniform float moving;uniform vec3 eye;
uniform vec2 windFlow;uniform float windPower;uniform float windDistance;uniform float seaSwell;
uniform sampler2D reflMap;uniform mat4 reflMat;uniform float reflOn;uniform vec3 hull;uniform vec2 bilge;uniform vec4 fxGlow;uniform vec3 fxColor;uniform float fxFire;uniform float wxSun,wxHaze;uniform vec3 skyLo,skyHi,skyCl,seaLum,seaFog;
varying vec3 wp;
${NOISE}
float wave(vec2 p,float detail){
vec2 side=vec2(-windFlow.y,windFlow.x),a=vec2(dot(p,windFlow),dot(p,side));
vec2 q=a+vec2(noise(a*.03+tm*.04),noise(-a*.04-tm*.04))*3.;float d=windDistance,power=.35+.65*seaSwell;
float h=.13*sin(q.x*.22+q.y*.035-d*.36)+.085*sin(q.x*.37-q.y*.10-d*.54)+.13*noise(q*vec2(.45,.70)-vec2(d*.22,0.))+.065*noise(q*vec2(.91,1.3)-vec2(d*.35,0.));
h+=detail*(.034*noise(q*1.85-vec2(d*.52,0.))+.017*noise(q*3.6-vec2(d*.71,0.))+.010*noise(vec2(q.x*6.3-d*1.1,q.y*4.1)));return power*h;}
vec3 aces(vec3 x){x*=.65;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){${DRY_CUT}
vec2 p=wp.xz,qp=p+phaseOffset;float dist=length(eye-wp),detail=1.-smoothstep(18.,85.,dist),k=mix(.30,.07,detail);
float h=wave(qp,detail);vec3 N=normalize(vec3((h-wave(qp+vec2(k,0.),detail))/k,1.,(h-wave(qp+vec2(0.,k),detail))/k));
N=normalize(mix(N,vec3(0.,1.,0.),smoothstep(40.,260.,dist)*.72));
vec3 V=normalize(eye-wp),L=normalize(vec3(-.6,.52,-.48));float nv=max(dot(N,V),0.),fres=.035+.965*pow(1.-nv,4.2);
// body colour: deep teal, greener light through raised crests
float crestH=clamp(h*2.2+.35,0.,1.);vec3 deep=seaDeep,shoal=seaCrest;
vec3 col=mix(deep,shoal,crestH*.62+.18*pow(max(dot(-L,V),0.),2.));col+=seaLit*max(dot(N,L),0.);
// 해역별 얕은 물: 기본 해역(진하기 .30)에서는 0이라 기존 그림과 같다
float shK=clamp((seaShore.a-.30)/.32,0.,1.);if(shK>.001&&shoalHalf>1.){vec2 su=p/(2.*shoalHalf)+.5;if(su.x>0.&&su.x<1.&&su.y>0.&&su.y<1.){float sh=texture2D(shoalMap,su).r;if(sh>.004){sh=clamp(sh+(noise(qp*.23)-.5)*.42*smoothstep(0.,.35,sh),0.,1.);sh=smoothstep(.02,.92,sh)*(1.-smoothstep(.70,.96,length(p)/shoalHalf));col=mix(col,seaShore.rgb*(.72+.30*crestH),sh*shK*.74);}}}
// same sky model as the visible dome, so horizon, clouds and sea agree
vec3 R=reflect(-V,N);R.y=abs(R.y);float ry=max(R.y,.02);vec3 sky=mix(skyLo,skyHi,pow(ry,.55));vec2 sp2=R.xz/(.12+ry)*3.;float cn=noise(sp2*.8)*.52+noise(sp2*1.6)*.30+noise(sp2*3.2)*.18;col*=seaLum;sky=mix(sky,skyCl,smoothstep(.50,.75,cn)*smoothstep(.015,.20,ry)*.74);sky=mix(vec3(.50,.58,.60)*seaLum,sky,wxSun);
col=mix(col,sky,clamp(fres*.92,0.,1.));
// planar mirror of ship, traffic and coast, broken by the wave normal
if(reflOn>.01){vec4 rp=reflMat*vec4(wp,1.);vec2 uv=rp.xy/rp.w+N.xz*vec2(.040,.062)*(1.-smoothstep(30.,150.,dist)*.6);if(uv.x>.0&&uv.x<1.&&uv.y>.0&&uv.y<1.){vec4 m=texture2D(reflMap,uv);vec3 mc=pow(aces(m.rgb/max(m.a,.02)*1.08),vec3(1./2.2));float s=m.a*reflOn*clamp(.30+fres*1.35,0.,.82)*smoothstep(0.,.03,uv.x)*smoothstep(0.,.03,1.-uv.x);col=mix(col,mc*vec3(.80,.93,.95),s);}}
vec3 H=normalize(V+L);float nh=max(dot(N,H),0.),sparkle=noise((qp-windFlow*windDistance*.38)*1.4);
col+=vec3(1.,.86,.62)*seaLum*(pow(nh,130.)*1.05*smoothstep(.30,.72,sparkle)+pow(nh,18.)*.075)*wxSun;
// wind-driven whitecaps
vec2 ws=vec2(-windFlow.y,windFlow.x);float sw=pow(max(0.,sin(dot(qp,windFlow)*.16+dot(qp,ws)*.025-windDistance*.30)),7.),ch=pow(max(0.,sin(dot(qp,windFlow)*.42-dot(qp,ws)*.08-windDistance*.52)),9.);
float gate=smoothstep(.56,.80,noise(qp*vec2(.21,.17)-windFlow*windDistance*.05)),cap=(sw*smoothstep(.75,1.9,seaSwell)+ch*.45*smoothstep(.55,1.1,windPower))*gate*(.45+.55*smoothstep(14.,48.,dist));
if(cap>.02&&dist<230.)col=mix(col,vec3(.93,.965,.95)*seaLum,clamp(lace(vec2(dot(qp,ws)*.62,dot(qp,windFlow)*1.25-windDistance*.18),clamp(cap*1.05,0.,1.))*cap*1.35+cap*.16,0.,.78)*(1.-smoothstep(120.,230.,dist)));
// hull: contact shadow, lapping collar, curling bow wave
vec2 q=p-ship;float along=dot(q,forward)-hull.z,cross=dot(q,vec2(forward.y,-forward.x)),ax=abs(cross);
if(bilge.x>0.&&pow(abs(along)/bilge.x,4.)+pow(ax/bilge.y,2.)<1.)discard; // 바닥이 물보다 낮은 작은 배: 배 안쪽에는 물을 그리지 않는다
if(abs(along)<hull.x+4.&&ax<hull.y+4.){
 float u=clamp(along/hull.x,-1.15,1.15),beam=hull.y*sqrt(max(.0,1.-pow(abs(u),2.6))),edge=ax-beam;if(abs(u)>1.)edge=length(vec2(max(abs(along)-hull.x,0.),max(ax-.12,0.)));
 col*=1.-.50*exp(-pow(max(edge,0.)/.55,2.))*(1.-smoothstep(.93,1.14,abs(u)));
 vec2 fp=vec2(along-0.,cross)*1.0;float flow=tm*(.6+2.6*moving);vec2 lp=vec2(along*1.7+flow,cross*2.6);
 float lap=exp(-pow((edge-.10-.06*sin(along*2.3+tm*1.7))/(.13+.10*moving),2.))*(.34+.66*moving);
 float bowT=smoothstep(.45,1.02,u),bw=exp(-pow((edge-(1.-u)*1.05-.16)/(.20+.38*(1.-u)),2.))*smoothstep(.05,.55,u)*moving;
 float f=lace(lp*.9,clamp(lap*.95+bw*1.15,0.,1.))*clamp(lap*.9+bw*1.4,0.,1.)+bowT*exp(-pow(edge/.30,2.))*moving*.75*(.55+.45*noise(lp*2.));
 col=mix(col,vec3(.945,.975,.965)*seaLum,clamp(f,0.,.95));}
if(fxGlow.w>.001){float g=exp(-pow(length((p-fxGlow.xy)*vec2(1.))/fxGlow.z,2.))*fxGlow.w;float gl=.5+.5*dot(normalize(N.xz+.0001),normalize(p-fxGlow.xy+.0001));if(fxFire>.5){/* firelight: warm sparks on wave faces that look at the flame, no flat glow over the sea */float sp=pow(gl,5.)*smoothstep(.02,.14,length(N.xz));col*=mix(vec3(1.),vec3(1.06,.86,.74),clamp(g*1.2,0.,1.));col+=fxColor*g*(.06+.62*sp+.26*fres);}else col+=fxColor*g*(.34+.80*gl*smoothstep(.0,.09,length(N.xz))+.7*fres);}
float haze=1.-exp(-dist*.0048);col=mix(col,seaFog,haze);if(wxHaze>.001)col=mix(col,vec3(.64,.71,.71)*seaLum,wxHaze*(1.-exp(-max(0.,length(p-ship)-16.)*.0125)));gl_FragColor=vec4(col,1.);}`;
const ribbonVert=`attribute vec2 trail;attribute float age;uniform vec2 phaseOffset,windFlow;uniform float windDistance,seaSwell;varying vec2 vUv;varying float vAge;varying vec2 vP;varying float vDist;${SWELL}
void main(){vec3 p=position;p.y=jvSwell(p.xz+phaseOffset)+.085;vUv=trail;vAge=age;vP=p.xz+phaseOffset;vec4 mv=modelViewMatrix*vec4(p,1.);vDist=length(mv.xyz);gl_Position=projectionMatrix*mv;gl_Position.z-=.0009*gl_Position.w;}`;
const ribbonFrag=`uniform float tm,power;uniform vec2 ship,forward,phaseOffset;uniform vec3 hull;varying vec2 vUv;varying float vAge;varying vec2 vP;varying float vDist;${NOISE}
void main(){vec2 hq=vP-phaseOffset-ship;float hl=abs(dot(hq,forward)-hull.z)/hull.x,hw=abs(dot(hq,vec2(forward.y,-forward.x)))/hull.y;if(hl<1.02&&hw*hw+pow(hl,5.)<1.05)discard; // 내 배 안쪽에는 물자국을 그리지 않는다
 float u=vUv.x,a=clamp(vAge,0.,1.),live=(1.-a);live*=live;float au=abs(u);
 float n=noise(vP*.55+vec2(0.,tm*.05));
 float core=exp(-pow(u/(.24+.20*a),2.))*pow(live,.72);                             // churned water right behind the stern
 float arm=exp(-pow((au-.80-.05*(n-.5))/(.070+.075*a),2.))*pow(live,.62);            // two diverging crests
 float ripple=(.5+.5*sin(vUv.y*2.5-au*3.6))*smoothstep(.16,.5,au)*(1.-smoothstep(.72,.86,au))*pow(live,1.2)*.42;
 float c=clamp(core*1.05+arm*.95+ripple*.6,0.,1.);float foam=lace(vP*.95,clamp(c*1.34+.10*core,0.,1.12))*sqrt(c);
 float veil=core*.46+arm*.38+ripple*.30,alpha=clamp(foam*1.25+veil,0.,.90)*power*(1.-smoothstep(120.,210.,vDist))*smoothstep(1.0,.93,au);
 if(alpha<.004)discard;vec3 col=mix(vec3(.55,.76,.76),vec3(.95,.98,.97),clamp(foam*1.5,0.,1.));gl_FragColor=vec4(col,alpha);}`;
function ribbon(uniforms,segments){
 const cols=9,rows=segments+1,n=cols*rows,pos=new Float32Array(n*3),trail=new Float32Array(n*2),age=new Float32Array(n),idx=[];
 for(let j=0;j<segments;j++)for(let i=0;i<cols-1;i++){const k=j*cols+i;idx.push(k,k+cols,k+1,k+1,k+cols,k+cols+1);}
 const g=new T.BufferGeometry();for(const [k,a,s] of [['position',pos,3],['trail',trail,2],['age',age,1]]){const b=new T.BufferAttribute(a,s);b.setUsage(T.DynamicDrawUsage);g.setAttribute(k,b);}g.setIndex(idx);
 const power={value:0},m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{...uniforms,power},vertexShader:ribbonVert,fragmentShader:ribbonFrag,transparent:true,depthWrite:false,side:T.DoubleSide}));m.frustumCulled=false;m.renderOrder=1;m.visible=false;m.name='jv-wake';
 let pts=[],travelled=0,last=null,strength=0;
 // Points live in absolute display metres, so a recentred coast never tears the wake.
 function update(o){const {x,z,ox,oz,fx,fz,half,beam,moving,dt,life=9,speed=1}=o,X=x+ox-fx*half*1.02,Z=z+oz-fz*half*1.02; // 고물 바로 뒤에서 시작: 배 안쪽 바닥에 물거품이 겹치지 않게
  if(last&&Math.hypot(X-last[0],Z-last[1])>9){pts=[];travelled=0;}
  if(!last||Math.hypot(X-last[0],Z-last[1])>.42){if(last)travelled+=Math.hypot(X-last[0],Z-last[1]);last=[X,Z];pts.unshift({x:X,z:Z,fx,fz,t:0,d:travelled,p:moving});if(pts.length>segments)pts.length=segments;}
  strength+=(moving-strength)*Math.min(1,dt*1.6);for(const p of pts)p.t+=dt;while(pts.length&&pts[pts.length-1].t>life)pts.pop();
  if(pts.length<2){m.visible=false;return;}m.visible=true;power.value=1;
  for(let j=0;j<rows;j++){const p=j===0?{x:X,z:Z,fx,fz,t:0,d:last?travelled+Math.hypot(X-last[0],Z-last[1]):0,p:moving}:pts[Math.min(j-1,pts.length-1)],back=pts[0].d-p.d+(j?0:0),w=beam*.72+Math.max(0,back)*.235+p.t*.10,a=j>=pts.length?1:Math.max(Math.pow(p.t/life,.9),1-p.p);
   for(let i=0;i<cols;i++){const u=i/(cols-1)*2-1,k=j*cols+i;let px=p.x-ox-p.fz*u*w,pz=p.z-oz+p.fx*u*w,fold=0;/* inside of a tight turn: hold the edge instead of folding the sheet over itself */if(j&&(px-pos[(k-cols)*3])*p.fx+(pz-pos[(k-cols)*3+2])*p.fz>0){px=pos[(k-cols)*3];pz=pos[(k-cols)*3+2];fold=.55;}pos[k*3]=px;pos[k*3+1]=0;pos[k*3+2]=pz;trail[k*2]=u;trail[k*2+1]=p.d;age[k]=Math.max(a,fold);}}
  g.attributes.position.needsUpdate=g.attributes.trail.needsUpdate=g.attributes.age.needsUpdate=true;}
 return {mesh:m,update,clear(){pts=[];last=null;strength=0;travelled=0;m.visible=false;},get count(){return pts.length;},dispose(){m.parent?.remove(m);g.dispose();m.material.dispose();}};
}
function spray(max){
 const pos=new Float32Array(max*3),data=new Float32Array(max*2),v=new Float32Array(max*3),life=new Float32Array(max),full=new Float32Array(max),size=new Float32Array(max),floor=new Float32Array(max);let next=0,alive=0;
 const g=new T.BufferGeometry();for(const [k,a,s] of [['position',pos,3],['data',data,2]]){const b=new T.BufferAttribute(a,s);b.setUsage(T.DynamicDrawUsage);g.setAttribute(k,b);}
 const scale={value:600},m=new T.Points(g,new T.ShaderMaterial({uniforms:{scale},transparent:true,depthWrite:false,vertexShader:`attribute vec2 data;uniform float scale;varying float a;void main(){a=data.x;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=a>.001?clamp(data.y*scale/-mv.z,1.,64.):0.;gl_Position=projectionMatrix*mv;}`,fragmentShader:`varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;float s=(1.-smoothstep(.15,1.,r))*a;if(s<.01)discard;gl_FragColor=vec4(.95,.985,.98,s);}`}));m.frustumCulled=false;m.renderOrder=3;m.name='jv-spray';
 return {mesh:m,scale,emit(x,y,z,vx,vy,vz,s,t,f){const i=next;next=(next+1)%max;pos.set([x,y,z],i*3);v.set([vx,vy,vz],i*3);life[i]=full[i]=t;size[i]=s;floor[i]=f;},
  shift(dx,dz){for(let i=0;i<max;i++){pos[i*3]-=dx;pos[i*3+2]-=dz;}},
  update(dt){alive=0;for(let i=0;i<max;i++){if(life[i]<=0){data[i*2]=0;continue;}life[i]-=dt;v[i*3+1]-=5.6*dt;for(let k=0;k<3;k++)pos[i*3+k]+=v[i*3+k]*dt;if(pos[i*3+1]<floor[i]&&v[i*3+1]<0)life[i]=Math.min(life[i],.05);const q=clamp(life[i]/full[i],0,1);data[i*2]=.85*Math.min(1,q*2.2);data[i*2+1]=size[i]*(1.7-.7*q);if(life[i]>0)alive++;else data[i*2]=0;}g.attributes.position.needsUpdate=g.attributes.data.needsUpdate=true;m.visible=alive>0;},
  clear(){life.fill(0);},get alive(){return alive;},dispose(){m.parent?.remove(m);g.dispose();m.material.dispose();}};
}
// Same mesh, same baked maps: only light response and slow bending are layered on top.
function dressMaterial(mat,{id,box,windL,axis,height,flex}){
 if(mat.userData.jvLife)return null;mat.userData.jvLife=true;const u={jvT:{value:0},jvWind:{value:new T.Vector4()},jvBox:{value:new T.Vector4(box.min.y,1/Math.max(1e-5,box.max.y-box.min.y),height,flex)},jvWet:{value:.5}};
 const east=JOSEON.has(id)?1:JAPAN.has(id)?2:0,grain=east?1:0;
 mat.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float jvT;uniform vec4 jvWind,jvBox;varying vec3 vJv;varying vec3 vJn;')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
float jh=(position.y-jvBox.x)*jvBox.y,jk=smoothstep(.40,1.,jh);vJv=vec3(position.x,jh,position.z)*vec3(jvBox.y,1.,jvBox.y);vJn=normal;
vec2 jw=jvWind.xy*(jk*jk*.011+jk*.0035*sin(jvT*1.45+jh*3.));float jr=dot(vJv.xz,vec2(jvWind.y,-jvWind.x));
jw+=jvWind.xy*jk*(1.-.55*jk)*jvWind.z*.0052*sin(jvT*3.6-jh*13.+jr*11.);transformed.xz+=jw*jvBox.w/jvBox.y;`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vJv;varying vec3 vJn;uniform vec4 jvBox;uniform float jvWet;
float jh1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}float jn1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(jh1(i),jh1(i+vec2(1.,0.)),f.x),mix(jh1(i+vec2(0.,1.)),jh1(i+vec2(1.,1.)),f.x),f.y);}`)
   .replace('#include <map_fragment>',`#include <map_fragment>
float jUp=(vJv.y-jvBox.z);float jL=${axis==='x'?'vJv.x':'vJv.z'};float jmx=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),jmn=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));float jWoody=(1.-smoothstep(.24,.40,vJv.y))*smoothstep(.22,.50,(jmx-jmn)/max(jmx,.01));
${grain?`float jg=jn1(vec2(jL*9.,vJv.y*170.))*.6+jn1(vec2(jL*23.,vJv.y*330.))*.4;diffuseColor.rgb*=mix(1.,.80+.36*jg,jWoody);float jPatch=jn1(vec2(jL*5.,vJv.y*14.));`:''}
${east===1?'diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.03,1.0,.93),.7*jWoody);diffuseColor.rgb*=mix(1.,.86+.24*jPatch,jWoody);':''}
${east===2?'float jlu=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(jlu)*vec3(1.03,1.0,.95),.34*jWoody*jPatch+.06);diffuseColor.rgb*=mix(1.,.84+.22*jPatch,jWoody);':''}
float jWetK=1.-smoothstep(.0,.030+.012*jn1(vec2(jL*14.,2.)),jUp);diffuseColor.rgb*=mix(1.,.52,jWetK*jvWet);float jSalt=exp(-pow((jUp-.040)/.007,2.))*smoothstep(.35,.75,jn1(vec2(jL*26.,5.)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.62,.56),jSalt*.30);`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.30,jWetK*jvWet*.85);');};
 mat.customProgramCacheKey=()=>'jv-life-1-'+east+axis;mat.needsUpdate=true;return {u,windL};
}
export function createSailingLife({renderer,world,camera,water,boat,low=false}){
 const wu=water.material.uniforms,reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
 Object.assign(wu,skyLight);wu.wxHaze={value:0};wu.wxSun={value:1}; // 1 = 해가 있음, 흐릴수록 0 (jv_sailing_weather.js)
 const u={...wu,reflMap:{value:null},reflMat:{value:new T.Matrix4()},reflOn:{value:0},hull:{value:new T.Vector3(3.9,1.1,0)},bilge:{value:new T.Vector2()},fxGlow:{value:new T.Vector4()},fxColor:{value:new T.Vector3(1,.45,.12)},fxFire:{value:0}};
 const original=water.material,mat=new T.ShaderMaterial({uniforms:u,vertexShader:original.vertexShader,fragmentShader:waterFrag});water.material=mat;
 const shared={tm:wu.tm,phaseOffset:wu.phaseOffset,windFlow:wu.windFlow,windDistance:wu.windDistance,seaSwell:wu.seaSwell,ship:wu.ship,forward:wu.forward,hull:u.hull};
 const wake=ribbon(shared,low?46:78),drops=spray(low?150:380);world.add(wake.mesh,drops.mesh);const others=new Map(),maxOthers=low?2:5;
 let quality=low?2:0,slow=0,avg=33,ticks=0,rt=null,model=null,lastOff=[0,0],lastPos=null,speed=0,bowClock=0,slam=0,prevY=0,camK=0,mirrorEvery=1,tips=[],kick=0,glow=null;
 const LEVEL=['full','ship+traffic','ship half-rate','no reflection'];
 const vCam=new T.PerspectiveCamera(),plane=new T.Plane(),n4=new T.Vector4(),q4=new T.Vector4(),t1=new T.Vector3(),t2=new T.Vector3(),look=new T.Vector3(),m4=new T.Matrix4();
 function target(){const s=renderer.getDrawingBufferSize(new T.Vector2()),k=low?.36:.5,w=Math.max(128,Math.round(s.x*k)),h=Math.max(128,Math.round(s.y*k));if(rt&&rt.width===w&&rt.height===h)return rt;rt?.dispose();
  const half=!!(renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float'));rt=new T.WebGLRenderTarget(w,h,{type:half?T.HalfFloatType:T.UnsignedByteType,samples:0,depthBuffer:true});u.reflMap.value=rt.texture;return rt;}
 function mirror(level,terrain,traffic,marks){
  // mirrored camera over the local mean sea plane (three.js Reflector construction)
  const y=level;t1.setFromMatrixPosition(camera.matrixWorld);if(t1.y<y+.2){u.reflOn.value=0;return;}
  vCam.position.set(t1.x,2*y-t1.y,t1.z);look.set(0,0,-1).applyQuaternion(camera.quaternion).add(t1);look.y=2*y-look.y;vCam.up.set(0,1,0).applyQuaternion(camera.quaternion);vCam.up.y*=-1;vCam.lookAt(look);
  vCam.near=camera.near;vCam.far=camera.far;vCam.updateMatrixWorld();vCam.projectionMatrix.copy(camera.projectionMatrix);
  u.reflMat.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(vCam.projectionMatrix).multiply(vCam.matrixWorldInverse);
  plane.set(t2.set(0,1,0),-y+.02).applyMatrix4(vCam.matrixWorldInverse);n4.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);const e=vCam.projectionMatrix.elements;q4.set((Math.sign(n4.x)+e[8])/e[0],(Math.sign(n4.y)+e[9])/e[5],-1,(1+e[10])/e[14]);n4.multiplyScalar(2/n4.dot(q4));e[2]=n4.x;e[6]=n4.y;e[10]=n4.z+1;e[14]=n4.w;vCam.projectionMatrixInverse.copy(vCam.projectionMatrix).invert();
  const show=new Set([boat]);if(quality<=1&&traffic)show.add(traffic);if(quality===0){if(terrain?.visible)show.add(terrain);if(marks?.visible)show.add(marks);}
  const hidden=[];for(const o of world.children)if(!o.isLight&&!show.has(o)&&o.visible){o.visible=false;hidden.push(o);}
  // loose flame puffs would smear into one pale patch on the sea: only the burning core is mirrored
  for(const o of boat.getObjectByName('SailingLegendCosmetic')?.children||[])if(o.userData.noMirror&&o.visible){o.visible=false;hidden.push(o);}
  if(quality===0&&terrain?.visible)for(const g of terrain.children)for(const o of g.children)if(o.visible&&/^(harbor-town-shade|harbor-lamp-pool|harbor-arch-lanterns)$/.test(o.name)){o.visible=false;hidden.push(o);}
  const bg=world.background,cur=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),clear=renderer.getClearColor(new T.Color());world.background=null;
  try{renderer.setRenderTarget(target());renderer.setClearColor(0,0);renderer.clear();renderer.render(world,vCam);u.reflOn.value=1;}finally{renderer.setRenderTarget(cur);renderer.setClearColor(clear,alpha);world.background=bg;for(const o of hidden)o.visible=true;}
 }
 // --- called once for every newly shown player ship, after the existing fit/yaw transforms are final
 function prepare(id,g,pivot,existingSail){
  boat.updateMatrixWorld(true);const inv=boat.matrixWorld.clone().invert(),info={id,mats:[],cut:0,hull:null,rig:null};const samples=[];
  g.traverse(o=>{if(!o.isMesh)return;const to=inv.clone().multiply(o.matrixWorld);info.cut+=stripFrozenOars(o,to,id);const p=o.geometry.getAttribute('position'),v=new T.Vector3(),used=o.geometry.index,seen=new Uint8Array(p.count),N=used?used.count:p.count;for(let k=0;k<N;k++){const i=used?used.getX(k):k;if(seen[i])continue;seen[i]=1;v.fromBufferAttribute(p,i).applyMatrix4(to);if(v.y>-.45&&v.y<.12)samples.push(v.x,Math.abs(v.z));}
   o.geometry.computeBoundingBox();const e=o.matrixWorld.elements,diag=[e[1],e[4],e[6],e[9]].every(x=>Math.abs(x)<1e-4);const box=o.geometry.boundingBox,H=(box.max.y-box.min.y),lenX=(box.max.x-box.min.x)>(box.max.z-box.min.z);
   const top=t1.set(0,box.max.y,0).applyMatrix4(to).y,bot=t2.set(0,box.min.y,0).applyMatrix4(to).y,line=(WATERLINE-bot)/Math.max(.01,top-bot);
   for(const m of [].concat(o.material)){if(!m?.isMeshStandardMaterial)continue;const d=dressMaterial(m,{id,box,windL:null,axis:lenX?'x':'z',height:line,flex:diag&&!existingSail?1:0});if(d)info.mats.push({u:d.u,mesh:o});}});
  const xs=[],zs=[];for(let i=0;i<samples.length;i+=2){xs.push(samples[i]);if(Math.abs(samples[i])<2.2)zs.push(samples[i+1]);}xs.sort((a,b)=>a-b);zs.sort((a,b)=>a-b);
  const lo=xs[Math.floor(xs.length*.01)]??-3.8,hi=xs[Math.floor(xs.length*.99)]??3.8,b=OUTRIGGER[id]||clamp(zs[Math.floor(zs.length*.80)]??1,.45,2.1);info.hull={half:clamp((hi-lo)/2,2.2,4.4),mid:(hi+lo)/2,beam:b};u.hull.value.set(info.hull.half,b,info.hull.mid);{const k=BILGE[id];u.bilge.value.set(k?info.hull.half*k[0]:0,k?b*k[1]:0);}
  if(OAR_PLUS[id]&&info.cut>0){const rig=oarRigPlus(id);rig.group.applyMatrix4(inv.clone().multiply(g.matrixWorld).invert());info.rig=rig;}
  model=info;tips=[];return info;
 }
 function bladeSplash(rig,surface,force){
  const mesh=rig?.mesh||(rig?.group?.isInstancedMesh?rig.group:null);if(!mesh||rig.state.amount<.35)return;if(!mesh.userData.jvTip){mesh.geometry.computeBoundingBox();mesh.userData.jvTip=mesh.geometry.boundingBox.max.x*.90;}
  for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,m4);t1.set(mesh.userData.jvTip,0,0).applyMatrix4(m4).applyMatrix4(mesh.matrixWorld);const above=t1.y-surface(t1.x,t1.z),was=tips[i];tips[i]=above;if(was===undefined)continue;
   const enter=was>.0&&above<=.0,leave=was<=.0&&above>.0;if(!enter&&!leave)continue;const c=enter?(low?3:6):(low?1:3),y=t1.y-above+.03;for(let k=0;k<c;k++){const a=rand()*6.283,s=.25+rand()*.75;drops.emit(t1.x+Math.cos(a)*.07,y,t1.z+Math.sin(a)*.07,Math.cos(a)*s+force[0]*.25,(enter?1.15:.7)+rand()*1.05,Math.sin(a)*s+force[1]*.25,.055+rand()*.075,.38+rand()*.34,y-.05);}}
 }
 // Existing storm days only (read from the game's wind): rain streaks around the camera and a duller, greyer light.
 let gloom=0,rain=null,tone='';
 function weather(storm,now,dt,windAngle){
  gloom+=((storm?1:0)-gloom)*Math.min(1,dt*.8);if(gloom<.01&&!storm)gloom=0;
  const next=gloom>.02?`brightness(${(1-.20*gloom).toFixed(2)}) saturate(${(1-.34*gloom).toFixed(2)})`:'';if(next!==tone){tone=next;renderer.domElement.style.filter=next;}
  if(gloom>.02&&!rain&&!reduced){const n=low?260:620,g=new T.BufferGeometry(),s=new Float32Array(n*6),e=new Float32Array(n*2);for(let i=0;i<n;i++){const a=rand(),b=rand(),d=rand();s.set([a,b,d,a,b,d],i*6);e[i*2+1]=1;}g.setAttribute('position',new T.BufferAttribute(s,3));g.setAttribute('end',new T.BufferAttribute(e,1));
   rain=new T.LineSegments(g,new T.ShaderMaterial({uniforms:{t:{value:0},k:{value:0},eye:{value:new T.Vector3()},drift:{value:new T.Vector2()}},transparent:true,depthWrite:false,vertexShader:`attribute float end;uniform float t;uniform vec3 eye;uniform vec2 drift;varying float a;void main(){vec3 box=vec3(46.,26.,46.),vel=vec3(drift.x*9.,-31.,drift.y*9.);vec3 p=mod(position*box+vel*t*(.85+.3*position.x)-eye,box)-box*.5+eye;p-=normalize(vel)*end*(.75+.5*position.z);a=(1.-end)*.9+.1;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:`uniform float k;varying float a;void main(){gl_FragColor=vec4(.82,.90,.92,.30*a*k);}`}));rain.frustumCulled=false;rain.renderOrder=6;rain.name='jv-storm-rain';world.add(rain);}
  if(rain){rain.visible=gloom>.02;if(rain.visible){const q=rain.material.uniforms;q.t.value=(now/1000)%600;q.k.value=gloom;q.eye.value.copy(camera.position);q.drift.value.set(Math.sin(windAngle),-Math.cos(windAngle));}}
 }
 function frame(c){
  const {dt,now,x,z,offsetX,offsetZ,fx,fz,moving,windAngle,windPower,windDistance,seaSwell,surface,rig,terrain,marks,traffic,focus,radius}=c;ticks++;
  weather(!!c.storm,now,dt,windAngle);const jumped=lastPos&&Math.hypot(x+offsetX-lastPos[0],z+offsetZ-lastPos[1])>9;const rs=lastPos&&!jumped?Math.hypot(x+offsetX-lastPos[0],z+offsetZ-lastPos[1])/dt:0;speed+=((jumped?0:rs)-speed)*Math.min(1,dt*3);lastPos=[x+offsetX,z+offsetZ];
  if(offsetX!==lastOff[0]||offsetZ!==lastOff[1]){drops.shift(offsetX-lastOff[0],offsetZ-lastOff[1]);lastOff=[offsetX,offsetZ];}if(jumped){wake.clear();drops.clear();tips=[];}
  avg+=(dt*1000-avg)*.03;if(ticks>90&&avg>46){if(++slow>75&&quality<3){quality++;slow=0;}}else slow=Math.max(0,slow-2);
  // sails and rigging follow the existing wind solution
  if(model)for(const m of model.mats){m.u.jvT.value=now/1000;t1.set(Math.sin(windAngle),0,-Math.cos(windAngle)).transformDirection(m4.copy(m.mesh.matrixWorld).invert());const p=clamp(windPower,0,1.2)*(reduced?.35:1);m.u.jvWind.value.set(t1.x*p,t1.z*p,reduced?0:1,0);}
  const H=model?.hull||{half:3.9,beam:1.1,mid:0},cx=x+fx*H.mid,cz=z+fz*H.mid,v=clamp(speed/5.5,0,1.35);
  wake.update({x:cx,z:cz,ox:offsetX,oz:offsetZ,fx,fz,half:H.half,beam:H.beam,moving,dt,life:low?7:10});
  if(focus)wake.mesh.visible=false;
  // bow spray: steady curl, plus bursts when the bow drops into a swell
  drops.scale.value=renderer.domElement.height*.92;const y=surface(x+fx*3,z+fz*3),fall=(prevY-y)/Math.max(dt,.001);prevY=y;slam+=((fall>.30?1:0)-slam)*Math.min(1,dt*5);
  bowClock+=dt*moving*(low?15:34)*(.35+.75*v)*(1+1.9*slam*clamp(seaSwell,.4,2));let guard=0;while(bowClock>1&&guard++<14){bowClock-=1;const side=rand()<.5?-1:1,back=rand()**2*2.0,bx=cx+fx*(H.half*.95-back)-fz*side*(.10+back*.32)*1,bz=cz+fz*(H.half*.95-back)+fx*side*(.10+back*.32),out=.5+rand()*1.0*(.6+v),up=(.75+rand()*1.45)*(.55+.45*v+.75*slam),yy=surface(bx,bz)+.05;drops.emit(bx,yy,bz,-fz*side*out+fx*speed*.35,up,fx*side*out+fz*speed*.35,.05+rand()*.10,.45+rand()*.55,yy-.08);}
  if(rig?.group){rig.group.updateWorldMatrix(true,true);bladeSplash(rig,surface,[fx*speed,fz*speed]);}
  // quiet wakes for ships that are already on screen as real contacts
  const seen=new Set();if(traffic&&!focus&&quality<3){let k=0;for(const e of traffic.children){if(k>=maxOthers)break;k++;const key=e.uuid;seen.add(key);let w=others.get(key);if(!w){w={r:ribbon(shared,low?18:30),p:null,s:0};world.add(w.r.mesh);others.set(key,w);}const ax=e.position.x+offsetX,az=e.position.z+offsetZ,h=e.rotation.y,ex=Math.cos(h),ez=-Math.sin(h);const sp=w.p?Math.hypot(ax-w.p[0],az-w.p[1])/dt:0;w.p=[ax,az];w.s+=((sp>.05&&sp<40?1:0)-w.s)*Math.min(1,dt*2);w.r.update({x:e.position.x,z:e.position.z,ox:offsetX,oz:offsetZ,fx:ex,fz:ez,half:3.9*e.scale.x,beam:1.05*e.scale.x,moving:w.s*.8,dt,life:6});}}
  for(const [k,w] of others)if(!seen.has(k)){w.r.dispose();others.delete(k);}
  if(terrain)for(const o of terrain.children)for(const q of o.children){const s=q.material?.userData?.jvShore;if(s){s.tm.value=now/1000;s.phaseOffset.value=wu.phaseOffset.value;s.windFlow.value=wu.windFlow.value;s.windDistance.value=windDistance;s.seaSwell.value=seaSwell;}const pr=q.material?.userData?.jvPier;if(pr)pr.value=Math.max(0,.38*seaSwell-.30);}
  drops.update(Math.min(dt,.05));wu.moving.value=moving;
  if(glow&&glow.w>0){u.fxGlow.value.set(glow.x,glow.z,glow.r,glow.w);u.fxColor.value.set(...glow.c);u.fxFire.value=glow.fire?1:0;}else u.fxGlow.value.w=0;
 }
 // additive presentation offset; stored az/elev/radius, picking and manual orbit stay exactly as they were
 function sway(c){const {now,moving,seaSwell,manual,focus,radius}=c,want=(reduced||focus)?0:manual?.45:1;camK+=(want-camK)*.04;if(camK<.01)return;const t=now/1000,a=camK*clamp(radius/30,.4,1.4)*(.45+.55*clamp(seaSwell,0,1.8));camera.position.x+=a*.10*Math.sin(t*.53);camera.position.y+=a*(.16*Math.sin(t*.71)+.05*Math.sin(t*1.63)*moving);camera.rotateZ(camK*.0048*Math.sin(t*.47)*(.5+.5*clamp(seaSwell,0,1.6)));camera.updateMatrixWorld();}
 function reflect(c){if(quality>=3||c.focus||c.radius>78){u.reflOn.value=0;return;}const every=Math.max(quality===2?2:1,mirrorEvery);if(every>1&&ticks%every&&u.reflOn.value>0)return;try{mirror(c.level,c.terrain,c.traffic,c.marks);}catch(e){quality=3;u.reflOn.value=0;console.warn('Sea reflection unavailable; keeping sky reflection',e);}}
 function clear(){gloom=0;if(tone){tone='';renderer.domElement.style.filter='';}if(rain)rain.visible=false;wake.clear();drops.clear();drops.update(.001);tips=[];lastPos=null;for(const [k,w] of others){w.r.dispose();others.delete(k);}u.reflOn.value=0;}
 return {setScale:k=>{const h=model?.hull;if(h){u.hull.value.set(h.half*k,h.beam*k,h.mid*k);const b=BILGE[model.id];u.bilge.value.set(b?h.half*k*b[0]:0,b?h.beam*k*b[1]:0);}},hull:()=>model?.hull||null,prepare,frame,sway,reflect,clear,setGlow:g=>{glow=g;},setMirrorEvery:n=>{mirrorEvery=n;},setQuality:q=>{quality=clamp(q|0,0,3);},status:()=>({quality:LEVEL[quality],reflection:u.reflOn.value>0,rt:rt?[rt.width,rt.height]:null,wake:wake.count,drops:drops.alive,otherWakes:others.size,frozenOarFaces:model?.cut||0,movingOars:model?.rig?.state.count||0,sailMaterials:model?.mats.length||0,hull:model?.hull||null,speed:+speed.toFixed(2),reducedMotion:reduced,storm:+gloom.toFixed(2),memory:{...renderer.info.memory},programs:renderer.info.programs?.length||0,avgMs:+avg.toFixed(1)})};
}
