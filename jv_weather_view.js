/* 「세종의 야망」 날씨 보기·소리 연결 v1 (2026-12-31).
   기존 날씨(JVPORTTIME.status, stormT, S.visualWeather)를 읽기만 한다.
   날씨 확률·선원 손실·속도·시야·저장 값은 여기서 바꾸지 않는다.
   무작위는 전용 생성기를 써서 게임의 Math.random 순서를 건드리지 않는다. */
(()=>{
'use strict';
const STORM_DAYS=1.25; // stormT 25초 = 연안 항해 1.25일(20초/일). 저장된 비구름 기록에서 폭풍 구간을 다시 읽는 길이.
const MODES=['clear','rain','thunder','storm'],NAMES={clear:'맑음',rain:'비',thunder:'번개 동반 비',storm:'폭풍'};
const KIND={clear:'clear',rain:'rain',thunder:'squall',storm:'squall'};
let seed=0x5e7a11c3,force=null,night=false,strike=0,lastThunder=-1e9,turn=0,loops=[],loopKey='',loaded=false,in3d=0;
const rand=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const S=()=>window.JV?.S,live=()=>typeof stormT==='number'&&stormT>0;
const get=k=>{try{return localStorage.getItem(k);}catch(_){return null;}},put=(k,v)=>{try{localStorage.setItem(k,v);}catch(_){}};
const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
// 저장된 비구름이 폭풍으로 시작했고 아직 폭풍 구간이면 true (다시 접속해도 같은 답)
function savedStorm(s,at){const w=s?.visualWeather;return !!(w&&w.storm&&Number.isFinite(w.start)&&at>=w.start-1e-6&&at<w.start+STORM_DAYS);}
function forcedKind(){return force?KIND[force]:null;}
function read(){
 const s=S(),c=window.JVPORTTIME?.status,dark=night?.92:Math.max(0,Math.min(1,Number(c?.dark)||0));
 if(!s||!c||s.inPort!=null)return {mode:'clear',dark,forced:false};
 if(force)return {mode:force,dark,forced:true};
 const mode=live()||savedStorm(s,c.day+c.frac)?'storm':c.weather==='squall'?'thunder':c.weather==='rain'?'rain':'clear';
 return {mode,dark,forced:false};
}
function loadSheet(){
 const F=window.SFX;if(loaded||!F?.ctx||!F.sh)return;loaded=true;const o={buf:null,off:null};F.sh.push(o);
 fetch('assets/sfx/jv_sfx_weather.json?v=1').then(r=>r.json()).then(j=>o.off=j).catch(()=>{});
 fetch('assets/sfx/jv_sfx_weather.mp3?v=1').then(r=>r.arrayBuffer()).then(b=>F.ctx.decodeAudioData(b,d=>o.buf=d,()=>{})).catch(()=>{});
}
const audible=()=>{const a=window.JV?.AU;return !!(a?.unlocked&&a.sfx>0&&!document.hidden);};
const has=n=>!!window.JV?.sfxHas?.(n);
function play(n,v){if(audible()&&has(n)){window.JV.sfx?.(n,v);return true;}return false;}
function stopLoops(){for(const f of loops)try{f();}catch(_){}loops=[];loopKey='';}
// jv_ui_port_times.js의 150ms 갱신에서 부른다. 해도와 입체 화면이 같은 소리를 쓴다.
function loopSound(){
 const m=read().mode;if(m==='clear'||!audible()){if(loopKey)stopLoops();return;}
 loadSheet();
 // 폭풍 사건이 시작되면 게임이 8초짜리 비 소리를 직접 낸다. 그동안 비 반복은 쉬고 바람만 낸다.
 const opening=!force&&live()&&stormT>17,heavy=has('jv_sfx_wx_rain_heavy_loop'),wind=has('jv_sfx_wx_wind_storm_loop');
 const key=[m,opening,heavy,wind,Math.round(window.JV.AU.sfx*20)].join('|');if(key===loopKey)return;stopLoops();loopKey=key;
 const add=(n,v,f)=>{if(has(n)){const x=window.JV.sfxLoop?.(n,v,f);if(x)loops.push(x);}};
 if(m==='rain')add('sea_rain',.16,.45);
 else{
  if(!opening)heavy?add('jv_sfx_wx_rain_heavy_loop',m==='storm'?.36:.25,.6):add('sea_rain',.34,.45);
  if(m==='storm')add('jv_sfx_wx_wind_storm_loop',.50,.9);
  add('sea_waves',.16,.65);
 }
}
function thunder(now=performance.now()){
 if(now-lastThunder<8500)return null;lastThunder=now;const near=read().mode==='storm'&&turn%3===2;turn++;
 const far='jv_sfx_wx_thunder_far_'+(turn%2?1:2),n=near||!has(far)?'sea_thunder':far;play(n,near?.46:.44);return n;
}
const API={MODES,NAMES,rand,read,savedStorm,forcedKind,loopSound,stopLoops,thunder,play,has,loadSheet,
 /* 관리자 시험: 화면과 소리만 바꾸고 저장하지 않는다. null이면 실제 날씨 */
 force(m){force=MODES.includes(m)?m:null;window.JVPORTTIME?.refresh?.();return force;},get forced(){return force;},
 night(v){if(v!==undefined)night=!!v;return night;},bolt(){strike++;},get strikes(){return strike;},
 enter3d(v){in3d=v?performance.now():0;},get in3d(){return in3d>0;},
 get visual(){return get('jv_wx_fx')!=='0';},set visual(v){put('jv_wx_fx',v?'1':'0');},
 get soft(){return get('jv_wx_soft')==='1';},set soft(v){put('jv_wx_soft',v?'1':'0');},
 get low(){return get('jv_low')==='1';},reduced,get loops(){return loopKey;},
 settingsHTML(){return `<div class="row"><label><input type="checkbox" id="sWxFx" ${API.visual?'checked':''}> 입체 항해 날씨 효과</label> <label><input type="checkbox" id="sWxSoft" ${API.soft?'checked':''}> 번개 빛 약하게</label></div>`;},
 bindSettings(){const a=document.getElementById('sWxFx'),b=document.getElementById('sWxSoft');if(a)a.onchange=()=>{API.visual=a.checked;};if(b)b.onchange=()=>{API.soft=b.checked;};}
};
window.JVWX=API;
// 관리자 창
function bindAdmin(){
 const b=document.getElementById('aWeather');if(!b)return;
 b.onclick=()=>{document.querySelector('.jvwx-adm')?.remove();const d=document.createElement('div');d.className='jvwx-adm';d.setAttribute('role','group');d.setAttribute('aria-label','날씨 시험');
  d.style.cssText='position:fixed;left:50%;bottom:max(8px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9999;display:flex;flex-wrap:wrap;gap:4px;justify-content:center;align-items:center;width:max-content;max-width:calc(100vw - 16px);box-sizing:border-box;padding:6px;background:#f5edda;color:#30251b;border:1px solid #a78f62;border-radius:8px';
  const paint=()=>{d.innerHTML='<b style="font-size:13px">날씨 시험</b>'+[['real','실제 날씨'],...MODES.map(m=>[m,NAMES[m]])].map(([k,n])=>`<button class="btn sm" data-wx="${k}" aria-pressed="${(force||'real')===k}" style="min-height:36px${(force||'real')===k?';outline:2px solid #9b2d20':''}">${n}</button>`).join('')+`<button class="btn sm" data-wx="bolt" style="min-height:36px">⚡ 한 번</button><button class="btn sm" data-wx="night" aria-pressed="${night}" style="min-height:36px${night?';outline:2px solid #9b2d20':''}">밤</button><button class="btn sm" data-wx="close" style="min-height:36px">닫기</button>`;};
  d.addEventListener('click',e=>{const k=e.target.closest('[data-wx]')?.dataset.wx;if(!k)return;if(k==='close'){d.remove();return;}if(k==='bolt')API.bolt();else if(k==='night')night=!night;else API.force(k==='real'?null:k);paint();});
  paint();document.body.append(d);const c=document.getElementById('aClose');c?.click();};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bindAdmin,{once:true});else bindAdmin();
})();
