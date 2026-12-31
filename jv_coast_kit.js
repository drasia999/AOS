// Shared coast kit: light runtime copies of already approved originals (assets/coast_kit/runtime_manifest.json).
// Visual only. Nothing here is read by navigation, collision, saves or balance. When a file is
// missing the generator simply keeps its built-in procedural houses and boulders.
import {GLTFLoader} from './vendor/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/three/examples/jsm/libs/meshopt_decoder.module.js';
const REV='vis1';
// s: world units per source unit, turn: yaw that brings the door side to local +z, near: closest allowed distance.
export const KIT={
 thatch:{file:'HY1430_thatchhouse',s:.225,turn:0,atlas:true},store:{file:'HY1430_warehouse',s:.198,turn:0,atlas:true},office:{file:'HY1430_portoffice',s:.235,turn:0,atlas:true},shelter:{file:'HY1430_cargoshelter',s:.205,turn:0,atlas:true},
 lhouse:{file:'SJ-AR01',s:2.55,turn:-Math.PI/2},inn:{file:'AX022',s:1.72,turn:-Math.PI/2,near:16},
 fisher:{file:'SJ-AR02',s:1.72,turn:-Math.PI/2},shop:{file:'AR006',s:1.72,turn:-Math.PI/2},temple:{file:'AX034',s:2.15,turn:-Math.PI/2,near:16},
 brick:{file:'SJ-AR03',s:1.55,turn:-Math.PI/2},granary:{file:'SJ-AR04',s:1.72,turn:-Math.PI/2},
 cliff:{file:'SJ-NT01',s:1,turn:0},strata:{file:'NT015',s:1,turn:0},pine:{file:'NT001',s:1,turn:0,near:14,thin:true},snag:{file:'NT012',s:1,turn:0},reed:{file:'NT013',s:1,turn:0,thin:true},net:{file:'SJ-PW01',s:1.25,turn:Math.PI/2,near:16,thin:true}
};
let job=null;
function atlasMaterial(T,map){const m=new T.MeshStandardMaterial({map,roughness:1,side:T.DoubleSide});m.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 uv1;varying vec2 vCell;').replace('#include <uv_vertex>','#include <uv_vertex>\nvCell=uv1;');
  // every material keeps its own repeating pattern inside one 4x4 atlas: explicit gradients avoid seams between repeats
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vCell;').replace('#include <map_fragment>','vec2 kf=clamp(fract(vMapUv),.02,.98);vec4 kt=textureGrad(map,(floor(vCell+.5)+kf)*.25,dFdx(vMapUv)*.25,dFdy(vMapUv)*.25);diffuseColor*=kt;');
 };m.customProgramCacheKey=()=>'coast-kit-atlas-1';return m;}
export function loadCoastKit(T,{low=false,aniso=2}={}){return job??=(async()=>{const kit={low},loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),base='assets/coast_kit/',tl=new T.TextureLoader();
  const atlas=await tl.loadAsync(base+'HY1430_atlas.webp?v='+REV).then(t=>{t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=aniso;return atlasMaterial(T,t);}).catch(()=>null);
  await Promise.all(Object.entries(KIT).map(async([k,d])=>{if(d.atlas&&!atlas)return;try{const g=await Promise.all([0,1].map(l=>loader.loadAsync(base+d.file+'_lod'+l+'.glb?v='+REV)));const mat=[atlas,atlas];const geo=g.map((x,l)=>{let mesh=null;x.scene.updateMatrixWorld(true);x.scene.traverse(o=>{if(o.isMesh)mesh??=o;});if(!d.atlas)mat[l]=mesh.material;
     // undo the integer quantisation once, so every instance matrix is a plain position/yaw/scale
     const q=mesh.geometry,p=q.attributes.position,a=new Float32Array(p.count*3),v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld).toArray(a,i*3);}q.setAttribute('position',new T.BufferAttribute(a,3));q.computeBoundingBox();q.computeBoundingSphere();q.userData.shared=true;return q;});
    for(const m of mat){if(!d.atlas){m.roughness=1;m.metalness=0;m.side=d.thin?T.DoubleSide:T.FrontSide;if(m.map)m.map.anisotropy=aniso;m.name='coast-kit-'+k;}m.userData.shared=true;}
    const b=geo[0].boundingBox,size=[b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z],side=Math.abs(Math.sin(d.turn))>.5;
    kit[k]={...d,geo,mat,half:[(side?size[2]:size[0])*d.s/2,(side?size[0]:size[2])*d.s/2],height:size[1]*d.s,size};}catch(e){kit.missing=[...(kit.missing||[]),k];}}));
  if(!Object.keys(KIT).some(k=>kit[k]))job=null;
  kit.ready=Object.keys(KIT).filter(k=>kit[k]).length;return kit;})();}
