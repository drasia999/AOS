// Harbour furl r1 (2027-01-01). 짱쌤 from DAOL ACADEMY
// Visual only, for the arrival scene: takes in the sails of the ship model already on screen. The model file, sail type and ship data stay as they are;
// dispose() puts back the very same vertices. Ship coordinates: bow +x, up +y, hull 8.7 long, keel at -.62.
// drop = the yard comes down and the sail lies folded on deck (junk, Joseon and Japanese rigs). [x aft, x fore, sail foot y, sail head y]
const DROP={
 hyeopseon:[[-.35,.85,1.85,6.35]],jounseon:[[.45,1.55,1.75,5.95]],byeongseon:[[-.4,.75,1.45,5.1]],maengseon:[[-1.85,-1.05,2.2,5.75],[1.55,2.45,1.85,5.95]],panokseon:[[-1.35,-.65,2.45,5.95],[2.25,3.0,2.2,6.1]],
 geobukseon:[[-.55,.45,2.35,6.2]],yeoldu:[[-1.0,.05,2.4,7.0],[1.25,2.2,2.85,7.2]],shachuan:[[-.75,.55,2.0,7.6],[2.75,3.15,1.5,5.9]],fuchuan:[[-.55,.3,2.05,6.65],[2.5,3.1,1.9,5.8]],
 guangchuan:[[-1.15,.0,1.95,6.3],[1.8,2.85,1.75,5.3]],baochuan:[[-3.75,-3.2,2.45,4.5],[-2.75,-2.2,2.4,4.8],[-1.15,-.5,1.9,5.7],[.4,1.1,1.55,6.0],[2.1,2.75,1.4,5.0],[3.4,3.85,1.75,4.1]],
 kobaya:[[-.35,1.3,1.0,4.1]],sekibune:[[.85,1.75,1.7,5.45]],atakebune:[[-1.15,-.45,2.8,5.75],[2.25,3.0,2.25,5.3]],shuinsen:[[-1.0,-.2,1.75,5.4],[1.95,2.65,1.65,4.7]],
 jong:[[-2.4,-1.55,2.2,4.3],[-.65,.3,1.7,4.95],[.85,1.75,1.45,4.15],[2.15,2.95,1.3,3.6]],cheolli:[[-2.75,-2.2,2.0,5.15],[-.75,-.15,2.1,6.15],[1.9,2.45,1.75,5.35]],
 changhaeseong:[[-3.05,-2.4,1.15,2.75],[-.05,.55,1.1,3.05],[1.95,2.55,1.1,2.45]]};
// yard = the cloth is hauled up to its yard. Same four numbers, one row a yard.
const YARD={
 cog:[[-2.45,.45,2.6,6.72]],carrack:[[-2.8,-1.9,3.1,4.65],[-.35,1.0,1.4,4.65],[-.2,.65,4.85,6.3],[2.1,3.1,2.4,4.65]],pinnace:[[-.05,2.1,2.6,5.1]],
 fluyt:[[-4.2,-1.95,2.1,4.0],[-3.4,-1.8,4.0,5.3],[-1.6,1.1,1.25,3.25],[-1.8,1.15,3.25,5.2],[-1.3,.7,5.2,6.5],[1.1,3.2,1.8,3.95],[1.15,2.95,3.95,5.25]],
 frigate:[[-4.4,-2.55,1.2,3.75],[-3.5,-1.95,3.75,5.1],[-2.15,.2,1.2,3.3],[-1.95,.45,3.3,5.05],[-1.7,.2,5.05,6.2],[.25,2.6,1.15,2.85],[.4,2.5,2.85,4.55],[.5,2.1,4.55,5.8]],
 galleon:[[-3.4,-2.25,2.2,4.25],[-3.2,-1.95,4.25,5.5],[-2.3,.65,2.7,5.0],[-1.9,.3,5.0,6.45],[.2,2.9,1.3,2.7],[.6,2.7,2.7,4.45],[.8,2.5,4.45,5.5]],
 indiaman:[[-3.9,2.6,1.9,3.72],[-3.7,2.4,3.72,5.6],[-3.3,2.0,5.6,7.0]],
 shipofline:[[-4.1,.0,2.2,3.75],[-4.0,.0,3.75,5.95],[-3.6,-.3,5.95,7.25],[.0,2.7,1.9,3.6],[.0,2.6,3.6,5.5],[.2,2.1,5.5,6.6]]};
