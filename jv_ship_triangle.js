/* 삼각돛 모양 만들기: 삼각돛 원화가 없는 배 18척에서, 읽어 온 모형의 돛만 위로 갈수록 좁힌다.
   그림만 바꾼다. 배 파일·능력치·저장·판정은 건드리지 않는다. 선체와 돛대, 돛 아래쪽 폭은 그대로다.
   좌표는 배 기준(뱃머리 +x, 위 +y, 배 길이 8.7, 바닥 -.62). 돛 하나 = [x 뒤, x 앞, 돛 아래 y, 돛 위 y]. */
const TOP=.12,MAST=.13,FADE=.35;
export const TRIANGLE_SAILS=Object.freeze({
 panokseon:[[-1.9,.4,2.5,5.8],[1.6,3.4,2.25,5.8]],
 maengseon:[[-2.6,-.4,2.25,5.6],[.8,2.7,1.9,5.75]],
 byeongseon:[[-.9,1.2,2,5.05]],
 atakebune:[[-1.45,.3,2.9,5.6],[1.7,3.3,2.25,5.25]],
 shuinsen:[[-1.9,.2,1.75,5.25],[1.1,3,1.25,4.5]],
 shachuan:[[-1.3,1.5,1.75,7.7],[2.3,3.8,1.75,5.25]],
 guangchuan:[[-1.9,.6,2,6.2],[1.3,3.4,1.75,5.2]],
 baochuan:[[-4.5,-3.6,2.7,4.3],[-3.5,-2.4,2.5,4.7],[-2.2,-.7,1.75,5.5],[-.5,1,1.5,5.75],[1.2,2.5,1.25,5],[2.7,3.8,1.75,4]],
 jong:[[-2.6,-1.4,2,4.2],[-.9,.6,1.5,4.9],[.8,1.9,1.25,4.2],[2.2,3.4,1.25,3.5]],
 cog:[[-2.9,1.2,1.9,6.6]],
 cheolli:[[-3.4,-1.9,2.25,5],[-1.4,.4,2,6],[1.1,2.8,2,5.4]],
 pinnace:[[0,2.05,2.7,5.1]],
 carrack:[[-3.6,-1.9,2.5,4.7],[-1,1,1.4,5.5],[1.4,3.2,1.75,4.5]]
});
/* 돛이 배 길이 방향으로 펴진 서양 배: 돛대마다 겹겹이 쌓인 돛 전체를 위로 갈수록 좁힌다. 돛대 하나 = [x, 맨 아래 돛 끝 y, 맨 위 돛 끝 y, (있으면) 앞 돛대와의 경계 x]. */
export const STACK_SAILS=Object.freeze({
 galleon:[[-2.2,2.25,5.43,-1.2],[-.67,2.8,6.3],[1.45,1.35,5.45]],
 fluyt:[[-2.5,2.1,5.25],[-.17,1.3,6.45],[1.74,1.85,5.15]],
 indiaman:[[-2.8,2.2,5.65],[-1.5,2,6.95],[.95,1.85,6.55]],
 frigate:[[-2.56,1.3,4.98],[-.79,1.25,6.1],[1.24,1.2,5.65]],
 shipofline:[[-2.7,2.2,6.25],[-1.85,2,7.17,0],[1,1.65,6.4]]
});
/* [선미 장식을 건드리지 않을 x, 조각째 다룰 돛의 최대 폭] */
const STACK_EDGE={galleon:[-3.4,3.1],indiaman:[-3.75,3.9],shipofline:[-3.86,3.9]};
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
export const madeTriangle=id=>has(TRIANGLE_SAILS,id)||has(STACK_SAILS,id);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
/** 폭 배율: 돛 밖은 1, 돛 아래 끝 1, 위 끝 TOP */
export function sailWidth(rows,x,y){let k=1;for(const [x0,x1,y0,y1] of rows){if(y<=y0)continue;const near=1-ease(Math.max(x0-x,x-x1,0)/FADE);if(near<=0)continue;k=Math.min(k,1-(1-TOP)*clamp((y-y0)/(y1-y0),0,1)*near);}return k;}
/** 읽은 모형 g의 돛 폭을 좁힌다. 맞는 배가 아니거나 모양을 못 읽으면 false (모형은 그대로). */
export function shapeTriangle(T,g,id,yawDegrees=0){
 // 이미 돌리거나 키운 묶음 안에 있어도 배 자체의 좌표로 계산하도록 잠시 떼어 놓는다.
 const up=g.parent;g.parent=null;try{return shapeAlone(T,g,id,yawDegrees);}finally{g.parent=up;g.updateWorldMatrix(true,true);}
}
function shapeAlone(T,g,id,yawDegrees){
 if(!madeTriangle(id))return false;const rows=TRIANGLE_SAILS[id],masts=STACK_SAILS[id],[stern,piece]=STACK_EDGE[id]||[-9,3.9];g.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(g),s=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3()),k=8.7/Math.max(s.x,s.y,s.z);if(!Number.isFinite(k)||!(k>0))return false;
 const ship=new T.Matrix4().makeRotationY((s.z>s.x?Math.PI/2:0)+(Number(yawDegrees)||0)*Math.PI/180).multiply(new T.Matrix4().makeTranslation(-c.x*k,-box.min.y*k-.62,-c.z*k)).multiply(new T.Matrix4().makeScale(k,k,k));
 const jobs=[],v=new T.Vector3();let moved=0;
 g.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||!o.geometry?.attributes?.position)return;
  const p=o.geometry.attributes.position,to=ship.clone().multiply(o.matrixWorld),back=to.clone().invert(),out=new Float32Array(p.count*3),mast=masts&&mastOf(T,o.geometry,to,masts,piece);let n=0;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const lx=v.x,ly=v.y,lz=v.z;v.applyMatrix4(to);
   if(mast){const m=masts[mast[i]],w=!m?1:Math.min(mast.bit[i]?.2:1,1-(1-TOP)*clamp((v.y-m[1])/(m[2]-m[1]),0,1));if(w<1&&v.x<3.25&&v.x>stern&&Math.abs(v.x-m[0])>MAST){const d=v.x-m[0];v.x=m[0]+Math.sign(d)*(MAST+(Math.abs(d)-MAST)*w);v.applyMatrix4(back);n++;}else v.set(lx,ly,lz);out[i*3]=v.x;out[i*3+1]=v.y;out[i*3+2]=v.z;continue;}
   const r=Math.abs(v.z),w=r>MAST?sailWidth(rows,v.x,v.y):1;
   if(w<1){v.z=Math.sign(v.z)*(MAST+(r-MAST)*w);v.applyMatrix4(back);n++;}else v.set(lx,ly,lz);out[i*3]=v.x;out[i*3+1]=v.y;out[i*3+2]=v.z;}
  if(n){jobs.push([o,out]);moved+=n;}});
 if(!moved)return false;
 for(const [o,out] of jobs){o.geometry.setAttribute('position',new T.Float32BufferAttribute(out,3));o.geometry.computeBoundingSphere();o.geometry.computeBoundingBox();}
 return moved;
}
/** 꼭짓점마다 어느 돛대의 돛인지. 따로 떨어진 돛은 조각째, 선체와 붙은 부분은 가까운 돛대로 정한다.
    bit = 돛에서 떨어져 나온 작은 부스러기: 좁힌 돛 밖에 뜨지 않게 돛대 곁으로 모은다. */
