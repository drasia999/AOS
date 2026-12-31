// 「세종의 야망」 1대1 결투 v0.1 — 규칙 문서 jv_sejong_duel_v0.1.md
(function(){
"use strict";
const DH={ // 통솔 무력 지력 매력 체력 / 처음 특성 5 (jv_sejong_traits_v0.1)
 haeram:{st:[72,62,92,78,76],tr:['u_haeram','survey1','lang','chil','wind1']},akane:{st:[80,92,66,72,72],tr:['u_akane','sword1','fire','braveman','pilot']},lin:{st:[70,58,86,92,72],tr:['u_lin','trade1','read','interp','haggle']},gileanes:{st:[72,66,86,72,76],tr:['survey1','wind1','pilot','lang','braveman']},niccolo:{st:[64,48,84,90,66],tr:['trade1','haggle','interp','lang','read']},graceomalley:{st:[84,88,68,80,80],tr:['sword1','braveman','fire','chil','wind1']}};
// 1대1에 쓰이는 특성만 (이름, 짧은 설명, 효과)
const TR={fire:['불같은 기세','게이지 +15%',{gauge:.15}],chil:['칠전팔기','생명 30%↓ 게이지 2배'],read:['간파','기색 읽기 +15%p'],wall:['철벽','막기 게이지 1.5배'],onehit:['일격필살','필살 피해 +30%',{sp:.30}],
 u_akane:['붉은 돛의 여선장','필살 피해 +25%',{sp:.25}],sword1:['갑판의 무사★','—'],sword2:['갑판의 귀신★★','1대1 피해 +10%',{atk:.10}],sword3:['일기당천★★★','1대1 피해 +20%',{atk:.20}],
 gise1:['기세를 탄 자★','게이지 +10%',{gauge:.10}],gise2:['노도의 기세★★','게이지 +20%·필살 +10%',{gauge:.20,sp:.10}],gise3:['천둥 같은 기세★★★','게이지 +30%·필살 +20%·시작 30',{gauge:.30,sp:.20,start:30}]};
const has=(f,k)=>f.tr.includes(k);
const FOES=[
 {id:'thug',ko:'주막 왈패',lv:'약',st:[48,56,34,29,58],tr:['fire'],pt:'n_east_boatswain',sheet:'gen_joseon',line:'술값은 네가 내는 거다!'},
 {id:'ronin',ko:'떠돌이 검객',lv:'보통',st:[55,76,52,40,64],pt:'n_japan_captain',sheet:'gen_japan',tr:['wall','sword1'],line:'칼끝으로 이야기하자.'},
 {id:'brawler',ko:'부두 건달',lv:'약',st:[50,58,32,28,60],tr:['fire'],pt:'n_west_boatswain',sheet:'gen_euro',line:'여기 부두는 내 구역이야!'},
 {id:'raider',ko:'해안 약탈꾼',lv:'약',st:[52,57,36,30,58],tr:['fire'],pt:'n_arab_captain',sheet:'gen_arab',line:'짐을 두고 가면 목숨은 살려 주지.'},
 {id:'wako',ko:'검은 닻 왜구 간부',lv:'강',st:[70,86,58,30,80],pt:'ba_wako',sheet:'ba_wako',hue:0,tr:['fire','sword1','braveman'],line:'검은 닻 앞을 막는 놈은 바다에 던진다.'}];
// Generic local brawlers share one painted identity in market, dialogue
// portrait and all nine duel poses. Explicit named/custom foes keep theirs.
function localThugCulture(port){
 const n=String(port?.nat||window.JV?.natOf?.(port||{})||''),r=+port?.region;
 if(/조선|고구려|신라|백제|고려/.test(n))return 'joseon';
 if(/일본|^왜$/.test(n)||r===27)return 'japan';
 if(/^(명|중국)/.test(n))return 'ming';
 if(/남인도|구자라트|벵골|실론|인도/.test(n))return 'india';
 if(/스와힐리|에티오피아|서아프리카|남서아프리카/.test(n)||[12,13].includes(r))return 'africa';
 if(/호르무즈|아덴|맘루크|수아킨|흑해 남안|오스만|아라비아|아랍|페르시아/.test(n))return 'arab';
 if(/류큐|대월|참파|아유타야|루손|브루나이|믈라카|자바|향료|남양/.test(n))return 'south';
 if([29,30,35].includes(r))return 'australia';
 if([25,28].includes(r))return 'andes';
 if([16,23,24,31].includes(r))return 'america';
 if([17,18,32,33,34].includes(r))return 'arctic';
 if(r===20)return Number(port?.lat??port?.latitude??-12)<-10?'australia':'south';
 if([19,26].includes(r))return 'ocean';
 if([3,4,5,6].includes(r))return 'ming';
 if([7,8,9].includes(r))return 'south';
 if([10,11].includes(r))return 'india';
 if(r===21)return 'arab';
 if(r===1)return 'joseon';if(r===2)return 'japan';return 'euro';
}
function localThugArt(port){const culture=localThugCulture(port);return {culture,sheet:'thug_'+culture,pt:'thug_'+culture,actor:'assets/ui/jv_life_thug_'+culture+'.webp'};}
function localGenericFoe(f,port){if(!f||!['thug','brawler','raider'].includes(f.id)||!port)return f;const a=localThugArt(port);return {...f,sheet:a.sheet,pt:a.pt};}
const H={hi:['상단','⬆'],mid:['중단','➡'],lo:['하단','⬇']};
const HM={hi:1.3,mid:1.0,lo:0.8};
const $=id=>document.getElementById(id);
const R=(a,b)=>a+Math.random()*(b-a);
let D=null;
function bonus(f){ // 게이지·피해 보너스 합 (특성·아이템) — 게이지 최대 +60%
 const s=(window.JV&&JV.S)||{};const g={gauge:0,sp:0,atk:0,start:0};
 for(const k of f.tr){const e=TR[k]&&TR[k][2];if(!e)continue;for(const x in e)g[x]=x==='start'?Math.max(g[x],e[x]):g[x]+e[x];}
 if(f.me){const it=s.items||[];
  if(!window.JVITEM&&it.includes('i_redplume')){g.gauge+=.25;g.start=Math.max(g.start,20);}if(!window.JVITEM){if(it.includes('i_tigerband'))g.gauge+=.15;if(it.includes('i_headband'))g.gauge+=.08;}
  if(window.JVITEM){const X=JVITEM.duelFx(f.id===s.hero?'hero':f.id);g.gauge+=X.gauge;g.start=Math.max(g.start,X.start);g.atk+=X.atk;f.endure=X.endure;f.evade=X.evade;f.pierce=X.pierce;f.guard=X.guard;f.ctr=X.ctr||0;f.ctrM=X.ctrM||0;f.ctrB=X.ctrB||0;}
  if(s.duelTest){Object.assign(g,s.duelTest);if(s.duelTest.ctr!=null){f.ctr=s.duelTest.ctr;f.ctrM=s.duelTest.ctrM||.6;f.ctrB=s.duelTest.ctrB||0;}}}
 g.gauge=Math.min(g.gauge,.6);return g;}
function mk(src,me){const [tong,mu,ji,,che]=src.st;const f={id:src.id,ko:src.ko,me,tong,mu,ji,che,tr:src.tr||[],
 hp:Math.round(60+che*1.2),gauge:0,open:1,sheet:src.sheet,hue:src.hue||0,pt:src.pt,who:src.who||null,faceData:src.faceData||null};f.max=f.hp;f.sig=duelSig(src.signature);f.b=bonus(f);f.gauge=f.b.start;
 f.baseRate=(0.6+(tong+che)/250)*(1+f.b.gauge);f.style=Math.max(-.15,Math.min(.15,(mu-ji)/160));f.lastGain=0;rollChargeTempo(f);return f;}
function duelSig(x){
 const m={riposte:[.55,.8],precision:[.18,.35],resolve:[.25,.45],feint:[.35,.40]};
 if(!x||!Object.hasOwn(m,x.effect)||!x.name)return null;
 const [fallback,max]=m[x.effect],p=Number(x.power);
 return {effect:x.effect,power:p>0?Math.min(max,p):fallback,name:String(x.name),desc:String(x.desc||''),cooldown:1,used:false,armed:false};
}
const sigAttack=s=>s?.effect==='precision'||s?.effect==='feint';
const sigHelp=s=>({feint:'막혀도 중단 피해 '+Math.round(s.power*100)+'%',precision:'일반 적중 피해 +'+Math.round(s.power*100)+'%',riposte:'같은 높이 막으면 '+Math.round(s.power*100)+'% 반격',resolve:'일반 피해 −'+Math.round(s.power*100)+'%'})[s.effect];
const sigText=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function sigUse(f,e,r){const s=f.sig;if(!s||s.used||!s.armed||s.effect!==e)return 0;s.used=true;s.armed=false;(r.sig||=[]).push(s.name);return s.power;}
// 각 인물의 충전 리듬은 시작/필살기 소모 때 독립적으로 정한다. 전설·장비 보정은 유지.
function rollChargeTempo(f){f.rate=f.training?f.baseRate:f.baseRate*R(.82,1.18);}
// 맞필살이 상쇄되면 둘의 다음 회복 리듬을 엇갈리게 한다. 어느 쪽이 빠른지는 같은 확률.
function clashTempo(a,d){if(a.training||d.training){rollChargeTempo(a);rollChargeTempo(d);return;}const fast=Math.random()<.5?a:d,slow=fast===a?d:a;fast.rate=fast.baseRate*R(1.12,1.24);slow.rate=slow.baseRate*R(.76,.88);}
const HIT_CHARGE={hi:16,mid:19,lo:17},CLASH_CHARGE={hi:4,mid:7,lo:5},GUARD_CHARGE={hi:22,mid:17,lo:19};
function gain(f,v,kind){let m=f.rate;if(!f.training){m*=R(.88,1.12);if(kind==='attack'||kind==='counter')m*=1+f.style;else if(kind==='block'||kind==='evade')m*=1-f.style;}if(has(f,'chil')&&f.hp<f.max*.3)m*=2;if(kind==='block'&&has(f,'wall'))m*=1.5;const before=f.gauge;f.gauge=Math.min(100,f.gauge+v*m);f.lastGain=(f.lastGain||0)+(f.gauge-before);}
function dmg(a,d,h){let v=(6+a.mu*.22)*(1+(a.mu-d.mu)/200)*(1+a.b.atk);
 v*=h==='sp'?2.4*(1+a.b.sp):HM[h];v*=a.open;if(!a.pierce)v*=Math.min(1.15,Math.max(.8,1-(d.che-50)*.005));if(d.guard)v*=1-d.guard;return Math.max(1,Math.round(v*R(.9,1.1)));}
// 한 번 주고받기: 결과만 계산 (화면과 따로 — 자동 시험에도 씀)
function resolve(a,d,ah,dh){const r={ah,dh,hit:false,dmg:0,cancel:false,blocked:false,tags:[]},training=a.training||d.training; // a.open = 이번 공격 배율
 a.lastGain=0;d.lastGain=0;
 if(ah==='sp'){a.gauge=0;rollChargeTempo(a);if(dh==='sp'){d.gauge=0;clashTempo(a,d);r.cancel=true;a.open=1;return r;}
  r.hit=true;r.dmg=dmg(a,d,'sp');}
 else if(dh===ah){r.blocked=true;gain(a,training?(ah==='mid'?10:6):CLASH_CHARGE[ah],'attack');gain(d,training?14:GUARD_CHARGE[ah],'block');if(ah==='hi'){d.nextMul=1.25;r.tags.push('빈틈');}}
 else{r.hit=true;r.dmg=dmg(a,d,ah);if(training)gain(a,12);if(ah==='lo'){d.nextMul=.8;r.tags.push('휘청');}}
 // 철검의 돌파: 같은 높이 방어를 뚫는 작은 피해. 방어의 기세 상승·빈틈과
 // 반격 가능성은 그대로이며, 일반 적중/필살기에는 추가 효과가 없다.
 if(r.blocked){const scale=sigUse(a,'feint',r);if(scale){
  r.chip=Math.max(1,Math.round(dmg(a,d,'mid')*scale));d.hp=Math.max(0,d.hp-r.chip);
  if(d.hp<=0&&d.endure){d.hp=1;d.endure=0;r.tags.push('버팀');}
 }}
 if(r.hit&&d.evade&&ah!=='sp'&&Math.random()<d.evade){r.hit=false;r.dmg=0;r.tags.push('빗나감');if(!training){gain(a,3,'miss');gain(d,14,'evade');}}
 if(r.hit&&ah!=='sp'){
  const up=sigUse(a,'precision',r),down=sigUse(d,'resolve',r);
  r.dmg=Math.max(1,Math.round(r.dmg*(1+up)*(1-down)));
 }
 if(r.hit){d.hp=Math.max(0,d.hp-r.dmg);if(d.hp<=0&&d.endure){d.hp=1;d.endure=0;r.tags.push('버팀');}if(!training&&ah!=='sp')gain(a,HIT_CHARGE[ah],'attack');gain(d,training?10:ah==='sp'?8:6,'hurt');}
 // J 12-19: 반격 — 필살기는 반격 못 함, 쓰러졌으면 못 함, 「막아 내도 반격」은 ctrB
 const ordinary=d.ctr&&ah!=='sp'&&d.hp>0&&(r.hit||(r.blocked&&d.ctrB))&&Math.random()<d.ctr?(d.ctrM||.6):0;
 const signature=r.blocked&&d.hp>0?sigUse(d,'riposte',r):0,scale=Math.max(ordinary,signature);
 if(scale){const o=d.open;d.open=1;const cd=Math.max(1,Math.round(dmg(d,a,'mid')*scale));d.open=o;a.hp=Math.max(0,a.hp-cd);r.ctr=cd;r.tags.push('반격');if(!training)gain(d,5,'counter');}
 a.open=1;return r;}
function aiPick(me,foe,attacking){ // me = 컴퓨터
 if(attacking){if(me.gauge>=100&&Math.random()<.8)return 'sp';
  const w=me.hp<me.max*.35?{hi:.5,mid:.3,lo:.2}:{hi:.3,mid:.4,lo:.3};let x=Math.random();for(const k in w){if((x-=w[k])<0)return k;}return 'mid';}
 if(foe.gauge>=100&&me.gauge>=100&&Math.random()<.85)return 'sp';
 const keys=['hi','mid','lo'];if(D&&D.pick&&Math.random()<Math.max(0,Math.min(.3,(me.ji-foe.ji)/200+.05)))return D.pick;return keys[Math.floor(Math.random()*3)];}
// v0.35.18 J 12-20: 자동 일기토 — 기본은 수동, 이 겨루기에서 켰을 때만. 평소 버튼과 같은 play()로 누름(연출·승패·보상 그대로). 끄면 지금 동작만 끝나고 다음은 기다림. 결과 확인·다시·돌아가기는 누르지 않음
function autoPick(){const p=D.p,e=D.e;if(D.turn==='p'){if(p.gauge>=100)return 'sp';const w=e.hp<e.max*.3?{hi:.5,mid:.3,lo:.2}:{hi:.3,mid:.45,lo:.25};let x=Math.random();for(const k in w){if((x-=w[k])<0)return k;}return 'mid';}
 if(D.pick==='sp')return p.gauge>=100?'sp':['hi','mid','lo'][Math.random()*3|0];const ht=($('dHint')||{}).textContent||'';if(/기색/.test(ht))return D.pick;return ['hi','mid','lo'][Math.random()*3|0];}
function autoBtn(){const b=$('dAuto');if(!b)return;const show=D&&!D.tut&&typeof D.auto!=='function'&&!D.result;b.style.display=show?'':'none';if(!show)return;b.classList.toggle('on',!!D.autoOn);b.textContent=D.autoOn?'⏸ 자동 일기토 끄기':'🤖 자동 일기토 켜기';}
function autoKick(){if(!D||!D.autoOn)return;const battle=D;clearTimeout(battle.akT);battle.akT=setTimeout(()=>{if(D!==battle||!battle.autoOn||battle.busy||battle.result)return;if(batchMode(battle)){if(!battle.plan?.running)autoFillPlan();}else if($('dBtns').children.length)play(autoPick());},450);}
const PLAN_N=5,PLAN_KEYS=['hi','mid','lo'];
const batchMode=b=>!!(b&&!b.tut&&typeof b.auto!=='function');
function plannedHeight(f,attacking,opponent){if(!attacking)return PLAN_KEYS[Math.floor(Math.random()*3)];const w=f.hp<f.max*.35?[.5,.3,.2]:[.3,.4,.3];let n=Math.random();for(let i=0;i<3;i++){n-=w[i];if(n<0)return PLAN_KEYS[i];}return 'mid';}
function scheduledRole(b,i){return (i%2===0?b.turn:b.turn==='p'?'e':'p');}
function newPlan(b){const first=b.turn;return {first,player:[],enemy:Array.from({length:PLAN_N},(_,i)=>plannedHeight(b.e,scheduledRole(b,i)==='e',b.p)),sig:[],nextSig:false,slots:[],index:0,running:false};}
function roleAt(plan,i){return i%2===0?plan.first:plan.first==='p'?'e':'p';}
// At the opening of each committed exchange, a filled gauge overrides that side's exact slot.
// If only the nominal defender is full, their special becomes this exchange's attack;
// if both are full the ordinary resolver's simultaneous-special cancellation is used.
function plannedExchange(b,plan){const i=plan.index,scheduled=roleAt(plan,i),pFull=b.p.gauge>=100,eFull=b.e.gauge>=100;const p=pFull?'sp':plan.player[i],e=eFull?'sp':plan.enemy[i];return {i,scheduled,attacker:pFull&&!eFull?'p':eFull&&!pFull?'e':scheduled,p,e,overrideP:pFull,overrideE:eFull,resolved:false};}
const planLabel=k=>k==='sp'?'필살':k?H[k]?.[0]||'—':'—';
function planPanel(){const host=$('dPlan');if(!host)return;const b=D,q=b?.plan;if(!batchMode(b)||!q){host.hidden=true;host.innerHTML='';return;}host.hidden=false;const label=b.result?'결투 종료':q.running?`${Math.max(1,q.step||1)} / ${PLAN_N}합 · 연속 공방`:`${q.player.length} / ${PLAN_N}개 명령 선택`;
 host.innerHTML=`<div class="dplan-head"><b>${label}</b><small>${q.running?'고른 순서대로 겨룬 결과를 이어서 보여 줘요':'상·중·하단을 미리 선택하세요'}</small></div><div class="dplan-slots" role="list" aria-label="5합 명령">${Array.from({length:PLAN_N},(_,i)=>{const z=q.slots[i],k=q.player[i],active=q.running&&q.playing===i&&!b.result,done=!!z?.shown;const mark=z?.overrideP?'★':q.sig[i]?'✦':'';return `<span role="listitem" class="dplan-slot${active?' current':''}${done?' done':''}${z?.overrideP||z?.overrideE?' ultimate':''}"><small>${i+1} · ${(z?.attacker||roleAt(q,i))==='p'?'공격':'방어'}</small><b>${mark}${planLabel(z?.p||k)}</b><small>적 ${z?planLabel(z.e):'?'}</small></span>`;}).join('')}</div>`;
}
function planInputUI(){const b=D;if(!b||b.busy||b.result)return;const q=b.plan||(b.plan=newPlan(b));if(q.running)return schedulePlanNext();draw();planPanel();const idx=q.player.length,role=roleAt(q,Math.min(idx,PLAN_N-1));$('dMsg').textContent=idx===PLAN_N?'⚔ 5개 명령 준비 — 연속 공방을 시작할까요?':`⚔ ${idx+1}번째 명령 · ${role==='p'?'공격':'방어'}`;$('dHint').textContent='게이지 100이면 다음 합은 필살기로 자동 대체되고, 선택했던 칸은 소모돼요. 둘 다 100이면 상쇄돼요.';
 const sig=b.p.sig,canSig=!!(sig&&idx<PLAN_N&&sigAttack(sig)===(role==='p'));const buttons=idx<PLAN_N?PLAN_KEYS.map(k=>[k,H[k][1]+' '+H[k][0]]):[];
 $('dBtns').innerHTML=buttons.map(([k,t])=>`<button type="button" class="btn" data-plan="${k}">${t}</button>`).join('')+(canSig?`<button type="button" class="btn ${q.nextSig?'main':''}" data-plan="sig" aria-pressed="${q.nextSig}">✦ ${sigText(sig.name)}</button>`:'')+`<button type="button" class="btn" data-plan="undo" ${idx?'':'disabled'}>↶ 취소</button><button type="button" class="btn main" data-plan="go" ${idx===PLAN_N?'':'disabled'}>⚔ 5합 시작</button>`;autoBtn();autoKick();
}
function appendPlan(k){const q=D?.plan;if(!q||q.running||q.player.length>=PLAN_N||!PLAN_KEYS.includes(k))return;q.player.push(k);q.sig.push(q.nextSig);q.nextSig=false;planInputUI();}
function commitPlan(){const b=D,q=b?.plan;if(!q||q.running||b.busy||b.result||q.player.length!==PLAN_N)return;clearTimeout(b.akT);q.running=true;q.index=0;$('dBtns').innerHTML='';planPanel();schedulePlanNext();}
function autoFillPlan(){const b=D,q=b?.plan;if(!q||q.running||b.busy||b.result)return;while(q.player.length<PLAN_N){const i=q.player.length,attack=roleAt(q,i)==='p';q.player.push(plannedHeight(b.p,attack,b.e));q.sig.push(!!(b.p.sig&&sigAttack(b.p.sig)===attack));}q.nextSig=false;commitPlan();}
// Five-exchange batch: every exchange is resolved first, in the committed order, with the ordinary resolver.
// The records are then only shown. Presentation may move harmless exchanges forward but can never change a number.
const shot=f=>({hp:f.hp,gauge:f.gauge,rate:f.rate,last:f.lastGain||0,sig:!!f.sig?.used});
function resolveExchange(b,q,src){
 const slot=plannedExchange(b,q),pA=slot.attacker==='p',a=pA?b.p:b.e,d=pA?b.e:b.p,ah=pA?slot.p:slot.e,dh=pA?slot.e:slot.p,sig=b.p.sig,ch=slot.p,side=pA?'p':'e',other=pA?'e':'p';
 if(sig){sig.armed=!!(q.sig[slot.i]&&sigAttack(sig)===pA&&ch!=='sp');}
 if(pA)b.pick=ch;if(a.nextMul&&src[side]){src[side].usedAt=slot.i;src[side]=null;}a.open=a.nextMul||1;a.nextMul=0;
 const from={p:shot(b.p),e:shot(b.e)};
 if(sig&&!sig.used&&b.autoOn&&sigAttack(sig)===pA&&ch!=='sp')sig.armed=true;
 const tried=!!(sig?.armed&&!sig.used&&ch!=='sp'),r=resolve(a,d,ah,dh);if(tried&&!sig.used){sig.used=true;sig.armed=false;(r.sig||=[]).push(sig.name+' (시도 종료)');}else if(sig)sig.armed=false;
 slot.resolved=true;slot.outcome=r.cancel?'상쇄':r.hit?'적중':r.blocked?'방어':'회피';if(r.cancel)b.stat.cancel++;
 const to={p:shot(b.p),e:shot(b.e)},rec={i:slot.i,slot,pA,ah,dh,r,from,to,special:ah==='sp'||dh==='sp',hurt:from.p.hp!==to.p.hp||from.e.hp!==to.e.hp||r.dmg>0||!!r.ctr||!!r.chip,end:null,usedAt:null};
 if(d.nextMul)src[other]=rec;
 if(a.hp<=0&&d.hp>0)rec.end={down:side,win:!pA};else if(d.hp<=0){rec.end={down:other,win:pA};if(ah==='sp'&&pA)b.stat.spFinish=1;}
 if(!rec.end){b.turn=slot.scheduled==='p'?'e':'p';b.rounds++;q.index++;if(sig){sig.used=false;sig.armed=false;}}
 return rec;
}
// Stops early where the fight itself may branch: a knockout, or a shipmate who may step in below 30% health.
const reliefMayCome=b=>!b.reliefChecked&&inNavalMelee()&&!b.tut&&Number.isInteger(b.duelFi)&&b.rounds>=1&&b.p.hp>0&&b.p.hp<=b.p.max*.30;
function resolveBatch(b,q){const out=[],src=q.src||(q.src={});while(q.index<PLAN_N){const rec=resolveExchange(b,q,src);out.push(rec);if(rec.end||reliefMayCome(b))break;}return out;}
// Screen order: unharmed clashes, then ordinary hits, then special moves; each group keeps its original order.
// The order is used only if the real numbers can be shown truthfully in it: every hit lowers the bar by its own
// number (only a fighter's last hit may overrun), nobody acts after reaching 0, and 0 is reached by the last exchange.
const hitsOf=x=>{const a=x.pA?'p':'e',d=x.pA?'e':'p',n=x.r.dmg||x.r.chip||0,h=[];if(n)h.push([d,n,'main']);if(x.r.ctr)h.push([a,x.r.ctr,'counter']);return h;};
function showHealth(order,recs){
 const hp={p:recs[0].from.p.hp,e:recs[0].from.e.hp},end={p:recs[recs.length-1].to.p.hp,e:recs[recs.length-1].to.e.hp},left={p:0,e:0},out=new Map();
 for(const x of order)for(const [k] of hitsOf(x))left[k]++;
 for(let n=0;n<order.length;n++){const x=order[n],step={main:{...hp}};if(hp.p<=0||hp.e<=0)return null;
  for(const [k,v,part] of hitsOf(x)){if(hp[k]<=0)return null;if(--left[k]===0){if(hp[k]-v>end[k]||hp[k]<=end[k])return null;hp[k]=end[k];}else{hp[k]-=v;if(hp[k]<=end[k])return null;}step[part]={...hp};}
  out.set(x,step);}
 return hp.p===end.p&&hp.e===end.e?out:null;
}
function calcHealth(order,recs){const out=new Map(),hp={p:recs[0].from.p.hp,e:recs[0].from.e.hp};for(const x of order){const a=x.pA?'p':'e',main={...hp};for(const k of ['p','e'])hp[k]+=x.to[k].hp-x.from[k].hp;for(const k of ['p','e'])if(!(x.r.ctr&&k===a))main[k]=hp[k];out.set(x,{main,counter:{...hp}});}return out;}
function playOrder(recs){
 const calm=recs.filter(x=>!x.special&&!x.hurt),hits=recs.filter(x=>!x.special&&x.hurt),sp=recs.filter(x=>x.special),ko=recs.find(x=>x.end);
 let order=[...calm,...hits,...sp],health=showHealth(order,recs);if(health)return {order,health,mode:'special-last'};
 if(ko&&!ko.special){order=[...calm,...hits.filter(x=>x!==ko),...sp,ko];health=showHealth(order,recs);if(health)return {order,health,mode:'knockout-last'};}
 order=[...calm,...recs.filter(x=>x.special||x.hurt)];return {order,health:calcHealth(order,recs),mode:'as-fought'};
}
// Gauge belongs to the special it feeds. What is gained after a special really fired is kept aside until that special is shown.
function gaugeEpochs(recs){const n={p:0,e:0};for(const x of recs){x.epoch={...n};for(const k of ['p','e'])if(x.slot[k]==='sp')n[k]++;}}
function applyShown(v,rec,part){
 const hp=v.health.get(rec)[part==='counter'?'counter':'main'];
 for(const k of ['p','e']){const f=rec.from[k],t=rec.to[k],s=v[k];if(part==='carry'){const c=s.bank[s.epoch]||0;s.bank[s.epoch]=0;if(rec.slot[k]==='sp'&&c){s.gauge=Math.min(100,s.gauge+c);s.lastGain=c;}continue;}
  s.hp=hp[k];if(part==='counter')continue;
  s.sigUsed=t.sig;if(rec.slot[k]==='sp'){s.epoch++;s.gauge=t.gauge;s.rate=t.rate;s.lastGain=0;}
  else{const g=t.gauge-f.gauge;if(rec.epoch[k]===s.epoch){s.gauge=Math.min(100,s.gauge+g);s.lastGain=t.last;}else{s.bank[rec.epoch[k]]=(s.bank[rec.epoch[k]]||0)+g;s.lastGain=0;}}}
}
function shownFighter(f,s){const v=Object.create(f);v.hp=s.hp;v.gauge=s.gauge;v.rate=s.rate;v.lastGain=s.lastGain;if(f.sig)v.sig={...f.sig,used:s.sigUsed};return v;}
async function playBatch(b,q){
 b.busy=true;$('dBtns').innerHTML='';const start=k=>({hp:b[k].hp,gauge:b[k].gauge,rate:b[k].rate,lastGain:b[k].lastGain||0,sigUsed:false,epoch:0,bank:{}}),view={p:start('p'),e:start('e')};b.view=view;
 const recs=resolveBatch(b,q);gaugeEpochs(recs);const {order,health,mode}=playOrder(recs),end=recs[recs.length-1].end;view.health=health;order[order.length-1].finish=end;q.moved=order.some((x,n)=>x!==recs[n]);(b.log||=[]).push({recs,order:order.map(x=>x.i),mode,view});
 for(const rec of order){q.playing=rec.i;q.step=(q.step||0)+1;q.slots[rec.i]=rec.slot;await play(rec.slot.p,rec.slot,rec);if(D!==b||b.result)return;}
 for(const [id,f] of [['dfL',b.p],['dfR',b.e]])if(tweened(f)&&$(id).dataset.pose!=='0')act($(id),f,'settle',0);

 q.playing=null;b.view=null;b.busy=false;turnUI();
}
function schedulePlanNext(){const b=D,q=b?.plan;if(!q?.running||b.busy||b.result)return;if(q.index>=PLAN_N){b.plan=newPlan(b);return planInputUI();}clearTimeout(b.planT);b.planT=setTimeout(()=>{if(D!==b||b.result||b.busy||b.plan!==q)return;playBatch(b,q);},b.fast?1:DUEL_CADENCE.start);}

function hintChance(me,foe){let c=(me.ji-foe.ji)>=10?(me.ji-foe.ji)/150:0;if(has(me,'read'))c+=.15;return Math.min(.6,c);}

// ── 화면 ──
const css=`#duel{background:#14202c center/cover no-repeat;flex-direction:column;justify-content:space-between;padding:0}
#duel::before{content:"";position:absolute;inset:0;background:linear-gradient(#0009,#0003 40%,#000a)}
.dtop{position:relative;display:flex;justify-content:space-between;gap:8px;width:100%;padding:max(8px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) 0 max(12px,env(safe-area-inset-left))}
.dcard{display:flex;gap:8px;align-items:center;background:#efe4c8ee;border:2px solid #2b2118;border-radius:8px;padding:5px 8px;width:min(44%,340px)}
.dcard.r{flex-direction:row-reverse;text-align:right}
.dcard .pt{width:52px;height:66px;border:2px solid #2b2118;border-radius:5px;background:#2b2118 center top/cover;flex:none}
.dcard .nm{font-weight:900;font-size:16px}.dcard small{font-size:12px;color:#5a4a36;display:block}
.dbar{height:12px;border:1.5px solid #2b2118;border-radius:6px;background:#fff8;overflow:hidden;margin-top:3px;position:relative}
.dbar i{display:block;height:100%;transition:width .35s}
.dbar.hp i{background:#9b2d20}
.dbar.g i{background:repeating-linear-gradient(135deg,#b5762e 0 6px,#e0a94e 6px 10px)}
.dbar.g.full{animation:dfl .7s infinite alternate}@keyframes dfl{to{box-shadow:0 0 10px 3px #ffcf4a}}
.dcard.r .dbar i{margin-left:auto}
.dstage{position:relative;flex:1;width:100%;max-width:960px;min-height:0;container-type:size}
.dstage::after{content:"";position:absolute;left:0;right:0;bottom:0;height:13%;background:linear-gradient(#0000,#3b2614 30%),repeating-linear-gradient(90deg,#6b4a2b 0 46px,#5a3c22 46px 48px);opacity:.92;z-index:0}
.dstage > *{--fighter:var(--duel-fighter,min(420px,85cqh,43cqw));--stance:var(--duel-stance,calc(var(--fighter)*.64))}
@property --duel-advance{syntax:"<number>";inherits:false;initial-value:0}
.dfig{position:absolute;z-index:1;bottom:var(--duel-ground,5%);height:var(--fighter);width:var(--fighter);--duel-advance:0;--advance:calc(var(--fighter)*var(--duel-advance));transition:--duel-advance .16s ease-out}
.native-character3d .dfig::before{display:none}
.dfig::before{content:"";position:absolute;pointer-events:none;display:block;width:var(--duel-size,100%);height:var(--duel-size,100%);left:var(--duel-left,0%);bottom:var(--duel-bottom,0%);background-image:var(--duel-art);background-repeat:no-repeat;background-size:var(--duel-cols,900%) 100%;background-position:var(--duel-frame,0%) 0}
.dfig::before{transform:translate(var(--duel-mx,0%),var(--duel-my,0%));transition:transform .1s ease-out;filter:var(--duel-tone,none)}
#duel .dflash.go{animation-name:dfs}@keyframes dfs{20%{opacity:.26}100%{opacity:0}}
.dgather::before{animation:dga .13s linear infinite alternate}@keyframes dga{from{translate:-.35% 0}to{translate:.35% 0}}
.dstage::before{content:"";position:absolute;inset:0;z-index:0;background:radial-gradient(ellipse at 50% 70%,#0006,#000c);opacity:0;transition:opacity .22s;pointer-events:none}.dstage.dcharge::before{opacity:1}
.daura{position:absolute;z-index:-1;left:50%;bottom:-3%;width:104%;height:112%;translate:-50% 0;pointer-events:none;opacity:0;animation:dau 1s ease-out forwards}
.daura::before,.daura::after{content:"";position:absolute;inset:0}
.daura::before{background:radial-gradient(ellipse 42% 50% at 50% 55%,var(--au1),transparent 72%);filter:blur(5px);animation:daf .24s ease-in-out infinite alternate}
.daura.wave{--au1:#8fd0ffb0;--au2:#e9f6ff;--au3:#7a5cff}.daura.dust{--au1:#e0a24aa0;--au2:#ffe2a0;--au3:#8a5524}.daura.flame{--au1:#ff5a3cb0;--au2:#ffd9a0;--au3:#c21e2e}.daura.jade{--au1:#5fd6b4a8;--au2:#e6fff4;--au3:#1f7d74}.daura.gale{--au1:#e3a34fb0;--au2:#fff3d2;--au3:#8d3b2d}.daura.dusk{--au1:#9a86e6a8;--au2:#f4eeff;--au3:#55459c}.daura.sea{--au1:#46b3c4a8;--au2:#e4fbff;--au3:#1d6173}.daura.anchor{--au1:#a8323ca8;--au2:#ffd9c4;--au3:#3d1418}.daura.steel{--au1:#c3ccd8a0;--au2:#ffffff;--au3:#5d6878}.daura.mist{--au1:#d9e2e6a0;--au2:#ffffff;--au3:#8b98a0}.daura.ash{--au1:#a79a8ca8;--au2:#efe6da;--au3:#5a5048}.daura.plain{--au1:#ffd98a90;--au2:#fff3cf;--au3:#b8862c}
.daura.wave::after,.daura.flame::after,.daura.jade::after,.daura.gale::after,.daura.dusk::after,.daura.sea::after,.daura.anchor::after,.daura.steel::after,.daura.mist::after,.daura.ash::after,.daura.plain::after{inset:0 8%;background:repeating-linear-gradient(96deg,transparent 0 9%,var(--au2) 10%,transparent 12% 17%,var(--au3) 18%,transparent 20% 24%);-webkit-mask:radial-gradient(ellipse 48% 52% at 50% 62%,#000c,transparent 74%);mask:radial-gradient(ellipse 48% 52% at 50% 62%,#000c,transparent 74%);filter:blur(1.5px);animation:dar .5s linear infinite}
.daura.dust::after{inset:auto -6% 0;height:24%;border-radius:50%;background:radial-gradient(ellipse at 50% 60%,transparent 34%,var(--au2) 46%,var(--au3) 56%,transparent 72%);filter:blur(2px);animation:dad .34s ease-out infinite}
.daura.burst{animation:dab .4s ease-out forwards}
@keyframes dau{0%{opacity:0;scale:.6}45%{opacity:.75;scale:.9}100%{opacity:1;scale:1.05}}@keyframes daf{from{opacity:.65}to{opacity:1}}@keyframes dar{from{background-position:0 0;translate:0 8%}to{translate:0 -10%}}@keyframes dad{from{scale:.5;opacity:.9}to{scale:1.25;opacity:.1}}@keyframes dab{from{opacity:1;scale:1.05}to{opacity:0;scale:1.6}}
.dcut{position:absolute;z-index:5;bottom:0;height:min(96%,calc(var(--cut-w,62vw) / var(--cut-ratio)));aspect-ratio:var(--cut-ratio);background:var(--cut-art) bottom/contain no-repeat;pointer-events:none;-webkit-mask:linear-gradient(#000 78%,transparent 99%);mask:linear-gradient(#000 78%,transparent 99%);filter:drop-shadow(0 0 10px #000a);animation:dcl .57s linear both}
.dcut.l{left:0;--from:-105%;--flip:1}.dcut.r{right:0;--from:105%;--flip:-1}
@keyframes dcl{0%{transform:translateX(var(--from)) scaleX(var(--flip));animation-timing-function:cubic-bezier(.1,.8,.3,1)}31.6%{transform:translateX(0) scaleX(var(--flip))}73.7%{transform:translateX(calc(var(--from)*-.03)) scaleX(var(--flip));opacity:1;animation-timing-function:ease-in}100%{transform:translateX(calc(var(--from)*.7)) scaleX(var(--flip));opacity:0}}
.dfig.l{left:calc(50% - var(--fighter)*.5 - var(--stance) + var(--advance))}
.dfig.r{right:calc(50% - var(--fighter)*.5 - var(--stance) + var(--advance));transform:scaleX(-1)}
.dfig.strike{--duel-advance:calc(var(--duel-swing,.85) - var(--duel-trim,0))}
.dfig.strike[data-swing=strong]{--duel-advance:var(--duel-swing-strong,.91)}
.dstage.duel-clash .dfig.strike{--duel-advance:var(--duel-clash-normal,0)}
.dstage.duel-clash .dfig.strike[data-swing=strong]{--duel-advance:var(--duel-clash-strong,0)}
.dslash{position:absolute;height:12px;width:calc(var(--fighter)*.67);left:50%;translate:-50% -50%;bottom:calc(var(--duel-ground,5%) + var(--fighter)*var(--hit-y,.54));border-radius:50%;background:linear-gradient(90deg,transparent,#fff,#ffd36b,transparent);opacity:0;pointer-events:none;filter:blur(.5px)}
.native-character3d .dslash.punch{width:calc(var(--fighter)*.25);height:calc(var(--fighter)*.22);border-radius:50%;background:radial-gradient(circle,#fff9d7 0%,#ffd36b 28%,#d77a38 45%,transparent 68%)}
.dslash.go{animation:dsl .32s ease-out}
.dslash[data-dir=RL].go{animation-name:dsRL}.dslash[data-dir=LR].go{animation-name:dsLR}@keyframes dsRL{0%{opacity:0;transform:rotate(14deg) translateX(-34%) scaleX(.2)}40%{opacity:1}100%{opacity:0;transform:rotate(-10deg) translateX(22%) scaleX(1)}}@keyframes dsLR{0%{opacity:0;transform:rotate(-20deg) translateX(-34%) scaleX(.2)}40%{opacity:1}100%{opacity:0;transform:rotate(12deg) translateX(22%) scaleX(1)}}
@keyframes dsl{0%{opacity:0;transform:scaleX(.2) rotate(-6deg)}40%{opacity:1}100%{opacity:0;transform:scaleX(1.1) rotate(-6deg)}}
.dslash[data-side=l]{left:calc(50% + var(--fighter)*.46)}
.dslash[data-side=r]{left:calc(50% - var(--fighter)*.46)}
.dslash.sp{height:26px;background:linear-gradient(90deg,transparent,#ff4d2e,#ffe08a,#ff4d2e,transparent)}
.dnum{position:absolute;font:900 34px/1 inherit;color:#fff;text-shadow:0 0 4px #9b2d20,0 2px 0 #000;pointer-events:none;animation:dnu .9s ease-out forwards}
#duel.dquick .dnum{animation-duration:.52s}#duel.dquick .dslash.go{animation-duration:.25s}#duel.dquick .dshake{animation-duration:.18s}#duel.dquick .dbar i{transition-duration:.2s}
.dnum.blk{color:#cfe3ff;text-shadow:0 0 4px #1f3f66,0 2px 0 #000;font-size:26px}
@keyframes dnu{0%{transform:translateY(10px);opacity:0}20%{opacity:1}100%{transform:translateY(-50px);opacity:0}}
.dshake{animation:dsh .25s}@keyframes dsh{25%{translate:-6px 0}75%{translate:6px 0}}
.dflash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}.dflash.go{animation:dfa .4s}@keyframes dfa{20%{opacity:.7}100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.dfig{transition:none}.dgather::before,.daura::before,.daura::after{animation:none}.dcut{animation-name:dcf}@keyframes dcf{0%,100%{opacity:0;transform:scaleX(var(--flip))}25%,75%{opacity:1;transform:scaleX(var(--flip))}}.dflash.go{animation:none}}
.dslash.miss{height:6px;background:linear-gradient(90deg,transparent,#e8eef5aa,transparent)}.dslash.miss.go{animation-duration:.2s!important}
.dslash.spark,.dslash.blunt{translate:-50% 50%;width:calc(var(--fighter)*.2);height:calc(var(--fighter)*.2);filter:none}
.dslash.spark{width:calc(var(--fighter)*.3);height:calc(var(--fighter)*.3);background:radial-gradient(circle,#fff 0 22%,#cfe6ff 38%,#6fa8e8 60%);clip-path:polygon(50% 0,56% 38%,82% 18%,62% 44%,100% 50%,62% 56%,82% 82%,56% 62%,50% 100%,44% 62%,18% 82%,38% 56%,0 50%,38% 44%,18% 18%,44% 38%)}
.dslash.blunt{background:radial-gradient(circle,#fff9e6 0 14%,#ffd98acc 30%,#d7803855 50%,transparent 68%)}
.dslash.spark.go,.dslash.blunt.go{animation:dpop .2s ease-out!important}@keyframes dpop{0%{opacity:1;transform:scale(.45)}35%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.2)}}
.dring{position:absolute;z-index:2;left:50%;translate:-50% 50%;bottom:calc(var(--duel-ground,5%) + var(--fighter)*var(--hit-y,.54));width:calc(var(--fighter)*.5);height:calc(var(--fighter)*.5);border-radius:50%;box-shadow:0 0 0 3px #ffe9b0,0 0 14px 4px #ff9a4aaa,inset 0 0 12px #ffd98a88;pointer-events:none;animation:drg .32s ease-out both}@keyframes drg{0%{opacity:.95;transform:scale(.25)}100%{opacity:0;transform:scale(1.25)}}
@media (prefers-reduced-motion:reduce){.dring{display:none}}
.dbot{position:relative;width:100%;background:#efe4c8f2;border-top:3px solid #2b2118;padding:6px max(12px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));display:flex;flex-direction:column;align-items:center;gap:2px}
.dmsg{font-size:15px;font-weight:700;min-height:22px;text-align:center}
.dhint{font-size:13px;color:#1f3f66;min-height:18px}
.dbtns{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.dauto{display:flex;justify-content:center;margin-top:6px}.dauto .btn.on{background:#2b5d4a;color:#fff;border-color:#9fe0c0}
.dbtns .btn[aria-disabled="true"]{opacity:.55;cursor:help}.dbtns .btn{min-width:92px}.dbtns .btn.sp{background:#9b2d20;color:#fff;border-color:#5a160e}
.dbtns .btn small{display:block;font-size:11px;font-weight:400;opacity:.85}
.dbtns .btn{flex-direction:column;gap:0;line-height:1.15}
.dslash,.dnum{z-index:2}
#duel .dsig{display:block;color:#5b3e19;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:2px 0}
@media (max-height:460px){.dcard{padding:3px 6px}.dcard .pt{width:38px;height:48px}.dcard .nm{font-size:14px}.dcard small.ds{display:none}.dbar{height:9px;margin-top:2px}.dcard small{font-size:11px}.dbtns .btn{min-height:40px;padding:3px 10px;font-size:15px}.dbtns .btn small{display:none}.dmsg{font-size:14px;min-height:18px}.dhint{min-height:14px;font-size:12px}}
/* Match the naval captain's instrument panel: actual wood and brass art,
   compact paired readouts, and no full-width pale footer. */
#duel .dtop{box-sizing:border-box;align-items:flex-start;padding-inline-end:max(54px,env(safe-area-inset-right))}
body:has(#duel.on) #seaBadge{display:none!important}
body:has(#duel.on) #jv-notice-fly{visibility:hidden}
#duel .dcard{
 box-sizing:border-box;min-width:0;width:min(45%,340px);gap:8px;
 background:transparent;border:0;border-image:url('assets/ui/jv_ui_sea_plaque.webp') 42 48 42 48 fill / 11px stretch;
 border-radius:0;color:#ffeac0;padding:12px 15px;text-shadow:0 1px 2px #0b1f22;
}
#duel .dcard .pt{border:1px solid #c89f61}
#duel .dcard .nm{color:#fff1d4;font-family:"Harbor Ledger Serif","Noto Serif KR","Batang",serif;line-height:1.15;overflow-wrap:anywhere}
#duel .dcard small{color:#e7d4b0;line-height:1.2;overflow-wrap:anywhere}
#duel .dcard .dsig{color:#e9bd69;white-space:normal;overflow-wrap:anywhere}
#duel .dbar{border:1px solid #b78c4b;background:#0b2329;border-radius:3px}
#duel .dbot{box-sizing:border-box;background:none;border:0;width:min(100%,980px);gap:3px;align-self:center;padding:2px max(8px,env(safe-area-inset-right)) max(6px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left))}
#duel .dreport{
 box-sizing:border-box;width:fit-content;min-width:min(230px,100%);max-width:100%;
 color:#fff0c7;border:0;border-image:url('assets/ui/jv_ui_sea_plaque.webp') 42 48 42 48 fill / 10px stretch;
 padding:10px 14px;text-shadow:0 1px 2px #14202c;text-align:center;
}
#duel .dmsg{font-size:14px;min-height:0;line-height:1.3;overflow-wrap:anywhere}
#duel .dhint{font-size:12px;color:#ebd4a3;min-height:0;line-height:1.22;overflow-wrap:anywhere}
#duel .dmsg:empty,#duel .dhint:empty{display:none}
#duel .dreport:has(.dmsg:empty):has(.dhint:empty){display:none}
#duel .dactions{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 7px;width:100%;min-width:0}
#duel .dauto{margin:0}
#duel .dbtns{gap:3px;min-width:0}
#duel .dbtns .btn,#duel .dauto .btn{margin:0;min-height:44px}
#duel .dbtns .btn:not(.main,.sp,[aria-disabled=true]),#duel .dauto .btn:not(.on){
 background:transparent url('assets/ui/jv_ui_wood_button_surface.webp') center/100% 100% no-repeat;
 color:#30251b;border:0;border-image:none;
}
#duel .dauto .btn.on{border-image:url('assets/ui/jv_ui_sea_button_frame.webp') 16% / 5px stretch;border-color:transparent}
#duel.d-sea-deck .dstage::after{display:none}
@media (max-height:460px){
 #duel .dcard{padding:9px 12px;gap:5px}
 #duel .dcard .nm{font-size:13px}
 #duel .dcard small.ds{display:block;font-size:9px;line-height:1.14}
 #duel .dcard small{font-size:10px}
 #duel .dreport{padding:8px 13px}
 #duel .dmsg{font-size:12px}
 #duel .dhint{font-size:11px}
 #duel .dbtns .btn,#duel .dauto .btn{min-height:36px;font-size:12px;min-width:0;padding:3px 9px}
 #duel .dbtns .btn[data-d=sig] small{display:block;font-size:10px;line-height:1.12}
}
@media (orientation:portrait) and (max-width:560px){
 #duel .dtop{padding-inline-start:5px;padding-inline-end:max(51px,env(safe-area-inset-right));gap:4px}
 #duel .dstage > *{--fighter:var(--duel-fighter,min(40cqw,54cqh,210px))}
 #duel .dcard{width:50%;min-width:0;padding:9px 10px;gap:4px}
 #duel .dcard .pt{width:30px;height:42px}
 #duel .dcard .nm{font-size:13px}
 #duel .dcard small{font-size:10px;line-height:1.16}
 #duel .dbtns .btn{min-width:0;padding:4px 9px;min-height:40px;font-size:13px}
 #duel .dbtns .btn small{font-size:10px}
}
`;
const planCss=`#duel .dplan[hidden]{display:none!important}#duel .dplan{box-sizing:border-box;width:min(100%,500px);margin:0 auto 5px;color:#f7e7b8;background:#162a33de;border:1px solid #b8914f;border-radius:7px;padding:4px 7px}#duel .dplan-head{display:flex;justify-content:space-between;gap:5px;align-items:center;font-size:12px}#duel .dplan-head small{font-size:10px;color:#e9d0a0}#duel .dplan-slots{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;margin-top:3px}#duel .dplan-slot{display:flex;flex-direction:column;text-align:center;line-height:1.13;padding:3px 1px;border:1px solid #665633;border-radius:4px;background:#493820;color:#f5e4b7}#duel .dplan-slot b{font-size:14px}#duel .dplan-slot small{font-size:10px;white-space:nowrap}#duel .dplan-slot.current{border-color:#ffdfa2;background:#70502a;box-shadow:inset 0 0 8px #ffcb6b77}#duel .dplan-slot.done{background:#293c31;color:#c5e0ca}#duel .dplan-slot.ultimate{border-color:#e7a847;color:#ffdc89}#duel .dbtns [data-plan]{min-width:56px;min-height:40px;padding:4px 7px;white-space:nowrap}#duel .dbtns [data-plan]:disabled{opacity:.45;pointer-events:none}@media(max-height:460px){#duel .dplan{padding:2px 5px;margin-bottom:2px}#duel .dplan-slot{padding:1px}#duel .dplan-slot b{font-size:11px}#duel .dplan-slot small,#duel .dplan-head small{font-size:9px}#duel .dplan-head{font-size:10px}#duel .dbtns [data-plan]{min-height:34px;min-width:47px;padding:2px 5px}#duel .dauto{margin-top:2px}}@media(max-width:460px){#duel .dplan-head{font-size:11px}#duel .dplan-slot small{font-size:9px}#duel .dbtns [data-plan]{font-size:12px;padding:3px 5px;min-width:54px}}`;
const st=document.createElement('style');st.textContent=css+planCss;document.head.appendChild(st);
const scr=document.createElement('div');scr.id='duel';scr.className='scr';
scr.innerHTML=`<div class="dtop"><div class="dcard" id="dcL"></div><div class="dcard r" id="dcR"></div></div>
<div class="dstage" id="dStage"><div class="dfig l" id="dfL"></div><div class="dfig r" id="dfR"></div><div class="dslash" id="dSl"></div><div class="dflash" id="dFl"></div></div>
<div class="dbot"><section class="dreport"><div class="dmsg" id="dMsg"></div><div class="dhint" id="dHint"></div></section><div class="dactions"><div class="dplan" id="dPlan" hidden></div><div class="dbtns" id="dBtns"></div><div class="dauto"><button class="btn sm" id="dAuto" type="button"></button></div></div></div>`;
document.body.appendChild(scr);
const A0='assets/';
function duelFace(f){
 const c=(f.who&&window.JVCOMP&&JVCOMP.C[f.who])||f.faceData,fallback=`${A0}portraits/jv_pt_${f.pt||'n_euro_captain'}.webp`;
 if(!c||!window.JVRC)return `<div class="pt" style="background-image:url(${fallback})"></div>`;
 const url=JVRC.srcOf(c,f.who||c.id||f.pt);
 return `<img class="pt" style="object-fit:cover" src="${url}" ${c.fc?`data-fc="${c.fc[0]}:${c.fc[1]}"`:""} alt="">`;
}
function card(f){return `${duelFace(f)}<div style="flex:1;min-width:0"><div class="nm">${f.ko}</div>
<small class="ds">무력 ${f.mu} · 통솔 ${f.tong} · 체력 ${f.che}</small><small class="ds">${dTr(f)||'1대1 특성 없음'}</small>
${f.sig?`<small class="dsig" title="${sigText(f.sig.desc)}"> ${window.JVSIG?.icon(f.sig.effect,20)||'✦ '}${sigText(f.sig.name)} · ${f.sig.used?'이번 차례 사용함':f.sig.armed?'사용 준비':((D?.turn==='p')===sigAttack(f.sig)?'사용 가능':'다음 차례 사용 가능')}</small>`:''}
<div class="dbar hp" title="생명"><i style="width:${f.hp/f.max*100}%"></i></div><small>생명 ${f.hp}/${f.max}</small>
<div class="dbar g${f.gauge>=100?' full':''}" title="필살기 게이지 · 적중·방어 성공·회피·반격과 개인별 충전 리듬"><i style="width:${f.gauge}%"></i></div><small>${f.gauge>=100?'💥 필살 준비!':`필살기 ${Math.floor(f.gauge)}% ${f.lastGain>=1?'(+'+Math.round(f.lastGain)+') ':''}· 충전 ×${f.rate.toFixed(2)}`}</small></div>`;}
function dTr(f){return f.tr.filter(k=>TR[k]&&TR[k][1]!=='—').map(k=>TR[k][0]).join(' · ');}
function draw(){const v=D.view;$('dcL').innerHTML=card(v?shownFighter(D.p,v.p):D.p);$('dcR').innerHTML=card(v?shownFighter(D.e,v.e):D.e);}
// 투명 여백이 서로 다른 전신 시트 64종: 실제 idle 높이·몸통 가운데·각 자세의 발끝.
// 같은 기준 신장, 한 인물의 9개 자세에 같은 배율, 공통 바닥선으로 표시한다.
// Standing human height (not weapon or transparent cell), body centre, per-frame
// foot lines and ink extents from the shipped layers. Used by both renderers.
const UNIT_ART={"duel":{"akane":[288,124,[301,301,303,296,292,294,287,279,289],[[57,12,294,313],[36,13,215,312],[14,45,298,311],[22,14,320,300],[0,48,320,300],[0,40,313,301],[6,51,320,293],[0,29,320,280],[0,53,258,289]]],"ba_boss":[301,156,[313,314,314,314,314,314,314,314,314],[[73,11,248,313],[46,32,274,314],[48,37,272,314],[20,26,299,314],[5,78,315,314],[29,52,290,314],[26,6,294,314],[5,87,315,314],[33,75,286,314]]],"ba_corsair":[287,156,[314,314,314,314,314,314,314,314,314],[[65,26,255,314],[65,23,255,314],[39,29,280,314],[44,22,275,314],[5,50,315,314],[14,39,305,314],[30,51,288,314],[28,7,291,314],[49,92,270,314]]],"ba_slaver":[307,152,[314,314,313,314,314,314,314,314,313],[[76,6,242,314],[56,18,264,314],[46,20,272,313],[60,20,260,314],[5,47,315,314],[30,29,289,314],[18,21,301,314],[5,47,315,314],[44,75,276,314]]],"ba_smuggler":[306,140,[314,314,314,314,314,314,314,314,313],[[49,8,270,314],[60,14,259,314],[40,18,280,314],[46,7,272,314],[15,18,304,314],[34,21,286,314],[30,39,289,314],[5,75,315,314],[26,57,292,313]]],"ba_wako":[306,112,[314,314,314,314,314,314,314,314,314],[[39,7,279,314],[33,32,287,314],[38,31,281,314],[36,32,282,314],[6,72,315,314],[19,49,299,314],[17,45,304,314],[6,80,315,314],[47,49,274,314]]],"choeyeong":[286,143,[314,314,314,314,314,314,314,314,314],[[82,20,237,314],[74,17,245,314],[39,39,281,314],[35,45,285,314],[10,42,309,314],[42,33,278,314],[49,19,271,314],[10,45,310,314],[16,203,305,314]]],"gen_africa":[245,172,[310,310,310,310,310,310,310,310,310],[[106,64,214,310],[82,97,238,310],[95,92,224,310],[78,67,242,310],[35,92,285,310],[99,73,220,310],[71,63,249,310],[10,113,310,310],[20,247,299,310]]],"gen_africa_woman":[254,168,[310,310,310,310,310,310,310,309,310],[[101,46,219,310],[81,68,238,310],[98,63,221,310],[72,54,248,310],[36,73,283,310],[87,66,232,310],[65,45,254,310],[10,93,310,310],[14,235,306,310]]],"gen_america":[215,164,[310,310,310,310,310,310,310,310,310],[[108,89,211,310],[93,102,226,310],[96,108,224,310],[78,85,242,310],[33,110,287,310],[104,100,215,310],[94,79,225,310],[10,129,310,310],[35,242,285,310]]],"gen_america_woman":[245,161,[310,310,310,310,310,310,310,310,310],[[108,65,212,310],[89,70,230,310],[89,99,231,310],[73,70,247,310],[32,107,287,310],[94,99,225,310],[67,64,252,310],[10,130,310,310],[20,229,300,310]]],"gen_arab":[285,155,[308,308,308,308,307,308,308,308,308],[[78,23,242,308],[76,26,244,308],[61,31,258,308],[60,18,259,308],[9,50,311,308],[35,52,284,308],[54,49,266,308],[23,52,297,308],[52,95,267,308]]],"gen_arab_woman":[281,150,[306,307,307,307,306,307,307,307,305],[[96,25,206,306],[70,46,234,307],[73,46,220,307],[72,38,245,307],[25,55,309,306],[73,48,228,307],[67,102,250,307],[16,116,309,307],[48,142,248,306]]],"gen_arctic":[211,132,[310,310,310,310,310,310,310,310,310],[[70,96,250,310],[77,100,242,310],[83,103,237,310],[67,116,252,310],[20,118,299,310],[60,110,259,310],[69,90,251,310],[10,127,310,310],[54,159,265,310]]],"gen_arctic_woman":[259,142,[310,310,310,310,310,310,310,310,310],[[57,51,263,310],[46,67,273,310],[58,69,261,310],[58,91,261,310],[10,75,310,310],[45,76,275,310],[59,56,261,310],[25,93,294,310],[50,143,270,310]]],"gen_euro":[266,163,[308,308,308,308,308,308,308,308,307],[[88,42,231,308],[86,44,233,308],[66,49,253,308],[68,25,251,308],[24,56,296,308],[74,50,245,308],[62,54,257,308],[9,66,311,308],[70,105,250,307]]],"gen_euro_captain":[281,149,[306,306,307,307,306,307,307,307,306],[[95,25,211,306],[82,56,229,306],[73,42,225,307],[72,24,261,307],[21,50,309,307],[81,46,251,307],[73,112,264,307],[17,113,310,307],[25,173,282,306]]],"gen_euro_noble":[282,150,[307,307,307,307,307,306,307,307,307],[[83,23,218,307],[66,47,240,307],[63,51,244,307],[52,45,271,307],[25,49,309,307],[73,35,246,306],[29,75,243,307],[16,85,310,307],[28,148,280,307]]],"gen_euro_woman":[285,150,[307,306,306,306,307,306,306,307,306],[[91,21,207,307],[79,49,228,306],[61,52,216,306],[61,28,242,306],[16,64,309,307],[65,32,224,306],[11,108,229,306],[17,104,309,307],[22,201,280,306]]],"gen_india":[286,144,[310,303,308,310,310,310,310,310,310],[[86,22,233,310],[75,34,244,310],[73,43,247,310],[45,38,275,310],[13,56,306,310],[68,53,250,310],[31,42,289,310],[10,65,310,310],[42,114,277,310]]],"gen_india_woman":[287,157,[310,310,310,310,310,310,310,310,310],[[86,23,234,310],[66,40,253,310],[75,43,244,310],[65,25,254,310],[18,49,301,310],[67,36,253,310],[38,28,282,310],[10,68,310,310],[46,130,274,310]]],"gen_japan":[268,143,[308,308,308,307,308,308,308,308,307],[[59,35,261,308],[69,12,250,308],[52,48,268,308],[70,19,250,308],[21,57,299,308],[29,54,291,308],[64,76,255,308],[23,59,296,308],[63,111,256,308]]],"gen_japan_woman":[276,129,[308,308,308,308,308,308,308,308,308],[[71,32,248,308],[70,28,250,308],[60,49,259,308],[55,30,264,308],[27,83,293,308],[33,38,287,308],[39,56,281,308],[15,130,305,308],[9,250,311,308]]],"gen_joseon":[249,152,[308,308,308,308,308,308,308,308,306],[[92,53,227,308],[75,54,245,308],[77,77,243,308],[71,64,248,308],[25,87,295,308],[41,88,278,308],[62,44,257,308],[9,120,311,308],[17,227,302,308]]],"gen_ming":[271,160,[308,308,308,308,308,308,308,308,308],[[84,35,235,308],[77,43,242,308],[65,55,254,308],[69,12,250,308],[20,52,299,308],[36,52,283,308],[71,41,249,308],[38,42,281,308],[66,86,254,308]]],"gen_ming_woman":[281,156,[308,308,308,308,308,308,308,308,308],[[94,26,225,308],[54,27,265,308],[67,36,253,308],[44,46,276,308],[12,99,308,308],[88,30,233,308],[41,30,278,308],[13,132,306,308],[9,239,311,308]]],"gen_monk":[248,142,[308,308,308,308,308,308,308,308,308],[[52,60,267,308],[68,36,252,308],[67,61,253,308],[47,40,272,308],[9,75,311,308],[36,73,284,308],[56,79,264,308],[23,73,296,308],[61,65,258,308]]],"gen_oceania":[240,156,[310,310,310,310,310,310,310,310,310],[[102,69,218,310],[91,84,228,310],[90,87,229,310],[59,62,260,310],[32,87,287,310],[93,82,227,310],[68,65,251,310],[10,113,310,310],[26,228,294,310]]],"gen_oceania_woman":[262,161,[310,310,310,310,310,310,310,310,310],[[104,47,216,310],[84,53,236,310],[82,69,238,310],[62,42,258,310],[28,75,291,310],[85,63,235,310],[66,109,253,310],[10,108,310,310],[17,234,302,310]]],"gen_old_joseon":[278,148,[306,307,306,307,307,307,307,306,307],[[86,24,210,306],[62,47,234,307],[53,52,227,306],[55,24,262,307],[16,53,310,307],[69,43,243,307],[44,91,252,307],[16,108,309,306],[31,145,272,307]]],"gen_pirate":[277,142,[308,308,308,308,308,308,308,308,308],[[63,31,256,308],[73,35,246,308],[32,39,288,308],[70,14,250,308],[14,43,305,308],[44,35,276,308],[66,12,254,308],[10,57,309,308],[70,91,249,308]]],"gen_scholar":[289,150,[308,308,308,307,308,308,308,308,308],[[75,12,244,308],[63,18,257,308],[54,30,265,308],[45,21,275,308],[28,26,292,308],[56,22,263,308],[41,26,279,308],[26,37,294,308],[58,79,261,308]]],"gen_south":[267,162,[296,298,297,300,298,300,300,308,308],[[81,24,238,308],[72,40,247,308],[77,32,242,308],[63,22,257,308],[13,52,307,308],[36,59,283,308],[62,72,257,308],[9,69,311,308],[74,106,245,308]]],"gen_south_woman":[272,152,[298,298,299,298,298,299,306,302,307],[[97,26,206,307],[73,49,228,306],[70,59,213,307],[67,38,245,307],[43,46,304,307],[72,36,227,307],[62,108,231,306],[16,105,309,306],[45,161,255,307]]],"gen_woman":[278,127,[308,308,308,308,308,308,308,308,308],[[46,28,274,308],[67,12,253,308],[55,36,264,308],[35,42,284,308],[11,45,309,308],[33,45,286,308],[31,45,288,308],[9,98,310,308],[49,56,270,308]]],"gileanes":[286,156,[310,310,310,310,310,310,310,310,310],[[95,24,225,310],[66,24,253,310],[72,24,248,310],[55,24,265,310],[11,101,309,310],[61,24,259,310],[58,24,261,310],[11,131,309,310],[11,251,309,310]]],"graceomalley":[262,153,[305,303,305,306,304,306,301,300,301],[[40,43,253,305],[42,43,253,303],[49,42,268,305],[47,14,261,306],[16,50,320,304],[0,42,301,306],[41,17,265,301],[18,42,296,300],[30,91,248,301]]],"haeram":[299,140,[308,308,308,293,292,293,301,301,300],[[77,9,242,308],[56,29,254,308],[79,34,273,308],[25,33,262,293],[6,38,320,292],[19,40,312,293],[14,26,270,301],[2,10,320,301],[29,77,254,300]]],"hanseol":[275,165,[309,309,309,309,309,309,309,309,309],[[83,34,281,309],[67,36,238,309],[85,43,262,309],[63,41,251,309],[33,47,288,309],[53,40,239,309],[49,55,267,309],[23,59,304,309],[50,70,248,309]]],"jangbogo":[258,160,[314,314,314,314,314,314,314,314,314],[[98,56,221,314],[80,72,240,314],[78,72,241,314],[64,55,256,314],[14,83,305,314],[34,86,285,314],[68,112,253,314],[5,91,314,314],[71,122,249,314]]],"kimjongseo":[260,122,[314,314,314,314,313,313,314,314,313],[[52,33,268,314],[36,55,283,314],[46,76,273,314],[52,57,268,314],[5,77,315,313],[20,81,300,314],[44,26,276,314],[14,30,305,314],[67,43,253,314]]],"laila":[274,152,[309,309,309,309,309,309,309,309,309],[[72,34,256,309],[69,34,248,309],[66,35,276,309],[67,42,268,309],[29,43,310,309],[43,46,264,310],[67,33,251,309],[32,41,296,310],[55,87,242,309]]],"lin":[289,145,[303,302,303,297,296,296,307,307,306],[[81,14,228,303],[56,34,252,302],[54,37,237,303],[10,32,269,297],[0,44,320,296],[0,40,309,296],[39,9,320,307],[0,19,319,307],[42,85,259,306]]],"luqingying":[280,160,[314,314,314,314,314,314,314,314,314],[[103,32,216,314],[53,36,266,314],[71,57,248,314],[38,57,280,314],[38,52,281,314],[52,44,266,314],[49,46,271,314],[10,95,310,314],[27,225,293,314]]],"murakami":[277,108,[314,314,314,314,314,314,314,314,313],[[41,36,278,314],[36,58,283,314],[41,69,279,314],[47,43,274,314],[5,79,314,314],[30,65,290,314],[50,38,270,314],[5,49,313,314],[62,29,258,314]]],"niccolo":[286,153,[310,310,310,310,310,310,310,310,310],[[92,24,227,310],[100,24,219,310],[71,24,248,310],[36,24,284,310],[42,24,277,310],[86,24,234,310],[66,24,254,310],[59,24,260,310],[11,177,309,310]]],"qijiguang":[264,144,[309,309,309,309,309,309,309,309,309],[[65,39,254,309],[69,38,239,309],[86,56,264,309],[68,41,250,309],[38,56,296,309],[69,43,265,309],[53,69,242,309],[31,33,242,309],[30,99,242,309]]],"sari":[272,149,[309,309,301,306,309,309,308,309,309],[[71,37,252,309],[69,37,243,309],[83,40,269,309],[68,39,265,309],[26,44,286,309],[38,47,255,309],[56,55,259,309],[26,49,292,309],[46,83,246,309]]],"soun":[269,163,[309,309,309,309,309,309,309,309,309],[[82,39,247,309],[81,42,243,309],[62,48,272,309],[75,40,258,309],[48,40,287,309],[65,38,264,309],[74,33,266,309],[42,51,250,309],[62,73,233,309]]],"thug_africa":[305,157,[313,314,313,313,313,313,313,313,313],[[67,7,252,313],[70,15,248,314],[67,11,252,313],[55,72,264,313],[8,8,310,313],[67,7,252,313],[55,72,264,313],[8,8,310,313],[63,102,255,313]]],"thug_america":[306,158,[313,313,314,313,314,313,313,314,313],[[65,7,253,313],[68,13,252,313],[68,10,250,314],[56,73,263,313],[8,8,312,314],[65,7,253,313],[56,73,263,313],[8,8,312,314],[67,107,252,313]]],"thug_andes":[305,155,[313,313,313,313,313,313,313,313,313],[[100,7,219,313],[81,13,239,314],[82,16,238,313],[57,17,263,313],[18,17,300,313],[100,7,219,313],[57,17,263,313],[18,17,300,313],[85,108,234,313]]],"thug_arab":[306,156,[313,314,314,313,313,313,313,313,313],[[97,7,223,313],[77,25,242,314],[73,20,247,314],[47,80,274,313],[20,23,300,313],[97,7,223,313],[47,80,274,313],[20,23,300,313],[75,118,243,313]]],"thug_arctic":[306,156,[314,313,313,313,313,314,313,313,313],[[93,8,227,314],[75,14,245,313],[57,23,262,313],[60,67,258,313],[16,21,305,313],[93,8,227,314],[60,67,258,313],[16,21,305,313],[71,102,250,313]]],"thug_australia":[306,154,[314,314,314,313,313,314,313,313,313],[[95,7,223,314],[77,17,241,314],[77,21,241,314],[55,20,265,313],[22,18,299,313],[95,7,223,314],[55,20,265,313],[22,18,299,313],[83,105,237,313]]],"thug_euro":[305,156,[313,314,313,313,313,313,313,313,314],[[92,7,228,313],[77,25,242,314],[74,22,247,313],[46,82,273,313],[14,31,307,313],[92,7,228,313],[46,82,273,313],[14,31,307,313],[83,127,237,314]]],"thug_india":[305,160,[313,313,313,313,313,313,313,313,313],[[67,6,253,313],[68,8,250,313],[67,8,252,314],[55,70,265,314],[8,10,310,314],[67,6,253,313],[55,70,265,314],[8,10,310,314],[67,97,253,313]]],"thug_japan":[304,155,[313,313,314,313,314,313,313,314,313],[[91,8,228,313],[65,18,253,313],[57,28,262,314],[72,74,248,313],[23,27,297,314],[91,8,228,313],[72,74,248,313],[23,27,297,314],[82,117,237,313]]],"thug_joseon":[305,159,[313,314,313,314,314,313,314,314,313],[[90,7,228,313],[67,15,251,314],[59,30,262,313],[66,70,253,314],[21,24,300,314],[90,7,228,313],[66,70,253,314],[21,24,300,314],[82,119,237,314]]],"thug_ming":[306,157,[313,313,313,313,313,313,313,313,313],[[91,7,228,313],[67,18,253,313],[55,27,265,313],[68,73,252,313],[22,23,299,313],[91,7,228,313],[68,73,252,313],[22,23,299,313],[83,118,236,313]]],"thug_ocean":[305,153,[313,313,313,313,313,313,313,313,313],[[97,8,222,313],[78,12,242,313],[54,19,267,313],[59,62,260,313],[15,21,305,313],[97,8,222,313],[59,62,260,313],[15,21,305,313],[73,93,247,313]]],"thug_south":[299,157,[307,313,314,313,312,307,313,312,314],[[98,7,222,313],[78,16,241,313],[77,27,244,314],[48,70,270,313],[22,20,299,312],[98,7,222,313],[48,70,270,313],[22,20,299,312],[76,102,243,314]]],"ushi":[273,154,[309,309,309,309,309,309,309,309,309],[[90,35,239,309],[83,40,230,309],[86,51,254,309],[82,42,250,309],[38,44,282,309],[56,38,251,309],[58,39,277,309],[34,42,286,309],[66,93,247,309]]],"yijongmu":[272,154,[309,309,309,309,309,309,309,309,309],[[68,24,244,309],[72,24,240,309],[81,35,263,309],[71,25,247,309],[38,34,287,309],[57,31,290,309],[40,29,257,309],[18,29,295,309],[35,81,243,309]]],"yisunsin":[173,100,[306,306,306,306,306,306,306,306,306],[[58,80,236,306],[28,78,241,306],[39,80,239,306],[41,48,241,248],[9,137,240,306],[21,119,232,292],[38,93,209,306],[9,106,215,274],[9,177,236,306]]],"zhengchenggong":[277,150,[309,309,309,309,309,309,309,309,309],[[48,31,252,309],[61,31,257,309],[62,51,282,309],[49,39,263,309],[17,43,313,309],[46,33,284,309],[34,48,278,309],[22,41,302,309],[8,81,256,309]]]},"units":{"africa_m":[153,107,[194,194,194,194,194,194,194,194,194],[[66,40,134,194],[62,45,138,194],[6,70,194,194],[49,42,151,194],[22,57,178,194],[62,45,138,194],[44,39,156,194],[6,70,194,194],[12,154,187,194]]],"america_m":[135,102,[194,194,194,194,194,194,194,194,194],[[68,56,132,194],[65,62,134,194],[6,81,194,194],[49,53,151,194],[20,69,180,194],[65,62,134,194],[59,50,141,194],[6,81,194,194],[22,151,178,194]]],"arab_saber":[156,103,[188,187,185,188,187,188,188,188,187],[[55,32,153,188],[33,38,171,187],[39,34,165,185],[46,14,158,188],[18,42,200,187],[0,34,186,188],[49,34,158,188],[44,30,160,188],[12,118,187,187]]],"arctic_m":[132,82,[194,194,194,194,194,194,194,194,194],[[44,60,156,194],[48,63,151,194],[52,64,148,194],[42,72,157,194],[12,74,187,194],[37,69,162,194],[43,56,157,194],[6,79,193,194],[34,99,166,194]]],"ba_axe":[153,96,[189,188,185,189,187,188,188,188,189],[[54,35,166,189],[33,41,162,188],[38,37,157,185],[39,6,158,189],[18,45,197,187],[40,37,175,188],[48,30,154,188],[44,34,160,188],[12,115,178,194]]],"ba_hook":[155,95,[188,187,185,188,187,188,188,188,189],[[55,33,165,188],[26,39,162,187],[39,35,171,185],[40,19,158,188],[18,44,200,187],[0,35,176,188],[49,35,154,188],[45,32,174,188],[12,117,178,190]]],"ba_spear":[158,96,[188,187,185,188,187,188,188,188,188],[[42,25,195,188],[25,31,200,187],[0,27,196,185],[20,31,177,188],[18,35,200,187],[0,27,191,188],[33,27,183,188],[29,21,160,188],[12,117,190,190]]],"euro_crossbow":[158,96,[188,187,185,189,187,188,188,188,194],[[55,29,171,188],[34,36,181,187],[40,32,176,185],[51,35,179,189],[18,36,200,187],[0,37,158,188],[49,32,166,188],[44,31,161,188],[12,117,179,194]]],"future_matchlock":[157,96,[188,187,185,189,187,188,188,188,189],[[55,30,189,188],[34,37,194,187],[39,32,188,185],[52,34,195,189],[18,21,200,187],[0,34,181,188],[49,32,172,188],[44,24,160,188],[12,117,185,190]]],"future_musketeer":[157,95,[188,187,185,189,189,189,188,188,187],[[55,30,183,188],[33,37,190,188],[32,33,179,185],[50,37,200,189],[0,39,200,189],[0,32,165,189],[47,38,194,188],[45,23,160,188],[12,117,186,189]]],"india_m":[179,91,[194,188,193,194,190,189,194,194,194],[[54,14,145,194],[47,22,153,194],[45,27,154,194],[28,24,172,194],[8,35,191,194],[42,33,157,194],[19,26,181,194],[6,41,193,194],[26,71,173,194]]],"japan_archer":[150,86,[191,192,192,193,194,194,187,188,185],[[45,8,156,194],[31,37,162,193],[30,34,158,192],[39,7,162,193],[35,7,200,194],[0,35,154,194],[43,21,151,187],[42,19,161,188],[14,121,188,188]]],"japan_naginata":[149,95,[189,186,187,190,189,189,187,187,185],[[38,37,190,189],[31,39,193,186],[19,38,186,187],[32,12,162,190],[13,42,200,189],[0,38,186,189],[38,11,163,187],[41,12,160,188],[11,117,187,185]]],"joseon_archer":[157,97,[190,188,186,191,191,191,179,178,179],[[67,30,167,190],[39,40,166,188],[38,40,163,186],[48,14,167,191],[38,15,200,191],[0,33,162,191],[48,22,155,179],[43,31,158,178],[13,114,183,179]]],"joseon_spear":[158,94,[189,188,186,185,185,184,180,181,181],[[33,29,193,189],[15,34,199,188],[20,30,186,187],[18,26,192,185],[15,31,200,185],[0,33,187,184],[38,15,180,180],[21,18,200,181],[0,113,192,182]]],"joseon_sword":[159,94,[190,189,187,185,185,184,180,181,178],[[47,29,153,190],[30,34,145,189],[34,31,145,187],[27,8,165,185],[15,31,200,185],[0,33,192,184],[44,25,158,180],[39,18,200,181],[0,113,171,178]]],"malay_kris":[152,103,[182,183,176,183,182,183,182,182,188],[[55,26,153,188],[35,33,169,186],[41,28,163,184],[47,15,160,188],[19,38,200,186],[0,29,179,188],[50,28,154,188],[13,18,160,187],[13,118,183,188]]],"ming_shield":[155,104,[188,187,185,188,187,188,188,188,188],[[55,33,155,188],[33,39,168,187],[39,35,164,185],[43,12,158,188],[18,43,200,187],[0,35,184,188],[51,62,158,188],[44,33,160,188],[12,118,187,188]]],"ming_spear":[158,95,[188,187,185,188,187,188,188,188,187],[[36,22,194,188],[20,28,200,187],[0,23,196,185],[21,30,177,188],[18,34,200,187],[0,26,190,188],[29,26,182,188],[27,9,160,188],[12,118,188,187]]],"oceania_m":[150,98,[194,194,194,194,194,194,194,194,194],[[64,43,136,194],[58,51,142,194],[6,71,194,194],[37,39,162,194],[20,54,180,194],[58,51,142,194],[43,41,157,194],[6,71,194,194],[16,142,184,194]]]}};
const unitMetrics=(kind,sheet)=>UNIT_ART[kind]?.[sheet]||null;
// Match the prior shared camera scale after shortening Yi's blade; the
// actual ink bounds below are used for the new sprite in boarding.
const YI_CAMERA_BOUNDS=[[58,41,279,306],[28,35,297,306],[39,36,293,306],[41,35,311,306],[9,137,297,306],[21,119,288,306],[38,73,311,306],[9,106,311,306],[9,177,293,306]];
const layoutMetrics=sheet=>sheet==='yisunsin'?[...UNIT_ART.duel.yisunsin.slice(0,3),YI_CAMERA_BOUNDS]:unitMetrics('duel',sheet);
function spriteEnvelope(m){
 if(!m)return {left:.28,right:.63,top:1,below:.02};
 const [h,x,f,box]=m;
 return box.reduce((v,b,i)=>({left:Math.max(v.left,(x-b[0])/h),right:Math.max(v.right,(b[2]-x)/h),top:Math.max(v.top,(f[i]-b[1])/h),below:Math.max(v.below,(b[3]-f[i])/h)}),{left:0,right:0,top:0,below:0});
}
function duelSizing(w,h,left,right,actualLeft=left,actualRight=right){
 const p=spriteEnvelope(left),e=spriteEnvelope(right),edge=Math.max(3,w*.017),ground=Math.max(4,h*.085);
 const station=w*.235,away=w-station;
 // Both actors always share one human height. Extra-long painted weapons
 // consume free space, not the height of only the character holding them.
 const human=Math.max(3,Math.min(320,h*.76,w*.33,(h-ground-3)/Math.max(p.top,e.top,.9),
  (ground-1)/Math.max(.012,p.below,e.below),(station-edge)/Math.max(.20,p.left,e.left),
  (away-edge)/Math.max(.25,p.right,e.right)));
 const fighter=human/.90;
 // Short landscape screens must not make the fighters stand farther apart
 // than the shortest painted attack can reach. Use the actual contact frame
 // bounds; an unchanged shared human height keeps the old camera scale.
 const reach=(m,i)=>m?.[3]?.[i]?Math.max(.1,(m[3][i][2]-m[1])/m[0]):.60;
 const normal=[reach(actualLeft,4),reach(actualRight,4)],strong=[reach(actualLeft,7),reach(actualRight,7)];
 const near=.10*human;
 const stance=Math.min(w/2-station,(Math.min(...normal,...strong)*human+near+.80*fighter)/2);
 const center=w/2-stance,room=w-center;
 const step=(r,o,cap)=>Math.max(0,Math.min(cap,(2*stance-r*human-near)/fighter,(room-edge-o.right*human)/fighter));
 return {human,fighter,ground,stance,swing:normal.map((r,i)=>step(r,[p,e][i],.85)),
  strongSwing:strong.map((r,i)=>step(r,[p,e][i],.91)),clashNormal:normal.map(r=>Math.max(0,(stance-r*human)/fighter)),
  clashStrong:strong.map(r=>Math.max(0,(stance-r*human)/fighter)),station:center};
}
function sizeDuel(){
 const stage=$('dStage');if(!D||!stage)return;
 const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
 const o=duelSizing(w,h,layoutMetrics(D.p.sheet),layoutMetrics(D.e.sheet),unitMetrics('duel',D.p.sheet),unitMetrics('duel',D.e.sheet));
 stage.style.setProperty('--duel-fighter',o.fighter+'px');stage.style.setProperty('--duel-ground',o.ground+'px');stage.style.setProperty('--duel-stance',o.stance+'px');
 for(const [i,id] of ['dfL','dfR'].entries()){const el=$(id);el.style.setProperty('--duel-swing',String(o.swing[i]));el.style.setProperty('--duel-swing-strong',String(o.strongSwing[i]));el.style.setProperty('--duel-clash-normal',String(o.clashNormal[i]));el.style.setProperty('--duel-clash-strong',String(o.clashStrong[i]));}
 D.artLayout={...o,w,h};
}
if(window.ResizeObserver)new ResizeObserver(sizeDuel).observe($('dStage'));
else window.addEventListener('resize',sizeDuel);
window.JVUNITART={metrics:unitMetrics,duelSizing};
// In-between drawings. Only the picture is split inside the existing waits; no wait, hit or sound is added or moved.
// Columns 0-8 are the original key poses, 9-17 the new ones. Each step is [column, foot offset, start in ms]:
// the offset keeps the planted front foot of an in-between on the foot of the key pose beside it.
const TWEEN={
 haeram:{trim:.085,foot:[309,302,296,296,304,310,309,303,310],file:'jv_duel_haeram_18f_r1.webp?v=1',
  wind:t=>[[10,-2,0],[3,0,t.prep*.5],[11,12,t.prep+t.approach-62]],windIdle:t=>[[9,10,0],[10,-2,t.prep*.38],[3,0,t.prep*.8],[11,12,t.prep+t.approach-62]],
  strike:t=>[[4,0,0],[12,33,t.contact-72]],follow:()=>[[5,12,0]],rest:()=>[[13,14,0],[1,0,42]],
  spWind:t=>[[10,-2,0],[6,0,t.prep*.32],[16,9,t.prep+t.approach-60]],spStrike:t=>[[7,0,0],[12,17,t.contact-72]],spFollow:()=>[[5,-4,0]],
  guard:()=>[[17,14,0],[1,0,95]],brace:t=>[[1,0,0],[14,0,t.prep+t.approach-32]],hurt:t=>[[2,t.fist?-22:-14,0],[15,-4,t.contact+t.follow*.35]],dodge:t=>[[14,0,0],[1,0,t.contact]],riposte:t=>[[10,-2,0],[3,0,t.ctrPrep],[11,12,t.ctrPrep+t.ctrApproach-55]],ready:()=>[[9,10,0],[1,0,55]],settle:()=>[[9,10,0],[0,0,60]],stand:()=>[[1,0,0]]},
 thug_joseon:{trim:.18,foot:[316,316,316,316,316,316,315,316,316],file:'jv_duel_thug_joseon_18f_r1.webp?v=1',
  wind:t=>[[10,19,0],[3,0,t.prep*.5],[11,14,t.prep+t.approach-62]],windIdle:t=>[[9,1,0],[10,19,t.prep*.38],[3,0,t.prep*.8],[11,14,t.prep+t.approach-62]],
  strike:t=>[[4,0,0],[12,23,t.contact-72]],follow:()=>[[13,17,0]],rest:()=>[[13,6,0],[1,0,42]],
  spWind:t=>[[10,19,0],[6,0,t.prep*.32],[16,24,t.prep+t.approach-60]],spStrike:t=>[[7,0,0],[12,23,t.contact-72]],spFollow:()=>[[13,17,0]],
  guard:()=>[[17,4,0],[1,0,95]],brace:t=>[[1,0,0],[14,3,t.prep+t.approach-32]],hurt:t=>[[2,0,0],[15,8,t.contact+t.follow*.35]],dodge:t=>[[14,3,0],[1,0,t.contact]],riposte:t=>[[10,19,0],[3,0,t.ctrPrep],[11,14,t.ctrPrep+t.ctrApproach-55]],ready:()=>[[9,1,0],[1,0,55]],settle:()=>[[9,1,0],[0,0,60]],stand:()=>[[1,0,0]]}
};
// The long sheet is used only once it has really loaded; until then, or if it fails, the nine-pose sheet stays.
function loadTween(f){const t=TWEEN[f?.sheet];if(!t||t.img)return;t.img=new Image();t.img.onload=()=>{t.loaded=true;};t.img.onerror=()=>{t.img=null;};t.img.src=A0+'duel/'+t.file;}
// 새 컷 묶음(jv_duel_motion.js). 그림이 모두 읽힌 사람만 쓰고, 아니면 기존 컷으로 보여 준다.
const motionOf=f=>{const m=window.JVDM?.sets[f?.sheet];return m&&m.ready&&!D?.fast&&!D?.native3d?m:null;};
function loadMotion(f){const m=window.JVDM?.sets[f?.sheet];if(!m||m.loading)return;m.loading=true;
 const names=new Set();JSON.stringify(m,(k,v)=>{if(Array.isArray(v)&&typeof v[0]==='string'&&JVDM.atlas[v[0]])names.add(JVDM.atlas[v[0]].file);return v;});names.add(m.cutin.file);
 Promise.all([...names].map(n=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>(i.decode?i.decode():Promise.resolve()).then(ok,ok);i.onerror=no;i.src=A0+'duel/'+n;(m.keep||=[]).push(i);}))).then(()=>{m.ready=true;if(m.base&&D&&!D.fast)for(const [id,g] of [['dfL',D.p],['dfR',D.e]])if(g?.sheet===f.sheet&&m.base[$(id).dataset.pose])frame($(id),g,+$(id).dataset.pose);},()=>{m.loading=false;});}