// brail = a slanting yard keeps its place and the cloth is gathered along it. [peak x,y, tack x,y, clew x,y, mast foot x,y, mast head x,y]
const BRAIL={
 caravel:[[-.4,6.5,3.5,1.45,-.75,.85,1.35,.6,1.9,4.9],[-3.55,5.65,-1.0,1.4,-4.2,1.75,-1.8,1.1,-1.75,4.5]],dhow:[[-3.8,7.45,3.3,1.45,-2.4,.75,-.15,.5,.45,5.4]],galley:[[-1.6,4.85,3.85,1.25,-.75,.5,1.3,.4,1.5,4.2]],
 galleass:[[-3.15,5.8,-1.05,1.55,-3.45,1.85,-2,.8,-1.95,5],[-1.55,6.25,1.4,1.15,-1.2,1.1,.15,.8,.2,5],[1.2,4.6,3,1.4,1.35,1.1,2.35,.9,2.4,3.6]],prau:[[-2,6.1,2.7,.75,-4.05,1.2,.3,.3,.3,5]],korakora:[[-2.5,6.2,3.15,2,-2.1,.9,.75,.5,.9,5.3]],
 sambuk:[[-3.75,6.5,.75,1.6,-3.05,1.35,-.95,.3,-.85,4.6],[-1.2,7.4,3.8,1.6,-.15,1.35,1.55,.4,1.85,5.1]],pinnace:[[-3.05,5.1,-.75,.65,-3.9,1.25,-1.75,.4,-1.7,4.6]],
 byeolgil:[[-4.35,3.95,-.9,3.12,-3.9,1.1,-2.4,.2,-2.35,4.3,-.45,.85],[-.95,3.85,2.85,.6,-.35,.75,.6,.1,.6,3.2]],manpung:[[-3.95,3.7,-.15,1.15,-3.2,1.0,-1.85,.4,-1.8,3.2],[-.95,4.25,3.85,1.05,-.1,1.0,1.5,.4,1.55,3.8]]};
// standing masts of the ships above that hide them behind cloth: [foot x,y, head x,y]
const MAST={
 hyeopseon:[[.3,.6,.25,6.9]],jounseon:[[1.2,1.2,.75,6.2]],byeongseon:[[.05,1.1,.05,5.5]],maengseon:[[-1.55,1.4,-1.6,6.0],[1.75,1.4,1.72,6.2]],panokseon:[[-1.0,2.2,-1.03,6.3],[2.5,1.7,2.45,6.4]],geobukseon:[[-.12,2.2,-.25,6.35]],
 yeoldu:[[-.55,2.3,-.42,7.6],[1.65,2.3,1.6,7.65]],shachuan:[[.55,1.0,.55,8.0],[2.9,1.3,2.98,6.1]],fuchuan:[[.05,1.0,-.02,6.9],[2.85,1.4,2.72,5.8]],guangchuan:[[-.3,1.4,-.62,6.7],[2.4,1.4,2.33,5.6]],
 baochuan:[[-3.55,2.4,-3.55,4.6],[-2.6,2.3,-2.6,5.1],[-.95,1.3,-.95,5.9],[.6,1.3,.62,6.3],[2.3,1.3,2.33,5.2],[3.55,1.7,3.58,4.2]],kobaya:[[.3,.4,.27,4.2]],sekibune:[[1.1,1.1,1.1,5.6]],atakebune:[[-1.0,2.3,-1.0,6.0],[2.35,1.7,2.35,5.5]],
 shuinsen:[[-.8,1.2,-.78,5.6],[2.1,1.2,2.12,4.9]],jong:[[-2.0,2.0,-1.98,4.35],[-.12,1.1,-.13,5.2],[1.3,1.1,1.33,4.35],[2.65,1.1,2.7,3.6]],cheolli:[[-2.5,2.0,-2.45,5.4],[-.45,2.0,-.52,6.4],[2.1,1.7,2.1,5.6]],changhaeseong:[[-2.75,.9,-2.8,3.0],[.05,.9,.02,3.2],[2.2,.8,2.12,2.5]],
 cog:[[-.35,1.2,-.32,7.8]],carrack:[[-2.6,2.2,-2.58,5.2],[-.15,.8,-.08,6.6],[2.35,1.9,2.33,5.2]],pinnace:[[1.0,.4,.9,6.4]],fluyt:[[-2.5,1.4,-2.5,5.7],[-.15,.9,-.17,7.0],[1.75,1.0,1.74,5.7]],
 frigate:[[-2.55,.8,-2.56,5.4],[-.8,.8,-.79,6.7],[1.2,.8,1.25,6.2]],galleon:[[-2.2,2.0,-2.2,5.9],[-.65,1.2,-.67,6.8],[1.45,1.2,1.45,5.9]],indiaman:[[-2.8,2.0,-2.8,6.0],[-1.45,1.2,-1.5,7.3],[1.0,1.2,.95,6.9]],shipofline:[[-2.7,2.2,-2.75,6.5],[-1.85,1.3,-1.87,7.6],[1.0,1.3,1.0,6.8]]};
