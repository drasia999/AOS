// Regional port houses, r1 (2026-12-31). 짱쌤 from DAOL ACADEMY
// Visual only: lots, footprints, roads, quays, routes, collision and saves are decided elsewhere and are not touched here.
// Korea, Japan and Ming keep the shared coast kit. Every other coast used to share three plain boxes; this file gives each
// coast its own silhouette from the same instanced pieces and the textures that are already loaded. No new image or model file.
// Sources and doubtful points are listed in the candidate's 00_먼저읽기.md.

// Which building tradition a harbour belongs to. null = keep the existing look.
export function homeFamily(p){const r=+p.region,lo=+p.lon,la=+p.lat;
 switch(r){
  case 4:return lo>123&&la<30?'ryukyu':null;
  case 7:case 8:case 9:return lo<102&&la>12?'siam':'malay';
  case 10:return lo>94?'siam':lo>88?'bengal':'tamil';
  case 11:return lo>70?(la>18?'gujarat':'malabar'):lo<50?'redsea':'gulf';
  case 12:return 'swahili';
  case 13:return la<-15?'khoi':'guinea';
  case 14:return la>50?(lo<2?'britain':'hansa'):la>42?'france':'iberia';
  case 15:return la<37&&lo<12||la<33?'maghreb':lo>20?'aegean':'italy';
  case 16:return 'taino';case 18:case 32:case 33:return 'arctic';case 19:return 'latte';
  case 20:case 29:case 30:case 35:return 'australia';
  case 21:return 'redsea';
  case 22:return lo<2?'britain':lo<8?'norse':'hansa';
  case 23:return 'tupi';case 24:return 'lenape';case 25:return 'andes';case 26:return 'hawaii';
  case 28:return 'fuego';case 31:return 'cedar';case 34:return 'jurchen';
 }return null;}
// Two Japanese stretches (north end, east coast) fell through to the tropical stilt house.
export const isJapanCoast=p=>+p.region===17||+p.region===27;

// Extra low-poly pieces, unit sized. thatch: true uses the thatch finish that is already in the landscape file.
export const HOME_THATCH=['homeCone','homeDome','homeBarrel','homeStraw','homeSaddle','homeBangla','homeHip'];
export function homeShapes(T){
 const surface=(cols,rows,f)=>{const g=new T.BufferGeometry(),p=[],uv=[],idx=[];for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const a=i/cols,b=j/rows;p.push(...f(a,b));uv.push(a,b);}for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const k=j*(cols+1)+i;idx.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2);}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;};
 // gable whose ridge runs along z; ridge(b)/eave(b) bend it, out(b) lets the ridge ends lean forward
 const bent=(ridge,eave,out)=>{const N=6,p=[],uv=[],at=(b,side)=>{const z=b-.5,q=Math.abs(z)*2;return side===0?[0,ridge(q),z*(1+out)]:[side*.5,eave(q),z];},tri=(a,b,c,ua,ub,uc)=>{p.push(...a,...b,...c);uv.push(...ua,...ub,...uc);};
  for(let i=0;i<N;i++){const b=i/N,c=(i+1)/N;for(const side of [-1,1]){const A=at(b,0),B=at(c,0),C=at(b,side),D=at(c,side),a=[.5,b],d=[.5,c],e=[side<0?0:1,b],f=[side<0?0:1,c];if(side>0){tri(A,B,D,a,d,f);tri(A,D,C,a,f,e);}else{tri(A,D,B,a,f,d);tri(A,C,D,a,e,f);}}}
  {const A=at(0,0),B=at(0,-1),C=at(0,1);tri(A,C,B,[.5,1],[1,0],[0,0]);const D=at(1,0),E=at(1,-1),F=at(1,1);tri(D,E,F,[.5,1],[0,0],[1,0]);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;};
 const shapes={
  homeCone:new T.ConeGeometry(.5,1,12,1,true),
  homeRound:new T.CylinderGeometry(.5,.5,1,12,1,true),
  homeDome:new T.SphereGeometry(.5,10,5,0,Math.PI*2,0,Math.PI/2),
  homeBarrel:surface(8,4,(a,b)=>{const t=Math.PI*(1-a),end=b===0||b===1,k=end?0:1;return [Math.cos(t)*.5*k,end?-.5:Math.sin(t)-.5,b<.5?-.5:b>.5?.5:0];}),/* closed at both ends */
  homeStraw:bent(()=>.5,()=>-.5,0),
  homeSaddle:bent(q=>.28+.34*q*q,q=>-.5+.06*q*q,.18),
  homeBangla:bent(q=>.5-.26*q*q,q=>-.36-.16*q*q,0),
  homeHip:surface(6,6,(a,b)=>{const x=Math.abs(a-.5)*2,z=Math.abs(b-.5)*2;return [a-.5,.5-Math.max(x,Math.max(0,(z-.42)/.58)),b-.5];}),
  homeBell:new T.LatheGeometry([[.5,0],[.5,.06],[.40,.09],[.37,.30],[.30,.42],[.12,.50],[.13,.56],[.05,.72],[0,1]].map(q=>new T.Vector2(...q)),10),
  homeStone:new T.BoxGeometry(1,1,1),homeLime:new T.BoxGeometry(1,1,1),homeBrick:new T.BoxGeometry(1,1,1),homeTile:bent(()=>.5,()=>-.5,0),homePyramid:new T.CylinderGeometry(0,.707,1,4,1,false,Math.PI*.25)
 };for(const k of ROOFS)shapes[k]=roofUV(T,shapes[k]);for(const v of VARIANTS)shapes[v]=shapes[v.split('_')[0]];return shapes;}
export const homeTextures=t=>({homeCone:t?.harbor_wood||t?.ground_stone,homeDome:t?.harbor_wood||t?.ground_stone,homeBarrel:t?.harbor_wood||t?.ground_stone,homeStraw:t?.harbor_wood||t?.ground_stone,homeSaddle:t?.harbor_wood||t?.ground_stone,homeBangla:t?.harbor_wood||t?.ground_stone,homeHip:t?.harbor_wood||t?.ground_stone,homeStone:t?.ground_stone,homeLime:t?.harbor_plaster||t?.ground_stone,homeBrick:t?.harbor_plaster||t?.ground_stone,homeRound:t?.harbor_plaster||t?.ground_stone});