// 칸 크기(cell)와 컷별 크기 보정(fit)은 자료에 적힌 것만 쓴다. 없으면 320px, 1배.
function cell(el,f,[name,i],dx=0,dy=0){const a=JVDM.atlas[name],c=a.cell||320,scale=.90*c/a.h*(a.fit?.[i]||1);el.dataset.pose=name+':'+i;
 const put=(k,v)=>el.style.setProperty(k,v);put('--duel-art',`url(${A0}duel/${a.file})`);put('--duel-cols',a.cols*100+'%');put('--duel-frame',i*100/(a.cols-1)+'%');put('--duel-size',scale*100+'%');
 put('--duel-left',50-scale*a.cx[i]/c*100+'%');put('--duel-bottom',-(c-a.foot[i])/c*scale*100+'%');put('--duel-tone',a.tone||'none');put('--duel-mx',dx*90/scale+'%');put('--duel-my',-dy*90/scale+'%');}
const pose=(el,f,ref,dx,dy)=>typeof ref==='number'?frame(el,f,ref,dx||0,true):cell(el,f,ref,dx,dy);
function run(el,f,steps){if(el._tween)el._tween.forEach(clearTimeout);const battle=D;pose(el,f,...[steps[0][0],steps[0][2],steps[0][3]]);el._tween=steps.slice(1).map(([ref,at,dx,dy])=>setTimeout(()=>{if(D===battle)pose(el,f,ref,dx,dy);},at));}
// 접촉 컷마다 무기 길이가 다르므로 그 컷의 끝이 상대에게 닿을 만큼만 다가간다.
function reachFor(el,[name,i],strong){const o=D?.artLayout,a=JVDM.atlas[name];if(!o)return;const r=(a.right[i]-a.cx[i])/a.h*(a.fit?.[i]||1);
 el.style.setProperty(strong?'--duel-swing-strong':'--duel-swing',String(Math.max(0,Math.min(1.25,(2*o.stance-r*o.human-.10*o.human)/o.fighter))));el.style.setProperty(strong?'--duel-clash-strong':'--duel-clash-normal',String(Math.max(0,(o.stance-r*o.human)/o.fighter)));}
