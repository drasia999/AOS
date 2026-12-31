/* 세종의 야망 · 땅 위로 덮이는 물결 막기 r1 · 2026-12-31 · 비공개 후보 · 짱쌤 from DAOL ACADEMY
 * 그림 전용: 화면에 이미 그려진 땅 삼각형을 위에서 본 표로 옮긴다. 물 셰이더는 땅 안쪽에서만
 * 물의 앞뒤 깊이를 물결 높이만큼 아래로 본다. 그래서 낮은 땅이 물 앞에 보이고, 땅 가장자리 밑은 그대로 물로 채워진다.
 * 땅 높이, 물길 판정, 항구, 배 높이, 저장은 바꾸지 않는다. 공개된 땅만 그려지므로 안개 속 땅도 드러나지 않는다. */
export const DRY_N=512;
/** verts: 삼각형마다 x,y,z 아홉 수. half: 표가 덮는 반 너비. 중간중간 쉬도록 yield 한다. */
export function* drySteps(verts,half){const N=DRY_N,raw=new Uint8Array(N*N),k=N/(2*half);
 for(let t=0;t<verts.length;t+=9){if(t%27000===0)yield;
  const ax=(verts[t]+half)*k-.5,az=(verts[t+2]+half)*k-.5,bx=(verts[t+3]+half)*k-.5,bz=(verts[t+5]+half)*k-.5,cx=(verts[t+6]+half)*k-.5,cz=(verts[t+8]+half)*k-.5,D=(bx-ax)*(cz-az)-(bz-az)*(cx-ax);if(Math.abs(D)<1e-9)continue;
  const j0=Math.max(0,Math.ceil(Math.min(az,bz,cz))),j1=Math.min(N-1,Math.floor(Math.max(az,bz,cz))),i0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),i1=Math.min(N-1,Math.floor(Math.max(ax,bx,cx)));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const u=((i-ax)*(cz-az)-(j-az)*(cx-ax))/D,v=((bx-ax)*(j-az)-(bz-az)*(i-ax))/D;if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)raw[j*N+i]=255;}}
 yield;
 // 3x3 평균: 물가에서 0, 안쪽에서 255로 이어져 셰이더의 경계가 계단지지 않는다.
 const row=new Uint16Array(N*N),data=new Uint8Array(N*N);for(let j=0;j<N;j++)for(let i=1;i<N-1;i++){const q=j*N+i;row[q]=raw[q-1]+raw[q]+raw[q+1];}
 yield;for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const q=j*N+i;data[q]=(row[q-N]+row[q]+row[q+N])/9;}
 return {half,data};}
/** 물 재질에 붙는 표. 해안 장면이 바뀔 때만 다시 올린다. */
export function createDry(T){const t=new T.DataTexture(new Uint8Array(DRY_N*DRY_N),DRY_N,DRY_N,T.RedFormat,T.UnsignedByteType);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;let shown=null;
 return {uniforms:{dryMap:{value:t},dryHalf:{value:0},dryLens:{value:new T.Vector2(.1,1000)}},show(q,on,camera){this.uniforms.dryLens.value.set(camera.near,camera.far);this.uniforms.dryHalf.value=q&&on?q.half:0;if(q&&q!==shown){t.image.data.set(q.data);t.needsUpdate=true;shown=q;}}};}
// 물 조각 셰이더 맨 앞. 물가 한 칸 남짓은 물이 찰랑이도록 남긴다.
export const DRY_HEAD='uniform sampler2D dryMap;uniform float dryHalf;uniform vec2 dryLens;';
// .38*seaSwell = 그 순간 물결의 최고 높이. 날씨로 물결이 높아져도 함께 따라간다. 보는 줄을 따라 그만큼 아래에 있는 물의 깊이로 바꾼다.
export const DRY_CUT='gl_FragDepth=gl_FragCoord.z;if(dryHalf>1.){vec2 du=wp.xz/(2.*dryHalf)+.5;if(du.x>0.&&du.x<1.&&du.y>0.&&du.y<1.&&texture2D(dryMap,du).r>.80+.14*sin(dot(wp.xz+phaseOffset,vec2(.9,1.3))+tm*.9)*sin(dot(wp.xz+phaseOffset,vec2(-1.1,.7)))){vec3 dv=eye-wp;float dw=1./gl_FragCoord.w*(1.+(.08+.38*seaSwell)/max(.04,abs(dv.y)));gl_FragDepth=min(1.,dryLens.y/(dryLens.y-dryLens.x)*(1.-dryLens.x/dw));}}';
