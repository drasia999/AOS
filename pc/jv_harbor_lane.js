// Harbour lane r1 (2027-01-01). 짱쌤 from DAOL ACADEMY
// Looks at what is really drawn beside the jetty (timber, lamp posts, moored boats, rocks, shore) and at the true outline of this ship, and checks the whole way in.
// The planned way is kept when it is clear. Otherwise the ship takes a straighter way, a little more room, another berth, or drops anchor off the jetty. She is never made smaller.
// For the picture only: navigation, docking rules and saves are not involved.
const FAR=1e6;
// Exact distance transform of a marked grid (Felzenszwalb), in cells.
function distances(mark,N){const f=new Float32Array(N*N),d=new Float32Array(N),v=new Int32Array(N),z=new Float32Array(N+1),g=new Float32Array(N);for(let i=0;i<f.length;i++)f[i]=mark[i]?0:FAR;
 const line=(o,s)=>{for(let q=0;q<N;q++)g[q]=f[o+q*s];let k=0;v[0]=0;z[0]=-FAR;z[1]=FAR;for(let q=1;q<N;q++){let x=((g[q]+q*q)-(g[v[k]]+v[k]*v[k]))/(2*q-2*v[k]);while(x<=z[k]){k--;x=((g[q]+q*q)-(g[v[k]]+v[k]*v[k]))/(2*q-2*v[k]);}k++;v[k]=q;z[k]=x;z[k+1]=FAR;}k=0;for(let q=0;q<N;q++){while(z[k+1]<q)k++;const e=q-v[k];d[q]=e*e+g[v[k]];}for(let q=0;q<N;q++)f[o+q*s]=d[q];};
 for(let i=0;i<N;i++)line(i,N);for(let j=0;j<N;j++)line(j*N,1);for(let i=0;i<f.length;i++)f[i]=Math.sqrt(f[i]);return f;}
// Two layers: what stands up to deck height, and what stands above it.
export function readWater(T,group,cx,cz,R=22,cell=.09){const N=Math.ceil(R*2/cell),low=new Uint8Array(N*N),high=new Uint8Array(N*N),x0=cx-R,z0=cz-R,m=new T.Matrix4(),s=new T.Sphere(),w=new Float64Array(9);let tris=0;
 const put=(x,y,z)=>{if(y<.10||y>1.70)return;const i=Math.floor((x-x0)/cell),j=Math.floor((z-z0)/cell);if(i<0||j<0||i>=N||j>=N)return;(y<=.64?low:high)[j*N+i]=1;};
 group.updateWorldMatrix(true,true);group.traverse(o=>{if(!o.isMesh||!o.visible||/shade|shadow|lamp|glow|wash|label|water|foam|cloud|fog|arrival/i.test(o.name)||o.material?.transparent&&!/boat|pier|harbor/.test(o.name))return;const g=o.geometry,P=g.attributes.position?.array,I=g.index?.array;if(!P||g.attributes.position.isInterleavedBufferAttribute)return;const n=I?I.length:P.length/3;if(!g.boundingSphere)g.computeBoundingSphere();
  for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){if(o.isInstancedMesh){o.getMatrixAt(k,m);m.premultiply(o.matrixWorld);}else m.copy(o.matrixWorld);s.copy(g.boundingSphere).applyMatrix4(m);if(Math.hypot(s.center.x-cx,s.center.z-cz)>s.radius+R||s.center.y-s.radius>1.7||s.center.y+s.radius<.1)continue;const e=m.elements;
   for(let i=0;i<n;i+=3){let lo=9,hi=-9,lx=1e9,hx=-1e9,lz=1e9,hz=-1e9;for(let j=0;j<3;j++){const q=(I?I[i+j]:i+j)*3,x=P[q],y=P[q+1],z=P[q+2],X=e[0]*x+e[4]*y+e[8]*z+e[12],Y=e[1]*x+e[5]*y+e[9]*z+e[13],Z=e[2]*x+e[6]*y+e[10]*z+e[14];w[j*3]=X;w[j*3+1]=Y;w[j*3+2]=Z;if(Y<lo)lo=Y;if(Y>hi)hi=Y;if(X<lx)lx=X;if(X>hx)hx=X;if(Z<lz)lz=Z;if(Z>hz)hz=Z;}
    if(hi<.1||lo>1.7||hx<x0||lx>cx+R||hz<z0||lz>cz+R)continue;tris++;const L=Math.max(Math.hypot(w[3]-w[0],w[4]-w[1],w[5]-w[2]),Math.hypot(w[6]-w[0],w[7]-w[1],w[8]-w[2]),Math.hypot(w[6]-w[3],w[7]-w[4],w[8]-w[5])),c=Math.min(220,Math.ceil(L/(cell*.8)));
    for(let a=0;a<=c;a++)for(let b=0;b<=c-a;b++){const p=c?a/c:0,q=c?b/c:0,r=1-p-q;put(w[0]*r+w[3]*p+w[6]*q,w[1]*r+w[4]*p+w[7]*q,w[2]*r+w[5]*p+w[8]*q);}}}});
 const A=distances(low,N),B=distances(high,N),at=(f,x,z)=>{const i=Math.floor((x-x0)/cell),j=Math.floor((z-z0)/cell);return i<0||j<0||i>=N||j>=N?9:Math.max(0,(f[j*N+i]-.6)*cell);};
 return {low:(x,z)=>at(A,x,z),high:(x,z)=>at(B,x,z),tris};}