// 화면에 보이는 순서대로 사람마다 좌우를 번갈아 친다. 첫 공격과 필살기 뒤의 첫 공격은 우→좌.
function nextDir(el,b=D){const m=b.swingDir||(b.swingDir={}),k=el.id;return m[k]=m[k]==='RL'?'LR':'RL';}
function motionAct(el,f,name,time){const m=motionOf(f);if(!m)return false;const v=el._move,cut=v&&v.h!=='sp'?m.attack[v.h][v.dir]:null,back=cut&&m.attack[v.h][v.dir==='RL'?'LR':'RL'][0];
 if(cut&&name==='wind'||cut&&name==='windIdle'){reachFor(el,cut[1]);run(el,f,name==='windIdle'?[TWEEN[f.sheet]?.loaded?[9,0,10,0]:[1,0,0,0],[cut[0],30]]:[[cut[0],0]]);return true;}
 if(cut&&name==='strike'){run(el,f,[[cut[1],0]]);return true;}
 if(cut&&name==='follow'){run(el,f,[[back,0]]);return true;}
 if(name==='riposte'){v.h='mid';v.dir=nextDir(el);const c=m.attack.mid[v.dir];reachFor(el,c[1]);run(el,f,[[c[0],0]]);return true;}
 if(name==='spWind'){const z=time.special;if(z===m.special){reachFor(el,z.hit[0][0],true);run(el,f,z.pre);}else{reachFor(el,m.clash.hit,true);run(el,f,m.clash.wind);}return true;}
 if(name==='spStrike'){run(el,f,time.special===m.special?m.special.hit:[[m.clash.hit,0]]);return true;}
 if(name==='spFollow'){if(time.special!==m.special)run(el,f,[[m.clash.end,0]]);return true;}
 return false;}
