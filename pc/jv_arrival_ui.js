// Arrival curtain r1 (2027-01-01). 짱쌤 from DAOL ACADEMY
// Stands between "입항" and the port screen for ports that have a finished 3D harbour. The real arrival (enterPort) runs once, after the scene,
// after a skip, or at once when 3D is unavailable. Nothing is saved here; closing the game midway leaves the ship at sea as before.
(()=>{
 const MODULE=new URL('pc/jv_sailing_depth.js?v=r113',location.href).href,PORTS=new Set(['부산포','천주','믈라카','호르무즈','베르겐','베네치아','킬와','캘리컷']),seen=new Set();let busy=false,pass=false,mute=false,cur=null,tired=false; // tired: this device once could not get a scene ready in time; from then on only a shore made ahead is shown, nobody waits twice for nothing
 const css=document.createElement('style');css.textContent=`body.jv-arriving>*:not(#sailing-depth-lab):not(#jv-arrive):not(script):not(style){opacity:0!important;visibility:hidden!important;pointer-events:none!important}body.jv-arriving #sail-depth-ports,body.jv-arriving #sail-navigation-hud{display:none!important}
#jv-arrive{position:fixed;inset:0;z-index:2147480000;touch-action:none;color:#fff3d6;font-family:inherit;cursor:pointer;overflow:hidden}
#jv-arrive .veil{position:absolute;inset:0;background:#16201f center/cover no-repeat;transition:opacity .7s;box-shadow:inset 0 0 180px 60px #0b1110}
#jv-arrive.live .veil{opacity:0}#jv-arrive.out .veil{opacity:1;transition:opacity .38s;background:#0d1413!important}
#jv-arrive .jvab{position:absolute;left:0;right:0;height:8vh;background:#0b0f0f;transition:transform .6s}#jv-arrive .jvab.t{top:0}#jv-arrive .jvab.b{bottom:0}
#jv-arrive .name{position:absolute;left:max(18px,env(safe-area-inset-left));bottom:calc(8vh + 16px);text-shadow:0 2px 10px #000,0 0 3px #000}#jv-arrive .name b{display:block;font-size:clamp(24px,4.6vmin,44px);letter-spacing:.06em}#jv-arrive .name span{font-size:clamp(14px,2.2vmin,19px);opacity:.95}
#jv-arrive .act{position:absolute;right:max(12px,env(safe-area-inset-right));top:calc(8vh + 10px);display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}#jv-arrive button{min-height:44px;padding:0 16px;border-radius:9px;border:1px solid #d0b477;background:rgba(24,32,30,.82);color:#fff3d6;font:700 15px inherit;font-family:inherit;cursor:pointer}#jv-arrive button.sub{font-weight:400;font-size:13px;opacity:.88}
@media(max-height:460px){#jv-arrive .jvab{height:5vh}#jv-arrive .name{bottom:calc(5vh + 8px)}#jv-arrive .act{top:calc(5vh + 6px)}}`;document.head.append(css);
 const direct=f=>{const was=pass;pass=true;try{return f();}finally{pass=was;}};
 function begin(pi){
  if(pass)return false;if(busy)return true;const j=window.JV,s=j?.S,p=j?.PORTS?.find(q=>q.i===pi);
  if(!s||!p||mute||s.inPort!=null||j.scene!=='sea'||document.hidden||!PORTS.has(p.ko))return false;
  busy=true;void run(s,p,pi).catch(e=>console.warn('Arrival scene',e));return true;}
 async function run(s,p,pi){
  const box=document.createElement('div');box.id='jv-arrive';box.setAttribute('role','dialog');box.setAttribute('aria-label',p.ko+' 입항 장면');box.innerHTML='<div class="veil"></div><div class="jvab t"></div><div class="jvab b"></div><div class="name"><b></b><span aria-live="polite">항구로 들어가는 중</span></div><div class="act"><button type="button" class="sub" data-a="mute">다음부터 바로 입항</button><button type="button" data-a="skip">건너뛰기 ▸</button></div>';
  box.querySelector('b').textContent=p.ko;const line=box.querySelector('span'),veil=box.querySelector('.veil');let over=false,end,readyAt=null;const quit=new Promise(r=>end=r),t0=performance.now(),opener=document.activeElement;
  let why=null;const skip=w=>{if(over)return;over=true;why=w;end('skip');};
  try{const key=p.en?.toLowerCase().replace(/[^a-z]/g,'');if(window.PBG?.has(key))PBG.url(key).then(u=>{if(u&&!box.classList.contains('live'))veil.style.background=`linear-gradient(#0b111055,#0b1110aa),url("${u}") center/cover`;}).catch(()=>{});}catch(_){}
  const key=e=>{e.stopImmediatePropagation();if(e.type!=='keydown'||e.repeat)return;if(['Escape','Enter',' '].includes(e.key)){e.preventDefault();if(performance.now()-t0>500){if(e.key!=='Escape'&&document.activeElement?.dataset?.a==='mute')mute=true;skip('key');}}else if(e.key!=='Tab')e.preventDefault();};
  for(const n of ['keydown','keyup','keypress'])window.addEventListener(n,key,true);
  for(const n of ['pointerdown','pointermove','pointerup','wheel','touchstart','touchmove','touchend','dblclick'])box.addEventListener(n,e=>e.stopPropagation(),{passive:true});
  box.addEventListener('click',e=>{e.stopPropagation();const a=e.target.closest('[data-a]')?.dataset.a;if(a==='mute')mute=true;if(a||performance.now()-t0>900)skip('click');});
  const hide=()=>{if(document.hidden)skip('hidden');};document.addEventListener('visibilitychange',hide);
  document.body.append(box);document.body.classList.add('jv-arriving');box.querySelector('[data-a=skip]').focus({preventScroll:true});
  const ui={t0,gone:quit,tired,short:seen.has(pi),over:()=>over,ready:()=>{clearTimeout(slow);clearTimeout(stuck);readyAt=Math.round(performance.now()-t0);box.classList.add('live');try{window.sfx?.('sea_sail',.6);}catch(_){}},curtain:()=>box.classList.add('out'),say:k=>{const v={touch:'부두에 닿았습니다',drop:'닻을 내립니다',anchored:'닻을 내렸습니다'}[k]||'배를 맸습니다';if(line.textContent!==v)line.textContent=v;},sound:(n,v)=>{try{window.sfx?.(n,v);}catch(_){}}};
  const slow=setTimeout(()=>{tired=true;skip('slow');},12000),stuck=setTimeout(()=>{if(!window.JVSAILDEPTH)skip('no module');},6500);cur={port:p.ko,ui,started:t0};let shown=false;
  try{const go=(async()=>{const d=window.JVSAILDEPTH||await import(MODULE).then(()=>window.JVSAILDEPTH);if(over||!d?.arrive)return false;return d.arrive(p,ui);})().catch(e=>{console.warn('Arrival scene unavailable',e);return false;});
   shown=(await Promise.race([go,quit]))===true;}
  finally{clearTimeout(slow);clearTimeout(stuck);over=true;box.classList.add('out');if(shown)seen.add(pi);try{if(window.JVSAILDEPTH?.status?.()?.arrivalNote==='too slow to be worth the wait')tired=true;}catch(_){} // a note that cannot be read must not keep the ship out of port
  
   for(const n of ['keydown','keyup','keypress'])window.removeEventListener(n,key,true);document.removeEventListener('visibilitychange',hide);document.body.classList.remove('jv-arriving');busy=false;cur=null;
   const j=window.JV;last={port:p.ko,shown,why,ready:readyAt,ms:Math.round(performance.now()-t0)};try{if(j?.S===s&&s.inPort==null&&j.scene==='sea')direct(()=>j.enterPort(pi));}finally{box.style.pointerEvents='none';box.animate?.([{opacity:1},{opacity:0}],{duration:420}).finished.finally(()=>box.remove());if(!box.animate)box.remove();if(opener?.isConnected)opener.blur?.();}}}
 let last=null;
 window.JVARRIVE={module:MODULE,begin,direct,get busy(){return busy;},status:()=>({busy,mute,tired,cur:cur?.port||null,last,seen:[...seen]})};
})();
