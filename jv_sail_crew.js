/* 「세종의 야망」 항해 지휘 — 기함 항해사(없으면 주인공 겸임)의 능력·숙련·특성을 항해 속도에 잇는다.
   특성 설명문(jv_traits.js)에 적힌 수치를 그대로 쓴다. 저장값은 만들거나 바꾸지 않는다. */
(()=>{
'use strict';
const S=()=>window.JV?.S;
// BASE 이하는 보정 0(불이익 없음), 1점마다 +0.8%, 능력만으로 최대 +36%.
// 특성을 겹쳐도 두 상한을 함께 지킨다: ① 더하는 보정은 +52%까지 ② 항해사가 줄여 주는 시간은 「주인공 혼자 지휘할 때」의 30%까지(속도 1÷0.7배).
// 배·돛·장비·기술·바람·선원 수·피로의 기초 계산은 그대로 두고 그 위에 더한다.
const BASE=50,PER=.008,SKILL_MAX=.36,TOTAL_MAX=.52,ALONE=.85,ROOM=1/.7;
const WIND=[[0,0],[.05,.15],[.10,.30],[.15,.50]],STORM=[0,.2,.4,.6];
// 「물길 안내」의 고향 해역: 인물 소개의 첫머리 나라 → 해역 번호
const HOME=[[/^조선|경강|제주/,[1]],[/^일본|아마노|하카타/,[2,17,27]],[/^류큐/,[4]],[/^명|복건|천주/,[3,4,5,6]],[/^대월/,[6,7]],
 [/캘리컷|말라바르/,[10,11]],[/^남양/,[7,8,9]],[/^아라비아|아덴|예멘/,[11,21]],[/^지중해/,[15]],[/베르겐|발트해/,[14,22]],[/클루 만/,[14,22]],
 [/포르투갈|엔리케|리스본/,[13,14]],[/샘물 만|얕은물|히스파니올라/,[16]]];
const HOME_ID={akane:[2,17,27],haeram:[1],lin:[3,4,5,6],gileanes:[13,14],niccolo:[15],graceomalley:[14,22],wx_australia:[20],wx_brazil:[23],wx_japan:[2,27],
 f_ambush_joseon_seoyunha:[1],f_ambush_ryukyu_kana:[4]};
function home(w){const id=w==='hero'?S()?.hero:w;if(HOME_ID[id])return HOME_ID[id];const t=window.JVCOMP?.C?.[id]?.who||'';for(const [r,v] of HOME)if(r.test(t))return v;return [];}
let tc=new Map(),owner=null;
function traits(w){const s=S();if(!s||!window.JVTR)return [];if(owner!==s||tc.size>60){tc.clear();owner=s;}
 const key=w+'|'+s.hero+'|'+(w==='hero'?(s.traits||[]).join():(s.ctr?.[w]||[]).join())+'|'+(s.tlearn||[]).length;
 let v=tc.get(key);if(!v){try{v=JVTR.list(w).filter(x=>!x[2]).map(x=>x[0]);}catch(e){return [];}tc.set(key,v);}return v;}
const lvOf=(list,k)=>list.reduce((m,t)=>{const x=new RegExp('^'+k+'([123])$').exec(t);return x?Math.max(m,+x[1]):m;},0);
const has=t=>officers().some(w=>traits(w).includes(t));
function skill(w){const s=S();const p=w==='hero'?(s.skill||window.JVCHAR?.HSK?.[s.hero]||{}):(s.cskill?.[w]||window.JVTR?.compSkill?.(w)||{});return (Number(p.nav)||0)/10+(window.JVITEM?(JVITEM.skB(w).nav||0):0);}
function score(w){return ((window.JVSTAT?JVSTAT.st(w)[2]:60)+skill(w))/2;}
function posted(k){const s=S(),w=s?.fleet?.[0]?.posts?.[k];if(!w||w==='hero')return null;const m=(s.party||[]).find(x=>x.id===w);return m&&!m.home&&!m.fl&&window.JVCOMP?.C?.[w]?w:null;}
function officers(){return ['hero',posted('nav')].filter(Boolean);}
const ZERO={who:'hero',alone:true,v:0,skill:0,wind:0,home:0,speed:0,head:0,solo:0,soloHead:0,capped:false};
// 배 장비·기술 보정의 합. 항해사 보정은 여기에 더한다(곱하지 않음).
const gear=()=>{const s=S();let b=0;try{b=(window.JV.FS()?.spdB||0)+(window.JVTECH?JVTECH.spdAdd(s.sea):0);}catch(e){}return b;};
const skillB=v=>Math.min(SKILL_MAX,Math.max(0,v-BASE)*PER);
function places(list){const s=S();let w=0,h=0;for(const o of list){const t=traits(o);w=Math.max(w,lvOf(t,'wind'));
  if(t.includes('pilot')&&home(o).includes(s.sea))h=Math.max(h,.10);if(t.includes('u_majid')&&s.sea>=10&&s.sea<=12)h=Math.max(h,.15);}return {w,h};}
function calc(){const s=S();if(!s?.fleet?.length)return ZERO;
 const nav=posted('nav'),mine=score('hero')*ALONE,theirs=nav?score(nav):-1,lead=theirs>=mine?nav:'hero',v=Math.max(mine,theirs);
 const sk=skillB(v),{w,h}=places(officers()),me=nav?places(['hero']):{w,h};
 const solo=Math.min(TOTAL_MAX,skillB(mine)+WIND[me.w][0]+me.h),raw=sk+WIND[w][0]+h,b=gear(),speed=Math.min(raw,TOTAL_MAX,(1+b+solo)*ROOM-1-b);
 return {who:lead,alone:!nav,v:Math.round(v),skill:sk,wind:WIND[w][0],home:h,speed,head:WIND[w][1],solo,soloHead:WIND[me.w][1],capped:raw>speed+1e-9,gear:b};}
// 맞바람 덕까지 합쳐도 30% 상한을 넘지 않게, 맞바람 계수의 위쪽 한계를 준다. loss(x)=맞바람 손해를 x만큼 덜었을 때의 바람 계수.
function headFactor(loss){const c=calc(),f=loss(c.head);if(!c.head)return f;return Math.min(f,loss(c.soloHead)*ROOM*(1+c.gear+c.solo)/(1+c.gear+c.speed));}
const nm=w=>w==='hero'?(window.JV.HEROES.find(h=>h.id===S().hero)?.ko||'주인공'):(window.JVCOMP?.C?.[w]?.ko||w);
const pct=x=>'+'+Math.round(x*100)+'%';
// 1° = 60해리. S.spd는 하루에 가는 위도 각도이므로 ×60÷24 = 노트
const knots=d=>(Math.max(0,Number(d)||0)*2.5).toFixed(1);
function line(){const c=calc(),p=[];if(c.skill>=.005)p.push('실력 '+pct(c.skill));if(c.wind)p.push('바람 특성 '+pct(c.wind));if(c.home)p.push('아는 물길 '+pct(c.home));if(c.head)p.push('맞바람 손해 −'+Math.round(c.head*100)+'%');if(c.capped)p.push('최대치');
 const cut=Math.round((1-(1+c.gear)/(1+c.gear+c.speed))*100);
 return '항해 지휘 '+nm(c.who)+(c.who==='hero'?'(선장 겸임)':'')+' · 판단 '+c.v+' · 속도 '+pct(c.speed)+(cut>=1?' · 걸리는 시간 약 −'+cut+'%':'')+(p.length?' ('+p.join(' · ')+')':'');}
// 항해 정보 창용 짧은 줄. 자세한 까닭은 함대 창과 능력치 효과에 있다.
function brief(){const c=calc();return nm(c.who)+' 지휘 속도 '+pct(c.speed)+'(시간 −'+Math.round((1-(1+c.gear)/(1+c.gear+c.speed))*100)+'%)';}
// 좁은 휴대폰 화면은 윗줄이 넘치므로 숨긴다(ⓘ 항해 정보 창에는 늘 나온다).
const css=document.createElement('style');css.textContent='@media(max-width:480px){[data-sail-knots]{display:none!important}}';document.head.appendChild(css);
window.JVSAIL={calc,brief,headFactor,line,knots,home,score,speed:()=>calc().speed,head:()=>calc().head,
 storm:()=>STORM[Math.max(...[...officers(),posted('bos')].filter(Boolean).map(w=>lvOf(traits(w),'storm')))],
 useMul:()=>has('ocean')?.85:1,fatMul:()=>has('seaborn')?.8:1};
})();
