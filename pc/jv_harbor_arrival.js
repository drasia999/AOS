// Harbour arrival r2 (2027-01-01). 짱쌤 from DAOL ACADEMY
// A short scene: the ship slows, comes alongside a real jetty of the drawn town, touches, and is made fast.
// Only the picture moves. Position, date, docking, saves and prices are not read for writing here.
import {M,archPen,harborMaterial} from './jv_harbor_arch.js?v=6';
import {createFurl} from './jv_harbor_furl.js?v=1';
import {readWater,shipOutline,chooseLane} from './jv_harbor_lane.js?v=1';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,ease=x=>{x=clamp(x);return x*x*(3-2*x);};
let undo=null;
// if the scene cannot be put together, nothing of it stays in the view and the sails are set again
export function createArrival(T,o){undo=null;try{return build(T,o);}catch(e){try{undo?.();}catch(_){}throw e;}finally{undo=null;}}
function build(T,{world,town,at,hull,setScale,ui,alive,low,done,boat=null,root=null,id='',shade=null,coast=null}){
 let b=town.berth;const k=b.k,HL=(hull?.half||4)*k,HB=clamp((hull?.beam||1.1)*k,.25,b.HB*1.05),still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
 // sails, rail and true breadth are read from the ship model on screen; nothing of it is kept changed
 let furl=null;if(boat&&root)try{furl=createFurl(T,boat,root,id);}catch(e){console.warn('Sails stay set in this arrival',id,e);}
 const sideOf=b=>(b.d[1]*b.j[0]-b.d[0]*b.j[1])>=0?1:-1,deck=.50,wayAt=side=>furl?clamp(furl.breadth(-.3,(deck+.32-.12)/k,side)*k,HB*.8,2.4*k):HB; // widest part that could meet deck or posts
 // The whole way in is checked against what is drawn, with this ship's own outline, before she is shown.
 let lane=null,open=null;if(boat&&root&&coast)try{const t0=performance.now();furl?.set(1);boat.updateMatrixWorld(true);const outline=shipOutline(T,boat,root,k);furl?.set(0);const water=town.water??=readWater(T,coast,b.x+b.d[0]*6,b.z+b.d[1]*6);open=water;
  const got=chooseLane({b,jets:town.jet||[],water,outline,gap:.42,row:town.ko==='베르겐',ready:q=>{const s=q.kind==='anchor'?0:b.HB-wayAt(sideOf(q))-.05;return [q.x+q.j[0]*s,q.z+q.j[1]*s,s];}});lane=got.note;lane.ms=Math.round(performance.now()-t0);if(got.b)b=got.b;}catch(e){console.warn('The planned way in is used',e);}
 const side=sideOf(b),WAY=wayAt(side);
 // times in seconds: sail in, last drift to touch, ropes, rest. A port already seen in this visit gets the shorter one.
 const [SAIL,DRIFT,ROPE,REST]=still?[0,0,0,2.2]:ui.short?[3.4,.9,.8,1.0]:[7.2,1.5,1.3,1.6],TOTAL=SAIL+DRIFT+ROPE+REST,gap=.42;
 const anchor=b.kind==='anchor',slack=anchor?0:b.HB-WAY-.05; // a slimmer ship lies closer than the reserved width
 const X=b.x+b.j[0]*slack,Z=b.z+b.j[1]*slack,J=b.j,D=b.d,point=u=>{const v=1-u,w=v*v; // u=0 far out, u=1 at the berth
  const a=v,e=1-v;return [e*e*X+2*e*a*(b.m[0]+J[0]*slack)+a*a*b.o[0],e*e*Z+2*e*a*(b.m[1]+J[1]*slack)+a*a*b.o[1]];};
 const group=new T.Group();group.name='harbor-arrival';world.add(group);undo=()=>{furl?.dispose();world.remove(group);group.traverse(o=>{o.geometry?.dispose();if(o.material&&!o.material.userData.shared)o.material.dispose();});};
 let t=0,clock=0,last=null,row=false,stop=false,bump=0,touched=false;const cur={at:[0,0],h:0,wake:0,row:0};
 // way over ground: steady, then a long slow-down; the ship always creeps, never stops short
 const way=q=>{q=clamp(q);return 1-Math.pow(1-q,2.15)*(1+.25*q);};
 function place(){const u=SAIL?way(t/SAIL):1,p=point(u),n=point(Math.max(0,u-.012)),off=gap*(1-ease((t-SAIL)/Math.max(.01,DRIFT)));const lead=ease((u-.55)/.45)*0+1;
  const dx=p[0]-n[0],dz=p[1]-n[1],L=Math.hypot(dx,dz);let fx=L>1e-5?dx/L:-D[0],fz=L>1e-5?dz/L:-D[1];if(u>.985){fx=-D[0];fz=-D[1];}
  return {x:p[0]-J[0]*off*lead,z:p[1]-J[1]*off*lead,h:Math.atan2(fx,-fz),u};}
 // ── mooring ropes, bollards, touch ripples ──
 const ropes=[];
 {const pen=archPen(),mat=harborMaterial(),along=b.kind==='side',[jx,jz,ex,ez]=b.jet,ux=(ex-jx)/b.L,uz=(ez-jz)/b.L;
  if(anchor){const rl=furl?.rail((hull?.mid||0)+(hull?.half||4)*.86,side)||{y:1.05,z:.3},lay=(hull?.mid||0)*k+HL*.86;ropes.push({a:[X-D[0]*lay,.13+rl.y*k,Z-D[1]*lay],b:[X-D[0]*(lay+1.5),-.25,Z-D[1]*(lay+1.5)]});}
  else for(const e of [-1,1]){ // e=1 toward the bow
   const rl=furl?.rail((hull?.mid||0)+e*(hull?.half||4)*.78,side)||{y:1.05,z:HB*.8/k},lay=(hull?.mid||0)*k+e*HL*.78,sx=X-D[0]*lay+J[0]*rl.z*k*.96,sz=Z-D[1]*lay+J[1]*rl.z*k*.96;let px,pz;
   if(along){const s=clamp((sx-jx)*ux+(sz-jz)*uz+(e<0?-.55:.75)*(1+k),.35,b.L-(e<0?.16:.95));px=jx+ux*s-J[0]*(-.0);pz=jz+uz*s;px-=J[0]*.06;pz-=J[1]*.06;}else{px=ex-ux*.18-D[0]*e*.17;pz=ez-uz*.18-D[1]*e*.17;}
   pen.id++;pen.post(M.wood,0x4a3726,px,deck+.13,pz,.045,.30,{n:8,r2:.055,ao:[.7,1],cap:1});pen.post(M.thatch,0xb99d6a,px,deck+.10,pz,.062,.06,{n:8,ao:[.8,.95],cap:1});
   ropes.push({a:[sx,.13+rl.y*k,sz],b:[px,deck+.13,pz]});}
  // a third line, from amidships to the forward post, stops her from surging
  if(!low&&along&&ropes.length===2){const rl=furl?.rail(-.4,side);if(rl)ropes.push({a:[X+D[0]*.4*k+J[0]*rl.z*k*.96,.13+rl.y*k,Z+D[1]*.4*k+J[1]*rl.z*k*.96],b:[ropes[1].b[0],deck+.17,ropes[1].b[2]]});}
  if(mat&&pen.tris){const g=pen.build(T),m=new T.InstancedMesh(g,mat,1);m.setMatrixAt(0,new T.Matrix4());g.setAttribute('iseed',new T.InstancedBufferAttribute(new Float32Array([.5]),1));m.name='harbor-arrival-bollards';m.frustumCulled=false;group.add(m);}}
 const ropeMat=new T.MeshStandardMaterial({color:0xcdb27c,roughness:.95});
 for(const r of ropes){r.N=low?10:18;r.R=5;r.g=new T.BufferGeometry();r.g.setAttribute('position',new T.BufferAttribute(new Float32Array((r.N+1)*r.R*3),3));const ix=[];for(let i=0;i<r.N;i++)for(let j=0;j<r.R;j++){const q=(j+1)%r.R,A=i*r.R+j,B=i*r.R+q;ix.push(A,B,A+r.R,B,B+r.R,A+r.R);}r.g.setIndex(ix);r.m=new T.Mesh(r.g,ropeMat);r.m.frustumCulled=false;r.m.visible=false;group.add(r.m);
  r.eye=new T.Mesh(new T.TorusGeometry(.066,.020,6,low?10:16).rotateX(Math.PI/2),ropeMat);r.eye.position.set(...r.b);r.eye.visible=false;group.add(r.eye);}
 function pull(r,grow,lift){ // the line flies out to the bollard, then is hauled taut
  const p=r.g.attributes.position.array,A=[r.a[0],r.a[1]+lift,r.a[2]],B=r.b,g=ease(grow),taut=ease((grow-1)/1.2),sag=mix(.46,.10,taut),dx=B[0]-A[0],dz=B[2]-A[2],L=Math.hypot(dx,dz)||1,nx=-dz/L,nz=dx/L;let n=0;
  for(let i=0;i<=r.N;i++){const s=i/r.N*g,arc=grow<1?Math.sin(s*Math.PI)*.35*(1-grow):0,x=A[0]+dx*s,y=mix(A[1],B[1],s)-Math.sin(s*Math.PI)*sag*Math.min(1,L)*.5+arc,z=A[2]+dz*s;for(let j=0;j<r.R;j++){const a=j/r.R*Math.PI*2,c=Math.cos(a)*.021,q=Math.sin(a)*.021;p[n++]=x+nx*c;p[n++]=y+q;p[n++]=z+nz*c;}}
  r.g.attributes.position.needsUpdate=true;r.g.computeVertexNormals();r.m.visible=grow>.02;r.eye.visible=grow>=1&&!anchor;}
 const rings=[];if(!still)for(let i=0;i<(low?2:4);i++){const m=new T.Mesh(new T.RingGeometry(.90,1,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xe6f2ee,transparent:true,opacity:0,depthWrite:false}));m.material.onBeforeCompile=sh=>{/* the rings run on the water, not across the boards inside the hull */sh.uniforms.hullAt={value:new T.Vector4(X,Z,D[0],D[1])};sh.uniforms.hullIs={value:new T.Vector2(HL*1.03,Math.max(HB,WAY*.9)*1.04)};sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vFlat;').replace('#include <begin_vertex>','#include <begin_vertex>\nvFlat=(modelMatrix*vec4(position,1.)).xz;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vFlat;uniform vec4 hullAt;uniform vec2 hullIs;').replace('#include <map_fragment>','vec2 hq=vFlat-hullAt.xy;hq=abs(vec2(dot(hq,hullAt.zw),dot(hq,vec2(-hullAt.w,hullAt.z))))/hullIs;if(pow(hq.x,3.)+pow(hq.y,2.5)<1.)discard;');};m.renderOrder=3;group.add(m);rings.push(m);}
 // ── camera: astern of the ship over the open harbour, then round to a three-quarter view from off the jetty head ──
 // It swings about the ship at a distance, so it never passes through hull, masts or timber.
 const aim=new T.Vector3(),v=new T.Vector3(),w3=new T.Vector3(),tall=()=>innerWidth/Math.max(1,innerHeight)<.75,turn=(a,c,q)=>{let d=c-a;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return a+d*q;};
 const TOP=furl?.moved?2.6:3.4,yaw0=Math.atan2(b.o[0]-b.m[0]-J[0]*1.5,b.o[1]-b.m[1]-J[1]*1.5),yawAt=g=>Math.atan2(D[0]*Math.cos(g)+J[0]*Math.sin(g),D[1]*Math.cos(g)+J[1]*Math.sin(g));
 // mastheads: the highest drawn point in each of seven parts of her length, sails furled
 let MAST=TOP;const tops=[];if(boat&&root)try{furl?.set(1);boat.updateMatrixWorld(true);const inv=new T.Matrix4().copy(boat.matrixWorld).invert(),m=new T.Matrix4(),by=[];root.traverseVisible(o=>{if(!o.isMesh||o.isInstancedMesh)return;const p=o.geometry.attributes.position,I=o.geometry.index,n=I?I.count:p.count;m.copy(inv).multiply(o.matrixWorld);for(let i=0;i<n;i++){v.fromBufferAttribute(p,I?I.getX(i):i).applyMatrix4(m);const c=Math.floor(v.x*k/HL*3.5);if(v.y<9&&!(by[c+20]?.[1]>=v.y))by[c+20]=[v.x*k,v.y];}});furl?.set(0);by.forEach(q=>{if(q[1]>1.25)tops.push(q);});if(tops.length)MAST=Math.max(...tops.map(q=>q[1]));}catch(e){}
 // the closing view keeps 44° off her stem line unless a roof would stand in the near part of the picture; then the angle with the emptiest foreground is taken
 let yaw1=yawAt(44*Math.PI/180),turnOn=.10;if(open){let best=1e9;const side0=.40*innerWidth/Math.max(1,innerHeight);const up=tall(),W=up?[[44,.1],[44,-.1],[34,.1],[34,-.1],[24,.1],[24,-.1],[14,.1],[14,-.1],[4,.1],[4,-.1],[54,-.1],[54,.1],[64,-.1],[74,-.1]]:[[44,.1],[44,-.1],[54,-.1],[34,.1],[36,-.1],[64,-.1],[24,.1],[26,-.1],[14,.1]];for(const [g,go] of W){let n=0;if(up){/* a tall screen sees a narrow strip: the houses must stand in it, behind the ship */let seen=0;const H=town.houses||[];for(const q of [0,go]){const y=yawAt(g*Math.PI/180)+q,f=(HL*1.62+1.45+WAY*.85)*1.62,cx=X+J[0]*HB*.9+Math.sin(y)*f,cz=Z+J[1]*HB*.9+Math.cos(y)*f;for(const [hx,hz] of H){const u=-(hx-cx)*Math.sin(y)-(hz-cz)*Math.cos(y),l=(hx-cx)*Math.cos(y)-(hz-cz)*Math.sin(y);if(u>f*.9&&u<f+20&&Math.abs(l)<u*side0*.85)seen++;}}n-=Math.min(16,seen)*1.5;}for(const q of [0,go])for(const more of [1.1,MAST*k>2.4?1.6:1.3]){const y=yawAt(g*Math.PI/180)+q,f=(HL*1.62+1.45+WAY*.85)*(tall()?1.62:1)*more,x=X+J[0]*HB*.9+Math.sin(y)*f,z=Z+J[1]*HB*.9+Math.cos(y)*f;if(open.high(x,z)<.5)n+=8;for(const u of [.15,.25,.35,.45,.55])for(let l=-1;l<=1.01;l+=.2){const e=l*u*side0;if(open.high(x-(Math.sin(y)*u+Math.cos(y)*e)*f,z-(Math.cos(y)*u-Math.sin(y)*e)*f)<.12)n++;}}if(n<best-1){best=n;yaw1=yawAt(g*Math.PI/180);turnOn=go;}if(!n&&!up)break;}}
 function look(camera,level){const q=SAIL?ease((t/SAIL-.24)/.72):1,p=cur.at,wide=tall()?1.62:1,slow=ease((t-SAIL)/Math.max(1,DRIFT+ROPE+REST)),yaw=turn(yaw0,yaw1,q)+slow*turnOn;
  const far=mix(8.3*wide,(HL*1.62+1.45+WAY*.85-slow*.45)*wide,q),up=mix(4.3*wide,(HL*.52+1.0+WAY*.45-slow*.12)*wide,q),cx=mix(p[0],X+J[0]*HB*.9,q),cz=mix(p[1],Z+J[1]*HB*.9,q);
  aim.set(mix(p[0],town.x,.42),1.6,mix(p[1],town.z,.42));v.set(X+J[0]*WAY*.85+D[0]*HL*.10,Math.max(.55+TOP*k*.30,.1+MAST*k*.50),Z+J[1]*WAY*.85+D[1]*HL*.10);aim.lerp(v,q);
  camera.position.set(cx+Math.sin(yaw)*far,up,cz+Math.cos(yaw)*far);camera.lookAt(aim);
  // the whole hull stays in the picture on any screen shape: step back along the line of sight until stem, stern, rails and mastheads fit
  const ox=camera.position.x-cx,oy=camera.position.y,oz=camera.position.z-cz,sx=Math.sin(cur.h),sz=-Math.cos(cur.h),mid=(hull?.mid||0)*k;let s=1;
  for(let n=0;n<5;n++){camera.updateMatrixWorld(true);let over=1;for(let i=0,n=8+tops.length;i<n;i++){const q=tops[i-8],e=q?q[0]:mid+(i&1?1.05:-1.05)*HL,w=q?0:i&2?HB:-HB;w3.set(p[0]+sx*e-sz*w,q?.1+q[1]*k:i&4?.1+1.25*k:.1,p[1]+sz*e+sx*w).project(camera);over=Math.max(over,Math.abs(w3.x)/.93,q?w3.y/.95:-w3.y/.86);}
   if(over<1.004)break;s*=1+(over-1)*.8;camera.position.set(cx+ox*s,oy*(1+(s-1)*.8),cz+oz*s);camera.lookAt(aim);}}

 setScale(k);
 const api={at,alive:()=>!stop&&alive(),row:0,
  pose(now,dt){t+=clock?clamp((now-clock)/1000,0,.35):dt;clock=now;const p=place();if(last){const s=Math.hypot(p.x-last.x,p.z-last.z)/Math.max(.001,dt);cur.wake+=(clamp(s/2.6)-cur.wake)*Math.min(1,dt*4);}last=p;cur.at[0]=p.x;cur.at[1]=p.z;cur.h=p.h;cur.row=t<SAIL*.46?1:0;cur.stow=SAIL?ease((t-SAIL*.54)/(SAIL*.16)):1;furl?.set(SAIL?(t/SAIL-.26)/.38:1);
   if(!touched&&t>=SAIL+DRIFT*.86){touched=true;bump=anchor?0:1;if(!still)ui.sound('sea_creak',.7);ui.say(anchor?'drop':'touch');shade?.(true);}
   bump*=Math.exp(-dt*2.2);const at0=SAIL+DRIFT;ropes.forEach((r,i)=>pull(r,ROPE?(t-at0-i*.28)/(ROPE*.55):3,0));if(t>at0+ROPE)ui.say(anchor?'anchored':'moored');
   rings.forEach((m,i)=>{const q=(t-(SAIL+DRIFT*.70)-i*.45)/2.4;m.material.opacity=q>0&&q<1?.30*(1-q)*(1-q)*Math.min(1,q*8):0;m.visible=m.material.opacity>.004;m.position.set(X+J[0]*HB*.9,.16,Z+J[1]*HB*.9);m.scale.setScalar(.35+q*2.6);});
   if(t>=TOTAL)ui.curtain();if(t>=TOTAL+.45&&!stop){stop=true;queueMicrotask(()=>done(true));}
   return {...cur,ship:(boat,level)=>{const calm=1-.62*ease(cur.wake<.5?1-cur.wake:0);boat.scale.setScalar(k);boat.position.y=.10+level*calm+.02;boat.rotation.x=boat.rotation.x*calm+Math.sin(t*7)*bump*.045;boat.rotation.z*=calm;},look};},
  resume(){clock=0;last=null;}, // the wait behind the curtain is not part of the scene
  stopped(){if(!stop){stop=true;done(false);}},
  dispose(){furl?.dispose();shade?.(false);world.remove(group);group.traverse(o=>{if(!o.isMesh)return;o.geometry.dispose();if(o.isInstancedMesh)o.dispose();if(!o.material.userData.shared)o.material.dispose();});},
  status:()=>({t:+t.toFixed(2),total:TOTAL,kind:b.kind,scale:k,lane,touched,sails:furl?.moved||0,standoff:+(WAY-HB).toFixed(2)})};
 return api;}