// 필살기 모으기 1초: 어두운 막, 인물별 기운, 기합과 함께 자기 쪽에서 들어오는 상반신. 결과 계산과는 따로 논다.
// 인물별 소리(jv_duel_motion.js 의 snd). 파일이 없으면 기존 소리를 낸다.
function own1(x,back,scale=1){if(x&&window.JV?.sfxHas?.(x.n)){snd(x.n,x.v*scale);return true;}if(back)back();return false;}
function timed(list,battle){for(const x of list||[])setTimeout(()=>{if(D===battle&&!battle.result)own1(x);},x.at);}
// 필살 기합 고르기: 고유 기합 → 나라별 건달 기합 → 이름 없는 인물 공통(남 a·b, 여 a·b) → 예전 기합.
// a·b는 사람마다 늘 같다. 파일이 없는 자리(지금은 남 b)와 55세 이상은 예전 기합 그대로. 파일이 들어오면 저절로 바뀐다.
function cryName(f){const h=n=>window.JV?.sfxHas?.(n),V='jv_vo_duel_',m=window.JVDM?.sets[f.sheet],id=f.who||f.id,c=(f.who&&window.JVCOMP?.C?.[f.who])||f.faceData,sheet=String(f.sheet||'');
 for(const k of [m?.voice||id,!f.who&&/^thug_/.test(sheet)?sheet:''])if(k&&h(V+k+'_sp'))return V+k+'_sp';
 const sx=window.JVRC?.personSex?.(id,c),her=sx==='f'||(!sx&&(/_woman$/.test(sheet)||sheet==='ba_slaver')),age=+(String(c?.who||'').match(/(?:남|여)\s*(\d+)/)?.[1]||0);
 const old=age>=55||/^gen_old_/.test(sheet),key=String(f.who||f.ko||f.id||''),b=[...key].reduce((a,x)=>(a*31+x.codePointAt(0))%9973,7)%2,n=V+'gen_'+(her?'female_':'male_')+'ab'[b]+'_sp';
 return !old&&h(n)?n:her&&h('melee_fcry')?'melee_fcry':'melee_cry';}