// Outline of the bare hull seen from above, in ship lengths of the model (bow +x), for the part below and above deck height.
export function shipOutline(T,boat,root,k){const inv=new T.Matrix4(),m=new T.Matrix4(),lo=[],hi=[];root.updateWorldMatrix(true,true);boat.updateWorldMatrix(true,false);inv.copy(boat.matrixWorld).invert();const cut=y=>.12+y*k;
 root.traverse(o=>{if(!o.isMesh||!o.visible)return;const p=o.geometry.attributes.position,v=new T.Vector3(),I=o.geometry.index,seen=new Uint8Array(p.count);m.copy(inv).multiply(o.matrixWorld);for(let q=0;q<(I?I.count:p.count);q++){const i=I?I.getX(q):q;if(seen[i])continue;seen[i]=1;v.fromBufferAttribute(p,i).applyMatrix4(m);const y=cut(v.y);if(y>-.35&&y<.72)lo.push([v.x*k,v.z*k]);if(y>.55&&y<1.8)hi.push([v.x*k,v.z*k]);}});
 const hull=P=>{if(P.length<3)return P;P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const c=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=L=>{const H=[];for(const p of L){while(H.length>1&&c(H[H.length-2],H[H.length-1],p)<=0)H.pop();H.push(p);}H.pop();return H;};return half(P).concat(half(P.reverse()));};
 const fill=H=>{const out=[];for(let i=0;i<H.length;i++){const a=H[i],b=H[(i+1)%H.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.16));for(let j=0;j<n;j++)out.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n]);}
  const inside=(x,z)=>H.every((a,i)=>{const b=H[(i+1)%H.length];return (b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0])>=0;}),xs=H.map(p=>p[0]),zs=H.map(p=>p[1]);if(H.length>2)for(let x=Math.min(...xs);x<=Math.max(...xs);x+=.3)for(let z=Math.min(...zs);z<=Math.max(...zs);z+=.3)if(inside(x,z))out.push([x,z]);return out;};
 return {low:fill(hull(lo)),high:fill(hull(hi))};}
