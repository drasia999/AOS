/* Original fictional legendary vessels; native asset proof is a separate release gate.
 * Modern exterior is an admin-only nonfunctional sandbox display, never a game ship. */
(()=>{'use strict';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),arr=x=>Array.isArray(x)?x:[],ADMIN='cheongung_admin';
const specs=Object.freeze({
 changhaeseong:Object.freeze({id:'changhaeseong',ko:'창해성 (전설)',year:'상상의 전설 선박',fut:0,role:'군',spd:4,turn:3,up:5,hull:14,cargo:6,crew:9,guns:7,slots:8,cost:24,requirement:'해전 승리 10회',desc:'방어형 전설함. 창해 방벽포, 방패 세우기, 받는 선체 피해 −15%·갈고리 확률 −20%. 느린 이동과 큰 선원 부담.'}),
 byeolgil:Object.freeze({id:'byeolgil',ko:'별길 (전설)',year:'상상의 전설 선박',fut:0,role:'탐',spd:11,turn:10,up:10,hull:6,cargo:4,crew:4,guns:3,slots:6,cost:22,requirement:'지리 명승지 8곳 발견',desc:'기동형 전설함. 별빛 정밀포, 바람 잡기, 적 명중 −15%·자신 명중 +5%. 낮은 내구와 화물칸.'}),
 manpung:Object.freeze({id:'manpung',ko:'만풍 (전설)',year:'상상의 전설 선박',fut:0,role:'상',spd:8,turn:5,up:8,hull:8,cargo:12,crew:5,guns:4,slots:7,far:.70,cost:24,requirement:'서로 다른 항구 20곳 방문',desc:'함대 지원형 전설함. 만풍 파장포, 깃발 신호, 선원 피해 −15%. 단독 식량·물 소모 −30%, 보선보다 작은 짐칸.'})
});
function isLegend(id){return own(specs,id)}
function isReserved(id){return id===ADMIN||isLegend(id)}
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
function media(id){const d=window.JVLEGEND_MEDIA?.[id];if(!isReserved(id)||!d||d.verified!==true||!Number.isFinite(d.yawDegrees)||Math.abs(d.yawDegrees)>360)return null;
 const expected={glb:`assets/ships/models/${id}.glb`,top:`assets/ships/jv_ship_${id}_top.webp`,side:`assets/ships/jv_ship_${id}_side.webp`,...(id===ADMIN?{}:{battle:`assets/ships/naval-25d/jv_ship_${id}_25d.webp`})};
 if(!Object.entries(expected).every(([k,p])=>d[k]?.file===p&&hash(d[k].sha256)))return null;
 if(id!==ADMIN&&!['square','triangle','mixed'].includes(d.rig))return null;return d;}
function ready(id){return !!media(id)}
function rows(){return Object.values(specs).filter(s=>ready(s.id)).map(({cost,requirement,desc,...data})=>({...data}));}
function offers(){return Object.values(specs).filter(s=>ready(s.id));}
function rig(id){const d=media(id);return isLegend(id)&&d?{native:d.rig,alternates:{}}:null;}
function allRecords(s){return [...(Array.isArray(s?.fleet)?s.fleet:(s?.ship?[{id:s.ship}]:[])),...arr(s?.dock),...arr(s?.sgShip),...arr(s?.fl).flatMap(f=>arr(f?.sh))];}
function count(s,id){return allRecords(s).filter(x=>(typeof x==='string'?x:x?.id)===id).length;}
function rigLabel(id){return {square:'사각돛',triangle:'삼각돛',mixed:'혼합돛'}[rig(id)?.native]||'기본 돛';}
function requirement(id,s,geoFound,ports){if(!isLegend(id))return '';if(!ready(id))return '원화/모델 검증 대기';
 if(id==='changhaeseong'&&!(Number.isInteger(s?.navy?.win)&&s.navy.win>=10))return specs[id].requirement+' 필요';
 if(id==='byeolgil'&&!(Number.isInteger(geoFound)&&geoFound>=8))return specs[id].requirement+' 필요';
 if(id==='manpung'){const n=new Set(arr(s?.seenPorts).filter(i=>Number.isInteger(i)&&ports?.[i]&&ports[i].kind!=='find')).size;if(n<20)return specs[id].requirement+' 필요';}return '';}
function tokenReason(id,s,geoFound,ports){if(!isLegend(id))return id===ADMIN?'관리자 전용 연출 모형':'';if(s?.questToken?.redeemed?.['ship:'+id]||count(s,id)>0)return '이미 교환했어요 (한 척 한정)';return requirement(id,s,geoFound,ports);}
function validateSave(s){if(!s||typeof s!=='object')return false;if(s.ship===ADMIN||count(s,ADMIN)>0)return false;
 for(const id of Object.keys(specs)){const n=count(s,id);if(arr(s.sgShip).some(x=>(typeof x==='string'?x:x?.id)===id))return false;if((s.ship===id||n>0)&&(!ready(id)||n!==1||s.questToken?.redeemed?.['ship:'+id]!==1))return false;
  if(n&&allRecords(s).some(x=>x?.id===id&&((x.sailRig==='triangle')!==(rig(id)?.native==='triangle'))))return false;}
 return true;}
function adminEntry(){return `<section class="pcard" data-legend-admin-test><b>청궁 · 관리자 전용 시험 선박</b><p><small>게임 저장·편대·전투에 들어가지 않는 가상의 비기능성 외관입니다. 독립 시험 항해와 빛·물결 연출만 가능합니다.</small></p><button type="button" class="btn main" data-admlegendpreview="${ADMIN}" ${ready(ADMIN)?'':'disabled'}>${ready(ADMIN)?'시험 선박 얻기 · 별도 화면':'실제 모델 검증 대기'}</button></section>`;}
async function openAdmin(isAdmin){if(typeof isAdmin!=='function'||!isAdmin()||!ready(ADMIN))return false;try{const m=await import('./jv_legend_admin_preview.js?v=1');if(!isAdmin())return false;return m.openAdminPreview({isAdmin,media:media(ADMIN)});}catch(e){console.warn('Admin-only visual preview unavailable',e);return false;}}
window.JVLEGENDSHIPS=Object.freeze({ADMIN,specs,isLegend,isReserved,media,ready,rows,offers,rig,rigLabel,count,requirement,tokenReason,validateSave,adminEntry,openAdmin});
})();