function cry(f,vol=.9){const n=cryName(f);snd(n,n.startsWith('jv_')?vol*(window.JVDM?.sets[f.sheet]?.voiceVol??1):vol);duck();}
let duckT=0;
function duck(){const A=window.JV?.AU;if(!A?.bgm||!(A.vol>0)||!(A.sfx>0))return;A.bgm.volume=A.vol*.55;clearTimeout(duckT);duckT=setTimeout(()=>{if(A.bgm)A.bgm.volume=Math.max(0,Math.min(1,A.vol));},1300);}
function cutIn(el,f,both){const m=motionOf(f);if(!m)return;const C=JVDM.CHARGE,x=document.createElement('div');x.className='dcut '+(el.id==='dfR'?'r':'l');x.style.setProperty('--cut-art',`url(${A0}duel/${m.cutin.file})`);x.style.setProperty('--cut-ratio',m.cutin.ratio);
 const ms=C.cutIn+C.cutHold+C.cutOut;x.style.animationDuration=ms+'ms';if(both)x.style.setProperty('--cut-w','47vw');$('dStage').appendChild(x);setTimeout(()=>x.remove(),ms+40);}
async function charge(battle,actors){const C=window.JVDM?.CHARGE;if(!C||battle.fast)return true;const stage=$('dStage');stage.classList.add('dcharge');own1(C.snd);
 for(const [el,f] of actors){const m=motionOf(f);const u=document.createElement('i');u.className='daura '+(m?.aura||'plain');el.appendChild(u);el._aura=u;if(m)run(el,f,m.chargeAt?m.charge.map((c,i)=>[c,m.chargeAt[i]]):[[m.charge[0],0],[m.charge[1],C.cry-60]]);else if(tweened(f))act(el,f,'spWind',6,{prep:300,approach:9e5});else frame(el,f,6);el.classList.add('dgather');}
 await wait(C.cry);if(D!==battle)return false;
 actors.forEach(([el,f],n)=>setTimeout(()=>{if(D!==battle)return;cry(f,n?.75:.9);cutIn(el,f,actors.length>1);},n*C.second));
 await wait(C.total-C.cry);if(D!==battle)return false;for(const [el] of actors){el.classList.remove('dgather');const u=el._aura;u?.classList.add('burst');setTimeout(()=>u?.remove(),420);}return true;}