// b: planned berth; seat(b) → where her middle lies when made fast; ship(b) → half breadth used beside the timber
export function chooseLane({b,jets,water,outline,ready,gap=.42,row=false}){
 const room=(x,z,h,stop)=>{const s=Math.sin(h),c=Math.cos(h);let m=9;for(const [L,f] of [[outline.low,water.low],[outline.high,water.high]])for(const [u,w] of L){const d=f(x+u*s+w*c,z-u*c+w*s);if(d<m){m=d;if(m<stop)return m;}}return m;};
 const walk=(q,stop)=>{const e=ready(q),X=e[0],Z=e[1],sl=e[2],J=q.j,D=q.d,P=u=>{const v=1-u,a=v*v;return [(1-a)*(1-a)*X+2*(1-a)*a*(q.m[0]+J[0]*sl)+a*a*q.o[0],(1-a)*(1-a)*Z+2*(1-a)*a*(q.m[1]+J[1]*sl)+a*a*q.o[1]];};
  const end=room(X,Z,Math.atan2(-D[0],D[1]),stop?.02:0);if(stop&&end<.025)return {end,way:0};let way=9;for(let i=0;i<=34;i++){const u=1-i/34*.995,p=P(u),n=P(Math.max(0,u-.012)),dx=p[0]-n[0],dz=p[1]-n[1],h=u>.985?Math.atan2(-D[0],D[1]):Math.atan2(dx,-dz);way=Math.min(way,room(p[0]-J[0]*gap,p[1]-J[1]*gap,h,stop));if(way<stop)break;}return {end,way};};
 const first=walk(b,0),good=r=>r.end>=.025&&r.way>=.10,note={planned:{end:+first.end.toFixed(3),way:+first.way.toFixed(3)}};if(good(first))return {b,note:{...note,used:'planned'}};
 const ways=q=>{let best=null;for(const D of [15,12,18,9])for(const g of [.45,.62,.80])for(const f of [0,.25,-.25,.5,-.5,.8,-.8,1.1,-1.1]){const w=[q.d[0]*Math.cos(f)-q.d[1]*Math.sin(f),q.d[1]*Math.cos(f)+q.d[0]*Math.sin(f)],m=[q.x+q.d[0]*D*g,q.z+q.d[1]*D*g],o=[m[0]+w[0]*D*(1.05-g),m[1]+w[1]*D*(1.05-g)],t={...q,m,o},r=walk(t,.10);if(!good(r))continue;const score=Math.min(r.way,.6)*3-Math.abs(f)*.9-Math.abs(D-15)*.05-(g-.45)*.6;if(!best||score>best.score)best={score,b:t,r};if(r.way>=.3&&Math.abs(f)<=.5)return best;}return best;};
 const use=(x,name)=>({b:x.b,note:{...note,used:name,end:+x.r.end.toFixed(3),way:+x.r.way.toFixed(3)}});
 const shift=(q,s,e)=>({...q,x:q.x+q.d[0]*s-q.j[0]*e,z:q.z+q.d[1]*s-q.j[1]*e,m:[q.m[0]+q.d[0]*s-q.j[0]*e,q.m[1]+q.d[1]*s-q.j[1]*e],o:[q.o[0]+q.d[0]*s-q.j[0]*e,q.o[1]+q.d[1]*s-q.j[1]*e]});
 // 1 the same berth by a better way, with up to a hand more room and a little further out
 for(const [s,e] of [[0,0],[0,.08],[.5,0],[.5,.08],[1,.04],[0,.16],[1,.16],[1.6,.08],[.5,.28],[1.6,.28],[0,.4],[1,.4],[2.2,.2],[2.2,.4]]){const x=ways(shift(b,s,e));if(x)return use(x,s||e?'same berth, moved '+s+'/'+e:'same berth, other way');}
 // 2 another side or another jetty
 let alt=null;for(const q of jets)for(const e of [1,-1]){const L=Math.hypot(q.ex-q.x,q.ez-q.z),ux=Math.sin(q.angle),uz=Math.cos(q.angle),j=[-uz*e,ux*e],far=q.wide+b.HB+(row?.18:.10),c=Math.max(b.HL+.45,L-b.HL*.35);if(c-b.HL>L-1)continue;const t={...b,kind:'side',d:[ux,uz],j,x:q.x+ux*c-j[0]*far,z:q.z+uz*c-j[1]*far,L,jet:[q.x,q.z,q.ex,q.ez]};if(Math.hypot(t.x-b.x,t.z-b.z)<.3)continue;t.m=[t.x+ux*6,t.z+uz*6];t.o=[t.x+ux*15,t.z+uz*15];for(const [s,o] of [[0,0],[.6,0],[1.2,.08],[.6,.28],[1.6,.4]]){const x=ways(shift(t,s,o));if(x)x.score-=o*4+s*.3;if(x&&(!alt||x.score>alt.score))alt=x;}}
 if(alt)return use(alt,'other berth');
 // 3 the roads: she lies to her anchor off the jetty
 for(const s of [2,3.5,5,7])for(const e of [1.2,2.4,3.6,0]){const x=ways({...shift(b,s,e),kind:'anchor'});if(x)return use(x,'anchorage');}
 return {b:null,note:{...note,used:'none'}};}
