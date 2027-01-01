// Harbour gear, regional rock tones and mangroves, r1 (2026-12-31). 짱쌤 from DAOL ACADEMY
// Visual only. Everything stands on rendered dry ground that the sailing tests say no ship can reach; nothing is read by navigation, saves or trade.
import {COAST_REGIONS} from '../jv_coast_regions.js?v=int2c';

const GEAR={ // boat on the beach, cargo, extra
 hansa:['skiff','barrel','crane'],britain:['skiff','barrel','net'],norse:['skiff','barrel','fish'],france:['skiff','barrel','net'],iberia:['skiff','barrel','net'],italy:['skiff','jar','crane'],aegean:['skiff','jar','net'],maghreb:['skiff','jar','net'],
 gulf:['skiff','jar','net'],redsea:['skiff','jar','net'],swahili:['dugout','bale','fish'],malabar:['dugout','bale','net'],gujarat:['skiff','bale','net'],tamil:['raft','bale','net'],bengal:['dugout','bale','fish'],siam:['dugout','jar','fish'],malay:['outrigger','bale','fish'],
 ryukyu:['dugout','jar','fish'],guinea:['dugout','basket','fish'],khoi:[null,'basket',null],taino:['dugout','basket','fish'],latte:['outrigger','basket','fish'],tupi:['dugout','basket','fish'],lenape:['dugout','basket','fish'],andes:['reedboat','basket','net'],hawaii:['outrigger','basket','fish'],
 fuego:['bark','basket',null],cedar:['dugout','basket','fish'],arctic:['skinboat','basket','fish'],australia:['bark','basket',null],jurchen:['dugout','basket','fish']};
export function propShapes(T){const g=new T.BufferGeometry(),p=[],uv=[],idx=[],N=10,M=6;
 // open hull along z, unit sized: pointed ends, rising sheer
 for(let j=0;j<=N;j++)for(let i=0;i<=M;i++){const b=j/N*2-1,a=i/M*2-1,w=Math.sqrt(Math.max(0,1-b*b*b*b))*.5,sheer=.5+.32*b*b*b*b;p.push(a*w,-.5+(sheer+.5)*a*a*(.35+.65*Math.abs(a))+.30*b*b*b*b*(1-a*a),b*.5);uv.push(i/M,j/N);}
 for(let j=0;j<N;j++)for(let i=0;i<M;i++){const k=j*(M+1)+i;idx.push(k,k+M+1,k+1,k+1,k+M+1,k+M+2);}
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 return {homeHull:g,homeCask:new T.CylinderGeometry(.42,.42,1,9),homeJar:new T.LatheGeometry([[0,0],[.20,.02],[.46,.42],[.44,.66],[.20,.86],[.24,1]].map(q=>new T.Vector2(...q)),9)};}
export const propTextures=t=>({homeHull:t?.harbor_wood||t?.ground_stone,homeCask:t?.harbor_wood||t?.ground_stone});