// 타격감(jv_duel_motion.js 의 FEEL). 소리는 무기에 맞게, 화면은 맞은 사람만 짧게. 기다리는 시간과 결과는 그대로다.
const FEEL=()=>window.JVDM?.FEEL,weaponOf=f=>FEEL()?.weapon[f?.sheet]||(String(f?.sheet).startsWith('thug_')?'fist':'blade');
function kit(name,scale,back){const S=FEEL()?.snd[name];if(!S||!window.JV?.sfxHas?.(S[0][0].n)){if(back)back();return false;}const n=D?(D.kitTurn=(D.kitTurn||0)+1):0;for(const x of S[n%S.length])snd(x.n,x.v*scale);return true;}
const hitSound=(a,v)=>kit(weaponOf(a),v/.84,()=>strikeSound('hit',v));
const specialSound=a=>{const k=FEEL()?.special[a.sheet]?.hit;return kit(k||weaponOf(a),1.18,()=>strikeSound('hit',.99));};
function guardSound(a,d,v){const w=weaponOf(a);if(FEEL()?.shield[d.sheet])return kit('shield',v,()=>strikeSound('parry',v));return w==='blade'?strikeSound('parry',v):kit(w,v*.6,()=>strikeSound('parry',v));}
function feel(aEl,dEl,a,type,h,last,bl){const F=FEEL(),sl=$('dSl');if(!F||D.fast||D.native3d){if(type==='hit'){dEl.classList.remove('dshake');void dEl.offsetWidth;dEl.classList.add('dshake');}return;}
 if(type==='miss'){sl.classList.add('miss');return;}
 const guard=type==='guard',w=weaponOf(a);if(guard)sl.classList.add('spark');else if(bl||w!=='blade'&&(h!=='sp'||w==='fist'||motionOf(a)))sl.classList.add('blunt');
 const k=guard?'guard':last?'last':h==='sp'?'sp':'hit',stop=F.stop[guard||last?k:h]||44,px=F.knock[k]*(D.artLayout?.fighter||200),el=guard?aEl:dEl,to=(el.id==='dfL'?-1:1)*px,all=stop+(last?170:guard?90:120),calm=window.matchMedia?.('(prefers-reduced-motion:reduce)').matches;
 if(!guard&&last){const r=sl.cloneNode();r.id='';r.className='dring';$('dStage').appendChild(r);setTimeout(()=>r.remove(),340);}
 if(calm||!el.animate)return;el._feel?.forEach(x=>x.cancel());
 el._feel=[el.animate([{translate:'0 0'},{translate:'0 0',offset:stop/all,easing:'ease-out'},{translate:to+'px 0',offset:(stop+38)/all,easing:'ease-in-out'},{translate:'0 0'}],all)];
 if(!guard)try{const f=`brightness(${F.flash[k]}) saturate(.8)`;el._feel.push(el.animate([{filter:f},{filter:f,offset:.7},{filter:'brightness(1) saturate(1)'}],{duration:last?120:80,pseudoElement:'::before'}));}catch(e){}}
function visibleHit(el,foe,x,battle,at,a,r,d,keep){setTimeout(()=>{if(D!==battle||battle.result)return;const miss=r?.tags?.includes('빗나감'),guard=x.kind==='parry'||r?.blocked;strikeFx(el,x.last?'sp':x.h);if(x.y)$('dSl').style.setProperty('--hit-y',x.y);if(x.fall&&!miss&&!guard&&D.artLayout){const o=D.artLayout,q=$('dSl');q.style.left=parseFloat(q.style.left)+(foe.id==='dfR'?1:-1)*.3*o.human/o.w*100+'%';q.style.setProperty('--hit-y',.18);}feel(el,foe,a,miss?'miss':guard?'guard':'hit','sp',x.last);if(x.last&&d&&!miss&&!guard&&!keep)act(foe,d,'hurt',2,{contact:190,follow:0});if(!miss)own1(x.snd,()=>{const back=()=>strikeSound(guard?'parry':x.kind,x.last&&!guard?.88:.55),w=weaponOf(a);if(w==='blade')back();else kit(w,x.last&&!guard?1.05:.6,back);});},at);}
// 상대를 들어 던지는 연출(special.carry: [ms, 앞뒤, 위아래, 기울기]). 키에 대한 비율이고 +는 멀어지는 쪽·위쪽. 맞았을 때만, 그림에만 쓴다.
function carry(el,list){const o=D?.artLayout,g=k=>parseFloat(el.style.getPropertyValue(k))||0,s=g('--duel-size');if(!list||!o||!s||!el.animate||window.matchMedia?.('(prefers-reduced-motion:reduce)').matches)return;
 const dir=el.id==='dfR'?1:-1,T=list[list.length-1][0],origin=`${(50-g('--duel-left'))/s*100}% ${100-(45-g('--duel-bottom'))/s*100}%`;
 try{el.animate(list.map(([at,x,y,r])=>({offset:at/T,translate:`${x*dir*o.human}px ${-y*o.human}px`,rotate:r*dir+'deg',transformOrigin:origin})),{duration:T,pseudoElement:'::before'});}catch(e){}}
const HOLD={guard:1,hurt:2,brace:1,rest:1,stand:1,ready:1,dodge:1,settle:0};
function act(el,f,name,key,time){
 if(motionAct(el,f,name,time||{}))return;
 if(!TWEEN[f.sheet]&&motionOf(f)&&name in HOLD)return frame(el,f,HOLD[name]);
 const t=TWEEN[f.sheet];if(!t?.loaded||!t[name]||D?.fast)return frame(el,f,key);
 const steps=t[name](time||{});frame(el,f,steps[0][0],steps[0][1]);const battle=D;
 el._tween=steps.slice(1).map(([i,off,at])=>setTimeout(()=>{if(D===battle)frame(el,f,i,off,true);},Math.max(0,at)));
}
const tweened=f=>!!motionOf(f)||!!(TWEEN[f?.sheet]?.loaded&&!D?.fast);
const HUE=['','grayscale(.3) brightness(.9) contrast(1.05)','sepia(.35) brightness(.85)','grayscale(.55) brightness(.7) contrast(1.2)'];
// 묶음에 base(대기 0, 막기 1, 피격 2, 쓰러짐 8)가 있으면 옛 9컷 대신 그 그림을 쓴다.
function frame(el,f,i,off=0,chained=false){if(!chained&&el._tween){el._tween.forEach(clearTimeout);el._tween=null;}const nb=motionOf(f)?.base?.[i];if(nb){cell(el,f,nb);el.dataset.pose=i;el.style.filter=HUE[f.hue||0];return;}el.dataset.pose=i;el.style.setProperty('--duel-mx','0%');el.style.setProperty('--duel-my','0%');el.style.setProperty('--duel-tone','none');const tw=TWEEN[f.sheet],long=!!tw?.loaded;
 if(D?.native3d)window.JVCHAR3D?.frame(D.native3d,el.id==="dfR"?1:0,f,i);
 const m=unitMetrics('duel',f.sheet)||[288,160,[310,310,310,310,310,310,310,310,310]];
 const scale=.90*320/m[0];
 el.style.setProperty('--duel-art',`url(${A0}duel/${long?tw.file:`jv_duel_${f.sheet}.webp?v=${f.sheet==='yisunsin'?425:f.sheet==='choeyeong'?6:5}`})`);
 el.style.setProperty('--duel-cols',long?'1800%':'900%');el.style.setProperty('--duel-frame',`${long?i*100/17:i*12.5}%`);
 el.style.setProperty('--duel-size',`${scale*100}%`);
 el.style.setProperty('--duel-left',`${50-scale*(m[1]+off)/320*100}%`);
 el.style.setProperty('--duel-bottom',`${-(320-((i>8?tw?.foot[i-9]:m[2][i])||310))/320*scale*100}%`);
 el.style.filter=HUE[f.hue||0];}
const wait=ms=>new Promise(r=>setTimeout(r,D&&D.fast?1:ms));
// Batch-only brisk animation cadence: preparation, approach, contact, follow-through,
// recovery; no deliberate idle between committed exchanges.
// 2026-12-30 trial: 13-19% shorter per exchange. The approach stays at 155 ms (the 3D step needs 150) and contact
// keeps most of its time; the saving comes from preparation, follow-through and the idle gap.
const DUEL_CADENCE=Object.freeze({clash:[76,155,165,70,42],normal:[88,155,178,80,42],ultimate:[195,155,215,88,42],counter:[36,140,145],counterNative:160,start:20});
function exchangeCadence(slot,strong,native,clash=false){if(!slot)return {prep:strong?520:300,approach:170,contact:380,follow:220,gap:650,ctrPrep:210,ctrApproach:native?320:170,ctrHold:450};const [prep,approach,contact,follow,gap]=strong?DUEL_CADENCE.ultimate:clash?DUEL_CADENCE.clash:DUEL_CADENCE.normal;const [ctrPrep,ctrApproach,ctrHold]=DUEL_CADENCE.counter;return {prep,approach,contact,follow,gap,ctrPrep,ctrApproach:native?DUEL_CADENCE.counterNative:ctrApproach,ctrHold};}
function strikePose(el,on,strong=false){if(D?.native3d)window.JVCHAR3D?.strike(D.native3d,el.id==="dfR"?1:0,on,strong);el.classList.toggle('strike',on);if(on&&strong)el.dataset.swing='strong';else delete el.dataset.swing;const stage=$('dStage');stage.classList.toggle('duel-clash', $('dfL').classList.contains('strike')&&$('dfR').classList.contains('strike'));}
function strikeFx(el,h,clash=false,dir=null){const sl=$('dSl');sl.className='dslash'+(h==='sp'?' sp':'');sl.dataset.dir=dir||'';sl.dataset.side=clash?'center':el.classList.contains('l')?'l':'r';sl.style.setProperty('--hit-y',{hi:.73,mid:.54,lo:.34,sp:.57}[h]);const pt=D?.native3d&&window.JVCHAR3D?.fx?.(D.native3d,el.id==='dfR'?1:0,h,clash);const a=D?.artLayout;sl.style.left=pt?pt.left+'%':!D?.native3d&&a?(50+(clash?0:(el.id==='dfR'?-1:1)*(a.stance-.10*a.human)/a.w*100))+'%':'';sl.style.bottom=pt?pt.bottom+'%':'';if(pt?.unarmed)sl.classList.add('punch');void sl.offsetWidth;sl.classList.add('go');}
function snd(n,v){try{window.JV?.sfx?.(n,v);}catch(e){}}
function strikeSound(kind,v){const k=kind==='parry'?'impact_parry':'impact_blade';snd(window.JV?.sfxHas?.(k)?k:kind==='parry'?'melee_clash':'melee_spear',v);}
function btns(list){const want=tutWant();$('dBtns').innerHTML=list.map(([k,t,help,cl])=>{const other=want&&k!==want,why=other?'연습에서는 안내하는 동작을 선택하세요':k==='sig'?sigText(D.p.sig.desc):help;
 return `<button class="btn ${cl||''}${want===k?' main':''}" data-d="${k}"${k==='sig'?' aria-pressed="false"':''}${other?' aria-disabled="true"':''} title="${why}">${t}<small>${other?'연습 중 사용 불가':help}</small></button>`;}).join('');}
