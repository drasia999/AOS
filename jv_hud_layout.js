/* 항해·해전·항구 및 주요 상세창의 사용자 화면 배치·크기 조절. */
(()=>{
'use strict';
const KEY='jv_hud_layout_v1', d=document, K=window, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let saved={};try{const x=JSON.parse(localStorage.getItem(KEY)||'{}');if(x&&typeof x==='object'&&!Array.isArray(x))saved=x;}catch(_){}
let ctx=null, draft=null, overlay=null, active=null, drag=null, marks=new Map(), applied=new Map(), scheduled=false, lastSize='', resetAll=false, inertBefore=new Map(),boardPreview=null;
// Independent non-overlapping groups. Full map/canvas and decision dialogs keep native geometry.
const sea=[['status','#hudL','항해 상태'],['menu','#hudTL','항해 메뉴'],['port','#seaPortSide','입항·정지'],['helm','#seaHelmSide','조타·조사·속도'],['wheel','#helmControl','조타 키'],['hunt','#bHuntTargets','임무 함대'],['wind','#hudR','풍향'],['zoom','#seaZoomTools','해도 확대·축소'],['badge','#seaBadge','해역 표시'],['hamlet','#jvHamlet','보급 정박지'],['north','#edN','북쪽 해역'],['east','#edE','동쪽 해역'],['south','#edS','남쪽 해역'],['west','#edW','서쪽 해역'],['hold','#holdB','시간 일시정지']];
const portHead=[['facilities','#panel .prail','항구 시설'],['heading','#panel .port-heading','항구 이름·인물'],['stats','#panel .port-header .pstat','날짜·자금'],['tools','#panel .port-quick','항구 메뉴'],['diorama','#panel [data-hanyang-diorama]','3D 항구 전경']];
const sets={
 sea,
 sea3d:sea.concat([['camera','#sail-depth-tools','3D 시점·함선·명소'],['navigation','#sail-navigation-hud','3D 나침반·주변 해도']]),
 battle:[['legend','#nLegend','필살·게이지'],['info','#nInfo','함선 정보'],['commands','#nBtns','전투 명령'],['log','#nLog','전투 메시지'],['top','#navw .ntop','해전 메뉴'],['camera','#navw .nZoom','해전 확대·회전'],['formation','#navw .nform-reopen','진형 배치'],['signature','#nSigNotice','특화기 알림'],['flag','#nZcgState','깃발 효과']],
 port:portHead.concat([['content','#panel .pbody','시설·교역·보급 내용'],['footer','#panel .pfoot','하단 메뉴']]),
 'port-view':portHead.concat([['feed','#panel .port-stage-feed','진행 중인 일'],['footer','#panel .pmb','출항 메뉴']]),
 chart:[['zoom','#panel .wvctl','세계지도 조작'],['route','#panel #autoBox','자동 항해 계획'],['return','#panel #panelIn > .row:last-child','세계지도 돌아가기']],
 character:[['window','#charw.on .cwrap','인물 정보']],
 equipment:[['window','#jvInv .jv-inv','장비 창']],
 roles:[['window','#postw.on .pw','직책 배치']],
 ship:[['window','.shipv .svin','배 정보']],
 detail:[['window','.sg-cover .sg-paper','상세 정보']],
 warehouse:[['window','.warew .pcard','창고']],
 admin:[['window','#adm','관리자']],
 panel:[['window','#panel.on:not(.port) #panelIn','메뉴 창']]
};
const q=s=>d.querySelector(s), r=e=>e.getBoundingClientRect(), shown=e=>!!e&&e.isConnected&&!e.hidden&&e.getClientRects().length&&r(e).width>0&&r(e).height>0&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none';
const blocking=()=>[...d.querySelectorAll('dialog[open],.awask,.encw,.smenu,.mutw,.svw:not(.shipv),.voy-ask,.chart-port-pick,.goask,.quest-contact,#story.on,#duel.on,#jvsum,#navw .nform,#nPop .pcard,#panel.port .port-more[open],.jvlog .log-bound,#qtw .qtin,.flwin .flin,.gfw .gfi,#jvItm .iw,.calcw .pcard,#stoneW')].some(shown);
function size(){const w=K.innerWidth,h=K.innerHeight;return {w,h,profile:w<h?'portrait':h<=540?'landscape-mobile':'landscape-desktop'};}
function context(){
 if(blocking())return null;
 if(shown(q('.sg-cover .sg-paper')))return 'detail';
 if(shown(q('.warew .pcard')))return 'warehouse';
 if(shown(q('.shipv .svin')))return 'ship';
 if(shown(q('#jvInv .jv-inv')))return 'equipment';
 if(shown(q('#postw.on .pw')))return 'roles';
 if(shown(q('#charw.on .cwrap')))return 'character';
 if(shown(q('#navw.on:not(.quick-sea)'))&&!q('#nPop .npop'))return 'battle';
 if(shown(q('#adm')))return 'admin';
 if(shown(q('#panel.port.pview.on:not(.pscenic)')))return 'port-view';
 if(shown(q('#panel.port.on:not(.pscenic)')))return 'port';
 if(shown(q('#panel.on:not(.port) #wcv')))return 'chart';
 if(shown(q('#panel.on:not(.port) #panelIn')))return 'panel';
 if(shown(q('#hud.on'))&&!q('.scr.on,.awask,dialog[open]'))return d.body.classList.contains('jv-sail3d-active')?'sea3d':'sea';
 return null;
}
function profile(name){return name+':'+size().profile;}
// 세로 화면은 폭이 좁아 갑판 머리글이 겹치므로 더 높게, 위쪽 물음 창에 덜 가리게 조금 아래에 둔다.
function boardingDefault(w,h){if(h>w*1.2){const bw=w*.96,bh=Math.min(h*.5,bw*.64);return {w:bw,h:bh,x0:(w-bw)/2,y0:Math.min(h*.42,h-bh-8)};}const bw=Math.min(w*.9,h*1.7),bh=Math.min(h*.66,bw*.5);return {w:bw,h:bh,x0:(w-bw)/2,y0:(h-bh)/2-h*.03};}
function boardRect(w,h){const b=boardingDefault(w,h),v=stored('battle').boarding;if(!valid(v))return b;const margin=4*Math.min(w/Math.max(1,K.innerWidth),h/Math.max(1,K.innerHeight)),sc=Math.min(clamp(v.s,.65,1.6),(w-margin*2)/b.w,(h-margin*2)/b.h),bw=b.w*sc,bh=b.h*sc;return {w:bw,h:bh,x0:clamp(v.x*w,margin,Math.max(margin,w-bw-margin)),y0:clamp(v.y*h,margin,Math.max(margin,h-bh-margin))};}
function previewGeometry(){if(!boardPreview)return;const {w,h}=size(),b=boardingDefault(w,h);boardPreview.style.left=b.x0+'px';boardPreview.style.top=b.y0+'px';boardPreview.style.width=b.w+'px';boardPreview.style.height=b.h+'px';}
function stored(name){const k=profile(name);if(Object.prototype.hasOwnProperty.call(saved,k))return saved[k]||{};const old=name==='sea3d'?'sea':name==='port-view'?'port':null;return old?(saved[profile(old)]||{}):{};}
function entries(name){const list=(sets[name]||[]).map(([id,sel,label])=>({id,e:q(sel),label})).filter(x=>shown(x.e));if(name==='battle'&&overlay&&boardPreview)list.push({id:'boarding',e:boardPreview,label:'백병전 화면 (안전 미리보기)',virtual:true});return list;}
function restore(e){if(!applied.has(e))return;const old=applied.get(e);for(const [k,v] of Object.entries(old))e.style[k]=v;e.classList.remove('jv-layout-custom');applied.delete(e);}
function clean(){for(const e of [...applied.keys()])restore(e);}
function valid(v){return v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.s);}
function bounds(e){const {w,h}=size(),b={l:4,t:4,r:w-4,b:h-4};for(let p=e.parentElement;p&&p!==d.body&&p!==d.documentElement;p=p.parentElement){const st=getComputedStyle(p),a=r(p);if(/hidden|clip|auto|scroll/.test(st.overflowX)){b.l=Math.max(b.l,a.left);b.r=Math.min(b.r,a.right);}if(/hidden|clip|auto|scroll/.test(st.overflowY)){b.t=Math.max(b.t,a.top);b.b=Math.min(b.b,a.bottom);}}return b;}
function lockPage(){for(const el of [...d.body.children])if(el!==overlay&&!inertBefore.has(el)){inertBefore.set(el,el.inert);el.inert=true;}}
function unlockPage(){for(const [el,v] of inertBefore)el.inert=v;inertBefore.clear();}
function place(e,v){
 if(!valid(v)){restore(e);return;}
 if(!applied.has(e))applied.set(e,{translate:e.style.translate,scale:e.style.scale,transformOrigin:e.style.transformOrigin});
 const old=applied.get(e),{w,h}=size();e.classList.add('jv-layout-custom');
 e.style.translate=old.translate;e.style.scale=old.scale;e.style.transformOrigin='top left';
 const base=r(e);if(base.width===0||base.height===0)return;
 const area=bounds(e);if(area.r-area.l<16||area.b-area.t<16){restore(e);return;}
 const s=Math.min(clamp(v.s,.65,1.6),(area.r-area.l)/base.width,(area.b-area.t)/base.height);
 e.style.scale=String(s);const b=r(e);
 const x=clamp(v.x*w,area.l,Math.max(area.l,area.r-b.width)),y=clamp(v.y*h,area.t,Math.max(area.t,area.b-b.height));
 e.style.translate=`${x-b.left}px ${y-b.top}px`;
}
const launcher=d.createElement('button');launcher.id='jv-layout-open';launcher.type='button';launcher.innerHTML='<img src="assets/ui/jv_ui_layout_edit.webp" alt="" draggable="false"><span>화면 배치·크기 조절</span>';launcher.title='화면 배치·크기 조절';launcher.setAttribute('aria-label',launcher.title);
d.body.append(launcher);launcher.hidden=true;
function host(name){return null;} // fixed, always reachable even when custom panels are moved
function canEdit(name){return !blocking()&&(name!=='battle'||K.JVNAV?.layoutEditable?.());}
function update(){
 const name=context(),key=name&&profile(name),{w,h}=size(),sz=w+'x'+h;
 if(overlay&&(name!==ctx||key!==overlay.dataset.profile||!canEdit(name))){finish(false);return;}
 if(overlay){lockPage();previewGeometry();}
 if(!overlay){
  const hst=name&&host(name),dst=hst||d.body;
  if(launcher.parentElement!==dst)dst.append(launcher);
  launcher.classList.toggle('float',!hst);
  launcher.hidden=!name||!entries(name).length||!canEdit(name);
  if(ctx!==name||lastSize!==sz){clean();ctx=name;lastSize=sz;}
 }
 if(!name)return;
 const values=overlay?draft:stored(name),list=entries(name),nodes=new Set(list.map(x=>x.e));
 for(const e of [...applied.keys()])if(!nodes.has(e))restore(e);
 for(const {id,e} of list)place(e,values[id]);
 if(overlay)paint(list);
}
function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;update();});}
function make(tag,cls,text){const e=d.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
function start(){
 if(overlay)return;ctx=context();if(!ctx||!canEdit(ctx))return;
 draft=JSON.parse(JSON.stringify(stored(ctx)));resetAll=false;
 overlay=make('div','jv-layout-edit');overlay.dataset.profile=profile(ctx);overlay.setAttribute('role','dialog');overlay.setAttribute('aria-label','화면 배치·크기 조절');overlay.setAttribute('aria-modal','true');
 const bar=make('div','jv-layout-bar');bar.innerHTML='<b>화면 배치·크기 조절</b><small>창을 끌어 이동 · 오른쪽 아래 모서리로 크기 조절</small><select class="jv-layout-pick" aria-label="조절할 인터페이스 선택"></select><span class="jv-layout-actions"><button type="button" data-ed="minus" aria-label="선택 창 작게">－</button><button type="button" data-ed="plus" aria-label="선택 창 크게">＋</button><button type="button" data-ed="bar">편집창 위치</button><button type="button" data-ed="reset">이 화면 기본</button><button type="button" data-ed="reset-all">전체 기본</button><button type="button" data-ed="cancel">취소</button><button type="button" data-ed="save">완료</button></span>';
 overlay.append(bar);if(ctx==='battle'){boardPreview=make('div','jv-layout-board-preview','백병전 화면 미리보기 · 실제 교전은 잠금');overlay.append(boardPreview);previewGeometry();}d.body.append(overlay);launcher.hidden=true;active=null;drag=null;lockPage();bar.querySelector('select').onchange=e=>{active=e.target.value||null;paint(entries(ctx));};
 overlay.addEventListener('pointerdown',down);overlay.addEventListener('pointermove',move);overlay.addEventListener('pointerup',up);overlay.addEventListener('pointercancel',up);overlay.addEventListener('lostpointercapture',up);
 let lastTouch=0;const act=k=>{if(k==='save')finish(true);else if(k==='cancel')finish(false);else if(k==='bar'){bar.classList.toggle('bottom');}else if(k==='reset'||k==='reset-all'){draft={};active=null;if(k==='reset-all')resetAll=true;bar.querySelector('small').textContent=resetAll?'완료하면 모든 화면이 기본 배치로 돌아갑니다.':'이 화면의 기본 배치입니다.';update();}else if(active)resizeBy(k==='plus'?.1:-.1);};
 overlay.addEventListener('pointerdown',ev=>{if(ev.pointerType==='touch'&&ev.target.closest('[data-ed]')){ev.preventDefault();ev.stopPropagation();}});
 overlay.addEventListener('pointerup',ev=>{const k=ev.target.closest('[data-ed]')?.dataset.ed;if(ev.pointerType==='touch'&&k){ev.preventDefault();ev.stopImmediatePropagation();lastTouch=performance.now();act(k);}});
 overlay.addEventListener('click',ev=>{ev.stopPropagation();const k=ev.target.closest('[data-ed]')?.dataset.ed;if(!k)return;if(performance.now()-lastTouch>500||ev.detail===0)act(k);});
 bar.querySelector('[data-ed=save]').focus();update();
}
function finish(commit){
 if(!overlay)return;
 if(commit){if(resetAll)saved={};saved[overlay.dataset.profile]=draft;try{localStorage.setItem(KEY,JSON.stringify(saved));}catch(_){}}
 unlockPage();resetAll=false;
 overlay.remove();overlay=null;boardPreview=null;marks.clear();draft=null;drag=null;active=null;clean();ctx=null;update();launcher.focus({preventScroll:true});
}
function paint(list){
 const picker=overlay.querySelector('.jv-layout-pick'),signature=list.map(x=>x.id).join('|');if(picker.dataset.ids!==signature){picker.replaceChildren(new Option('조절할 창 선택',''),...list.map(x=>new Option(x.label,x.id)));picker.dataset.ids=signature;}picker.value=active||'';
 const ids=new Set(list.map(x=>x.id));for(const [id,m] of marks)if(!ids.has(id)){m.remove();marks.delete(id);}
 for(const {id,e,label,virtual} of list){
  let m=marks.get(id);if(!m){m=make('div','jv-layout-mark');m.dataset.part=id;m.tabIndex=0;m.setAttribute('role','button');m.setAttribute('aria-label',label+' 위치 및 크기 조절');
   m.append(make('span','jv-layout-name',label),make('span','jv-layout-grip','↘'));overlay.append(m);marks.set(id,m);}
  const b=r(e);m.style.left=b.left+'px';m.style.top=b.top+'px';m.style.width=b.width+'px';m.style.height=b.height+'px';m.classList.toggle('selected',active===id);m.classList.toggle('virtual',!!virtual);if(virtual)e.style.visibility=active===id?'visible':'hidden';
 }
}
function current(id){const p=entries(ctx).find(x=>x.id===id);if(!p)return null;const b=r(p.e),{w,h}=size();return {p,b,v:{x:b.left/w,y:b.top/h,s:valid(draft[id])?Number(getComputedStyle(p.e).scale)||draft[id].s:1}};}
function down(ev){const mark=ev.target.closest('.jv-layout-mark');if(!mark||drag||ev.button!==0)return;const id=mark.dataset.part,cur=current(id);if(!cur)return;ev.preventDefault();ev.stopPropagation();active=id;const resize=!!ev.target.closest('.jv-layout-grip');drag={pointer:ev.pointerId,id,x:ev.clientX,y:ev.clientY,b:cur.b,v:cur.v,resize};mark.setPointerCapture(ev.pointerId);paint(entries(ctx));}
function move(ev){if(!drag||drag.pointer!==ev.pointerId)return;ev.preventDefault();ev.stopPropagation();const a=drag,{w,h}=size(),dx=ev.clientX-a.x,dy=ev.clientY-a.y;if(a.resize){
 const factor=1+(dx*a.b.width+dy*a.b.height)/(a.b.width*a.b.width+a.b.height*a.b.height);draft[a.id]={...a.v,s:clamp(a.v.s*factor,.65,1.6)};
 }else draft[a.id]={x:clamp((a.b.left+dx)/w,0,1),y:clamp((a.b.top+dy)/h,0,1),s:a.v.s};update();}
function up(ev){if(!drag||drag.pointer!==ev.pointerId)return;ev.stopPropagation();drag=null;}
function resizeBy(ds){const c=current(active);if(c){draft[active]={...c.v,s:clamp(c.v.s+ds,.65,1.6)};update();}}
K.addEventListener('keydown',ev=>{if(!overlay)return;const m=ev.target.closest?.('.jv-layout-mark');if(m)active=m.dataset.part;
 if(ev.key==='Escape'){ev.preventDefault();ev.stopImmediatePropagation();finish(false);return;}
 if(ev.target.closest?.('select')&&ev.key!=='Tab'){ev.stopImmediatePropagation();return;}
 if(active&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(ev.key)){const c=current(active);if(c){if(ev.key==='+'||ev.key==='-')resizeBy(ev.key==='+'?.1:-.1);else{const {w,h}=size(),step=ev.shiftKey?24:8;draft[active]={...c.v,x:c.v.x+(['ArrowLeft','ArrowRight'].includes(ev.key)?(ev.key==='ArrowLeft'?-step:step)/w:0),y:c.v.y+(['ArrowUp','ArrowDown'].includes(ev.key)?(ev.key==='ArrowUp'?-step:step)/h:0)};update();}}}
 if(ev.key==='Tab'){const controls=[...overlay.querySelectorAll('button,select,.jv-layout-mark')].filter(shown);const i=controls.indexOf(d.activeElement);ev.preventDefault();controls[(i+(ev.shiftKey?-1:1)+controls.length)%controls.length]?.focus();}
 else if(!['Enter',' '].includes(ev.key))ev.preventDefault();ev.stopImmediatePropagation();},true);
 launcher.addEventListener('click',e=>{e.stopPropagation();start();});
 K.addEventListener('resize',schedule);K.visualViewport?.addEventListener('resize',schedule);
 setInterval(schedule,220);
 K.JVHUDLAYOUT={get editing(){return !!overlay;},open:start,close:()=>finish(false),boardRect};
 schedule();
})();