// ---- painted finishes (six harbour paintings by Sion, 2026-12-31 v4). A type may carry a suffix: homeDome_bark is homeDome with the bark painting.
const PAINT={ // linear mean colour of each painting: dividing by it keeps the regional tint and takes only the pattern
 thatch:['harbor_thatch',[.729,.410,.146],1.0,.92],brick:['harbor_brick',[.844,.322,.154],1.0,.92],tile:['harbor_tiles_europe',[.870,.314,.135],2.0,.95],
 coral:['harbor_coralstone',[.610,.491,.349],1.0,.84],mud:['harbor_mudbrick',[.673,.396,.154],1.0,.80],bark:['harbor_bark',[.659,.346,.159],1.0,.95],stone:['harbor_ashlar',[.459,.459,.459],0.72,.90,2.4],quay:['harbor_ashlar',[.459,.459,.459],.50,.98,2.4],wharf:['harbor_wood',[.201,.100,.054],1.0,.95]};/* fifth value: light and dark only, no hue; its size is the contrast of the joints */
const ROOFS=['homeBarrel','homeStraw','homeSaddle','homeBangla','homeHip','homeTile'],ROUNDS=['homeCone','homeDome','homeRound','homePyramid'];
const BASE={homeCone:'thatch',homeDome:'thatch',homeBarrel:'thatch',homeStraw:'thatch',homeSaddle:'thatch',homeBangla:'thatch',homeHip:'thatch',homeTile:'tile',homeBrick:'brick',homeStone:'stone',homePyramid:'thatch',pier:'quay'};
const VARIANTS=['homeHip_tile','homeHip_wood','homeStraw_mud','homeStraw_bark','homeDome_mud','homeBarrel_mud','homeDome_bark','homeBarrel_bark','homeCone_bark','homeLime_mud','homeLime_coral','homeRound_mud','homeRound_coral','homeRound_brick'];
const MUD={homeLime:'homeLime_mud',homeRound:'homeRound_mud'},CORAL={homeLime:'homeLime_coral',homeRound:'homeRound_coral'},TILE={homeHip:'homeHip_tile'},BARK={homeDome:'homeDome_bark',homeBarrel:'homeBarrel_bark',homeCone:'homeCone_bark',homeStraw:'homeStraw_bark'},BRICK={homeRound:'homeRound_brick'};
const FAMILY_SKIN={italy:TILE,iberia:TILE,aegean:{...TILE,...BRICK},bengal:BRICK,maghreb:MUD,gulf:MUD,guinea:MUD,andes:MUD,jurchen:MUD,redsea:CORAL,swahili:MUD,lenape:BARK,fuego:BARK,australia:BARK,norse:{homeStraw:'homeStraw_mud'},arctic:{homeDome:'homeDome_mud',homeBarrel:'homeBarrel_mud'}};
const FAMILY_PAINT={hansa:'brick,tile,stone',britain:'thatch,tile,stone',norse:'mud,stone',france:'tile,stone',iberia:'tile,stone',italy:'tile,stone',aegean:'brick,tile,stone',maghreb:'mud,stone',gulf:'mud,thatch,stone',redsea:'coral,stone',swahili:'coral,mud,thatch,stone',malabar:'tile,thatch,stone',gujarat:'brick,tile,stone',tamil:'tile,thatch,stone',bengal:'brick,thatch',siam:'thatch',malay:'thatch',guinea:'mud,thatch',khoi:'thatch,mud',taino:'thatch,mud',latte:'thatch',tupi:'thatch,mud',lenape:'bark,mud',andes:'mud',hawaii:'thatch',fuego:'bark,mud',cedar:'',arctic:'mud',australia:'bark,mud',jurchen:'mud,thatch',ryukyu:'thatch'};
export const paintFiles=family=>(FAMILY_PAINT[family]||'').split(',').filter(Boolean).map(k=>PAINT[k][0]);
// The shape a suffixed type borrows; homeTile without its painting falls back to the older grooved gable.
export const homeBase=type=>type==='homeTile'?'gable':type.startsWith('home')?type.split('_')[0]:type;
// Returns null until the painting has arrived, so the earlier finish stays in use.
export function homePaint(type,textures){if(!type.startsWith('home')&&type!=='pier_quay'&&type!=='pier_wharf')return null;const [base,suffix]=type.split('_'),p=PAINT[suffix||BASE[base]],map=p&&textures?.[p[0]];if(!map)return null;const cls=ROOFS.includes(base)?'roof':ROUNDS.includes(base)?'round':'box',K=p[2].toFixed(2);
 // Repeat by real size, so a brick or a reed course is the same size on a tower and on a hut.
 const uv={box:`${type==='pier_quay'?'hs.y*=2.6;/* the quay is drawn taller to follow the swell */':''}vec3 an=abs(normal);vMapUv=(an.y>.5?uv*hs.xz:an.x>.5?uv*hs.zy:uv*hs.xy)*${K};`,roof:`float ax=step(5.,uv.x);vMapUv=vec2((uv.x-10.*ax)*mix(hs.x,hs.z,ax),uv.y*length(vec2(hs.y,.5*mix(hs.z,hs.x,ax))))*${K};`,round:`vMapUv=vec2(uv.x*max(2.,floor(3.1416*hs.x*${K}+.5)),uv.y*max(hs.y,.5*hs.x)*${K});`}[cls];
 return {map,key:'home-paint-3-'+cls+'-'+(suffix||BASE[base]),compile(sh){sh.vertexShader=sh.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
#if defined(USE_MAP) && defined(USE_INSTANCING)
{vec3 hs=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));${uv}}
#endif`);sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
diffuseColor.rgb*=${p[4]?`clamp(pow(dot(texture2D(map,vMapUv).rgb,vec3(.3,.5,.2))/${(p[1][0]*.3+p[1][1]*.5+p[1][2]*.2).toFixed(3)},${p[4].toFixed(2)}),.22,1.45)`:`clamp(texture2D(map,vMapUv).rgb/vec3(${p[1].map(x=>x.toFixed(3)).join()}),.22,1.75)`}*${p[3].toFixed(2)};
#endif`);}};}
// Roof uv: u runs along the eaves (+10 marks slopes whose eaves run along z), v from eave to ridge.
function roofUV(T,g0){const g=g0.index?g0.toNonIndexed():g0,p=g.attributes.position,uv=g.attributes.uv,a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);const n=b.clone().sub(a).cross(c.clone().sub(a)),z=Math.abs(n.x)>=Math.abs(n.z);[a,b,c].forEach((q,k)=>uv.setXY(i+k,z?q.z+10.6:q.x+.6,q.y+.5));}return g;}

