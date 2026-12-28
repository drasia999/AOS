// Pure presentation for selected native sailing models. Never takes or mutates game state.
// Sockets measured from committed model mesh in its original glTF coordinates (Y up).
export const LEGEND_FX=Object.freeze({
 geobukseon:Object.freeze({kind:'fire',label:'용머리 화염',socket:[.470,.300,0],forward:[1,0,0],duration:1550}),
 yeoldu:Object.freeze({kind:'fire',label:'용머리 화염',socket:[0,.407,-.475],forward:[0,0,-1],duration:1550}),
 baochuan:Object.freeze({kind:'gold',label:'황금 물결',socket:[0,.082,0],forward:[0,0,-1],duration:1700})
});
export function legendSpec(id){return Object.hasOwn(LEGEND_FX,id)?LEGEND_FX[id]:null;}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function texture(T,kind){const n=64,data=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 const dx=(x+.5-n/2)/(n/2),dy=(y+.5-n/2)/(n/2),r=Math.hypot(dx,dy),noise=.88+.12*Math.sin(x*1.17+y*.78)*Math.cos(y*.67-x*.29);let a,col;
 if(kind==='ring'){a=Math.max(0,1-Math.abs(r-.76)/.23)**1.65;col=[255,191,74];}
 else if(kind==='smoke'){a=Math.max(0,1-r)**1.8*noise;col=[114,105,96];}
 else if(kind==='gold'){a=Math.max(0,1-r)**2.4;col=[255,220,114];}
 else{a=Math.max(0,1-r)**1.5*noise;const c=clamp(1-r*2.1,0,1);col=[255,Math.round(72+182*c),Math.round(12+190*c)];}
 const i=(y*n+x)*4;data.set([...col,Math.round(255*a)],i);
 }const t=new T.DataTexture(data,n,n,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.needsUpdate=true;return t;}
// The attachment is a sibling of the real model, carrying its exact normalization transforms.
// This keeps camera bounds and native model disposal unaffected.
export function createLegendFx(T,boat,pivot,fit,id){const spec=legendSpec(id);if(!spec)return null;const root=new T.Group(),source=new T.Group();root.name='SailingLegendCosmetic';root.rotation.copy(pivot.rotation);root.position.copy(pivot.position);root.scale.copy(pivot.scale);source.position.copy(fit.position);source.rotation.copy(fit.rotation);source.scale.copy(fit.scale);root.add(source);boat.add(root);root.visible=false;let start=null,disposed=false;
 const textures=[],materials=[],objects=[],geometries=[];
 const makeTexture=k=>{const t=texture(T,k);textures.push(t);return t;};const sprite=(map,add)=>{const m=new T.SpriteMaterial({map,transparent:true,opacity:0,depthWrite:false,depthTest:true,toneMapped:false,blending:add?T.AdditiveBlending:T.NormalBlending});materials.push(m);const s=new T.Sprite(m);s.visible=false;source.add(s);objects.push(s);return s;};
 let flames=[],smokes=[],rings=[],gleams=[];
 if(spec.kind==='fire'){const a=makeTexture('fire'),b=makeTexture('smoke');flames=Array.from({length:10},()=>sprite(a,true));smokes=Array.from({length:7},()=>sprite(b,false));}
 else{const r=makeTexture('ring'),g=makeTexture('gold'),geom=new T.PlaneGeometry(1,1);geometries.push(geom);rings=Array.from({length:2},()=>{const m=new T.MeshBasicMaterial({map:r,transparent:true,opacity:0,depthWrite:false,depthTest:true,toneMapped:false,blending:T.AdditiveBlending,side:T.DoubleSide});materials.push(m);const o=new T.Mesh(geom,m);o.rotation.x=-Math.PI/2;o.position.set(...spec.socket);o.visible=false;source.add(o);objects.push(o);return o;});gleams=Array.from({length:3},()=>sprite(g,true));}
 function cancel(){start=null;root.visible=false;for(const o of objects){o.visible=false;o.material.opacity=0;}}
 function trigger(now){if(disposed||start!=null||!Number.isFinite(now))return false;start=now;root.visible=true;update(now);return true;}
 function update(now){if(disposed||start==null)return false;const t=now-start;if(t>=spec.duration||t<0){cancel();return false;}const [sx,sy,sz]=spec.socket,[fx,fy,fz]=spec.forward;
  const puff=(o,i,delay,life,smoke)=>{const q=(t-delay)/life;if(q<0||q>1){o.visible=false;return;}o.visible=true;const fade=Math.sin(Math.PI*clamp(q,0,1))**.7,spread=(i%3-1)*(.006+.024*q),distance=(smoke?.07:.012)+(smoke?.18:.23)*q;const rise=smoke?.055+.16*q:.01+.037*q;o.position.set(sx+fx*distance-fz*spread,sy+rise,sz+fz*distance+fx*spread);const size=smoke?.055+.14*q:.037+.105*q;o.scale.set(size*(smoke?1:1.30),size,1);o.material.opacity=fade*(smoke?.40:.88);o.material.rotation=(i%3-1)*.28;};
  if(spec.kind==='fire'){flames.forEach((o,i)=>puff(o,i,i*39,610,false));smokes.forEach((o,i)=>puff(o,i,210+i*75,850,true));}
  else{rings.forEach((o,i)=>{const q=(t-i*310)/1150;o.visible=q>=0&&q<=1;if(!o.visible)return;const k=1+.48*q;o.scale.set(.57*k,1.08*k,1);o.material.opacity=Math.sin(Math.PI*q)*.72;});gleams.forEach((o,i)=>{const q=(t-90-i*140)/960;o.visible=q>=0&&q<=1;if(!o.visible)return;o.position.set(0,.43+.12*Math.sin(q*Math.PI),[-.21,0,.22][i]);const s=.09+.07*Math.sin(Math.PI*q);o.scale.set(s,s,1);o.material.opacity=Math.sin(Math.PI*q)*.52;});}
  return true;
 }
 function dispose(){if(disposed)return;cancel();disposed=true;boat.remove(root);for(const m of materials)m.dispose();for(const t of textures)t.dispose();for(const g of geometries)g.dispose();}
 return {id,spec,root,source,trigger,update,cancel,dispose,status:()=>({id,active:start!=null,kind:spec.kind,pool:objects.length,visible:objects.filter(o=>o.visible).length})};
}
