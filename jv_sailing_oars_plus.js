// Visual-only rowing for the six vessels whose committed model carries frozen oars.
// Original GLB files stay untouched: the frozen blades are left out of an in-memory index copy, and
// moving oars take their place. Coordinates: boat space (bow +X, up +Y, 8.7 units long, waterline y = -.12).
import * as T from './vendor/three/build/three.module.js';
export const WATERLINE=-.12;
const row=(xs,y,z)=>xs.map(x=>[x,y,z]);
export const OAR_PLUS=Object.freeze({
 byeongseon:{length:1.42,width:1.15,stations:row([-2.55,-1.99,-1.42,-.86,-.28,.27,.82,1.36,1.88],.42,1.22),cut:{tip:[-.17,-.52,2.2],r:.21}},
 geobukseon:{length:1.62,width:1.3,stations:row([-1.86,-1.25,-.62,.02,.63,1.24,1.82],.16,1.50),cut:{tip:[0,-.04,2.3],r:.20,from:.12}},
 kobaya:{length:1.48,width:.95,stations:row([-2.03,-1.53,-1.03,-.51,-.01,.50,1.03,1.63],.30,.80),cut:{tip:[-.28,-.27,2.15],r:.15}},
 galley:{length:1.55,width:.95,stations:row([-1.98,-1.65,-1.30,-.94,-.40,-.02,.27,.58,.92,1.27,1.64,2.03],.09,.80),cut:{tip:[-.05,-.5,2.27],r:.20}},
 galleass:{length:1.32,width:.9,stations:row([-3.32,-3.0,-2.67,-2.33,-2.0,-1.66,-1.33,-1.0,-.68,-.32,.0,.36,.70,1.05,1.38],.26,.78),cut:{tip:[-.05,-.6,1.72],r:.16}},
 // The committed korakora hull lies 32.4 degrees across its own axis; the visual pivot is turned back so it sails bow first.
 korakora:{yaw:-32.4,length:1.50,width:1.0,stations:row([-1.30,-.84,-.32,.17,.65,1.15],.28,.94),cut:{r:.15,from:.16,measured:[[[0.64,.30,-1.01],[0.45,-.45,-2.26]],[[0.13,.30,-1.05],[-0.08,-.45,-2.24]],[[-0.4,.30,-1.05],[-0.59,-.45,-2.24]],[[-0.94,.30,-1.03],[-1.08,-.45,-2.22]],[[-1.46,.30,-1.03],[-1.52,-.45,-1.94]],[[1.2,.30,-0.99],[1.15,-.45,-2.05]],[[1.49,.30,0.66],[1.45,-.45,2.04]],[[1.11,.30,0.7],[0.99,-.45,2.04]],[[0.66,.30,0.72],[0.45,-.45,2.07]],[[0.21,.30,0.75],[-0.02,-.45,2.04]],[[-0.25,.30,0.77],[-0.56,-.45,2.02]],[[-0.74,.30,0.78],[-1.03,-.45,2.03]],[[-1.19,.30,0.76],[-1.48,-.45,1.74]]]}}
});
export function visualYawFix(id){return (OAR_PLUS[id]?.yaw||0)*Math.PI/180;}
// Capsules (root -> tip) of the frozen oars in boat space.
export function frozenOars(id){const s=OAR_PLUS[id];if(!s||!s.cut.tip)return s?.cut.measured||[];const out=[];for(const [x,y,z] of s.stations)for(const m of [-1,1])out.push([[x,y,z*m],[x+s.cut.tip[0],s.cut.tip[1],s.cut.tip[2]*m]]);return out;}
export function stripFrozenOars(mesh,toBoat,id,caps=frozenOars(id)){
 const s=OAR_PLUS[id],g=mesh.geometry,ix=g.index,p=g.getAttribute('position');if(!s||!ix||!caps.length)return 0;
 const r=s.cut.r,from=s.cut.from??.10,hit=new Uint8Array(p.count),v=new T.Vector3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(toBoat);for(const [a,b] of caps){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],t=((v.x-a[0])*dx+(v.y-a[1])*dy+(v.z-a[2])*dz)/(dx*dx+dy*dy+dz*dz);if(t<from||t>1.12)continue;const c=Math.min(t,1),q=Math.hypot(v.x-a[0]-dx*c,v.y-a[1]-dy*c,v.z-a[2]-dz*c);if(q<r*(.55+.6*c)){hit[i]=t>.32?2:1;break;}}}
 const keep=[];let cut=0;for(let i=0;i<ix.count;i+=3){const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2);if((hit[a]&&hit[b]&&hit[c])||hit[a]===2||hit[b]===2||hit[c]===2){cut++;continue;}keep.push(a,b,c);}
 if(!cut||cut*3>ix.count*.22)return 0;           // never remove more than the blades can account for
 g.setIndex(keep);return cut;
}
const RINGS=[[0,.030,.030],[.05,.034,.034],[.56,.030,.030],[.70,.030,.028],[.76,.062,.024],[.93,.085,.018],[.985,.052,.014],[1,.012,.010]];
export function oarPose(ph,amount,rootY,length){
 // Drive: blade immersed while it travels aft; recovery: clear of the sea while it travels forward.
 const sweep=-.30*(1-amount)+amount*(.04+.38*Math.cos(ph)),tip=(WATERLINE+.20)*(1-amount)+amount*(WATERLINE+.055-.195*Math.sin(ph)),dy=Math.max(-.86,Math.min(.5,(tip-rootY)/length));
 const flat=Math.sqrt(Math.max(.05,1-dy*dy));return [Math.sin(sweep)*flat,dy,Math.cos(sweep)*flat];
}
export function oarRigPlus(id){
 const s=OAR_PLUS[id];if(!s)return null;
 const pos=[],idx=[];for(const [u,w,h] of RINGS)for(let k=0;k<8;k++){const a=2*Math.PI*k/8;pos.push(u*s.length,h*Math.sin(a),-w*s.width*Math.cos(a));}
 for(let j=0;j<RINGS.length-1;j++)for(let k=0;k<8;k++){const a=j*8+k,b=j*8+(k+1)%8;idx.push(a,b,b+8,a,b+8,a+8);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
 const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color:0xa8834f,roughness:.82}),s.stations.length*2);mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.name='jv-moving-oars';
 const group=new T.Group();group.add(mesh);const ax=new T.Vector3(1,0,0),d=new T.Vector3(),q=new T.Quaternion(),m=new T.Matrix4(),o=new T.Vector3(),one=new T.Vector3(1,1,1);let amount=0,phase=0;
 function pose(p,a){let n=0;s.stations.forEach(([x,y,z],j)=>{for(const side of [1,-1]){const [u,v,w]=oarPose(2*Math.PI*(p+j*.012),a,y,s.length);d.set(u,v,w*side).normalize();q.setFromUnitVectors(ax,d);o.set(x,y,z*side);m.compose(o,q,one);mesh.setMatrixAt(n++,m);}});mesh.instanceMatrix.needsUpdate=true;}
 function update(dt,moving){const target=moving?1:0;if(!target&&amount===0)return;amount+=(target-amount)*Math.min(1,dt*(moving?4:3));if(Math.abs(target-amount)<.002)amount=target;phase=(phase+dt*.62*amount)%1;pose(phase,amount);}
 pose(0,0);return {group,mesh,update,pose,boatSpace:true,get state(){return {phase,amount,count:s.stations.length*2};}};
}
