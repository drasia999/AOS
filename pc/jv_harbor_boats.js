// Harbour boats r2 (2027-01-01). 짱쌤 from DAOL ACADEMY
// Moored craft made from ship models the game already owns, sails down, reduced to about 3,000 triangles. No new or bought model.
// Loaded only near a finished harbour; without them the earlier plain hulls are shown.
import {GLTFLoader} from '../vendor/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/three/examples/jsm/libs/meshopt_decoder.module.js';
export const MOORED={joseon:['jounseon','hyeopseon'],japan:['kobaya','kobaya'],ming:['fuchuan',null],malay:['jong','prau'],gulf:['sambuk','dhow'],norse:['cog',null],venice:['galley','caravel'],swahili:['dhow','dhow'],malabar:['sambuk','dhow']}; // [larger, smaller]
const EAST=['jounseon','hyeopseon','kobaya','fuchuan'],jobs={},out={};
// Each coast fetches only its own boats.
export function loadHarborBoats(T,styles=[]){const want=new Set(styles.flatMap(s=>EAST.includes(MOORED[s]?.[0])?EAST:(MOORED[s]||[]).filter(Boolean)));return (async()=>{const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 await Promise.all([...want].map(id=>jobs[id]??=(async()=>{try{const root=(await loader.loadAsync('assets/harbor3d/boats/moored_'+id+'.glb?v=1')).scene;root.updateMatrixWorld(true);let mesh=null;root.traverse(o=>{if(o.isMesh)mesh=o;});if(!mesh)return;
  const g=new T.BufferGeometry(),v=new T.Vector3(),n=new T.Matrix3().getNormalMatrix(mesh.matrixWorld),src=mesh.geometry,N=src.attributes.position.count,P=new Float32Array(N*3),Q=new Float32Array(N*3),U=new Float32Array(N*2);
  for(let i=0;i<N;i++){v.fromBufferAttribute(src.attributes.position,i).applyMatrix4(mesh.matrixWorld);P.set([v.x,v.y,v.z],i*3);v.fromBufferAttribute(src.attributes.normal,i).applyMatrix3(n).normalize();Q.set([v.x,v.y,v.z],i*3);U[i*2]=src.attributes.uv.getX(i);U[i*2+1]=src.attributes.uv.getY(i);}
  // KHR_texture_transform is baked into the coordinates so one plain material will do
  const map=mesh.material.map;if(map){map.updateMatrix();const e=map.matrix.elements;for(let i=0;i<N;i++){const a=U[i*2],b=U[i*2+1];U[i*2]=e[0]*a+e[3]*b+e[6];U[i*2+1]=e[1]*a+e[4]*b+e[7];}map.offset.set(0,0);map.repeat.set(1,1);map.rotation=0;map.updateMatrix();}
  g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(Q,3));g.setAttribute('uv',new T.BufferAttribute(U,2));g.setIndex(src.index);g.computeBoundingBox();g.computeBoundingSphere();g.userData.shared=true;
  let beam=0;for(let i=0;i<N;i++)if(P[i*3+1]>-.4&&P[i*3+1]<1.5)beam=Math.max(beam,Math.abs(P[i*3+2]));
  const mat=new T.MeshStandardMaterial({map,roughness:.88,metalness:0,side:T.DoubleSide});mat.name='harbor-boat-'+id;mat.userData.shared=true;out[id]={id,geo:g,mat,half:4.35,beam,tris:src.index.count/3};src.dispose();mesh.material.dispose();}catch(e){console.warn('Moored boat unavailable; plain hull shown',id,e);}})()));
 return out;})();}