const LOWER={hyeopseon:.62,kobaya:.25,byeongseon:.10,sekibune:.25,shuinsen:.2,shachuan:.25,fuchuan:.25}; // room above an open deck lets the bundle come lower
const LOOSE={hyeopseon:[[-3.2,-.36,1.0],[.96,2.7,1.02]]}; // stray lines joined to the hull: [x from, x to, above y]
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);},med=a=>{a.sort((p,q)=>p-q);return a[a.length>>1];};
export const furlKnown=id=>!!(DROP[id]||YARD[id]||BRAIL[id]);
/** boat: group whose local space is ship space. root: the ship model under it. */
export function createFurl(T,boat,root,id){
 const zones=[...(DROP[id]||[]).map(z=>({k:'drop',z})),...(YARD[id]||[]).map(z=>({k:'yard',z})),...(BRAIL[id]||[]).map(z=>({k:'brail',z}))];
 boat.updateMatrixWorld(true);const inv=boat.matrixWorld.clone().invert(),v=new T.Vector3(),meshes=[];
 root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.geometry?.attributes?.position||o.geometry.attributes.position.count<2000)return;const to=inv.clone().multiply(o.matrixWorld),p=o.geometry.attributes.position,S=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(to);S[i*3]=v.x;S[i*3+1]=v.y;S[i*3+2]=v.z;}meshes.push({o,to,back:to.clone().invert(),p,S});});
 const all=f=>{for(const m of meshes)for(let i=0;i<m.S.length;i+=3)f(m.S[i],m.S[i+1],m.S[i+2]);};
 // ── the standing mast that the model hides behind its sail ──
 const masts=[],zAt=(bx,by)=>{const L=[];all((x,y,w)=>{if(Math.abs(y-by)<.40&&Math.abs(x-bx)<.20&&Math.abs(w)<.28)L.push(w);});return L.length?med(L):0;},stand=(m)=>{const [fx,fy,hx,hy]=m;return {a:[fx,fy,zAt(fx,fy+.2)],b:[hx,hy,zAt(hx,hy-.1)],r:clamp((hy-fy)*.017,.045,.10)};};
 for(const m of MAST[id]||[])masts.push(stand(m));const own=x=>masts.reduce((b,m)=>!b||Math.abs(m.a[0]-x)<Math.abs(b.a[0]-x)?m:b,null);for(const q of zones)if(q.k==='brail')masts.push(stand(q.z.slice(6,10)));else q.mast=own((q.z[0]+q.z[1])/2);
 // a slanting yard is seldom straight: how far it bows above the chord
 for(const q of zones)if(q.k==='brail'&&(q.bow=0,['sambuk','galleass','korakora'].includes(id))){const [px,py,qx,qy,cx,cy]=q.z,L=Math.hypot(qx-px,qy-py),ux=(qx-px)/L,uy=(qy-py)/L;let nx=uy,ny=-ux;if((cx-px)*nx+(cy-py)*ny<0){nx=-nx;ny=-ny;}const top=new Array(14).fill(0);all((x,y,w)=>{const s=((x-px)*ux+(y-py)*uy)/L,d=(x-px)*nx+(y-py)*ny;if(s>.12&&s<.88&&d<0&&d>-.75&&Math.abs(w)<1.4){const i=Math.floor(s*14);top[i]=Math.min(top[i],d);}});q.bow=clamp(med(top.map((d,i)=>({d,t:(i+.5)/14})).filter(o=>o.t>.14&&o.t<.86).map(o=>-o.d/(4*o.t*(1-o.t))))-.07,0,.6);}
 // a sail that hangs free of the rest goes to one yard as a whole
 function pieces(m){const S=m.S,n=S.length/3,par=new Int32Array(n),find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i;},seen=new Map(),I=m.o.geometry.index,N=I?I.count:n,at=i=>I?I.getX(i):i;for(let i=0;i<n;i++){const k=Math.round(S[i*3]*2000)+','+Math.round(S[i*3+1]*2000)+','+Math.round(S[i*3+2]*2000),q=seen.get(k);par[i]=q===undefined?i:q;if(q===undefined)seen.set(k,i);}for(let i=0;i<N;i+=3){const r=find(at(i));par[find(at(i+1))]=r;par[find(at(i+2))]=r;}const box=new Map();for(let i=0;i<n;i++){const r=find(i),x=S[i*3],y=S[i*3+1];let e=box.get(r);if(!e)box.set(r,e=[9,-9,9,-9]);e[0]=Math.min(e[0],x);e[1]=Math.max(e[1],x);e[2]=Math.min(e[2],y);e[3]=Math.max(e[3],y);}for(const e of box.values())e.push((e[0]+e[1])/2,(e[2]+e[3])/2);return i=>{const e=box.get(find(i));return e[1]-e[0]<3.2&&e[1]-e[0]>.7&&e[3]-e[2]<2.7&&e[3]-e[2]>.6&&e[2]>.9?e:null;};}
 // ── where every sail vertex goes ──
 let moved=0;for(const m of meshes){m.F=new Float32Array(m.S);m.at=new Float32Array(m.S.length/3);m.kind=new Uint8Array(m.S.length/3);m.zone=new Uint8Array(m.S.length/3);
  const part=YARD[id]?pieces(m):null;
  for(let i=0;i<m.S.length;i+=3){const x=m.S[i],y=m.S[i+1],w=m.S[i+2],n=i/3;for(const [zi,{k,z,bow,mast}] of zones.entries()){
    if(k==='brail'){const [px,py,qx,qy,cx,cy]=z,L=Math.hypot(qx-px,qy-py),ux=(qx-px)/L,uy=(qy-py)/L;let nx=uy,ny=-ux;if((cx-px)*nx+(cy-py)*ny<0){nx=-nx;ny=-ny;}const s=(x-px)*ux+(y-py)*uy,st=clamp(s/L),lift=bow*4*st*(1-st),d=(x-px)*nx+(y-py)*ny+lift;if(d<.10||s<-.25||s>L+.25||Math.abs(w)>(id==='korakora'?2.4:1.25))continue;
     const ex=z[10]??qx,ey=z[11]??qy,side=(ax,ay,bx,by)=>(bx-ax)*(y-ay)-(by-ay)*(x-ax),o=Math.sign((cx-px)*(qy-py)-(cy-py)*(qx-px))||1,H=Math.hypot(cx-px,cy-py),K=Math.hypot(ex-cx,ey-cy)||1;if(side(px,py,cx,cy)*o/H<-.20||side(cx,cy,ex,ey)*o/K<-.16)continue;
     const D=.08+Math.min(.16,d*.075)+.035*Math.sin(s*7),t=clamp(s,.12,L-.12);m.F[i]=px+ux*t+nx*(D-lift);m.F[i+1]=py+uy*t+ny*(D-lift);m.F[i+2]=(id==='korakora'?w:w*.25)+.075*Math.sin(d*9+s*4);}
    else{const [x0,x1,yb,yt]=z,e=part?.(n);if(e&&k==='yard'){if(e[4]<x0||e[4]>x1||e[5]<yb||e[5]>yt)continue;}else if(x<x0||x>x1||y<yb||y>yt)continue;const f=clamp((y-yb)/(yt-yb)),fold=.04*Math.sin(f*22);if(k==='drop'){const h=clamp((yt-yb)*.085,.16,.42);m.F[i+1]=yb-(LOWER[id]||0)+f*h;m.F[i]=mast.a[0]+(x-mast.a[0])*.8+fold;}else{m.F[i+1]=yt-(1-f)*clamp((yt-yb)*.085,.10,.26);m.F[i]=x+fold*.6;m.F[i+2]=w;}}
    m.at[n]=zi/Math.max(1,zones.length);m.zone[n]=zi+1;m.kind[n]=1+['drop','yard','brail'].indexOf(k);moved++;break;}}}
 // Lines and ladders caught between a moving sail and the still hull would be drawn out into flat sheets. They are left out while the sail is in, and plain stays stand instead.
 let cut=0;if(moved)for(const m of meshes){const I=m.o.geometry.index,N=I?I.count:m.p.count,at=i=>I?I.getX(i):i,S=m.S,F=m.F,D=(A,a,b)=>Math.hypot(A[a*3]-A[b*3],A[a*3+1]-A[b*3+1],A[a*3+2]-A[b*3+2]),n=m.p.count,par=new Int32Array(n),find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i;},seen=new Map(),bad=new Set(),torn=new Set();
  for(let i=0;i<n;i++){const k=Math.round(S[i*3]*2000)+','+Math.round(S[i*3+1]*2000)+','+Math.round(S[i*3+2]*2000),q=seen.get(k);par[i]=q===undefined?i:q;if(q===undefined)seen.set(k,i);}
  for(let i=0;i<N;i+=3){const a=at(i),b=at(i+1),c=at(i+2),za=m.zone[a];if(za!==m.zone[b]&&za&&m.zone[b]||za!==m.zone[c]&&za&&m.zone[c]||[[a,b],[b,c],[c,a]].some(([p,q])=>D(F,p,q)>D(S,p,q)*1.5+.16)){bad.add(i);continue;}if(!m.kind[a]&&!m.kind[b]&&!m.kind[c]){const r=find(a);par[find(b)]=r;par[find(c)]=r;}}
  const box=new Map();for(let i=0;i<n;i++){if(m.kind[i])continue;const r=find(i);let e=box.get(r);if(!e)box.set(r,e=[0,9]);e[0]++;e[1]=Math.min(e[1],S[i*3+1]);}
  for(const i of bad)for(const q of [at(i),at(i+1),at(i+2)])if(!m.kind[q]&&box.get(find(q))[0]<700)torn.add(find(q));
  {const pts=new Map();for(let i=0;i<n;i++){if(m.kind[i])continue;const r=find(i);if(box.get(r)[0]>900||box.get(r)[1]<.5)continue;if(!pts.has(r))pts.set(r,[]);pts.get(r).push(i);}
   for(const [r,L] of pts){let a=L[0],b=L[0];for(const i of L){if(S[i*3+1]<S[a*3+1])a=i;if(S[i*3+1]>S[b*3+1])b=i;}const A=[0,1,2].map(k=>S[a*3+k]),D=[0,1,2].map(k=>S[b*3+k]-A[k]),l2=D[0]**2+D[1]**2+D[2]**2;if(D[1]<.45||Math.hypot(D[0],D[2])<.12||S[b*3+1]<1.9)continue;let off=0;for(const i of L){const q=[0,1,2].map(k=>S[i*3+k]-A[k]),t=(q[0]*D[0]+q[1]*D[1]+q[2]*D[2])/l2;off+=Math.hypot(q[0]-D[0]*t,q[1]-D[1]*t,q[2]-D[2]*t);}if(off/L.length<.06+.045*Math.sqrt(l2))torn.add(r);}}
  const keep=[];for(let i=0;i<N;i+=3){const a=at(i),mid=k=>(S[a*3+k]+S[at(i+1)*3+k]+S[at(i+2)*3+k])/3;if(bad.has(i)||!m.kind[a]&&(LOOSE[id]||[]).some(([x0,x1,y0])=>mid(0)>x0&&mid(0)<x1&&mid(1)>y0)||!m.kind[a]&&torn.has(find(a))){cut++;continue;}keep.push(a,at(i+1),at(i+2));}
  m.index=I;m.bare=new T.BufferAttribute(new Uint32Array(keep),1);}
 const group=new T.Group();group.name='arrival-masts';const stays=new T.Group();stays.visible=false;group.add(stays);
 if(moved){const mat=new T.MeshStandardMaterial({color:0x4d3522,roughness:.86});for(const m of masts){const a=new T.Vector3(...m.a),b=new T.Vector3(...m.b),L=a.distanceTo(b);const g=new T.CylinderGeometry(m.r*.72,m.r,L,9,1),o=new T.Mesh(g,mat);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());group.add(o);}const line=new T.MeshStandardMaterial({color:0x8d8273,roughness:.95});for(const m of masts){const h=m.b;for(const e of [-1,1])for(const x of [m.a[0]-.75,m.a[0]-.35]){const q=rail(x,e),a=new T.Vector3(h[0],h[1]-.12,h[2]),b=new T.Vector3(x,q.y-.05,q.z*e),L=a.distanceTo(b),o=new T.Mesh(new T.CylinderGeometry(.013,.013,L,4,1),line);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());stays.add(o);}}boat.add(group);}
 for(const m of meshes){m.was=m.p;m.out=new Float32Array(m.p.count*3);for(let i=0;i<m.p.count;i++){m.out[i*3]=m.p.getX(i);m.out[i*3+1]=m.p.getY(i);m.out[i*3+2]=m.p.getZ(i);}m.now=new T.BufferAttribute(m.out,3);m.now.setUsage(T.DynamicDrawUsage);}
 for(const m of meshes)m.sides=[].concat(m.o.material).map(q=>{const was=q.side;if(moved&&was!==T.DoubleSide){q.side=T.DoubleSide;q.needsUpdate=true;}return [q,was];}); // close up, thin rails and planks need their far faces
 let last=-1;
 // rail height and half breadth of the bare hull at a place along the ship, on one side (+z starboard)
 function rail(at,side){let best=.55,wide=.04,W=.08;
  for(;W<.6;W*=1.9){let n=0,m=.04;all((x,y,w)=>{if(Math.abs(x-at)<W&&y>.2&&y<2.4&&w*side>.04){n++;if(w*side>m)m=w*side;}});if(n>=12){wide=m;break;}} // a slender bow narrows quickly: read it close to the place
  all((x,y,w)=>{if(Math.abs(x-at)<W&&w*side>wide-.12&&y>best&&y<2.4)best=y;});return {y:Math.min(best,2.3),z:wide};}
 function breadth(y0,y1,side){let b=0;all((x,y,w)=>{if(y>=y0&&y<=y1&&w*side>b)b=w*side;});return b;}
 return {id,moved,cut,masts:masts.length,rail,breadth,
  set(k){k=clamp(k);if(!moved||Math.abs(k-last)<.0015)return;last=k;stays.visible=k>.01;for(const m of meshes){m.o.geometry.setIndex(k>.01?m.bare:m.index);if(m.o.geometry.attributes.position!==m.now)m.o.geometry.setAttribute('position',m.now);for(let n=0;n<m.kind.length;n++){if(!m.kind[n])continue;const i=n*3,q=ease((k*1.45-m.at[n]*.45)),h=m.kind[n]===1?ease(q):q;v.set(m.S[i]+(m.F[i]-m.S[i])*q,m.S[i+1]+(m.F[i+1]-m.S[i+1])*h,m.S[i+2]+(m.F[i+2]-m.S[i+2])*q).applyMatrix4(m.back);m.out[i]=v.x;m.out[i+1]=v.y;m.out[i+2]=v.z;}m.now.needsUpdate=true;}},
  dispose(){for(const m of meshes)for(const [q,was] of m.sides)if(q.side!==was){q.side=was;q.needsUpdate=true;}for(const m of meshes)if(m.o.geometry.attributes.position===m.now){m.o.geometry.setAttribute('position',m.was);if(m.bare)m.o.geometry.setIndex(m.index);}boat.remove(group);group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}};
}
