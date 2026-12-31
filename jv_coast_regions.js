/* 세종의 야망 · 입체 항해 해안 재질(지역별) r3 · 2026-12-31 · 비공개 후보
 * 조선·일본(.100)과 중국 동남 해안(.103) 다음 지역: 황해·발해, 대만·류큐, 광동·해남, 대월·시암만, 남양 군도(r1), 그 밖의 바다(r2).
 * 그림 전용: 색과 무늬만 정한다. 물길, 높이, 항구, 나무 위치, 충돌, 저장은 읽지도 바꾸지도 않는다.
 * 구역은 부드럽게 이어지는 넓은 자연 경관 구분이며 역사 국경이나 실제 농지 조사가 아니다. */
const ease=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const box=(x,y,[x0,x1,y0,y1],f)=>ease(x0-f,x0,x)*(1-ease(x1,x1+f,x))*ease(y0-f,y0,y)*(1-ease(y1,y1+f,y));
// hsl: 숲, 들, 바위, 모래, 맨흙 / bare: 맨흙이 드러나는 정도 / field: 항구 둘레 밭무늬 세기 / mix: 기존 색 위에 덮는 정도
// motif: [모래 물결, 밭·논 조각, 물 댄 정도, 덤불 얼룩, 바위 층]의 세기. 무늬 자체는 COAST_MOTIF_SHADER가 그린다.
export const COAST_REGIONS=Object.freeze([
 {id:'bohai',ko:'황해·발해',f:.70,boxes:[[117.2,122.6,34.4,41.0]],forest:[.190,.36,.205],plain:[.128,.48,.320],rock:[.085,.17,.34],sand:[.115,.36,.46],earth:[.088,.48,.350],bare:.50,field:.72,mix:.88,motif:[0,0.75,0,0.3,0.45]},
 {id:'ryukyu',ko:'대만·류큐',f:.55,boxes:[[121.0,122.1,21.9,25.3],[123.6,130.2,24.0,28.6]],forest:[.290,.54,.150],plain:[.235,.52,.225],rock:[.120,.12,.40],sand:[.125,.36,.62],earth:[.070,.42,.31],bare:.14,field:.42,mix:.88,motif:[0,0.25,0.3,0,0.35]},
 {id:'lingnan',ko:'광동·해남',f:.60,boxes:[[107.9,115.6,20.6,24.2],[108.5,111.1,18.1,20.3]],forest:[.275,.52,.155],plain:[.215,.53,.235],rock:[.045,.32,.31],sand:[.105,.36,.50],earth:[.035,.58,.300],bare:.62,field:.62,mix:.88,motif:[0,0.7,0.8,0,0.35]},
 {id:'annam',ko:'대월·시암만',f:.70,boxes:[[104.8,107.3,16.6,21.6],[104.6,109.4,8.5,17.0],[98.6,104.6,9.8,15.2]],forest:[.300,.53,.140],plain:[.232,.47,.225],rock:[.105,.13,.34],sand:[.118,.40,.55],earth:[.055,.50,.31],bare:.30,field:.68,mix:.88,motif:[0,0.95,1,0,0.2]},
 {id:'nanyang',ko:'남양 군도',f:.70,boxes:[[95.0,106.2,-6.0,8.6],[105.0,116.0,-8.9,-5.4],[108.6,119.4,-4.4,7.4],[117.0,126.5,5.6,18.8],[118.6,131.2,-8.6,2.6]],forest:[.320,.56,.125],plain:[.262,.56,.195],rock:[.080,.10,.27],sand:[.122,.35,.60],earth:[.045,.42,.27],bare:.18,field:.40,mix:.88,motif:[0,0.45,0.9,0,0.15]},
 // r2: 인도양에서 유럽·아프리카·신대륙·남태평양까지. tier 2는 위 다섯 구역(r1)이 칠한 안쪽을 건드리지 않는다.
 {id:'bengal',ko:'벵골만',tier:2,f:0.7,boxes:[[86.3,98.3,15.6,24.2]],forest:[.285,.50,.155],plain:[.242,.44,.215],rock:[.090,.12,.34],sand:[.115,.22,.47],earth:[.090,.32,.33],bare:0.26,field:0.7,mix:.88,motif:[0,1,1,0,0]},
 {id:'coromandel',ko:'코로만델·실론',tier:2,f:0.6,boxes:[[78.6,83.4,9.0,18.5],[79.6,82.2,5.7,9.9]],forest:[.215,.44,.205],plain:[.165,.47,.30],rock:[.050,.20,.36],sand:[.110,.40,.55],earth:[.045,.52,.36],bare:0.46,field:0.62,mix:.88,motif:[0,0.55,0.6,0.45,0.2]},
 {id:'malabar',ko:'말라바르·고아',tier:2,f:0.6,boxes:[[73.0,77.9,7.8,18.6]],forest:[.295,.54,.145],plain:[.240,.53,.225],rock:[.035,.30,.28],sand:[.105,.38,.54],earth:[.026,.60,.31],bare:0.5,field:0.48,mix:.88,motif:[0,0.5,0.8,0,0.45]},
 {id:'gujarat',ko:'구자라트',tier:2,f:0.6,boxes:[[68.3,73.8,19.6,24.6]],forest:[.180,.32,.235],plain:[.130,.27,.165],rock:[.080,.08,.24],sand:[.105,.30,.42],earth:[.065,.16,.095],bare:.64,field:0.52,mix:.88,motif:[0,0.55,0,0.65,0.2]},
 {id:'arabia',ko:'아라비아·홍해',tier:2,f:0.8,boxes:[[33.4,60.6,12.4,30.2],[41.5,51.8,3.6,12.4],[52.0,67.5,24.6,28.0]],forest:[.095,.40,.330],plain:[.088,.52,.420],rock:[.045,.36,.215],sand:[.108,.44,.58],earth:[.055,.56,.360],bare:0.4,field:0.05,mix:.88,motif:[0.85,0,0,0.22,1]},
 {id:'swahili',ko:'동아프리카',tier:2,f:0.7,boxes:[[33.6,44.6,-21.5,2.6]],forest:[.260,.48,.17],plain:[.190,.48,.27],rock:[.110,.12,.44],sand:[.120,.30,.64],earth:[.034,.54,.34],bare:0.48,field:0.22,mix:.88,motif:[0,0.12,0,0.6,0.1]},
 {id:'madagascar',ko:'마다가스카르',tier:2,f:0.6,boxes:[[43.0,50.8,-25.8,-11.8]],forest:[.240,.46,.18],plain:[.160,.44,.29],rock:[.040,.26,.34],sand:[.112,.34,.58],earth:[.020,.62,.34],bare:0.6,field:0.12,mix:.88,motif:[0,0.15,0.6,0.35,0.7]},
 {id:'cape',ko:'희망봉',tier:2,f:0.7,boxes:[[16.5,28.5,-35.2,-31.0]],forest:[.190,.28,.23],plain:[.170,.24,.300],rock:[.090,.12,.42],sand:[.120,.26,.64],earth:[.080,.36,.39],bare:0.34,field:0.05,mix:.88,motif:[0,0,0,1,0.9]},
 {id:'namib',ko:'나미브',tier:2,f:0.7,boxes:[[11.6,16.6,-30.0,-16.0]],forest:[.090,.38,.42],plain:[.055,.62,.420],rock:[.055,.22,.32],sand:[.075,.50,.55],earth:[.040,.66,.380],bare:0.46,field:0,mix:.88,motif:[1,0,0,0.08,0.4]},
 {id:'guinea',ko:'기니만·콩고',tier:2,f:0.8,boxes:[[-14.5,14.4,-9.5,11.6]],forest:[.315,.54,.135],plain:[.255,.52,.215],rock:[.060,.16,.30],sand:[.112,.34,.56],earth:[.030,.56,.31],bare:0.36,field:0.1,mix:.88,motif:[0,0.1,0,0,0.1]},
 {id:'maghreb',ko:'북아프리카',tier:2,f:0.7,boxes:[[-12.5,11.6,30.0,37.4],[11.0,28.9,29.6,33.4]],forest:[.150,.32,.285],plain:[.122,.40,.385],rock:[.095,.18,.45],sand:[.114,.38,.58],earth:[.060,.44,.39],bare:0.4,field:0.34,mix:.88,motif:[0.35,0.2,0,0.75,0.6]},
 {id:'nile',ko:'나일 하구',tier:2,f:.5,boxes:[[29.8,32.4,29.4,31.8]],forest:[.250,.46,.180],plain:[.215,.52,.250],rock:[.105,.18,.44],sand:[.114,.38,.58],earth:[.080,.30,.27],bare:.22,field:.80,mix:.88,motif:[0.15,1,0.45,0,0]},
 {id:'mediterranean',ko:'지중해 북안',tier:2,f:0.6,boxes:[[-9.8,3.8,36.9,42.6],[3.0,19.8,37.4,45.8],[14.8,30.2,34.7,41.6],[27.0,36.6,34.4,37.6],[8.0,15.8,36.6,41.6]],forest:[.205,.32,.195],plain:[.135,.46,.315],rock:[.115,.12,.53],sand:[.118,.30,.62],earth:[.028,.56,.325],bare:.58,field:0.58,mix:.88,motif:[0,0.42,0,1,0.95]},
 {id:'blacksea',ko:'흑해',tier:2,f:0.7,boxes:[[27.2,42.0,40.8,47.0]],forest:[.225,.40,.185],plain:[.138,.52,.330],rock:[.090,.10,.38],sand:[.112,.24,.50],earth:[.075,.26,.225],bare:0.34,field:0.5,mix:.88,motif:[0,0.6,0,0.12,0.4]},
 {id:'atlantic',ko:'서유럽',tier:2,f:0.7,boxes:[[-10.8,8.6,43.2,59.2]],forest:[.300,.46,.150],plain:[.245,.46,.235],rock:[.140,.06,.56],sand:[.115,.24,.53],earth:[.105,.44,.340],bare:0.18,field:0.74,mix:.88,motif:[0,1,0,0.05,0.75]},
 {id:'baltic',ko:'발트해·노르웨이',tier:2,f:0.8,boxes:[[4.6,31.0,53.2,66.0]],forest:[.345,.34,.115],plain:[.240,.32,.205],rock:[.600,.04,.36],sand:[.115,.20,.52],earth:[.090,.24,.28],bare:0.16,field:0.46,mix:.88,motif:[0,0.45,0,0.1,0.3]},
 {id:'caribbean',ko:'카리브해',tier:2,f:0.7,boxes:[[-85.4,-59.2,10.6,27.4],[-92.0,-86.0,15.6,22.0]],forest:[.325,.52,.155],plain:[.265,.50,.23],rock:[.120,.12,.50],sand:[.125,.28,.69],earth:[.034,.48,.35],bare:0.24,field:0.1,mix:.88,motif:[0,0.08,0,0,0.3]},
 {id:'mexicogulf',ko:'멕시코만',tier:2,f:0.7,boxes:[[-98.6,-92.0,17.6,27.5]],forest:[.285,.46,.17],plain:[.225,.46,.25],rock:[.080,.12,.32],sand:[.105,.26,.48],earth:[.065,.34,.30],bare:0.24,field:0.24,mix:.88,motif:[0,0.12,0,0.15,0.2]},
 {id:'brazil',ko:'브라질 해안',tier:2,f:0.8,boxes:[[-49.0,-34.4,-25.0,-3.0]],forest:[.320,.54,.14],plain:[.260,.50,.225],rock:[.060,.10,.34],sand:[.120,.32,.66],earth:[.032,.56,.35],bare:0.4,field:0.08,mix:.88,motif:[0,0,0,0,0.35]},
 {id:'eastamerica',ko:'북미 동해안',tier:2,f:0.8,boxes:[[-82.2,-64.5,29.0,46.0]],forest:[.250,.42,.165],plain:[.205,.42,.265],rock:[.090,.06,.40],sand:[.116,.30,.60],earth:[.065,.36,.34],bare:0.18,field:0.1,mix:.88,motif:[0,0.12,0,0.12,0.1]},
 {id:'perucoast',ko:'페루 해안',tier:2,f:0.7,boxes:[[-82.0,-70.0,-18.6,-4.2]],forest:[.090,.18,.360],plain:[.082,.22,.440],rock:[.050,.14,.265],sand:[.100,.20,.52],earth:[.060,.24,.340],bare:0.44,field:0.08,mix:.88,motif:[0.9,0.05,0,0.05,0.9]},
 {id:'patagonia',ko:'파타고니아',tier:2,f:0.8,boxes:[[-76.6,-63.5,-56.0,-40.5]],forest:[.215,.28,.17],plain:[.140,.28,.30],rock:[.600,.05,.33],sand:[.110,.14,.42],earth:[.090,.22,.28],bare:0.26,field:0,mix:.88,motif:[0,0,0,0.7,0.7]},
 {id:'pacificnw',ko:'북미 서해안',tier:2,f:0.8,boxes:[[-130.0,-121.5,38.5,54.0]],forest:[.325,.40,.115],plain:[.250,.40,.20],rock:[.600,.05,.31],sand:[.105,.16,.42],earth:[.070,.28,.25],bare:0.12,field:0,mix:.88,motif:[0,0,0,0,0.3]},
 {id:'polynesia',ko:'하와이·마리아나',tier:2,f:0.6,boxes:[[-161.0,-154.0,18.0,23.0],[137.0,147.0,8.6,16.0]],forest:[.320,.54,.15],plain:[.265,.52,.215],rock:[.040,.10,.19],sand:[.115,.30,.62],earth:[.022,.46,.26],bare:0.34,field:0.06,mix:.88,motif:[0,0.1,0.6,0,0.75]},
 {id:'northaustralia',ko:'호주 북부',tier:2,f:0.8,boxes:[[112.5,147.0,-23.5,-10.2]],forest:[.175,.36,.25],plain:[.075,.54,.340],rock:[.030,.38,.34],sand:[.095,.40,.60],earth:[.022,.68,.350],bare:0.58,field:0,mix:.88,motif:[0.3,0,0,0.85,0.6]},
 {id:'southaustralia',ko:'호주 남부',tier:2,f:0.8,boxes:[[113.5,155.0,-44.0,-26.0]],forest:[.200,.28,.205],plain:[.150,.36,.32],rock:[.080,.14,.42],sand:[.120,.26,.70],earth:[.050,.42,.37],bare:0.3,field:0,mix:.88,motif:[0.1,0,0,0.75,0.55]}
].map(Object.freeze));
/** 화면 중심 둘레에 새 구역이 하나라도 걸리는지. 화면 반경(약 3.7도)보다 넉넉하게 본다. */
export function coastRegionsNear(lon,lat){const wide=5.5/Math.max(.3,Math.cos(lat*Math.PI/180)),near=COAST_REGIONS.filter(r=>r.boxes.some(b=>lon>b[0]-(r.tier?wide:5.5)&&lon<b[1]+(r.tier?wide:5.5)&&lat>b[2]-5&&lat<b[3]+5));return near.length?near:null;}
/** 한 점의 구역 비중. claimed = 이미 칠한 기존 지역의 비중(0~1): 그 안쪽은 건드리지 않는다. */
export function coastRegionWeights(near,lo,la,claimed=0,out=[]){let sum=0,peak=0,first=0;for(let k=0;k<near.length;k++){let w=0;for(const b of near[k].boxes)w=Math.max(w,box(lo,la,b,near[k].f));if(near[k].tier)w*=1-first;else first=Math.max(first,w);out[k]=w;sum+=w;peak=Math.max(peak,w);}out.length=near.length;const w=peak*(1-Math.max(0,Math.min(1,claimed)));for(let k=0;k<out.length;k++)out[k]=sum?out[k]/sum:0;return w;}
const mix5=(near,share,one,t)=>{if(one)return one.motif;for(let i=0;i<5;i++){t[i]=0;for(let k=0;k<near.length;k++)t[i]+=near[k].motif[i]*share[k];}return t;};
/** color(THREE.Color)를 그 자리에서 물들이고 {w, field}를 돌려준다. tint/tmp는 재사용하는 임시 색. */
export function paintCoastRegion(near,{lo,la,h,slope,shore,density=.55,claimed=0,portDistance},color,tint,tmp,out){
 const share=paintCoastRegion.share||(paintCoastRegion.share=[]),w=coastRegionWeights(near,lo,la,claimed,share);out.w=0;out.field=0;const M=out.motif;M[0]=M[1]=M[2]=M[3]=M[4]=M[5]=0;if(w<=0)return out;
 const soil=shore==null?ease(.30,1.40,h):ease(.55,2.6,shore),plain=soil*(1-ease(1.4,5.6,h))*(1-ease(.15,.60,slope)),rock=soil*ease(.36,1.05,slope)*ease(.6,5.8,h),forest=soil*(.32+.68*Math.max(0,Math.min(1,density)))*(1-.80*plain);
 const broad=.5+.5*Math.sin(lo*12.7+Math.sin(la*9.1))*Math.cos(la*10.9+Math.sin(lo*6.9)),fine=.5+.5*Math.sin(lo*55.3+Math.cos(la*37))*Math.cos(la*47.9),scar=ease(.52,.86,.5+.5*Math.sin(lo*23.3+Math.sin(la*19.7)*1.7)*Math.cos(la*27.1+Math.sin(lo*14.9)*1.3));
 const one=near.length===1?near[0]:share.indexOf(1)>=0?near[share.indexOf(1)]:null,mix=n=>{if(one)return one[n];let H=0,S=0,L=0;for(let k=0;k<near.length;k++){const p=near[k][n];H+=p[0]*share[k];S+=p[1]*share[k];L+=p[2]*share[k];}return [H,S,L];},num=n=>{if(one)return one[n];let a=0;for(let k=0;k<near.length;k++)a+=near[k][n]*share[k];return a;};
 const f=mix('forest');
 tint.setHSL(f[0]+.016*(broad-.5),f[1]+.09*(broad-.5),f[2]+.055*broad+.020*fine-.035*forest);
 if(plain>0){const p=mix('plain');tmp.setHSL(p[0]+.045*(broad-.5),p[1]+.12*(broad-.5),p[2]+.085*(broad-.5)+.02*fine);tint.lerp(tmp,plain*.80);}
 // 맨흙: 숲이 덜 우거진 완만한 비탈과 들의 일부에만 얼룩으로 드러난다.
 const open=scar*soil;if(open>0){const e=mix('earth');tmp.setHSL(e[0],e[1],e[2]+.05*fine);tint.lerp(tmp,num('bare')*open*(1-.55*forest)*(1-ease(5,11,h)));}
 if(rock>0){const r=mix('rock');tmp.setHSL(r[0],r[1],r[2]+.09*fine);tint.lerp(tmp,rock*.70);}
 if(soil<1){const s=mix('sand');tmp.setHSL(s[0],s[1],s[2]+.06*fine);tint.lerp(tmp,1-soil);}
 color.lerp(tint,w*num('mix'));
 out.w=w*(.25+.75*soil);
 {const q=mix5(near,share,one,out.tmp),low=1-ease(3.0,7.5,h);M[0]=q[0]*w*soil*(1-ease(.30,.80,slope));M[1]=q[1]*w*plain*low*(.30+.70*ease(.30,.62,broad));M[2]=q[2];M[3]=q[3]*w*soil*(1-.55*rock);M[4]=q[4]*w*soil;M[5]=w;}
 if(plain>.06&&portDistance){const d=portDistance(lo,la);if(d<40)out.field=plain*w*num('field')*(1-ease(11,40,d))*(.22+.78*ease(.38,.73,broad));}
 return out;
}

