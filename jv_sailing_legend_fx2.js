// Fictional cosmetic effects for legendary vessels in the 3D sailing scene. Purely visual: no damage, cooldown, range or save data.
// Same interface as jv_sailing_legend_fx.js (legendSpec/createLegendFx). Coordinates: boat space, bow +X, 8.7 units long.
export const LEGEND_FX=Object.freeze({
 geobukseon:Object.freeze({kind:'dragon',label:'용머리 화염',mood:'낮고 넓게 좌우로 훑는 주황 불길과 잔불',mouth:[4.02,1.93,0],aim:[1,-.16],duration:3300}),
 yeoldu:Object.freeze({kind:'triple',label:'용머리 삼연화',mood:'높고 곧게 세 번 뿜는 금빛 불줄기와 불티, 옅은 연기',mouth:[4.12,2.92,0],aim:[1,-.05],duration:3900}),
 baochuan:Object.freeze({kind:'gold',label:'황금 물결',mood:'선체를 두르는 금빛 고리와 돛대를 오르는 금가루',duration:3200}),
 changhaeseong:Object.freeze({kind:'tide',label:'푸른 물결 장벽',mood:'배 둘레에서 솟아 도는 청록 물기둥',duration:3400}),
 byeolgil:Object.freeze({kind:'star',label:'별빛 항적',mood:'돛에서 흘러 고물 뒤로 이어지는 은빛 별',duration:3800}),
 manpung:Object.freeze({kind:'wind',label:'만풍 순풍',mood:'돛을 감아 앞으로 불어 가는 옥빛 바람결',duration:3600})
});
// From the private .107 candidate: while really under way the two dragon ships breathe fire now and then; other effects stay manual.
// Timer is presentation time only, never navigation, combat or saved state.
export function createUnderwayFire(random=Math.random){
 let remaining=8,active=false,count=0;const dragon=fx=>fx.spec.kind==='dragon'||fx.spec.kind==='triple';
 function reset(){remaining=8;active=false;}
 function interval(){return 13+Math.max(0,Math.min(1,random()))*7;}
 function manual(fx,now){if(!fx?.trigger(now))return false;active=false;if(dragon(fx))remaining=interval();return true;}
 function tick(fx,now,dt,moving){
  fx.update(now);
  if(!dragon(fx)){active=false;return;}
  if(active&&!fx.status().active)active=false;
  if(!moving){if(active){fx.cancel();active=false;}return;}
  remaining-=Math.max(0,Math.min(.1,dt));
  if(remaining<=0&&!fx.status().active&&fx.trigger(now)){active=true;remaining=interval();count++;}
 }
 return {manual,tick,reset,status:()=>({remaining:Math.max(0,remaining),active,count})};
}
export function legendSpec(id){return Object.hasOwn(LEGEND_FX,id)?LEGEND_FX[id]:null;}
const HEAD=`uniform float t,dur,scale,mode,fire,live;uniform vec3 mouth,aim;
float ease(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
vec3 heading(float at){vec3 d=normalize(vec3(aim.x,aim.y,0.));if(mode>.5)return d;float s=sin(at*3.5)*.52*mix(.35,1.,live);return normalize(vec3(d.x*cos(s),d.y,d.x*sin(s)));}`;
const COMMON=`attribute vec4 seed;varying vec4 vC;varying float vS,vQ;
`+HEAD;
const NOISE=`float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// The burning core is one tapered tube that starts exactly at the lips; the loose tongues above are born inside it.
const CORE_V=HEAD+NOISE+`varying float vL,vOn,vE;varying vec3 vN;void main(){float L=position.x,a=position.y*6.2832,delay=L*.30,reach=mode>.5?6.8:5.3;vec3 d=heading(t-delay),side=normalize(vec3(-d.z,0.,d.x)),up=normalize(cross(side,d));up*=sign(up.y+.0001);
 float on=0.;if(mode>.5){for(int k=0;k<3;k++){float u=t-(.10+float(k)*.86)-delay;on=max(on,ease(0.,.07,u)*(1.-ease(.44,.62,u)));}}else{float u=t-.10-delay;on=ease(0.,.10,u)*(1.-ease(fire-.36,fire-.10,u));}
 vec3 n=side*cos(a)+up*sin(a);float w=vn(vec3(cos(a)*1.6,sin(a)*1.6,L*5.-t*7.*mix(.35,1.,live)));float R=mix(.11,mode>.5?.92:1.22,pow(L,.85))*(.72+.62*w)*mix(.55,1.,on);
 vec3 p=mouth-d*.10+d*reach*L+n*R+vec3(0.,(mode>.5?.20:.34)*L*L,0.);p.y=max(p.y,.08);vL=L;vOn=on;vN=vec3(cos(a),sin(a),L);vec4 mv=modelViewMatrix*vec4(p,1.);vec3 vn3=normalize((modelViewMatrix*vec4(n,0.)).xyz);vE=abs(dot(vn3,normalize(-mv.xyz)));gl_Position=projectionMatrix*mv;}`;
const CORE_F=NOISE+`uniform float t,mode,live;varying float vL,vOn,vE;varying vec3 vN;void main(){float s=t*mix(.4,1.,live);vec3 q=vec3(vN.xy*1.5,vL*4.6-s*6.4);float n=vn(q)*.62+vn(q*2.3+7.)*.38;float body=smoothstep(vL*.92-.10,vL*.92+.36,n+.30*(1.-vL));float a=vOn*body*pow(vE,.9)*(1.-smoothstep(.70,1.,vL))*.72;if(a<.006)discard;
 float heat=clamp(n*.75+.62*(1.-vL)-.18,0.,1.);vec3 c=mix(vec3(.62,.09,.02),mode>.5?vec3(1.,.47,.08):vec3(1.,.34,.04),smoothstep(.12,.55,heat));c=mix(c,mode>.5?vec3(1.,.84,.44):vec3(1.,.74,.30),smoothstep(.55,1.,heat));gl_FragColor=vec4(c*a,a*.62);}`;
// One draw call per layer. Every particle is a closed-form function of time, so there is nothing to accumulate or leak.
const VERT={
 // The sweep angle belongs to the moment a puff leaves the mouth, so the stream bends like a whip while the head turns.
 flame:`void main(){float life=mix(.46,.92,seed.y),born=.10+seed.x*(fire-life*.35-.10),gate=1.;if(mode>.5){born=.10+floor(seed.x*3.)*.86+fract(seed.x*3.)*.50;life=mix(.42,.78,seed.y);}vec3 d=heading(born);
 float q=(t-born)/life;vS=seed.w;vQ=q;if(q<0.||q>1.){gl_Position=vec4(9.);gl_PointSize=0.;return;}
 float reach=mode>.5?9.8:7.7,cone=mode>.5?.135:.225,run=reach*(1.-pow(1.-q,1.8))*(.80+.28*seed.z);vec2 r=vec2(seed.z-.5,fract(seed.w*7.13)-.5)*2.;vec3 side=normalize(vec3(-d.z,0.,d.x)),up=vec3(0.,1.,0.);
 vec3 p=mouth+d*run+(side*r.x+up*r.y)*(.02+cone*run)+up*(mode>.5?.55:1.25)*q*q;p+=(side*sin(t*11.+seed.w*30.)+up*cos(t*9.+seed.w*21.))*.13*q*live;p.y=max(p.y,.35+.45*q+.30*fract(seed.w*3.));
 vec3 hot=mode>.5?vec3(1.,.80,.36):vec3(1.,.70,.24),mid=mode>.5?vec3(1.,.50,.10):vec3(1.,.36,.05),end=mode>.5?vec3(.62,.11,.03):vec3(.52,.09,.02);
 vec3 c=mix(hot,mid,ease(.05,.42,q));c=mix(c,end,ease(.42,.95,q));vC=vec4(c,(1.-ease(.55,1.,q))*ease(0.,.10,q)*(mode>.5?.60:.62));
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(((mode>.5?.46:.52)+2.75*pow(q,.72))*(mode>.5?1.02:1.12)*(.72+.56*seed.y)*scale/-mv.z,3.,mode>.5?300.:320.);gl_Position=projectionMatrix*mv;/* depth only: a soft puff is not sliced where it dips to the sea */vec4 near=projectionMatrix*vec4(mv.xyz*(1.-(.5+1.9*q)/max(6.,length(mv.xyz))),1.);gl_Position.z=near.z/near.w*gl_Position.w;}`,
 smoke:`void main(){float life=mix(1.0,1.75,seed.y),born=.45+seed.x*max(.2,dur-life-.50);vec3 d=heading(min(born,fire)-.25);
 float q=(t-born)/life;vS=seed.w;vQ=q*.72;if(q<0.||q>1.){gl_Position=vec4(9.);gl_PointSize=0.;return;}float run=(mode>.5?3.6:2.6)+(mode>.5?4.6:3.4)*(1.-pow(1.-q,2.))*(.6+.4*seed.z);vec3 side=normalize(vec3(-d.z,0.,d.x));
 vec3 p=mouth+d*run+side*(seed.z-.5)*(.5+run*.34)+vec3(-.7*q*q,.35+2.3*q,0.);float lit=(1.-ease(.0,.45,q))*(1.-ease(fire-.1,fire+.3,t));vC=vec4(mix(mix(vec3(.20,.17,.16),vec3(.46,.45,.45),q),vec3(.78,.30,.08),lit*.55),.62*sin(3.1416*pow(q,.6)));
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp((.80+2.1*q)*scale/-mv.z,2.,250.);gl_Position=projectionMatrix*mv;}`,
 ember:`void main(){float life=mix(.9,1.9,seed.y),born=.22+seed.x*max(.2,fire-.35);if(mode>.5)born=.18+floor(seed.x*3.)*.86+fract(seed.x*3.)*.46;life=min(life,dur-born);float q=(t-born)/life;vS=1.;if(q<0.||q>1.){gl_Position=vec4(9.);gl_PointSize=0.;return;}
 vec3 d=heading(born),side=normalize(vec3(-d.z,0.,d.x));float far=mode>.5?8.6:6.4;vec3 p=mouth+d*(1.0+far*(1.-pow(1.-q,1.7))*(.45+.75*seed.w))+side*(seed.z-.5)*(.5+3.*q)+vec3(0.,.15+2.0*q-2.5*q*q+.9*(fract(seed.w*9.)-.4)*q,0.);p+=.12*live*vec3(sin(t*8.+seed.x*50.),cos(t*7.+seed.w*50.),sin(t*6.+seed.z*40.))*q;p.y=max(p.y,.05);
 vC=vec4(mix(vec3(1.,.74,.30),vec3(.95,.20,.03),q),(1.-q*q)*(.72+.28*live*sin(t*23.+seed.w*40.)));vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp((.15+.18*fract(seed.w*5.))*scale/-mv.z,2.4,22.);gl_Position=projectionMatrix*mv;}`,
 gold:`void main(){float life=mix(1.1,2.0,seed.y),born=seed.x*(dur-life);float q=(t-born)/life;vS=seed.w;if(q<0.||q>1.){gl_Position=vec4(9.);gl_PointSize=0.;return;}float lane=floor(seed.z*6.);float mx=-3.6+lane*1.42;
 float a=seed.w*6.283+t*2.1,r=.20+.45*sin(3.1416*q);vec3 p=vec3(mx+cos(a)*r,.3+5.4*q*(.6+.4*fract(seed.w*5.)),sin(a)*r*1.3);vC=vec4(mix(vec3(1.,.74,.22),vec3(1.,.95,.70),fract(seed.w*9.)),sin(3.1416*q)*(.55+.45*sin(t*11.+seed.w*40.)));
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(.20*scale/-mv.z,1.5,34.);gl_Position=projectionMatrix*mv;}`,
 tide:`void main(){float a=seed.x*6.283,front=t*2.5;float life=mix(.75,1.25,seed.y),born=fract(seed.x+.0)*1.5+fract(seed.w*3.)*.75;float q=(t-born)/life;vS=seed.w;if(q<0.||q>1.){gl_Position=vec4(9.);gl_PointSize=0.;return;}
 a+=.30*t;float rx=5.35+.5*(seed.z-.5),rz=2.65+.45*(seed.z-.5),H=mix(1.3,2.9,seed.w);vec3 p=vec3(cos(a)*rx,-.1+H*4.*q*(1.-q),sin(a)*rz);p.xz*=1.+.10*q;vC=vec4(mix(vec3(.10,.62,.66),vec3(.88,1.,.97),smoothstep(.25,.85,4.*q*(1.-q)*seed.w+.25*seed.z)),.62*sin(3.1416*q));
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp((.16+.34*seed.y)*scale/-mv.z,2.,70.);gl_Position=projectionMatrix*mv;}`,
 star:`void main(){float life=mix(1.5,2.4,seed.y),born=seed.x*(dur-life);float q=(t-born)/life;vS=seed.w;if(q<0.||q>1.){gl_Position=vec4(9.);gl_PointSize=0.;return;}
 float e=q*q*(1.5-.5*q);vec3 a=vec3(mix(1.8,-3.2,seed.z),.9+2.9*seed.w,0.),b=vec3(-6.-7.5*seed.y,.25+1.5*fract(seed.w*7.)*(.4+.6*q),(seed.z-.5)*3.2);vec3 p=mix(a,b,e);p.y+=.35*sin(q*7.+seed.x*20.);p.z+=.42*sin(q*5.+seed.w*20.);
 vC=vec4(mix(vec3(.62,.78,1.),vec3(1.,.98,.86),fract(seed.w*11.)),sin(3.1416*pow(q,.65))*(.45+.55*abs(sin(t*6.5+seed.w*50.))));vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp((.16+.30*pow(fract(seed.w*13.),5.))*scale/-mv.z,2.,58.);gl_Position=projectionMatrix*mv;}`
};
const FRAG={
 // torn tongues: a turned, noisy sprite that is eaten away with age (premultiplied, so overlaps stay orange instead of turning white)
 fire:NOISE+`varying vec4 vC;varying float vS,vQ;void main(){vec2 p=(gl_PointCoord-.5)*2.;float g=vS*6.283+vQ*1.9,cs=cos(g),sn=sin(g);p=mat2(cs,-sn,sn,cs)*p;p.x*=1.28;float r=length(p);if(r>1.)discard;float n=vn(vec3(p*2.1,vS*31.+vQ*1.7))*.64+vn(vec3(p*4.9,vS*57.-vQ*2.3))*.36;float a=smoothstep(.16+.44*vQ,.56+.40*vQ,n+.42*(1.-r))*(1.-smoothstep(.38,1.,r))*vC.a;if(a<.005)discard;vec3 c=vC.rgb*(.72+.62*n);gl_FragColor=vec4(c*a,a*.60);}`,
 smoke:NOISE+`varying vec4 vC;varying float vS,vQ;void main(){vec2 p=(gl_PointCoord-.5)*2.;float r=length(p);if(r>1.)discard;float n=vn(vec3(p*1.9,vS*31.+vQ))*.6+vn(vec3(p*4.3,vS*57.))*.4;float a=smoothstep(.12+.22*vQ,.85,n+.35*(1.-r))*(1.-smoothstep(.35,1.,r))*vC.a;if(a<.004)discard;gl_FragColor=vec4(vC.rgb*(.8+.4*n),a);}`,
 soft:`varying vec4 vC;varying float vS;void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.,n=.80+.20*sin(p.x*19.+vS*40.)*sin(p.y*17.-vS*23.);float a=pow(max(0.,1.-r),1.45)*n*vC.a;if(a<.004)discard;gl_FragColor=vec4(vC.rgb,a);}`,
 star:`varying vec4 vC;varying float vS;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float core=exp(-dot(p,p)*9.),ray=exp(-p.x*22.)*max(0.,1.-p.y)+exp(-p.y*22.)*max(0.,1.-p.x);float a=(core+ray*.62)*vC.a;if(a<.006)discard;gl_FragColor=vec4(mix(vC.rgb,vec3(1.),core*.6),a);}`
};
const PRE=T=>({blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor});
export function createLegendFx(T,boat,pivot,fit,id,options={}){
 const spec=legendSpec(id);if(!spec)return null;const low=!!options.low,calm=!!options.reduced,fireLen=spec.kind==='dragon'?2.55:spec.kind==='triple'?2.75:0,root=new T.Group();root.name='SailingLegendCosmetic';root.visible=false;boat.add(root);let start=null,disposed=false;
 const U={t:{value:0},dur:{value:spec.duration/1000},scale:{value:600},mode:{value:spec.kind==='triple'?1:0},fire:{value:fireLen},live:{value:calm?0:1},mouth:{value:new T.Vector3(...(spec.mouth||[0,0,0]))},aim:{value:new T.Vector3(...(spec.aim||[1,0]),0)}},own=[],layers=[];
 let rnd=(id.length*7919+id.charCodeAt(0)*104729)>>>0;const next=()=>{rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;return rnd/4294967296;};
 function layer(kind,count,frag,add,order=4){const n=Math.ceil(count*(low?.55:1)*(calm?.7:1)),g=new T.BufferGeometry(),s=new Float32Array(n*4);for(let i=0;i<s.length;i++)s[i]=next();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('seed',new T.BufferAttribute(s,4));
  const m=new T.ShaderMaterial({uniforms:U,vertexShader:COMMON+VERT[kind],fragmentShader:FRAG[frag],transparent:true,depthWrite:false,...(frag==='fire'?PRE(T):{blending:add?T.AdditiveBlending:T.NormalBlending})}),o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=order;o.userData.noMirror=kind==='flame'||kind==='smoke'||kind==='ember';root.add(o);own.push(g,m);layers.push(o);return o;}
 function core(){const nl=low?14:24,na=low?9:14,p=[],ix=[];for(let i=0;i<=nl;i++)for(let j=0;j<=na;j++){p.push(i/nl,j/na,0);if(i<nl&&j<na){const k=i*(na+1)+j;ix.push(k,k+na+1,k+1,k+1,k+na+1,k+na+2);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);const m=new T.ShaderMaterial({uniforms:U,vertexShader:CORE_V,fragmentShader:CORE_F,transparent:true,depthWrite:false,side:T.DoubleSide,...PRE(T)}),o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=4;root.add(o);own.push(g,m);layers.push(o);return o;}
 // Flat rings and flowing wind bands share one tiny shader.
 function sheet(g,frag,add=true,order=2){const m=new T.ShaderMaterial({uniforms:U,vertexShader:`varying vec2 vUv;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;/* depth only: rings lie on the moving swell instead of being cut by it */vec4 near=projectionMatrix*vec4(mv.xyz*(1.-1.5/max(6.,length(mv.xyz))),1.);gl_Position.z=near.z/near.w*gl_Position.w;}`,fragmentShader:`uniform float t,dur;varying vec2 vUv;float env(){return smoothstep(0.,.35,t)*(1.-smoothstep(dur-.8,dur,t));}${frag}`,transparent:true,depthWrite:false,side:T.DoubleSide,blending:add?T.AdditiveBlending:T.NormalBlending}),o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=order;root.add(o);own.push(g,m);layers.push(o);return o;}
 const flat=(w,h,y)=>{const g=new T.PlaneGeometry(w,h);g.rotateX(-Math.PI/2);g.translate(0,y,0);return g;};
 function band(r0,turns,x0,x1,y,phase){const n=90,p=[],uv=[],ix=[];for(let i=0;i<=n;i++){const q=i/n,a=q*turns*6.283+phase,r=r0*(1-.45*q),x=x0+(x1-x0)*q;for(const s of [-1,1]){p.push(x+s*.30,y+r*.82*Math.sin(a)+s*.10,r*Math.cos(a));uv.push(q,(s+1)/2);}if(i<n){const k=i*2;ix.push(k,k+2,k+1,k+1,k+2,k+3);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);return g;}
 if(spec.kind==='dragon'){layer('smoke',64,'smoke',false,3);core();layer('flame',300,'fire',true,5);layer('ember',130,'soft',true,6);}
 if(spec.kind==='triple'){layer('smoke',64,'smoke',false,3);core();layer('flame',360,'fire',true,5);layer('ember',190,'soft',true,6);}
 if(spec.kind==='gold'){layer('gold',240,'star',true);sheet(flat(17,11,.10),`void main(){vec2 p=(vUv-.5)*2.;float r=length(p),a=atan(p.y,p.x),s=0.;for(int i=0;i<3;i++){float q=fract((t-float(i)*.62)/1.86);float on=step(float(i)*.62,t);s+=on*exp(-pow((r-(.36+.60*q))/.046,2.))*sin(3.1416*q)*(.74+.26*sin(a*18.+t*3.));}s+=exp(-pow((r-.40)/.14,2.))*.20;gl_FragColor=vec4(mix(vec3(.98,.66,.16),vec3(1.,.93,.66),clamp(s*.8,0.,1.)),clamp(s*1.15,0.,1.)*env());}`,false);}
 if(spec.kind==='tide'){layer('tide',420,'soft',false);sheet(flat(15,8.4,.10),`void main(){vec2 p=(vUv-.5)*2.;float r=length(p),a=atan(p.y,p.x);float w=exp(-pow((r-.70-.018*sin(a*9.+t*4.))/.075,2.)),v=.5+.5*sin(a*14.-t*7.+r*16.);gl_FragColor=vec4(mix(vec3(.10,.66,.68),vec3(.90,1.,.97),v*w),w*(.38+.5*v)*env());}`,false);}
 if(spec.kind==='star'){layer('star',300,'star',true);sheet(flat(15,4.6,.12),`float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){vec2 p=vec2(vUv.x,(vUv.y-.5)*2.);float trail=smoothstep(1.,.55,p.x)*smoothstep(0.,.35,p.x);float body=exp(-pow(p.y/(.18+.5*(1.-p.x)),2.))*trail;vec2 g=vec2(p.x*70.+t*9.,p.y*16.);float tw=step(.93,h(floor(g)))*(1.-smoothstep(.0,.42,length(fract(g)-.5)));gl_FragColor=vec4(mix(vec3(.38,.56,1.),vec3(1.),tw),(body*.34+tw*trail*.9)*env());}`).position.x=-7.6;}
 if(spec.kind==='wind'){const f=`void main(){float q=fract(vUv.x-t*.62),head=smoothstep(0.,.10,q)*smoothstep(.62,.10,q),edge=pow(sin(3.1416*vUv.y),1.6),fine=.65+.35*sin(vUv.y*26.+vUv.x*40.);gl_FragColor=vec4(mix(vec3(.42,.93,.74),vec3(.97,1.,.93),head*edge),clamp(head*edge*fine*env()*1.35,0.,.92)*smoothstep(0.,.08,vUv.x)*smoothstep(1.,.86,vUv.x));}`;[0,2.09,4.19].forEach((ph,i)=>sheet(band(2.25-.2*i,2.1,-4.8,6.2,2.05+.12*i,ph),f,false,4));layer('gold',70,'star',true);}
 function cancel(){start=null;root.visible=false;}
 function trigger(now){if(disposed||start!=null||!Number.isFinite(now))return false;start=now;root.visible=true;update(now);return true;}
 function update(now){if(disposed||start==null)return false;/* a click can be stamped a little later than the frame that follows it: that is time zero, not the end */const e=Math.max(0,(now-start)/1000);if(e*1000>=spec.duration){cancel();return false;}U.t.value=e;return true;}
 // Water light for the scene shader: position is resolved by the caller through the boat transform.
 function glow(){if(start==null)return null;const e=U.t.value,D=U.dur.value,env=Math.min(1,e/.22)*Math.min(1,Math.max(0,(D-e)/.6));const flick=calm?0:1,out=Math.min(1,Math.max(0,(fireLen+.15-e)/.45));if(spec.kind==='dragon'){const s=Math.sin(e*3.5)*.52*(calm?.35:1);return {local:[4+3.6*Math.cos(s),0,3.6*Math.sin(s)],r:3.4,w:Math.min(1,e/.22)*out*(.40+.06*flick*Math.sin(e*19)),c:[1,.33,.06],fire:1};}
  if(spec.kind==='triple'){const q=((e-.10)%.86)/.86,on=e<2.75?Math.max(0,1-Math.abs(q-.38)*2.1):0;return {local:[8.6,0,0],r:3.9,w:Math.min(1,e/.22)*out*(calm?.30:on*.52),c:[1,.42,.09],fire:1};}
  return {gold:{local:[0,0,0],r:5.2,w:env*.42,c:[1,.70,.22]},tide:{local:[0,0,0],r:5.4,w:env*.34,c:[.10,.75,.78]},star:{local:[-7,0,0],r:4.6,w:env*.36,c:[.42,.58,1]},wind:{local:[1,0,0],r:4.4,w:env*.22,c:[.35,.9,.70]}}[spec.kind];}
 function dispose(){if(disposed)return;cancel();disposed=true;boat.remove(root);for(const x of own)x.dispose();}
 return {id,spec,root,trigger,update,cancel,dispose,glow,setScale:v=>{U.scale.value=v;},status:()=>({id,active:start!=null,kind:spec.kind,mood:spec.mood,pool:layers.length,visible:start!=null?layers.length:0,particles:layers.reduce((n,o)=>n+(o.isPoints?o.geometry.attributes.position.count:0),0)})};
}