// 해전의 같은 배에 실제 배치된 동료만, 결투 한 번에 한 차례 대신 나설 수 있다.
function reliefOffer(){
 const battle=D;
 if(!battle||battle.reliefChecked||!inNavalMelee()||battle.tut||!Number.isInteger(battle.duelFi)||battle.rounds<1||battle.p.hp<=0||battle.p.hp>battle.p.max*.30)return false;
 battle.reliefChecked=true;
 const pick=subChoices(battle.e,battle).find(x=>x.w!==(battle.p.who||battle.p.id)&&x.v>=55);
 if(!pick)return false;
 const old=battle.p,n=JVCOMP.C[pick.w];
 const stepIn=accept=>{
  if(D!==battle)return;
  battle.busy=false;
  if(accept){
   const next=mk({id:pick.w,ko:n.ko,st:JVSTAT.st(pick.w),tr:n.dtr||[],sheet:window.JVRC?.dsheet?.(pick.w)||'gen_joseon',pt:window.JVRC?.ptOf?.(pick.w)||pick.w,who:pick.w,signature:pick.sig},true);
   next.hp=Math.round(next.max*.70);next.gauge=0;
   battle.p=next;frame($('dfL'),next,0);loadTween(next);loadMotion(next);if(battle.swingDir)battle.swingDir.dfL=null;snd('melee_cry',.65);
  }
  turnUI();
  if(accept)$('dHint').textContent=`${n.ko}: 「${old.ko}, 물러서요! 이제 제가 싸울게요.」`+($('dHint').textContent?' · '+$('dHint').textContent:'');
 };
 battle.busy=true;draw();$('dMsg').textContent=`${n.ko}${josa(n.ko)} 앞으로 뛰어나와 ${old.ko}${josa2(old.ko)} 뒤로 물렸어요!`;
 $('dHint').textContent='같은 배의 동료가 대신 싸울 수 있어요. 상대의 체력과 기세는 그대로예요.';
 if(battle.autoOn||typeof battle.auto==='function')setTimeout(()=>{stepIn(true);if(D===battle&&typeof battle.auto==='function'&&!battle.busy)play(battle.auto(battle));},battle.fast?5:500);
 else{
  const el=$('dBtns');el.innerHTML='<button class="btn main" data-drelief="take">대신 싸우기</button><button class="btn" data-drelief="stay">그대로 싸우기</button>';
  el.querySelectorAll('[data-drelief]').forEach(b=>b.addEventListener('click',()=>stepIn(b.dataset.drelief==='take'),{once:true}));
  el.querySelector('[data-drelief=take]').focus();
 }
 return true;
}
function turnUI(){if(reliefOffer())return;if(batchMode(D)){if(D.plan?.running&&D.plan.index<PLAN_N){planPanel();return schedulePlanNext();}if(!D.plan||D.plan.index>=PLAN_N)D.plan=newPlan(D);return planInputUI();}const a=D.turn==='p';if(D.tut){if(a&&D.rounds>=4)D.p.gauge=100;D.e.gauge=Math.min(D.e.gauge,50);}draw();$('dHint').textContent='';
 if(a){$('dMsg').textContent='⚔ 공격 차례 — 어디를 벨까?';
  const l=[['hi','⬆ 상단','세게 ×1.3 · 막히면 빈틈'],['mid','➡ 중단','보통 · 막혀도 기세↑'],['lo','⬇ 하단','약하게 · 맞히면 휘청']];
  if(D.p.gauge>=100)l.push(['sp','💥 필살기','막을 수 없음 ×2.4','sp']);if(!D.tut&&D.p.sig&&!D.p.sig.used&&sigAttack(D.p.sig))l.push(['sig',(window.JVSIG?.icon(D.p.sig.effect,26)||'✦ ')+D.p.sig.name,sigHelp(D.p.sig)]);btns(l);}
 else{$('dMsg').textContent='🛡 막을 차례 — 어디로 올까?';
  D.pick=aiPick(D.e,D.p,true);if(D.tut){D.pick=['hi','lo','mid'][((D.rounds-1)>>1)%3];$('dHint').textContent=`👁 기색: 상대 칼끝이 ${{hi:'위로 들린다',mid:'허리 높이에 머문다',lo:'아래로 처진다'}[D.pick]}…`;}else{
  if(Math.random()<hintChance(D.p,D.e)&&D.pick!=='sp')$('dHint').textContent=`👁 기색: 상대 칼끝이 ${{hi:'위로 들린다',mid:'허리 높이에 머문다',lo:'아래로 처진다'}[D.pick]}…`;
  if(D.pick==='sp')$('dHint').textContent='⚠ 상대 기운이 끓어오른다!';}
  const l=[['hi','⬆ 상단 막기','상단을 막음'],['mid','➡ 중단 막기','중단을 막음'],['lo','⬇ 하단 막기','하단을 막음']];
  if(D.p.gauge>=100)l.push(['sp','💥 맞필살','상대 필살기와 상쇄','sp']);if(!D.tut&&D.p.sig&&!D.p.sig.used&&!sigAttack(D.p.sig))l.push(['sig',(window.JVSIG?.icon(D.p.sig.effect,26)||'✦ ')+D.p.sig.name,sigHelp(D.p.sig)]);btns(l);}autoBtn();autoKick();}
async function play(ch,slot=null,rec=null){if(!D||D.busy&&!rec||D.result||batchMode(D)&&!rec)return;const battle=D;D.busy=true;$('dBtns').innerHTML='';
 const pA=slot?slot.attacker==='p':D.turn==='p';const a=pA?D.p:D.e,d=pA?D.e:D.p;const ah=slot?(pA?slot.p:slot.e):pA?ch:D.pick;let dh=slot?(pA?slot.e:slot.p):pA?aiPick(D.e,D.p,false):ch;if(D.tut&&pA)dh=ah==='sp'?'mid':['hi','mid','lo'].find(k=>k!==ah);

 if(!rec){if(pA)D.pick=ch;a.open=a.nextMul||1;a.nextMul=0;}
 const aEl=pA?$('dfL'):$('dfR'),dEl=pA?$('dfR'):$('dfL');
 const nm=k=>k==='sp'?'필살기':H[k][0];const pace=exchangeCadence(slot,ah==='sp',D.native3d,!!rec&&!rec.hurt);
 const own=rec&&ah==='sp'&&!rec.r.cancel&&motionOf(a)?.special||null;if(own){pace.special=own;[pace.prep,pace.approach,pace.contact,pace.follow]=own.pace;}
 if(ah==='sp')D.swingDir={...D.swingDir,[pA?'dfL':'dfR']:null,...(dh==='sp'?{[pA?'dfR':'dfL']:null}:{})};aEl._move={h:ah,dir:ah==='sp'?null:nextDir(aEl)};dEl._move={h:dh==='sp'?'sp':'mid',dir:null};if(rec)planPanel();scr.classList.toggle('dquick',!!slot);
 $('dMsg').textContent=`${slot?`[${D.plan.step}/5] `:''}${a.ko}: ${nm(ah)}${pA?'':' !'}`;if(slot)$('dHint').textContent=`${D.plan.moved?`${slot.i+1}번째 명령 · `:''}내 ${planLabel(slot.p)} · 상대 ${planLabel(slot.e)}${slot.overrideP||slot.overrideE?' · 게이지 충족으로 자동 필살기':''}`;
 // A blocked blow stops at the guard (measured on the shipped drawings); a bare fist needs the leaning target closer.

 const both2=!!rec&&tweened(a)&&tweened(d);aEl.style.setProperty('--duel-trim',both2&&rec.r.blocked?(motionOf(a)?.06:TWEEN[a.sheet].trim*.9):0);pace.fist=String(a.sheet).startsWith('thug_');

 const upright=el=>el.dataset.pose==='0';

 if(ah==='sp'&&!await charge(battle,[[aEl,a],...((rec?rec.r.cancel:dh==='sp')?[[dEl,d]]:[])]))return;
 if(rec){const both=rec.r.cancel;act(aEl,a,ah==='sp'?'spWind':upright(aEl)?'windIdle':'wind',ah==='sp'?6:3,pace);if(both&&tweened(d))act(dEl,d,'spWind',6,pace);else if(tweened(d))act(dEl,d,rec.r.hit?'brace':upright(dEl)?'ready':'stand',0,pace);}else frame(aEl,a,ah==='sp'?6:3);

 if(ah==='sp'){if(!FEEL()||D.native3d||battle.fast){$('dFl').classList.remove('go');void $('dFl').offsetWidth;$('dFl').classList.add('go');}const w=!own&&FEEL()?.special[a.sheet]?.wind;if(w)timed([{...w,at:Math.max(0,pace.prep+pace.approach-w.peak)}],battle);if(!window.JVDM||battle.fast)snd('melee_cry',.9);timed(own?.snd?.wind,battle);for(const x of own?.extra||[])if(x.phase==='pre')visibleHit(aEl,dEl,x,battle,x.at,a);}
 await wait(pace.prep);if(D!==battle)return;
 strikePose(aEl,true,ah==='sp');if(rec?.r.cancel)strikePose(dEl,true,true);await wait(pace.approach);if(D!==battle)return;
 let r;if(rec){r=rec.r;slot.shown=true;planPanel();applyShown(D.view,rec,'main');}else{const sig=D.p.sig;if(sig&&!sig.used&&(D.auto||D.autoOn)&&((pA&&sigAttack(sig))||(!pA&&!sigAttack(sig)))&&ch!=='sp')sig.armed=true;
 const tried=!!(sig?.armed&&!sig.used&&ch!=='sp');r=resolve(a,d,ah,dh);if(tried&&!sig.used){sig.used=true;sig.armed=false;(r.sig||=[]).push(sig.name+' (시도 종료)');}else if(sig)sig.armed=false;}
 const after=!rec?'다음':rec.usedAt==null?'다음':`${rec.usedAt+1}번째`;
 if(D.tut){if(pA){if(ah==='sp'){D.e.hp=0;}else D.e.hp=Math.max(D.e.hp,Math.ceil(D.e.max*.3));}else D.p.hp=Math.max(D.p.hp,Math.ceil(D.p.max*.4));}
 if(rec)act(aEl,a,ah==='sp'?'spStrike':'strike',ah==='sp'?7:4,pace);else frame(aEl,a,ah==='sp'?7:4);if(r.cancel)strikePose(dEl,true,true);strikeFx(aEl,ah,r.cancel,aEl._move?.dir);if(own?.h&&!r.cancel)$('dSl').style.setProperty('--hit-y',{hi:.73,mid:.54,lo:.34}[own.h]);if(ah==='sp')$('dStage').classList.remove('dcharge');
 if(own){for(const x of own.extra)if(x.phase==='hit')visibleHit(aEl,dEl,x,battle,x.at,a,r,d,rec.finish&&d.hp<=0);if(own.retreat)setTimeout(()=>{if(D!==battle)return;aEl.style.transitionDuration=own.retreatMs+'ms';strikePose(aEl,false);setTimeout(()=>{aEl.style.transitionDuration='';},own.retreatMs+20);},own.retreat);}
 if(r.cancel){if(rec)act(dEl,d,'spStrike',7,pace);else frame(dEl,d,7);strikeSound('parry',.97);feel(aEl,dEl,a,'guard','sp');feel(dEl,aEl,d,'guard','sp');num(dEl,'상쇄!','blk');$('dMsg').textContent='💥 필살기끼리 부딪쳐 상쇄!';if(!rec)D.stat.cancel++;}
 else if(r.blocked){if(rec)act(dEl,d,'guard',1,pace);else frame(dEl,d,1);guardSound(a,d,.84);feel(aEl,dEl,a,'guard',ah);if(own)own1(own.snd?.hit,null,.45);num(dEl,r.chip?'막음 −'+r.chip:'막음','blk');$('dMsg').textContent=`🛡 ${d.ko}${josa(d.ko)} ${nm(ah)}${josa2(nm(ah))} 막았다!${r.tags.includes('빈틈')?` (빈틈 — ${after} 반격 ×1.25)`:''}${r.chip?' · 막았지만 '+r.chip+' 피해':''}`;}
 else if(r.tags.includes('빗나감')){if(rec)act(dEl,d,'dodge',0,pace);else frame(dEl,d,0);if(D.native3d)window.JVCHAR3D?.impact(D.native3d,pA?1:0,'evade');kit('whiff',1);feel(aEl,dEl,a,'miss',ah);num(dEl,'회피!','blk');$('dMsg').textContent=`${d.ko}${josa(d.ko)} 공격을 피했다! · 회피 기세 상승`;}
 else{if(own&&rec.finish&&d.hp<=0)frame(dEl,d,2);else if(rec)act(dEl,d,'hurt',2,pace);else frame(dEl,d,2);feel(aEl,dEl,a,'hit',ah,ah==='sp'&&!own?.extra?.some(x=>x.last),own?.blunt);if(own?.carry&&!battle.fast)carry(dEl,own.carry);own1(own?.snd?.hit,()=>ah==='sp'?specialSound(a):hitSound(a,.84));snd('melee_grunt',ah==='sp'?.38:.27);num(dEl,'-'+r.dmg);
  $('dMsg').textContent=`${ah==='sp'?'💥 ':''}${nm(ah)} 적중! ${d.ko} −${r.dmg}${dh==='sp'?' (맞필살 헛짚음)':''}${r.tags.includes('휘청')?` (휘청 — ${after} 공격 ×0.8)`:''}`;}
 draw();await wait(pace.contact);if(D!==battle)return;if(rec?.special){applyShown(D.view,rec,'carry');draw();}if(rec)act(aEl,a,ah==='sp'?'spFollow':'follow',ah==='sp'?7:5,pace);else frame(aEl,a,ah==='sp'?7:5);if(rec&&r.cancel&&tweened(d))act(dEl,d,'spFollow',7,pace);await wait(pace.follow);if(D!==battle)return;strikePose(aEl,false);strikePose(dEl,false);if(rec)act(aEl,a,'rest',0,pace);else frame(aEl,a,0);
 if(r.sig?.length)$('dMsg').textContent+=' · ✦ '+r.sig.join(' · ');
 if(r.ctr){if(rec&&tweened(d))act(dEl,d,'riposte',1,pace);await wait(pace.ctrPrep);if(D!==battle)return;if(!(rec&&tweened(d)))frame(dEl,d,3);strikePose(dEl,true);const cm=motionOf(d)&&dEl._move?.dir?motionOf(d).attack.mid[dEl._move.dir]:null;await wait(pace.ctrApproach);if(D!==battle)return;if(cm)run(dEl,d,[[cm[1],0]]);else frame(dEl,d,4);strikeFx(dEl,'mid',false,dEl._move?.dir);hitSound(d,.82);frame(aEl,a,2);feel(dEl,aEl,d,'hit','mid');num(aEl,'반격 -'+r.ctr);$('dMsg').textContent+=` ↩ ${d.ko}의 반격! ${a.ko} −${r.ctr}`;if(rec)applyShown(D.view,rec,'counter');draw();await wait(pace.ctrHold);if(D!==battle)return;strikePose(dEl,false);if(rec)act(aEl,a,'stand',0,pace);else frame(aEl,a,0);}
 if(rec){// the knockout, if any, always belongs to the last record shown
  const fin=rec.finish,down=pA?'p':'e';if(fin?.down!==(pA?'e':'p'))act(dEl,d,rec.r.cancel?'rest':'stand',0,pace);if(fin){act(fin.down===down?dEl:aEl,fin.down===down?d:a,'settle',0,pace);frame(fin.down===down?aEl:dEl,fin.down===down?a:d,8);await wait(900);if(D!==battle)return;D.view=null;draw();end(fin.win);if(!rec.end){const ko=D.log[D.log.length-1].recs.find(x=>x.end);$('dHint').textContent+=` · 결정타 ${ko.i+1}번째 명령`;}return;}
  await wait(pace.gap);return;}
 if(d.hp>0)frame(dEl,d,0);
 if(a.hp<=0&&d.hp>0){frame(aEl,a,8);await wait(900);if(D!==battle)return;return end(d===D.p);}
 if(d.hp<=0){frame(dEl,d,8);if(ah==='sp'&&a===D.p)D.stat.spFinish=1;await wait(900);if(D!==battle)return;return end(a===D.p);}
 await wait(pace.gap);if(D!==battle)return;D.turn=pA?'e':'p';D.rounds++;if(D.p.sig){D.p.sig.used=false;D.p.sig.armed=false;}D.busy=false;
 turnUI();if(D.auto)play(D.auto(D));}