const pick=(a,v)=>a[Math.min(a.length-1,Math.floor(v*a.length))];
// c: part(type,dx,y,dz,sx,sy,sz,tint,rot) in world units around the lot, s size, floor/base ground heights, role, n order, u/v/w fixed random numbers
export function raiseHome(family,c){const mound={taino:1.6,tupi:1.9,lenape:1.9,guinea:1.75,khoi:1.8,australia:1.9,fuego:1.7,arctic:1.6}[family];if(mound)c={...c,base:c.base-Math.min(.38,(c.base-c.floor)*.5)};else if(family==='hawaii')c={...c,base:c.base-Math.min(.52,(c.base-c.floor)*.5)};/* cut into the slope */const {s,floor,base,role,n,u,v,w}=c,skin={gable:'homeTile',...FAMILY_SKIN[family]},part=(t,...a)=>c.part(skin[t]||t,...a),store=role==='warehouse',civic=role==='civic',Q=Math.PI/2;
 // P works in lot units above the ground line: P(type,x,y,z,width,height,depth,tint,turn); y is the CENTRE of the piece
 const P=(t,x,y,z,a,h,d,tint,rot=0)=>part(t,x*s,base+y*s,z*s,a*s,h*s,d*s,tint,rot);
 const foot=(a,d,tint)=>part('homeStone',0,(floor+base)/2-.025,0,a*s,Math.max(.13,base-floor+.10),d*s,tint);
 const legs=(a,d,lift,tint,t=.075)=>{for(const x of [-1,0,1])for(const z of [-1,1])part('pole',x*a*s,(floor+base+lift*s)/2-.03,z*d*s,t*s,base-floor+lift*s+.10,t*s,tint);};
 const door=(x,y,z,a,h,tint=0x3c2c22)=>P('block',x,y+h/2,z,a,h,.05,tint);
 const eyes=(xs,ys,z,a,h,tint=0x3a3530)=>{for(const y of ys)for(const x of xs)P('block',x,y,z,a,h,.05,tint);};
 const H={
  // brick houses, gable end to the street, stepped edge
  hansa(){const brick=pick([0xa9583f,0xb8694a,0x96503d,0xc9b18a],u),W=civic?.95:store?1.02:.92,h=civic?1.35:store?1.40:1.02+.30*v,D=civic?1.45:1.30,rise=W*.95;foot(W+.12,D+.10,0x8f8577);
   P('homeBrick',0,h/2,0,W,h,D,brick);P('gable',0,h+rise/2,0,W+.03,rise,D+.02,0x8b4a3a);
   for(const z of [-1,1])for(let k=0;k<4;k++)P('homeBrick',0,h+rise*(k+.5)*.25+.05,z*D/2,W*(1-k*.25)+.05,rise*.25+.10,.10,brick);
   door(0,0,D/2+.03,store?.30:.22,store?.50:.40);const rows=store?[.68,.98,1.28,1.62]:[h*.70,h+.16];eyes([-.27,0,.27],rows.filter(y=>y<h),D/2+.03,store?.12:.15,store?.13:.22);eyes([0],[h+rise*.36],D/2+.055,.15,.17);
   if(civic){P('homeBrick',0,1.45,-D/2-.02,.62,2.9,.55,brick);P('roof',0,3.45,-D/2-.02,.66,1.20,.60,0x5f8377);}else if(store)P('block',0,h+rise*.70,D/2+.20,.07,.07,.34,0x5a4330);},
  // timber frame over a low stone sill, upper floor jettied
  britain(){const daub=pick([0xe6dcc4,0xd9c9a8,0xe9e2d2],u),oak=0x4d3b2c,W=store?1.45:1.15+.2*v,D=1.02;foot(W+.12,D+.1,0x8d8779);
   if(civic){P('homeStone',0,.50,.05,.92,1.0,1.42,0xb7b0a0);P('gable',0,1.27,.05,1.02,.56,1.46,0x6d655c);P('homeStone',0,.95,-.62,.62,1.9,.55,0xaaa393);for(const x of [-1,1])for(const z of [-1,1])P('homeStone',x*.25,1.98,-.62+z*.21,.12,.16,.12,0xaaa393);door(0,0,.78,.22,.42);eyes([-.28,.28],[.55],.78,.12,.34);return;}
   P('homeLime',0,.33,0,W,.66,D,daub);P('homeLime',0,.92,.04,W+.10,.52,D+.12,daub);
   for(const y of [.02,.66,1.16])P('block',0,y,D/2+(y>.5?.115:.02),W+.12,.06,.05,oak);for(let k=0;k<5;k++)P('block',(k/4-.5)*(W+.02),.92,D/2+.115,.05,.52,.05,oak);for(let k=0;k<4;k++)P('block',(k/3-.5)*(W-.06),.33,D/2+.02,.05,.64,.05,oak);
   P(v<.45?'homeStraw':'gable',0,1.18+.36,.03,D+.38,.74,W+.26,v<.45?0xa28d62:0x8f5540,Q);P('homeStone',W*.36,1.72,-.18,.17,.62,.20,0x92806c);door(-.10,0,D/2+.04,.20,.44);eyes([-W*.30,W*.30],[.92],D/2+.13,.17,.20);},
  // narrow log and board houses in a row, gable to the quay
  norse(){const board=pick([0x8a4a35,0xb98a4a,0x7c6047,0x94714d],u);
   if(civic){foot(1.15,1.25,0x7c7a72);for(const [a,h,y] of [[1.15,.46,.23],[.78,.42,.80],[.42,.40,1.32]]){P('boardWall',0,y,0,a,h,a*1.05,0x5d4433);}for(const [a,h,y] of [[1.42,.52,.70],[1.0,.50,1.22]])P('plankRoof',0,y,0,a,h,a*1.10,0x4a3a2e);P('roof',0,1.98,0,.56,.95,.56,0x45372c);door(0,0,.63,.22,.40);return;}
   const W=.80+.12*v,D=1.46,h=store?1.05:.90;foot(W+.1,D+.06,0x7c7a72);for(let k=0;k<2;k++){if(k&&!store)break;}
   P('boardWall',0,h/2,0,W,h,D,board);const turf=!store&&w<.42;P(turf?'homeStraw':'plankRoof',0,h+.34,0,W+.24,.68,D+.18,turf?0x6f7f4b:0x5b4b3d);P('boardWall',0,h+.16,D/2+.005,W*.72,.30,.03,board);
   for(const x of [-1,1])P('block',x*W*.49,h/2,D/2+.02,.06,h,.05,0xd8cdb4);door(0,0,D/2+.03,.22,.40);eyes([-.22,.22],[h*.72],D/2+.03,.12,.16);if(store){P('block',0,h+.42,D/2+.19,.06,.06,.36,0x4b3a2c);P('block',0,h*.72,D/2+.03,.20,.30,.05,0x3a2c22);}},
  // pale limestone, low tile roof
  france(){const stone=pick([0xd9ccac,0xcfc09d,0xe2d8bf],u),W=store?1.45:1.12,D=1.05,h=store?.72:1.02+.18*v;foot(W+.1,D+.1,0x9d927d);
   if(civic){P('homeStone',0,.62,.05,.95,1.24,1.40,0xd2c6aa);P('gable',0,1.52,.05,1.02,.56,1.44,0x9a5b45);P('homeStone',0,1.05,-.60,.56,2.1,.52,0xcabd9f);P('roof',0,2.60,-.60,.60,1.0,.56,0x6b6a66);door(0,0,.77,.24,.46);eyes([0],[.92],.77,.26,.26,0x46515a);return;}
   P('homeStone',0,h/2,0,W,h,D,stone);P('gable',0,h+.22,0,D+.30,.46,W+.24,0xa8654a,Q);P('homeStone',W*.34,h+.42,-.12,.17,.46,.18,0xbdaf90);door(0,0,D/2+.03,store?.38:.20,.46);eyes([-W*.30,W*.30],store?[h*.6]:[.34,h*.74],D/2+.03,.15,.24,0x4d5f63);},
  // whitewashed, low hipped tile roof, coloured base band
  iberia(){const lime=pick([0xf4efe2,0xefe5d0,0xf7f3ea],u),W=store?1.55:1.16+.2*v,D=1.08,h=store?.70:.86+.34*w;foot(W+.1,D+.1,0xa79a83);
   if(civic){P('homeLime',0,.60,.05,.98,1.2,1.38,lime);P('gable',0,1.42,.05,1.06,.48,1.42,0xb1644a);P('homeLime',-.38,1.05,-.42,.48,2.1,.48,lime);P('block',-.38,1.86,-.17,.18,.28,.05,0x4a4238);P('homeHip',-.38,2.22,-.42,.60,.28,.60,0xb1644a);door(.05,0,.76,.24,.48);eyes([.05],[.95],.76,.20,.20,0x46515a);return;}
   P('homeLime',0,h/2,0,W,h,D,lime);P('block',0,.07,0,W+.015,.14,D+.015,pick([0xb98f4a,0x7d8f9d,0xa56a4c],w));P('gable',0,h+.17,0,D+.26,.36,W+.20,0xb56b4d,Q);door(-.12,0,D/2+.03,store?.36:.20,.42);eyes([-W*.34,W*.30],h>.95?[.36,.82]:[.46],D/2+.03,.13,.19,0x4a5a50);if(v>.55)P('homeLime',W*.36,h+.36,.10,.15,.36,.15,lime);},
  // tall plastered houses, arcade below; some stone towers
  italy(){const wash=pick([0xd9a878,0xe3c49a,0xcf9572,0xe6d6b8],u),tower=!store&&!civic&&w<.20,W=store?1.40:1.02,D=1.04,h=store?.88:1.18+.42*v;foot(W+.1,D+.1,0x9f9484);
   if(civic){P('homeStone',0,.62,.08,1.02,1.24,1.36,0xd8cbb2);P('gable',0,1.48,.08,1.10,.50,1.40,0xb26a4c);P('homeStone',.62,1.28,-.36,.40,2.56,.40,0xc7a98b);P('block',.62,2.26,-.15,.20,.28,.05,0x4a4238);P('roof',.62,2.80,-.36,.46,.48,.46,0xa9634a);door(0,0,.78,.24,.46);eyes([0],[.98],.78,.26,.26,0x3e4a52);return;}
   if(tower){P('homeStone',-.20,1.35,0,.56,2.7,.56,0xb9a88c);for(const x of [-1,1])for(const z of [-1,1])P('homeStone',-.20+x*.22,2.78,z*.22,.13,.18,.13,0xb9a88c);eyes([-.20],[.95,1.75,2.35],.30,.09,.20);P('homeLime',.42,.42,0,.70,.84,.90,wash);P('gable',.42,.98,0,.84,.30,1.04,0xb26a4c);door(.42,0,.47,.18,.40);return;}
   P('homeLime',0,h/2,0,W,h,D,wash);P('homeHip',0,h+.13,0,D+.28,.28,W+.28,0xb26a4c,Q);for(const x of store?[-.45,-.15,.15,.45]:[-.28,0,.28]){P('block',x,.20,D/2+.03,.19,.40,.05,0x43372c);P('dome',x,.39,D/2+.02,.095,.10,.03,0x43372c);}eyes([-.30,0,.30],[.66,1.02,1.38].filter(y=>y<h-.10),D/2+.03,.12,.21,0x46584d);},
  // stone below, timber floor pushed out above; domed church
  aegean(){const lime=pick([0xe9dfc9,0xd8c3a0,0xe3d3b4],u),W=store?1.35:1.10,D=1.0;foot(W+.1,D+.1,0x9f9582);
   if(civic){P('homeBrick',0,.48,0,1.20,.96,1.20,0xc58f6d);for(const y of [.24,.48,.72])P('homeStone',0,y,0,1.22,.07,1.22,0xe0d2b6);P('homeRound',0,1.16,0,.72,.44,.72,0xc58f6d);P('dome',0,1.36,0,.40,.34,.40,0x8a9093);for(const x of [-1,1])P('dome',x*.42,.95,.38,.18,.16,.18,0x8a9093);door(0,0,.62,.24,.44);eyes([-.38,.38],[.55],.62,.12,.26);return;}
   P('homeStone',0,.30,0,W,.60,D,0xc3b594);const up=!store||v>.5;if(up){P('homeLime',0,.86,.07,W+.06,.52,D+.12,lime);for(const x of [-.5,-.17,.17,.5])P('block',x*W,.86,D/2+.14,.045,.52,.04,0x6b4d35);P('block',0,.60,D/2+.09,W+.08,.06,.12,0x6b4d35);eyes([-W*.33,0,W*.33],[.90],D/2+.145,.13,.24);}
   const h=up?1.12:.60;P('homeHip',0,h+.15,.03,D+.36,.32,W+.32,0xa9614a,Q);door(-.05,0,D/2+.03,store?.34:.20,.42);},
  // cubic flat roofs with parapet; square minaret
  maghreb(){return cube({wall:[0xd9ccb0,0xcdb992,0xddd3bd],trim:0xd9ccb0,minaret:'square',domeRate:.22});},
  // flat mud roofs, wind towers, palm-frond huts among them
  gulf(){if(!store&&!civic&&w<.34){const W=1.25;foot(W,.95,0xb7a07a);P('homeBarrel',0,.42,0,.92,.84,W,0xb39a68,Q);P('block',0,.26,.47,.22,.50,.05,0x5b4630);P('homeStraw',.58,.30,.42,.55,.10,.5,0xa88d5b);return;}
   cube({wall:[0xd9bd90,0xcdae80,0xe0c99f],trim:0xc2a274,minaret:'round',wind:!civic&&v>.38});},
  // pale coral-stone town houses, tall; kept plain because the known carved bay windows are later
  redsea(){return cube({wall:[0xd6c6a6,0xcab58d,0xdccfb4],trim:0xbfa27a,minaret:'round',tall:.42,shutters:true});},
  // coral-stone flat roofs between earth-and-thatch houses
  swahili(){if(civic||store||w<.40){Object.assign(skin,CORAL);return cube({wall:[0xd4c6a8,0xc9b792,0xdacdb2],trim:0xd1c3a4,minaret:'none',vault:civic});}
   const W=1.30+.15*v,D=1.0;foot(W+.06,D+.06,0xa89a7c);P('homeLime',0,.30,0,W,.60,D-.10,pick([0xb58d62,0xc29c70,0xa87f58],u));P('homeHip',0,.88,0,D+.52,.74,W+.42,pick([0x9c8658,0x8b774f,0xa9935f],v),Q);for(const x of [-.5,0,.5])P('pole',x*W,.28,.62,.035,.58,.035,0x6b4f35);door(.12,0,D/2-.02,.20,.42);},
  // steep thatch and tile over deep verandas
  malabar(){const W=store?1.45:1.18,D=1.0;foot(W+.22,D+.32,0x9c6a50);
   if(civic){P('homeLime',0,.34,0,1.0,.68,1.0,0xe6d9be);P('homeHip_tile',0,.92,0,1.62,.56,1.62,0x9a4d38);P('homeLime',0,1.18,0,.56,.36,.56,0xd8c6a2);P('homeHip_tile',0,1.56,0,1.02,.56,1.02,0x9a4d38);P('pole',0,1.95,0,.03,.34,.03,0xd2a84e);door(0,0,.53,.22,.42);return;}
   const tile=store||v<.40;P('homeLime',0,.32,-.04,W,.64,D-.14,pick([0xb97f58,0xd9c7a2,0xa96f4c],u));P(tile?'gable':'homeStraw',0,.98,0,D+.50,.80,W+.36,tile?0xa4583f:0x93804f,Q);for(const x of [-.5,-.17,.17,.5])P('pole',x*W,.30,.60,.035,.60,.035,0x5d432f);door(-.06,0,D/2-.10,.22,.44);},
  // carved timber fronts, brick, stepped upper floor; tower temple
  gujarat(){const wall=pick([0xc99a6c,0xd8b98c,0xbf8a62],u),W=store?1.40:1.06,D=1.05;foot(W+.12,D+.2,0xa58f70);
   if(civic){P('homeStone',0,.14,0,1.35,.28,1.35,0xd6bf98);P('homeStone',0,.56,.22,.86,.60,.74,0xe0cda8);P('roof',0,1.02,.22,.92,.36,.80,0xd6bf98);for(let k=0;k<4;k++)P('homeStone',0,.52+k*.42,-.30,.72-k*.13,.44,.66-k*.12,0xdcc7a0);P('dome',0,2.0,-.30,.16,.14,.16,0xcdb588);P('pole',0,2.24,-.30,.025,.34,.025,0x8a6a3e);door(0,.28,.60,.20,.38);return;}
   const h=store?.72:1.16;P('homeBrick',0,h/2,0,W,h,D,wall);if(!store){P('boardWall',0,.80,D/2+.08,W+.06,.40,.16,0x7a5236);eyes([-.30,-.10,.10,.30],[.82],D/2+.175,.12,.24,0x3b291c);for(const x of [-.46,-.16,.16,.46])P('pole',x*W,.30,D/2+.12,.032,.60,.032,0x5f412b);}P('gable',0,h+.17,0,D+.34,.34,W+.20,0xa3603f,Q);door(0,0,D/2+.03,store?.36:.20,.42);},
  // low houses with inner veranda, palmyra thatch; stepped gate tower
  tamil(){if(civic){foot(1.5,1.4,0xb49c78);P('homeStone',0,.30,-.32,1.25,.60,.70,0xd5bf96);for(let k=0;k<5;k++)P('homeStone',0,.34+k*.40,.34,1.0-k*.15,.42,.62-k*.09,k%2?0xd0a878:0xe0c79c);P('dome',0,2.24,.34,.22,.26,.13,0xc79a62);door(0,0,.67,.24,.46);return;}
   const W=store?1.45:1.20+.18*v,D=1.02;foot(W+.24,D+.30,0xb2805a);P('homeLime',0,.29,-.06,W,.58,D-.16,pick([0xe8dcc2,0xc78f66,0xdcc7a0],u));for(const k of [0,1,2,3,4])P('block',(k/4-.5)*W,.10,D/2-.12,.07,.20,.03,0xa5472f);P(v>.62?'gable':'homeHip',0,.84,0,D+.46,.62,W+.40,v>.62?0xa85c40:0x9d8758,Q);for(const x of [-.5,-.17,.17,.5])P('pole',x*W,.27,.58,.035,.54,.035,0x5b412c);door(.05,0,D/2-.12,.20,.40);},
  // bamboo huts with the bent bengali roof; low brick mosque with small domes
  bengal(){const W=1.22+.2*v,D=.98;foot(W+.24,D+.24,0x9b7c58);
   if(civic){P('homeBrick',0,.36,0,1.45,.72,1.05,0xb0664a);for(const x of [-.46,0,.46])for(const z of [-.24,.24])P('dome',x,.70,z,.21,.18,.21,0xb87558);for(const x of [-1,1])for(const z of [-1,1])P('homeRound',x*.72,.42,z*.52,.17,.86,.17,0xa45c42);for(const x of [-.46,0,.46])door(x,0,.54,.20,.42);return;}
   P('boardWall',0,.30,0,W,.60,D-.12,pick([0xc2a672,0xb0935f,0xa68457],u));P('homeBangla',0,.92,0,D+.44,.82,W+.42,pick([0x8f7b4c,0xa48e5b,0x7f6d45],w),Q);door(0,0,D/2-.03,.20,.42);eyes([-W*.30,W*.30],[.34],D/2-.03,.14,.16);},
  // raised timber halls with steep leaning ridges; bell-shaped shrine
  siam(){if(civic){foot(1.45,1.45,0xc9b99a);for(let k=0;k<3;k++)P('homeLime',0,.10+k*.16,0,1.36-k*.22,.18,1.36-k*.22,0xe9dfc8);P('homeBell',0,.48,0,.86,1.95,.86,0xe2c98a);return;}
   const lift=.44,W=store?1.40:1.12,D=.92;legs(W*.42,D*.40,lift,0x5b4230);P('wharf',0,lift,.08,W+.16,.07,D+.36,0xc9ab7c);P('boardWall',0,lift+.32,-.04,W,.60,D-.08,pick([0x8a5a3a,0x9b6d45,0x7a4c33],u));P(v>.55?'homeSaddle':'homeStraw',0,lift+1.02,0,D+.40,.92,W+.24,pick([0x94744a,0x8b7b50,0x7f6a47],w),Q);door(0,lift+.03,D/2-.03,.20,.40);eyes([-W*.30,W*.30],[lift+.34],D/2-.03,.14,.18);P('wharf',.22,lift*.45,D/2+.36,.26,.05,.56,0xb3946a);},
  // stilt houses, long ridges rising at both ends
  malay(){if(civic){foot(1.5,1.5,0x9e9077);for(const x of [-1,1])for(const z of [-1,1])P('pole',x*.56,.36,z*.56,.06,.72,.06,0x5b4230);P('boardWall',0,.38,0,1.02,.62,1.02,0x9a6b42);for(const [a,y] of [[1.72,.92],[1.12,1.34],[.62,1.74]])P('homePyramid',0,y,0,a,.50,a,0x86714a);door(0,.06,.53,.22,.44);return;}
   const lift=.48,W=store?1.45:1.18+.18*v,D=.88;legs(W*.42,D*.40,lift,0x60482f);P('wharf',0,lift,.10,W+.12,.06,D+.42,0xc8aa78);P('boardWall',0,lift+.29,-.05,W,.54,D-.06,pick([0xb0905c,0x94703f,0xa67f4d],u));P(v>.45?'homeSaddle':w>.5?'homeHip':'homeStraw',0,lift+.90,0,D+.52,.80,W+.32,pick([0x86714a,0x9c8655,0x74623f],w),Q);door(-.15,lift+.03,D/2-.06,.18,.38);eyes([W*.26],[lift+.32],D/2-.06,.20,.16);for(let k=0;k<3;k++)P('wharf',.30,lift*(.80-k*.30),D/2+.30+k*.10,.24,.045,.10,0xb3946a);},
  // rectangular earth-walled compounds and round store huts
  guinea(){const mud=pick([0xb1714a,0xa3623f,0xc08a5e],u),hay=pick([0xa9915c,0x94804f,0xb39a64],w);
   if(civic||w<.45){const W=civic?1.55:1.25,D=civic?1.25:.92;foot(W+.08,D+.08,0x94684a);P('homeLime',0,.30,0,W,.60,D-.06,mud);P('homeStraw',0,.90,0,D+.40,.66,W+.32,hay,Q);door(0,0,D/2-.01,.22,.42);if(civic)for(const x of [-1,1])P('homeLime',x*.55,.66,.48,.30,1.32,.26,mud);return;}
   const spots=store?[[-.42,-.10],[.42,.12]]:[[0,-.12,1.15],[.62,.42,.62]];for(const [x,z,q=.92] of spots){P('homeRound',x,.28*q,z,.78*q,.58*q,.78*q,mud);P('homeCone',x,.56*q+.30*q,z,1.14*q,.66*q,1.14*q,hay);door(x,0,z+.40*q,.18*q,.40*q);}},
  // reed-mat domes that travel with the herds
  khoi(){camp('homeDome',[0xa58c5c,0x927a50,0xb59b68],.62,.86,3);},
  // round caney with a tall cone, some long bohio
  taino(){const hay=pick([0xa08a55,0x8d794a,0xb09a62],u);if(!civic&&w>.72){const W=1.40,D=.92;P('boardWall',0,.27,0,W,.56,D-.08,0x9c7c50);P('homeStraw',0,.88,0,D+.36,.74,W+.30,hay,Q);door(0,0,D/2-.01,.22,.42);return;}const q=civic?1.45:1.12+.14*v;P('homeRound',0,.26,0,q*.86,.54,q*.86,0x9c7c50);P('homeCone',0,.52+q*.42,0,q*1.16,q*.90,q*1.16,hay);P('pole',0,.52+q*.92,0,.03,.22,.03,0x5b4630);door(0,0,q*.43,.22,.42);},
  // steep A-frame on two rows of stone pillars with rounded caps
  latte(){const L=civic?1.9:1.45,lift=.50;for(const x of [-.5,-.17,.17,.5])for(const z of [-1,1]){part('homeStone',x*L*.82*s,(floor+base+lift*s)/2-.06,z*.30*s,.17*s,base-floor+lift*s-.10,.17*s,0xb9b2a0);P('dome',x*L*.82,lift-.08,z*.30,.15,.12,.15,0xc4beae);}P('wharf',0,lift+.05,0,L,.06,.86,0xb99f70);P('homeStraw',0,lift+.68,0,1.14,1.24,L+.12,pick([0xa08c58,0x8a784a],u),Q);door(0,lift+.06,.44,.24,.36);},
  // long palm-thatched community houses, rounded ends
  tupi(){const L=store?1.75:1.55+.25*v,hay=pick([0x96824f,0x857244,0xa8925b],u);P('homeBarrel',0,.46,0,1.06,.92,L,hay,Q);for(const x of [-1,1])P('homeDome',x*L*.49,0,0,.60,1.84*.5,1.06,hay);door(0,0,.51,.24,.44);door(-L*.30,0,.51,.18,.36);},
  // bark-covered wigwams and longhouses
  lenape(){const bark=pick([0x8a6e50,0x7a6147,0x98805f],u);if(store||civic||w<.38){const L=civic?1.95:1.65;P('homeBarrel',0,.42,0,.94,.84,L,bark,Q);for(const x of [-.36,-.12,.12,.36])P('homeBarrel',x*L,.435,0,.97,.87,.045,0x5b4631,Q);door(L*.5,0,0,.05,.02);P('block',L*.5,.24,0,.04,.46,.24,0x33271d);return;}camp('homeDome',[bark,0x857055],.92,1.08,2);},
  // adobe rooms around a yard, flat cane roofs; stepped platform
  andes(){const mud=pick([0xc7a474,0xb99264,0xd4b58a],u);if(civic){foot(1.8,1.5,0xb28f62);for(let k=0;k<4;k++)P('homeLime',0,.14+k*.27,-k*.06,1.75-k*.36,.28,1.42-k*.30,k%2?0xcfa971:0xc0945f);P('homeLime',0,.55,.60,.34,.06,.80,0xd9bb8c);P('homeLime',0,1.32,-.18,.50,.36,.32,0xe0c79c);return;}
   foot(1.5,1.22,0xa98a5f);const h=.52+.10*v;P('homeLime',0,h/2,-.36,1.46,h,.44,mud);for(const x of [-1,1])P('homeLime',x*.56,h/2,.16,.34,h,.62,mud);P('wharf',0,h+.03,-.36,1.54,.06,.52,0xb79a66);for(const x of [-1,1])P('wharf',x*.56,h+.03,.16,.42,.06,.68,0xb79a66);for(let k=0;k<4;k++)P('block',-.40+k*.27,h*.72,-.13,.11,.11,.03,0x7d5b3a);door(0,0,-.13,.18,.36);if(store)P('homeRound',0,.16,.34,.30,.32,.30,0xb07a50);},
  // grass houses, thatch almost to the ground, on low stone platforms
  hawaii(){const hay=pick([0xa89660,0x96844f,0xb5a26a],u),W=civic?1.55:1.20+.15*v;P('homeStone',0,.06,0,W+.42,.20,1.40,0xd2cabd);foot(W+.40,1.36,0xc6beb2);const drop=base-floor;if(drop>.22)part('homeStone',0,floor+drop*.24-.06,0,(W+.40)*s+.26,drop*.48+.12,1.36*s+.26,0xb0a89c);/* a wider lower step breaks up the tall face */P('homeStraw',0,.32,0,1.06,.36,W+.02,hay,Q);P('homeHip',0,.76+(civic?.12:0),0,1.14,civic?1.22:.98,W+.10,hay,Q);door(0,.12,.47,.22,.34);if(civic)for(const x of [-1,1])P('pole',x*.72,.46,.60,.045,.76,.045,0x6b4f35);},
  // pole-and-hide cones and low domes
  fuego(){camp(w<.5?'homeCone':'homeDome',[0x7d6b50,0x6b5c47,0x8d7a5a],w<.5?.82:.52,.88,2);},
  // wide cedar houses with one low shed roof, planks weighted with stones
  cedar(){const W=civic?1.9:1.55+.2*v,D=civic?1.45:1.18,h=civic?.86:.70,plank=pick([0x8f7f6b,0x7d6d5a,0x9a8a74],u);foot(W+.06,D+.06,0x777367);P('boardWall',0,h/2,0,W,h,D,plank);P('plankRoof',0,h+.12,0,D+.26,.28,W+.18,0x6f6254,Q);for(let k=0;k<5;k++)P('rock',(k/4-.5)*W*.86,h+.20,(k%2?.24:-.26),.06,.05,.06,0x8a8880);for(const x of [-.5,-.25,0,.25,.5])P('pole',x*W,h/2,D/2+.03,.045,h+.08,.045,0x5d4d3c);door(.12*W,0,D/2+.03,.24,.40);P('wharf',-.62*W*.6,.30,D/2+.26,.70,.05,.16,0xa79270);},
  // Straight single-row houses under silver-grass thatch, woven bamboo walls; board-roofed red hall.
  // After what Joseon castaways told the court in the 15th century (roof plan and thatch, board roof and red walls of the royal hall). No red tiles: those spread to commoners only after 1889.
  ryukyu(){const hay=pick([0xa3915c,0x93814f,0xb09d66],v);
   const civic=c.role==='civic'||role==='domestic'&&n===2,store=role==='warehouse'||role==='domestic'&&n===1;/* a five-house island has no roles of its own */
   if(civic){foot(1.62,1.30,0xc9c0a8);P('homeStone',0,.07,0,1.60,.14,1.28,0xd2c9b2);P('boardWall',0,.44,0,1.28,.60,.92,0x9c3f2f);for(const x of [-.5,-.17,.17,.5])P('pole',x*1.36,.44,.54,.035,.60,.035,0x8a3427);P('homeHip_wood',0,.86,0,1.34,.30,1.70,0x6f655a,Q);P('boardWall',0,1.12,0,.92,.40,.62,0x9c3f2f);P('homeHip_wood',0,1.50,0,1.02,.46,1.34,0x6f655a,Q);P('block',0,1.73,0,.50,.05,.07,0x8d8f8f);door(0,.14,.47,.26,.42);eyes([-.42,.42],[.48],.47,.16,.20);return;}
   if(store&&(u<.55||role==='domestic')){const lift=.56,W=1.02,D=.84;legs(W*.40,D*.38,lift,0x6b5238,.085);P('wharf',0,lift,0,W,.06,D,0xb59a6d);P('boardWall',0,lift+.17,0,W-.10,.30,D-.10,0xb39763);P('homeHip',0,lift+.68,0,D+.52,.86,W+.50,hay,Q);door(0,lift+.05,D/2-.03,.18,.24);return;}
   const W=store?1.62:1.40+.28*w,D=.86;foot(W+.06,D+.10,0xb4a888);P('boardWall',0,.27,0,W,.54,D-.06,pick([0xbfa671,0xad935f,0xc9b384],u));for(let k=0;k<5;k++)P('pole',(k/4-.5)*W,.27,D/2-.01,.028,.54,.028,0x6b5238);P('homeHip',0,.80,0,D+.46,.68,W+.42,hay,Q);door(-W*.12,0,D/2-.01,store?.30:.22,.42);eyes([W*.26],[.32],D/2-.01,.24,.18);},
  // earth-covered winter houses
  arctic(){const sod=pick([0x747447,0x6b6a4b,0x7f7a56],u);P('homeDome',0,-.04,-.10,1.30,1.10,1.15,sod);P('homeBarrel',0,.20,.60,.42,.40,.62,sod);P('block',0,.16,.90,.24,.32,.05,0x2f2822);P('pole',.12,.62,-.1,.045,.30,.045,0x8b8272);for(const x of [-1,1])P('pole',x*.66,.34,.36,.032,.80,.032,0xb8ab93);P('pole',0,.70,.36,.028,1.36,.028,0xb8ab93,Q);},
  // bark lean-tos and low domes, two or three together
  australia(){camp('homeDome',[0x8d7350,0x9c8159,0x776146],.44,.72,3);const x=.55,z=-.42;P('homeStraw',x,.20,z,.62,.40,.56,0x957a55,.6);},
  // low earth walls, thick thatch, tall wooden smoke flue beside the house
  jurchen(){const W=1.35,D=.98;foot(W+.06,D+.06,0x8a7f6c);P('homeLime',0,.29,0,W,.58,D-.06,pick([0xb99d73,0xa88a62],u));P('homeHip',0,.84,0,D+.44,.66,W+.36,pick([0xa28d5c,0x8f7c50],w),Q);P('pole',W*.5+.24,.55,-.15,.075,1.12,.075,0x6b543c);door(-.12,0,D/2-.01,.20,.42);eyes([.30],[.32],D/2-.01,.26,.18,0xcdbd98);}
 };
 // flat-roofed house shared by the dry coasts
 function cube({wall,trim,minaret,domeRate=0,tall=0,wind=false,shutters=false,vault=false}){const t=pick(wall,u),W=store?1.45:1.14+.18*v,D=1.06,h=(store?.74:.70+.30*w)+(store?0:tall*(.4+v));foot(W+.1,D+.1,0xa5947a);
  const rim=(x,y,z,a,d)=>{P('homeLime',x,y,z+d/2-.03,a,.14,.06,t);P('homeLime',x,y,z-d/2+.03,a,.14,.06,t);P('homeLime',x+a/2-.03,y,z,.06,.14,d,t);P('homeLime',x-a/2+.03,y,z,.06,.14,d,t);};
  if(civic){P('homeLime',0,.40,0,1.35,.80,1.25,t);rim(0,.86,0,1.35,1.25);if(vault){for(const x of [-.34,.34])P('dome',x,.78,0,.27,.22,.48,0xd8ccb2);}else P('dome',-.18,.80,-.10,.38,.40,.38,minaret==='square'?0xe9e2d2:0xb9c0b4);for(const x of [-.36,0,.36]){P('block',x,.24,.64,.20,.48,.05,0x4c4032);P('dome',x,.47,.63,.10,.11,.03,0x4c4032);}
   if(minaret==='square'){P('homeLime',.62,1.20,-.45,.36,2.4,.36,t);P('homeLime',.62,2.52,-.45,.22,.34,.22,t);P('dome',.62,2.68,-.45,.13,.14,.13,0x7fa08c);P('block',.62,1.85,-.26,.10,.26,.03,0x4c4032);}
   if(minaret==='round'){P('homeRound',.62,1.15,-.45,.30,2.3,.30,t);P('homeRound',.62,2.05,-.45,.40,.10,.40,trim);P('homeRound',.62,2.42,-.45,.20,.40,.20,t);P('dome',.62,2.60,-.45,.12,.14,.12,trim);}return;}
  P('homeLime',0,h/2,0,W,h,D,t);rim(0,h+.06,0,W,D);P('block',0,h+.005,0,W-.1,.02,D-.1,trim);
  if(!store&&v>.45){const a=W*.50;P('homeLime',-W*.22,h+.27,-D*.18,a,.50,D*.56,t);rim(-W*.22,h+.55,-D*.18,a,D*.56);}else if(domeRate&&w<domeRate)P('dome',-W*.18,h+.02,-.1,.27,.24,.27,0xe9e2d2);
  if(wind){P('homeLime',W*.30,h+.48,-D*.22,.30,.92,.30,t);for(const x of [-.07,.07])P('block',W*.30+x,h+.68,-D*.22+.155,.07,.38,.02,0x55432f);P('block',W*.30,h+.96,-D*.22,.36,.05,.36,trim);}
  for(let k=0;k<5;k++)P('pole',(k/4-.5)*W*.84,h-.10,D/2+.05,.026,.12,.026,0x6b4f35);
  door(-.10,0,D/2+.03,store?.36:.20,store?.46:.40,0x5b3f2a);eyes([-W*.34,W*.24],h>1.0?[.40,.86]:[.46],D/2+.03,shutters?.16:.11,shutters?.26:.16,shutters?0x6d5238:0x41372c);if(store)for(const x of [-.40,.36])P('wharf',x,.13,D/2+.18,.24,.24,.22,0xd8bf94);}
 // two or three small shelters round a hearth
 function camp(type,tints,h,q,count){const at=[[-.38,-.22],[.44,.02],[-.05,.48]];for(let k=0;k<count;k++){const [x,z]=at[k],e=q*(k?.82:1)*(.92+.16*v),t=pick(tints,(u+k*.37)%1);if(type==='homeCone'){P(type,x,h*(k?.42:.5),z,e,h*(k?.84:1),e,t);for(const a of [-1,1])P('pole',x+a*.03,h*(k?.88:1.04),z,.02,.16,.02,0x5b4a37);}else P(type,x,0,z,e,h*2*(k?.84:1),e,t);P('block',x,h*.22,z+e*(type==='homeCone'?.36:.44),e*.24,h*.44,.05,0x2f2620);}P('rock',.06,.03,.06,.09,.05,.09,0x5c564e);}
  if(mound&&base-floor>.10)part('homeRound_mud',0,(floor+base)/2-.06,0,mound*s,base-floor+.16,mound*.86*s,0x7f8652);
 (H[family])();}