// ground(x,z)->height|null, clear(x,z,r)->bool, put(type,x,y,z,sx,sy,sz,tint,angle,tilt), rnd(k)->0..1. Returns how many groups were placed.
export function raiseGear(family,{x:qx,z:qz,angle:qa,broad=false,ground,clear,claim,put,rnd,low=false}){const kinds=GEAR[family];if(!kinds)return 0;let done=0;
 const wood=0xb08a5c,dark=0x5b4531;
 const spot=(k,r,flat)=>{for(let t=0;t<(low?10:18);t++){const side=(t+k)%2?1:-1,a=qa+Math.PI+side*(.35+.12*t),d=.9+.26*t+.5*rnd(k*7+t),x=qx+Math.sin(a)*d,z=qz+Math.cos(a)*d;let lo=9,hi=-9,ok=clear(x,z,r);for(let q=0;ok&&q<9;q++){const e=q?r*.9:0,h=ground(x+Math.sin(q*Math.PI/4)*e,z+Math.cos(q*Math.PI/4)*e);if(h==null)ok=false;else{lo=Math.min(lo,h);hi=Math.max(hi,h);}}if(ok&&hi-lo<flat){claim(x,z,r);return {x,z,y:lo,top:hi,a:qa+(rnd(k+31)-.5)*1.1};}}return null;};
 const at=(s,a,b)=>[s.x+a*Math.cos(s.a)+b*Math.sin(s.a),s.z-a*Math.sin(s.a)+b*Math.cos(s.a)],H=(x,z,s)=>ground(x,z)??s.y;
 const boat=kind=>{const L={skiff:1.25,dugout:1.55,outrigger:1.45,raft:1.2,reedboat:1.0,bark:.95,skinboat:1.35}[kind],s=spot(1,L*.42,.34);if(!s)return;if(broad)s.a+=1.35;/* in a finished harbour it lies along the beach, side to the ship coming in */done++;const y=s.top+.10;
  if(kind==='reedboat'){for(let k=0;k<4;k++){const [u,v]=at(s,(k-1.5)*.26,0);put('homeHull',u,H(u,v,s)+.44,v,.20,.18,.98,0xd2b878,s.a,-1.32);put('pole',u,H(u,v,s)+.24,v,.012,.02,.012,dark,s.a);}for(const e of [-.62,.62]){const [u,v]=at(s,e,-.10);put('pole',u,H(u,v,s)+.28,v,.03,.56,.03,dark,0);}const [u,v]=at(s,0,-.12);put('pole',u,s.y+.52,v,.025,1.3,.025,dark,s.a+Math.PI/2,Math.PI/2);return;}
  if(kind==='raft'){for(let k=-2;k<=2;k++){const [u,v]=at(s,k*.11,0);put('homeCask',u,y-.02,v,.13,L-Math.abs(k)*.12,.13,0xa98a60,s.a,Math.PI/2);}return;}
  const W={skiff:.46,dugout:.30,outrigger:.25,bark:.32,skinboat:.46}[kind],t={skiff:0xa67c50,dugout:0x8b6440,outrigger:0x9a7046,bark:0x8f7a5a,skinboat:0xcdbb98}[kind];
  put('homeHull',s.x,y,s.z,W,.30,L,broad?0xe2b988:t,s.a,0);for(const e of kind==='skiff'?[-.28,.05,.34]:[-.25,.25]){const [u,v]=at(s,0,e*L);put('block',u,y+.03,v,W*.80,.03,.07,wood,s.a);}
  if(kind==='outrigger'){const [u,v]=at(s,.40,0);put('homeCask',u,y-.08,v,.08,L*.72,.08,0xb08d5e,s.a,Math.PI/2);for(const e of [-.24,.24]){const [m,n]=at(s,.20,e*L);put('block',m,y+.09,n,.44,.03,.03,wood,s.a);}}
  if(kind==='skiff'){const [u,v]=at(s,.10,0);put('pole',u,y+.10,v,.022,L*.78,.022,0xcaa874,s.a+.12,Math.PI/2);}};
 const cargo=kind=>{const s=spot(5,.34,.26);if(!s)return;done++;const n=low?4:6;for(let k=0;k<n;k++){const a=(k%3-1)*.24+(rnd(k+50)-.5)*.05,b=k<3?0:.23,[u,v]=at(s,a,b),y=H(u,v,s);
   if(kind==='barrel'){if(k===5)put('homeCask',u,y+.10,v,.22,.26,.22,0xa87a4a,s.a+1.2,Math.PI/2);else{put('homeCask',u,y+.14,v,.23,.29,.23,k%2?0x9c7146:0xb08352,s.a);put('homeCask',u,y+.21,v,.245,.02,.245,0x4a4038,s.a);}}
   else if(kind==='jar')put('homeJar',u,y,v,.24,.30+.08*rnd(k+60),.24,[0xb9724a,0xc48a5e,0xa8623f][k%3],k);
   else if(kind==='bale'){put('homeCask',u,y+.10,v,.23,.27,.23,[0xd6c6a0,0xc9b48a,0xe0d3b2][k%3],s.a+k*.5,k%2?Math.PI/2:0);}
   else put('homeJar',u,y,v,.25,.21,.25,[0xb79a62,0x9c8252,0xc8ac74][k%3],k);}};
 const extra=kind=>{if(kind==='crane'){const s=spot(9,.52,.30);if(!s)return;done++;const y=s.top;put('boardWall',s.x,y+.52,s.z,.62,1.04,.70,0x7a5b40,s.a);put('homeStraw',s.x,y+1.24,s.z,.80,.44,.86,0x6a4a38,s.a);const [u,v]=at(s,0,.62);put('block',u,y+1.20,v,.09,.09,1.10,dark,s.a,-.42);const [m,n]=at(s,0,1.08);put('pole',m,y+1.02,n,.012,.74,.012,0xd8cba8,0);put('homeCask',m,y+.62,n,.18,.22,.18,0xa87a4a,0);return;}
  const s=spot(9,.55,.34);if(!s)return;done++;const fish=kind==='fish';for(const a of [-.50,0,.50])for(const b of fish?[-.18,.18]:[0]){const [u,v]=at(s,a,b);put('pole',u,H(u,v,s)+.30,v,.026,.64,.026,dark,0);}
  for(const b of fish?[-.18,.18]:[0]){const [u,v]=at(s,0,b);put('pole',u,s.top+.58,v,.022,1.16,.022,0x7a5f42,s.a+Math.PI/2,Math.PI/2);if(fish)for(let k=0;k<(low?5:8);k++){const [m,n]=at(s,-.44+k*.88/(low?4:7),b);put('block',m,s.top+.47,n,.035,.17,.05,k%2?0xd9cdb0:0xc3b28c,s.a);}}
  if(!fish)for(let k=0;k<(low?4:7);k++){const [m,n]=at(s,-.45+k*.90/(low?3:6),.02);put('block',m,s.top+.40,n,.018,.36,.02,0xa99c7c,s.a);if(k%2)put('block',m+.06,s.top+.44,n,.16,.02,.02,0xa99c7c,s.a,0);}};
 if(kinds[0])boat(kinds[0]);cargo(kinds[1]);if(kinds[2])extra(kinds[2]);return done;}