function mastOf(T,geometry,to,masts,piece){
 const p=geometry.attributes.position,I=geometry.index,n=p.count,X=new Float32Array(n),Y=new Float32Array(n),par=new Int32Array(n),seen=new Map(),v=new T.Vector3(),find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i;};
 const edge=j=>masts[j][3]??(masts[j][0]+masts[j+1][0])/2,last=masts.length-1,near=(x,y)=>{let b=0;while(b<last&&x>edge(b))b++;if(y>masts[b][2]+.35){let c=-1;for(let j=0;j<=last;j++)if(y<=masts[j][2]+.6&&(c<0||Math.abs(x-masts[j][0])<Math.abs(x-masts[c][0])))c=j;if(c>=0&&Math.abs(x-masts[c][0])<2)b=c;}return b;};
 for(let i=0;i<n;i++){v.fromBufferAttribute(p,i).applyMatrix4(to);X[i]=v.x;Y[i]=v.y;const k=Math.round(v.x*2000)+','+Math.round(v.y*2000)+','+Math.round(v.z*2000),q=seen.get(k);par[i]=q===undefined?i:q;if(q===undefined)seen.set(k,i);}
 const count=I?I.count:n,at=i=>I?I.getX(i):i;for(let i=0;i+2<count;i+=3){const a=find(at(i));par[find(at(i+1))]=a;par[find(at(i+2))]=a;}
 const box=new Map();for(let i=0;i<n;i++){const r=find(i);let e=box.get(r);if(!e)box.set(r,e=[9,-9,9,-9]);if(X[i]<e[0])e[0]=X[i];if(X[i]>e[1])e[1]=X[i];if(Y[i]<e[2])e[2]=Y[i];if(Y[i]>e[3])e[3]=Y[i];}
 const out=new Uint8Array(n);out.bit=new Uint8Array(n);for(let i=0;i<n;i++){const e=box.get(find(i));if(e[1]-e[0]<.6&&e[3]-e[2]<.6&&e[2]>3)out.bit[i]=1;const own=e[1]-e[0]<piece&&e[2]>.6;out[i]=own&&e[0]>masts[last][0]+.75&&e[1]>3.3?255:own?near((e[0]+e[1])/2,(e[2]+e[3])/2):near(X[i],Y[i]);}return out;
}
