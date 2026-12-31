/* 세종의 야망 · 해역별 바다 물빛 r2 · 2026-12-31 · 비공개 후보
 * 입체 항해의 바다 그림에만 쓴다. 속도, 바람, 물길, 발견, 저장은 읽지도 바꾸지도 않는다.
 * 근거: 황해의 부유 토사(NASA MODIS 2019-11-07), 전 세계 포렐-울레 물빛 분류(Pitarch 외 2019, doi 10.1016/j.rse.2019.111249).
 * 나머지 해역은 맑은 난류=파랑, 산호 얕은 바다=청록, 찬 바다·강어귀=회녹이라는 일반 구분에 따른 연출이다.
 * 목록에 없는 바다는 기존 색 그대로이다. */
export const SEA_DEFAULT=Object.freeze({deep:[.030,.150,.190],crest:[.085,.330,.345],lit:[.045,.105,.095],shore:[.26,.54,.52,.30]});
// deep=깊은 물빛, crest=물마루에 비치는 색, lit=햇빛을 받은 면, shore=해안선 옆 얕은 물 띠의 색과 진하기. 뒤에 있는 구역이 앞 구역 위에 덮인다. box: 서, 동, 남, 북 / f: 가장자리에서 섞이는 폭(도)
export const SEA_REGIONS=Object.freeze([
 {id:'openpacific',ko:'태평양 난바다',f:6,boxes:[[136,180,2,29],[-180,-112,-20,30]],deep:[.007,.091,.259],crest:[.050,.285,.449],lit:[.026,.091,.123],shore:[.24,.72,.72,.60]},
 {id:'kuroshio',ko:'구로시오',f:3,boxes:[[124.5,146,24,33.2],[137,150,30,38]],deep:[.012,.088,.212],crest:[.057,.285,.414],lit:[.030,.091,.114],shore:[.23,.49,.60,.36]},
 {id:'eastsea',ko:'동해',f:2,boxes:[[130.2,139.5,36,44]],deep:[.017,.111,.194],crest:[.064,.300,.380],lit:[.034,.095,.104],shore:[.23,.50,.56,.36]},
 {id:'southchina',ko:'남중국해',f:2.5,boxes:[[107,121,6,20.6]],deep:[.012,.154,.237],crest:[.057,.375,.431],lit:[.030,.119,.119],shore:[.23,.59,.62,.36]},
 {id:'nanyang',ko:'남양 산호 바다',f:2.5,boxes:[[98,134,-9.5,6.5],[117,126,6,18]],deep:[.012,.197,.235],crest:[.071,.420,.414],lit:[.038,.134,.114],shore:[.27,.70,.60,.52]},
 {id:'indian',ko:'인도양',f:4,boxes:[[62,96,-12,17]],deep:[.009,.107,.242],crest:[.050,.300,.449],lit:[.026,.095,.123],shore:[.22,.50,.64,.36]},
 {id:'arabian',ko:'아라비아해',f:3,boxes:[[50,70,8,24.5]],deep:[.012,.126,.216],crest:[.064,.330,.397],lit:[.034,.105,.109],shore:[.23,.54,.58,.36]},
 {id:'swahili',ko:'동아프리카 산호 해안',f:2.5,boxes:[[38,51,-21,3]],deep:[.009,.170,.255],crest:[.064,.390,.431],lit:[.034,.124,.119],shore:[.28,.72,.64,.54]},
 {id:'capesea',ko:'희망봉 찬 바다',f:4,boxes:[[8,32,-42,-27]],deep:[.021,.111,.164],crest:[.078,.300,.345],lit:[.041,.095,.095],shore:[.25,.50,.52,.36]},
 {id:'atlantic',ko:'대서양 난바다',f:6,boxes:[[-62,-16,-24,34]],deep:[.008,.088,.233],crest:[.050,.270,.431],lit:[.026,.086,.119],shore:[.22,.47,.62,.36]},
 {id:'guinea',ko:'기니만',f:3,boxes:[[-9,13.5,-8,6.5]],deep:[.047,.154,.142],crest:[.099,.345,.276],lit:[.053,.110,.076],shore:[.28,.56,.44,.36]},
 {id:'westeurope',ko:'서유럽·북해',f:2.5,boxes:[[-12,9.4,43.6,61]],deep:[.052,.130,.149],crest:[.145,.300,.290],lit:[.056,.095,.085],shore:[.33,.50,.45,.36]},
 {id:'mediterranean',ko:'지중해',f:1.2,boxes:[[-5.0,36.4,30.8,40.6],[2.5,26.5,36,45.8]],deep:[.008,.088,.259],crest:[.050,.300,.449],lit:[.026,.095,.123],shore:[.22,.50,.64,.36]},
 {id:'blacksea',ko:'흑해',f:.8,boxes:[[27.8,42,40.9,47]],deep:[.020,.111,.130],crest:[.071,.300,.293],lit:[.038,.095,.081],shore:[.24,.50,.46,.36]},
 {id:'baltic',ko:'발트해',f:1,boxes:[[10.2,30.6,53.4,66]],deep:[.052,.103,.085],crest:[.110,.245,.170],lit:[.049,.081,.052],shore:[.29,.44,.31,.36]},
 {id:'redsea',ko:'홍해',f:1,boxes:[[32.4,43.4,12.6,29.8]],deep:[.008,.142,.272],crest:[.057,.390,.466],lit:[.030,.124,.128],shore:[.24,.70,.70,.60]},
 {id:'persiangulf',ko:'페르시아만',f:1,boxes:[[47.6,56.2,23.8,30.6]],deep:[.030,.201,.212],crest:[.095,.440,.400],lit:[.049,.129,.100],shore:[.36,.74,.64,.56]},
 {id:'caribbean',ko:'카리브해',f:2.5,boxes:[[-88,-60,10,26.5]],deep:[.008,.207,.276],crest:[.064,.435,.449],lit:[.034,.138,.123],shore:[.27,.76,.70,.62]},
 {id:'brazilsea',ko:'브라질 바다',f:3,boxes:[[-48,-32,-24,-3]],deep:[.012,.162,.242],crest:[.064,.375,.431],lit:[.034,.119,.119],shore:[.23,.59,.62,.36]},
 {id:'northamerica',ko:'북미 동해안',f:2.5,boxes:[[-77.5,-62,34,47]],deep:[.030,.118,.147],crest:[.085,.300,.310],lit:[.045,.095,.085],shore:[.26,.50,.48,.36]},
 {id:'humboldt',ko:'페루 찬 바다',f:3,boxes:[[-86,-70,-22,-3]],deep:[.030,.146,.149],crest:[.085,.330,.293],lit:[.045,.105,.081],shore:[.26,.54,.46,.36]},
 {id:'patagoniasea',ko:'파타고니아',f:3,boxes:[[-82,-58,-58,-40]],deep:[.033,.099,.128],crest:[.085,.270,.293],lit:[.045,.086,.081],shore:[.26,.47,.46,.36]},
 {id:'northwest',ko:'북미 서해안',f:3,boxes:[[-140,-120,38,56]],deep:[.033,.114,.130],crest:[.085,.285,.293],lit:[.045,.091,.081],shore:[.26,.49,.46,.36]},
 {id:'coralsea',ko:'호주 북부 산호 바다',f:3,boxes:[[112,154,-24,-9.8]],deep:[.012,.193,.250],crest:[.064,.420,.431],lit:[.034,.134,.119],shore:[.28,.76,.70,.62]},
 {id:'southernsea',ko:'호주 남쪽 바다',f:3,boxes:[[112,156,-46,-30]],deep:[.016,.118,.186],crest:[.064,.300,.380],lit:[.034,.095,.104],shore:[.23,.50,.56,.36]},
 {id:'yellowsea',ko:'황해',f:1.4,boxes:[[119.6,125.2,33.6,39.6]],deep:[.079,.162,.142],crest:[.215,.350,.265],lit:[.068,.110,.071],shore:[.50,.52,.38,.50]},
 {id:'bohaisea',ko:'발해',f:1,boxes:[[117.4,121.2,37.2,41]],deep:[.120,.170,.117],crest:[.310,.385,.250],lit:[.079,.105,.062],shore:[.56,.53,.36,.56]},
 {id:'yangtze',ko:'장강 하구',f:1,boxes:[[120.4,122.8,30.2,33.6]],deep:[.117,.162,.117],crest:[.305,.370,.250],lit:[.079,.105,.062],shore:[.56,.53,.37,.56]},
 {id:'gangesmouth',ko:'갠지스 하구',f:1.2,boxes:[[86.6,92.6,20.8,23.6]],deep:[.110,.162,.121],crest:[.290,.370,.255],lit:[.075,.105,.062],shore:[.54,.52,.37,.56]},
 // 조선 남해는 이미 완성된 색을 그대로 쓴다. 맨 뒤에서 기본값으로 되돌린다.
 {id:'joseonsouth',ko:'조선 남해',f:1.2,boxes:[[126.6,129.9,33.9,35.7]],...SEA_DEFAULT}
].map(Object.freeze));
// 해안 띠 셰이더가 함께 읽는 값. 입체 항해가 매 장면 채운다.
export const SEA_SHORE={value:[...SEA_DEFAULT.shore]};
// 해안까지의 거리를 담는 작은 표(128칸 정사각). 이미 공개된 물가 선에서만 찍으므로 안개 속 해안은 드러나지 않는다.
export const SHOAL_N=128;
export function createShoal(half,width=9){const data=new Uint8Array(SHOAL_N*SHOAL_N),cell=2*half/SHOAL_N,k=Math.ceil(width/cell);
 return {half,data,stamp(ax,az,bx,bz){const L=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(L/2.4));for(let q=0;q<=n;q++){const x=ax+(bx-ax)*q/n,z=az+(bz-az)*q/n,ci=Math.floor((x+half)/cell),cj=Math.floor((z+half)/cell);
  for(let j=Math.max(0,cj-k);j<=Math.min(SHOAL_N-1,cj+k);j++)for(let i=Math.max(0,ci-k);i<=Math.min(SHOAL_N-1,ci+k);i++){const d=Math.hypot((i+.5)*cell-half-x,(j+.5)*cell-half-z)/width;if(d>=1)continue;const v=255*(1-d);if(v>data[j*SHOAL_N+i])data[j*SHOAL_N+i]=v;}}}};}
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const side=(x,[x0,x1,y0,y1],y,f)=>ease((x-x0+f)/f)*ease((x1+f-x)/f)*ease((y-y0+f)/f)*ease((y1+f-y)/f);
/** 배 위치의 물빛. out={deep,crest,lit,shore,id}를 채워 돌려준다. */
export function seaColorAt(lon,lat,out={deep:[0,0,0],crest:[0,0,0],lit:[0,0,0],shore:[0,0,0,0],id:null}){
 for(let i=0;i<3;i++){out.deep[i]=SEA_DEFAULT.deep[i];out.crest[i]=SEA_DEFAULT.crest[i];out.lit[i]=SEA_DEFAULT.lit[i];}for(let i=0;i<4;i++)out.shore[i]=SEA_DEFAULT.shore[i];out.id=null;
 const x=((lon+180)%360+360)%360-180;
 for(const r of SEA_REGIONS){let w=0;for(const b of r.boxes)w=Math.max(w,side(x,b,lat,r.f));if(w<=0)continue;if(w>.5)out.id=r.id;for(let i=0;i<3;i++){out.deep[i]+=(r.deep[i]-out.deep[i])*w;out.crest[i]+=(r.crest[i]-out.crest[i])*w;out.lit[i]+=(r.lit[i]-out.lit[i])*w;}for(let i=0;i<4;i++)out.shore[i]+=(r.shore[i]-out.shore[i])*w;}
 return out;}
