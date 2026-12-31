/* 세종의 야망 · 해역별 나무 모양 r1 · 2026-12-31 · 비공개 후보 · 짱쌤 from DAOL ACADEMY
 * 그림 전용: 이미 심을 자리가 정해진 나무의 모양과 색만 고른다. 나무 자리, 수, 물길, 충돌, 저장은 바꾸지 않는다.
 * 새 그림 파일은 없다. 기존 잎 그림 세 가지(넓은잎, 솔가지, 야자잎)를 다르게 쌓아 만든다.
 * 넓은 기후대의 대표 수형을 단순하게 나타낸 연출이며 특정 장소의 식생 조사가 아니다. */
import {coastRegionWeights} from './jv_coast_regions.js?v=int2c';
// 모양. leaf: 잎 그림, layers: [높이, 너비, 두께, 기울기](나무 크기의 배수), n: [가까이, 멀리] 한 층의 잎 장수, trunk: [높이, 굵기]
export const TREE_FORMS=Object.freeze({
 oak:{leaf:'broadCard',layers:[[.74,1.32,.78,.42],[1.00,.98,.66,.70]],n:[3,2],trunk:[.80,.085]},
 slim:{leaf:'broadCard',layers:[[.70,.74,.76,.20],[1.10,.56,.66,.24]],n:[3,2],trunk:[1.00,.050]},
 flat:{leaf:'broadCard',layers:[[1.00,1.62,.82,1.20]],n:[5,3],trunk:[1.00,.055]},
 jungle:{leaf:'broadCard',layers:[[.78,.94,.70,.34],[1.24,1.46,.78,.66]],n:[3,2],trunk:[1.22,.070]},
 gum:{leaf:'broadCard',layers:[[.86,.84,.56,.62],[1.24,1.04,.60,.72]],n:[3,2],trunk:[1.22,.050]},
 olive:{leaf:'broadCard',layers:[[.56,1.12,.74,.50]],n:[4,2],trunk:[.46,.085]},
 scrub:{leaf:'broadCard',layers:[[.25,.72,.42,.60]],n:[3,2],trunk:[.22,.040]},
 cypress:{leaf:'pineCard',layers:[[.48,.62,.86,.08],[1.06,.46,.82,.05]],n:[4,3],trunk:[.40,.050]},
 umbrella:{leaf:'pineCard',layers:[[1.04,1.42,.86,1.08]],n:[6,4],trunk:[1.04,.065]},
 spruce:{leaf:'pineCard',layers:[[.36,1.02,.62,.58],[.78,.70,.60,.46],[1.16,.36,.56,.18]],n:[3,2],trunk:[1.08,.055]},
 date:{leaf:'palmCard',layers:[[1.14,.62,.88,.05]],n:[7,4],trunk:[1.12,.070]},
 coco:{leaf:'palmCard',layers:[[1.34,.50,.86,.12]],n:[7,4],trunk:[1.32,.045]}
});
const BARK=0x6a5440,PALE=0xb9ad98,GREY=0x7d7466,RED=0x7a4c36;
// [비율, 모양, 크기 배수, 잎 색 둘, 줄기 색]. 비율은 합쳐서 1이 아니어도 된다.
const MIX={
 bohai:[[5,'slim',1.02,0xe2e2a4,0xccd294,GREY],[3,'oak',.86,0xd6d294,0xe2dcae,BARK],[2,'umbrella',.92,0xd8e0c0,0xf0f2dc,RED]],
 ryukyu:[[4,'coco',.95,0xe8f6d8,0xffffff,GREY],[6,'jungle',.80,0xb6d69a,0xc6e0aa,GREY]],
 lingnan:[[6,'jungle',.92,0xb8d092,0xc8dca4,GREY],[2,'coco',.90,0xe4f2d2,0xffffff,GREY],[2,'slim',.90,0xc4e09a,0xd4e8ae,BARK]],
 annam:[[5,'jungle',.98,0xa8cc88,0xbcd89a,GREY],[5,'coco',1.0,0xdef0ca,0xffffff,GREY]],
 nanyang:[[6,'jungle',1.10,0x94c07c,0xaace8c,GREY],[4,'coco',1.05,0xd8f0c4,0xffffff,GREY]],
 bengal:[[5,'jungle',.92,0xa8c88c,0xbcd49c,GREY],[5,'coco',.98,0xdeeec8,0xfafff0,GREY]],
 coromandel:[[5,'date',1.02,0xe8e8c0,0xfff8dc,GREY],[5,'flat',.86,0xd4d08e,0xe0daa2,BARK]],
 malabar:[[7,'coco',1.10,0xd8f2c0,0xffffff,GREY],[3,'jungle',1.0,0xa0c884,0xb4d696,GREY]],
 gujarat:[[6,'flat',.80,0xdccf94,0xe8dca8,BARK],[4,'date',.92,0xe6dfb4,0xf6eece,GREY]],
 arabia:[[7,'date',1.16,0xc4cc92,0xd8dcaa,BARK],[3,'flat',.86,0xc4bc80,0xd4ca92,BARK]],
 swahili:[[6,'flat',1.08,0xd2ce86,0xe0d898,BARK],[4,'coco',1.0,0xe2f0c8,0xffffff,GREY]],
 madagascar:[[4,'flat',.96,0xccd08a,0xdcda9c,RED],[6,'coco',.92,0xdeecc4,0xfcfff2,GREY]],
 cape:[[7,'scrub',1.15,0xb8c49c,0xccd2ae,GREY],[3,'olive',.90,0xb4c2a0,0xc4ceb0,GREY]],
 namib:[[8,'scrub',.85,0xdccc9c,0xe8d8ae,GREY],[2,'flat',.62,0xd6c690,0xe2d2a2,BARK]],
 guinea:[[7,'jungle',1.18,0x8cb874,0xa2c886,GREY],[3,'coco',1.04,0xd2ecbc,0xf8ffea,GREY]],
 maghreb:[[4,'olive',.98,0xc2ccb0,0xd2d8c2,GREY],[3,'date',.96,0xe4e0b6,0xf4eece,GREY],[3,'scrub',1.0,0xc4c496,0xd4d0a6,BARK]],
 nile:[[8,'date',1.06,0xdcecbc,0xf6fcdc,GREY],[2,'olive',.90,0xb8cc9a,0xc8d6aa,BARK]],
 mediterranean:[[4,'olive',.98,0xc0ccb4,0xd4dcc8,GREY],[3,'cypress',1.08,0xa8bc98,0xbccaa8,BARK],[3,'umbrella',1.04,0xc4d6a2,0xd6e2b4,RED]],
 blacksea:[[6,'oak',.90,0xc8cc8a,0xd8d69c,BARK],[4,'slim',.94,0xd0d694,0xe0e0a6,GREY]],
 atlantic:[[8,'oak',1.02,0xbcd48e,0xcedea0,BARK],[2,'slim',.96,0xc6da98,0xd6e2aa,GREY]],
 baltic:[[7,'spruce',1.08,0x9cb8a4,0xb0c6b2,BARK],[3,'slim',.98,0xd8e29e,0xe6eab4,PALE]],
 caribbean:[[6,'coco',1.06,0xdcf4c6,0xffffff,GREY],[4,'jungle',.86,0xa4cc86,0xb8da98,GREY]],
 mexicogulf:[[5,'coco',.94,0xdeeec4,0xfafff0,GREY],[5,'jungle',.88,0xaecc8c,0xc0d89c,GREY]],
 brazil:[[7,'jungle',1.14,0x96c27a,0xaad08a,GREY],[3,'coco',1.02,0xd8f0c2,0xfcfff0,GREY]],
 eastamerica:[[6,'oak',1.0,0xc8d090,0xd6daa0,BARK],[4,'spruce',.92,0xb4caa6,0xc6d6b4,BARK]],
 perucoast:[[8,'scrub',.92,0xccc0a0,0xdad0b4,GREY],[2,'flat',.60,0xccc494,0xdad0a4,BARK]],
 patagonia:[[6,'scrub',1.05,0xb8bc8e,0xc8c89e,GREY],[4,'slim',.82,0xa8bc88,0xbac898,GREY]],
 pacificnw:[[9,'spruce',1.34,0x90b094,0xa6c0a4,RED],[1,'slim',.96,0xc4d894,0xd4e2a6,PALE]],
 polynesia:[[7,'coco',1.12,0xdaf4c4,0xffffff,GREY],[3,'jungle',.80,0xa0cc82,0xb4da94,GREY]],
 northaustralia:[[8,'gum',.96,0xc8d0ae,0xd8dabc,PALE],[2,'coco',.90,0xe0ecc6,0xfafff0,GREY]],
 southaustralia:[[8,'gum',1.02,0xbcc8a4,0xccd6b2,PALE],[2,'scrub',1.05,0xc0c498,0xd0d2a8,GREY]]
};
const TOTAL={};for(const [id,m] of Object.entries(MIX))TOTAL[id]=m.reduce((a,q)=>a+q[0],0);
const near2=[];
/** 그 자리의 해역 나무. 이미 완성된 조선·일본·중국 동남(claimed)과 구역 밖은 null을 돌려 기존 나무를 그대로 쓴다. roll1, roll2: 0~1 */
export function regionalTree(regions,lo,la,claimed,roll1,roll2){
 if(!regions)return null;const w=coastRegionWeights(regions,lo,la,claimed,near2);if(!(roll1<w))return null;
 let r=w>0?roll1/w:0,k=0;while(k<near2.length-1&&r>=near2[k]){r-=near2[k];k++;}
 const mix=MIX[regions[k].id];if(!mix)return null;let q=roll2*TOTAL[regions[k].id];for(const m of mix){if(q<m[0])return m;q-=m[0];}return mix[mix.length-1];}
/** 고른 나무를 놓는다. put은 해안 장면의 묶음 그리기 함수이다. */
export function plantRegionalTree(look,{x,h,z,s,a,detail,put}){const [,form,size,c0,c1,bark]=look,f=TREE_FORMS[form],S=s*size,n=f.n[detail?0:1];let cards=0;
 put('trunk',x,h+S*f.trunk[0]*.5,z,f.trunk[1]*S,f.trunk[0]*S,f.trunk[1]*S*1.06,bark,a,.03);
 f.layers.forEach(([y,w,t,tilt],i)=>{const full=f.leaf==='palmCard',arc=full||tilt>.9?Math.PI*2:Math.PI;for(let d=0;d<n;d++){const q=a+d*arc/n+i*.53,push=tilt>.9&&!full?S*w*.20:0;
  put(f.leaf,x+Math.sin(q)*push,h+S*(y+.025*(d%2)),z+Math.cos(q)*push,w*S,t*S,full?t*S:1,d%2?c1:c0,q,tilt);cards++;}});
 return cards;}
