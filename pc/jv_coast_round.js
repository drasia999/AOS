/* 세종의 야망 · 물가 모서리 둥글리기 r7 · 2026-12-31 · 비공개 후보 · 짱쌤 from DAOL ACADEMY
 * 그림 전용: 정밀 해안선 자료가 없는 곳에서 네모 칸으로 이어 붙인 물가의 점을 안쪽으로 조금 옮긴다.
 * 튀어나온 점은 이미 땅으로 판정된 자리로만 옮긴다. 안으로 좁게 파인 틈만 반 칸 남짓 메운다. 배 둘레에 비워 둔 땅의 경계도 배에 더 가까워지지 않게 둥글린다. 물길 판정, 항구, 배치 칸, 저장은 바꾸지 않는다. */
const KEY=(x,z)=>(Math.round(x*160)+1048576)*4194304+Math.round(z*160)+1048576;
/** verts 를 그 자리에서 고친다. fine[t]=1 이면 잘게 나눈 삼각형. split: 큰 칸 한 변을 나눈 수.
 * place(x,z) 는 {land,exact,h}. 돌려주는 값: 옮긴 점 수와 아주 작은 섬 목록. */
export function* roundShore({verts,fine,split,step,place,clear=0,keep=()=>false}){
 const pts=new Map(),edges=new Map(),tris=[],up=[],split3=[],extra=[];let tick=0;
 const find=a=>{while(up[a]!==a)a=up[a]=up[up[a]];return a;};
 const point=(x,y,z)=>{const k=KEY(x,z);let p=pts.get(k);if(!p){p={id:up.length,x,z,ox:x,oz:z,y,fix:false,shore:[],near:[],at:[]};up.push(p.id);pts.set(k,p);}return p;};
 const edge=(a,b)=>{const k=a.id<b.id?a.id*33554432+b.id:b.id*33554432+a.id,e=edges.get(k);if(e)e.n++;else edges.set(k,{n:1,a,b});};
 for(let t=0,q=0;t<verts.length;t+=9,q++){if(!fine[q])continue;if(++tick%900===0)yield;const c=[0,3,6].map(k=>point(verts[t+k],verts[t+k+1],verts[t+k+2]));
  up[find(c[0].id)]=find(c[1].id);up[find(c[1].id)]=find(c[2].id);for(let k=0;k<3;k++){edge(c[k],c[(k+1)%3]);c[k].at.push(t+k*3);}tris.push([t,...c]);}
 // 큰 칸과 맞닿은 점은 그대로 둔다. 그래야 틈이 생기지 않는다. 잘게 나눈 칸과 닿지 않는 큰 칸은 볼 필요가 없다.
 const has=(x,z)=>pts.has(KEY(x,z));
 for(let t=0,q=0;t<verts.length;t+=9,q++){if(fine[q])continue;if(++tick%1500===0)yield;let touch=false;for(let k=0;k<9&&!touch;k+=3){const n=(k+3)%9,x=verts[t+k],z=verts[t+k+2];touch=has(x,z)||has(x+(verts[t+n]-x)/split,z+(verts[t+n+2]-z)/split);}if(!touch)continue;
  const ring=[];let mid=false;
  for(let k=0;k<9;k+=3){const n=(k+3)%9,x=verts[t+k],z=verts[t+k+2],X=verts[t+n],Z=verts[t+n+2];let last=null;ring.push((t+k)/3);
   for(let i=0;i<=split;i++){const f=i/split,p=pts.get(KEY(x+(X-x)*f,z+(Z-z)*f))||null;
    if(p){p.fix=true;p.big=true;if(last)edge(last,p);if(i&&i<split){ring.push(p);mid=true;const y=verts[t+k+1]+(verts[t+n+1]-verts[t+k+1])*f;for(const q of p.at){verts[q]=x+(X-x)*f;verts[q+1]=y;verts[q+2]=z+(Z-z)*f;}}}
    last=p;}}
  if(mid)split3.push([t/3,ring]);}
 // 큰 칸의 변 가운데에 작은 칸의 점이 놓이면 화면에 점선 같은 틈이 비친다. 큰 삼각형을 그 점들에 맞춰 나눈다. extra 의 수는 기존 점 번호, 배열은 세 점의 평균이다.
 for(const [q,ring] of split3){const m=[q,q+1,q+2],n=ring.map(p=>typeof p==='number'?p:p.at[0]/3);for(let k=0;k<n.length;k++)extra.push([m,n[k],n[(k+1)%n.length]]);}
 for(const e of edges.values()){if(++tick%2000===0)yield;e.a.near.push(e.b);e.b.near.push(e.a);if(e.n===1){e.a.shore.push(e.b);e.b.shore.push(e.a);}}
 const move=[];
 // 물가를 따라 양쪽으로 세 점씩 간 방향이 이루는 각이 좁으면(약 120도 아래) 뾰족하거나 네모난 모서리다.
 const sharp=p=>{const d=[];for(const s of p.shore){let a=p,b=s;for(let n=0;n<2;n++){const c=b.shore.length===2?(b.shore[0]===a?b.shore[1]:b.shore[0]):null;if(!c)break;a=b;b=c;}d.push([b.x-p.x,b.z-p.z]);}const m=Math.hypot(...d[0])*Math.hypot(...d[1]);return m>1e-6&&(d[0][0]*d[1][0]+d[0][1]*d[1][1])/m>-.5;};
 for(const p of pts.values()){if(++tick%300===0)yield;if(p.fix||!p.at.length)continue;if(p.shore.length){if(p.shore.length!==2||place(p.x,p.z).exact){p.fix=true;continue;}
   let sea=false,fog=false;for(let a=0;a<8&&!sea;a++){const q=place(p.x+Math.sin(a*Math.PI/4)*step*1.3,p.z+Math.cos(a*Math.PI/4)*step*1.3);sea=q.sea;if(!q.sea&&!q.land)fog=true;}if(!sea){if(Math.hypot(p.x,p.z)>=clear+step*4&&(fog||(keep(p.x,p.z)&&!sharp(p)&&!p.shore.some(q=>q.shore.length===2&&sharp(q))))){p.fix=true;continue;}p.near0=true;}}move.push(p);}
 // 작은 섬일수록 조금만 깎는다. 집이 선 작은 섬이 집보다 작아지지 않게 한다.
 const size=new Map();for(const [,a,b,c] of tris){const k=find(a.id);size.set(k,(size.get(k)||0)+Math.abs((b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x))/2);}for(const p of pts.values())if(p.big)size.set(find(p.id),1e9);for(const [t,a] of tris)if(fine[t/9]===2)size.set(find(a.id),1e9);
 for(const p of move)p.lim=step*Math.max(.3,Math.min(p.near0?1.3:2.6,Math.sqrt(size.get(find(p.id))||0)/step*(p.shore.length&&(sharp(p)||p.shore.some(q=>q.shore.length===2&&sharp(q)))?(keep(p.x,p.z)?.13:.2):.065)));
 for(let n=0;n<26;n++){yield;for(const p of move){const q=p.shore.length?p.shore:p.near;let x=0,z=0;for(const o of q){x+=o.x;z+=o.z;}p.nx=p.x+(x/q.length-p.x)*.55;p.nz=p.z+(z/q.length-p.z)*.55;const dx=p.nx-p.ox,dz=p.nz-p.oz,d=Math.hypot(dx,dz),m=p.lim;if(d>m){p.nx=p.ox+dx*m/d;p.nz=p.oz+dz*m/d;}}
  for(const p of move){p.x=p.nx;p.z=p.nz;}}
 for(const p of move){if(++tick%200===0)yield;for(let f=1;f>=0;f-=.25){const x=p.ox+(p.x-p.ox)*f,z=p.oz+(p.z-p.oz)*f;if((f<=0||(p.shore.length&&Math.hypot(x-p.ox,z-p.oz)<step*1.15)||place(x,z).land)&&(f<=0||Math.hypot(x,z)>=Math.min(clear,Math.hypot(p.ox,p.oz)))){p.x=x;p.z=z;break;}}}
 // 모서리 끝 삼각형은 납작해져도 된다. 그 밖에 뒤집히거나 납작해진 삼각형이 있으면 그 점들을 제자리 쪽으로 되돌린다.
 const area=(a,b,c,o)=>o?(b.ox-a.ox)*(c.oz-a.oz)-(b.oz-a.oz)*(c.ox-a.ox):(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
 for(let n=0;n<10;n++){yield;let bad=0;for(const [,a,b,c] of tris){const o=area(a,b,c,true);if(area(a,b,c)/o<(a.shore.length&&b.shore.length&&c.shore.length?-.35:.06)){bad++;for(const p of [a,b,c]){const f=n<8?.6:0;p.x=p.ox+(p.x-p.ox)*f;p.z=p.oz+(p.z-p.oz)*f;}}}if(!bad)break;}
 // 접힌 모서리 끝은 이웃 두 점 사이로 눌러 뒷면이 비치지 않게 한다.
 for(const [,a,b,c] of tris)if(area(a,b,c)/area(a,b,c,true)<0)for(const [p,q,r] of [[a,b,c],[b,c,a],[c,a,b]])if(p.at.length===1&&!p.fix){p.x=(q.x+r.x)/2;p.z=(q.z+r.z)/2;break;}
 let moved=0;for(const p of move){if(++tick%300===0)yield;if(Math.hypot(p.x-p.ox,p.z-p.oz)<.004)continue;moved++;const h=place(p.x,p.z).h;for(const t of p.at){verts[t]=p.x;verts[t+1]=h;verts[t+2]=p.z;}}
 // 바늘처럼 뾰족하게 튀어나온 끝 삼각형은 접어서 없앤다. 두 변이 물에 닿고 끝의 각이 45도보다 좁은 것만, 여섯 겹까지.
 let trimmed=0;const folded=[];{const E=(a,b)=>edges.get(a.id<b.id?a.id*33554432+b.id:b.id*33554432+a.id),gone=new Set();
  for(let n=0;n<6;n++){yield;let hit=0;for(const T of tris){if(gone.has(T))continue;const [t,a,b,c]=T;for(let k=0;k<3;k++){const p=[a,b,c][k],q=[a,b,c][(k+1)%3],r=[a,b,c][(k+2)%3],e1=E(p,q),e2=E(p,r),e3=E(q,r);if(e1?.n!==1||e2?.n!==1||!(e3?.n>1))continue;
    const ax=q.x-p.x,az=q.z-p.z,bx=r.x-p.x,bz=r.z-p.z,m=Math.hypot(ax,az)*Math.hypot(bx,bz);if(m<1e-6||(ax*bx+az*bz)/m<.707)continue;
    verts[t+k*3]=(q.x+r.x)/2;verts[t+k*3+2]=(q.z+r.z)/2;verts[t+k*3+1]=(verts[t+(k+1)%3*3+1]+verts[t+(k+2)%3*3+1])/2;gone.add(T);folded.push([t+k*3,q,r]);e1.n=e2.n=0;e3.n--;e3.a=r;e3.b=q;/* 남은 쪽 삼각형의 방향 */trimmed++;hit++;break;}}if(!hit)break;}}
 // 접고 난 뒤에도 남은 네모난 홈과 뾰족한 끝을 한 번 더 둥글린다. 꺾인 점과 그 둘레 세 점만, 물가를 따라 조금 움직인다.
 let eased=0;{const near=new Map(),add=(a,b)=>{const q=near.get(a);if(q)q.push(b);else near.set(a,[b]);};for(const e of edges.values())if(e.n===1){add(e.a,e.b);add(e.b,e.a);}yield;
  const turn=(p,q)=>{const ax=p.x-q[0].x,az=p.z-q[0].z,bx=q[1].x-p.x,bz=q[1].z-p.z,m=Math.hypot(ax,az)*Math.hypot(bx,bz);return m>1e-6&&(ax*bx+az*bz)/m<.8;};let ring=new Set();
  for(const [p,q] of near)if(q.length===2&&turn(p,q))ring.add(p);for(let n=0;n<3;n++)for(const p of [...ring])for(const q of near.get(p))ring.add(q);
  const go=[...ring].filter(p=>near.get(p).length===2&&!p.big&&p.at.length&&!place(p.ox,p.oz).exact);
  // 물가를 따라 양쪽으로 세 점씩 간 두 방향이 이루는 각이 약 65도보다 좁으면 가는 땅끝이다. 끝과 그 둘레 두 점은 더 안쪽까지 들인다.
  const tip=new Set(),out3=(p,b)=>{let a=p;for(let n=0;n<2;n++){const q=near.get(b);if(!q||q.length!==2)break;const c=q[0]===a?q[1]:q[0];a=b;b=c;}return [b.x-p.x,b.z-p.z];},sign0=tris.length?Math.sign(area(tris[0][1],tris[0][2],tris[0][3],true)):1,after=new Map();for(const e of edges.values())if(e.n===1)after.set(e.a,e.b);
  for(const p of go){const [u,w]=near.get(p),nx=after.get(p),pv=nx===u?w:u;if(!nx||area(pv,p,nx)*sign0<=0)continue;const d=out3(p,u),e=out3(p,w),m=Math.hypot(...d)*Math.hypot(...e);if(m>1e-6&&(d[0]*e[0]+d[1]*e[1])/m>.42&&(size.get(find(p.id))||0)>step*step*60)for(const q of [p,u,w,...near.get(u),...near.get(w)])tip.add(q);}
  for(const p of go){p.sx=p.x;p.sz=p.z;p.cap=tip.has(p)?step*2.2:Math.min(step*(keep(p.x,p.z)?.8:1.3),Math.sqrt(size.get(find(p.id))||0)*.1);}
  for(let n=0;n<18;n++){yield;for(const p of go){const [a,b]=near.get(p);p.nx=p.x+((a.x+b.x)/2-p.x)*.6;p.nz=p.z+((a.z+b.z)/2-p.z)*.6;const dx=p.nx-p.sx,dz=p.nz-p.sz,d=Math.hypot(dx,dz);if(d>p.cap){p.nx=p.sx+dx*p.cap/d;p.nz=p.sz+dz*p.cap/d;}}for(const p of go){p.x=p.nx;p.z=p.nz;}}
  for(const p of go){if(++tick%200===0)yield;const least=Math.min(clear,Math.hypot(p.sx,p.sz));for(let f=1;;f-=.25){const x=p.sx+(p.x-p.sx)*f,z=p.sz+(p.z-p.sz)*f;if(f<=0||(Math.hypot(x,z)>=least&&(Math.hypot(x-p.ox,z-p.oz)<step*1.15||place(x,z).land))){p.x=x;p.z=z;break;}}}
  const off=new Set(folded.map(q=>q[0])),mine=new Set(go);for(let n=0;n<10;n++){yield;let bad=0;for(const [t,a,b,c] of tris){if(!(mine.has(a)||mine.has(b)||mine.has(c))||off.has(t)||off.has(t+3)||off.has(t+6))continue;if(area(a,b,c)/area(a,b,c,true)<(tip.has(a)||tip.has(b)||tip.has(c)?0:.04)){let any=false;for(const p of [a,b,c])if(mine.has(p)&&(p.x!==p.sx||p.z!==p.sz)){const f=n<8?.5:0;p.x=p.sx+(p.x-p.sx)*f;p.z=p.sz+(p.z-p.sz)*f;any=true;}if(any)bad++;}}if(!bad)break;}
  // 그래도 가시처럼 남은 한 점은 이웃 두 점 사이 가까이로 눌러 넣는다.
  for(let n=0;n<3;n++)for(const p of go){const nx=after.get(p),[u,w]=near.get(p),pv=nx===u?w:u;if(!nx||area(pv,p,nx)*sign0<=0)continue;const ax=u.x-p.x,az=u.z-p.z,bx=w.x-p.x,bz=w.z-p.z,m=Math.hypot(ax,az)*Math.hypot(bx,bz);if(m<1e-6||(ax*bx+az*bz)/m<.35||Math.hypot(ax,az)>step*1.5||Math.hypot(bx,bz)>step*1.5)continue;const x=p.x+(ax+bx)*.42,z=p.z+(az+bz)*.42;if(Math.hypot(x,z)>=Math.min(clear,Math.hypot(p.sx,p.sz))){p.x=x;p.z=z;}}
  for(const p of go){if(++tick%300===0)yield;if(Math.hypot(p.x-p.sx,p.z-p.sz)<.004)continue;eased++;const h=place(p.x,p.z).h;for(const t of p.at)if(!off.has(t)){verts[t]=p.x;verts[t+1]=h;verts[t+2]=p.z;}}
  for(const [t,q,r] of folded){verts[t]=(q.x+r.x)/2;verts[t+2]=(q.z+r.z)/2;verts[t+1]=(verts[q.at[0]+1]+verts[r.at[0]+1])/2;}}
 // 안으로 뾰족하게 파인 좁은 틈은 작은 삼각형으로 메운다. 배가 들어갈 수 없을 만큼 좁은 곳만 해당한다.
 let filled=0;{const next=new Map(),prev=new Map(),many=new Set();for(const e of edges.values())if(e.n===1){if(next.has(e.a))many.add(e.a);if(prev.has(e.b))many.add(e.b);next.set(e.a,e.b);prev.set(e.b,e.a);}
  const sign=tris.length?Math.sign(area(tris[0][1],tris[0][2],tris[0][3],true)):1;
  for(let n=0;n<4;n++){yield;for(const p of [...next.keys()]){const u=prev.get(p),w=next.get(p);if(!u||!w||u===w||many.has(p)||many.has(u)||many.has(w)||!p.at.length||!u.at.length||!w.at.length)continue;
    const ax=u.x-p.x,az=u.z-p.z,bx=w.x-p.x,bz=w.z-p.z,la=Math.hypot(ax,az),lb=Math.hypot(bx,bz),gap=Math.hypot(u.x-w.x,u.z-w.z);if(la<1e-3||lb<1e-3||gap>step*2.2||(ax*bx+az*bz)/(la*lb)<(gap<step*1.5?-.12:.42))continue;if(area(u,p,w)*sign>=0)continue;
    const c=place((u.x+w.x)/2,(u.z+w.z)/2);if(!c.land&&!c.sea)continue;extra.push([p.at[0]/3,u.at[0]/3,w.at[0]/3]);filled++;next.delete(p);prev.delete(p);next.set(u,w);prev.set(w,u);}}}
 // 아주 작은 섬이 돛처럼 뾰족하게 솟지 않게 높이를 넓이에 맞춘다.
 for(const p of pts.values()){if(++tick%600===0)yield;const g=size.get(find(p.id));if(!(g<step*step*36))continue;const top=.05+.16*Math.sqrt(g);for(const t of p.at)if(verts[t+1]>top)verts[t+1]=top;}
 // 바다 위에 종이처럼 떠 보이는 아주 작은 모래판. 부르는 쪽에서 바위를 얹는다.
 const lands=new Map();for(const p of pts.values())if(p.big)lands.set(find(p.id),null);
 for(const [,a,b,c] of tris){const k=find(a.id);if(lands.get(k)===null)continue;const s=Math.abs(area(a,b,c))/2,g=lands.get(k)||{x:0,z:0,area:0};g.x+=(a.x+b.x+c.x)/3*s;g.z+=(a.z+b.z+c.z)/3*s;g.area+=s;lands.set(k,g);}
 return {moved,trimmed,eased,filled,extra,cut:split3.map(q=>q[0]),flakes:[...lands.values()].filter(g=>g&&g.area>.002&&g.area<=.3).map(g=>({x:g.x/g.area,z:g.z/g.area,area:g.area})),islets:[...lands.values()].filter(g=>g&&g.area>.05&&g.area<step*step*36).map(g=>({x:g.x/g.area,z:g.z/g.area,area:g.area})).sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))};
}