function josa(w){const c=w.charCodeAt(w.length-1)-0xAC00;return c>=0&&c%28?'이':'가';}
function josa2(w){const c=w.charCodeAt(w.length-1)-0xAC00;return c>=0&&c%28?'을':'를';}
function num(el,t,cl){const n=document.createElement('div');n.className='dnum '+(cl||'');n.textContent=t;const st=$('dStage').getBoundingClientRect(),r=el.getBoundingClientRect();
 const pt=D?.native3d&&window.JVCHAR3D?.actorPoint?.(D.native3d,el.id==='dfR'?1:0);n.style.left=(pt?pt.left-16:r.left-st.left+r.width*.4)+'px';n.style.top=(pt?pt.top:r.top-st.top+r.height*.15)+'px';$('dStage').appendChild(n);setTimeout(()=>n.remove(),scr.classList.contains('dquick')?560:950);}
function inNavalMelee(){return !!(D?.nav&&D.onBack&&window.JVNAV?.B);}
function storyMarker(s){for(const key of ['tieDuel','rcDuel','cqDuel'])if(s?.[key])return {key,value:s[key]};return null;}
function notifyResult(b,win){if(b.notified)return;b.notified=true;try{if(JV.onDuelEnd)JV.onDuelEnd(b.foeId,win);}catch(err){}}
function end(win){if(!D||D.result)return;const s=JV.S;try{JV.sfx(win?'duel_win':'duel_lose',.8);}catch(e){}s.duel=s.duel||{win:0,lose:0,spFinish:0,cancel:0};
 if(win){s.duel.win++;s.duel.spFinish+=D.stat.spFinish;}else s.duel.lose++;s.duel.cancel+=D.stat.cancel;
 D.result=win?'win':'lose';$('dMsg').textContent=win?`🏆 ${D.p.ko} 승리! (${D.rounds+1}합)`:inNavalMelee()?`💢 ${D.p.ko} 패배… 상처를 입고 물러났어요`:D.practice?`💢 ${D.p.ko} 패배… (다치진 않았어요 — 연습이니까)`:`💢 ${D.p.ko} 패배…`;
 $('dHint').textContent=`겨루기 기록: ${s.duel.win}승 ${s.duel.lose}패 · 필살기로 끝냄 ${s.duel.spFinish} · 상쇄 ${s.duel.cancel}`;
 snd(win?'jingle_title':'ui_wrong',.8);D.busy=false;clearTimeout(D.akT);clearTimeout(D.planT);planPanel();autoBtn();if(!D.storyMarker)notifyResult(D,win);try{if(JV.addFB)JV.addFB(win?3:1,win?'1대1 승리':'1대1 패배');}catch(err){}const finished=D;if(inNavalMelee()&&D.autoOn&&D.autoReturn)setTimeout(()=>{if(D===finished&&D.autoOn&&D.result)leaveDuel();},900);btns(D.tut?[['back','← 주막으로','겨루기 끝']]:inNavalMelee()?[['back','⚔ 백병전으로',win?'기세를 몰아!':'다시 싸움터로']]:D.practice?[['again','↻ 다시','같은 상대와'],['back','겨루기 종료','원래 화면으로']]:[['back','겨루기 종료','이야기·의뢰 계속']]);}
function detachDuel(){const b=D;$('dStage').classList.remove('dcharge');clearTimeout(b.akT);clearTimeout(b.planT);window.JVCHAR3D?.end(b.native3d);D=null;scr.classList.remove('on');bgmBack();return b;}
function leaveDuel(){if(!D?.result)return;const b=detachDuel(),w=b.result==='win';if(b.storyMarker)notifyResult(b,w);if(b.onBack)return b.onBack(w);if(window.JVSTORY?.running||document.querySelector('#story.on'))return;return JV.S.inPort==null?JV.startSea(true):JV.portUI(JV.curTab||'inn');}
scr.addEventListener('click',e=>{if(e.target.closest('#dAuto')&&D){if(D.result||D.tut)return;D.autoOn=!D.autoOn;if(D.nav&&window.JVNAV&&JVNAV.B)JVNAV.B.melAuto=D.autoOn;snd('ui_click',.6);if(!D.autoOn)clearTimeout(D.akT);autoBtn();autoKick();return;}const pb=e.target.closest('[data-plan]');if(pb&&D&&batchMode(D)){if(D.busy||D.result||D.plan?.running)return;const q=D.plan,k=pb.dataset.plan;snd('ui_click',.6);if(k==='undo'){q.player.pop();q.sig.pop();q.nextSig=false;return planInputUI();}if(k==='sig'){q.nextSig=!q.nextSig;return planInputUI();}if(k==='go')return commitPlan();return appendPlan(k);}const b=e.target.closest('[data-d]');if(!b||!D)return;const k=b.dataset.d;snd('ui_click',.6);
 if(k==='back')return leaveDuel();if(k==='again'){if(D.result&&D.practice)return start(D.foeId);return;}if(D.result||D.busy)return;if(k==='sig'){const x=D.p.sig;if(!x||x.used||D.tut||(D.turn==='p')!==(sigAttack(x)))return;x.armed=!x.armed;b.classList.toggle('main',x.armed);b.setAttribute('aria-pressed',String(x.armed));b.querySelector('small').textContent=x.armed?'높이를 골라 기술 사용':sigHelp(x);draw();return;}const expected=tutWant();if(expected&&k!==expected){const el=$('dBtns').querySelector(`[data-d="${expected}"]`);if(el)el.focus();$('dMsg').textContent='연습에서는 강조된 동작을 선택하세요';return;}play(k);});
// J 12-19: 선장보다 무력이 높은 동료가 있으면 「대신 나서기」를 물어봄 (S.dsubOff = 늘 내가)
function subBest(fo){const s=JV.S;if(!window.JVSTAT||!window.JVCOMP)return null;const hv=JVSTAT.st('hero')[1];let b=null;
 for(const m of (s.party||[])){const w=m&&m.id||m;if(!w||m.home||m.fl||!JVCOMP.C[w])continue;if(fo&&(fo.id===w||String(fo.id).endsWith('_'+w)))continue;const v=JVSTAT.st(w)[1];if(v>hv&&(!b||v>b.v))b={w,v};}return b?{...b,hv}:null;}
function subChoices(fo,opt){
 const s=JV.S;if(!window.JVCOMP||!window.JVSTAT)return [];
 const fi=opt?.nav?opt.duelFi:null,eligible=Number.isInteger(fi)?new Set(Object.values(s.fleet?.[fi]?.posts||{}).concat(fi===0?Object.values(s.fpost||{}):[])):null;
 const rows=[];for(const m of s.party||[]){const w=m?.id||m;if(!w||m.home||m.fl||!JVCOMP.C[w]||eligible&&!eligible.has(w)||fo?.who===w||fo?.id===w||String(fo?.id).endsWith('_'+w))continue;
  rows.push({w,v:JVSTAT.st(w)[1],sig:window.JVSIG?.duelFor(w,s,fi)});}
 rows.sort((a,b)=>b.v-a.v);return rows;
}
function subAsk(foeId,opt,fo,options,b){
 document.querySelector('.dsub')?.remove();
 const d=document.createElement('div');d.className='awask dsub';
 d.innerHTML=`<div class="pcard" role="dialog" aria-modal="true" aria-label="1대1 참가 인물" style="width:min(94vw,440px);max-height:85dvh;overflow:auto"><b style="font-size:18px">⚔ 1대1 — 누가 나설까요?</b><p>상대: <b>${sigText(fo.ko)}</b></p><button class="btn main" data-dsub="hero">내가 나서기</button>${(()=>{const x=window.JVSIG?.duelFor("hero",JV.S,opt?.nav?opt.duelFi:null);return x?`<div><small><b>${JVSIG.icon(x.effect,20)}${sigText(x.name)}</b> · ${sigText(x.desc)}</small></div>`:"";})()}${options.map(x=>`<div style="border-top:1px solid #c9a86a;margin-top:6px;padding-top:6px"><button class="btn sm" data-dsub="${sigText(x.w)}">${sigText(JVCOMP.C[x.w].ko)} · 무력 ${x.v}${x===b?' · 추천':''}</button>${x.sig?`<div><small><b>${window.JVSIG?.icon(x.sig.effect,20)||''}${sigText(x.sig.name)}</b> · ${sigText(x.sig.desc)}</small></div>`:''}</div>`).join('')}</div>`;
 document.body.appendChild(d);d.querySelector('[data-dsub]')?.focus();d.addEventListener('click',e=>{const t=e.target.closest('[data-dsub]');if(!t)return;d.remove();start(foeId,{...(opt||{}),sub:t.dataset.dsub});});}
// 강적·유명 무장에게만 전용 곡 (음악 선택뿐, 능력치·판정은 읽기만 함)
const STRONG_MU=80;let bgmBefore=null;
function bgmBack(){try{const w=JV.AU?.want;if((w==='duel'||w==='duel_strong')&&bgmBefore!=null)JV.playBgm(bgmBefore);}catch(e){}bgmBefore=null;}
function duelMusic(fo,tut){if(tut||!fo)return 'duel';const w=fo.who,named=w&&(JV.HEROES?.some(h=>h.id===w)||window.JVRC?.isLeg?.(w));return named||fo.lv==='강'||/_boss$/.test(fo.sheet||'')||(fo.st?.[1]||0)>=STRONG_MU?'duel_strong':'duel';}
function start(foeId,opt){if(!(opt&&opt.nav)&&window.sceneWait&&window.navOn&&navOn())return sceneWait(navOn,()=>start(foeId,opt));const s=JV.S;try{window.closePops&&closePops();}catch(e){}const fo=(opt&&opt.foe)||localGenericFoe(FOES.find(f=>f.id===foeId)||FOES[0],JV.PORTS[s.inPort]);
 if(!(opt&&(opt.sub||opt.fast||opt.auto||opt.tut))){const L=subChoices(fo,opt),hv=window.JVSTAT?.st('hero')?.[1]||0,b=L.find(x=>x.v>hv);if(opt&&opt.autoOn){const pick=L.find(x=>x.sig)||b;if(pick)opt={...opt,sub:pick.w};}else{const show=L.filter(x=>x===b||x.sig);if(show.length){subAsk(foeId,opt,fo,show,b);return;}}}
 try{JV.sfx('duel_start',.8);}catch(e){}const hid=s.hero;const src=DH[hid]||DH.haeram;const sw=opt&&opt.sub&&opt.sub!=='hero'&&window.JVCOMP&&JVCOMP.C[opt.sub]?opt.sub:null;
 if(!s.traits)s.traits=src.tr.slice();
 const IB=window.JVITEM?JVITEM.stB('hero'):[0,0,0,0,0];const p=sw?mk({id:sw,ko:JVCOMP.C[sw].ko,st:JVSTAT.st(sw),tr:(JVCOMP.C[sw].dtr||[]),sheet:(window.JVRC&&JVRC.dsheet?JVRC.dsheet(sw):'gen_joseon'),pt:(window.JVRC&&JVRC.ptOf?JVRC.ptOf(sw):sw),who:sw,signature:window.JVSIG?.duelFor(sw,s,opt?.nav?opt.duelFi:null)},true):mk({id:hid,ko:(JV.HEROES.find(h=>h.id===hid)||{}).ko||hid,st:src.st.map((v,i)=>v+IB[i]),tr:s.traits,sheet:(window.JVRC?JVRC.dsheet(hid):({gileanes:'gen_euro',niccolo:'gen_euro'}[hid]||hid)),pt:hid,signature:window.JVSIG?.duelFor('hero',s,opt?.nav?opt.duelFi:null)},true);
 const rc=window.JVRC,portArt=JV.PORTS[s.inPort],registered=fo.who&&(window.JVCOMP?.C?.[fo.who]||JV.HEROES.some(h=>h.id===fo.who));
 const localSheet=rc?.personSex?.(fo.who,fo.faceData)==='f'?rc?.womanSheetForNation?.(portArt?.nat,portArt?.region):rc?.duelSheetForNation?.(portArt?.nat,portArt?.region);
 const foeSheet=fo.pirateArt||(registered?rc?.dsheet?.(fo.who):null)||fo.sheet||localSheet||'gen_pirate';
 const e=mk({id:fo.id,ko:fo.ko,st:fo.st,tr:fo.tr,sheet:foeSheet,hue:fo.hue,pt:fo.pt,who:fo.who,faceData:fo.faceData},false);
 if(D?.native3d)window.JVCHAR3D?.end(D.native3d);
 const marker=storyMarker(s),practice=FOES.some(f=>f.id===foeId)&&!marker&&!opt?.foe&&!opt?.nav&&!opt?.tut&&typeof opt?.onBack!=='function';
 D={p,e,foeId:fo.id,turn:(p.mu>=e.mu)?'p':'e',rounds:0,stat:{spFinish:0,cancel:0},busy:false,result:null,...(opt||{}),storyMarker:marker,practice,notified:false};
 // J 12-19 강제 튜토리얼: 내가 먼저, 반격·회피·버팀 없음, 필살기로 반드시 이김
 if(D.tut){D.turn='p';p.gauge=0;e.gauge=0;for(const f of [p,e]){f.training=true;f.rate=f.baseRate;f.ctr=0;f.evade=0;f.endure=0;f.sig=null;}e.guard=0;}
 const port=JV.PORTS[s.inPort],battle=D;scr.classList.remove('dquick');scr.classList.toggle('d-sea-deck',!port);scr.style.backgroundImage=`url(${A0}scene/jv_bg_deck_day.webp)`;if(port&&window.PBG)PBG.url(JV.portKey(port)).then(u=>{if(u&&D===battle)scr.style.backgroundImage=`url(${u})`;}).catch(()=>{});
 loadTween(p);loadTween(e);loadMotion(p);loadMotion(e);$('dStage').classList.remove('dcharge');for(const x of $('dStage').querySelectorAll('.daura,.dcut'))x.remove();for(const id of ['dfL','dfR'])$(id).classList.remove('dgather');frame($('dfL'),p,0);frame($('dfR'),e,0);strikePose($('dfL'),false);strikePose($('dfR'),false);
 document.querySelectorAll('.scr').forEach(x=>x.classList.toggle('on',x===scr));sizeDuel();
 const relief=opt?.nav&&Number.isInteger(D.duelFi)?subChoices(e,D).filter(x=>x.v>=55).map(x=>x.w):[];D.native3d=null; // 1:1 duels are drawn with the 2D sheets only; sailing, naval and boarding 3D are untouched

 try{const w=JV.AU?.want;if(w!=null&&w!=='duel'&&w!=='duel_strong')bgmBefore=w;JV.playBgm(duelMusic(fo,D.tut));}catch(err){}
 draw();planPanel();$('dMsg').textContent=`${fo.ko}: 「${fo.line}」`;$('dHint').textContent='';$('dBtns').innerHTML='';autoBtn();
 setTimeout(()=>{if(D!==battle||D.result)return;turnUI();if(D.auto)play(D.auto(D));},D.fast?1:900);}
function listHTML(){const s=JV.S;const d=s.duel||{win:0,lose:0};const src=DH[s.hero]||DH.haeram;
 return `<div class="pcard"><b>⚔ 겨루기 — 1대1 연습</b><small> 기록 ${d.win}승 ${d.lose}패</small>${window.XP?XP('상·중·하단 5개를 미리 고른 뒤 연속 공방을 시작해요.<br>막을 땐 같은 높이로 막으면 피해 0.<br>기세 100이면 다음 합의 명령이 자동 필살기로 바뀌고 그 칸을 소모해요. 두 사람 모두 100이면 상쇄돼요.'):''}<div style="height:4px"></div><small style="display:block;margin:-2px 0 6px">내 1대1 특성: ${(s.traits||src.tr).filter(k=>TR[k]&&TR[k][1]!=='—').map(k=>`「${TR[k][0]}」 ${TR[k][1]}`).join(' · ')||'없음'}</small><div class="glist">${FOES.map(f=>`<div class="grow"><div class="gname"><b>${f.ko}</b><small>${f.lv} · 무력 ${f.st[1]} · 체력 ${f.st[4]}${f.tr.length?' · '+f.tr.filter(k=>TR[k]&&TR[k][1]!=='—').map(k=>TR[k][0]).join('·'):''}</small></div><div class="gbtn"><button class="btn sm" data-duel="${f.id}">겨루기</button></div></div>`).join('')}</div></div>`;}
function tutWant(){if(!D||!D.tut||D.busy)return null;if(D.result)return 'back';if(D.turn==='p')return D.p.gauge>=100?'sp':(D.rounds===0?'hi':D.rounds===2?'lo':'mid');return D.pick;}
function abort(){if(!D)return false;const b=detachDuel(),w=b.result==='win';if(b.storyMarker){if(b.result)notifyResult(b,w);else if(JV.S?.[b.storyMarker.key]===b.storyMarker.value)JV.S[b.storyMarker.key]=null;}try{if(b.onBack)b.onBack(w);}catch(e){console.error(e);}return true;}
window.JVDUEL={cryName,duelMusic,localThugArt,localThugCulture,abort,tutWant,subBest,start,listHTML,resolve,mk,aiPick,FOES,DH,TR,bonus,get D(){return D}};
})();
