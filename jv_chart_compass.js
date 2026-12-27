// Read-only navigation compass for the established north-up 2D chart. No WebGL dependency.
export function compassAngles(az,heading){return {north:az,bow:az+heading};}
function drawRose(ctx,cx,cy,r,az=0,heading=null,labels=true){
 const bearings=compassAngles(az,heading??0);ctx.save();ctx.translate(cx,cy);ctx.fillStyle='#eee1b9';ctx.strokeStyle='#79532f';ctx.lineWidth=Math.max(1,r*.075);
 ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.strokeStyle='#b18a4b';ctx.lineWidth=Math.max(.6,r*.045);ctx.beginPath();ctx.arc(0,0,r*.84,0,Math.PI*2);ctx.stroke();
 ctx.save();ctx.rotate(bearings.north);
 for(let i=0;i<8;i++){ctx.save();ctx.rotate(i*Math.PI/4);const major=i%2===0;ctx.fillStyle=i===0?'#8b3527':major?'#6b4928':'#b39364';ctx.beginPath();ctx.moveTo(0,-r*(major?.76:.53));ctx.lineTo(r*.095,0);ctx.lineTo(0,r*.13);ctx.lineTo(-r*.095,0);ctx.closePath();ctx.fill();ctx.restore();}
 ctx.restore();
 if(labels){ctx.font='700 '+Math.max(7,r*.36)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';for(const [i,l] of ['N','E','S','W'].entries()){const a=az+i*Math.PI/2,dx=Math.sin(a)*r*.79,dy=-Math.cos(a)*r*.79;ctx.fillStyle=l==='N'?'#8b3527':'#49321d';ctx.fillText(l,dx,dy);}}
 if(heading!=null){ctx.save();ctx.rotate(bearings.bow);ctx.strokeStyle='#362514';ctx.fillStyle='#e6bb52';ctx.lineWidth=Math.max(1,r*.065);ctx.beginPath();ctx.moveTo(0,-r*.58);ctx.lineTo(r*.21,r*.36);ctx.lineTo(0,r*.23);ctx.lineTo(-r*.21,r*.36);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
 ctx.restore();
}
export function createChartCompass(){
 const existing=document.getElementById('jv-chart-compass');if(existing)return;
 const panel=document.createElement('aside');panel.id='jv-chart-compass';panel.setAttribute('role','img');
 panel.style.cssText='display:none;position:fixed;z-index:11;right:max(8px,env(safe-area-inset-right));width:58px;height:58px;pointer-events:none';
 const cv=document.createElement('canvas');cv.width=cv.height=88;cv.style.cssText='width:100%;height:100%;display:block';panel.append(cv);document.body.append(panel);
 const ctx=cv.getContext('2d');if(!ctx){panel.remove();return;}
 let last=null;
 const tick=()=>{
  const j=window.JV,s=j?.S,hud=document.getElementById('hud');
  const active=j?.scene==='sea'&&s?.inPort==null&&hud?.classList.contains('on')&&!window.JVSAILDEPTH?.status?.()?.active&&!document.querySelector('.scr.on,#story.on,dialog[open],.awask,.encw');
  const top=Math.max(8,Math.ceil(hud?.getBoundingClientRect().bottom||0)+6),bottom=document.getElementById('hudB')?.getBoundingClientRect().top||innerHeight;
  const show=active&&top+58<Math.min(bottom,innerHeight-8);
  panel.style.display=show?'block':'none';if(!show)return;
  panel.style.top=top+'px';
  const bearing=j.presentationHeading?.('true')??(Number(s.head)||0)*Math.PI/180;if(!Number.isFinite(bearing))return;
  const degrees=((Math.round(bearing*180/Math.PI)%360)+360)%360;
  if(degrees===last)return;
  last=degrees;panel.setAttribute('aria-label','북쪽 기준 나침반 · 선수 '+degrees+'도');panel.title='선수 방향 '+degrees+'° (N=북쪽)';ctx.clearRect(0,0,88,88);drawRose(ctx,44,44,42,0,bearing,true);
 };
 setInterval(tick,250);tick();return {tick};
}