/** 지역 무늬 셰이더(색만). coastNoise/coastHash와 east* 값은 기존 해안 재질이 이미 계산한 것을 다시 쓴다.
 * vMotifA = (모래 물결, 밭 조각, 물 댄 정도, 덤불), vMotifB = (바위 층, 지역 비중). 비중 0이면 기존 색과 같다. */
export const COAST_MOTIF_SHADER=`if(vMotifB.y>.001){
vec3 mc=diffuseColor.rgb;vec2 mw=vCoastDetail.xz;float mpx=max(length(dFdx(mw)),length(dFdy(mw)));float mL=dot(mc,vec3(.30,.59,.11));
mc=max(vec3(0.),mix(vec3(mL),mc,1.+.42*vMotifB.y));
if(vMotifA.y>.01){vec2 fp=mw*vec2(.34,.42)+vec2(eastCanopy-.5,eastMottle-.5)*.85;float row=floor(fp.y);fp.x+=coastHash(vec2(row,3.7))*.9;vec2 fc=floor(fp),ff=fract(fp);float fk=coastHash(fc+17.),fk2=coastHash(fc+41.);vec2 fe=min(ff,1.-ff)/vec2(.34,.42);float fl=1.-smoothstep(.10,.10+max(.08,mpx*1.4),min(fe.x,fe.y));
vec3 dry=mc*mix(vec3(.72,.86,.60),vec3(1.42,1.26,.78),fk)*(.90+.2*fk2);float rice=(.5+.5*sin(mw.x*11.+fk*6.))*(1.-smoothstep(.06,.22,mpx));vec3 wet=mix(mc*vec3(.84,1.07,.70),mix(mix(vec3(.10,.17,.12),vec3(.15,.22,.15),fk2),mc*vec3(.80,1.05,.62),.25+.45*rice),step(.52,fk)*.85*smoothstep(.0,.55,min(fe.x,fe.y)));vec3 fcol=mix(dry,wet,vMotifA.z);
vec3 line=mix(mc*vec3(.46,.58,.42),mc*vec3(1.22,1.12,.80),vMotifA.z);fcol=mix(fcol,line,fl*mix(.92,.62,vMotifA.z));mc=mix(mc,fcol,vMotifA.y*(1.-smoothstep(1.6,4.5,mpx)*.5));}
if(vMotifA.x>.01){float ph=dot(mw,vec2(.83,.56))*.95+eastCanopy*5.5+eastMottle*1.6;float cr=.5+.5*sin(ph);cr=cr*cr*(3.-2.*cr);float fade=1.-smoothstep(.9,2.6,mpx*.95);mc*=1.+vMotifA.x*fade*mix(-.26,.20,cr);mc*=1.+vMotifA.x*fade*.05*sin(dot(mw,vec2(.70,.71))*6.+eastMottle*7.)*(1.-smoothstep(.1,.45,mpx));}
if(vMotifA.w>.01){float sb=coastNoise(mw*1.45+7.)*.62+eastFine*.38;float st=smoothstep(.54,.66,sb+(eastCanopy-.5)*.22);mc=mix(mc,mc*vec3(.42,.56,.36),st*vMotifA.w*.80);}
if(vMotifB.x>.01){float sl=smoothstep(.16,.55,vCoastSlope);float ly=vCoastDetail.y*2.3+eastCanopy*2.2+eastMottle*.6;float bd=smoothstep(.22,.78,coastNoise(vec2(ly*1.15,3.+eastCanopy*2.6)));float rill=coastNoise(vec2(dot(mw,vec2(.8,.6))*1.9,vCoastDetail.y*.35));mc*=1.+vMotifB.x*sl*(mix(-.17,.15,bd)+(rill-.5)*.40);}
diffuseColor.rgb=mc;}`;