// Loose rocks and ledges take the tone of their coast: chalk, basalt, red sandstone, coral stone. East Asia is left as it was.
const tones=new Map();
export function rockTone(lo,la){const r=COAST_REGIONS.find(r=>r.tier===2&&r.rock&&r.boxes.some(b=>lo>=b[0]&&lo<=b[1]&&la>=b[2]&&la<=b[3]));if(!r)return null;let t=tones.get(r.id);if(!t){const [h,s,l]=r.rock,S=Math.min(.20,s*.62),f=n=>{const k=(n+h*12)%12;return .5-S*.5*Math.max(-1,Math.min(k-3,9-k,1));},c=[f(0),f(8),f(4)],m=Math.max(...c),g=Math.max(.92,Math.min(1.14,.80+.72*l));t=c.map(v=>v/m*g);tones.set(r.id,t);}return t;}
// Bare-earth colour of the paths of a harbour, taken from the soil and sand already painted around it.
export function roadTone(T,lo,la,fallback){const r=COAST_REGIONS.find(r=>r.earth&&r.sand&&r.boxes.some(b=>lo>=b[0]&&lo<=b[1]&&la>=b[2]&&la<=b[3])),c=new T.Color(fallback);if(!r)return c;const e=new T.Color().setHSL(r.earth[0],Math.min(.34,r.earth[1]),Math.max(.44,Math.min(.62,r.earth[2]+.10))),s=new T.Color().setHSL(r.sand[0],Math.min(.34,r.sand[1]),Math.max(.50,Math.min(.68,r.sand[2])));return e.lerp(s,.45);}
export function toneHex(hex,t){if(!t)return hex;const f=(s,k)=>Math.min(255,Math.round((hex>>s&255)*t[k]));return f(16,0)<<16|f(8,1)<<8|f(0,2);}

// Low mangrove clump: arching roots under a round leafy crown, for muddy tropical shores.
export function raiseMangrove(put,x,y,z,s,k,painted=false){if(painted){for(let q=0;q<2;q++)put('mangroveCard',x,y+s*.60,z,s*1.42,s*1.28,s,0xf2f4e6,k*6.28+q*Math.PI/2,0);return;}
 for(let q=0;q<5;q++){const a=k*6.28+q*1.257;put('pole',x+Math.sin(a)*s*.20,y+s*.17,z+Math.cos(a)*s*.20,s*.030,s*.46,s*.030,0x7a6248,a,-.55);}put('pole',x,y+s*.42,z,s*.045,s*.40,s*.045,0x6d5840,0);
 for(let q=0;q<3;q++)put('broadCard',x,y+s*(.72+.05*q),z,s*1.10,s*.72,s,0xc8d8a4,k*6.28+q*Math.PI/3,q===1?.55:.12);}
