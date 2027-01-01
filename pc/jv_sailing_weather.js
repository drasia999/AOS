// 입체 항해 날씨 표현 v2 (2026-12-31, 휴대폰 속도 개선): 비, 번개 동반 비, 폭풍. 화면만 그린다.
// JVWX.read()의 상태만 읽고 S, 항로, 판정, 저장은 건드리지 않는다.
import * as T from '../vendor/three/build/three.module.js';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k;
const LOOK={
 clear:{rain:0,sky:0,haze:0,band:0,tint:[1,1,1],swell:0,wind:0,wet:0,ring:0},
 rain:{rain:.42,sky:.86,haze:.42,band:.42,tint:[.83,.87,.90],swell:.10,wind:0,wet:.70,ring:.55},
 thunder:{rain:.72,sky:.95,haze:.58,band:.80,tint:[.66,.72,.78],swell:.30,wind:.08,wet:.90,ring:.85},
 storm:{rain:1,sky:1,haze:.80,band:1,tint:[.55,.61,.68],swell:1.05,wind:.30,wet:1,ring:1}};
const SWELL=`float wxSwell(vec2 a){vec2 w=vec2(dot(a,windFlow),dot(a,vec2(-windFlow.y,windFlow.x)));return seaSwell*(.24*sin(w.x*.16+w.y*.025-windDistance*.30)+.10*sin(w.x*.42-w.y*.08-windDistance*.52)+.04*sin(w.x*.66+w.y*.10-windDistance*.76));}`;
export function createSailingWeather({renderer,world,camera,water,boat,low=false}){
 const X=()=>window.JVWX,wu=water.material.uniforms,shared={windFlow:wu.windFlow,windDistance:wu.windDistance,seaSwell:wu.seaSwell,phaseOffset:wu.phaseOffset};
 const cur={...LOOK.clear,tint:[1,1,1],dark:0},base={fog:world.fog.color.clone(),density:world.fog.density,bg:world.background.clone()};
 let seed=0x1234abcd;const rnd=()=>X()?.rand?X().rand():((seed=Math.imul(seed^seed>>>13,0x5bd1e995)>>>0)/4294967296);
 const quad=[-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],idx=[0,1,2,0,2,3];
 const inst=(n,seeds)=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(quad,3));g.setIndex(idx);const a=new Float32Array(n*4);let q=seeds;for(let i=0;i<a.length;i++){q=Math.imul(q,48271)%2147483647;a[i]=Math.abs(q)/2147483647;}g.setAttribute('seed',new T.InstancedBufferAttribute(a,4));g.instanceCount=0;return g;};
 const mesh=(g,m,order,name)=>{const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=order;o.visible=false;o.name=name;world.add(o);return o;};
 const MAX_RAIN=2400,MAX_RING=420;
 // 1. 입체 빗줄기: 카메라 앞 상자 안에서 되돌아오는 얇은 판. 바람 방향으로 기운다.
 const rain=mesh(inst(MAX_RAIN,7919),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{travel:{value:new T.Vector3()},vel:{value:new T.Vector3(0,-30,0)},center:{value:new T.Vector3()},k:{value:0},px:{value:.001}},
  vertexShader:`attribute vec4 seed;uniform vec3 travel,vel,center;uniform float px;varying float a;void main(){vec3 box=vec3(58.,30.,58.);float sp=.86+.28*seed.w;vec3 p=mod(seed.xyz*box+travel*sp-center,box)-box*.5+center;vec3 d=normalize(vel);float len=(.8+1.1*seed.w)*clamp(length(vel)/32.,.7,1.4);vec3 tail=p-d*len*position.y;vec3 to=cameraPosition-tail;float dist=length(to);vec3 side=normalize(cross(d,to));float w=max(.011,dist*px);tail+=side*position.x*w;a=(1.-position.y*.85)*smoothstep(1.2,5.,dist)*(1.-smoothstep(26.,44.,dist))*clamp(.011/w+.45,0.,1.);gl_Position=projectionMatrix*viewMatrix*vec4(tail,1.);}`,
  fragmentShader:`uniform float k;varying float a;void main(){gl_FragColor=vec4(.80,.88,.92,a*k);}`}),46,'jv-wx-rain');
 // 2. 수면 빗방울: 물결 높이를 따라가는 작은 동심원. 물 셰이더는 고치지 않는다.
 const ring=mesh(inst(MAX_RING,104729),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{...shared,t:{value:0},center:{value:new T.Vector2()},k:{value:0}},
  vertexShader:`attribute vec4 seed;uniform vec2 center,windFlow,phaseOffset;uniform float t,windDistance,seaSwell;varying vec2 q;varying float age;${SWELL}
void main(){float c=t/(.55+.45*seed.z)+seed.w*17.,n=floor(c);age=fract(c);vec2 j=fract(seed.xy+vec2(fract(n*.754877),fract(n*.569840))),abso=center+phaseOffset;vec2 box=vec2(44.);vec2 p=mod(j*box-abso,box)-box*.5+center;float r=(.10+.42*age)*(.7+.6*seed.z);q=vec2(position.x*2.,position.y*2.-1.);vec2 o=p+q*r;vec3 w=vec3(o.x,wxSwell(p+phaseOffset)+.05,o.y);float d=distance(cameraPosition,w);age=mix(age,1.,smoothstep(30.,52.,d));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:`uniform float k;varying vec2 q;varying float age;void main(){float r=length(q);float ringv=exp(-pow((r-.78)/.13,2.))+.55*exp(-pow((r-.36)/.12,2.))*step(age,.55);float drop=exp(-r*r*40.)*(1.-smoothstep(0.,.18,age))*1.6;gl_FragColor=vec4(.86,.94,.95,(ringv+drop)*(1.-age)*k);if(gl_FragColor.a<.01)discard;}`}),2,'jv-wx-ripples');
 // 3. 흐린 하늘: 카메라를 따라다니는 반구. 시온의 먹구름 띠를 세 번 이어 붙인다.
 const blank=new T.DataTexture(new Uint8Array([90,104,116,0]),1,1);blank.needsUpdate=true;const burstTex={value:blank};const skyU={full:{value:0},band:{value:blank},k:{value:0},bandK:{value:0},shift:{value:0},flash:{value:new T.Vector4(0,0,0,0)}};let oldSky=null;
 const sky=mesh(new T.SphereGeometry(470,40,14,0,Math.PI*2,0,Math.PI*.56),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.BackSide,uniforms:skyU,vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D band;uniform float k,bandK,shift,full;uniform vec4 flash;varying vec3 d;void main(){vec3 n=normalize(d);float el=n.y,u=atan(n.z,n.x)/6.2831853*3.+shift,v=(el+.055)/.50;vec3 col=mix(vec3(.62,.70,.70),vec3(.50,.57,.61),smoothstep(0.,.45,el));vec4 b=v<1.&&v>0.?texture2D(band,vec2(fract(u),v)):vec4(0.);col=mix(col,b.rgb*1.12+.06,b.a*bandK);col=mix(col,vec3(.36,.42,.47),smoothstep(.36,.62,el)*bandK*.8);float ang=max(0.,dot(n,normalize(flash.xyz+vec3(0.,.0001,0.))));col+=vec3(.62,.72,.86)*flash.w*pow(ang,26.);gl_FragColor=vec4(col,k*max(full,smoothstep(-.045,.01,el)));}`}),-1,'jv-wx-sky');
 let art=false;const loadArt=()=>{if(art)return;art=true;
 new T.TextureLoader().load('assets/weather/jv_wx_cloud_storm_band.webp?v=1',t=>{t.wrapS=T.RepeatWrapping;t.generateMipmaps=false;t.minFilter=T.LinearFilter;skyU.band.value=t;},undefined,()=>{});
 new T.TextureLoader().load('assets/weather/jv_wx_spray_burst.webp?v=1',t=>{t.generateMipmaps=false;t.minFilter=T.LinearFilter;burstTex.value=t;burstTex.ready=true;},undefined,()=>{});
 };
 // 4. 가시거리: 바다 위에 멀수록 짙어지는 얇은 안개 판 (땅과 배는 기존 안개 값을 함께 올린다)
 // v2: 화면을 한 번 더 덮어 칠하던 안개 판을 없애고 물 셰이더 안에서 함께 계산한다. (예전 물 셰이더면 판을 그대로 쓴다)
 const merged=!!wu.wxHaze,haze=mesh(new T.CircleGeometry(440,48).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{k:{value:0},ship:{value:new T.Vector2()},col:{value:new T.Vector3(.64,.71,.71)}},vertexShader:`varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:`uniform float k;uniform vec2 ship;uniform vec3 col;varying vec3 w;void main(){float d=max(0.,distance(w.xz,ship)-16.);gl_FragColor=vec4(col,k*(1.-exp(-d*.0125)));}`}),3,'jv-wx-haze');
 // 5. 전체 어둡기: CSS 필터 대신 한 번 곱한다. 번개가 치는 자리 둘레만 덜 어둡다.
 const tint=mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:T.MultiplyBlending,premultipliedAlpha:true,uniforms:{c:{value:new T.Vector3(1,1,1)},spot:{value:new T.Vector4(0,0,1,0)}},vertexShader:`varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`uniform vec3 c;uniform vec4 spot;varying vec2 q;void main(){vec2 d=(q-spot.xy)*vec2(spot.z,1.);gl_FragColor=vec4(mix(c,vec3(1.),spot.w*exp(-dot(d,d)*2.6)),1.);}`}),40,'jv-wx-tint');
 // 6. 번개: 가지 친 줄기 하나, 둘레 빛, 물 위에 비친 빛
 // 번개 틀은 한 번만 만들고 다시 쓴다 (칠 때마다 새로 만들지 않음)
 const BV=72,BI=200,boltGeometry=()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(BV*3),3));g.setAttribute('e',new T.BufferAttribute(new Float32Array(BV*2),2));g.setIndex(new T.BufferAttribute(new Uint16Array(BI),1));g.setDrawRange(0,0);return g;};
 const boltU={k:{value:0}},bolt=mesh(boltGeometry(),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:boltU,vertexShader:`attribute vec2 e;varying vec2 q;void main(){q=e;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,fragmentShader:`uniform float k;varying vec2 q;void main(){float r=abs(q.x),core=1.-smoothstep(.05,.16,r),halo=exp(-r*r*9.)*(1.-smoothstep(.8,1.,r));gl_FragColor=vec4((vec3(.93,.97,1.)*core+vec3(.42,.62,.95)*halo*.55)*q.y*k,1.);}`}),44,'jv-wx-bolt');
 const glow=mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{k:{value:0},size:{value:30}},vertexShader:`uniform float size;varying vec2 q;void main(){q=position.xy;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=q*size;gl_Position=projectionMatrix*m;}`,fragmentShader:`uniform float k;varying vec2 q;void main(){float r=length(q);gl_FragColor=vec4(vec3(.44,.58,.82)*exp(-r*r*4.5)*(1.-smoothstep(.75,1.,r))*k,1.);}`}),43,'jv-wx-glow');
 const streak=mesh(new T.PlaneGeometry(1,1,1,1).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{k:{value:0},t:wu.tm},vertexShader:`varying vec2 q;varying vec3 w;void main(){q=uv*2.-1.;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:`uniform float k,t;varying vec2 q;varying vec3 w;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}void main(){float g=smoothstep(.42,.80,n(w.xz*vec2(.9,.9)+vec2(t*.6,-t*.4)))*.8+.28;float a=exp(-q.x*q.x*6.)*exp(-pow(abs(q.y)*1.5,2.))*(1.-smoothstep(.8,1.,max(abs(q.x),abs(q.y))));gl_FragColor=vec4(vec3(.52,.68,.88)*g*a*k,1.);}`}),42,'jv-wx-streak');
 // 7. 뱃머리 물보라 (시온 원화 네 칸)
 const bursts=[0,1,2].map(i=>{const m=mesh(new T.PlaneGeometry(1,1).translate(0,.5,0),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{map:burstTex,f:{value:0},k:{value:0},size:{value:2}},vertexShader:`uniform float size;varying vec2 q;void main(){q=uv;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=vec2(position.x,position.y-.03)*size;gl_Position=projectionMatrix*m;}`,fragmentShader:`uniform sampler2D map;uniform float f,k;varying vec2 q;void main(){float a=floor(f),b=min(3.,a+1.);vec4 c=mix(texture2D(map,vec2((q.x+a)*.25,q.y)),texture2D(map,vec2((q.x+b)*.25,q.y)),smoothstep(.35,1.,fract(f)));gl_FragColor=vec4(c.rgb,c.a*k);}`}),5,'jv-wx-burst'+i);return {m,t:9,life:1};});
 let hull=null,hullOwner=null,wetApplied=-1,avg=33,tier=low?window.JVPERF?.tier()||0:0,slow=0,ok=0,next=0,flash=null,strikes=X()?.strikes||0,thunderAt=0,prevBow=null,slamAt=0,flapAt=0,slamSound=0,mode='clear',on=false,count=0;
 const v1=new T.Vector3(),v2=new T.Vector3(),ray=new T.Raycaster(),v2d=new T.Vector2();
 const pr0=renderer.getPixelRatio();let ratio=1,hold=900;
 const density=()=>Math.max(.26,(low||X()?.low?.42:1)*[1,.72,.48,.40][tier]);
 // 배 재질: 비에 젖으면 조금 어둡고 매끈하게. 맑아지면 원래 값으로.
 function wet(k){
  if(hullOwner!==boat.children[0]||!hull){if(hull)for(const h of hull){h.m.roughness=h.r;h.m.color.copy(h.c);}hullOwner=boat.children[0];hull=[];const seen=new Set();boat.traverse(o=>{if(!o.isMesh)return;for(const m of [].concat(o.material))if(m?.isMeshStandardMaterial&&!seen.has(m)){seen.add(m);hull.push({m,r:m.roughness,c:m.color.clone()});}});wetApplied=-1;}
  if(Math.abs(k-wetApplied)<.004&&!(k===0&&wetApplied!==0))return;wetApplied=k;for(const h of hull){h.m.roughness=h.r*(1-.46*k);h.m.color.copy(h.c).multiplyScalar(1-.17*k);}
 }
 function path(a,b,n,wob){const pts=[a.clone()];for(let i=1;i<n;i++){const p=a.clone().lerp(b,i/n),w=wob*(1-.45*i/n);p.x+=(rnd()-.5)*w;p.z+=(rnd()-.5)*w;p.y+=(rnd()-.5)*wob*.35;pts.push(p);}pts.push(b.clone());return pts;}
 function buildBolt(foot,top){
  const pos=[],e=[],ix=[],right=v2.set(1,0,0).applyQuaternion(camera.quaternion).clone();right.y=0;right.normalize();const dist=camera.position.distanceTo(foot),W=dist*.013;
  const ribbon=(pts,w,b0,b1)=>{const st=pos.length/3;pts.forEach((p,i)=>{const q=i/(pts.length-1),ww=w*(1-.35*q);for(const s of [-1,1]){pos.push(p.x+right.x*ww*s,p.y,p.z+right.z*ww*s);e.push(s,b0+(b1-b0)*q);}if(i){const k=st+i*2;ix.push(k-2,k-1,k,k,k-1,k+1);}});};
  const h=top.y-foot.y,main=path(top,foot,15,h*.13);ribbon(main,W,1,1);
  for(const at of [3,6,9]){const p=main[at],s=rnd()<.5?-1:1,l=h*(.16+.14*rnd()),q=p.clone().addScaledVector(right,s*l*(.7+.5*rnd()));q.y-=l*(.7+.4*rnd());ribbon(path(p,q,5,l*.22),W*.5,.72,.12);}
  const g=bolt.geometry;g.attributes.position.array.set(pos);g.attributes.e.array.set(e);g.index.array.set(ix);g.attributes.position.needsUpdate=g.attributes.e.needsUpdate=g.index.needsUpdate=true;g.setDrawRange(0,ix.length);
 }
 // 화면 안 먼 바다에서 자리를 고른다. 가운데 배와 위쪽 표시줄, 양쪽 단추를 피한다.
 function strike(c){
  const horizon=v1.set(0,0,-1).applyQuaternion(camera.quaternion);let foot=null;
  let land=false;const hd=Math.atan2(horizon.x,-horizon.z),half=Math.tan(camera.fov*Math.PI/360)*camera.aspect,tall=camera.aspect<.8;
  // 화면에서 수평선 바로 아래(위에서 내려다보는 각도면 표시줄 아래 바다)를 고른다. 땅뿐이면 먼 땅 너머에 친다.
  v1.copy(camera.position);v1.x+=Math.sin(hd)*200;v1.z-=Math.cos(hd)*200;v1.y=0;const hy=v1.project(camera).y,y1=clamp(hy-.02,.05,.60),y0=Math.min(y1-.04,tall?.36:.22);
  for(let i=0;i<30&&!foot;i++){const nx=tall?-.78+.66*rnd():(rnd()<.5?-1:1)*(.15+.30*rnd());let x,z;
   if(i<20){v2d.set(nx,mix(y0,y1,rnd()));ray.setFromCamera(v2d,camera);const d=ray.ray.direction,t=Math.min(200/Math.hypot(d.x,d.z),d.y<-.01?-ray.ray.origin.y/d.y:9999);x=camera.position.x+d.x*t;z=camera.position.z+d.z*t;}
   else{const a=hd+Math.atan(nx*half),far=110+90*rnd();x=camera.position.x+Math.sin(a)*far;z=camera.position.z-Math.cos(a)*far;}
   if(Math.hypot(x-c.x,z-c.z)<30)continue;if(!c.wet||c.wet(x,z))foot=new T.Vector3(x,.1,z);else if(i>19){foot=new T.Vector3(x,.1,z);land=true;}} // 가까운 바다가 모두 땅이면 먼 땅 너머에 친다
  const dir=foot?v2.copy(foot).sub(camera.position):v2.copy(horizon);dir.y=0;dir.normalize();skyU.flash.value.set(dir.x,.10,dir.z,0);
  if(foot){const dist=camera.position.distanceTo(foot),top=foot.clone();top.y=clamp(dist*.62,40,130);top.x+=(rnd()-.5)*dist*.22;top.z+=(rnd()-.5)*dist*.22;buildBolt(foot,top);glow.position.copy(foot).lerp(top,.16);glow.material.uniforms.size.value=dist*.30;streak.position.set(foot.x-dir.x*dist*.10,.55+.45*wu.seaSwell.value*.3,foot.z-dir.z*dist*.10);streak.rotation.y=Math.atan2(dir.x,dir.z);streak.scale.set(dist*.30,1,dist*.42);v1.copy(foot).setY(dist*.06).project(camera);tint.material.uniforms.spot.value.set(v1.x,v1.y,camera.aspect,0);}
  flash={at:c.now,foot:!!foot,land,soft:!!X()?.soft,x:foot?.x,z:foot?.z,ox:c.offsetX,oz:c.offsetZ};count++;
  thunderAt=c.now+(mode==='storm'?750:1150)+rnd()*900;
 }
 // 한 번 밝아졌다가 천천히 사라진다. 깜박임 없음.
 function lightning(c){
  const reduced=X()?.reduced?.(),kind=mode==='thunder'||mode==='storm',ask=X()?.strikes||0,manual=ask!==strikes;strikes=ask;
  if(!kind&&!manual){next=0;}
  else{if(!next)next=c.now+2600+rnd()*1600;if((manual||c.now>=next)&&!(flash&&c.now-flash.at<9000&&!manual)&&!(flash&&c.now-flash.at<1500)){next=c.now+10000+rnd()*6500;if(on&&!reduced&&!c.focus)strike(c);else thunderAt=c.now+900;}}
  if(thunderAt&&c.now>=thunderAt){thunderAt=0;X()?.thunder?.(c.now);}
  let k=0;if(flash){const t=c.now-flash.at,up=flash.soft?260:90,down=flash.soft?1100:800;if(t>up+down||(flash.foot&&(flash.ox!==c.offsetX||flash.oz!==c.offsetZ))||!on)flash=null;else k=(t<up?t/up:Math.pow(1-(t-up)/down,1.7))*(flash.soft?.34:1);}
  const f=flash?.foot?k:0;boltU.k.value=f*(flash?.soft?1.35:1);bolt.visible=f>.004;glow.material.uniforms.k.value=f*.50;glow.visible=f>.004;streak.material.uniforms.k.value=f*.85;streak.visible=f>.004&&!flash?.land;skyU.flash.value.w=k*.75;tint.material.uniforms.spot.value.w=f*.34;return k;
 }
 let burstAt=null,burstOff=[0,0];
 function burst(x,y,z,size,now){const list=low||X()?.low?bursts.slice(0,1):bursts,b=list.find(q=>q.t>=q.life);if(!b||!burstTex.ready)return;b.t=0;b.life=.85+.3*rnd();b.m.position.set(x,y,z);b.m.material.uniforms.size.value=size;b.ox=null;}
 // 배와 돛, 파도에 더할 값. jv_sailing_depth.js가 매 프레임 읽는다.
 const extra=()=>({swell:cur.swell,wind:cur.wind,heel:cur.swell>.01?cur.swell/1.05:0,mode});
 // 폭풍에서만 더하는 느리고 고르지 않은 앞뒤·좌우 흔들림(라디안). 카메라에는 쓰지 않는다.
 const sway=now=>{const h=X()?.reduced?.()?0:extra().heel,t=now/1000;return {pitch:h*(.026*Math.sin(t*.83)+.013*Math.sin(t*1.37+1.1)),roll:h*(.040*Math.sin(t*.61+.4)+.018*Math.sin(t*1.09))};};
 let stepAt=0;
 function step(dt,fast=false){
  // 느린 화면에서도 실제 시간대로 나타나고 사라지게 한다. 효과를 끄면 더 빨리 걷힌다.
  const at=performance.now();if(!fast){dt=Math.max(dt,Math.min(.5,(at-stepAt)/1000||0));if(X()&&!X().visual)dt*=2.5;}stepAt=at;
  const st=X()?.read?.()||{mode:'clear',dark:0};mode=LOOK[st.mode]?st.mode:'clear';on=X()?X().visual:true;if(on&&mode!=='clear')loadArt();const L=LOOK[on?mode:'clear'],k=Math.min(1,dt*.9);
  for(const n of ['rain','sky','haze','band','swell','wind','wet','ring'])cur[n]=Math.abs(cur[n]-L[n])<.002?L[n]:mix(cur[n],L[n],k);
  for(let i=0;i<3;i++)cur.tint[i]=Math.abs(cur.tint[i]-L.tint[i])<.002?L.tint[i]:mix(cur.tint[i],L.tint[i],k);const d=on&&mode!=='clear'?st.dark:0;cur.dark=Math.abs(cur.dark-d)<.002?d:mix(cur.dark,d,k);
 }
 function snap(){for(let i=0;i<60;i++)step(.1,true);}
 function frame(c){
  const {dt,now,x,z,fx,fz}=c;
  const active=cur.sky>.004;
  // 맑은 날에도 센다(후보 14). 초당 약 27장 아래로 이어지면 한 단계씩 낮추고, 다시 올릴 때는 매번 두 배 오래 지켜본다.
  avg+=(Math.min(dt*1000,250)-avg)*.05;{if(avg>37){if(++slow>45&&tier<(low?3:2)){tier++;slow=0;if(low)window.JVPERF?.tier(tier);hold=Math.min(14400,hold*2);}ok=0;}else{slow=Math.max(0,slow-2);if(avg<(window.JVPERF?.fps()===30?34.6:21)&&++ok>hold&&tier>0){tier--;ok=0;if(low)window.JVPERF?.tier(tier);}}}
  // 느린 기기에서만 그리는 점의 수를 줄인다. 맑은 날은 .90·.80까지만, 비가 덮는 동안은 .86·.74까지. 빠른 기기(단계 0)는 맑은 날 그대로다.
  const want=active&&cur.rain>.05?[1,.86,.74,.64][tier]*(X()?.low?.86:1):[1,.90,.80,.68][tier];if(want!==ratio){ratio=want;renderer.setPixelRatio(pr0*ratio);}
  const focusK=c.focus?.45:1,dk=1-.30*cur.dark;
  world.fog.density=base.density*(1+.95*cur.haze);world.fog.color.copy(base.fog).lerp(v1c.setRGB(.42,.49,.50),cur.sky*.65);world.background.copy(base.bg).lerp(v1c.setRGB(.36,.43,.45),cur.sky*.8);
  if(!oldSky)oldSky=world.children.find(o=>o!==sky&&o.renderOrder===-2&&o.geometry?.type==='SphereGeometry')||{visible:true};
  oldSky.visible=cur.sky<.93;skyU.full.value+=((cur.sky<.93?0:1)-skyU.full.value)*Math.min(1,dt*4);sky.visible=active;sky.position.copy(camera.position);sky.position.y=0;skyU.k.value=cur.sky;skyU.bandK.value=cur.band;skyU.shift.value=(skyU.shift.value+dt*(.0006+.0022*cur.wind))%1;
  if(merged)wu.wxHaze.value=cur.haze>.004?cur.haze*.86:0;haze.visible=!merged&&cur.haze>.004;haze.position.set(x,1.1+.38*wu.seaSwell.value,z);haze.material.uniforms.k.value=cur.haze*.86;haze.material.uniforms.ship.value.set(x,z);
  tint.visible=active;tint.material.uniforms.c.value.set(cur.tint[0]*dk*(1-.06*cur.dark),cur.tint[1]*dk,cur.tint[2]*(1-.20*cur.dark));if(wu.wxSun)wu.wxSun.value=1-.88*cur.sky;
  const d=density(),reduced=X()?.reduced?.(),n=Math.round(MAX_RAIN*d*cur.rain);rain.visible=!reduced&&cur.rain>.01&&n>0;rain.geometry.instanceCount=n;
  const w=c.windPower,ru=rain.material.uniforms,gust=1+.16*cur.wind*Math.sin(now/1000*.9)+.10*cur.wind*Math.sin(now/1000*2.3);ru.vel.value.set(c.wx*(3.5+16*w*cur.rain)*gust,-(24+12*cur.rain),c.wz*(3.5+16*w*cur.rain)*gust);
  if(rain.visible){ru.travel.value.addScaledVector(ru.vel.value,dt);v1.set(0,0,-1).applyQuaternion(camera.quaternion);ru.center.value.copy(camera.position).addScaledVector(v1,20);ru.k.value=(.24+.20*cur.rain)*focusK*(low?1.25:1)*(1-.25*cur.dark);ru.px.value=ratio*Math.tan(camera.fov*Math.PI/360)*2/Math.max(1,renderer.domElement.height)*1.15;}else if(cur.rain<.01)ru.travel.value.set(0,0,0);
  const rn=Math.round(MAX_RING*d*cur.ring);ring.visible=!reduced&&!c.focus&&cur.ring>.01&&rn>0;ring.geometry.instanceCount=rn;if(ring.visible){const q=ring.material.uniforms;q.t.value=now/1000%3600;q.center.value.set(x,z);q.k.value=.50*Math.min(1,cur.ring*1.4);}
  wet(cur.wet);lightning(c);
  // 뱃머리가 물결에 내려앉을 때만 물보라
  const hb=c.hull?.beam??1.1,hx=c.hull?c.hull.mid+c.hull.half:3.7,bx=x+fx*hx,bz=z+fz*hx,y=c.surface(bx,bz),fall=prevBow===null?0:(prevBow-y)/Math.max(dt,.001);prevBow=y;
  if(on&&mode==='storm'&&!reduced&&!c.focus&&cur.swell>.5&&fall<-.34&&now>slamAt){slamAt=now+1500+rnd()*1900;const s=(rnd()<.5?-1:1)*(hb*.55+.45);/* 물보라는 선체 바깥에서: 낮은 배 안에서 솟지 않게 */burst(bx-fz*s-fx*.45,y-.1,bz+fx*s-fz*.45,(1.5+1.0*rnd())*(.75+.35*c.moving),now);if(now>slamSound){slamSound=now+4800+rnd()*3500;X()?.play?.('jv_sfx_wx_wave_slam_'+(rnd()<.5?1:2),.30);}}
  if(mode==='storm'&&now>flapAt){if(flapAt)X()?.play?.('jv_sfx_wx_sail_flap_'+(rnd()<.5?1:2),.30);flapAt=now+5200+rnd()*6500;}
  // 물보라는 뱃전을 따라 조금 뒤처지며 움직인다: 제자리에 두면 나아가는 배의 갑판 한가운데로 들어온다
  const ax=x+(c.offsetX||0),az=z+(c.offsetZ||0),mx=burstAt?ax-burstAt[0]:0,mz=burstAt?az-burstAt[1]:0,far=Math.hypot(mx,mz)>9;burstAt=[ax,az];const px=far?0:mx*.86-((c.offsetX||0)-burstOff[0]),pz=far?0:mz*.86-((c.offsetZ||0)-burstOff[1]);burstOff=[c.offsetX||0,c.offsetZ||0];
  for(const b of bursts){if(b.t>=b.life){b.m.visible=false;continue;}b.t+=dt;const q=clamp(b.t/b.life);b.m.visible=true;b.m.position.x+=px+c.wx*dt*.5;b.m.position.z+=pz+c.wz*dt*.5;b.m.material.uniforms.f.value=Math.min(2.999,q*3.3);b.m.material.uniforms.k.value=.80*(1-smooth(q))*(1-.45*cur.dark);}
 }
 const v1c=new T.Color(),smooth=q=>{q=clamp((q-.55)/.45);return q*q*(3-2*q);};
 function clear(){wet(0);hull=null;hullOwner=null;flash=null;thunderAt=0;next=0;prevBow=null;for(const o of [rain,ring,sky,haze,tint,bolt,glow,streak,...bursts.map(b=>b.m)])o.visible=false;for(const b of bursts)b.t=b.life;if(wu.wxSun)wu.wxSun.value=1;world.fog.density=base.density;world.fog.color.copy(base.fog);world.background.copy(base.bg);if(oldSky)oldSky.visible=true;if(merged)wu.wxHaze.value=0;if(ratio!==1){ratio=1;renderer.setPixelRatio(pr0);}X()?.enter3d?.(false);}
 // 물 반사는 비로 수면이 흐트러진 동안 덜 자주 그린다: 휴대폰·느릴 때 3장에 한 번, PC 2장에 한 번
 const mirrorEvery=()=>on&&cur.ring>.3?(low||tier||X()?.low?3:2):low&&tier?(tier>1?3:2):1;
 try{if(renderer.extensions.has('KHR_parallel_shader_compile')&&renderer.compileAsync)renderer.compileAsync(world,camera).catch(()=>{});else renderer.compile(world,camera);}catch(_){} // 첫 번개 때 멈칫하지 않게 뒤에서 미리 준비
 return {mirrorEvery,step,snap,frame,extra,sway,clear,enter(){X()?.enter3d?.(true);snap();},status:()=>({mode,on,rain:rain.visible?rain.geometry.instanceCount:0,ripples:ring.visible?ring.geometry.instanceCount:0,bursts:bursts.filter(b=>b.m.visible).length,flash:+(skyU.flash.value.w).toFixed(3),strikes:count,bolt:flash?{foot:flash.foot,ndc:tint.material.uniforms.spot.value.toArray().slice(0,2).map(v=>+v.toFixed(2)),k:+boltU.k.value.toFixed(2)}:null,tier,ratio:+ratio.toFixed(2),density:+density().toFixed(2),avgMs:+avg.toFixed(1),wet:+cur.wet.toFixed(2),swell:+cur.swell.toFixed(2),dark:+cur.dark.toFixed(2),band:skyU.band.value!==blank,spray:!!burstTex.ready})};
}
